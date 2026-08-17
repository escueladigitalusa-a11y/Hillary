/**
 * DATOS DE PRUEBA — se eliminan al conectar Supabase.
 *
 * Existen solo para que el shell y la pantalla Today se puedan ver y verificar
 * antes de que haya base de datos. Ninguna pantalla debe leer de aquí una vez
 * conectada la capa de datos.
 */

import type { Scoreable } from "./priority";
import type { WorkspaceSlug } from "./workspaces";

export interface DemoTask extends Scoreable {
  id: string;
  title: string;
  workspace: WorkspaceSlug;
  status: "pending" | "in_progress" | "done";
}

const h = (n: number) => new Date(Date.now() + n * 3_600_000);

export const DEMO_TASKS: DemoTask[] = [
  {
    id: "t1",
    title: "Aprobar arte final del mural de Vanguard",
    workspace: "happy-art",
    impact: 9, importance: 9, priority: 9, effort: 4,
    dueAt: h(5), status: "pending",
  },
  {
    id: "t2",
    title: "Cerrar propuesta de retainer con Nexus Dynamics",
    workspace: "impulso",
    impact: 10, importance: 9, priority: 10, effort: 5,
    dueAt: h(-3), status: "in_progress",
  },
  {
    id: "t3",
    title: "Grabar módulo 3 del Diplomado de Marketing",
    workspace: "cem",
    impact: 8, importance: 8, priority: 8, effort: 7,
    dueAt: h(9), status: "pending",
  },
  {
    id: "t4",
    title: "Responder cotizaciones pendientes de Instagram",
    workspace: "happy-art",
    impact: 6, importance: 5, priority: 6, effort: 2,
    dueAt: h(2), status: "pending",
  },
  {
    id: "t5",
    title: "Guion del reel sobre errores de marca personal",
    workspace: "marketologa",
    impact: 5, importance: 6, priority: 5, effort: 3,
    dueAt: h(28), status: "pending",
  },
  {
    id: "t6",
    title: "Actualizar precios del catálogo de esculturas",
    workspace: "happy-art",
    impact: 4, importance: 5, priority: 3, effort: 2,
    dueAt: h(50), status: "pending",
  },
  {
    id: "t7",
    title: "Revisar métricas del podcast de la semana pasada",
    workspace: "marketologa",
    impact: 3, importance: 4, priority: 3, effort: 2,
    dueAt: h(20), status: "pending",
  },
];

export const DEMO_HABITS = [
  { id: "h1", name: "Publicar historias", workspace: "happy-art" as const, done: true, streak: 34 },
  { id: "h2", name: "Publicar contenido feed", workspace: "marketologa" as const, done: true, streak: 12 },
  { id: "h3", name: "Publicar historias", workspace: "marketologa" as const, done: false, streak: 8 },
  { id: "h4", name: "Incrementar inversión publicitaria", workspace: "happy-art" as const, done: false, streak: 3 },
];

export const DEMO_METRICS = [
  { label: "Ingresos del mes", value: "$32,450", delta: "+8.2%", tone: "success" as const },
  { label: "Por cobrar", value: "$8,210", delta: "3 vencidas", tone: "critical" as const },
  { label: "Tareas vencidas", value: "1", delta: "prioridad 10", tone: "critical" as const },
  { label: "Hábitos de hoy", value: "2 / 4", delta: "50%", tone: "warning" as const },
];
