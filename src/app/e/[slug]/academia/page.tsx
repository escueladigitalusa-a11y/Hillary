import type { Metadata } from "next";
import { MenuEmpresa } from "@/components/layout/menu-empresa";
import { VistaCem } from "@/features/cem/vista-cem";
import { getProgramas } from "@/features/cem/queries";
import { SECCIONES, type Seccion } from "@/features/cem/tipos";
import { resolverEmpresa } from "@/lib/empresa";

export const metadata: Metadata = { title: "Academia · Hillary OS" };

export default async function AcademiaEmpresa({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ s?: string }>;
}) {
  const [{ slug }, { s }] = await Promise.all([params, searchParams]);
  const { empresa } = await resolverEmpresa(slug);

  const seccion: Seccion = SECCIONES.some((x) => x.kind === s)
    ? (s as Seccion)
    : "course";
  const programas = await getProgramas(seccion);

  return (
    <div className="mx-auto max-w-[1000px]">
      <MenuEmpresa slug={slug} chip={empresa.chip} actual="academia" />
      <VistaCem seccion={seccion} programas={programas} base={`/e/${slug}/academia`} />
    </div>
  );
}
