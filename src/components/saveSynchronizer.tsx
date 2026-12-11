"use client";

import { useEffect } from "react";
import {
  getMostRecentSave,
  migrateLegacySave,
  saveAutosave,
} from "../stores/saveRepository";
import { getGameSnapshot } from "../stores/gameSnapshot";
import useGameStore from "../stores/useGameStore";
import { toast } from "../stores/useToastStore";

export default function SaveSynchronizer() {
  useEffect(() => {
    let disposed = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let unsubscribe: (() => void) | undefined;
    let saveQueue = Promise.resolve();
    let hasShownError = false;

    const enqueueAutosave = (gameState: ReturnType<typeof getGameSnapshot>) => {
      saveQueue = saveQueue
        .then(() => saveAutosave(gameState))
        .then(() => {
          hasShownError = false;
        })
        .catch((error: unknown) => {
          console.error("Não foi possível salvar automaticamente.", error);
          if (!hasShownError) {
            toast({
              messageKey: "saveProgressError",
              type: "error",
            });
            hasShownError = true;
          }
        });
    };

    const synchronize = async () => {
      try {
        await migrateLegacySave();
        if (disposed) return;

        if (!useGameStore.getState().userTeamId) {
          const save = await getMostRecentSave();
          if (save) {
            useGameStore.getState().loadState({ state: save.gameState });
          }
        }

        unsubscribe = useGameStore.subscribe((store, previousStore) => {
          if (!store.userTeamId) return;
          const saveRelevantChange =
            store.currentDate !== previousStore.currentDate ||
            store.results !== previousStore.results ||
            store.status !== previousStore.status ||
            store.modality !== previousStore.modality ||
            store.userTeamId !== previousStore.userTeamId ||
            store.teams !== previousStore.teams ||
            store.players !== previousStore.players ||
            store.payrollSalaryDays !== previousStore.payrollSalaryDays ||
            store.competitions !== previousStore.competitions ||
            store.competitionHistory !== previousStore.competitionHistory ||
            store.calendar !== previousStore.calendar ||
            store.notifications !== previousStore.notifications;
          if (!saveRelevantChange) return;
          if (timeout) clearTimeout(timeout);

          const gameState = getGameSnapshot(store);
          if (
            store.currentDate !== previousStore.currentDate ||
            store.results !== previousStore.results
          ) {
            enqueueAutosave(gameState);
          } else {
            timeout = setTimeout(() => enqueueAutosave(gameState), 500);
          }
        });
      } catch (error) {
        console.error("Não foi possível inicializar os saves.", error);
        toast({
          messageKey: "saveAccessError",
          type: "error",
        });
      }
    };

    void synchronize();

    return () => {
      disposed = true;
      if (timeout) clearTimeout(timeout);
      unsubscribe?.();
    };
  }, []);

  return null;
}
