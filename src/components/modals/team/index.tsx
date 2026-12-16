"use client";

import { useEffect, useMemo, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CompetitionId } from "../../../types/competition";
import { Match, Result } from "../../../types/match";
import { AppLocale } from "../../../i18n/locale";
import useGameStore from "../../../stores/useGameStore";
import useUIStore from "../../../stores/useUIStore";
import { getCompetitionName } from "../../../filters/labels";
import { getMatchResult } from "../../../gameEngine/match/progression";
import { getLastMatches } from "../../../gameEngine/match/state";
import { getTeamPosition } from "../../../gameEngine/managers/standings";
import { getTeamBaseModifiers } from "../../../gameEngine/match/orchestrator";
import { getMonthlyPayroll } from "../../../gameEngine/payroll";
import { formatMoney, overallLimits } from "../../../utils";
import { Icon } from "../../../app/components";
import { OverallBadge, PositionBadge } from "../../badges";
import FootballField from "../../footballField";
import LastMatches from "../../lastMatches";
import ModifiersPanel from "../../panels/Modifiers";
import styles from "./team.module.css";
import { getTeamName, getTeamDescription } from "../../../i18n/teams";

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

function getTeamMatchResult(match: Match, teamId: string): Result {
  return getMatchResult({
    scoredGoals:
      match.homeTeamId === teamId ? match.goals.home : match.goals.away,
    concededGoals:
      match.homeTeamId === teamId ? match.goals.away : match.goals.home,
  });
}

function formatMatchDate(date: string, locale: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(locale).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}

