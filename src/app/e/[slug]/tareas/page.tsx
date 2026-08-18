import type { Metadata } from "next";
import { VistaTareas } from "@/features/empresa/vista-tareas";
import { getChecklists, getTareasDe } from "@/features/empresa/queries";
import { resolverEmpresa } from "@/lib/empresa";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Tareas · Hillary OS" };

export default async function TareasEmpresa({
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

  const tareas = await getTareasDe(ws?.id ?? "");
  const checklists = await getChecklists(tareas.map((t) => t.id));

  return (
    <VistaTareas
      slug={slug}
      chip={empresa.chip}
      tareas={tareas}
      checklists={checklists}
    />
  );
}
