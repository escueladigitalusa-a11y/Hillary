import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { VistaPrograma } from "@/features/cem/vista-programa";
import { getNodos, getPrograma } from "@/features/cem/queries";
import { getMisEmpresas, getUsuaria } from "@/lib/queries";

export const metadata: Metadata = { title: "CEM · Hillary OS" };

export default async function ProgramaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [empresas, programa, nodos, usuaria] = await Promise.all([
    getMisEmpresas(),
    getPrograma(id),
    getNodos(id),
    getUsuaria(),
  ]);

  if (!programa) notFound();

  return (
    <AppShell workspaces={empresas} email={usuaria?.email} actual="/cem">
      <VistaPrograma programa={programa} nodos={nodos} />
    </AppShell>
  );
}
