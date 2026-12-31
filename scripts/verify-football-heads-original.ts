import assert from "node:assert/strict";
import { ORIGINAL_ARENA_LAYOUTS, originalArenaLayout, randomOriginalArena } from "@/lib/football-heads/original-arenas";
import { OriginalFootballEngine, type OriginalMatchDto } from "@/lib/football-heads/original-runtime";
import type { HeadClub, HeadPlayer, MatchEvent, MatchOptions, MatchResult, MatchSnapshot } from "@/lib/football-heads/types";

type Call = { name: string; args: unknown[] };
type LoadConfig = { parameters: Record<string, string>; url: string; publicPath: string; frameRate: number | null; allowScriptAccess: boolean; openUrlMode: string; urlRewriteRules: [RegExp, string][] };

class FakeElement {
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  tabIndex = -1;
  focused = 0;
  removed = false;
  children: FakeElement[] = [];
  parent: FakeElement | null = null;
  attributes = new Map<string, string>();
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  focus(): void { this.focused += 1; }
  appendChild(child: FakeElement): FakeElement { child.parent = this; this.children.push(child); return child; }
  remove(): void { this.removed = true; if (this.parent) this.parent.children = this.parent.children.filter((child) => child !== this); }
}
class FakeScript extends FakeElement {
  src = "";
  async = false;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
}
class FakePlayer extends FakeElement {
  readonly api = new FakeApi();
  ruffle(): FakeApi { return this.api; }
}
class FakeApi {
  readonly calls: Call[] = [];
  config: LoadConfig | null = null;
  volume = 1;
  fullscreenEnabled = true;
  private insideCallback = false;
  private loadResolve: (() => void) | null = null;
  load(config: LoadConfig): Promise<void> {
    this.config = config;
    if (environment.emitReady) this.emit("ready", {});
    if (!environment.deferLoad) return Promise.resolve();
    return new Promise((resolve) => { this.loadResolve = resolve; });
  }
  resolveLoad(): void { this.loadResolve?.(); }
  callExternalInterface(name: string, ...args: unknown[]): void {
    assert.equal(this.insideCallback, false, "Calling Ruffle from its own callback locks the player");
    this.calls.push({ name, args });
    if (name === "raiStart" && environment.autoStarted) queueMicrotask(() => this.emit("started", { bridgeVersion: 1, frame: 23, width: 800, height: 480, timeLeft: (args[0] as OriginalMatchDto).duration }));
  }
  suspend(): void {
    assert.equal(this.insideCallback, false, "Suspension must wait until the current Ruffle callback returns");
    this.calls.push({ name: "suspend", args: [] });
  }
  resume(): void { this.calls.push({ name: "resume", args: [] }); }
  requestFullscreen(): void { this.calls.push({ name: "fullscreen", args: [] }); }
  emit(event: string, payload: unknown): void {
    assert.ok(this.config, "The player must have received its load configuration");
    const callback = fakeWindow[this.config.parameters.raiCallback];
    if (typeof callback === "function") {
      this.insideCallback = true;
      try { callback(event, payload); }
      finally { this.insideCallback = false; }
    }
  }
  dto(): OriginalMatchDto {
    const call = this.calls.find((item) => item.name === "raiStart");
    assert.ok(call, "The bridge received a match configuration");
    return call.args[0] as OriginalMatchDto;
  }
}

const environment = { scriptFails: true, emitReady: true, autoStarted: true, deferLoad: false, scripts: [] as FakeScript[], players: [] as FakePlayer[] };
const timers = new Map<number, () => void>();
let nextTimer = 0;
const fakeWindow: Record<string, unknown> = {
  location: { href: "https://rai.example/juegos/football-heads", origin: "https://rai.example" },
  setTimeout: (callback: () => void) => { const id = ++nextTimer; timers.set(id, callback); return id; },
  clearTimeout: (id: number) => timers.delete(id),
};
const source = {
  version: "0.8.0+2026-11-19",
  createPlayer: () => { const player = new FakePlayer(); environment.players.push(player); return player; },
};
const fakeDocument = {
  head: {
    appendChild: (script: FakeScript) => {
      environment.scripts.push(script);
      queueMicrotask(() => {
        if (environment.scriptFails) script.onerror?.();
        else { fakeWindow.RufflePlayer = { sources: { local: source } }; script.onload?.(); }
      });
    },
  },
  createElement: (name: string) => { assert.equal(name, "script"); return new FakeScript(); },
};

