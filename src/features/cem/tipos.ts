/**
 * CEM · Las cinco secciones.
 *
 * Todas comparten el mismo árbol —programa → módulo → micromódulo— salvo
 * Ebooks, que no lleva módulos: un ebook es una pieza, no un temario.
 * Por eso `conModulos` es una propiedad y no cinco pantallas distintas.
 */

export type Seccion = "ebook" | "masterclass" | "course" | "program" | "diploma";

export interface DefinicionSeccion {
  kind: Seccion;
  etiqueta: string;
  singular: string;
  conModulos: boolean;
  descripcion: string;
  /** Color del brandboard. Cada sección lleva uno del espectro CEM. */
  color: string;
}

export const SECCIONES: DefinicionSeccion[] = [
  {
    kind: "ebook",
    etiqueta: "Ebooks",
    singular: "Ebook",
    conModulos: false,
    descripcion: "Piezas sueltas. Sin temario ni módulos.",
    color: "#FF8A00", // Naranja
  },
  {
    kind: "masterclass",
    etiqueta: "Masterclass",
    singular: "Masterclass",
    conModulos: true,
    descripcion: "Sesiones con su propio temario.",
    color: "#FF45A6", // Rosa
  },
  {
    kind: "course",
    etiqueta: "Cursos",
    singular: "Curso",
    conModulos: true,
    descripcion: "Formación completa por módulos.",
    color: "#3E7BFF", // Azul
  },
  {
    kind: "program",
    etiqueta: "Programas",
    singular: "Programa",
    conModulos: true,
    descripcion: "Itinerarios largos que agrupan varias formaciones.",
    color: "#9B5CFF", // Púrpura
  },
  {
    kind: "diploma",
    etiqueta: "Diplomados",
    singular: "Diplomado",
    conModulos: true,
    descripcion: "La jerarquía completa, con micromódulos dentro de cada módulo.",
    color: "#00E0D1", // Turquesa
  },
];

export function seccionDe(kind: string): DefinicionSeccion {
  return SECCIONES.find((s) => s.kind === kind) ?? SECCIONES[2];
}

export interface Programa {
  id: string;
  kind: string;
  title: string;
  description: string | null;
  status: string;
  planned_hours: number | null;
  modulos: number;
  micromodulos: number;
  duracionMin: number;
}

export interface Nodo {
  id: string;
  parent_id: string | null;
  node_type: string;
  title: string;
  content: string | null;
  media_url: string | null;
  media_notes: string | null;
  video_script: string | null;
  duration_min: number | null;
  content_ready: boolean;
  sort_order: number;
}
