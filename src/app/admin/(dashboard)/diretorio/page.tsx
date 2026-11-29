import {
  createContato,
  deleteContato,
  updateContato,
} from "@/app/actions/conteudo";
import { AdminNav } from "@/app/admin/(dashboard)/AdminNav";
import {
  ComunidadeSelect,
  HomologadoBanner,
  PapelSelect,
} from "@/app/admin/(dashboard)/fields";
import {
  dangerBtnClass,
  fieldClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/app/admin/(dashboard)/form-styles";
import {
  listComunidades,
  listContatosDiretorio,
  listSegmentos,
} from "@/lib/data";
import { getEdicaoTrabalho } from "@/lib/edicao-context";

export const metadata = { title: "Diretório" };
export const dynamic = "force-dynamic";

export default async function DiretorioPage() {
  const edicao = await getEdicaoTrabalho();
  const locked = edicao?.status === "homologado";
  const [comunidades, segmentos, contatos] = await Promise.all([
    listComunidades(),
    listSegmentos(),
    edicao ? listContatosDiretorio(edicao.id) : Promise.resolve([]),
  ]);

  return (
    <div>
      <AdminNav current="/admin/diretorio" />
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-ink">
        Diretório
      </h1>
      <p className="mt-2 text-ink-muted">
        Contatos e coordenações da edição {edicao?.ano ?? "—"}.
      </p>
      <HomologadoBanner show={locked} />

      <section className="mt-8 rounded-lg border border-line bg-white/80 p-5">
        <h2 className="text-lg font-semibold text-ink">Novo contato</h2>
        <form action={createContato} className="mt-4 grid gap-3 sm:grid-cols-2">
          <fieldset disabled={locked} className="contents">
            <label className={labelClass}>
              Nome
              <input name="nome" required className={fieldClass} />
            </label>
            <PapelSelect />
            <label className={labelClass}>
              Telefone
              <input name="telefone" className={fieldClass} />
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
            <div className="sm:col-span-2">
              <button type="submit" className={primaryBtnClass}>
                Adicionar
              </button>
            </div>
          </fieldset>
        </form>
      </section>

      <section className="mt-10 space-y-4">
        {contatos.length === 0 ? (
          <p className="text-sm text-ink-muted">Nenhum contato cadastrado.</p>
        ) : (
          contatos.map((contato) => (
            <details
              key={contato.id}
              className="rounded-lg border border-line bg-white/80 p-4"
            >
              <summary className="cursor-pointer font-medium text-ink">
                {contato.nome}
                {contato.papel ? ` · ${contato.papel}` : ""}
              </summary>
              <form
                action={updateContato}
                className="mt-4 grid gap-3 sm:grid-cols-2"
              >
                <fieldset disabled={locked} className="contents">
                  <input type="hidden" name="id" value={contato.id} />
                  <label className={labelClass}>
                    Nome
                    <input
                      name="nome"
                      required
                      defaultValue={contato.nome}
                      className={fieldClass}
                    />
                  </label>
                  <PapelSelect defaultValue={contato.papel ?? ""} />
                  <label className={labelClass}>
                    Telefone
                    <input
                      name="telefone"
                      defaultValue={contato.telefone ?? ""}
                      className={fieldClass}
                    />
                  </label>
                  <label className={labelClass}>
                    Ordem
                    <input
                      name="ordem"
                      type="number"
                      defaultValue={contato.ordem}
                      className={fieldClass}
                    />
                  </label>
                  <ComunidadeSelect
                    comunidades={comunidades}
                    defaultValue={contato.comunidade_id ?? ""}
                  />
                  <label className={labelClass}>
                    Segmento
                    <select
                      name="segmento_id"
                      className={fieldClass}
                      defaultValue={contato.segmento_id ?? ""}
                    >
                      <option value="">—</option>
                      {segmentos.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nome}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="flex flex-wrap gap-2 sm:col-span-2">
                    <button type="submit" className={secondaryBtnClass}>
                      Salvar
                    </button>
                  </div>
                </fieldset>
              </form>
              {!locked && (
                <form action={deleteContato} className="mt-3">
                  <input type="hidden" name="id" value={contato.id} />
                  <button type="submit" className={dangerBtnClass}>
                    Excluir
                  </button>
                </form>
              )}
            </details>
          ))
        )}
      </section>
    </div>
  );
}