const player: HeadPlayer = { id: "fixture-player", name: "Jugador", number: 9, style: "balanced", skin: "#edb58a", hair: "#34221c", hairStyle: "short", beard: false };
const club: HeadClub = { id: "fixture-club", name: "Club de prueba", shortName: "Prueba", group: 1, colors: ["#193a96", "#ffffff"], crest: "/escudos/prueba.png", stadium: "Campo", players: [player], rosterVerified: false };
const engines: OriginalFootballEngine[] = [];
const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); };

function fixture(overrides: Partial<MatchOptions> = {}, runtime: ConstructorParameters<typeof OriginalFootballEngine>[2] = {}) {
  const snapshots: MatchSnapshot[] = [];
  const results: MatchResult[] = [];
  const events: MatchEvent[] = [];
  const errors: Error[] = [];
  let readyCount = 0;
  const host = new FakeElement();
  const options: MatchOptions = {
    home: { club, player, levels: { speed: 2, jump: 3, power: 4 }, items: { bigHead: 2, smallGoal: true } },
    away: { club: { ...club, id: "rival" }, player: { ...player, id: "rival-player" }, levels: { speed: 1, backtrack: 4, jump: 2, power: 3 } },
    controlledSide: "home", duration: 60, seed: 1903, arena: "classic",
    art: { heads: { home: { src: "https://rai.example/juegos/football-heads/cabezas/home.png" } as HTMLImageElement } },
    onUpdate: (snapshot) => snapshots.push(snapshot), onFinish: (result) => results.push(result), onEvent: (event) => events.push(event),
    ...overrides,
  };
  const engine = new OriginalFootballEngine(host as unknown as HTMLElement, options, {
    onReady: () => { readyCount += 1; }, onError: (error) => errors.push(error), ...runtime,
  });
  engines.push(engine);
  return { engine, host, snapshots, results, events, errors, readyCount: () => readyCount };
}

async function verifyRuntimeRetryAndQueuedState(): Promise<void> {
  fakeWindow.RufflePlayer = { sources: { local: { ...source, version: "0.9.0+2026-11-19" } } };
  const failed = fixture();
  await assert.rejects(failed.engine.ready, /reproductor original/);
  assert.equal(failed.errors.length, 1, "An incompatible installed release is rejected and its replacement fetch failure is reported once");
  assert.equal(failed.readyCount(), 0);
  failed.engine.dispose();
  environment.scriptFails = false;
  const queued = fixture();
  queued.engine.setInput({ left: true, kick: true });
  queued.engine.setSoundEnabled(false);
  queued.engine.setMusicEnabled(true);
  await queued.engine.ready;
  assert.equal(environment.scripts.length, 2, "A failed runtime download can be retried");
  assert.equal(queued.readyCount(), 1);
  assert.equal(queued.engine.start(), queued.engine.ready, "Starting an already-started host is idempotent");
  const player = environment.players.at(-1)!;
  const dto = player.api.dto();
  assert.equal(dto.soundEnabled, false);
  assert.equal(dto.musicEnabled, true, "Preload audio choices survive initialization");
  assert.ok(player.api.calls.some((call) => call.name === "raiInput" && call.args[0] === "home" && call.args[1] === 9), "Preload input is applied when the bridge becomes ready");
  assert.equal(dto.home.levels.backtrack, 0);
  assert.equal(dto.home.style, "balanced");
  assert.deepEqual(dto.home.appearance, { skin: "#edb58a", hair: "#34221c", hairStyle: "short", beard: false });
  assert.equal(dto.away.levels.backtrack, 4);
  assert.deepEqual(dto.home.items, { bigHead: 2, smallGoal: true });
  assert.equal(dto.rules, "classic");
  assert.equal(dto.arenaLevel, 7);
  assert.equal(dto.mode, "cpu");
  assert.equal(dto.difficulty, 0.55);
  assert.equal(dto.mirror, true);
  assert.equal(dto.home.headUrl, "https://rai.example/juegos/football-heads/cabezas/home.png");
  assert.equal(dto.art.visitorHead, "https://rai.example/juegos/football-heads/original/heads/visitor-bald-beard-v2.png", "The neutral bouncing head uses the revised same-origin illustration");
  assert.equal(player.api.config?.frameRate, null, "The original SWF frame rate is preserved");
  assert.equal(player.api.config?.openUrlMode, "deny");
  const rules = player.api.config!.urlRewriteRules;
  const rewrite = (url: string) => { const rule = rules.find(([pattern]) => pattern.test(url)); return rule ? url.replace(rule[0], rule[1]) : url; };
  assert.equal(rewrite(dto.home.headUrl), dto.home.headUrl, "Local portraits remain loadable");
  assert.equal(rewrite("https://tracking.example/ping"), "https://rai.example/juegos/football-heads/original/blocked", "Remote network requests are redirected locally");
  assert.equal(queued.host.focused, 0, "Loading never steals focus from a parent dialog");
  queued.engine.focus();
  assert.ok(queued.host.focused > 0 && player.focused > 0, "Explicit focus reaches both host and delegated player");
  queued.engine.dispose();
  assert.equal(player.removed, true);
  assert.equal(queued.host.children.length, 0);
  assert.equal(fakeWindow[player.api.config!.parameters.raiCallback], undefined, "Disposal removes its global bridge callback");
}

