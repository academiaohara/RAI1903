import { FOOTBALL_HEADS_CLUBS_2026_27 } from "@/data/football-heads/clubs-2026-27";
import selectedPlayers from "@/data/football-heads/players-2026-27.json";
import { UPPER_DIVISION_CLUBS } from "@/data/football-heads/upper-divisions-2026-27";
import { DIVISIONS, type DivisionId } from "./divisions";
import { EUROPEAN_COMPETITIONS, EUROPEAN_FIELDS, EUROPEAN_RIVALS, EUROPEAN_ROUNDS, EUROPEAN_TITLE_BERTHS, europeanQualification, isEuropeanCompetition, type EuropeanCompetitionId, type EuropeanStage } from "./europe";
import { EUROPEAN_KNOCKOUT, europeanKnockoutCalendar, europeanLeagueCalendar, europeanLeagueDates, type EuropeanKnockoutStage } from "./european-season";
import type { HeadClub, HeadPlayer, ItemId, ItemStock, MatchResult, PlayerStatusId, Side, UpgradeId } from "./types";

/** The user's fixed 2026/27 selection; Group 1 names come only from the supplied photo manifest. */
export const DEMO_SEASON = "2026-27";

function hash(value: string): number {
  let result = 2166136261;
  for (let i = 0; i < value.length; i++) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
  return result >>> 0;
}

function playersFor(clubId: string): HeadPlayer[] {
  const selected = selectedPlayers.filter((player) => player.clubId === clubId);
  if (selected.length !== 3) throw new Error(`Expected three selected 2026/27 players for ${clubId}`);
  return Array.from({ length: 3 }, (_, index): HeadPlayer => {
    const visual = hash(`${clubId}-${index}`);
    const source = selected[index];
    const style = (["balanced", "power", "agile"] as const).find((value) => value === source?.style) ?? (["balanced", "power", "agile"] as const)[index];
    return {
      id: source?.id ?? `${clubId}-2627-head-${index + 1}`, name: source?.name ?? `Jugador ${index + 1}`,
      number: source?.number ?? index + 1,
      style,
      skin: ["#f2c9a5", "#ca936c", "#885a43", "#d9aa83"][visual % 4],
      hair: ["#2b211e", "#694327", "#c99a51", "#1c1717"][(visual >>> 3) % 4],
      hairStyle: (["short", "curly", "bald"] as const)[(visual >>> 5) % 3],
      beard: (visual & 1) === 1,
    };
  });
}

export const HEAD_CLUBS: HeadClub[] = FOOTBALL_HEADS_CLUBS_2026_27.map((club) => ({
  ...club, players: playersFor(club.id), rosterVerified: true,
}));

/** All clubs share one identity, including a promoted club's original three players. */
export const ALL_HEAD_CLUBS: HeadClub[] = [...HEAD_CLUBS, ...UPPER_DIVISION_CLUBS];
export interface LeagueMembership { primera: string[]; segunda: string[]; rfef1: string[]; rfef2: string[] }
export function initialLeagueMembers(): LeagueMembership {
  return {
    primera: UPPER_DIVISION_CLUBS.filter((club) => club.division === "primera").map((club) => club.id),
    segunda: UPPER_DIVISION_CLUBS.filter((club) => club.division === "segunda").map((club) => club.id),
    rfef1: HEAD_CLUBS.filter((club) => club.group === 1).map((club) => club.id),
    rfef2: HEAD_CLUBS.filter((club) => club.group === 2).map((club) => club.id),
  };
}
const copyMembership = (members: LeagueMembership): LeagueMembership => ({ primera: [...members.primera], segunda: [...members.segunda], rfef1: [...members.rfef1], rfef2: [...members.rfef2] });
function memberDivision(members: LeagueMembership, clubId: string): DivisionId {
  return members.primera.includes(clubId) ? "primera" : members.segunda.includes(clubId) ? "segunda" : "primera-rfef";
}
export function careerDivision(career: Career): DivisionId { return career.division ?? "primera-rfef"; }
export function careerGroup(career: Career, clubId = career.clubId): 1 | 2 { return career.leagueMembers?.rfef2.includes(clubId) ? 2 : 1; }
export function divisionTotalRounds(careerOrDivision: Career | DivisionId): number { return DIVISIONS[typeof careerOrDivision === "string" ? careerOrDivision : careerDivision(careerOrDivision)].rounds; }
export function getCareerClubs(career: Career, division = careerDivision(career), group?: 1 | 2): HeadClub[] {
  const members = career.leagueMembers ?? initialLeagueMembers();
  const ids = division === "primera-rfef" ? group === 1 ? members.rfef1 : group === 2 ? members.rfef2 : [...members.rfef1, ...members.rfef2] : members[division];
  return ids.map((id) => ALL_HEAD_CLUBS.find((club) => club.id === id)!).filter(Boolean);
}

/** Every shop upgrade, always present in a career (older saves get backtrack: 0). */
export type CareerUpgrades = Record<UpgradeId, number>;
export const UPGRADE_IDS: UpgradeId[] = ["jump", "speed", "backtrack", "power"];
export const EMPTY_UPGRADES: CareerUpgrades = { speed: 0, backtrack: 0, jump: 0, power: 0 };
export const UPGRADE_LABELS: Record<UpgradeId, string> = { speed: "Arrancada", backtrack: "Repliegue", jump: "Salto", power: "Disparo" };
export const UPGRADE_HINTS: Record<UpgradeId, string> = {
  speed: "Más velocidad hacia la portería rival.",
  backtrack: "Más velocidad volviendo a tu portería.",
  jump: "Saltos más altos.",
  power: "Chuts más fuertes.",
};
export const MAX_UPGRADE_LEVEL = 5;

/** Consumables, bought between matches. */
export const ITEM_IDS: ItemId[] = ["bigHead", "smallGoal"];
export const EMPTY_ITEMS: ItemStock = { bigHead: 0, smallGoal: 0 };
export const ITEM_LABELS: Record<ItemId, string> = { bigHead: "Cabezón instantáneo", smallGoal: "Portería pequeña" };
export const ITEM_HINTS: Record<ItemId, string> = {
  bigHead: "Pulsa B en el partido: cabeza gigante 6 s. Una carga por uso.",
  smallGoal: "Tu portería encoge durante todo el siguiente partido.",
};
export const ITEM_PRICES: Record<ItemId, number> = { bigHead: 150, smallGoal: 110 };
export const MAX_ITEM_STOCK = 5;

export type CompetitionId = "league" | "playoff" | "copa" | "supercopa" | EuropeanCompetitionId;
export type CopaStage = "copa-r64" | "copa-r32" | "copa-r16" | "copa-qf" | "copa-sf" | "copa-final";
export type SupercopaStage = "supercopa-sf" | "supercopa-final";
export type FixtureStage = "regular" | "semifinal" | "final" | CopaStage | SupercopaStage | EuropeanStage | EuropeanKnockoutStage | "europe-league";

export const COPA_STAGES: readonly CopaStage[] = ["copa-r64", "copa-r32", "copa-r16", "copa-qf", "copa-sf", "copa-final"];
export const COPA_STAGE_LABELS: Record<CopaStage, string> = {
  "copa-r64": "1/32 de final",
  "copa-r32": "1/16 de final",
  "copa-r16": "Octavos de final",
  "copa-qf": "Cuartos de final",
  "copa-sf": "Semifinales",
  "copa-final": "Final",
};
export const SUPERCOPA_STAGE_LABELS: Record<SupercopaStage, string> = {
  "supercopa-sf": "Semifinal",
  "supercopa-final": "Final",
};
export const DEFAULT_SUPERCOPA_QUALIFIERS: readonly [string, string, string, string] = [
  "barcelona",
  "real-madrid",
  "atletico-madrid",
  "athletic-club",
];

export function fixtureCompetition(fixture: Pick<CareerFixture, "competition" | "stage">): CompetitionId {
  if (fixture.competition) return fixture.competition;
  if (fixture.stage === "regular") return "league";
  if (fixture.stage.startsWith("copa-")) return "copa";
  if (fixture.stage.startsWith("supercopa-")) return "supercopa";
  return "playoff";
}

export function isCupFixture(fixture: Pick<CareerFixture, "competition" | "stage">): boolean {
  const comp = fixtureCompetition(fixture);
  return comp === "copa" || comp === "supercopa" || isEuropeanCompetition(comp);
}

export function fixtureLabel(fixture: CareerFixture, totalRounds: number): string {
  const comp = fixtureCompetition(fixture);
  if (comp === "copa") return `Copa del Rey · ${COPA_STAGE_LABELS[fixture.stage as CopaStage]}`;
  if (comp === "supercopa") return `Supercopa de España · ${SUPERCOPA_STAGE_LABELS[fixture.stage as SupercopaStage]}`;
  if (isEuropeanCompetition(comp)) {
    const name = EUROPEAN_COMPETITIONS[comp].name;
    if (fixture.stage === "europe-league") return `${name} · Fase de liga · Jornada ${fixture.matchday}/${europeanLeagueDates(comp).length}`;
    const round = EUROPEAN_KNOCKOUT.find(({ stage }) => stage === fixture.stage);
    return round ? `${name} · ${round.label}${fixture.leg ? fixture.leg === 1 ? " (ida)" : " (vuelta)" : ""}` : name;
  }
  if (comp === "playoff") {
    const roundName = fixture.stage === "semifinal" ? "Semifinal" : "Final";
    return `Playoff · ${roundName} (${fixture.leg === 1 ? "ida" : "vuelta"})`;
  }
  return `Jornada ${fixture.round} / ${totalRounds}`;
}

export interface CareerFixture {
  id: string;
  homeId: string;
  awayId: string;
  round: number;
  competition?: CompetitionId;
  stage: FixtureStage;
  matchday?: number;
  requiresWinner: boolean;
  /** Before a return leg: aggregate goals of its home club minus its away club. */
  aggregateLead: number;
  /** Better regular-season position advances if level after extra time. Equal positions use arcade golden goal. */
  tieBreakSide?: Side;
  tieId?: string;
  leg?: 1 | 2;
}
export interface CareerResult extends MatchResult { fixtureId: string }
export interface StandingRow {
  clubId: string;
  position: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}
