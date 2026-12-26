import assert from "node:assert/strict";
import { ALL_HEAD_CLUBS, HEAD_CLUBS, buyUpgrade, careerDivision, careerGroup, completeFixture, createCareer, divisionTotalRounds, getCareerClubs, getNextFixture, getStandings, initialLeagueMembers, nextSeason, parseCareer, playerProgress, selectCareerPlayer, type Career } from "@/lib/football-heads/season";

const club = HEAD_CLUBS.find((entry) => entry.id === "real-aviles-industrial")!;
function sweep(input: Career, win: boolean): Career {
  let career = input;
  for (let index = 0; index < 50 && career.stage !== "complete"; index++) {
    const fixture = getNextFixture(career);
    assert.ok(fixture);
    const homeWins = (fixture.homeId === career.clubId) === win;
    career = completeFixture(career, homeWins ? { homeGoals: 9, awayGoals: 0 } : { homeGoals: 0, awayGoals: 9 });
  }
  assert.equal(career.stage, "complete");
  return career;
}
let finished = buyUpgrade(sweep({ ...createCareer(club.id, club.players[0].id), id: "division-reset-test" }, true), "power");
for (const player of club.players.slice(1)) finished = buyUpgrade(selectCareerPlayer(finished, player.id), "jump");
finished = selectCareerPlayer(finished, club.players[0].id);
assert.equal(finished.upgrades.power, 1);
const continued = nextSeason(finished);
assert.equal(continued.upgrades.power, 0, "A new campaign resets the selected player's upgrades");
for (const player of club.players) assert.deepEqual(playerProgress(continued, player.id).upgrades, { speed: 0, backtrack: 0, jump: 0, power: 0 });
assert.equal(continued.coins, finished.coins, "Only upgrade levels reset; the wallet is retained");

function checkMembership(career: Career): void {
  const members = career.leagueMembers;
  assert.deepEqual([members.primera.length, members.segunda.length, members.rfef1.length, members.rfef2.length], [20, 22, 20, 20]);
  const all = [...members.primera, ...members.segunda, ...members.rfef1, ...members.rfef2];
  assert.equal(new Set(all).size, 82, "Promotions exchange clubs; no club disappears or appears twice");
  assert.deepEqual([...all].sort(), ALL_HEAD_CLUBS.map((team) => team.id).sort());
  assert.equal(getCareerClubs(career).some((team) => team.id === career.clubId), true);
  assert.deepEqual(parseCareer(JSON.stringify(career)), career, "Every new/settled division must safely round-trip");
}

assert.equal(ALL_HEAD_CLUBS.length, 82);
assert.equal(new Set(ALL_HEAD_CLUBS.map((team) => team.id)).size, 82);
assert.equal(careerDivision(finished), "primera-rfef");
assert.equal(careerDivision(continued), "segunda", "RFEF promotion enters Segunda rather than repeating RFEF");
assert.equal(continued.clubId, club.id);
assert.equal(continued.playerId, finished.playerId);
assert.equal(continued.fixtures.length, 462);
assert.equal(divisionTotalRounds(continued), 42);
assert.equal(getStandings(continued).length, 22);
assert.equal(continued.fixtures.filter((fixture) => fixture.homeId === club.id).length, 21);
assert.equal(continued.fixtures.filter((fixture) => fixture.awayId === club.id).length, 21);
checkMembership(continued);

const segundaWinner = sweep(continued, true);
assert.equal(segundaWinner.promoted, true);
assert.equal(segundaWinner.finishReason, "direct");
checkMembership(segundaWinner);
let primera = nextSeason(segundaWinner);
assert.equal(careerDivision(primera), "primera");
assert.equal(primera.fixtures.length, 380);
assert.equal(divisionTotalRounds(primera), 38);
assert.equal(getStandings(primera).length, 20);
checkMembership(primera);
primera = sweep(primera, true);
assert.equal(primera.champion, true);
assert.equal(primera.promoted, false, "Primera champions stay in the top division");
assert.equal(primera.finishReason, "champion");
assert.equal(getStandings(primera).find((row) => row.clubId === club.id)?.points, 114);
checkMembership(primera);

