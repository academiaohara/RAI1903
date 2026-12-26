import assert from "node:assert/strict";
import { FootballHeadsEngine } from "@/lib/football-heads/engine";
import type { ArenaId, HeadClub, HeadPlayer, MatchEvent, MatchOptions, MatchResult, MatchSnapshot, Side } from "@/lib/football-heads/types";
import { ARENA_LAYOUTS } from "@/lib/football-heads/arenas";
import { effectsForRules, effectDefinition } from "@/lib/football-heads/effects";

const STEP = 1 / 120;
type Body = { x: number; y: number; vx: number; vy: number; r: number };
type Effect = { id: string; left: number };
type Pickup = {
  x: number;
  y: number;
  age: number;
  definition: { id: string; label: string; icon: string; color: string; group: "player" | "opponent" | "world" };
};

// Deliberately inspect the simulation without running RAF or mocking the renderer.
// Keeping this narrow harness typed makes an engine refactor straightforward to update.
interface EngineHarness {
  ball: Body;
  players: Record<Side, Body & { effect: Effect | null; power: number; stun: number; facing: number }>;
  superShot: { side: Side; style: string; left: number } | null;
  cpuInput: { left: boolean; right: boolean; jump: boolean; kick: boolean; power?: boolean };
  trySuper(player: unknown): void;
  goals: Record<Side, number>;
  phase: MatchSnapshot["phase"];
  period: "regular" | "extra" | "golden";
  remaining: number;
  finished: boolean;
  pickup: Pickup | null;
  nextPickup: number;
  lastTouch: Side | null;
  worldEffect: Effect | null;
  goalEffects: Record<Side, Effect | null>;
  goalTop(side: Side): number;
  streaker: Body | null;
  movePlayer(player: unknown, input: { left: boolean; right: boolean; jump: boolean; kick: boolean; power?: boolean }, dt: number): void;
  circleSegment(body: Body, segment: { x1: number; y1: number; x2: number; y2: number; r: number }, restitution: number): boolean;
  update(dt: number): void;
  moveBall(dt: number): void;
  updatePickups(dt: number): void;
  updateEffects(dt: number): void;
  score(side: Side): void;
  finish(): void;
}

const player: HeadPlayer = {
  id: "regression-player", name: "Demo", number: 9, style: "balanced",
  skin: "#e9ba8f", hair: "#322a25", hairStyle: "short", beard: false,
};
const club: HeadClub = {
  id: "regression-club", name: "Demo Club", shortName: "Demo", group: 1,
  colors: ["#e34848", "#ffffff"], crest: "", stadium: "Campo de prueba",
  players: [player], rosterVerified: false,
};
const participant = { player, club, levels: { speed: 0, jump: 0, power: 0 } };
const liveEngines: FootballHeadsEngine[] = [];

function createEngine(options: { arena?: ArenaId; knockout?: MatchOptions["knockout"]; mode?: MatchOptions["mode"]; rules?: MatchOptions["rules"]; style?: HeadPlayer["style"]; shop?: Pick<MatchOptions["home"], "levels" | "items">; shopSide?: Side; humanOnRight?: boolean } = {}) {
  const results: MatchResult[] = [];
  const events: MatchEvent[] = [];
  const canvas = {
    width: 1000, height: 560,
    getContext: () => ({}),
    getBoundingClientRect: () => ({ width: 1000, height: 560 }),
  } as unknown as HTMLCanvasElement;
  const styledBase = options.style ? { ...participant, player: { ...player, style: options.style } } : participant;
  const styled = options.shop ? { ...styledBase, ...options.shop } : styledBase;
  const engine = new FootballHeadsEngine(canvas, {
    home: options.shopSide === "away" ? participant : styled, away: options.shopSide === "away" ? styled : participant, controlledSide: options.shopSide ?? "home", arena: options.arena ?? "classic",
    duration: 60, seed: 37, knockout: options.knockout, mode: options.mode, rules: options.rules, humanOnRight: options.humanOnRight,
    onUpdate: () => {}, onFinish: (result) => results.push(result),
    onEvent: (event) => events.push(event),
  });
  liveEngines.push(engine);
  return { engine, state: engine as unknown as EngineHarness, results, events };
}

function restartAfterGoal(state: EngineHarness, side: Side): void {
  state.score(side);
  resumeAfterGoal(state);
}

function resumeAfterGoal(state: EngineHarness): void {
  for (let step = 0; step < 300 && state.phase === "goal"; step += 1) state.update(STEP);
  assert.equal(state.phase, "playing", "A normal goal must resume play");
}

function verifyFixedStepMatches(): void {
  for (const { id: arena } of ARENA_LAYOUTS) {
    const { engine, state, results } = createEngine({ arena });
    for (let step = 0; step < 120 * 180 && !state.finished; step += 1) {
      engine.setInput({ left: step % 360 < 120, right: step % 360 >= 120 && step % 360 < 240, jump: step % 100 < 20, kick: true });
      state.update(STEP);
      for (const body of [state.ball, state.players.home, state.players.away]) {
        assert.ok([body.x, body.y, body.vx, body.vy, body.r].every(Number.isFinite), `${arena}: bodies stay finite`);
      }
      assert.ok(Math.abs(state.ball.vx) <= 1050 && Math.abs(state.ball.vy) <= 1150, `${arena}: ball velocity stays capped`);
    }
    assert.equal(state.finished, true, `${arena}: a 60-second match finishes`);
    assert.equal(state.remaining, 0);
    assert.equal(results.length, 1, `${arena}: finish callback fires once`);
    state.finish();
    assert.equal(results.length, 1, `${arena}: repeated finish cannot duplicate the callback`);
    assert.deepEqual(results[0], { homeGoals: state.goals.home, awayGoals: state.goals.away });
  }
}

