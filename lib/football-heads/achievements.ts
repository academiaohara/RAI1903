import type { EffectId, MatchEvent, MatchResult, Side } from "./types";

export type AchievementId =
  | "first-goal" | "header-goal" | "super-goal" | "knockout" | "clearance" | "woodwork"
  | "hat-trick" | "clean-sheet" | "thrashing" | "comeback" | "golden-goal" | "collector"
  | "big-head" | "max-upgrade" | "season-done" | "promotion" | "var-goal";

export interface AchievementDefinition {
  id: AchievementId;
  name: string;
  description: string;
  /** Shown as a hint while locked. */
  secret?: boolean;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  { id: "first-goal", name: "Se estrena", description: "Marca tu primer gol." },
  { id: "header-goal", name: "Cabeza de oro", description: "Marca un gol de cabeza." },
  { id: "super-goal", name: "Misil teledirigido", description: "Marca con un superdisparo (reglas ampliadas)." },
  { id: "knockout", name: "K.O. técnico", description: "Tumba al rival con un superdisparo." },
  { id: "clearance", name: "Salvado sobre la línea", description: "Despeja un balón que entraba en tu portería." },
  { id: "woodwork", name: "¡Uyyy!", description: "Estrella el balón en el palo o el larguero." },
  { id: "hat-trick", name: "Hat-trick", description: "Marca tres goles en un partido." },
  { id: "clean-sheet", name: "Candado", description: "Gana sin encajar ningún gol." },
  { id: "thrashing", name: "Goleada", description: "Gana por cinco o más goles de diferencia." },
  { id: "comeback", name: "Remontada", description: "Gana un partido en el que ibas perdiendo por dos." },
  { id: "golden-goal", name: "Gol de oro", description: "Gana una eliminatoria con gol de oro.", secret: true },
  { id: "collector", name: "Coleccionista", description: "Activa diez objetos distintos con el balón." },
  { id: "var-goal", name: "Revisado y válido", description: "Marca un gol que el VAR revisa y da por bueno." },
  { id: "big-head", name: "Cabezón", description: "Usa un Cabezón instantáneo (tecla B)." },
  { id: "max-upgrade", name: "A tope", description: "Sube una habilidad al nivel 5." },
  { id: "season-done", name: "Temporada completa", description: "Termina una temporada completa." },
  { id: "promotion", name: "¡A Segunda!", description: "Consigue el ascenso." },
];

export const COLLECTOR_TARGET = 10;
const STORAGE_KEY = "rai-football-heads-achievements-v1";

export interface AchievementState {
  /** Achievement id → ISO date it was unlocked. */
  unlocked: Partial<Record<AchievementId, string>>;
  /** Distinct power-ups ever triggered by a human (for "Coleccionista"). */
  pickups: EffectId[];
}

export const EMPTY_ACHIEVEMENTS: AchievementState = { unlocked: {}, pickups: [] };
const KNOWN = new Set<string>(ACHIEVEMENTS.map((entry) => entry.id));

/** Untrusted localStorage content: keep only known ids and well-formed values. */
export function parseAchievements(raw: string | null): AchievementState {
  try {
    const value: unknown = raw ? JSON.parse(raw) : null;
    if (!value || typeof value !== "object") return { unlocked: {}, pickups: [] };
    const { unlocked, pickups } = value as { unlocked?: unknown; pickups?: unknown };
    const state: AchievementState = { unlocked: {}, pickups: [] };
    if (unlocked && typeof unlocked === "object") {
      for (const [id, date] of Object.entries(unlocked)) if (KNOWN.has(id) && typeof date === "string" && date.length < 40) state.unlocked[id as AchievementId] = date;
    }
    if (Array.isArray(pickups)) state.pickups = [...new Set(pickups.filter((id): id is EffectId => typeof id === "string" && id.length < 20))].slice(0, 40);
    return state;
  } catch {
    return { unlocked: {}, pickups: [] };
  }
}

export function loadAchievements(): AchievementState {
  try { return parseAchievements(localStorage.getItem(STORAGE_KEY)); } catch { return { unlocked: {}, pickups: [] }; }
}

