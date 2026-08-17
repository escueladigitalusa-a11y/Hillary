import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Proxy — en Next 16 esto era `middleware.ts`. Mismo comportamiento,
 * nombre nuevo (node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md).
 *
 * Hace dos cosas:
 *   1. Refresca el token de sesión en cada petición. Sin esto la sesión
 *      caduca y los Server Components ven a la usuaria como anónima.
 *   2. Portero: sin sesión solo se llega a /login; con sesión, /login redirige
 *      a la aplicación.
 *
 * Es una comprobación optimista, no la seguridad real. Quien protege los
 * datos es RLS en Postgres: aunque alguien saltara este portero, la base
 * seguiría devolviendo cero filas.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // getUser() revalida contra Supabase. No usar getSession() aquí: lee la
  // cookie sin verificarla y es falsificable.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const esRutaPublica = pathname.startsWith("/login");

  if (!user && !esRutaPublica) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // Para volver donde estaba tras identificarse.
    if (pathname !== "/") url.searchParams.set("volver", pathname);
    return NextResponse.redirect(url);
  }

  if (user && esRutaPublica) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  // Sin matcher, el proxy corre también sobre CSS, JS e imágenes y las
  // bloquearía. Se excluyen los estáticos.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
