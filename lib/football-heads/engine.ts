import type {
  EffectId,
  HeadClub,
  HeadPlayer,
  MatchInput,
  MatchOptions,
  MatchParticipant,
  MatchSnapshot,
  Side,
  SoundId,
} from "./types";
import { arenaLayout, type ArenaLayout, type ArenaSegment } from "./arenas";
import { effectsForRules, effectDefinition, type EffectDefinition } from "./effects";

const WIDTH = 1000;
const HEIGHT = 560;
const FLOOR = 490;
const CEILING = 100;
// The 67px net depth admits the full diameter of the 58px XL ball.
const GOAL_LINE = 85;
// Proportions measured on the classic reference (800 px wide: head r20, ball r10, goal ~115 px tall), scaled ×1.25.
const GOAL_TOP = 368;
const HEAD_R = 26;
const HEAD_BIG = 39;
const HEAD_SMALL = 14;
const BALL_R = 13;
const BALL_BIG = 23;
const BALL_SMALL = 8;
/** Height of the little shirt/boot under the head, proportional to the head. */
const legOf = (r: number) => r * 0.58;
// Physical leg (reference: a 2r-long paddle hinged under the head, swung by a motor; restitution 1).
const LEG_LENGTH = 1.6;
const LEG_RADIUS = 0.3;
const LEG_REST = 0.35;
const LEG_LIFT = 1.3;
const SWING_TIME = 0.2;
const SWING_RAISE = 0.12;
const BALL_RESTITUTION = 0.6;
// 45° deflectors in the upper corners so the ball never parks up there (reference has the same).
const CORNER_RAMPS: ArenaSegment[] = [
  { x1: 18, y1: CEILING + 120, x2: 138, y2: CEILING, r: 6 },
  { x1: WIDTH - 18, y1: CEILING + 120, x2: WIDTH - 138, y2: CEILING, r: 6 },
];
const STEP = 1 / 120;
const NO_INPUT: MatchInput = { left: false, right: false, jump: false, kick: false, power: false, big: false };
const MAX_VX = 1050;
const MAX_VY = 1150;
const SUPER_NAMES: Record<HeadPlayer["style"], string> = { power: "¡CAÑONAZO!", balanced: "¡BOLA DE FUEGO!", agile: "¡VASELINA ELÉCTRICA!" };
const SUPER_COLORS: Record<HeadPlayer["style"], [string, string]> = { power: ["#ff9b3d", "#ffe08a"], balanced: ["#ff5a3c", "#ffd36b"], agile: ["#7fd8ff", "#f1fbff"] };

type Effect = { id: EffectId; left: number };
type Body = { x: number; y: number; vx: number; vy: number; r: number };
type Footballer = Body & {
  side: Side;
  participant: MatchParticipant;
  facing: number;
  grounded: boolean;
  cooldown: number;
  swing: number;
  effect: Effect | null;
  /** Super-shot meter, 0..1. */
  power: number;
  /** Seconds knocked out by a super shot. */
  stun: number;
};
type SuperShot = { side: Side; style: HeadPlayer["style"]; left: number };
type Panel = { x: number; y: number; w: number; h: number };
type Bumper = { x: number; y: number; r: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number };
type Pickup = { x: number; y: number; age: number; definition: EffectDefinition };

const ready = (image: HTMLImageElement | undefined): image is HTMLImageElement => Boolean(image && image.complete && image.naturalWidth > 0);

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const otherSide = (side: Side): Side => side === "home" ? "away" : "home";
const effectLabel = (effect: Effect | null) => effect ? `${effectDefinition(effect.id).label.replaceAll("¡", "").replaceAll("!", "")} ${Math.ceil(effect.left)}s` : "";

