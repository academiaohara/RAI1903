import assert from "node:assert/strict";
import { buildRoundResultsPrompt, reviewRoundResults } from "../lib/jornada-results-assistant";
import type { JornadaRoundJsonPayload } from "../lib/jornada-round-json";

const current: JornadaRoundJsonPayload = {
  jornada: 7,
  grupo: "1",
  partidos: [
    {
      id: "007-A",
      fecha: "2026-10-10",
      hora: "16:30",
      local_id: "real-aviles",
      local: "Real Avilés",
      visitante_id: "sd-mosconia",
      visitante: "SD Mosconia",
      estado: "programado",
    },
    {
      id: "007-B",
      fecha: "2026-10-09",
      local_id: "langreo",
      local: "UP Langreo",
      visitante_id: "marino",
      visitante: "Marino de Luanco",
      estado: "finalizado",
      goles_local: 1,
      goles_visitante: 0,
      goleadores: [{ lado: "local", jugador: "delantero-9", minuto: 42 }],
    },
  ],
};
const original = structuredClone(current);
const [pending, finished] = current.partidos;
const scored = { ...pending, estado: "finalizado", goles_local: 0, goles_visitante: 2 };
const response = { ...current, partidos: [scored, finished] };

const prompt = buildRoundResultsPrompt(current);
assert.ok(
  prompt.includes(JSON.stringify(current, null, 2)) || prompt.includes(JSON.stringify(current)),
  "La guía debe incluir el JSON completo de la jornada",
);

for (const awayScore of [2, 0]) {
  const partidos = [{ ...scored, goles_visitante: awayScore }, finished];
  const review = reviewRoundResults(JSON.stringify({ ...current, partidos }), current);
  assert.equal(review.ok, true);
  assert.equal(review.changes.length, 1);
  const { before, ...change } = review.changes[0];
  assert.equal(typeof before, "string");
  assert.deepEqual(change, {
    id: pending.id,
    local: pending.local,
    visitante: pending.visitante,
    homeScore: 0,
    awayScore,
  });
}

function reject(text: string) {
  const review = reviewRoundResults(text, current);
  assert.equal(review.ok, false, `Se aceptó una respuesta incorrecta: ${text}`);
  assert.ok(review.error.trim());
}

for (const text of ["", "{", "null", "[]", "{}", '{"partidos":[null]}', "Resultados de hoy"]) {
  reject(text);
}

for (const patch of [
  { jornada: 8 },
  { grupo: "2" },
  { notas: "campo extra" },
  { partidos: [finished, scored] },
  { partidos: [scored] },
  { partidos: [scored, scored] },
  { partidos: [scored, finished, { ...scored, id: "007-C" }] },
  { partidos: [scored, null] },
  { partidos: [scored, { ...finished, goleadores: undefined }] },
  { partidos: [scored, { ...finished, goleadores: [{ ...finished.goleadores?.[0], minuto: 43 }] }] },
  { partidos: [scored, { ...finished, estado: "programado", goles_local: undefined, goles_visitante: undefined }] },
]) {
  reject(JSON.stringify({ ...response, ...patch }));
}

for (const patch of [
  { id: "7-A" },
  { id: undefined },
  { local_id: "aviles" },
  { visitante_id: "mosconia" },
  { local: "Avilés" },
  { visitante: "Otro equipo" },
  { local: pending.visitante, local_id: pending.visitante_id, visitante: pending.local, visitante_id: pending.local_id },
  { fecha: "2026-10-11" },
  { hora: undefined },
  { hora: "19:00" },
  { goleadores: [{ lado: "visitante", jugador: "inventado", minuto: 23 }] },
  { estadio: "campo extra" },
  { estado: "programado" },
  { estado: "finished" },
  { estado: undefined },
]) {
  reject(JSON.stringify({ ...current, partidos: [{ ...scored, ...patch }, finished] }));
}

for (const key of ["goles_local", "goles_visitante"]) {
  for (const value of [undefined, null, "2", false, -1, 1.5, [], {}]) {
    reject(JSON.stringify({ ...current, partidos: [{ ...scored, [key]: value }, finished] }));
  }
}

assert.deepEqual(current, original, "La revisión debe dejar intactos los datos originales");
console.log("verify-jornada-results-assistant: ok");
