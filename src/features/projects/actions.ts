"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type EstadoProyecto = { ok?: string; error?: string };

export async function crearProyecto(
  _previo: EstadoProyecto,
  formData: FormData,
): Promise<EstadoProyecto> {
  const nombre = String(formData.get("nombre") ?? "").trim();
  const slug = String(formData.get("workspace") ?? "").trim();

  if (!nombre) return { error: "Ponle nombre al proyecto." };
  if (!slug) return { error: "Elige a qué empresa pertenece." };

  const supabase = await createClient();
  const { data: ws } = await supabase
    .from("workspaces")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (!ws) return { error: "No se encontró esa empresa." };

  const { error } = await supabase
    .from("projects")
    .insert({ workspace_id: ws.id, name: nombre, status: "active" });

  if (error) return { error: `No se pudo crear: ${error.message}` };

  revalidatePath("/proyectos");
  return { ok: "Proyecto creado" };
}
