import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./navigation.module.css";
import React, { useState } from "react";
import { useTranslations } from "next-intl";
import CompetitionsModal from "../../../../components/modals/competitions";
import useGameStore from "../../../../stores/useGameStore";
import { isTransferWindowOpen } from "../../../../gameEngine/transferWindow";
import useUIStore from "../../../../stores/useUIStore";

type NavigationMessageKey =
  | "dashboard"
  | "squad"
  | "lineup"
  | "calendar"
  | "transfers"
  | "ranking"
  | "topScorers"
  | "overview"
  | "matches";

export interface Link {
  href: string;
  label: NavigationMessageKey;
  icon: string;
}

export interface Section {
  title: "clubSection" | "worldSection" | "competitionSection";
  items: Link[];
}
interface NavigationProps {
  onItemClick?: () => void;
  styleMode: "aside" | "modal";
}

export const NAVIGATION_MENU: Section[] = [
  {
    title: "clubSection",
    items: [
      { href: "/dashboard", label: "dashboard", icon: "📊" },
      { href: "/squad", label: "squad", icon: "👥" },
      { href: "/lineup", label: "lineup", icon: "⚙️" },
      { href: "/calendar", label: "calendar", icon: "🗓️" },
    ],
  },
  {
    title: "worldSection",
    items: [
      { href: "/transfers", label: "transfers", icon: "💰" },
      { href: "/ranking", label: "ranking", icon: "🚀" },
      { href: "/topScorers", label: "topScorers", icon: "⚽" },
    ],
  },
  {
    title: "competitionSection",
    items: [
      { href: "/overview", label: "overview", icon: "📋" },
      { href: "/matches", label: "matches", icon: "📅" },
    ],
  },
];

interface NavLinkProps {
  item: Link;
  onClick?: () => void;
}

const NavLink = ({ item, onClick }: NavLinkProps) => {
  const pathname = usePathname();
  const t = useTranslations("game");
  const isCurrent = pathname === item.href;

  return (
    <Link
      href={item.href}
      className={isCurrent ? styles.ativo : ""}
      onClick={onClick}
    >
      {item.icon} <span>{t(item.label)}</span>
    </Link>
  );
};

function Navigation({ onItemClick, styleMode }: NavigationProps) {
  const t = useTranslations("game");
  const ts = useTranslations("settings");
  const navClass = styleMode === "aside" ? styles.navAside : styles.navModal;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const openSettingsModal = useUIStore((state) => state.openSettingsModal);
  const currentDate = useGameStore((state) => state.currentDate);
  const transferWindowOpen = isTransferWindowOpen(currentDate);
  const handleOpenCompetitionsModal = () => {
    setIsModalOpen(true);
  };
  return (
    <>
      <nav aria-label={t("navigationMenu")} className={navClass}>
        {NAVIGATION_MENU.map((section) => (
          <section key={section.title}>
            {section.title === "competitionSection" ? (
              <h3>
                <button
                  onClick={handleOpenCompetitionsModal}
                  className={styles.clickableTitle}
                  aria-label={t("switchCompetition")}
                >
                  {t(section.title)}{" "}
                  <span className={styles.changeIcon}>🔄</span>
                </button>
              </h3>
            ) : (
              <h3>{t(section.title)}</h3>
            )}

            {section.items
              .filter(
                (item) => item.href !== "/transfers" || transferWindowOpen,
              )
              .map((item) => (
                <NavLink key={item.href} item={item} onClick={onItemClick} />
              ))}
          </section>
        ))}
        <button
          type="button"
          className={styles.settingsButton}
          onClick={() => {
            openSettingsModal();
            onItemClick?.();
          }}
        >
          ⚙️ <span>{ts("title")}</span>
        </button>
      </nav>
      <CompetitionsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onItemClick={onItemClick}
      />
    </>
  );
}

export default React.memo(Navigation);
