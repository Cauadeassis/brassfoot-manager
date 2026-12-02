import React from "react";
import { Result } from "../../types/match";
import styles from "./lastMatches.module.css";
import { useTranslations } from "next-intl";

interface LastMatchesProps {
  results: Result[];
  size?: "small" | "large";
  showLabels?: boolean;
}

const resultLabels: Record<Result, string> = {
  win: "V",
  draw: "E",
  defeat: "D",
};

export default function LastMatches({
  results,
  size = "small",
  showLabels = false,
}: LastMatchesProps) {
  const t = useTranslations("lastMatches");
  const matches: (Result | undefined)[] = [
    ...results.slice(0, 5),
    ...Array(Math.max(0, 5 - results.length)).fill(undefined),
  ];

  return (
    <div className={`${styles.container} ${styles[size]}`}>
      {matches.map((result, index) => (
        <span
          key={`${result ?? "empty"}-${index}`}
          className={result ? styles[result] : styles.empty}
          title={result ? t(result) : t("noMatch")}
          aria-label={result ? t(result) : t("noMatch")}
        >
          {showLabels && result ? resultLabels[result] : null}
        </span>
      ))}
    </div>
  );
}
