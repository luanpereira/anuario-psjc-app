import {
  createGrade,
  deleteGrade,
  updateGrade,
} from "@/app/actions/conteudo";
import { AdminNav } from "@/app/admin/(dashboard)/AdminNav";
import {
  CelebranteSelect,
  ComunidadeSelect,
  GradeTipoSelect,
  HomologadoBanner,
  HorarioRangeInputs,
  LocalInput,
  RegraMultiSelect,
  TituloGradeInput,
} from "@/app/admin/(dashboard)/fields";
import {
  dangerBtnClass,
  fieldClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/app/admin/(dashboard)/form-styles";
import {
  formatHorarioRange,
  formatRegraLabel,
  gradeTipoLabel,
  parseRegraTokens,
} from "@/lib/catalog";
import {
  listCelebrantes,
  listComunidades,
  listGradesRecorrentes,
  listLocaisSugeridos,
  listSegmentos,
} from "@/lib/data";
import { getEdicaoTrabalho } from "@/lib/edicao-context";

export const metadata = { title: "Grades" };
export const dynamic = "force-dynamic";

export default async function GradesPage() {
  const edicao = await getEdicaoTrabalho();
  const locked = edicao?.status === "homologado";
  const [comunidades, segmentos, grades, locais, celebrantes] =
    await Promise.all([
      listComunidades(),
      listSegmentos(),
      edicao ? listGradesRecorrentes(edicao.id) : Promise.resolve([]),
      listLocaisSugeridos(),
      edicao ? listCelebrantes(edicao.id) : Promise.resolve([]),
    ]);

  return (
    <div>
      <AdminNav current="/admin/grades" />
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-ink">
        Grades
      </h1>
      <p className="mt-2 text-ink-muted">
        Missas e reuniões recorrentes da edição {edicao?.ano ?? "—"}.
      </p>
      <HomologadoBanner show={locked} />

      <section className="mt-8 rounded-lg border border-line bg-white/80 p-5">
        <h2 className="text-lg font-semibold text-ink">Nova grade</h2>
        <form action={createGrade} className="mt-4 grid gap-3 sm:grid-cols-2">
          <fieldset disabled={locked} className="contents">
            <GradeTipoSelect />
            <TituloGradeInput listId="titulos-nova-grade" />
            <RegraMultiSelect />
            <HorarioRangeInputs />
            <LocalInput suggestions={locais} listId="locais-nova-grade" />
            <CelebranteSelect options={celebrantes} />
            <ComunidadeSelect comunidades={comunidades} />
            <label className={labelClass}>
              Segmento
              <select name="segmento_id" className={fieldClass} defaultValue="">
                <option value="">—</option>
                {segmentos.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className={`sm:col-span-2 ${labelClass}`}>
              Observações
              <textarea name="observacoes" rows={2} className={fieldClass} />
            </label>
            <label className={labelClass}>
              Ordem
              <input
                name="ordem"
                type="number"
                defaultValue={0}
                className={fieldClass}
              />
            </label>
            <div className="flex items-end">
              <button type="submit" className={primaryBtnClass}>
                Adicionar
              </button>
            </div>
          </fieldset>
        </form>
      </section>

      <section className="mt-10 space-y-4">
        {grades.length === 0 ? (
          <p className="text-sm text-ink-muted">Nenhuma grade cadastrada.</p>
        ) : (
          grades.map((grade) => {
            const tokens = parseRegraTokens(grade.regra);
            const regraLabel = formatRegraLabel(tokens) || grade.regra;
            const horario = formatHorarioRange(grade.horario, grade.horario_fim);
            return (
              <details
                key={grade.id}
                className="rounded-lg border border-line bg-white/80 p-4"
              >
                <summary className="cursor-pointer font-medium text-ink">
                  {gradeTipoLabel(grade.tipo)} · {grade.titulo}
                  {horario ? ` · ${horario}` : ""}
                  {regraLabel ? ` · ${regraLabel}` : ""}
                </summary>
                <form
                  action={updateGrade}
                  className="mt-4 grid gap-3 sm:grid-cols-2"
                >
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
                    />
                    <label className={labelClass}>
                      Segmento
                      <select
                        name="segmento_id"
                        className={fieldClass}
                        defaultValue={grade.segmento_id ?? ""}
                      >
                        <option value="">—</option>
                        {segmentos.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nome}
                          </option>
                        ))}
                      </select>
                    </label>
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
                      Excluir
                    </button>
                  </form>
                )}
              </details>
            );
          })
        )}
      </section>
    </div>
  );
}
