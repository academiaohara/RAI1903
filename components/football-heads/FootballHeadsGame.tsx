"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";
import Link from "next/link";
import NextImage from "next/image";
import { ArrowLeft, ArrowRight, Check, Coins, Flame, Gamepad2, Maximize2, Medal, Music, Pause, Play, RotateCcw, Shield, Smartphone, Swords, Target, Trophy, Users, Volume2, VolumeX, Zap } from "lucide-react";
import { ACHIEVEMENTS, EMPTY_ACHIEVEMENTS, achievementName, careerAchievements, loadAchievements, matchAchievements, saveAchievements, unlock, type AchievementId, type AchievementState } from "@/lib/football-heads/achievements";
import { FOOTBALL_HEADS_ART, headArtFor } from "@/lib/football-heads/art-manifest";
import { ORIGINAL_ARENA_LAYOUTS as ARENA_LAYOUTS, originalArenaLayout as arenaLayout, randomOriginalArena as randomArena } from "@/lib/football-heads/original-arenas";
import { HeadsAudio } from "@/lib/football-heads/audio";
import { effectsForRules } from "@/lib/football-heads/effects";
import { DIVISIONS, DIVISION_ORDER, divisionDifficulty, divisionForClub, type DivisionId } from "@/lib/football-heads/divisions";
import { buildClubSelectionLeagues } from "@/lib/football-heads/club-selection";
import { cupTheme } from "@/lib/football-heads/competition-theme";
import { createDivisionPreview, type PreviewDivision } from "@/lib/football-heads/division-preview";
import { EUROPEAN_CLUBS, EUROPEAN_COMPETITIONS, isEuropeanCompetition } from "@/lib/football-heads/europe";
import { OriginalFootballEngine } from "@/lib/football-heads/original-runtime";
import { HeldMatchInputs, joystickAxis } from "@/lib/football-heads/input";
import { DEMO_SEASON, HEAD_CLUBS, ALL_HEAD_CLUBS, ITEM_LABELS, UPGRADE_LABELS, buyItem, buyUpgrade, completeFixture, consumeItems, createCareer, getNextFixture, getStandings, isPlayerSuspended, nextSeason, parseCareer, playerCondition, selectCareerPlayer, careerDivision, careerGroup, divisionTotalRounds, fixtureCompetition, fixtureLabel, getCareerClubs, isCupFixture, type Career, type CareerEventLog, type CareerFixture } from "@/lib/football-heads/season";
import type { ArenaId, EffectId, HeadClub, ItemId, MatchArt, MatchEvent, MatchInput, MatchOptions, MatchResult, MatchSnapshot, RuleSet, Side, UpgradeId } from "@/lib/football-heads/types";
import { AchievementsPanel } from "./AchievementsPanel";
import { HeadPortrait } from "./HeadPortrait";
import { DivisionBadge } from "./DivisionBadge";
import { LaLigaScoreboard, laLigaClock } from "./LaLigaScoreboard";
import { MainMenu, type MenuTarget } from "./MainMenu";
import { MatchResultPanel } from "./MatchResultPanel";
import { PostMatchNewsPanel } from "./PostMatchNewsPanel";
import { SeasonHub } from "./SeasonHub";
import { StadiumBackdrop } from "./StadiumBackdrop";
import { TeamSelector } from "./TeamSelector";
import { TrophyCabinet } from "./TrophyCabinet";
import styles from "./football-heads.module.css";

const SAVE_KEY = `rai-football-heads-demo-${DEMO_SEASON}-v1`;
const SETTINGS_KEY = "rai-football-heads-settings-v1";
const MAX_BOOT_RETRIES = 2;
const MOBILE_GAME = "(max-width: 767px), (max-width: 1024px) and (max-height: 540px)";
const ROTATE_TO_PLAY = "(max-width: 767px) and (orientation: portrait)";
const watchMobileGame = (callback: () => void) => {
  const media = window.matchMedia(MOBILE_GAME);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const isMobileGame = () => window.matchMedia(MOBILE_GAME).matches;
const serverMobileGame = () => false;
const watchFullscreen = (callback: () => void) => {
  document.addEventListener("fullscreenchange", callback);
  return () => document.removeEventListener("fullscreenchange", callback);
};
const fullscreenAvailable = () => document.fullscreenEnabled === true;
const fullscreenActive = () => document.fullscreenElement !== null;
const serverFullscreen = () => false;

function ShotIcon() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#ffb332" d="M3 9h15v3H3zM0 15h15v3H0zM4 21h13v3H4z" />
      <path fill="#fff5bf" d="M6 9h11v2H6zM2 15h12v2H2zM7 21h9v2H7z" />
      <path fill="#10182a" d="M16 5h8v1h3v2h2v3h2v10h-2v3h-2v2h-3v1h-8v-1h-3v-2h-2v-3H9V11h2V8h2V6h3z" />
      <path fill="#f9fcff" d="M16 7h8v1h2v2h2v3h1v6h-1v3h-2v2h-2v1h-8v-1h-2v-2h-2v-3h-1v-6h1v-3h2V8h2z" />
      <path fill="#aac4de" d="M26 10h2v3h1v6h-1v3h-2v2h-2v1h-8v-1h-2v-2h7v-1h3v-2h2z" />
      <path fill="#10182a" d="M18 6h5v3h-5zM10 12h3v1h1v4h-4zm16 1h1v-1h3v5h-4zM13 21h2v-1h3v4h-4zm9-1h3v1h2l-1 3h-4z" />
      <path fill="#10182a" d="M19 12h2v1h2v1h1v2h-1v3h-6v-3h-1v-2h1v-1h2z" />
    </svg>
  );
}

function JumpIcon() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#0c162b" d="M14 2h4v3h3v3h3v3h3v3h3v5H21v6H11v-6H2v-5h3v-3h3V8h3V5h3z" />
      <path fill="#76d4ff" d="M14 5h4v3h3v3h3v3h3v3h-8v6h-6v-6H5v-3h3v-3h3V8h3z" />
      <path fill="#fff" d="M14 5h4v3h3v3h3v3h-6v7h-5v-7H8v-3h3V8h3z" />
      <path fill="#76d4ff" d="M7 21h3v5H7zm15 0h3v5h-3zm-9 5h6v3h-6z" />
    </svg>
  );
}

interface TouchControlsProps {
  mode: "cpu" | "versus";
  controlledSide: Side;
  rules: RuleSet;
  bigLeft: number;
  homePower: number;
  awayPower: number;
  canInput: () => boolean;
  onHold: (source: string, side: Side, input: keyof MatchInput) => void;
  onRelease: (source: string) => void;
}

function TouchJoystick({ side, playerLabel, canInput, onHold, onRelease }: Pick<TouchControlsProps, "canInput" | "onHold" | "onRelease"> & { side: Side; playerLabel?: string }) {
  const pointer = useRef<number | null>(null);
  const direction = useRef<"left" | "right" | null>(null);
  const [offset, setOffset] = useState(0);
  const source = `joystick:${side}`;

  useEffect(() => () => {
    if (pointer.current !== null) onRelease(source);
  }, [source, onRelease]);

  const release = (id: number) => {
    if (pointer.current !== id) return;
    pointer.current = null;
    direction.current = null;
    setOffset(0);
    onRelease(source);
  };

  const slide = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== event.pointerId) return;
    if (!canInput()) { release(event.pointerId); return; }
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const axis = joystickAxis(event.clientX - left - width / 2, width);
    setOffset(axis);
    const next = axis === 0 ? null : axis < 0 ? "left" : "right";
    if (direction.current === next) return;
    direction.current = next;
    if (next) onHold(source, side, next);
    else onRelease(source);
  };

  return (
    <div
      className={styles.touchJoystick}
      role="group"
      aria-roledescription="joystick"
      aria-label={playerLabel ? `${playerLabel}: mover izquierda o derecha` : "Mover izquierda o derecha"}
      data-direction={offset < 0 ? "left" : offset > 0 ? "right" : "center"}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (event.button !== 0 || pointer.current !== null || !canInput()) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        pointer.current = event.pointerId;
        slide(event);
      }}
      onPointerMove={slide}
      onPointerUp={(event) => release(event.pointerId)}
      onPointerCancel={(event) => release(event.pointerId)}
      onLostPointerCapture={(event) => release(event.pointerId)}
    >
      <span className={styles.stickThumb} aria-hidden="true" style={{ transform: `translateX(${offset * 44}%)` }} />
    </div>
  );
}

function TouchActionButton({
  side,
  input,
  label,
  playerLabel,
  badge,
  ready = false,
  dimmed = false,
  canInput,
  onHold,
  onRelease,
  icon,
}: {
  side: Side;
  input: keyof MatchInput;
  label: string;
  playerLabel?: string;
  badge?: string;
  ready?: boolean;
  dimmed?: boolean;
  canInput: () => boolean;
  onHold: TouchControlsProps["onHold"];
  onRelease: TouchControlsProps["onRelease"];
  icon: React.ReactNode;
}) {
  const pointersRef = useRef<Set<number>>(new Set());
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    const pointers = pointersRef.current;
    return () => {
      for (const pointerId of pointers) onRelease(`touch:${pointerId}`);
      pointers.clear();
    };
  }, [onRelease]);

  const release = (event: PointerEvent<HTMLButtonElement>) => {
    if (!pointersRef.current.delete(event.pointerId)) return;
    onRelease(`touch:${event.pointerId}`);
    setPressed(pointersRef.current.size > 0);
  };

  return (
    <button
      type="button"
      className={`${styles.touchButton} ${ready ? styles.touchReady : ""} ${dimmed ? styles.touchDimmed : ""}`}
      data-input={input}
      data-pressed={pressed}
      aria-label={playerLabel ? `${playerLabel}: ${label}` : label}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (event.button !== 0 || !canInput()) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        pointersRef.current.add(event.pointerId);
        onHold(`touch:${event.pointerId}`, side, input);
        setPressed(true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      {icon}
      {badge && <em className={styles.touchBadge}>{badge}</em>}
    </button>
  );
}

