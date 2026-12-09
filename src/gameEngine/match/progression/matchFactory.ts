import { CompetitionId } from "../../../types/competition";
import { Match } from "../../../types/match";
import { GameState } from "../../../types/state";

export const addDaysToDate = (dateString: string, days: number): string => {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

export const createKnockoutMatch = ({
  competitionId,
  homeTeamId,
  awayTeamId,
  round,
  date,
  stage,
  isFinal,
}: {
  competitionId: CompetitionId;
  homeTeamId: string;
  awayTeamId: string;
  round: number;
  date: string;
  stage?: Match["stage"];
  isFinal?: boolean;
}): Match => ({
  id: crypto.randomUUID(),
  competitionId,
  homeTeamId,
  awayTeamId,
  round,
  ...(stage ? { stage } : {}),
  ...(isFinal ? { isFinal } : {}),
  date,
  simulated: false,
  accelerated: false,
  goals: { home: 0, away: 0 },
});

export const addMatchesToCalendar = (
  calendar: GameState["calendar"],
  matches: Match[],
): void => {
  matches.forEach((match) => {
    const calendarDay = calendar.find((day) => day.date === match.date);
    if (calendarDay) {
      calendarDay.matches.push(match);
    } else {
      calendar.push({ date: match.date, matches: [match], events: [] });
    }
  });
  calendar.sort((first, second) => first.date.localeCompare(second.date));
};
