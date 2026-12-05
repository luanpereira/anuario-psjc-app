"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { emptyToNull, formInt, requireAdmin } from "@/lib/admin";
import {
  isPapelClero,
  normalizeTelefone,
  parseGradeTipo,
  REGRA_OPCOES,
  serializeRegraTokens,
} from "@/lib/catalog";
import { rememberLocal } from "@/lib/data";
import { getEdicaoTrabalho } from "@/lib/edicao-context";
import { sql } from "@/lib/db";

function parseProvisaoDate(value: FormDataEntryValue | null): string | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new Error("Data de provisão inválida");
  }
  return text;
}

function provisaoFields(formData: FormData): {
  inicio: string | null;
  fim: string | null;
} {
  const papel = emptyToNull(formData.get("papel"));
  if (!isPapelClero(papel)) {
    return { inicio: null, fim: null };
  }
  return {
    inicio: parseProvisaoDate(formData.get("provisao_inicio")),
    fim: parseProvisaoDate(formData.get("provisao_fim")),
  };
}

/** Working edition id for mutations — must be open (not homologada). */
async function currentEdicaoId() {
  const edicao = await getEdicaoTrabalho();
  if (!edicao) {
    throw new Error("Nenhuma edição encontrada");
  }
  if (edicao.status === "homologado") {
    throw new Error("Edição homologada é somente leitura");
  }
  return edicao.id;
}

function revalidateConteudo() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/diretorio");
  revalidatePath("/admin/grades");
  revalidatePath("/admin/eventos");
  revalidatePath("/admin/paginas");
}

function parseHorario(value: FormDataEntryValue | null, required = false) {
  const text = String(value ?? "").trim();
  if (!text) {
    if (required) throw new Error("Horário obrigatório");
    return "";
  }
  if (!/^\d{2}:\d{2}$/.test(text)) {
    throw new Error("Horário deve estar no formato HH:MM");
  }
  return text;
}

function parseRegra(formData: FormData): string {
  const allowed = new Set<string>(REGRA_OPCOES);
  const tokens = formData
    .getAll("regra")
    .map(String)
    .map((t) => t.trim())
    .filter((t) => allowed.has(t));
  return serializeRegraTokens(tokens);
}

export async function createContato(formData: FormData) {
  await requireAdmin();
  const edicaoId = await currentEdicaoId();
  const provisao = provisaoFields(formData);
  await sql(
    `insert into contato_diretorio
      (edicao_id, nome, nome2, papel, telefone, telefone2, comunidade_id,
       segmento_id, ordem, provisao_inicio, provisao_fim)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::date, $11::date)`,
    [
      edicaoId,
      String(formData.get("nome") ?? "").trim(),
      String(formData.get("nome2") ?? "").trim(),
      emptyToNull(formData.get("papel")),
      normalizeTelefone(String(formData.get("telefone") ?? "")),
      normalizeTelefone(String(formData.get("telefone2") ?? "")),
      emptyToNull(formData.get("comunidade_id")),
      emptyToNull(formData.get("segmento_id")),
      formInt(formData.get("ordem")),
      provisao.inicio,
      provisao.fim,
    ],
  );
  revalidateConteudo();
  redirect("/admin/diretorio");
}

export async function updateContato(formData: FormData) {
  await requireAdmin();
  const edicaoId = await currentEdicaoId();
  const id = String(formData.get("id") ?? "");
  const provisao = provisaoFields(formData);
  await sql(
    `update contato_diretorio
     set nome = $3, nome2 = $4, papel = $5, telefone = $6, telefone2 = $7,
         comunidade_id = $8, segmento_id = $9, ordem = $10,
         provisao_inicio = $11::date, provisao_fim = $12::date,
         revisado_em = null, revisado_por = null
     where id = $1 and edicao_id = $2 and arquivado_em is null`,
    [
      id,
      edicaoId,
      String(formData.get("nome") ?? "").trim(),
      String(formData.get("nome2") ?? "").trim(),
      emptyToNull(formData.get("papel")),
      normalizeTelefone(String(formData.get("telefone") ?? "")),
      normalizeTelefone(String(formData.get("telefone2") ?? "")),
      emptyToNull(formData.get("comunidade_id")),
      emptyToNull(formData.get("segmento_id")),
      formInt(formData.get("ordem")),
      provisao.inicio,
      provisao.fim,
    ],
  );
  revalidateConteudo();
  redirect("/admin/diretorio");
}

