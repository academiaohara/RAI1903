import type { CSSProperties } from "react";
import { Trophy } from "lucide-react";
import Image from "next/image";
import { DEMO_SEASON, type Career } from "@/lib/football-heads/season";
import { TROPHIES, careerTrophies } from "@/lib/football-heads/trophies";
import styles from "./trophy-cabinet.module.css";

function seasonLabel(season: number) {
  const year = Number(DEMO_SEASON.split("-")[0]) + season - 1;
  return `${year}/${String((year + 1) % 100).padStart(2, "0")}`;
}

export function TrophyCabinet({ career, clubName }: { career: Career; clubName: string }) {
  const trophies = careerTrophies(career);
  const total = trophies.reduce((count, trophy) => count + trophy.seasons.length, 0);
  const seasonsByTrophy = new Map<string, number[]>(trophies.map(({ id, seasons }) => [id, seasons]));
  return (
    <section className={styles.cabinet} aria-labelledby="trophy-cabinet-title">
      <header className={styles.heading}>
        <div><p>{clubName}</p><h2 id="trophy-cabinet-title">Vitrina de trofeos</h2></div>
        <span><Trophy size={18} aria-hidden="true" /> {total} {total === 1 ? "título" : "títulos"}</span>
      </header>
      <ul className={styles.shelf} aria-label="Trofeos por competición">
        {Object.entries(TROPHIES).map(([id, { name, color }]) => {
          const seasons = seasonsByTrophy.get(id);
          return (
            <li key={id} className={styles.trophy} data-won={Boolean(seasons)} style={{ "--trophy-color": color } as CSSProperties}>
              <Image className={styles.sprite} src={`/juegos/football-heads/trofeos/${id}.png`} alt="" width={80} height={80} unoptimized />
              <div><h3>{name}</h3><p>{seasons ? seasons.map(seasonLabel).join(" · ") : "Por ganar"}</p></div>
              {seasons && <strong aria-label={`${seasons.length} ${seasons.length === 1 ? "título" : "títulos"}`}>×{seasons.length}</strong>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
