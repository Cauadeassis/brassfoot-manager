"use client";

import { useMemo } from "react";
import styles from "./knockout.module.css";
import useGameStore from "../../../../../stores/useGameStore";
import useFiltersStore from "../../../../../stores/useFilterStore";
import SectionHeader from "../../../_components/sectionHeader";
import { Match } from "../../../../../types/match";
import COMPETITIONS from "../../../../../data/competitions";
import {
  getKnockoutWinnerId,
  getPenaltyShootoutScore,
  getAggregateScore,
} from "../../../../../gameEngine/match/aggregate";
import { useTranslations } from "next-intl";

interface TeamLike {
  name: string;
  shield: string;
}

function getPhaseName(
  matchCount: number,
  translate: ReturnType<typeof useTranslations<"competitions">>,
) {
  switch (matchCount) {
    case 16:
      return translate("roundOf16");
    case 8:
      return translate("roundOf16");
    case 4:
      return translate("quarterFinal");
    case 2:
      return translate("semiFinal");
    case 1:
      return translate("final");
    default:
      return translate("knockout");
  }
}

interface BracketColumn {
  key: string;
  phaseName: string;
  matches: (Match | null)[];
  depth: number;
  side: "left" | "right";
}

export default function KnockoutBracket() {
  const t = useTranslations("competitions");
  const calendar = useGameStore((state) => state.calendar);
  const teamsDict = useGameStore((state) => state.teams) as Record<
    string,
    TeamLike
  >;
  const competitionId = useFiltersStore(
    (state) => state.globalFilters.generalCompetitionId,
  );
  const competition = COMPETITIONS.find(({ id }) => id === competitionId);
  const competitionMatches = useMemo(() => {
    if (!competitionId) return [];
    return calendar
      .flatMap((day) => day.matches)
      .filter(
        (match) =>
          match.competitionId === competitionId &&
          (competition?.rules.format === "mixed"
            ? match.stage === "knockout"
            : match.stage !== "group"),
      );
  }, [calendar, competition, competitionId]);
  const bracket = useMemo(() => {
    if (!competitionMatches || competitionMatches.length === 0) return null;
    const groupedByRound = competitionMatches.reduce(
      (acc, match) => {
        const round = match.round;
        if (!acc[round]) acc[round] = [];
        acc[round].push(match);
        return acc;
      },
      {} as Record<number, Match[]>,
    );
    const roundKeys = Object.keys(groupedByRound)
      .map(Number)
      .sort((a, b) => a - b);
    if (roundKeys.length === 0) return null;
    const firstRoundMatches = groupedByRound[roundKeys[0]];
    const baseMatchesCount =
      [16, 8, 4, 2].find((n) => n <= firstRoundMatches.length) || 2;
    const depthCount = Math.log2(baseMatchesCount) + 1;
    const phaseTargets = Array.from(
      { length: depthCount },
      (_, d) => baseMatchesCount / 2 ** d,
    );
    const phaseMatchesMap: Record<number, Match[]> = {};
    roundKeys.forEach((rk) => {
      const matchesInRound = groupedByRound[rk];
      const count = matchesInRound.length;
      const phaseIdx = phaseTargets.findIndex((target, idx) => {
        const nextTarget = phaseTargets[idx + 1] || 0;
        return count <= target && count > nextTarget;
      });
      if (phaseIdx !== -1) phaseMatchesMap[phaseIdx] = matchesInRound;
    });
    const leftColumns: BracketColumn[] = [];
    const rightColumns: BracketColumn[] = [];
    for (let d = 0; d < depthCount - 1; d++) {
      const expectedMatchesTotal = phaseTargets[d];
      const expectedPerSide = expectedMatchesTotal / 2;
      const actualMatches = phaseMatchesMap[d] || [];
      const sideMatches = Array.from({ length: expectedMatchesTotal }).map(
        (_, i) => actualMatches[i] || null,
      );
      const phaseName = getPhaseName(expectedMatchesTotal, t);
      leftColumns.push({
        key: `L-${d}`,
        phaseName,
        matches: sideMatches.slice(0, expectedPerSide),
        depth: d,
        side: "left",
      });
      rightColumns.push({
        key: `R-${d}`,
        phaseName,
        matches: sideMatches.slice(expectedPerSide),
        depth: d,
        side: "right",
      });
    }
    rightColumns.reverse();
    const finalActualMatches = phaseMatchesMap[depthCount - 1] || [];
    const finalMatch = finalActualMatches[0] || null;
    const rowCount = baseMatchesCount / 2;
    const totalColumns = leftColumns.length * 2 + 1;
    return {
      leftColumns,
      rightColumns,
      finalMatch,
      finalPhaseName: getPhaseName(1, t),
      rowCount,
      totalColumns,
    };
  }, [competitionMatches, t]);
  if (!bracket) {
    return (
      <div className={styles.emptyState}>
        <p>{t("noKnockout")}</p>
      </div>
    );
  }
  const {
    leftColumns,
    rightColumns,
    finalMatch,
    finalPhaseName,
    rowCount,
    totalColumns,
  } = bracket;
  const finalColumnIndex = leftColumns.length + 1;
  return (
    <section className={styles.bracketSection}>
      <SectionHeader title={t("bracket")} meta={[` — ${t("knockout")}`]} />
      <div className={styles.scroll}>
        <div
          className={styles.grid}
          style={{
            gridTemplateColumns: `repeat(${totalColumns}, max-content)`,
            gridTemplateRows: `auto repeat(${rowCount}, minmax(50px, 1fr))`,
          }}
        >
          {leftColumns.map((column, colIdx) => (
            <BracketColumnView
              key={column.key}
              column={column}
              columnIndex={colIdx + 1}
              teamsDict={teamsDict}
              competitionMatches={competitionMatches}
            />
          ))}

          <FinalMatchCard
            match={finalMatch}
            teamsDict={teamsDict}
            competitionMatches={competitionMatches}
            gridColumn={finalColumnIndex}
            rowCount={rowCount}
          />

          {rightColumns.map((column, colIdx) => (
            <BracketColumnView
              key={column.key}
              column={column}
              columnIndex={finalColumnIndex + 1 + colIdx}
              teamsDict={teamsDict}
              competitionMatches={competitionMatches}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function BracketColumnView({
  column,
  columnIndex,
  teamsDict,
  competitionMatches,
}: {
  column: BracketColumn;
  columnIndex: number;
  teamsDict: Record<string, TeamLike>;
  competitionMatches: Match[];
}) {
  const span = 2 ** column.depth;
  const isSemi = column.matches.length === 1;

  return (
    <>
      {column.matches.map((match, i) => {
        const isTopOfPair = i % 2 === 0;
        const rowStart = i * span + 2;

        return (
          <div
            key={match?.id || `empty-${i}`}
            className={styles.match}
            style={{
              gridColumn: columnIndex,
              gridRow: `${rowStart} / span ${span}`,
            }}
          >
            <MatchCard
              match={match}
              teamsDict={teamsDict}
              competitionMatches={competitionMatches}
            />
            <span
              aria-hidden="true"
              className={[
                styles.connector,
                styles[column.side],
                isSemi
                  ? styles.straight
                  : isTopOfPair
                    ? styles.topOfPair
                    : styles.bottomOfPair,
              ].join(" ")}
            />
          </div>
        );
      })}
    </>
  );
}

interface TeamRowProps {
  shield?: string;
  score?: string;
  isWinner?: boolean;
  penaltyScore?: number;
}

function TeamRow({
  shield = "/BlankShield.svg",
  score = "-",
  isWinner = false,
  penaltyScore,
}: TeamRowProps) {
  const t = useTranslations("competitions");
  return (
    <div className={`${styles.teamRow} ${isWinner ? styles.winner : ""}`}>
      <img src={shield} alt="" className={styles.shield} />
      <span className={styles.score}>{score}</span>
      {penaltyScore !== undefined && (
        <span className={styles.penaltyScore}>
          {t("penaltyGoals", { score: penaltyScore })}
        </span>
      )}
    </div>
  );
}

function MatchCard({
  match,
  teamsDict,
  competitionMatches,
}: {
  match: Match | null;
  teamsDict: Record<string, TeamLike>;
  competitionMatches: Match[];
}) {
  if (!match) {
    return (
      <div className={styles.matchCard}>
        <TeamRow />
        <TeamRow />
      </div>
    );
  }

  const homeTeam = teamsDict[match.homeTeamId];
  const awayTeam = teamsDict[match.awayTeamId];
  const aggregateScore = getAggregateScore({ match, competitionMatches });
  const winnerId = getKnockoutWinnerId({ match, competitionMatches });
  const penaltyScore = getPenaltyShootoutScore({ match, competitionMatches });

  return (
    <div className={styles.matchCard}>
      <TeamRow
        shield={homeTeam?.shield}
        score={aggregateScore.home.toString()}
        isWinner={winnerId === match.homeTeamId}
        penaltyScore={penaltyScore?.home}
      />
      <TeamRow
        shield={awayTeam?.shield}
        score={aggregateScore.away.toString()}
        isWinner={winnerId === match.awayTeamId}
        penaltyScore={penaltyScore?.away}
      />
    </div>
  );
}

function FinalMatchCard({
  match,
  teamsDict,
  competitionMatches,
  gridColumn,
  rowCount,
}: {
  match: Match | null;
  teamsDict: Record<string, TeamLike>;
  competitionMatches: Match[];
  gridColumn: number;
  rowCount: number;
}) {
  if (!match) {
    return (
      <div
        className={styles.finalWrapper}
        style={{ gridColumn, gridRow: `2 / span ${rowCount}` }}
      >
        <div className={styles.finalCard}>
          <TeamRow />
          <span>×</span>
          <TeamRow />
        </div>
      </div>
    );
  }

  const homeTeam = teamsDict[match.homeTeamId];
  const awayTeam = teamsDict[match.awayTeamId];
  const aggregateScore = getAggregateScore({ match, competitionMatches });
  const winnerId = getKnockoutWinnerId({ match, competitionMatches });
  const penaltyScore = getPenaltyShootoutScore({ match, competitionMatches });

  return (
    <div
      className={styles.finalWrapper}
      style={{ gridColumn, gridRow: `2 / span ${rowCount}` }}
    >
      <div className={styles.finalCard}>
        <TeamRow
          shield={homeTeam?.shield}
          score={aggregateScore.home.toString()}
          isWinner={winnerId === match.homeTeamId}
          penaltyScore={penaltyScore?.home}
        />
        <span>×</span>
        <TeamRow
          shield={awayTeam?.shield}
          score={aggregateScore.away.toString()}
          isWinner={winnerId === match.awayTeamId}
          penaltyScore={penaltyScore?.away}
        />
      </div>
    </div>
  );
}
