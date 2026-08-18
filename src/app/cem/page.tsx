import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { VistaCem } from "@/features/cem/vista-cem";
import { getProgramas } from "@/features/cem/queries";
import { SECCIONES, type Seccion } from "@/features/cem/tipos";
import { getMisEmpresas, getUsuaria } from "@/lib/queries";

export const metadata: Metadata = { title: "CEM · Hillary OS" };

export default async function CemPage({
  searchParams,
}: {
  searchParams: Promise<{ s?: string }>;
}) {
  const { s } = await searchParams;
  const seccion: Seccion = SECCIONES.some((x) => x.kind === s)
    ? (s as Seccion)
    : "course";

  const [empresas, programas, usuaria] = await Promise.all([
    getMisEmpresas(),
    getProgramas(seccion),
    getUsuaria(),
  ]);

  return (
    <AppShell workspaces={empresas} email={usuaria?.email} actual="/cem">
      <VistaCem seccion={seccion} programas={programas} />
    </AppShell>
  );
}
