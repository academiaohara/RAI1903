import { ESCUDO_PATHS } from "@/lib/escudo-manifest";
import type { HeadClub } from "@/lib/football-heads/types";

type ClubDefinition = Omit<HeadClub, "players" | "rosterVerified">;
type ClubRow = [id: string, name: string, shortName: string, colors: [string, string], stadium: string | null, uploadedCrest?: string];

/** User-supplied 2026/27 membership, names and order. This catalog never imports standings or CMS data. */
const GROUP_ONE: ClubRow[] = [
  ["lugo", "CD Lugo", "Lugo", ["#DC2626", "#FFFFFF"], "Anxo Carro"],
  ["logrones", "UD Logroñés", "Logroñés", ["#DC2626", "#FFFFFF"], null, "LOGROÑES.png"],
  ["pontevedra", "Pontevedra CF", "Pontevedra", ["#7A1435", "#FFFFFF"], "Municipal de Pasarón"],
  ["mirandes", "Mirandés", "Mirandés", ["#DC2626", "#111827"], "Anduva", "MIRANDES.png"],
  ["merida", "Mérida AD", "Mérida", ["#111827", "#F59E0B"], "Romano José Fouto"],
  ["real-aviles-industrial", "Real Avilés Industrial", "Real Avilés", ["#214C9B", "#FFFFFF"], "Roman Suarez Puerta"],
  ["cacereno", "CP Cacereño", "Cacereño", ["#166534", "#FFFFFF"], "Principe Felipe"],
  ["ferrol", "Racing Club Ferrol", "Ferrol", ["#166534", "#FFFFFF"], "Municipal da Malata"],
  ["extremadura", "CD Extremadura", "Extremadura", ["#DC2626", "#1D4ED8"], null, "CDEXTREMADURA.png"],
  ["real-union", "Real Unión Club", "Real Unión", ["#FFFFFF", "#111827"], null, "IRUN.png"],
  ["athletic-bilbao-b", "Bilbao Athletic", "Bilbao Athletic", ["#DC2626", "#FFFFFF"], "Instalaciones de Lezama"],
  ["coria", "CD Coria", "Coria", ["#2563EB", "#FFFFFF"], null, "CORIA.png"],
  ["barakaldo", "Barakaldo CF", "Barakaldo", ["#FACC15", "#111827"], "Lasesarre"],
  ["ponferradina", "SD Ponferradina", "Ponferradina", ["#1D4ED8", "#FFFFFF"], "El Toralin"],
  ["unionistas", "Unionistas de Salamanca", "Unionistas", ["#111827", "#FFFFFF"], "Municipal Reina Sofía"],
  ["cultural-leonesa", "Cultural Leonesa", "Cultural", ["#FFFFFF", "#DC2626"], "Reino de León", "CULTURAL.png"],
  ["zamora", "Zamora CF", "Zamora", ["#DC2626", "#111827"], "Ruta de la Plata"],
  ["arenas", "Arenas Getxo", "Arenas", ["#DC2626", "#111827"], "Municipal de Fadura"],
  ["depor-fabril", "Deportivo Fabril", "Fabril", ["#1D4ED8", "#FFFFFF"], null, "DEPOR.png"],
  // UD Ourense is a separate club from Ourense CF (whose old id is "ourense").
  ["ud-ourense", "UD Ourense", "UD Ourense", ["#DC2626", "#1D4ED8"], null, "UDOURENSE.png"],
];

const GROUP_TWO: ClubRow[] = [
  ["zaragoza", "Zaragoza FC", "Zaragoza", ["#FFFFFF", "#1D4ED8"], "La Romareda", "ZARAGOZA.png"],
  ["villarreal-b", "Villarreal CF B", "Villarreal B", ["#FACC15", "#1D4ED8"], "Ciudad Deportiva"],
  ["real-murcia", "Real Murcia CF", "Murcia", ["#DC2626", "#FFFFFF"], "Nueva Condomina"],
  ["ibiza", "UD Ibiza", "Ibiza", ["#0EA5E9", "#FFFFFF"], "Palladium Can Misses"],
  ["castilla", "RM Castilla", "Castilla", ["#FFFFFF", "#F8FAFC"], "Alfredo di Stéfano"],
  ["alcorcon", "AD Alcorcón", "Alcorcón", ["#FACC15", "#111827"], "Santo Domingo"],
  ["hercules", "Hércules CF", "Hércules", ["#1D4ED8", "#FFFFFF"], "José Rico Pérez"],
  ["algeciras", "Algeciras CF", "Algeciras", ["#1D4ED8", "#FFFFFF"], "Municipal"],
  ["cartagena", "FC Cartagena", "Cartagena", ["#1D4ED8", "#FFFFFF"], "Cartagonova"],
  ["real-jaen", "Real Jaén CF", "Jaén", ["#FFFFFF", "#7C3AED"], null, "JAEN.png"],
  ["sant-andreu", "UE Sant Andreu", "Sant Andreu", ["#FACC15", "#DC2626"], null, "SANTANDREU.png"],
  ["gimnastic", "Gimnàstic Tarragona", "Nàstic", ["#166534", "#FFFFFF"], "Nou Estadi"],
  ["atletico-madrileno", "Atlético Madrileño", "At. Madrileño", ["#DC2626", "#FFFFFF"], "Cerro del Espino"],
  ["aguilas", "Águilas", "Águilas", ["#1D4ED8", "#FFFFFF"], null, "Águilas.png"],
  ["torremolinos", "Juventud Torremolinos", "Torremolinos", ["#1D4ED8", "#FFFFFF"], "El Pozuelo"],
  ["antequera", "Antequera CF", "Antequera", ["#2563EB", "#FFFFFF"], "El Maulí"],
  ["huesca", "SD Huesca", "Huesca", ["#1D4ED8", "#DC2626"], "El Alcoraz", "HUESCA.png"],
  ["rayo-majadahonda", "Rayo Majadahonda", "Majadahonda", ["#DC2626", "#FFFFFF"], null, "MAJADAHONDA.png"],
  ["europa", "CE Europa", "Europa", ["#166534", "#FFFFFF"], "Nou Sardenya"],
  ["teruel", "CD Teruel", "Teruel", ["#DC2626", "#111827"], "Pinilla"],
];

function clubsFor(rows: ClubRow[], group: 1 | 2): ClubDefinition[] {
  return rows.map(([id, name, shortName, colors, stadium, uploadedCrest]) => ({
    id, name, shortName, colors, group,
    stadium: stadium ?? "Estadio por confirmar",
    crest: uploadedCrest ? `/api/crest-file/${encodeURIComponent(uploadedCrest)}` : ESCUDO_PATHS[id] ?? "",
  }));
}

export const FOOTBALL_HEADS_CLUBS_2026_27: ClubDefinition[] = [
  ...clubsFor(GROUP_ONE, 1),
  ...clubsFor(GROUP_TWO, 2),
];
