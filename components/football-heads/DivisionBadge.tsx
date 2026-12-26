import { DIVISIONS, type DivisionId } from "@/lib/football-heads/divisions";
import styles from "./division-badge.module.css";

export function DivisionBadge({ division, className }: { division: DivisionId; className?: string }) {
  const label = DIVISIONS[division].name;
  if (division === "primera-rfef") {
    // eslint-disable-next-line @next/next/no-img-element -- Exact local competition badge supplied by the user.
    return <img src="/juegos/football-heads/rfef-scoreboard-logo.svg" alt={label} className={`${styles.mark} ${className ?? ""}`} />;
  }
  // eslint-disable-next-line @next/next/no-img-element -- Official transparent logo supplied by the user.
  return <img className={`${styles.mark} ${className ?? ""}`} src="/juegos/football-heads/laliga-white.png" alt={label} />;
}
