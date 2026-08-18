import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { resolverEmpresa } from "@/lib/empresa";
import { getUsuaria } from "@/lib/queries";

/**
 * Contenedor de empresa. Fija la marca en el servidor para que la primera
 * pintura ya llegue con su identidad, sin destello del tema núcleo.
 */
export default async function EmpresaLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ empresa, empresas }, usuaria] = await Promise.all([
    resolverEmpresa(slug),
    getUsuaria(),
  ]);

  return (
    <AppShell
      workspaces={empresas}
      email={usuaria?.email}
      actual="/"
      fijarEmpresa={empresa.slug}
    >
      {children}
    </AppShell>
  );
}
