"use client";

import { useMemo, useState } from "react";
import {
  deleteGrade,
  updateGrade,
} from "@/app/actions/conteudo";
import {
  CelebranteSelect,
  ComunidadeSelect,
  GradeTipoSelect,
  HorarioRangeInputs,
  LocalInput,
  RegraMultiSelect,
  SegmentoSelect,
  TituloGradeInput,
} from "@/app/admin/(dashboard)/fields";
import {
  cardRevisaoClass,
  dangerBtnClass,
  fieldClass,
  labelClass,
  secondaryBtnClass,
} from "@/app/admin/(dashboard)/form-styles";
import { RevisaoToggle } from "@/app/admin/(dashboard)/RevisaoToggle";
import {
  formatHorarioRange,
  formatRegraLabel,
  gradeTipoLabel,
  parseRegraTokens,
  type GradeTipo,
} from "@/lib/catalog";
import type { GradeRecorrente } from "@/lib/data";

type RevisaoFilter = "todos" | "revisados" | "nao_revisados";

type TipoGrupo = {
  tipo: GradeTipo | string;
  label: string;
  grades: GradeRecorrente[];
};

function compareGrades(a: GradeRecorrente, b: GradeRecorrente): number {
  if (a.ordem !== b.ordem) return a.ordem - b.ordem;
  const ha = a.horario || "99:99";
  const hb = b.horario || "99:99";
  if (ha !== hb) return ha.localeCompare(hb);
  const ca = (a.comunidade_nome ?? "").localeCompare(
    b.comunidade_nome ?? "",
    "pt-BR",
    { sensitivity: "base" },
  );
  if (ca !== 0) return ca;
  return a.titulo.localeCompare(b.titulo, "pt-BR", { sensitivity: "base" });
}

function GradeCard({
  grade,
  comunidades,
  segmentos,
  locais,
  celebrantes,
  locked,
}: {
  grade: GradeRecorrente;
  comunidades: { id: string; nome: string }[];
  segmentos: { id: string; nome: string }[];
  locais: string[];
  celebrantes: string[];
  locked: boolean;
}) {
  const tokens = parseRegraTokens(grade.regra);
  const regraLabel = formatRegraLabel(tokens) || grade.regra;
  const horario = formatHorarioRange(grade.horario, grade.horario_fim);
  const revisado = Boolean(grade.revisado_em);

  return (
    <details className={cardRevisaoClass(revisado)}>
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 font-medium text-ink [&::-webkit-details-marker]:hidden">
        <span>
          {grade.titulo}
          {horario ? ` · ${horario}` : ""}
          {regraLabel ? ` · ${regraLabel}` : ""}
          {grade.comunidade_nome ? (
            <span className="font-normal text-ink-muted">
              {" "}
              · {grade.comunidade_nome}
            </span>
          ) : null}
          {!revisado ? (
            <span className="ml-2 text-xs font-semibold text-pending-review">
              Não revisado
            </span>
          ) : null}
        </span>
        <RevisaoToggle
          id={grade.id}
          tipo="grade"
          revisado={revisado}
          revisadoPor={grade.revisado_por}
          disabled={locked}
        />
      </summary>
      <form action={updateGrade} className="mt-4 grid gap-3 sm:grid-cols-2">
        <fieldset disabled={locked} className="contents">
          <input type="hidden" name="id" value={grade.id} />
          <GradeTipoSelect defaultValue={grade.tipo} />
          <TituloGradeInput
            defaultValue={grade.titulo}
            listId={`titulos-grade-${grade.id}`}
          />
          <RegraMultiSelect selected={tokens} />
          <HorarioRangeInputs
            inicioDefault={grade.horario}
            fimDefault={grade.horario_fim}
          />
          <LocalInput
            defaultValue={grade.local ?? ""}
            suggestions={locais}
            listId={`locais-grade-${grade.id}`}
          />
          <CelebranteSelect
            options={celebrantes}
            defaultValue={grade.celebrante ?? ""}
          />
          <ComunidadeSelect
            comunidades={comunidades}
            defaultValue={grade.comunidade_id ?? ""}
            emptyLabel="Paroquial"
          />
          <SegmentoSelect
            segmentos={segmentos}
            defaultValue={grade.segmento_id ?? ""}
          />
          <label className={`sm:col-span-2 ${labelClass}`}>
            Observações
            <textarea
              name="observacoes"
              rows={2}
              defaultValue={grade.observacoes ?? ""}
              className={fieldClass}
            />
          </label>
          <label className={labelClass}>
            Ordem
            <input
              name="ordem"
              type="number"
              defaultValue={grade.ordem}
              className={fieldClass}
            />
          </label>
          <div className="flex items-end">
            <button type="submit" className={secondaryBtnClass}>
              Salvar
            </button>
          </div>
        </fieldset>
      </form>
      {!locked && (
        <form action={deleteGrade} className="mt-3">
          <input type="hidden" name="id" value={grade.id} />
          <button type="submit" className={dangerBtnClass}>
            Arquivar
          </button>
        </form>
      )}
    </details>
  );
}

