"use client";

import Link from "next/link";
import { modulosDe } from "@/lib/modulos";

/**
 * Menú horizontal de la empresa abierta.
 *
 * Va arriba y no en la barra lateral porque cada negocio tiene sus propios
 * módulos: mezclarlos en una lista vertical común obligaba a enseñar todos
 * los de todas y apagar los que no aplican.
 */
export function MenuEmpresa({
  slug,
  chip,
  actual,
}: {
  slug: string;
  chip: string;
  /** id del módulo activo */
  actual: string;
}) {
  const modulos = modulosDe(slug);

  return (
    <nav
      className="mb-6 flex flex-wrap gap-1.5 border-b border-ws-line pb-3"
      aria-label="Módulos de la empresa"
    >
      {modulos.map((m) => {
        const activo = m.id === actual;
        const base = `/e/${slug}${m.href ? `/${m.href}` : ""}`;

        if (!m.listo) {
          return (
            <span
              key={m.id}
              aria-disabled
              title="En construcción"
              className="cursor-default rounded-full px-3.5 py-1.5 text-[13.5px] text-ws-ink-muted opacity-45"
            >
              {m.label}
            </span>
          );
        }

        return (
          <Link
            key={m.id}
            href={base}
            aria-current={activo ? "page" : undefined}
            className="rounded-full px-3.5 py-1.5 text-[13.5px] font-medium transition-colors"
            style={{
              background: activo
                ? `color-mix(in srgb, ${chip} 15%, transparent)`
                : "transparent",
              color: activo ? "var(--ws-ink)" : "var(--ws-ink-2)",
              boxShadow: activo ? `inset 0 0 0 1px ${chip}66` : undefined,
            }}
          >
            {m.label}
          </Link>
        );
      })}
    </nav>
  );
}