export async function deleteContato(formData: FormData) {
  await requireAdmin();
  const edicaoId = await currentEdicaoId();
  await sql(
    `update contato_diretorio
     set arquivado_em = now()
     where id = $1 and edicao_id = $2 and arquivado_em is null`,
    [String(formData.get("id") ?? ""), edicaoId],
  );
  revalidateConteudo();
  redirect("/admin/diretorio");
}

export async function createGrade(formData: FormData) {
  await requireAdmin();
  const edicaoId = await currentEdicaoId();
  const local = emptyToNull(formData.get("local"));
  await rememberLocal(local);
  await sql(
    `insert into grade_recorrente
      (edicao_id, tipo, titulo, regra, horario, horario_fim, local, comunidade_id,
       segmento_id, celebrante, observacoes, ordem)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [
      edicaoId,
      parseGradeTipo(formData.get("tipo")),
      String(formData.get("titulo") ?? "").trim(),
      parseRegra(formData),
      parseHorario(formData.get("horario")),
      parseHorario(formData.get("horario_fim")),
      local,
      emptyToNull(formData.get("comunidade_id")),
      emptyToNull(formData.get("segmento_id")),
      emptyToNull(formData.get("celebrante")),
      emptyToNull(formData.get("observacoes")),
      formInt(formData.get("ordem")),
    ],
  );
  revalidateConteudo();
  redirect("/admin/grades");
}

export async function updateGrade(formData: FormData) {
  await requireAdmin();
  const edicaoId = await currentEdicaoId();
  const id = String(formData.get("id") ?? "");
  const local = emptyToNull(formData.get("local"));
  await rememberLocal(local);
  await sql(
    `update grade_recorrente
     set tipo = $3, titulo = $4, regra = $5, horario = $6, horario_fim = $7,
         local = $8, comunidade_id = $9, segmento_id = $10, celebrante = $11,
         observacoes = $12, ordem = $13,
         revisado_em = null, revisado_por = null
     where id = $1 and edicao_id = $2 and arquivado_em is null`,
    [
      id,
      edicaoId,
      parseGradeTipo(formData.get("tipo")),
      String(formData.get("titulo") ?? "").trim(),
      parseRegra(formData),
      parseHorario(formData.get("horario")),
      parseHorario(formData.get("horario_fim")),
      local,
      emptyToNull(formData.get("comunidade_id")),
      emptyToNull(formData.get("segmento_id")),
      emptyToNull(formData.get("celebrante")),
      emptyToNull(formData.get("observacoes")),
      formInt(formData.get("ordem")),
    ],
  );
  revalidateConteudo();
  redirect("/admin/grades");
}

export async function deleteGrade(formData: FormData) {
  await requireAdmin();
  const edicaoId = await currentEdicaoId();
  await sql(
    `update grade_recorrente
     set arquivado_em = now()
     where id = $1 and edicao_id = $2 and arquivado_em is null`,
    [String(formData.get("id") ?? ""), edicaoId],
  );
  revalidateConteudo();
  redirect("/admin/grades");
}

export async function createEvento(formData: FormData) {
  await requireAdmin();
  const edicaoId = await currentEdicaoId();
  const local = emptyToNull(formData.get("local"));
  await rememberLocal(local);
  await sql(
    `insert into evento
      (edicao_id, titulo, descricao, data_inicio, data_fim, horario, horario_fim,
       local, comunidade_id, segmento_id, ordem)
     values ($1, $2, $3, $4::date, $5::date, $6, $7, $8, $9, $10, $11)`,
    [
      edicaoId,
      String(formData.get("titulo") ?? "").trim(),
      emptyToNull(formData.get("descricao")),
      String(formData.get("data_inicio") ?? "").trim(),
      emptyToNull(formData.get("data_fim")),
      parseHorario(formData.get("horario"), true),
      parseHorario(formData.get("horario_fim")),
      local,
      emptyToNull(formData.get("comunidade_id")),
      emptyToNull(formData.get("segmento_id")),
      formInt(formData.get("ordem")),
    ],
  );
  revalidateConteudo();
}

export async function updateEvento(formData: FormData) {
  await requireAdmin();
  const edicaoId = await currentEdicaoId();
  const id = String(formData.get("id") ?? "");
  const local = emptyToNull(formData.get("local"));
  await rememberLocal(local);
  await sql(
    `update evento
     set titulo = $3, descricao = $4, data_inicio = $5::date,
         data_fim = $6::date, horario = $7, horario_fim = $8, local = $9,
         comunidade_id = $10, segmento_id = $11, ordem = $12,
         revisado_em = null, revisado_por = null
     where id = $1 and edicao_id = $2 and arquivado_em is null`,
    [
      id,
      edicaoId,
      String(formData.get("titulo") ?? "").trim(),
      emptyToNull(formData.get("descricao")),
      String(formData.get("data_inicio") ?? "").trim(),
      emptyToNull(formData.get("data_fim")),
      parseHorario(formData.get("horario"), true),
      parseHorario(formData.get("horario_fim")),
      local,
      emptyToNull(formData.get("comunidade_id")),
      emptyToNull(formData.get("segmento_id")),
      formInt(formData.get("ordem")),
    ],
  );
  revalidateConteudo();
  redirect("/admin/eventos");
}

export async function deleteEvento(formData: FormData) {
  await requireAdmin();
  const edicaoId = await currentEdicaoId();
  await sql(
    `update evento
     set arquivado_em = now()
     where id = $1 and edicao_id = $2 and arquivado_em is null`,
    [String(formData.get("id") ?? ""), edicaoId],
  );
  revalidateConteudo();
  redirect("/admin/eventos");
}

export async function createPagina(formData: FormData) {
  await requireAdmin();
  const edicaoId = await currentEdicaoId();
  await sql(
    `insert into pagina_conteudo (edicao_id, titulo, corpo, ordem, visivel)
     values ($1, $2, $3, $4, $5)`,
    [
      edicaoId,
      String(formData.get("titulo") ?? "").trim(),
      String(formData.get("corpo") ?? ""),
      formInt(formData.get("ordem")),
      formData.get("visivel") === "on",
    ],
  );
  revalidateConteudo();
  redirect("/admin/paginas");
}

export async function updatePagina(formData: FormData) {
  await requireAdmin();
  const edicaoId = await currentEdicaoId();
  const id = String(formData.get("id") ?? "");
  await sql(
    `update pagina_conteudo
     set titulo = $3, corpo = $4, ordem = $5, visivel = $6
     where id = $1 and edicao_id = $2 and arquivado_em is null`,
    [
      id,
      edicaoId,
      String(formData.get("titulo") ?? "").trim(),
      String(formData.get("corpo") ?? ""),
      formInt(formData.get("ordem")),
      formData.get("visivel") === "on",
    ],
  );
  revalidateConteudo();
  redirect("/admin/paginas");
}

export async function deletePagina(formData: FormData) {
  await requireAdmin();
  const edicaoId = await currentEdicaoId();
  await sql(
    `update pagina_conteudo
     set arquivado_em = now()
     where id = $1 and edicao_id = $2 and arquivado_em is null`,
    [String(formData.get("id") ?? ""), edicaoId],
  );
  revalidateConteudo();
  redirect("/admin/paginas");
}

const REVISAO_TABELAS = {
  contato: "contato_diretorio",
  grade: "grade_recorrente",
  evento: "evento",
} as const;

export type RevisaoTipo = keyof typeof REVISAO_TABELAS;

export async function toggleRevisao(formData: FormData) {
  const session = await requireAdmin();
  const edicaoId = await currentEdicaoId();
  const id = String(formData.get("id") ?? "").trim();
  const tipo = String(formData.get("tipo") ?? "").trim() as RevisaoTipo;
  const next = String(formData.get("revisado") ?? "") === "1";
  const table = REVISAO_TABELAS[tipo];
  if (!id || !table) {
    throw new Error("Revisão inválida");
  }
  const email = session?.user?.email?.toLowerCase() ?? null;
  if (next) {
    if (!email) throw new Error("Sessão sem e-mail");
    await sql(
      `update ${table}
       set revisado_em = now(), revisado_por = $3
       where id = $1 and edicao_id = $2 and arquivado_em is null`,
      [id, edicaoId, email],
    );
  } else {
    await sql(
      `update ${table}
       set revisado_em = null, revisado_por = null
       where id = $1 and edicao_id = $2 and arquivado_em is null`,
      [id, edicaoId],
    );
  }
  revalidateConteudo();
}
