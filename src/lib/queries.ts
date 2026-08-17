import "server-only";
import { createClient } from "@/lib/supabase/server";
import { describirCadencia, tocaHoy, type Cadencia } from "@/lib/cadencia";
import type { Workspace, WorkspaceSlug } from "@/lib/workspaces";

/**
 * Consultas de servidor.
 *
 * Ninguna filtra por workspace_id a mano: RLS ya limita cada SELECT a las
 * empresas donde la usuaria es miembro (current_workspaces() en schema.sql).
 * Si algún día se cuela un bug de filtrado aquí, la base sigue sin devolver
 * datos ajenos. Esa es la razón de poner la seguridad en Postgres y no aquí.
 */

/** Pastillas de color del switcher. Único distintivo de las marcas sin tema propio. */
const CHIPS: Record<string, string> = {
  hillary: "#8083FF",
  "happy-art": "#FF544B",
  marketologa: "#7A3CFF",
  cem: "#3E7BFF",
  impulso: "#4D8EFF",
  "escuela-digital": "#00B8D4",
  "soy-oscar": "#E8E8ED",
  manuel: "#4EDEA3",
};

export async function getMisEmpresas(): Promise<Workspace[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspaces")
    .select("slug, name, brand_theme, currency, tz")
    .order("sort_order");

  if (error || !data) return [];

  return data.map((w) => ({
    slug: w.slug as WorkspaceSlug,
    name: w.name,
    brandTheme: (w.brand_theme ?? "hillary") as WorkspaceSlug,
    currency: w.currency ?? "USD",
    tz: w.tz ?? "America/New_York",
    chip: CHIPS[w.slug] ?? "#8083FF",
    modules: [],
  }));
}

export interface TareaHoy {
  id: string;
  title: string;
  priority: number;
  importance: number;
  impact: number;
  effort: number;
  due_at: string | null;
  created_at: string | null;
  estimate_min: number | null;
  status: string;
  workspaceSlug: string;
  workspaceName: string;
}

/**
 * Tareas abiertas. Se traen todas las empresas de una vez y se filtra en
 * memoria al cambiar de empresa: son pocas y evita una consulta por cambio.
 */
export async function getTareasAbiertas(): Promise<TareaHoy[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(
      "id, title, priority, importance, impact, effort, due_at, created_at, estimate_min, status, workspaces!inner(slug, name)",
    )
    .not("status", "in", "(done,cancelled)")
    .is("deleted_at", null)
    .order("due_at", { nullsFirst: false })
    .limit(200);

  if (error || !data) return [];

  return data.map((t) => {
    const ws = t.workspaces as unknown as { slug: string; name: string };
    return {
      id: t.id,
      title: t.title,
      priority: t.priority ?? 5,
      importance: t.importance ?? 5,
      impact: t.impact ?? 5,
      effort: t.effort ?? 5,
      due_at: t.due_at,
      created_at: t.created_at,
      estimate_min: t.estimate_min,
      status: t.status,
      workspaceSlug: ws?.slug ?? "hillary",
      workspaceName: ws?.name ?? "",
    };
  });
}

export interface HabitoHoy {
  id: string;
  name: string;
  workspaceSlug: string;
  workspaceName: string;
  /** Si ya está marcado hoy. Se calcula en la zona de la empresa, no del navegador. */
  hechoHoy: boolean;
  /** Si la regla de repetición dice que hoy toca. Arreglo 13. */
  tocaHoy: boolean;
  /** "todos los días", "día sí, día no"… para explicarlo en pantalla. */
  cadencia: string;
}

/** Fecha de hoy en America/New_York, formato YYYY-MM-DD. */
export function hoyEnZona(): string {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "America/New_York",
  });
}

