export type Side = "home" | "away";
export type ArenaId = "classic" | "pyramid" | "pivot" | "pillar" | "dome" | "twin" | "arch" | "beams" | "bumpers"
  | "original-02" | "original-04" | "original-05" | "original-09" | "original-11" | "original-12"
  | "original-15" | "original-17" | "original-18" | "original-19" | "original-20";
/** speed = "Arrancada" (towards the rival goal), backtrack = "Repliegue" (towards your own goal). */
export type UpgradeId = "speed" | "backtrack" | "jump" | "power";
/** backtrack is optional so CPU/friendly participants written before the shop keep compiling. */
export type UpgradeLevels = Record<Exclude<UpgradeId, "backtrack">, number> & { backtrack?: number };
/** Shop consumables. bigHead: charges used with B; smallGoal: shrinks your own goal for one whole match. */
export type ItemId = "bigHead" | "smallGoal";
export type ItemStock = Record<ItemId, number>;
export type EffectId = "speed" | "jump" | "grow" | "freeze" | "slow" | "shrink" | "broken" | "bigball" | "bounce" | "gravity" | "charge" | "ghost"
  | "biggoal" | "smallgoal" | "iceself" | "lowjump" | "legbreak" | "deadball" | "smallball" | "bomb" | "streaker" | "var";
export type PlayerStatusId = "injured" | "hangover" | "flu" | "hot_streak" | "ego_big_head";
/** Facts the UI turns into achievements. "Human" sides are decided by the UI. */
export type MatchEvent =
  | { type: "goal"; side: Side; method: "super" | "header" | "kick" | "own" | "other"; period: "regular" | "extra" | "golden" }
  | { type: "ko"; side: Side }
  | { type: "clearance"; side: Side }
  | { type: "pickup"; side: Side; id: EffectId }
  | { type: "card"; side: Side; card: "yellow" | "red" }
  | { type: "post" }
  | { type: "item"; side: Side; id: ItemId }
  /** VAR decision on a goal by `side`. Annulled goals are never counted nor sent as "goal". */
  | { type: "var"; side: Side; valid: boolean };
export type SoundId = "kick" | "header" | "post" | "bounce" | "goal" | "whistle" | "final" | "pickup" | "super" | "stun" | "beep" | "crowd";
export type MatchMode = "cpu" | "versus";
export type RuleSet = "classic" | "extended";

export interface HeadPlayer {
  id: string;
  name: string;
  number: number;
  style: "balanced" | "power" | "agile";
  skin: string;
  hair: string;
  hairStyle: "short" | "curly" | "bald";
  beard: boolean;
}

export interface HeadClub {
  id: string;
  name: string;
  shortName: string;
  group: 1 | 2;
  colors: [string, string];
  crest: string;
  stadium: string;
  players: HeadPlayer[];
  rosterVerified: boolean;
}

export interface MatchResult {
  homeGoals: number;
  awayGoals: number;
}

export interface MatchSnapshot extends MatchResult {
  timeLeft: number;
  phase: "countdown" | "playing" | "goal" | "var" | "finished";
  announcement: string;
  homeEffect: string;
  awayEffect: string;
  paused: boolean;
  period?: string;
  /** Broadcast clock: 0–90 in regular time, 90–120 in extra time, 120 in golden goal. */
  minute?: number;
  /** Super-shot meter of each side, 0..1. */
  homePower?: number;
  awayPower?: number;
}

export interface MatchInput {
  left: boolean;
  right: boolean;
  jump: boolean;
  kick: boolean;
  /** Super shot: fires when the meter is full and the ball is within reach. */
  power?: boolean;
  /** Spend one "Cabezón instantáneo" charge (key B). */
  big?: boolean;
}

export interface MatchParticipant {
  club: HeadClub;
  player: HeadPlayer;
  levels: UpgradeLevels;
  /** Shop items brought to this match (career only). */
  items?: { bigHead: number; smallGoal: boolean };
  /** Active career statuses affecting this player during the match. */
  statuses?: PlayerStatusId[];
}

export interface MatchOptions {
  home: MatchParticipant;
  away: MatchParticipant;
  controlledSide: Side;
  arena: ArenaId;
  duration: number;
  seed: number;
  /** Classic follows the reference's 18 objects; extended adds VAR, charged shots and three custom effects. */
  rules?: RuleSet;
  /** Enable yellow/red card pickups on the pitch (career mode). */
  cardsEnabled?: boolean;
  /** The React broadcast overlay supplies the score/time; keep Canvas announcements and effects. */
  hideScoreboard?: boolean;
  knockout?: { aggregateLead: number; tieBreakSide?: Side };
  /** Against the CPU, put the human on the right half (as in the classic reference). Ignored in versus. */
  humanOnRight?: boolean;
  /** "versus" = two humans on one keyboard; no CPU. Defaults to "cpu". */
  mode?: MatchMode;
  /** CPU skill 0 (very easy) to 1 (very hard). Defaults to 0.55. */
  difficulty?: number;
  /** Optional raster art. Every sprite falls back to the procedural drawing when absent or not yet loaded. */
  art?: MatchArt;
  onSound?: (sound: SoundId) => void;
  onEvent?: (event: MatchEvent) => void;
  onFinish: (result: MatchResult) => void;
  onUpdate: (snapshot: MatchSnapshot) => void;
}

/** Images supplied by the UI (see lib/football-heads/art-manifest.ts). The engine never fetches by itself. */
export interface MatchArt {
  heads?: Partial<Record<Side, HTMLImageElement>>;
  background?: HTMLImageElement;
  ball?: HTMLImageElement;
  /** Cleat sprite and its "broken leg" variant (see the boot section of the Codex art brief). */
  boot?: HTMLImageElement;
  bootInjured?: HTMLImageElement;
  /** Optional review monitor frame; review state and text remain procedural. */
  varScreen?: HTMLImageElement;
  pickups?: Partial<Record<EffectId, HTMLImageElement>>;
}
