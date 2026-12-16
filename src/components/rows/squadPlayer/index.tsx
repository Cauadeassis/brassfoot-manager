"use client";

import { formatMoney } from "../../../utils";
import useGameStore from "../../../stores/useGameStore";
import { Player } from "../../../types/player";
import styles from "./squadPlayer.module.css";
import {
  PositionBadge,
  NationalityBadge,
  OverallBadge,
  TeamBadge,
} from "../../badges";
import { LayoutMode } from "../../../app/(game)/transfers/page";
import MobilePlayerCard from "../mobilePlayer";
import ShirtIcon, { Uniform } from "../../football-badges/shirts";
import useUIStore from "../../../stores/useUIStore";
import { useLocale, useTranslations } from "next-intl";
import { TeamType } from "../../../types/team";

interface SquadPlayerRowProps {
  player: Player;
  isStarter?: boolean;
  teamType: TeamType;
  shirtNumber?: number;
  uniformDesign: Uniform;
  layoutMode?: LayoutMode;
}

export default function SquadPlayerRow({
  player,
  isStarter = false,
  teamType,
  shirtNumber,
  uniformDesign,
  layoutMode = "desktop",
}: SquadPlayerRowProps) {
  const t = useTranslations("player");
  const tl = useTranslations("lineup");
  const tr = useTranslations("teamRows");
  const locale = useLocale();
  const toggleTransferListing = useGameStore(
    (state) => state.toggleTransferListing,
  );
  const teams = useGameStore((state) => state.teams);
  const currentTeam = player.currentTeamId
    ? teams[player.currentTeamId]
    : undefined;
  const openPlayerModal = useUIStore((state) => state.openPlayerModal);
  const handleTransferListingClick = () => {
    if (toggleTransferListing) toggleTransferListing(player.id);
    else
      console.warn(
        `Ação de listagem não mapeada para o jogador: ${player.name}`,
      );
  };
  const showAction = teamType === "club";
  const replaceNationalityWithTeam = teamType === "national";
  const transferListingLabel = player.market?.isTransferListed
    ? t("removeFromTransferList")
    : t("addToTransferList");
  if (layoutMode === "card") {
    return (
      <MobilePlayerCard
        player={player}
        shirtNumber={shirtNumber}
        uniformDesign={uniformDesign}
        topRightContent={
          isStarter && (
            <span className={styles.starterTag}>{tl("starter")}</span>
          )
        }
        nationalityReplacement={
          replaceNationalityWithTeam && currentTeam ? (
            <TeamBadge
              teamShield={currentTeam.shield}
              teamName={currentTeam.name}
              teamId={currentTeam.id}
              isMobile={true}
            />
          ) : undefined
        }
        customValue={
          showAction && (
            <span className={styles.value}>
              {formatMoney(player.value, 1, locale)}
            </span>
          )
        }
        actionButton={
          showAction
            ? {
                action: handleTransferListingClick,
                type: "sell",
                label: transferListingLabel,
              }
            : undefined
        }
      />
    );
  }

  const isCompact = layoutMode === "compact";
  const rowClasses = [
    styles.playerRow,
    isCompact ? styles.compact : "",
    isStarter ? styles.starter : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div
      className={`${rowClasses} ${layoutMode}`}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest("button, a, input, select, textarea")
        ) {
          return;
        }
        openPlayerModal(player.id);
      }}
    >
      <span>
        <PositionBadge position={player.position} isMobile={isCompact} />
      </span>

      {shirtNumber !== undefined && (
        <ShirtIcon label={String(shirtNumber)} uniform={uniformDesign} />
      )}
      <button
        type="button"
        className={styles.playerNameButton}
        onClick={() => openPlayerModal(player.id)}
        aria-label={tr("viewPlayer", { name: player.name })}
      >
        <span className={styles.name}>
          {player.name}
          {!isCompact && isStarter && <span>{tl("starter")}</span>}
        </span>
      </button>
      <span className={styles.age}>{player.age}</span>
      {replaceNationalityWithTeam && currentTeam ? (
        <TeamBadge
          teamShield={currentTeam.shield}
          teamName={currentTeam.name}
          teamId={currentTeam.id}
        />
      ) : (
        <NationalityBadge nationality={player.nationality} />
      )}
      <OverallBadge overall={player.overall} />

      {showAction && (
        <>
          <span
            className={`${styles.value}`}
            onClick={
              isCompact
                ? (event) => {
                    event.stopPropagation();
                    handleTransferListingClick();
                  }
                : undefined
            }
            title={
              isCompact
                ? `Clique para ${transferListingLabel.toLowerCase()}`
                : undefined
            }
          >
            {formatMoney(player.value, 1, locale)}
          </span>
          {!isCompact && (
            <button
              type="button"
              className={styles.sellButton}
              onClick={handleTransferListingClick}
            >
              {transferListingLabel}
            </button>
          )}
        </>
      )}
    </div>
  );
}
