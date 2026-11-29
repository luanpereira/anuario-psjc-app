import { sql, usingLocalDatabase } from "@/lib/db";

export type Paroquia = {
  id: string;
  nome: string;
  slug: string;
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
  status: "rascunho" | "publicado";
  publicada_em: string | null;
};

export async function getParoquia(): Promise<Paroquia | null> {
  const rows = await sql<Paroquia>(
    `select id, nome, slug from paroquia where slug = $1 limit 1`,
    ["psjc"],
  );
  return rows[0] ?? null;
}

export async function getEdicaoCorrente(): Promise<Edicao | null> {
  const rows = await sql<Edicao>(
    `select e.id, e.ano, e.titulo, e.status, e.publicada_em::text as publicada_em
     from edicao e
     join paroquia p on p.id = e.paroquia_id
     where p.slug = $1
     order by e.ano desc
     limit 1`,
    ["psjc"],
  );
  return rows[0] ?? null;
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
  papel: string | null;
  telefone: string | null;
  comunidade_id: string | null;
  segmento_id: string | null;
  ordem: number;
  comunidade_nome: string | null;
  segmento_nome: string | null;
};

export type GradeRecorrente = {
  id: string;
  edicao_id: string;
  tipo: "missa" | "reuniao";
  titulo: string;
  regra: string;
  horario: string;
  local: string | null;
  comunidade_id: string | null;
  segmento_id: string | null;
  celebrante: string | null;
  observacoes: string | null;
  ordem: number;
  comunidade_nome: string | null;
  segmento_nome: string | null;
};

export type Evento = {
  id: string;
  edicao_id: string;
  titulo: string;
  descricao: string | null;
  data_inicio: string;
  data_fim: string | null;
  horario: string;
  local: string | null;
  comunidade_id: string | null;
  segmento_id: string | null;
  ordem: number;
  comunidade_nome: string | null;
  segmento_nome: string | null;
};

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
    `select c.id, c.edicao_id, c.nome, c.papel, c.telefone, c.comunidade_id,
            c.segmento_id, c.ordem, co.nome as comunidade_nome, s.nome as segmento_nome
     from contato_diretorio c
     left join comunidade co on co.id = c.comunidade_id
     left join segmento s on s.id = c.segmento_id
     where c.edicao_id = $1
     order by c.ordem, c.nome`,
    [edicaoId],
  );
}

export async function listGradesRecorrentes(
  edicaoId: string,
): Promise<GradeRecorrente[]> {
  return sql<GradeRecorrente>(
    `select g.id, g.edicao_id, g.tipo, g.titulo, g.regra, g.horario, g.local,
            g.comunidade_id, g.segmento_id, g.celebrante, g.observacoes, g.ordem,
            co.nome as comunidade_nome, s.nome as segmento_nome
     from grade_recorrente g
     left join comunidade co on co.id = g.comunidade_id
     left join segmento s on s.id = g.segmento_id
     where g.edicao_id = $1
     order by g.ordem, g.titulo`,
    [edicaoId],
  );
}

export async function listEventos(edicaoId: string): Promise<Evento[]> {
  return sql<Evento>(
    `select e.id, e.edicao_id, e.titulo, e.descricao,
            e.data_inicio::text as data_inicio,
            e.data_fim::text as data_fim,
            e.horario, e.local, e.comunidade_id, e.segmento_id, e.ordem,
            co.nome as comunidade_nome, s.nome as segmento_nome
     from evento e
     left join comunidade co on co.id = e.comunidade_id
     left join segmento s on s.id = e.segmento_id
     where e.edicao_id = $1
     order by e.data_inicio, e.horario, e.ordem, e.titulo`,
    [edicaoId],
  );
}

export async function listPaginasConteudo(
  edicaoId: string,
): Promise<PaginaConteudo[]> {
  return sql<PaginaConteudo>(
    `select id, edicao_id, titulo, corpo, ordem, visivel
     from pagina_conteudo
     where edicao_id = $1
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
     where edicao_id = $1 and visivel = true
     order by ordem, titulo`,
    [edicaoId],
  );
}

export { usingLocalDatabase };
