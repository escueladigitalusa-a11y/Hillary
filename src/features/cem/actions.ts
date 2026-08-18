"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type EstadoCem = { ok?: string; error?: string };

/**
 * CEM · Escritura.
 *
 * `path` es ltree y es NOT NULL: se construye a partir del padre para que
 * un subárbol se pueda consultar de una sola vez. Las etiquetas ltree solo
 * admiten letras, números y guion bajo, de ahí el prefijo con letra.
 */
async function siguienteOrden(
  supabase: Awaited<ReturnType<typeof createClient>>,
  programId: string,
  parentId: string | null,
): Promise<number> {
  const q = supabase
    .from("learning_nodes")
    .select("sort_order")
    .eq("program_id", programId)
    .order("sort_order", { ascending: false })
    .limit(1);

  const { data } = parentId
    ? await q.eq("parent_id", parentId)
    : await q.is("parent_id", null);

  return (data?.[0]?.sort_order ?? 0) + 1;
}

export async function crearPrograma(
  _previo: EstadoCem,
  formData: FormData,
): Promise<EstadoCem> {
  const titulo = String(formData.get("titulo") ?? "").trim();
  const kind = String(formData.get("kind") ?? "").trim();

  if (!titulo) return { error: "Ponle un título." };
  if (!kind) return { error: "Falta el tipo." };

  const supabase = await createClient();
  const { data: ws } = await supabase
    .from("workspaces")
    .select("id")
    .eq("slug", "cem")
    .maybeSingle();

  if (!ws) return { error: "No se encontró CEM." };

  const { error } = await supabase.from("learning_programs").insert({
    workspace_id: ws.id,
    kind,
    title: titulo,
    status: "planning",
  });

  if (error) return { error: `No se pudo crear: ${error.message}` };

  revalidatePath("/cem");
  return { ok: "Creado" };
}

export async function guardarPrograma(
  id: string,
  campos: { title?: string; description?: string; status?: string },
) {
  const supabase = await createClient();
  await supabase
    .from("learning_programs")
    .update({ ...campos, updated_at: new Date().toISOString() })
    .eq("id", id);

  revalidatePath("/cem");
  revalidatePath(`/cem/${id}`);
}

export async function crearNodo(
  programId: string,
  parentId: string | null,
  tipo: "module" | "micromodule",
  titulo: string,
) {
  const supabase = await createClient();
  const orden = await siguienteOrden(supabase, programId, parentId);

  let path = `${tipo === "module" ? "m" : "n"}${orden}`;
  if (parentId) {
    const { data: padre } = await supabase
      .from("learning_nodes")
      .select("path")
      .eq("id", parentId)
      .maybeSingle();
    if (padre?.path) path = `${padre.path}.n${orden}`;
  }

  await supabase.from("learning_nodes").insert({
    program_id: programId,
    parent_id: parentId,
    node_type: tipo,
    title: titulo,
    sort_order: orden,
    path,
  });

  revalidatePath(`/cem/${programId}`);
}

export async function guardarNodo(
  programId: string,
  id: string,
  campos: {
    title?: string;
    content?: string;
    media_url?: string;
    media_notes?: string;
    video_script?: string;
    duration_min?: number | null;
    content_ready?: boolean;
  },
) {
  const supabase = await createClient();
  await supabase
    .from("learning_nodes")
    .update({ ...campos, updated_at: new Date().toISOString() })
    .eq("id", id);

  revalidatePath(`/cem/${programId}`);
}

export async function borrarNodo(programId: string, id: string) {
  const supabase = await createClient();
  // El borrado en cascada del esquema se lleva los micromódulos hijos.
  await supabase.from("learning_nodes").delete().eq("id", id);
  revalidatePath(`/cem/${programId}`);
}
