import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface Finanzas {
  ingresos: number;
  egresos: number;
  beneficio: number;
  hayDatos: boolean;
}

/** Ingresos y egresos del mes en curso. */
export async function getFinanzasDelMes(workspaceId: string): Promise<Finanzas> {
  const supabase = await createClient();
  const hoy = new Date();
  const desde = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
    .toISOString()
    .slice(0, 10);

  const { data, error } = await supabase
    .from("transactions")
    .select("direction, amount")
    .eq("workspace_id", workspaceId)
    .gte("issued_at", desde)
    .is("deleted_at", null);

  if (error || !data || data.length === 0) {
    return { ingresos: 0, egresos: 0, beneficio: 0, hayDatos: false };
  }

  let ingresos = 0;
  let egresos = 0;
  for (const t of data) {
    const m = Number(t.amount) || 0;
    if (t.direction === "in") ingresos += m;
    else egresos += m;
  }

  return { ingresos, egresos, beneficio: ingresos - egresos, hayDatos: true };
}

export interface Meta {
  id: string;
  name: string;
  period_type: string;
  target_value: number | null;
  current_value: number | null;
  unit: string | null;
  period_end: string;
}

export async function getMetas(workspaceId: string): Promise<Meta[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("goals")
    .select("id, name, period_type, target_value, current_value, unit, period_end")
    .eq("workspace_id", workspaceId)
    .is("archived_at", null)
    .order("period_end");

  if (error || !data) return [];
  return data as Meta[];
}

export interface Actividad {
  id: string;
  name: string;
  cadence: { rrule?: string } | null;
  is_active: boolean;
}

/** El tracker configurable: son hábitos, con su regla de repetición. */
export async function getActividades(workspaceId: string): Promise<Actividad[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("habits")
    .select("id, name, cadence, is_active")
    .eq("workspace_id", workspaceId)
    .is("archived_at", null)
    .order("sort_order");

  if (error || !data) return [];
  return data as Actividad[];
}

export interface ItemChecklistLeido {
  id: string;
  label: string;
  is_done: boolean;
}

/** Checklists de un lote de tareas, en un solo viaje. */
export async function getChecklists(
  taskIds: string[],
): Promise<Record<string, ItemChecklistLeido[]>> {
  if (taskIds.length === 0) return {};
  const supabase = await createClient();

  const { data: listas } = await supabase
    .from("checklists")
    .select("id, entity_id")
    .eq("entity_type", "task")
    .in("entity_id", taskIds);

  if (!listas || listas.length === 0) return {};

  const { data: items } = await supabase
    .from("checklist_items")
    .select("id, checklist_id, label, is_done")
    .in(
      "checklist_id",
      listas.map((l) => l.id),
    )
    .order("sort_order");

  const porLista = new Map(listas.map((l) => [l.id, l.entity_id as string]));
  const salida: Record<string, ItemChecklistLeido[]> = {};

  for (const i of items ?? []) {
    const taskId = porLista.get(i.checklist_id as string);
    if (!taskId) continue;
    (salida[taskId] ??= []).push({
      id: i.id,
      label: i.label,
      is_done: i.is_done,
    });
  }

  return salida;
}

/** Tareas de una empresa concreta. */
export async function getTareasDe(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(
      "id, title, priority, importance, impact, effort, due_at, created_at, estimate_min, status",
    )
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(300);

  if (error || !data) return [];
  return data.map((t) => ({
    ...t,
    workspaceSlug: "",
    workspaceName: "",
  }));
}

export interface Publicacion {
  id: string;
  title: string;
  format: string | null;
  hook: string | null;
  idea: string | null;
  cta: string | null;
  publish_date: string | null;
  published_url: string | null;
}

/** Feed de contenido. Un post es un content_item; la idea vive con él. */
export async function getPublicaciones(
  workspaceId: string,
): Promise<Publicacion[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content_items")
    .select("id, title, format, hook, idea, cta, publish_date, published_url")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("publish_date", { ascending: false, nullsFirst: false })
    .limit(120);

  if (error || !data) return [];
  return data as Publicacion[];
}
