import assert from "node:assert/strict";
import { buildClubSelectionLeagues, cycleSelectionIndex, resolveClubSelection, type ClubSelectionLeague } from "@/lib/football-heads/club-selection";
import { createDivisionPreview } from "@/lib/football-heads/division-preview";
import { ALL_HEAD_CLUBS, initialLeagueMembers } from "@/lib/football-heads/season";

const initialMembers = initialLeagueMembers();
const clubSnapshot = JSON.stringify(ALL_HEAD_CLUBS);
const leagues = buildClubSelectionLeagues();

// Missing or duplicate buckets would hide teams or put them in the wrong league.
assert.deepEqual(leagues.map((league) => league.id), ["primera", "segunda", "rfef-1", "rfef-2"]);
assert.deepEqual(leagues.map((league) => league.division), ["primera", "segunda", "primera-rfef", "primera-rfef"]);
assert.deepEqual(leagues.map((league) => league.clubs.length), [20, 22, 20, 20]);
const selectedIds = leagues.flatMap((league) => league.clubs.map((club) => club.id));
assert.equal(new Set(selectedIds).size, 82, "All 82 teams must be selectable exactly once");
assert.deepEqual([...selectedIds].sort(), ALL_HEAD_CLUBS.map((club) => club.id).sort());
for (const [index, key] of (["primera", "segunda", "rfef1", "rfef2"] as const).entries()) {
  assert.deepEqual(leagues[index].clubs.map((club) => club.id), initialMembers[key]);
}

// Resolving a team must recover both rows, including the final club of each league.
for (const [leagueIndex, league] of leagues.entries()) {
  for (const [clubIndex, club] of league.clubs.entries()) {
    assert.deepEqual(resolveClubSelection(leagues, club.id), { leagueIndex, clubIndex });
  }
}
assert.deepEqual(resolveClubSelection(leagues, "missing-club"), { leagueIndex: 0, clubIndex: 0 });
const leadingEmpty: ClubSelectionLeague[] = [{ ...leagues[0], clubs: [] }, leagues[1]];
assert.deepEqual(resolveClubSelection(leadingEmpty, "missing-club"), { leagueIndex: 1, clubIndex: 0 });
assert.deepEqual(resolveClubSelection([], "missing-club"), { leagueIndex: 0, clubIndex: 0 });
assert.deepEqual(resolveClubSelection([{ ...leagues[0], clubs: [] }], "missing-club"), { leagueIndex: 0, clubIndex: 0 });

// Arrow navigation wraps at either end and handles multiple complete rotations.
for (const [index, delta, length, expected] of [
  [0, -1, 20, 19], [19, 1, 20, 0], [4, 42, 20, 6],
  [4, -46, 20, 18], [-1, 0, 20, 19], [44, 0, 20, 4],
  [0, 1, 1, 0], [4, -1, 0, 0], [0, 1, -2, 0],
] as const) {
  assert.equal(cycleSelectionIndex(index, delta, length), expected);
}

// Friendlies must show a promoted team in its live league, and its replacement in RFEF.
for (const division of ["primera", "segunda"] as const) {
  const career = createDivisionPreview(division);
  const careerSnapshot = JSON.stringify(career);
  const current = buildClubSelectionLeagues(career);
  assert.deepEqual(current.map((league) => league.clubs.length), [20, 22, 20, 20]);
  assert.equal(new Set(current.flatMap((league) => league.clubs.map((club) => club.id))).size, 82);
  const avilesSelection = resolveClubSelection(current, "real-aviles-industrial");
  assert.equal(current[avilesSelection.leagueIndex].id, division);
  assert.equal(current[avilesSelection.leagueIndex].clubs[avilesSelection.clubIndex].id, "real-aviles-industrial");
  assert.equal(current[2].clubs.some((club) => club.id === "real-aviles-industrial"), false);
  const displacedId = initialMembers[division].at(-1)!;
  const displacedSelection = resolveClubSelection(current, displacedId);
  assert.equal(current[displacedSelection.leagueIndex].id, "rfef-1");
  assert.equal(current[displacedSelection.leagueIndex].clubs[displacedSelection.clubIndex].id, displacedId);
  assert.equal(JSON.stringify(career), careerSnapshot, "Building selector leagues leaves saved career data untouched");
}

assert.deepEqual(initialLeagueMembers(), initialMembers, "Selector construction does not change base membership");
assert.equal(JSON.stringify(ALL_HEAD_CLUBS), clubSnapshot, "Selector construction does not mutate the shared clubs");
console.log("Club selection verified: 82 unique teams, four complete leagues, selection recovery, wrapped navigation and current career membership.");
