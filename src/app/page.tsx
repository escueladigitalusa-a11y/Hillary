import { AppShell } from "@/components/layout/app-shell";
import { TodayView } from "@/features/today/today-view";
import {
  getHabitosActivos,
  getMisEmpresas,
  getTareasAbiertas,
  getUsuaria,
} from "@/lib/queries";

/**
 * Server Component: los datos se piden en el servidor con la sesión de la
 * usuaria, así RLS aplica antes de que nada llegue al navegador.
 */
export default async function Home() {
  const [empresas, tareas, habitos, usuaria] = await Promise.all([
    getMisEmpresas(),
    getTareasAbiertas(),
    getHabitosActivos(),
    getUsuaria(),
  ]);

  return (
    <AppShell workspaces={empresas} email={usuaria?.email} actual="/">
      <TodayView tareas={tareas} habitos={habitos} />
    </AppShell>
  );
}