const topNext = nextSeason(primera);
assert.equal(careerDivision(topNext), "primera");
const firstDrop = sweep(topNext, false);
assert.equal(firstDrop.relegated, true);
assert.equal(firstDrop.finishReason, "relegation");
const secondAgain = nextSeason(firstDrop);
assert.equal(careerDivision(secondAgain), "segunda");
checkMembership(secondAgain);
const secondDrop = sweep(secondAgain, false);
assert.equal(secondDrop.relegated, true);
const floor = nextSeason(secondDrop);
assert.equal(careerDivision(floor), "primera-rfef");
assert.equal(getStandings(floor, careerGroup(floor)).length, 20);
checkMembership(floor);
const floorLast = sweep(floor, false);
assert.equal(floorLast.relegated, false, "The user cannot fall below Primera Federación");
const floorAgain = nextSeason(floorLast);
assert.equal(careerDivision(floorAgain), "primera-rfef");
checkMembership(floorAgain);

for (const division of ["primera", "segunda"] as const) {
  const id = initialLeagueMembers()[division][0];
  const team = ALL_HEAD_CLUBS.find((entry) => entry.id === id)!;
  const career = createCareer(id, team.players[0].id);
  assert.equal(careerDivision(career), division);
  for (let round = 1; round <= divisionTotalRounds(career); round++) {
    const fixtures = career.fixtures.filter((fixture) => fixture.round === round);
    assert.equal(fixtures.length, getCareerClubs(career).length / 2);
    assert.equal(new Set(fixtures.flatMap((fixture) => [fixture.homeId, fixture.awayId])).size, getCareerClubs(career).length);
  }
  checkMembership(career);
}

// Segunda's four-club playoff is a single two-leg semifinal/final bracket.
let playoff: Career | undefined;
for (let wins = 17; wins <= 30 && !playoff; wins++) {
  let candidate = { ...createCareer(continued.clubId, continued.playerId, { carry: continued.carry, season: continued.season, history: continued.history, leagueMembers: continued.leagueMembers }), id: "segunda-playoff-test" };
  for (let round = 0; round < 42; round++) {
    const fixture = getNextFixture(candidate)!;
    const homeWins = (fixture.homeId === candidate.clubId) === (round < wins);
    candidate = completeFixture(candidate, homeWins ? { homeGoals: 7, awayGoals: 0 } : { homeGoals: 0, awayGoals: 7 });
  }
  if (candidate.stage === "playoff") playoff = candidate;
}
assert.ok(playoff, "A Segunda finish in positions 3–6 creates a promotion playoff");
assert.equal(playoff.round, 43);
assert.equal(playoff.fixtures.filter((fixture) => fixture.stage === "semifinal").length, 4);
const playoffWinner = sweep(playoff, true);
assert.equal(playoffWinner.promoted, true);
assert.equal(playoffWinner.finishReason, "playoff");
assert.equal(playoffWinner.results.length, 468);
assert.equal(careerDivision(nextSeason(playoffWinner)), "primera");
checkMembership(playoffWinner);

// Actual v1 saves have none of the new tier fields; preserve this season's training.
const oldBase = buyUpgrade({ ...createCareer(club.id, club.players[0].id), id: "legacy-division-save" }, "speed");
const { division: _division, leagueMembers: _members, relegated: _down, champion: _champ, ...legacy } = oldBase;
void _division; void _members; void _down; void _champ;
const migrated = parseCareer(JSON.stringify(legacy));
assert.ok(migrated);
assert.equal(migrated.upgrades.speed, 1);
assert.equal(careerDivision(migrated), "primera-rfef");
assert.deepEqual(migrated.fixtures, oldBase.fixtures);