async function verifyPauseAndDisposal(): Promise<void> {
  const paused = fixture();
  paused.engine.setInput({ right: true });
  paused.engine.setPaused(true);
  await paused.engine.ready;
  const player = environment.players.at(-1)!;
  const pauseIndex = player.api.calls.findIndex((call) => call.name === "raiPause" && call.args[0] === true);
  const suspendIndex = player.api.calls.findIndex((call) => call.name === "suspend");
  assert.ok(pauseIndex >= 0 && suspendIndex > pauseIndex, "Pause notifies AS3 before suspending every frame and timer");
  assert.equal(paused.snapshots.at(-1)?.paused, true);
  assert.ok(!player.api.calls.some((call) => call.name === "raiInput" && call.args[1] !== 0), "A queued pause releases held controls");
  paused.engine.setPaused(false);
  const resumeIndex = player.api.calls.findIndex((call) => call.name === "resume");
  const unpauseIndex = player.api.calls.findIndex((call) => call.name === "raiPause" && call.args[0] === false);
  assert.ok(resumeIndex >= 0 && unpauseIndex > resumeIndex, "Resume wakes the VM before unpausing AS3");
  paused.engine.setSoundEnabled(false);
  paused.engine.setMusicEnabled(false);
  assert.equal(player.api.volume, 0, "Both audio channels off always mutes the player");
  paused.engine.setInput({ right: true, jump: true }, "away");
  assert.ok(player.api.calls.some((call) => call.name === "raiInput" && call.args[0] === "away" && call.args[1] === 6));
  paused.engine.dispose();

  const count = environment.players.length;
  const neverMounted = fixture();
  neverMounted.engine.dispose();
  await neverMounted.engine.ready;
  assert.equal(environment.players.length, count, "Disposal before runtime readiness cannot mount a player later");
  assert.equal(neverMounted.readyCount(), 0);

  environment.deferLoad = true;
  environment.emitReady = false;
  const loading = fixture();
  await flush();
  const pendingPlayer = environment.players.at(-1)!;
  loading.engine.dispose();
  pendingPlayer.api.resolveLoad();
  await assert.rejects(loading.engine.ready, /cerrado/);
  assert.equal(pendingPlayer.removed, true, "Disposal while the SWF fetch is pending removes its host");
  assert.equal(loading.errors.length, 0, "A deliberate disposal is not reported as a loading failure");
  environment.deferLoad = false;
  environment.emitReady = true;
}

