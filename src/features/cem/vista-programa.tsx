"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { crearNodo, borrarNodo, guardarPrograma } from "./actions";
import { EditorMicromodulo } from "./editor-micromodulo";
import { seccionDe, type Nodo } from "./tipos";

function minutosATexto(min: number): string {
  if (min === 0) return "sin duración";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}

export function VistaPrograma({
  programa,
  nodos,
}: {
  programa: { id: string; kind: string; title: string; description: string | null; status: string };
  nodos: Nodo[];
}) {
  const seccion = seccionDe(programa.kind);
  const [, startTransition] = useTransition();
  const [titulo, setTitulo] = useState(programa.title);
  const [descripcion, setDescripcion] = useState(programa.description ?? "");
  const [sucio, setSucio] = useState(false);
  const [nuevoModulo, setNuevoModulo] = useState("");

  const modulos = nodos.filter((n) => n.node_type === "module");
  const totalMin = nodos.reduce((a, n) => a + (n.duration_min ?? 0), 0);
  const micros = nodos.filter((n) => n.node_type === "micromodule");
  const listos = micros.filter((n) => n.content_ready).length;

  return (
    <div className="mx-auto max-w-[880px]">
      <Link
        href="/cem"
        className="text-[13px] text-ws-ink-muted underline-offset-2 hover:underline"
      >
        ← {seccion.etiqueta}
      </Link>

      <header className="mb-6 mt-3">
        <input
          value={titulo}
          onChange={(e) => {
            setTitulo(e.target.value);
            setSucio(true);
          }}
          aria-label="Título"
          className="w-full border-0 bg-transparent p-0 text-[32px] font-bold leading-tight
                     tracking-[-0.03em] text-ws-ink focus:outline-none"
          style={{ fontFamily: "var(--ws-font-display)" }}
        />
        <textarea
          value={descripcion}
          onChange={(e) => {
            setDescripcion(e.target.value);
            setSucio(true);
          }}
          rows={2}
          aria-label="Descripción"
          placeholder="Descripción del programa…"
          className="mt-2 w-full resize-none border-0 bg-transparent p-0 text-[14.5px]
                     text-ws-ink-2 placeholder:text-ws-ink-muted focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap items-center gap-4 text-[12.5px] text-ws-ink-muted">
          <span>{modulos.length} módulos</span>
          <span>{micros.length} micromódulos</span>
          <span className="tabular">{minutosATexto(totalMin)}</span>
          {micros.length > 0 && (
            <span>
              {Math.round((listos / micros.length) * 100)}% con contenido
              terminado
            </span>
          )}

          <button
            type="button"
            disabled={!sucio}
            onClick={() =>
              startTransition(async () => {
                await guardarPrograma(programa.id, {
                  title: titulo,
                  description: descripcion,
                });
                setSucio(false);
              })
            }
            className="ml-auto rounded-[var(--radius-ws)] bg-ws-accent px-3.5 py-1.5 text-[13px]
                       font-semibold text-ws-accent-contrast transition-opacity hover:opacity-90
                       disabled:cursor-default disabled:opacity-40"
          >
            Guardar cambios
          </button>
        </div>
      </header>

      {!seccion.conModulos ? (
        <div className="pane p-6">
          <p className="text-[14.5px] text-ws-ink-2">
            Un ebook es una pieza, no un temario: no lleva módulos. El título y
            la descripción de arriba son todo su contenido por ahora.
          </p>
        </div>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!nuevoModulo.trim()) return;
              const t = nuevoModulo.trim();
              setNuevoModulo("");
              startTransition(() => crearNodo(programa.id, null, "module", t));
            }}
            className="mb-5 flex flex-col gap-2.5 sm:flex-row"
          >
            <input
              value={nuevoModulo}
              onChange={(e) => setNuevoModulo(e.target.value)}
              placeholder="Nombre del módulo nuevo"
              aria-label="Nombre del módulo"
              className="min-w-0 flex-1 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2
                         px-3.5 py-2.5 text-[15px] text-ws-ink placeholder:text-ws-ink-muted
                         focus:border-ws-accent focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-[var(--radius-ws)] border border-ws-accent px-4 py-2.5
                         text-[14px] font-semibold text-ws-accent transition-colors hover:bg-ws-accent-soft"
            >
              Añadir módulo
            </button>
          </form>

          {modulos.length === 0 ? (
            <div className="pane p-6">
              <p className="text-[14.5px] text-ws-ink-2">
                Sin módulos todavía. Crea el primero arriba y dentro podrás
                añadir micromódulos.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {modulos.map((m, i) => (
                <Modulo
                  key={m.id}
                  programId={programa.id}
                  modulo={m}
                  indice={i + 1}
                  hijos={nodos.filter((n) => n.parent_id === m.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Modulo({
  programId,
  modulo,
  indice,
  hijos,
}: {
  programId: string;
  modulo: Nodo;
  indice: number;
  hijos: Nodo[];
}) {
  const [, startTransition] = useTransition();
  const [nuevo, setNuevo] = useState("");
  const total = hijos.reduce((a, n) => a + (n.duration_min ?? 0), 0);

  return (
    <section className="pane p-4">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-[16.5px] font-bold tracking-[-0.01em] text-ws-ink">
          <span className="tabular mr-2 text-ws-ink-muted">{indice}.</span>
          {modulo.title}
        </h2>
        <span className="tabular text-[12px] text-ws-ink-muted">
          {hijos.length} micromódulos · {minutosATexto(total)}
        </span>
        <button
          type="button"
          onClick={() => {
            if (confirm(`¿Borrar el módulo «${modulo.title}» y su contenido?`)) {
              startTransition(() => borrarNodo(programId, modulo.id));
            }
          }}
          className="ml-auto text-[12.5px] text-ws-ink-muted underline-offset-2 hover:underline"
        >
          Borrar módulo
        </button>
      </div>

      {hijos.length > 0 && (
        <ul className="mb-3 flex flex-col gap-1.5">
          {hijos.map((h) => (
            <EditorMicromodulo key={h.id} programId={programId} nodo={h} />
          ))}
        </ul>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!nuevo.trim()) return;
          const t = nuevo.trim();
          setNuevo("");
          startTransition(() =>
            crearNodo(programId, modulo.id, "micromodule", t),
          );
        }}
        className="flex gap-2"
      >
        <input
          value={nuevo}
          onChange={(e) => setNuevo(e.target.value)}
          placeholder="Nuevo micromódulo…"
          aria-label={`Nuevo micromódulo en ${modulo.title}`}
          className="min-w-0 flex-1 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-3
                     px-3 py-2 text-[13.5px] text-ws-ink placeholder:text-ws-ink-muted
                     focus:border-ws-accent focus:outline-none"
        />
        <button
          type="submit"
          className="shrink-0 rounded-[var(--radius-ws)] border border-ws-line px-3 py-2 text-[13px]
                     text-ws-ink-2 transition-colors hover:border-ws-accent hover:text-ws-accent"
        >
          Añadir
        </button>
      </form>
    </section>
  );
}
