"use client";

import { useMemo } from "react";
import styles from "./modifiersPanel.module.css";
import { Modifiers } from "../../../gameEngine/match/orchestrator";
import { AnimatedPercent } from "../../../hooks/AnimatedPercent";
import { useTranslations } from "next-intl";

interface TacticStat {
  label: string;
  value: number;
}

export default function ModifiersPanel({
  modifiers,
  className = "",
}: {
  modifiers: Modifiers;
  className?: string;
}) {
  const t = useTranslations("lineup");
  const stats = useMemo(
    () => [
      { label: t("possession"), value: modifiers.ownPossession },
      { label: t("attack"), value: modifiers.ownShots },
      { label: t("defense"), value: modifiers.opponentShots * -1 },
    ],
    [modifiers, t],
  );

  return (
    <div className={`${styles.tacticsPanel} ${className}`.trim()}>
      <h4>{t("modifiers")}</h4>
      {stats.map((stat) => {
        const roundedValue = Math.round(stat.value * 100);
        const isPositive = roundedValue > 0;
        const isNegative = roundedValue < 0;
        const valueClassName = [
          styles.tacticValue,
          isPositive ? styles.positive : "",
          isNegative ? styles.negative : "",
        ]
          .join(" ")
          .trim();

        return (
          <p key={stat.label} className={styles.tacticsRow}>
            <label>{stat.label}</label>
            <AnimatedPercent value={stat.value} className={valueClassName} />
          </p>
        );
      })}
    </div>
  );
}