export function saveAchievements(state: AchievementState): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* progress still works without storage */ }
}

export interface MatchContext {
  /** Sides played by a person: one vs CPU, both in local two-player. */
  humans: Side[];
  events: MatchEvent[];
  /** Present only once the match has finished. */
  result?: MatchResult;
}

/** Achievements earned by a (possibly still running) match. Own goals never count for the scorer. */
export function matchAchievements(context: MatchContext, state: AchievementState): { earned: AchievementId[]; pickups: EffectId[] } {
  const earned = new Set<AchievementId>();
  const humans = new Set(context.humans);
  const goals: Record<Side, number> = { home: 0, away: 0 };
  const realGoals: Record<Side, number> = { home: 0, away: 0 };
  const worstDeficit: Record<Side, number> = { home: 0, away: 0 };
  let goldenWinner: Side | null = null;
  const pickups = new Set(state.pickups);
  for (const event of context.events) {
    if (event.type === "goal") {
      goals[event.side] += 1;
      for (const side of ["home", "away"] as const) {
        const rival = side === "home" ? "away" : "home";
        worstDeficit[side] = Math.max(worstDeficit[side], goals[rival] - goals[side]);
      }
      if (event.period === "golden") goldenWinner = event.side;
      if (!humans.has(event.side) || event.method === "own") continue;
      realGoals[event.side] += 1;
      earned.add("first-goal");
      if (event.method === "header") earned.add("header-goal");
      if (event.method === "super") earned.add("super-goal");
      if (realGoals[event.side] >= 3) earned.add("hat-trick");
    } else if (event.type === "ko" && humans.has(event.side)) earned.add("knockout");
    else if (event.type === "clearance" && humans.has(event.side)) earned.add("clearance");
    else if (event.type === "post") earned.add("woodwork");
    else if (event.type === "var" && event.valid && humans.has(event.side)) earned.add("var-goal");
    else if (event.type === "item" && humans.has(event.side) && event.id === "bigHead") earned.add("big-head");
    else if (event.type === "pickup" && humans.has(event.side)) pickups.add(event.id);
  }
  if (pickups.size >= COLLECTOR_TARGET) earned.add("collector");
  if (context.result) {
    const final: Record<Side, number> = { home: context.result.homeGoals, away: context.result.awayGoals };
    for (const side of humans) {
      const rival = side === "home" ? "away" : "home";
      const margin = final[side] - final[rival];
      if (margin <= 0) continue;
      if (final[rival] === 0) earned.add("clean-sheet");
      if (margin >= 5) earned.add("thrashing");
      if (worstDeficit[side] >= 2) earned.add("comeback");
      if (goldenWinner === side) earned.add("golden-goal");
    }
  }
  return { earned: [...earned], pickups: [...pickups] };
}

/** Career milestones, checked whenever the career is saved. */
export function careerAchievements(career: { upgrades: Record<string, number>; stage: string; promoted: boolean }): AchievementId[] {
  const earned: AchievementId[] = [];
  if (Object.values(career.upgrades).some((level) => level >= 5)) earned.push("max-upgrade");
  if (career.stage === "complete") earned.push("season-done");
  if (career.promoted) earned.push("promotion");
  return earned;
}

/** Merge newly earned ids; returns the next state and only the ids unlocked for the first time. */
export function unlock(state: AchievementState, ids: AchievementId[], pickups: EffectId[] = state.pickups, now = new Date()): { state: AchievementState; fresh: AchievementId[] } {
  const fresh = ids.filter((id, index) => !state.unlocked[id] && ids.indexOf(id) === index);
  const samePickups = pickups.length === state.pickups.length && pickups.every((id) => state.pickups.includes(id));
  if (!fresh.length && samePickups) return { state, fresh };
  const unlocked = { ...state.unlocked };
  for (const id of fresh) unlocked[id] = now.toISOString();
  return { state: { unlocked, pickups: [...pickups] }, fresh };
}

export const achievementName = (id: AchievementId): string => ACHIEVEMENTS.find((entry) => entry.id === id)?.name ?? id;
