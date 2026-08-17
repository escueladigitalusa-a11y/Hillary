"use client";

import { useOptimistic, useTransition } from "react";
import { marcarHabito } from "@/lib/actions";
import type { HabitoHoy } from "@/lib/queries";

/**
 * Hábitos de hoy, agrupados por empresa.
 *
 * Antes eran círculos que parecían casillas pero no respondían al clic, y
 * la lista plana repetía "Publicar historias" dos veces sin decir por qué.
 * Arreglos 03 y 07.
 */
export function ListaHabitos({
  habitos,
  mostrarEmpresa,
}: {
  habitos: HabitoHoy[];
  /** En vista global sí; dentro de una empresa sobra. */
  mostrarEmpresa: boolean;
}) {
  const [optimistas, marcarOptimista] = useOptimistic(
    habitos,
    (estado, { id, hecho }: { id: string; hecho: boolean }) =>
      estado.map((h) => (h.id === id ? { ...h, hechoHoy: hecho } : h)),
  );
  const [, startTransition] = useTransition();

  const hechos = optimistas.filter((h) => h.hechoHoy).length;

  function alternar(h: HabitoHoy) {
    startTransition(async () => {
      marcarOptimista({ id: h.id, hecho: !h.hechoHoy });
      await marcarHabito(h.id, !h.hechoHoy);
    });
  }

  if (optimistas.length === 0) {
    return (
      <p className="text-[13.5px] text-ws-ink-muted">
        Sin hábitos definidos aquí.
      </p>
    );
  }

  // Agrupar por empresa conservando el orden de llegada
  const grupos = new Map<string, HabitoHoy[]>();
  for (const h of optimistas) {
    const clave = h.workspaceName || "Sin empresa";
    grupos.set(clave, [...(grupos.get(clave) ?? []), h]);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="tabular text-[12.5px] text-ws-ink-muted">
        {hechos} de {optimistas.length} hechos hoy
      </p>

      {[...grupos].map(([empresa, items]) => (
        <div key={empresa}>
          {mostrarEmpresa && (
            <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-ws-ink-muted">
              {empresa}
            </p>
          )}
          <ul className="flex flex-col">
            {items.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  onClick={() => alternar(h)}
                  aria-pressed={h.hechoHoy}
                  className="flex w-full items-center gap-3 rounded-[var(--radius-ws)] px-1.5 py-2
                             text-left transition-colors hover:bg-ws-surface-3"
                >
                  <span
                    aria-hidden
                    className="grid size-[19px] shrink-0 place-items-center rounded-full border text-[11px] font-bold transition-colors"
                    style={{
                      borderColor: h.hechoHoy
                        ? "var(--ws-success)"
                        : "var(--ws-line)",
                      background: h.hechoHoy
                        ? "var(--ws-success)"
                        : "transparent",
                      color: "var(--ws-bg)",
                    }}
                  >
                    {h.hechoHoy ? "✓" : ""}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className="block truncate text-[13.5px]"
                      style={{
                        color: h.hechoHoy
                          ? "var(--ws-ink-muted)"
                          : "var(--ws-ink)",
                        textDecoration: h.hechoHoy ? "line-through" : undefined,
                      }}
                    >
                      {h.name}
                    </span>
                    <span className="text-[10.5px] text-ws-ink-muted">
                      {h.cadencia}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
