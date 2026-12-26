import type { EffectId, RuleSet } from "./types";

export interface EffectDefinition {
  id: EffectId;
  label: string;
  icon: string;
  color: string;
  group: "player" | "opponent" | "world";
  category: "good" | "bad" | "neutral";
  description: string;
  extended?: boolean;
}

const GREEN = "#73f5ad";
const RED = "#ff7698";
const YELLOW = "#ffdb70";

/** Based on the reference instructions, with consistent green-benefit/red-penalty targeting. */
export const HEADS_EFFECTS: EffectDefinition[] = [
  { id: "speed", label: "¡Velocidad!", icon: "VEL+", color: GREEN, group: "player", category: "good", description: "Te mueves más rápido." },
  { id: "jump", label: "¡Super salto!", icon: "SAL+", color: GREEN, group: "player", category: "good", description: "Saltas más alto." },
  { id: "freeze", label: "¡Rival congelado!", icon: "HIELO", color: GREEN, group: "opponent", category: "good", description: "Inmoviliza al rival unos segundos." },
  { id: "biggoal", label: "¡Portería rival grande!", icon: "GOL+", color: GREEN, group: "opponent", category: "good", description: "La portería del rival es más grande." },
  { id: "grow", label: "¡Cabeza gigante!", icon: "MAX", color: GREEN, group: "player", category: "good", description: "Aumenta el tamaño de tu cabeza." },
  { id: "legbreak", label: "¡Rival sin patada!", icon: "BOTA×", color: GREEN, group: "opponent", category: "good", description: "El rival no puede chutar mientras dura el efecto." },
  { id: "slow", label: "¡Más lento!", icon: "VEL−", color: RED, group: "player", category: "bad", description: "Reduce tu velocidad." },
  { id: "lowjump", label: "¡Salto reducido!", icon: "SAL−", color: RED, group: "player", category: "bad", description: "Reduce la altura de tus saltos." },
  { id: "iceself", label: "¡Congelado!", icon: "HIELO", color: RED, group: "player", category: "bad", description: "Te inmoviliza unos segundos." },
  { id: "smallgoal", label: "¡Portería rival pequeña!", icon: "GOL−", color: RED, group: "opponent", category: "bad", description: "La portería rival se hace más difícil de batir." },
  { id: "shrink", label: "¡Cabeza mini!", icon: "MIN", color: RED, group: "player", category: "bad", description: "Reduce el tamaño de tu cabeza." },
  { id: "broken", label: "¡Sin patada!", icon: "BOTA×", color: RED, group: "player", category: "bad", description: "No puedes chutar mientras dura el efecto." },
  { id: "bomb", label: "¡Bombas!", icon: "BOM", color: YELLOW, group: "world", category: "neutral", description: "Aparecen bombas en el campo. Su explosión puede aturdirte." },
  { id: "deadball", label: "¡Balón pesado!", icon: "PLOM", color: YELLOW, group: "world", category: "neutral", description: "El balón pierde casi todo el rebote." },
  { id: "bigball", label: "¡Balón gigante!", icon: "XL", color: YELLOW, group: "world", category: "neutral", description: "Aumenta el tamaño del balón." },
  { id: "bounce", label: "¡Balón elástico!", icon: "BOING", color: YELLOW, group: "world", category: "neutral", description: "El balón rebota con más fuerza." },
  { id: "smallball", label: "¡Balón pequeño!", icon: "XS", color: YELLOW, group: "world", category: "neutral", description: "Reduce el tamaño del balón." },
  { id: "var", label: "¡VAR activado!", icon: "VAR", color: YELLOW, group: "world", category: "neutral", description: "El siguiente gol (en 25 s) se revisa: se anula si quien marca hizo falta justo antes.", extended: true },
  { id: "streaker", label: "¡Espontáneo!", icon: "¡EH!", color: YELLOW, group: "world", category: "neutral", description: "Una tercera cabeza cruza el campo y desvía el balón." },
  { id: "gravity", label: "¡Gravedad lunar!", icon: "LUNA", color: YELLOW, group: "world", category: "neutral", description: "Reduce la gravedad del partido.", extended: true },
  { id: "charge", label: "¡Supercarga!", icon: "SÚPER", color: GREEN, group: "player", category: "good", description: "Llena la barra de superdisparo.", extended: true },
  { id: "ghost", label: "¡Balón fantasma!", icon: "BOO", color: YELLOW, group: "world", category: "neutral", description: "El balón atraviesa obstáculos superiores.", extended: true },
];

export function effectsForRules(rules: RuleSet = "classic"): EffectDefinition[] {
  return HEADS_EFFECTS.filter((effect) => rules === "extended" || !effect.extended);
}

export function effectDefinition(id: EffectId): EffectDefinition {
  return HEADS_EFFECTS.find((effect) => effect.id === id)!;
}
