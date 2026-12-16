"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { getSquad } from "../../../gameEngine/team";
import useGameStore from "../../../stores/useGameStore";
import FootballField from "../../footballField";
import SquadPlayerRow from "../../rows/squadPlayer";
import TakersPanel from "../../panels/Takers";
import TacticsPanel from "../../panels/Tactics";
import styles from "./halfTimeTactics.module.css";
import ModifiersPanel from "../../panels/Modifiers";
import { getTeamBaseModifiers } from "../../../gameEngine/match/orchestrator";

interface HalfTimeTacticsProps {
  teamId: string;
  onResume: () => void;
}

export default function HalfTimeTactics({
  teamId,
  onResume,
}: HalfTimeTacticsProps) {
  const t = useTranslations("match");
  const team = useGameStore((state) => state.teams[teamId]);
  const playersMap = useGameStore((state) => state.players);
  const squad = useMemo(
    () => (team ? getSquad({ team, playersMap }) : []),
    [playersMap, team],
  );
  const modifiers = useMemo(() => {
    return getTeamBaseModifiers({
      formation: team.tactics.formation,
      style: team.tactics.style,
    });
  }, [team?.tactics.formation, team?.tactics.style]);
  const starters = useMemo(() => {
    if (!team) return [];
    return team.squad.starterIds
      .map((playerId) => squad.find((player) => player.id === playerId))
      .filter((player) => player !== undefined);
  }, [squad, team]);
  const reserves = useMemo(() => {
    if (!team) return [];
    const starterIds = new Set(team.squad.starterIds);
    return squad.filter((player) => !starterIds.has(player.id));
  }, [squad, team]);

  if (!team) return null;

  return (
    <section
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="half-time-title"
    >
      <article className={styles.panel}>
        <header className={styles.header}>
          <h2 id="half-time-title">{t("halfTime")}</h2>
          <span>45&apos;</span>
        </header>

        <div className={styles.topControls}>
          <TacticsPanel teamId={teamId} display="column" />
          <ModifiersPanel modifiers={modifiers} />
          <TakersPanel
            teamId={teamId}
            starters={starters}
            showHeading={false}
          />
        </div>

        <div className={styles.squadLayout}>
          <FootballField
            team={team}
            playersMap={playersMap}
            mode="mini"
            shirtLabelMode="position"
          />

          <section
            className={styles.benchSection}
            aria-label={t("substitutes")}
          >
            <div className={styles.benchList}>
              {reserves.length === 0 ? (
                <p className={styles.emptyBench}>{t("noReserves")}</p>
              ) : (
                reserves.map((player) => (
                  <SquadPlayerRow
                    key={player.id}
                    player={player}
                    shirtNumber={team.squad.playerShirts[player.id]}
                    uniformDesign={team.uniformDesign}
                    teamType={team.type}
                    layoutMode="compact"
                  />
                ))
              )}
            </div>
          </section>
        </div>

        <footer className={styles.footer}>
          <button
            type="button"
            className={`green-button ${styles.resumeButton}`}
            onClick={onResume}
          >
            {t("startSecondHalf")}
          </button>
        </footer>
      </article>
    </section>
  );
}
