"use server";

import { revalidatePath } from "next/cache";
import * as chrono from "chrono-node";
import { createClient } from "@/lib/supabase/server";

export type EstadoCaptura = { ok?: string; error?: string };

/**
 * Quick Add — sección 48 del brief.
 *
 * Regla de diseño: capturar no puede costar más de cinco segundos. Por eso
 * un solo campo de texto y cero formularios. Lo que se pueda deducir de la
 * frase se deduce; lo que no, queda con valores por defecto y se corrige
 * después. Es preferible una tarea imperfecta capturada a una perfecta que
 * nunca se escribió.
 */

/** Prioridad implícita. "urgente" pesa; el resto queda en el punto medio. */
function detectarPrioridad(texto: string): number {
  const t = texto.toLowerCase();
  if (/\b(urgent|urgente|ya|hoy mismo|cuanto antes)\b/.test(t)) return 9;
  if (/\b(importante|clave|prioridad)\b/.test(t)) return 7;
  return 5;
}

/** Fecha en lenguaje natural: "mañana", "el viernes", "en 3 días". */
function detectarFecha(texto: string): Date | null {
  const r = chrono.es.parse(texto, new Date(), { forwardDate: true });
  return r.length > 0 ? r[0].start.date() : null;
}

/** Quita del título la parte que ya se convirtió en fecha. */
function limpiarTitulo(texto: string): string {
  const r = chrono.es.parse(texto, new Date(), { forwardDate: true });
  let limpio = texto;
  for (const m of r) limpio = limpio.replace(m.text, "");
  return limpio.replace(/\s{2,}/g, " ").trim() || texto.trim();
}

export async function capturar(
  _previo: EstadoCaptura,
  formData: FormData,
): Promise<EstadoCaptura> {
  const texto = String(formData.get("texto") ?? "").trim();
  const workspaceSlug = String(formData.get("workspace") ?? "").trim();

  if (!texto) return { error: "Escribe algo primero." };
  if (!workspaceSlug) {
    return { error: "Elige a qué empresa pertenece antes de capturar." };
  }

  const supabase = await createClient();

  // RLS ya limita a sus empresas: si el slug no fuera suyo, esto no devuelve nada.
  const { data: ws } = await supabase
    .from("workspaces")
    .select("id")
    .eq("slug", workspaceSlug)
    .maybeSingle();

  if (!ws) return { error: "No se encontró esa empresa." };

  const vence = detectarFecha(texto);
  const { error } = await supabase.from("tasks").insert({
    workspace_id: ws.id,
    title: limpiarTitulo(texto),
    status: "pending",
    priority: detectarPrioridad(texto),
    importance: 5,
    impact: 5,
    effort: 5,
    due_at: vence ? vence.toISOString() : null,
  });

  if (error) return { error: `No se pudo guardar: ${error.message}` };

  revalidatePath("/");

  return {
    ok: vence
      ? `Capturado para el ${vence.toLocaleDateString("es", {
          day: "numeric",
          month: "long",
        })}`
      : "Capturado",
  };
}
