import type { CSSProperties } from "react";
import styles from "./stadium.module.css";

/** Shared decoration for the title screen and every other screen outside a match. */
export function StadiumBackdrop({ homeColor, awayColor = "#c5f477" }: { homeColor: string; awayColor?: string }) {
  const crowd = { "--home": homeColor, "--away": awayColor } as CSSProperties;
  return <div className={styles.stadium} style={crowd} aria-hidden="true">
    <div className={styles.roof} />
    <div className={styles.lightLeft} /><div className={styles.lightRight} />
    <div className={styles.stands}><div className={styles.crowd} /><div className={styles.crowdLower} /></div>
    <div className={styles.boards}><span>RAI 1903</span><span>FÚTBOL · CABEZAS · CAOS</span><span>RAI 1903</span><span>PRIMERA FEDERACIÓN</span></div>
    <div className={styles.pitch}><i /><b /></div>
  </div>;
}
