import { createContato } from "@/app/actions/conteudo";
import { AdminNav } from "@/app/admin/(dashboard)/AdminNav";
import { ContatosLista } from "@/app/admin/(dashboard)/ContatosLista";
import {
  ComunidadeSelect,
  HomologadoBanner,
  SegmentoSelect,
  TelefoneInput,
} from "@/app/admin/(dashboard)/fields";
import {
  fieldClass,
  labelClass,
  primaryBtnClass,
} from "@/app/admin/(dashboard)/form-styles";
import { PapelComProvisaoFields } from "@/app/admin/(dashboard)/ProvisaoFields";
import { isPapelClero, provisaoVigente } from "@/lib/catalog";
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
  const revisados = contatos.filter((c) => c.revisado_em).length;
  const temParocoVigente = contatos.some(
    (c) => c.papel === "Pároco" && provisaoVigente(c),
  );
  const temClero = contatos.some((c) => isPapelClero(c.papel));

  return (
    <div>
      <AdminNav current="/admin/diretorio" />
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-ink">
        Diretório
      </h1>
      <p className="mt-2 text-ink-muted">
        Contatos e coordenações da edição {edicao?.ano ?? "—"}. Para casal,
        preencha o segundo nome e telefone. Clero usa datas de provisão.
      </p>
      <p className="mt-1 text-sm text-ink-muted">
        Revisão: {revisados}/{contatos.length} confirmados
        {contatos.length - revisados > 0 ? (
          <span className="text-pending-review">
            {" "}
            · {contatos.length - revisados} pendente(s)
          </span>
        ) : null}
      </p>
      {temClero && !temParocoVigente ? (
        <p className="mt-3 rounded-md border border-pending-review/40 bg-pending-review/5 px-3 py-2 text-sm text-pending-review">
          Pároco a definir nesta edição — nenhum mandato de Pároco vigente.
        </p>
      ) : null}
      <HomologadoBanner show={locked} />

      <section className="mt-8 rounded-lg border border-line bg-white/80 p-5">
        <h2 className="text-lg font-semibold text-ink">Novo contato</h2>
        <form action={createContato} className="mt-4 grid gap-3 sm:grid-cols-2">
          <fieldset disabled={locked} className="contents">
            <label className={labelClass}>
              Nome
              <input name="nome" required className={fieldClass} />
            </label>
            <label className={labelClass}>
              Nome 2 (casal)
              <input name="nome2" className={fieldClass} />
            </label>
            <TelefoneInput label="Telefone" />
            <TelefoneInput name="telefone2" label="Telefone 2 (casal)" />
            <PapelComProvisaoFields disabled={locked} />
            <label className={labelClass}>
              Ordem
              <input
                name="ordem"
                type="number"
                defaultValue={0}
                className={fieldClass}
              />
            </label>
            <ComunidadeSelect
              comunidades={comunidades}
              emptyLabel="Paroquial"
            />
            <SegmentoSelect segmentos={segmentos} />
            <div className="sm:col-span-2">
              <button type="submit" className={primaryBtnClass}>
                Adicionar
              </button>
            </div>
          </fieldset>
        </form>
      </section>

      <ContatosLista
        contatos={contatos}
        comunidades={comunidades}
        segmentos={segmentos}
        locked={locked}
      />
    </div>
  );
}