export function GradesLista({
  grades,
  comunidades,
  segmentos,
  locais,
  celebrantes,
  locked,
}: {
  grades: GradeRecorrente[];
  comunidades: { id: string; nome: string }[];
  segmentos: { id: string; nome: string }[];
  locais: string[];
  celebrantes: string[];
  locked: boolean;
}) {
  const [q, setQ] = useState("");
  const [revisao, setRevisao] = useState<RevisaoFilter>("todos");

  const filtered = useMemo(() => {
    const query = q.trim().toLocaleLowerCase("pt-BR");
    return grades.filter((g) => {
      if (revisao === "revisados" && !g.revisado_em) return false;
      if (revisao === "nao_revisados" && g.revisado_em) return false;
      if (!query) return true;
      return g.titulo.toLocaleLowerCase("pt-BR").includes(query);
    });
  }, [grades, q, revisao]);

  const grupos = useMemo(() => {
    const byTipo = new Map<string, GradeRecorrente[]>();
    for (const g of filtered) {
      const list = byTipo.get(g.tipo);
      if (list) list.push(g);
      else byTipo.set(g.tipo, [g]);
    }

    const result: TipoGrupo[] = [...byTipo.entries()].map(([tipo, itens]) => ({
      tipo,
      label: gradeTipoLabel(tipo),
      grades: [...itens].sort(compareGrades),
    }));

    result.sort((a, b) => {
      if (b.grades.length !== a.grades.length) {
        return b.grades.length - a.grades.length;
      }
      return a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" });
    });

    return result;
  }, [filtered]);

  return (
    <section className="mt-10 space-y-4">
      <div className="rounded-lg border border-line bg-white/80 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={labelClass}>
            Pesquisar
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className={fieldClass}
              placeholder="Título…"
            />
          </label>
          <label className={labelClass}>
            Revisão
            <select
              className={fieldClass}
              value={revisao}
              onChange={(e) => setRevisao(e.target.value as RevisaoFilter)}
            >
              <option value="todos">Todos</option>
              <option value="revisados">Revisados</option>
              <option value="nao_revisados">Não revisados</option>
            </select>
          </label>
        </div>
        <p className="mt-2 text-xs text-ink-muted">
          {filtered.length} de {grades.length} · agrupado por tipo · maior →
          menor
        </p>
      </div>

      {grupos.length === 0 ? (
        <p className="text-sm text-ink-muted">Nenhuma grade encontrada.</p>
      ) : (
        grupos.map((grupo) => (
          <div key={grupo.tipo} className="space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
              {grupo.label} ({grupo.grades.length})
            </h2>
            {grupo.grades.map((grade) => (
              <GradeCard
                key={grade.id}
                grade={grade}
                comunidades={comunidades}
                segmentos={segmentos}
                locais={locais}
                celebrantes={celebrantes}
                locked={locked}
              />
            ))}
          </div>
        ))
      )}
    </section>
  );
}
