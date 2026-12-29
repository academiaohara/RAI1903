import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import selectedPlayers from "@/data/football-heads/players-2026-27.json";
import {
  DEMO_SEASON,
  HEAD_CLUBS,
  ITEM_PRICES,
  buyItem,
  buyUpgrade,
  completeFixture,
  consumeItems,
  createCareer,
  getNextFixture,
  getStandings,
  isPlayerSuspended,
  nextSeason,
  parseCareer,
  playerCondition,
  playerProgress,
  selectCareerPlayer,
  upgradeCost,
  type Career,
  type CareerFixture,
} from "@/lib/football-heads/season";

assert.equal(DEMO_SEASON, "2026-27");
assert.equal(HEAD_CLUBS.length, 40, "Both complete groups must be selectable");
assert.equal(new Set(HEAD_CLUBS.map((club) => club.id)).size, 40, "Every selected club has its own identity");
const groupOnePlayers: Record<string, string[]> = {
  lugo: ["Gallar", "Pol Moreno", "Ulloa"],
  logrones: ["Anai Morales", "David Navarro", "Latif Issman"],
  pontevedra: ["Pape Gaye", "Vidorreta", "Yelko Pino"],
  mirandes: ["Joaquin", "Markel lozano", "Unzueta"],
  merida: ["Guagua", "Jota", "Koné"],
  "real-aviles-industrial": ["Cayarga", "Natalio", "Santamaria"],
  cacereno: ["Conesa", "Gete", "Monerris"],
  ferrol: ["Álvaro Ramón", "Dani Ojeda", "Fabio"],
  extremadura: ["Escudero", "Kike Márquez", "Zarfino"],
  "real-union": ["Ander Martín", "Galarza", "Luca Sangalli"],
  "athletic-bilbao-b": ["Imga", "Selton", "Txus Vizcay"],
  coria: ["Morcillo", "Rafa Núñez", "Toper"],
  barakaldo: ["Álvaro Peña", "Carlos Mattheus", "Xemi"],
  ponferradina: ["Arturo Molina", "Borja Valle", "SanEmeterio"],
  unionistas: ["Arnau Casas", "Carlos de la Nava", "Dani González"],
  "cultural-leonesa": ["Jorge Delgado", "Pedro Benito", "Rodri"],
  zamora: ["Carbonell", "Diego Moreno", "Yurrieta"],
  arenas: ["José Luis Cortés", "Oyón", "Rubi"],
  "depor-fabril": ["Kevin Sánchez", "Martín Ochoa", "Rubén López"],
  "ud-ourense": ["Bastida", "David Ferreiro", "Diego Tejón"],
};
assert.deepEqual(HEAD_CLUBS.filter((club) => club.group === 1).map((club) => club.id), Object.keys(groupOnePlayers), "Group1 follows the user's 2026/27 selection and order");
assert.deepEqual(HEAD_CLUBS.filter((club) => club.group === 2).map((club) => club.id), ["zaragoza", "villarreal-b", "real-murcia", "ibiza", "castilla", "alcorcon", "hercules", "algeciras", "cartagena", "real-jaen", "sant-andreu", "gimnastic", "atletico-madrileno", "aguilas", "torremolinos", "antequera", "huesca", "rayo-majadahonda", "europa", "teruel"]);
assert.equal(selectedPlayers.length, 246);
assert.equal(new Set(selectedPlayers.map((player) => player.id)).size, 246);
for (const selected of selectedPlayers) {
  if (selected.referencePath) {
    assert.ok(existsSync(join(process.cwd(), selected.referencePath)), `Selected player photo exists: ${selected.referencePath}`);
  }
  const actual = HEAD_CLUBS.find((club) => club.id === selected.clubId)?.players.find((player) => player.id === selected.id);
  if (actual) {
    assert.deepEqual([actual.name, actual.number, actual.style], [selected.name, selected.number, selected.style]);
  }
}
for (const group of [1, 2] as const) {
  assert.equal(HEAD_CLUBS.filter((club) => club.group === group).length, 20);
}
for (const club of HEAD_CLUBS) {
  assert.equal(club.players.length, 3);
  assert.equal(new Set(club.players.map((player) => player.id)).size, 3);
  assert.equal(club.rosterVerified, true);
  assert.deepEqual(club.players.map((player) => player.id), [1, 2, 3].map((index) => `${club.id}-2627-head-${index}`));
  if (club.group === 1) {
    assert.deepEqual(club.players.map((player) => player.name), groupOnePlayers[club.id]);
  } else {
    assert.ok(club.players.every((player) => !/^Jugador \d+$/.test(player.name)), `Real player names for ${club.id}`);
  }
  const crestFile = club.crest.startsWith("/api/crest-file/")
    ? join(process.cwd(), "Escudos", decodeURIComponent(club.crest.slice("/api/crest-file/".length)))
    : join(process.cwd(), "public", club.crest);
  assert.ok(club.crest && existsSync(crestFile), `Selected club crest exists: ${club.id}`);
}
assert.equal(HEAD_CLUBS.some((club) => club.id === "ourense"), false, "UD Ourense must never become Ourense CF");
assert.equal(HEAD_CLUBS.find((club) => club.id === "ud-ourense")?.crest, "/api/crest-file/UDOURENSE.png");
const aviles = HEAD_CLUBS.find((club) => club.id === "real-aviles-industrial")!;
assert.deepEqual(aviles.players.map((player) => player.name), ["Cayarga", "Natalio", "Santamaria"]);
let career = { ...createCareer(aviles.id, aviles.players[0].id), id: "verification-career" };
assert.equal(career.round, 1);
assert.equal(career.results.length, 0);
assert.ok([1, 2].every((group) => getStandings(career, group as 1 | 2).every((row) => row.points === 0 && row.played === 0)), "The user's source table identifies clubs; a new game starts with no results");
assert.equal(career.fixtures.length, 760);
assert.equal(new Set(career.fixtures.map((fixture) => fixture.id)).size, 760);
assert.equal(new Set(career.fixtures.map((fixture) => `${fixture.homeId}/${fixture.awayId}`)).size, 760, "Every ordered pair plays exactly once");
for (let round = 1; round <= 38; round++) {
  const fixtures = career.fixtures.filter((fixture) => fixture.round === round);
  assert.equal(fixtures.length, 20);
  assert.equal(new Set(fixtures.flatMap((fixture) => [fixture.homeId, fixture.awayId])).size, 40, "Every club plays once per round");
}
for (const club of HEAD_CLUBS) {
  assert.equal(career.fixtures.filter((fixture) => fixture.homeId === club.id).length, 19);
  assert.equal(career.fixtures.filter((fixture) => fixture.awayId === club.id).length, 19);
}
// Home/away alternation: Real Aviles Industrial must not play 15 straight away games.
{
  const ownFirstTen = career.fixtures
    .filter((fixture) => fixture.round <= 10 && (fixture.homeId === aviles.id || fixture.awayId === aviles.id))
    .sort((a, b) => a.round - b.round);
  const homeCount = ownFirstTen.filter((fixture) => fixture.homeId === aviles.id).length;
  assert.ok(homeCount >= 4 && homeCount <= 6, `Expected balanced home/away in first 10 rounds, got ${homeCount} home`);
}
assert.deepEqual(parseCareer(JSON.stringify(career)), career);
assert.equal(completeFixture(career, { homeGoals: -1, awayGoals: 0 }), career);
assert.equal(completeFixture(career, { homeGoals: Number.NaN, awayGoals: 0 }), career);
const changedPlayer = selectCareerPlayer(career, aviles.players[1].id);
assert.equal(changedPlayer.playerId, aviles.players[1].id);
assert.equal(selectCareerPlayer(career, "foreign-player"), career);
const firstFixture = getNextFixture(career)!;
const afterFirstWin = completeFixture(career, firstFixture.homeId === career.clubId ? { homeGoals: 2, awayGoals: 0 } : { homeGoals: 0, awayGoals: 2 });
const purchased = buyUpgrade(afterFirstWin, "speed");
assert.equal(purchased.upgrades.speed, 1);
assert.equal(purchased.coins, afterFirstWin.coins - upgradeCost(0));
assert.equal(buyUpgrade({ ...career, coins: 0 }, "power").upgrades.power, 0);
assert.equal(buyUpgrade({ ...career, coins: 10000, upgrades: { speed: 5, backtrack: 0, jump: 0, power: 0 } }, "speed").upgrades.speed, 5);
assert.deepEqual(parseCareer(JSON.stringify(purchased)), purchased);

