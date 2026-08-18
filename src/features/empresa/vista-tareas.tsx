"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import { MenuEmpresa } from "@/components/layout/menu-empresa";
import { completarTarea } from "@/lib/actions";
import { priorityScore, urgency } from "@/lib/priority";
import type { TareaHoy } from "@/lib/queries";
import { alternarItem, crearItem, type ItemChecklist } from "./checklist-actions";

type Vista = "lista" | "grid";
type Filtro = "abiertas" | "hechas" | "todas";

function prioridad(s: number) {
  if (s >= 6) return { t: "alta", c: "var(--ws-critical)" };
  if (s >= 3.5) return { t: "media", c: "var(--ws-warning)" };
  return { t: "baja", c: "var(--ws-ink-muted)" };
}

export function VistaTareas({
  slug,
  chip,
  tareas,
  checklists,
}: {
  slug: string;
  chip: string;
  tareas: TareaHoy[];
  checklists: Record<string, ItemChecklist[]>;
}) {
  const [vista, setVista] = useState<Vista>("lista");
  const [filtro, setFiltro] = useState<Filtro>("abiertas");
  const [abiertas, setAbiertas] = useState<Set<string>>(new Set());

  const [optimistas, alternarTarea] = useOptimistic(
    tareas,
    (e, { id, hecha }: { id: string; hecha: boolean }) =>
      e.map((t) => (t.id === id ? { ...t, status: hecha ? "done" : "pending" } : t)),
  );
  const [, startTransition] = useTransition();

  const visibles = useMemo(
    () =>
      optimistas
        .filter((t) => {
          const hecha = t.status === "done" || t.status === "cancelled";
          return filtro === "todas" ? true : filtro === "hechas" ? hecha : !hecha;
        })
        .sort((a, b) => {
          const s = (t: TareaHoy) =>
            priorityScore({
              ...t,
              dueAt: t.due_at ? new Date(t.due_at) : null,
              createdAt: t.created_at ? new Date(t.created_at) : null,
            });
          return s(b) - s(a);
        }),
    [optimistas, filtro],
  );

  function alternarAbierta(id: string) {
    setAbiertas((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <div className="mx-auto max-w-[1000px]">
      <MenuEmpresa slug={slug} chip={chip} actual="tareas" />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex gap-1.5" role="tablist" aria-label="Filtro">
          {(["abiertas", "hechas", "todas"] as Filtro[]).map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filtro === f}
              onClick={() => setFiltro(f)}
              className="rounded-full border px-3 py-1.5 text-[13px] capitalize transition-colors"
              style={{
                borderColor: filtro === f ? chip : "var(--ws-line)",
                background:
                  filtro === f
                    ? `color-mix(in srgb, ${chip} 14%, transparent)`
                    : "transparent",
                color: filtro === f ? "var(--ws-ink)" : "var(--ws-ink-2)",
              }}
            >
              {f}
            </button>
          ))}
        </div>

        <div
          className="ml-auto flex gap-1.5"
          role="group"
          aria-label="Forma de ver"
        >
          {(["lista", "grid"] as Vista[]).map((v) => (
            <button
              key={v}
              onClick={() => setVista(v)}
              aria-pressed={vista === v}
              className="rounded-full border px-3 py-1.5 text-[13px] capitalize transition-colors"
              style={{
                borderColor: vista === v ? chip : "var(--ws-line)",
                color: vista === v ? "var(--ws-ink)" : "var(--ws-ink-2)",
              }}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {visibles.length === 0 ? (
        <div className="pane p-7">
          <p className="text-[14.5px] text-ws-ink-2">Nada con este filtro.</p>
        </div>
      ) : (
        <ul
          className={
            vista === "grid"
              ? "grid gap-3 sm:grid-cols-2"
              : "flex flex-col gap-2"
          }
        >
          {visibles.map((t) => {
            const hecha = t.status === "done" || t.status === "cancelled";
            const vence = t.due_at ? new Date(t.due_at) : null;
            const p = prioridad(
              priorityScore({
                ...t,
                dueAt: vence,
                createdAt: t.created_at ? new Date(t.created_at) : null,
              }),
            );
            const vencida = !hecha && vence !== null && urgency(vence) === 10;
            const items = checklists[t.id] ?? [];
            const hechos = items.filter((i) => i.is_done).length;
            const abierta = abiertas.has(t.id);

            return (
              <li
                key={t.id}
                className="rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2"
              >
                <div className="flex items-start gap-3 p-3.5">
                  <button
                    type="button"
                    aria-label={hecha ? "Reabrir" : "Completar"}
                    aria-pressed={hecha}
                    onClick={() =>
                      startTransition(async () => {
                        alternarTarea({ id: t.id, hecha: !hecha });
                        await completarTarea(t.id, !hecha);
                      })
                    }
                    className="mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full border text-[11px] font-bold"
                    style={{
                      borderColor: hecha ? "var(--ws-success)" : "var(--ws-line)",
                      background: hecha ? "var(--ws-success)" : "transparent",
                      color: "var(--ws-bg)",
                    }}
                  >
                    {hecha ? "✓" : ""}
                  </button>

                  <button
                    type="button"
                    onClick={() => alternarAbierta(t.id)}
                    aria-expanded={abierta}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span
                      className="block text-[14px] font-semibold"
                      style={{
                        color: hecha ? "var(--ws-ink-muted)" : "var(--ws-ink)",
                        textDecoration: hecha ? "line-through" : undefined,
                      }}
                    >
                      {t.title}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] uppercase tracking-[0.08em] text-ws-ink-muted">
                      {!hecha && <span style={{ color: p.c }}>prioridad {p.t}</span>}
                      {vence && (
                        <>
                          <span aria-hidden>·</span>
                          <span style={{ color: vencida ? "var(--ws-critical)" : undefined }}>
                            {vencida ? "vencida " : "vence "}
                            {vence.toLocaleDateString("es", {
                              day: "numeric",
                              month: "short",
                              timeZone: "America/New_York",
                            })}
                          </span>
                        </>
                      )}
                      {items.length > 0 && (
                        <>
                          <span aria-hidden>·</span>
                          <span className="tabular">
                            {hechos}/{items.length}
                          </span>
                        </>
                      )}
                    </span>
                  </button>

                  <span
                    aria-hidden
                    className="mt-1 shrink-0 text-[10px] text-ws-ink-muted transition-transform"
                    style={{ transform: abierta ? "rotate(90deg)" : undefined }}
                  >
                    ▶
                  </span>
                </div>

                {abierta && (
                  <Checklist
                    taskId={t.id}
                    slug={slug}
                    chip={chip}
                    items={items}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Checklist({
  taskId,
  slug,
  chip,
  items,
}: {
  taskId: string;
  slug: string;
  chip: string;
  items: ItemChecklist[];
}) {
  const [texto, setTexto] = useState("");
  const [optimistas, marcar] = useOptimistic(
    items,
    (e, { id, hecho }: { id: string; hecho: boolean }) =>
      e.map((i) => (i.id === id ? { ...i, is_done: hecho } : i)),
  );
  const [, startTransition] = useTransition();

  return (
    <div className="border-t border-ws-line p-3.5">
      {optimistas.length > 0 && (
        <ul className="mb-2.5 flex flex-col gap-1">
          {optimistas.map((i) => (
            <li key={i.id}>
              <button
                type="button"
                onClick={() =>
                  startTransition(async () => {
                    marcar({ id: i.id, hecho: !i.is_done });
                    await alternarItem(slug, i.id, !i.is_done);
                  })
                }
                aria-pressed={i.is_done}
                className="flex w-full items-center gap-2.5 rounded px-1 py-1 text-left hover:bg-ws-surface-3"
              >
                <span
                  aria-hidden
                  className="grid size-[15px] shrink-0 place-items-center rounded-[4px] border text-[9px] font-bold"
                  style={{
                    borderColor: i.is_done ? chip : "var(--ws-line)",
                    background: i.is_done ? chip : "transparent",
                    color: "var(--ws-bg)",
                  }}
                >
                  {i.is_done ? "✓" : ""}
                </span>
                <span
                  className="min-w-0 flex-1 truncate text-[13px]"
                  style={{
                    color: i.is_done ? "var(--ws-ink-muted)" : "var(--ws-ink-2)",
                    textDecoration: i.is_done ? "line-through" : undefined,
                  }}
                >
                  {i.label}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!texto.trim()) return;
          const t = texto.trim();
          setTexto("");
          startTransition(() => crearItem(slug, taskId, t));
        }}
      >
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Añadir paso…"
          aria-label="Nuevo paso"
          className="w-full rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-3
                     px-2.5 py-1.5 text-[13px] text-ws-ink placeholder:text-ws-ink-muted
                     focus:border-ws-accent focus:outline-none"
        />
      </form>
    </div>
  );
}
