"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { useResolver, useWorkspace, useWorkspaces } from "@/components/layout/app-shell";
import { crearProyecto, type EstadoProyecto } from "./actions";
import type { Proyecto } from "@/lib/queries";

function Boton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="shrink-0 rounded-[var(--radius-ws)] bg-ws-accent px-4 py-2.5 text-[14px] font-semibold
                 text-ws-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
    >
      {pending ? "Creando…" : "Crear"}
    </button>
  );
}

/** Arreglo 21. Las tareas ya no flotan sueltas. */
export function VistaProyectos({ proyectos }: { proyectos: Proyecto[] }) {
  const ws = useWorkspace();
  const lista = useWorkspaces();
  const resolver = useResolver();
  const global = ws.slug === "hillary";
  const empresas = lista.filter((w) => w.slug !== "hillary");

  const [estado, accion] = useActionState<EstadoProyecto, FormData>(
    crearProyecto,
    {},
  );
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (estado.ok && campo.current) {
      campo.current.value = "";
      campo.current.focus();
    }
  }, [estado.ok]);

  const visibles = global
    ? proyectos
    : proyectos.filter((p) => p.workspaceSlug === ws.slug);

  return (
    <div className="mx-auto max-w-[900px]">
      <header className="mb-6">
        <h1
          className="text-[34px] font-bold leading-[1.05] tracking-[-0.03em] text-ws-ink"
          style={{ fontFamily: "var(--ws-font-display)" }}
        >
          Proyectos
        </h1>
        <p className="mt-1.5 max-w-[62ch] text-[14.5px] text-ws-ink-2">
          El avance se cuenta desde las tareas, no se escribe a mano. Un
          porcentaje guardado envejece mal.
        </p>
      </header>

      <form action={accion} className="mb-2 flex flex-col gap-2.5 sm:flex-row">
        <input
          ref={campo}
          name="nombre"
          type="text"
          required
          autoComplete="off"
          placeholder="Campaña Día de las Madres"
          className="min-w-0 flex-1 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2
                     px-3.5 py-2.5 text-[15px] text-ws-ink placeholder:text-ws-ink-muted
                     focus:border-ws-accent focus:outline-none"
        />
        <select
          name="workspace"
          defaultValue={global ? "" : ws.slug}
          required
          aria-label="Empresa"
          className="shrink-0 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2
                     px-3 py-2.5 text-[14px] text-ws-ink focus:border-ws-accent focus:outline-none"
        >
          <option value="">Empresa…</option>
          {empresas.map((w) => (
            <option key={w.slug} value={w.slug}>
              {w.name}
            </option>
          ))}
        </select>
        <Boton />
      </form>

      <p
        className="mb-7 min-h-[18px] text-[12.5px]"
        role="status"
        aria-live="polite"
        style={{ color: estado.error ? "var(--ws-critical)" : "var(--ws-success)" }}
      >
        {estado.error ?? estado.ok ?? ""}
      </p>

      {visibles.length === 0 ? (
        <div className="pane p-7">
          <p className="text-[14.5px] text-ws-ink-2">
            Sin proyectos todavía. Crea uno arriba, o convierte una captura del
            Inbox en proyecto.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {visibles.map((p) => {
            const pct =
              p.total > 0 ? Math.round((p.hechas / p.total) * 100) : 0;
            const empresa = resolver(p.workspaceSlug);
            return (
              <li key={p.id} className="pane p-4">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold text-ws-ink">
                      {p.name}
                    </span>
                    {global && (
                      <span className="mt-1 flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.08em] text-ws-ink-muted">
                        <span
                          className="size-1.5 rounded-full"
                          style={{ background: empresa.chip }}
                          aria-hidden
                        />
                        {empresa.name}
                      </span>
                    )}
                  </span>
                  <span className="tabular shrink-0 text-[15px] font-bold text-ws-accent">
                    {pct}%
                  </span>
                </div>

                <div
                  className="h-1.5 overflow-hidden rounded-full"
                  style={{ background: "var(--ws-line)" }}
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Avance de ${p.name}`}
                >
                  <div
                    className="h-full rounded-full transition-[width]"
                    style={{
                      width: `${pct}%`,
                      background: "var(--ws-accent)",
                    }}
                  />
                </div>

                <p className="mt-2 text-[12px] text-ws-ink-muted">
                  {p.total === 0
                    ? "Sin tareas asignadas"
                    : `${p.hechas} de ${p.total} tareas`}
                  {p.due_date &&
                    ` · entrega ${new Date(p.due_date).toLocaleDateString("es", {
                      day: "numeric",
                      month: "short",
                    })}`}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
