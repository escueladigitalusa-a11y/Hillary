"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { iniciarSesion, type EstadoAcceso } from "./actions";

const campo =
  "w-full rounded-ws bg-ws-surface-2 px-3.5 py-2.5 text-[15px] text-ws-ink " +
  "border border-ws-line placeholder:text-ws-ink-muted " +
  "focus:border-ws-accent focus:outline-none transition-colors";

function BotonEntrar() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-1 w-full rounded-ws bg-ws-accent px-4 py-2.5 text-[15px] font-semibold
                 text-ws-accent-contrast transition-opacity hover:opacity-90
                 disabled:cursor-progress disabled:opacity-60"
    >
      {pending ? "Entrando…" : "Entrar"}
    </button>
  );
}

export function FormularioAcceso({ volver }: { volver: string }) {
  const [estado, accion] = useActionState<EstadoAcceso, FormData>(
    iniciarSesion,
    {},
  );

  return (
    <form action={accion} className="flex flex-col gap-3.5">
      <input type="hidden" name="volver" value={volver} />

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="email"
          className="text-[11px] font-bold uppercase tracking-[0.08em] text-ws-ink-muted"
        >
          Correo
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
          placeholder="tucorreo@gmail.com"
          className={campo}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="password"
          className="text-[11px] font-bold uppercase tracking-[0.08em] text-ws-ink-muted"
        >
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={campo}
        />
      </div>

      {estado.error ? (
        <p
          role="alert"
          className="rounded-ws border border-ws-critical/35 bg-ws-critical/10 px-3.5 py-2.5 text-[13.5px] text-ws-critical"
        >
          {estado.error}
        </p>
      ) : null}

      <BotonEntrar />
    </form>
  );
}