// Shop: jump costs more, backtrack is its own upgrade, consumables are stocked and validated on load.
const richCareer = { ...career, id: "verification-shop", coins: 2000 };
const jumped = buyUpgrade(richCareer, "jump");
assert.equal(jumped.coins, richCareer.coins - upgradeCost(0, "jump"));
assert.ok(upgradeCost(0, "jump") > upgradeCost(0, "speed"));
assert.equal(buyUpgrade(richCareer, "backtrack").upgrades.backtrack, 1);
const stocked = buyItem(buyItem(richCareer, "bigHead"), "smallGoal");
assert.deepEqual(stocked.items, { bigHead: 1, smallGoal: 1 });
assert.equal(stocked.coins, richCareer.coins - ITEM_PRICES.bigHead - ITEM_PRICES.smallGoal);
let maxed = richCareer;
for (let i = 0; i < 8; i++) maxed = buyItem(maxed, "bigHead");
assert.equal(maxed.items.bigHead, 5, "Item stock is capped");
const used = consumeItems(stocked, { bigHead: 1, smallGoal: 1 });
assert.deepEqual(used.items, { bigHead: 0, smallGoal: 0 });
assert.deepEqual(used.itemsBought, { bigHead: 1, smallGoal: 1 }, "Purchases are remembered after use");
// Real saves (coins must match the canonical purse): an upgrade, then an item bought after wins and used.
const secondFixture = getNextFixture(afterFirstWin)!;
const afterTwoWins = completeFixture(afterFirstWin, secondFixture.homeId === career.clubId ? { homeGoals: 3, awayGoals: 0 } : { homeGoals: 0, awayGoals: 3 });
const jumpSave = buyUpgrade(afterTwoWins, "jump");
assert.equal(jumpSave.upgrades.jump, 1);
assert.deepEqual(parseCareer(JSON.stringify(jumpSave)), jumpSave);
const itemSave = buyItem(afterTwoWins, "bigHead");
assert.equal(itemSave.items.bigHead, 1);
assert.deepEqual(parseCareer(JSON.stringify(itemSave)), itemSave);
const spentSave = consumeItems(itemSave, { bigHead: 1 });
assert.deepEqual(parseCareer(JSON.stringify(spentSave)), spentSave, "Used items still validate through itemsBought");
assert.equal(parseCareer(JSON.stringify({ ...stocked, items: { bigHead: 3, smallGoal: 1 } })), null, "Stock above purchases is rejected");
// A save written before the shop (no backtrack, no items, jump on the shared price curve) still loads.
const legacyJump = buyUpgrade(afterFirstWin, "speed");
const { items: _legacyItems, itemsBought: _legacyBought, ...legacyRest } = legacyJump;
const legacy = { ...legacyRest, upgrades: { speed: 1, jump: 0, power: 0 } };
const migrated = parseCareer(JSON.stringify(legacy));
assert.ok(migrated, "Pre-shop saves still load");
assert.equal(migrated!.upgrades.backtrack, 0);
assert.deepEqual(migrated!.items, { bigHead: 0, smallGoal: 0 });
void _legacyItems; void _legacyBought;
const first = getNextFixture(career)!;
const outcome = first.homeId === career.clubId ? { homeGoals: 3, awayGoals: 0 } : { homeGoals: 0, awayGoals: 3 };
const progressed = completeFixture(career, outcome);
assert.equal(progressed.round, 2);
assert.equal(progressed.results.length, 20, "CPU plays both groups alongside the selected club");
assert.deepEqual(completeFixture(career, outcome), progressed, "CPU simulation must be reproducible");
assert.equal(getStandings(progressed, 1).find((row) => row.clubId === aviles.id)?.points, 3);
assert.deepEqual(parseCareer(JSON.stringify(progressed)), progressed);

