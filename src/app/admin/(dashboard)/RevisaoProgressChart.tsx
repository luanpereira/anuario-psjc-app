import type { RevisaoResumo } from "@/lib/data";

function pct(revisados: number, total: number) {
  if (total <= 0) return 100;
  return Math.round((revisados / total) * 100);
}

function Donut({
  revisados,
  total,
  size = 112,
}: {
  revisados: number;
  total: number;
  size?: number;
}) {
  const r = 40;
  const c = 2 * Math.PI * r;
  const done = total <= 0 ? 1 : revisados / total;
  const dash = done * c;
  const gap = c - dash;
  const label = total <= 0 ? "—" : `${pct(revisados, total)}%`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Revisão geral: ${revisados} de ${total} (${label})`}
    >
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke="var(--line)"
        strokeWidth="10"
      />
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={done >= 1 ? "var(--brand)" : "var(--pending-review)"}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${dash} ${gap}`}
        transform="rotate(-90 50 50)"
      />
      <text
        x="50"
        y="50"
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-ink"
        style={{ fontSize: "18px", fontWeight: 600 }}
      >
        {label}
      </text>
    </svg>
  );
}

function BarRow({
  label,
  revisados,
  total,
}: {
  label: string;
  revisados: number;
  total: number;
}) {
  const p = pct(revisados, total);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-ink">{label}</span>
        <span className="tabular-nums text-ink-muted">
          {revisados}/{total}
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-line/60">
        <div
          className={`h-full rounded-full transition-all ${
            p >= 100 ? "bg-brand" : "bg-pending-review"
          }`}
          style={{ width: `${total <= 0 ? 100 : p}%` }}
        />
      </div>
    </div>
  );
}

/** Donut geral + barras por tipo — melhor leitura do progresso de revisão. */
export function RevisaoProgressChart({ revisao }: { revisao: RevisaoResumo }) {
  const total =
    revisao.contatos.total + revisao.grades.total + revisao.eventos.total;
  const revisados =
    revisao.contatos.revisados +
    revisao.grades.revisados +
    revisao.eventos.revisados;

  return (
    <div className="flex flex-wrap items-center gap-5">
      <Donut revisados={revisados} total={total} />
      <div className="min-w-[10rem] flex-1 space-y-2.5">
        <BarRow
          label="Diretório"
          revisados={revisao.contatos.revisados}
          total={revisao.contatos.total}
        />
        <BarRow
          label="Grades"
          revisados={revisao.grades.revisados}
          total={revisao.grades.total}
        />
        <BarRow
          label="Eventos"
          revisados={revisao.eventos.revisados}
          total={revisao.eventos.total}
        />
      </div>
    </div>
  );
}
