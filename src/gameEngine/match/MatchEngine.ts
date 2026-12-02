import {
  EventLog,
  MatchEvent,
  MatchState,
  MatchTeams,
} from "../../types/match";
import { Team } from "../../types/team";
import { createMatchState } from "./state";
import { generateEvents } from "./events/generator";
import { presentMatchEvent } from "./events/manager";
import { applyMatchEventEffects } from "./events/effects";
import { getMatchResult } from "./progression";
import { Player } from "../../types/player";
import { AppLocale, defaultLocale } from "../../i18n/locale";
import { englishMatchResultMessages } from "../../data/eventMessages.en";

function createSeededRandom(seed: string): () => number {
  let state = 0;
  for (const character of seed) {
    state = (Math.imul(state, 31) + character.charCodeAt(0)) >>> 0;
  }
  if (state === 0) state = 1;

  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export default class MatchEngine {
  private state: MatchState;
  private events: MatchEvent[];
  private intervalId: NodeJS.Timeout | null = null;
  private isAccelerated = false;
  private isFinished = false;
  private isPausedAtHalfTime = false;
  private hasReachedHalfTime = false;
  private skipHalfTime = false;
  private baseHomePossession: number;
  private readonly presentationRandom: () => number;

  constructor(
    private homeTeam: Team,
    private awayTeam: Team,
    playersMap: Record<string, Player>,
    private callbacks?: {
      onTick: (state: MatchState) => void;
      onLog: (log: EventLog) => void;
      onHalfTime: (state: MatchState) => void;
      onFinish: (
        state: MatchState,
        resultMessage: string,
        events: MatchEvent[],
      ) => void;
    },
    presentationSeed = `${homeTeam.id}:${awayTeam.id}`,
    private locale: AppLocale = defaultLocale,
  ) {
    this.presentationRandom = createSeededRandom(presentationSeed);
    this.state = createMatchState({
      homeTeam,
      awayTeam,
    });
    const possession = this.state.statistics.possession;
    this.baseHomePossession = possession.home;
    this.events = generateEvents({
      homeTeam,
      awayTeam,
      possession,
      playersMap,
    });
  }

  start() {
    if (this.intervalId || this.isPausedAtHalfTime || this.isFinished) return;
    this.intervalId = setInterval(() => this.tick(), 150);
  }

  resumeHalfTime() {
    if (!this.isPausedAtHalfTime) return;
    this.isPausedAtHalfTime = false;
    this.start();
  }

  setSkipHalfTime(skipHalfTime: boolean) {
    this.skipHalfTime = skipHalfTime;
  }

  updateSecondHalfTactics({
    homeTeam,
    awayTeam,
    playersMap,
  }: MatchTeams & { playersMap: Record<string, Player> }) {
    if (!this.isPausedAtHalfTime) {
      throw new Error("Tactics can only be updated during half-time.");
    }

    this.homeTeam = homeTeam;
    this.awayTeam = awayTeam;

    const updatedState = createMatchState({ homeTeam, awayTeam });
    this.state.statistics.possession = updatedState.statistics.possession;
    this.baseHomePossession = updatedState.statistics.possession.home;

    const secondHalfEvents = generateEvents({
      homeTeam,
      awayTeam,
      possession: this.state.statistics.possession,
      playersMap,
    }).filter((event) => event.minute > 45);

    this.events = [
      ...this.events.filter((event) => event.minute <= 45),
      ...secondHalfEvents,
    ].sort((first, second) => first.minute - second.minute);
  }

  accelerate() {
    this.isAccelerated = true;
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  simulateBackground() {
    this.isFinished = true;

    for (let minute = 1; minute <= 90; minute++) {
      this.state.statistics.currentMinute = minute;
      const currentEvents = this.events.filter(
        (event) => event.minute === minute,
      );
      currentEvents.forEach((event) => {
        applyMatchEventEffects(event, this.state);
      });
    }

    return {
      homeGoals: this.state.statistics.goals.home,
      awayGoals: this.state.statistics.goals.away,
      events: this.events,
    };
  }

  private tick() {
    if (this.isPausedAtHalfTime || this.isFinished) return;
    if (this.state.statistics.currentMinute >= 90) return this.finish();

    const tickStep = this.isAccelerated ? 5 : 1;

    for (
      let currentTick = 0;
      currentTick < tickStep && this.state.statistics.currentMinute < 90;
      currentTick++
    ) {
      this.state.statistics.currentMinute++;
      const currentEvents = this.events.filter(
        (event) => event.minute === this.state.statistics.currentMinute,
      );

      currentEvents.forEach((event) => {
        applyMatchEventEffects(event, this.state);
        const eventLogs = presentMatchEvent(event, {
          homeShield: this.homeTeam.shield,
          awayShield: this.awayTeam.shield,
          random: this.presentationRandom,
          locale: this.locale,
        });
        eventLogs.forEach((eventLog) => this.callbacks?.onLog(eventLog));
      });

      if (this.state.statistics.currentMinute === 45) break;
    }

    const visualVariance = (Math.random() - 0.5) * 0.12;
    this.state.statistics.possession.home = Math.max(
      0,
      Math.min(1, this.baseHomePossession + visualVariance),
    );

    this.callbacks?.onTick({ ...this.state });

    if (
      this.state.statistics.currentMinute === 45 &&
      !this.hasReachedHalfTime &&
      !this.skipHalfTime
    ) {
      this.hasReachedHalfTime = true;
      this.isPausedAtHalfTime = true;
      this.stop();
      this.callbacks?.onHalfTime({ ...this.state });
      return;
    }

    if (this.state.statistics.currentMinute >= 90) this.finish();
  }

  private finish() {
    this.stop();
    this.isFinished = true;
    let message = "";
    const { home, away } = this.state.statistics.goals;
    const result = getMatchResult({
      scoredGoals: home,
      concededGoals: away,
    });
    if (this.locale === "en") {
      const resultTemplate = englishMatchResultMessages[result];
      message = resultTemplate
        .replace("{home}", String(home))
        .replace("{away}", String(away))
        .replace(
          "{team}",
          result === "win" ? this.homeTeam.name : this.awayTeam.name,
        );
    } else {
      if (result === "draw") message = `Empate, de ${home} a ${away}!`;
      if (result === "win")
        message = `${this.homeTeam.name} vence de ${home} a ${away}!`;
      if (result === "defeat")
        message = `${this.awayTeam.name} vence fora de casa!`;
    }
    this.callbacks?.onFinish({ ...this.state }, message, this.events);
  }
}
