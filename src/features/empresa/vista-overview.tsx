"use client";

import { useActionState, useState, useTransition } from "react";
import { MenuEmpresa } from "@/components/layout/menu-empresa";
import { describirCadencia } from "@/lib/cadencia";
import {
  actualizarMeta,
  borrarActividad,
  crearActividad,
  crearMeta,
  type EstadoEmpresa,
} from "./actions";
import type { Actividad, Finanzas, Meta } from "./queries";

const CADENCIAS = ["diaria", "interdiaria", "semanal", "mensual"];
const PERIODOS = [
  { v: "weekly", t: "Semanal" },
  { v: "monthly", t: "Mensual" },
  { v: "quarterly", t: "Trimestral" },
  { v: "annual", t: "Anual" },
];

function dinero(n: number) {
  return n.toLocaleString("es", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

const campo =
  "rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2 px-3 py-2 " +
  "text-[14px] text-ws-ink placeholder:text-ws-ink-muted focus:border-ws-accent focus:outline-none";

export function VistaOverview({
  slug,
  nombre,
  chip,
  finanzas,
  metas,
  actividades,
}: {
  slug: string;
  nombre: string;
  chip: string;
  finanzas: Finanzas;
  metas: Meta[];
  actividades: Actividad[];
}) {
  const [estadoMeta, accionMeta] = useActionState<EstadoEmpresa, FormData>(
    crearMeta,
    {},
  );
  const [estadoAct, accionAct] = useActionState<EstadoEmpresa, FormData>(
    crearActividad,
    {},
  );
  const [, startTransition] = useTransition();
  const [abrirMeta, setAbrirMeta] = useState(false);

  return (
    <div className="mx-auto max-w-[1000px]">
      <header className="mb-5">
        <h1
          className="text-[36px] font-bold leading-[1.02] tracking-[-0.035em] text-ws-ink"
          style={{ fontFamily: "var(--ws-font-display)" }}
        >
          {nombre}
        </h1>
        <span
          aria-hidden
          className="mt-3 block h-1 w-10 rounded-full"
          style={{ background: chip, boxShadow: `0 0 12px ${chip}66` }}
        />
      </header>

      <MenuEmpresa slug={slug} chip={chip} actual="overview" />

      {/* Finanzas */}
      <section className="mb-7">
        <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.09em] text-ws-ink-muted">
          Finanzas del mes
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { t: "Entra", v: finanzas.ingresos, c: "var(--ws-success)" },
            { t: "Sale", v: finanzas.egresos, c: "var(--ws-critical)" },
            { t: "Queda", v: finanzas.beneficio, c: chip },
          ].map((k) => (
            <div key={k.t} className="pane p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ws-ink-muted">
                {k.t}
              </p>
              <p
                className="tabular mt-1.5 text-[26px] font-bold leading-none tracking-[-0.03em]"
                style={{
                  fontFamily: "var(--ws-font-display)",
                  color: finanzas.hayDatos ? k.c : "var(--ws-ink-muted)",
                }}
              >
                {dinero(k.v)}
              </p>
            </div>
          ))}
        </div>
        {!finanzas.hayDatos && (
          <p className="mt-2 text-[12.5px] text-ws-ink-muted">
            Sin movimientos registrados este mes. El módulo para anotarlos
            llega en el bloque de Finanzas; estos ceros son reales, no un
            marcador.
          </p>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Metas */}
        <section className="pane p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.09em] text-ws-ink-muted">
              Metas
            </h2>
            <button
              type="button"
              onClick={() => setAbrirMeta((a) => !a)}
              className="text-[12.5px] text-ws-accent underline-offset-2 hover:underline"
            >
              {abrirMeta ? "Cerrar" : "Añadir"}
            </button>
          </div>

          {abrirMeta && (
            <form action={accionMeta} className="mb-4 flex flex-col gap-2">
              <input type="hidden" name="slug" value={slug} />
              <input
                name="nombre"
                required
                placeholder="Facturar 10.000 este mes"
                className={campo}
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  name="objetivo"
                  type="number"
                  step="any"
                  placeholder="10000"
                  className={`${campo} tabular`}
                />
                <input name="unidad" placeholder="USD" className={campo} />
                <select name="periodo" defaultValue="monthly" className={campo}>
                  {PERIODOS.map((p) => (
                    <option key={p.v} value={p.v}>
                      {p.t}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="self-start rounded-[var(--radius-ws)] bg-ws-accent px-3.5 py-1.5 text-[13px] font-semibold text-ws-accent-contrast"
              >
                Crear meta
              </button>
              {estadoMeta.error && (
                <p className="text-[12.5px]" style={{ color: "var(--ws-critical)" }}>
                  {estadoMeta.error}
                </p>
              )}
            </form>
          )}

          {metas.length === 0 ? (
            <p className="text-[13.5px] text-ws-ink-muted">
              Sin metas. Las escribes tú: el sistema no se las inventa.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {metas.map((m) => {
                const obj = Number(m.target_value) || 0;
                const act = Number(m.current_value) || 0;
                const pct = obj > 0 ? Math.min(100, Math.round((act / obj) * 100)) : 0;
                return (
                  <li key={m.id}>
                    <div className="mb-1 flex items-baseline justify-between gap-2">
                      <span className="text-[14px] font-semibold text-ws-ink">
                        {m.name}
                      </span>
                      <span className="tabular text-[12.5px] text-ws-ink-muted">
                        {act.toLocaleString("es")} / {obj.toLocaleString("es")}{" "}
                        {m.unit ?? ""}
                      </span>
                    </div>
                    <div
                      className="h-1.5 overflow-hidden rounded-full"
                      style={{ background: "var(--ws-line)" }}
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={m.name}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, background: chip }}
                      />
                    </div>
                    <input
                      type="number"
                      step="any"
                      defaultValue={act}
                      aria-label={`Avance de ${m.name}`}
                      onBlur={(e) =>
                        startTransition(() =>
                          actualizarMeta(slug, m.id, Number(e.target.value)),
                        )
                      }
                      className={`${campo} tabular mt-1.5 w-28 py-1 text-[12.5px]`}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Tracker de actividades */}
        <section className="pane p-5">
          <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.09em] text-ws-ink-muted">
            Actividades recurrentes
          </h2>

          <form action={accionAct} className="mb-4 flex flex-col gap-2 sm:flex-row">
            <input type="hidden" name="slug" value={slug} />
            <input
              name="nombre"
              required
              placeholder="Publicar historias"
              className={`${campo} min-w-0 flex-1`}
            />
            <select name="cadencia" defaultValue="diaria" className={campo}>
              {CADENCIAS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="shrink-0 rounded-[var(--radius-ws)] bg-ws-accent px-3.5 py-2 text-[13px] font-semibold text-ws-accent-contrast"
            >
              Añadir
            </button>
          </form>

          {estadoAct.error && (
            <p className="mb-2 text-[12.5px]" style={{ color: "var(--ws-critical)" }}>
              {estadoAct.error}
            </p>
          )}

          {actividades.length === 0 ? (
            <p className="text-[13.5px] text-ws-ink-muted">
              Sin actividades. Añade las que repitas y aparecerán en Hoy y en
              el calendario los días que toquen.
            </p>
          ) : (
            <ul className="flex flex-col">
              {actividades.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center gap-3 border-b border-ws-line py-2 last:border-0"
                >
                  <span
                    aria-hidden
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ background: chip }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] text-ws-ink">
                      {a.name}
                    </span>
                    <span className="text-[11px] text-ws-ink-muted">
                      {describirCadencia(a.cadence)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      startTransition(() => borrarActividad(slug, a.id))
                    }
                    aria-label={`Quitar ${a.name}`}
                    className="shrink-0 text-[12px] text-ws-ink-muted underline-offset-2 hover:underline"
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
