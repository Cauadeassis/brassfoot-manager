import NATIONALITIES_DATA from "../../data/nationalities";
import getPositionsData from "../../gameEngine/generators/positions";
import { getOverallLabel } from "../../utils";
import { Position } from "../../types/player";
import { Division } from "../../types/team";
import { Nationality } from "../../data/nationalities";
import styles from "./badges.module.css";
import useGameStore from "../../stores/useGameStore";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "../../app/components";
import { useLocale } from "next-intl";
import type { AppLocale } from "../../i18n/locale";
import { useTranslations } from "next-intl";
import useUIStore from "../../stores/useUIStore";
import {
  getTeamName,
  getTeamNameByKey,
} from "../../i18n/teams";
interface PositionBadgeProps {
  position: Position;
  isMobile?: boolean;
}
interface OverallBadgeProps {
  overall: number;
}
interface NationalityBadgeProps {
  nationality: Nationality;
}
interface TeamBadgeProps {
  isMobile?: boolean;
  teamShield: string;
  teamName: string;
  showName?: boolean;
  teamId?: string;
}

interface SerieBadgeProps {
  serie: Division;
}

export function PositionBadge({
  position,
  isMobile = false,
}: PositionBadgeProps) {
  const modality = useGameStore((state) => state.modality);
  const locale = useLocale() as AppLocale;
  const POSITIONS_DATA = useMemo(() => {
    return getPositionsData(modality, locale);
  }, [locale, modality]);
  if (!modality) return null;
  const data = POSITIONS_DATA[position];
  if (!data) return null;
  return (
    <span className={`${data.color} ${styles.positionBadge}`}>
      <span>{isMobile ? position : data.label.singular}</span>
    </span>
  );
}
export function SerieBadge({ serie }: SerieBadgeProps) {
  const t = useTranslations("common");
  return (
    <span className={`${styles.serie} ${styles[serie]}`}>
      <span>{t("series")} </span>
      {serie}
    </span>
  );
}

export function OverallBadge({ overall }: OverallBadgeProps) {
  const overallLabel = getOverallLabel(overall);
  return (
    <span className={`${styles.overall} ${styles[overallLabel]}`}>
      {overall}
    </span>
  );
}

export function NationalityBadge({ nationality }: NationalityBadgeProps) {
  const flag = NATIONALITIES_DATA[nationality]?.flag;
  if (!flag) return null;
  return <Icon name={flag} className={styles.nationalityFlag} />;
}

export function TeamBadge({
  teamShield,
  teamName,
  showName = true,
  isMobile = false,
  teamId,
}: TeamBadgeProps) {
  const openTeamModal = useUIStore((state) => state.openTeamModal);
  const t = useTranslations("teamRows");
  const locale = useLocale() as AppLocale;
  const teams = useGameStore((state) => state.teams);
  const team = teamId ? teams[teamId] : undefined;
  const translatedName = team
    ? getTeamName(team, locale)
    : getTeamNameByKey(teamName, teamName, "club", locale);
  const content = (
    <>
      <Icon name={teamShield} className={styles.shieldIcon} />
      {!isMobile && showName && <span className={styles.teamName}>{translatedName}</span>}
    </>
  );
  if (!teamId) return <div className={styles.teamContainer}>{content}</div>;

  return (
    <button
      type="button"
      className={`${styles.teamContainer} ${styles.teamButton}`}
      onClick={() => openTeamModal(teamId)}
      aria-label={t("viewTeam", { name: translatedName })}
    >
      {content}
    </button>
  );
}
