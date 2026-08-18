import type { Metadata } from "next";
import { VistaOverview } from "@/features/empresa/vista-overview";
import {
  getActividades,
  getFinanzasDelMes,
  getMetas,
} from "@/features/empresa/queries";
import { resolverEmpresa } from "@/lib/empresa";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Overview · Hillary OS" };

export default async function OverviewEmpresa({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { empresa } = await resolverEmpresa(slug);

  const supabase = await createClient();
  const { data: ws } = await supabase
    .from("workspaces")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  const id = ws?.id ?? "";

  const [finanzas, metas, actividades] = await Promise.all([
    getFinanzasDelMes(id),
    getMetas(id),
    getActividades(id),
  ]);

  return (
    <VistaOverview
      slug={slug}
      nombre={empresa.name}
      chip={empresa.chip}
      finanzas={finanzas}
      metas={metas}
      actividades={actividades}
    />
  );
}
