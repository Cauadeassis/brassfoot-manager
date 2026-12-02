import { Player } from "../../../types/player";
import { Team } from "../../../types/team";
import useGameStore from "../../../stores/useGameStore";
import styles from "./takersPanel.module.css";
import { useTranslations } from "next-intl";

interface TakersPanelProps {
  teamId: string;
  starters: Pick<Player, "id" | "name">[];
  compact?: boolean;
  showHeading?: boolean;
}

const TAKER_ROLES: {
  roleKey: keyof Team["tactics"]["takers"];
  labelKey: "penalty" | "freeKick" | "corner";
}[] = [
  { roleKey: "penalty", labelKey: "penalty" },
  { roleKey: "freeKick", labelKey: "freeKick" },
  { roleKey: "corner", labelKey: "corner" },
];

export default function TakersPanel({
  teamId,
  starters,
  compact = false,
  showHeading = true,
}: TakersPanelProps) {
  const t = useTranslations("lineup");
  const team = useGameStore((state) => state.teams[teamId]);
  const changeTactics = useGameStore((state) => state.changeTactics);

  if (!team) return null;

  return (
    <div className={`${styles.takersPanel} ${compact ? styles.compact : ""}`}>
      {showHeading && <h4>{t("defineTakers")}</h4>}
      {TAKER_ROLES.map(({ roleKey, labelKey }) => {
        const label = t(labelKey);
        return (
        <label key={roleKey} className={styles.takersRow}>
          <span className={styles.takersLabel}>{label}</span>
          <select
            aria-label={t("takerFor", { label: label.toLowerCase() })}
            value={String(team.tactics.takers[roleKey] ?? "")}
            onChange={(event) =>
              changeTactics({
                teamId,
                payload: {
                  takers: {
                    ...team.tactics.takers,
                    [roleKey]: event.currentTarget.value,
                  },
                },
              })
            }
          >
            <option value="" disabled>
              {t("select")}
            </option>
            {starters.map((player) => (
              <option key={player.id} value={player.id}>
                {player.name}
              </option>
            ))}
          </select>
        </label>
        );
      })}
    </div>
  );
}
