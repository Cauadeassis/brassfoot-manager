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

        unsubscribe = useGameStore.subscribe((store) => {
          if (!store.userTeamId) return;
          if (timeout) clearTimeout(timeout);

          timeout = setTimeout(() => {
            const gameState = getGameSnapshot(store);
            saveQueue = saveQueue
              .then(() => saveAutosave(gameState))
              .then(() => {
                hasShownError = false;
              })
              .catch((error: unknown) => {
                console.error(
                  "Não foi possível salvar automaticamente.",
                  error,
                );
                if (!hasShownError) {
                  toast({
                    messageKey: "saveProgressError",
                    type: "error",
                  });
                  hasShownError = true;
                }
              });
          }, 500);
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
