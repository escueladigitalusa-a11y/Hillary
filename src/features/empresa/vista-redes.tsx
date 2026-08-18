"use client";

import { useActionState, useState, useTransition } from "react";
import { MenuEmpresa } from "@/components/layout/menu-empresa";
import {
  crearPublicacion,
  guardarPublicacion,
  type EstadoRedes,
} from "./redes-actions";
import type { Publicacion } from "./queries";

const FORMATOS = ["post", "reel", "carousel", "story", "video"];

const campo =
  "w-full rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-3 px-3 py-2 " +
  "text-[14px] text-ws-ink placeholder:text-ws-ink-muted focus:border-ws-accent focus:outline-none";

/**
 * Feed de redes.
 *
 * La rejilla imita el perfil de Instagram porque así es como se piensa el
 * contenido: en conjunto, no en fichas sueltas. Cada baldosa se abre para
 * escribir la idea, el gancho y la llamada a la acción.
 */
export function VistaRedes({
  slug,
  chip,
  publicaciones,
}: {
  slug: string;
  chip: string;
  publicaciones: Publicacion[];
}) {
  const [estado, accion] = useActionState<EstadoRedes, FormData>(
    crearPublicacion,
    {},
  );
  const [abierta, setAbierta] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-[1000px]">
      <MenuEmpresa slug={slug} chip={chip} actual="redes" />

      <form action={accion} className="mb-2 flex flex-col gap-2.5 sm:flex-row">
        <input type="hidden" name="slug" value={slug} />
        <input
          name="titulo"
          required
          autoComplete="off"
          placeholder="De qué va la publicación…"
          className={`${campo} min-w-0 flex-1`}
        />
        <select name="formato" defaultValue="post" className={campo}>
          {FORMATOS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="shrink-0 rounded-[var(--radius-ws)] px-4 py-2 text-[14px] font-semibold text-ws-accent-contrast"
          style={{ background: chip }}
        >
          Añadir
        </button>
      </form>

      <p
        className="mb-5 min-h-[18px] text-[12.5px]"
        role="status"
        aria-live="polite"
        style={{ color: estado.error ? "var(--ws-critical)" : "var(--ws-success)" }}
      >
        {estado.error ?? estado.ok ?? ""}
      </p>

      {publicaciones.length === 0 ? (
        <div className="pane p-7">
          <p className="text-[14.5px] text-ws-ink-2">
            El feed está vacío. Añade la primera publicación arriba y luego
            ábrela para escribir la idea.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
          {publicaciones.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setAbierta(abierta === p.id ? null : p.id)}
                aria-expanded={abierta === p.id}
                className="flex aspect-square w-full flex-col justify-between rounded-[var(--radius-ws)] border p-2.5 text-left transition-transform hover:-translate-y-0.5"
                style={{
                  borderColor:
                    abierta === p.id ? chip : "var(--ws-line)",
                  background: `linear-gradient(150deg, color-mix(in srgb, ${chip} 12%, transparent), transparent 70%)`,
                }}
              >
                <span
                  className="rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em]"
                  style={{
                    background: `color-mix(in srgb, ${chip} 22%, transparent)`,
                    color: "var(--ws-ink)",
                  }}
                >
                  {p.format ?? "post"}
                </span>
                <span className="line-clamp-3 text-[12px] font-medium leading-snug text-ws-ink">
                  {p.title}
                </span>
                <span className="text-[10px] text-ws-ink-muted">
                  {p.publish_date
                    ? new Date(p.publish_date).toLocaleDateString("es", {
                        day: "numeric",
                        month: "short",
                      })
                    : p.idea
                      ? "con idea"
                      : "sin idea"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {abierta && (
        <EditorPublicacion
          slug={slug}
          chip={chip}
          publicacion={publicaciones.find((p) => p.id === abierta)!}
          onCerrar={() => setAbierta(null)}
        />
      )}
    </div>
  );
}

function EditorPublicacion({
  slug,
  chip,
  publicacion,
  onCerrar,
}: {
  slug: string;
  chip: string;
  publicacion: Publicacion;
  onCerrar: () => void;
}) {
  const [v, setV] = useState({
    title: publicacion.title,
    hook: publicacion.hook ?? "",
    idea: publicacion.idea ?? "",
    cta: publicacion.cta ?? "",
    publish_date: publicacion.publish_date?.slice(0, 10) ?? "",
  });
  const [sucio, setSucio] = useState(false);
  const [, startTransition] = useTransition();

  function set<K extends keyof typeof v>(k: K, valor: string) {
    setV((s) => ({ ...s, [k]: valor }));
    setSucio(true);
  }

  return (
    <section className="pane mt-5 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-bold text-ws-ink">Idea de contenido</h2>
        <button
          type="button"
          onClick={onCerrar}
          className="text-[12.5px] text-ws-ink-muted underline-offset-2 hover:underline"
        >
          Cerrar
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <input
          value={v.title}
          onChange={(e) => set("title", e.target.value)}
          aria-label="Título"
          className={campo}
        />
        <input
          value={v.hook}
          onChange={(e) => set("hook", e.target.value)}
          placeholder="Gancho — los primeros tres segundos"
          className={campo}
        />
        <textarea
          value={v.idea}
          onChange={(e) => set("idea", e.target.value)}
          rows={5}
          placeholder="La idea: qué cuentas, en qué orden, qué se ve…"
          className={`${campo} resize-y leading-relaxed`}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            value={v.cta}
            onChange={(e) => set("cta", e.target.value)}
            placeholder="Llamada a la acción"
            className={campo}
          />
          <input
            type="date"
            value={v.publish_date}
            onChange={(e) => set("publish_date", e.target.value)}
            aria-label="Fecha de publicación"
            className={campo}
          />
        </div>

        <button
          type="button"
          disabled={!sucio}
          onClick={() =>
            startTransition(async () => {
              await guardarPublicacion(slug, publicacion.id, {
                ...v,
                publish_date: v.publish_date || null,
              });
              setSucio(false);
            })
          }
          className="self-start rounded-[var(--radius-ws)] px-4 py-2 text-[13.5px] font-semibold text-ws-accent-contrast disabled:opacity-40"
          style={{ background: chip }}
        >
          Guardar cambios
        </button>
      </div>
    </section>
  );
}
