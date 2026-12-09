"use client";
import { ChangeEvent, useEffect, useState, useRef } from "react";
import useGameStore from "../../../stores/useGameStore";
import useUIStore from "../../../stores/useUIStore";
import styles from "./match.module.css";
import MatchEngine from "../../../gameEngine/match/MatchEngine";
import { MatchStats, LogItem, Scoreboard } from "./components";
import { EventLog, MatchState } from "../../../types/match";
import HalfTimeTactics from "./HalfTimeTactics";
import { useLocale, useTranslations } from "next-intl";
import { AppLocale } from "../../../i18n/locale";

export default function MatchModal() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("match");
  const activeMatch = useUIStore((state) => state.activeMatch);
  const activeMatchId = activeMatch?.id;
  const completedMatch = useGameStore((state) =>
    activeMatchId
      ? state.results.find((match) => match.id === activeMatchId)
      : undefined,
  );
  const closeMatchModal = useUIStore((state) => state.closeMatchModal);
  const processMatchResults = useGameStore((state) => state.finishMatch);
  const userTeamId = useGameStore((state) => state.userTeamId);
  const homeTeam = useGameStore((state) =>
    activeMatch ? state.teams[activeMatch.homeTeamId] : null,
  );
  const awayTeam = useGameStore((state) =>
    activeMatch ? state.teams[activeMatch.awayTeamId] : null,
  );
  const playersMap = useGameStore((state) => state.players);
  const initialMatchState = {
    statistics: {
      currentMinute: 0,
      goals: {
        home: 0,
        away: 0,
      },
      shots: {
        home: 0,
        away: 0,
      },
      possession: {
        home: 0.5,
        away: 0.5,
      },
    },
    events: [],
  };
  const [state, setState] = useState<MatchState>(initialMatchState);

  const [logs, setLogs] = useState<EventLog[]>([]);
  const [status, setStatus] = useState({
    isFinished: false,
    message: "",
    isAccelerated: false,
  });
  const [isHalfTime, setIsHalfTime] = useState(false);
  const [skipHalfTime, setSkipHalfTime] = useState(true);
  const engineRef = useRef<MatchEngine | null>(null);
  useEffect(() => {
    if (status.isFinished || !activeMatchId || !homeTeam || !awayTeam) return;
    const engine = new MatchEngine(
      homeTeam,
      awayTeam,
      playersMap,
      {
        onTick: (newState) => setState(newState),
        onLog: (newLog) => setLogs((prev) => [newLog, ...prev]),
        onHalfTime: () => {
          if (
            userTeamId &&
            (userTeamId === activeMatch.homeTeamId ||
              userTeamId === activeMatch.awayTeamId)
          ) {
            setIsHalfTime(true);
          } else {
            engineRef.current?.resumeHalfTime();
          }
        },
        onFinish: (finalState, msg, events) => {
          setState(finalState);
          setStatus({ isFinished: true, message: msg, isAccelerated: false });
          setIsHalfTime(false);
          processMatchResults({
            matchId: activeMatchId,
            homeGoals: finalState.statistics.goals.home,
            awayGoals: finalState.statistics.goals.away,
            events,
          });
        },
      },
      activeMatch.id,
      locale,
    );

    engineRef.current = engine;
    engineRef.current.setSkipHalfTime(skipHalfTime);
    engine.start();
    return () => {
      engine.stop();
      engineRef.current = null;
    };
  }, [
    activeMatchId,
    Boolean(homeTeam && awayTeam),
    playersMap,
    processMatchResults,
    status.isFinished,
    userTeamId,
    locale,
  ]);
  useEffect(() => {
    setState(initialMatchState);
    setLogs([]);
    setIsHalfTime(false);
    setSkipHalfTime(true);
    setStatus({
      isFinished: false,
      message: "",
      isAccelerated: false,
    });
  }, [activeMatchId]);

  if (!activeMatch || !homeTeam || !awayTeam) return null;

  const handleAccelerate = () => {
    engineRef.current?.accelerate();
    setStatus((prev) => ({ ...prev, isAccelerated: true }));
  };

  const handleSkipHalfTimeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const shouldSkipHalfTime = event.target.checked;
    setSkipHalfTime(shouldSkipHalfTime);
    engineRef.current?.setSkipHalfTime(shouldSkipHalfTime);
  };

  const handleResumeHalfTime = () => {
    if (!homeTeam || !awayTeam) return;
    engineRef.current?.updateSecondHalfTactics({
      homeTeam,
      awayTeam,
      playersMap,
    });
    setIsHalfTime(false);
    engineRef.current?.resumeHalfTime();
  };

  const { goals, possession, shots, currentMinute } = state.statistics;

  return (
    <section className={styles.matchModal} role="dialog" aria-modal="true">
      <article className={styles.modalBox}>
        <Scoreboard
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          homeGoals={goals.home}
          awayGoals={goals.away}
          currentMinute={currentMinute}
        />
        <MatchStats
          homeShots={shots.home}
          awayShots={shots.away}
          homePossession={possession.home}
        />
        <output>
          {status.isFinished && (
            <>
              <div className={`opacity ${styles.logItem}`}>
                <span className={styles.minutes}>90'</span>
                <span className={styles.icon}>🏁</span>
                <span className={styles.text}>
                  <strong>
                    {t("finalWhistle", { status: status.message })}
                  </strong>
                </span>
              </div>
              {completedMatch?.penaltyShootout && (
                <div className={`opacity ${styles.logItem}`}>
                  <span className={styles.minutes}>PK</span>
                  <span className={styles.icon}>⚽</span>
                  <span className={styles.text}>
                    <strong>
                      {t("penaltyShootout", {
                        home: completedMatch.penaltyShootout.home,
                        away: completedMatch.penaltyShootout.away,
                      })}
                    </strong>
                  </span>
                </div>
              )}
            </>
          )}
          {logs.map((log) => (
            <LogItem key={log.id} log={log} />
          ))}
        </output>
        <div className={styles.partidaAcoes}>
          {!status.isFinished && !status.isAccelerated && (
            <button className="green-button" onClick={handleAccelerate}>
              ⏩ {t("accelerate").toUpperCase()}
            </button>
          )}

          {!status.isFinished && (
            <label className={styles.skipHalfTime}>
              <input
                type="checkbox"
                checked={skipHalfTime}
                onChange={handleSkipHalfTimeChange}
              />
              {t("skipHalfTime")}
            </label>
          )}

          {status.isFinished && (
            <button className="outline-button" onClick={closeMatchModal}>
              ✓ {t("close").toUpperCase()}
            </button>
          )}
        </div>
      </article>
      {isHalfTime &&
        userTeamId &&
        (userTeamId === activeMatch.homeTeamId ||
          userTeamId === activeMatch.awayTeamId) && (
          <HalfTimeTactics
            teamId={userTeamId}
            onResume={handleResumeHalfTime}
          />
        )}
    </section>
  );
}
