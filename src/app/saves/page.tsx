"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  getMostRecentSave,
  listSaves,
  MANUAL_SAVE_SLOTS,
  type GameSaveRecord,
  type ManualSaveSlot,
  type SaveSlotId,
} from "../../stores/saveRepository";
import useGameStore from "../../stores/useGameStore";
import { toast } from "../../stores/useToastStore";
import styles from "./saves.module.css";

function formatGameDate(date: string, locale: string): string {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;
  return new Intl.DateTimeFormat(locale).format(
    new Date(year, month - 1, day),
  );
}

function formatSaveDate(date: string, locale: string): string {
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? date
    : new Intl.DateTimeFormat(locale, {
        dateStyle: "short",
        timeStyle: "short",
      }).format(parsedDate);
}

export default function SavesPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("saves");
  const tc = useTranslations("common");
  const [saves, setSaves] = useState<GameSaveRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [busySlot, setBusySlot] = useState<SaveSlotId | null>(null);
  const userTeamId = useGameStore((state) => state.userTeamId);
  const teams = useGameStore((state) => state.teams);
  const activeTeam = userTeamId ? teams[userTeamId] : undefined;
  const savesBySlot = useMemo(
    () => new Map(saves.map((save) => [save.slotId, save])),
    [saves],
  );

  const refreshSaves = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const currentSaves = await listSaves();
      setSaves(currentSaves);

      if (!useGameStore.getState().userTeamId) {
        const latestSave = await getMostRecentSave();
        if (latestSave) {
          useGameStore.getState().loadState({ state: latestSave.gameState });
        }
      }
    } catch (error) {
      console.error(t("listError"), error);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSaves();
  }, [refreshSaves]);

  const saveManualSlot = async (slotId: ManualSaveSlot) => {
    if (!activeTeam) {
      toast({
        message: t("startBeforeSaving"),
        type: "error",
      });
      return;
    }

    const existingSave = savesBySlot.get(slotId);
    if (
      existingSave &&
      !window.confirm(
        t("overwriteConfirm", { name: existingSave.name }),
      )
    ) {
      return;
    }

    setBusySlot(slotId);
    try {
      await useGameStore.getState().saveManual({ slotId });
      toast({ message: t("saveSuccess"), type: "ok" });
      await refreshSaves();
    } catch (error) {
      console.error(t("saveError"), error);
      toast({ message: t("saveError"), type: "error" });
    } finally {
      setBusySlot(null);
    }
  };

  const loadSave = async (slotId: SaveSlotId) => {
    setBusySlot(slotId);
    try {
      const loaded = await useGameStore.getState().loadSave(slotId);
      if (!loaded) {
        toast({
          message: t("missingSave"),
          type: "error",
        });
        await refreshSaves();
        return;
      }
      router.push("/dashboard");
    } catch (error) {
      console.error(t("loadError"), error);
      toast({ message: t("loadError"), type: "error" });
    } finally {
      setBusySlot(null);
    }
  };

  const deleteSave = async (slotId: ManualSaveSlot, name: string) => {
    if (
      !window.confirm(
        t("deleteConfirm", { name }),
      )
    ) {
      return;
    }

    setBusySlot(slotId);
    try {
      await useGameStore.getState().deleteManualSave(slotId);
      toast({ message: t("deleteSuccess"), type: "ok" });
      await refreshSaves();
    } catch (error) {
      console.error(t("deleteError"), error);
      toast({ message: t("deleteError"), type: "error" });
    } finally {
      setBusySlot(null);
    }
  };

  const renderSaveDetails = (save: GameSaveRecord) => (
    <dl className={styles.details}>
      <div>
        <dt>{tc("club")}</dt>
        <dd>{save.teamName}</dd>
      </div>
      <div>
        <dt>{tc("season")}</dt>
        <dd>{save.season}</dd>
      </div>
      <div>
        <dt>{tc("gameDate")}</dt>
        <dd>{formatGameDate(save.currentDate, locale)}</dd>
      </div>
      <div>
        <dt>{tc("savedAt")}</dt>
        <dd>{formatSaveDate(save.updatedAt, locale)}</dd>
      </div>
    </dl>
  );

  const renderManualSlot = (slotId: ManualSaveSlot, index: number) => {
    const save = savesBySlot.get(slotId);
    const isBusy = busySlot === slotId;

    return (
      <article className={styles.saveCard} key={slotId}>
        <header className={styles.cardHeader}>
          <div>
            <p className={styles.eyebrow}>
              {tc("manualSlot", { number: index + 1 })}
            </p>
            <h2>{save?.name ?? t("emptySlot")}</h2>
          </div>
          <span className={save ? styles.occupied : styles.empty}>
            {save ? tc("saved") : tc("empty")}
          </span>
        </header>

        {save ? (
          renderSaveDetails(save)
        ) : (
          <p className={styles.emptyMessage}>
            {t("emptySlotDescription")}
          </p>
        )}

        <div className={styles.cardActions}>
          {save && (
            <button
              type="button"
              className="green-button"
              disabled={busySlot !== null}
              onClick={() => void loadSave(slotId)}
            >
              {isBusy ? tc("loading") : tc("load")}
            </button>
          )}
          <button
            type="button"
            className={save ? "outline-button" : "green-button"}
            disabled={busySlot !== null || !activeTeam}
            onClick={() => void saveManualSlot(slotId)}
          >
            {isBusy
              ? tc("loading")
              : save
                ? tc("overwrite")
                : tc("saveHere")}
          </button>
          {save && (
            <button
              type="button"
              className="outline-button"
              disabled={busySlot !== null}
              onClick={() => void deleteSave(slotId, save.name)}
            >
              {tc("delete")}
            </button>
          )}
        </div>
      </article>
    );
  };

  const autosave = savesBySlot.get("autosave");

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>{t("pageTitle")}</p>
          <h1>{t("title")}</h1>
        </div>
        <Link className={styles.backLink} href="/">
          {tc("backToHome")}
        </Link>
      </header>

      <p className={styles.description}>
        {t("description")}
      </p>

      {isLoading ? (
        <p className={styles.feedback} role="status">
          {t("loading")}
        </p>
      ) : loadError ? (
        <div className={styles.errorState} role="alert">
          <p>{t("accessError")}</p>
          <button
            type="button"
            className="green-button"
            onClick={() => void refreshSaves()}
          >
            {tc("tryAgain")}
          </button>
        </div>
      ) : (
        <>
          <section
            className={styles.autosaveSection}
            aria-labelledby="autosave"
          >
            <h2 id="autosave" className={styles.sectionTitle}>
              {t("autoSave")}
            </h2>
            <article className={`${styles.saveCard} ${styles.autosaveCard}`}>
              <header className={styles.cardHeader}>
                <div>
                  <p className={styles.eyebrow}>{t("autoSaveLabel")}</p>
                  <h3>{autosave?.name ?? t("noAutoSave")}</h3>
                </div>
                <span className={autosave ? styles.occupied : styles.empty}>
                  {autosave ? t("autoSave") : tc("empty")}
                </span>
              </header>
              {autosave ? (
                renderSaveDetails(autosave)
              ) : (
                <p className={styles.emptyMessage}>
                  {t("autoSaveDescription")}
                </p>
              )}
              {autosave && (
                <div className={styles.cardActions}>
                  <button
                    type="button"
                    className="green-button"
                    disabled={busySlot !== null}
                    onClick={() => void loadSave("autosave")}
                  >
                    {busySlot === "autosave" ? tc("loading") : tc("load")}
                  </button>
                </div>
              )}
            </article>
          </section>

          <section aria-labelledby="manual-saves">
            <h2 id="manual-saves" className={styles.sectionTitle}>
              {t("savedSlots")}
            </h2>
            {!activeTeam && (
              <p className={styles.feedback}>
                {t("loadCareerToSave")}
              </p>
            )}
            <div className={styles.saveGrid}>
              {MANUAL_SAVE_SLOTS.map(renderManualSlot)}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
