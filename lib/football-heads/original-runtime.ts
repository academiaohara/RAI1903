import { headArtFor } from "./art-manifest";
import { HEADS_EFFECTS } from "./effects";
import { originalArenaLayout } from "./original-arenas";
import type { MatchArt, MatchEvent, MatchInput, MatchOptions, MatchParticipant, MatchResult, MatchSnapshot, PlayerStatusId, Side } from "./types";

const RUNTIME_ROOT = "/vendor/ruffle/0.8.0/";
const DEFAULT_SWF = "/juegos/football-heads/original/rai-football.swf?v=a0c735f0";
const RELEASE = "0.8.0";
const POST_CONTACT_GAP_MS = 600;
const EMPTY_INPUT: MatchInput = { left: false, right: false, jump: false, kick: false, power: false, big: false };

interface RuffleLoadOptions {
  url: string;
  parameters: Record<string, string>;
  publicPath: string;
  base: string;
  allowScriptAccess: boolean;
  allowNetworking: "all";
  openUrlMode: "deny";
  urlRewriteRules: [RegExp, string][];
  autoplay: "on";
  unmuteOverlay: "visible";
  backgroundExecutionMode: "none";
  compatibilityRules: false;
  polyfills: false;
  contextMenu: "off";
  menu: false;
  showSwfDownload: false;
  splashScreen: false;
  scale: "showAll";
  forceScale: true;
  letterbox: "on";
  frameRate: null;
}

interface RuffleApi {
  load(options: RuffleLoadOptions): Promise<void>;
  callExternalInterface(name: string, ...args: unknown[]): unknown;
  suspend(): void;
  resume(): void;
  volume: number;
  readonly fullscreenEnabled: boolean;
  requestFullscreen(): void;
}
interface RuffleElement extends HTMLElement { ruffle(version?: 1): RuffleApi }
interface RuffleSource { version: string; createPlayer(): RuffleElement }
interface RufflePublic {
  config?: Record<string, unknown>;
  sources?: Record<string, RuffleSource>;
  local?(): RuffleSource | null;
}

export interface OriginalRuntimeOptions {
  swfUrl?: string;
  /** Override the native scene reflection. By default home is always shown on the left. */
  mirror?: boolean;
  /** Optional preferred human position; ignored in local two-player mode. */
  humanIsRight?: boolean;
  bootTimeoutMs?: number;
  onReady?: () => void;
  onError?: (error: Error) => void;
}

export interface OriginalParticipantDto {
  clubId: string;
  clubName: string;
  shortName: string;
  playerId: string;
  playerName: string;
  style: MatchParticipant["player"]["style"];
  appearance: Pick<MatchParticipant["player"], "skin" | "hair" | "hairStyle" | "beard">;
  headUrl: string;
  crestUrl: string;
  colors: [string, string];
  levels: { speed: number; backtrack: number; jump: number; power: number };
  items?: MatchParticipant["items"];
  statuses?: PlayerStatusId[];
}

/** Serializable protocol consumed by the patched AS3 Rai bridge. No shop state is sent. */
export interface OriginalMatchDto {
  bridgeVersion: 1;
  home: OriginalParticipantDto;
  away: OriginalParticipantDto;
  controlledSide: Side;
  mode: "cpu" | "versus";
  difficulty: number;
  duration: number;
  arena: MatchOptions["arena"];
  arenaLevel: number;
  rules: "classic" | "extended";
  cardsEnabled?: boolean;
  seed: number;
  knockout?: MatchOptions["knockout"];
  mirror: boolean;
  humanIsRight: boolean;
  homeIsLeft: boolean;
  externalInput: true;
  hideScoreboard: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  art: Record<string, unknown>;
}

const LOADED_BOOT_TIMEOUT_MS = 12_000;
let runtimePromise: Promise<RufflePublic> | null = null;
let instanceSequence = 0;
const ruffleWindow = () => window as Window & { RufflePlayer?: RufflePublic };
const object = (value: unknown): Record<string, unknown> | null => value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
const finite = (value: unknown, fallback: number): number => typeof value === "number" && Number.isFinite(value) ? value : fallback;
const validScore = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 999;
const score = (value: unknown, fallback = 0): number => validScore(value) ? value : fallback;
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function localSource(api: RufflePublic | undefined): RuffleSource | null {
  const source = api?.sources?.local ?? api?.local?.() ?? null;
  return source?.version.split("+", 1)[0] === RELEASE ? source : null;
}

