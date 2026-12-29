import leagueFixtures from "@/data/football-heads/european-league-fixtures-2026-27.json";
import { EUROPEAN_FIELDS, type EuropeanCompetitionId } from "./europe";
import type { Career, CareerFixture } from "./season";

const LEAGUE_DATES = [2, 4, 7, 9, 11, 14, 16, 20] as const;
export const EUROPEAN_KNOCKOUT = [
  { stage: "europe-playoff", label: "Playoff de acceso a octavos", rounds: [22, 23] },
  { stage: "europe-r16", label: "Octavos de final", rounds: [26, 27] },
  { stage: "europe-qf", label: "Cuartos de final", rounds: [28, 29] },
  { stage: "europe-sf", label: "Semifinales", rounds: [31, 34] },
  { stage: "europe-final", label: "Final", rounds: [37] },
] as const;

export type EuropeanKnockoutStage = (typeof EUROPEAN_KNOCKOUT)[number]["stage"];

const SPANISH_ENTRIES: Record<EuropeanCompetitionId, readonly string[]> = {
  champions: ["atletico-madrid", "barcelona", "betis", "real-madrid", "villarreal"],
  europa: ["celta", "real-sociedad"],
  conference: ["getafe"],
};

function replacedClub(career: Pick<Career, "clubId" | "season">, competition: EuropeanCompetitionId): string | undefined {
  if (EUROPEAN_FIELDS[competition].includes(career.clubId)) return undefined;
  const slots = SPANISH_ENTRIES[competition];
  return slots[(career.season - 1) % slots.length];
}

export function europeanLeagueClubs(career: Pick<Career, "clubId" | "season">, competition: EuropeanCompetitionId) {
  const slot = replacedClub(career, competition);
  return EUROPEAN_FIELDS[competition].map((id) => id === slot ? career.clubId : id);
}

export function europeanLeagueDates(competition: EuropeanCompetitionId): readonly number[] {
  return competition === "conference" ? LEAGUE_DATES.slice(2) : LEAGUE_DATES;
}

export function europeanLeagueCalendar(career: Career, competition: EuropeanCompetitionId): CareerFixture[] {
  const replace = replacedClub(career, competition);
  const dates = europeanLeagueDates(competition);
  return leagueFixtures[competition].flatMap((day, index) => day.map(([home, away], pairing) => ({
    id: `${competition}-europe-league-${index + 1}-${pairing}`,
    homeId: home === replace ? career.clubId : home,
    awayId: away === replace ? career.clubId : away,
    round: dates[index],
    competition,
    stage: "europe-league",
    matchday: index + 1,
    requiresWinner: false,
    aggregateLead: 0,
  })));
}

export function europeanStandings(career: Career, competition: EuropeanCompetitionId) {
  const rows = new Map(europeanLeagueClubs(career, competition).map((clubId) => [clubId, {
    clubId, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0,
    points: 0, awayGoals: 0, awayWins: 0, opponents: new Set<string>(),
  }]));
  const scores = new Map(career.results.map((result) => [result.fixtureId, result]));
  for (const fixture of career.fixtures) {
    if (fixture.stage !== "europe-league" || fixture.competition !== competition) continue;
    const home = rows.get(fixture.homeId)!;
    const away = rows.get(fixture.awayId)!;
    home.opponents.add(away.clubId);
    away.opponents.add(home.clubId);
    const result = scores.get(fixture.id);
    if (!result) continue;
    const { homeGoals, awayGoals } = result;
    home.played++;
    away.played++;
    home.goalsFor += homeGoals;
    away.goalsFor += awayGoals;
    home.goalsAgainst += awayGoals;
    away.goalsAgainst += homeGoals;
    away.awayGoals += awayGoals;
    if (homeGoals > awayGoals) {
      home.points += 3;
      home.won++;
      away.lost++;
    } else if (awayGoals > homeGoals) {
      away.points += 3;
      away.won++;
      away.awayWins++;
      home.lost++;
    } else {
      home.points++;
      away.points++;
      home.drawn++;
      away.drawn++;
    }
  }
  const table = [...rows.values()].map(({ opponents, ...row }) => {
    const collective = [...opponents].reduce((sum, id) => {
      const opponent = rows.get(id)!;
      return {
        points: sum.points + opponent.points,
        difference: sum.difference + opponent.goalsFor - opponent.goalsAgainst,
        goals: sum.goals + opponent.goalsFor,
      };
    }, { points: 0, difference: 0, goals: 0 });
    return { ...row, goalDifference: row.goalsFor - row.goalsAgainst, collective };
  });
  table.sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference || b.goalsFor - a.goalsFor
    || b.awayGoals - a.awayGoals || b.won - a.won || b.awayWins - a.awayWins
    || b.collective.points - a.collective.points || b.collective.difference - a.collective.difference
    || b.collective.goals - a.collective.goals || a.clubId.localeCompare(b.clubId, "en"));
  return table.map((row, index) => ({ ...row, position: index + 1 }));
}

// Each pair feeds one tie per side of the bracket. The first path in each
// quarter-final inherits the home return leg, even after an upset.
const BRACKET_PATHS = [
  { octavos: 1, playoff: 15, unseeded: 17 },
  { octavos: 7, playoff: 9, unseeded: 23 },
  { octavos: 3, playoff: 13, unseeded: 19 },
  { octavos: 5, playoff: 11, unseeded: 21 },
] as const;

export function europeanKnockoutCalendar(
  career: Career,
  competition: EuropeanCompetitionId,
  index: number,
  seed: number,
  winnerOfTie: (id: string) => string | null,
): CareerFixture[] {
  const { stage, rounds } = EUROPEAN_KNOCKOUT[index];
  const previous = EUROPEAN_KNOCKOUT[index - 1];
  const pairs: [string, string][] = [];
  if (index <= 1) {
    const ranking = europeanStandings(career, competition);
    for (let side = 0; side < 2; side++) {
      BRACKET_PATHS.forEach((path, i) => {
        const rankId = (rank: number, bit: number) => ranking[rank - 1 + (side ^ (seed >>> bit & 1))].clubId;
        if (index === 0) pairs.push([rankId(path.unseeded, i + 4), rankId(path.playoff, i)]);
        else {
          const winner = winnerOfTie(`${competition}-${previous.stage}-${side * 4 + i}`);
          if (winner) pairs.push([winner, rankId(path.octavos, i + 8)]);
        }
      });
    }
  } else {
    const winners = career.fixtures.filter((fixture) => fixture.stage === previous.stage && fixture.leg === 1)
      .map(({ tieId }) => winnerOfTie(tieId!));
    for (let i = 0; i + 1 < winners.length; i += 2) {
      const [seeded, unseeded] = [winners[i], winners[i + 1]];
      if (seeded && unseeded) pairs.push([unseeded, seeded]);
    }
  }
  return pairs.flatMap(([awayInReturn, homeInReturn], i): CareerFixture[] => {
    const id = `${competition}-${stage}-${i}`;
    const [first, second] = rounds;
    const common = { competition, stage, aggregateLead: 0 };
    if (second === undefined) {
      return [{ ...common, id, homeId: homeInReturn, awayId: awayInReturn, round: first, requiresWinner: true }];
    }
    return [
      { ...common, id: `${id}-1`, tieId: id, leg: 1, homeId: awayInReturn, awayId: homeInReturn, round: first, requiresWinner: false },
      { ...common, id: `${id}-2`, tieId: id, leg: 2, homeId: homeInReturn, awayId: awayInReturn, round: second, requiresWinner: true },
    ];
  });
}
