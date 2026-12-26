import { divisionForClub, type DivisionId } from "./divisions";
import { ALL_HEAD_CLUBS, getCareerClubs, type Career } from "./season";
import type { HeadClub } from "./types";

export interface ClubSelectionLeague {
  id: "primera" | "segunda" | "rfef-1" | "rfef-2";
  division: DivisionId;
  label: string;
  clubs: HeadClub[];
}

export function buildClubSelectionLeagues(career?: Career): ClubSelectionLeague[] {
  const clubsFor = (division: DivisionId, group?: 1 | 2): HeadClub[] => career
    ? getCareerClubs(career, division, group)
    : ALL_HEAD_CLUBS.filter((club) => divisionForClub(club) === division && (group === undefined || club.group === group));

  return [
    { id: "primera", division: "primera", label: "Primera División", clubs: clubsFor("primera") },
    { id: "segunda", division: "segunda", label: "Segunda División", clubs: clubsFor("segunda") },
    { id: "rfef-1", division: "primera-rfef", label: "Primera Federación · Grupo I", clubs: clubsFor("primera-rfef", 1) },
    { id: "rfef-2", division: "primera-rfef", label: "Primera Federación · Grupo II", clubs: clubsFor("primera-rfef", 2) },
  ];
}

export function resolveClubSelection(leagues: readonly ClubSelectionLeague[], clubId: string | undefined): { leagueIndex: number; clubIndex: number } {
  for (const [leagueIndex, league] of leagues.entries()) {
    const clubIndex = league.clubs.findIndex((club) => club.id === clubId);
    if (clubIndex >= 0) return { leagueIndex, clubIndex };
  }
  return { leagueIndex: Math.max(0, leagues.findIndex((league) => league.clubs.length > 0)), clubIndex: 0 };
}

export function cycleSelectionIndex(index: number, delta: number, length: number): number {
  return length > 0 ? ((index + delta) % length + length) % length : 0;
}
