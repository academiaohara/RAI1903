import { DIVISIONS } from "./divisions";
import { EUROPEAN_COMPETITIONS } from "./europe";
import { careerDivision, seasonPosition, type Career } from "./season";

export const TROPHIES = {
  champions: { name: EUROPEAN_COMPETITIONS.champions.name, color: "#77ceff" },
  europa: { name: EUROPEAN_COMPETITIONS.europa.name, color: "#ffad67" },
  conference: { name: EUROPEAN_COMPETITIONS.conference.name, color: "#75e9ac" },
  primera: { name: DIVISIONS.primera.name, color: "#ff8992" },
  segunda: { name: DIVISIONS.segunda.name, color: "#68ffe8" },
  "primera-rfef": { name: "Primera Federación · Campeón de grupo", color: "#ff9ba2" },
  copa: { name: "Copa del Rey", color: "#ffc276" },
  supercopa: { name: "Supercopa de España", color: "#ffe38d" },
};

type TrophyId = keyof typeof TROPHIES;

export function careerTrophies(career: Career) {
  const titles = new Map<TrophyId, number[]>();
  const add = (trophy: TrophyId, season: number) => {
    const seasons = titles.get(trophy);
    if (seasons) seasons.push(season);
    else titles.set(trophy, [season]);
  };
  for (const record of career.history) {
    if (record.clubId !== career.clubId) continue;
    if (record.position === 1) add(record.division, record.season);
    if (record.copaWinner) add("copa", record.season);
    if (record.supercopaWinner) add("supercopa", record.season);
    if (record.europeanTitle) add(record.europeanTitle, record.season);
  }
  if (career.stage === "complete" && seasonPosition(career) === 1) add(careerDivision(career), career.season);
  if (career.copaWinner === career.clubId) add("copa", career.season);
  if (career.supercopaWinner === career.clubId) add("supercopa", career.season);
  if (career.europeanWinner === career.clubId && career.europeanCompetition) add(career.europeanCompetition, career.season);
  return (Object.keys(TROPHIES) as TrophyId[]).flatMap((id) => {
    const seasons = titles.get(id);
    return seasons ? [{ id, ...TROPHIES[id], seasons: seasons.sort((a, b) => b - a) }] : [];
  });
}
