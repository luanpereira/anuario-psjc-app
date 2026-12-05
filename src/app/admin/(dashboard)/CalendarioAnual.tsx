"use client";

import { CalendarioMes } from "@/app/admin/(dashboard)/CalendarioMes";
import type { EventoAgendaRef } from "@/app/admin/(dashboard)/calendar-shared";

export function CalendarioAnual({
  ano,
  agenda,
}: {
  ano: number;
  agenda: EventoAgendaRef[];
}) {
  return (
    <section className="rounded-lg border border-line bg-white/80 p-5">
      <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink">
        Calendário {ano}
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        Visão anual da edição. Passe o mouse nos dias para ver o resumo.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 12 }, (_, monthIndex) => (
          <CalendarioMes
            key={monthIndex}
            year={ano}
            monthIndex={monthIndex}
            agenda={agenda}
            showLegend={monthIndex === 0}
          />
        ))}
      </div>
    </section>
  );
}
