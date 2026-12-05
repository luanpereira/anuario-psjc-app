import { sql, usingLocalDatabase } from "@/lib/db";

export type Paroquia = {
  id: string;
  nome: string;
  slug: string;
  uf: string;
  cidade: string;
};

export type Comunidade = {
  id: string;
  nome: string;
  slug: string;
  ordem: number;
  ativa: boolean;
};

export type Segmento = {
  id: string;
  tipo: string;
  nome: string;
  slug: string;
  ordem: number;
  ativo: boolean;
  somente_matriz: boolean;
};

export type Edicao = {
  id: string;
  ano: number;
  titulo: string;
  descricao: string;
  status: "aberto" | "homologado";
  publicada_em: string | null;
};

const EDICAO_SELECT = `e.id, e.ano, e.titulo, coalesce(e.descricao, '') as descricao,
     e.status, e.publicada_em::text as publicada_em`;

export async function getParoquia(): Promise<Paroquia | null> {
  const rows = await sql<Paroquia>(
    `select id, nome, slug, coalesce(uf, '') as uf, coalesce(cidade, '') as cidade
     from paroquia where slug = $1 limit 1`,
    ["psjc"],
  );
  return rows[0] ?? null;
}

export async function seedFeriadosNaEdicao(
  edicaoId: string,
  ano: number,
  uf: string,
  cidade: string,
): Promise<number> {
  const { feriadoEventoTitulo, listFeriados } = await import("@/lib/feriados");
  const feriados = listFeriados(ano, uf, cidade);
  let inserted = 0;
  for (const [index, f] of feriados.entries()) {
    const titulo = feriadoEventoTitulo(f);
    const rows = await sql<{ id: string }>(
      `insert into evento
        (edicao_id, titulo, descricao, data_inicio, data_fim, horario, horario_fim,
         local, comunidade_id, segmento_id, ordem)
       select $1, $2, $3, $4::date, null, '', '', null, null, null, $5
       where not exists (
         select 1 from evento e
         where e.edicao_id = $1
           and e.data_inicio = $4::date
           and (
             e.titulo = $2
             or e.titulo ilike 'Feriado%'
             or e.titulo ilike 'Ponto facultativo%'
           )
       )
       returning id`,
      [
        edicaoId,
        titulo,
        f.natureza === "ponto_facultativo"
          ? "Ponto facultativo · calendário oficial São Luís/MA (Prefeitura / Diário Oficial)."
          : `${f.ambito === "nacional" ? "Nacional" : f.ambito === "estadual" ? "Estadual" : "Municipal"} · carregado automaticamente ao criar o anuário.`,
        f.data,
        index,
      ],
    );
    if (rows[0]?.id) inserted += 1;
  }
  return inserted;
}

export async function listEdicoes(): Promise<Edicao[]> {
  return sql<Edicao>(
    `select ${EDICAO_SELECT}
     from edicao e
     join paroquia p on p.id = e.paroquia_id
     where p.slug = $1
     order by e.ano desc`,
    ["psjc"],
  );
}

export async function getEdicaoById(id: string): Promise<Edicao | null> {
  const rows = await sql<Edicao>(
    `select ${EDICAO_SELECT}
     from edicao e
     join paroquia p on p.id = e.paroquia_id
     where p.slug = $1 and e.id = $2
     limit 1`,
    ["psjc", id],
  );
  return rows[0] ?? null;
}

/** Newest aberto, else newest edition (default when no cookie). */
export async function getEdicaoCorrentePadrao(): Promise<Edicao | null> {
  const all = await listEdicoes();
  return all.find((e) => e.status === "aberto") ?? all[0] ?? null;
}

/** @deprecated use getEdicaoTrabalho / getEdicaoPublica */
export async function getEdicaoCorrente(): Promise<Edicao | null> {
  return getEdicaoCorrentePadrao();
}

export async function listComunidades(): Promise<Comunidade[]> {
  return sql<Comunidade>(
    `select c.id, c.nome, c.slug, c.ordem, c.ativa
     from comunidade c
     join paroquia p on p.id = c.paroquia_id
     where p.slug = $1
     order by c.ordem, c.nome`,
    ["psjc"],
  );
}

export async function listSegmentos(): Promise<Segmento[]> {
  return sql<Segmento>(
    `select s.id, s.tipo, s.nome, s.slug, s.ordem, s.ativo, s.somente_matriz
     from segmento s
     join paroquia p on p.id = s.paroquia_id
     where p.slug = $1
     order by s.ordem, s.nome`,
    ["psjc"],
  );
}

