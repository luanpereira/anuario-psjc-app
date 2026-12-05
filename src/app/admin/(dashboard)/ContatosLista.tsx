"use client";

import { useMemo, useState } from "react";
import {
  deleteContato,
  updateContato,
} from "@/app/actions/conteudo";
import { formatBrMesCurto } from "@/app/admin/(dashboard)/calendar-shared";
import {
  ComunidadeSelect,
  SegmentoSelect,
  TelefoneInput,
} from "@/app/admin/(dashboard)/fields";
import {
  cardRevisaoClass,
  dangerBtnClass,
  fieldClass,
  labelClass,
  secondaryBtnClass,
} from "@/app/admin/(dashboard)/form-styles";
import { PapelComProvisaoFields } from "@/app/admin/(dashboard)/ProvisaoFields";
import { RevisaoToggle } from "@/app/admin/(dashboard)/RevisaoToggle";
import {
  formatContatoNome,
  isPapelClero,
  provisaoVigente,
} from "@/lib/catalog";
import type { ContatoDiretorio } from "@/lib/data";

type RevisaoFilter = "todos" | "revisados" | "nao_revisados";

function provisaoLabel(c: ContatoDiretorio): string | null {
  if (!isPapelClero(c.papel)) return null;
  const inicio = c.provisao_inicio?.slice(0, 10);
  const fim = c.provisao_fim?.slice(0, 10);
  if (fim && !provisaoVigente(c)) {
    return `provisão encerrada em ${formatBrMesCurto(fim)}`;
  }
  if (fim) return `provisão até ${formatBrMesCurto(fim)}`;
  if (inicio) return `provisão desde ${formatBrMesCurto(inicio)}`;
  return "sem término de provisão";
}

function ContatoCard({
  contato,
  comunidades,
  segmentos,
  locked,
}: {
  contato: ContatoDiretorio;
  comunidades: { id: string; nome: string }[];
  segmentos: { id: string; nome: string }[];
  locked: boolean;
}) {
  const revisado = Boolean(contato.revisado_em);
  const prov = provisaoLabel(contato);
  const isClero = isPapelClero(contato.papel);
  const encerrada = isClero && !provisaoVigente(contato);
  const semTermino =
    isClero && !encerrada && !(contato.provisao_fim ?? "").trim();

  return (
    <details className={cardRevisaoClass(revisado)}>
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 font-medium text-ink [&::-webkit-details-marker]:hidden">
        <span>
          {formatContatoNome(contato)}
          {contato.papel ? ` · ${contato.papel}` : ""}
          {prov ? (
            <span className="ml-2 text-xs font-normal text-ink-muted">
              · {prov}
            </span>
          ) : null}
          {encerrada ? (
            <span className="ml-2 text-xs font-semibold text-amber-700">
              Provisão encerrada
            </span>
          ) : null}
          {semTermino ? (
            <span className="ml-2 text-xs font-semibold text-ink-muted">
              Sem término
            </span>
          ) : null}
          {!revisado ? (
            <span className="ml-2 text-xs font-semibold text-pending-review">
              Não revisado
            </span>
          ) : null}
        </span>
        <RevisaoToggle
          id={contato.id}
          tipo="contato"
          revisado={revisado}
          revisadoPor={contato.revisado_por}
          disabled={locked}
        />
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
          <label className={labelClass}>
            Nome 2 (casal)
            <input
              name="nome2"
              defaultValue={contato.nome2}
              className={fieldClass}
            />
          </label>
          <TelefoneInput defaultValue={contato.telefone ?? ""} />
          <TelefoneInput
            name="telefone2"
            label="Telefone 2 (casal)"
            defaultValue={contato.telefone2 ?? ""}
          />
          <PapelComProvisaoFields
            papelDefault={contato.papel ?? ""}
            inicioDefault={contato.provisao_inicio ?? ""}
            fimDefault={contato.provisao_fim ?? ""}
            disabled={locked}
          />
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
            emptyLabel="Paroquial"
          />
          <SegmentoSelect
            segmentos={segmentos}
            defaultValue={contato.segmento_id ?? ""}
          />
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
            Arquivar
          </button>
        </form>
      )}
    </details>
  );
}

export function ContatosLista({
  contatos,
  comunidades,
  segmentos,
  locked,
}: {
  contatos: ContatoDiretorio[];
  comunidades: { id: string; nome: string }[];
  segmentos: { id: string; nome: string }[];
  locked: boolean;
}) {
  const [q, setQ] = useState("");
  const [revisao, setRevisao] = useState<RevisaoFilter>("todos");

  const filtered = useMemo(() => {
    const query = q.trim().toLocaleLowerCase("pt-BR");
    return contatos
      .filter((c) => {
        if (revisao === "revisados" && !c.revisado_em) return false;
        if (revisao === "nao_revisados" && c.revisado_em) return false;
        if (!query) return true;
        const blob = `${c.nome} ${c.nome2} ${c.papel ?? ""}`.toLocaleLowerCase(
          "pt-BR",
        );
        return blob.includes(query);
      })
      .sort((a, b) =>
        formatContatoNome(a).localeCompare(formatContatoNome(b), "pt-BR", {
          sensitivity: "base",
        }),
      );
  }, [contatos, q, revisao]);

  const cleroVigente = filtered.filter(
    (c) => isPapelClero(c.papel) && provisaoVigente(c),
  );
  const cleroHistorico = filtered.filter(
    (c) => isPapelClero(c.papel) && !provisaoVigente(c),
  );
  const leigos = filtered.filter((c) => !isPapelClero(c.papel));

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
              placeholder="Nome ou papel…"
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
          {filtered.length} de {contatos.length} · ordenado por nome
        </p>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-ink-muted">Nenhum contato encontrado.</p>
      ) : (
        <>
          {cleroVigente.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
                Clero vigente
              </h2>
              {cleroVigente.map((c) => (
                <ContatoCard
                  key={c.id}
                  contato={c}
                  comunidades={comunidades}
                  segmentos={segmentos}
                  locked={locked}
                />
              ))}
            </div>
          )}
          {cleroHistorico.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
                Provisões encerradas (histórico)
              </h2>
              {cleroHistorico.map((c) => (
                <ContatoCard
                  key={c.id}
                  contato={c}
                  comunidades={comunidades}
                  segmentos={segmentos}
                  locked={locked}
                />
              ))}
            </div>
          )}
          {leigos.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
                Demais contatos
              </h2>
              {leigos.map((c) => (
                <ContatoCard
                  key={c.id}
                  contato={c}
                  comunidades={comunidades}
                  segmentos={segmentos}
                  locked={locked}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
