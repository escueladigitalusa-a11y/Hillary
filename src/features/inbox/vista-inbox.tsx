"use client";

import { useActionState, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { useWorkspace, useWorkspaces } from "@/components/layout/app-shell";
import {
  capturarEnInbox,
  convertirEnProyecto,
  convertirEnTarea,
  descartar,
  type EstadoInbox,
} from "./actions";
import type { ItemInbox } from "@/lib/queries";

function BotonCapturar() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="shrink-0 rounded-[var(--radius-ws)] bg-ws-accent px-4 py-2.5 text-[14px] font-semibold
                 text-ws-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
    >
      {pending ? "Guardando…" : "Capturar"}
    </button>
  );
}

export function VistaInbox({ items }: { items: ItemInbox[] }) {
  const ws = useWorkspace();
  const lista = useWorkspaces();
  const empresas = lista.filter((w) => w.slug !== "hillary");

  const [estado, accion] = useActionState<EstadoInbox, FormData>(
    capturarEnInbox,
    {},
  );
  const campo = useRef<HTMLInputElement>(null);
  const [pendientes, quitar] = useOptimistic(items, (e, id: string) =>
    e.filter((i) => i.id !== id),
  );
  const [, startTransition] = useTransition();

  // Empresa elegida por captura, para no obligar a decidirla al escribir.
  const [destinos, setDestinos] = useState<Record<string, string>>({});

  useEffect(() => {
    if (estado.ok && campo.current) {
      campo.current.value = "";
      campo.current.focus();
    }
  }, [estado.ok]);

  function destinoDe(item: ItemInbox) {
    return (
      destinos[item.id] ??
      item.workspaceSlug ??
      (ws.slug === "hillary" ? "" : ws.slug)
    );
  }

  return (
    <div className="mx-auto max-w-[860px]">
      <header className="mb-6">
        <h1
          className="text-[34px] font-bold leading-[1.05] tracking-[-0.03em] text-ws-ink"
          style={{ fontFamily: "var(--ws-font-display)" }}
        >
          Inbox
        </h1>
        <p className="mt-1.5 max-w-[62ch] text-[14.5px] leading-relaxed text-ws-ink-2">
          Escribe la idea sin pensar dónde va. Decides después si es tarea,
          proyecto o si no era nada. Capturar y clasificar son dos momentos
          distintos, y mezclarlos es lo que hace que nadie capture.
        </p>
      </header>

      <form action={accion} className="mb-2 flex flex-col gap-2.5 sm:flex-row">
        <input
          ref={campo}
          name="texto"
          type="text"
          required
          autoComplete="off"
          autoFocus
          placeholder="Crear campaña de cuadros para el Día de las Madres"
          className="min-w-0 flex-1 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2
                     px-3.5 py-2.5 text-[15px] text-ws-ink placeholder:text-ws-ink-muted
                     focus:border-ws-accent focus:outline-none"
        />
        <BotonCapturar />
      </form>

      <p
        className="mb-7 min-h-[18px] text-[12.5px]"
        role="status"
        aria-live="polite"
        style={{ color: estado.error ? "var(--ws-critical)" : "var(--ws-success)" }}
      >
        {estado.error ?? estado.ok ?? ""}
      </p>

      <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-ws-ink-muted">
        Sin procesar · {pendientes.length}
      </h2>

      {pendientes.length === 0 ? (
        <div className="pane p-7">
          <p className="text-[14.5px] text-ws-ink-2">
            Inbox vacío. Es el estado en el que quieres estar.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {pendientes.map((i) => {
            const destino = destinoDe(i);
            return (
              <li
                key={i.id}
                className="rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2 p-4"
              >
                <p className="text-[15px] text-ws-ink">{i.raw_text}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.08em] text-ws-ink-muted">
                  {new Date(i.created_at).toLocaleString("es", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "America/New_York",
                  })}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select
                    value={destino}
                    onChange={(e) =>
                      setDestinos((d) => ({ ...d, [i.id]: e.target.value }))
                    }
                    aria-label="Empresa"
                    className="rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-3
                               px-2.5 py-1.5 text-[13px] text-ws-ink focus:border-ws-accent focus:outline-none"
                  >
                    <option value="">Empresa…</option>
                    {empresas.map((w) => (
                      <option key={w.slug} value={w.slug}>
                        {w.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={!destino}
                    onClick={() =>
                      startTransition(async () => {
                        quitar(i.id);
                        await convertirEnTarea(i.id, destino);
                      })
                    }
                    className="rounded-full border border-ws-line px-3 py-1.5 text-[13px] text-ws-ink-2
                               transition-colors hover:border-ws-accent hover:text-ws-accent
                               disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Tarea
                  </button>

                  <button
                    type="button"
                    disabled={!destino}
                    onClick={() =>
                      startTransition(async () => {
                        quitar(i.id);
                        await convertirEnProyecto(i.id, destino);
                      })
                    }
                    className="rounded-full border border-ws-line px-3 py-1.5 text-[13px] text-ws-ink-2
                               transition-colors hover:border-ws-accent hover:text-ws-accent
                               disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Proyecto
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      startTransition(async () => {
                        quitar(i.id);
                        await descartar(i.id);
                      })
                    }
                    className="ml-auto text-[13px] text-ws-ink-muted underline-offset-2 hover:underline"
                  >
                    Descartar
                  </button>
                </div>

                {!destino && (
                  <p className="mt-2 text-[11.5px] text-ws-ink-muted">
                    Elige empresa para poder convertirlo.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
