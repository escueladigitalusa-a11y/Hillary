import "server-only";
import { notFound } from "next/navigation";
import { getMisEmpresas } from "@/lib/queries";
import type { Workspace } from "@/lib/workspaces";

/**
 * Resuelve la empresa de la ruta /e/[slug].
 * Si RLS no la devuelve, es que no es suya: 404 en vez de página vacía.
 */
export async function resolverEmpresa(slug: string): Promise<{
  empresa: Workspace;
  empresas: Workspace[];
}> {
  const empresas = await getMisEmpresas();
  const empresa = empresas.find((w) => w.slug === slug);
  if (!empresa) notFound();
  return { empresa, empresas };
}