function playLeague(wins: number): Career {
  let season = { ...createCareer(aviles.id, aviles.players[0].id), id: "verification-career" };
  for (let played = 0; played < 38;) {
    const fixture = getNextFixture(season)!;
    assert.ok(fixture);
    const regular = fixture.stage === "regular";
    const win = regular && played < wins;
    if (regular) played++;
    const homeWin = (fixture.homeId === season.clubId) === win;
    season = completeFixture(season, homeWin ? { homeGoals: 4, awayGoals: 0 } : { homeGoals: 0, awayGoals: 4 });
  }
  return season;
}
career = playLeague(38);
assert.equal(career.stage, "complete");
assert.equal(career.promoted, true);
assert.equal(career.finishReason, "direct");
assert.equal(career.results.filter((result) => result.fixtureId.startsWith("league-")).length, 760);
assert.equal(getStandings(career, 1).find((row) => row.clubId === aviles.id)?.points, 114);
assert.deepEqual(parseCareer(JSON.stringify(career)), career);
assert.equal(getNextFixture(career), null);
assert.equal(completeFixture(career, { homeGoals: 1, awayGoals: 0 }), career);
const relegated = playLeague(0);
assert.equal(relegated.stage, "complete");
assert.equal(relegated.promoted, false);

let playoff: Career | undefined;
for (let wins = 16; wins <= 25 && !playoff; wins++) {
  const candidate = playLeague(wins);
  if (candidate.stage === "playoff") playoff = candidate;
}
assert.ok(playoff, "A top2-5 finish must create the promotion playoff");
assert.equal(playoff.fixtures.filter((fixture) => fixture.stage === "semifinal").length, 8);
const ownPosition = getStandings(playoff, 1).find((row) => row.clubId === aviles.id)!.position;
const tiedFirstLeg = completeFixture(playoff, { homeGoals: 0, awayGoals: 0 });
const tiedReturn = getNextFixture(tiedFirstLeg)!;
assert.equal(tiedReturn.requiresWinner, true);
assert.equal(tiedReturn.aggregateLead, 0);
assert.equal(tiedReturn.tieBreakSide, "home", "The better seed hosts the deciding leg");
const drawnTie = completeFixture(tiedFirstLeg, { homeGoals: 0, awayGoals: 0 });
assert.equal(drawnTie.stage, ownPosition <= 3 ? "playoff" : "complete", "A level aggregate uses league position after extra time");
assert.deepEqual(parseCareer(JSON.stringify(drawnTie)), drawnTie);
const noTieBreak: Career = { ...tiedFirstLeg, fixtures: tiedFirstLeg.fixtures.map((fixture) => fixture.id === tiedReturn.id ? { ...fixture, tieBreakSide: undefined } : fixture) };
assert.equal(completeFixture(noTieBreak, { homeGoals: 0, awayGoals: 0 }), noTieBreak, "A tied aggregate without a seeding advantage must wait for golden goal");
const losingFirst = getNextFixture(playoff)!;
const firstLegLoss = completeFixture(playoff, losingFirst.homeId === playoff.clubId ? { homeGoals: 0, awayGoals: 3 } : { homeGoals: 3, awayGoals: 0 });
const returnLeg = getNextFixture(firstLegLoss)!;
assert.equal(returnLeg.aggregateLead, returnLeg.homeId === playoff.clubId ? -3 : 3, "Aggregate must be oriented to the return-leg home side");
const aggregateLoss = completeFixture(firstLegLoss, { homeGoals: 0, awayGoals: 0 });
assert.equal(aggregateLoss.stage, "complete");
assert.equal(aggregateLoss.promoted, false);
assert.equal(aggregateLoss.finishReason, "eliminated");
assert.deepEqual(parseCareer(JSON.stringify(aggregateLoss)), aggregateLoss);
for (let leg = 0; leg < 4; leg++) {
  const fixture: CareerFixture = getNextFixture(playoff)!;
  assert.ok(fixture);
  if (fixture.leg === 2) {
    assert.equal(fixture.requiresWinner, true);
    assert.ok(Number.isFinite(fixture.aggregateLead));
  }
  const homeWin = fixture.homeId === playoff.clubId;
  playoff = completeFixture(playoff, homeWin ? { homeGoals: 8, awayGoals: 0 } : { homeGoals: 0, awayGoals: 8 });
  assert.deepEqual(parseCareer(JSON.stringify(playoff)), playoff);
}
assert.equal(playoff.stage, "complete");
assert.equal(playoff.promoted, true);
assert.equal(playoff.finishReason, "playoff");
assert.equal(playoff.results.filter(({ fixtureId }) => !fixtureId.startsWith("copa-") && !fixtureId.startsWith("supercopa-")).length, 772, "All regular and two-leg playoff fixtures are settled once");

