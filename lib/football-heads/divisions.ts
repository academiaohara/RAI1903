import type { HeadClub } from "./types";

export type DivisionId = "primera-rfef" | "segunda" | "primera";

export interface DivisionDefinition {
  id: DivisionId;
  name: string;
  shortName: string;
  teamCount: number;
  groups: 1 | 2;
  rounds: number;
  baseDifficulty: number;
  promotionTo: DivisionId | null;
  relegationTo: DivisionId | null;
  /** Per table: RFEF applies its places independently to each twenty-club group. */
  directPromotionPlaces: number;
  playoffPlaces: readonly [number, number] | null;
  relegationPlaces: number;
  palette: { accent: string; accentBright: string; accentDark: string };
}

/** First-season formats; the career's allocation moves clubs between these divisions. */
export const DIVISIONS: Record<DivisionId, DivisionDefinition> = {
  "primera-rfef": {
    id: "primera-rfef", name: "Primera Federación", shortName: "1ª RFEF",
    teamCount: 40, groups: 2, rounds: 38, baseDifficulty: 0.38,
    promotionTo: "segunda", relegationTo: null,
    directPromotionPlaces: 1, playoffPlaces: [2, 5], relegationPlaces: 0,
    palette: { accent: "#d90b1b", accentBright: "#ff5a66", accentDark: "#8c0712" },
  },
  segunda: {
    id: "segunda", name: "Segunda División", shortName: "Segunda",
    teamCount: 22, groups: 1, rounds: 42, baseDifficulty: 0.62,
    promotionTo: "primera", relegationTo: "primera-rfef",
    directPromotionPlaces: 2, playoffPlaces: [3, 6], relegationPlaces: 4,
    palette: { accent: "#00dfc1", accentBright: "#68ffe8", accentDark: "#007d72" },
  },
  primera: {
    id: "primera", name: "Primera División", shortName: "Primera",
    teamCount: 20, groups: 1, rounds: 38, baseDifficulty: 0.84,
    promotionTo: null, relegationTo: "segunda",
    directPromotionPlaces: 0, playoffPlaces: null, relegationPlaces: 3,
    palette: { accent: "#f73844", accentBright: "#ff7780", accentDark: "#b51e35" },
  },
};

/** Base division for club selection/friendlies; use career.division after promotion. */
export function divisionForClub(club: (Pick<HeadClub, "id"> & { division?: DivisionId }) | undefined): DivisionId {
  return club?.division ?? "primera-rfef";
}

/** Automatic career CPU: each division is harder, with a small table-position adjustment. */
export function divisionDifficulty(division: DivisionId, position?: number, teamCount?: number): number {
  const definition = DIVISIONS[division];
  const count = Math.max(2, teamCount ?? definition.teamCount / definition.groups);
  const rank = Math.max(1, Math.min(count, position ?? (count + 1) / 2));
  const adjustment = (((count + 1) / 2 - rank) / (count - 1)) * 0.16;
  return Math.max(0.1, Math.min(0.97, definition.baseDifficulty + adjustment));
}

export const DIVISION_ORDER: DivisionId[] = ["primera-rfef", "segunda", "primera"];
