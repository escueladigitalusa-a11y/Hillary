/**
 * Motor de priorización.
 *
 * NOTA DE SINCRONÍA: la vista `v_tasks_scored` de schema.sql tiene la
 * fórmula antigua. Hay que actualizarla con estos mismos cambios en el
 * próximo lote de SQL. Postgres sigue siendo la fuente de verdad; esto
 * ordena de forma optimista en cliente sin esperar al servidor.
 *
 * Sección 07 de la propuesta · arreglos 10, 12 y 14 de la auditoría.
 */

export interface Scoreable {
  impact: number; // 1-10
  importance: number; // 1-10
  priority: number; // 1-10
  effort: number; // 1-10
  dueAt: Date | null;
  /** Cuándo se capturó. Necesario para que lo sin fecha no se hunda. */
  createdAt?: Date | null;
}

export type Quadrant = "hacer" | "agendar" | "delegar" | "eliminar";

const DAY = 86_400_000;

/** Hoy a medianoche en la zona de la empresa, no en la del navegador. */
export function inicioDeHoy(now = new Date()): Date {
  const iso = now.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  return new Date(`${iso}T00:00:00`);
}

/**
 * Urgencia por vencimiento, escala 1-10.
 *
 * Arreglo 10: una tarea SIN fecha ya no recibe la urgencia mínima para
 * siempre. Envejece — gana peso con los días — porque justamente lo que
 * no tiene fecha es lo que se olvida. Empieza baja y sube hasta 6, sin
 * llegar nunca al rango de lo que sí vence hoy.
 */
export function urgency(dueAt: Date | null, now = new Date(), createdAt?: Date | null): number {
  if (!dueAt) {
    if (!createdAt) return 2;
    const dias = Math.floor((now.getTime() - createdAt.getTime()) / DAY);
    if (dias >= 21) return 6;
    if (dias >= 14) return 5;
    if (dias >= 7) return 4;
    if (dias >= 3) return 3;
    return 2;
  }

  const delta = dueAt.getTime() - now.getTime();
  if (delta < 0) return 10;
  if (delta < 1 * DAY) return 9;
  if (delta < 3 * DAY) return 7;
  if (delta < 7 * DAY) return 5;
  if (delta < 30 * DAY) return 3;
  return 2;
}

/**
 * Peso de la tarea. Es el denominador del Productivity Score: por eso
 * veinte tareas triviales pesan menos que tres decisivas.
 * Columna generada `tasks.weight` en el esquema.
 */
export function weight(t: Pick<Scoreable, "impact" | "importance" | "priority">): number {
  return t.impact * 0.45 + t.importance * 0.35 + t.priority * 0.2;
}

export function priorityScore(t: Scoreable, now = new Date()): number {
  const u = urgency(t.dueAt, now, t.createdAt);
  return t.impact * 0.35 + t.importance * 0.3 + u * 0.25 - t.effort * 0.1;
}

/**
 * Cuadrante de Eisenhower.
 *
 * Arreglo 01: devuelve null cuando la tarea nunca fue clasificada. Antes
 * caía en "eliminar" por defecto y el sistema sugería borrar lo que la
 * usuaria acababa de escribir.
 */
export function eisenhower(t: Scoreable, now = new Date()): Quadrant | null {
  const sinClasificar = t.importance === 5 && t.impact === 5 && !t.dueAt;
  if (sinClasificar) return null;

  const u = urgency(t.dueAt, now, t.createdAt);
  if (t.importance >= 7 && u >= 7) return "hacer";
  if (t.importance >= 7) return "agendar";
  if (u >= 7) return "delegar";
  return "eliminar";
}

/**
 * TOP 3 del día.
 *
 * Arreglo 11: en la vista global reparte. Sin tope, las tres podían salir
 * de la misma empresa y dejar las otras seis invisibles justo en la
 * pantalla que existe para vigilarlas todas.
 */
export function topThree<T extends Scoreable & { workspaceSlug?: string }>(
  tasks: T[],
  opciones: { repartir?: boolean; now?: Date } = {},
): T[] {
  const { repartir = false, now = new Date() } = opciones;
  const ordenadas = [...tasks].sort(
    (a, b) => priorityScore(b, now) - priorityScore(a, now),
  );

  if (!repartir) return ordenadas.slice(0, 3);

  const elegidas: T[] = [];
  const porEmpresa = new Map<string, number>();
  const MAX = 2;

  for (const t of ordenadas) {
    if (elegidas.length === 3) break;
    const k = t.workspaceSlug ?? "";
    if ((porEmpresa.get(k) ?? 0) >= MAX) continue;
    elegidas.push(t);
    porEmpresa.set(k, (porEmpresa.get(k) ?? 0) + 1);
  }

  // Si el tope dejó huecos (una sola empresa con tareas), rellenar.
  for (const t of ordenadas) {
    if (elegidas.length === 3) break;
    if (!elegidas.includes(t)) elegidas.push(t);
  }

  return elegidas;
}

/** Carga en horas a partir del tiempo estimado. Arreglo 15. */
export function cargaEnHoras(minutos: (number | null)[]): {
  horas: number;
  sinEstimar: number;
} {
  const conDato = minutos.filter((m): m is number => typeof m === "number" && m > 0);
  return {
    horas: Math.round((conDato.reduce((a, b) => a + b, 0) / 60) * 10) / 10,
    sinEstimar: minutos.length - conDato.length,
  };
}
