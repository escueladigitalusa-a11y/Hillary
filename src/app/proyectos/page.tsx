import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { VistaProyectos } from "@/features/projects/vista-proyectos";
import { getMisEmpresas, getProyectos, getUsuaria } from "@/lib/queries";

export const metadata: Metadata = { title: "Proyectos · Hillary OS" };

export default async function ProyectosPage() {
  const [empresas, proyectos, usuaria] = await Promise.all([
    getMisEmpresas(),
    getProyectos(),
    getUsuaria(),
  ]);

  return (
    <AppShell workspaces={empresas} email={usuaria?.email} actual="/proyectos">
      <VistaProyectos proyectos={proyectos} />
    </AppShell>
  );
}