export default function TeamModal() {
  const locale = useLocale();
  const t = useTranslations("team");
  const modalRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const teamId = useUIStore((state) => state.activeTeamId);
  const closeTeamModal = useUIStore((state) => state.closeTeamModal);
  const openPlayerModal = useUIStore((state) => state.openPlayerModal);
  const calendar = useGameStore((state) => state.calendar);
  const competitionHistory = useGameStore((state) => state.competitionHistory);
  const season = useGameStore((state) => state.season);
  const currentDate = useGameStore((state) => state.currentDate);
  const teams = useGameStore((state) => state.teams);
  const players = useGameStore((state) => state.players);
  const team = teamId ? teams[teamId] : undefined;

  const reservePlayers = useMemo(() => {
    if (!team) return [];
    const starterIds = new Set(team.squad.starterIds);
    return team.squad.playerIds
      .map((playerId) => players[playerId])
      .filter(
        (player) =>
          player &&
          player.currentTeamId === team.id &&
          !starterIds.has(player.id),
      )
      .sort((first, second) => second.overall - first.overall);
  }, [players, team]);

  const lastMatches = useMemo(() => {
    if (!team) return [];
    const currentSeasonMatches = getLastMatches({
      calendar,
      targetTeamId: team.id,
      desiredQuantity: 5,
    });
    const currentMatchIds = new Set(currentSeasonMatches.map(({ id }) => id));
    const archivedMatches = Object.values(competitionHistory ?? {})
      .flatMap((competitions) =>
        competitions.flatMap((competition) => competition.matches.flat()),
      )
      .filter(
        (match) =>
          match.simulated &&
          !currentMatchIds.has(match.id) &&
          (match.homeTeamId === team.id || match.awayTeamId === team.id),
      );

    return [...currentSeasonMatches, ...archivedMatches]
      .sort((first, second) => second.date.localeCompare(first.date))
      .slice(0, 5);
  }, [calendar, competitionHistory, team]);

  const modifiers = useMemo(() => {
    if (!team) return null;
    return getTeamBaseModifiers({
      formation: team.tactics.formation,
      style: team.tactics.style,
    });
  }, [team]);

  useEffect(() => {
    if (!teamId) return;

    const previousOverflow = document.body.style.overflow;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !useUIStore.getState().activePlayerId
      ) {
        event.preventDefault();
        closeTeamModal();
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
  }, [closeTeamModal, teamId]);

  if (!teamId || !team || !modifiers) return null;

  const leagueId =
    `${team.nationality}_league_${team.division}` as CompetitionId;
  const leaguePosition =
    team.type === "club"
      ? getTeamPosition({
          teams: Object.values(teams),
          teamId: team.id,
          competitionId: leagueId,
          season,
          division: team.division,
        })
      : 0;
  const leagueStats = team.history?.[`${season}_${leagueId}`];
  const leagueName = getCompetitionLabel(leagueId, locale, t("nationalLeague"));
  const trophyEntries = Object.entries(team.trophies ?? {})
    .filter(([, years]) => years && years.length > 0)
    .sort(([first], [second]) => first.localeCompare(second));
  const results = lastMatches.map((match) =>
    getTeamMatchResult(match, team.id),
  );
  const overallColor =
    overallLimits.find(({ min }) => team.overall >= min)?.color || "";

  return (
    <section
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-modal-title"
      onKeyDown={(event) => {
        if (event.key !== "Tab" || useUIStore.getState().activePlayerId) {
          return;
        }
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
        if (event.target === event.currentTarget) closeTeamModal();
      }}
    >
      <article className={styles.modal} ref={modalRef}>
        <header className={styles.header}>
          <Icon name={team.shield} className={styles.shield} />
          <div className={styles.identity}>
            <h2 id="team-modal-title">{getTeamName(team, locale as AppLocale)}</h2>
            <div className={styles.identityMeta}>
              <span className={overallColor}>
                {t("overall")}: <OverallBadge overall={team.overall} />
              </span>
              {team.type === "club" && (
                <span>
                  {leaguePosition > 0 && leagueStats?.matchesPlayed
                    ? t("leaguePosition", {
                        position: leaguePosition,
                        competition: leagueName,
                      })
                    : t("unranked", { competition: leagueName })}
                </span>
              )}
            </div>
            <p>{getTeamDescription(team, locale as AppLocale)}</p>
          </div>
          <button
            type="button"
            ref={closeButtonRef}
            className={styles.closeButton}
            onClick={closeTeamModal}
            aria-label={t("close")}
            title={t("close")}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>

        <div className={styles.content}>
          <main className={styles.main}>
            <section className={styles.section}>
              <h3>{t("recentMatches")}</h3>
              <LastMatches results={results} size="large" showLabels />
              {lastMatches.length === 0 ? (
                <p className={styles.emptyMessage}>{t("noMatches")}</p>
              ) : (
                <div className={styles.matchList}>
                  {lastMatches.map((match) => {
                    const opponentId =
                      match.homeTeamId === team.id
                        ? match.awayTeamId
                        : match.homeTeamId;
                    const opponent = teams[opponentId];
                    const score =
                      match.homeTeamId === team.id
                        ? `${match.goals.home} – ${match.goals.away}`
                        : `${match.goals.away} – ${match.goals.home}`;
                    return (
                      <div className={styles.matchRow} key={match.id}>
                        <time dateTime={match.date}>
                          {formatMatchDate(match.date, locale)}
                        </time>
                        <span>{opponent?.name ?? t("unknownTeam")}</span>
                        <strong>{score}</strong>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {team.type === "club" && (
              <section className={styles.section}>
                <h3>{t("finances")}</h3>
                <div className={styles.financeGrid}>
                  <div className={styles.dataCard}>
                    <span>{t("netWorth")}</span>
                    <strong
                      className={team.money >= 0 ? "green-color" : "red-color"}
                    >
                      {formatMoney(team.money, 1, locale)}
                    </strong>
                  </div>
                  <div className={styles.dataCard}>
                    <span>{t("monthlyExpenses")}</span>
                    <strong className="red-color">
                      {formatMoney(
                        getMonthlyPayroll({ team, players, currentDate }),
                        1,
                        locale,
                      )}
                    </strong>
                    <small>{t("monthlyPayroll")}</small>
                  </div>
                </div>
              </section>
            )}

            <section className={styles.section}>
              <h3>{t("trophies")}</h3>
              {trophyEntries.length === 0 ? (
                <p className={styles.emptyMessage}>{t("noTrophies")}</p>
              ) : (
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
                          .sort((first, second) => second - first)
                          .join(", ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className={styles.section}>
              <h3>{t("reserves", { count: reservePlayers.length })}</h3>
              {reservePlayers.length === 0 ? (
                <p className={styles.emptyMessage}>{t("noReserves")}</p>
              ) : (
                <div className={styles.roster}>
                  {reservePlayers.map((player) => (
                    <button
                      type="button"
                      className={styles.playerRow}
                      key={player.id}
                      onClick={() => openPlayerModal(player.id)}
                      aria-label={t("viewPlayer", { name: player.name })}
                    >
                      <span className={styles.playerName}>{player.name}</span>
                      <PositionBadge position={player.position} />
                      <OverallBadge overall={player.overall} />
                    </button>
                  ))}
                </div>
              )}
            </section>
          </main>

          <aside className={styles.sidebar}>
            <FootballField team={team} playersMap={players} mode="mini" />
            <ModifiersPanel modifiers={modifiers} />
          </aside>
        </div>
      </article>
    </section>
  );
}
