"use client";

import { Check, ClipboardCopy, ClipboardPaste } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useInlineEditing } from "@/components/inline-editing/InlineEditingProvider";
import { buildRoundResultsPrompt, reviewRoundResults } from "@/lib/jornada-results-assistant";
import type { JornadaRoundJsonPayload } from "@/lib/jornada-round-json";

type Props = {
  currentData: JornadaRoundJsonPayload;
  roundLabel: string;
  onResult: (id: string, score: { status: "finished"; homeScore: number; awayScore: number }) => void;
  children: ReactNode;
};

const primary = "inline-flex items-center justify-center gap-2 rounded-full bg-[#214C9B] px-4 py-2 text-xs font-bold text-white hover:bg-[#173a78] disabled:cursor-not-allowed disabled:opacity-50";
const secondary = "inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#214C9B] hover:bg-blue-50";
const input = "mt-2 block w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-xs font-normal text-slate-800 focus:border-[#214C9B]";

export function JornadaResultsAssistant({ currentData, roundLabel, onResult, children }: Props) {
  const { isSiteEditor, canEdit, editMode } = useInlineEditing();
  const [open, setOpen] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">("idle");
  const [reply, setReply] = useState("");
  const [applied, setApplied] = useState(0);
  const [revision, setRevision] = useState(0);

  if (!canEdit || !editMode) return null;
  if (!isSiteEditor || !currentData.partidos.length) return children;

  const review = reply.trim() ? reviewRoundResults(reply, currentData) : null;
  const changes = review?.ok ? review.changes : [];
  const copy = async () => {
    setOpen(true);
    setApplied(0);
    try {
      await navigator.clipboard.writeText(buildRoundResultsPrompt(currentData));
      setCopyState("copied");
    } catch {
      setCopyState("manual");
    }
  };

  const close = () => {
    setOpen(false);
    setReply("");
    setCopyState("idle");
  };

  const apply = () => {
    if (!changes.length) return;
    for (const { id, homeScore, awayScore } of changes) {
      onResult(id, { status: "finished", homeScore, awayScore });
    }
    setApplied(changes.length);
    // El editor manual de cantera se abre con los datos actuales.
    setRevision((value) => value + 1);
    close();
  };

  return (
    <div className="space-y-3">
      <section aria-label="Resultados desde una foto" className="rounded-2xl border border-[#214C9B]/20 bg-blue-50/60 p-4 text-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-[#173a78]">Resultados desde una foto</h3>
            <p className="mt-1 text-xs text-slate-600">{roundLabel} · Grupo {currentData.grupo} · {currentData.partidos.length} partidos</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} onClick={copy}>
              {copyState === "copied" ? <Check size={16} /> : <ClipboardCopy size={16} />}
              {copyState === "copied" ? "Guía y JSON copiados" : "Copiar guía + JSON"}
            </button>
            {!open && (
              <button type="button" className={secondary} onClick={() => { setOpen(true); setApplied(0); }}>
                <ClipboardPaste size={16} /> Pegar respuesta
              </button>
            )}
          </div>
        </div>
        {applied > 0 && (
          <p role="status" className="mt-2 text-xs font-bold text-emerald-700">
            {applied === 1 ? "1 resultado aplicado" : `${applied} resultados aplicados`}
          </p>
        )}
        {open && (
          <div className="mt-3 space-y-3 border-t border-blue-100 pt-3 text-sm">
            {copyState === "manual" && (
              <label className="block font-semibold text-amber-900">
                El navegador ha bloqueado la copia. Selecciona este texto y cópialo manualmente.
                <textarea className={input} rows={5} readOnly onFocus={(event) => event.target.select()} value={buildRoundResultsPrompt(currentData)} />
              </label>
            )}
            <p>Pega la guía y el JSON en la IA junto con la foto. Trae aquí su respuesta y revisa los marcadores antes de aplicarlos.</p>
            <label className="block font-bold">
              Respuesta de la IA
              <textarea
                className={input}
                rows={5}
                spellCheck={false}
                placeholder="Pega aquí el JSON completo…"
                value={reply}
                onChange={(event) => setReply(event.target.value)}
              />
            </label>
            {review && !review.ok && <p role="alert" className="font-semibold text-red-800">{review.error} No se ha aplicado ningún cambio.</p>}
            {review?.ok && !changes.length && <p role="status">No hay marcadores nuevos ni corregidos.</p>}
            {changes.length > 0 && (
              <ul aria-label="Cambios de marcador" className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-3">
                {changes.map(({ id, local, visitante, before, homeScore, awayScore }) => (
                  <li key={id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>{local} – {visitante}</span>
                    <span className="whitespace-nowrap tabular-nums text-slate-600">{before} → <strong className="text-[#173a78]">{homeScore}–{awayScore}</strong></span>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primary} disabled={!changes.length} onClick={apply}>
                {changes.length === 1 ? "Aplicar 1 resultado" : changes.length ? `Aplicar ${changes.length} resultados` : "Aplicar resultados"}
              </button>
              <button type="button" className={secondary} onClick={close}>Cancelar</button>
            </div>
          </div>
        )}
      </section>
      <div key={revision} hidden={open}>{children}</div>
    </div>
  );
}