function loadRuffle(): Promise<RufflePublic> {
  if (runtimePromise) return runtimePromise;
  runtimePromise = new Promise((resolve, reject) => {
    const installed = ruffleWindow().RufflePlayer;
    if (localSource(installed)) { resolve(installed!); return; }
    ruffleWindow().RufflePlayer = { ...installed, config: { ...installed?.config, polyfills: false, publicPath: RUNTIME_ROOT } };
    const script = document.createElement("script");
    script.src = `${RUNTIME_ROOT}ruffle.js`;
    script.async = true;
    script.dataset.raiOriginalRuntime = RELEASE;
    const timeout = window.setTimeout(() => {
      script.remove();
      reject(new Error("Se ha agotado el tiempo de carga del reproductor original."));
    }, 30_000);
    script.onload = () => {
      window.clearTimeout(timeout);
      const api = ruffleWindow().RufflePlayer;
      if (api && localSource(api)) resolve(api);
      else reject(new Error("No se ha registrado la versión local del reproductor original."));
    };
    script.onerror = () => {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error("No se ha podido cargar el reproductor original."));
    };
    document.head.appendChild(script);
  });
  void runtimePromise.catch(() => { runtimePromise = null; });
  return runtimePromise;
}

/** Ruffle 0.8.0 host for the original 800×480 / 30fps game and the patched Rai bridge. */
export class OriginalFootballEngine {
  readonly ready: Promise<void>;
  private readonly container: HTMLElement;
  private readonly options: MatchOptions;
  private readonly runtimeOptions: OriginalRuntimeOptions;
  private readonly callbackName: string;
  private readonly mirror: boolean;
  private readonly input: Record<Side, MatchInput> = { home: { ...EMPTY_INPUT }, away: { ...EMPTY_INPUT } };
  private element: RuffleElement | null = null;
  private api: RuffleApi | null = null;
  private startPromise: Promise<void> | null = null;
  private bridgeResolve: (() => void) | null = null;
  private bridgeReject: ((error: Error) => void) | null = null;
  private bridgeTimeout: number | null = null;
  private started = false;
  /** Configuration was sent, and the SWF has constructed frame 23 and its native world. */
  private gameReady = false;
  private bridgeQueued = false;
  private disposed = false;
  private finished = false;
  private failed = false;
  private lastPostContact = -Infinity;
  private paused = false;
  private soundEnabled = true;
  private musicEnabled = false;
  private art: MatchArt | undefined;
  private snapshot: MatchSnapshot;

  constructor(container: HTMLElement, options: MatchOptions, runtimeOptions: OriginalRuntimeOptions = {}) {
    this.container = container;
    this.options = options;
    this.runtimeOptions = runtimeOptions;
    this.art = options.art;
    const versus = options.mode === "versus";
    this.mirror = runtimeOptions.mirror ?? (!versus && !(runtimeOptions.humanIsRight ?? options.controlledSide === "away"));
    this.callbackName = `__raiOriginalFootball${++instanceSequence}`;
    this.snapshot = { homeGoals: 0, awayGoals: 0, timeLeft: options.duration, phase: "countdown", announcement: "Cargando el partido…", homeEffect: "", awayEffect: "", paused: false };
    options.onUpdate(this.snapshot);
    this.ready = this.start();
    void this.ready.catch((error: unknown) => this.reportError(error));
  }

  start(): Promise<void> {
    if (!this.startPromise) this.startPromise = this.initialize();
    return this.startPromise;
  }

  setInput(input: Partial<MatchInput>, side: Side = this.options.controlledSide): void {
    Object.assign(this.input[side], input);
    if (!this.gameReady || this.disposed || this.paused || this.finished) return;
    const held = this.input[side];
    const mask = Number(held.left) | (Number(held.right) << 1) | (Number(held.jump) << 2) | (Number(held.kick) << 3) | (Number(Boolean(held.power)) << 4) | (Number(Boolean(held.big)) << 5);
    this.api?.callExternalInterface("raiInput", side, mask);
  }

  setPaused(paused: boolean): void {
    if (this.disposed || this.finished) return;
    this.paused = paused;
    this.clearInput();
    if (this.gameReady && this.api) {
      if (paused) { this.api.callExternalInterface("raiPause", true); this.api.suspend(); }
      else { this.api.resume(); this.api.callExternalInterface("raiPause", false); this.focus(); }
    }
    this.publish({ ...this.snapshot, paused });
  }

  setSoundEnabled(enabled: boolean): void { this.soundEnabled = enabled; this.syncAudio(); }
  setMusicEnabled(enabled: boolean): void { this.musicEnabled = enabled; this.syncAudio(); }

