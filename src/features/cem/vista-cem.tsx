"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { crearPrograma, type EstadoCem } from "./actions";
import { SECCIONES, type Programa, type Seccion } from "./tipos";

function minutosATexto(min: number): string {
  if (min === 0) return "sin duración";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h} h${m ? ` ${m}` : ""}` : `${m} min`;
}

function Boton({ etiqueta }: { etiqueta: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="shrink-0 rounded-[var(--radius-ws)] bg-ws-accent px-4 py-2.5 text-[14px] font-semibold
                 text-ws-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
    >
      {pending ? "Creando…" : etiqueta}
    </button>
  );
}

export function VistaCem({
  seccion,
  programas,
}: {
  seccion: Seccion;
  programas: Programa[];
}) {
  const def = SECCIONES.find((s) => s.kind === seccion)!;
  const [estado, accion] = useActionState<EstadoCem, FormData>(
    crearPrograma,
    {},
  );
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (estado.ok && campo.current) {
      campo.current.value = "";
      campo.current.focus();
    }
  }, [estado.ok]);

  return (
    <div className="mx-auto max-w-[900px]">
      <header className="mb-5">
        <h1
          className="text-[34px] font-bold leading-[1.05] tracking-[-0.03em] text-ws-ink"
          style={{ fontFamily: "var(--ws-font-display)" }}
        >
          CEM
        </h1>
        <p className="mt-1.5 text-[14.5px] text-ws-ink-2">
          Centro de Estudios de Marketing
        </p>
      </header>

      <nav
        className="mb-6 flex flex-wrap gap-1.5"
        aria-label="Secciones de CEM"
      >
        {SECCIONES.map((s) => {
          const activa = s.kind === seccion;
          return (
            <Link
              key={s.kind}
              href={`/cem?s=${s.kind}`}
              aria-current={activa ? "page" : undefined}
              className="rounded-full border px-3.5 py-1.5 text-[13.5px] transition-colors"
              style={{
                borderColor: activa ? "var(--ws-accent)" : "var(--ws-line)",
                background: activa ? "var(--ws-accent-soft)" : "transparent",
                color: activa ? "var(--ws-accent)" : "var(--ws-ink-2)",
              }}
            >
              {s.etiqueta}
            </Link>
          );
        })}
      </nav>

      <p className="mb-4 text-[13.5px] text-ws-ink-muted">{def.descripcion}</p>

      <form action={accion} className="mb-2 flex flex-col gap-2.5 sm:flex-row">
        <input type="hidden" name="kind" value={seccion} />
        <input
          ref={campo}
          name="titulo"
          required
          autoComplete="off"
          placeholder={`Nombre del ${def.singular.toLowerCase()}`}
          className="min-w-0 flex-1 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2
                     px-3.5 py-2.5 text-[15px] text-ws-ink placeholder:text-ws-ink-muted
                     focus:border-ws-accent focus:outline-none"
        />
        <Boton etiqueta={`Crear ${def.singular.toLowerCase()}`} />
      </form>

      <p
        className="mb-6 min-h-[18px] text-[12.5px]"
        role="status"
        aria-live="polite"
        style={{ color: estado.error ? "var(--ws-critical)" : "var(--ws-success)" }}
      >
        {estado.error ?? estado.ok ?? ""}
      </p>

      {programas.length === 0 ? (
        <div className="pane p-7">
          <p className="text-[14.5px] text-ws-ink-2">
            Sin {def.etiqueta.toLowerCase()} todavía. Crea el primero arriba.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {programas.map((p) => (
            <li key={p.id}>
              <Link
                href={`/cem/${p.id}`}
                className="block rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2 p-4
                           transition-colors hover:border-ws-accent"
              >
                <span className="block text-[15.5px] font-semibold text-ws-ink">
                  {p.title}
                </span>
                {p.description && (
                  <span className="mt-1 block line-clamp-2 text-[13px] text-ws-ink-2">
                    {p.description}
                  </span>
                )}
                <span className="tabular mt-2.5 block text-[12px] text-ws-ink-muted">
                  {def.conModulos
                    ? `${p.modulos} módulos · ${p.micromodulos} micromódulos · ${minutosATexto(p.duracionMin)}`
                    : "Pieza suelta"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