export interface ActivePlayerStatus {
  id: PlayerStatusId;
  /** Decrements after every career match played (even if this player rests on the bench). */
  matchesLeft: number;
}
export interface PlayerCondition {
  /** Yellow cards accumulated toward the 5-yellow suspension cycle (0..4). */
  yellowCards: number;
  /** Matches suspended (cannot play while > 0). */
  suspendedMatches: number;
  statuses: ActivePlayerStatus[];
}
export interface TeamBonus {
  id: "manager_talk";
  matchesLeft: number;
}
export interface CareerEventLog {
  id: string;
  title: string;
  description: string;
  tone: "good" | "bad" | "neutral";
  playerId?: string;
  /** Newspaper section label (e.g. "PARTE MÉDICO", "COMITÉ", "VESTUARIO"). */
  section?: string;
  /** Short gameplay consequence summary shown prominently in the post-match news. */
  consequence?: string;
}
export interface MatchCompletionMeta {
  yellowCards?: number;
  redCards?: number;
}
export const PLAYER_STATUS_META: Record<PlayerStatusId, { label: string; shortLabel: string; description: string; tone: "good" | "bad" }> = {
  injured: { label: "Lesionado (bota vendada)", shortLabel: "Bota vendada", description: "Juega con la bota vendada y no puede chutar.", tone: "bad" },
  hangover: { label: "Resaca de fiesta", shortLabel: "Controles al revés", description: "Controles izquierda y derecha invertidos.", tone: "bad" },
  flu: { label: "Resfriado", shortLabel: "Gripe", description: "Menos velocidad y salto durante el partido.", tone: "bad" },
  hot_streak: { label: "En racha", shortLabel: "En racha", description: "+1 temporal a Arrancada y Disparo.", tone: "good" },
  ego_big_head: { label: "Portada en prensa", shortLabel: "Cabeza XL", description: "Empieza el partido con cabeza gigante gratis.", tone: "good" },
};
export const PLAYER_STATUS_IDS: readonly PlayerStatusId[] = ["injured", "hangover", "flu", "hot_streak", "ego_big_head"];

export interface Career {
  id: string;
  version: 1;
  clubId: string;
  playerId: string;
  division: DivisionId;
  leagueMembers: LeagueMembership;
  /**
   * coins/upgrades/items/itemsBought always mirror the SELECTED player (progress[playerId]).
   * Each of the three players has a wallet of their own: only the player who plays earns
   * match coins, and spending only charges the one who buys.
   */
  coins: number;
  upgrades: CareerUpgrades;
  /** Consumables in stock and the total ever bought (bought is needed to validate coins on load). */
  items: ItemStock;
  itemsBought: ItemStock;
  progress: Record<string, PlayerProgress>;
  /** Per-player yellow cards, suspensions, and temporary event statuses. */
  conditions?: Record<string, PlayerCondition>;
  /** Active squad-wide temporary bonus (e.g. manager pep talk). */
  teamBonus?: TeamBonus | null;
  /** Latest post-match events, cards, and sanctions to show in the locker room. */
  lastEvents?: CareerEventLog[];
  round: number;
  stage: "regular" | "playoff" | "complete";
  fixtures: CareerFixture[];
  results: CareerResult[];
  lastReward: number;
  promoted: boolean;
  relegated: boolean;
  champion: boolean;
  finishReason: "direct" | "playoff" | "eliminated" | "league" | "champion" | "relegation" | null;
  copaWinner?: string | null;
  copaRunnerUp?: string | null;
  supercopaWinner?: string | null;
  supercopaQualifiers?: [string, string, string, string];
  europeanCompetition?: EuropeanCompetitionId;
  europeanFullDraw?: true;
  europeanFormat?: "league";
  europeanWinner?: string;
  /** 1 for a fresh career; +1 each time a finished season continues with nextSeason(). */
  season: number;
  /** What this season started with (carried over from the previous one). Purchases are counted from here. */
  carry: SeasonCarry;
  /** Previous seasons of this career, oldest first. */
  history: SeasonRecord[];
}
export interface PlayerProgress { coins: number; upgrades: CareerUpgrades; items: ItemStock; itemsBought: ItemStock }
export interface PlayerCarry { coins: number; upgrades: CareerUpgrades; items: ItemStock }
/** What each player starts the season with (carried over from the previous one). */
export interface SeasonCarry { players: Record<string, PlayerCarry> }
export interface SeasonRecord {
  season: number;
  clubId: string;
  division: DivisionId;
  position: number;
  points: number;
  promoted: boolean;
  relegated: boolean;
  champion: boolean;
  copaWinner?: boolean;
  supercopaWinner?: boolean;
  europeanTitle?: EuropeanCompetitionId;
  finishReason: Exclude<Career["finishReason"], null>;
}
export const STARTING_COINS = 0;
export const MAX_HISTORY = 50;
const emptyCondition = (): PlayerCondition => ({ yellowCards: 0, suspendedMatches: 0, statuses: [] });
const freshPlayerCarry = (): PlayerCarry => ({ coins: STARTING_COINS, upgrades: { ...EMPTY_UPGRADES }, items: { ...EMPTY_ITEMS } });
const clubPlayers = (clubId: string) => (ALL_HEAD_CLUBS.find((club) => club.id === clubId) ?? HEAD_CLUBS[0]).players;
const freshCarry = (clubId: string): SeasonCarry => ({ players: Object.fromEntries(clubPlayers(clubId).map((player) => [player.id, freshPlayerCarry()])) });
const copyCarry = (carry: PlayerCarry): PlayerCarry => ({ coins: carry.coins, upgrades: { ...carry.upgrades }, items: { ...carry.items } });

export function playerCondition(career: Career, playerId = career.playerId): PlayerCondition {
  const raw = career.conditions?.[playerId];
  return raw ? { yellowCards: raw.yellowCards, suspendedMatches: raw.suspendedMatches, statuses: raw.statuses.map((entry) => ({ ...entry })) } : emptyCondition();
}
export function isPlayerSuspended(career: Career, playerId = career.playerId): boolean {
  return playerCondition(career, playerId).suspendedMatches > 0;
}

/** The selected player's live state (top-level fields are the source of truth for them). */
function selectedProgress(career: Career): PlayerProgress {
  return { coins: career.coins, upgrades: { ...career.upgrades }, items: { ...career.items }, itemsBought: { ...career.itemsBought } };
}
/** Write the top-level mirror back into progress[playerId]. */
function synced(career: Career): Career {
  return { ...career, progress: { ...career.progress, [career.playerId]: selectedProgress(career) } };
}
/** Pay `amount` only to the player who played the match, keeping the mirror in step. */
function credit(career: Career, amount: number): Career {
  const base = synced(career);
  const current = base.progress[career.playerId]!;
  const nextCoins = Math.max(0, Math.min(100000, current.coins + amount));
  const progress = { ...base.progress, [career.playerId]: { ...current, coins: nextCoins } };
  return { ...base, progress, coins: nextCoins };
}

function regularFixtures(division: DivisionId, members: LeagueMembership): CareerFixture[] {
  const fixtures: CareerFixture[] = [];
  const groups: (1 | 2)[] = division === "primera-rfef" ? [1, 2] : [1];
  for (const group of groups) {
    const wheel = [...(division === "primera-rfef" ? group === 1 ? members.rfef1 : members.rfef2 : members[division])];
    const count = wheel.length;
    for (let day = 0; day < count - 1; day++) {
      for (let pair = 0; pair < count / 2; pair++) {
        // Standard Berger alternation: pair 0 alternates each round, other pairs alternate by slot parity.
        const swap = pair === 0 ? day % 2 === 1 : pair % 2 === 1;
        const homeId = wheel[swap ? count - 1 - pair : pair];
        const awayId = wheel[swap ? pair : count - 1 - pair];
        for (let half = 0; half < 2; half++) {
          const round = day + 1 + half * (count - 1);
          const prefix = division === "primera-rfef" ? `league-${group}` : `league-${division}`;
          fixtures.push({ id: `${prefix}-${round}-${pair}`, homeId: half ? awayId : homeId, awayId: half ? homeId : awayId, round, stage: "regular", requiresWinner: false, aggregateLead: 0 });
        }
      }
      wheel.splice(1, 0, wheel.pop()!);
    }
  }
  return fixtures.sort((a, b) => a.round - b.round || a.id.localeCompare(b.id));
}

