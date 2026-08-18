"use server";

import { revalidatePath } from "next/cache";
import * as chrono from "chrono-node";
import { createClient } from "@/lib/supabase/server";

export type EstadoCaptura = { ok?: string; error?: string };

/**
 * Quick Add — sección 48 del brief.
 *
 * Capturar no puede costar más de cinco segundos: un campo de texto y
 * cero formularios. Lo deducible se deduce; lo demás queda por defecto y
 * se corrige después. Mejor una tarea imperfecta capturada que una
 * perfecta que nunca se escribió.
 */

/** ¿Hay urgencia declarada en la frase? Arreglo 12. */
function esUrgente(t: string): boolean {
  return /\b(urgent|urgente|ya|hoy mismo|cuanto antes|para hoy)\b/i.test(t);
}

function detectarPrioridad(texto: string): number {
  if (esUrgente(texto)) return 9;
  if (/\b(importante|clave|prioridad)\b/i.test(texto)) return 7;
  return 5;
}

/** Fecha en lenguaje natural: "mañana", "el viernes", "en 3 días". */
function detectarFecha(texto: string): Date | null {
  const r = chrono.es.parse(texto, new Date(), { forwardDate: true });
  return r.length > 0 ? r[0].start.date() : null;
}

/**
 * Duración escrita: "30min", "2h", "hora y media".
 * Alimenta la carga en horas del arreglo 15.
 */
function detectarDuracion(texto: string): number | null {
  const horas = texto.match(/(\d+(?:[.,]\d+)?)\s*(?:h|horas?)\b/i);
  if (horas) return Math.round(parseFloat(horas[1].replace(",", ".")) * 60);
  const mins = texto.match(/(\d+)\s*(?:m|min|minutos?)\b/i);
  if (mins) return parseInt(mins[1], 10);
  if (/media hora/i.test(texto)) return 30;
  if (/hora y media/i.test(texto)) return 90;
  return null;
}

/** Quita del título lo que ya se convirtió en fecha o duración. */
function limpiarTitulo(texto: string): string {
  const r = chrono.es.parse(texto, new Date(), { forwardDate: true });
  let limpio = texto;
  for (const m of r) limpio = limpio.replace(m.text, "");
  limpio = limpio
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:h|horas?|m|min|minutos?)\b/gi, "")
    .replace(/\b(media hora|hora y media)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .trim();
  return limpio || texto.trim();
}

/** Hoy a las 18:00 en la zona de la empresa. Arreglos 12 y 14. */
function finDeHoy(): Date {
  const iso = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/New_York",
  });
  return new Date(`${iso}T18:00:00`);
}

export async function capturar(
  _previo: EstadoCaptura,
  formData: FormData,
): Promise<EstadoCaptura> {
  const texto = String(formData.get("texto") ?? "").trim();
  const workspaceSlug = String(formData.get("workspace") ?? "").trim();
  const importancia = Number(formData.get("importancia") ?? 5) || 5;

  if (!texto) return { error: "Escribe algo primero." };

  const supabase = await createClient();

  // Sin empresa abierta no hay dónde poner la tarea, así que la captura va
  // al Inbox y se clasifica luego. Es mejor que obligar a elegir en un
  // desplegable justo cuando lo único que quieres es soltar la idea.
  if (!workspaceSlug) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Sesión caducada. Vuelve a entrar." };

    const { error } = await supabase.from("inbox_items").insert({
      user_id: user.id,
      raw_text: texto,
      source: "quick_add",
    });

    if (error) return { error: `No se pudo guardar: ${error.message}` };

    revalidatePath("/");
    revalidatePath("/inbox");
    return { ok: "Guardado en el Inbox" };
  }

  // RLS ya limita a sus empresas: un slug ajeno no devuelve nada.
  const { data: ws } = await supabase
    .from("workspaces")
    .select("id")
    .eq("slug", workspaceSlug)
    .maybeSingle();

  if (!ws) return { error: "No se encontró esa empresa." };

  // Arreglo 12: "urgente" sin fecha significa hoy. Antes subía la
  // prioridad pero dejaba la urgencia en el mínimo, y las dos señales
  // se contradecían.
  let vence = detectarFecha(texto);
  if (!vence && esUrgente(texto)) vence = finDeHoy();

  const { error } = await supabase.from("tasks").insert({
    workspace_id: ws.id,
    title: limpiarTitulo(texto),
    status: "pending",
    priority: detectarPrioridad(texto),
    importance: importancia,
    impact: importancia,
    effort: 5,
    estimate_min: detectarDuracion(texto),
    due_at: vence ? vence.toISOString() : null,
  });

  if (error) return { error: `No se pudo guardar: ${error.message}` };

  revalidatePath("/");

  return {
    ok: vence
      ? `Guardado · vence el ${vence.toLocaleDateString("es", {
          day: "numeric",
          month: "long",
          timeZone: "America/New_York",
        })}`
      : "Guardado",
  };
}
