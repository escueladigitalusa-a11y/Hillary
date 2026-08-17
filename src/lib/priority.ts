/**
 * Motor de priorización.
 *
 * Réplica exacta de la vista `v_tasks_scored` de docs/schema.sql. Postgres es
 * la fuente de verdad; esto existe para ordenar de forma optimista en cliente
 * sin esperar al servidor. Si las dos fórmulas divergen, gana el SQL.
 *
 * Sección 07 de la propuesta.
 */

export interface Scoreable {
  impact: number; // 1-10
  importance: number; // 1-10
  priority: number; // 1-10
  effort: number; // 1-10
  dueAt: Date | null;
}

export type Quadrant = "hacer" | "agendar" | "delegar" | "eliminar";

const DAY = 86_400_000;

/** Urgencia derivada del vencimiento. Escala 1-10, igual que task_urgency(). */
export function urgency(dueAt: Date | null, now = new Date()): number {
  if (!dueAt) return 1;
  const delta = dueAt.getTime() - now.getTime();
  if (delta < 0) return 10;
  if (delta < 1 * DAY) return 9;
  if (delta < 3 * DAY) return 7;
  if (delta < 7 * DAY) return 5;
  if (delta < 30 * DAY) return 3;
  return 2;
}

/**
 * Peso de la tarea. Es el denominador del Productivity Score: por eso veinte
 * tareas triviales pesan menos que tres decisivas.
 * Columna generada `tasks.weight` en el esquema.
 */
export function weight(t: Pick<Scoreable, "impact" | "importance" | "priority">): number {
  return t.impact * 0.45 + t.importance * 0.35 + t.priority * 0.2;
}

export function priorityScore(t: Scoreable, now = new Date()): number {
  return (
    t.impact * 0.35 + t.importance * 0.3 + urgency(t.dueAt, now) * 0.25 - t.effort * 0.1
  );
}

export function eisenhower(t: Scoreable, now = new Date()): Quadrant {
  const u = urgency(t.dueAt, now);
  if (t.importance >= 7 && u >= 7) return "hacer";
  if (t.importance >= 7) return "agendar";
  if (u >= 7) return "delegar";
  return "eliminar";
}

/**
 * TOP 3 del día. Pondera impacto, no volumen — criterio CA-05: dieciocho
 * tareas de prioridad baja nunca desplazan a dos de prioridad 9-10.
 */
export function topThree<T extends Scoreable>(tasks: T[], now = new Date()): T[] {
  return [...tasks]
    .sort((a, b) => priorityScore(b, now) - priorityScore(a, now))
    .slice(0, 3);
}
