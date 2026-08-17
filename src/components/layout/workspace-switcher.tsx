"use client";

import { useEffect, useState } from "react";
import { CORE_WORKSPACE, type Workspace, type WorkspaceSlug } from "@/lib/workspaces";

/**
 * Switcher de empresa.
 *
 * Reinyecta la identidad completa escribiendo `data-ws` en <html>. No recarga,
 * no vuelve a pedir datos, no hay destello: la cascada de CSS resuelve el
 * nuevo token set y todas las utilidades cambian de valor a la vez.
 *
 * Es la demostración del criterio CA-04 de la propuesta.
 */
export function WorkspaceSwitcher({
  current,
  onChange,
  workspaces,
}: {
  current: WorkspaceSlug;
  onChange: (slug: WorkspaceSlug) => void;
  /** Lista real, incluida la entrada virtual "todas las empresas". */
  workspaces: Workspace[];
}) {
  const [open, setOpen] = useState(false);
  const ws = workspaces.find((w) => w.slug === current) ?? CORE_WORKSPACE;

  useEffect(() => {
    // El tema aplicado es brandTheme, no slug: las tres marcas personales
    // heredan el núcleo y por eso comparten token set.
    document.documentElement.dataset.ws = ws.brandTheme;
  }, [ws.brandTheme]);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex w-full items-center gap-2.5 rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2 px-3 py-2.5 text-left transition-colors hover:bg-ws-surface-3"
        style={{ minHeight: "var(--touch-min)" }}
      >
        <span
          aria-hidden
          className="size-2.5 shrink-0 rounded-full"
          style={{ background: ws.chip }}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold text-ws-ink">
            {ws.name}
          </span>
          <span className="block text-[10px] uppercase tracking-[0.1em] text-ws-ink-muted">
            {ws.currency} · {ws.tz.split("/")[1]?.replace("_", " ")}
          </span>
        </span>
        <svg
          width="12" height="12" viewBox="0 0 12 12" aria-hidden
          className="shrink-0 text-ws-ink-muted"
          style={{ transform: open ? "rotate(180deg)" : undefined }}
        >
          <path d="M2 4.5 6 8.5 10 4.5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden />
          <ul
            role="listbox"
            className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 overflow-hidden rounded-[var(--radius-ws)] border border-ws-line bg-ws-surface-2 py-1 shadow-2xl"
          >
            {workspaces.map((w) => (
              <li key={w.slug}>
                <button
                  role="option"
                  aria-selected={w.slug === current}
                  onClick={() => {
                    onChange(w.slug);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13.5px] text-ws-ink-2 transition-colors hover:bg-ws-surface-3 hover:text-ws-ink"
                >
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: w.chip }}
                  />
                  <span className="flex-1 truncate">{w.name}</span>
                  {w.brandTheme === "hillary" && w.slug !== "hillary" && (
                    <span className="text-[9px] uppercase tracking-[0.1em] text-ws-ink-muted">
                      núcleo
                    </span>
                  )}
                  {w.slug === current && (
                    <span className="text-ws-accent" aria-hidden>✓</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
