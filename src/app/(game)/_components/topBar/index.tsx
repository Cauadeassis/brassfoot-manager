import useGameStore from "../../../../stores/useGameStore";
import styles from "./topBar.module.css";
import useUIStore from "../../../../stores/useUIStore";
import React from "react";
import { useLocale, useTranslations } from "next-intl";
import { AppLocale } from "../../../../i18n/locale";
import { getTeamName } from "../../../../i18n/teams";
import { formatMoney } from "../../../../utils";
interface TopBarProps {
  isMobile: boolean;
}

const TopBar = ({ isMobile }: TopBarProps) => {
  const t = useTranslations("game");
  const locale = useLocale() as AppLocale;
  const userTeam = useGameStore((state) => state.teams[state.userTeamId!]);
  const openSectionsModal = useUIStore((state) => state.openMenuModal);
  if (!userTeam) return;
  return (
    <header className={styles.topBar}>
      {isMobile && (
        <button
          onClick={openSectionsModal}
          aria-label={t("openNavigation")}
        >
          ☰
        </button>
      )}

      <h1>
        BF<strong>MGR</strong>
      </h1>
      <div className={styles.userTeam}>
        <img src={userTeam.shield} alt="" />
        <p>{getTeamName(userTeam, locale)}</p>
      </div>
      <div className={styles.info}>
        <DateDisplay />
        <MoneyDisplay money={userTeam.money} />
      </div>
    </header>
  );
};
export default React.memo(TopBar);

const DateDisplay = () => {
  const locale = useLocale();
  const currentDate = useGameStore((state) => state.currentDate);
  return (
    <span>
      <strong>{formatDate(currentDate, locale)}</strong>
    </span>
  );
};

function formatDate(isoDate: string, locale: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat(locale).format(
    new Date(year, month - 1, day),
  );
}

interface MoneyDisplayProps {
  money: number;
}

const MoneyDisplay = ({ money }: MoneyDisplayProps) => {
  return (
    <p>
      {formatMoney(money)}
    </p>
  );
};