/** Seeded physics and an original Canvas illustration; no external art or runtime dependencies. */
export class FootballHeadsEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly options: MatchOptions;
  private readonly observer: ResizeObserver;
  private readonly players: Record<Side, Footballer>;
  private readonly panels: Panel[] = [];
  private readonly bumpers: Bumper[] = [];
  private readonly segments: ArenaSegment[] = [];
  private readonly layout: ArenaLayout;
  private readonly extended: boolean;
  private readonly effects: EffectDefinition[];
  private ball: Body = { x: 500, y: 260, vx: 0, vy: 0, r: BALL_R };
  private inputs: Record<Side, MatchInput> = { home: { ...NO_INPUT }, away: { ...NO_INPUT } };
  private cpuInput: MatchInput = { ...NO_INPUT };
  private particles: Particle[] = [];
  private pickup: Pickup | null = null;
  private worldEffect: Effect | null = null;
  private goalEffects: Record<Side, Effect | null> = { home: null, away: null };
  /** Shop consumables: "Cabezón instantáneo" charges (key B) and a whole-match small own goal. */
  private bigHeadCharges: Record<Side, number> = { home: 0, away: 0 };
  private bigLatch: Record<Side, boolean> = { home: false, away: false };
  private shopSmallGoal: Record<Side, boolean> = { home: false, away: false };
  private streaker: Body | null = null;
  private lastTouch: Side | null = null;
  private lastMethod: "super" | "header" | "kick" | "other" = "other";
  private phase: MatchSnapshot["phase"] = "countdown";
  private countdown = 3;
  private goalFreeze = 0;
  private remaining: number;
  private goals: Record<Side, number> = { home: 0, away: 0 };
  private announcement = "";
  private announcementLife = 0;
  private nextPickup = 5;
  private cpuReaction = 0;
  private randomState: number;
  private paused = false;
  private destroyed = false;
  private finished = false;
  private raf = 0;
  private lastTime = 0;
  private accumulator = 0;
  private sinceUpdate = 0;
  private shake = 0;
  private visualTime = 0;
  private ballAngle = 0;
  private period: "regular" | "extra" | "golden" = "regular";
  private finishAfterGoal = false;
  /** VAR: seconds left in which the next goal is reviewed; the review in progress; recent fouls by side. */
  private varWindow = 0;
  private varReview: { side: Side; method: "super" | "header" | "kick" | "own" | "other"; timer: number; valid: boolean; foulBy: Side | null } | null = null;
  private matchClock = 0;
  private lastFoul: Record<Side, number> = { home: -99, away: -99 };
  private ballTrail: { x: number; y: number }[] = [];
  private trailTimer = 0;
  private superShot: SuperShot | null = null;
  private netRipple = { left: 0, right: 0 };
  private postCooldown = 0;
  private bounceCooldown = 0;
  private lastBeep = 0;
  private readonly versus: boolean;
  private readonly leftSide: Side = "home";
  private swingHit: Record<Side, boolean> = { home: false, away: false };
  private readonly skill: number;

  constructor(canvas: HTMLCanvasElement, options: MatchOptions) {
    this.canvas = canvas;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Este navegador no admite Canvas 2D.");
    this.ctx = context;
    this.options = options;
    this.layout = arenaLayout(options.arena);
    this.extended = options.rules === "extended";
    this.effects = effectsForRules(options.rules);
    this.remaining = Math.max(1, options.duration || 60);
    this.randomState = options.seed >>> 0;
    this.versus = options.mode === "versus";
    // Like the reference, the human can play on the right against the CPU on the left.
    this.leftSide = options.humanOnRight && options.mode !== "versus" ? otherSide(options.controlledSide) : "home";
    this.skill = clamp(options.difficulty ?? 0.55, 0, 1);
    for (const side of ["home", "away"] as const) {
      this.bigHeadCharges[side] = Math.max(0, Math.floor(options[side].items?.bigHead ?? 0));
      this.shopSmallGoal[side] = Boolean(options[side].items?.smallGoal);
    }
    this.players = {
      home: this.createPlayer("home", options.home),
      away: this.createPlayer("away", options.away),
    };
    this.createArena();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
    this.resetPositions();
    this.notify();
    this.raf = requestAnimationFrame(this.frame);
  }

  /** Without a side, the input goes to the controlled (human) side. */
  setInput(input: Partial<MatchInput>, side: Side = this.options.controlledSide): void {
    this.inputs[side] = { ...this.inputs[side], ...input };
    // Releases can happen between simulation steps or while a goal stops play.
    if (input.big === false) this.bigLatch[side] = false;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.inputs = { home: { ...NO_INPUT }, away: { ...NO_INPUT } };
    this.bigLatch = { home: false, away: false };
    this.accumulator = 0;
    this.notify();
  }

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
  }

  private random(): number {
    this.randomState += 0x6d2b79f5;
    let value = this.randomState;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }

  private createPlayer(side: Side, participant: MatchParticipant): Footballer {
    return { side, participant, x: this.isLeft(side) ? 270 : 730, y: 430, vx: 0, vy: 0, r: HEAD_R, facing: this.isLeft(side) ? 1 : -1, grounded: true, cooldown: 0, swing: 0, effect: null, power: 0, stun: 0 };
  }

  private sound(id: SoundId): void {
    this.options.onSound?.(id);
  }

  /** Which side plays on the left half (defends the left goal, attacks right). */
  private isLeft(side: Side): boolean {
    return side === this.leftSide;
  }

  private isHuman(side: Side): boolean {
    return this.versus || side === this.options.controlledSide;
  }

  private createArena(): void {
    this.panels.push(...this.layout.panels.map((panel) => ({ ...panel })));
    this.bumpers.push(...this.layout.circles.map((bumper) => ({ ...bumper })));
    this.segments.push(...this.layout.segments.map((segment) => ({ ...segment })), ...CORNER_RAMPS.map((segment) => ({ ...segment })));
  }

  private resize(): void {
    const bounds = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const width = Math.max(1, Math.round(bounds.width * dpr));
    const height = Math.max(1, Math.round(bounds.height * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  private frame = (timestamp: number): void => {
    if (this.destroyed) return;
    const elapsed = this.lastTime ? Math.min((timestamp - this.lastTime) / 1000, 0.1) : 0;
    this.lastTime = timestamp;
    if (!this.paused && !this.finished) {
      // Brief slow motion right after a goal; the simulation itself keeps a fixed step.
      this.accumulator += elapsed * (this.phase === "goal" && this.goalFreeze > 1.2 ? 0.3 : 1);
      while (this.accumulator >= STEP) {
        this.update(STEP);
        this.accumulator -= STEP;
      }
    }
    this.render();
    this.raf = requestAnimationFrame(this.frame);
  };

  private update(dt: number): void {
    this.visualTime += dt;
    this.shake = Math.max(0, this.shake - dt * 15);
    this.announcementLife = Math.max(0, this.announcementLife - dt);
    this.updateParticles(dt);
    this.netRipple.left = Math.max(0, this.netRipple.left - dt * 1.4);
    this.netRipple.right = Math.max(0, this.netRipple.right - dt * 1.4);
    this.postCooldown = Math.max(0, this.postCooldown - dt);
    this.bounceCooldown = Math.max(0, this.bounceCooldown - dt);
    if (this.phase === "countdown") {
      this.countdown -= dt;
      const beep = Math.ceil(this.countdown);
      if (beep !== this.lastBeep && beep > 0) { this.lastBeep = beep; this.sound("beep"); }
      if (this.countdown <= 0) {
        this.phase = "playing";
        this.lastBeep = 0;
        this.sound("whistle");
        this.announcement = "¡A JUGAR!";
        this.announcementLife = 0.8;
        this.ball.vx = (this.random() > 0.5 ? 1 : -1) * 100;
      }
    } else if (this.phase === "var") {
      this.updateVar(dt);
    } else if (this.phase === "goal") {
      this.goalFreeze -= dt;
      if (this.goalFreeze <= 0) {
        if (this.finishAfterGoal) { this.finish(); return; }
        this.resetPositions(true);
        this.phase = "playing";
      }
    } else if (this.phase === "playing") {
      this.matchClock += dt;
      this.varWindow = Math.max(0, this.varWindow - dt);
      if (this.period !== "golden") this.remaining = Math.max(0, this.remaining - dt);
      if (this.remaining <= 0 && this.period !== "golden") {
        this.endPeriod();
        return;
      }
      this.updateEffects(dt);
      if (!this.versus) this.updateCpu(dt);
      for (const side of ["home", "away"] as const) {
        const player = this.players[side];
        if (this.extended) player.power = Math.min(1, player.power + dt * 0.022);
        this.movePlayer(player, this.isHuman(side) ? this.inputs[side] : this.cpuInput, dt);
      }
      this.separatePlayers();
      if (this.streaker) {
        this.streaker.x += this.streaker.vx * dt;
        if (this.streaker.x < 100 || this.streaker.x > 900) {
          this.streaker.x = clamp(this.streaker.x, 100, 900);
          this.streaker.vx *= -1;
        }
      }
      this.moveBall(dt);
      this.updatePickups(dt);
    }
    this.sinceUpdate += dt;
    if (this.sinceUpdate >= 0.1) {
      this.sinceUpdate = 0;
      this.notify();
    }
  }

  private resetPositions(preservePickup = false): void {
    for (const side of ["home", "away"] as const) {
      const player = this.players[side];
      Object.assign(player, { x: this.isLeft(side) ? 270 : 730, y: FLOOR - 60, vx: 0, vy: 0, r: HEAD_R, grounded: true, cooldown: 0, swing: 0, effect: null, stun: 0, facing: this.isLeft(side) ? 1 : -1 });
    }
    this.ball = { x: 500, y: 305, vx: 0, vy: -80, r: BALL_R };
    this.worldEffect = null;
    this.goalEffects = { home: null, away: null };
    this.streaker = null;
    this.superShot = null;
    // Keep disc spawn progress across goals, even in a run of quick scores.
    if (!preservePickup) {
      this.pickup = null;
      this.nextPickup = 5;
    }
    this.lastTouch = null;
    this.lastMethod = "other";
    this.ballTrail = [];
    this.cpuReaction = 0;
    this.cpuInput = { ...NO_INPUT };
  }

  private updateEffects(dt: number): void {
    for (const player of Object.values(this.players)) {
      if (player.effect) {
        player.effect.left -= dt;
        if (player.effect.left <= 0) player.effect = null;
      }
      player.r = player.effect?.id === "grow" ? HEAD_BIG : player.effect?.id === "shrink" ? HEAD_SMALL : HEAD_R;
      // Changing head size also changes its resting height; never leave it embedded in the turf.
      if (player.y > FLOOR - player.r - legOf(player.r)) {
        player.y = FLOOR - player.r - legOf(player.r);
        player.vy = Math.min(0, player.vy);
        player.grounded = true;
      }
    }
    for (const side of ["home", "away"] as const) {
      const effect = this.goalEffects[side];
      if (effect) {
        effect.left -= dt;
        if (effect.left <= 0) this.goalEffects[side] = null;
      }
    }
    if (this.worldEffect) {
      this.worldEffect.left -= dt;
      if (this.worldEffect.left <= 0) {
        if (this.worldEffect.id === "bomb") this.explodeBomb();
        this.worldEffect = null;
        this.streaker = null;
      }
    }
    this.ball.r = this.worldEffect?.id === "bigball" ? BALL_BIG : this.worldEffect?.id === "smallball" ? BALL_SMALL : BALL_R;
    this.ball.y = clamp(this.ball.y, CEILING + this.ball.r, FLOOR - this.ball.r);
  }

  private goalTop(side: Side): number {
    const base = this.shopSmallGoal[side] ? 398 : GOAL_TOP;
    return this.goalEffects[side]?.id === "biggoal" ? base - 45 : this.goalEffects[side]?.id === "smallgoal" ? Math.max(base, 408) : base;
  }

  private explodeBomb(): void {
    this.superShot = null;
    for (const player of Object.values(this.players)) {
      const dx = player.x - this.ball.x;
      const dy = player.y - this.ball.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 205) continue;
      player.stun = 1.1;
      player.vx = (Math.sign(dx) || (this.isLeft(player.side) ? -1 : 1)) * (420 - distance);
      player.vy = -340;
      player.grounded = false;
      this.options.onEvent?.({ type: "ko", side: player.side });
    }
    this.ball.vx = (this.random() > 0.5 ? 1 : -1) * 280;
    this.ball.vy = -560;
    this.lastTouch = null;
    this.lastMethod = "other";
    this.shake = 9;
    this.burst(this.ball.x, this.ball.y, "#ffb54d", 35, 420);
    this.announcement = "¡BOOM!";
    this.announcementLife = 1;
    this.sound("stun");
  }

  private updateCpu(dt: number): void {
    this.cpuReaction -= dt;
    if (this.cpuReaction > 0) return;
    const skill = this.skill;
    // Skill shortens reactions, sharpens the prediction and makes kicks and jumps more reliable.
    this.cpuReaction = 0.21 - skill * 0.13 + this.random() * (0.1 - skill * 0.04);
    const cpu = this.players[otherSide(this.options.controlledSide)];
    const direction = this.isLeft(cpu.side) ? 1 : -1;
    const ownGoal = this.isLeft(cpu.side) ? 105 : 895;
    const ball = this.ball;
    const threatening = (ball.vx * direction < -70 && (ball.x - 500) * direction < 180) || Math.abs(ball.x - ownGoal) < 230 || (this.superShot !== null && this.superShot.side !== cpu.side);
    const lead = (threatening ? 0.19 : 0.12) * (0.55 + skill * 0.6);
    const prediction = clamp(ball.x + ball.vx * lead + (this.random() - 0.5) * (1 - skill) * cpu.r * 1.4, 105, 895);
    const r = cpu.r;
    const ballHigh = ball.y < cpu.y - r * 4;
    let target = prediction - direction * (ballHigh ? 12 : r + ball.r + 6);
    if (!threatening && (ball.x - cpu.x) * direction < -80) target = prediction;
    if (ballHigh && !threatening) target = prediction - direction * 70;
    target = clamp(target, 110, 890);
    const delta = target - cpu.x;
    // Positive when the ball is in front of the CPU (towards the goal it attacks).
    const ahead = (ball.x - cpu.x) * direction;
    // Jump only to head a ball that is clearly above the head and within the jump's reach.
    // A low ball (at face height or below) is blocked from the ground: jumping lets it pass underneath.
    const aboveHead = ball.y < cpu.y - r * 0.9 && ball.y > cpu.y - r - 100;
    const headerRange = Math.abs(ball.x - cpu.x) < r * 2.2 + Math.abs(ball.vx) * 0.12;
    const reliable = this.random() < 0.5 + skill * 0.5;
    const inReach = ahead > -r * 0.3 && ahead < r * 2.6 && ball.y > cpu.y - r * 0.4;
    const facingGoal = ahead > -10;
    this.cpuInput = {
      left: delta < -12,
      right: delta > 12,
      jump: reliable && cpu.grounded && aboveHead && headerRange && ball.vy > -260,
      kick: reliable && inReach,
      power: this.extended && cpu.power >= 1 && inReach && facingGoal && this.random() < 0.25 + skill * 0.6,
    };
  }

  private movePlayer(player: Footballer, input: MatchInput, dt: number): void {
    const bigPressed = Boolean(input.big) && !this.bigLatch[player.side];
    // Record blocked presses as well, so holding B through ice cannot spend on thaw.
    this.bigLatch[player.side] = Boolean(input.big);
    player.cooldown = Math.max(0, player.cooldown - dt);
    player.swing = Math.max(0, player.swing - dt);
    player.stun = Math.max(0, player.stun - dt);
    const effect = player.effect?.id;
    const iced = effect === "freeze" || effect === "iceself";
    if (iced) { player.vx = 0; player.vy = 0; player.swing = 0; return; }
    const frozen = player.stun > 0;
    const noKick = effect === "broken" || effect === "legbreak";
    const levels = player.participant.levels;
    const agile = player.participant.player.style === "agile";
    const move = frozen ? 0 : Number(input.right) - Number(input.left);
    // Shop: "Arrancada" (speed) pushes towards the rival goal, "Repliegue" (backtrack) towards your own.
    const attacking = move * (this.isLeft(player.side) ? 1 : -1) > 0;
    const runLevel = attacking ? levels.speed : levels.backtrack ?? 0;
    // Upgrades matter a lot, as in the reference: each level adds ~17 % of the base speed.
    const speed = (200 + runLevel * 34 + (agile ? 18 : 0)) * (effect === "speed" ? 1.55 : effect === "slow" ? 0.52 : 1);
    const acceleration = player.grounded ? 2400 : 1650;
    const desired = move * speed;
    player.vx += clamp(desired - player.vx, -acceleration * dt, acceleration * dt);
    if (move) player.facing = move;
    else if (Math.abs(this.ball.x - player.x) < 150) player.facing = this.ball.x >= player.x ? 1 : -1;
    if (input.jump && player.grounded && !frozen) {
      player.vy = -(500 + levels.jump * 45 + (agile ? 25 : 0)) * (effect === "jump" ? 1.35 : effect === "lowjump" ? 0.52 : 1);
      player.grounded = false;
      this.burst(player.x, FLOOR - 4, "#b4fbd0", 5, 95);
    }
    if (this.extended && input.power && player.power >= 1 && !frozen && !noKick) this.trySuper(player);
    // One charge per key press, not per frame held.
    if (bigPressed && this.bigHeadCharges[player.side] > 0 && !frozen) {
      this.bigHeadCharges[player.side] -= 1;
      player.effect = { id: "grow", left: 6 };
      this.announcement = "¡CABEZÓN!";
      this.announcementLife = 1.1;
      this.burst(player.x, player.y, "#c5f477", 20, 220);
      this.sound("pickup");
      this.options.onEvent?.({ type: "item", side: player.side, id: "bigHead" });
    }
    const gravity = this.worldEffect?.id === "gravity" ? 780 : 1680;
    player.vy += gravity * dt;
    player.x = clamp(player.x + player.vx * dt, 83 + player.r, WIDTH - 83 - player.r);
    player.y += player.vy * dt;
    player.grounded = false;
    const ground = FLOOR - player.r - legOf(player.r);
    if (player.y >= ground) {
      player.y = ground;
      player.vy = 0;
      player.grounded = true;
    }
    if (player.y - player.r < CEILING) {
      player.y = CEILING + player.r;
      player.vy = Math.max(0, player.vy) * 0.3;
    }
    for (const panel of this.panels) {
      if (this.circlePanel(player, panel, 0)) player.grounded = player.vy === 0 && player.y < panel.y;
    }
    for (const bumper of this.bumpers) this.circleBumper(player, bumper, 0.25);
    for (const segment of this.segments) {
      if (this.circleSegment(player, segment, 0)) player.grounded = player.vy >= -0.01 && player.y < Math.max(segment.y1, segment.y2);
    }
    // The kick only starts the leg swing; the ball is struck physically by the leg in moveBall.
    if (input.kick && player.cooldown <= 0 && !frozen && !noKick) {
      player.swing = SWING_TIME;
      player.cooldown = 0.32;
      this.swingHit[player.side] = false;
    }
  }

  private separatePlayers(): void {
    const a = this.players.home;
    const b = this.players.away;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distance = Math.hypot(dx, dy);
    const min = a.r + b.r + 3;
    if (distance >= min) return;
    const nx = distance > 0.001 ? dx / distance : 1;
    const ny = distance > 0.001 ? dy / distance : 0;
    const overlap = (min - distance) * 0.5;
    a.x = clamp(a.x - nx * overlap, 83 + a.r, WIDTH - 83 - a.r);
    b.x = clamp(b.x + nx * overlap, 83 + b.r, WIDTH - 83 - b.r);
    if (!a.grounded) a.y -= ny * overlap;
    if (!b.grounded) b.y += ny * overlap;
    const approaching = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    // Foul for the VAR: a hard charge into the rival, or landing on their head from above.
    const aCharge = a.vx * nx + a.vy * ny;
    const bCharge = -(b.vx * nx + b.vy * ny);
    if (approaching < -260) this.lastFoul[aCharge >= bCharge ? "home" : "away"] = this.matchClock;
    if (!a.grounded && a.vy > 220 && a.y < b.y - 25) this.lastFoul.home = this.matchClock;
    if (!b.grounded && b.vy > 220 && b.y < a.y - 25) this.lastFoul.away = this.matchClock;
    if (approaching < 0) {
      a.vx += approaching * nx * 0.5;
      b.vx -= approaching * nx * 0.5;
      if (!a.grounded) a.vy += approaching * ny * 0.3;
      if (!b.grounded) b.vy -= approaching * ny * 0.3;
    }
  }

  /** Leg as a hinged paddle: pivot under the head, current angle and angular velocity (canvas radians). */
  private leg(player: Footballer): { ax: number; ay: number; angle: number; omega: number; length: number; radius: number; raising: boolean } {
    const r = player.r;
    const rest = Math.PI / 2 - player.facing * LEG_REST;
    const elapsed = SWING_TIME - player.swing;
    const raising = player.swing > 0 && elapsed < SWING_RAISE;
    const lift = player.swing <= 0 ? 0 : raising ? elapsed / SWING_RAISE : player.swing / (SWING_TIME - SWING_RAISE);
    return {
      ax: player.x + player.facing * r * 0.15,
      ay: player.y + r * 0.55,
      angle: rest - player.facing * LEG_LIFT * lift,
      omega: raising ? -player.facing * LEG_LIFT / SWING_RAISE : 0,
      length: r * LEG_LENGTH,
      radius: r * LEG_RADIUS,
      raising,
    };
  }

  /** Ball against a leg: a moving capsule with restitution 1. A raising leg is a kick. */
  private collideLeg(player: Footballer): void {
    // A super shot owns this swing; the leg must not overwrite its trajectory.
    if (this.superShot?.side === player.side && player.cooldown > 0) return;
    const ball = this.ball;
    const leg = this.leg(player);
    const tx = leg.ax + Math.cos(leg.angle) * leg.length;
    const ty = leg.ay + Math.sin(leg.angle) * leg.length;
    const sx = tx - leg.ax; const sy = ty - leg.ay;
    const t = clamp(((ball.x - leg.ax) * sx + (ball.y - leg.ay) * sy) / (sx * sx + sy * sy), 0, 1);
    const cx = leg.ax + sx * t; const cy = leg.ay + sy * t;
    const dx = ball.x - cx; const dy = ball.y - cy;
    const distance = Math.hypot(dx, dy);
    const minimum = ball.r + leg.radius;
    if (distance >= minimum) return;
    const nx = distance > 0.001 ? dx / distance : player.facing;
    const ny = distance > 0.001 ? dy / distance : -0.3;
    ball.x = cx + nx * (minimum + 0.1);
    ball.y = cy + ny * (minimum + 0.1);
    // Surface velocity of the contact point: rotation about the hinge plus the head's own motion.
    const style = player.participant.player.style;
    const strength = 1.2 + player.participant.levels.power * 0.07 + (style === "power" ? 0.1 : 0);
    const omega = leg.omega * strength;
    const vx = -omega * (cy - leg.ay) + player.vx;
    const vy = omega * (cx - leg.ax) + player.vy;
    const relative = (ball.vx - vx) * nx + (ball.vy - vy) * ny;
    if (relative >= 0) return;
    ball.vx -= 2 * relative * nx;
    ball.vy -= 2 * relative * ny;
    const kicked = leg.raising && !this.swingHit[player.side] && -relative > 150;
    if (kicked) {
      this.swingHit[player.side] = true;
      this.recordTouch(player, "kick");
      if (this.extended) player.power = Math.min(1, player.power + 0.09);
      this.superShot = null;
      this.sound("kick");
      this.shake = Math.max(this.shake, 2.5);
      this.burst(ball.x, ball.y, "#fff0ae", 9, 180);
    } else if (-relative > 60) {
      this.recordTouch(player, "other");
      this.superShot = null;
    }
  }

  /** A charged, style-specific shot. Needs the ball within a generous reach of the head. */
  private trySuper(player: Footballer): void {
    if (!this.extended) return;
    const ball = this.ball;
    const dx = ball.x - player.x;
    const dy = ball.y - player.y;
    const direction = this.isLeft(player.side) ? 1 : -1;
    if (Math.hypot(dx, dy) > player.r + ball.r + 70 || dx * direction < -45) return;
    const style = player.participant.player.style;
    // Always aimed at the rival goal, whichever way the head was facing.
    player.facing = direction;
    player.power = 0;
    player.swing = 0.2;
    player.cooldown = 0.45;
    if (style === "power") { ball.vx = direction * MAX_VX; ball.vy = ball.y < player.y - 20 ? 60 : -70; }
    else if (style === "agile") { ball.vx = direction * 760; ball.vy = -760; }
    else { ball.vx = direction * 960; ball.vy = -120; }
    this.superShot = { side: player.side, style, left: style === "agile" ? 1.3 : 0.9 };
    this.recordTouch(player, "super");
    this.announcement = SUPER_NAMES[style];
    this.announcementLife = 1.2;
    this.shake = Math.max(this.shake, 6);
    this.burst(ball.x, ball.y, SUPER_COLORS[style][0], 26, 260);
    this.sound("super");
  }

  private moveBall(dt: number): void {
    const ball = this.ball;
    const bouncy = this.worldEffect?.id === "bounce";
    const restitution = this.worldEffect?.id === "deadball" ? 0.08 : bouncy ? 1.05 : BALL_RESTITUTION;
    const shot = this.superShot;
    if (shot) {
      shot.left -= dt;
      if (shot.left <= 0) this.superShot = null;
      else if (this.random() < 0.6) this.particles.push({ x: ball.x, y: ball.y, vx: -ball.vx * 0.08 + (this.random() - 0.5) * 60, vy: (this.random() - 0.5) * 60, life: 0.35, max: 0.35, color: SUPER_COLORS[shot.style][this.random() < 0.5 ? 0 : 1], size: 3 + this.random() * 5 });
    }
    // Super shots bend gravity: a straight cannon, a flat fireball or a steep dipping lob.
    const gravityScale = !this.superShot ? 1 : this.superShot.style === "power" ? 0 : this.superShot.style === "balanced" ? 0.3 : 1.45;
    ball.vy += (this.worldEffect?.id === "gravity" ? 520 : 1250) * gravityScale * dt;
    if (!this.superShot) ball.vx *= Math.pow(this.worldEffect?.id === "deadball" ? 0.97 : 0.995, dt * 60);
    ball.vx = clamp(ball.vx, -MAX_VX, MAX_VX);
    ball.vy = clamp(ball.vy, -MAX_VY, MAX_VY);
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    this.ballAngle += ball.vx * dt / ball.r;
    if (ball.y + ball.r > FLOOR) {
      ball.y = FLOOR - ball.r;
      if (ball.vy > 330 && this.bounceCooldown <= 0) { this.bounceCooldown = 0.12; this.sound("bounce"); }
      ball.vy = -Math.abs(ball.vy) * restitution;
      ball.vx *= 0.985;
      if (Math.abs(ball.vy) < 38) ball.vy = 0;
    }
    if (ball.y - ball.r < CEILING) {
      ball.y = CEILING + ball.r;
      ball.vy = Math.abs(ball.vy) * 0.88;
    }
    for (const side of ["home", "away"] as const) this.collideHead(this.players[side]);
    for (const side of ["home", "away"] as const) this.collideLeg(this.players[side]);
    if (this.streaker) this.collideVisitor(this.streaker);
    // Solid crossbars and their round end posts define an actual goal mouth.
    const speed = Math.hypot(ball.vx, ball.vy);
    let woodwork = false;
    for (const side of ["home", "away"] as const) {
      const top = this.goalTop(side);
      const x = this.isLeft(side) ? 18 : WIDTH - GOAL_LINE;
      const end = this.isLeft(side) ? GOAL_LINE : WIDTH - GOAL_LINE;
      woodwork = this.circlePanel(ball, { x, y: top - 7, w: GOAL_LINE - 18, h: 8 }, restitution) || woodwork;
      woodwork = this.circleBumper(ball, { x: end, y: top - 3, r: 5 }, restitution) || woodwork;
    }
    if (woodwork && speed > 360 && this.postCooldown <= 0) {
      this.postCooldown = 0.6;
      this.superShot = null;
      this.shake = Math.max(this.shake, 3.5);
      this.burst(ball.x, ball.y, "#ffffff", 8, 160);
      this.sound("post");
      this.options.onEvent?.({ type: "post" });
    }
    if (this.worldEffect?.id !== "ghost") {
      for (const panel of this.panels) if (this.circlePanel(ball, panel, restitution)) this.superShot = null;
      for (const segment of this.segments) if (this.circleSegment(ball, segment, restitution)) this.superShot = null;
      for (const bumper of this.bumpers) {
        if (this.circleBumper(ball, bumper, this.worldEffect?.id === "deadball" ? restitution : 1.08)) {
          this.superShot = null;
          this.burst(ball.x, ball.y, "#9cf7f5", 4, 100);
          this.shake = Math.max(this.shake, 1.5);
          if (this.bounceCooldown <= 0) { this.bounceCooldown = 0.12; this.sound("bounce"); }
        }
      }
    }
    // Contact correction may move the ball after the first floor/ceiling solve.
    ball.y = clamp(ball.y, CEILING + ball.r, FLOOR - ball.r);
    ball.vx = clamp(ball.vx, -MAX_VX, MAX_VX);
    ball.vy = clamp(ball.vy, -MAX_VY, MAX_VY);
    // A goal counts only after the whole ball crosses the line, entirely under the bar.
    if (ball.y + ball.r <= FLOOR + 0.1) {
      const left = this.leftSide;
      if (ball.x + ball.r < GOAL_LINE && ball.y - ball.r >= this.goalTop(left)) { this.score(otherSide(left)); return; }
      if (ball.x - ball.r > WIDTH - GOAL_LINE && ball.y - ball.r >= this.goalTop(otherSide(left))) { this.score(left); return; }
    }
    if (ball.x - ball.r < 18) {
      ball.x = 18 + ball.r;
      ball.vx = Math.abs(ball.vx) * 0.88;
    }
    if (ball.x + ball.r > WIDTH - 18) {
      ball.x = WIDTH - 18 - ball.r;
      ball.vx = -Math.abs(ball.vx) * 0.88;
    }
    this.trailTimer += dt;
    if (this.trailTimer > 0.035) {
      this.trailTimer = 0;
      this.ballTrail.unshift({ x: ball.x, y: ball.y });
      if (this.ballTrail.length > 7) this.ballTrail.pop();
    }
  }

  private collideHead(player: Footballer): void {
    const ball = this.ball;
    const dx = ball.x - player.x;
    const dy = ball.y - player.y;
    const distance = Math.hypot(dx, dy);
    const minimum = player.r + ball.r;
    if (distance >= minimum) return;
    let nx = distance > 0.001 ? dx / distance : player.facing;
    let ny = distance > 0.001 ? dy / distance : 0;
    // At the turf/ceiling, choose the feasible side of the head rather than
    // correcting below the floor and trapping the ball there every step.
    const projectedY = player.y + ny * (minimum + 0.2);
    if (projectedY > FLOOR - ball.r || projectedY < CEILING + ball.r) {
      const feasibleY = clamp(projectedY, CEILING + ball.r, FLOOR - ball.r);
      ny = clamp((feasibleY - player.y) / (minimum + 0.2), -1, 1);
      nx = (Math.sign(dx) || player.facing) * Math.sqrt(Math.max(0, 1 - ny * ny));
    }
    ball.x = player.x + nx * (minimum + 0.2);
    ball.y = player.y + ny * (minimum + 0.2);
    const shot = this.superShot;
    if (shot && shot.side !== player.side) {
      // A super shot flattens whoever stands in its way; the ball keeps part of its pace.
      const direction = Math.sign(ball.vx) || (this.isLeft(shot.side) ? 1 : -1);
      player.stun = 1.1;
      player.vx = direction * 380;
      player.vy = -260;
      player.grounded = false;
      ball.vx *= 0.55;
      ball.vy = -Math.abs(ball.vy) * 0.4 - 120;
      this.superShot = null;
      this.announcement = "¡K.O.!";
      this.announcementLife = 1;
      this.shake = Math.max(this.shake, 7);
      this.burst(player.x, player.y - player.r, "#ffe08a", 18, 220);
      this.sound("stun");
      this.options.onEvent?.({ type: "ko", side: player.side });
      this.recordTouch(player, "other");
      return;
    }
    const relative = (ball.vx - player.vx) * nx + (ball.vy - player.vy) * ny;
    if (relative < 0) {
      ball.vx -= relative * nx * 1.6;
      ball.vy -= relative * ny * 1.6;
      ball.vx += player.vx * 0.18;
      // A rising jump adds a little extra snap to headers.
      if (ny < -0.45) ball.vy -= 55 + Math.max(0, -player.vy) * 0.08;
      if (Math.abs(relative) > 150) {
        this.burst(ball.x, ball.y, "#ffffff", 3, 65);
        this.sound("header");
        if (this.extended) player.power = Math.min(1, player.power + 0.06);
      }
      this.superShot = null;
    }
    this.recordTouch(player, ny < -0.45 ? "header" : "other");
  }

  private recordTouch(player: Footballer, method: "kick" | "header" | "super" | "other"): void {
    const direction = this.isLeft(player.side) ? 1 : -1;
    if ((this.isLeft(player.side) ? this.ball.x < 210 : this.ball.x > 790) && this.ball.vx * direction < -100 && (method === "kick" ? player.facing === direction : this.ball.x * direction > player.x * direction)) {
      this.options.onEvent?.({ type: "clearance", side: player.side });
    }
    this.lastTouch = player.side;
    this.lastMethod = method;
  }

  private collideVisitor(visitor: Body): void {
    const dx = this.ball.x - visitor.x;
    const dy = this.ball.y - visitor.y;
    const distance = Math.hypot(dx, dy);
    const minimum = this.ball.r + visitor.r;
    if (distance >= minimum) return;
    const nx = distance > 0.001 ? dx / distance : Math.sign(visitor.vx);
    const ny = distance > 0.001 ? dy / distance : 0;
    this.ball.x = visitor.x + nx * (minimum + 0.2);
    this.ball.y = visitor.y + ny * (minimum + 0.2);
    const relative = (this.ball.vx - visitor.vx) * nx + this.ball.vy * ny;
    if (relative < 0) {
      this.ball.vx -= relative * nx * 1.6;
      this.ball.vy -= relative * ny * 1.6;
    }
    this.superShot = null;
    // It is a neutral obstacle: it cannot own a pickup or score credit.
    this.lastMethod = "other";
  }

  private circlePanel(body: Body, box: Panel, restitution: number): boolean {
    const closestX = clamp(body.x, box.x, box.x + box.w);
    const closestY = clamp(body.y, box.y, box.y + box.h);
    const dx = body.x - closestX;
    const dy = body.y - closestY;
    const distance = Math.hypot(dx, dy);
    if (distance >= body.r) return false;
    let nx: number;
    let ny: number;
    let penetration = body.r - distance;
    if (distance > 0.001) {
      nx = dx / distance;
      ny = dy / distance;
    } else {
      const distances = [Math.abs(body.x - box.x), Math.abs(body.x - box.x - box.w), Math.abs(body.y - box.y), Math.abs(body.y - box.y - box.h)];
      const edge = distances.indexOf(Math.min(...distances));
      nx = edge === 0 ? -1 : edge === 1 ? 1 : 0;
      ny = edge === 2 ? -1 : edge === 3 ? 1 : 0;
      penetration += distances[edge];
    }
    body.x += nx * (penetration + 0.05);
    body.y += ny * (penetration + 0.05);
    const approach = body.vx * nx + body.vy * ny;
    if (approach < 0) {
      body.vx -= (1 + restitution) * approach * nx;
      body.vy -= (1 + restitution) * approach * ny;
    }
    return true;
  }

  private circleBumper(body: Body, bumper: Bumper, restitution: number): boolean {
    const dx = body.x - bumper.x;
    const dy = body.y - bumper.y;
    const distance = Math.hypot(dx, dy);
    const minimum = body.r + bumper.r;
    if (distance >= minimum) return false;
    const nx = distance > 0.001 ? dx / distance : 0;
    const ny = distance > 0.001 ? dy / distance : 1;
    body.x = bumper.x + nx * (minimum + 0.1);
    body.y = bumper.y + ny * (minimum + 0.1);
    const approach = body.vx * nx + body.vy * ny;
    if (approach < 0) {
      body.vx -= (1 + restitution) * approach * nx;
      body.vy -= (1 + restitution) * approach * ny;
    }
    return true;
  }

  private circleSegment(body: Body, segment: ArenaSegment, restitution: number): boolean {
    const dx = segment.x2 - segment.x1;
    const dy = segment.y2 - segment.y1;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared ? clamp(((body.x - segment.x1) * dx + (body.y - segment.y1) * dy) / lengthSquared, 0, 1) : 0;
    return this.circleBumper(body, { x: segment.x1 + dx * t, y: segment.y1 + dy * t, r: segment.r }, restitution);
  }

  private updatePickups(dt: number): void {
    if (this.period === "golden") return;
    if (!this.pickup) {
      this.nextPickup -= dt;
      if (this.nextPickup <= 0) {
        this.pickup = { x: 230 + this.random() * 540, y: 225 + this.random() * 100, age: 0, definition: this.effects[Math.floor(this.random() * this.effects.length)] };
      }
      return;
    }
    this.pickup.age += dt;
    const pickup = this.pickup;
    if (this.lastTouch && Math.hypot(this.ball.x - pickup.x, this.ball.y - pickup.y) < this.ball.r + 25) {
      const definition = pickup.definition;
      const collector = this.lastTouch;
      const target = definition.group === "opponent" ? otherSide(collector) : collector;
      // The last player to touch the ball owns its pickup; players cannot collect discs directly.
      if (definition.id === "charge") { if (this.extended) this.players[collector].power = 1; }
      else if (definition.id === "var") this.varWindow = 25;
      else if (definition.id === "biggoal" || definition.id === "smallgoal") this.goalEffects[target] = { id: definition.id, left: 8 };
      else if (definition.group === "world") {
        this.worldEffect = { id: definition.id, left: 8 };
        this.streaker = definition.id === "streaker" ? { x: this.random() > 0.5 ? 120 : 880, y: FLOOR - 52, vx: 170, vy: 0, r: 30 } : null;
        if (this.streaker && this.streaker.x > 500) this.streaker.vx = -170;
      }
      else this.players[target].effect = { id: definition.id, left: definition.id === "freeze" || definition.id === "iceself" ? 3.5 : 8 };
      this.options.onEvent?.({ type: "pickup", side: collector, id: definition.id });
      this.announcement = definition.label;
      this.announcementLife = 1.7;
      this.burst(pickup.x, pickup.y, definition.color, 24, 220);
      this.sound("pickup");
      this.pickup = null;
      this.nextPickup = 7 + this.random() * 3;
    } else if (pickup.age > 11) {
      this.pickup = null;
      this.nextPickup = 2.5;
    }
  }

  private score(side: Side): void {
    const method = this.lastTouch === null ? "other" : this.lastTouch !== side ? "own" : this.lastMethod;
    if (this.varWindow > 0) {
      // The goal is not counted yet: freeze play and review. Annul if the scoring side fouled in the last 2.5 s.
      const fouled = this.matchClock - this.lastFoul[side] <= 2.5;
      this.varWindow = 0;
      this.varReview = { side, method, timer: 0, valid: !fouled, foulBy: fouled ? side : null };
      this.phase = "var";
      this.superShot = null;
      this.ball.vx = 0; this.ball.vy = 0;
      this.announcement = "REVISIÓN VAR";
      this.announcementLife = 99;
      if (this.isLeft(side)) this.netRipple.right = 1; else this.netRipple.left = 1;
      this.sound("beep");
      this.notify();
      return;
    }
    this.confirmGoal(side, method);
  }

  /** VAR timeline: 2.6 s "reviewing", then 1.6 s with the decision on screen. */
  private updateVar(dt: number): void {
    const review = this.varReview;
    if (!review) { this.phase = "playing"; return; }
    const before = review.timer;
    review.timer += dt;
    if (before < 2.6 && review.timer >= 2.6) {
      this.options.onEvent?.({ type: "var", side: review.side, valid: review.valid });
      this.sound("whistle");
      if (review.valid) {
        // Valid: count it and run the normal celebration (which also handles golden goal).
        this.varReview = null;
        this.confirmGoal(review.side, review.method);
        this.announcement = `¡GOL VÁLIDO! ${this.announcement}`;
        return;
      }
      this.announcement = "GOL ANULADO";
      this.announcementLife = 99;
      this.shake = 4;
      this.notify();
    }
    if (!review.valid && review.timer >= 4.2) {
      this.varReview = null;
      this.announcementLife = 0;
      this.resetPositions(true);
      this.phase = "playing";
      this.notify();
    }
  }

  private confirmGoal(side: Side, method: "super" | "header" | "kick" | "own" | "other"): void {
    this.options.onEvent?.({ type: "goal", side, method, period: this.period });
    this.goals[side] += 1;
    this.phase = "goal";
    this.goalFreeze = 1.65;
    this.finishAfterGoal = this.period === "golden";
    this.announcement = "¡Goooooool!";
    this.announcementLife = 1.65;
    this.shake = 9;
    this.superShot = null;
    if (this.isLeft(side)) this.netRipple.right = 1; else this.netRipple.left = 1;
    this.sound("goal");
    const color = this.options[side].club.colors[0];
    for (let i = 0; i < 5; i += 1) this.burst(140 + this.random() * 720, 160 + this.random() * 200, i % 2 ? "#ffdc7e" : color, 18, 330);
    this.notify();
  }

  private endPeriod(): void {
    const knockout = this.options.knockout;
    const tied = knockout && this.goals.home - this.goals.away + knockout.aggregateLead === 0;
    if (tied && (this.period === "regular" || (this.period === "extra" && !knockout.tieBreakSide))) {
      this.period = this.period === "regular" ? "extra" : "golden";
      this.remaining = this.period === "extra" ? 20 : 0;
      this.resetPositions();
      this.phase = "countdown";
      this.countdown = 2;
      this.announcement = this.period === "extra" ? "¡PRÓRROGA!" : "¡GOL DE ORO!";
      this.sound("whistle");
      this.notify();
      return;
    }
    this.finish();
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.phase = "finished";
    this.announcement = "FINAL DEL PARTIDO";
    this.inputs = { home: { ...NO_INPUT }, away: { ...NO_INPUT } };
    this.sound("final");
    this.notify();
    this.options.onFinish({ homeGoals: this.goals.home, awayGoals: this.goals.away });
  }

  /** Scales the arcade timer to a real match: the whole duration covers 90', extra time 90'–120'. */
  private matchMinute(): number {
    if (this.period === "golden") return 120;
    if (this.period === "extra") return 90 + Math.floor(((20 - this.remaining) / 20) * 30);
    const duration = Math.max(1, this.options.duration || 60);
    return Math.min(90, Math.floor(((duration - this.remaining) / duration) * 90));
  }

  private notify(): void {
    const world = effectLabel(this.worldEffect);
    this.options.onUpdate({ homeGoals: this.goals.home, awayGoals: this.goals.away, timeLeft: Math.ceil(this.remaining), phase: this.phase, announcement: this.phase === "countdown" ? String(Math.max(1, Math.ceil(this.countdown))) : this.announcementLife > 0 || this.finished ? this.announcement : "", homeEffect: [effectLabel(this.players.home.effect), effectLabel(this.goalEffects.home), world].filter(Boolean).join(" · "), awayEffect: [effectLabel(this.players.away.effect), effectLabel(this.goalEffects.away), world].filter(Boolean).join(" · "), paused: this.paused, minute: this.matchMinute(), period: this.period === "extra" ? "PRÓRROGA" : this.period === "golden" ? "GOL DE ORO" : "", homePower: this.extended ? Math.round(this.players.home.power * 100) / 100 : 0, awayPower: this.extended ? Math.round(this.players.away.power * 100) / 100 : 0 });
  }

  private burst(x: number, y: number, color: string, count: number, force: number): void {
    for (let i = 0; i < count; i += 1) {
      const angle = this.random() * Math.PI * 2;
      const speed = force * (0.25 + this.random() * 0.75);
      const life = 0.3 + this.random() * 0.55;
      this.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 50, life, max: life, color, size: 2 + this.random() * 4 });
    }
    if (this.particles.length > 300) this.particles.splice(0, this.particles.length - 300);
  }

  private updateParticles(dt: number): void {
    for (const particle of this.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 420 * dt;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
  }

  private render(): void {
    const ctx = this.ctx;
    const scale = Math.min(this.canvas.width / WIDTH, this.canvas.height / HEIGHT);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#071522";
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(scale, 0, 0, scale, (this.canvas.width - WIDTH * scale) / 2, (this.canvas.height - HEIGHT * scale) / 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, WIDTH, HEIGHT);
    ctx.clip();
    if (this.shake > 0.1) ctx.translate(Math.sin(this.visualTime * 71) * this.shake, Math.cos(this.visualTime * 87) * this.shake * 0.55);
    this.drawStadium();
    this.drawObstacles();
    this.drawGoals();
    this.drawPickup();
    const ghost = this.worldEffect?.id === "ghost";
    for (const point of ghost ? [] : this.ballTrail.slice().reverse()) {
      const index = this.ballTrail.indexOf(point);
      ctx.globalAlpha = (1 - index / 7) * (this.superShot ? 0.4 : 0.13);
      ctx.fillStyle = this.superShot ? SUPER_COLORS[this.superShot.style][0] : this.worldEffect ? "#ffe29b" : "#e8f7ff";
      circle(ctx, point.x, point.y, this.ball.r * (1 - index * 0.06));
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.drawPlayer(this.players.home);
    this.drawPlayer(this.players.away);
    if (this.streaker) {
      const visitor = this.streaker;
      drawFace(ctx, visitor.x, visitor.y, visitor.r, { ...this.options.home.player, skin: "#e8b58b", hair: "#4f3229", hairStyle: "curly", beard: false }, Math.sign(visitor.vx), false, false);
      ctx.fillStyle = "#ffcf6a"; ctx.font = "900 10px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("ESPONTÁNEO", visitor.x, visitor.y - visitor.r - 12);
    }
    this.drawBall();
    for (const particle of this.particles) {
      ctx.globalAlpha = particle.life / particle.max;
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x, particle.y, particle.size, particle.size * 0.65);
    }
    ctx.globalAlpha = 1;
    this.drawHud();
    ctx.restore();
  }

  private drawStadium(): void {
    const ctx = this.ctx;
    const background = this.options.art?.background;
    if (ready(background)) {
      // Raster stadium (see docs/football-heads-codex-assets.md): the turf line must sit at y=490 of 560.
      ctx.drawImage(background, 0, 0, WIDTH, HEIGHT);
      ctx.strokeStyle = "#e0f9d7"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(18, FLOOR + 2); ctx.lineTo(982, FLOOR + 2); ctx.stroke();
      return;
    }
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#071629");
    sky.addColorStop(0.6, "#173149");
    sky.addColorStop(1, "#2b514d");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#f5dda5";
    circle(ctx, 810, 108, 21);
    ctx.fill();
    ctx.fillStyle = "#102237";
    circle(ctx, 802, 101, 20);
    ctx.fill();
    // Architectural stands, aisles and deterministic crowd dots.
    ctx.fillStyle = "#14283c";
    ctx.beginPath();
    ctx.moveTo(0, 190); ctx.lineTo(500, 165); ctx.lineTo(1000, 190); ctx.lineTo(1000, 403); ctx.lineTo(0, 403); ctx.closePath(); ctx.fill();
    for (let row = 0; row < 9; row += 1) {
      const y = 220 + row * 18;
      ctx.fillStyle = row % 2 ? "#1d3546" : "#20394a";
      ctx.fillRect(0, y + 9, WIDTH, 5);
      for (let col = 0; col < 62; col += 1) {
        if (col % 15 === 0) continue;
        const x = col * 17 + (row % 2) * 7;
        const color = (row * 17 + col * 13 + this.options.seed) % 9;
        ctx.fillStyle = color < 2 ? "#a68473" : color < 4 ? "#426c78" : color === 5 ? "#e2b872" : color === 6 ? "#8c485d" : "#304b61";
        circle(ctx, x, y + Math.sin(col * 7 + row) * 2, 3.1);
        ctx.fill();
      }
    }
    ctx.fillStyle = "#0a1929";
    ctx.fillRect(0, 383, WIDTH, 34);
    ctx.fillStyle = "#173346";
    ctx.fillRect(0, 386, WIDTH, 3);
    ctx.font = "800 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#698c9d";
    for (let i = 0; i < 5; i += 1) ctx.fillText(i % 2 ? "FÚTBOL · CABEZAS · CAOS" : "RAI 1903  /  HEADS", 100 + i * 200, 406);
    for (const x of [94, 906]) {
      ctx.fillStyle = "#3d5969";
      ctx.fillRect(x - 3, 92, 6, 290);
      ctx.fillStyle = "#a7bec5";
      ctx.fillRect(x - 38, 85, 76, 20);
      ctx.fillStyle = "#fff3ce";
      for (let i = 0; i < 6; i += 1) ctx.fillRect(x - 33 + i * 12, 89, 8, 11);
      const beam = ctx.createLinearGradient(x, 100, x, 470);
      beam.addColorStop(0, "#fff5cc20"); beam.addColorStop(1, "#fff5cc00");
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(x - 30, 105); ctx.lineTo(x + 30, 105); ctx.lineTo(x + 220, 490); ctx.lineTo(x - 220, 490); ctx.closePath(); ctx.fill();
    }
    const grass = ctx.createLinearGradient(0, 417, 0, HEIGHT);
    grass.addColorStop(0, "#315d54"); grass.addColorStop(1, "#173d38");
    ctx.fillStyle = grass; ctx.fillRect(0, 417, WIDTH, 143);
    for (let i = 0; i < 10; i += 1) {
      ctx.fillStyle = i % 2 ? "#ffffff04" : "#00000007";
      ctx.fillRect(i * 100, 417, 100, 133);
    }
    ctx.strokeStyle = "#cae6d747"; ctx.lineWidth = 2;
    ctx.strokeRect(29, 432, 942, 99);
    ctx.beginPath(); ctx.moveTo(500, 432); ctx.lineTo(500, 531); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(500, 482, 76, 34, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeRect(29, 451, 120, 61); ctx.strokeRect(851, 451, 120, 61);
    ctx.strokeStyle = "#e0f9d7"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(18, FLOOR + 2); ctx.lineTo(982, FLOOR + 2); ctx.stroke();
    ctx.fillStyle = "#0c272a"; ctx.fillRect(0, 538, WIDTH, 22);
    ctx.fillStyle = "#9bbab4"; ctx.font = "700 10px system-ui, sans-serif";
    ctx.textAlign = "left"; ctx.fillText(this.options.home.club.stadium.toUpperCase(), 24, 553);
    ctx.textAlign = "right"; ctx.fillText(this.layout.name.toUpperCase(), 976, 553);
  }

  private drawGoals(): void {
    const ctx = this.ctx;
    for (const isRight of [false, true]) {
      const top = this.goalTop(isRight ? otherSide(this.leftSide) : this.leftSide);
      ctx.save();
      if (isRight) { ctx.translate(WIDTH, 0); ctx.scale(-1, 1); }
      ctx.fillStyle = "#05101f5c"; ctx.fillRect(18, top, GOAL_LINE - 18, FLOOR - top);
      ctx.strokeStyle = "#b9dbe34d"; ctx.lineWidth = 1;
      // After a goal the net bulges backwards and wobbles for a moment.
      const ripple = isRight ? this.netRipple.right : this.netRipple.left;
      const bulge = (y: number) => ripple * (-9 * Math.sin(((y - top) / (FLOOR - top)) * Math.PI) + Math.sin(y * 0.15 + this.visualTime * 28) * 2.5);
      for (let x = 18; x <= GOAL_LINE; x += 9) {
        ctx.beginPath();
        for (let y = top; y <= FLOOR; y += 10) { const shift = x === 18 ? 0 : bulge(y) * (1 - (x - 18) / (GOAL_LINE - 18)); if (y === top) ctx.moveTo(x + shift, y); else ctx.lineTo(x + shift, y); }
        ctx.stroke();
      }
      for (let y = top; y <= FLOOR; y += 12) { ctx.beginPath(); ctx.moveTo(18, y); ctx.lineTo(GOAL_LINE, y); ctx.stroke(); }
      ctx.strokeStyle = "#d5e9e7"; ctx.lineWidth = 6; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(18, FLOOR); ctx.lineTo(18, top - 3); ctx.lineTo(GOAL_LINE, top - 3); ctx.stroke();
      ctx.fillStyle = "#ffffff"; circle(ctx, GOAL_LINE, top - 3, 5); ctx.fill();
      ctx.strokeStyle = "#ffffff66"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(GOAL_LINE, top + 2); ctx.lineTo(GOAL_LINE, FLOOR); ctx.stroke();
      ctx.restore();
    }
  }

  private drawObstacles(): void {
    const ctx = this.ctx;
    for (const segment of this.segments) {
      ctx.save(); ctx.lineCap = "round";
      ctx.strokeStyle = "#8ddcd1"; ctx.lineWidth = segment.r * 2 + 4;
      ctx.beginPath(); ctx.moveTo(segment.x1, segment.y1); ctx.lineTo(segment.x2, segment.y2); ctx.stroke();
      ctx.strokeStyle = "#172a36"; ctx.lineWidth = segment.r * 2;
      ctx.beginPath(); ctx.moveTo(segment.x1, segment.y1); ctx.lineTo(segment.x2, segment.y2); ctx.stroke();
      ctx.restore();
    }
    for (const panel of this.panels) {
      ctx.strokeStyle = "#69878c"; ctx.lineWidth = 2;
      for (const x of [panel.x + 16, panel.x + panel.w - 16]) { ctx.beginPath(); ctx.moveTo(x, 100); ctx.lineTo(x, panel.y); ctx.stroke(); }
      ctx.fillStyle = "#102739"; ctx.strokeStyle = "#8ddbd1"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(panel.x, panel.y, panel.w, panel.h, 4); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.rect(panel.x + 3, panel.y + 3, panel.w - 6, panel.h - 6); ctx.clip();
      ctx.strokeStyle = "#e7c574"; ctx.lineWidth = 5;
      for (let x = panel.x - 15; x < panel.x + panel.w; x += 24) { ctx.beginPath(); ctx.moveTo(x, panel.y + 17); ctx.lineTo(x + 16, panel.y); ctx.stroke(); }
      ctx.restore();
    }
    for (const [index, bumper] of this.bumpers.entries()) {
      if (index === this.layout.dome) {
        ctx.fillStyle = "#152b3b"; ctx.strokeStyle = "#8df3e5"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(bumper.x, bumper.y, bumper.r, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
        continue;
      }
      ctx.strokeStyle = "#5f848c"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bumper.x, 100); ctx.lineTo(bumper.x, bumper.y); ctx.stroke();
      ctx.fillStyle = "#152b3b"; ctx.strokeStyle = "#8df3e5"; ctx.lineWidth = 4;
      circle(ctx, bumper.x, bumper.y, bumper.r); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#38636a"; circle(ctx, bumper.x, bumper.y, bumper.r - 9); ctx.fill();
      ctx.fillStyle = "#aaf9ec"; ctx.font = "900 23px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("+", bumper.x, bumper.y + 8);
    }
  }

  private drawPickup(): void {
    const pickup = this.pickup;
    if (!pickup) return;
    const ctx = this.ctx;
    const y = pickup.y + Math.sin(this.visualTime * 4) * 4;
    ctx.save();
    const icon = this.options.art?.pickups?.[pickup.definition.id];
    const spin = Math.sin(this.visualTime * 2.2) * 0.12;
    ctx.translate(pickup.x, y); ctx.rotate(spin);
    if (ready(icon)) {
      // Codex badges are complete starbursts (160×160): draw them whole.
      ctx.drawImage(icon, -28, -28, 56, 56);
    } else {
      // Procedural starburst badge: green helps, red hurts, yellow changes the match.
      const fill = { good: "#3fcf7a", bad: "#ef4f5f", neutral: "#ffcf3a" }[pickup.definition.category];
      ctx.shadowColor = fill; ctx.shadowBlur = 14;
      ctx.beginPath();
      for (let i = 0; i < 28; i += 1) {
        const angle = (i / 28) * Math.PI * 2;
        const radius = i % 2 ? 22 : 28;
        if (i === 0) ctx.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius); else ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.closePath();
      const gradient = ctx.createRadialGradient(-6, -8, 2, 0, 0, 28);
      gradient.addColorStop(0, "#ffffff"); gradient.addColorStop(0.25, fill); gradient.addColorStop(1, fill);
      ctx.fillStyle = gradient; ctx.fill();
      ctx.shadowBlur = 0; ctx.strokeStyle = "#0b1b2c"; ctx.lineWidth = 3; ctx.stroke();
      ctx.font = "950 11px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "#0b1b2c";
      ctx.strokeText(pickup.definition.icon, 0, 4); ctx.fillStyle = "#ffffff"; ctx.fillText(pickup.definition.icon, 0, 4);
    }
    ctx.rotate(-spin); ctx.translate(-pickup.x, -y);
    ctx.textAlign = "center"; ctx.font = "800 10px system-ui, sans-serif"; ctx.fillStyle = "#eefbfa";
    ctx.fillText(pickup.definition.label.replaceAll("¡", "").replaceAll("!", ""), pickup.x, y - 36);
    ctx.restore();
  }

  private drawPlayer(player: Footballer): void {
    const ctx = this.ctx;
    const club = player.participant.club;
    const r = player.r;
    const height = FLOOR - player.y;
    ctx.fillStyle = "#061a2480";
    ctx.beginPath(); ctx.ellipse(player.x, FLOOR + 8, clamp(42 - height * 0.07, 13, 40), 7, 0, 0, Math.PI * 2); ctx.fill();
    if (player.effect) {
      ctx.strokeStyle = player.effect.id === "freeze" || player.effect.id === "iceself" ? "#a9eafa" : effectDefinition(player.effect.id).color;
      ctx.lineWidth = 2; ctx.globalAlpha = 0.6;
      circle(ctx, player.x, player.y, r + 6 + Math.sin(this.visualTime * 6) * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // A tiny striped shirt under a deliberately oversized, expressive head.
    ctx.fillStyle = club.colors[0]; ctx.strokeStyle = "#071627"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(player.x - r * 0.53, player.y + r * 0.57, r * 1.06, r * 0.71, r * 0.18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = club.colors[1]; ctx.fillRect(player.x - r * 0.13, player.y + r * 0.62, r * 0.26, r * 0.6);
    // Leg drawn on its physical hinge: white sock along the leg, boot at the ankle turning with it.
    const leg = this.leg(player);
    const rest = Math.PI / 2 - player.facing * LEG_REST;
    const ankle = leg.length * 0.62;
    const ankleX = leg.ax + Math.cos(leg.angle) * ankle;
    const ankleY = leg.ay + Math.sin(leg.angle) * ankle;
    ctx.strokeStyle = "#0b1b2c"; ctx.lineCap = "round"; ctx.lineWidth = r * 0.36;
    ctx.beginPath(); ctx.moveTo(leg.ax, leg.ay); ctx.lineTo(ankleX, ankleY); ctx.stroke();
    ctx.strokeStyle = "#f4f6f8"; ctx.lineWidth = r * 0.24;
    ctx.beginPath(); ctx.moveTo(leg.ax, leg.ay); ctx.lineTo(ankleX, ankleY); ctx.stroke();
    ctx.lineCap = "butt";
    const injured = player.effect?.id === "broken" || player.effect?.id === "legbreak";
    ctx.save(); ctx.translate(ankleX, ankleY); ctx.scale(player.facing, 1); ctx.rotate((leg.angle - rest) * player.facing);
    const bootArt = injured ? this.options.art?.bootInjured ?? this.options.art?.boot : this.options.art?.boot;
    if (ready(bootArt)) {
      // Boot sprite (docs/football-heads-codex-assets.md): 256×128, facing right, ankle at (64, 40).
      const width = 58 * (r / 38);
      ctx.drawImage(bootArt, -width * 0.25, -width * 0.5 * 0.3125, width, width / 2);
    } else drawBoot(ctx, r / 38, club.colors[0], injured);
    ctx.restore();
    const headArt = this.options.art?.heads?.[player.side];
    const frozen = player.effect?.id === "freeze" || player.effect?.id === "iceself";
    if (ready(headArt)) {
      // Head sprites face right; the drawn square is 2.6 radii so hair and ears may overflow the hitbox.
      const size = r * 2.6;
      ctx.save(); ctx.translate(player.x, player.y); ctx.scale(player.facing, 1);
      // Preserve the square pixel contours of the user-selected 2026/27 portraits.
      if (headArt.src?.includes("/2026-27/")) ctx.imageSmoothingEnabled = false;
      if (player.swing > 0) ctx.rotate(-0.08);
      ctx.drawImage(headArt, -size / 2, -size / 2, size, size);
      ctx.restore();
      if (frozen) { ctx.fillStyle = "#d8f9ff55"; ctx.beginPath(); ctx.roundRect(player.x - r * 1.1, player.y - r * 1.1, r * 2.2, r * 2.2, 12); ctx.fill(); ctx.strokeStyle = "#e0fbff"; ctx.lineWidth = 1.5; ctx.stroke(); }
    } else drawFace(ctx, player.x, player.y, r, player.participant.player, player.facing, player.swing > 0, frozen);
    if (player.stun > 0) {
      ctx.fillStyle = "#ffe08a"; ctx.font = "900 16px system-ui, sans-serif"; ctx.textAlign = "center";
      for (let i = 0; i < 3; i += 1) {
        const angle = this.visualTime * 6 + (i * Math.PI * 2) / 3;
        ctx.fillText("★", player.x + Math.cos(angle) * r * 0.9, player.y - r - 4 + Math.sin(angle) * 7);
      }
    }
    const selected = player.side === this.options.controlledSide;
    ctx.textAlign = "center"; ctx.font = "900 10px system-ui, sans-serif";
    ctx.fillStyle = this.versus ? (player.side === "home" ? "#ffe198" : "#9fe3ff") : selected ? "#ffe198" : "#bcd6df";
    ctx.fillText(this.versus ? (player.side === "home" ? "▼ J1" : "▼ J2") : selected ? "▼ TÚ" : "CPU", player.x, player.y - r - 17);
    ctx.font = "800 10px system-ui, sans-serif";
    ctx.fillStyle = "#e9f3f2";
    ctx.fillText(player.participant.player.name.toUpperCase(), player.x, FLOOR + 35);
  }

  private drawBall(): void {
    const ctx = this.ctx;
    const ball = this.ball;
    const golden = this.period === "golden";
    ctx.fillStyle = "#051b214d";
    ctx.beginPath(); ctx.ellipse(ball.x, FLOOR + 7, ball.r * 0.8, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(ball.x, ball.y); ctx.rotate(this.ballAngle);
    if (this.worldEffect?.id === "ghost") ctx.globalAlpha = 0.45;
    if (this.superShot) { ctx.shadowBlur = 26; ctx.shadowColor = SUPER_COLORS[this.superShot.style][0]; }
    else if (this.worldEffect) { ctx.shadowBlur = 15; ctx.shadowColor = "#ffe295"; }
    const sprite = this.options.art?.ball;
    if (this.worldEffect?.id === "bomb") {
      ctx.fillStyle = "#171d26"; ctx.strokeStyle = "#ffb54d"; ctx.lineWidth = 2;
      circle(ctx, 0, 0, ball.r); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#f6cb70"; ctx.beginPath(); ctx.moveTo(0, -ball.r); ctx.quadraticCurveTo(8, -ball.r - 14, 14, -ball.r - 5); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#fff2ca"; ctx.font = "900 12px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(String(Math.ceil(this.worldEffect.left)), ball.x, ball.y + 4);
      return;
    }
    if (!golden && ready(sprite)) {
      ctx.drawImage(sprite, -ball.r, -ball.r, ball.r * 2, ball.r * 2);
      ctx.restore();
      return;
    }
    ctx.fillStyle = golden ? "#ffd766" : "#faf7e9"; ctx.strokeStyle = golden ? "#4a2d0b" : "#0b1b2a"; ctx.lineWidth = 2;
    circle(ctx, 0, 0, ball.r); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = golden ? "#a76517" : "#173348";
    polygon(ctx, 0, 0, ball.r * 0.4, 5); ctx.fill();
    for (let i = 0; i < 5; i += 1) {
      const angle = i * Math.PI * 2 / 5;
      const x = Math.cos(angle) * ball.r * 0.83;
      const y = Math.sin(angle) * ball.r * 0.83;
      polygon(ctx, x, y, ball.r * 0.19, 5); ctx.fill();
      ctx.lineWidth = 0.8; ctx.strokeStyle = golden ? "#bb7e26" : "#526371";
      ctx.beginPath(); ctx.moveTo(Math.cos(angle) * ball.r * 0.3, Math.sin(angle) * ball.r * 0.3); ctx.lineTo(x, y); ctx.stroke();
    }
    ctx.restore();
  }

  private drawHud(): void {
    const ctx = this.ctx;
    ctx.textAlign = "center";
    if (!this.options.hideScoreboard) {
    ctx.fillStyle = "#071522e8"; ctx.strokeStyle = "#6a929f4d"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(284, 19, 432, 62, 16); ctx.fill(); ctx.stroke();
    ctx.font = "900 17px system-ui, sans-serif"; ctx.fillStyle = "#e1eeed";
    ctx.fillText(this.options.home.club.shortName.toUpperCase().slice(0, 17), 366, 47);
    ctx.fillText(this.options.away.club.shortName.toUpperCase().slice(0, 17), 635, 47);
    ctx.font = "900 29px system-ui, sans-serif"; ctx.fillStyle = "#ffe29c";
    ctx.fillText(`${this.goals.home} : ${this.goals.away}`, 500, 55);
    ctx.font = "800 11px system-ui, sans-serif"; ctx.fillStyle = this.remaining <= 10 ? "#ff8b9a" : "#9bbcc4";
    ctx.fillText(this.period === "golden" ? "GOL DE ORO · ∞" : `${this.period === "extra" ? "PRÓRROGA · " : ""}${Math.floor(Math.ceil(this.remaining) / 60)}:${String(Math.ceil(this.remaining) % 60).padStart(2, "0")}`, 500, 74);
    }
    for (const side of this.extended ? ["home", "away"] as const : []) {
      // Super meters sit at the top corners and glow once full.
      const meter = this.players[side].power;
      const full = meter >= 1;
      const x = this.isLeft(side) ? 40 : 760;
      ctx.save();
      if (this.options.hideScoreboard) ctx.translate(0, 57);
      ctx.fillStyle = "#071522cc"; ctx.beginPath(); ctx.roundRect(x, 30, 200, 34, 10); ctx.fill();
      ctx.fillStyle = "#ffffff14"; ctx.beginPath(); ctx.roundRect(x + 10, 46, 180, 9, 4); ctx.fill();
      const color = full ? (Math.sin(this.visualTime * 10) > 0 ? "#ffe08a" : "#ff9b3d") : "#c5f477";
      ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x + 10, 46, Math.max(4, 180 * meter), 9, 4); ctx.fill();
      ctx.font = "900 9px system-ui, sans-serif"; ctx.textAlign = this.isLeft(side) ? "left" : "right"; ctx.fillStyle = full ? "#ffe08a" : "#9bbcc4";
      ctx.fillText(full ? "¡SUPERDISPARO LISTO!" : "SUPERDISPARO", this.isLeft(side) ? x + 10 : x + 190, 41);
      ctx.textAlign = "center";
      ctx.restore();
    }
    for (const side of ["home", "away"] as const) {
      const label = [effectLabel(this.players[side].effect), effectLabel(this.goalEffects[side])].filter(Boolean).join(" · ");
      if (!label) continue;
      ctx.fillStyle = "#102c3ae8";
      const x = this.isLeft(side) ? 145 : 855;
      const y = this.options.hideScoreboard ? 134 : 88;
      ctx.beginPath(); ctx.roundRect(x - 110, y, 220, 25, 9); ctx.fill();
      ctx.font = "800 11px system-ui, sans-serif"; ctx.fillStyle = "#e5f6f3";
      ctx.fillText(label, x, y + 17, 210);
    }
    if (this.worldEffect) {
      ctx.font = "800 11px system-ui, sans-serif"; ctx.fillStyle = "#ffe197";
      ctx.fillText(effectLabel(this.worldEffect), 500, 101);
    }
    if (this.phase === "countdown") {
      this.drawBanner(String(Math.max(1, Math.ceil(this.countdown))), this.period === "regular" ? "PREPARADOS PARA EL SAQUE" : this.period === "extra" ? "PRÓRROGA · 20 SEGUNDOS" : "GOL DE ORO · EL SIGUIENTE GOL DECIDE", 77);
    } else if (this.phase === "var" && this.varReview) {
      this.drawVar(this.varReview);
    } else if (this.phase === "goal" || this.phase === "finished") {
      this.drawBanner(this.announcement, this.phase === "goal" ? "¡QUÉ GOLAZO!" : `${this.goals.home} — ${this.goals.away}`, 40);
    } else if (this.announcementLife > 0) {
      ctx.font = "900 25px system-ui, sans-serif"; ctx.strokeStyle = "#081c2a"; ctx.lineWidth = 6;
      ctx.strokeText(this.announcement, 500, 155); ctx.fillStyle = "#fff0bc"; ctx.fillText(this.announcement, 500, 155);
    }
    if (this.paused) {
      ctx.fillStyle = "#061522b3"; ctx.fillRect(0, 0, WIDTH, HEIGHT);
      this.drawBanner("PAUSA", "EL PARTIDO TE ESPERA", 52);
    }
  }

  /** Optional illustrated monitor with a procedural fallback and live review/decision text. */
  private drawVar(review: NonNullable<FootballHeadsEngine["varReview"]>): void {
    const ctx = this.ctx;
    const decided = review.timer >= 2.6;
    ctx.save();
    ctx.fillStyle = "#020a14cc"; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const monitor = this.options.art?.varScreen;
    const illustrated = ready(monitor);
    if (illustrated) ctx.drawImage(monitor, 180, 100, 640, 360);
    else {
      ctx.fillStyle = "#0c1626"; ctx.strokeStyle = "#5b7086"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(260, 150, 480, 250, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#e9eef5"; ctx.beginPath(); ctx.roundRect(440, 128, 120, 40, 10); ctx.fill();
      ctx.fillStyle = "#0b1b2c"; ctx.font = "950 26px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("VAR", 500, 158);
      ctx.fillStyle = "#3a4b5f"; ctx.fillRect(480, 400, 40, 22); ctx.fillRect(440, 420, 120, 8);
    }
    ctx.textAlign = "center";
    // Screen with scanlines.
    const sx = illustrated ? 244 : 282;
    const sy = illustrated ? 198 : 182;
    const sw = illustrated ? 512 : 436;
    const sh = illustrated ? 166 : 196;
    const screen = decided ? (review.valid ? "#0f3d27" : "#4a1220") : "#10243a";
    ctx.fillStyle = screen; ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = "#ffffff0d";
    for (let y = sy; y < sy + sh; y += 6) ctx.fillRect(sx, y, sw, 2);
    if (!decided) {
      const sweep = sx + ((review.timer * 260) % sw);
      ctx.fillStyle = "#7fd8ff33"; ctx.fillRect(Math.max(sx, sweep - 30), sy, Math.min(30, sweep - sx), sh);
      ctx.fillStyle = "#e9eef5"; ctx.font = "950 34px system-ui, sans-serif";
      ctx.fillText(`REVISANDO${".".repeat(1 + (Math.floor(review.timer * 3) % 3))}`, 500, 268);
      ctx.font = "800 13px system-ui, sans-serif"; ctx.fillStyle = "#9fb4c8";
      ctx.fillText(`GOL DE ${this.options[review.side].club.shortName.toUpperCase()} · ¿HUBO FALTA?`, 500, 300);
      ctx.fillStyle = "#ffffff22"; ctx.fillRect(340, 330, 320, 8);
      ctx.fillStyle = "#c5f477"; ctx.fillRect(340, 330, 320 * Math.min(1, review.timer / 2.6), 8);
    } else {
      ctx.fillStyle = review.valid ? "#73f5ad" : "#ff7698"; ctx.font = "950 46px system-ui, sans-serif";
      ctx.fillText(review.valid ? "GOL VÁLIDO" : "GOL ANULADO", 500, 280);
      ctx.font = "800 14px system-ui, sans-serif"; ctx.fillStyle = "#e9eef5";
      ctx.fillText(review.valid ? "SIN INFRACCIÓN" : `FALTA PREVIA DE ${this.options[review.side].club.shortName.toUpperCase()}`, 500, 318);
    }
    ctx.restore();
  }

  private drawBanner(title: string, subtitle: string, size: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = "#07182bdb";
    ctx.beginPath(); ctx.roundRect(190, 191, 620, 132, 22); ctx.fill();
    ctx.strokeStyle = "#f4d18b"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(230, 193); ctx.lineTo(770, 193); ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#ffe3a2";
    ctx.font = `950 ${size}px system-ui, sans-serif`; ctx.fillText(title, 500, size > 60 ? 272 : 253, 565);
    ctx.font = "800 12px system-ui, sans-serif"; ctx.fillStyle = "#c0d5dc"; ctx.fillText(subtitle, 500, 298);
  }
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
}

/** Procedural cleat used until a boot sprite exists: black upper, white sole and studs, sock and club stripe. Origin = ankle, facing right. */
function drawBoot(ctx: CanvasRenderingContext2D, scale: number, clubColor: string, injured: boolean): void {
  ctx.save(); ctx.scale(scale, scale);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  // Sock with a club-colour band.
  ctx.fillStyle = "#f4f6f8"; ctx.strokeStyle = "#0b1b2c"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-9, -19, 14, 14, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = clubColor; ctx.fillRect(-7.5, -15, 11, 4);
  // Upper.
  ctx.fillStyle = injured ? "#5d4a55" : "#16191f";
  ctx.beginPath();
  ctx.moveTo(-13, -7); ctx.quadraticCurveTo(-14, 3, -12, 8);
  ctx.lineTo(25, 8); ctx.quadraticCurveTo(32, 7, 31, 2);
  ctx.quadraticCurveTo(29, -3, 18, -5); ctx.lineTo(7, -8);
  ctx.quadraticCurveTo(-3, -11, -13, -7); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Laces and club stripe.
  ctx.strokeStyle = "#e9edf2"; ctx.lineWidth = 1.6;
  for (const x of [6, 10, 14]) { ctx.beginPath(); ctx.moveTo(x, -7); ctx.lineTo(x + 2, -3); ctx.stroke(); }
  ctx.strokeStyle = clubColor; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.moveTo(-8, 2); ctx.quadraticCurveTo(6, -1, 20, 3); ctx.stroke();
  // Sole and studs.
  ctx.fillStyle = "#f2f2ee"; ctx.strokeStyle = "#0b1b2c"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-13, 7, 44, 5, 2.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#9aa3ad";
  for (const x of [-8, 2, 15, 25]) { ctx.beginPath(); ctx.moveTo(x - 2, 12); ctx.lineTo(x + 2, 12); ctx.lineTo(x + 1, 15); ctx.lineTo(x - 1, 15); ctx.closePath(); ctx.fill(); }
  // Small highlight on the toe.
  ctx.strokeStyle = "#ffffff55"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(19, -2); ctx.quadraticCurveTo(26, -1, 28, 2); ctx.stroke();
  if (injured) {
    // Plaster cross: the leg is "broken" and cannot kick.
    ctx.fillStyle = "#f6e3b4"; ctx.strokeStyle = "#0b1b2c"; ctx.lineWidth = 1.5;
    ctx.save(); ctx.translate(6, -1); ctx.rotate(0.6); ctx.beginPath(); ctx.roundRect(-9, -2.5, 18, 5, 1.5); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(6, -1); ctx.rotate(-0.6); ctx.beginPath(); ctx.roundRect(-9, -2.5, 18, 5, 1.5); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}

function polygon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, sides: number): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = -Math.PI / 2 + i * Math.PI * 2 / sides;
    if (i === 0) ctx.moveTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    else ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  ctx.closePath();
}

function drawFace(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, player: HeadPlayer, facing: number, excited: boolean, frozen: boolean): void {
  ctx.save(); ctx.translate(x, y); ctx.scale(radius / 38, radius / 38);
  ctx.lineWidth = 3; ctx.strokeStyle = "#0b1b2c";
  ctx.fillStyle = frozen ? "#a9dbe6" : player.skin;
  circle(ctx, -35, 3, 7); ctx.fill(); ctx.stroke();
  circle(ctx, 35, 3, 7); ctx.fill(); ctx.stroke();
  circle(ctx, 0, 0, 38); ctx.fill(); ctx.stroke();
  ctx.save(); circle(ctx, 0, 0, 37); ctx.clip();
  ctx.fillStyle = "#ffffff1f"; ctx.beginPath(); ctx.ellipse(-12, -4, 22, 33, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = player.hair;
  if (player.hairStyle === "short") {
    ctx.beginPath(); ctx.moveTo(-40, -5); ctx.lineTo(-37, -31); ctx.lineTo(-13, -42); ctx.lineTo(19, -36); ctx.lineTo(38, -20); ctx.lineTo(32, -7); ctx.lineTo(24, -22); ctx.lineTo(3, -18); ctx.lineTo(-18, -24); ctx.lineTo(-29, -8); ctx.closePath(); ctx.fill();
  } else if (player.hairStyle === "curly") {
    for (let i = 0; i < 9; i += 1) { const angle = Math.PI + i / 8 * Math.PI; circle(ctx, Math.cos(angle) * 30, Math.sin(angle) * 29 - 5, 12); ctx.fill(); }
  } else {
    ctx.beginPath(); ctx.arc(0, 0, 37, Math.PI * 0.82, Math.PI * 1.18); ctx.lineWidth = 8; ctx.strokeStyle = player.hair; ctx.stroke();
  }
  if (player.beard) {
    ctx.fillStyle = player.hair;
    ctx.beginPath(); ctx.moveTo(-30, 11); ctx.quadraticCurveTo(-25, 39, 0, 40); ctx.quadraticCurveTo(27, 35, 31, 10); ctx.lineTo(21, 16); ctx.quadraticCurveTo(0, 27, -21, 15); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = "#172332"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-24, -12); ctx.lineTo(-8, -10 - (excited ? 3 : 0)); ctx.moveTo(8, -10 - (excited ? 3 : 0)); ctx.lineTo(23, -13); ctx.stroke();
  for (const eye of [-15, 15]) {
    ctx.fillStyle = "#fffdf3"; ctx.beginPath(); ctx.ellipse(eye, -2, 9, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#152b3c"; circle(ctx, eye + facing * 3, -1, 4.5); ctx.fill();
    ctx.fillStyle = "#ffffff"; circle(ctx, eye + facing * 3 + 1.5, -3, 1.4); ctx.fill();
  }
  ctx.strokeStyle = "#773e3e77"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(facing * 3, 2); ctx.lineTo(facing * 8, 11); ctx.lineTo(facing, 12); ctx.stroke();
  ctx.fillStyle = "#411f2a"; ctx.strokeStyle = "#30212b"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(1, 24, excited ? 13 : 10, excited ? 8 : 4.5, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff7e5"; ctx.fillRect(-7, excited ? 18 : 21, 16, 3.5);
  if (frozen) { ctx.fillStyle = "#d8f9ff40"; ctx.beginPath(); ctx.roundRect(-42, -42, 84, 84, 12); ctx.fill(); ctx.strokeStyle = "#e0fbff"; ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.restore();
}

/** Optional team picker portrait, using the same original procedural face as the match. */
export function renderHeadPortrait(canvas: HTMLCanvasElement, club: HeadClub, player: HeadPlayer): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const size = Math.min(canvas.width, canvas.height);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save(); ctx.translate(canvas.width / 2, canvas.height / 2); ctx.scale(size / 110, size / 110);
  ctx.fillStyle = club.colors[0]; circle(ctx, 0, 0, 52); ctx.fill();
  ctx.globalAlpha = 0.25; ctx.fillStyle = club.colors[1]; circle(ctx, 14, -13, 39); ctx.fill(); ctx.globalAlpha = 1;
  drawFace(ctx, 0, 1, 39, player, 1, false, false);
  ctx.restore();
}