async function verifyBridgeTimeout(): Promise<void> {
  environment.emitReady = false;
  const timedOut = fixture({ controlledSide: "away" }, { bootTimeoutMs: 10 });
  await flush();
  for (const callback of [...timers.values()]) callback();
  await assert.rejects(timedOut.engine.ready, /enlace/);
  assert.equal(timedOut.errors.length, 1);
  assert.equal(timedOut.readyCount(), 0);
  environment.players.at(-1)!.api.emit("ready", {});
  assert.equal(timedOut.readyCount(), 0, "Late callbacks cannot revive a failed host");
  timedOut.engine.dispose();
  environment.emitReady = true;
  const retry = fixture();
  await retry.engine.ready;
  assert.equal(retry.readyCount(), 1, "A bridge timeout does not poison the shared local runtime");
  retry.engine.dispose();
}

async function verifyPendingPlayerLoad(): Promise<void> {
  environment.deferLoad = true;
  environment.emitReady = false;
  const hanging = fixture({}, { bootTimeoutMs: 10 });
  await flush();
  const stalled = environment.players.at(-1)!;
  for (const callback of [...timers.values()]) callback();
  await flush();
  assert.equal(hanging.errors.length, 1, "A pending Ruffle load must not prevent a timed-out match from retrying");
  await assert.rejects(hanging.engine.ready, /enlace/);
  stalled.api.resolveLoad();
  stalled.api.emit("ready", {});
  await flush();
  assert.equal(hanging.readyCount(), 0);
  hanging.engine.dispose();

  environment.emitReady = true;
  const live = fixture();
  await flush();
  await flush();
  assert.equal(live.readyCount(), 1, "An acknowledged match can play even if load() has not returned yet");
  environment.players.at(-1)!.api.resolveLoad();
  await flush();
  assert.equal(timers.size, 0, "Finishing load after startup cannot arm another timeout");
  live.engine.dispose();
  environment.deferLoad = false;
}

async function verifyNativeGameAcknowledgement(): Promise<void> {
  environment.autoStarted = false;
  const match = fixture();
  let resolved = false;
  void match.engine.ready.then(() => { resolved = true; });
  await flush();
  await flush();
  const player = environment.players.at(-1)!;
  assert.ok(player.api.calls.some((call) => call.name === "raiStart"), "Registered callbacks accept the match configuration");
  assert.equal(match.readyCount(), 0, "The boot callback must not hide loading while the native movie is still on instructions");
  assert.equal(resolved, false, "Native initialization, not registration, resolves ready");
  player.api.emit("update", { homeGoals: 0, awayGoals: 0, timeLeft: 0, minute: 90, phase: "playing" });
  player.api.emit("finish", { homeGoals: 0, awayGoals: 0 });
  player.api.emit("event", { type: "goal", side: "home" });
  assert.equal(match.snapshots.at(-1)?.timeLeft, 60, "The uninitialized native clock cannot jump to 90 minutes");
  assert.equal(match.results.length, 0, "An uninitialized match cannot advance the season");
  assert.equal(match.events.length, 0, "Pre-match events cannot earn achievements");
  match.engine.setInput({ right: true });
  match.engine.setPaused(true);
  assert.ok(!player.api.calls.some((call) => call.name === "suspend"), "A queued pause must not suspend the VM before game construction");
  player.api.emit("started", { bridgeVersion: 1, frame: 4, width: 800, height: 480, timeLeft: 0 });
  assert.equal(match.readyCount(), 0, "Instructions are not an acknowledgement of the game frame");
  player.api.emit("started", { bridgeVersion: 1, frame: 23, width: 800, height: 480, timeLeft: 60 });
  await match.engine.ready;
  assert.equal(match.readyCount(), 1);
  assert.equal(resolved, true);
  assert.ok(player.api.calls.some((call) => call.name === "raiPause" && call.args[0] === true), "Queued pause is applied after the native game exists");
  player.api.emit("started", { bridgeVersion: 1, frame: 23, width: 800, height: 480, timeLeft: 60 });
  assert.equal(match.readyCount(), 1, "Duplicate native acknowledgement cannot start a second match");
  match.engine.dispose();

  const stuck = fixture({}, { bootTimeoutMs: 10 });
  await flush();
  await flush();
  for (const callback of [...timers.values()]) callback();
  await assert.rejects(stuck.engine.ready, /enlace/);
  assert.equal(stuck.readyCount(), 0, "The loading timeout remains active until the game frame is acknowledged");
  assert.equal(stuck.errors.length, 1);
  stuck.engine.dispose();
  environment.autoStarted = true;
}

