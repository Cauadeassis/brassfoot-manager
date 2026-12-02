import React, { useMemo } from "react";
import useGameStore from "../../../../stores/useGameStore";
import MatchRow, { getRoundLabel } from "../../../../components/rows/match";
import { getUpcomingMatches } from "../../../../gameEngine/match/state";
import { getCompetition } from "../../../../utils";
import { useWindowWidth } from "../../../../hooks";
import { LayoutMode } from "../../transfers/page";
import { useTranslations } from "next-intl";

interface MatchListProps {
  type: "upcoming" | "results";
}

interface GetLayoutModeProps {
  cardWidth?: number;
  compactWidth?: number;
}

export const getLayoutMode = ({
  cardWidth = 500,
  compactWidth = 768,
}: GetLayoutModeProps): LayoutMode => {
  const width = useWindowWidth();
  return width <= cardWidth
    ? "card"
    : width <= compactWidth
      ? "compact"
      : "desktop";
};

const MatchList = ({ type }: MatchListProps) => {
  const t = useTranslations("game");
  const tm = useTranslations("matchRow");
  const userTeamId = useGameStore((state) => state.userTeamId);
  const calendar = useGameStore((state) => state.calendar);
  const results = useGameStore((state) => state.results);
  const activeCompetitions = useGameStore((state) => state.competitions);
  const layoutMode = getLayoutMode({});
  console.log(layoutMode);
  const matches = useMemo(() => {
    if (!userTeamId) return [];
    const upcomingMatches = getUpcomingMatches({
      calendar,
      targetTeamId: userTeamId,
      desiredQuantity: 3,
    });

    if (type === "upcoming") {
      return upcomingMatches;
    }

    if (type === "results") {
      const opponentIds = upcomingMatches.map((m) =>
        m.homeTeamId === userTeamId ? m.awayTeamId : m.homeTeamId,
      );

      const opponentsRecentMatches = opponentIds
        .map((opponentId) => {
          for (let i = results.length - 1; i >= 0; i--) {
            const match = results[i];
            if (
              match.homeTeamId === opponentId ||
              match.awayTeamId === opponentId
            ) {
              return match;
            }
          }
          return null;
        })
        .filter((match) => match !== null);
      const uniqueMatches = opponentsRecentMatches.filter(
        (match, index, self) =>
          index === self.findIndex((m) => m.id === match?.id),
      );

      return uniqueMatches;
    }

    return [];
  }, [type, calendar, results, userTeamId]);

  return (
    <article>
      <h3>
        {type === "upcoming" ? t("upcomingMatches") : t("opponentResults")}
      </h3>
      <ul>
        {matches.length === 0 ? (
          <div className="text-muted">
            {type === "upcoming" ? t("seasonEnded") : t("noResults")}
          </div>
        ) : (
          matches.map((match) => {
            const matchCompetition = getCompetition(match.competitionId);
            const matchCompetitionState = activeCompetitions?.find(
              (c) => c.id === match.competitionId,
            );
            const matchesInThisRoundCount =
              matchCompetitionState?.matches[match.round - 1]?.length || 0;
            const label = getRoundLabel({
              match,
              rules: matchCompetition!.rules,
              matchesInThisRoundCount,
              translations: {
                round: (round) => tm("round", { round }),
                groupRound: (round) => tm("groupRound", { round }),
                final: tm("final"),
                semiFinal: tm("semiFinal"),
                quarterFinal: tm("quarterFinal"),
                roundOf16: tm("roundOf16"),
                roundOf32: tm("roundOf32"),
              },
            });
            return (
              <MatchRow
                key={match.id}
                match={match}
                roundLabel={label}
                layoutMode={layoutMode === "desktop" ? "compact" : layoutMode}
              />
            );
          })
        )}
      </ul>
    </article>
  );
};

export default React.memo(MatchList);
