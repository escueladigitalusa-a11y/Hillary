"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type EstadoEmpresa = { ok?: string; error?: string };

async function idDe(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("workspaces")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  return data?.id ?? null;
}

/** Meta manual: la escribe ella, no se deduce de nada. */
export async function crearMeta(
  _previo: EstadoEmpresa,
  formData: FormData,
): Promise<EstadoEmpresa> {
  const slug = String(formData.get("slug") ?? "");
  const nombre = String(formData.get("nombre") ?? "").trim();
  const objetivo = Number(formData.get("objetivo") ?? 0);
  const periodo = String(formData.get("periodo") ?? "monthly");
  const unidad = String(formData.get("unidad") ?? "").trim() || null;

  if (!nombre) return { error: "Ponle nombre a la meta." };

  const workspaceId = await idDe(slug);
  if (!workspaceId) return { error: "Empresa no encontrada." };

  // El periodo se calcula solo: escribir dos fechas para una meta mensual
  // es fricción sin ganancia.
  const hoy = new Date();
  const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  const fin = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
  if (periodo === "quarterly") {
    const q = Math.floor(hoy.getMonth() / 3);
    inicio.setMonth(q * 3, 1);
    fin.setMonth(q * 3 + 3, 0);
  } else if (periodo === "annual") {
    inicio.setMonth(0, 1);
    fin.setFullYear(hoy.getFullYear(), 11, 31);
  } else if (periodo === "weekly") {
    const d = (hoy.getDay() + 6) % 7;
    inicio.setTime(hoy.getTime() - d * 86400000);
    fin.setTime(inicio.getTime() + 6 * 86400000);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("goals").insert({
    workspace_id: workspaceId,
    name: nombre,
    period_type: periodo,
    period_start: inicio.toISOString().slice(0, 10),
    period_end: fin.toISOString().slice(0, 10),
    target_value: objetivo || null,
    current_value: 0,
    unit: unidad,
  });

  if (error) return { error: `No se pudo crear: ${error.message}` };
  revalidatePath(`/e/${slug}`);
  return { ok: "Meta creada" };
}

export async function actualizarMeta(slug: string, id: string, valor: number) {
  const supabase = await createClient();
  await supabase.from("goals").update({ current_value: valor }).eq("id", id);
  revalidatePath(`/e/${slug}`);
}

/** Actividad del tracker. La cadencia la eliges tú. */
export async function crearActividad(
  _previo: EstadoEmpresa,
  formData: FormData,
): Promise<EstadoEmpresa> {
  const slug = String(formData.get("slug") ?? "");
  const nombre = String(formData.get("nombre") ?? "").trim();
  const cadencia = String(formData.get("cadencia") ?? "diaria");

  if (!nombre) return { error: "Ponle nombre a la actividad." };

  const workspaceId = await idDe(slug);
  if (!workspaceId) return { error: "Empresa no encontrada." };

  const RRULE: Record<string, string> = {
    diaria: "FREQ=DAILY",
    interdiaria: "FREQ=DAILY;INTERVAL=2",
    semanal: "FREQ=WEEKLY",
    mensual: "FREQ=MONTHLY",
  };

  const supabase = await createClient();
  const { error } = await supabase.from("habits").insert({
    workspace_id: workspaceId,
    name: nombre,
    cadence: { rrule: RRULE[cadencia] ?? RRULE.diaria },
    period: cadencia === "semanal" ? "week" : "day",
    is_active: true,
  });

  if (error) return { error: `No se pudo crear: ${error.message}` };
  revalidatePath(`/e/${slug}`);
  revalidatePath("/");
  return { ok: "Actividad añadida" };
}

export async function borrarActividad(slug: string, id: string) {
  const supabase = await createClient();
  await supabase
    .from("habits")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath(`/e/${slug}`);
  revalidatePath("/");
}
