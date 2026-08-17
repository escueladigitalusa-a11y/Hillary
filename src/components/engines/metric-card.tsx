/**
 * MetricCard — uno de los 22 motores de la sección 09.
 *
 * Muestra un KPI con valor, delta y umbral semántico. El color semántico
 * (éxito / alerta / crítico) es independiente del acento de marca: eso
 * garantiza que "vencido" se lea igual en Happy Art que en CEM.
 */

type Tone = "neutral" | "success" | "warning" | "critical";

const TONE_VAR: Record<Tone, string> = {
  neutral: "var(--ws-ink-muted)",
  success: "var(--ws-success)",
  warning: "var(--ws-warning)",
  critical: "var(--ws-critical)",
};

export function MetricCard({
  label,
  value,
  delta,
  tone = "neutral",
}: {
  label: string;
  value: string;
  delta?: string;
  tone?: Tone;
}) {
  return (
    <div className="pane p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ws-ink-muted">
        {label}
      </p>
      <p
        className="tabular mt-2 text-[32px] font-bold leading-none tracking-[-0.03em] text-ws-ink"
        style={{ fontFamily: "var(--ws-font-display)" }}
      >
        {value}
      </p>
      {delta && (
        <p
          className="mt-2 text-[12.5px] font-semibold"
          style={{ color: TONE_VAR[tone] }}
        >
          {delta}
        </p>
      )}
    </div>
  );
}
