"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { isAppLocale, setLocalePreference } from "../../../i18n/locale";
import { revokeGameSession } from "../../../gameSession";
import useUIStore from "../../../stores/useUIStore";
import {
  getNationalRosterPreference,
  NationalRosterPreference,
  setNationalRosterPreference,
} from "../../../stores/nationalRosterPreference";
import styles from "./settings.module.css";

const GAME_ROUTES = [
  "/dashboard",
  "/squad",
  "/lineup",
  "/calendar",
  "/transfers",
  "/ranking",
  "/topScorers",
  "/overview",
  "/matches",
  "/convocation",
];

export default function SettingsModal() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("settings");
  const isOpen = useUIStore((state) => state.isSettingsModalOpen);
  const closeSettingsModal = useUIStore((state) => state.closeSettingsModal);
  const openSavesModal = useUIStore((state) => state.openSavesModal);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [rosterPreference, setRosterPreference] =
    useState<NationalRosterPreference | null>(null);
  const isGameScreen = GAME_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) setRosterPreference(getNationalRosterPreference());
  }, [isOpen]);

  function handleLocaleChange(value: string) {
    if (!isAppLocale(value) || value === locale) return;
    setLocalePreference(value);
    router.refresh();
  }

  function handleRosterPreferenceChange(value: string) {
    if (value !== "automatic" && value !== "manual") return;
    setNationalRosterPreference(value);
    setRosterPreference(value);
  }

  function handleExitGame() {
    closeSettingsModal();
    revokeGameSession();
    router.replace("/");
  }

  function handleOpenSaves() {
    closeSettingsModal();
    openSavesModal("manual");
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="settings-title"
      onClose={closeSettingsModal}
      onCancel={(event) => {
        event.preventDefault();
        closeSettingsModal();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeSettingsModal();
      }}
    >
      <header>
        <h2 id="settings-title">{t("title")}</h2>
        <button
          type="button"
          className={styles.closeButton}
          aria-label={t("close")}
          onClick={closeSettingsModal}
        >
          ×
        </button>
      </header>

      <div className={styles.setting}>
        <label htmlFor="settings-language">{t("language")}</label>
        <select
          id="settings-language"
          autoFocus
          value={locale}
          onChange={(event) => handleLocaleChange(event.target.value)}
        >
          <option value="pt-BR">Português (Brasil)</option>
          <option value="en">English</option>
        </select>
      </div>
      <div className={styles.setting}>
        <label htmlFor="settings-national-roster">
          {t("nationalRosterPreference")}
        </label>
        <select
          id="settings-national-roster"
          value={rosterPreference ?? ""}
          onChange={(event) => handleRosterPreferenceChange(event.target.value)}
        >
          <option value="" disabled>
            {t("nationalRosterNotChosen")}
          </option>
          <option value="automatic">{t("automaticNationalRoster")}</option>
          <option value="manual">{t("manualNationalRoster")}</option>
        </select>
        <small>{t("nationalRosterHelp")}</small>
      </div>
      {isGameScreen && (
        <footer className={styles.actions}>
          <button
            type="button"
            className="green-button"
            onClick={handleOpenSaves}
          >
            {t("saveManual")}
          </button>
          <button
            type="button"
            className="outline-button"
            onClick={handleExitGame}
          >
            {t("exitGame")}
          </button>
        </footer>
      )}
    </dialog>
  );
}