for (const raw of [null, "", "null", "{", "[]", JSON.stringify({ ...career, version: 999 }), JSON.stringify({ ...career, coins: -2 }), JSON.stringify({ ...career, upgrades: { speed: 7, jump: 0, power: 0 } }), JSON.stringify({ ...career, upgrades: { speed: 0, backtrack: 9, jump: 0, power: 0 } }), JSON.stringify({ ...career, clubId: "unknown" }), JSON.stringify({ ...career, fixtures: career.fixtures.slice(1) }), JSON.stringify({ ...career, results: [{ fixtureId: first.id, homeGoals: 1e100, awayGoals: 0 }] }), JSON.stringify({ ...career, results: [...career.results, career.results[0]] })]) {
  assert.equal(parseCareer(raw), null, "Invalid or truncated saves must be rejected safely");
}
// Seasons chain: the club progresses divisions, keeps its purse/stock, and restarts training.
const freshCareer = { ...createCareer(aviles.id, aviles.players[0].id), id: "fresh-career" };
assert.equal(nextSeason(freshCareer), freshCareer, "An unfinished season cannot roll over");
const veteran = buyUpgrade(playoff, "power");
const second = nextSeason(veteran);
assert.equal(second.season, 2);
assert.equal(second.round, 1);
assert.equal(second.stage, "regular");
assert.equal(second.results.length, 0);
assert.equal(second.coins, veteran.coins, "Coins carry over");
assert.deepEqual(second.upgrades, { speed: 0, backtrack: 0, jump: 0, power: 0 }, "Training resets for a new campaign");
assert.deepEqual(second.items, veteran.items, "Items carry over");
assert.equal(second.history.length, 1);
assert.equal(second.history[0]!.promoted, true);
assert.notEqual(second.id, veteran.id, "A new season gets its own simulation seed");
assert.deepEqual(parseCareer(JSON.stringify(second)), second, "Carried-over seasons validate on load");
const secondShop = buyUpgrade({ ...second }, "jump");
assert.deepEqual(parseCareer(JSON.stringify(secondShop)), secondShop, "Purchases in a later season are counted from the carried purse");
assert.equal(parseCareer(JSON.stringify({ ...second, upgrades: { ...second.upgrades, power: second.upgrades.power - 1 } })), null, "Upgrades cannot fall below the carried level");
assert.equal(parseCareer(JSON.stringify({ ...second, history: [{ ...second.history[0], position: 99 }] })), null, "History is validated");
const { season: _season, carry: _carry, history: _history, ...preSeasons } = freshCareer;
void _season; void _carry; void _history;
assert.deepEqual(parseCareer(JSON.stringify(preSeasons)), freshCareer, "Saves from before chained seasons load as season 1");

