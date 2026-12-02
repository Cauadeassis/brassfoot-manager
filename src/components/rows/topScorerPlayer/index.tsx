"use client";

import { memo } from "react";
import { ScorerPlayer } from "../../../app/(game)/topScorers/page";
import { TeamBadge, PositionBadge } from "../../badges";
import styles from "./topScorerPlayer.module.css";
import MobilePlayerCard from "../mobilePlayer";
import { LayoutMode } from "../../../app/(game)/transfers/page";
import useUIStore from "../../../stores/useUIStore";
import { useTranslations } from "next-intl";

interface TopScorerRowProps {
  scorerPlayer: ScorerPlayer;
  index: number;
  layoutMode?: LayoutMode;
}

function TopScorerRow({
  scorerPlayer,
  index,
  layoutMode = "desktop",
}: TopScorerRowProps) {
  const tp = useTranslations("player");
  const tr = useTranslations("teamRows");
  const openPlayerModal = useUIStore((state) => state.openPlayerModal);
  const stats = scorerPlayer.activeStats;
  const isAttacker = stats.role === "attacker";
  if (layoutMode === "card") {
    return (
      <MobilePlayerCard
        player={scorerPlayer}
        topRightContent={
          <TeamBadge
            teamShield={scorerPlayer.teamShield}
            teamName={scorerPlayer.teamName}
            isMobile={true}
          />
        }
        customValue={
          <div className={styles.mobileStatsGroup}>
            {isAttacker ? (
              <>
                {stats.goals > 0 && (
                  <span className={styles.playerGoals}>
                    {tp("goals", { count: stats.goals })}
                  </span>
                )}
                {stats.assists > 0 && (
                  <span className={styles.playerAssists}>
                    {tp("assists", { count: stats.assists })}
                  </span>
                )}
              </>
            ) : (
              <span className={styles.playerGoals}>
                {tp("saves", { count: stats.defenses })}
              </span>
            )}
          </div>
        }
      />
    );
  }

  return (
    <tr
      className={styles.scorerRow}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest("button, a, input, select, textarea")
        ) {
          return;
        }
        openPlayerModal(scorerPlayer.id);
      }}
    >
      <td className="dim-color">{index + 1}</td>
      <td>
        <button
          type="button"
          className={styles.playerNameButton}
          onClick={() => openPlayerModal(scorerPlayer.id)}
          aria-label={tr("viewPlayer", { name: scorerPlayer.name })}
        >
          {scorerPlayer.name}
        </button>
      </td>
      <td>
        <TeamBadge
          teamShield={scorerPlayer.teamShield}
          teamName={scorerPlayer.teamName}
          isMobile={layoutMode === "desktop" ? false : true}
        />
      </td>
      <td>
        <PositionBadge
          position={scorerPlayer.position}
          isMobile={layoutMode === "desktop" ? false : true}
        />
      </td>
      <td>{stats.matchesPlayed}</td>
      {isAttacker && (
        <>
          <td className={styles.playerGoals}>{stats.goals}</td>
          <td>{stats.assists}</td>
        </>
      )}
      {!isAttacker && <td>{stats.defenses}</td>}
    </tr>
  );
}

export default memo(TopScorerRow);
