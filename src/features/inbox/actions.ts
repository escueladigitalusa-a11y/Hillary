"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * Inbox universal — sección 3 del brief, arreglo 16.
 *
 * Tú lo pediste así: escribir "crear campaña de cuadros para el Día de las
 * Madres" y decidir DESPUÉS si es tarea, proyecto, idea o contenido. Hasta
 * ahora Quick Add creaba tareas directamente y esa decisión no existía.
 *
 * La captura no pregunta ni empresa: pararse a elegir rompe el flujo. Se
 * asigna al convertir.
 */

export type EstadoInbox = { ok?: string; error?: string };

export async function capturarEnInbox(
  _previo: EstadoInbox,
  formData: FormData,
): Promise<EstadoInbox> {
  const texto = String(formData.get("texto") ?? "").trim();
  if (!texto) return { error: "Escribe algo primero." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión caducada. Vuelve a entrar." };

  const slug = String(formData.get("workspace") ?? "").trim();
  let workspaceId: string | null = null;
  if (slug) {
    const { data } = await supabase
      .from("workspaces")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    workspaceId = data?.id ?? null;
  }

  const { error } = await supabase.from("inbox_items").insert({
    user_id: user.id,
    workspace_id: workspaceId,
    raw_text: texto,
    source: "quick_add",
  });

  if (error) return { error: `No se pudo guardar: ${error.message}` };

  revalidatePath("/inbox");
  revalidatePath("/");
  return { ok: "Guardado en el Inbox" };
}

/** Convierte una captura en tarea y la marca procesada. */
export async function convertirEnTarea(id: string, slug: string) {
  const supabase = await createClient();

  const [{ data: item }, { data: ws }] = await Promise.all([
    supabase.from("inbox_items").select("raw_text").eq("id", id).maybeSingle(),
    supabase.from("workspaces").select("id").eq("slug", slug).maybeSingle(),
  ]);

  if (!item || !ws) return;

  const { data: tarea } = await supabase
    .from("tasks")
    .insert({
      workspace_id: ws.id,
      title: item.raw_text,
      status: "pending",
      priority: 5,
      importance: 5,
      impact: 5,
      effort: 5,
    })
    .select("id")
    .maybeSingle();

  await supabase
    .from("inbox_items")
    .update({
      processed_at: new Date().toISOString(),
      converted_to_type: "task",
      converted_to_id: tarea?.id ?? null,
      workspace_id: ws.id,
    })
    .eq("id", id);

  revalidatePath("/inbox");
  revalidatePath("/tareas");
  revalidatePath("/");
}

/** Convierte una captura en proyecto. */
export async function convertirEnProyecto(id: string, slug: string) {
  const supabase = await createClient();

  const [{ data: item }, { data: ws }] = await Promise.all([
    supabase.from("inbox_items").select("raw_text").eq("id", id).maybeSingle(),
    supabase.from("workspaces").select("id").eq("slug", slug).maybeSingle(),
  ]);

  if (!item || !ws) return;

  const { data: proyecto } = await supabase
    .from("projects")
    .insert({ workspace_id: ws.id, name: item.raw_text, status: "active" })
    .select("id")
    .maybeSingle();

  await supabase
    .from("inbox_items")
    .update({
      processed_at: new Date().toISOString(),
      converted_to_type: "project",
      converted_to_id: proyecto?.id ?? null,
      workspace_id: ws.id,
    })
    .eq("id", id);

  revalidatePath("/inbox");
  revalidatePath("/");
}

/** Descarta sin convertir. No borra: deja constancia de que se decidió. */
export async function descartar(id: string) {
  const supabase = await createClient();
  await supabase
    .from("inbox_items")
    .update({ processed_at: new Date().toISOString() })
    .eq("id", id);

  revalidatePath("/inbox");
  revalidatePath("/");
}
