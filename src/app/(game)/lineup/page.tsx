"use client";
import React, { useMemo, useState } from "react";
import useGameStore from "../../../stores/useGameStore";
import SquadPlayerRow from "../../../components/rows/squadPlayer";
import styles from "./lineup.module.css";
import { FiltersContainer, FormButton } from "../../../filters/components";
import TakersPanel from "../../../components/panels/Takers";
import SectionHeader from "../_components/sectionHeader";
import { getSquad } from "../../../gameEngine/team";
import { getTeamBaseModifiers } from "../../../gameEngine/match/orchestrator";
import { SubstitutionLog } from "./components";
import FootballField from "../../../components/footballField";
import useFootballFieldData from "../../../components/footballField/useFootballFieldData";
import ModifiersPanel from "../../../components/panels/Modifiers";
import TacticsPanel from "../../../components/panels/Tactics";
import { getLayoutMode } from "../dashboard/_components/matchList";
import { Player } from "../../../types/player";
import { useTranslations } from "next-intl";
export default function Lineup() {
  const t = useTranslations("lineup");
  const [shirtLabelMode, setShirtLabelMode] = useState<"number" | "position">(
    "number",
  );
  const userTeamId = useGameStore((state) => state.userTeamId);
  const userTeam = useGameStore((state) => state.teams[userTeamId!]);
  const playersMap = useGameStore((state) => state.players);

  const squad = useMemo(() => {
    if (!userTeam) return [];
    return getSquad({ team: userTeam, playersMap });
  }, [userTeam, playersMap]);

  const benchPlayers = useMemo(() => {
    if (!userTeam) return [];
    const startersSet = new Set(userTeam.squad.starterIds);
    return squad.filter((player) => !startersSet.has(player.id));
  }, [squad, userTeam?.squad.starterIds]);

  const startersList = useMemo(() => {
    if (!userTeam) return [];
    return userTeam.squad.starterIds
      .map((id) => squad.find((player) => player.id === id))
      .filter((player): player is Player => Boolean(player));
  }, [squad, userTeam?.squad.starterIds]);

  const modifiers = useMemo(() => {
    if (!userTeam) return null;
    return getTeamBaseModifiers({
      formation: userTeam.tactics.formation,
      style: userTeam.tactics.style,
    });
  }, [userTeam?.tactics.formation, userTeam?.tactics.style]);

  const layoutMode = getLayoutMode({ cardWidth: 300 });

  const { substitutionEvents } = useFootballFieldData({
    team: userTeam,
    playersMap,
  });

  if (!userTeamId || !userTeam || !modifiers) {
    return <p>{t("loading")}</p>;
  }

  const toggleShirtLabelMode = () => {
    setShirtLabelMode((currentMode) =>
      currentMode === "number" ? "position" : "number",
    );
  };

  return (
    <section className={styles.lineupSection}>
      <SectionHeader title={t("title")} meta={[t("tactics")]} />
      <FiltersContainer>
        <TacticsPanel teamId={userTeamId} />
        <FormButton
          type="button"
          aria-label={t("displayCurrent", {
            mode: shirtLabelMode === "number" ? t("number") : t("position"),
          })}
          title={t("switchDisplay", {
            mode: shirtLabelMode === "number" ? t("position") : t("number"),
          })}
          onClick={toggleShirtLabelMode}
        >
          {shirtLabelMode === "number" ? t("number") : t("position")}
        </FormButton>
      </FiltersContainer>
      <div className={styles.fieldRow}>
        <aside>
          <ModifiersPanel modifiers={modifiers} />
          <SubstitutionLog events={substitutionEvents} />
        </aside>
        <FootballField
          team={userTeam}
          playersMap={playersMap}
          shirtLabelMode={shirtLabelMode}
        />
        <aside>
          <TakersPanel teamId={userTeamId} starters={startersList} />
        </aside>
      </div>
      <h3>{t("bench")}</h3>
      <div className="elenco-lista">
        {benchPlayers.length === 0 ? (
          <p className="text-muted">{t("noBench")}</p>
        ) : (
          benchPlayers.map((player) => (
            <SquadPlayerRow
              key={player.id}
              player={player}
              shirtNumber={userTeam.squad.playerShirts[player.id]}
              uniformDesign={userTeam.uniformDesign}
              teamType={userTeam.type}
              layoutMode={layoutMode}
            />
          ))
        )}
      </div>
    </section>
  );
}
