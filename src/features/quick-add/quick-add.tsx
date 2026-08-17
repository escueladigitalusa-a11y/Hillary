"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useWorkspace, useWorkspaces } from "@/components/layout/app-shell";
import { capturar, type EstadoCaptura } from "./actions";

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

export function QuickAdd() {
  const ws = useWorkspace();
  const lista = useWorkspaces();
  const empresas = lista.filter((w) => w.slug !== "hillary");

  const [estado, accion] = useActionState<EstadoCaptura, FormData>(capturar, {});
  const [destino, setDestino] = useState(ws.slug === "hillary" ? "" : ws.slug);
  const campo = useRef<HTMLInputElement>(null);

  // Al cambiar de empresa, la captura la sigue: si estás en Happy Art,
  // lo que escribas es de Happy Art sin tener que elegirlo.
  useEffect(() => {
    setDestino(ws.slug === "hillary" ? "" : ws.slug);
  }, [ws.slug]);

  // Tras guardar, vaciar y devolver el foco: capturar varias cosas seguidas
  // no debe obligar a tocar el ratón.
  useEffect(() => {
    if (estado.ok && campo.current) {
      campo.current.value = "";
      campo.current.focus();
    }
  }, [estado.ok]);

  return (
    <section className="mb-6">
      <form action={accion} className="flex flex-col gap-2.5 sm:flex-row">
        <input
          ref={campo}
          name="texto"
          type="text"
          required
          autoComplete="off"
          placeholder="Llamar a María por el contrato mañana"
          className="min-w-0 flex-1 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2
                     px-3.5 py-2.5 text-[15px] text-ws-ink placeholder:text-ws-ink-muted
                     transition-colors focus:border-ws-accent focus:outline-none"
        />

        <select
          name="workspace"
          value={destino}
          onChange={(e) => setDestino(e.target.value)}
          required
          aria-label="Empresa"
          className="shrink-0 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2
                     px-3 py-2.5 text-[14px] text-ws-ink transition-colors
                     focus:border-ws-accent focus:outline-none"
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
          Escribe en lenguaje normal. Entiende «mañana», «el viernes», «en 3
          días» y detecta la urgencia si dices «urgente».
        </p>
      )}
    </section>
  );
}