function verifyGoalApproaches(): void {
  for (const radius of [13, 23]) {
    for (const direction of [-1, 1]) {
      const { state } = createEngine();
      state.phase = "playing";
      if (radius === 23) {
        state.worldEffect = { id: "bigball", left: 8 };
        state.updateEffects(0);
      }
      // Start outside the mouth and travel through it with the actual ball solver.
      Object.assign(state.ball, { x: direction < 0 ? 150 : 850, y: 430, vx: direction * 600, vy: 0 });
      assert.equal(state.ball.r, radius);
      for (let step = 0; step < 120 && state.phase === "playing"; step += 1) state.moveBall(STEP);
      const scorer = direction < 0 ? "away" : "home";
      assert.equal(state.goals[scorer], 1, `${radius}px ball scores through the ${direction < 0 ? "left" : "right"} mouth`);
      assert.equal(state.phase, "goal");
      assert.ok(direction < 0 ? state.ball.x + radius < 85 : state.ball.x - radius > 915, "The entire ball crossed the goal line");
    }
  }
  const { state } = createEngine();
  Object.assign(state.ball, { x: 150, y: 160, vx: -600, vy: 0 });
  for (let step = 0; step < 30; step += 1) state.moveBall(STEP);
  assert.deepEqual(state.goals, { home: 0, away: 0 }, "An approach above the crossbar is not a goal");
}

function verifyPickupRegression(): void {
  const { state } = createEngine();
  // Each goal arrives before the initial five-second spawn interval.
  for (let goal = 0; goal < 3; goal += 1) {
    for (let step = 0; step < 240; step += 1) state.updatePickups(STEP);
    restartAfterGoal(state, "home");
  }
  assert.ok(state.pickup, "Repeated quick goals must not starve power-up spawns");
  const pending = state.pickup;
  state.players.home.effect = { id: "grow", left: 8 };
  state.players.home.r = 39;
  state.worldEffect = { id: "bigball", left: 8 };
  state.ball.r = 29;
  restartAfterGoal(state, "away");
  assert.equal(state.pickup, pending, "An existing disc survives a goal restart");
  assert.equal(state.players.home.effect, null, "Goal restart clears personal effects");
  assert.equal(state.worldEffect, null, "Goal restart clears world effects");
  assert.equal(state.players.home.r, 26);
  assert.equal(state.ball.r, 13);

  state.pickup = { x: 300, y: 300, age: 0, definition: { id: "speed", label: "Velocidad", icon: "VEL", color: "#73f5ad", group: "player" } };
  const disc = state.pickup;
  Object.assign(state.players.home, { x: 300, y: 300 });
  Object.assign(state.ball, { x: 700, y: 300 });
  state.lastTouch = "home";
  state.updatePickups(STEP);
  assert.equal(state.pickup, disc, "A player touching the disc cannot collect it");
  assert.equal(state.players.home.effect, null);
  Object.assign(state.ball, { x: 300, y: 300 });
  state.lastTouch = null;
  state.updatePickups(STEP);
  assert.equal(state.pickup, disc, "An untouched ball cannot credit a pickup");
  state.lastTouch = "away";
  state.updatePickups(STEP);
  assert.equal(state.pickup, null, "The ball collects the disc");
  assert.equal(state.players.away.effect?.id, "speed", "The ball's last toucher receives the effect");
  assert.equal(state.players.home.effect, null);
}

function verifyEffectExpiry(): void {
  const { state } = createEngine();
  state.players.home.effect = { id: "grow", left: 0.1 };
  state.players.away.effect = { id: "shrink", left: 0.1 };
  state.worldEffect = { id: "bigball", left: 0.1 };
  state.updateEffects(STEP);
  assert.equal(state.players.home.r, 39);
  assert.equal(state.players.away.r, 14);
  assert.equal(state.ball.r, 23);
  state.updateEffects(0.2);
  assert.equal(state.players.home.effect, null);
  assert.equal(state.players.away.effect, null);
  assert.equal(state.worldEffect, null);
  assert.equal(state.players.home.r, 26);
  assert.equal(state.players.away.r, 26);
  assert.equal(state.ball.r, 13, "Expired effects restore all collision radii");
}

function verifyKnockoutPeriods(): void {
  const { state, results } = createEngine({ knockout: { aggregateLead: 0 } });
  state.phase = "playing";
  state.remaining = 0.001;
  state.update(STEP);
  assert.equal(state.period, "extra");
  assert.equal(state.remaining, 20, "An aggregate tie receives twenty seconds of extra time");
  assert.equal(results.length, 0);
  state.phase = "playing";
  state.remaining = 0.001;
  state.update(STEP);
  assert.equal(state.period, "golden", "An unseeded extra-time tie enters golden goal");
  state.phase = "playing";
  Object.assign(state.ball, { x: 150, y: 430, vx: -600, vy: 0 });
  for (let step = 0; step < 120 && state.phase === "playing"; step += 1) state.moveBall(STEP);
  for (let step = 0; step < 300 && !state.finished; step += 1) state.update(STEP);
  assert.equal(results.length, 1, "The first golden goal finishes the match");
  assert.deepEqual(results[0], { homeGoals: 0, awayGoals: 1 });

  const seeded = createEngine({ knockout: { aggregateLead: 0, tieBreakSide: "home" } });
  seeded.state.period = "extra";
  seeded.state.phase = "playing";
  seeded.state.remaining = 0.001;
  seeded.state.update(STEP);
  assert.equal(seeded.state.finished, true, "A league seed resolves an extra-time tie without golden goal");
  assert.deepEqual(seeded.results, [{ homeGoals: 0, awayGoals: 0 }], "Seed resolution preserves the actual match score");

  const leading = createEngine({ knockout: { aggregateLead: 1 } });
  leading.state.phase = "playing";
  leading.state.remaining = 0.001;
  leading.state.update(STEP);
  assert.equal(leading.state.finished, true, "An aggregate leader finishes without unnecessary extra time");
}

