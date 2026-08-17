"use client";

import { useOptimistic, useTransition } from "react";
import { useResolver } from "@/components/layout/app-shell";
import { completarTarea } from "@/lib/actions";
import { priorityScore, urgency, type Scoreable } from "@/lib/priority";

export interface TareaVisible extends Scoreable {
  id: string;
  title: string;
  workspaceSlug: string;
  /** true cuando tú fijaste importancia y fecha; falso si nació por defecto. */
  clasificada: boolean;
  estimateMin: number | null;
}

/**
 * Traduce la puntuación a lenguaje. Un "3.0" suelto no le dice nada a
 * nadie; "prioridad media" sí. Arreglo 05.
 */
function comoTexto(s: number): { etiqueta: string; color: string } {
  if (s >= 6) return { etiqueta: "alta", color: "var(--ws-critical)" };
  if (s >= 3.5) return { etiqueta: "media", color: "var(--ws-warning)" };
  return { etiqueta: "baja", color: "var(--ws-ink-muted)" };
}

export function ListaTareas({
  tareas,
  mostrarEmpresa,
}: {
  tareas: TareaVisible[];
  mostrarEmpresa: boolean;
}) {
  const resolver = useResolver();
  const [optimistas, completar] = useOptimistic(tareas, (estado, id: string) =>
    estado.filter((t) => t.id !== id),
  );
  const [, startTransition] = useTransition();

  if (optimistas.length === 0) {
    return (
      <p className="py-6 text-center text-[13.5px] text-ws-ink-muted">
        Nada pendiente aquí.
      </p>
    );
  }

  return (
    <ol className="flex flex-col gap-2">
      {optimistas.map((t, i) => {
        const s = priorityScore(t);
        const p = comoTexto(s);
        const vencida = t.dueAt !== null && urgency(t.dueAt) === 10;
        const empresa = resolver(t.workspaceSlug);

        return (
          <li
            key={t.id}
            className="flex items-start gap-3 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2 p-3.5"
          >
            <button
              type="button"
              aria-label={`Completar: ${t.title}`}
              onClick={() =>
                startTransition(async () => {
                  completar(t.id);
                  await completarTarea(t.id, true);
                })
              }
              className="mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full border
                         border-ws-line transition-colors hover:border-ws-success"
            />

            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold text-ws-ink">
                {t.title}
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] uppercase tracking-[0.08em] text-ws-ink-muted">
                {mostrarEmpresa && (
                  <>
                    <span
                      className="size-1.5 rounded-full"
                      style={{ background: empresa.chip }}
                      aria-hidden
                    />
                    {empresa.name}
                    <span aria-hidden>·</span>
                  </>
                )}
                <span style={{ color: p.color }}>prioridad {p.etiqueta}</span>

                {t.dueAt && (
                  <>
                    <span aria-hidden>·</span>
                    <span
                      style={{
                        color: vencida ? "var(--ws-critical)" : undefined,
                      }}
                    >
                      {vencida ? "vencida" : "vence"}{" "}
                      {t.dueAt.toLocaleDateString("es", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </>
                )}

                {/* Sin fecha ni clasificar: se dice, no se inventa un cuadrante */}
                {!t.dueAt && (
                  <>
                    <span aria-hidden>·</span>
                    <span>sin fecha</span>
                  </>
                )}

                {t.estimateMin && (
                  <>
                    <span aria-hidden>·</span>
                    <span className="tabular">
                      {t.estimateMin >= 60
                        ? `${Math.round((t.estimateMin / 60) * 10) / 10} h`
                        : `${t.estimateMin} min`}
                    </span>
                  </>
                )}
              </span>
            </span>

            <span
              className="tabular mt-0.5 shrink-0 text-[11px] text-ws-ink-muted"
              title={`Puntuación ${s.toFixed(1)} sobre impacto, importancia, urgencia y esfuerzo`}
            >
              {i + 1}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
