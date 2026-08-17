"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import { useResolver, useWorkspace } from "@/components/layout/app-shell";
import { completarTarea } from "@/lib/actions";
import { cargaEnHoras, priorityScore, urgency } from "@/lib/priority";
import type { TareaHoy } from "@/lib/queries";

type Filtro = "abiertas" | "hoy" | "vencidas" | "hechas" | "todas";

const FILTROS: { id: Filtro; etiqueta: string }[] = [
  { id: "abiertas", etiqueta: "Abiertas" },
  { id: "hoy", etiqueta: "Hoy" },
  { id: "vencidas", etiqueta: "Vencidas" },
  { id: "hechas", etiqueta: "Hechas" },
  { id: "todas", etiqueta: "Todas" },
];

function prioridadTexto(s: number) {
  if (s >= 6) return { t: "alta", c: "var(--ws-critical)" };
  if (s >= 3.5) return { t: "media", c: "var(--ws-warning)" };
  return { t: "baja", c: "var(--ws-ink-muted)" };
}

/**
 * Pantalla de Tareas — arreglo 17.
 *
 * Hasta ahora solo se veían tres. Capturar veinte y poder consultar tres
 * convierte el sistema en un agujero: entra todo y no sale nada.
 */
export function TablaTareas({ tareas }: { tareas: TareaHoy[] }) {
  const ws = useWorkspace();
  const resolver = useResolver();
  const global = ws.slug === "hillary";
  const [filtro, setFiltro] = useState<Filtro>("abiertas");
  const [busqueda, setBusqueda] = useState("");

  const [optimistas, alternar] = useOptimistic(
    tareas,
    (estado, { id, hecha }: { id: string; hecha: boolean }) =>
      estado.map((t) =>
        t.id === id ? { ...t, status: hecha ? "done" : "pending" } : t,
      ),
  );
  const [, startTransition] = useTransition();

  const visibles = useMemo(() => {
    const hoyISO = new Date().toLocaleDateString("en-CA", {
      timeZone: "America/New_York",
    });

    return optimistas
      .filter((t) => (global ? true : t.workspaceSlug === ws.slug))
      .filter((t) => {
        const hecha = t.status === "done" || t.status === "cancelled";
        const vence = t.due_at ? new Date(t.due_at) : null;

        switch (filtro) {
          case "abiertas":
            return !hecha;
          case "hechas":
            return hecha;
          case "vencidas":
            return !hecha && vence !== null && urgency(vence) === 10;
          case "hoy":
            return (
              !hecha &&
              vence !== null &&
              vence.toLocaleDateString("en-CA", {
                timeZone: "America/New_York",
              }) === hoyISO
            );
          default:
            return true;
        }
      })
      .filter((t) =>
        busqueda.trim()
          ? t.title.toLowerCase().includes(busqueda.trim().toLowerCase())
          : true,
      )
      .sort((a, b) => {
        const sa = priorityScore({
          ...a,
          dueAt: a.due_at ? new Date(a.due_at) : null,
          createdAt: a.created_at ? new Date(a.created_at) : null,
        });
        const sb = priorityScore({
          ...b,
          dueAt: b.due_at ? new Date(b.due_at) : null,
          createdAt: b.created_at ? new Date(b.created_at) : null,
        });
        return sb - sa;
      });
  }, [optimistas, filtro, busqueda, global, ws.slug]);

  const carga = cargaEnHoras(visibles.map((t) => t.estimate_min));

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Filtro"
        >
          {FILTROS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filtro === f.id}
              onClick={() => setFiltro(f.id)}
              className="rounded-full border px-3 py-1.5 text-[13px] transition-colors"
              style={{
                borderColor:
                  filtro === f.id ? "var(--ws-accent)" : "var(--ws-line)",
                background:
                  filtro === f.id ? "var(--ws-accent-soft)" : "transparent",
                color: filtro === f.id ? "var(--ws-accent)" : "var(--ws-ink-2)",
              }}
            >
              {f.etiqueta}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar…"
          aria-label="Buscar tareas"
          className="min-w-0 flex-1 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2
                     px-3 py-1.5 text-[14px] text-ws-ink placeholder:text-ws-ink-muted
                     focus:border-ws-accent focus:outline-none sm:max-w-[240px]"
        />
      </div>

      <p className="mb-3 text-[12.5px] text-ws-ink-muted">
        {visibles.length} {visibles.length === 1 ? "tarea" : "tareas"}
        {carga.horas > 0 && ` · ≈ ${carga.horas} h estimadas`}
        {carga.sinEstimar > 0 && ` · ${carga.sinEstimar} sin estimar`}
      </p>

      {visibles.length === 0 ? (
        <div className="pane p-7 text-center">
          <p className="text-[14.5px] text-ws-ink-2">
            {busqueda
              ? `Nada coincide con «${busqueda}».`
              : "Nada aquí con este filtro."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {visibles.map((t) => {
            const hecha = t.status === "done" || t.status === "cancelled";
            const vence = t.due_at ? new Date(t.due_at) : null;
            const creada = t.created_at ? new Date(t.created_at) : null;
            const p = prioridadTexto(
              priorityScore({ ...t, dueAt: vence, createdAt: creada }),
            );
            const vencida = !hecha && vence !== null && urgency(vence) === 10;
            const empresa = resolver(t.workspaceSlug);

            return (
              <li
                key={t.id}
                className="flex items-start gap-3 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2 px-3.5 py-3"
              >
                <button
                  type="button"
                  aria-label={hecha ? `Reabrir: ${t.title}` : `Completar: ${t.title}`}
                  aria-pressed={hecha}
                  onClick={() =>
                    startTransition(async () => {
                      alternar({ id: t.id, hecha: !hecha });
                      await completarTarea(t.id, !hecha);
                    })
                  }
                  className="mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full border text-[11px] font-bold transition-colors"
                  style={{
                    borderColor: hecha ? "var(--ws-success)" : "var(--ws-line)",
                    background: hecha ? "var(--ws-success)" : "transparent",
                    color: "var(--ws-bg)",
                  }}
                >
                  {hecha ? "✓" : ""}
                </button>

                <span className="min-w-0 flex-1">
                  <span
                    className="block text-[14px] font-semibold"
                    style={{
                      color: hecha ? "var(--ws-ink-muted)" : "var(--ws-ink)",
                      textDecoration: hecha ? "line-through" : undefined,
                    }}
                  >
                    {t.title}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] uppercase tracking-[0.08em] text-ws-ink-muted">
                    {global && (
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
                    {!hecha && <span style={{ color: p.c }}>prioridad {p.t}</span>}
                    {vence && (
                      <>
                        <span aria-hidden>·</span>
                        <span
                          style={{
                            color: vencida ? "var(--ws-critical)" : undefined,
                          }}
                        >
                          {vencida ? "vencida " : "vence "}
                          {vence.toLocaleDateString("es", {
                            day: "numeric",
                            month: "short",
                            timeZone: "America/New_York",
                          })}
                        </span>
                      </>
                    )}
                    {t.estimate_min && (
                      <>
                        <span aria-hidden>·</span>
                        <span className="tabular">
                          {t.estimate_min >= 60
                            ? `${Math.round((t.estimate_min / 60) * 10) / 10} h`
                            : `${t.estimate_min} min`}
                        </span>
                      </>
                    )}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
