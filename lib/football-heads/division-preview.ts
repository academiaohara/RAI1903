import { HEAD_CLUBS, createCareer, initialLeagueMembers, type Career } from "./season";

export type PreviewDivision = "segunda" | "primera";

export function parsePreviewDivision(value: unknown): PreviewDivision | undefined {
  return value === "segunda" || value === "primera" ? value : undefined;
}

/** A fresh in-memory test campaign; the caller keeps it separate from saved progress. */
export function createDivisionPreview(division: PreviewDivision): Career {
  const club = HEAD_CLUBS.find((entry) => entry.id === "real-aviles-industrial")!;
  const baseline = createCareer(club.id, club.players[0].id);
  const members = initialLeagueMembers();
  const sourceGroup = members.rfef1.includes(club.id) ? "rfef1" : "rfef2";
  const sourceIndex = members[sourceGroup].indexOf(club.id);
  const targetIndex = members[division].length - 1;
  const displacedId = members[division][targetIndex];
  members[division][targetIndex] = club.id;
  members[sourceGroup][sourceIndex] = displacedId;
  return createCareer(club.id, club.players[0].id, {
    carry: baseline.carry, season: 1, history: [], division, leagueMembers: members,
  });
}
