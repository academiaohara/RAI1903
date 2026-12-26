import type { ReactNode } from "react";
import type { MatchSnapshot } from "@/lib/football-heads/types";
import { DivisionBadge } from "./DivisionBadge";
import styles from "./laliga-scoreboard.module.css";

/** The arcade minute is displayed on the same ninety-minute broadcast scale as RFEF. */
export function laLigaClock(snapshot: Pick<MatchSnapshot, "minute" | "timeLeft" | "period">, duration: number): string {
  const seconds = snapshot.period
    ? Math.max(0, Math.floor((snapshot.minute ?? 90) * 60))
    : Math.round(Math.max(0, Math.min(1, 1 - snapshot.timeLeft / Math.max(1, duration))) * 90 * 60);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

interface LaLigaScoreboardProps {
  division: "segunda" | "primera";
  className?: string;
  home: { name: string; badge: ReactNode; goals: number };
  away: { name: string; badge: ReactNode; goals: number };
  clock: string;
  period?: string;
}

/** Compact three-column broadcast graphic supplied by the user's LaLiga references. */
export function LaLigaScoreboard({ division, className, home, away, clock, period }: LaLigaScoreboardProps) {
  const golden = period === "GOL DE ORO";
  return <div className={`${styles.board} ${styles[division]} ${className ?? ""}`} role="group" aria-label={`${home.name} ${home.goals}, ${away.name} ${away.goals}. ${period || "Tiempo"} ${clock}`}>
    <div className={styles.brand}><DivisionBadge division={division} /></div>
    <time className={styles.clock} title={period || "Tiempo de partido"}>{clock}{period && <small>{golden ? "GOL DE ORO" : "PRÓRROGA"}</small>}</time>
    <span className={`${styles.team} ${styles.home}`} title={home.name}>{home.badge}</span>
    <span className={`${styles.team} ${styles.away}`} title={away.name}>{away.badge}</span>
    <strong className={`${styles.score} ${styles.home}`} aria-label={`${home.name}: ${home.goals}`} aria-live="polite" aria-atomic="true">{home.goals}</strong>
    <strong className={`${styles.score} ${styles.away}`} aria-label={`${away.name}: ${away.goals}`} aria-live="polite" aria-atomic="true">{away.goals}</strong>
  </div>;
}
