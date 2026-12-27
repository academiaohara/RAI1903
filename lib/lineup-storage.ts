import { DEFAULT_FORMATION, isFormationId, type FormationId } from "@/lib/lineup-formations";
import type { PrimerEquipoGender } from "@/lib/primer-equipo";

/** Custom position of a slot on the pitch, in percentages. `null` = formation default. */
export type LineupPosition = { x: number; y: number } | null;

export type SavedLineup = {
  formation: FormationId;
  slots: Array<string | null>;
  substitutes?: Array<string | null>;
  showRival?: boolean;
  showSubstitutes?: boolean;
  positions?: LineupPosition[];
};

const STORAGE_PREFIX = "rai-lineup";

function storageKey(seasonId: string, gender: PrimerEquipoGender) {
  return `${STORAGE_PREFIX}:${seasonId}:${gender}`;
}

export function loadSavedLineup(seasonId: string, gender: PrimerEquipoGender): SavedLineup | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(storageKey(seasonId, gender));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedLineup>;
    const formation = parsed.formation && isFormationId(parsed.formation) ? parsed.formation : DEFAULT_FORMATION;
    const slots = Array.isArray(parsed.slots)
      ? parsed.slots.map((entry) => (typeof entry === "string" ? entry : null))
      : [];
    const substitutes = Array.isArray(parsed.substitutes)
      ? parsed.substitutes.map((entry) => (typeof entry === "string" ? entry : null))
      : [];
    const positions = Array.isArray(parsed.positions)
      ? parsed.positions.map((entry) =>
          entry && Number.isFinite(entry.x) && Number.isFinite(entry.y)
            ? { x: entry.x, y: entry.y }
            : null,
        )
      : [];
    return {
      formation,
      positions,
      slots,
      substitutes,
      showRival: parsed.showRival !== false,
      showSubstitutes: parsed.showSubstitutes === true,
    };
  } catch {
    return null;
  }
}

export function saveLineup(seasonId: string, gender: PrimerEquipoGender, lineup: SavedLineup) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(storageKey(seasonId, gender), JSON.stringify(lineup));
}

export function createEmptySlots(count: number): Array<string | null> {
  return Array.from({ length: count }, () => null);
}

export function createDefaultPositions(count: number): LineupPosition[] {
  return Array.from({ length: count }, () => null);
}

export function resizeLineupSlots(
  current: Array<string | null>,
  nextCount: number,
): Array<string | null> {
  if (current.length === nextCount) return current;
  const next = createEmptySlots(nextCount);
  for (let index = 0; index < Math.min(current.length, nextCount); index += 1) {
    next[index] = current[index] ?? null;
  }
  return next;
}

export function resizeLineupSubstitutes(
  current: Array<string | null>,
  nextCount: number,
): Array<string | null> {
  return resizeLineupSlots(current, nextCount);
}