async function verifyProtocolMappingAndResults(): Promise<void> {
  const match = fixture({ controlledSide: "away", arena: "pyramid", rules: "extended", knockout: { aggregateLead: -2, tieBreakSide: "away" } });
  await match.engine.ready;
  const player = environment.players.at(-1)!;
  const dto = player.api.dto();
  assert.equal(dto.mirror, false, "A human away side stays on the original native right");
  assert.equal(dto.homeIsLeft, true);
  assert.equal(dto.controlledSide, "away");
  assert.equal(dto.arenaLevel, 16);
  assert.equal(dto.rules, "extended");
  assert.deepEqual(dto.knockout, { aggregateLead: -2, tieBreakSide: "away" });
  player.api.emit("update", { homeGoals: 2, awayGoals: 7, timeLeft: 24, phase: "playing" });
  assert.equal(match.snapshots.at(-1)?.homeGoals, 2, "Logical home/away scores are never swapped by the host");
  assert.equal(match.snapshots.at(-1)?.awayGoals, 7);
  for (const malformed of [null, [], {}, { homeGoals: "2", awayGoals: 7 }, { homeGoals: -1, awayGoals: 7 }, { homeGoals: NaN, awayGoals: 7 }, { homeGoals: 2.5, awayGoals: 7 }]) player.api.emit("finish", malformed);
  assert.equal(match.results.length, 0, "Malformed scores cannot finish or save a fabricated result");
  player.api.emit("event", { type: "goal", side: "invalid" });
  player.api.emit("event", { type: "pickup", side: "away", id: "unknown" });
  assert.equal(match.events.length, 0);
  player.api.emit("event", { type: "pickup", side: "away", id: "grow" });
  assert.deepEqual(match.events, [{ type: "pickup", side: "away", id: "grow" }]);
  player.api.emit("finish", { homeGoals: 2, awayGoals: 7 });
  player.api.emit("finish", { homeGoals: 3, awayGoals: 8 });
  assert.deepEqual(match.results, [{ homeGoals: 2, awayGoals: 7 }], "A valid finish is delivered exactly once");
  await flush();
  assert.equal(player.api.calls.filter(call => call.name === "suspend").length, 1);
  match.engine.dispose();
  const versus = fixture({ mode: "versus", controlledSide: "home" });
  await versus.engine.ready;
  assert.equal(environment.players.at(-1)!.api.dto().mirror, false, "Local versus keeps native left/right slots");
  versus.engine.dispose();
}

async function main(): Promise<void> {
  assert.equal(ORIGINAL_ARENA_LAYOUTS.length, 20, "All twenty original championship pitches are playable");
  assert.deepEqual(ORIGINAL_ARENA_LAYOUTS.map((arena) => arena.level).sort((a, b) => a - b), Array.from({ length: 20 }, (_, index) => index + 1));
  assert.equal(new Set(Array.from({ length: 10000 }, (_, seed) => randomOriginalArena(seed))).size, 20, "The match draw reaches every native pitch");
  for (const arena of ORIGINAL_ARENA_LAYOUTS) assert.equal(originalArenaLayout(arena.id), arena);
  const originals = new Map(["window", "document"].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  try {
    Object.defineProperty(globalThis, "window", { configurable: true, value: fakeWindow });
    Object.defineProperty(globalThis, "document", { configurable: true, value: fakeDocument });
    await verifyRuntimeRetryAndQueuedState();
    await verifyPauseAndDisposal();
    await verifyBridgeTimeout();
    await verifyPendingPlayerLoad();
    await verifyNativeGameAcknowledgement();
    await verifyProtocolMappingAndResults();
    assert.equal(timers.size, 0, "All loading timers are cleaned up");
    console.log("Original Football runtime verified: retry, queued controls/audio/pause, DTO/mapping, strict results, timeout and disposal.");
  } finally {
    for (const engine of engines) engine.dispose();
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
}

void main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
