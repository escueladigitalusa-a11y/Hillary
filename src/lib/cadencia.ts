/**
 * Interpreta la cadencia de un hábito. Arreglo 13.
 *
 * El esquema guarda la repetición en `habits.cadence` como
 * {"rrule": "FREQ=DAILY;INTERVAL=2", "offset": 1}. El dato existía desde
 * la semilla pero nadie lo leía: "Hábitos de hoy" mostraba todos los
 * activos, incluidos los de día sí día no que hoy no tocan.
 *
 * Se resuelve a mano en vez de con la librería rrule porque solo hacen
 * falta las frecuencias que usa la semilla, y así el cliente no carga
 * 40 KB para responder a "¿toca hoy?".
 */

export interface Cadencia {
  rrule?: string;
  /** Desplazamiento en días, para alternar post y reel. */
  offset?: number;
}

const DAY = 86_400_000;

/** Día del año en la zona de la empresa, para alternancias estables. */
function diaAbsoluto(fecha: Date): number {
  const iso = fecha.toLocaleDateString("en-CA", {
    timeZone: "America/New_York",
  });
  return Math.floor(new Date(`${iso}T00:00:00Z`).getTime() / DAY);
}

const DIAS: Record<string, number> = {
  SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6,
};

export function tocaHoy(cadence: Cadencia | null, hoy = new Date()): boolean {
  const regla = cadence?.rrule;
  // Sin regla, se asume diario: es lo que menos sorprende.
  if (!regla) return true;

  const partes = Object.fromEntries(
    regla.split(";").map((p) => {
      const [k, v] = p.split("=");
      return [k.toUpperCase(), v ?? ""];
    }),
  );

  const freq = partes.FREQ;
  const intervalo = Number(partes.INTERVAL ?? 1) || 1;
  const offset = cadence?.offset ?? 0;

  if (freq === "DAILY") {
    if (intervalo === 1) return true;
    return (diaAbsoluto(hoy) - offset) % intervalo === 0;
  }

  if (freq === "WEEKLY") {
    const dias = (partes.BYDAY ?? "")
      .split(",")
      .map((d) => DIAS[d.trim().toUpperCase()])
      .filter((n) => n !== undefined);

    const hoyNum = Number(
      hoy.toLocaleDateString("en-US", {
        timeZone: "America/New_York",
        weekday: "narrow",
      }) === "" ? 0 : new Date(
        hoy.toLocaleString("en-US", { timeZone: "America/New_York" }),
      ).getDay(),
    );

    if (dias.length === 0) return true;
    return dias.includes(hoyNum);
  }

  if (freq === "MONTHLY") {
    const dia = Number(partes.BYMONTHDAY ?? 1);
    const hoyDia = new Date(
      hoy.toLocaleString("en-US", { timeZone: "America/New_York" }),
    ).getDate();
    return hoyDia === dia;
  }

  return true;
}

/** Texto legible para explicar por qué un hábito aparece o no. */
export function describirCadencia(cadence: Cadencia | null): string {
  const regla = cadence?.rrule ?? "";
  if (/FREQ=DAILY;INTERVAL=2/.test(regla)) return "día sí, día no";
  if (/FREQ=DAILY/.test(regla)) return "todos los días";
  if (/FREQ=WEEKLY/.test(regla)) return "semanal";
  if (/FREQ=MONTHLY/.test(regla)) return "mensual";
  return "todos los días";
}