function verifySuperShots(): void {
  for (const style of ["power", "balanced", "agile"] as const) {
    const { state } = createEngine({ style, rules: "extended" });
    state.phase = "playing";
    const shooter = state.players.home;
    // Out of reach: the meter is kept and nothing happens.
    shooter.power = 1;
    Object.assign(state.ball, { x: 700, y: 200, vx: 0, vy: 0 });
    state.trySuper(shooter);
    assert.equal(shooter.power, 1, `${style}: an unreachable ball keeps the charged meter`);
    assert.equal(state.superShot, null);
    // Clear lane: the keeper stands aside and the shot scores from midfield range.
    Object.assign(state.players.away, { x: 860, y: 150 });
    Object.assign(state.ball, { x: shooter.x + 50, y: shooter.y - 10, vx: 0, vy: 0 });
    state.trySuper(shooter);
    assert.equal(shooter.power, 0, `${style}: firing empties the meter`);
    assert.equal((state.superShot as EngineHarness["superShot"])?.style, style);
    for (let step = 0; step < 240 && state.phase === "playing"; step += 1) {
      state.moveBall(STEP);
      assert.ok(Math.abs(state.ball.vx) <= 1050 && Math.abs(state.ball.vy) <= 1150, `${style}: super shots respect the velocity caps`);
    }
    assert.equal(state.goals.home, 1, `${style}: an unopposed super shot from x=${shooter.x} scores`);
  }

  const { state } = createEngine({ style: "power", rules: "extended" });
  state.phase = "playing";
  const shooter = state.players.home;
  shooter.power = 1;
  Object.assign(state.ball, { x: shooter.x + 50, y: shooter.y, vx: 0, vy: 0 });
  state.trySuper(shooter);
  for (let step = 0; step < 120 && state.superShot; step += 1) state.moveBall(STEP);
  assert.ok(state.players.away.stun > 0, "A rival hit by a super shot is knocked out");
  assert.equal(state.goals.home, 0);
}

function verifyVersusAndCharge(): void {
  const { engine, state } = createEngine({ mode: "versus" });
  state.phase = "playing";
  const startX = state.players.away.x;
  engine.setInput({ left: true }, "away");
  for (let step = 0; step < 60; step += 1) state.update(STEP);
  assert.ok(state.players.away.x < startX - 60, "In versus mode the second human drives the away head");
  assert.deepEqual(state.cpuInput, { left: false, right: false, jump: false, kick: false, power: false, big: false }, "No CPU input is produced in versus mode");

  const charged = createEngine({ rules: "extended" });
  charged.state.pickup = { x: 300, y: 300, age: 0, definition: { id: "charge", label: "Supercarga", icon: "SÚPER", color: "#73f5ad", group: "player" } };
  Object.assign(charged.state.ball, { x: 300, y: 300 });
  charged.state.lastTouch = "away";
  charged.state.updatePickups(STEP);
  assert.equal(charged.state.players.away.power, 1, "The charge pickup fills the last toucher's meter");
  assert.equal(charged.state.players.away.effect, null, "Charge is instant, not a timed effect");
}

function verifyPowerInputPipeline(): void {
  const { engine, state } = createEngine({ mode: "versus", rules: "extended" });
  state.phase = "playing";
  state.players.home.power = 1;
  Object.assign(state.ball, { x: 320, y: 440, vx: 0, vy: 0 });
  engine.setInput({ power: true, kick: true });
  state.update(STEP);
  assert.equal(state.superShot?.side, "home", "The real power input must survive the normal kick active window");
  assert.equal(state.players.home.power, 0, "One super input consumes the full meter exactly once");
}

function verifyBallContainment(): void {
  for (const radius of [8, 13, 23]) {
    const { state } = createEngine();
    Object.assign(state.ball, { x: 270, y: 490 - radius, vx: 0, vy: 0, r: radius });
    for (let step = 0; step < 120; step += 1) {
      state.moveBall(STEP);
      assert.ok(state.ball.y + radius <= 490.001, "A head cannot push the ball below the pitch");
      assert.ok(Math.hypot(state.ball.x - state.players.home.x, state.ball.y - state.players.home.y) >= state.players.home.r + radius - 0.01, "The floor correction must also resolve the head overlap");
    }
  }
}

function collect(state: EngineHarness, id: Parameters<typeof effectDefinition>[0], side: Side = "home"): void {
  state.pickup = { x: 500, y: 300, age: 0, definition: effectDefinition(id) };
  Object.assign(state.ball, { x: 500, y: 300, vx: 0, vy: 0 });
  state.lastTouch = side;
  state.updatePickups(STEP);
  state.updateEffects(0);
}

