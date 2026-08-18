"use client";

import Link from "next/link";
import { createContext, useContext, useState, type ReactNode } from "react";
import { WorkspaceSwitcher } from "./workspace-switcher";
import { cerrarSesion } from "@/app/login/actions";
import { CORE_WORKSPACE, type Workspace, type WorkspaceSlug } from "@/lib/workspaces";

const WorkspaceContext = createContext<Workspace>(CORE_WORKSPACE);
const CambiarContext = createContext<(slug: string) => void>(() => {});
const ListaContext = createContext<Workspace[]>([CORE_WORKSPACE]);

export const useWorkspace = () => useContext(WorkspaceContext);
export const useWorkspaces = () => useContext(ListaContext);
/** Cambia de empresa desde cualquier punto, p. ej. las tarjetas del Command Center. */
export const useCambiarEmpresa = () => useContext(CambiarContext);

/** Resuelve slug → empresa contra la lista real, no contra una constante. */
export function useResolver() {
  const lista = useContext(ListaContext);
  return (slug: string): Workspace =>
    lista.find((w) => w.slug === slug) ?? CORE_WORKSPACE;
}

/**
 * Solo lo que funciona. Arreglo 08: lo pendiente se cuenta al pie, no
 * ocupa la navegación con diez entradas apagadas.
 */
const NAV = [
  { href: "/", label: "Hoy" },
  { href: "/tareas", label: "Tareas" },
  { href: "/calendario", label: "Calendario" },
  { href: "/proyectos", label: "Proyectos" },
  { href: "/cem", label: "CEM" },
];

const PENDIENTES = 5;

export function AppShell({
  children,
  workspaces,
  email,
  actual = "/",
  fijarEmpresa,
}: {
  children: ReactNode;
  /** Las empresas reales de la base. RLS ya garantiza que son las suyas. */
  workspaces: Workspace[];
  email?: string;
  /** Ruta activa, para marcarla en la navegación. */
  actual?: string;
  /** Fija la empresa desde el servidor: /e/[slug] entra ya con su marca. */
  fijarEmpresa?: string;
}) {
  // Defensivo: si la consulta falla o llega vacía, el shell sigue en pie
  // mostrando solo la vista global. Antes reventaba con "not iterable".
  const lista = [CORE_WORKSPACE, ...(Array.isArray(workspaces) ? workspaces : [])];
  const [slug, setSlug] = useState<WorkspaceSlug>(
    (fijarEmpresa as WorkspaceSlug) ?? "hillary",
  );
  const ws = lista.find((w) => w.slug === slug) ?? CORE_WORKSPACE;

  return (
    <ListaContext.Provider value={lista}>
      <CambiarContext.Provider value={(slug) => setSlug(slug as WorkspaceSlug)}>
      <WorkspaceContext.Provider value={ws}>
        <div className="flex min-h-dvh flex-col lg:flex-row">
          <aside className="flex shrink-0 flex-col border-b border-ws-line p-4 lg:h-dvh lg:w-[264px] lg:border-b-0 lg:border-r lg:p-5">
            <div className="mb-5">
              <p
                className="mb-4 text-[15px] font-bold tracking-[-0.02em] text-ws-ink"
                style={{ fontFamily: "var(--ws-font-display)" }}
              >
                Hillary OS
              </p>
              <WorkspaceSwitcher
                current={slug}
                onChange={setSlug}
                workspaces={lista}
              />
            </div>

            <nav className="flex flex-col gap-0.5">
              {NAV.map((item) => {
                const activa = item.href === actual;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={activa ? "page" : undefined}
                    className={`flex items-center rounded-[var(--radius-ws)] px-3 py-2 text-[13.5px] transition-colors ${
                      activa
                        ? "bg-ws-accent-soft font-semibold text-ws-accent"
                        : "text-ws-ink-2 hover:bg-ws-surface-3"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <p className="mt-3 px-3 text-[11.5px] leading-relaxed text-ws-ink-muted">
                Hábitos, metas, CRM, finanzas y contenido llegan en los
                próximos bloques — {PENDIENTES} pantallas en construcción.
              </p>
            </nav>

            {email && (
              <div className="mt-auto hidden border-t border-ws-line pt-4 lg:block">
                <p className="truncate text-[11.5px] text-ws-ink-muted">{email}</p>
                <form action={cerrarSesion}>
                  <button
                    type="submit"
                    className="mt-1.5 text-[12px] text-ws-ink-2 underline-offset-2 hover:underline"
                  >
                    Cerrar sesión
                  </button>
                </form>
              </div>
            )}
          </aside>

          <main className="min-w-0 flex-1 p-5 lg:p-8">{children}</main>
        </div>
      </WorkspaceContext.Provider>
      </CambiarContext.Provider>
    </ListaContext.Provider>
  );
}
