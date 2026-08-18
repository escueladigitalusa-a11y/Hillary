"use client";

import Link from "next/link";
import { useWorkspaces } from "@/components/layout/app-shell";
import type { Workspace } from "@/lib/workspaces";
import type { TareaVisible } from "./lista-tareas";
import type { HabitoHoy } from "@/lib/queries";
import { urgency } from "@/lib/priority";

/**
 * Unidades de negocio — la rejilla del Command Center.
 *
 * Cada empresa con su color de marca, su carga y su alerta. Es la respuesta
 * a "¿qué empresa necesita mi atención?" sin tener que entrar en las siete.
 */
export function TarjetasEmpresa({
  tareas,
  habitos,
  onAbrir,
}: {
  tareas: TareaVisible[];
  habitos: HabitoHoy[];
  onAbrir: (slug: string) => void;
}) {
  const lista = useWorkspaces().filter((w) => w.slug !== "hillary");

  const resumen = lista.map((w: Workspace) => {
    const suyas = tareas.filter((t) => t.workspaceSlug === w.slug);
    const vencidas = suyas.filter((t) => t.dueAt && urgency(t.dueAt) === 10);
    const hab = habitos.filter((h) => h.workspaceSlug === w.slug);
    const hechos = hab.filter((h) => h.hechoHoy).length;
    return { w, pendientes: suyas.length, vencidas: vencidas.length, hab, hechos };
  });

  return (
    <section className="mb-6">
      <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.09em] text-ws-ink-muted">
        Unidades de negocio
      </h2>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {resumen.map(({ w, pendientes, vencidas, hab, hechos }) => {
          const alerta = vencidas > 0;
          return (
            <Link
              key={w.slug}
              href={`/e/${w.slug}`}
              onClick={() => onAbrir(w.slug)}
              className="pane group block p-4 text-left transition-transform hover:-translate-y-0.5"
              style={{
                borderColor: alerta
                  ? `color-mix(in srgb, ${w.chip} 55%, transparent)`
                  : undefined,
                boxShadow: alerta ? `0 0 0 1px ${w.chip}33` : undefined,
              }}
            >
              <span className="mb-2.5 flex items-center gap-2">
                <span
                  aria-hidden
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: w.chip, boxShadow: `0 0 10px ${w.chip}` }}
                />
                <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ws-ink">
                  {w.name}
                </span>
              </span>

              <span
                className="tabular block text-[27px] font-bold leading-none tracking-[-0.03em] text-ws-ink"
                style={{ fontFamily: "var(--ws-font-display)" }}
              >
                {pendientes}
              </span>
              <span className="mt-0.5 block text-[11px] uppercase tracking-[0.08em] text-ws-ink-muted">
                pendientes
              </span>

              <span className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px]">
                {vencidas > 0 ? (
                  <span style={{ color: "var(--ws-critical)" }}>
                    {vencidas} vencida{vencidas > 1 ? "s" : ""}
                  </span>
                ) : (
                  <span className="text-ws-ink-muted">al día</span>
                )}
                {hab.length > 0 && (
                  <span className="tabular text-ws-ink-muted">
                    hábitos {hechos}/{hab.length}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