function verifyClassicObjects(): void {
  assert.equal(effectsForRules().length, 18, "Classic has exactly the original eighteen objects");
  assert.ok(!effectsForRules().some((effect) => effect.id === "var"), "Custom reviews are optional extended rules");
  assert.equal(effectsForRules("extended").length, 22, "Extended rules preserve all three custom objects");
  assert.equal(new Set(effectsForRules("extended").map((effect) => effect.id)).size, 22);
  for (const { id } of effectsForRules()) {
    const { state } = createEngine({ mode: "versus" });
    collect(state, id);
    assert.equal(state.pickup, null, `${id}: the ball collects the object`);
    if (id === "var") assert.equal((state as unknown as { varWindow: number }).varWindow, 25, "var: opens the review window");
    else if (id === "biggoal" || id === "smallgoal") assert.equal(state.goalEffects.away?.id, id, `${id}: only the rival goal changes`);
    else if (effectDefinition(id).group === "world") assert.equal(state.worldEffect?.id, id);
    else assert.equal(state.players[effectDefinition(id).group === "opponent" ? "away" : "home"].effect?.id, id);
  }

  for (const id of ["freeze", "iceself"] as const) {
    const { state } = createEngine({ mode: "versus" });
    collect(state, id);
    const frozen = state.players[id === "freeze" ? "away" : "home"];
    Object.assign(frozen, { vx: 250, vy: -100 });
    const before = { x: frozen.x, y: frozen.y };
    state.movePlayer(frozen, { left: false, right: true, jump: true, kick: true }, STEP);
    assert.equal(frozen.x, before.x, `${id}: ice prevents horizontal drift`);
    assert.equal(frozen.y, before.y, `${id}: ice prevents vertical drift`);
  }
  for (const id of ["broken", "legbreak"] as const) {
    const { state } = createEngine({ mode: "versus", rules: "extended" });
    collect(state, id);
    const disabled = state.players[id === "legbreak" ? "away" : "home"];
    Object.assign(state.ball, { x: disabled.x + disabled.facing * 60, y: disabled.y + 20, vx: 0, vy: 0 });
    disabled.power = 1;
    state.movePlayer(disabled, { left: false, right: false, jump: false, kick: true, power: true }, STEP);
    assert.equal(state.ball.vx, 0, `${id}: neither kick nor super can fire`);
    assert.equal(disabled.power, 1, `${id}: a disabled kick keeps its super meter`);
  }
  const normal = createEngine({ mode: "versus" });
  const reduced = createEngine({ mode: "versus" });
  collect(reduced.state, "lowjump");
  const jump = { left: false, right: false, jump: true, kick: false };
  normal.state.movePlayer(normal.state.players.home, jump, STEP);
  reduced.state.movePlayer(reduced.state.players.home, jump, STEP);
  assert.ok(Math.abs(reduced.state.players.home.vy) < Math.abs(normal.state.players.home.vy) * 0.7, "Reduced jump has a lower launch speed");

  const slots = createEngine();
  collect(slots.state, "freeze");
  collect(slots.state, "biggoal");
  assert.equal(slots.state.players.away.effect?.id, "freeze", "A goal change does not erase a rival's ice effect");
  assert.equal(slots.state.goalEffects.away?.id, "biggoal");
  slots.state.updateEffects(9);
  assert.equal(slots.state.goalEffects.away, null, "Goal size safely restores on expiry");

  for (const [id, radius] of [["bigball", 23], ["smallball", 8]] as const) {
    const { state } = createEngine();
    collect(state, id);
    assert.equal(state.ball.r, radius);
    state.updateEffects(9);
    assert.equal(state.ball.r, 13);
  }
  const heavy = createEngine();
  collect(heavy.state, "deadball");
  Object.assign(heavy.state.ball, { x: 500, y: 473, vy: 600 });
  heavy.state.moveBall(STEP);
  assert.ok(Math.abs(heavy.state.ball.vy) < 100, "The heavy ball loses almost all its bounce");

  const bomb = createEngine();
  collect(bomb.state, "bomb");
  Object.assign(bomb.state.ball, { x: 300, y: 420 });
  bomb.state.updateEffects(9);
  assert.equal(bomb.state.worldEffect, null, "The bomb becomes a normal ball after exploding");
  assert.ok(bomb.state.players.home.stun > 0, "A nearby head is stunned by the explosion");
  assert.ok(Math.abs(bomb.state.ball.vx) + Math.abs(bomb.state.ball.vy) > 100, "The bomb explosion moves the ball");

  const visitor = createEngine();
  collect(visitor.state, "streaker");
  assert.ok(visitor.state.streaker, "The streaker creates a third physical head");
  const start = visitor.state.streaker.x;
  visitor.state.phase = "playing";
  visitor.state.update(STEP);
  assert.notEqual(visitor.state.streaker?.x, start, "The visitor crosses the field");
  const neutral = visitor.state.streaker!;
  Object.assign(visitor.state.ball, { x: neutral.x + neutral.r + 10, y: neutral.y, vx: -200, vy: 0 });
  visitor.state.lastTouch = "away";
  visitor.state.moveBall(STEP);
  assert.equal(visitor.state.lastTouch, "away", "A neutral visitor cannot take credit for a pickup");
  visitor.state.updateEffects(9);
  assert.equal(visitor.state.streaker, null, "The visitor leaves when its object expires");

  const classic = createEngine({ mode: "versus" });
  classic.state.phase = "playing";
  classic.state.players.home.power = 1;
  Object.assign(classic.state.ball, { x: 320, y: 440 });
  classic.engine.setInput({ power: true });
  classic.state.update(STEP);
  assert.equal(classic.state.superShot, null, "Classic rules ignore super input");
}