export async function countByTipo(): Promise<Record<string, number>> {
  const rows = await sql<{ tipo: string; total: string }>(
    `select s.tipo, count(*)::text as total
     from segmento s
     join paroquia p on p.id = s.paroquia_id
     where p.slug = $1
     group by s.tipo`,
    ["psjc"],
  );
  return Object.fromEntries(rows.map((r) => [r.tipo, Number(r.total)]));
}

export type ContatoDiretorio = {
  id: string;
  edicao_id: string | null;
  nome: string;
  nome2: string;
  papel: string | null;
  telefone: string | null;
  telefone2: string | null;
  comunidade_id: string | null;
  segmento_id: string | null;
  ordem: number;
  comunidade_nome: string | null;
  segmento_nome: string | null;
  revisado_em: string | null;
  revisado_por: string | null;
  provisao_inicio: string | null;
  provisao_fim: string | null;
};

export {
  formatContatoNome,
  formatContatoTelefones,
} from "@/lib/catalog";

export type GradeRecorrente = {
  id: string;
  edicao_id: string;
  tipo: "missa" | "celebracao" | "reuniao" | "adoracao" | "encontro";
  titulo: string;
  regra: string;
  horario: string;
  horario_fim: string;
  local: string | null;
  comunidade_id: string | null;
  segmento_id: string | null;
  celebrante: string | null;
  observacoes: string | null;
  ordem: number;
  comunidade_nome: string | null;
  segmento_nome: string | null;
  revisado_em: string | null;
  revisado_por: string | null;
};

export type Evento = {
  id: string;
  edicao_id: string;
  titulo: string;
  descricao: string | null;
  data_inicio: string;
  data_fim: string | null;
  horario: string;
  horario_fim: string;
  local: string | null;
  comunidade_id: string | null;
  segmento_id: string | null;
  ordem: number;
  comunidade_nome: string | null;
  segmento_nome: string | null;
  revisado_em: string | null;
  revisado_por: string | null;
};

export type RevisaoContagem = {
  total: number;
  revisados: number;
};

export type RevisaoResumo = {
  contatos: RevisaoContagem;
  grades: RevisaoContagem;
  eventos: RevisaoContagem;
};

export function revisaoCompleta(resumo: RevisaoResumo): boolean {
  return (
    resumo.contatos.total === resumo.contatos.revisados &&
    resumo.grades.total === resumo.grades.revisados &&
    resumo.eventos.total === resumo.eventos.revisados
  );
}

export type PaginaConteudo = {
  id: string;
  edicao_id: string;
  titulo: string;
  corpo: string;
  ordem: number;
  visivel: boolean;
};

export async function listContatosDiretorio(
  edicaoId: string,
): Promise<ContatoDiretorio[]> {
  return sql<ContatoDiretorio>(
    `select c.id, c.edicao_id, c.nome, coalesce(c.nome2, '') as nome2,
            c.papel, c.telefone, c.telefone2, c.comunidade_id,
            c.segmento_id, c.ordem, co.nome as comunidade_nome, s.nome as segmento_nome,
            c.revisado_em::text as revisado_em, c.revisado_por,
            c.provisao_inicio::text as provisao_inicio,
            c.provisao_fim::text as provisao_fim
     from contato_diretorio c
     left join comunidade co on co.id = c.comunidade_id
     left join segmento s on s.id = c.segmento_id
     where c.edicao_id = $1 and c.arquivado_em is null
     order by c.ordem, c.nome`,
    [edicaoId],
  );
}

export async function listGradesRecorrentes(
  edicaoId: string,
): Promise<GradeRecorrente[]> {
  return sql<GradeRecorrente>(
    `select g.id, g.edicao_id, g.tipo, g.titulo, g.regra, g.horario,
            coalesce(g.horario_fim, '') as horario_fim, g.local,
            g.comunidade_id, g.segmento_id, g.celebrante, g.observacoes, g.ordem,
            co.nome as comunidade_nome, s.nome as segmento_nome,
            g.revisado_em::text as revisado_em, g.revisado_por
     from grade_recorrente g
     left join comunidade co on co.id = g.comunidade_id
     left join segmento s on s.id = g.segmento_id
     where g.edicao_id = $1 and g.arquivado_em is null
     order by g.ordem, g.titulo`,
    [edicaoId],
  );
}

