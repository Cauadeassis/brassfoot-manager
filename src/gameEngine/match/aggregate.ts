import { Match } from "../../types/match";

export const getAggregateScore = ({
  match,
  competitionMatches,
}: {
  match: Match;
  competitionMatches: Match[];
}): Match["goals"] => {
  const otherLeg = competitionMatches.find(
    (candidate) =>
      candidate.id !== match.id &&
      Math.abs(candidate.round - match.round) === 1 &&
      candidate.homeTeamId === match.awayTeamId &&
      candidate.awayTeamId === match.homeTeamId,
  );

  if (!otherLeg) return match.goals;

  return {
    home: match.goals.home + otherLeg.goals.away,
    away: match.goals.away + otherLeg.goals.home,
  };
};

export function getPenaltyShootoutScore({
  match,
  competitionMatches,
}: {
  match: Match;
  competitionMatches: Match[];
}): Match["penaltyShootout"] {
  const shootoutMatch = match.penaltyShootout
    ? match
    : competitionMatches.find(
        (candidate) =>
          candidate.penaltyShootout &&
          candidate.competitionId === match.competitionId &&
          Math.abs(candidate.round - match.round) === 1 &&
          candidate.homeTeamId === match.awayTeamId &&
          candidate.awayTeamId === match.homeTeamId,
      );
  if (!shootoutMatch?.penaltyShootout) return undefined;

  if (
    shootoutMatch.homeTeamId === match.homeTeamId &&
    shootoutMatch.awayTeamId === match.awayTeamId
  ) {
    return shootoutMatch.penaltyShootout;
  }

  return {
    home: shootoutMatch.penaltyShootout.away,
    away: shootoutMatch.penaltyShootout.home,
  };
}

export function getKnockoutWinnerId({
  match,
  competitionMatches,
}: {
  match: Match;
  competitionMatches: Match[];
}): string | undefined {
  const aggregateScore = getAggregateScore({ match, competitionMatches });
  if (aggregateScore.home !== aggregateScore.away) {
    return aggregateScore.home > aggregateScore.away
      ? match.homeTeamId
      : match.awayTeamId;
  }

  const penaltyScore = getPenaltyShootoutScore({ match, competitionMatches });
  if (!penaltyScore || penaltyScore.home === penaltyScore.away)
    return undefined;
  return penaltyScore.home > penaltyScore.away
    ? match.homeTeamId
    : match.awayTeamId;
}