function verifyShopItems(): void {
  // Arrancada vs Repliegue: the same head runs faster forwards than back when only speed is trained.
  const runFor = (input: "left" | "right", levels: MatchOptions["home"]["levels"]) => {
    const { engine, state } = createEngine({ shop: { levels } });
    state.phase = "playing";
    const start = state.players.home.x;
    engine.setInput({ [input]: true });
    for (let step = 0; step < 30; step += 1) state.update(STEP);
    return Math.abs(state.players.home.x - start);
  };
  const forward = runFor("right", { speed: 5, backtrack: 0, jump: 0, power: 0 });
  const back = runFor("left", { speed: 5, backtrack: 0, jump: 0, power: 0 });
  assert.ok(forward > back + 5, "Arrancada only boosts runs towards the rival goal");
  assert.ok(runFor("left", { speed: 0, backtrack: 5, jump: 0, power: 0 }) > back + 5, "Repliegue boosts runs back towards your own goal");

  // Cabezón instantáneo: one charge per press, emits an item event, nothing without charges.
  const big = createEngine({ shop: { levels: participant.levels, items: { bigHead: 1, smallGoal: false } } });
  big.state.phase = "playing";
  big.engine.setInput({ big: true });
  for (let step = 0; step < 20; step += 1) big.state.update(STEP);
  assert.equal(big.state.players.home.effect?.id, "grow", "B makes your head big");
  assert.equal(big.events.filter((event) => event.type === "item").length, 1, "Holding B spends a single charge");
  big.engine.setInput({ big: false });
  big.state.update(STEP);
  big.state.players.home.effect = null;
  big.engine.setInput({ big: true });
  big.state.update(STEP);
  assert.equal(big.state.players.home.effect, null, "No charges left, no big head");

  // Portería pequeña: your own goal is lower all match; a shot under the normal bar but over it is no goal.
  const small = createEngine({ shop: { levels: participant.levels, items: { bigHead: 0, smallGoal: true } } });
  small.state.phase = "playing";
  Object.assign(small.state.ball, { x: 150, y: 400, vx: -600, vy: 0 });
  for (let step = 0; step < 60 && small.state.phase === "playing"; step += 1) small.state.moveBall(STEP);
  assert.equal(small.state.goals.away, 0, "A shot at normal-goal height misses a shop-shrunk goal");
  const normal = createEngine();
  normal.state.phase = "playing";
  Object.assign(normal.state.ball, { x: 150, y: 400, vx: -600, vy: 0 });
  for (let step = 0; step < 60 && normal.state.phase === "playing"; step += 1) normal.state.moveBall(STEP);
  assert.equal(normal.state.goals.away, 1, "The same shot scores in a normal goal");
}

function verifyShopContractIntegration(): void {
  for (const side of ["home", "away"] as const) {
    const run = (levels: MatchOptions["home"]["levels"], forwards: boolean) => {
      const { engine, state } = createEngine({ mode: "versus", shop: { levels }, shopSide: side });
      state.phase = "playing";
      Object.assign(state.players[side], { x: 500, y: 430 });
      const right = (side === "home") === forwards;
      engine.setInput({ left: !right, right }, side);
      for (let step = 0; step < 30; step += 1) state.update(STEP);
      return Math.abs(state.players[side].x - 500);
    };
    const baseline = run({ speed: 0, jump: 0, power: 0 }, false);
    const legacy = run({ speed: 5, jump: 0, power: 0 }, false);
    assert.ok(Math.abs(legacy - baseline) < 0.001, `${side}: missing Repliegue means zero, not the Arrancada level`);
    assert.ok(run({ speed: 5, jump: 0, power: 0 }, true) > baseline + 5, `${side}: Arrancada still improves only forward runs`);

    const items = { bigHead: 3, smallGoal: false };
    const paused = createEngine({ mode: "versus", shop: { levels: participant.levels, items }, shopSide: side });
    paused.state.phase = "playing";
    paused.engine.setInput({ big: true }, side);
    paused.state.update(STEP);
    paused.engine.setPaused(true);
    paused.engine.setPaused(false);
    paused.engine.setInput({ big: true }, side);
    paused.state.update(STEP);
    assert.equal(paused.events.filter((event) => event.type === "item").length, 2, `${side}: pause clears B so the next deliberate press works`);
    paused.state.update(STEP);
    assert.equal(paused.events.filter((event) => event.type === "item").length, 2, `${side}: continuing to hold B cannot spend another charge`);

    const restart = createEngine({ mode: "versus", shop: { levels: participant.levels, items }, shopSide: side });
    restart.state.phase = "playing";
    restart.engine.setInput({ big: true }, side);
    restart.state.update(STEP);
    restartAfterGoal(restart.state, side);
    restart.state.update(STEP);
    assert.equal(restart.events.filter((event) => event.type === "item").length, 1, `${side}: holding B through a goal cannot spend twice`);
    restart.state.score(side);
    restart.engine.setInput({ big: false }, side);
    restart.engine.setInput({ big: true }, side);
    resumeAfterGoal(restart.state);
    restart.state.update(STEP);
    assert.equal(restart.events.filter((event) => event.type === "item").length, 2, `${side}: releasing and pressing B during a goal rearms the next play`);
    assert.ok(restart.events.filter((event) => event.type === "item").every((event) => event.type === "item" && event.side === side && event.id === "bigHead"), "Consumption events identify the actual side and item");
  }

  for (const blocked of ["freeze", "iceself", "stun"] as const) {
    const { engine, state, events } = createEngine({ mode: "versus", shop: { levels: participant.levels, items: { bigHead: 1, smallGoal: false } } });
    state.phase = "playing";
    if (blocked === "stun") state.players.home.stun = 0.04;
    else state.players.home.effect = { id: blocked, left: 0.04 };
    engine.setInput({ big: true });
    for (let step = 0; step < 12; step += 1) state.update(STEP);
    assert.equal(events.filter((event) => event.type === "item").length, 0, `${blocked}: a blocked B press cannot auto-spend when control returns`);
    engine.setInput({ big: false });
    engine.setInput({ big: true });
    state.update(STEP);
    assert.equal(events.filter((event) => event.type === "item").length, 1, `${blocked}: the blocked press preserves the charge for a fresh press`);
    engine.setInput({ big: false });
    engine.setInput({ big: true });
    state.update(STEP);
    assert.equal(events.filter((event) => event.type === "item").length, 1, "No event is emitted for an exhausted charge");
  }

  for (const side of ["home", "away"] as const) {
    const { state } = createEngine({ mode: "versus", shop: { levels: participant.levels, items: { bigHead: 0, smallGoal: true } }, shopSide: side });
    assert.equal(state.goalTop(side), 398, "The paid small goal begins at its established physical baseline");
    collect(state, "biggoal", side === "home" ? "away" : "home");
    assert.equal(state.goalTop(side), 353, "An enlargement is applied relative to the paid goal");
    state.updateEffects(9);
    assert.equal(state.goalTop(side), 398, "Expiry restores the paid baseline");
    collect(state, "smallgoal", side === "home" ? "away" : "home");
    assert.equal(state.goalTop(side), 408, "The extra shrinking effect preserves the established cap");
    state.updateEffects(9);
    restartAfterGoal(state, side);
    assert.equal(state.goalTop(side), 398, "The paid small goal survives both effect expiry and goal restart");
    state.period = "regular";
    state.remaining = 0.001;
    state.update(STEP);
    assert.equal(state.goalTop(side), 398, "The paid small goal remains through the final whistle");
  }
}

