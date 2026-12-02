"use client";

import { useEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { isAppLocale, setLocalePreference } from "../../../i18n/locale";
import useUIStore from "../../../stores/useUIStore";
import styles from "./settings.module.css";

export default function SettingsModal() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("settings");
  const isOpen = useUIStore((state) => state.isSettingsModalOpen);
  const closeSettingsModal = useUIStore((state) => state.closeSettingsModal);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  function handleLocaleChange(value: string) {
    if (!isAppLocale(value) || value === locale) return;
    setLocalePreference(value);
    router.refresh();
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
    </dialog>
  );
}
