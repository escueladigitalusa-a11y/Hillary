"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { WorkspaceSwitcher } from "./workspace-switcher";
import { cerrarSesion } from "@/app/login/actions";
import { CORE_WORKSPACE, type Workspace, type WorkspaceSlug } from "@/lib/workspaces";

const WorkspaceContext = createContext<Workspace>(CORE_WORKSPACE);
const ListaContext = createContext<Workspace[]>([CORE_WORKSPACE]);

export const useWorkspace = () => useContext(WorkspaceContext);
export const useWorkspaces = () => useContext(ListaContext);

/** Resuelve slug → empresa contra la lista real, no contra una constante. */
export function useResolver() {
  const lista = useContext(ListaContext);
  return (slug: string): Workspace =>
    lista.find((w) => w.slug === slug) ?? CORE_WORKSPACE;
}

/** Navegación global de la sección 47 del brief. Las marcadas v1 ya existen. */
const NAV = [
  { href: "/", label: "Hoy", v1: true },
  { href: "/inbox", label: "Inbox", v1: false },
  { href: "/tasks", label: "Tareas", v1: false },
  { href: "/calendar", label: "Calendario", v1: false },
  { href: "/projects", label: "Proyectos", v1: false },
  { href: "/habits", label: "Hábitos", v1: false },
  { href: "/goals", label: "Metas", v1: false },
  { href: "/crm", label: "CRM", v1: false },
  { href: "/finances", label: "Finanzas", v1: false },
  { href: "/content", label: "Contenido", v1: false },
  { href: "/analytics", label: "Analytics", v1: false },
];

export function AppShell({
  children,
  workspaces,
  email,
}: {
  children: ReactNode;
  /** Las empresas reales de la base. RLS ya garantiza que son las suyas. */
  workspaces: Workspace[];
  email?: string;
}) {
  // Defensivo: si la consulta falla o llega vacía, el shell sigue en pie
  // mostrando solo la vista global. Antes reventaba con "not iterable".
  const lista = [CORE_WORKSPACE, ...(Array.isArray(workspaces) ? workspaces : [])];
  const [slug, setSlug] = useState<WorkspaceSlug>("hillary");
  const ws = lista.find((w) => w.slug === slug) ?? CORE_WORKSPACE;

  return (
    <ListaContext.Provider value={lista}>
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

            <nav className="grid grid-cols-2 gap-0.5 lg:block">
              {NAV.map((item) => (
                <span
                  key={item.href}
                  aria-disabled={!item.v1}
                  aria-current={item.href === "/" ? "page" : undefined}
                  className={`flex items-center justify-between rounded-[var(--radius-ws)] px-3 py-2 text-[13.5px] ${
                    item.href === "/"
                      ? "bg-ws-accent-soft font-semibold text-ws-accent"
                      : "text-ws-ink-muted opacity-50"
                  }`}
                >
                  {item.label}
                  {!item.v1 && (
                    <span className="text-[9px] uppercase tracking-[0.1em]">
                      pronto
                    </span>
                  )}
                </span>
              ))}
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
    </ListaContext.Provider>
  );
}
