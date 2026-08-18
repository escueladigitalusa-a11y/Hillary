import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Nodo, Programa } from "./tipos";

/**
 * Consultas de CEM.
 * RLS limita a las empresas de la usuaria; aquí solo se filtra por tipo.
 */

export async function getProgramas(kind: string): Promise<Programa[]> {
  const supabase = await createClient();

  const { data: ws } = await supabase
    .from("workspaces")
    .select("id")
    .eq("slug", "cem")
    .maybeSingle();

  if (!ws) return [];

  const { data, error } = await supabase
    .from("learning_programs")
    .select("id, kind, title, description, status, planned_hours")
    .eq("workspace_id", ws.id)
    .eq("kind", kind)
    .is("archived_at", null)
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  // Conteos de un solo viaje en vez de uno por programa.
  const ids = data.map((p) => p.id);
  const { data: nodos } = ids.length
    ? await supabase
        .from("learning_nodes")
        .select("program_id, node_type, duration_min")
        .in("program_id", ids)
    : { data: [] };

  const resumen = new Map<
    string,
    { modulos: number; micromodulos: number; duracionMin: number }
  >();
  for (const n of nodos ?? []) {
    const k = n.program_id as string;
    const r = resumen.get(k) ?? { modulos: 0, micromodulos: 0, duracionMin: 0 };
    if (n.node_type === "module") r.modulos += 1;
    if (n.node_type === "micromodule") r.micromodulos += 1;
    r.duracionMin += n.duration_min ?? 0;
    resumen.set(k, r);
  }

  return data.map((p) => {
    const r = resumen.get(p.id) ?? {
      modulos: 0,
      micromodulos: 0,
      duracionMin: 0,
    };
    return {
      id: p.id,
      kind: p.kind,
      title: p.title,
      description: p.description,
      status: p.status ?? "planning",
      planned_hours: p.planned_hours,
      ...r,
    };
  });
}

export async function getPrograma(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("learning_programs")
    .select("id, kind, title, description, status, planned_hours")
    .eq("id", id)
    .maybeSingle();
  return data;
}

export async function getNodos(programId: string): Promise<Nodo[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("learning_nodes")
    .select(
      "id, parent_id, node_type, title, content, media_url, media_notes, video_script, duration_min, content_ready, sort_order",
    )
    .eq("program_id", programId)
    .order("sort_order");

  if (error || !data) return [];
  return data as Nodo[];
}
