import { createGrade } from "@/app/actions/conteudo";
import { AdminNav } from "@/app/admin/(dashboard)/AdminNav";
import {
  CelebranteSelect,
  ComunidadeSelect,
  GradeTipoSelect,
  HomologadoBanner,
  HorarioRangeInputs,
  LocalInput,
  RegraMultiSelect,
  SegmentoSelect,
  TituloGradeInput,
} from "@/app/admin/(dashboard)/fields";
import {
  fieldClass,
  labelClass,
  primaryBtnClass,
} from "@/app/admin/(dashboard)/form-styles";
import { GradesLista } from "@/app/admin/(dashboard)/GradesLista";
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
  const revisados = grades.filter((g) => g.revisado_em).length;

  return (
    <div>
      <AdminNav current="/admin/grades" />
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-ink">
        Grades
      </h1>
      <p className="mt-2 text-ink-muted">
        Missas e reuniões recorrentes da edição {edicao?.ano ?? "—"}.
      </p>
      <p className="mt-1 text-sm text-ink-muted">
        Revisão: {revisados}/{grades.length} confirmados
        {grades.length - revisados > 0 ? (
          <span className="text-pending-review">
            {" "}
            · {grades.length - revisados} pendente(s)
          </span>
        ) : null}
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
            <ComunidadeSelect
              comunidades={comunidades}
              emptyLabel="Paroquial"
            />
            <SegmentoSelect segmentos={segmentos} />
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

      <GradesLista
        grades={grades}
        comunidades={comunidades}
        segmentos={segmentos}
        locais={locais}
        celebrantes={celebrantes}
        locked={locked}
      />
    </div>
  );
}
