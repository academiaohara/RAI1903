"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, Coins, Newspaper, RotateCcw, Shield, Trophy } from "lucide-react";
import type { HeadClub, MatchMode, MatchResult, Side } from "@/lib/football-heads/types";
import { DIVISIONS, type DivisionId } from "@/lib/football-heads/divisions";
import { DivisionBadge } from "./DivisionBadge";
import styles from "./match-result.module.css";

export interface MatchResultPanelProps {
  home: HeadClub;
  away: HeadClub;
  result: MatchResult;
  kind: "career" | "friendly";
  controlledSide: Side;
  mode?: MatchMode;
  division?: DivisionId;
  competitionLabel?: string;
  aggregateLead?: number;
  reward?: number;
  newsCount?: number;
  stats?: { label: string; home: number; away: number }[];
  posts?: number;
  onReplay?: () => void;
  onViewNews?: () => void;
  onReturn: () => void;
}

function ClubCrest({ club }: { club: HeadClub }) {
  const [failed, setFailed] = useState(false);
  if (failed || !club.crest.startsWith("/")) return <Shield aria-hidden="true" style={{ color: club.colors[0] }} />;
  // eslint-disable-next-line @next/next/no-img-element -- Game crests also use the local crest-file endpoint.
  return <img src={club.crest} alt="" onError={() => setFailed(true)} />;
}

function Team({ club, side, mode }: { club: HeadClub; side: Side; mode: MatchMode }) {
  return <div className={styles.team}>
    <div className={styles.crest}><ClubCrest key={`${club.id}:${club.crest}`} club={club} /></div>
    <strong title={club.name}>{club.shortName}</strong>
    <small>{mode === "versus" ? (side === "home" ? "JUGADOR 1" : "JUGADOR 2") : side === "home" ? "LOCAL" : "VISITANTE"}</small>
  </div>;
}

/** The season has already saved this result; this panel presents it cleanly without scrolling. */
export function MatchResultPanel({ home, away, result, kind, controlledSide, mode = "cpu", division = "primera-rfef", competitionLabel, aggregateLead, reward = 0, newsCount = 0, stats = [], posts = 0, onReplay, onViewNews, onReturn }: MatchResultPanelProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const difference = result.homeGoals - result.awayGoals + (aggregateLead ?? 0);
  const tied = difference === 0;
  const won = controlledSide === "home" ? difference > 0 : difference < 0;
  const heading = mode === "versus" ? "Final del amistoso" : aggregateLead !== undefined ? won ? "¡Clasificado!" : "Eliminado" : tied ? "Empate" : won ? "¡Ganaste!" : "Derrota";
  const summary = mode === "versus"
    ? tied ? "Empate entre J1 y J2" : `Gana ${result.homeGoals > result.awayGoals ? "J1" : "J2"}`
    : `${home.name} · ${away.name}`;
  const hasStats = stats.length > 0 || posts > 0;
  const hasNews = kind === "career" && newsCount > 0 && Boolean(onViewNews);

  useEffect(() => {
    const frame = requestAnimationFrame(() => panelRef.current?.querySelector<HTMLButtonElement>("[data-result-primary]")?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, []);

  function handleKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (hasNews && onViewNews) onViewNews();
      else onReturn();
      return;
    }
    if (event.key !== "Tab") return;
    const buttons = panelRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
    if (!buttons?.length) return;
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey && event.target === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && event.target === last) { event.preventDefault(); first.focus(); }
  }

  return <section ref={panelRef} className={`${styles.panel} ${hasStats ? styles.panelWide : ""}`} role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={handleKeys}>
    <header className={styles.header}>
      {competitionLabel ? <Trophy aria-hidden="true" size={16} /> : <DivisionBadge division={division} />}
      <span>{competitionLabel ? competitionLabel.toUpperCase() : kind === "career" ? DIVISIONS[division].name.toUpperCase() : "PARTIDO AMISTOSO"}</span>
      <strong>FINAL</strong>
    </header>
    <div className={`${styles.content} ${hasStats ? styles.contentSplit : ""}`}>
      <div className={styles.mainColumn}>
        <div className={styles.outcome}>
          <Trophy size={19} aria-hidden="true" />
          <h2 id={titleId}>{heading}</h2>
        </div>
        <div className={styles.scoreboard} aria-label={`${home.name} ${result.homeGoals}, ${away.name} ${result.awayGoals}`}>
          <Team club={home} side="home" mode={mode} />
          <div className={styles.score}><strong>{result.homeGoals}</strong><span>–</span><strong>{result.awayGoals}</strong></div>
          <Team club={away} side="away" mode={mode} />
        </div>
        <p className={styles.summary}>{summary}</p>
        {kind === "career" && <div className={styles.reward}><Coins size={17} aria-hidden="true" /><strong>+{Math.max(0, reward)}</strong><span>monedas para este jugador</span></div>}
      </div>
      {hasStats && <div className={styles.statistics}>
        {stats.length > 0 && <table>
          <caption>Estadísticas del partido</caption>
          <thead><tr><th scope="col">{home.shortName}</th><th scope="col"><span className={styles.visuallyHidden}>Estadística</span></th><th scope="col">{away.shortName}</th></tr></thead>
          <tbody>{stats.map((entry) => <tr key={entry.label}><td>{entry.home}</td><th scope="row">{entry.label}</th><td>{entry.away}</td></tr>)}</tbody>
        </table>}
        {posts > 0 && <p className={styles.posts}>{posts === 1 ? "1 balón al palo" : `${posts} balones al palo`}</p>}
      </div>}
    </div>
    <footer className={styles.actions}>
      {kind === "friendly" && onReplay && <button type="button" data-result-primary className={styles.primary} onClick={onReplay}><RotateCcw size={16} /> Revancha</button>}
      {hasNews && onViewNews ? (
        <button type="button" data-result-primary className={styles.primary} onClick={onViewNews}>
          <Newspaper size={16} aria-hidden="true" />
          {newsCount === 1 ? "Ver portada post-partido" : `Ver noticias post-partido (${newsCount})`}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      ) : (
        <button type="button" data-result-primary={kind === "career" || !onReplay ? true : undefined} className={kind === "career" || !onReplay ? styles.primary : styles.secondary} onClick={onReturn}>
          {kind === "career" ? <>Volver a temporada <ArrowRight size={16} /></> : <><ArrowLeft size={15} /> Volver al amistoso</>}
        </button>
      )}
    </footer>
  </section>;
}
