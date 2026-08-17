"use client";

import { MetricCard } from "@/components/engines/metric-card";
import { useResolver, useWorkspace } from "@/components/layout/app-shell";
import { QuickAdd } from "@/features/quick-add/quick-add";
import type { HabitoHoy, TareaHoy } from "@/lib/queries";
import { eisenhower, priorityScore, topThree, urgency } from "@/lib/priority";

/**
 * Pantalla Today — flujo 2 de la sección 04.
 * Responde en una sola vista: qué hago hoy, qué es urgente, qué empresa
 * necesita atención, qué hábitos faltan.
 *
 * Datos reales de Supabase. Lo que se ve vacío está vacío de verdad.
 */
export function TodayView({
  tareas,
  habitos,
}: {
  tareas: TareaHoy[];
  habitos: HabitoHoy[];
}) {
  const ws = useWorkspace();
  const resolver = useResolver();
  const isCore = ws.slug === "hillary";

  const conFecha = tareas.map((t) => ({
    ...t,
    dueAt: t.due_at ? new Date(t.due_at) : null,
  }));

  const visibles = isCore
    ? conFecha
    : conFecha.filter((t) => t.workspaceSlug === ws.slug);
  const top = topThree(visibles);
  const vencidas = visibles.filter((t) => t.dueAt && urgency(t.dueAt) === 10);

  const habitosVisibles = isCore
    ? habitos
    : habitos.filter((h) => h.workspaceSlug === ws.slug);

  const sistemaVacio = tareas.length === 0 && habitos.length === 0;

  return (
    <div className="mx-auto max-w-[1100px]">
      <header className="mb-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ws-ink-muted">
          {new Date().toLocaleDateString("es", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
        <h1
          className="mt-1 text-[34px] font-bold leading-[1.05] tracking-[-0.03em] text-ws-ink"
          style={{ fontFamily: "var(--ws-font-display)" }}
        >
          {isCore ? "Todas las empresas" : ws.name}
        </h1>
      </header>

      <QuickAdd />

      {sistemaVacio ? (
        <section className="pane p-7">
          <h2 className="text-[19px] font-bold tracking-[-0.01em] text-ws-ink">
            Tu sistema está montado y vacío
          </h2>
          <p className="mt-2.5 max-w-[62ch] text-[14.5px] leading-relaxed text-ws-ink-2">
            La base de datos responde, tus siete empresas existen y la seguridad
            funciona. Lo que falta es lo tuyo: las tareas, los clientes, el
            dinero y el contenido. Nada de lo que ves aquí es inventado — está
            vacío porque todavía no has metido nada.
          </p>
          <p className="mt-4 text-[13.5px] text-ws-ink-muted">
            El siguiente paso es Quick Add: escribir una idea suelta y que se
            convierta en tarea, proyecto o contenido sin rellenar formularios.
          </p>
        </section>
      ) : (
        <>
          <section className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              label="Tareas abiertas"
              value={String(visibles.length)}
            />
            <MetricCard
              label="Vencidas"
              value={String(vencidas.length)}
              tone={vencidas.length > 0 ? "critical" : undefined}
            />
            <MetricCard
              label="Hábitos activos"
              value={String(habitosVisibles.length)}
            />
            <MetricCard
              label={isCore ? "Empresas con tareas" : "Empresa"}
              value={
                isCore
                  ? String(new Set(tareas.map((t) => t.workspaceSlug)).size)
                  : ws.name
              }
            />
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <section className="pane p-5">
              <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-ws-ink-muted">
                Top 3 del día
              </h2>
              <p className="mb-4 text-[12.5px] text-ws-ink-muted">
                Ponderado por impacto e importancia, no por volumen.
              </p>

              {top.length === 0 ? (
                <p className="py-6 text-center text-[13.5px] text-ws-ink-muted">
                  Sin tareas en {ws.name}.
                </p>
              ) : (
                <ol className="flex flex-col gap-2">
                  {top.map((t, i) => {
                    const q = eisenhower(t);
                    const suya = resolver(t.workspaceSlug);
                    return (
                      <li
                        key={t.id}
                        className="flex items-start gap-3 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2 p-3.5"
                      >
                        <span
                          className="tabular mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold"
                          style={{
                            background: "var(--ws-accent)",
                            color: "var(--ws-accent-contrast)",
                          }}
                        >
                          {i + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-semibold text-ws-ink">
                            {t.title}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-2 text-[10.5px] uppercase tracking-[0.08em] text-ws-ink-muted">
                            <span
                              className="size-1.5 rounded-full"
                              style={{ background: suya.chip }}
                              aria-hidden
                            />
                            {suya.name}
                            <span aria-hidden>·</span>
                            <span
                              style={{
                                color:
                                  q === "hacer" ? "var(--ws-critical)" : undefined,
                              }}
                            >
                              {q}
                            </span>
                          </span>
                        </span>
                        <span className="tabular shrink-0 text-[13px] font-semibold text-ws-accent">
                          {priorityScore(t).toFixed(1)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}

              {vencidas.length > 0 && (
                <div
                  className="mt-4 rounded-[var(--radius-ws)] p-3.5"
                  style={{
                    background:
                      "color-mix(in srgb, var(--ws-critical) 12%, transparent)",
                  }}
                >
                  <p
                    className="text-[11px] font-bold uppercase tracking-[0.08em]"
                    style={{ color: "var(--ws-critical)" }}
                  >
                    {vencidas.length} vencida{vencidas.length > 1 ? "s" : ""}
                  </p>
                  {vencidas.map((t) => (
                    <p key={t.id} className="mt-1 text-[13.5px] text-ws-ink">
                      {t.title}
                    </p>
                  ))}
                </div>
              )}
            </section>

            <section className="pane p-5">
              <h2 className="mb-4 text-[11px] font-bold uppercase tracking-[0.08em] text-ws-ink-muted">
                Hábitos de hoy
              </h2>
              {habitosVisibles.length === 0 ? (
                <p className="text-[13.5px] text-ws-ink-muted">
                  Sin hábitos definidos en {ws.name}.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {habitosVisibles.map((h) => (
                    <li key={h.id} className="flex items-center gap-3">
                      <span
                        aria-hidden
                        className="size-5 shrink-0 rounded-full border"
                        style={{ borderColor: "var(--ws-line)" }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] text-ws-ink">
                          {h.name}
                        </span>
                        <span className="text-[10.5px] uppercase tracking-[0.08em] text-ws-ink-muted">
                          {resolver(h.workspaceSlug).name}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
