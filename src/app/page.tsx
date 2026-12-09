"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { getMostRecentSave, listSaves } from "../stores/saveRepository";
import useGameStore from "../stores/useGameStore";
import useUIStore from "../stores/useUIStore";
import { toast } from "../stores/useToastStore";
import { grantGameSession } from "../gameSession";
import styles from "./home.module.css";

type SaveAvailability = "loading" | "available" | "empty" | "error";

export default function HomePage() {
  const router = useRouter();
  const t = useTranslations("home");
  const tc = useTranslations("common");
  const openSettingsModal = useUIStore((state) => state.openSettingsModal);
  const [saveAvailability, setSaveAvailability] =
    useState<SaveAvailability>("loading");
  const [isContinuing, setIsContinuing] = useState(false);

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

  const handleContinue = async () => {
    setIsContinuing(true);
    try {
      const save = await getMostRecentSave();
      if (!save) {
        setSaveAvailability("empty");
        return;
      }

      const loaded = await useGameStore.getState().loadSave(save.slotId);
      if (!loaded) {
        setSaveAvailability("empty");
        return;
      }
      grantGameSession();
      router.push("/dashboard");
    } catch (error) {
      console.error(t("continueError"), error);
      toast({
        message: t("continueError"),
        type: "error",
      });
    } finally {
      setIsContinuing(false);
    }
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

        {saveAvailability === "empty" && (
          <button
            type="button"
            className={`${styles.actionButton} green-button`}
            onClick={() => router.push("/new-game")}
          >
            {t("play")}
          </button>
        )}

        {saveAvailability === "available" && (
          <>
            <button
              type="button"
              className={`${styles.actionButton} green-button`}
              onClick={handleContinue}
              disabled={isContinuing}
            >
              {isContinuing ? tc("loading") : t("continue")}
            </button>
            <button
              type="button"
              className={`${styles.actionButton} outline-button`}
              onClick={() => router.push("/new-game")}
            >
              {t("newGame")}
            </button>
            <button
              type="button"
              className={`${styles.actionButton} outline-button`}
              onClick={() => router.push("/saves")}
            >
              {tc("load")}
            </button>
          </>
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
