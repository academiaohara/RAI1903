import assert from "node:assert/strict";
import { HeldMatchInputs } from "@/lib/football-heads/input";

const held = new HeldMatchInputs();
held.hold("key:KeyB", "home", "big");
assert.equal(held.snapshot("home").big, true, "B must publish the held consumable action");
held.release("key:KeyB");
assert.equal(held.snapshot("home").big, false, "B release must explicitly clear the engine's previously merged big:true input");
held.hold("key:KeyB", "home", "big");
assert.equal(held.snapshot("home").big, true, "A second B press must start a fresh consumable action");
held.clear();
assert.equal(held.snapshot("home").big, false, "Pause/blur must explicitly release B before the next press");
assert.equal(held.snapshot("away").big, false, "B cleanup must clear either controlled side");
held.hold("key:ArrowRight", "home", "right");
held.hold("pointer:1", "home", "right");
held.release("pointer:1");
assert.equal(held.snapshot("home").right, true, "Releasing touch must preserve a held keyboard direction");
held.hold("pointer:2", "home", "kick");
assert.equal(held.snapshot("home").right, true, "A touch action must not cancel keyboard movement");
assert.equal(held.snapshot("home").kick, true);
held.hold("pointer:3", "home", "kick");
held.release("pointer:2");
assert.equal(held.snapshot("home").kick, true, "Releasing one finger must preserve another finger on the same control");
held.hold("key:ArrowLeft", "away", "left");
assert.equal(held.snapshot("away").left, true);
assert.equal(held.snapshot("home").left, false, "Versus controls must remain isolated by side");
held.release("key:ArrowRight");
assert.equal(held.snapshot("home").right, false);
held.clear();
for (const side of ["home", "away"] as const) {
  assert.deepEqual(held.snapshot(side), { left: false, right: false, jump: false, kick: false, power: false, big: false }, "Pause/blur must clear every source");
}
console.log("Football Heads input verification passed: B press/release/pause, keyboard/touch merging, multiple pointers, side isolation and cleanup.");