function verifyVar(): void {
  type VarHarness = EngineHarness & { varWindow: number; matchClock: number; lastFoul: Record<Side, number> };
  const run = (foul: boolean) => {
    const made = createEngine({ mode: "versus" });
    const state = made.state as VarHarness;
    state.phase = "playing";
    collect(state, "var");
    state.matchClock = 10;
    if (foul) state.lastFoul.home = 9;
    state.score("home");
    assert.equal(state.phase, "var", "A goal under VAR is reviewed first");
    assert.equal(state.goals.home, 0, "The goal is not counted during the review");
    assert.ok(!made.events.some((event) => event.type === "goal"), "No goal event before the decision");
    for (let step = 0; step < 120 * 6 && (state.phase === "var" || state.phase === "goal"); step += 1) state.update(STEP);
    assert.equal(state.phase, "playing", "Play resumes after the review");
    return made;
  };
  const valid = run(false);
  assert.equal(valid.state.goals.home, 1, "No foul: the goal stands");
  assert.deepEqual(valid.events.filter((event) => event.type === "var"), [{ type: "var", side: "home", valid: true }]);
  assert.equal(valid.events.filter((event) => event.type === "goal").length, 1);
  const annulled = run(true);
  assert.equal(annulled.state.goals.home, 0, "A foul 1 s before scoring annuls the goal");
  assert.deepEqual(annulled.events.filter((event) => event.type === "var"), [{ type: "var", side: "home", valid: false }]);
  assert.ok(!annulled.events.some((event) => event.type === "goal"), "Annulled goals never reach achievements or stats");
  // Without the VAR object nothing is reviewed, and a used VAR only reviews one goal.
  const plain = createEngine();
  plain.state.phase = "playing";
  plain.state.score("away");
  assert.equal(plain.state.phase, "goal");
  assert.equal((valid.state as VarHarness).varWindow, 0, "The VAR window is spent by its review");
  // A hard charge is recorded as a foul by the charging side.
  const charge = createEngine({ mode: "versus" });
  const chargeState = charge.state as VarHarness;
  chargeState.phase = "playing";
  chargeState.matchClock = 5;
  Object.assign(chargeState.players.home, { x: 460, vx: 520 });
  Object.assign(chargeState.players.away, { x: 505, vx: 0 });
  (chargeState as unknown as { separatePlayers(): void }).separatePlayers();
  assert.equal(chargeState.lastFoul.home, 5, "Charging into a standing rival is a foul");
  assert.equal(chargeState.lastFoul.away, -99);
}

