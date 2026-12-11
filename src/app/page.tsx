"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { listSaves } from "../stores/saveRepository";
import useUIStore from "../stores/useUIStore";
import styles from "./home.module.css";

type SaveAvailability = "loading" | "available" | "empty" | "error";

export default function HomePage() {
  const router = useRouter();
  const t = useTranslations("home");
  const tc = useTranslations("common");
  const openSettingsModal = useUIStore((state) => state.openSettingsModal);
  const [saveAvailability, setSaveAvailability] =
    useState<SaveAvailability>("loading");

  const refreshSaves = useCallback(async () => {
    setSaveAvailability("loading");
    try {
      const saves = await listSaves();
      setSaveAvailability(saves.length > 0 ? "available" : "empty");
    } catch (error) {
      console.error(t("saveListError"), error);
      setSaveAvailability("error");
    }
  }, []);

  useEffect(() => {
    void refreshSaves();
  }, [refreshSaves]);

  const openSavesModal = useUIStore((state) => state.openSavesModal);

  const handlePlay = () => {
    if (saveAvailability === "empty") {
      router.push("/new-game");
      return;
    }
    openSavesModal();
  };

  return (
    <main className={styles.homePage}>
      <header className={styles.header}>
        <h1>{t("title")}</h1>
      </header>

      <nav className={styles.actions} aria-label={t("menuLabel")}>
        {saveAvailability === "loading" && (
          <p className={styles.status} role="status">
            {t("checkingSaves")}
          </p>
        )}

        {saveAvailability === "error" && (
          <div className={styles.statusBlock} role="alert">
            <p>{t("saveAccessError")}</p>
            <button
              type="button"
              className={`${styles.actionButton} outline-button`}
              onClick={() => void refreshSaves()}
            >
              {tc("tryAgain")}
            </button>
          </div>
        )}

        {(saveAvailability === "empty" || saveAvailability === "available") && (
          <button
            type="button"
            className={`${styles.actionButton} green-button`}
            onClick={handlePlay}
          >
            {t("play")}
          </button>
        )}
        <button
          type="button"
          className={`${styles.actionButton} outline-button`}
          onClick={openSettingsModal}
        >
          {t("settings")}
        </button>
      </nav>
    </main>
  );
}
