import type { ArenaId } from "./types";

/** Obstacle geometry in game units (1000 × 560; ceiling y=100, turf y=490). */
export type ArenaCircle = { x: number; y: number; r: number };
export type ArenaPanel = { x: number; y: number; w: number; h: number };
export type ArenaSegment = { x1: number; y1: number; x2: number; y2: number; r: number };
export interface ArenaLayout {
  id: ArenaId;
  name: string;
  hint: string;
  circles: ArenaCircle[];
  panels: ArenaPanel[];
  segments: ArenaSegment[];
  /** Index of a circle drawn as a dome hanging from the ceiling. */
  dome?: number;
}

const arc = (count: number, cx: number, cy: number, radius: number, from: number, to: number, r: number): ArenaCircle[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = ((from + ((to - from) * i) / (count - 1)) * Math.PI) / 180;
    return { x: Math.round(cx + Math.cos(angle) * radius), y: Math.round(cy + Math.sin(angle) * radius), r };
  });

/** Every match draws one of these at random (seeded), like a fairground wheel before kick-off. */
export const ARENA_LAYOUTS: ArenaLayout[] = [
  { id: "classic", name: "Campo libre", hint: "Sin obstáculos: puro fútbol", circles: [], panels: [], segments: [] },
  { id: "pyramid", name: "Pirámide", hint: "Cuatro postes en triángulo sobre el centro", circles: [{ x: 500, y: 175, r: 19 }, { x: 415, y: 255, r: 19 }, { x: 500, y: 255, r: 19 }, { x: 585, y: 255, r: 19 }], panels: [], segments: [] },
  { id: "pivot", name: "Tejadillo", hint: "Un eje con dos rampas que desvían el balón", circles: [{ x: 500, y: 185, r: 22 }], panels: [], segments: [{ x1: 500, y1: 185, x2: 405, y2: 262, r: 7 }, { x1: 500, y1: 185, x2: 595, y2: 262, r: 7 }] },
  { id: "pillar", name: "Pilar central", hint: "Una barra vertical de extremos redondos, como en el original", circles: [], panels: [], segments: [{ x1: 500, y1: 175, x2: 500, y2: 270, r: 21 }] },
  { id: "dome", name: "Cúpula", hint: "Media luna colgada del techo en el centro", circles: [{ x: 500, y: 100, r: 88 }], panels: [], segments: [], dome: 0 },
  { id: "twin", name: "Dos postes", hint: "Dos rebotadores a media altura", circles: [{ x: 395, y: 235, r: 22 }, { x: 605, y: 235, r: 22 }], panels: [], segments: [] },
  { id: "arch", name: "Arco", hint: "Cinco postes formando un arco", circles: arc(5, 500, 310, 150, -160, -20, 15), panels: [], segments: [] },
  { id: "beams", name: "Travesaños", hint: "Paneles suspendidos y rebotes inesperados", circles: [], panels: [{ x: 220, y: 253, w: 150, h: 18 }, { x: 630, y: 253, w: 150, h: 18 }, { x: 455, y: 180, w: 90, h: 15 }], segments: [] },
  { id: "bumpers", name: "Rebotadores", hint: "Tres rebotadores grandes", circles: [{ x: 305, y: 265, r: 29 }, { x: 695, y: 265, r: 29 }, { x: 500, y: 195, r: 23 }], panels: [], segments: [] },
];

export const arenaLayout = (id: ArenaId): ArenaLayout => ARENA_LAYOUTS.find((layout) => layout.id === id) ?? ARENA_LAYOUTS[0]!;

/** Seeded pick, so a replayed seed gets the same field. */
export function randomArena(seed: number): ArenaId {
  const value = Math.abs(Math.imul(seed ^ 0x9e3779b9, 2654435761)) >>> 0;
  return ARENA_LAYOUTS[value % ARENA_LAYOUTS.length]!.id;
}
