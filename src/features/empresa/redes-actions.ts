"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type EstadoRedes = { ok?: string; error?: string };

/**
 * El feed de Instagram.
 *
 * content_items exige pipeline y etapa; se toma el pipeline de contenido
 * sembrado y su primera etapa, para que crear un post sea escribir un
 * título y nada más.
 */
export async function crearPublicacion(
  _previo: EstadoRedes,
  formData: FormData,
): Promise<EstadoRedes> {
  const slug = String(formData.get("slug") ?? "");
  const titulo = String(formData.get("titulo") ?? "").trim();
  const formato = String(formData.get("formato") ?? "post");

  if (!titulo) return { error: "Escribe de qué va la publicación." };

  const supabase = await createClient();
  const { data: ws } = await supabase
    .from("workspaces")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (!ws) return { error: "Empresa no encontrada." };

  const { data: pipeline } = await supabase
    .from("pipelines")
    .select("id")
    .eq("workspace_id", ws.id)
    .eq("entity_type", "content_item")
    .limit(1)
    .maybeSingle();

  if (!pipeline) {
    return { error: "Falta el pipeline de contenido en esta empresa." };
  }

  const { data: etapa } = await supabase
    .from("pipeline_stages")
    .select("id")
    .eq("pipeline_id", pipeline.id)
    .order("sort_order")
    .limit(1)
    .maybeSingle();

  if (!etapa) return { error: "El pipeline de contenido no tiene etapas." };

  const { error } = await supabase.from("content_items").insert({
    workspace_id: ws.id,
    pipeline_id: pipeline.id,
    stage_id: etapa.id,
    title: titulo,
    format: formato,
  });

  if (error) return { error: `No se pudo crear: ${error.message}` };

  revalidatePath(`/e/${slug}/redes`);
  return { ok: "Publicación añadida" };
}

export async function guardarPublicacion(
  slug: string,
  id: string,
  campos: {
    title?: string;
    hook?: string;
    idea?: string;
    cta?: string;
    publish_date?: string | null;
  },
) {
  const supabase = await createClient();
  await supabase
    .from("content_items")
    .update({ ...campos, updated_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath(`/e/${slug}/redes`);
}
