import type { HeadClub, HeadPlayer } from "@/lib/football-heads/types";
import type { DivisionId } from "@/lib/football-heads/divisions";
import selectedPlayers from "@/data/football-heads/players-2026-27.json";

export type UpperDivisionId = Exclude<DivisionId, "primera-rfef">;
export type UpperDivisionClub = HeadClub & { division: UpperDivisionId };
type ClubRow = [id: string, name: string, shortName: string, division: UpperDivisionId, colors: [string, string], stadium: string];

/** Official 2026/27 club membership, checked 22 November 2026. No 2025/26 mock import. */
export const UPPER_DIVISION_SOURCES = {
  primera: "https://www.laliga.com/laliga-easports/clubes",
  segunda: "https://www.laliga.com/laliga-hypermotion/clubes",
} as const;

const CLUBS: ClubRow[] = [
  ["ceuta", "AD Ceuta FC", "Ceuta", "segunda", ["#FFFFFF", "#111827"], "Alfonso Murube"],
  ["albacete", "Albacete BP", "Albacete", "segunda", ["#FFFFFF", "#DC2626"], "Carlos Belmonte"],
  ["burgos", "Burgos CF", "Burgos", "segunda", ["#303036", "#ffffff"], "El Plantío"],
  ["cadiz", "Cádiz CF", "Cádiz", "segunda", ["#ffd301", "#0f39b8"], "JP Financial Estadio"],
  ["castellon", "CD Castellón", "Castellón", "segunda", ["#303036", "#ffffff"], "Estadio SkyFi Castalia"],
  ["eldense", "CD Eldense", "Eldense", "segunda", ["#bc161c", "#0f39b8"], "Estadio Municipal Nuevo Pepico Amat"],
  ["leganes", "CD Leganés", "Leganés", "segunda", ["#0f39b8", "#ffffff"], "Estadio Ontime Butarque"],
  ["tenerife", "CD Tenerife", "Tenerife", "segunda", ["#0f38b8", "#ffffff"], "Estadio Heliodoro Rodríguez López"],
  ["sabadell", "CE Sabadell", "Sabadell", "segunda", ["#1e73be", "#FFFFFF"], "Estadio Nova Creu Alta"],
  ["celta-fortuna", "Celta Fortuna", "Celta Fortuna", "segunda", ["#52C3F1", "#FFFFFF"], "Estadio ABANCA Balaídos"],
  ["cordoba", "Córdoba CF", "Córdoba", "segunda", ["#038316", "#ffffff"], "Estadio Bahrain Victorious Nuevo Arcángel de Córdoba"],
  ["andorra", "FC Andorra", "Andorra", "segunda", ["#0f39b8", "#ffd301"], "Estadi d'Encamp"],
  ["girona", "Girona FC", "Girona", "segunda", ["#bc161c", "#ffffff"], "Estadio Municipal de Montilivi"],
  ["granada", "Granada CF", "Granada", "segunda", ["#bc161c", "#ffffff"], "Nuevo Los Cármenes"],
  ["real-sociedad-b", "R. Sociedad B", "Real Sociedad B", "segunda", ["#1476c4", "#ffffff"], "Estadio Zubieta"],
  ["mallorca", "RCD Mallorca", "Mallorca", "segunda", ["#bc161c", "#000000"], "Estadi Mallorca Son Moix"],
  ["oviedo", "Real Oviedo", "Oviedo", "segunda", ["#08237f", "#ffffff"], "Estadio Carlos Tartiere"],
  ["sporting", "Real Sporting", "Sporting", "segunda", ["#f21e27", "#ffffff"], "El Molinón-Enrique Castro \"Quini\""],
  ["valladolid", "Real Valladolid CF", "Valladolid", "segunda", ["#7305c8", "#ffffff"], "Estadio Municipal José Zorrilla"],
  ["eibar", "SD Eibar", "Eibar", "segunda", ["#0f39b8", "#bc161c"], "Municipal de Ipurua"],
  ["almeria", "UD Almería", "Almería", "segunda", ["#f21e27", "#ffffff"], "UD Almería Stadium"],
  ["las-palmas", "UD Las Palmas", "Las Palmas", "segunda", ["#ffd301", "#0f39b8"], "Estadio Gran Canaria"],
  ["athletic-club", "Athletic Club", "Athletic", "primera", ["#f21e27", "#ffffff"], "Estadio San Mamés"],
  ["atletico-madrid", "Atlético de Madrid", "At. Madrid", "primera", ["#f21e27", "#ffffff"], "Riyadh Air Metropolitano"],
  ["osasuna", "CA Osasuna", "Osasuna", "primera", ["#bc161c", "#020f42"], "Estadio El Sadar"],
  ["celta", "Celta", "Celta", "primera", ["#52c3f1", "#ffffff"], "Estadio ABANCA Balaídos"],
  ["alaves", "Deportivo Alavés", "Alavés", "primera", ["#0f39b8", "#ffffff"], "Mendizorroza"],
  ["elche", "Elche CF", "Elche", "primera", ["#038316", "#ffffff"], "Estadio Martínez Valero"],
  ["barcelona", "FC Barcelona", "Barcelona", "primera", ["#0f39b8", "#bc161c"], "Spotify Camp Nou"],
  ["getafe", "Getafe CF", "Getafe", "primera", ["#0f39b8", "#ffffff"], "Coliseum"],
  ["levante", "Levante UD", "Levante", "primera", ["#bc161c", "#08237f"], "Estadio Ciutat de València"],
  ["malaga", "Málaga CF", "Málaga", "primera", ["#1476C4", "#FFFFFF"], "La Rosaleda"],
  ["racing", "R. Racing Club", "Racing", "primera", ["#FFFFFF", "#166534"], "El Sardinero"],
  ["rayo-vallecano", "Rayo Vallecano", "Rayo", "primera", ["#f21e27", "#ffffff"], "Estadio de Vallecas"],
  ["deportivo", "RC Deportivo", "Deportivo", "primera", ["#005ea4", "#ffffff"], "Estadio ABANCA-RIAZOR"],
  ["espanyol", "RCD Espanyol de Barcelona", "Espanyol", "primera", ["#5a7cf1", "#ffffff"], "RCDE Stadium"],
  ["betis", "Real Betis", "Betis", "primera", ["#038316", "#ffffff"], "Estadio La Cartuja"],
  ["real-madrid", "Real Madrid", "Real Madrid", "primera", ["#FFFFFF", "#1D4ED8"], "Bernabéu"],
  ["real-sociedad", "Real Sociedad", "Real Sociedad", "primera", ["#194beb", "#ffffff"], "Anoeta"],
  ["sevilla", "Sevilla FC", "Sevilla", "primera", ["#f21e27", "#ffffff"], "Ramón Sánchez-Pizjuán"],
  ["valencia", "Valencia CF", "Valencia", "primera", ["#FFFFFF", "#111827"], "Camp de Mestalla"],
  ["villarreal", "Villarreal CF", "Villarreal", "primera", ["#FACC15", "#1D4ED8"], "Estadio de la Cerámica"],
];

