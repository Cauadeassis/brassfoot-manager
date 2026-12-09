"use client";

import { useEffect, useRef } from "react";
import useGameStore from "../../../stores/useGameStore";
import useUIStore from "../../../stores/useUIStore";
import { getDefaultUniformDesign } from "../../../data/uniforms";
import { getCompetitionName } from "../../../filters/labels";
import { isContractActive } from "../../../gameEngine/contracts";
import { PlayerStatistics, Skill } from "../../../types/player";
import { CompetitionId } from "../../../types/competition";
import { formatMoney } from "../../../utils";
import { PositionBadge, NationalityBadge, OverallBadge } from "../../badges";
import ShirtIcon from "../../football-badges/shirts";
import { getLayoutMode } from "../../../app/(game)/dashboard/_components/matchList";
import styles from "./player.module.css";
import { useLocale, useTranslations } from "next-intl";
import type { AppLocale } from "../../../i18n/locale";

const SKILL_LABEL_KEYS: Record<
  Skill,
  | "skillShooting"
  | "skillVision"
  | "skillPhysical"
  | "skillDribbling"
  | "skillDefense"
  | "skillReflexes"
> = {
  shooting: "skillShooting",
  vision: "skillVision",
  physical: "skillPhysical",
  dribbling: "skillDribbling",
  defense: "skillDefense",
  reflexes: "skillReflexes",
};

function formatDate(date: string, locale: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(locale).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}

function getRemainingContractMonths(
  endDate: string,
  currentDate: string,
): number {
  const [endYear, endMonth] = endDate.split("-").map(Number);
  const [currentYear, currentMonth] = currentDate.split("-").map(Number);
  return Math.max(0, (endYear - currentYear) * 12 + endMonth - currentMonth);
}

function getCompetitionLabel(
  competitionId: string,
  locale: string,
  fallback: string,
): string {
  try {
    return getCompetitionName({
      key: competitionId as CompetitionId,
      locale: locale as AppLocale,
    });
  } catch {
    return fallback;
  }
}