// Per-player wallets: all 3 start at 0; only the player who plays earns coins; cards trigger suspensions.
{
  const [a, b, c] = aviles.players.map((entry) => entry.id) as [string, string, string];
  let squad = { ...createCareer(aviles.id, a), id: "wallets-career" };
  for (const id of [a, b, c]) assert.equal(playerProgress(squad, id).coins, 0, "Every head starts with 0 coins");
  const fixture = getNextFixture(squad)!;
  squad = completeFixture(squad, fixture.homeId === squad.clubId ? { homeGoals: 2, awayGoals: 0 } : { homeGoals: 0, awayGoals: 2 });
  assert.ok(playerProgress(squad, a).coins >= squad.lastReward, "Active player earns match coins");
  assert.equal(playerProgress(squad, b).coins, 0, "Benched teammates earn 0 coins");
  assert.equal(playerProgress(squad, c).coins, 0, "Benched teammates earn 0 coins");
  const coinsBeforeBuy = playerProgress(squad, a).coins;
  squad = buyUpgrade(squad, "power");
  assert.equal(playerProgress(squad, a).coins, coinsBeforeBuy - upgradeCost(0, "power"), "The buyer pays");
  assert.equal(playerProgress(squad, b).coins, 0, "The other two keep their own wallets");
  assert.equal(playerProgress(squad, b).upgrades.power, 0, "Upgrades belong to one head");
  squad = selectCareerPlayer(squad, b);
  assert.equal(squad.coins, 0, "Switching loads the new head's wallet");
  // Red card suspends b for 2 matches and auto-switches away from b; playing 1 match ticks ban down to 1.
  const redFixture = getNextFixture(squad)!;
  squad = completeFixture(squad, redFixture.homeId === squad.clubId ? { homeGoals: 1, awayGoals: 0 } : { homeGoals: 0, awayGoals: 1 }, { redCards: 1 });
  assert.equal(isPlayerSuspended(squad, b), true);
  assert.equal(playerCondition(squad, b).suspendedMatches, 2);
  assert.notEqual(squad.playerId, b, "Suspended player is auto-switched out");
  const nextFix = getNextFixture(squad)!;
  squad = completeFixture(squad, nextFix.homeId === squad.clubId ? { homeGoals: 1, awayGoals: 0 } : { homeGoals: 0, awayGoals: 1 });
  assert.equal(playerCondition(squad, b).suspendedMatches, 1, "Suspension ticks down while resting");
  assert.deepEqual(parseCareer(JSON.stringify(squad)), squad, "Per-player wallets and conditions survive a save");
  const inflated = { ...squad, progress: { ...squad.progress, [c]: { ...squad.progress[c]!, coins: 9999 } } };
  assert.equal(parseCareer(JSON.stringify(inflated)), null, "Another head's wallet is validated too");
}

console.log("Football Heads verification passed: 40 clubs, 760 league fixtures, standings, shop upgrades and items, legacy saves, per-player wallets, chained seasons, complete playoff and safe saves.");
