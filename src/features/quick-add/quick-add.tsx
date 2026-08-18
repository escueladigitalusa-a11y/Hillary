"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useWorkspace } from "@/components/layout/app-shell";
import { capturar, type EstadoCaptura } from "./actions";

/** Orden de importancia. Sustituye al selector de empresa. */
const NIVELES = [
  { v: 9, t: "Alta", d: "Mueve la aguja" },
  { v: 5, t: "Media", d: "Hay que hacerlo" },
  { v: 2, t: "Baja", d: "Cuando se pueda" },
];

function Boton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="shrink-0 rounded-[var(--radius-ws)] bg-ws-accent px-4 py-2.5 text-[14px] font-semibold
                 text-ws-accent-contrast transition-opacity hover:opacity-90
                 disabled:cursor-progress disabled:opacity-60"
    >
      {pending ? "Guardando…" : "Capturar"}
    </button>
  );
}

/**
 * Quick Add.
 *
 * Ya no pregunta la empresa: la hereda de la que tengas abierta. Parar a
 * elegir en un desplegable rompe el flujo de capturar, que es justo lo que
 * esta caja existe para no romper.
 *
 * Desde la vista global no hay empresa que heredar, así que la captura va
 * al Inbox y allí se decide. Es la separación que pediste en el brief:
 * capturar primero, clasificar después.
 */
export function QuickAdd() {
  const ws = useWorkspace();
  const global = ws.slug === "hillary";

  const [estado, accion] = useActionState<EstadoCaptura, FormData>(capturar, {});
  const [importancia, setImportancia] = useState(5);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (estado.ok && campo.current) {
      campo.current.value = "";
      campo.current.focus();
      setImportancia(5);
    }
  }, [estado.ok]);

  return (
    <section className="mb-6">
      <form
        action={accion}
        id="quick-add"
        className="flex flex-col gap-2.5 sm:flex-row"
      >
        <input type="hidden" name="importancia" value={importancia} />
        <input type="hidden" name="workspace" value={global ? "" : ws.slug} />
        <input
          ref={campo}
          name="texto"
          type="text"
          required
          autoComplete="off"
          placeholder={
            global
              ? "Escribe una idea y la clasificas luego…"
              : `Nueva tarea en ${ws.name}…`
          }
          className="min-w-0 flex-1 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2
                     px-3.5 py-2.5 text-[15px] text-ws-ink placeholder:text-ws-ink-muted
                     transition-colors focus:border-ws-accent focus:outline-none"
        />
        <Boton />
      </form>

      <fieldset className="mt-2.5 flex flex-wrap items-center gap-1.5 border-0 p-0">
        <legend className="sr-only">Orden de importancia</legend>
        <span className="mr-1 text-[11px] uppercase tracking-[0.08em] text-ws-ink-muted">
          Importancia
        </span>
        {NIVELES.map((o) => {
          const activo = importancia === o.v;
          return (
            <button
              key={o.v}
              type="button"
              form="quick-add"
              onClick={() => setImportancia(o.v)}
              aria-pressed={activo}
              title={o.d}
              className="rounded-full border px-2.5 py-1 text-[12px] transition-colors"
              style={{
                borderColor: activo ? "var(--ws-accent)" : "var(--ws-line)",
                background: activo ? "var(--ws-accent-soft)" : "transparent",
                color: activo ? "var(--ws-accent)" : "var(--ws-ink-muted)",
              }}
            >
              {o.t}
            </button>
          );
        })}
      </fieldset>

      <p
        className="mt-2 min-h-[18px] text-[12.5px]"
        role="status"
        aria-live="polite"
        style={{
          color: estado.error ? "var(--ws-critical)" : "var(--ws-success)",
        }}
      >
        {estado.error ?? estado.ok ?? ""}
      </p>

      {!estado.error && !estado.ok && (
        <p className="mt-0.5 text-[12px] text-ws-ink-muted">
          {global
            ? "Sin empresa abierta, esto va al Inbox y lo clasificas después."
            : "Entiende «mañana», «el viernes», «en 3 días» y duraciones como «30min»."}
        </p>
      )}
    </section>
  );
}