export async function listEventos(edicaoId: string): Promise<Evento[]> {
  return sql<Evento>(
    `select e.id, e.edicao_id, e.titulo, e.descricao,
            e.data_inicio::text as data_inicio,
            e.data_fim::text as data_fim,
            e.horario, coalesce(e.horario_fim, '') as horario_fim, e.local,
            e.comunidade_id, e.segmento_id, e.ordem,
            co.nome as comunidade_nome, s.nome as segmento_nome,
            e.revisado_em::text as revisado_em, e.revisado_por
     from evento e
     left join comunidade co on co.id = e.comunidade_id
     left join segmento s on s.id = e.segmento_id
     where e.edicao_id = $1 and e.arquivado_em is null
     order by e.data_inicio, e.horario, e.ordem, e.titulo`,
    [edicaoId],
  );
}

async function countRevisaoTabela(
  table: "contato_diretorio" | "grade_recorrente" | "evento",
  edicaoId: string,
): Promise<RevisaoContagem> {
  const rows = await sql<{ total: string; revisados: string }>(
    `select count(*)::text as total,
            count(*) filter (where revisado_em is not null)::text as revisados
     from ${table}
     where edicao_id = $1 and arquivado_em is null`,
    [edicaoId],
  );
  return {
    total: Number(rows[0]?.total ?? 0),
    revisados: Number(rows[0]?.revisados ?? 0),
  };
}

export async function countRevisao(edicaoId: string): Promise<RevisaoResumo> {
  const [contatos, grades, eventos] = await Promise.all([
    countRevisaoTabela("contato_diretorio", edicaoId),
    countRevisaoTabela("grade_recorrente", edicaoId),
    countRevisaoTabela("evento", edicaoId),
  ]);
  return { contatos, grades, eventos };
}

export async function listPaginasConteudo(
  edicaoId: string,
): Promise<PaginaConteudo[]> {
  return sql<PaginaConteudo>(
    `select id, edicao_id, titulo, corpo, ordem, visivel
     from pagina_conteudo
     where edicao_id = $1 and arquivado_em is null
     order by ordem, titulo`,
    [edicaoId],
  );
}

export async function listPaginasPublicas(
  edicaoId: string,
): Promise<PaginaConteudo[]> {
  return sql<PaginaConteudo>(
    `select id, edicao_id, titulo, corpo, ordem, visivel
     from pagina_conteudo
     where edicao_id = $1 and visivel = true and arquivado_em is null
     order by ordem, titulo`,
    [edicaoId],
  );
}

export async function listLocaisSugeridos(): Promise<string[]> {
  const paroquia = await getParoquia();
  if (!paroquia) return [];
  const fromTable = await sql<{ nome: string }>(
    `select nome from local_sugerido where paroquia_id = $1 order by nome`,
    [paroquia.id],
  );
  const fromGrades = await sql<{ nome: string }>(
    `select distinct local as nome from grade_recorrente
     where local is not null and btrim(local) <> '' and arquivado_em is null`,
  );
  const fromEventos = await sql<{ nome: string }>(
    `select distinct local as nome from evento
     where local is not null and btrim(local) <> '' and arquivado_em is null`,
  );
  const set = new Set<string>();
  for (const row of [...fromTable, ...fromGrades, ...fromEventos]) {
    const n = row.nome.trim();
    if (n) set.add(n);
  }
  return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export async function rememberLocal(nome: string | null | undefined) {
  const value = nome?.trim() ?? "";
  if (!value) return;
  const paroquia = await getParoquia();
  if (!paroquia) return;
  await sql(
    `insert into local_sugerido (paroquia_id, nome)
     values ($1, $2)
     on conflict (paroquia_id, nome) do nothing`,
    [paroquia.id, value],
  );
}

/** Celebrantes: clero com provisão vigente + fixos MCP/Colaborador. */
export async function listCelebrantes(edicaoId: string): Promise<string[]> {
  const { PAPEIS_CELEBRANTE, CELEBRANTES_FIXOS, provisaoVigente } =
    await import("@/lib/catalog");
  const today = new Date().toISOString().slice(0, 10);
  const rows = await sql<{
    nome: string;
    nome2: string;
    provisao_fim: string | null;
  }>(
    `select nome, coalesce(nome2, '') as nome2,
            provisao_fim::text as provisao_fim
     from contato_diretorio
     where edicao_id = $1 and papel = any($2::text[]) and arquivado_em is null
     order by nome`,
    [edicaoId, [...PAPEIS_CELEBRANTE]],
  );
  const names = new Set<string>();
  for (const row of rows) {
    if (!provisaoVigente(row, today)) continue;
    const a = row.nome.trim();
    const b = row.nome2.trim();
    if (a) names.add(a);
    if (b) names.add(b);
  }
  return [...CELEBRANTES_FIXOS, ...names].sort((a, b) =>
    a.localeCompare(b, "pt-BR", { sensitivity: "base" }),
  );
}

export { usingLocalDatabase };
