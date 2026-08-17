import { createBrowserClient } from "@supabase/ssr";

/**
 * Cliente de navegador. La clave anónima es pública por diseño: lo que
 * protege los datos es RLS en Postgres, no ocultar esta clave.
 * Sección 10 de la propuesta.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
