"use client";

import { useEffect } from "react";
import useGameStore from "../stores/useGameStore";
import { getGameSnapshot } from "../stores/gameSnapshot";
import { saveAutosave } from "../stores/saveRepository";

const PLAY_TIME_SAVE_INTERVAL_SECONDS = 60;

export default function PlayTimeTracker() {
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    let elapsedSeconds = 0;
    let saveQueue = Promise.resolve();

    const persistPlayTime = () => {
      const state = useGameStore.getState();
      if (!state.userTeamId) return;
      saveQueue = saveQueue
        .then(() => saveAutosave(getGameSnapshot(state)))
        .catch((error: unknown) => {
          console.error("Não foi possível atualizar o tempo de jogo.", error);
        });
    };

    const stopTracking = () => {
      if (interval) clearInterval(interval);
      interval = undefined;
      if (elapsedSeconds > 0) persistPlayTime();
      elapsedSeconds = 0;
    };

    const startTracking = () => {
      if (
        interval ||
        document.visibilityState !== "visible" ||
        !document.hasFocus()
      ) {
        return;
      }

      interval = setInterval(() => {
        useGameStore.getState().tickPlayTime();
        elapsedSeconds += 1;
        if (elapsedSeconds >= PLAY_TIME_SAVE_INTERVAL_SECONDS) {
          persistPlayTime();
          elapsedSeconds = 0;
        }
      }, 1000);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") startTracking();
      else stopTracking();
    };

    const handleWindowBlur = () => stopTracking();
    const handleWindowFocus = () => startTracking();

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);
    startTracking();

    return () => {
      stopTracking();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, []);

  return null;
}
