"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useIsMobile, useTableFilters, useWindowWidth } from "../../../hooks";
import useGameStore from "../../../stores/useGameStore";
import TransferPlayerRow, {
  MarketPlayer,
} from "../../../components/rows/transferPlayer";
import {
  FiltersContainer,
  FormSelect,
  FormInput,
} from "../../../filters/components";
import styles from "./transfers.module.css";
import {
  getNationalityOptions,
  getPositionsOptions,
} from "../../../filters/selectOptions";
import getPositionsData from "../../../gameEngine/generators/positions";
import SectionHeader from "../_components/sectionHeader";
import useFiltersStore, {
  ScorerSortKey,
  TransferPlayerSortKey,
} from "../../../stores/useFilterStore";
import { Nationality } from "../../../data/nationalities";
import { getLayoutMode } from "../dashboard/_components/matchList";
import TransferProposalModal from "../../../components/modals/transferProposal";
import {
  getTransferWindowEnd,
  isTransferWindowOpen,
} from "../../../gameEngine/transferWindow";
import { useLocale, useTranslations } from "next-intl";
import type { AppLocale } from "../../../i18n/locale";
import { formatMoney } from "../../../utils";
export type LayoutMode = "card" | "compact" | "desktop";

function isTransferSortKey(
  key: TransferPlayerSortKey | ScorerSortKey,
): key is TransferPlayerSortKey {
  return key === "overall" || key === "age" || key === "value";
}

function formatDate(date: string, locale: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(locale).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}

