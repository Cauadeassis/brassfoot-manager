"use client";

import useGameStore from "../../../stores/useGameStore";
import UserTeamStats from "./_components/userTeamStats";
import MatchList from "./_components/matchList";
import MiniStandings from "./_components/miniStandings";
import styles from "./dashboard.module.css";
import SectionHeader from "../_components/sectionHeader";
import { MatchSimulationError } from "../../../errors";
import { toast } from "../../../stores/useToastStore";
import { useMemo } from "react";
import { getCompetitionName } from "../../../filters/labels";
import { CompetitionId } from "../../../types/competition";
import { HistoryKey } from "../../../types/team";
import { useRouter } from "next/navigation";
import useUIStore from "../../../stores/useUIStore";
import { useLocale, useTranslations } from "next-intl";

export default function Dashboard() {
  const locale = useLocale();
  const t = useTranslations("game");
  const router = useRouter();
  const season = useGameStore((state) => state.season);
  const calendar = useGameStore((state) => state.calendar);
  const currentDate = useGameStore((state) => state.currentDate);
  const userTeamId = useGameStore((state) => state.userTeamId);
  const userTeam = useGameStore((state) => state.teams[userTeamId!]);
  const getNextMatch = useGameStore((state) => state.getNextMatch);
  const openMatchModal = useUIStore((state) => state.openMatchModal);
  const advanceUntilEventOrMatch = useGameStore(
    (state) => state.advanceUntilEventOrMatch,
  );
  const hasMatchToday = useMemo(() => {
    const todaySchedule = calendar.find((day) => day.date === currentDate);
    if (!todaySchedule) return false;
    return todaySchedule.matches.some(
      (m) =>
        !m.simulated &&
        (m.homeTeamId === userTeamId || m.awayTeamId === userTeamId),
    );
  }, [calendar, currentDate, userTeamId]);

  function handleSimulateNextMatch() {
    try {
      openMatchModal(getNextMatch());
    } catch (error) {
      if (error instanceof MatchSimulationError) {
        const message =
          error.code === "insufficientPlayers"
            ? t("insufficientPlayers")
            : error.code === "missingGoalkeeper"
              ? t("matchGoalkeeperRequired")
              : t("simulateError");
        toast({ message, type: "error" });
      } else {
        console.error("Unexpected internal error:", error);
        toast({
          message: t("simulateError"),
          type: "error",
        });
      }
    }
  }

  function handleAdvanceUntilEventOrMatch() {
    try {
      const result = advanceUntilEventOrMatch();
      switch (result.reason) {
        case "MATCH_DAY":
          break;
        case "TRANSFER_OFFER":
          router.push("/transfers");
          break;
        case "PLAYER_INJURY": {
          const injury = result.eventPayload as
            | {
                playerName?: unknown;
                playerId?: unknown;
                severity?: unknown;
              }
            | undefined;
          const player =
            typeof injury?.playerName === "string"
              ? injury.playerName
              : typeof injury?.playerId === "string"
                ? injury.playerId
                : null;
          toast({
            message:
              player && typeof injury?.severity === "string"
                ? t("injuryDetails", {
                    player,
                    severity: injury.severity,
                  })
                : t("injury"),
            type: "error",
          });
          break;
        }
        case "SUSPENSION":
          toast({
            message: t("suspension"),
            type: "error",
          });
          break;
        case "SEASON_END":
          toast({
            message: t("seasonFinished", {
              season,
              nextSeason: season + 1,
            }),
            type: "ok",
          });
          break;
      }
    } catch (error) {
      console.error(error);
      toast({ message: t("advanceError"), type: "error" });
    }
  }

  if (!userTeam) {
    return (
      <div className={styles.dashboard}>
        <p>{t("loadingTeam")}</p>
      </div>
    );
  }

  const nationalLeagueId =
    `${userTeam.nationality}_league_${userTeam.division}` as CompetitionId;
  const historyKey = `${season}_${nationalLeagueId}` as HistoryKey;
  const getNationalLeagueName = () => {
    try {
      return getCompetitionName({
        length: 1,
        key: nationalLeagueId,
        locale,
      });
    } catch (error) {
      console.error(error);
      return t("nationalLeague");
    }
  };
  const nationalLeagueName = getNationalLeagueName();
  return (
    <section className={styles.dashboard}>
      <SectionHeader
        title={t("dashboard").toUpperCase()}
        meta={[` — ${season}`]}
      />
      <UserTeamStats
        nationalLeagueId={nationalLeagueId}
        historyKey={historyKey}
        nationalLeagueName={nationalLeagueName}
      />
      <div className={styles.articlesContainer}>
        <MatchList type="upcoming" />
        <MatchList type="results" />
      </div>

      {hasMatchToday ? (
        <button className="green-button" onClick={handleSimulateNextMatch}>
          {t("playMatch")}
        </button>
      ) : (
        <button
          className="green-button"
          onClick={handleAdvanceUntilEventOrMatch}
        >
          {t("advanceToMatch")}
        </button>
      )}

      {userTeam.type === "club" && (
        <MiniStandings
          nationalLeagueId={nationalLeagueId}
          historyKey={historyKey}
          nationalLeagueName={nationalLeagueName}
        />
      )}
    </section>
  );
}