export async function getHabitosActivos(): Promise<HabitoHoy[]> {
  const supabase = await createClient();
  const hoy = hoyEnZona();

  const [habitos, marcas] = await Promise.all([
    supabase
      .from("habits")
      .select("id, name, cadence, workspaces!inner(slug, name)")
      .eq("is_active", true)
      .is("archived_at", null)
      .order("sort_order"),
    supabase.from("habit_logs").select("habit_id").eq("log_date", hoy),
  ]);

  if (habitos.error || !habitos.data) return [];

  const hechos = new Set((marcas.data ?? []).map((m) => m.habit_id));

  return habitos.data.map((h) => {
    const ws = h.workspaces as unknown as { slug: string; name: string };
    const cad = (h.cadence ?? null) as Cadencia | null;
    return {
      id: h.id,
      name: h.name,
      workspaceSlug: ws?.slug ?? "hillary",
      workspaceName: ws?.name ?? "",
      hechoHoy: hechos.has(h.id),
      tocaHoy: tocaHoy(cad),
      cadencia: describirCadencia(cad),
    };
  });
}

/**
 * Todas las tareas, incluidas las completadas de los últimos días.
 * La pantalla Hoy solo muestra tres; esto es para verlas todas.
 */
export async function getTodasLasTareas(): Promise<TareaHoy[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(
      "id, title, priority, importance, impact, effort, due_at, created_at, estimate_min, status, done_at, workspaces!inner(slug, name)",
    )
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(500);

  if (error || !data) return [];

  return data.map((t) => {
    const ws = t.workspaces as unknown as { slug: string; name: string };
    return {
      id: t.id,
      title: t.title,
      priority: t.priority ?? 5,
      importance: t.importance ?? 5,
      impact: t.impact ?? 5,
      effort: t.effort ?? 5,
      due_at: t.due_at,
      created_at: t.created_at,
      estimate_min: t.estimate_min,
      status: t.status,
      workspaceSlug: ws?.slug ?? "hillary",
      workspaceName: ws?.name ?? "",
    };
  });
}

export interface ItemInbox {
  id: string;
  raw_text: string;
  created_at: string;
  workspaceSlug: string | null;
  workspaceName: string | null;
}

/** Capturas sin procesar. El corazón del Inbox universal del brief. */
export async function getInbox(): Promise<ItemInbox[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inbox_items")
    .select("id, raw_text, created_at, workspaces(slug, name)")
    .is("processed_at", null)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error || !data) return [];

  return data.map((i) => {
    const ws = i.workspaces as unknown as { slug: string; name: string } | null;
    return {
      id: i.id,
      raw_text: i.raw_text,
      created_at: i.created_at,
      workspaceSlug: ws?.slug ?? null,
      workspaceName: ws?.name ?? null,
    };
  });
}

export interface Proyecto {
  id: string;
  name: string;
  status: string;
  due_date: string | null;
  workspaceSlug: string;
  workspaceName: string;
  total: number;
  hechas: number;
}

/**
 * Proyectos con su avance real, contado desde las tareas.
 * El porcentaje no se guarda: se calcula. Un número guardado se queda
 * desactualizado en cuanto alguien completa algo por otro camino.
 */
export async function getProyectos(): Promise<Proyecto[]> {
  const supabase = await createClient();

  const [proyectos, tareas] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, status, due_date, workspaces!inner(slug, name)")
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("tasks")
      .select("project_id, status")
      .not("project_id", "is", null)
      .is("deleted_at", null),
  ]);

  if (proyectos.error || !proyectos.data) return [];

  const cuenta = new Map<string, { total: number; hechas: number }>();
  for (const t of tareas.data ?? []) {
    const k = t.project_id as string;
    const c = cuenta.get(k) ?? { total: 0, hechas: 0 };
    c.total += 1;
    if (t.status === "done") c.hechas += 1;
    cuenta.set(k, c);
  }

  return proyectos.data.map((p) => {
    const ws = p.workspaces as unknown as { slug: string; name: string };
    const c = cuenta.get(p.id) ?? { total: 0, hechas: 0 };
    return {
      id: p.id,
      name: p.name,
      status: p.status ?? "active",
      due_date: p.due_date,
      workspaceSlug: ws?.slug ?? "hillary",
      workspaceName: ws?.name ?? "",
      total: c.total,
      hechas: c.hechas,
    };
  });
}

export async function getUsuaria() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}