export default function Transfers() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("transfers");
  const tc = useTranslations("common");
  const router = useRouter();
  const [proposalPlayer, setProposalPlayer] = useState<MarketPlayer | null>(
    null,
  );
  const userTeamId = useGameStore((state) => state.userTeamId);
  const teamsDict = useGameStore((state) => state.teams);
  const playersDict = useGameStore((state) => state.players);
  const modality = useGameStore((state) => state.modality);
  const notifications = useGameStore((state) => state.notifications);
  const acceptOffer = useGameStore((state) => state.acceptOffer);
  const rejectOffer = useGameStore((state) => state.rejectOffer);
  const season = useGameStore((state) => state.season);
  const currentDate = useGameStore((state) => state.currentDate);
  const setFilter = useFiltersStore((state) => state.setFilter);

  const userTeam = userTeamId ? teamsDict[userTeamId] : null;
  const transferWindowOpen = isTransferWindowOpen(currentDate);
  const transferWindowEnd = getTransferWindowEnd(currentDate);
  useEffect(() => {
    if (userTeam?.type === "national") {
      router.replace("/convocation");
      return;
    }
    if (!transferWindowOpen) router.replace("/dashboard");
  }, [router, transferWindowOpen, userTeam?.type]);
  const canAffordPlayer = (player: MarketPlayer) => {
    if (userTeam?.type !== "club") return false;
    if (!player.originTeam) return true;
    return transferWindowOpen && userTeam.money >= player.value;
  };

  const {
    searchQuery,
    position,
    teamId,
    nationality,
    sortConfig,
    handlePositionChange,
    handleTeamChange,
    handleSort,
    getSortIcon,
  } = useTableFilters<TransferPlayerSortKey>({
    pageKey: "transferPage",
    userTeamId: userTeamId || "",
  });

  const POSITIONS_DATA = useMemo(
    () => (modality ? getPositionsData(modality, locale) : null),
    [locale, modality],
  );

  const positionsOptions = useMemo(
    () => getPositionsOptions({ modality, locale }),
    [locale, modality],
  );


  const { teamSearchQuery } = useFiltersStore(
    (state) => state.transferPage,
  );

  const filteredPlayers = useMemo(() => {
    if (!userTeam || !playersDict) return [];
    const availablePlayers: MarketPlayer[] = [];
    const queryLower = searchQuery.toLowerCase();
    const isClubUser = userTeam.type === "club";

    for (const player of Object.values(playersDict)) {
      if (position !== "all" && player.position !== position) continue;
      if (nationality !== "all" && player.nationality !== nationality) continue;
      if (queryLower && !player.name.toLowerCase().includes(queryLower))
        continue;
      const pTeamId = player.currentTeamId;
      const originTeam = pTeamId ? teamsDict[pTeamId] : null;

      if (
        teamSearchQuery.trim() &&
        !originTeam?.name
          .toLocaleLowerCase()
          .includes(teamSearchQuery.toLocaleLowerCase())
      ) {
        continue;
      }

      if (isClubUser) {
        if (!pTeamId) {
          availablePlayers.push({
            ...player,
            marketType: "free",
            originTeam: null,
          });
        } else if (pTeamId !== userTeamId && originTeam?.type === "club") {
          if (player.overall < 68 || player.age > 32) {
            availablePlayers.push({
              ...player,
              marketType: "club",
              originTeam,
            });
          }
        }
      } else {
        if (pTeamId && player.nationality === userTeam.nationality) {
          availablePlayers.push({ ...player, marketType: "club", originTeam });
        }
      }
    }
    if (sortConfig && isTransferSortKey(sortConfig.key)) {
      const sortKey = sortConfig.key;
      availablePlayers.sort((a, b) => {
        const valA = a[sortKey];
        const valB = b[sortKey];

        if (sortConfig.direction === "asc") {
          return valA - valB;
        } else {
          return valB - valA;
        }
      });
    }
    return availablePlayers.slice(0, 20);
  }, [
    playersDict,
    teamsDict,
    userTeamId,
    userTeam,
    searchQuery,
    position,
    teamId,
    nationality,
    sortConfig,
    season,
  ]);

  if (!transferWindowOpen || !modality || !userTeamId || !POSITIONS_DATA)
    return null;
  const layoutMode = getLayoutMode({ compactWidth: 1000 });
  const isCompact = layoutMode === "compact";
  return (
    <section className={styles.transfersSection}>
      <SectionHeader
        title={t("title").toUpperCase()}
        meta={[
          userTeam?.type === "club"
            ? transferWindowOpen
              ? ` — ${
                  transferWindowEnd
                    ? t("windowOpenUntil", {
                        date: formatDate(transferWindowEnd, locale),
                      })
                    : t("windowOpen")
                }`
              : ` — ${t("windowClosed")}`
            : ` — ${t("clubsOnly")}`,
          position !== "all"
            ? ` — ${POSITIONS_DATA[position as keyof typeof POSITIONS_DATA].label.plural}`
            : null,
          teamSearchQuery.trim()
            ? ` — ${teamSearchQuery.trim()}`
            : null,
        ].filter(Boolean)}
      />

      <div>
        {notifications.map((notification, index) => (
          <div key={index} className={styles.notification}>
            <span className="icon">📬</span>
            <span>
              {teamsDict[notification.buyerTeamId] &&
              playersDict[notification.playerId]
                ? t("offerText", {
                    club: teamsDict[notification.buyerTeamId].name,
                    fee: formatMoney(notification.value, 1, locale),
                    player: playersDict[notification.playerId].name,
                    bonus: formatMoney(
                      notification.contractOffer.signingBonus,
                      1,
                      locale,
                    ),
                    salary: formatMoney(
                      notification.contractOffer.salary,
                      1,
                      locale,
                    ),
                    months: notification.contractOffer.durationInMonths,
                  })
                : notification.text}
              <small>
                {t("validUntil", {
                  date: formatDate(notification.expiresAt, locale),
                })}
              </small>
            </span>
            <button className="green-button" onClick={() => acceptOffer(index)}>
              {t("accept")}
            </button>
            <button
              className="outline-button"
              onClick={() => rejectOffer(index)}
            >
              {t("reject")}
            </button>
          </div>
        ))}
      </div>

      <FiltersContainer>
        <FormInput
          placeholder={t("searchPlayer")}
          value={searchQuery}
          onChange={(e) =>
            setFilter("transferPage", "searchQuery", e.target.value)
          }
        />
        <FormSelect
          value={position}
          options={positionsOptions}
          onChange={handlePositionChange}
        />
        <FormInput
          placeholder={tc("searchTeam")}
          value={teamSearchQuery}
          onChange={(e) =>
            setFilter("transferPage", "teamSearchQuery", e.target.value)
          }
        />
        <FormSelect
          value={nationality}
          options={getNationalityOptions({ locale })}
          onChange={(e) =>
            setFilter(
              "transferPage",
              "nationality",
              e.target.value as "all" | Nationality,
            )
          }
        />
      </FiltersContainer>
      {layoutMode === "card" ? (
        <div className={styles.cardsContainer}>
          {filteredPlayers.length === 0 ? (
            <div className={styles.message}>{t("noneAvailable")}</div>
          ) : (
            filteredPlayers.map((marketPlayer) => (
              <TransferPlayerRow
                key={marketPlayer.id}
                layoutMode={layoutMode}
                marketPlayer={marketPlayer}
                onPropose={setProposalPlayer}
                canAfford={canAffordPlayer(marketPlayer)}
                disabledReason={
                  !transferWindowOpen && marketPlayer.originTeam
                    ? t("windowClosedTag")
                    : t("noFunds")
                }
              />
            ))
          )}
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{tc("player")}</th>
              <th>{t("position")}</th>
              <th
                onClick={() => handleSort("age")}
                style={{ cursor: "pointer" }}
              >
                {t("age")}
                {getSortIcon("age")}
              </th>
              <th>{t("nationality")}</th>
              <th
                onClick={() => handleSort("overall")}
                style={{ cursor: "pointer" }}
              >
                Ovr{getSortIcon("overall")}
              </th>
              <th>{t("origin")}</th>
              <th
                onClick={() => handleSort("value")}
                style={{ cursor: "pointer" }}
              >
                {isCompact ? `${t("buy")} ` : t("value")}
                {getSortIcon("value")}
              </th>
              {layoutMode === "desktop" && <th>{t("action")}</th>}
            </tr>
          </thead>
          <tbody>
            {filteredPlayers.length === 0 ? (
              <tr>
                <td
                  colSpan={layoutMode === "desktop" ? 8 : 7}
                  className={styles.message}
                >
                  {t("noneAvailable")}
                </td>
              </tr>
            ) : (
              filteredPlayers.map((marketPlayer) => (
                <TransferPlayerRow
                  key={marketPlayer.id}
                  layoutMode={layoutMode}
                  marketPlayer={marketPlayer}
                  onPropose={setProposalPlayer}
                  canAfford={canAffordPlayer(marketPlayer)}
                  disabledReason={
                    !transferWindowOpen && marketPlayer.originTeam
                      ? t("windowClosedTag")
                      : t("noFunds")
                  }
                />
              ))
            )}
          </tbody>
        </table>
      )}
      {proposalPlayer && userTeam && (
        <TransferProposalModal
          playerId={proposalPlayer.id}
          playerName={proposalPlayer.name}
          sellerTeamId={proposalPlayer.originTeam?.id ?? null}
          estimatedValue={proposalPlayer.value}
          age={proposalPlayer.age}
          overall={proposalPlayer.overall}
          buyerBudget={userTeam.money}
          onClose={() => setProposalPlayer(null)}
        />
      )}
    </section>
  );
}
