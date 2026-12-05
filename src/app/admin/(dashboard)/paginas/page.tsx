import {
  createPagina,
  deletePagina,
  updatePagina,
} from "@/app/actions/conteudo";
import { AdminNav } from "@/app/admin/(dashboard)/AdminNav";
import { HomologadoBanner } from "@/app/admin/(dashboard)/fields";
import {
  dangerBtnClass,
  fieldClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/app/admin/(dashboard)/form-styles";
import { listPaginasConteudo } from "@/lib/data";
import { getEdicaoTrabalho } from "@/lib/edicao-context";

export const metadata = { title: "Páginas" };
export const dynamic = "force-dynamic";

export default async function PaginasPage() {
  const edicao = await getEdicaoTrabalho();
  const locked = edicao?.status === "homologado";
  const paginas = edicao ? await listPaginasConteudo(edicao.id) : [];

  return (
    <div>
      <AdminNav current="/admin/paginas" />
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-ink">
        Páginas editoriais
      </h1>
      <p className="mt-2 text-ink-muted">
        Textos da edição {edicao?.ano ?? "—"}.
      </p>
      <HomologadoBanner show={locked} />

      <section className="mt-8 rounded-lg border border-line bg-white/80 p-5">
        <h2 className="text-lg font-semibold text-ink">Nova página</h2>
        <form action={createPagina} className="mt-4 grid gap-3">
          <fieldset disabled={locked} className="contents">
            <label className={labelClass}>
              Título
              <input name="titulo" required className={fieldClass} />
            </label>
            <label className={labelClass}>
              Corpo
              <textarea name="corpo" rows={6} className={fieldClass} />
            </label>
            <div className="flex flex-wrap items-end gap-4">
              <label className={labelClass}>
                Ordem
                <input
                  name="ordem"
                  type="number"
                  defaultValue={0}
                  className={fieldClass}
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input name="visivel" type="checkbox" defaultChecked />
                Visível na home
              </label>
              <button type="submit" className={primaryBtnClass}>
                Adicionar
              </button>
            </div>
          </fieldset>
        </form>
      </section>

      <section className="mt-10 space-y-4">
        {paginas.length === 0 ? (
          <p className="text-sm text-ink-muted">Nenhuma página cadastrada.</p>
        ) : (
          paginas.map((pagina) => (
            <details
              key={pagina.id}
              className="rounded-lg border border-line bg-white/80 p-4"
            >
              <summary className="cursor-pointer font-medium text-ink">
                {pagina.titulo}
                {!pagina.visivel ? " · oculta" : ""}
              </summary>
              <form action={updatePagina} className="mt-4 grid gap-3">
                <fieldset disabled={locked} className="contents">
                  <input type="hidden" name="id" value={pagina.id} />
                  <label className={labelClass}>
                    Título
                    <input
                      name="titulo"
                      required
                      defaultValue={pagina.titulo}
                      className={fieldClass}
                    />
                  </label>
                  <label className={labelClass}>
                    Corpo
                    <textarea
                      name="corpo"
                      rows={6}
                      defaultValue={pagina.corpo}
                      className={fieldClass}
                    />
                  </label>
                  <div className="flex flex-wrap items-end gap-4">
                    <label className={labelClass}>
                      Ordem
                      <input
                        name="ordem"
                        type="number"
                        defaultValue={pagina.ordem}
                        className={fieldClass}
                      />
                    </label>
                    <label className="flex items-center gap-2 text-sm text-ink">
                      <input
                        name="visivel"
                        type="checkbox"
                        defaultChecked={pagina.visivel}
                      />
                      Visível na home
                    </label>
                    <button type="submit" className={secondaryBtnClass}>
                      Salvar
                    </button>
                  </div>
                </fieldset>
              </form>
              {!locked && (
                <form action={deletePagina} className="mt-3">
                  <input type="hidden" name="id" value={pagina.id} />
                  <button type="submit" className={dangerBtnClass}>
                    Arquivar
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