export default function PlayerModal() {
  const locale = useLocale();
  const t = useTranslations("player");
  const modalRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const playerId = useUIStore((state) => state.activePlayerId);
  const closePlayerModal = useUIStore((state) => state.closePlayerModal);
  const toggleTransferListing = useGameStore(
    (state) => state.toggleTransferListing,
  );
  const player = useGameStore((state) =>
    playerId ? state.players[playerId] : undefined,
  );
  const teams = useGameStore((state) => state.teams);
  const userTeamId = useGameStore((state) => state.userTeamId);
  const currentDate = useGameStore((state) => state.currentDate);
  const layoutMode = getLayoutMode({ cardWidth: 480, compactWidth: 760 });

  useEffect(() => {
    if (!playerId) return;

    const previousOverflow = document.body.style.overflow;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closePlayerModal();
      }
    };
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [playerId, closePlayerModal]);

  if (!playerId || !player) return null;

  const nationalityName =
    new Intl.DisplayNames(locale, { type: "region" }).of(player.nationality) ??
    player.nationality;
  const team = player.currentTeamId ? teams[player.currentTeamId] : undefined;
  const market = player.market ?? {
    isTransferListed: false,
  };
  const canManageMarket =
    player.currentTeamId === userTeamId && team?.type === "club";
  const remainingContractMonths = player.contract
    ? getRemainingContractMonths(player.contract.endDate, currentDate)
    : 0;
  const shirtNumber = team?.squad.playerShirts[player.id];
  const uniform =
    team?.uniformDesign ?? getDefaultUniformDesign(player.nationality);
  const position = player.position;
  const historyEntries = Object.entries(player.history ?? {})
    .filter(
      (entry): entry is [string, PlayerStatistics] => entry[1] !== undefined,
    )
    .sort(([first], [second]) => second.localeCompare(first));
  const trophyEntries = Object.entries(player.trophies ?? {})
    .filter(([, years]) => years && years.length > 0)
    .sort(([first], [second]) => first.localeCompare(second));

  return (
    <section
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-modal-title"
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const focusable = modalRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable?.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closePlayerModal();
      }}
    >
      <article className={styles.modal} data-layout={layoutMode} ref={modalRef}>
        <header>
          <ShirtIcon
            label={shirtNumber === undefined ? "—" : String(shirtNumber)}
            uniform={uniform}
            size={48}
          />
          <div className={styles.identity}>
            <div className={styles.identityTitle}>
              <h2 id="player-modal-title">{player.name}</h2>
              <span
                className={styles.identityFlag}
                role="img"
                aria-label={t("nationality", {
                  nationality: nationalityName,
                })}
              >
                <NationalityBadge nationality={player.nationality} />
              </span>
              <span
                className={styles.identityOverall}
                aria-label={t("overall", { overall: player.overall })}
              >
                <OverallBadge overall={player.overall} />
              </span>
            </div>
            <div className={styles.identityMeta}>
              <PositionBadge position={position} />
              <strong>
                {t("shirtNumber", { number: shirtNumber ?? "—" })}
              </strong>
              <strong>{team?.name ?? t("fallbackTeam")}</strong>
            </div>
          </div>
          <button
            type="button"
            ref={closeButtonRef}
            onClick={closePlayerModal}
            aria-label={t("closeView")}
            title={t("close")}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>

        {/* Só esta área rola; o <header> fica fixo no topo. */}
        <div>
          <main>
            <section className={styles.overview} aria-label={t("playerData")}>
              <div>
                <span>{t("age")}</span>
                <strong>{t("yearsOld", { count: player.age })}</strong>
              </div>
              <div>
                <span>{t("estimatedValue")}</span>
                <strong>
                  {t("moneyValue", {
                    value: formatMoney(player.value, 1, locale),
                  })}
                </strong>
              </div>
              <div>
                <span>{t("stamina")}</span>
                <strong>{Math.round(player.stamina)}%</strong>
              </div>
            </section>

            <section className={styles.section} aria-labelledby="skills-title">
              <div className={styles.skillList}>
                {(
                  Object.entries(player.currentSkills) as [Skill, number][]
                ).map(([skill, currentValue]) => {
                  const potentialValue =
                    player.potentialSkills[
                      skill as keyof typeof player.potentialSkills
                    ] ?? currentValue;
                  const current = Math.max(0, Math.min(100, currentValue));
                  const potential = Math.max(0, Math.min(100, potentialValue));

                  return (
                    <div className={styles.skillRow} key={skill}>
                      <span className={styles.skillName}>
                        {t(SKILL_LABEL_KEYS[skill])}
                      </span>
                      <div
                        className={styles.skillTrack}
                        role="img"
                        aria-label={t("currentPotential", {
                          skill: t(SKILL_LABEL_KEYS[skill]),
                          current: currentValue,
                          potential: potentialValue,
                        })}
                      >
                        <span
                          className={styles.skillPotential}
                          style={{
                            bottom: `${current}%`,
                            height: `${Math.max(0, potential - current)}%`,
                          }}
                        />
                        <span
                          className={styles.skillCurrent}
                          style={{ height: `${current}%` }}
                        />
                      </div>
                      <span className={styles.skillValues}>
                        {currentValue}
                        <span aria-hidden="true"> / {potentialValue}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {historyEntries.length > 0 && (
              <section
                className={styles.section}
                aria-labelledby="history-title"
              >
                <h3 id="history-title">{t("history")}</h3>
                <div className={styles.recordList}>
                  {historyEntries.map(([historyKey, stats]) => {
                    const separator = historyKey.indexOf("_");
                    const season = historyKey.slice(0, separator);
                    const competitionId = historyKey.slice(separator + 1);
                    const details: string[] = [];
                    if (stats.matchesPlayed > 0) {
                      details.push(
                        t("matchesPlayed", { count: stats.matchesPlayed }),
                      );
                    }
                    if (stats.role === "attacker") {
                      if (stats.goals > 0)
                        details.push(t("goals", { count: stats.goals }));
                      if (stats.assists > 0)
                        details.push(t("assists", { count: stats.assists }));
                    } else if (stats.defenses > 0)
                      details.push(t("saves", { count: stats.defenses }));
                    if (stats.yellowCards > 0)
                      details.push(
                        t("yellowCards", { count: stats.yellowCards }),
                      );
                    if (stats.redCards > 0)
                      details.push(t("redCards", { count: stats.redCards }));

                    return (
                      <div className={styles.recordRow} key={historyKey}>
                        <strong>
                          {season} ·{" "}
                          {getCompetitionLabel(
                            competitionId,
                            locale,
                            t("unknownCompetition"),
                          )}
                        </strong>
                        {details.length > 0 && (
                          <span>{details.join(" · ")}</span>
                        )}
                        {teams[stats.teamId] && (
                          <small>{teams[stats.teamId].name}</small>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {trophyEntries.length > 0 && (
              <section
                className={styles.section}
                aria-labelledby="trophies-title"
              >
                <h3 id="trophies-title">{t("trophies")}</h3>
                <div className={styles.recordList}>
                  {trophyEntries.map(([competitionId, years]) => (
                    <div className={styles.recordRow} key={competitionId}>
                      <strong>
                        {getCompetitionLabel(
                          competitionId,
                          locale,
                          t("unknownCompetition"),
                        )}
                      </strong>
                      <span>
                        {years
                          ?.slice()
                          .sort((a, b) => b - a)
                          .join(", ")}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </main>
          {canManageMarket && (
            <footer aria-labelledby="market-title">
              <div className={styles.marketSection}>
                <button
                  type="button"
                  className={
                    market.isTransferListed ? "outline-button" : "green-button"
                  }
                  onClick={() => toggleTransferListing(player.id)}
                >
                  {market.isTransferListed
                    ? t("removeFromTransferList")
                    : t("addToTransferList")}
                </button>
              </div>
            </footer>
          )}
          {player.contract && (
            <footer aria-labelledby="contract-title">
              <div className={styles.flexDiv}>
                <h3 id="contract-title">{t("contractTitle")}</h3>
                <strong
                  className={
                    isContractActive(player.contract, currentDate)
                      ? styles.activeContract
                      : styles.inactiveContract
                  }
                >
                  {isContractActive(player.contract, currentDate)
                    ? t("active")
                    : currentDate < player.contract.startDate
                      ? t("upcoming")
                      : t("expired")}
                </strong>
              </div>
              {player.contract ? (
                <div className={styles.contractDetails}>
                  <span>
                    {formatDate(player.contract.startDate, locale)} –{" "}
                    {formatDate(player.contract.endDate, locale)}
                  </span>
                  <span>
                    {t("monthsRemaining", { count: remainingContractMonths })}
                  </span>
                  <span>
                    {t("salary", {
                      salary: formatMoney(player.contract.salary, 1, locale),
                    })}
                  </span>
                </div>
              ) : (
                <p className={styles.emptyMessage}>{t("noContract")}</p>
              )}
            </footer>
          )}
        </div>
      </article>
    </section>
  );
}
