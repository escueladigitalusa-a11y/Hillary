import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { TablaTareas } from "@/features/tasks/tabla-tareas";
import { getMisEmpresas, getTodasLasTareas, getUsuaria } from "@/lib/queries";

export const metadata: Metadata = { title: "Tareas · Hillary OS" };

export default async function TareasPage() {
  const [empresas, tareas, usuaria] = await Promise.all([
    getMisEmpresas(),
    getTodasLasTareas(),
    getUsuaria(),
  ]);

  return (
    <AppShell workspaces={empresas} email={usuaria?.email} actual="/tareas">
      <div className="mx-auto max-w-[1100px]">
        <header className="mb-6">
          <h1
            className="text-[34px] font-bold leading-[1.05] tracking-[-0.03em] text-ws-ink"
            style={{ fontFamily: "var(--ws-font-display)" }}
          >
            Tareas
          </h1>
          <p className="mt-1.5 text-[14.5px] text-ws-ink-2">
            Todo lo capturado, filtrable. La pantalla Hoy solo enseña las tres
            más importantes.
          </p>
        </header>

        <TablaTareas tareas={tareas} />
      </div>
    </AppShell>
  );
}
