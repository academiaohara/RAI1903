"use client";

import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight, MapPin, Shield } from "lucide-react";
import { cycleSelectionIndex, resolveClubSelection, type ClubSelectionLeague } from "@/lib/football-heads/club-selection";
import { DIVISIONS } from "@/lib/football-heads/divisions";
import type { HeadClub } from "@/lib/football-heads/types";
import styles from "./team-selector.module.css";

export interface TeamSelectorProps {
  value: string;
  onChange: (clubId: string) => void;
  leagues: ClubSelectionLeague[];
  label?: string;
  compact?: boolean;
}

type SelectionRow = "league" | "team";

function TeamCrest({ club }: { club: HeadClub }) {
  const [failed, setFailed] = useState(false);
  if (failed || !club.crest.startsWith("/")) return <Shield className={styles.fallback} aria-hidden="true" />;
  // eslint-disable-next-line @next/next/no-img-element -- Clubs also use the local crest-file endpoint.
  return <img src={club.crest} alt="" onError={() => setFailed(true)} draggable={false} />;
}

/** Country, competition and club carousel shared by career setup and friendlies. */
export function TeamSelector({ value, onChange, leagues, label = "Elegir equipo", compact = false }: TeamSelectorProps) {
  const id = useId();
  const leagueRef = useRef<HTMLDivElement>(null);
  const teamRef = useRef<HTMLDivElement>(null);
  const remembered = useRef<Record<string, string>>({});
  const [activeRow, setActiveRow] = useState<SelectionRow>("team");
  const available = leagues.filter((league) => league.clubs.length > 0);
  const { leagueIndex, clubIndex } = resolveClubSelection(available, value);
  const league = available[leagueIndex];
  const club = league?.clubs[clubIndex];

  if (!league || !club) return <div className={styles.empty} role="status">No hay equipos disponibles.</div>;

  const palette = DIVISIONS[league.division].palette;
  const theme = { "--selector-accent": palette.accent, "--selector-bright": palette.accentBright, "--selector-dark": palette.accentDark } as CSSProperties;
  const group = league.id === "rfef-1" ? "Grupo I" : league.id === "rfef-2" ? "Grupo II" : null;

  function changeClub(direction: -1 | 1) {
    if (league.clubs.length < 2) return;
    const next = league.clubs[cycleSelectionIndex(clubIndex, direction, league.clubs.length)];
    if (!next) return;
    remembered.current[league.id] = next.id;
    onChange(next.id);
  }

  function changeLeague(direction: -1 | 1) {
    if (available.length < 2) return;
    remembered.current[league.id] = club.id;
    const nextLeague = available[cycleSelectionIndex(leagueIndex, direction, available.length)];
    if (!nextLeague) return;
    const lastClub = nextLeague.clubs.find((entry) => entry.id === remembered.current[nextLeague.id]);
    const next = lastClub ?? nextLeague.clubs[0];
    if (next) onChange(next.id);
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>, row: SelectionRow) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      const direction = event.key === "ArrowLeft" ? -1 : 1;
      if (row === "league") changeLeague(direction); else changeClub(direction);
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      event.stopPropagation();
      (row === "league" ? teamRef : leagueRef).current?.focus();
    }
  }

  function focusRow(event: MouseEvent<HTMLDivElement>) {
    if (!(event.target instanceof Element) || !event.target.closest("button")) event.currentTarget.focus();
  }

  return <div className={`${styles.selector} ${compact ? styles.compact : ""}`} style={theme} role="group" aria-label={label}>
    <div className={styles.country}>
      <span className={styles.fieldLabel}>País</span>
      <span className={styles.countryName}><svg viewBox="0 0 30 20" aria-hidden="true"><path fill="#c9192e" d="M0 0h30v20H0z" /><path fill="#ffd344" d="M0 5h30v10H0z" /></svg>España</span>
    </div>

    <div ref={leagueRef} className={`${styles.row} ${styles.leagueRow}`} data-active={activeRow === "league"} role="group" aria-labelledby={`${id}-league`} aria-describedby={`${id}-help`} tabIndex={0} onFocus={() => setActiveRow("league")} onClick={focusRow} onKeyDown={(event) => handleKeys(event, "league")}>
      <button type="button" className={styles.arrow} onClick={() => changeLeague(-1)} disabled={available.length < 2} aria-label="Liga anterior"><ChevronLeft size={20} /></button>
      <div className={styles.leagueName}><span className={styles.fieldLabel} id={`${id}-league`}>Liga</span><strong>{group ? DIVISIONS[league.division].name : league.label}</strong>{group && <small>{group}</small>}</div>
      <button type="button" className={styles.arrow} onClick={() => changeLeague(1)} disabled={available.length < 2} aria-label="Liga siguiente"><ChevronRight size={20} /></button>
    </div>

    <div ref={teamRef} className={`${styles.row} ${styles.teamRow}`} data-active={activeRow === "team"} data-team-selector-focus role="group" aria-labelledby={`${id}-team`} aria-describedby={`${id}-help`} tabIndex={0} onFocus={() => setActiveRow("team")} onClick={focusRow} onKeyDown={(event) => handleKeys(event, "team")}>
      <button type="button" className={styles.arrow} onClick={() => changeClub(-1)} disabled={league.clubs.length < 2} aria-label="Equipo anterior"><ChevronLeft size={24} /></button>
      <div className={styles.teamInfo} aria-live="polite" aria-atomic="true">
        <span className={styles.fieldLabel} id={`${id}-team`}>Equipo</span>
        <div className={styles.crest}><TeamCrest key={`${club.id}:${club.crest}`} club={club} /></div>
        <strong className={styles.teamName}>{club.name}</strong>
        <span className={styles.counter}><span className={styles.srOnly}>{league.label}. </span>{clubIndex + 1}<i>/</i>{league.clubs.length}</span>
        {club.stadium && <span className={styles.stadium} title={club.stadium}><MapPin size={10} aria-hidden="true" />{club.stadium}</span>}
      </div>
      <button type="button" className={styles.arrow} onClick={() => changeClub(1)} disabled={league.clubs.length < 2} aria-label="Equipo siguiente"><ChevronRight size={24} /></button>
    </div>
    <p className={styles.help} id={`${id}-help`}>↑ ↓ Liga / equipo <span>·</span> ← → Cambiar</p>
  </div>;
}
