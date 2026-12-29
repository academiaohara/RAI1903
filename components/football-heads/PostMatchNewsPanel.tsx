"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Info, Newspaper, Shield } from "lucide-react";
import type { CareerEventLog } from "@/lib/football-heads/season";
import type { HeadClub, HeadPlayer } from "@/lib/football-heads/types";
import { HeadPortrait } from "./HeadPortrait";
import styles from "./post-match-news.module.css";

export interface PostMatchNewsPanelProps {
  club: HeadClub;
  editionLabel: string;
  events: CareerEventLog[];
  onBackToResult?: () => void;
  onContinue: () => void;
}

function eventPriority(event: CareerEventLog): number {
  // Routine single yellow card goes to "En breve" if a bigger headline also happened.
  if (event.id.endsWith("-yellow")) return 1;
  if (event.id.endsWith("-pardon")) return 2;
  if (event.tone === "bad") return 4;
  return 3;
}

function defaultSection(event: CareerEventLog): string {
  if (event.section) return event.section;
  if (event.tone === "good") return "PROTAGONISTA";
  if (event.tone === "bad") return "ÚLTIMA HORA";
  return "VESTUARIO";
}

function defaultConsequence(event: CareerEventLog): string {
  return event.consequence ?? event.description;
}

function ToneIcon({ tone }: { tone: CareerEventLog["tone"] }) {
  if (tone === "good") return <CheckCircle2 size={15} aria-hidden="true" />;
  if (tone === "bad") return <AlertTriangle size={15} aria-hidden="true" />;
  return <Info size={15} aria-hidden="true" />;
}

function ClubCrest({ club }: { club: HeadClub }) {
  const [failed, setFailed] = useState(false);
  if (failed || !club.crest.startsWith("/")) return <Shield className={styles.crestFallback} aria-hidden="true" style={{ color: club.colors[0] }} />;
  // eslint-disable-next-line @next/next/no-img-element -- Local game crests also support the crest-file endpoint.
  return <img src={club.crest} alt="" className={styles.crestPhoto} onError={() => setFailed(true)} />;
}

export function PostMatchNewsPanel({ club, editionLabel, events, onBackToResult, onContinue }: PostMatchNewsPanelProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);

  const ordered = [...events].sort((a, b) => eventPriority(b) - eventPriority(a));
  const lead = ordered[0];
  const briefs = ordered.slice(1);
  const leadPlayer: HeadPlayer | undefined = lead?.playerId
    ? club.players.find((entry) => entry.id === lead.playerId)
    : undefined;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      panelRef.current?.querySelector<HTMLButtonElement>("[data-news-primary]")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function handleKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onContinue();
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

  if (!lead) return null;

  const leadToneClass = lead.tone === "good" ? styles.toneGood : lead.tone === "bad" ? styles.toneBad : styles.toneNeutral;

  return (
    <section
      ref={panelRef}
      className={styles.paper}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={handleKeys}
    >
      <header className={styles.masthead}>
        <div className={styles.mastheadMeta}>
          <span>EDICIÓN POST-PARTIDO</span>
          <span>{editionLabel}</span>
        </div>
        <div className={styles.mastheadTitle}>
          <Newspaper size={18} aria-hidden="true" />
          <strong>EL CABEZAZO</strong>
          <em>{club.shortName.toUpperCase()}</em>
        </div>
        <div className={styles.mastheadEdition}>
          <span>{ordered.length === 1 ? "ÚLTIMA HORA" : `${ordered.length} NOTICIAS`}</span>
        </div>
      </header>

      <div className={styles.body}>
        <article className={`${styles.leadStory} ${leadToneClass}`}>
          <figure className={styles.photoFrame}>
            <div className={styles.photoBox}>
              {leadPlayer ? (
                <HeadPortrait club={club} player={leadPlayer} className={styles.portrait} />
              ) : (
                <ClubCrest key={`${club.id}:${club.crest}`} club={club} />
              )}
            </div>
            <figcaption>
              {leadPlayer ? `${leadPlayer.name} · #${leadPlayer.number}` : club.shortName}
            </figcaption>
          </figure>

          <div className={styles.leadCopy}>
            <span className={styles.sectionRibbon}>{defaultSection(lead)}</span>
            <h2 id={titleId} className={styles.headline}>{lead.title}</h2>
            <p className={styles.deck}>{lead.description}</p>
            <div className={styles.consequenceBox}>
              <ToneIcon tone={lead.tone} />
              <div>
                <small>CONSECUENCIA</small>
                <strong>{defaultConsequence(lead)}</strong>
              </div>
            </div>
          </div>
        </article>

        {briefs.length > 0 && (
          <div className={styles.briefsSection} aria-label="Otras noticias tras el partido">
            <span className={styles.briefsLabel}>EN BREVE</span>
            <ul className={styles.briefsGrid}>
              {briefs.map((entry) => {
                const briefTone = entry.tone === "good" ? styles.briefGood : entry.tone === "bad" ? styles.briefBad : styles.briefNeutral;
                return (
                  <li key={entry.id} className={`${styles.briefCard} ${briefTone}`}>
                    <div className={styles.briefHeader}>
                      <span>{defaultSection(entry)}</span>
                      <strong>{entry.title}</strong>
                    </div>
                    <p>{defaultConsequence(entry)}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <footer className={styles.actions}>
        {onBackToResult && (
          <button type="button" className={styles.secondary} onClick={onBackToResult}>
            <ArrowLeft size={15} /> Ver resultado
          </button>
        )}
        <button type="button" data-news-primary className={styles.primary} onClick={onContinue}>
          Entendido · Ir al vestuario <ArrowRight size={17} />
        </button>
      </footer>
    </section>
  );
}
