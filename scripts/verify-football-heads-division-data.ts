import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FOOTBALL_HEADS_CLUBS_2026_27 } from "@/data/football-heads/clubs-2026-27";
import { UPPER_DIVISION_CLUBS } from "@/data/football-heads/upper-divisions-2026-27";
import { FOOTBALL_HEADS_ART, GENERIC_HEAD_ART, headArtFor } from "@/lib/football-heads/art-manifest";
import { DIVISIONS, DIVISION_ORDER, divisionDifficulty, divisionForClub } from "@/lib/football-heads/divisions";
import { EUROPEAN_CLUBS, EUROPEAN_FIELDS } from "@/lib/football-heads/europe";
import { ALL_HEAD_CLUBS } from "@/lib/football-heads/season";

const allClubs = [...FOOTBALL_HEADS_CLUBS_2026_27, ...UPPER_DIVISION_CLUBS];
assert.equal(allClubs.length, 82);
assert.equal(new Set(allClubs.map((club) => club.id)).size, 82, "No club appears in two divisions");
assert.equal(UPPER_DIVISION_CLUBS.filter((club) => club.division === "primera").length, 20);
assert.equal(UPPER_DIVISION_CLUBS.filter((club) => club.division === "segunda").length, 22);

const crestDirectory = join(process.cwd(), "public/juegos/football-heads/escudos/2026-27");
const provenance: { clubs: { id: string; bytes: number; sha256: string }[] } = JSON.parse(readFileSync(join(crestDirectory, "provenance.json"), "utf8"));
assert.equal(provenance.clubs.length, 42);
assert.equal(new Set(provenance.clubs.map((club) => club.id)).size, 42);
const playerIds = new Set<string>();
for (const club of UPPER_DIVISION_CLUBS) {
  assert.equal(divisionForClub(club), club.division);
  assert.ok(!club.name.includes("\ufffd") && !club.shortName.includes("\ufffd"), `Valid Unicode: ${club.id}`);
  assert.ok(club.colors.every((color) => /^#[0-9a-f]{6}$/i.test(color)), `Valid club colors: ${club.id}`);
  assert.equal(club.players.length, 3);
  assert.equal(club.rosterVerified, true, "Upper-league players come from the 2026/27 manifest");
  for (const player of club.players) {
    assert.ok(!/^Jugador \d+$/.test(player.name), `Real player name for ${club.id}: ${player.name}`);
    assert.ok(!playerIds.has(player.id));
    playerIds.add(player.id);
  }
  assert.deepEqual(new Set(club.players.map((player) => player.style)), new Set(["balanced", "power", "agile"]));
  const asset = readFileSync(join(process.cwd(), "public", club.crest));
  assert.deepEqual([...asset.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], `PNG crest: ${club.id}`);
  const reference = provenance.clubs.find((item) => item.id === club.id);
  assert.ok(reference, `Crest provenance: ${club.id}`);
  assert.equal(asset.length, reference.bytes);
  assert.equal(createHash("sha256").update(asset).digest("hex"), reference.sha256);
}
assert.equal(playerIds.size, 126);
assert.equal(UPPER_DIVISION_CLUBS.find((club) => club.id === "almeria")?.shortName, "Almería");
assert.equal(UPPER_DIVISION_CLUBS.find((club) => club.id === "malaga")?.shortName, "Málaga");

assert.equal(DIVISIONS["primera-rfef"].relegationTo, null, "The requested career cannot drop below RFEF");
assert.equal(DIVISIONS.segunda.relegationPlaces, 4);
assert.equal(DIVISIONS.primera.relegationPlaces, 3);
let previousMaximum = 0;
for (const id of DIVISION_ORDER) {
  const definition = DIVISIONS[id];
  const perTable = definition.teamCount / definition.groups;
  assert.equal(definition.rounds, 2 * (perTable - 1), `Home/away league format: ${id}`);
  const minimum = divisionDifficulty(id, perTable);
  const maximum = divisionDifficulty(id, 1);
  assert.ok(minimum > previousMaximum, "Every higher division is harder than every lower one");
  assert.ok(maximum > minimum);
  assert.equal(divisionDifficulty(id), definition.baseDifficulty);
  assert.equal(divisionDifficulty(id, -100), maximum);
  assert.equal(divisionDifficulty(id, 100), minimum);
  previousMaximum = maximum;
}

const PNG_MAGIC = [137, 80, 78, 71, 13, 10, 26, 10];
for (const path of GENERIC_HEAD_ART) {
  const bytes = readFileSync(join(process.cwd(), "public", path));
  assert.deepEqual([...bytes.subarray(0, 8)], PNG_MAGIC, `Valid PNG generic head: ${path}`);
}
assert.equal(headArtFor("rival-player"), undefined, "Unrecognized synthetic player IDs keep fallback undefined");

let customCount = 0;
let fallbackCount = 0;
for (const club of ALL_HEAD_CLUBS) {
  assert.equal(club.players.length, 3);
  for (const player of club.players) {
    const art = headArtFor(player.id);
    assert.ok(art, `Resolved head art for ${club.id} (${player.id})`);
    const bytes = readFileSync(join(process.cwd(), "public", art));
    assert.deepEqual([...bytes.subarray(0, 8)], PNG_MAGIC, `PNG head art exists: ${art}`);
    if (FOOTBALL_HEADS_ART.heads[player.id]) {
      assert.equal(art, FOOTBALL_HEADS_ART.heads[player.id], `Custom portrait preserved: ${player.id}`);
      customCount++;
    } else {
      assert.ok(GENERIC_HEAD_ART.includes(art), `Fallback generic head for ${player.id}`);
      fallbackCount++;
    }
  }
}
assert.equal(customCount + fallbackCount, 246);
assert.ok(customCount >= 70, `Expected at least 70 custom heads, got ${customCount}`);

const eligible = new Set([...ALL_HEAD_CLUBS, ...EUROPEAN_CLUBS].map(({ id }) => id));
const fullField = new Set(Object.values(EUROPEAN_FIELDS).flat());
assert.equal(fullField.size, 108);
for (const clubs of Object.values(EUROPEAN_FIELDS)) {
  assert.equal(clubs.length, 36);
  assert.ok(clubs.every((id) => eligible.has(id)));
}
const europeanArt = new Set<string>();
for (const club of EUROPEAN_CLUBS) {
  assert.equal(club.rosterVerified, true);
  assert.equal(club.players.length, 1);
  const [player] = club.players;
  assert.doesNotMatch(player.name, /^Jugador \d+$/);
  const art = headArtFor(player.id);
  assert.ok(art && !GENERIC_HEAD_ART.some((path) => path === art));
  const bytes = readFileSync(join(process.cwd(), "public", art));
  assert.deepEqual([...bytes.subarray(0, 8)], PNG_MAGIC);
  assert.equal(bytes.readUInt32BE(16), 160);
  assert.equal(bytes.readUInt32BE(20), 160);
  assert.equal(bytes[25], 6, "European portraits use PNG truecolor with alpha");
  europeanArt.add(art);
}
assert.equal(europeanArt.size, EUROPEAN_CLUBS.length);
assert.equal(EUROPEAN_CLUBS.filter(({ id }) => fullField.has(id)).length, 100);

console.log(`Football Heads divisions: 82 unique clubs, 42 verified crest files, 246 verified players, ${customCount} custom + ${fallbackCount} fallback heads, league formats and automatic difficulty passed.`);
