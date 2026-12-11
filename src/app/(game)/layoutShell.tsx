"use client";

import Navigation from "./_components/navigation";
import { useState, useEffect } from "react";
import MenuModal from "../../components/modals/menu";
import styles from "./game.module.css";
import MatchModal from "../../components/modals/match";
import TeamModal from "../../components/modals/team";
import PlayerModal from "../../components/modals/player";
import Toast from "../../components/toast";
import { useIsMobile } from "../../hooks";
import TopBar from "./_components/topBar";
import { useTranslations } from "next-intl";
import useUIStore from "../../stores/useUIStore";
import PlayTimeTracker from "../../components/playTimeTracker";

export default function GameLayoutShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useTranslations("common");
  const [hydrated, setHydrated] = useState(false);
  const isMobile = useIsMobile(800);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;

      const state = useUIStore.getState();
      if (
        state.isSettingsModalOpen ||
        state.isMenuModalOpen ||
        state.isCardModalOpen ||
        state.activeMatch ||
        state.activeTeamId ||
        state.activePlayerId
      ) {
        return;
      }

      event.preventDefault();
      state.openSettingsModal();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (!hydrated) {
    return <div className={styles.loading}>{t("loadingSave")}</div>;
  }

  return (
    <section className={styles.gameScreen}>
      <PlayTimeTracker />
      <TopBar isMobile={isMobile} />

      <div className={styles.navAndMainContainer}>
        {!isMobile && (
          <aside>
            <Navigation styleMode="aside" />
          </aside>
        )}

        <main>{children}</main>
      </div>

      <Toast />
      <MatchModal />
      <TeamModal />
      <MenuModal />
      <PlayerModal />
    </section>
  );
}
