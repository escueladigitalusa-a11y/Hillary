"use client";

import { useMemo, useState } from "react";
import { useResolver, useWorkspace } from "@/components/layout/app-shell";
import type { TareaHoy } from "@/lib/queries";

const TZ = "America/New_York";
const DIAS = ["L", "M", "X", "J", "V", "S", "D"];

/** YYYY-MM-DD en la zona de la empresa. */
function clave(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: TZ });
}

/**
 * Calendario mensual — arreglo 19.
 *
 * Las fechas de vencimiento existían desde el primer día pero no había
 * dónde verlas juntas: no sabías cómo venía la semana.
 */
export function VistaCalendario({ tareas }: { tareas: TareaHoy[] }) {
  const ws = useWorkspace();
  const resolver = useResolver();
  const global = ws.slug === "hillary";
  const [offset, setOffset] = useState(0);

  const hoy = new Date();
  const mes = new Date(hoy.getFullYear(), hoy.getMonth() + offset, 1);

  const visibles = useMemo(
    () =>
      tareas.filter(
        (t) =>
          t.due_at &&
          t.status !== "cancelled" &&
          (global || t.workspaceSlug === ws.slug),
      ),
    [tareas, global, ws.slug],
  );

  const porDia = useMemo(() => {
    const m = new Map<string, TareaHoy[]>();
    for (const t of visibles) {
      const k = clave(new Date(t.due_at!));
      m.set(k, [...(m.get(k) ?? []), t]);
    }
    return m;
  }, [visibles]);

  // Rejilla que empieza en lunes
  const primero = new Date(mes.getFullYear(), mes.getMonth(), 1);
  const desplazamiento = (primero.getDay() + 6) % 7;
  const diasEnMes = new Date(
    mes.getFullYear(),
    mes.getMonth() + 1,
    0,
  ).getDate();

  const celdas: (Date | null)[] = [
    ...Array<null>(desplazamiento).fill(null),
    ...Array.from(
      { length: diasEnMes },
      (_, i) => new Date(mes.getFullYear(), mes.getMonth(), i + 1),
    ),
  ];
  while (celdas.length % 7 !== 0) celdas.push(null);

  const hoyClave = clave(hoy);

  return (
    <div className="mx-auto max-w-[1000px]">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            className="text-[34px] font-bold leading-[1.05] tracking-[-0.03em] text-ws-ink"
            style={{ fontFamily: "var(--ws-font-display)" }}
          >
            Calendario
          </h1>
          <p className="mt-1.5 text-[14.5px] capitalize text-ws-ink-2">
            {mes.toLocaleDateString("es", { month: "long", year: "numeric" })}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOffset((o) => o - 1)}
            aria-label="Mes anterior"
            className="rounded-[var(--radius-ws)] border border-ws-line px-3 py-1.5 text-[13px] text-ws-ink-2 hover:bg-ws-surface-3"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => setOffset(0)}
            className="rounded-[var(--radius-ws)] border border-ws-line px-3 py-1.5 text-[13px] text-ws-ink-2 hover:bg-ws-surface-3"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={() => setOffset((o) => o + 1)}
            aria-label="Mes siguiente"
            className="rounded-[var(--radius-ws)] border border-ws-line px-3 py-1.5 text-[13px] text-ws-ink-2 hover:bg-ws-surface-3"
          >
            →
          </button>
        </div>
      </header>

      <div className="overflow-x-auto">
        <div className="min-w-[560px]">
          <div className="mb-1 grid grid-cols-7 gap-1.5">
            {DIAS.map((d, i) => (
              <div
                key={i}
                className="px-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-ws-ink-muted"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {celdas.map((d, i) => {
              if (!d) return <div key={i} className="min-h-[92px]" />;

              const k = clave(d);
              const items = porDia.get(k) ?? [];
              const esHoy = k === hoyClave;
              const pasado = k < hoyClave;
              const vencidas = pasado
                ? items.filter((t) => t.status !== "done").length
                : 0;

              return (
                <div
                  key={i}
                  className="min-h-[92px] rounded-[var(--radius-ws)] border p-1.5"
                  style={{
                    borderColor: esHoy ? "var(--ws-accent)" : "var(--ws-line)",
                    background: esHoy
                      ? "var(--ws-accent-soft)"
                      : "var(--ws-surface-2)",
                  }}
                >
                  <p
                    className="tabular mb-1 text-[11.5px] font-semibold"
                    style={{
                      color: esHoy ? "var(--ws-accent)" : "var(--ws-ink-muted)",
                    }}
                  >
                    {d.getDate()}
                  </p>

                  <ul className="flex flex-col gap-1">
                    {items.slice(0, 3).map((t) => {
                      const hecha = t.status === "done";
                      const empresa = resolver(t.workspaceSlug);
                      return (
                        <li
                          key={t.id}
                          title={`${t.title} · ${empresa.name}`}
                          className="flex items-center gap-1 truncate rounded px-1 py-0.5 text-[10.5px]"
                          style={{
                            background: "var(--ws-surface-3)",
                            color: hecha
                              ? "var(--ws-ink-muted)"
                              : "var(--ws-ink)",
                            textDecoration: hecha ? "line-through" : undefined,
                          }}
                        >
                          <span
                            className="size-1 shrink-0 rounded-full"
                            style={{ background: empresa.chip }}
                            aria-hidden
                          />
                          <span className="truncate">{t.title}</span>
                        </li>
                      );
                    })}
                    {items.length > 3 && (
                      <li className="px-1 text-[10px] text-ws-ink-muted">
                        +{items.length - 3} más
                      </li>
                    )}
                  </ul>

                  {vencidas > 0 && (
                    <p
                      className="mt-1 px-1 text-[10px] font-bold"
                      style={{ color: "var(--ws-critical)" }}
                    >
                      {vencidas} sin hacer
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="mt-4 text-[12.5px] text-ws-ink-muted">
        Solo tareas con fecha. Las publicaciones, cobros y pagos se añadirán
        cuando existan sus módulos.
      </p>
    </div>
  );
}
