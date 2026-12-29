import europeanFields from "@/data/football-heads/european-competitions-2026-27.json";
import europeanSquads from "@/data/football-heads/european-squads-2026-27.json";
import type { HeadClub } from "./types";

export const EUROPEAN_COMPETITIONS = {
  champions: { name: "Champions League", shortName: "UCL", difficulty: 0.94, bonus: 400 },
  europa: { name: "Europa League", shortName: "UEL", difficulty: 0.86, bonus: 350 },
  conference: { name: "Conference League", shortName: "UECL", difficulty: 0.78, bonus: 300 },
} as const;

export type EuropeanCompetitionId = keyof typeof EUROPEAN_COMPETITIONS;
export const EUROPEAN_FIELDS: Record<EuropeanCompetitionId, readonly string[]> = europeanFields;

export const EUROPEAN_TITLE_BERTHS = {
  champions: "champions",
  europa: "champions",
  conference: "europa",
} as const satisfies Record<EuropeanCompetitionId, EuropeanCompetitionId>;

export function isEuropeanCompetition(value: unknown): value is EuropeanCompetitionId {
  return value === "champions" || value === "europa" || value === "conference";
}

export const EUROPEAN_ROUNDS = [
  { stage: "europe-qf", label: "Cuartos de final", round: 10 },
  { stage: "europe-sf", label: "Semifinales", round: 23 },
  { stage: "europe-final", label: "Final", round: 33 },
] as const;

export type EuropeanStage = (typeof EUROPEAN_ROUNDS)[number]["stage"];

type Rival = [id: string, name: string, shortName: string, primary: string, secondary: string];
type EuropeanSquad = {
  clubId: string;
  name?: string;
  shortName?: string;
  colors?: string[];
  players: { id: string; name: string; number: number }[];
};

// The original pools are needed to replay and validate already saved seasons.
const rivals: Record<EuropeanCompetitionId, Rival[]> = {
  champions: [
    ["bayern", "Bayern Múnich", "Bayern", "#dc052d", "#ffffff"],
    ["liverpool", "Liverpool", "Liverpool", "#c8102e", "#ffffff"],
    ["inter", "Inter de Milán", "Inter", "#2156af", "#161616"],
    ["paris", "Paris Saint-Germain", "PSG", "#123467", "#e43b51"],
    ["arsenal", "Arsenal", "Arsenal", "#ef172e", "#ffffff"],
    ["dortmund", "Borussia Dortmund", "Dortmund", "#ffdf00", "#171717"],
    ["benfica", "Benfica", "Benfica", "#e82d36", "#ffffff"],
  ],
  europa: [
    ["porto", "FC Porto", "Porto", "#2361b1", "#ffffff"],
    ["roma", "AS Roma", "Roma", "#862633", "#f7b719"],
    ["lyon", "Olympique de Lyon", "Lyon", "#ffffff", "#2a4691"],
    ["ajax", "Ajax", "Ajax", "#e72a34", "#ffffff"],
    ["frankfurt", "Eintracht Frankfurt", "Frankfurt", "#d22932", "#202020"],
    ["rangers", "Rangers", "Rangers", "#2459ab", "#ffffff"],
    ["fenerbahce", "Fenerbahçe", "Fenerbahçe", "#eacb32", "#172852"],
  ],
  conference: [
    ["gent", "KAA Gent", "Gent", "#2369aa", "#ffffff"],
    ["basel", "FC Basilea", "Basilea", "#d63239", "#2358a2"],
    ["rapid", "Rapid de Viena", "Rapid", "#25855e", "#ffffff"],
    ["legia", "Legia de Varsovia", "Legia", "#ffffff", "#242424"],
    ["hearts", "Heart of Midlothian", "Hearts", "#84223b", "#ffffff"],
    ["rosenborg", "Rosenborg", "Rosenborg", "#ffffff", "#222222"],
    ["paok", "PAOK", "PAOK", "#242424", "#ffffff"],
  ],
};

const squads: EuropeanSquad[] = europeanSquads;
const squadsByClub = new Map(squads.map((squad) => [squad.clubId, squad]));

function createRival([slug, name, shortName, primary, secondary]: Rival): HeadClub {
  const id = `europe-${slug}`;
  const squad = squadsByClub.get(id);
  if (!squad || squad.players.length !== 1) throw new Error(`Expected one European player for ${id}`);
  return {
    id, name, shortName, group: 1, colors: [primary, secondary], crest: "", stadium: "", rosterVerified: true,
    players: squad.players.map(({ id, name, number }) => ({
      id, name, number, style: "balanced",
      skin: "#ca936c", hair: "#2b211e", hairStyle: "short", beard: false,
    })),
  };
}

export const EUROPEAN_RIVALS = {
  champions: rivals.champions.map(createRival),
  europa: rivals.europa.map(createRival),
  conference: rivals.conference.map(createRival),
};

const additionalClubs = squads.flatMap(({ clubId, name, shortName, colors }) => {
  if (!name || !shortName || !colors || colors.length !== 2) return [];
  return [createRival([clubId.slice("europe-".length), name, shortName, colors[0], colors[1]])];
});

export const EUROPEAN_CLUBS = [...Object.values(EUROPEAN_RIVALS).flat(), ...additionalClubs];

/** Fixed arcade places with the cup berth passed down if the winner already qualified. */
export function europeanQualification(firstDivision: readonly string[], cupWinner: string | null | undefined, clubId: string): EuropeanCompetitionId | undefined {
  const champions = firstDivision.slice(0, 4);
  if (champions.includes(clubId)) return "champions";
  const leagueCandidates = firstDivision.slice(4).filter((id) => id !== cupWinner);
  const cupBerth = cupWinner && !champions.includes(cupWinner) ? cupWinner : leagueCandidates.shift();
  const leagueBerth = leagueCandidates.shift();
  if (clubId === cupBerth || clubId === leagueBerth) return "europa";
  if (clubId === leagueCandidates[0]) return "conference";
  return undefined;
}
