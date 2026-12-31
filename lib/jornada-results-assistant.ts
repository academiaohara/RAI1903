import type { JornadaRoundJsonPayload } from "./jornada-round-json";

export function buildRoundResultsPrompt(currentData: JornadaRoundJsonPayload): string {
  return [
    "Actualiza el JSON de esta jornada con los resultados finales de la foto adjunta.",
    "Devuelve únicamente el objeto JSON completo y válido, sin Markdown ni explicaciones.",
    "1. Busca cada partido por los dos equipos y respeta quién juega de local y de visitante. El orden de la foto puede ser distinto.",
    "2. Usa solo marcadores finales que se lean claramente. Si falta un partido, hay dudas, sigue en juego o se ha aplazado, déjalo intacto. No confundas horas con resultados. Nunca inventes datos.",
    '3. Solo puedes cambiar "estado" a "finalizado" y añadir o actualizar "goles_local" y "goles_visitante". Escribe ambos como enteros no negativos sin comillas, incluso en un 0-0.',
    "4. Conserva exactamente jornada, grupo, número y orden de partidos. No añadas, borres ni reordenes partidos.",
    "5. Copia sin cambios id, local_id, visitante_id, local, visitante, fecha, hora (también al finalizar), goleadores y todos los demás campos. No corrijas nombres ni regeneres IDs.",
    "6. Antes de responder comprueba partido a partido que solo has cambiado los tres campos permitidos y que cada marcador corresponde a ese cruce.",
    "",
    JSON.stringify(currentData, null, 2),
  ].join("\n");
}

type ResultChange = {
  id: string;
  local: string;
  visitante: string;
  before: string;
  homeScore: number;
  awayScore: number;
};

type ResultsReview = { ok: false; error: string } | { ok: true; changes: ResultChange[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// El orden de las claves de un objeto no importa, el de los partidos y goles sí.
function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => sameJson(item, b[index]));
  }
  if (!isRecord(a) || !isRecord(b)) return false;
  return Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((key) => Object.hasOwn(b, key) && sameJson(a[key], b[key]));
}

function isScore(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

const resultFields = new Set(["estado", "goles_local", "goles_visitante"]);

// El importador manual permite editar equipos y fechas. Aquí nunca se pasa la
// respuesta al importador, solo se devuelven marcadores con los IDs originales.
export function reviewRoundResults(text: string, currentData: JornadaRoundJsonPayload): ResultsReview {
  let parsed: unknown;
  try {
    const trimmed = text.trim();
    const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    parsed = JSON.parse(fenced?.[1] ?? trimmed);
  } catch {
    return { ok: false, error: "Pega solo el JSON completo que te devolvió la IA." };
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.partidos)) {
    return { ok: false, error: "Falta la lista de partidos de la jornada." };
  }
  if (parsed.jornada !== currentData.jornada || parsed.grupo !== currentData.grupo ||
      Object.keys(parsed).some((key) => !["jornada", "grupo", "partidos"].includes(key))) {
    return { ok: false, error: "La jornada, el grupo o las claves del JSON no coinciden con el original." };
  }
  if (!currentData.partidos.length || parsed.partidos.length !== currentData.partidos.length) {
    return { ok: false, error: `Se esperaban ${currentData.partidos.length} partidos. Revisa la jornada completa.` };
  }

  const changes: ResultChange[] = [];
  const seen = new Set<string>();
  for (const [index, original] of currentData.partidos.entries()) {
    const candidate = parsed.partidos[index];
    const { id, local, visitante } = original;
    const match = `${local} – ${visitante}`;
    if (!isRecord(candidate) || !id || candidate.id !== id || seen.has(id)) {
      return { ok: false, error: `${match} · Revisa el ID y el orden. El partido ${index + 1} debe tener el ID «${id}».` };
    }
    seen.add(id);
    const fields: Record<string, unknown> = original;
    for (const key of new Set([...Object.keys(fields), ...Object.keys(candidate)])) {
      if (!resultFields.has(key) && !sameJson(fields[key], candidate[key])) {
        return { ok: false, error: `${match} · Ha cambiado «${key}». Conserva el valor original.` };
      }
    }

    const { estado, goles_local: homeScore, goles_visitante: awayScore } = candidate;
    if (original.estado === "programado" && estado === "programado" &&
        homeScore === undefined && awayScore === undefined) continue;
    if (estado !== "finalizado" || !isScore(homeScore) || !isScore(awayScore)) {
      return { ok: false, error: `${match} · Se requiere «finalizado» y dos goles enteros de cero o más. Si sigue pendiente, conserva el partido original.` };
    }
    if (original.estado === "finalizado" && homeScore === original.goles_local &&
        awayScore === original.goles_visitante) continue;
    const goals = original.goleadores ?? [];
    const homeGoals = goals.filter((goal) => goal.lado === "local").length;
    if (homeScore < homeGoals || awayScore < goals.length - homeGoals) {
      return { ok: false, error: `${match} · El marcador tiene menos goles que los goleadores registrados.` };
    }
    const before = original.estado === "programado"
      ? "Pendiente"
      : `${original.goles_local}–${original.goles_visitante}`;
    changes.push({ id, local, visitante, before, homeScore, awayScore });
  }
  return { ok: true, changes };
}
