"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface ItemChecklist {
  id: string;
  label: string;
  is_done: boolean;
}

/**
 * Checklists de tarea.
 *
 * El esquema separa checklists de checklist_items para permitir varias
 * listas por tarea. Aquí se usa una sola, implícita: pedir "crea una lista"
 * antes de "añade un paso" es un clic que no aporta nada.
 */
async function listaDe(taskId: string): Promise<string | null> {
  const supabase = await createClient();

  const { data: existente } = await supabase
    .from("checklists")
    .select("id")
    .eq("entity_type", "task")
    .eq("entity_id", taskId)
    .limit(1)
    .maybeSingle();

  if (existente) return existente.id;

  const { data: tarea } = await supabase
    .from("tasks")
    .select("workspace_id")
    .eq("id", taskId)
    .maybeSingle();

  if (!tarea) return null;

  const { data: nueva } = await supabase
    .from("checklists")
    .insert({
      entity_type: "task",
      entity_id: taskId,
      workspace_id: tarea.workspace_id,
      name: "Pasos",
    })
    .select("id")
    .maybeSingle();

  return nueva?.id ?? null;
}

export async function crearItem(slug: string, taskId: string, titulo: string) {
  const listaId = await listaDe(taskId);
  if (!listaId) return;

  const supabase = await createClient();
  const { data: ultimo } = await supabase
    .from("checklist_items")
    .select("sort_order")
    .eq("checklist_id", listaId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  await supabase.from("checklist_items").insert({
    checklist_id: listaId,
    label: titulo,
    sort_order: (ultimo?.sort_order ?? 0) + 1,
  });

  revalidatePath(`/e/${slug}/tareas`);
}

export async function alternarItem(slug: string, id: string, hecho: boolean) {
  const supabase = await createClient();
  await supabase.from("checklist_items").update({ is_done: hecho }).eq("id", id);
  revalidatePath(`/e/${slug}/tareas`);
}
