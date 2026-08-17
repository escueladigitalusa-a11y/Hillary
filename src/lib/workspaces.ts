/**
 * Registro de empresas.
 *
 * Espejo en cliente de la tabla `workspaces` sembrada por docs/seed.sql.
 * En V1 se lee de la base de datos; este archivo existe para que el shell
 * funcione antes de que haya conexión y para tipar el switcher.
 *
 * Decisiones del 17 ago 2026:
 *   · las siete activas desde el inicio
 *   · America/New_York + USD en todas
 *   · escuela-digital, soy-oscar y manuel heredan el tema núcleo
 */

export type WorkspaceSlug =
  | "hillary"
  | "happy-art"
  | "marketologa"
  | "cem"
  | "impulso"
  | "escuela-digital"
  | "soy-oscar"
  | "manuel";

export interface Workspace {
  slug: WorkspaceSlug;
  name: string;
  /** Clave del token set en styles/tokens.css. Las tres personales usan "hillary". */
  brandTheme: WorkspaceSlug;
  currency: string;
  tz: string;
  /** Color de pastilla en el switcher. Único distintivo de las marcas sin tema propio. */
  chip: string;
  /** Módulos especializados además del núcleo. Vacío = solo núcleo. */
  modules: string[];
}

export const CORE_WORKSPACE: Workspace = {
  slug: "hillary",
  name: "Hillary OS",
  brandTheme: "hillary",
  currency: "USD",
  tz: "America/New_York",
  chip: "#8083FF",
  modules: [],
};

export const WORKSPACES: Workspace[] = [
  {
    slug: "happy-art",
    name: "Happy Art",
    brandTheme: "happy-art",
    currency: "USD",
    tz: "America/New_York",
    chip: "#FF544B",
    modules: ["orders", "production", "installations", "ads"],
  },
  {
    slug: "marketologa",
    name: "Marketóloga",
    brandTheme: "marketologa",
    currency: "USD",
    tz: "America/New_York",
    chip: "#7A3CFF",
    modules: ["strategy", "tiktok", "youtube", "podcast", "prospecting"],
  },
  {
    slug: "cem",
    name: "CEM",
    brandTheme: "cem",
    currency: "USD",
    tz: "America/New_York",
    chip: "#3E7BFF",
    modules: ["programs", "production", "free-content", "students"],
  },
  {
    slug: "impulso",
    name: "Impulso Digital",
    brandTheme: "impulso",
    currency: "USD",
    tz: "America/New_York",
    chip: "#4D8EFF",
    modules: ["clients", "team", "time", "profitability"],
  },
  {
    slug: "escuela-digital",
    name: "Escuela Digital",
    brandTheme: "hillary",
    currency: "USD",
    tz: "America/New_York",
    chip: "#00B8D4",
    modules: [],
  },
  {
    slug: "soy-oscar",
    name: "Soy Oscar",
    brandTheme: "hillary",
    currency: "USD",
    tz: "America/New_York",
    chip: "#E8E8ED",
    modules: [],
  },
  {
    slug: "manuel",
    name: "Manuel",
    brandTheme: "hillary",
    currency: "USD",
    tz: "America/New_York",
    chip: "#4EDEA3",
    modules: [],
  },
];

export const ALL_WORKSPACES = [CORE_WORKSPACE, ...WORKSPACES];

export function getWorkspace(slug: string): Workspace {
  return ALL_WORKSPACES.find((w) => w.slug === slug) ?? CORE_WORKSPACE;
}

/** Umbral de cliente activo. Vive en workspaces.settings; 90 días por defecto. */
export const CLIENT_ACTIVE_DAYS = 90;
