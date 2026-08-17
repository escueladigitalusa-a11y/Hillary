import { Suspense } from "react";
import type { Metadata } from "next";
import { FormularioAcceso } from "./formulario";

export const metadata: Metadata = { title: "Acceso · Hillary OS" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ volver?: string }>;
}) {
  const { volver } = await searchParams;

  return (
    <main className="grid min-h-dvh place-items-center px-5 py-12">
      <div className="w-full max-w-[380px]">
        <div className="mb-9">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-ws-accent">
            Centro de mando
          </p>
          <h1 className="mt-2 font-display text-[34px] font-bold leading-none tracking-tight text-ws-ink">
            Hillary OS
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ws-ink-2">
            Siete empresas, un solo sitio.
          </p>
        </div>

        <Suspense>
          <FormularioAcceso volver={volver ?? ""} />
        </Suspense>

        <p className="mt-7 text-[12.5px] leading-relaxed text-ws-ink-muted">
          Tus datos están protegidos en la base de datos, no solo en esta
          pantalla. Sin iniciar sesión no se devuelve ni un registro.
        </p>
      </div>
    </main>
  );
}
