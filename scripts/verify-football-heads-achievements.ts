import assert from "node:assert/strict";
import { EMPTY_ACHIEVEMENTS, careerAchievements, matchAchievements, parseAchievements, unlock } from "@/lib/football-heads/achievements";
import type { MatchEvent } from "@/lib/football-heads/types";

const goal = (side: "home" | "away", method: "super" | "header" | "kick" | "own" | "other" = "kick", period: "regular" | "extra" | "golden" = "regular"): MatchEvent => ({ type: "goal", side, method, period });

// Comeback from 0-2 to 3-2 with a header and a hat-trick, as the home human.
const comeback = [goal("away"), goal("away"), goal("home", "header"), goal("home"), goal("home")];
const finished = matchAchievements({ humans: ["home"], events: comeback, result: { homeGoals: 3, awayGoals: 2 } }, EMPTY_ACHIEVEMENTS);
for (const id of ["first-goal", "header-goal", "hat-trick", "comeback"] as const) assert.ok(finished.earned.includes(id), `${id} is earned`);
assert.ok(!finished.earned.includes("clean-sheet"), "Conceding rules out a clean sheet");

// Live evaluation (no result yet) never grants result-based achievements.
const live = matchAchievements({ humans: ["home"], events: comeback }, EMPTY_ACHIEVEMENTS);
assert.ok(!live.earned.includes("comeback"));

// The CPU's goals and own goals credited to the human do not count as the human scoring.
const cpu = matchAchievements({ humans: ["home"], events: [goal("away", "super"), goal("home", "own")], result: { homeGoals: 1, awayGoals: 1 } }, EMPTY_ACHIEVEMENTS);
assert.deepEqual(cpu.earned, []);

// Thrashing, clean sheet, golden goal, KO, clearance, woodwork and the shop's big head.
const big = matchAchievements({ humans: ["away"], events: [goal("away", "kick", "golden"), { type: "ko", side: "away" }, { type: "clearance", side: "away" }, { type: "post" }, { type: "item", side: "away", id: "bigHead" }], result: { homeGoals: 0, awayGoals: 5 } }, EMPTY_ACHIEVEMENTS);
for (const id of ["thrashing", "clean-sheet", "golden-goal", "knockout", "clearance", "woodwork", "big-head"] as const) assert.ok(big.earned.includes(id), `${id} is earned`);

// VAR: only a valid review of the human's goal counts.
assert.ok(matchAchievements({ humans: ["home"], events: [{ type: "var", side: "home", valid: true }] }, EMPTY_ACHIEVEMENTS).earned.includes("var-goal"));
assert.ok(!matchAchievements({ humans: ["home"], events: [{ type: "var", side: "home", valid: false }, { type: "var", side: "away", valid: true }] }, EMPTY_ACHIEVEMENTS).earned.includes("var-goal"));

// Two-player local: either human can earn.
assert.ok(matchAchievements({ humans: ["home", "away"], events: [goal("away")] }, EMPTY_ACHIEVEMENTS).earned.includes("first-goal"));

// Collector accumulates distinct pickups across matches.
const ids = ["speed", "jump", "freeze", "biggoal", "grow", "legbreak", "slow", "lowjump", "iceself"] as const;
const nine = matchAchievements({ humans: ["home"], events: ids.map((id) => ({ type: "pickup", side: "home", id })) }, EMPTY_ACHIEVEMENTS);
assert.equal(nine.pickups.length, 9);
assert.ok(!nine.earned.includes("collector"));
const tenth = matchAchievements({ humans: ["home"], events: [{ type: "pickup", side: "home", id: "bomb" }, { type: "pickup", side: "away", id: "streaker" }] }, { unlocked: {}, pickups: nine.pickups });
assert.ok(tenth.earned.includes("collector"), "Ten distinct human-triggered pickups unlock Coleccionista");
assert.equal(tenth.pickups.length, 10, "CPU pickups are not collected");

// Unlocking is idempotent and reports only fresh ids.
const first = unlock(EMPTY_ACHIEVEMENTS, ["first-goal", "first-goal"], [], new Date("2026-01-01"));
assert.deepEqual(first.fresh, ["first-goal"]);
const again = unlock(first.state, ["first-goal"]);
assert.deepEqual(again.fresh, []);
assert.equal(again.state, first.state);

// Career milestones.
assert.deepEqual(careerAchievements({ upgrades: { speed: 5, jump: 0 }, stage: "complete", promoted: true }), ["max-upgrade", "season-done", "promotion"]);

// Storage is untrusted.
for (const raw of [null, "", "{", "[]", JSON.stringify({ unlocked: { hacked: "x", "first-goal": 5 }, pickups: [1, "speed"] })]) {
  const parsed = parseAchievements(raw);
  assert.ok(!("hacked" in parsed.unlocked));
  assert.equal(parsed.unlocked["first-goal"], undefined);
}
assert.deepEqual(parseAchievements(JSON.stringify(first.state)), first.state);

console.log("Football Heads achievements: live and final evaluation, own goals, two-player, collector, idempotent unlocks, career milestones and safe storage passed.");