  setArt(art: MatchArt): void {
    this.art = art;
    if (this.gameReady && !this.disposed) this.api?.callExternalInterface("raiArt", this.artDto());
  }

  focus(): void {
    if (this.container.tabIndex < 0) this.container.tabIndex = 0;
    this.container.focus({ preventScroll: true });
    this.element?.focus({ preventScroll: true });
  }

  requestFullscreen(): void {
    if (this.api?.fullscreenEnabled) this.api.requestFullscreen();
  }

  destroy(): void { this.dispose(); }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.clearInput();
    if (this.started) this.api?.callExternalInterface("raiDispose");
    this.api?.suspend();
    this.element?.remove(); // Ruffle's disconnectedCallback releases its internal instance.
    this.element = null;
    this.api = null;
    if (this.bridgeTimeout !== null) window.clearTimeout(this.bridgeTimeout);
    this.bridgeReject?.(new Error("El partido se ha cerrado antes de terminar la carga."));
    this.bridgeReject = null;
    this.bridgeResolve = null;
    Reflect.deleteProperty(window, this.callbackName);
  }

  private async initialize(): Promise<void> {
    const ruffle = await loadRuffle();
    if (this.disposed) return;
    const source = localSource(ruffle);
    if (!source) throw new Error("La versión del reproductor original no coincide.");
    const player = source.createPlayer();
    this.element = player;
    player.setAttribute("name", `${this.callbackName}Player`);
    player.setAttribute("aria-label", "Partido Football Heads original");
    player.tabIndex = 0;
    player.style.width = "100%";
    player.style.height = "100%";
    player.style.display = "block";
    player.style.aspectRatio = "800 / 480";
    if (this.mirror) player.style.transform = "scaleX(-1)";
    Object.defineProperty(window, this.callbackName, { configurable: true, value: (event: unknown, payload: unknown) => this.receive(event, payload) });
    this.container.appendChild(player);
    const api = player.ruffle(1);
    this.api = api;
    const url = new URL(this.runtimeOptions.swfUrl ?? DEFAULT_SWF, window.location.href);
    if (url.origin !== window.location.origin) throw new Error("El juego original debe cargarse desde este sitio.");
    const origin = window.location.origin;
    const config: RuffleLoadOptions = {
      url: url.href,
      parameters: { raiCallback: this.callbackName, raiBridgeVersion: "1" },
      publicPath: RUNTIME_ROOT,
      base: new URL(".", url).href,
      allowScriptAccess: true,
      allowNetworking: "all", // "internal" prevents ExternalInterface; "none" also prevents image Loader.
      openUrlMode: "deny",
      urlRewriteRules: [
        [new RegExp(`^${escapeRegex(origin)}/(?:juegos/football-heads|escudos|api/crest-file)/`), "$&"],
        [/^[\s\S]*$/, `${origin}/juegos/football-heads/original/blocked`],
      ],
      autoplay: "on", unmuteOverlay: "visible", backgroundExecutionMode: "none",
      compatibilityRules: false, polyfills: false, contextMenu: "off", menu: false,
      showSwfDownload: false, splashScreen: false, scale: "showAll", forceScale: true,
      letterbox: "on", frameRate: null,
    };
    // Ruffle can resolve load() before the SWF arrives, or leave it pending.
    // Only the native pitch acknowledgement makes the match playable.
    await new Promise<void>((resolve, reject) => {
      this.bridgeResolve = resolve;
      this.bridgeReject = reject;
      this.armBootTimeout(this.runtimeOptions.bootTimeoutMs ?? 45_000);
      void api.load(config).catch(reject);
    });
    if (this.disposed || this.failed) return;
    // ExternalInterface calls must wait until Ruffle releases its callback lock.
    this.syncAudio();
    if (this.paused) { api.callExternalInterface("raiPause", true); api.suspend(); }
    else for (const side of ["home", "away"] as const) this.setInput({}, side);
    this.runtimeOptions.onReady?.();
  }

  private armBootTimeout(ms: number): void {
    if (this.bridgeTimeout !== null) window.clearTimeout(this.bridgeTimeout);
    this.bridgeTimeout = window.setTimeout(() => {
      this.bridgeReject?.(new Error("El juego original no ha iniciado el enlace con la temporada."));
    }, ms);
  }

  private receive(event: unknown, payload: unknown): void {
    if (this.disposed || this.failed || typeof event !== "string") return;
    if (event === "ready") {
      if (this.started || this.bridgeQueued || !this.api) return;
      this.bridgeQueued = true;
      if (this.runtimeOptions.bootTimeoutMs === undefined) this.armBootTimeout(LOADED_BOOT_TIMEOUT_MS);
      // Let the AS3 ExternalInterface.call stack return before invoking AS3 again.
      queueMicrotask(() => this.startBridge());
      return;
    }
    const data = object(payload);
    if (event === "error") { this.reportError(new Error(typeof data?.message === "string" ? data.message : String(payload))); return; }
    if (!this.started || !data) return;
    if (event === "started") {
      if (this.gameReady || data.bridgeVersion !== 1 || data.frame !== 23 || data.width !== 800 || data.height !== 480 || finite(data.timeLeft, 0) <= 0) return;
      this.gameReady = true;
      if (this.bridgeTimeout !== null) window.clearTimeout(this.bridgeTimeout);
      this.bridgeResolve?.();
      this.bridgeResolve = null;
      this.bridgeReject = null;
      return;
    }
    if (!this.gameReady) return;
    if (event === "update" && !this.finished) {
      const phases: MatchSnapshot["phase"][] = ["countdown", "playing", "goal", "var", "finished"];
      const phase = phases.find((value) => value === data.phase) ?? this.snapshot.phase;
      this.publish({
        homeGoals: score(data.homeGoals, this.snapshot.homeGoals), awayGoals: score(data.awayGoals, this.snapshot.awayGoals),
        timeLeft: Math.max(0, finite(data.timeLeft, this.snapshot.timeLeft)), phase,
        announcement: typeof data.announcement === "string" ? data.announcement : "",
        homeEffect: typeof data.homeEffect === "string" ? data.homeEffect : "",
        awayEffect: typeof data.awayEffect === "string" ? data.awayEffect : "",
        paused: this.paused,
        period: typeof data.period === "string" ? data.period : undefined,
        minute: finite(data.minute, (1 - Math.max(0, finite(data.timeLeft, this.snapshot.timeLeft)) / this.options.duration) * 90),
        homePower: finite(data.homePower, 0), awayPower: finite(data.awayPower, 0),
      });
    } else if (event === "finish" && !this.finished) {
      if (!validScore(data.homeGoals) || !validScore(data.awayGoals)) return;
      this.finished = true;
      queueMicrotask(() => {
        if (this.disposed) return;
        this.clearInput();
        this.api?.suspend();
      });
      const result: MatchResult = { homeGoals: score(data.homeGoals), awayGoals: score(data.awayGoals) };
      this.publish({ ...this.snapshot, ...result, phase: "finished", timeLeft: 0, announcement: "FINAL DEL PARTIDO" });
      this.options.onFinish(result);
    } else if (event === "event") {
      const matchEvent = this.matchEvent(data);
      if (matchEvent && !this.isRepeatedPost(matchEvent)) this.options.onEvent?.(matchEvent);
    }
  }

  private startBridge(): void {
    if (this.disposed || this.failed || this.started || !this.api) return;
    this.started = true;
    try {
      this.api.callExternalInterface("raiStart", this.matchDto());
      // Callback registration is not a playable match. The SWF acknowledges its
      // native game frame separately, after timeline construction and initLevel.
    } catch (error) {
      this.bridgeReject?.(error instanceof Error ? error : new Error(String(error)));
    }
  }

  private matchDto(): OriginalMatchDto {
    return {
      bridgeVersion: 1, home: this.participantDto(this.options.home, "home"), away: this.participantDto(this.options.away, "away"),
      controlledSide: this.options.controlledSide, mode: this.options.mode ?? "cpu",
      difficulty: this.options.difficulty ?? 0.55, duration: this.options.duration,
      arena: this.options.arena, arenaLevel: originalArenaLayout(this.options.arena).level, rules: this.options.rules ?? "classic", ...(this.options.cardsEnabled ? { cardsEnabled: true } : {}), seed: this.options.seed, knockout: this.options.knockout,
      mirror: this.mirror, humanIsRight: !this.mirror, homeIsLeft: this.options.mode === "versus" || (this.options.controlledSide === "home" ? this.mirror : !this.mirror),
      externalInput: true, hideScoreboard: this.options.hideScoreboard ?? true,
      soundEnabled: this.soundEnabled, musicEnabled: this.musicEnabled, art: this.artDto(),
    };
  }

  private participantDto(participant: MatchParticipant, side: Side): OriginalParticipantDto {
    return {
      clubId: participant.club.id, clubName: participant.club.name, shortName: participant.club.shortName,
      playerId: participant.player.id, playerName: participant.player.name, style: participant.player.style,
      appearance: { skin: participant.player.skin, hair: participant.player.hair, hairStyle: participant.player.hairStyle, beard: participant.player.beard },
      headUrl: this.localAsset(this.art?.heads?.[side]?.src ?? headArtFor(participant.player.id) ?? ""),
      crestUrl: this.localAsset(participant.club.crest), colors: participant.club.colors,
      levels: { speed: participant.levels.speed, backtrack: participant.levels.backtrack ?? 0, jump: participant.levels.jump, power: participant.levels.power }, items: participant.items ? { ...participant.items } : undefined, ...(participant.statuses?.length ? { statuses: [...participant.statuses] } : {}),
    };
  }

  private artDto(): Record<string, unknown> {
    const art = this.art;
    const pickups = Object.fromEntries(Object.entries(art?.pickups ?? {}).map(([id, image]) => [id, this.localAsset(image?.src ?? "")]));
    return {
      heads: { home: this.localAsset(art?.heads?.home?.src ?? headArtFor(this.options.home.player.id) ?? ""), away: this.localAsset(art?.heads?.away?.src ?? headArtFor(this.options.away.player.id) ?? "") },
      background: this.localAsset(art?.background?.src ?? ""), ball: this.localAsset(art?.ball?.src ?? ""),
      visitorHead: this.localAsset("/juegos/football-heads/original/heads/visitor-bald-beard-v2.png"),
      boot: this.localAsset(art?.boot?.src ?? ""), bootInjured: this.localAsset(art?.bootInjured?.src ?? ""), pickups,
    };
  }

  private localAsset(path: string): string {
    if (!path) return "";
    try { const url = new URL(path, window.location.href); return url.origin === window.location.origin ? url.href : ""; }
    catch { return ""; }
  }

  private syncAudio(): void {
    if (!this.api || this.disposed) return;
    this.api.volume = this.soundEnabled || this.musicEnabled ? 1 : 0;
    if (this.gameReady) this.api.callExternalInterface("raiAudio", this.soundEnabled, this.musicEnabled);
  }

  private clearInput(): void {
    for (const side of ["home", "away"] as const) {
      Object.assign(this.input[side], EMPTY_INPUT);
      if (this.gameReady && this.api) this.api.callExternalInterface("raiInput", side, 0);
    }
  }

  private publish(snapshot: MatchSnapshot): void { this.snapshot = snapshot; this.options.onUpdate(snapshot); }

  /** The SWF reports every physics contact, so a ball rolling on the woodwork would count many times. */
  private isRepeatedPost(event: MatchEvent): boolean {
    if (event.type !== "post") return false;
    const now = performance.now();
    const repeated = now - this.lastPostContact < POST_CONTACT_GAP_MS;
    this.lastPostContact = now; // Each contact extends the window while the ball stays on the post.
    return repeated;
  }

  private matchEvent(data: Record<string, unknown>): MatchEvent | null {
    const side = data.side === "home" || data.side === "away" ? data.side : null;
    if (data.type === "post") return { type: "post" };
    if (!side) return null;
    if (data.type === "ko" || data.type === "clearance") return { type: data.type, side };
    if (data.type === "var" && typeof data.valid === "boolean") return { type: "var", side, valid: data.valid };
    if (data.type === "pickup") {
      const definition = HEADS_EFFECTS.find((effect) => effect.id === data.id);
      return definition ? { type: "pickup", side, id: definition.id } : null;
    }
    if (data.type === "card" && (data.card === "yellow" || data.card === "red")) return { type: "card", side, card: data.card };
    if (data.type === "item" && (data.id === "bigHead" || data.id === "smallGoal")) return { type: "item", side, id: data.id };
    if (data.type === "goal") {
      const method = ["super", "header", "kick", "own", "other"].find((value) => value === data.method) as Extract<MatchEvent, { type: "goal" }>["method"] | undefined;
      const period = ["regular", "extra", "golden"].find((value) => value === data.period) as Extract<MatchEvent, { type: "goal" }>["period"] | undefined;
      return { type: "goal", side, method: method ?? "other", period: period ?? "regular" };
    }
    return null;
  }

  private reportError(value: unknown): void {
    if (this.disposed || this.failed) return;
    this.failed = true;
    const error = value instanceof Error ? value : new Error(String(value));
    if (this.bridgeTimeout !== null) window.clearTimeout(this.bridgeTimeout);
    this.bridgeReject?.(error);
    queueMicrotask(() => this.api?.suspend());
    this.publish({ ...this.snapshot, paused: true, announcement: error.message });
    this.runtimeOptions.onError?.(error);
  }
}

export { OriginalFootballEngine as OriginalFootballRuntime };