function TouchMatchControls({ mode, controlledSide, rules, bigLeft, homePower, awayPower, canInput, onHold, onRelease }: TouchControlsProps) {
  if (mode === "versus") {
    return (
      <div className={`${styles.touchControls} ${styles.touchControlsVersus}`} aria-label="Controles táctiles de dos jugadores" role="group">
        {(["home", "away"] as const).map((side, index) => {
          const charge = side === "home" ? homePower : awayPower;
          const percent = Math.min(100, Math.floor(Math.max(0, charge) * 100));
          const ready = charge >= 1;
          const tag = `J${index + 1}`;
          return (
            <div key={side} className={styles.touchVersus} role="group" aria-label={`Jugador ${index + 1}`}>
              <span className={styles.touchPlayerTag} aria-hidden="true">{tag}</span>
              <TouchJoystick side={side} playerLabel={tag} canInput={canInput} onHold={onHold} onRelease={onRelease} />
              <div className={styles.touchVersusActions}>
                <TouchActionButton side={side} input="jump" label="Saltar" playerLabel={tag} canInput={canInput} onHold={onHold} onRelease={onRelease} icon={<JumpIcon />} />
                <TouchActionButton side={side} input="kick" label="Chutar" playerLabel={tag} canInput={canInput} onHold={onHold} onRelease={onRelease} icon={<ShotIcon />} />
                {rules === "extended" && (
                  <TouchActionButton side={side} input="power" label="Supertiro" playerLabel={tag} badge={ready ? "!" : `${percent}%`} ready={ready} dimmed={!ready} canInput={canInput} onHold={onHold} onRelease={onRelease} icon={<Zap aria-hidden="true" size={18} />} />
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  const charge = controlledSide === "home" ? homePower : awayPower;
  const percent = Math.min(100, Math.floor(Math.max(0, charge) * 100));
  const superReady = charge >= 1;

  return (
    <div className={styles.touchControls} aria-label="Controles táctiles" role="group">
      <div className={styles.touchLeftCluster}>
        {bigLeft > 0 && (
          <TouchActionButton side={controlledSide} input="big" label={`Cabezón (${bigLeft})`} badge={`×${bigLeft}`} canInput={canInput} onHold={onHold} onRelease={onRelease} icon={<Flame aria-hidden="true" size={18} />} />
        )}
        <TouchJoystick side={controlledSide} canInput={canInput} onHold={onHold} onRelease={onRelease} />
      </div>
      <div className={styles.touchRightCluster}>
        {rules === "extended" && (
          <TouchActionButton side={controlledSide} input="power" label="Supertiro" badge={superReady ? "!" : `${percent}%`} ready={superReady} dimmed={!superReady} canInput={canInput} onHold={onHold} onRelease={onRelease} icon={<Zap aria-hidden="true" size={18} />} />
        )}
        <div className={styles.touchMainRow}>
          <TouchActionButton side={controlledSide} input="jump" label="Saltar" canInput={canInput} onHold={onHold} onRelease={onRelease} icon={<JumpIcon />} />
          <TouchActionButton side={controlledSide} input="kick" label="Chutar" canInput={canInput} onHold={onHold} onRelease={onRelease} icon={<ShotIcon />} />
        </div>
      </div>
    </div>
  );
}
type Difficulty = "easy" | "normal" | "hard";
const DIFFICULTIES: { id: Difficulty; name: string; skill: number }[] = [
  { id: "easy", name: "Fácil", skill: 0.25 },
  { id: "normal", name: "Normal", skill: 0.55 },
  { id: "hard", name: "Difícil", skill: 0.85 },
];
type Session = { kind: "career"; division: DivisionId; options: Omit<MatchOptions, "onFinish" | "onUpdate" | "onSound" | "art">; fixture: CareerFixture } | { kind: "friendly"; division: DivisionId; options: Omit<MatchOptions, "onFinish" | "onUpdate" | "onSound" | "art"> };
type KeyBinding = { side: Side | null; input: keyof MatchInput };
// One player: arrows or WASD drive the same head. Two players: each half of the keyboard has its own head.
const SOLO_KEYS: Record<string, KeyBinding> = {
  ArrowLeft: { side: null, input: "left" }, KeyA: { side: null, input: "left" }, ArrowRight: { side: null, input: "right" }, KeyD: { side: null, input: "right" },
  ArrowUp: { side: null, input: "jump" }, KeyW: { side: null, input: "jump" }, Space: { side: null, input: "kick" }, KeyX: { side: null, input: "kick" }, ArrowDown: { side: null, input: "kick" }, KeyS: { side: null, input: "kick" },
  KeyC: { side: null, input: "power" }, KeyZ: { side: null, input: "power" }, ShiftLeft: { side: null, input: "power" }, ShiftRight: { side: null, input: "power" },
  KeyB: { side: null, input: "big" },
};
const VERSUS_KEYS: Record<string, KeyBinding> = {
  KeyA: { side: "home", input: "left" }, KeyD: { side: "home", input: "right" }, KeyW: { side: "home", input: "jump" }, Space: { side: "home", input: "kick" }, KeyS: { side: "home", input: "kick" }, ShiftLeft: { side: "home", input: "power" }, KeyQ: { side: "home", input: "power" },
  ArrowLeft: { side: "away", input: "left" }, ArrowRight: { side: "away", input: "right" }, ArrowUp: { side: "away", input: "jump" }, ArrowDown: { side: "away", input: "kick" }, Enter: { side: "away", input: "kick" }, ShiftRight: { side: "away", input: "power" }, Slash: { side: "away", input: "power" }, Minus: { side: "away", input: "power" },
};

function loadImage(src: string | undefined): HTMLImageElement | undefined {
  if (!src) return undefined;
  const image = new Image();
  image.decoding = "async";
  image.src = src;
  return image;
}

/** Only files listed in the art manifest are requested; the engine draws procedurally until they load. */
function loadMatchArt(options: Session["options"]): MatchArt {
  return {
    heads: { home: loadImage(headArtFor(options.home.player.id)), away: loadImage(headArtFor(options.away.player.id)) },
  };
}
const AVILES_ID = "real-aviles-industrial";

const CLUBS_BY_ID = new Map([...ALL_HEAD_CLUBS, ...EUROPEAN_CLUBS].map((club) => [club.id, club]));
const clubById = (id: string) => CLUBS_BY_ID.get(id) ?? HEAD_CLUBS[0]!;
const playerForRound = (club: HeadClub, round: number) => club.players[round % club.players.length]!;
const tierOfClub = (career: Career, club: HeadClub): DivisionId => DIVISION_ORDER.find((tier) => getCareerClubs(career, tier).some((entry) => entry.id === club.id)) ?? divisionForClub(club);

const NEW_CAREER_LEAGUES = buildClubSelectionLeagues();
const initialSnapshot: MatchSnapshot = { homeGoals: 0, awayGoals: 0, timeLeft: 60, phase: "countdown", announcement: "", homeEffect: "", awayEffect: "", paused: false };

function CrestImage({ club, className }: { club: HeadClub; className?: string }) {
  const [failed, setFailed] = useState(false);
  return !failed && club.crest.startsWith("/") ? (
    // eslint-disable-next-line @next/next/no-img-element -- Local game badges also support the crest-file endpoint.
    <img src={club.crest} alt={club.name} className={className} onError={() => setFailed(true)} />
  ) : <Shield className={className} aria-label={club.name} style={{ color: club.colors[0] }} />;
}

function Crest(props: { club: HeadClub; className?: string }) {
  return <CrestImage key={props.club.crest} {...props} />;
}

function ObjectLegendBadge({ src, color, icon }: { src?: string; color: string; icon: string }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const showArt = loaded && !failed;
  return <span aria-hidden="true" className={`${styles.objectBadge} ${showArt ? styles.objectBadgeReady : ""}`} style={{ background: showArt ? "transparent" : color }}>
    {!showArt && icon}
    {src && !failed && (
      // eslint-disable-next-line @next/next/no-img-element -- Small local badge; the adjacent text already names the object.
      <img src={src} alt="" className={styles.objectBadgeImage} style={{ opacity: showArt ? 1 : 0 }} decoding="async" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />
    )}
  </span>;
}


function ArenaPreview({ choice }: { choice: ArenaId }) {
  const layout = arenaLayout(choice);
  return <svg className={styles.arenaPreview} viewBox="0 0 800 330" role="img" aria-label={`Obstáculos: ${layout.name}`}>
    {layout.panels.map((panel, index) => <rect key={`p${index}`} x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="4" transform={`rotate(${panel.rotation} ${panel.x + panel.w / 2} ${panel.y + panel.h / 2})`} />)}
    {layout.circles.map((circle, index) => <circle key={`c${index}`} cx={circle.x} cy={circle.y} r={circle.r} />)}
  </svg>;
}

function FieldDraw({ arena, onPlay, onBack }: { arena: ArenaId; onPlay: () => void; onBack: () => void }) {
  const target = ARENA_LAYOUTS.findIndex((layout) => layout.id === arena);
  const [tick, setTick] = useState(0);
  const spins = ARENA_LAYOUTS.length * 2 + target;
  const settled = tick >= spins;
  useEffect(() => {
    if (settled) return;
    // Decelerating wheel: quick at first, slower near the end.
    const timeout = window.setTimeout(() => setTick((value) => value + 1), 45 + Math.max(0, tick - spins + 6) * 45);
    return () => window.clearTimeout(timeout);
  }, [tick, spins, settled]);
  const shown = ARENA_LAYOUTS[tick % ARENA_LAYOUTS.length]!;
  return <div className={styles.matchOverlay}>
    <div className={`${styles.overlayCard} ${styles.fieldDraw}`} aria-live="polite">
      <span className={styles.eyebrow}>SORTEO DEL CAMPO</span>
      <div className={styles.fieldDrawWheel}><ArenaPreview choice={shown.id} /></div>
      <h2>{settled ? shown.name : "…"}</h2>
      <p>{settled ? shown.hint : `${ARENA_LAYOUTS.length} campos posibles`}</p>
      <button className={styles.primary} disabled={!settled} onClick={onPlay}>¡A jugar! <Play size={18} /></button>
      <button className={styles.textButton} onClick={onBack}>Volver</button>
    </div>
  </div>;
}

/** Friendly matches get a fresh field draw and CPU behaviour each time. */
const randomSeed = () => Math.floor(Math.random() * 1_000_000);
const MUSIC_KEY = "rai-football-heads-music-v1";
type MatchStats = { label: string; home: number; away: number }[];
/** Box score from the engine's match events (no extra engine hooks needed). */
function statsFrom(events: MatchEvent[]): MatchStats {
  const count = (side: Side, test: (event: MatchEvent) => boolean) => events.filter((event) => "side" in event && event.side === side && test(event)).length;
  const row = (label: string, test: (event: MatchEvent) => boolean) => ({ label, home: count("home", test), away: count("away", test) });
  return [
    row("Goles de cabeza", (event) => event.type === "goal" && event.method === "header"),
    row("Goles en propia", (event) => event.type === "goal" && event.method === "own"),
    row("Despejes en la línea", (event) => event.type === "clearance"),
    row("Objetos activados", (event) => event.type === "pickup"),
    row("Tarjetas amarillas", (event) => event.type === "card" && event.card === "yellow"),
    row("Tarjetas rojas", (event) => event.type === "card" && event.card === "red"),
    row("K.O. provocados", (event) => event.type === "ko"),
  ].filter((entry) => entry.home + entry.away > 0);
}

const clubCode = (club: HeadClub) => ({ "real-aviles-industrial": "AVI", lugo: "LUG", "celta-fortuna": "CEL", "osasuna-promesas": "OSA", "athletic-bilbao-b": "ATH" }[club.id] ?? club.shortName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z]/g, "").slice(0, 3).toUpperCase());

function BroadcastScoreboard({ session, snapshot }: { session: Session; snapshot: MatchSnapshot }) {
  const golden = snapshot.period === "GOL DE ORO";
  // Real-match clock: the arcade duration maps to 0'–90' (extra time 90'–120').
  const minute = snapshot.minute ?? 0;
  const clock = golden ? "120'+" : `${minute}'`;
  const theme = cupTheme(session.kind === "career" ? fixtureCompetition(session.fixture) : "league");
  if (!theme && session.division !== "primera-rfef") {
    const options = session.options;
    const humanRight = options.humanOnRight && options.mode !== "versus";
    const topSide = humanRight ? (options.controlledSide === "home" ? "away" : "home") : "home";
    const bottomSide = topSide === "home" ? "away" : "home";
    const goals = { home: snapshot.homeGoals, away: snapshot.awayGoals };
    return <LaLigaScoreboard className={styles.laligaScoreboardSlot} division={session.division}
      home={{ name: options[topSide].club.name, badge: <Crest club={options[topSide].club} />, goals: goals[topSide] }}
      away={{ name: options[bottomSide].club.name, badge: <Crest club={options[bottomSide].club} />, goals: goals[bottomSide] }}
      clock={laLigaClock(snapshot, options.duration)} period={snapshot.period} />;
  }
  return <div className={`${styles.broadcastScoreboard} ${theme ? styles.cupScoreboard : ""}`} aria-label={`${theme ? `${theme.name}. ` : ""}${session.options.home.club.name} ${snapshot.homeGoals}, ${session.options.away.club.name} ${snapshot.awayGoals}. ${snapshot.period || "Tiempo"} ${clock}`}>
    {theme ? <span className={styles.cupScoreboardTag} title={theme.name}>{theme.shortName}</span> : <DivisionBadge division={session.division} />}
    <time title={snapshot.period || "Minuto de partido"}>{snapshot.period && <small>{golden ? "ORO" : "PRÓR."}</small>}{clock}</time>
    {/* Clubs in pitch order: with the human on the right, the CPU's club is shown first. */}
    {(() => {
      const options = session.options;
      const humanRight = options.humanOnRight && options.mode !== "versus";
      const leftSide = humanRight ? (options.controlledSide === "home" ? "away" : "home") : "home";
      const rightSide = leftSide === "home" ? "away" : "home";
      const goals = { home: snapshot.homeGoals, away: snapshot.awayGoals };
      return <>
        <span className={styles.broadcastClub} title={options[leftSide].club.name}>{clubCode(options[leftSide].club)}</span>
        <strong>{goals[leftSide]}<span> - </span>{goals[rightSide]}</strong>
        <span className={styles.broadcastClub} title={options[rightSide].club.name}>{clubCode(options[rightSide].club)}</span>
      </>;
    })()}
  </div>;
}

function SuperMeter({ session, snapshot, side }: { session: Session; snapshot: MatchSnapshot; side: Side }) {
  const charge = Math.max(0, Math.min(1, snapshot[side === "home" ? "homePower" : "awayPower"] ?? 0));
  const ready = charge >= 1;
  const percent = ready ? 100 : Math.floor(charge * 100);
  const human = session.options.mode === "versus" || session.options.controlledSide === side;
  const key = session.options.mode === "versus" ? (side === "home" ? "Q / SHIFT IZQ." : "− / SHIFT DCHO.") : "C / SHIFT";
  const instruction = human ? `Con el balón cerca y delante, pulsa ${key}.` : "Supertiro de la CPU.";
  return <div className={`${styles.superMeter} ${side === "home" ? styles.superMeterHome : styles.superMeterAway} ${ready ? styles.superMeterReady : ""}`} role="meter" aria-label={`Supertiro de ${session.options[side].player.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={ready ? `Carga completa. ${instruction}` : `${percent}% cargado`} title={`La barra se llena con los toques y con el tiempo. ${instruction}`}>
    <div><strong>{clubCode(session.options[side].club)}</strong><span>{ready ? "LISTO" : `${percent}%`}</span></div>
    <i aria-hidden="true"><b style={{ width: `${charge * 100}%` }} /></i>
    <small className={human ? styles.superMeterKey : undefined}>{human ? key : "CPU"}</small>
  </div>;
}

export function FootballHeadsGame({ previewDivision }: { previewDivision?: PreviewDivision }) {
  const [career, setCareer] = useState<Career | null>(null);
  const careerRef = useRef<Career | null>(null);
  const [tab, setTab] = useState<"menu" | "locker" | "friendly" | "achievements" | "trophies" | "help">(previewDivision ? "locker" : "menu");
  const [trophyReturn, setTrophyReturn] = useState<"menu" | "locker">("menu");
  const [achievements, setAchievements] = useState<AchievementState>(EMPTY_ACHIEVEMENTS);
  const achievementsRef = useRef<AchievementState>(EMPTY_ACHIEVEMENTS);
  const [achievementToast, setAchievementToast] = useState<AchievementId[]>([]);
  const matchEventsRef = useRef<MatchEvent[]>([]);
  const [fieldReveal, setFieldReveal] = useState(false);
  const [bigLeft, setBigLeft] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [rules, setRules] = useState<RuleSet>("classic");
  const [muted, setMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [matchStats, setMatchStats] = useState<{ stats: MatchStats; posts: number } | null>(null);
  const audioRef = useRef<HeadsAudio | null>(null);
  const mutedRef = useRef(muted);
  const musicMutedRef = useRef(musicMuted);
  const [friendly, setFriendly] = useState({ homeClubId: AVILES_ID, homePlayer: 0, awayClubId: "ferrol", awayPlayer: 0, versus: false });
  const [group, setGroup] = useState<1 | 2>(1);
  const [setup, setSetup] = useState(false);
  const [setupClubId, setSetupClubId] = useState(AVILES_ID);
  const [storageWarning, setStorageWarning] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [runtimeStatus, setRuntimeStatus] = useState<"loading" | "ready" | "error">("loading");
  const [runtimeError, setRuntimeError] = useState("");
  const [result, setResult] = useState<(MatchResult & { reward: number; events?: CareerEventLog[] }) | null>(null);
  const [postMatchStep, setPostMatchStep] = useState<"result" | "news">("result");
  const [quitPrompt, setQuitPrompt] = useState(false);
  const quitPromptRef = useRef(false);
  const [toast, setToast] = useState("");
  const [duration, setDuration] = useState(60);
  const [helpSection, setHelpSection] = useState<"controls" | "season" | "objects">("controls");
  const [selectedEffectId, setSelectedEffectId] = useState<EffectId | null>(null);
  const [bootRetry, setBootRetry] = useState(0);
  const bootRetriesRef = useRef(0);
  const canvasRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<OriginalFootballEngine | null>(null);
  const gameRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const canFullscreen = useSyncExternalStore(watchFullscreen, fullscreenAvailable, serverFullscreen);
  const isFullscreen = useSyncExternalStore(watchFullscreen, fullscreenActive, serverFullscreen);
  const mobile = useSyncExternalStore(watchMobileGame, isMobileGame, serverMobileGame);
  const versus = !mobile && friendly.versus;
  const localMatchOnMobile = mobile && session?.options.mode === "versus" && !result;
  const pausedRef = useRef(false);
  const heldInputsRef = useRef(new HeldMatchInputs());
  const syncInputRef = useRef<() => void>(() => {});
  const setupCardRef = useRef<HTMLDivElement>(null);
  const setupReturnFocusRef = useRef<HTMLElement | null>(null);

  /** Unlocks ids (and remembers collected pickups); new ones pop a toast. */
  const award = useCallback((ids: AchievementId[], pickups?: EffectId[]) => {
    const { state, fresh } = unlock(achievementsRef.current, ids, pickups ?? achievementsRef.current.pickups);
    if (state === achievementsRef.current) return;
    achievementsRef.current = state;
    setAchievements(state);
    if (!previewDivision) saveAchievements(state);
    if (fresh.length) setAchievementToast((current) => [...current, ...fresh]);
  }, [previewDivision]);

  const commit = useCallback((next: Career) => {
    award(careerAchievements(next));
    careerRef.current = next;
    setCareer(next);
    if (previewDivision) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(next)); }
    catch { setStorageWarning("El navegador no permite guardar. Podrás jugar, pero el progreso se perderá al cerrar."); }
  }, [award, previewDivision]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      achievementsRef.current = previewDivision ? EMPTY_ACHIEVEMENTS : loadAchievements();
      setAchievements(achievementsRef.current);
      let saved: Career | null = null;
      try { if (!previewDivision) saved = parseCareer(localStorage.getItem(SAVE_KEY)); }
      catch { setStorageWarning("El guardado local no está disponible en este navegador."); }
      const next = previewDivision ? createDivisionPreview(previewDivision) : saved ?? createCareer(AVILES_ID, clubById(AVILES_ID).players[0]!.id);
      careerRef.current = next;
      setCareer(next);
      setSetupClubId(next.clubId);
      setGroup(careerGroup(next));
      setFriendly((current) => ({ ...current, homeClubId: next.clubId }));
      try {
        const settings: unknown = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "null");
        if (settings && typeof settings === "object") {
          const { difficulty: savedDifficulty, muted: savedMuted, rules: savedRules } = settings as { difficulty?: unknown; muted?: unknown; rules?: unknown };
          if (DIFFICULTIES.some((entry) => entry.id === savedDifficulty)) setDifficulty(savedDifficulty as Difficulty);
          if (typeof savedMuted === "boolean") setMuted(savedMuted);
          if (localStorage.getItem(MUSIC_KEY) === "off") setMusicMuted(true);
          if (savedRules === "classic" || savedRules === "extended") setRules(savedRules);
        }
      } catch { /* settings are a convenience only */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [previewDivision]);

  const saveSettings = useCallback((next: { difficulty: Difficulty; muted: boolean; rules: RuleSet }) => {
    if (previewDivision) return;
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }, [previewDivision]);

  useEffect(() => {
    mutedRef.current = muted;
    if (audioRef.current) audioRef.current.setMuted(muted);
    engineRef.current?.setSoundEnabled(!muted);
  }, [muted]);

  useEffect(() => { musicMutedRef.current = musicMuted; engineRef.current?.setMusicEnabled(!musicMuted); }, [musicMuted]);

  useEffect(() => () => audioRef.current?.destroy(), []);

  const audio = useCallback(() => {
    if (!audioRef.current) { audioRef.current = new HeadsAudio(); audioRef.current.setMuted(muted); audioRef.current.setMusicMuted(musicMuted); }
    return audioRef.current;
  }, [muted, musicMuted]);

  const focusLiveCanvas = useCallback(() => {
    requestAnimationFrame(() => {
      // Wait for resumed overlays to disappear; keep native dialog controls focused while they remain open.
      if (engineRef.current && !pausedRef.current && !quitPromptRef.current && !gameRef.current?.querySelector(`.${styles.matchOverlay}`)) {
        engineRef.current.focus();
      }
    });
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        const mobile = isMobileGame();
        const target = mobile ? rootRef.current : gameRef.current;
        if (!target?.requestFullscreen) return;
        await target.requestFullscreen({ navigationUI: "hide" });
        if (mobile && document.fullscreenElement === target) {
          const orientation = window.screen.orientation as (ScreenOrientation & { lock?: (orientation: "landscape") => Promise<void> }) | undefined;
          await orientation?.lock?.("landscape").catch(() => undefined);
        }
      }
    } catch {
      setToast("La pantalla completa no está disponible.");
    } finally {
      focusLiveCanvas();
    }
  }

  useEffect(() => {
    if (!achievementToast.length) return;
    const timeout = window.setTimeout(() => setAchievementToast((current) => current.slice(1)), 3200);
    return () => window.clearTimeout(timeout);
  }, [achievementToast]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!setup) return;
    const previous = setupReturnFocusRef.current;
    setupCardRef.current?.querySelector<HTMLElement>("[data-team-selector-focus]")?.focus();
    const trap = (event: KeyboardEvent) => {
      if (window.matchMedia(ROTATE_TO_PLAY).matches) return;
      if (event.key === "Escape") { event.preventDefault(); setSetup(false); return; }
      if (event.key !== "Tab") return;
      const controls = setupCardRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), select, [href], [tabindex="0"]');
      if (!controls?.length) return;
      const first = controls[0]; const last = controls[controls.length - 1];
      if (!setupCardRef.current?.contains(document.activeElement)) { event.preventDefault(); first.focus(); }
      else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", trap);
    return () => { document.removeEventListener("keydown", trap); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [setup]);

  useEffect(() => {
    if (!session || fieldReveal || !canvasRef.current) return;
    const sound = audioRef.current;
    const humans: Side[] = session.options.mode === "versus" ? ["home", "away"] : [session.options.controlledSide];
    matchEventsRef.current = [];
    const held = heldInputsRef.current;
    held.clear();
    let finished = false;
    let booted = false;
    const finish = (score: MatchResult) => {
      if (finished) return;
      finished = true;
      held.clear();
      sound?.stopCrowd();
      sound?.stopMusic();
      setMatchStats({ stats: statsFrom(matchEventsRef.current), posts: matchEventsRef.current.filter((event) => event.type === "post").length });
      const final = matchAchievements({ humans, events: matchEventsRef.current, result: score }, achievementsRef.current);
      award(final.earned, final.pickups);
      if (session.kind === "friendly") { setResult({ ...score, reward: 0 }); return; }
      const before = careerRef.current;
      if (!before) return;
      // Shop items are spent only by a completed match: big-head charges used, plus the small goal if brought.
      const own = session.options[session.options.controlledSide];
      const usedBig = matchEventsRef.current.filter((event) => event.type === "item" && event.id === "bigHead" && event.side === session.options.controlledSide).length;
      const yellowCards = matchEventsRef.current.filter((event) => event.type === "card" && event.card === "yellow" && event.side === session.options.controlledSide).length;
      const redCards = matchEventsRef.current.filter((event) => event.type === "card" && event.card === "red" && event.side === session.options.controlledSide).length;
      const next = consumeItems(completeFixture(before, score, { yellowCards, redCards }), { bigHead: usedBig, smallGoal: own.items?.smallGoal ? 1 : 0 });
      commit(next);
      setPostMatchStep("result");
      setResult({ ...score, reward: next.lastReward, events: next.lastEvents });
    };
    const engine = new OriginalFootballEngine(canvasRef.current, {
      ...session.options,
      art: loadMatchArt(session.options),
      onSound: (id) => sound?.play(id),
      onEvent: (event) => {
        matchEventsRef.current.push(event);
        if (event.type === "item" && event.id === "bigHead" && humans.includes(event.side)) setBigLeft((value) => Math.max(0, value - 1));
        const live = matchAchievements({ humans, events: matchEventsRef.current }, achievementsRef.current);
        award(live.earned, live.pickups);
      },
      onUpdate: (next) => {
        if (next.paused && !pausedRef.current) held.clear();
        pausedRef.current = next.paused;
        setSnapshot(next);
      },
      onFinish: finish,
    }, {
      onReady: () => { booted = true; setRuntimeStatus("ready"); focusLiveCanvas(); },
      onError: (error) => {
        // The original SWF sometimes stalls while booting: start it again before giving up.
        if (!booted && bootRetriesRef.current < MAX_BOOT_RETRIES) { bootRetriesRef.current += 1; setBootRetry((value) => value + 1); return; }
        setRuntimeError(error.message); setRuntimeStatus("error");
      },
    });
    engine.setSoundEnabled(!mutedRef.current);
    engine.setMusicEnabled(!musicMutedRef.current);
    engineRef.current = engine;
    pausedRef.current = false;
    if (!isMobileGame()) gameRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    const pauseLayout = window.matchMedia(session.options.mode === "versus" ? MOBILE_GAME : ROTATE_TO_PLAY);
    const keys = session.options.mode === "versus" ? VERSUS_KEYS : SOLO_KEYS;
    const syncInput = () => {
      if (session.options.mode === "versus") { engine.setInput(held.snapshot("home"), "home"); engine.setInput(held.snapshot("away"), "away"); }
      else engine.setInput(held.snapshot(session.options.controlledSide));
    };
    syncInputRef.current = syncInput;
    const keydown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && /INPUT|SELECT|TEXTAREA/.test(event.target.tagName)) return;
      if (pauseLayout.matches || quitPromptRef.current || finished) return;
      if (event.code === "Escape" || event.code === "KeyP") { event.stopPropagation(); if (!event.repeat) { event.preventDefault(); engine.setPaused(!pausedRef.current); focusLiveCanvas(); } return; }
      if (pausedRef.current || (event.target instanceof HTMLElement && event.target.closest("button, a, [role=button]"))) return;
      const binding = keys[event.code];
      if (binding && (binding.input !== "power" || session.options.rules === "extended")) {
        event.preventDefault(); event.stopPropagation(); held.hold(`key:${event.code}`, binding.side ?? session.options.controlledSide, binding.input); syncInput();
      }
    };
    const keyup = (event: KeyboardEvent) => { if (keys[event.code]) { event.stopPropagation(); held.release(`key:${event.code}`); syncInput(); } };
    const blur = () => { held.clear(); syncInput(); engine.setPaused(true); };
    const visibility = () => { if (document.hidden) blur(); };
    const pauseOnResize = () => { if (pauseLayout.matches && !finished) blur(); };
    // Capture before Ruffle's own listeners: the bridge sends the mapped keys once.
    window.addEventListener("keydown", keydown, true);
    window.addEventListener("keyup", keyup, true);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    pauseLayout.addEventListener("change", pauseOnResize);
    pauseOnResize();
    engine.focus();
    return () => {
      window.removeEventListener("keydown", keydown, true);
      window.removeEventListener("keyup", keyup, true);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibility);
      pauseLayout.removeEventListener("change", pauseOnResize);
      sound?.stopCrowd();
      sound?.stopMusic();
      held.clear();
      syncInputRef.current = () => {};
      engine.destroy();
      engineRef.current = null;
    };
  }, [session, fieldReveal, bootRetry, commit, award, focusLiveCanvas]);

  const canTouchInput = useCallback(() => !pausedRef.current && !quitPromptRef.current, []);
  const handleTouchHold = useCallback((source: string, side: Side, input: keyof MatchInput) => {
    heldInputsRef.current.hold(source, side, input);
    syncInputRef.current();
  }, []);
  const handleTouchRelease = useCallback((source: string) => {
    heldInputsRef.current.release(source);
    syncInputRef.current();
  }, []);

  if (!career) return <div className={styles.loading}><Gamepad2 size={42} /><p>Preparando el vestuario…</p></div>;

  const club = clubById(career.clubId);
  const careerTier = careerDivision(career);
  const nextFixture = getNextFixture(career);
  const displayTier = session?.division ?? (tab === "friendly" ? tierOfClub(career, clubById(friendly.homeClubId)) : careerTier);
  const themedFixture = session ? session.kind === "career" ? session.fixture : null : tab === "menu" || tab === "locker" ? nextFixture : null;
  const displayCompetition = themedFixture ? fixtureCompetition(themedFixture) : "league";
  const theme = cupTheme(displayCompetition);
  const palette = theme?.palette ?? DIVISIONS[displayTier].palette;
  const themeStyle = { "--division-accent": palette.accent, "--division-bright": palette.accentBright, "--division-dark": palette.accentDark, "--division-rgb": [1, 3, 5].map((start) => parseInt(palette.accent.slice(start, start + 2), 16)).join(" ") } as CSSProperties;
  const player = club.players.find((entry) => entry.id === career.playerId) ?? club.players[0]!;
  const opponent = nextFixture ? clubById(nextFixture.homeId === club.id ? nextFixture.awayId : nextFixture.homeId) : null;
  const opponentPlayer = opponent ? playerForRound(opponent, career.round) : undefined;
  const table = getStandings(career, careerTier === "primera-rfef" ? group : 1);
  const ownStanding = getStandings(career, careerGroup(career)).find((row) => row.clubId === club.id);
  const stageLabel = career.stage === "complete" ? "Temporada finalizada" : nextFixture ? fixtureLabel(nextFixture, divisionTotalRounds(career)) : `Jornada ${career.round} / ${divisionTotalRounds(career)}`;

  function startMatch() {
    if (!career || !nextFixture) return;
    if (isPlayerSuspended(career)) {
      setToast("Este jugador está sancionado. Elige otro compañero en el vestuario.");
      return;
    }
    const home = clubById(nextFixture.homeId);
    const away = clubById(nextFixture.awayId);
    const ownPlayer = club.players.find((entry) => entry.id === career.playerId) ?? club.players[0]!;
    const ownStatuses = playerCondition(career).statuses.map((entry) => entry.id);
    // Career rules are fixed; friendly selections never affect a league match.
    const rival = clubById(home.id === club.id ? away.id : home.id);
    const cupMatch = isCupFixture(nextFixture);
    const rivalTier = cupMatch ? tierOfClub(career, rival) : careerTier;
    const rivalGroup = careerGroup(career, rival.id);
    const rivalPosition = cupMatch ? undefined : getStandings(career, rivalGroup).find((row) => row.clubId === rival.id)?.position ?? 10;
    const competition = fixtureCompetition(nextFixture);
    const skill = isEuropeanCompetition(competition) ? EUROPEAN_COMPETITIONS[competition].difficulty
      : Math.min(0.98, divisionDifficulty(rivalTier, rivalPosition, cupMatch ? undefined : getCareerClubs(career, careerTier, rivalGroup).length) + (nextFixture.stage === "regular" ? 0 : 0.04));
    const fixtureSalt = [...nextFixture.id].reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7) & 0xffff;
    const seed = career.round * 7919 + ALL_HEAD_CLUBS.indexOf(home) * 71 + fixtureSalt;
    const items = { bigHead: career.items.bigHead, smallGoal: career.items.smallGoal > 0 };
    audio().unlock();
    setBigLeft(items.bigHead);
    setFieldReveal(true);
    setPostMatchStep("result");
    setResult(null);
    quitPromptRef.current = false;
    setQuitPrompt(false);
    setSnapshot({ ...initialSnapshot, timeLeft: 60 });
    bootRetriesRef.current = 0; setRuntimeStatus("loading");
    setRuntimeError("");
    setSession({ kind: "career", division: careerTier, fixture: nextFixture, options: {
      mode: "cpu", difficulty: skill, cardsEnabled: true,
      home: { club: home, player: home.id === club.id ? ownPlayer : playerForRound(home, career.round), levels: home.id === club.id ? career.upgrades : { speed: Math.min(3, Math.floor(career.round / 12)), jump: 1, power: 1 }, ...(home.id === club.id ? { items, statuses: ownStatuses } : {}) },
      away: { club: away, player: away.id === club.id ? ownPlayer : playerForRound(away, career.round), levels: away.id === club.id ? career.upgrades : { speed: Math.min(3, Math.floor(career.round / 12)), jump: 1, power: 1 }, ...(away.id === club.id ? { items, statuses: ownStatuses } : {}) },
      controlledSide: home.id === club.id ? "home" : "away", arena: randomArena(seed), duration: 60, rules: "classic", hideScoreboard: true,
      seed,
      ...(nextFixture.requiresWinner ? { knockout: { aggregateLead: nextFixture.aggregateLead, tieBreakSide: nextFixture.tieBreakSide } } : {}),
    } });
  }

  function startFriendly() {
    if (!career) return;
    const home = clubById(friendly.homeClubId);
    const away = clubById(friendly.awayClubId);
    const level = (n: number) => ({ speed: n, jump: n, power: n });
    const seed = randomSeed();
    audio().unlock();
    setBigLeft(0);
    setFieldReveal(true);
    setPostMatchStep("result");
    setResult(null);
    quitPromptRef.current = false;
    setQuitPrompt(false);
    setSnapshot({ ...initialSnapshot, timeLeft: duration });
    bootRetriesRef.current = 0; setRuntimeStatus("loading");
    setRuntimeError("");
    setSession({ kind: "friendly", division: tierOfClub(career, home), options: {
      home: { club: home, player: home.players[friendly.homePlayer] ?? home.players[0]!, levels: level(0) },
      away: { club: away, player: away.players[friendly.awayPlayer] ?? away.players[0]!, levels: level(0) },
      controlledSide: "home", arena: randomArena(seed), duration, rules, hideScoreboard: true, mode: versus ? "versus" : "cpu",
      difficulty: DIFFICULTIES.find((entry) => entry.id === difficulty)!.skill,
      seed,
    } });
  }

  function replay() {
    if (!session) return;
    if (session.kind === "friendly") startFriendly();
    else startMatch();
  }

  function chooseDifficulty(next: Difficulty) { setDifficulty(next); saveSettings({ difficulty: next, muted, rules }); }
  function chooseRules(next: RuleSet) { setRules(next); saveSettings({ difficulty, muted, rules: next }); }
  function toggleMute() { const next = !muted; setMuted(next); saveSettings({ difficulty, muted: next, rules }); audio().setMuted(next); focusLiveCanvas(); }


  function openFromMenu(target: MenuTarget) {
    if (target === "new-season") openSetup();
    else if (target === "trophies") openTrophies("menu");
    else if (target === "friendly") setTab("friendly");
    else if (target === "achievements" || target === "help") setTab(target);
    else { if (career) setGroup(careerGroup(career)); setTab("locker"); }
  }
  function openTrophies(from: "menu" | "locker") {
    setTrophyReturn(from);
    setTab("trophies");
  }
  function toggleMusic() {
    const next = !musicMuted;
    setMusicMuted(next);
    audio().setMusicMuted(next);
    try { if (!previewDivision) localStorage.setItem(MUSIC_KEY, next ? "off" : "on"); } catch { /* convenience only */ }
    focusLiveCanvas();
  }
  function continueSeason() {
    if (!career) return;
    const next = nextSeason(career);
    if (next === career) return;
    commit(next);
    setGroup(careerGroup(next));
    setToast(`${DIVISIONS[careerDivision(next)].name} · Temporada ${next.season}: mejoras a cero; conservas monedas y consumibles`);
  }

  function returnToMenu() { setTab(session?.kind === "career" ? "locker" : "friendly"); setMatchStats(null); setFieldReveal(false); setSession(null); setPostMatchStep("result"); setResult(null); setQuitPrompt(false); quitPromptRef.current = false; }
  function openSetup() {
    if (previewDivision) {
      const next = createDivisionPreview(previewDivision);
      commit(next);
      setGroup(careerGroup(next));
      setTab("locker");
      setToast("Prueba reiniciada");
      return;
    }
    setupReturnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSetupClubId(club.id);
    setSetup(true);
  }
  function train(id: UpgradeId) {
    if (!career || career.stage === "complete") return;
    const next = buyUpgrade(career, id);
    if (next !== career) { commit(next); setToast(`${UPGRADE_LABELS[id]} mejorada`); }
  }
  function shop(id: ItemId) {
    if (!career || career.stage === "complete") return;
    const next = buyItem(career, id);
    if (next !== career) { commit(next); setToast(`${ITEM_LABELS[id]} al vestuario`); }
  }

  function requestExit() {
    quitPromptRef.current = true;
    engineRef.current?.setPaused(true);
    setQuitPrompt(true);
  }

  const fullscreenLabel = isFullscreen ? "Salir de pantalla completa" : "Pantalla completa";
  const showMatchControls = !localMatchOnMobile && !fieldReveal && runtimeStatus === "ready" && !snapshot.paused && !quitPrompt && !result;

  return (
    <div ref={rootRef} data-division={displayTier} data-competition={displayCompetition} style={themeStyle} className={`${styles.root} ${styles.rootArcade} ${session ? styles.rootMatch : tab === "menu" ? styles.rootMenu : tab === "locker" ? styles.rootHub : ""}`}>
      {!session && <nav className={styles.mobileBar} data-home={tab === "menu"} aria-label="RAI Heads en móvil" inert={setup || undefined}>
        <Link href="/juegos"><ArrowLeft size={17} /> Juegos</Link>
        {canFullscreen && <button type="button" onClick={toggleFullscreen}><Maximize2 size={17} /> {fullscreenLabel}</button>}
      </nav>}
      {!session && <StadiumBackdrop homeColor={club.colors[0]} awayColor={opponent?.colors[0]} />}
      {previewDivision && !session && <aside className={styles.previewBanner}>
        <div><strong>PRUEBA · {club.shortName} en {DIVISIONS[careerTier].name}</strong><span>Tu temporada guardada se conserva. Esta prueba se reinicia al recargar.</span></div>
        <nav aria-label="Probar otra división">
          <Link href="/juegos/football-heads?prueba=segunda" aria-current={previewDivision === "segunda" ? "page" : undefined}>Segunda</Link>
          <Link href="/juegos/football-heads?prueba=primera" aria-current={previewDivision === "primera" ? "page" : undefined}>Primera</Link>
          <Link href="/juegos/football-heads">Volver a mi temporada</Link>
        </nav>
      </aside>}
      <div className={styles.screen} inert={setup || undefined}>
      {!session && tab !== "menu" && tab !== "locker" && <header className={styles.header}>
        <div><div className={styles.eyebrow}><span className={styles.liveDot} /> {DIVISIONS[displayTier].name.toUpperCase()} · {2025 + career.season}/{2026 + career.season}</div><h1><NextImage src="/juegos/football-heads/rai-heads-logo.svg" alt="RAI HEADS" width={190} height={63} unoptimized loading="eager" style={{ display: "block", maxWidth: "100%", height: "auto" }} /></h1><p>{rules === "classic" ? "Flechas, espacio y los 18 objetos originales. A por el ascenso." : "VAR, superdisparos y objetos extra para un arcade ampliado."}</p></div>
        <div className={styles.headerStats}><div><Trophy size={19} /><strong>{ownStanding?.played ? `${ownStanding.position}º` : "—"}</strong><span>en tu grupo</span></div><div><Coins size={19} /><strong>{career.coins}</strong><span>monedas · {player.name.split(" ")[0]}</span></div></div>
      </header>}

      {storageWarning && <p className={styles.warning} role="status">{storageWarning}</p>}

      {session ? (
        <div ref={gameRef} className={styles.matchScreen}>
          <div className={styles.matchBar}>
            <button type="button" className={styles.iconButton} disabled={fieldReveal} aria-label="Volver al vestuario" onClick={() => { if (fieldReveal) return; if (result) returnToMenu(); else requestExit(); }}><ArrowLeft size={20} /></button>
            <div className={styles.matchTeams}><strong>{session.options.home.club.shortName} <span>—</span> {session.options.away.club.shortName}</strong><small>{arenaLayout(session.options.arena).name} · {session.options.rules === "extended" ? "Arcade ampliado" : "Clásico"}{session.options.mode === "versus" ? " · J1 izquierda / J2 derecha" : ` · Tú: ${session.options[session.options.controlledSide].club.shortName}`}</small></div>
            <button type="button" className={styles.iconButton} disabled={fieldReveal || runtimeStatus !== "ready" || quitPrompt || Boolean(result)} aria-label={snapshot.paused ? "Reanudar partido" : "Pausar partido"} onClick={() => { if (!fieldReveal && !quitPrompt && !result) { engineRef.current?.setPaused(!pausedRef.current); focusLiveCanvas(); } }}>{snapshot.paused ? <Play size={20} /> : <Pause size={20} />}</button>
            <button type="button" className={`${styles.iconButton} ${musicMuted ? styles.iconOff : ""}`} aria-label={musicMuted ? "Activar música" : "Silenciar música"} aria-pressed={!musicMuted} onClick={toggleMusic}><Music size={17} /></button>
            <button type="button" className={styles.iconButton} aria-label={muted ? "Activar sonido" : "Silenciar"} aria-pressed={muted} onClick={toggleMute}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
            {canFullscreen && <button type="button" className={`${styles.iconButton} ${styles.fullscreen}`} aria-label={fullscreenLabel} onClick={toggleFullscreen}><Maximize2 size={18} /></button>}
          </div>
          {showMatchControls && (
            <button type="button" className={styles.matchMenu} aria-label="Pausar partido" onClick={() => engineRef.current?.setPaused(true)}>
              <Pause size={20} />
            </button>
          )}
          <div className={styles.canvasWrap}>
            <div className={styles.pitchStage}>
            <div ref={canvasRef} className={`${styles.canvas} ${styles.originalPitch}`} tabIndex={0} role="application" aria-label="Partido de fútbol. Flechas para moverte y saltar; espacio para disparar. P para pausar." />
            <div className={styles.pitchHud}>
              {session.options.rules === "extended" && !fieldReveal && runtimeStatus === "ready" && <SuperMeter session={session} snapshot={snapshot} side="home" />}
              <BroadcastScoreboard session={session} snapshot={snapshot} />
              {session.options.rules === "extended" && !fieldReveal && runtimeStatus === "ready" && <SuperMeter session={session} snapshot={snapshot} side="away" />}
            </div>
            {!fieldReveal && runtimeStatus === "ready" && !snapshot.paused && !result && snapshot.phase === "var" && <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{snapshot.announcement}</div>}
            {/* Playing at home mirrors the field, and Ruffle does not draw the SWF's device-font goal text when flipped. */}
            {session.options.mode !== "versus" && session.options.controlledSide === "home" && !snapshot.paused && !result && snapshot.announcement.includes("¡Goooooool!") && <div className={styles.goalLabel} role="status">¡Goooooool!</div>}
            </div>
            {localMatchOnMobile ? (
              <div className={styles.matchOverlay}>
                <div className={styles.overlayCard}>
                  <h2>Partido en pausa</h2>
                  <p>Amplía la ventana para continuar este partido.</p>
                  <button className={styles.primary} onClick={returnToMenu}>Volver a Amistoso</button>
                </div>
              </div>
            ) : fieldReveal && <FieldDraw key={`${session.options.seed}-${session.options.arena}`} arena={session.options.arena} onPlay={() => { audio().unlock(); setFieldReveal(false); }} onBack={returnToMenu} />}
            {!localMatchOnMobile && !fieldReveal && !quitPrompt && !result && runtimeStatus !== "ready" && <div className={styles.matchOverlay} role="status">
              <div className={styles.overlayCard}>
                <Gamepad2 size={36} />
                <h2>{runtimeStatus === "error" ? "No se pudo cargar" : "Preparando el partido…"}</h2>
                <p>{runtimeStatus === "error" ? runtimeError : "La primera carga del campo puede tardar unos segundos."}</p>
                {runtimeStatus === "error" && <button className={styles.primary} onClick={replay}>Reintentar <RotateCcw size={18} /></button>}
                <button className={styles.textButton} onClick={returnToMenu}>Volver al vestuario</button>
              </div>
            </div>}
            {achievementToast[0] && <div className={styles.achievementToast} role="status"><Medal size={18} /><div><small>¡LOGRO CONSEGUIDO!</small><strong>{achievementName(achievementToast[0])}</strong></div></div>}
            {!localMatchOnMobile && !fieldReveal && ((runtimeStatus === "ready" && snapshot.paused) || result || quitPrompt) && <div className={styles.matchOverlay}>
              {result ? (
                session.kind === "career" && postMatchStep === "news" && result.events && result.events.length > 0 ? (
                  <PostMatchNewsPanel
                    club={club}
                    editionLabel={fixtureLabel(session.fixture, divisionTotalRounds(career))}
                    events={result.events}
                    onBackToResult={() => setPostMatchStep("result")}
                    onContinue={returnToMenu}
                  />
                ) : (
                  <MatchResultPanel
                    home={session.options.home.club}
                    away={session.options.away.club}
                    result={result}
                    kind={session.kind}
                    division={session.division}
                    competitionLabel={session.kind === "career" && session.fixture.stage !== "regular" ? fixtureLabel(session.fixture, divisionTotalRounds(career)) : undefined}
                    aggregateLead={session.kind === "career" && isEuropeanCompetition(fixtureCompetition(session.fixture)) && session.fixture.leg === 2 ? session.fixture.aggregateLead : undefined}
                    controlledSide={session.options.controlledSide}
                    mode={session.options.mode}
                    reward={result.reward}
                    newsCount={session.kind === "career" ? (result.events?.length ?? 0) : 0}
                    stats={matchStats?.stats}
                    posts={matchStats?.posts}
                    onReplay={replay}
                    onViewNews={session.kind === "career" && result.events && result.events.length > 0 ? () => setPostMatchStep("news") : undefined}
                    onReturn={returnToMenu}
                  />
                )
              ) : <div className={styles.overlayCard}>
                {quitPrompt ? <><h2>¿Volver al vestuario?</h2><p>Este partido empezará desde cero. Tu progreso anterior está guardado.</p><button className={styles.primary} onClick={() => { quitPromptRef.current = false; setQuitPrompt(false); engineRef.current?.setPaused(false); focusLiveCanvas(); }}>Seguir jugando <Play size={18} /></button><button className={styles.textButton} onClick={returnToMenu}>Abandonar este partido</button></>
                  : <><Pause size={32} /><h2>Tiempo muerto</h2><div className={styles.pauseTools}>
                    <button type="button" aria-label={musicMuted ? "Activar música" : "Silenciar música"} aria-pressed={!musicMuted} onClick={toggleMusic}><Music /></button>
                    <button type="button" aria-label={muted ? "Activar sonido" : "Silenciar"} aria-pressed={!muted} onClick={toggleMute}>{muted ? <VolumeX /> : <Volume2 />}</button>
                    {canFullscreen && <button type="button" aria-label={fullscreenLabel} onClick={toggleFullscreen}><Maximize2 /></button>}
                    <button type="button" aria-label="Abandonar partido" onClick={requestExit}><ArrowLeft /></button>
                  </div><button className={styles.primary} onClick={() => { engineRef.current?.setPaused(false); focusLiveCanvas(); }}>Reanudar <Play size={18} /></button></>}
              </div>}
            </div>}
          </div>
          {showMatchControls && (
            <TouchMatchControls
              mode={session.options.mode ?? "cpu"}
              controlledSide={session.options.controlledSide}
              rules={session.options.rules ?? "classic"}
              bigLeft={bigLeft}
              homePower={snapshot.homePower ?? 0}
              awayPower={snapshot.awayPower ?? 0}
              canInput={canTouchInput}
              onHold={handleTouchHold}
              onRelease={handleTouchRelease}
            />
          )}
          <div className={styles.effects} data-active={Boolean(snapshot.homeEffect || snapshot.awayEffect)}>
            <span data-empty={!snapshot.homeEffect}>{snapshot.homeEffect || "Sin efecto activo"}</span>
            <span data-empty={!snapshot.awayEffect}>{snapshot.awayEffect || "Sin efecto activo"}</span>
          </div>
          {session.options.mode === "versus"
            ? <p className={styles.matchHint}>J1: A D mover · W saltar · Espacio/S chutar{session.options.rules === "extended" && " · Shift izq./Q súper"}<span>J2: ← → mover · ↑ saltar · ↓/Enter chutar{session.options.rules === "extended" && " · Shift dcho./- súper"} · P pausa</span></p>
            : <p className={styles.matchHint}>← → mover · ↑ saltar · Espacio chutar · P pausa<span>{session.options.rules === "extended" ? "Súper: llena la barra → balón cerca y delante → C/Shift." : "Golpea los iconos con el balón."}{bigLeft > 0 && ` B: Cabezón (${bigLeft}).`}</span></p>}
        </div>
      ) : <>
        {tab === "menu" && <MainMenu
          club={club} player={player}
          allowLocalMultiplayer={!mobile}
          opponent={opponent && opponentPlayer ? { club: opponent, player: opponentPlayer } : null}
          seasonLine={career.stage === "complete" ? (career.champion ? "¡Campeón de Primera! Sigue defendiendo el título" : career.promoted ? "¡Ascenso conseguido! Empieza la siguiente" : career.relegated ? "Una nueva temporada para volver a subir" : "Mira tu palmarés y vuelve a intentarlo") : `${stageLabel}${opponent ? ` · vs ${opponent.shortName}` : ""}`}
          division={careerTier}
          competitionName={theme?.name}
          season={career.season} coins={career.coins}
          position={ownStanding?.played ? `${ownStanding.position}º` : "—"}
          achievements={{ done: ACHIEVEMENTS.filter((entry) => achievements.unlocked[entry.id]).length, total: ACHIEVEMENTS.length }}
          seasonComplete={career.stage === "complete"}
          onSelect={openFromMenu}
        />}
        {tab !== "menu" && tab !== "locker" && <nav className={styles.tabs} aria-label="Navegación">
          <button type="button" onClick={() => setTab(tab === "trophies" ? trophyReturn : "menu")}><ArrowLeft size={17} /> {tab === "trophies" && trophyReturn === "locker" ? "Vestuario" : "Inicio"}</button>
          <span className={styles.saveLabel}><Check size={13} /> {previewDivision ? "Prueba temporal" : storageWarning ? "Guardado no disponible" : "Guardado en este navegador"}</span>
          {canFullscreen && <button type="button" className={styles.tabsFullscreen} aria-label={fullscreenLabel} onClick={toggleFullscreen}><Maximize2 size={16} /></button>}
        </nav>}

        {tab === "locker" && <SeasonHub
          career={career} club={club} player={player} opponent={opponent} opponentPlayer={opponentPlayer}
          nextFixture={nextFixture} standings={table} stageLabel={stageLabel} group={careerTier === "primera-rfef" ? group : 1}
          onPlayerChange={(id) => commit(selectCareerPlayer(career, id))}
          onGroupChange={setGroup} onPlay={startMatch} onMenu={() => setTab("menu")}
          onTrophies={() => openTrophies("locker")}
          onUpgrade={train} onItem={shop} onContinueSeason={continueSeason} onNewSeason={openSetup}
        />}

        {tab === "friendly" && <section className={styles.friendlyPanel}>
          <div className={styles.panelHeading}><div><span className={styles.eyebrow}>PARTIDO RÁPIDO · NO CUENTA PARA LA TEMPORADA</span><h2>Amistoso</h2></div>
            {!mobile && <div className={styles.groupSwitch} role="group" aria-label="Rival">
              <button className={!versus ? styles.selectedArena : ""} aria-pressed={!versus} onClick={() => setFriendly({ ...friendly, versus: false })}><Gamepad2 size={14} /> 1 vs CPU</button>
              <button className={versus ? styles.selectedArena : ""} aria-pressed={versus} onClick={() => setFriendly({ ...friendly, versus: true })}><Users size={14} /> 2 jugadores en local</button>
            </div>}
          </div>
          <div className={styles.friendlySides}>
            {(["home", "away"] as const).map((side) => {
              const clubId = side === "home" ? friendly.homeClubId : friendly.awayClubId;
              const chosen = side === "home" ? friendly.homePlayer : friendly.awayPlayer;
              const sideClub = clubById(clubId);
              return <div key={side} className={styles.friendlySide}>
                <span className={styles.sideTag}>{side === "home" ? (versus ? "JUGADOR 1 · IZQUIERDA" : "TÚ · IZQUIERDA") : (versus ? "JUGADOR 2 · DERECHA" : "CPU · DERECHA")}</span>
                <TeamSelector compact label={side === "home" ? "Equipo del jugador 1" : "Equipo rival"} value={clubId} leagues={buildClubSelectionLeagues(career)} onChange={(nextId) => setFriendly((current) => ({ ...current, ...(side === "home" ? { homeClubId: nextId, homePlayer: 0 } : { awayClubId: nextId, awayPlayer: 0 }) }))} />
                <div className={styles.players}>{sideClub.players.map((entry, index) => <button key={entry.id} className={index === chosen ? styles.selectedPlayer : ""} aria-pressed={index === chosen} onClick={() => setFriendly({ ...friendly, ...(side === "home" ? { homePlayer: index } : { awayPlayer: index }) })}><HeadPortrait club={sideClub} player={entry} /><strong>{entry.name}</strong><small>{entry.style === "agile" ? `Ágil${rules === "extended" ? " · Vaselina" : ""}` : entry.style === "power" ? `Potente${rules === "extended" ? " · Cañonazo" : ""}` : `Equilibrado${rules === "extended" ? " · Fuego" : ""}`}</small>{index === chosen && <span className={styles.playerCheck}><Check size={11} /></span>}</button>)}</div>
              </div>;
            })}
          </div>
          <div className={styles.friendlyFooter}>
            <div className={styles.friendlyOptions}>
              <label>Duración <select value={duration} onChange={(event) => setDuration(Number(event.target.value))}><option value={30}>30 s</option><option value={60}>60 s</option><option value={90}>90 s</option></select></label>
              <label>Reglas <select value={rules} onChange={(event) => chooseRules(event.target.value as RuleSet)}><option value="classic">Clásico</option><option value="extended">Ampliado</option></select></label>
              {!versus && <label>CPU <select value={difficulty} onChange={(event) => chooseDifficulty(event.target.value as Difficulty)}>{DIFFICULTIES.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>}
            </div>
            {versus && <p className={styles.provisional}>En el teclado, J1 juega con A D W y Espacio. J2 usa las flechas, ↓ o Enter.{rules === "extended" && " Los superdisparos se activan con Shift izquierdo (J1) y derecho (J2)."}</p>}
            <button className={styles.playButton} onClick={startFriendly}><Play size={20} fill="currentColor" /> JUGAR AMISTOSO <ArrowRight size={20} /></button>
          </div>
        </section>}

        {tab === "achievements" && <AchievementsPanel state={achievements} />}
        {tab === "trophies" && <TrophyCabinet career={career} clubName={club.name} />}

        {tab === "help" && (() => {
          const activeEffects = effectsForRules(rules);
          const selectedEffect = activeEffects.find((entry) => entry.id === selectedEffectId) ?? activeEffects[0]!;
          return <section className={styles.helpPanel} data-help-tab={helpSection}>
            <div className={styles.helpHeader}>
              <div>
                <span className={styles.eyebrow}>FÁCIL DE ENTENDER. DIFÍCIL DE SOLTAR.</span>
                <h2>Un balón. Dos cabezas. Todo por ganar.</h2>
              </div>
              <div className={styles.helpMobileTabs} role="tablist" aria-label="Secciones de ayuda">
                <button type="button" role="tab" aria-selected={helpSection === "controls"} onClick={() => setHelpSection("controls")}>Controles</button>
                <button type="button" role="tab" aria-selected={helpSection === "season"} onClick={() => setHelpSection("season")}>Temporada</button>
                <button type="button" role="tab" aria-selected={helpSection === "objects"} onClick={() => setHelpSection("objects")}>Objetos ({activeEffects.length})</button>
              </div>
            </div>
            <div className={styles.helpGrid}>
              <article data-help-group="controls"><Gamepad2 /><h3>Domina el campo</h3><p>Desliza el joystick para correr y suéltalo para parar. A la derecha, pulsa la flecha para saltar y el balón para chutar. Con teclado usa las flechas, espacio y P.</p></article>
              <article data-help-group="season"><Zap /><h3>Los 18 objetos originales</h3><p>Golpéalos con el balón para activarlos. El último en tocar recibe el efecto: verde ventaja, rojo penalización y amarillo cambia el partido para ambos.</p></article>
              <article data-help-group="controls"><Target /><h3>Un campo diferente</h3><p>La ruleta sortea el escenario antes de cada partido. Cabezas, botas, postes y obstáculos desvían el balón: calcula tu salto y busca el rebote.</p></article>
              <article data-help-group="controls"><Swords /><h3>Amistoso</h3><p>{mobile ? "Elige los equipos, la dificultad de la CPU y la duración del partido." : "Juega contra la CPU o contra un amigo en el mismo dispositivo."} El resultado no cuenta para la liga.</p></article>
              <article data-help-group="season"><Coins /><h3>Entrena, rota y vigila tarjetas</h3><p>Solo gana monedas quien juega. Cada jugador tiene cartera, mejoras, tarjetas y estados: 5 amarillas, 2 en un partido o 1 roja acarrean sanción.</p></article>
              <article data-help-group="season"><Trophy /><h3>Liga, Copa, Supercopa y Playoff</h3><p>Sube desde Primera Federación (2 grupos) a Segunda (22 clubes) y lucha por Primera, Copa del Rey a partido único, Supercopa y competiciones europeas.</p></article>
              <article data-help-group="controls"><Flame /><h3>Cómo usar el supertiro</h3><p>En Arcade ampliado llena la barra tocando el balón. Cuando marque LISTO, acércalo delante y pulsa el rayo (o C/Shift) para lanzar tu tiro especial.</p></article>
              <article data-help-group="season"><Shield /><h3>Tu campeonato</h3><p>La carrera se juega a 60 s en clásico con dificultad automática según división y rival. En eliminatorias hay prórroga y gol de oro si se mantiene el empate.</p></article>
            </div>
            <div className={styles.objectLegend}>
              <h3>Objetos · {rules === "classic" ? "Clásico" : "Arcade ampliado"} ({activeEffects.length})</h3>
              <div className={styles.legendGrid} data-extended={rules === "extended"}>
                {activeEffects.map((effect) => (
                  <article key={effect.id} data-selected={selectedEffect.id === effect.id} onClick={() => setSelectedEffectId(effect.id)}>
                    <ObjectLegendBadge key={FOOTBALL_HEADS_ART.pickups[effect.id] ?? "fallback"} src={FOOTBALL_HEADS_ART.pickups[effect.id]} color={effect.color} icon={effect.icon} />
                    <div><strong>{effect.label.replaceAll("¡", "").replaceAll("!", "")}{effect.extended && <small> EXTRA</small>}</strong><p>{effect.description}</p></div>
                  </article>
                ))}
              </div>
              <div className={styles.objectDetailBar} aria-live="polite">
                <ObjectLegendBadge key={`detail-${selectedEffect.id}`} src={FOOTBALL_HEADS_ART.pickups[selectedEffect.id]} color={selectedEffect.color} icon={selectedEffect.icon} />
                <div><strong>{selectedEffect.label.replaceAll("¡", "").replaceAll("!", "")}</strong><p>{selectedEffect.description}</p></div>
              </div>
            </div>
            <div className={styles.researchNote}>Adaptación de <a href="https://www.miniplay.com/game/sports-heads-football-championship" target="_blank" rel="noreferrer">Sports Heads: Football Championship, de Mousebreaker ↗</a> a las tres divisiones.</div>
          </section>;
        })()}

        {tab !== "menu" && tab !== "locker" && <footer className={styles.footer}><span><span className={styles.liveDot} /> DEMO JUGABLE · ARTE PROVISIONAL</span><span>82 clubes · 3 divisiones · de Federación a Primera</span></footer>}
      </>}
      </div>

      {setup && <div className={styles.setupBackdrop}>
        <div ref={setupCardRef} className={styles.setupCard} role="dialog" aria-modal="true" aria-labelledby="heads-setup-title">
          <span className={styles.eyebrow}>UN NUEVO COMIENZO</span>
          <h2 id="heads-setup-title">¿Qué escudo defiendes?</h2>
          <p>Elige liga y equipo. Crear una temporada reemplaza el progreso actual y reinicia las mejoras.</p>
          <TeamSelector label="Tu equipo de temporada" value={setupClubId} leagues={NEW_CAREER_LEAGUES} onChange={setSetupClubId} />
          <button className={styles.primary} onClick={() => {
            const nextClub = clubById(setupClubId);
            const next = createCareer(nextClub.id, nextClub.players[0]!.id);
            commit(next);
            setSetup(false);
            setTab("locker");
            setGroup(careerGroup(next));
          }}>Crear temporada <ArrowRight size={18} /></button>
          <button className={styles.textButton} onClick={() => setSetup(false)}>Seguir con mi temporada</button>
        </div>
      </div>}
      {toast && <div className={styles.toast} role="status"><Check size={17} />{toast}</div>}
      <section className={styles.rotateScreen} aria-labelledby="heads-rotate-title">
        <NextImage src="/juegos/football-heads/rai-heads-logo.svg" alt="RAI HEADS" width={230} height={76} unoptimized className={styles.rotateLogo} />
        <div className={styles.rotateIconWrap} aria-hidden="true"><Smartphone size={44} /></div>
        <h1 id="heads-rotate-title">Gira el móvil en horizontal</h1>
        <p>RAI Heads se juega en pantalla apaisada.</p>
        {canFullscreen && <button type="button" className={styles.primary} onClick={toggleFullscreen}><Maximize2 size={17} /> Pantalla completa horizontal</button>}
        {!session && <Link href="/juegos" className={styles.rotateBack}><ArrowLeft size={16} /> Volver a Juegos</Link>}
      </section>
    </div>
  );
}
