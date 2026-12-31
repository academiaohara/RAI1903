import { ArrowRight, BookOpen, Gamepad2, Medal, RotateCcw, Swords, Trophy } from "lucide-react";
import Image from "next/image";
import type { HeadClub, HeadPlayer } from "@/lib/football-heads/types";
import { DEMO_SEASON } from "@/lib/football-heads/season";
import { DIVISIONS, type DivisionId } from "@/lib/football-heads/divisions";
import { HeadPortrait } from "./HeadPortrait";
import styles from "./menu.module.css";

export type MenuTarget = "season" | "new-season" | "friendly" | "achievements" | "trophies" | "help";

interface MainMenuProps {
  club: HeadClub;
  player: HeadPlayer;
  opponent: { club: HeadClub; player: HeadPlayer } | null;
  seasonLine: string;
  season: number;
  coins: number;
  position: string;
  achievements: { done: number; total: number };
  seasonComplete: boolean;
  allowLocalMultiplayer: boolean;
  division?: DivisionId;
  competitionName?: string;
  onSelect: (target: MenuTarget) => void;
}

/** Title content sits over the shared stadium supplied once by the game frame. */
export function MainMenu({ club, player, opponent, seasonLine, season, achievements, onSelect, allowLocalMultiplayer, division = "primera-rfef", competitionName }: MainMenuProps) {
  const startYear = Number(DEMO_SEASON.split("-")[0]) + season - 1;
  const seasonLabel = `${startYear}/${String((startYear + 1) % 100).padStart(2, "0")}`;
  return (
    <section className={styles.menu} aria-label="Menú principal de RAI Heads">
      <div className={styles.headLeft} aria-hidden="true"><HeadPortrait club={club} player={player} /><span>{player.name}</span></div>
      {opponent && <div className={styles.headRight} aria-hidden="true"><HeadPortrait club={opponent.club} player={opponent.player} /><span>{opponent.player.name}</span></div>}

      <div className={styles.center}>
        <p className={styles.kicker}>{(competitionName ?? DIVISIONS[division].name).toUpperCase()} · {seasonLabel} · TEMPORADA {season}</p>
        <h1 className={styles.logo}><Image src="/juegos/football-heads/rai-heads-logo.svg" alt="RAI HEADS" width={760} height={252} unoptimized loading="eager" /></h1>
        <div className={styles.mobileMatchup} aria-hidden="true">
          <div className={styles.mobileHead}><HeadPortrait club={club} player={player} /><span>{player.name.split(" ")[0]}</span></div>
          {opponent && <>
            <b className={styles.mobileVs}>VS</b>
            <div className={`${styles.mobileHead} ${styles.mobileHeadAway}`}><HeadPortrait club={opponent.club} player={opponent.player} /><span>{opponent.player.name.split(" ")[0]}</span></div>
          </>}
        </div>

        <nav className={styles.buttons} aria-label="Menú principal">
          <button type="button" className={`${styles.button} ${styles.primary}`} onClick={() => onSelect("season")}>
            <Gamepad2 size={22} /><span><strong>Continuar temporada</strong><small>{seasonLine}</small></span><ArrowRight size={20} />
          </button>
          <button type="button" className={styles.button} onClick={() => onSelect("friendly")}><Swords size={20} /><span><strong>Amistoso</strong><small>{allowLocalMultiplayer ? "CPU o 2 jugadores" : "Contra la CPU"}</small></span></button>
          <button type="button" className={styles.button} onClick={() => onSelect("new-season")}><RotateCcw size={20} /><span><strong>Nueva temporada</strong><small>Elige escudo</small></span></button>
          <button type="button" className={styles.button} onClick={() => onSelect("trophies")}><Trophy size={20} /><span><strong>Vitrina</strong><small>Tus trofeos</small></span></button>
          <button type="button" className={styles.button} onClick={() => onSelect("achievements")}><Medal size={20} /><span><strong>Logros</strong><small>{achievements.done} de {achievements.total}</small></span></button>
          <button type="button" className={styles.button} onClick={() => onSelect("help")}><BookOpen size={20} /><span><strong>Cómo se juega</strong><small>Controles y objetos</small></span></button>
        </nav>
        <p className={styles.keys}><kbd>←</kbd><kbd>→</kbd> moverse · <kbd>↑</kbd> saltar · <kbd>Espacio</kbd> chutar · <kbd>B</kbd> cabezón · <kbd>P</kbd> pausa</p>
      </div>

      <div className={`${styles.sticker} ${styles.stickerLeft}`} aria-hidden="true">¡Defiende tu escudo!</div>
      <div className={`${styles.sticker} ${styles.stickerRight}`} aria-hidden="true">{division === "primera-rfef" ? "¡Rumbo a Segunda!" : division === "segunda" ? "¡Rumbo a Primera!" : "¡A por la Liga!"}</div>
      <div className={`${styles.sticker} ${styles.stickerVar}`} aria-hidden="true">¡Cabeza y bota!</div>
    </section>
  );
}
