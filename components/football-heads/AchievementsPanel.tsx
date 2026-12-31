"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Lock, Medal } from "lucide-react";
import { ACHIEVEMENTS, COLLECTOR_TARGET, type AchievementState } from "@/lib/football-heads/achievements";
import styles from "./football-heads.module.css";

const dateFormat = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" });
const MOBILE_PAGE_SIZE = 9;
const TOTAL_PAGES = Math.ceil(ACHIEVEMENTS.length / MOBILE_PAGE_SIZE);

export function AchievementsPanel({ state }: { state: AchievementState }) {
  const [page, setPage] = useState(0);
  const done = ACHIEVEMENTS.filter((entry) => state.unlocked[entry.id]).length;
  return (
    <section className={`${styles.tablePanel} ${styles.achievementsSection}`}>
      <div className={styles.panelHeading}>
        <div><span className={styles.eyebrow}>GUARDADOS EN ESTE NAVEGADOR</span><h2>Logros</h2></div>
        <div className={styles.achievementHeaderRight}>
          <div className={styles.achievementPager} role="group" aria-label="Páginas de logros">
            <button type="button" onClick={() => setPage((value) => (value + TOTAL_PAGES - 1) % TOTAL_PAGES)} aria-label="Página anterior"><ChevronLeft size={16} /></button>
            <span>{page + 1} / {TOTAL_PAGES}</span>
            <button type="button" onClick={() => setPage((value) => (value + 1) % TOTAL_PAGES)} aria-label="Página siguiente"><ChevronRight size={16} /></button>
          </div>
          <strong className={styles.achievementCount}>{done} / {ACHIEVEMENTS.length}</strong>
        </div>
      </div>
      <div className={styles.achievementGrid} data-active-page={page}>
        {ACHIEVEMENTS.map((entry, index) => {
          const date = state.unlocked[entry.id];
          const hidden = entry.secret && !date;
          const cardPage = Math.floor(index / MOBILE_PAGE_SIZE);
          return <article key={entry.id} data-page={cardPage} className={date ? styles.achievementDone : ""}>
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
