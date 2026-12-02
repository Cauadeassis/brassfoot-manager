"use client";

import { ChangeEvent } from "react";
import { FormationType } from "../../../data/formations";
import {
  formationOptions,
  playStyleOptions,
} from "../../../filters/selectOptions";
import { FormSelect } from "../../../filters/components";
import useGameStore from "../../../stores/useGameStore";
import { PlayStyle } from "../../../types/team";
import styles from "./tacticsPanel.module.css";
import { useTranslations } from "next-intl";

interface TacticsPanelProps {
  teamId: string;
  display?: "flex" | "column";
}

export default function TacticsPanel({
  teamId,
  display = "flex",
}: TacticsPanelProps) {
  const t = useTranslations("lineup");
  const team = useGameStore((state) => state.teams[teamId]);
  const changeTactics = useGameStore((state) => state.changeTactics);

  if (!team) return null;

  const handleFormationChange = (event: ChangeEvent<HTMLSelectElement>) => {
    changeTactics({
      teamId,
      payload: { formation: event.currentTarget.value as FormationType },
    });
  };

  const handleStyleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    changeTactics({
      teamId,
      payload: { style: event.currentTarget.value as PlayStyle },
    });
  };

  return (
    <div
      className={`${styles.tacticsControls} ${styles[display]}`}
      aria-label={t("tacticsLabel")}
    >
      <FormSelect
        aria-label={t("formation")}
        value={team.tactics.formation}
        options={formationOptions}
        onChange={handleFormationChange}
      />
      <FormSelect
        aria-label={t("playStyle")}
        value={team.tactics.style}
        options={playStyleOptions}
        onChange={handleStyleChange}
      />
    </div>
  );
}
