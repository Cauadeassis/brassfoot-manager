"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import useGameStore from "../../../stores/useGameStore";
import {
  FiltersContainer,
  FormInput,
  FormSelect,
} from "../../../filters/components";
import { getPositionsOptions } from "../../../filters/selectOptions";
import SectionHeader from "../_components/sectionHeader";
import { AppLocale } from "../../../i18n/locale";
import {
  getAvailableNationalPlayers,
  MAX_NATIONAL_TEAM_SQUAD_SIZE,
} from "../../../gameEngine/nationalTeams";
import { getMatchLineupIssue } from "../../../gameEngine/team";
import { toast } from "../../../stores/useToastStore";
import TransferPlayerRow, {
  MarketPlayer,
} from "../../../components/rows/transferPlayer";
import { getLayoutMode } from "../dashboard/_components/matchList";
import styles from "./convocation.module.css";
import useFiltersStore from "../../../stores/useFilterStore";
import { getTeamName } from "../../../i18n/teams";

export default function Convocation() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("convocation");
  const tc = useTranslations("game");
  const tcommon = useTranslations("common");
  const tt = useTranslations("transfers");
  const router = useRouter();
  const userTeamId = useGameStore((state) => state.userTeamId);
  const userTeam = useGameStore((state) =>
    state.userTeamId ? state.teams[state.userTeamId] : undefined,
  );
  const teams = useGameStore((state) => state.teams);
  const players = useGameStore((state) => state.players);
  const modality = useGameStore((state) => state.modality);
  const callUpPlayer = useGameStore((state) => state.callUpPlayer);
  const { searchQuery, position, teamSearchQuery, sortKey, sortDirection } =
    useFiltersStore((state) => state.convocationPage);
  const setFilter = useFiltersStore((state) => state.setFilter);
  const positionsOptions = useMemo(
    () => getPositionsOptions({ modality, locale }),
    [locale, modality],
  );

  useEffect(() => {
    if (!userTeamId || !userTeam || userTeam.type !== "national") {
      router.replace("/dashboard");
    }
  }, [router, userTeam, userTeamId]);

  const availablePlayers = useMemo((): MarketPlayer[] => {
    if (!userTeam || userTeam.type !== "national") return [];

    return getAvailableNationalPlayers({
      team: userTeam,
      players,
      position,
      teamId: "all",
      searchQuery,
      sortKey,
      sortDirection,
    })
      .map((player) => ({
      ...player,
      marketType: player.currentTeamId ? ("club" as const) : ("free" as const),
      originTeam: player.currentTeamId
        ? (teams[player.currentTeamId] ?? null)
        : null,
    }))
      .filter((player) => {
        if (!teamSearchQuery.trim()) return true;
        return player.originTeam?.name
          .toLocaleLowerCase()
          .includes(teamSearchQuery.toLocaleLowerCase()) ?? false;
      });
  }, [
    players,
    position,
    searchQuery,
    sortDirection,
    sortKey,
    teamSearchQuery,
    teams,
    userTeam,
  ]);

  if (!userTeamId || !userTeam || userTeam.type !== "national") {
    return null;
  }

  const isSquadFull =
    userTeam.squad.playerIds.length >= MAX_NATIONAL_TEAM_SQUAD_SIZE;
  const matchLineupIssue = getMatchLineupIssue({
    team: userTeam,
    playersMap: players,
  });
  const layoutMode = getLayoutMode({ compactWidth: 1000 });

  function handleCallUp(player: MarketPlayer) {
    const result = callUpPlayer(player.id);
    if (result === "squad-full") {
      toast({ message: t("maximumReached"), type: "info" });
    }
  }

  return (
    <section className={styles.convocationPage}>
      <SectionHeader
        title={t("title")}
        meta={[
          getTeamName(userTeam, locale),
          t("playerCount", { count: userTeam.squad.playerIds.length }),
        ]}
      />
      {matchLineupIssue && (
        <p className={styles.readinessWarning} role="status">
          {matchLineupIssue === "insufficientPlayers"
            ? t("minimumPlayers")
            : t("goalkeeperRequired")}
        </p>
      )}
      <FiltersContainer>
        <FormInput
          placeholder={t("searchPlayer")}
          value={searchQuery}
          onChange={(event) =>
            setFilter("convocationPage", "searchQuery", event.target.value)
          }
        />
        <FormSelect
          value={position}
          options={positionsOptions}
          onChange={(event) =>
            setFilter(
              "convocationPage",
              "position",
              event.target.value as typeof position,
            )
          }
        />
        <FormInput
          placeholder={tcommon("searchTeam")}
          value={teamSearchQuery}
          onChange={(event) =>
            setFilter("convocationPage", "teamSearchQuery", event.target.value)
          }
        />
      </FiltersContainer>
      <h2>{t("available")}</h2>
      {layoutMode === "card" ? (
        <div className={styles.playerList}>
          {availablePlayers.length === 0 ? (
            <p className={styles.emptyState}>{t("noCandidates")}</p>
          ) : (
            availablePlayers.map((player) => (
              <TransferPlayerRow
                key={player.id}
                marketPlayer={player}
                canAfford={!isSquadFull}
                disabledReason={isSquadFull ? t("maximumReached") : undefined}
                onPropose={handleCallUp}
                layoutMode="card"
                purpose="convocation"
                actionLabel={t("callUp")}
              />
            ))
          )}
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{tcommon("player")}</th>
              <th>{tt("position")}</th>
              <th
                onClick={() => {
                  const nextSortDirection =
                    sortKey === "age" && sortDirection === "asc"
                      ? "desc"
                      : "asc";
                  setFilter("convocationPage", "sortKey", "age");
                  setFilter(
                    "convocationPage",
                    "sortDirection",
                    sortKey === "age" ? nextSortDirection : "asc",
                  );
                }}
                style={{ cursor: "pointer" }}
              >
                {tt("age")}
                {sortKey === "age"
                  ? sortDirection === "asc"
                    ? " ↑"
                    : " ↓"
                  : " ↕"}
              </th>
              <th
                onClick={() => {
                  const nextSortDirection =
                    sortKey === "overall" && sortDirection === "desc"
                      ? "asc"
                      : "desc";
                  setFilter("convocationPage", "sortKey", "overall");
                  setFilter(
                    "convocationPage",
                    "sortDirection",
                    sortKey === "overall" ? nextSortDirection : "desc",
                  );
                }}
                style={{ cursor: "pointer" }}
              >
                OVR
                {sortKey === "overall"
                  ? sortDirection === "asc"
                    ? " ↑"
                    : " ↓"
                  : " ↕"}
              </th>
              <th>{t("club")}</th>
              <th>{t("callUp")}</th>
            </tr>
          </thead>
          <tbody>
            {availablePlayers.length === 0 ? (
              <tr>
                <td colSpan={6} className={styles.emptyState}>
                  {t("noCandidates")}
                </td>
              </tr>
            ) : (
              availablePlayers.map((player) => (
                <TransferPlayerRow
                  key={player.id}
                  marketPlayer={player}
                  canAfford={!isSquadFull}
                  disabledReason={isSquadFull ? t("maximumReached") : undefined}
                  onPropose={handleCallUp}
                  layoutMode={layoutMode}
                  purpose="convocation"
                  actionLabel={t("callUp")}
                  hideNationality
                />
              ))
            )}
          </tbody>
        </table>
      )}
    </section>
  );
}
