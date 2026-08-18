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
      <header className="mb-6">
        <h1
          className="text-[40px] font-extrabold leading-[1] tracking-[-0.035em] text-ws-ink"
          style={{ fontFamily: "var(--ws-font-display)" }}
        >
          CEM
        </h1>
        <p className="mt-1 text-[13px] font-medium uppercase tracking-[0.18em] text-ws-ink-muted">
          Centro de Estudios de Marketing
        </p>
        {/* Lema del brandboard, con sus dos palabras en color */}
        <p className="mt-3 text-[15px] text-ws-ink-2">
          Educamos <span style={{ color: "#FF45A6", fontWeight: 600 }}>hoy</span>
          , lideras{" "}
          <span style={{ color: "#9B5CFF", fontWeight: 600 }}>mañana</span>.
        </p>
        <div className="cem-espectro mt-4 max-w-[340px]" aria-hidden />
      </header>

      <nav
        className="mb-6 flex flex-wrap gap-2"
        aria-label="Secciones de CEM"
      >
        {SECCIONES.map((s) => {
          const activa = s.kind === seccion;
          return (
            <Link
              key={s.kind}
              href={`/cem?s=${s.kind}`}
              aria-current={activa ? "page" : undefined}
              className="rounded-full border px-4 py-2 text-[13.5px] font-medium transition-all"
              style={{
                borderColor: activa ? s.color : "var(--ws-line)",
                background: activa
                  ? `color-mix(in srgb, ${s.color} 14%, white)`
                  : "rgba(255,255,255,.6)",
                color: activa ? "var(--ws-ink)" : "var(--ws-ink-2)",
                boxShadow: activa ? `0 6px 18px ${s.color}33` : undefined,
              }}
            >
              <span
                aria-hidden
                className="mr-2 inline-block size-2 rounded-full align-middle"
                style={{ background: s.color }}
              />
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
                className="pane block h-full p-5 transition-all hover:-translate-y-0.5"
                style={{ boxShadow: "var(--shadow-2)" }}
              >
                <span
                  aria-hidden
                  className="mb-3 block h-1 w-9 rounded-full"
                  style={{ background: def.color }}
                />
                <span
                  className="block text-[16px] font-bold leading-snug text-ws-ink"
                  style={{ fontFamily: "var(--ws-font-display)" }}
                >
                  {p.title}
                </span>
                {p.description && (
                  <span className="mt-1.5 block line-clamp-2 text-[13px] text-ws-ink-2">
                    {p.description}
                  </span>
                )}
                <span className="tabular mt-3 block text-[12px] text-ws-ink-muted">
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
