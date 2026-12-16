import { Team } from "../types/team";
import React from "react";
import { OverallBadge, SerieBadge } from "../components/badges";
import styles from "./new-game/selector.module.css";
import { getSpriteId } from "../utils";
import { useLocale } from "next-intl";
import { AppLocale } from "../i18n/locale";
import { getTeamName, getTeamDescription } from "../i18n/teams";

interface TeamCardProps {
  team: Team;
  onClick: (team: Team) => void;
}

const TeamCard = ({ team, onClick }: TeamCardProps) => {
  const locale = useLocale() as AppLocale;
  const handleClick = () => onClick(team);
  return (
    <button className={styles.card} onClick={handleClick}>
      <Icon name={team.shield} className={styles.shieldIcon} />
      <h2>{getTeamName(team, locale)}</h2>
      <OverallBadge overall={team.overall} />
      {team.type === "club" && <SerieBadge serie={team.division} />}
    </button>
  );
};

interface IconProps {
  name: string;
  className?: string;
}

export function Icon({ name, className = "" }: IconProps) {
  const spriteId = getSpriteId(name);
  return (
    <svg className={className} aria-hidden="true">
      <use href={`/sprite.svg#${spriteId.toLowerCase()}`} />
    </svg>
  );
}

export default React.memo(TeamCard);
