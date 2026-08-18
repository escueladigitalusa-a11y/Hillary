/**
 * Módulos por empresa.
 *
 * Cada negocio opera distinto, así que cada uno enseña su propio menú en
 * horizontal en vez de compartir una barra lateral genérica. CEM es el
 * primero definido a fondo; el resto arranca con el mínimo común y se
 * detalla cuando toque su turno.
 *
 * Es data, no código: añadir un módulo a una empresa es una línea aquí.
 */

export interface Modulo {
  id: string;
  label: string;
  /** Ruta relativa dentro de la empresa. "" es el índice. */
  href: string;
  listo: boolean;
}

const MINIMO: Modulo[] = [
  { id: "overview", label: "Overview", href: "", listo: true },
  { id: "tareas", label: "Tareas", href: "tareas", listo: true },
];

export const MODULOS: Record<string, Modulo[]> = {
  cem: [
    { id: "overview", label: "Overview", href: "", listo: true },
    { id: "tareas", label: "Tareas", href: "tareas", listo: true },
    { id: "academia", label: "Academia", href: "academia", listo: true },
    { id: "redes", label: "Redes sociales", href: "redes", listo: true },
  ],
  "happy-art": [
    ...MINIMO,
    { id: "pedidos", label: "Pedidos", href: "pedidos", listo: false },
    { id: "produccion", label: "Producción", href: "produccion", listo: false },
    { id: "finanzas", label: "Finanzas", href: "finanzas", listo: false },
  ],
  marketologa: [
    ...MINIMO,
    { id: "contenido", label: "Contenido", href: "contenido", listo: false },
    { id: "prospectos", label: "Prospectos", href: "prospectos", listo: false },
  ],
  impulso: [
    ...MINIMO,
    { id: "clientes", label: "Clientes", href: "clientes", listo: false },
    { id: "equipo", label: "Equipo", href: "equipo", listo: false },
    { id: "rentabilidad", label: "Rentabilidad", href: "rentabilidad", listo: false },
  ],
  "escuela-digital": MINIMO,
  "soy-oscar": MINIMO,
  manuel: MINIMO,
};

export function modulosDe(slug: string): Modulo[] {
  return MODULOS[slug] ?? MINIMO;
}