function verifyReferencePhysics(): void {
  // Physical leg: at rest it blocks a ball rolling into the shin; a swing drives a ground ball forward.
  const block = createEngine({ mode: "versus" });
  block.state.phase = "playing";
  Object.assign(block.state.players.away, { x: 900 });
  for (let i = 0; i < 30; i += 1) block.state.update(STEP);
  const foot = block.state.players.home;
  Object.assign(block.state.ball, { x: foot.x + 60, y: 490 - block.state.ball.r, vx: -400, vy: 0 });
  for (let i = 0; i < 30; i += 1) block.state.moveBall(STEP);
  assert.ok(block.state.ball.vx > 0, "A resting leg sends a ball rolling into it back");
  const kick = createEngine({ mode: "versus" });
  kick.state.phase = "playing";
  Object.assign(kick.state.players.away, { x: 900 });
  for (let i = 0; i < 30; i += 1) kick.state.update(STEP);
  Object.assign(kick.state.ball, { x: kick.state.players.home.x + 30, y: 490 - kick.state.ball.r, vx: 0, vy: 0 });
  kick.engine.setInput({ kick: true }, "home");
  let fastest = 0;
  for (let i = 0; i < 24; i += 1) { kick.state.update(STEP); fastest = Math.max(fastest, kick.state.ball.vx); }
  assert.ok(fastest > 450, `A swung leg drives a ground ball forward (vx ${fastest.toFixed(0)})`);
  assert.ok(kick.events.some((event) => event.type === "goal") || kick.state.ball.vx !== 0, "The swing actually touched the ball");

  // Ball restitution 0.6 on the turf (reference value).
  const bounce = createEngine();
  bounce.state.phase = "playing";
  Object.assign(bounce.state.ball, { x: 500, y: 490 - bounce.state.ball.r - 1, vx: 0, vy: 500 });
  bounce.state.moveBall(STEP);
  assert.ok(Math.abs(bounce.state.ball.vy / -500 - 0.6) < 0.05, `Floor bounce keeps ~60 % (${(-bounce.state.ball.vy / 500).toFixed(2)})`);

  // Upper-corner ramps deflect a ball flying into the corner back into play.
  const corner = createEngine();
  corner.state.phase = "playing";
  Object.assign(corner.state.ball, { x: 60, y: 160, vx: -400, vy: -400 });
  for (let i = 0; i < 20; i += 1) corner.state.moveBall(STEP);
  assert.ok(corner.state.ball.vx > 0 || corner.state.ball.vy > 0, "The corner ramp turns a ball out of the top corner");

  // Human on the right: the controlled home side starts right, defends the right goal and scores on the left.
  const right = createEngine({ humanOnRight: true });
  assert.ok(right.state.players.home.x > 500 && right.state.players.away.x < 500, "humanOnRight swaps the halves");
  right.state.phase = "playing";
  Object.assign(right.state.ball, { x: 150, y: 450, vx: -600, vy: 0 });
  for (let i = 0; i < 120 && right.state.phase === "playing"; i += 1) right.state.moveBall(STEP);
  assert.equal(right.state.goals.home, 1, "On the right, the human scores in the left goal");
  const versusRight = createEngine({ humanOnRight: true, mode: "versus" });
  assert.ok(versusRight.state.players.home.x < 500, "Two players keep J1 on the left");

  // Upgrades are decisive: 5 levels of Arrancada are ~1.85× the base top speed.
  const top = (speed: number) => {
    const run = createEngine({ shop: { levels: { speed, backtrack: 0, jump: 0, power: 0 } } });
    run.state.phase = "playing";
    run.engine.setInput({ right: true });
    for (let i = 0; i < 60; i += 1) run.state.update(STEP);
    return Math.abs(run.state.players.home.vx);
  };
  assert.ok(top(5) / top(0) > 1.75, `Speed upgrades scale strongly (${(top(5) / top(0)).toFixed(2)}×)`);
}

function verifyKickoffIsNotFree(): void {
  // Regression: from kick-off, simply running straight at the CPU's goal must not score —
  // the CPU used to jump at face-height balls and let them roll underneath.
  for (const [difficulty, allowed] of [[0.55, 2], [0.85, 2]] as const) {
    let goals = 0;
    for (let seed = 1; seed <= 20; seed += 1) {
      const canvas = { width: 1000, height: 560, getContext: () => ({}), getBoundingClientRect: () => ({ width: 1000, height: 560 }) } as unknown as HTMLCanvasElement;
      const engine = new FootballHeadsEngine(canvas, { home: participant, away: participant, controlledSide: "home", arena: "classic", duration: 60, seed: seed * 7919, difficulty, onUpdate: () => {}, onFinish: () => {} });
      liveEngines.push(engine);
      const state = engine as unknown as EngineHarness;
      engine.setInput({ right: true });
      for (let i = 0; i < 120 * 10 && state.goals.home + state.goals.away === 0; i += 1) state.update(STEP);
      goals += state.goals.home;
    }
    assert.ok(goals <= allowed, `Running straight from kick-off scored ${goals}/20 against CPU skill ${difficulty}`);
  }
}

function verifyArenaGeometry(): void {
  for (const layout of ARENA_LAYOUTS) {
    const { state } = createEngine({ arena: layout.id });
    const firstCircle = layout.circles[0];
    const firstPanel = layout.panels[0];
    const obstacle = firstCircle ?? firstPanel;
    if (obstacle) {
      const dome = layout.dome === 0;
      const radius = firstCircle?.r ?? 0;
      Object.assign(state.ball, { x: obstacle.x + (firstCircle ? 0 : (firstPanel?.w ?? 0) / 2), y: obstacle.y + (dome ? radius + state.ball.r - 0.5 : -radius - state.ball.r + 0.5), vx: 0, vy: dome ? -200 : 200 });
      state.moveBall(STEP);
      assert.ok(dome ? state.ball.vy > 0 : state.ball.vy < 0, `${layout.id}: the visible first obstacle reflects the ball`);
    }
    for (const segment of layout.segments) {
      const length = Math.hypot(segment.x2 - segment.x1, segment.y2 - segment.y1);
      const nx = (segment.y2 - segment.y1) / length;
      const ny = -(segment.x2 - segment.x1) / length;
      const body = { x: (segment.x1 + segment.x2) / 2 + nx * 20, y: (segment.y1 + segment.y2) / 2 + ny * 20, vx: -nx * 100, vy: -ny * 100, r: 16 };
      assert.equal(state.circleSegment(body, segment, 0.8), true, "A ramp has capsule geometry along its full length");
      assert.ok(body.vx * nx + body.vy * ny > 0, "A ramp reflects along its actual surface normal");
    }
  }
}