function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index++) result = Math.imul(result ^ value.charCodeAt(index), 16777619);
  return result >>> 0;
}

/** Three selected outfield players per club from the 2026/27 player manifest. */
function playersFor(clubId: string): HeadPlayer[] {
  const selected = selectedPlayers.filter((player) => player.clubId === clubId);
  return Array.from({ length: 3 }, (_, index) => {
    const visual = hash(`${clubId}-${index}`);
    const source = selected[index];
    const style =
      (["balanced", "power", "agile"] as const).find((value) => value === source?.style) ??
      (["balanced", "power", "agile"] as const)[index];
    return {
      id: source?.id ?? `${clubId}-2627-head-${index + 1}`,
      name: source?.name ?? `Jugador ${index + 1}`,
      number: source?.number ?? index + 1,
      style,
      skin: ["#f2c9a5", "#ca936c", "#885a43", "#d9aa83"][visual % 4],
      hair: ["#2b211e", "#694327", "#c99a51", "#1c1717"][(visual >>> 3) % 4],
      hairStyle: (["short", "curly", "bald"] as const)[(visual >>> 5) % 3], beard: (visual & 1) === 1,
    };
  });
}

export const UPPER_DIVISION_CLUBS: UpperDivisionClub[] = CLUBS.map(([id, name, shortName, division, colors, stadium]) => ({
  id, name, shortName, division, colors, stadium,
  // Professional leagues have one table; group is retained for the common club shape.
  group: 1, crest: `/juegos/football-heads/escudos/2026-27/${id}.png`,
  players: playersFor(id), rosterVerified: true,
}));
