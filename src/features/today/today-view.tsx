"use client";

import { MetricCard } from "@/components/engines/metric-card";
import { useCambiarEmpresa, useResolver, useWorkspace } from "@/components/layout/app-shell";
import { QuickAdd } from "@/features/quick-add/quick-add";
import { ListaHabitos } from "./lista-habitos";
import { ListaTareas, type TareaVisible } from "./lista-tareas";
import { TarjetasEmpresa } from "./tarjetas-empresa";
import type { HabitoHoy, TareaHoy } from "@/lib/queries";
import { cargaEnHoras, topThree, urgency } from "@/lib/priority";

/**
 * Pantalla Hoy.
 * Responde en una vista: qué hago hoy, qué es urgente, qué empresa
 * necesita atención, qué hábitos faltan.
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
  const cambiar = useCambiarEmpresa();
  const global = ws.slug === "hillary";

  const todas: TareaVisible[] = tareas.map((t) => ({
    id: t.id,
    title: t.title,
    priority: t.priority,
    importance: t.importance,
    impact: t.impact,
    effort: t.effort,
    dueAt: t.due_at ? new Date(t.due_at) : null,
    createdAt: t.created_at ? new Date(t.created_at) : null,
    estimateMin: t.estimate_min,
    workspaceSlug: t.workspaceSlug,
    // Nació por defecto si nadie tocó importancia ni impacto.
    clasificada: t.importance !== 5 || t.impact !== 5,
  }));

  const visibles = global
    ? todas
    : todas.filter((t) => t.workspaceSlug === ws.slug);

  // Arreglo 13: solo los hábitos que hoy tocan según su repetición.
  const habitosVisibles = (
    global ? habitos : habitos.filter((h) => h.workspaceSlug === ws.slug)
  ).filter((h) => h.tocaHoy);

  const vencidas = visibles.filter((t) => t.dueAt && urgency(t.dueAt) === 10);
  // Arreglo 11: en vista global reparte, máximo dos por empresa.
  const top = topThree(visibles, { repartir: global });
  // Arreglo 15: carga en horas, no solo cantidad.
  const carga = cargaEnHoras(visibles.map((t) => t.estimateMin));

  // Qué empresa necesita atención: la que más vencidas acumula.
  // Sustituye a "empresas con tareas", que no respondía a ninguna pregunta.
  const porEmpresa = new Map<string, number>();
  for (const t of vencidas) {
    porEmpresa.set(t.workspaceSlug, (porEmpresa.get(t.workspaceSlug) ?? 0) + 1);
  }
  const peor = [...porEmpresa.entries()].sort((a, b) => b[1] - a[1])[0];

  const hechosHoy = habitosVisibles.filter((h) => h.hechoHoy).length;
  const vacio = visibles.length === 0 && habitosVisibles.length === 0;

  return (
    <div className="mx-auto max-w-[1100px]">
      <header className="mb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ws-ink-muted">
          {new Date().toLocaleDateString("es", {
            weekday: "long",
            day: "numeric",
            month: "long",
            timeZone: "America/New_York",
          })}
        </p>
        <h1
          className="mt-1 text-[36px] font-bold leading-[1.02] tracking-[-0.035em] text-ws-ink"
          style={{ fontFamily: "var(--ws-font-display)" }}
        >
          {global ? "Command Center" : ws.name}
        </h1>
        <div className="mt-3 flex items-center gap-2.5">
          <span
            aria-hidden
            className="h-1 w-10 rounded-full"
            style={{
              background: global ? "var(--ws-accent)" : ws.chip,
              boxShadow: global ? undefined : `0 0 12px ${ws.chip}66`,
            }}
          />
          <span className="text-[12.5px] text-ws-ink-muted">
            {global
              ? "Las siete empresas en una sola pantalla"
              : `${ws.currency} · ${ws.tz.split("/")[1]?.replace("_", " ")}`}
          </span>
        </div>
      </header>

      <QuickAdd />

      {vacio ? (
        <section className="pane p-7">
          <h2 className="text-[19px] font-bold tracking-[-0.01em] text-ws-ink">
            Aquí no hay nada todavía
          </h2>
          <p className="mt-2.5 max-w-[62ch] text-[14.5px] leading-relaxed text-ws-ink-2">
            Escribe algo arriba y aparecerá al instante. Nada de lo que veas en
            esta pantalla es inventado: si está vacío, es que está vacío.
          </p>
        </section>
      ) : (
        <>
          {global && (
            <TarjetasEmpresa
              tareas={todas}
              habitos={habitos}
              onAbrir={cambiar}
            />
          )}

          <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              label="Pendientes"
              value={String(visibles.length)}
              delta={
                carga.horas > 0
                  ? `≈ ${carga.horas} h estimadas`
                  : undefined
              }
            />
            <MetricCard
              label="Vencidas"
              value={String(vencidas.length)}
              delta={vencidas.length > 0 ? "requieren atención" : undefined}
              tone="critical"
            />
            <MetricCard
              label="Hábitos de hoy"
              value={`${hechosHoy} / ${habitosVisibles.length}`}
            />
            <MetricCard
              label="Necesita atención"
              value={peor ? resolver(peor[0]).name : "Ninguna"}
              delta={peor ? `${peor[1]} vencida${peor[1] > 1 ? "s" : ""}` : undefined}
              tone="warning"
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
              <ListaTareas tareas={top} mostrarEmpresa={global} />

              {visibles.length > top.length && (
                <p className="mt-3.5 text-[12.5px] text-ws-ink-muted">
                  Y {visibles.length - top.length} más en Tareas.
                </p>
              )}
            </section>

            <section className="pane p-5">
              <h2 className="mb-4 text-[11px] font-bold uppercase tracking-[0.08em] text-ws-ink-muted">
                Hábitos de hoy
              </h2>
              <ListaHabitos habitos={habitosVisibles} mostrarEmpresa={global} />
            </section>
          </div>
        </>
      )}
    </div>
  );
}
