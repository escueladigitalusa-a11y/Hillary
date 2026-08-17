"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * Acciones de escritura del día a día.
 * Ninguna comprueba permisos a mano: RLS rechaza en la base lo que no
 * pertenezca a una empresa suya.
 */

export async function completarTarea(id: string, hecha: boolean) {
  const supabase = await createClient();
  await supabase
    .from("tasks")
    .update({
      status: hecha ? "done" : "pending",
      done_at: hecha ? new Date().toISOString() : null,
    })
    .eq("id", id);

  revalidatePath("/");
}

/**
 * Marca o desmarca el hábito de hoy.
 * La clave primaria (habit_id, log_date) hace imposible duplicar un día,
 * que es lo que garantiza que la racha sea real.
 */
export async function marcarHabito(habitId: string, hecho: boolean) {
  const supabase = await createClient();
  const hoy = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/New_York",
  });

  if (hecho) {
    await supabase
      .from("habit_logs")
      .upsert({ habit_id: habitId, log_date: hoy, value: 1 });
  } else {
    await supabase
      .from("habit_logs")
      .delete()
      .eq("habit_id", habitId)
      .eq("log_date", hoy);
  }

  revalidatePath("/");
}
