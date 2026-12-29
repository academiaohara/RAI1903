import { EUROPEAN_COMPETITIONS } from "./europe";
import type { CompetitionId } from "./season";

type Theme = {
  name: string;
  shortName: string;
  palette: { accent: string; accentBright: string; accentDark: string };
};

export const CUP_THEMES: Record<Exclude<CompetitionId, "league">, Theme> = {
  playoff: { name: "Playoff de ascenso", shortName: "PO", palette: { accent: "#93410d", accentBright: "#ffb25a", accentDark: "#48250d" } },
  copa: { name: "Copa del Rey", shortName: "CDR", palette: { accent: "#9b2241", accentBright: "#ffc276", accentDark: "#4b1528" } },
  supercopa: { name: "Supercopa de España", shortName: "SCE", palette: { accent: "#78601a", accentBright: "#ffe38d", accentDark: "#332a13" } },
  champions: { ...EUROPEAN_COMPETITIONS.champions, palette: { accent: "#244cc0", accentBright: "#77ceff", accentDark: "#131856" } },
  europa: { ...EUROPEAN_COMPETITIONS.europa, palette: { accent: "#a94317", accentBright: "#ffad67", accentDark: "#442015" } },
  conference: { ...EUROPEAN_COMPETITIONS.conference, palette: { accent: "#087153", accentBright: "#75e9ac", accentDark: "#0c402f" } },
};

export function cupTheme(competition: CompetitionId) {
  return competition === "league" ? undefined : CUP_THEMES[competition];
}
