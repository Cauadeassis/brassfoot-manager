"use client";

import Navigation from "./_components/navigation";
import { useState, useEffect } from "react";
import MenuModal from "../../components/modals/menu";
import styles from "./game.module.css";
import MatchModal from "../../components/modals/match";
import ScoutModal from "../../components/modals/scout";
import PlayerModal from "../../components/modals/player";
import Toast from "../../components/toast";
import { useIsMobile } from "../../hooks";
import TopBar from "./_components/topBar";
import { useTranslations } from "next-intl";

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

  if (!hydrated) {
    return <div className={styles.loading}>{t("loadingSave")}</div>;
  }

  return (
    <section className={styles.gameScreen}>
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
      <ScoutModal />
      <MenuModal />
      <PlayerModal />
    </section>
  );
}
