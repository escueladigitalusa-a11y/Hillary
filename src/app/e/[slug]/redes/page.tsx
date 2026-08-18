import type { Metadata } from "next";
import { VistaRedes } from "@/features/empresa/vista-redes";
import { getPublicaciones } from "@/features/empresa/queries";
import { resolverEmpresa } from "@/lib/empresa";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Redes sociales · Hillary OS" };

export default async function RedesEmpresa({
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

  const publicaciones = await getPublicaciones(ws?.id ?? "");

  return (
    <VistaRedes slug={slug} chip={empresa.chip} publicaciones={publicaciones} />
  );
}
