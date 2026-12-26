import { Lock, Medal } from "lucide-react";
import { ACHIEVEMENTS, COLLECTOR_TARGET, type AchievementState } from "@/lib/football-heads/achievements";
import styles from "./football-heads.module.css";

const dateFormat = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" });

export function AchievementsPanel({ state }: { state: AchievementState }) {
  const done = ACHIEVEMENTS.filter((entry) => state.unlocked[entry.id]).length;
  return (
    <section className={styles.tablePanel}>
      <div className={styles.panelHeading}><div><span className={styles.eyebrow}>GUARDADOS EN ESTE NAVEGADOR</span><h2>Logros</h2></div><strong className={styles.achievementCount}>{done} / {ACHIEVEMENTS.length}</strong></div>
      <div className={styles.achievementGrid}>
        {ACHIEVEMENTS.map((entry) => {
          const date = state.unlocked[entry.id];
          const hidden = entry.secret && !date;
          return <article key={entry.id} className={date ? styles.achievementDone : ""}>
            <span>{date ? <Medal size={20} /> : <Lock size={18} />}</span>
            <div>
              <strong>{hidden ? "Logro secreto" : entry.name}</strong>
              <p>{hidden ? "Sigue jugando eliminatorias…" : entry.description}{entry.id === "collector" && !date && ` (${Math.min(state.pickups.length, COLLECTOR_TARGET)}/${COLLECTOR_TARGET})`}</p>
              {date && <small>{dateFormat.format(new Date(date))}</small>}
            </div>
          </article>;
        })}
      </div>
    </section>
  );
}