export function createCareer(
  clubId: string,
  playerId: string,
  continuation?: {
    carry: SeasonCarry;
    season: number;
    history: SeasonRecord[];
    leagueMembers?: LeagueMembership;
    division?: DivisionId;
    supercopaQualifiers?: [string, string, string, string];
    europeanCompetition?: EuropeanCompetitionId;
    europeanFullDraw?: true;
    europeanFormat?: "league";
  },
): Career {
  const club = ALL_HEAD_CLUBS.find((entry) => entry.id === clubId) ?? HEAD_CLUBS[0];
  const player = club.players.find((entry) => entry.id === playerId) ?? club.players[0];
  const leagueMembers = copyMembership(continuation?.leagueMembers ?? initialLeagueMembers());
  const division = continuation?.division ?? memberDivision(leagueMembers, club.id);
  const given = continuation?.carry ?? freshCarry(club.id);
  const carry: SeasonCarry = { players: Object.fromEntries(club.players.map((entry) => [entry.id, copyCarry(given.players[entry.id] ?? freshPlayerCarry())])) };
  const progress: Record<string, PlayerProgress> = Object.fromEntries(club.players.map((entry) => {
    const start = carry.players[entry.id]!;
    return [entry.id, { coins: start.coins, upgrades: { ...start.upgrades }, items: { ...start.items }, itemsBought: { ...EMPTY_ITEMS } }];
  }));
  const own = progress[player.id]!;
  const supercopaQualifiers: [string, string, string, string] = continuation?.supercopaQualifiers
    ? [...continuation.supercopaQualifiers] as [string, string, string, string]
    : [...DEFAULT_SUPERCOPA_QUALIFIERS] as [string, string, string, string];
  return {
    id: `heads-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    version: 1, clubId: club.id, playerId: player.id, division, leagueMembers, coins: own.coins, upgrades: { ...own.upgrades }, items: { ...own.items }, itemsBought: { ...own.itemsBought }, progress,
    round: 1, stage: "regular", fixtures: regularFixtures(division, leagueMembers), results: [], lastReward: 0,
    promoted: false, relegated: false, champion: false, finishReason: null,
    copaWinner: null, copaRunnerUp: null, supercopaWinner: null, supercopaQualifiers,
    ...(continuation?.europeanCompetition ? { europeanCompetition: continuation.europeanCompetition } : {}),
    ...(continuation?.europeanFullDraw ? { europeanFullDraw: true as const } : {}),
    ...(continuation?.europeanFormat ? { europeanFormat: continuation.europeanFormat } : {}),
    season: continuation?.season ?? 1, carry, history: continuation?.history ?? [],
  };
}

/** Final league position of the career club this season. */
export function seasonPosition(career: Career): number {
  return getStandings(career, careerGroup(career)).find((row) => row.clubId === career.clubId)!.position;
}

function nextSupercopaQualifiers(career: Career): [string, string, string, string] {
  const first = settledDivision(career, "primera");
  const firstTable = getStandings(first).map((row) => row.clubId);
  const chosen: string[] = [];
  const pushUnique = (id: string | null | undefined) => {
    if (id && ALL_HEAD_CLUBS.some((club) => club.id === id) && !chosen.includes(id) && chosen.length < 4) {
      chosen.push(id);
    }
  };
  pushUnique(firstTable[0]);
  pushUnique(firstTable[1]);
  pushUnique(career.copaWinner);
  pushUnique(career.copaRunnerUp);
  for (const id of firstTable) pushUnique(id);
  for (const id of DEFAULT_SUPERCOPA_QUALIFIERS) pushUnique(id);
  return chosen as [string, string, string, string];
}

export function nextEuropeanCompetition(career: Career): EuropeanCompetitionId | undefined {
  if (career.stage !== "complete") return undefined;
  const title = career.europeanWinner === career.clubId ? career.europeanCompetition : undefined;
  const titleBerth = title && EUROPEAN_TITLE_BERTHS[title];
  if (titleBerth === "champions") return titleBerth;
  const domesticBerth = careerDivision(career) === "primera"
    ? europeanQualification(getStandings(career).map((row) => row.clubId), career.copaWinner, career.clubId)
    : career.copaWinner === career.clubId ? "europa" : undefined;
  return domesticBerth === "champions" ? domesticBerth : titleBerth ?? domesticBerth;
}

/** A new campaign keeps wallets/stock/history, moves clubs, and starts every head's training at zero. */
export function nextSeason(career: Career): Career {
  if (career.stage !== "complete" || !career.finishReason) return career;
  const row = getStandings(career, careerGroup(career)).find((entry) => entry.clubId === career.clubId)!;
  const record: SeasonRecord = {
    season: career.season,
    clubId: career.clubId,
    division: careerDivision(career),
    position: row.position,
    points: row.points,
    promoted: career.promoted,
    relegated: career.relegated,
    champion: career.champion,
    copaWinner: career.copaWinner === career.clubId,
    supercopaWinner: career.supercopaWinner === career.clubId,
    ...(career.europeanWinner === career.clubId && career.europeanCompetition ? { europeanTitle: career.europeanCompetition } : {}),
    finishReason: career.finishReason,
  };
  const all = synced(career).progress;
  const leagueMembers = nextLeagueMembership(career);
  const supercopaQualifiers = nextSupercopaQualifiers(career);
  const europeanCompetition = nextEuropeanCompetition(career);
  return createCareer(career.clubId, career.playerId, {
    carry: { players: Object.fromEntries(Object.entries(all).map(([id, entry]) => [id, { coins: entry.coins, upgrades: { ...EMPTY_UPGRADES }, items: { ...entry.items } }])) },
    season: Math.min(999, career.season + 1),
    history: [...career.history, record].slice(-MAX_HISTORY), leagueMembers,
    division: memberDivision(leagueMembers, career.clubId),
    supercopaQualifiers,
    europeanCompetition,
    europeanFormat: europeanCompetition ? "league" : undefined,
  });
}

/** Jump is the priciest upgrade, as in the classic shop; the rest share one curve. */
export function upgradeCost(level: number, upgrade: UpgradeId = "speed"): number {
  const safe = Math.max(0, Math.min(MAX_UPGRADE_LEVEL, Math.floor(Number.isFinite(level) ? level : 0)));
  return upgrade === "jump" ? 110 + 80 * safe : 80 + 60 * safe;
}
export function buyUpgrade(career: Career, upgrade: UpgradeId): Career {
  if (!Object.hasOwn(UPGRADE_LABELS, upgrade)) return career;
  const level = career.upgrades[upgrade];
  const cost = upgradeCost(level, upgrade);
  if (level >= MAX_UPGRADE_LEVEL || career.coins < cost) return career;
  return synced({ ...career, coins: career.coins - cost, upgrades: { ...career.upgrades, [upgrade]: level + 1 } });
}
export function buyItem(career: Career, item: ItemId): Career {
  if (!Object.hasOwn(ITEM_LABELS, item) || career.stage === "complete") return career;
  const cost = ITEM_PRICES[item];
  if (career.items[item] >= MAX_ITEM_STOCK || career.coins < cost) return career;
  return synced({ ...career, coins: career.coins - cost, items: { ...career.items, [item]: career.items[item] + 1 }, itemsBought: { ...career.itemsBought, [item]: career.itemsBought[item] + 1 } });
}
/** Spend items after a match: bigHead charges actually used, plus the small goal if it was brought. */
export function consumeItems(career: Career, used: Partial<ItemStock>): Career {
  const items = { ...career.items };
  for (const id of ITEM_IDS) items[id] = Math.max(0, items[id] - Math.max(0, Math.floor(used[id] ?? 0)));
  return synced({ ...career, items });
}
/** Switch the head you play with: park the current player's wallet and load the new one's. */
export function selectCareerPlayer(career: Career, playerId: string): Career {
  const club = ALL_HEAD_CLUBS.find((entry) => entry.id === career.clubId);
  if (!club?.players.some((player) => player.id === playerId)) return career;
  const base = synced(career);
  const next = base.progress[playerId] ?? { coins: STARTING_COINS, upgrades: { ...EMPTY_UPGRADES }, items: { ...EMPTY_ITEMS }, itemsBought: { ...EMPTY_ITEMS } };
  return { ...base, playerId, coins: next.coins, upgrades: { ...next.upgrades }, items: { ...next.items }, itemsBought: { ...next.itemsBought } };
}
/** A player's wallet and levels, selected or not. */
export function playerProgress(career: Career, playerId: string): PlayerProgress {
  return playerId === career.playerId ? selectedProgress(career) : career.progress[playerId] ?? { coins: STARTING_COINS, upgrades: { ...EMPTY_UPGRADES }, items: { ...EMPTY_ITEMS }, itemsBought: { ...EMPTY_ITEMS } };
}

function withAggregate(career: Career, fixture: CareerFixture): CareerFixture {
  if (fixture.leg !== 2) return fixture;
  const first = career.fixtures.find((entry) => entry.tieId === fixture.tieId && entry.leg === 1);
  const result = career.results.find((entry) => entry.fixtureId === first?.id);
  return { ...fixture, aggregateLead: result ? result.awayGoals - result.homeGoals : 0 };
}
function competitionPriority(fixture: CareerFixture): number {
  const comp = fixtureCompetition(fixture);
  if (comp === "league") return 0;
  if (comp === "supercopa") return fixture.stage === "supercopa-sf" ? 1 : 2;
  if (comp === "copa") return 3;
  return 4;
}

export function getNextFixture(career: Career): CareerFixture | null {
  if (career.stage === "complete") return null;
  const played = new Set(career.results.map((result) => result.fixtureId));
  const candidates = career.fixtures
    .filter((entry) => entry.round === career.round && (entry.homeId === career.clubId || entry.awayId === career.clubId) && !played.has(entry.id))
    .sort((a, b) => competitionPriority(a) - competitionPriority(b) || a.id.localeCompare(b.id));
  const fixture = candidates[0];
  return fixture ? withAggregate(career, fixture) : null;
}

export function getStandings(career: Career, group: 1 | 2 = careerGroup(career)): StandingRow[] {
  const rows = getCareerClubs(career, careerDivision(career), group).map((club): StandingRow => ({ clubId: club.id, position: 0, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0 }));
  const byId = new Map(rows.map((row) => [row.clubId, row]));
  const fixtures = new Map(career.fixtures.filter((fixture) => fixture.stage === "regular").map((fixture) => [fixture.id, fixture]));
  for (const result of career.results) {
    const fixture = fixtures.get(result.fixtureId);
    if (!fixture) continue;
    const home = byId.get(fixture.homeId);
    const away = byId.get(fixture.awayId);
    if (!home || !away) continue;
    home.played++; away.played++;
    home.goalsFor += result.homeGoals; home.goalsAgainst += result.awayGoals;
    away.goalsFor += result.awayGoals; away.goalsAgainst += result.homeGoals;
    if (result.homeGoals === result.awayGoals) { home.drawn++; away.drawn++; home.points++; away.points++; }
    else if (result.homeGoals > result.awayGoals) { home.won++; home.points += 3; away.lost++; }
    else { away.won++; away.points += 3; home.lost++; }
  }
  for (const row of rows) row.goalDifference = row.goalsFor - row.goalsAgainst;
  // Mini-league between clubs tied on points, followed by overall goal difference and goals.
  const mini = new Map(rows.map((row) => [row.clubId, { points: 0, difference: 0 }]));
  for (const result of career.results) {
    const fixture = fixtures.get(result.fixtureId);
    if (!fixture) continue;
    const home = byId.get(fixture.homeId); const away = byId.get(fixture.awayId);
    if (!home || !away || home.points !== away.points) continue;
    const homeMini = mini.get(home.clubId)!; const awayMini = mini.get(away.clubId)!;
    homeMini.difference += result.homeGoals - result.awayGoals;
    awayMini.difference += result.awayGoals - result.homeGoals;
    if (result.homeGoals === result.awayGoals) { homeMini.points++; awayMini.points++; }
    else (result.homeGoals > result.awayGoals ? homeMini : awayMini).points += 3;
  }
  rows.sort((a, b) => b.points - a.points || mini.get(b.clubId)!.points - mini.get(a.clubId)!.points || mini.get(b.clubId)!.difference - mini.get(a.clubId)!.difference || b.goalDifference - a.goalDifference || b.goalsFor - a.goalsFor || hash(`${career.id}-${a.clubId}`) - hash(`${career.id}-${b.clubId}`));
  return rows.map((row, index) => ({ ...row, position: index + 1 }));
}

function positionOf(career: Career, clubId: string): number {
  return getStandings(career, careerGroup(career, clubId)).find((row) => row.clubId === clubId)!.position;
}
function makeTie(career: Career, a: string, b: string, index: number, stage: "semifinal" | "final"): CareerFixture[] {
  const aRank = positionOf(career, a); const bRank = positionOf(career, b);
  const better = aRank < bRank ? a : bRank < aRank ? b : null;
  const returnHome = better ?? (hash(`${career.id}-${stage}-${index}`) % 2 ? a : b);
  const returnAway = returnHome === a ? b : a;
  const tieId = `${stage}-${index}`;
  const round = divisionTotalRounds(career) + (stage === "semifinal" ? 1 : 3);
  return [
    { id: `${tieId}-1`, tieId, leg: 1, stage, round, homeId: returnAway, awayId: returnHome, requiresWinner: false, aggregateLead: 0 },
    { id: `${tieId}-2`, tieId, leg: 2, stage, round: round + 1, homeId: returnHome, awayId: returnAway, requiresWinner: true, aggregateLead: 0, ...(better ? { tieBreakSide: "home" as const } : {}) },
  ];
}
function simulate(career: Career, raw: CareerFixture): CareerResult {
  const fixture = withAggregate(career, raw);
  let seed = hash(`${career.id}/${fixture.id}`) || 1;
  const random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  let homeGoals = 0; let awayGoals = 0;
  for (let roll = 0; roll < 5; roll++) { if (random() < 0.34) homeGoals++; if (random() < 0.29) awayGoals++; }
  if (fixture.requiresWinner && fixture.aggregateLead + homeGoals - awayGoals === 0 && !fixture.tieBreakSide) {
    // CPU golden goal, seeded rather than selecting a club alphabetically.
    if (random() < 0.5) homeGoals++; else awayGoals++;
  }
  return { fixtureId: fixture.id, homeGoals, awayGoals };
}
function tieWinner(career: Career, tieId: string): string | null {
  const second = career.fixtures.find((fixture) => fixture.tieId === tieId && fixture.leg === 2);
  if (!second) return null;
  const result = career.results.find((entry) => entry.fixtureId === second.id);
  if (!result) return null;
  const difference = withAggregate(career, second).aggregateLead + result.homeGoals - result.awayGoals;
  if (difference > 0) return second.homeId;
  if (difference < 0) return second.awayId;
  return second.tieBreakSide === "home" ? second.homeId : second.tieBreakSide === "away" ? second.awayId : null;
}
function simulateStage(career: Career, round: number, stage: FixtureStage): Career {
  const played = new Set(career.results.map((result) => result.fixtureId));
  const results = career.fixtures
    .filter((fixture) => fixture.round === round && fixture.stage === stage && !played.has(fixture.id))
    .map((fixture) => simulate(career, fixture));
  return results.length ? { ...career, results: [...career.results, ...results] } : career;
}

function singleMatchWinner(career: Career, fixture: CareerFixture): string | null {
  const result = career.results.find((entry) => entry.fixtureId === fixture.id);
  if (!result) return null;
  if (result.homeGoals > result.awayGoals) return fixture.homeId;
  if (result.awayGoals > result.homeGoals) return fixture.awayId;
  return null;
}

function tierRank(members: LeagueMembership, clubId: string): number {
  if (members.primera.includes(clubId)) return 1;
  if (members.segunda.includes(clubId)) return 2;
  return 3;
}

function orderCupHomeAway(career: Career, a: string, b: string, salt: string): [string, string] {
  const rankA = tierRank(career.leagueMembers, a);
  const rankB = tierRank(career.leagueMembers, b);
  // Lower division plays at home, matching official Copa del Rey rules.
  if (rankA > rankB) return [a, b];
  if (rankB > rankA) return [b, a];
  return hash(`${career.id}-${salt}`) % 2 === 0 ? [a, b] : [b, a];
}

export function copaTriggerRounds(division: DivisionId): readonly number[] {
  return division === "segunda" ? [6, 12, 18, 25, 32, 39] : [6, 12, 17, 24, 30, 35];
}

export function supercopaTriggerRound(division: DivisionId): number {
  return division === "segunda" ? 21 : 19;
}

function copaInitialEntrants(career: Career): string[] {
  const { primera, segunda, rfef1, rfef2 } = career.leagueMembers;
  const rfefAll = [...rfef1, ...rfef2];
  const ownIsRfef = rfefAll.includes(career.clubId);
  const restRfef = rfefAll
    .filter((id) => id !== career.clubId)
    .sort((a, b) => hash(`${career.id}-copa-in-${a}`) - hash(`${career.id}-copa-in-${b}`));
  const rfefChosen = ownIsRfef ? [career.clubId, ...restRfef.slice(0, 21)] : restRfef.slice(0, 22);
  const entrants = [...primera, ...segunda, ...rfefChosen];
  return entrants.sort((a, b) => hash(`${career.id}-copa-draw-${a}`) - hash(`${career.id}-copa-draw-${b}`));
}

function addCopaRound(career: Career, stageIndex: number, round: number): Career {
  const stage = COPA_STAGES[stageIndex]!;
  if (career.fixtures.some((fixture) => fixture.stage === stage)) return career;
  let clubs: string[];
  if (stageIndex === 0) {
    clubs = copaInitialEntrants(career);
  } else {
    const prevStage = COPA_STAGES[stageIndex - 1]!;
    const prevFixtures = career.fixtures.filter((fixture) => fixture.stage === prevStage);
    clubs = prevFixtures
      .map((fixture) => singleMatchWinner(career, fixture))
      .filter((id): id is string => Boolean(id));
    if (clubs.length < 2) return career;
    clubs = [...clubs].sort((a, b) => hash(`${career.id}-${stage}-${a}`) - hash(`${career.id}-${stage}-${b}`));
  }
  const created: CareerFixture[] = [];
  for (let index = 0; index + 1 < clubs.length; index += 2) {
    const [homeId, awayId] = orderCupHomeAway(career, clubs[index]!, clubs[index + 1]!, `${stage}-${index}`);
    created.push({
      id: `${stage}-${index / 2}`,
      homeId,
      awayId,
      round,
      competition: "copa",
      stage,
      requiresWinner: true,
      aggregateLead: 0,
    });
  }
  return { ...career, fixtures: [...career.fixtures, ...created] };
}

function addEuropeanRound(career: Career, competition: EuropeanCompetitionId, index: number): Career {
  const { stage, round } = EUROPEAN_ROUNDS[index];
  const previous = EUROPEAN_ROUNDS[index - 1];
  const entrants = previous
    ? career.fixtures.filter((fixture) => fixture.stage === previous.stage)
      .map((fixture) => singleMatchWinner(career, fixture)).filter((id): id is string => id !== null)
    : europeanEntrants(career, competition);
  const fixtures: CareerFixture[] = [];
  for (let i = 0; i + 1 < entrants.length; i += 2) {
    fixtures.push({
      id: `${competition}-${stage}-${i / 2}`, homeId: entrants[i], awayId: entrants[i + 1],
      round, competition, stage, requiresWinner: true, aggregateLead: 0,
    });
  }
  return { ...career, fixtures: [...career.fixtures, ...fixtures] };
}

function europeanEntrants(career: Career, competition: EuropeanCompetitionId): string[] {
  const order = (ids: string[], salt: string) => ids.sort((a, b) => hash(`${career.id}-${salt}-${a}`) - hash(`${career.id}-${salt}-${b}`));
  const rivals = career.europeanFullDraw
    ? order(EUROPEAN_FIELDS[competition].filter((id) => id !== career.clubId), `${competition}-entrants`).slice(0, 7)
    : EUROPEAN_RIVALS[competition].map((club) => club.id);
  return order([career.clubId, ...rivals], competition);
}

function settleEuropeanRound(career: Career, stage: FixtureStage): Career {
  const next = simulateStage(career, career.round, stage);
  if (stage !== "europe-final") return next;
  const final = next.fixtures.find((fixture) => fixture.stage === stage);
  const winner = final && singleMatchWinner(next, final);
  return winner ? { ...next, europeanWinner: winner } : next;
}

function scheduleEuropeanRound(career: Career, competition: EuropeanCompetitionId): { career: Career; stage: FixtureStage } | undefined {
  if (career.europeanFormat === "league") {
    const dates = europeanLeagueDates(competition);
    if (dates.includes(career.round)) {
      const prepared = career.round === dates[0]
        ? { ...career, fixtures: [...career.fixtures, ...europeanLeagueCalendar(career, competition)] }
        : career;
      return { career: prepared, stage: "europe-league" };
    }
    const index = EUROPEAN_KNOCKOUT.findIndex(({ rounds }) => rounds.some((round) => round === career.round));
    if (index === -1) return undefined;
    const { stage, rounds } = EUROPEAN_KNOCKOUT[index];
    if (career.round !== rounds[0]) return { career, stage };
    const fixtures = europeanKnockoutCalendar(career, competition, index, hash(`${career.id}-${competition}-knockout`), (id) => tieWinner(career, id));
    return { career: { ...career, fixtures: [...career.fixtures, ...fixtures] }, stage };
  }
  const index = EUROPEAN_ROUNDS.findIndex(({ round }) => round === career.round);
  return index < 0 ? undefined : { career: addEuropeanRound(career, competition, index), stage: EUROPEAN_ROUNDS[index].stage };
}

function addSupercopaSemis(career: Career, round: number): Career {
  if (career.fixtures.some((fixture) => fixture.stage === "supercopa-sf")) return career;
  const qualifiers = career.supercopaQualifiers ?? [...DEFAULT_SUPERCOPA_QUALIFIERS];
  const pairings: [string, string][] = [
    [qualifiers[0]!, qualifiers[3]!],
    [qualifiers[1]!, qualifiers[2]!],
  ];
  const created: CareerFixture[] = pairings.map(([homeId, awayId], index) => ({
    id: `supercopa-sf-${index}`,
    homeId,
    awayId,
    round,
    competition: "supercopa",
    stage: "supercopa-sf",
    requiresWinner: true,
    aggregateLead: 0,
  }));
  return { ...career, fixtures: [...career.fixtures, ...created] };
}

function addSupercopaFinal(career: Career, round: number): Career {
  if (career.fixtures.some((fixture) => fixture.stage === "supercopa-final")) return career;
  const semis = career.fixtures.filter((fixture) => fixture.stage === "supercopa-sf");
  const winners = semis
    .map((fixture) => singleMatchWinner(career, fixture))
    .filter((id): id is string => Boolean(id));
  if (winners.length !== 2) return career;
  const finalFixture: CareerFixture = {
    id: "supercopa-final-0",
    homeId: winners[0]!,
    awayId: winners[1]!,
    round,
    competition: "supercopa",
    stage: "supercopa-final",
    requiresWinner: true,
    aggregateLead: 0,
  };
  return { ...career, fixtures: [...career.fixtures, finalFixture] };
}

function settleCopaFinalMeta(career: Career): Career {
  const finalFixture = career.fixtures.find((fixture) => fixture.stage === "copa-final");
  if (!finalFixture) return career;
  const winner = singleMatchWinner(career, finalFixture);
  if (!winner) return career;
  const runnerUp = winner === finalFixture.homeId ? finalFixture.awayId : finalFixture.homeId;
  return { ...career, copaWinner: winner, copaRunnerUp: runnerUp };
}

function settleSupercopaFinalMeta(career: Career): Career {
  const finalFixture = career.fixtures.find((fixture) => fixture.stage === "supercopa-final");
  if (!finalFixture) return career;
  const winner = singleMatchWinner(career, finalFixture);
  if (!winner) return career;
  return { ...career, supercopaWinner: winner };
}

function simulateRound(career: Career, round: number): Career {
  const results = career.fixtures.filter((fixture) => fixture.round === round && !career.results.some((result) => result.fixtureId === fixture.id)).map((fixture) => simulate(career, fixture));
  return { ...career, results: [...career.results, ...results] };
}
function addSemifinals(career: Career): Career {
  const one = getStandings(career, 1);
  const two = careerDivision(career) === "primera-rfef" ? getStandings(career, 2) : [];
  // RFEF crosses its two groups; Segunda has one four-club bracket.
  const pairings = careerDivision(career) === "segunda"
    ? [[one[2].clubId, one[5].clubId], [one[3].clubId, one[4].clubId]]
    : [[one[1].clubId, two[4].clubId], [two[2].clubId, one[3].clubId], [two[1].clubId, one[4].clubId], [one[2].clubId, two[3].clubId]];
  return { ...career, fixtures: [...career.fixtures, ...pairings.flatMap(([a, b], i) => makeTie(career, a, b, i, "semifinal"))] };
}
function addFinals(career: Career): Career {
  const count = careerDivision(career) === "segunda" ? 2 : 4;
  const winners = Array.from({ length: count }, (_, i) => tieWinner(career, `semifinal-${i}`));
  if (winners.some((winner) => !winner)) return career;
  return { ...career, fixtures: [...career.fixtures, ...Array.from({ length: count / 2 }, (_, i) => makeTie(career, winners[i * 2]!, winners[i * 2 + 1]!, i, "final")).flat()] };
}
function finishCpuPlayoffs(career: Career): Career {
  let next = career;
  const end = divisionTotalRounds(career);
  for (const round of [end + 1, end + 2]) next = simulateRound(next, round);
  next = addFinals(next);
  for (const round of [end + 3, end + 4]) next = simulateRound(next, round);
  return next;
}

/** Simulate unplayed tiers only at rollover, using the same seeded match/tie rules. */
function settledDivision(career: Career, division: DivisionId): Career {
  if (careerDivision(career) === division) return career;
  const members = career.leagueMembers;
  const clubId = (division === "primera-rfef" ? members.rfef1 : members[division])[0];
  let other: Career = { ...career, id: `${career.id}-${division}`, division, clubId, fixtures: regularFixtures(division, members), results: [], round: 1, stage: "regular", promoted: false, relegated: false, champion: false, finishReason: null };
  for (let round = 1; round <= divisionTotalRounds(division); round++) other = simulateRound(other, round);
  if (division !== "primera") other = finishCpuPlayoffs(addSemifinals(other));
  return other;
}
function nextLeagueMembership(career: Career): LeagueMembership {
  const first = settledDivision(career, "primera");
  const second = settledDivision(career, "segunda");
  const rfef = settledDivision(career, "primera-rfef");
  const firstTable = getStandings(first);
  const secondTable = getStandings(second);
  const firstDown = firstTable.slice(-3).map((row) => row.clubId);
  const secondUp = [...secondTable.slice(0, 2).map((row) => row.clubId), tieWinner(second, "final-0")!];
  const secondDown = secondTable.slice(-4).map((row) => row.clubId);
  const rfefUp = [getStandings(rfef, 1)[0].clubId, getStandings(rfef, 2)[0].clubId, tieWinner(rfef, "final-0")!, tieWinner(rfef, "final-1")!];
  const before = career.leagueMembers;
  const rfef1 = before.rfef1.filter((id) => !rfefUp.includes(id));
  const rfef2 = before.rfef2.filter((id) => !rfefUp.includes(id));
  for (const id of secondDown.sort((a, b) => hash(`${career.id}/${a}`) - hash(`${career.id}/${b}`))) (rfef1.length <= rfef2.length ? rfef1 : rfef2).push(id);
  return {
    primera: [...before.primera.filter((id) => !firstDown.includes(id)), ...secondUp],
    segunda: [...before.segunda.filter((id) => !secondUp.includes(id) && !secondDown.includes(id)), ...firstDown, ...rfefUp],
    rfef1, rfef2,
  };
}
function validScore(result: MatchResult): boolean {
  return result && integer(result.homeGoals, 0, 99) && integer(result.awayGoals, 0, 99);
}

function applyPostMatchConditions(
  career: Career,
  fixture: CareerFixture,
  won: boolean,
  meta?: MatchCompletionMeta,
): Career {
  const players = clubPlayers(career.clubId);
  const playerName = (id: string) => players.find((entry) => entry.id === id)?.name ?? id;
  const events: CareerEventLog[] = [];
  const conditions: Record<string, PlayerCondition> = {};

  // 1. Tick down existing bans & statuses for ALL 3 players (rested players recover too).
  for (const player of players) {
    const prev = playerCondition(career, player.id);
    conditions[player.id] = {
      yellowCards: prev.yellowCards,
      suspendedMatches: Math.max(0, prev.suspendedMatches - 1),
      statuses: prev.statuses
        .map((entry) => ({ ...entry, matchesLeft: entry.matchesLeft - 1 }))
        .filter((entry) => entry.matchesLeft > 0),
    };
  }

  // 2. Apply cards collected by the active player in this match.
  const active = conditions[career.playerId]!;
  const yellows = Math.max(0, Math.min(2, Math.floor(meta?.yellowCards ?? 0)));
  const reds = Math.max(0, Math.min(1, Math.floor(meta?.redCards ?? 0)));
  if (reds > 0) {
    active.suspendedMatches += 2;
    events.push({
      id: `${fixture.id}-red`,
      title: `Roja directa para ${playerName(career.playerId)}`,
      description: "El árbitro no dudó tras la acción y lo mandó a la ducha antes de tiempo.",
      tone: "bad",
      playerId: career.playerId,
      section: "COMITÉ DE COMPETICIÓN",
      consequence: "Sancionado 2 partidos · No puede jugar hasta cumplir castigo",
    });
  } else if (yellows >= 2) {
    active.suspendedMatches += 1;
    events.push({
      id: `${fixture.id}-double-yellow`,
      title: `Doble amarilla para ${playerName(career.playerId)}`,
      description: "Vio dos amonestaciones en el mismo encuentro y acabó expulsado.",
      tone: "bad",
      playerId: career.playerId,
      section: "COMITÉ DE COMPETICIÓN",
      consequence: "Sancionado 1 partido · Deberás alinear a otro compañero",
    });
  } else if (yellows === 1) {
    active.yellowCards += 1;
    if (active.yellowCards >= 5) {
      active.yellowCards = 0;
      active.suspendedMatches += 1;
      events.push({
        id: `${fixture.id}-five-yellows`,
        title: `Ciclo de 5 amarillas: ${playerName(career.playerId)}`,
        description: "Alcanza la quinta amonestación de la temporada y cumple ciclo federativo.",
        tone: "bad",
        playerId: career.playerId,
        section: "COMITÉ DE COMPETICIÓN",
        consequence: "Sancionado 1 partido · Contador de amarillas reiniciado a 0/5",
      });
    } else {
      events.push({
        id: `${fixture.id}-yellow`,
        title: `Amarilla para ${playerName(career.playerId)}`,
        description: "El colegiado anotó su nombre en el acta tras una entrada a destiempo.",
        tone: "neutral",
        playerId: career.playerId,
        section: "ACTA ARBITRAL",
        consequence: `Acumula ${active.yellowCards}/5 amarillas (a la 5.ª, 1 partido de sanción)`,
      });
    }
  }

  // 3. Decrement existing team bonus.
  let teamBonus: TeamBonus | null = career.teamBonus && career.teamBonus.matchesLeft > 1
    ? { ...career.teamBonus, matchesLeft: career.teamBonus.matchesLeft - 1 }
    : null;
  let next: Career = career;

  // 4. Deterministic post-match locker-room event (only if season continues).
  if (next.stage !== "complete") {
    const roll = (hash(`${career.id}/${fixture.id}/event`) % 1000) / 1000;
    const pick = hash(`${career.id}/${fixture.id}/pick`);
    const available = players.filter((entry) => conditions[entry.id]!.suspendedMatches === 0);
    const setStatus = (targetId: string, statusId: PlayerStatusId, matchesLeft: number) => {
      const cond = conditions[targetId]!;
      const rest = cond.statuses.filter((entry) => entry.id !== statusId);
      cond.statuses = [...rest, { id: statusId, matchesLeft }];
    };

    if (roll < 0.34 && available.length > 0) {
      const bucket = pick % 10;
      if (bucket <= 1) {
        // Lesión / bota vendada (al jugador que acaba de jugar)
        const target = career.playerId;
        setStatus(target, "injured", 2);
        events.push({
          id: `${fixture.id}-injured`,
          title: `¡Lesión de ${playerName(target)}!`,
          description: "Un mal apoyo en los últimos minutos le obliga a jugar con el pie vendado.",
          tone: "bad",
          playerId: target,
          section: "PARTE MÉDICO",
          consequence: "Bota vendada (2 partidos) · No podrá chutar con el pie",
        });
      } else if (bucket <= 3) {
        // Noche de fiesta / resaca (controles invertidos)
        const target = available[pick % available.length]!.id;
        setStatus(target, "hangover", 1);
        events.push({
          id: `${fixture.id}-hangover`,
          title: `¡${playerName(target)} salió de fiesta!`,
          description: "Lo cazaron de madrugada celebrando y llega al próximo partido con una resaca monumental.",
          tone: "bad",
          playerId: target,
          section: "VIDA NOCTURNA",
          consequence: "Resaca (1 partido) · Controles izquierda y derecha al revés",
        });
      } else if (bucket === 4) {
        // Gripe / resfriado
        const target = available[(pick >>> 3) % available.length]!.id;
        setStatus(target, "flu", 1);
        events.push({
          id: `${fixture.id}-flu`,
          title: `Gripe en el vestuario: ${playerName(target)}`,
          description: "Ha pasado la noche con fiebre y entra en la convocatoria muy justo de fuerzas.",
          tone: "bad",
          playerId: target,
          section: "PARTE MÉDICO",
          consequence: "Gripe (1 partido) · Menos velocidad y salto en el campo",
        });
      } else if (bucket <= 6 || (won && bucket === 7)) {
        // En racha / motivado
        const target = career.playerId;
        setStatus(target, "hot_streak", 2);
        events.push({
          id: `${fixture.id}-streak`,
          title: `¡${playerName(target)} está en racha!`,
          description: "La afición corea su nombre y sale del vestuario con la confianza por las nubes.",
          tone: "good",
          playerId: target,
          section: "PROTAGONISTA",
          consequence: "En racha (2 partidos) · +1 temporal a Arrancada y Disparo",
        });
      } else if (bucket === 7) {
        // Portada en prensa (cabeza gigante gratis)
        const target = career.playerId;
        setStatus(target, "ego_big_head", 1);
        events.push({
          id: `${fixture.id}-ego`,
          title: `Portada para ${playerName(target)}`,
          description: "Los titulares elogian su partidazo y se le ha subido un poco el ego a la cabeza.",
          tone: "good",
          playerId: target,
          section: "PRENSA DEPORTIVA",
          consequence: "Cabeza XL (1 partido) · Empieza con cabeza gigante gratis",
        });
      } else if (bucket === 8) {
        // Charla del míster (+25% monedas si ganas)
        teamBonus = { id: "manager_talk", matchesLeft: 1 };
        events.push({
          id: `${fixture.id}-talk`,
          title: "Charla épica del míster",
          description: "El entrenador dio una arenga memorable en el vestuario y el equipo está enchufadísimo.",
          tone: "good",
          section: "VESTUARIO",
          consequence: "Prima de motivación (próximo partido) · +25% monedas si ganas",
        });
      } else {
        // Prima o multa de vestuario
        if (won || (pick & 1) === 0) {
          next = credit(next, 35);
          events.push({
            id: `${fixture.id}-bonus`,
            title: `Prima del presidente para ${playerName(career.playerId)}`,
            description: "El palco aplaudió su entrega sobre el césped y autorizó una gratificación inmediata.",
            tone: "good",
            playerId: career.playerId,
            section: "TESORERÍA",
            consequence: "+35 monedas extra ingresadas en su cuenta",
          });
        } else {
          const fine = Math.min(20, next.coins);
          if (fine > 0) next = credit(next, -fine);
          events.push({
            id: `${fixture.id}-fine`,
            title: `Multa de vestuario a ${playerName(career.playerId)}`,
            description: "Llegó tarde al entrenamiento de recuperación y el club aplicó el régimen interno.",
            tone: "bad",
            playerId: career.playerId,
            section: "RÉGIMEN INTERNO",
            consequence: fine > 0 ? `-${fine} monedas descontadas de su cuenta` : "Aviso sin cobro (no tenía monedas en cuenta)",
          });
        }
      }
    }
  }

  // 5. Safety valve: never leave all 3 players suspended simultaneously.
  if (players.every((entry) => conditions[entry.id]!.suspendedMatches > 0)) {
    const shortest = [...players].sort((a, b) => conditions[a.id]!.suspendedMatches - conditions[b.id]!.suspendedMatches)[0]!;
    conditions[shortest.id]!.suspendedMatches = 0;
    events.push({
      id: `${fixture.id}-pardon`,
      title: `Indulto del Comité para ${shortest.name}`,
      description: "Al quedarse el club sin jugadores disponibles, el Comité concede la cautelar de urgencia.",
      tone: "neutral",
      playerId: shortest.id,
      section: "ÚLTIMA HORA",
      consequence: "Sanción levantada · Ya puede jugar como titular",
    });
  }

  next = { ...next, conditions, teamBonus, lastEvents: events };
  // Auto-switch away from a newly suspended player to the first available teammate.
  if (conditions[next.playerId]!.suspendedMatches > 0) {
    const replacement = players.find((entry) => conditions[entry.id]!.suspendedMatches === 0);
    if (replacement) next = selectCareerPlayer(next, replacement.id);
  }
  return next;
}

export function completeFixture(career: Career, result: MatchResult, meta?: MatchCompletionMeta): Career {
  const fixture = getNextFixture(career);
  if (!fixture || !validScore(result)) return career;
  const difference = fixture.aggregateLead + result.homeGoals - result.awayGoals;
  if (fixture.requiresWinner && difference === 0 && !fixture.tieBreakSide) return career;
  const ownGoals = fixture.homeId === career.clubId ? result.homeGoals : result.awayGoals;
  const otherGoals = fixture.homeId === career.clubId ? result.awayGoals : result.homeGoals;
  const won = ownGoals > otherGoals;
  const baseReward = (won ? 80 : ownGoals === otherGoals ? 45 : 25) + ownGoals * 3;
  const reward = won && career.teamBonus?.id === "manager_talk" ? Math.round(baseReward * 1.25) : baseReward;
  let next: Career = {
    ...credit(career, reward),
    lastReward: reward,
    results: [...career.results, { fixtureId: fixture.id, homeGoals: result.homeGoals, awayGoals: result.awayGoals }],
  };
  const finalize = (updated: Career) => applyPostMatchConditions(updated, fixture, won, meta);
  const regularEnd = divisionTotalRounds(career);
  const division = careerDivision(career);
  const comp = fixtureCompetition(fixture);

  if (comp === "supercopa") {
    next = simulateStage(next, career.round, fixture.stage);
    if (fixture.stage === "supercopa-sf") {
      next = addSupercopaFinal(next, career.round);
      const userInFinal = next.fixtures.some(
        (entry) => entry.stage === "supercopa-final" && (entry.homeId === career.clubId || entry.awayId === career.clubId),
      );
      if (userInFinal) {
        const bonus = 100;
        return finalize({ ...credit(next, bonus), lastReward: reward + bonus });
      }
      next = simulateStage(next, career.round, "supercopa-final");
      next = settleSupercopaFinalMeta(next);
      return finalize({ ...next, round: career.round + 1 });
    }
    next = settleSupercopaFinalMeta(next);
    const wonSupercopa = next.supercopaWinner === career.clubId;
    const bonus = wonSupercopa ? 250 : 0;
    return finalize({ ...credit(next, bonus), round: career.round + 1, lastReward: reward + bonus });
  }

  if (comp === "copa") {
    next = simulateStage(next, career.round, fixture.stage);
    if (fixture.stage === "copa-final") {
      next = settleCopaFinalMeta(next);
      const wonCopa = next.copaWinner === career.clubId;
      const bonus = wonCopa ? 350 : 0;
      return finalize({ ...credit(next, bonus), round: career.round + 1, lastReward: reward + bonus });
    }
    return finalize({ ...next, round: career.round + 1 });
  }

  if (isEuropeanCompetition(comp)) {
    next = settleEuropeanRound(next, fixture.stage);
    const bonus = fixture.stage === "europe-final" && next.europeanWinner === career.clubId ? EUROPEAN_COMPETITIONS[comp].bonus : 0;
    return finalize({ ...credit(next, bonus), round: career.round + 1, lastReward: reward + bonus });
  }

  if (comp === "league") {
    next = simulateStage(next, career.round, "regular");
    const scRound = supercopaTriggerRound(division);
    if (career.round === scRound) {
      next = addSupercopaSemis(next, career.round);
      const userInSupercopa = next.fixtures.some(
        (entry) => entry.stage === "supercopa-sf" && (entry.homeId === career.clubId || entry.awayId === career.clubId),
      );
      if (userInSupercopa) return finalize(next);
      next = simulateStage(next, career.round, "supercopa-sf");
      next = addSupercopaFinal(next, career.round);
      next = simulateStage(next, career.round, "supercopa-final");
      next = settleSupercopaFinalMeta(next);
    }
    const copaIdx = copaTriggerRounds(division).indexOf(career.round);
    if (copaIdx !== -1) {
      const copaStage = COPA_STAGES[copaIdx]!;
      next = addCopaRound(next, copaIdx, career.round);
      const userInCopa = next.fixtures.some(
        (entry) => entry.stage === copaStage && (entry.homeId === career.clubId || entry.awayId === career.clubId),
      );
      if (userInCopa) return finalize(next);
      next = simulateStage(next, career.round, copaStage);
      if (copaStage === "copa-final") next = settleCopaFinalMeta(next);
    }
    const europe = career.europeanCompetition;
    const europeRound = europe ? scheduleEuropeanRound(next, europe) : undefined;
    if (europeRound) {
      next = europeRound.career;
      if (getNextFixture(next)) return finalize(next);
      next = settleEuropeanRound(next, europeRound.stage);
    }
    if (career.round < regularEnd) return finalize({ ...next, round: career.round + 1 });
    const position = positionOf(next, career.clubId);
    if (division === "primera") {
      const champion = position === 1;
      const relegated = position >= 18;
      const bonus = champion ? 300 : 0;
      return finalize({ ...credit(next, bonus), round: regularEnd, stage: "complete", champion, relegated, promoted: false, finishReason: champion ? "champion" : relegated ? "relegation" : "league", lastReward: reward + bonus });
    }
    next = addSemifinals(next);
    const playoff = division === "segunda" ? position >= 3 && position <= 6 : position >= 2 && position <= 5;
    if (playoff) return finalize({ ...next, round: regularEnd + 1, stage: "playoff" });
    next = finishCpuPlayoffs(next);
    const promoted = division === "segunda" ? position <= 2 : position === 1;
    const relegated = division === "segunda" && position >= 19;
    const bonus = promoted ? 300 : 0;
    return finalize({ ...credit(next, bonus), round: regularEnd + 4, stage: "complete", promoted, relegated, finishReason: promoted ? "direct" : relegated ? "relegation" : "league", lastReward: reward + bonus });
  }

  // Playoff fixtures
  next = simulateRound(next, career.round);
  if (career.round === regularEnd + 1 || career.round === regularEnd + 3) return finalize({ ...next, round: career.round + 1 });
  if (career.round === regularEnd + 2) {
    const winner = tieWinner(next, fixture.tieId!);
    next = addFinals(next);
    if (winner === career.clubId) return finalize({ ...next, round: regularEnd + 3 });
    next = simulateRound(simulateRound(next, regularEnd + 3), regularEnd + 4);
    return finalize({ ...next, round: regularEnd + 4, stage: "complete", finishReason: "eliminated" });
  }
  const promoted = tieWinner(next, fixture.tieId!) === career.clubId;
  const bonus = promoted ? 300 : 0;
  return finalize({ ...credit(next, bonus), round: regularEnd + 4, stage: "complete", promoted, finishReason: promoted ? "playoff" : "eliminated", lastReward: reward + bonus });
}

function record(value: unknown): value is Record<string, unknown> { return Boolean(value) && typeof value === "object" && !Array.isArray(value); }
function integer(value: unknown, min: number, max: number): value is number { return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max; }
function isDivision(value: unknown): value is DivisionId { return value === "primera-rfef" || value === "segunda" || value === "primera"; }
function parseMembership(raw: unknown): LeagueMembership | null {
  if (raw === undefined) return initialLeagueMembers();
  if (!record(raw) || Object.keys(raw).length !== 4) return null;
  const counts = { primera: 20, segunda: 22, rfef1: 20, rfef2: 20 } as const;
  const members = {} as LeagueMembership;
  for (const key of Object.keys(counts) as (keyof LeagueMembership)[]) {
    const ids = raw[key];
    if (!Array.isArray(ids) || ids.length !== counts[key] || !ids.every((id) => typeof id === "string" && ALL_HEAD_CLUBS.some((club) => club.id === id))) return null;
    members[key] = [...ids];
  }
  const all = [...members.primera, ...members.segunda, ...members.rfef1, ...members.rfef2];
  return new Set(all).size === ALL_HEAD_CLUBS.length && all.length === ALL_HEAD_CLUBS.length ? members : null;
}

function parsePlayerCarry(raw: unknown): PlayerCarry | null {
  if (!record(raw) || !integer(raw.coins, 0, 100000) || !record(raw.upgrades) || !record(raw.items)) return null;
  const upgrades = raw.upgrades; const items = raw.items;
  if (!UPGRADE_IDS.every((key) => integer(upgrades[key], 0, MAX_UPGRADE_LEVEL)) || !ITEM_IDS.every((id) => integer(items[id], 0, MAX_ITEM_STOCK))) return null;
  return { coins: raw.coins, upgrades: { speed: upgrades.speed as number, backtrack: upgrades.backtrack as number, jump: upgrades.jump as number, power: upgrades.power as number }, items: { bigHead: items.bigHead as number, smallGoal: items.smallGoal as number } };
}
/** Per-player carry; the earlier shared-wallet carry ({coins, upgrades, items}) applies to all three. */
function parseCarry(raw: unknown, clubId: string): SeasonCarry | null {
  if (raw === undefined) return freshCarry(clubId);
  const ids = clubPlayers(clubId).map((player) => player.id);
  if (record(raw) && record(raw.players)) {
    const players: Record<string, PlayerCarry> = {};
    for (const id of ids) { const entry = parsePlayerCarry(raw.players[id]); if (!entry) return null; players[id] = entry; }
    return Object.keys(raw.players).length === ids.length ? { players } : null;
  }
  const shared = parsePlayerCarry(raw);
  return shared ? { players: Object.fromEntries(ids.map((id) => [id, copyCarry(shared)])) } : null;
}
function parseHistory(raw: unknown): SeasonRecord[] | null {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > MAX_HISTORY) return null;
  const reasons = ["direct", "playoff", "eliminated", "league", "champion", "relegation"];
  const history: SeasonRecord[] = [];
  for (const entry of raw) {
    if (!record(entry)) return null;
    const division = entry.division === undefined ? "primera-rfef" : entry.division;
    if (!isDivision(division) || !integer(entry.season, 1, 999) || typeof entry.clubId !== "string" || !ALL_HEAD_CLUBS.some((club) => club.id === entry.clubId) || !integer(entry.position, 1, division === "segunda" ? 22 : 20) || !integer(entry.points, 0, divisionTotalRounds(division) * 3) || typeof entry.promoted !== "boolean" || !reasons.includes(String(entry.finishReason)) || (entry.relegated !== undefined && typeof entry.relegated !== "boolean") || (entry.champion !== undefined && typeof entry.champion !== "boolean") || (entry.copaWinner !== undefined && typeof entry.copaWinner !== "boolean") || (entry.supercopaWinner !== undefined && typeof entry.supercopaWinner !== "boolean")) return null;
    if (entry.europeanTitle !== undefined && !isEuropeanCompetition(entry.europeanTitle)) return null;
    history.push({ season: entry.season, clubId: entry.clubId, division, position: entry.position, points: entry.points, promoted: entry.promoted, relegated: entry.relegated === true, champion: entry.champion === true, ...(entry.copaWinner !== undefined ? { copaWinner: entry.copaWinner } : {}), ...(entry.supercopaWinner !== undefined ? { supercopaWinner: entry.supercopaWinner } : {}), ...(entry.europeanTitle ? { europeanTitle: entry.europeanTitle } : {}), finishReason: entry.finishReason as SeasonRecord["finishReason"] });
  }
  return history;
}

function parseProgress(raw: unknown): PlayerProgress | null {
  if (!record(raw) || !integer(raw.coins, 0, 100000) || !record(raw.upgrades) || !record(raw.items) || !record(raw.itemsBought)) return null;
  const upgrades = raw.upgrades; const items = raw.items; const bought = raw.itemsBought;
  if (!UPGRADE_IDS.every((key) => integer(upgrades[key], 0, MAX_UPGRADE_LEVEL)) || !ITEM_IDS.every((id) => integer(items[id], 0, MAX_ITEM_STOCK) && integer(bought[id], 0, 10000))) return null;
  return {
    coins: raw.coins,
    upgrades: { speed: upgrades.speed as number, backtrack: upgrades.backtrack as number, jump: upgrades.jump as number, power: upgrades.power as number },
    items: { bigHead: items.bigHead as number, smallGoal: items.smallGoal as number },
    itemsBought: { bigHead: bought.bigHead as number, smallGoal: bought.smallGoal as number },
  };
}

function parseCondition(raw: unknown): PlayerCondition | null {
  if (!record(raw) || !integer(raw.yellowCards, 0, 4) || !integer(raw.suspendedMatches, 0, 10) || !Array.isArray(raw.statuses) || raw.statuses.length > 8) return null;
  const statuses: ActivePlayerStatus[] = [];
  for (const entry of raw.statuses) {
    if (!record(entry) || !PLAYER_STATUS_IDS.includes(entry.id as PlayerStatusId) || !integer(entry.matchesLeft, 1, 10)) return null;
    statuses.push({ id: entry.id as PlayerStatusId, matchesLeft: entry.matchesLeft });
  }
  return { yellowCards: raw.yellowCards, suspendedMatches: raw.suspendedMatches, statuses };
}

function parseConditions(raw: unknown, ids: string[]): Record<string, PlayerCondition> | undefined | null {
  if (raw === undefined) return undefined;
  if (!record(raw)) return null;
  const parsed: Record<string, PlayerCondition> = {};
  for (const id of ids) {
    const entry = raw[id] === undefined ? emptyCondition() : parseCondition(raw[id]);
    if (!entry) return null;
    parsed[id] = entry;
  }
  return parsed;
}

function parseTeamBonus(raw: unknown): TeamBonus | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (!record(raw) || raw.id !== "manager_talk" || !integer(raw.matchesLeft, 1, 5)) return undefined;
  return { id: "manager_talk", matchesLeft: raw.matchesLeft };
}

function parseEventLogs(raw: unknown): CareerEventLog[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const logs: CareerEventLog[] = [];
  for (const entry of raw.slice(0, 12)) {
    if (!record(entry) || typeof entry.id !== "string" || typeof entry.title !== "string" || typeof entry.description !== "string" || !["good", "bad", "neutral"].includes(String(entry.tone))) continue;
    logs.push({
      id: entry.id,
      title: entry.title,
      description: entry.description,
      tone: entry.tone as CareerEventLog["tone"],
      ...(typeof entry.playerId === "string" ? { playerId: entry.playerId } : {}),
      ...(typeof entry.section === "string" ? { section: entry.section } : {}),
      ...(typeof entry.consequence === "string" ? { consequence: entry.consequence } : {}),
    });
  }
  return logs;
}

/** Treat persisted data as untrusted. Replay fixtures and compare the canonical schedule and CPU results. */
export function parseCareer(raw: string | null): Career | null {
  if (!raw || raw.length > 500000) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!record(value) || value.version !== 1 || typeof value.id !== "string" || !/^[a-zA-Z0-9-]{4,96}$/.test(value.id) || typeof value.clubId !== "string" || typeof value.playerId !== "string") return null;
    const club = ALL_HEAD_CLUBS.find((entry) => entry.id === value.clubId);
    if (!club || !club.players.some((player) => player.id === value.playerId)) return null;
    const leagueMembers = parseMembership(value.leagueMembers);
    if (!leagueMembers) return null;
    const division = memberDivision(leagueMembers, club.id);
    if (value.division !== undefined && value.division !== division) return null;
    const regularCount = division === "primera-rfef" ? 760 : division === "segunda" ? 462 : 380;
    const europeanCompetition = value.europeanCompetition;
    if (europeanCompetition !== undefined && !isEuropeanCompetition(europeanCompetition)) return null;
    const europeanFullDraw = value.europeanFullDraw;
    if (europeanFullDraw !== undefined && (europeanFullDraw !== true || !europeanCompetition)) return null;
    const europeanFormat = value.europeanFormat;
    if (europeanFormat !== undefined && (europeanFormat !== "league" || !europeanCompetition)) return null;
    const europeanDates = !europeanCompetition ? 0 : europeanFormat ? europeanLeagueDates(europeanCompetition).length + 9 : 3;
    const europeanFixtures = !europeanCompetition ? 0 : europeanFormat ? europeanLeagueDates(europeanCompetition).length * 18 + 45 : 7;
    const maxFixtures = regularCount + (division === "primera-rfef" ? 12 : division === "segunda" ? 6 : 0) + 63 + 3 + europeanFixtures;
    const maxRound = divisionTotalRounds(division) + (division === "primera" ? 0 : 4);
    if (!integer(value.coins, 0, 100000) || !integer(value.round, 1, maxRound) || !integer(value.lastReward, 0, 800) || typeof value.promoted !== "boolean" || !["regular", "playoff", "complete"].includes(String(value.stage)) || ![null, "direct", "playoff", "eliminated", "league", "champion", "relegation"].includes(value.finishReason as null)) return null;
    if (!record(value.upgrades) || !["speed", "jump", "power"].every((key) => integer(value.upgrades && (value.upgrades as Record<string, unknown>)[key], 0, MAX_UPGRADE_LEVEL))) return null;
    // Saves from before the shop have no backtrack or items: they load with zeros.
    const savedUpgrades = value.upgrades as Record<string, unknown>;
    if (savedUpgrades.backtrack !== undefined && !integer(savedUpgrades.backtrack, 0, MAX_UPGRADE_LEVEL)) return null;
    const stock = (raw: unknown): ItemStock | null => raw === undefined ? { ...EMPTY_ITEMS } : record(raw) && ITEM_IDS.every((id) => integer(raw[id], 0, 10000)) ? { bigHead: raw.bigHead as number, smallGoal: raw.smallGoal as number } : null;
    const items = stock(value.items);
    const itemsBought = stock(value.itemsBought);
    if (!items || !itemsBought || ITEM_IDS.some((id) => items[id] > MAX_ITEM_STOCK)) return null;
    if (!Array.isArray(value.fixtures) || value.fixtures.length < regularCount || value.fixtures.length > maxFixtures || !Array.isArray(value.results) || value.results.length > maxFixtures) return null;
    const results = new Map<string, CareerResult>();
    for (const result of value.results) {
      if (!record(result) || typeof result.fixtureId !== "string" || !integer(result.homeGoals, 0, 99) || !integer(result.awayGoals, 0, 99) || results.has(result.fixtureId)) return null;
      results.set(result.fixtureId, { fixtureId: result.fixtureId, homeGoals: result.homeGoals, awayGoals: result.awayGoals });
    }
    // Seasons carried over from an earlier one: bounded, since a local game cannot prove the previous save.
    const carry = parseCarry(value.carry, club.id);
    const history = parseHistory(value.history);
    if (!carry || !history || (value.season !== undefined && !integer(value.season, 1, 999))) return null;
    const season = (value.season as number | undefined) ?? 1;
    let supercopaQualifiers: [string, string, string, string] | undefined;
    if (value.supercopaQualifiers !== undefined) {
      if (!Array.isArray(value.supercopaQualifiers) || value.supercopaQualifiers.length !== 4 || !value.supercopaQualifiers.every((id) => typeof id === "string" && ALL_HEAD_CLUBS.some((entry) => entry.id === id))) return null;
      supercopaQualifiers = [...value.supercopaQualifiers] as [string, string, string, string];
    }
    let canonical = { ...createCareer(club.id, value.playerId, { carry, season, history, leagueMembers, division, supercopaQualifiers, europeanCompetition, europeanFullDraw, europeanFormat }), id: value.id };
    let totalRewards = 0;
    let playedMatches = 0;
    for (let played = 0; played < maxRound + 8 + europeanDates; played++) {
      const fixture = getNextFixture(canonical);
      const result = fixture ? results.get(fixture.id) : undefined;
      if (!result) break;
      const progressed = completeFixture(canonical, result);
      if (progressed === canonical) return null;
      canonical = progressed;
      totalRewards += canonical.lastReward;
      playedMatches += 1;
    }
    if ((value.relegated !== undefined && canonical.relegated !== value.relegated) || (value.champion !== undefined && canonical.champion !== value.champion) || canonical.results.length !== results.size || canonical.round !== value.round || canonical.stage !== value.stage || canonical.promoted !== value.promoted || canonical.finishReason !== value.finishReason || canonical.lastReward !== value.lastReward || canonical.fixtures.length !== value.fixtures.length) return null;
    if (canonical.europeanWinner !== value.europeanWinner) return null;
    for (const result of canonical.results) {
      const saved = results.get(result.fixtureId);
      if (!saved || saved.homeGoals !== result.homeGoals || saved.awayGoals !== result.awayGoals) return null;
    }
    for (let i = 0; i < canonical.fixtures.length; i++) {
      const saved = value.fixtures[i]; const fixture = canonical.fixtures[i];
      if (!record(saved) || Object.keys(fixture).some((key) => saved[key] !== fixture[key as keyof CareerFixture]) || Object.keys(saved).length !== Object.keys(fixture).length) return null;
    }
    const levels: CareerUpgrades = { speed: savedUpgrades.speed as number, backtrack: (savedUpgrades.backtrack as number | undefined) ?? 0, jump: savedUpgrades.jump as number, power: savedUpgrades.power as number };
    const spentOf = (id: string, entry: PlayerProgress, legacyJump = false): number | null => {
      const start = carry.players[id]!;
      if (UPGRADE_IDS.some((key) => entry.upgrades[key] < start.upgrades[key]) || ITEM_IDS.some((item) => entry.items[item] > MAX_ITEM_STOCK || entry.items[item] > start.items[item] + entry.itemsBought[item])) return null;
      let spent = 0;
      for (const key of UPGRADE_IDS) for (let level = start.upgrades[key]; level < entry.upgrades[key]; level++) spent += upgradeCost(level, legacyJump ? "speed" : key);
      for (const item of ITEM_IDS) spent += entry.itemsBought[item] * ITEM_PRICES[item];
      return spent;
    };
    const eventBonusCap = playedMatches * 35;
    const consistent = (id: string, entry: PlayerProgress, legacyJump = false) => {
      const spent = spentOf(id, entry, legacyJump);
      if (spent === null) return false;
      const start = carry.players[id]!;
      const maxEarnings = start.coins + totalRewards + eventBonusCap;
      return entry.coins >= 0 && entry.coins <= Math.min(100000, maxEarnings - spent);
    };
    const selected: PlayerProgress = { coins: value.coins, upgrades: levels, items, itemsBought };
    const ids = club.players.map((player) => player.id);
    let progress: Record<string, PlayerProgress>;
    if (value.progress !== undefined) {
      if (!record(value.progress) || Object.keys(value.progress).length !== ids.length) return null;
      progress = {};
      let totalNetGain = 0;
      for (const id of ids) {
        const entry = parseProgress((value.progress as Record<string, unknown>)[id]);
        if (!entry || !consistent(id, entry)) return null;
        const spent = spentOf(id, entry)!;
        totalNetGain += Math.max(0, entry.coins + spent - carry.players[id]!.coins);
        progress[id] = entry;
      }
      if (totalNetGain > totalRewards + eventBonusCap) return null;
      if (JSON.stringify(progress[value.playerId]) !== JSON.stringify(selected)) return null;
    } else {
      // Shared-wallet save: every head inherits the team's wallet and levels; stock stays with the selected one.
      const legacySave = savedUpgrades.backtrack === undefined && value.items === undefined;
      if (!consistent(value.playerId, selected) && !(legacySave && consistent(value.playerId, selected, true))) return null;
      progress = Object.fromEntries(ids.map((id) => [id, id === value.playerId ? selected : { coins: selected.coins, upgrades: { ...levels }, items: { ...EMPTY_ITEMS }, itemsBought: { ...itemsBought } }]));
    }
    const conditions = parseConditions(value.conditions, ids);
    if (conditions === null) return null;
    const teamBonus = parseTeamBonus(value.teamBonus);
    const lastEvents = parseEventLogs(value.lastEvents);
    const pendingEuropeanDraw = europeanCompetition && canonical.stage !== "complete"
      && !canonical.fixtures.some((fixture) => isEuropeanCompetition(fixture.competition));
    const canAdoptLeague = pendingEuropeanDraw && canonical.round <= europeanLeagueDates(europeanCompetition)[0];
    return {
      ...canonical,
      ...(canAdoptLeague ? { europeanFormat: "league" as const } : pendingEuropeanDraw ? { europeanFullDraw: true as const } : {}),
      coins: value.coins, upgrades: levels, items, itemsBought, progress,
      ...(conditions !== undefined ? { conditions } : {}),
      ...(teamBonus !== undefined ? { teamBonus } : {}),
      ...(lastEvents !== undefined ? { lastEvents } : {}),
    };
  } catch { return null; }
}
