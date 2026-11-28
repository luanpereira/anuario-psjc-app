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

export { usingLocalDatabase };
