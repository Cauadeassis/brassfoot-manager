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
          if (timeout) clearTimeout(timeout);

          const gameState = getGameSnapshot(store);
          const progressed =
            store.currentDate !== previousStore.currentDate ||
            store.results !== previousStore.results;

          if (progressed) {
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
