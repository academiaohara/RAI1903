import assert from "node:assert/strict";
import { createDivisionPreview, parsePreviewDivision } from "@/lib/football-heads/division-preview";
import { ALL_HEAD_CLUBS, HEAD_CLUBS, careerDivision, completeFixture, createCareer, divisionTotalRounds, getCareerClubs, getNextFixture, initialLeagueMembers, parseCareer } from "@/lib/football-heads/season";

const aviles = HEAD_CLUBS.find((club) => club.id === "real-aviles-industrial")!;
const initialMembers = initialLeagueMembers();
const normal = createCareer(aviles.id, aviles.players[0].id);
const normalSnapshot = JSON.stringify(normal);

assert.equal(parsePreviewDivision("segunda"), "segunda");
assert.equal(parsePreviewDivision("primera"), "primera");
for (const invalid of [undefined, null, "primera-rfef", "", "Primera", ["segunda"], {}, 1, "segunda "]) {
  assert.equal(parsePreviewDivision(invalid), undefined);
}

for (const division of ["segunda", "primera"] as const) {
  const preview = createDivisionPreview(division);
  assert.equal(careerDivision(preview), division);
  assert.equal(preview.clubId, aviles.id);
  assert.equal(preview.playerId, aviles.players[0].id);
  assert.deepEqual(Object.keys(preview.progress), aviles.players.map((player) => player.id));
  assert.equal(preview.round, 1);
  assert.equal(preview.stage, "regular");
  assert.equal(preview.history.length, 0);
  assert.deepEqual(preview.upgrades, { speed: 0, backtrack: 0, jump: 0, power: 0 });

  const members = preview.leagueMembers;
  assert.deepEqual([members.primera.length, members.segunda.length, members.rfef1.length, members.rfef2.length], [20, 22, 20, 20]);
  const allIds = Object.values(members).flat();
  assert.equal(new Set(allIds).size, 82);
  assert.deepEqual([...allIds].sort(), ALL_HEAD_CLUBS.map((club) => club.id).sort());
  assert.ok(members[division].includes(aviles.id));
  assert.ok(!members.rfef1.includes(aviles.id));
  const displaced = initialMembers[division].filter((clubId) => !members[division].includes(clubId));
  assert.equal(displaced.length, 1);
  assert.ok(members.rfef1.includes(displaced[0]));
  assert.equal(getCareerClubs(preview).length, division === "segunda" ? 22 : 20);
  assert.equal(divisionTotalRounds(preview), division === "segunda" ? 42 : 38);

  const first = getNextFixture(preview);
  assert.ok(first);
  assert.ok(first.homeId === aviles.id || first.awayId === aviles.id);
  const opponentId = first.homeId === aviles.id ? first.awayId : first.homeId;
  assert.ok(initialMembers[division].includes(opponentId));
  assert.deepEqual(parseCareer(JSON.stringify(preview)), preview);
  const afterMatch = completeFixture(preview, { homeGoals: 1, awayGoals: 0 });
  assert.equal(afterMatch.round, 2);
  assert.notEqual(getNextFixture(afterMatch)?.id, first.id);
  assert.deepEqual(parseCareer(JSON.stringify(afterMatch)), afterMatch);
}

assert.deepEqual(initialLeagueMembers(), initialMembers, "Preview construction must not mutate the global competition allocation");
assert.equal(JSON.stringify(normal), normalSnapshot, "The normal career is unchanged");
assert.equal(careerDivision(createCareer(aviles.id, aviles.players[0].id)), "primera-rfef");
console.log("Division previews verified: Avilés in Segunda/Primera, balanced membership, real players, playable fixtures, safe round-trips and unchanged normal careers.");