// The old engine repeated RFEF after promotion. Loading that save must keep its
// current season, calendar and already-carried training rather than promote it retroactively.
let legacySeasonTwo = createCareer(club.id, club.players[0].id, {
  season: 2,
  carry: { players: Object.fromEntries(club.players.map((player) => {
    const progress = playerProgress(finished, player.id);
    return [player.id, { coins: progress.coins, upgrades: { ...progress.upgrades }, items: { ...progress.items } }];
  })) },
  history: [{ season: 1, clubId: club.id, division: "primera-rfef", position: 1, points: 114, promoted: true, relegated: false, champion: false, finishReason: "direct" }],
});
for (let round = 0; round < 3; round++) legacySeasonTwo = completeFixture(legacySeasonTwo, { homeGoals: 2, awayGoals: 1 });
const legacySecondRaw = JSON.parse(JSON.stringify(legacySeasonTwo));
for (const key of ["division", "leagueMembers", "relegated", "champion"]) {
  delete legacySecondRaw[key];
  delete legacySecondRaw.history[0][key];
}
const loadedSecond = parseCareer(JSON.stringify(legacySecondRaw));
assert.ok(loadedSecond);
assert.equal(loadedSecond.season, 2);
assert.equal(loadedSecond.history[0].promoted, true);
assert.equal(careerDivision(loadedSecond), "primera-rfef", "An old promotion does not rewrite a season already underway");
assert.deepEqual(loadedSecond.fixtures, legacySeasonTwo.fixtures);
assert.deepEqual(loadedSecond.progress, legacySeasonTwo.progress, "Existing carried upgrades survive a legacy season-two load");

// Spending before a reward near the wallet cap must not be replayed as spending
// after the cap has already discarded part of that reward.
const cappedCarry = { players: Object.fromEntries(club.players.map((player) => [player.id, { ...oldBase.carry.players[player.id], coins: 99950 }])) };
let capped = buyUpgrade(createCareer(club.id, club.players[0].id, { carry: cappedCarry, season: 2, history: [] }), "speed");
capped = selectCareerPlayer(buyUpgrade(selectCareerPlayer(capped, club.players[1].id), "speed"), club.players[0].id);
const cappedFixture = getNextFixture(capped)!;
capped = completeFixture(capped, cappedFixture.homeId === club.id ? { homeGoals: 9, awayGoals: 0 } : { homeGoals: 0, awayGoals: 9 });
assert.equal(capped.lastReward, 107);
assert.equal(capped.coins, 99977);
const loadedCap = parseCareer(JSON.stringify(capped));
assert.ok(loadedCap, "A real capped-wallet purchase/reward sequence remains loadable");
assert.deepEqual(loadedCap, capped);
assert.equal(playerProgress(capped, club.players[1].id).coins, 99977);
assert.equal(playerProgress(capped, club.players[2].id).coins, 100000);
const switchedCap = selectCareerPlayer(capped, club.players[1].id);
assert.deepEqual(parseCareer(JSON.stringify(switchedCap)), switchedCap, "A parked player's capped-wallet purchases also survive switching and reloading");
const forgedCap = JSON.parse(JSON.stringify(capped));
forgedCap.coins += 1;
forgedCap.progress[capped.playerId].coins += 1;
assert.equal(parseCareer(JSON.stringify(forgedCap)), null, "The wallet cannot exceed its unspent earnings even close to the cap");
forgedCap.coins = 100001;
forgedCap.progress[capped.playerId].coins = 100001;
assert.equal(parseCareer(JSON.stringify(forgedCap)), null, "The exact wallet maximum remains enforced");
assert.equal(parseCareer(JSON.stringify({ ...continued, division: "primera" })), null);
assert.equal(parseCareer(JSON.stringify({ ...continued, leagueMembers: { ...continued.leagueMembers, primera: [...continued.leagueMembers.primera.slice(1), continued.clubId] } })), null, "Duplicate membership is rejected");
assert.equal(parseCareer(JSON.stringify({ ...continued, fixtures: continued.fixtures.slice(1) })), null);
assert.equal(parseCareer(JSON.stringify({ ...primera, champion: false })), null);
console.log("Career divisions verified: 82 unique clubs, all schedules, promotions/playoffs, champion, relegations/floor, upgrade reset and legacy-safe saves.");
