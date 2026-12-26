import type { ArenaCircle, ArenaPanel } from "./arenas";
import type { ArenaId } from "./types";

/** Native physical geometry extracted from 3992.swf, DefineSprite499 (Blueprints_94).
 * PITCH_levelNum 1..20 uses blueprint/wall frame level+1. Positions and dimensions
 * include the original AS3 int/uint coercions; the runtime still uses native SWF art.
 * Evidence: artifacts/original-football/pitch-audit/all-20-fields.json.
 */
export interface OriginalArenaLayout {
  id: ArenaId;
  level: number;
  name: string;
  hint: string;
  circles: ArenaCircle[];
  /** Top-left before rotating about the panel centre. */
  panels: (ArenaPanel & { rotation: number })[];
  segments: [];
}

export const ORIGINAL_PITCH_SIZE = { width: 800, height: 480, turfY: 460, goalTop: 340 } as const;

/** All twenty championship pitches, including the three native open fields. */
export const ORIGINAL_ARENA_LAYOUTS: OriginalArenaLayout[] = [
  {
    "id": "classic",
    "level": 7,
    "name": "Campo libre",
    "hint": "Sin obstáculos: puro fútbol",
    "circles": [],
    "panels": [],
    "segments": []
  },
  {
    "id": "pillar",
    "level": 1,
    "name": "Pilar central",
    "hint": "Una barra vertical con extremos redondos",
    "circles": [
      {
        "x": 410,
        "y": 99,
        "r": 19
      },
      {
        "x": 410,
        "y": 165,
        "r": 19
      }
    ],
    "panels": [
      {
        "x": 385.5,
        "y": 120.5,
        "w": 49,
        "h": 25,
        "rotation": 90.1486268
      }
    ],
    "segments": []
  },
  {
    "id": "original-02",
    "level": 2,
    "name": "Poste central",
    "hint": "Un gran rebotador en el centro",
    "circles": [
      {
        "x": 400,
        "y": 140,
        "r": 40
      }
    ],
    "panels": [],
    "segments": []
  },
  {
    "id": "twin",
    "level": 3,
    "name": "Dos postes",
    "hint": "Dos rebotadores grandes a media altura",
    "circles": [
      {
        "x": 590,
        "y": 200,
        "r": 40
      },
      {
        "x": 230,
        "y": 200,
        "r": 40
      }
    ],
    "panels": [],
    "segments": []
  },
  {
    "id": "original-04",
    "level": 4,
    "name": "Poste del techo",
    "hint": "Un poste corto colgado del techo",
    "circles": [
      {
        "x": 400,
        "y": 55,
        "r": 24
      }
    ],
    "panels": [
      {
        "x": 379.5,
        "y": 9.5,
        "w": 41,
        "h": 41,
        "rotation": 0.0
      }
    ],
    "segments": []
  },
  {
    "id": "original-05",
    "level": 5,
    "name": "Rampas exteriores",
    "hint": "Dos rampas entre cuatro postes pequeños",
    "circles": [
      {
        "x": 670,
        "y": 120,
        "r": 15
      },
      {
        "x": 533,
        "y": 198,
        "r": 15
      },
      {
        "x": 276,
        "y": 200,
        "r": 15
      },
      {
        "x": 136,
        "y": 120,
        "r": 15
      }
    ],
    "panels": [
      {
        "x": 139.5,
        "y": 148.0,
        "w": 133,
        "h": 24,
        "rotation": 29.9991584
      },
      {
        "x": 533.5,
        "y": 148.0,
        "w": 133,
        "h": 24,
        "rotation": 149.9993341
      }
    ],
    "segments": []
  },
  {
    "id": "bumpers",
    "level": 6,
    "name": "Rebotadores",
    "hint": "Tres postes grandes formando un triángulo",
    "circles": [
      {
        "x": 400,
        "y": 80,
        "r": 25
      },
      {
        "x": 580,
        "y": 200,
        "r": 25
      },
      {
        "x": 220,
        "y": 200,
        "r": 25
      }
    ],
    "panels": [],
    "segments": []
  },
  {
    "id": "pivot",
    "level": 8,
    "name": "Tejadillo",
    "hint": "Dos rampas y tres postes sobre el centro",
    "circles": [
      {
        "x": 400,
        "y": 120,
        "r": 15
      },
      {
        "x": 538,
        "y": 200,
        "r": 15
      },
      {
        "x": 261,
        "y": 200,
        "r": 15
      }
    ],
    "panels": [
      {
        "x": 402.5,
        "y": 148.0,
        "w": 133,
        "h": 24,
        "rotation": 29.9991584
      },
      {
        "x": 263.5,
        "y": 148.0,
        "w": 133,
        "h": 24,
        "rotation": 149.9993341
      }
    ],
    "segments": []
  },
  {
    "id": "original-09",
    "level": 9,
    "name": "Campo abierto I",
    "hint": "El noveno campo original, sin obstáculos físicos",
    "circles": [],
    "panels": [],
    "segments": []
  },
  {
    "id": "dome",
    "level": 10,
    "name": "Cúpula",
    "hint": "Una gran cúpula colgada del techo",
    "circles": [
      {
        "x": 400,
        "y": 5,
        "r": 149
      }
    ],
    "panels": [],
    "segments": []
  },
  {
    "id": "original-11",
    "level": 11,
    "name": "Campo abierto II",
    "hint": "El undécimo campo original, sin obstáculos físicos",
    "circles": [],
    "panels": [],
    "segments": []
  },
  {
    "id": "original-12",
    "level": 12,
    "name": "Rampas escalonadas",
    "hint": "Dos rampas a distinta altura y tres postes",
    "circles": [
      {
        "x": 400,
        "y": 120,
        "r": 15
      },
      {
        "x": 538,
        "y": 200,
        "r": 15
      },
      {
        "x": 261,
        "y": 200,
        "r": 15
      }
    ],
    "panels": [
      {
        "x": 333.5,
        "y": 178.0,
        "w": 133,
        "h": 24,
        "rotation": 29.9991584
      },
      {
        "x": 193.5,
        "y": 98.0,
        "w": 133,
        "h": 24,
        "rotation": 149.9993341
      }
    ],
    "segments": []
  },
  {
    "id": "beams",
    "level": 13,
    "name": "Dos barras",
    "hint": "Dos barras verticales que desvían el balón",
    "circles": [],
    "panels": [
      {
        "x": 483.5,
        "y": 166.5,
        "w": 133,
        "h": 25,
        "rotation": 90.1485184
      },
      {
        "x": 188.5,
        "y": 158.5,
        "w": 133,
        "h": 25,
        "rotation": 90.1485184
      }
    ],
    "segments": []
  },
  {
    "id": "arch",
    "level": 14,
    "name": "Arco",
    "hint": "Tres postes altos entre dos rampas laterales",
    "circles": [
      {
        "x": 400,
        "y": 120,
        "r": 15
      },
      {
        "x": 530,
        "y": 140,
        "r": 15
      },
      {
        "x": 280,
        "y": 140,
        "r": 15
      }
    ],
    "panels": [
      {
        "x": 586.5,
        "y": 202.0,
        "w": 133,
        "h": 24,
        "rotation": 29.9991584
      },
      {
        "x": 92.5,
        "y": 201.0,
        "w": 133,
        "h": 24,
        "rotation": 149.9993341
      }
    ],
    "segments": []
  },
  {
    "id": "original-15",
    "level": 15,
    "name": "Arco abierto",
    "hint": "Dos rampas laterales y tres postes separados",
    "circles": [
      {
        "x": 390,
        "y": 60,
        "r": 15
      },
      {
        "x": 610,
        "y": 270,
        "r": 15
      },
      {
        "x": 200,
        "y": 270,
        "r": 15
      }
    ],
    "panels": [
      {
        "x": 586.5,
        "y": 202.0,
        "w": 133,
        "h": 24,
        "rotation": 29.9991584
      },
      {
        "x": 92.5,
        "y": 201.0,
        "w": 133,
        "h": 24,
        "rotation": 149.9993341
      }
    ],
    "segments": []
  },
  {
    "id": "pyramid",
    "level": 16,
    "name": "Pirámide",
    "hint": "Cinco postes que reparten los rebotes",
    "circles": [
      {
        "x": 450,
        "y": 214,
        "r": 15
      },
      {
        "x": 510,
        "y": 290,
        "r": 15
      },
      {
        "x": 390,
        "y": 132,
        "r": 15
      },
      {
        "x": 330,
        "y": 214,
        "r": 15
      },
      {
        "x": 280,
        "y": 290,
        "r": 15
      }
    ],
    "panels": [],
    "segments": []
  },
  {
    "id": "original-17",
    "level": 17,
    "name": "Triple poste",
    "hint": "Tres postes verticales entre dos rampas",
    "circles": [
      {
        "x": 390,
        "y": 60,
        "r": 15
      },
      {
        "x": 390,
        "y": 180,
        "r": 15
      },
      {
        "x": 390,
        "y": 120,
        "r": 15
      }
    ],
    "panels": [
      {
        "x": 443.5,
        "y": 128.0,
        "w": 133,
        "h": 24,
        "rotation": 29.9991584
      },
      {
        "x": 200.5,
        "y": 125.0,
        "w": 133,
        "h": 24,
        "rotation": 149.9993341
      }
    ],
    "segments": []
  },
  {
    "id": "original-18",
    "level": 18,
    "name": "Rampa izquierda",
    "hint": "Una barra diagonal inclinada hacia la izquierda",
    "circles": [],
    "panels": [
      {
        "x": 323.5,
        "y": 98.0,
        "w": 133,
        "h": 24,
        "rotation": 149.9993341
      }
    ],
    "segments": []
  },
  {
    "id": "original-19",
    "level": 19,
    "name": "Rampa derecha",
    "hint": "Una barra diagonal inclinada hacia la derecha",
    "circles": [],
    "panels": [
      {
        "x": 327.5,
        "y": 99.0,
        "w": 133,
        "h": 24,
        "rotation": 32.4833133
      }
    ],
    "segments": []
  },
  {
    "id": "original-20",
    "level": 20,
    "name": "Postes de esquina",
    "hint": "Dos grandes rebotadores junto a las esquinas altas",
    "circles": [
      {
        "x": 110,
        "y": 70,
        "r": 70
      },
      {
        "x": 710,
        "y": 80,
        "r": 70
      }
    ],
    "panels": [],
    "segments": []
  }
];

export const originalArenaLayout = (id: ArenaId): OriginalArenaLayout =>
  ORIGINAL_ARENA_LAYOUTS.find((layout) => layout.id === id) ?? ORIGINAL_ARENA_LAYOUTS[0]!;

/** Seeded selection covers every original championship pitch. */
export function randomOriginalArena(seed: number): ArenaId {
  const value = Math.abs(Math.imul(seed ^ 0x9e3779b9, 2654435761)) >>> 0;
  return ORIGINAL_ARENA_LAYOUTS[value % ORIGINAL_ARENA_LAYOUTS.length]!.id;
}
