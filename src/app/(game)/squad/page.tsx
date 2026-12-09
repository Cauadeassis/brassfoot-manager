"use client";

import { useMemo } from "react";
import useGameStore from "../../../stores/useGameStore";
import SquadPlayerRow from "../../../components/rows/squadPlayer";
import { Position } from "../../../types/player";
import { Player } from "../../../types/player";
import { positionGroupOptions } from "../../../filters/selectOptions";
import {
  FormButton,
  FormInput,
  FormSelect,
  FiltersContainer,
} from "../../../filters/components";
import { playerSortOptions } from "../../../filters/selectOptions";
import SectionHeader from "../_components/sectionHeader";
import useFiltersStore from "../../../stores/useFilterStore";
import { getSquad } from "../../../gameEngine/team";
import styles from "./squad.module.css";
import { getLayoutMode } from "../dashboard/_components/matchList";
import { useTranslations } from "next-intl";
import Link from "next/link";

const POSITION_ORDER = ["GOL", "ZAG", "LD", "LE", "VOL", "MEI", "ATA"];
const POSITION_GROUPS: Record<PositionGroup, Position[]> = {
  attackers: ["CA", "PE", "PD"],
  goalkeepers: ["GK"],
  defenders: ["ZA", "LE", "LD"],
  midfielders: ["MC", "MD", "ME", "MA", "VOL"],
};

export type PositionGroup =
  "attackers" | "goalkeepers" | "defenders" | "midfielders";

const squadSorters: Record<string, (a: Player, b: Player) => number> = {
  position: (a, b) =>
    POSITION_ORDER.indexOf(a.position) - POSITION_ORDER.indexOf(b.position),
  overall: (a, b) => b.overall - a.overall,
  age: (a, b) => a.age - b.age,
};

export type LineupType = "all" | "starters" | "reserves";
const LINEUP_MODES: LineupType[] = ["all", "starters", "reserves"];

export default function Squad() {
  const t = useTranslations("squad");
  const tf = useTranslations("filters");
  const tg = useTranslations("game");
  const userTeamId = useGameStore((state) => state.userTeamId);
  const teams = useGameStore((state) => state.teams);
  const userTeam = userTeamId ? teams[userTeamId] : undefined;
  const { searchQuery, playerSort, positionGroup, lineupStatus } =
    useFiltersStore((state) => state.squadPage);
  const setFilter = useFiltersStore((state) => state.setFilter);
  const playersMap = useGameStore((state) => state.players);
  const squad = useMemo(
    () => (userTeam ? getSquad({ team: userTeam, playersMap }) : []),
    [playersMap, userTeam],
  );
  const startersId = useMemo(
    () => new Set(userTeam?.squad.starterIds || []),
    [userTeam?.squad.starterIds],
  );

  const filteredAndSortedSquad = useMemo(() => {
    const searchLower = searchQuery.toLowerCase();
    return [...squad]
      .filter((player) => {
        const matchesName = player.name.toLowerCase().includes(searchLower);
        const isStarter = startersId.has(player.id);
        const matchesStatus =
          lineupStatus === "all"
            ? true
            : lineupStatus === "starters"
              ? isStarter
              : !isStarter;
        const matchesGroup =
          positionGroup === "all"
            ? true
            : POSITION_GROUPS[positionGroup]?.includes(player.position);

        return matchesName && matchesStatus && matchesGroup;
      })
      .sort(squadSorters[playerSort] || squadSorters.position);
  }, [squad, searchQuery, playerSort, lineupStatus, positionGroup, startersId]);
  const handleCycleLineupFilter = () => {
    const currentIndex = LINEUP_MODES.indexOf(lineupStatus);
    const nextIndex = (currentIndex + 1) % LINEUP_MODES.length;
    setFilter("squadPage", "lineupStatus", LINEUP_MODES[nextIndex]);
  };
  const layoutMode = getLayoutMode({ cardWidth: 400 });

  if (!userTeamId) {
    return (
      <p className={styles.emptyState} role="status">
        {t("loading")}
      </p>
    );
  }

  if (!userTeam) {
    return (
      <div className={styles.emptyState} role="status">
        <p>{t("noCareer")}</p>
        <Link href="/" className="outline-button">
          {t("backToHome")}
        </Link>
      </div>
    );
  }
  const positionGroupKey = {
    attackers: "attackers",
    goalkeepers: "goalkeepers",
    defenders: "defenders",
    midfielders: "midfielders",
  } as const satisfies Record<
    PositionGroup,
    "attackers" | "goalkeepers" | "defenders" | "midfielders"
  >;
  const lineupLabel = (status: LineupType) =>
    status === "all"
      ? tf("allPlayers")
      : status === "starters"
        ? tf("starters")
        : tf("reserves");
  const additionalH3 = t("playerCount", {
    count: filteredAndSortedSquad.length,
    category:
      positionGroup === "all" ? "" : tf(positionGroupKey[positionGroup]),
  });

  return (
    <section className={styles.squadPage}>
      <SectionHeader
        title={t("title")}
        meta={[
          positionGroup !== "all"
            ? ` — ${tf(positionGroupKey[positionGroup])}`
            : null,
          lineupStatus !== "all" ? ` — ${lineupLabel(lineupStatus)}` : null,
        ]}
      />
      {userTeam.type === "national" && (
        <Link href="/convocation" className="green-button">
          {tg("convocation")}
        </Link>
      )}

      <FiltersContainer>
        <FormInput
          placeholder={t("searchPlayer")}
          value={searchQuery}
          onChange={(event) =>
            setFilter("squadPage", "searchQuery", event.target.value)
          }
        />

        <FormSelect
          value={playerSort}
          options={playerSortOptions}
          onChange={(event) =>
            setFilter(
              "squadPage",
              "playerSort",
              event.target.value as "overall" | "position" | "age",
            )
          }
        />

        <FormSelect
          value={positionGroup}
          options={positionGroupOptions}
          onChange={(event) => {
            setFilter(
              "squadPage",
              "positionGroup",
              event.target.value as PositionGroup | "all",
            );
          }}
        />

        <FormButton type="button" onClick={handleCycleLineupFilter}>
          {lineupLabel(lineupStatus)}
        </FormButton>
      </FiltersContainer>
      <h3>{additionalH3}</h3>
      <div className="elenco-lista" aria-live="polite">
        {filteredAndSortedSquad.length === 0 ? (
          <p className={`text-muted ${styles.emptyState}`}>{t("noPlayers")}</p>
        ) : (
          filteredAndSortedSquad.map((player) => (
            <SquadPlayerRow
              key={player.id}
              player={player}
              isStarter={startersId.has(player.id)}
              shirtNumber={userTeam.squad.playerShirts[player.id]}
              uniformDesign={userTeam.uniformDesign}
              showAction={userTeam.type === "club"}
              layoutMode={layoutMode}
            />
          ))
        )}
      </div>
    </section>
  );
}
