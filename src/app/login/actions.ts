"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type EstadoAcceso = { error?: string };

/**
 * Traduce los códigos de Supabase a algo que una persona entienda.
 * Nunca decimos "el correo no existe": eso permitiría averiguar qué
 * cuentas hay registradas.
 */
function mensajeDeError(codigo: string | undefined, texto: string): string {
  switch (codigo) {
    case "invalid_credentials":
      return "Correo o contraseña incorrectos. Revísalos e inténtalo otra vez.";
    case "email_not_confirmed":
      return "Esta cuenta aún no está confirmada. Actívala desde Supabase con «Auto Confirm User».";
    case "over_request_rate_limit":
      return "Demasiados intentos seguidos. Espera un minuto y vuelve a probar.";
    default:
      return texto || "No se pudo iniciar sesión. Inténtalo de nuevo.";
  }
}

export async function iniciarSesion(
  _estadoPrevio: EstadoAcceso,
  formData: FormData,
): Promise<EstadoAcceso> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const volver = String(formData.get("volver") ?? "");

  if (!email || !password) {
    return { error: "Escribe tu correo y tu contraseña." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: mensajeDeError(error.code, error.message) };
  }

  // Solo rutas internas: evita que un enlace manipulado te mande fuera.
  const destino = volver.startsWith("/") && !volver.startsWith("//") ? volver : "/";
  redirect(destino);
}

export async function cerrarSesion() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