function verifyVariableGoals(): void {
  for (const side of ["home", "away"] as const) {
    const { state } = createEngine();
    collect(state, "biggoal", side);
    state.phase = "playing";
    Object.assign(state.ball, { x: side === "home" ? 850 : 150, y: 345, vx: side === "home" ? 600 : -600, vy: 0 });
    for (let i = 0; i < 60 && state.phase === "playing"; i += 1) state.moveBall(STEP);
    assert.equal(state.goals[side], 1, "The enlarged rival goal admits a ball above the regular crossbar");
  }
  const { state } = createEngine();
  collect(state, "smallgoal");
  state.phase = "playing";
  Object.assign(state.ball, { x: 850, y: 380, vx: 600, vy: 0 });
  for (let i = 0; i < 12; i += 1) state.moveBall(STEP);
  assert.equal(state.goals.home, 0, "The small goal rejects a ball above its physical crossbar");
}

function verifyExtendedGhostAndEvents(): void {
  const solid = createEngine({ arena: "twin" });
  const ghost = createEngine({ arena: "twin", rules: "extended" });
  collect(ghost.state, "ghost");
  for (const state of [solid.state, ghost.state]) Object.assign(state.ball, { x: 395, y: 235 - 22 - state.ball.r + 0.5, vx: 0, vy: 200 });
  solid.state.moveBall(STEP);
  ghost.state.moveBall(STEP);
  assert.ok(solid.state.ball.vy < 0 && ghost.state.ball.vy > 0, "The extended ghost ball traverses upper obstacles");

  const pickup = createEngine();
  collect(pickup.state, "speed", "away");
  assert.deepEqual(pickup.events, [{ type: "pickup", side: "away", id: "speed" }], "Pickup events credit the actual last toucher once");

  // A real, physical kick: the leg swings through a ball resting on the turf just in front of the foot.
  const scored = createEngine({ mode: "versus" });
  scored.state.phase = "playing";
  Object.assign(scored.state.players.home, { x: 760, y: 430 });
  Object.assign(scored.state.players.away, { x: 150, y: 150 });
  for (let i = 0; i < 30; i += 1) scored.state.update(STEP);
  Object.assign(scored.state.ball, { x: scored.state.players.home.x + 30, y: 490 - scored.state.ball.r, vx: 0, vy: 0 });
  scored.engine.setInput({ kick: true }, "home");
  for (let i = 0; i < 240 && scored.state.phase === "playing"; i += 1) scored.state.update(STEP);
  assert.deepEqual(scored.events.filter((event) => event.type === "goal"), [{ type: "goal", side: "home", method: "kick", period: "regular" }], "Goal events use the actual scoring touch and period");

  const idle = createEngine({ mode: "versus" });
  idle.state.phase = "playing";
  for (let i = 0; i < 120; i += 1) idle.state.update(STEP);
  assert.equal(idle.events.some((event) => event.type === "goal" || event.type === "ko" || event.type === "clearance"), false, "Playing time alone never invents an achievement");

  const deterministic = [createEngine({ arena: "pivot", mode: "versus" }), createEngine({ arena: "pivot", mode: "versus" })];
  for (const item of deterministic) {
    item.state.phase = "playing";
    item.engine.setInput({ right: true, kick: true, jump: true });
    for (let i = 0; i < 480; i += 1) item.state.update(STEP);
  }
  assert.deepEqual(deterministic[0]!.state.ball, deterministic[1]!.state.ball, "The same arena, inputs and seed reproduce the same ball state");
}

const browserMocks: Record<string, unknown> = {
  window: { devicePixelRatio: 1 },
  ResizeObserver: class implements ResizeObserver {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  },
  requestAnimationFrame: () => 1,
  cancelAnimationFrame: () => {},
};
const originals = new Map<string, PropertyDescriptor | undefined>();

try {
  for (const [name, value] of Object.entries(browserMocks)) {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  }
  verifyShopContractIntegration();
  verifyPowerInputPipeline();
  verifyBallContainment();
  verifyClassicObjects();
  verifyArenaGeometry();
  verifyVariableGoals();
  verifyExtendedGhostAndEvents();
  verifyFixedStepMatches();
  verifyGoalApproaches();
  verifyPickupRegression();
  verifyEffectExpiry();
  verifyKnockoutPeriods();
  verifySuperShots();
  verifyVersusAndCharge();
  verifyShopItems();
  verifyVar();
  verifyReferencePhysics();
  verifyKickoffIsNotFree();
  console.log(`Football Heads Canvas regression: upgrades and items, ${ARENA_LAYOUTS.length} fixed-step arenas, 18 classic/22 extended objects, optional VAR, reference physics, ball containment, super inputs, match events, knockout and versus controls passed.`);
} finally {
  for (const engine of liveEngines) engine.destroy();
  for (const [name, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
}
