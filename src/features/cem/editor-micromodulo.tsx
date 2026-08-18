"use client";

import { useState, useTransition } from "react";
import { borrarNodo, guardarNodo } from "./actions";
import type { Nodo } from "./tipos";

const campo =
  "w-full rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-3 px-3 py-2 " +
  "text-[14px] text-ws-ink placeholder:text-ws-ink-muted focus:border-ws-accent focus:outline-none";

const etiqueta =
  "mb-1 block text-[10.5px] font-bold uppercase tracking-[0.09em] text-ws-ink-muted";

/**
 * Editor de micromódulo.
 *
 * Título, duración, contenido, multimedia con notas y guion de vídeo
 * plegable. El guion va plegado porque es lo más largo y no siempre se
 * está escribiendo: abierto por defecto empujaría todo lo demás fuera
 * de pantalla.
 *
 * Guardar es explícito. En un campo de guion, autoguardar mientras se
 * escribe genera versiones a medias y sustos.
 */
export function EditorMicromodulo({
  programId,
  nodo,
}: {
  programId: string;
  nodo: Nodo;
}) {
  const [abierto, setAbierto] = useState(false);
  const [guionAbierto, setGuionAbierto] = useState(false);
  const [sucio, setSucio] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [, startTransition] = useTransition();

  const [v, setV] = useState({
    title: nodo.title,
    duration_min: nodo.duration_min ?? 0,
    content: nodo.content ?? "",
    media_url: nodo.media_url ?? "",
    media_notes: nodo.media_notes ?? "",
    video_script: nodo.video_script ?? "",
    content_ready: nodo.content_ready,
  });

  function set<K extends keyof typeof v>(k: K, valor: (typeof v)[K]) {
    setV((s) => ({ ...s, [k]: valor }));
    setSucio(true);
    setGuardado(false);
  }

  function guardar() {
    startTransition(async () => {
      await guardarNodo(programId, nodo.id, {
        ...v,
        duration_min: v.duration_min || null,
      });
      setSucio(false);
      setGuardado(true);
    });
  }

  return (
    <li className="rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2">
      <div className="flex items-center gap-2.5 p-3">
        <button
          type="button"
          onClick={() => setAbierto((a) => !a)}
          aria-expanded={abierto}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span
            aria-hidden
            className="shrink-0 text-[11px] text-ws-ink-muted transition-transform"
            style={{ transform: abierto ? "rotate(90deg)" : undefined }}
          >
            ▶
          </span>
          <span className="min-w-0 flex-1 truncate text-[14px] text-ws-ink">
            {v.title || "Micromódulo sin título"}
          </span>
        </button>

        <span className="tabular shrink-0 text-[12px] text-ws-ink-muted">
          {v.duration_min ? `${v.duration_min} min` : "sin duración"}
        </span>

        {v.content_ready && (
          <span
            className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]"
            style={{
              background: "color-mix(in srgb, var(--ws-success) 16%, transparent)",
              color: "var(--ws-success)",
            }}
          >
            listo
          </span>
        )}
      </div>

      {abierto && (
        <div className="flex flex-col gap-3.5 border-t border-ws-line p-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_130px]">
            <div>
              <label className={etiqueta} htmlFor={`t-${nodo.id}`}>
                Título
              </label>
              <input
                id={`t-${nodo.id}`}
                className={campo}
                value={v.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </div>
            <div>
              <label className={etiqueta} htmlFor={`d-${nodo.id}`}>
                Duración (min)
              </label>
              <input
                id={`d-${nodo.id}`}
                type="number"
                min={0}
                className={`${campo} tabular`}
                value={v.duration_min}
                onChange={(e) => set("duration_min", Number(e.target.value))}
              />
            </div>
          </div>

          <div>
            <label className={etiqueta} htmlFor={`c-${nodo.id}`}>
              Contenido
            </label>
            <textarea
              id={`c-${nodo.id}`}
              rows={5}
              className={`${campo} resize-y leading-relaxed`}
              placeholder="Lo que se enseña en este micromódulo…"
              value={v.content}
              onChange={(e) => set("content", e.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={etiqueta} htmlFor={`m-${nodo.id}`}>
                Contenido multimedia
              </label>
              <input
                id={`m-${nodo.id}`}
                className={campo}
                placeholder="Enlace al vídeo, audio o material"
                value={v.media_url}
                onChange={(e) => set("media_url", e.target.value)}
              />
            </div>
            <div>
              <label className={etiqueta} htmlFor={`mn-${nodo.id}`}>
                Notas del multimedia
              </label>
              <input
                id={`mn-${nodo.id}`}
                className={campo}
                placeholder="Qué falta, qué revisar…"
                value={v.media_notes}
                onChange={(e) => set("media_notes", e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-[var(--radius-ws)] border border-ws-line">
            <button
              type="button"
              onClick={() => setGuionAbierto((g) => !g)}
              aria-expanded={guionAbierto}
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left"
            >
              <span
                aria-hidden
                className="text-[11px] text-ws-ink-muted transition-transform"
                style={{ transform: guionAbierto ? "rotate(90deg)" : undefined }}
              >
                ▶
              </span>
              <span className="flex-1 text-[13px] font-semibold text-ws-ink-2">
                Guion de vídeo
              </span>
              <span className="tabular text-[11.5px] text-ws-ink-muted">
                {v.video_script
                  ? `${v.video_script.trim().split(/\s+/).length} palabras`
                  : "vacío"}
              </span>
            </button>

            {guionAbierto && (
              <div className="border-t border-ws-line p-3">
                <textarea
                  rows={14}
                  aria-label="Guion de vídeo"
                  className={`${campo} resize-y font-mono text-[13px] leading-relaxed`}
                  placeholder={"[00:00] Gancho\n\n[00:30] Desarrollo\n\n[05:00] Cierre y llamada a la acción"}
                  value={v.video_script}
                  onChange={(e) => set("video_script", e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-[13px] text-ws-ink-2">
              <input
                type="checkbox"
                checked={v.content_ready}
                onChange={(e) => set("content_ready", e.target.checked)}
              />
              Contenido terminado
            </label>

            <button
              type="button"
              onClick={guardar}
              disabled={!sucio}
              className="ml-auto rounded-[var(--radius-ws)] bg-ws-accent px-4 py-2 text-[13.5px] font-semibold
                         text-ws-accent-contrast transition-opacity hover:opacity-90
                         disabled:cursor-default disabled:opacity-40"
            >
              Guardar cambios
            </button>

            <button
              type="button"
              onClick={() => {
                if (confirm(`¿Borrar «${v.title}»?`)) {
                  startTransition(() => borrarNodo(programId, nodo.id));
                }
              }}
              className="text-[13px] text-ws-ink-muted underline-offset-2 hover:underline"
            >
              Borrar
            </button>
          </div>

          <p
            className="min-h-[16px] text-[12px]"
            role="status"
            aria-live="polite"
            style={{ color: "var(--ws-success)" }}
          >
            {guardado && !sucio ? "Cambios guardados" : ""}
            {sucio ? (
              <span style={{ color: "var(--ws-warning)" }}>Sin guardar</span>
            ) : null}
          </p>
        </div>
      )}
    </li>
  );
}
