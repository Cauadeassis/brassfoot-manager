import styles from "./lineup.module.css";
import { SubstitutionEvent } from "../../../hooks/useSubstitutionEvent";
import { useTranslations } from "next-intl";

export function SubstitutionLog({ events }: { events: SubstitutionEvent[] }) {
  const t = useTranslations("lineup");
  if (events.length === 0) return null;

  const batchKey = events[0].id.split("-")[0];

  return (
    <div className={styles.substitutionLog} key={batchKey}>
      {events.map((event) => (
        <div key={event.id} className={styles.substitutionEntry}>
          {event.outPlayer && (
            <p className={styles.subOut}>
              {t("substitutionOut", {
                name: event.outPlayer.name,
                position: event.outPlayer.position,
              })}
            </p>
          )}
          {event.inPlayer && (
            <p className={styles.subIn}>
              {t("substitutionIn", {
                name: event.inPlayer.name,
                position: event.inPlayer.position,
              })}
            </p>
          )}
          {event.positionSwap && (
            <p className={styles.subSwap}>
              {t("positionSwap", {
                name: event.positionSwap.player.name,
                from: event.positionSwap.fromRole,
                to: event.positionSwap.toRole,
              })}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
