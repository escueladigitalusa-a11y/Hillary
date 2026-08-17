import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { VistaCalendario } from "@/features/calendar/vista-calendario";
import { getMisEmpresas, getTodasLasTareas, getUsuaria } from "@/lib/queries";

export const metadata: Metadata = { title: "Calendario · Hillary OS" };

export default async function CalendarioPage() {
  const [empresas, tareas, usuaria] = await Promise.all([
    getMisEmpresas(),
    getTodasLasTareas(),
    getUsuaria(),
  ]);

  return (
    <AppShell workspaces={empresas} email={usuaria?.email} actual="/calendario">
      <VistaCalendario tareas={tareas} />
    </AppShell>
  );
}
