"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import useUIStore from "../../../stores/useUIStore";
import useGameStore from "../../../stores/useGameStore";
import {
  getCareerCount,
  listSaves,
  MAX_CAREERS,
  updateManualSaveName,
  type GameSaveRecord,
  type SaveId,
} from "../../../stores/saveRepository";
import { grantGameSession, revokeGameSession } from "../../../gameSession";
import { toast } from "../../../stores/useToastStore";
import styles from "./saves.module.css";

interface CareerGroup {
  careerId: string;
  teamName: string;
  modality: GameSaveRecord["modality"];
  saves: GameSaveRecord[];
}

function formatGameDate(date: string, locale: string): string {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;
  return new Intl.DateTimeFormat(locale).format(new Date(year, month - 1, day));
}

function formatStorageSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatPlayTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export default function SavesModal() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("saves");
  const tc = useTranslations("common");
  const isOpen = useUIStore((state) => state.isSavesModalOpen);
  const modalMode = useUIStore((state) => state.savesModalMode);
  const closeModal = useUIStore((state) => state.closeSavesModal);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [saves, setSaves] = useState<GameSaveRecord[]>([]);
  const [careerCount, setCareerCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [busySaveId, setBusySaveId] = useState<SaveId | null>(null);
  const [pendingDeleteSaveId, setPendingDeleteSaveId] = useState<SaveId | null>(null);
  const [editingSaveId, setEditingSaveId] = useState<SaveId | null>(null);
  const [editingName, setEditingName] = useState("");
  const activeCareerId = useGameStore((state) => state.careerId);
  const activeTeamId = useGameStore((state) => state.userTeamId);
  const activeTeam = useGameStore((state) =>
    state.userTeamId ? state.teams[state.userTeamId] : undefined,
  );

  const refreshSaves = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const [currentSaves, count] = await Promise.all([
        listSaves(),
        getCareerCount(),
      ]);
      setSaves(currentSaves);
      setCareerCount(count);
    } catch (error) {
      console.error(t("listError"), error);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      void refreshSaves();
    }
    if (!isOpen) {
      setPendingDeleteSaveId(null);
      if (dialog.open) dialog.close();
    }
  }, [isOpen, refreshSaves]);

  const careers = useMemo<CareerGroup[]>(() => {
    const grouped = new Map<string, CareerGroup>();
    for (const save of saves) {
      const career = grouped.get(save.careerId) ?? {
        careerId: save.careerId,
        teamName: save.teamName,
        modality: save.modality,
        saves: [],
      };
      career.saves.push(save);
      grouped.set(save.careerId, career);
    }
    return [...grouped.values()]
      .map((career) => ({
        ...career,
        saves: career.saves.sort((first, second) =>
          second.updatedAt.localeCompare(first.updatedAt),
        ),
      }))
      .sort((first, second) =>
        (second.saves[0]?.updatedAt ?? "").localeCompare(
          first.saves[0]?.updatedAt ?? "",
        ),
      );
  }, [saves]);

  const visibleCareers = useMemo(
    () =>
      modalMode === "manual"
        ? careers.filter((career) => career.careerId === activeCareerId)
        : careers,
    [activeCareerId, careers, modalMode],
  );
  const activeCareer = visibleCareers[0];
  const latestManualSave = activeCareer?.saves.find(
    (save) => save.kind === "manual",
  );

  const handleCreate = () => {
    closeModal();
    router.push("/new-game");
  };

  const handleLoad = async (saveId: SaveId) => {
    setBusySaveId(saveId);
    try {
      const loaded = await useGameStore.getState().loadSave(saveId);
      if (!loaded) {
        toast({ message: t("missingSave"), type: "error" });
        await refreshSaves();
        return;
      }
      grantGameSession();
      closeModal();
      router.push("/dashboard");
    } catch (error) {
      console.error(t("loadError"), error);
      toast({ message: t("loadError"), type: "error" });
    } finally {
      setBusySaveId(null);
    }
  };

  const handleDelete = async (save: GameSaveRecord) => {
    if (pendingDeleteSaveId !== save.id) {
      setPendingDeleteSaveId(save.id);
      return;
    }

    setBusySaveId(save.id);
    try {
      const careerDeleted = await useGameStore.getState().deleteSave(save.id);
      setPendingDeleteSaveId(null);
      toast({ message: t("deleteSuccess"), type: "ok" });
      if (careerDeleted && save.careerId === activeCareerId) {
        useGameStore.getState().resetGame();
        revokeGameSession();
        closeModal();
        router.replace("/");
        return;
      }
      await refreshSaves();
    } catch (error) {
      console.error(t("deleteError"), error);
      toast({ message: t("deleteError"), type: "error" });
    } finally {
      setBusySaveId(null);
    }
  };

  const handleNameCommit = async (saveId: SaveId) => {
    const name = editingName.trim() || t("manualSave");
    await updateManualSaveName(saveId, name, t("manualSave"));
    setSaves((currentSaves) =>
      currentSaves.map((save) =>
        save.id === saveId ? { ...save, name } : save,
      ),
    );
    setEditingSaveId(null);
  };

  const handleCreateManualSave = async () => {
    if (!activeTeam || !activeTeamId) return;
    setBusySaveId("new-manual-save");
    try {
      const save = await useGameStore.getState().saveManual({});
      setEditingSaveId(save.id);
      setEditingName(save.name);
      await refreshSaves();
    } catch (error) {
      console.error(t("saveError"), error);
      toast({ message: t("saveError"), type: "error" });
    } finally {
      setBusySaveId(null);
    }
  };

  const handleOverwriteManualSave = async () => {
    if (!latestManualSave) return;
    if (
      !window.confirm(t("overwriteConfirm", { name: latestManualSave.name }))
    ) {
      return;
    }
    setBusySaveId(latestManualSave.id);
    try {
      const save = await useGameStore
        .getState()
        .overwriteManualSave(latestManualSave.id);
      setEditingSaveId(save.id);
      setEditingName(save.name);
      await refreshSaves();
    } catch (error) {
      console.error(t("saveError"), error);
      toast({ message: t("saveError"), type: "error" });
    } finally {
      setBusySaveId(null);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="saves-title"
      onClose={closeModal}
      onCancel={(event) => {
        event.preventDefault();
        closeModal();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{t("pageTitle")}</p>
          <h2 id="saves-title">{t("title")}</h2>
        </div>
        <button
          type="button"
          className={styles.closeButton}
          aria-label={t("close")}
          onClick={closeModal}
        >
          ×
        </button>
      </header>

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
        <div className={styles.careerList}>
          {visibleCareers.map((career) => (
            <article key={career.careerId} className={styles.careerCard}>
              <header>
                <h3>{career.teamName}</h3>
                <span>
                  {career.modality === "masculine"
                    ? t("masculine")
                    : t("feminine")}
                </span>
              </header>
              <div className={styles.saveList}>
                {career.saves.map((save) => (
                  <div key={save.id} className={styles.saveRow}>
                    <div>
                      {save.kind === "manual" && editingSaveId === save.id ? (
                        <input
                          className={styles.nameInput}
                          value={editingName}
                          aria-label={t("saveName")}
                          autoFocus
                          onChange={(event) =>
                            setEditingName(event.target.value)
                          }
                          onBlur={() => void handleNameCommit(save.id)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.currentTarget.blur();
                            }
                          }}
                        />
                      ) : (
                        <strong>
                          {save.kind === "autosave" ? t("autoSave") : save.name}
                        </strong>
                      )}
                      <span>{formatGameDate(save.currentDate, locale)}</span>
                      <span>
                        {t("playTime", {
                          time: formatPlayTime(save.playTimeSeconds),
                        })}
                        {" · "}
                        {t("storageSize", {
                          size: formatStorageSize(save.storageSizeBytes),
                        })}
                      </span>
                    </div>
                    <div className={styles.saveActions}>
                      {modalMode === "browse" && (
                        <button
                          type="button"
                          className="green-button"
                          disabled={busySaveId !== null}
                          onClick={() => void handleLoad(save.id)}
                        >
                          {busySaveId === save.id ? tc("loading") : tc("load")}
                        </button>
                      )}
                      {modalMode === "browse" && (
                        <button
                          type="button"
                          className="outline-button"
                          disabled={busySaveId !== null}
                          onClick={() => void handleDelete(save)}
                        >
                          {pendingDeleteSaveId === save.id
                            ? tc("confirm")
                            : tc("delete")}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {modalMode === "manual" && (
                  <button
                    type="button"
                    className={styles.createCard}
                    disabled={busySaveId !== null}
                    onClick={() => void handleCreateManualSave()}
                  >
                    <span aria-hidden="true">+</span>
                    <strong>{t("createManualSave")}</strong>
                  </button>
                )}
              </div>
            </article>
          ))}

          {modalMode === "manual" ? (
            latestManualSave && (
              <button
                type="button"
                className={styles.overwriteCard}
                disabled={busySaveId !== null}
                onClick={() => void handleOverwriteManualSave()}
              >
                <strong>{t("overwriteManualSave")}</strong>
                <small>{latestManualSave.name}</small>
              </button>
            )
          ) : (
            <button
              type="button"
              className={styles.createCard}
              disabled={careerCount >= MAX_CAREERS}
              onClick={handleCreate}
            >
              <span aria-hidden="true">+</span>
              <strong>{t("createCareer")}</strong>
              {careerCount >= MAX_CAREERS && (
                <small>{t("careerLimitReached")}</small>
              )}
            </button>
          )}
        </div>
      )}
    </dialog>
  );
}
