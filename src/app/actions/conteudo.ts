"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { emptyToNull, formInt, requireAdmin } from "@/lib/admin";
import {
  normalizeTelefone,
  parseGradeTipo,
  REGRA_OPCOES,
  serializeRegraTokens,
} from "@/lib/catalog";
import { rememberLocal } from "@/lib/data";
import { getEdicaoTrabalho } from "@/lib/edicao-context";
import { sql } from "@/lib/db";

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
  await sql(
    `insert into contato_diretorio
      (edicao_id, nome, nome2, papel, telefone, telefone2, comunidade_id,
       segmento_id, ordem)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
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
    ],
  );
  revalidateConteudo();
  redirect("/admin/diretorio");
}

export async function updateContato(formData: FormData) {
  await requireAdmin();
  await currentEdicaoId();
  const id = String(formData.get("id") ?? "");
  await sql(
    `update contato_diretorio
     set nome = $2, nome2 = $3, papel = $4, telefone = $5, telefone2 = $6,
         comunidade_id = $7, segmento_id = $8, ordem = $9
     where id = $1`,
    [
      id,
      String(formData.get("nome") ?? "").trim(),
      String(formData.get("nome2") ?? "").trim(),
      emptyToNull(formData.get("papel")),
      normalizeTelefone(String(formData.get("telefone") ?? "")),
      normalizeTelefone(String(formData.get("telefone2") ?? "")),
      emptyToNull(formData.get("comunidade_id")),
      emptyToNull(formData.get("segmento_id")),
      formInt(formData.get("ordem")),
    ],
  );
  revalidateConteudo();
  redirect("/admin/diretorio");
}

export async function deleteContato(formData: FormData) {
  await requireAdmin();
  await currentEdicaoId();
  await sql(`delete from contato_diretorio where id = $1`, [
    String(formData.get("id") ?? ""),
  ]);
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
  await currentEdicaoId();
  const id = String(formData.get("id") ?? "");
  const local = emptyToNull(formData.get("local"));
  await rememberLocal(local);
  await sql(
    `update grade_recorrente
     set tipo = $2, titulo = $3, regra = $4, horario = $5, horario_fim = $6,
         local = $7, comunidade_id = $8, segmento_id = $9, celebrante = $10,
         observacoes = $11, ordem = $12
     where id = $1`,
    [
      id,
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
  await currentEdicaoId();
  await sql(`delete from grade_recorrente where id = $1`, [
    String(formData.get("id") ?? ""),
  ]);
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
  redirect("/admin/eventos");
}

export async function updateEvento(formData: FormData) {
  await requireAdmin();
  await currentEdicaoId();
  const id = String(formData.get("id") ?? "");
  const local = emptyToNull(formData.get("local"));
  await rememberLocal(local);
  await sql(
    `update evento
     set titulo = $2, descricao = $3, data_inicio = $4::date,
         data_fim = $5::date, horario = $6, horario_fim = $7, local = $8,
         comunidade_id = $9, segmento_id = $10, ordem = $11
     where id = $1`,
    [
      id,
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
  await currentEdicaoId();
  await sql(`delete from evento where id = $1`, [
    String(formData.get("id") ?? ""),
  ]);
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
  await currentEdicaoId();
  const id = String(formData.get("id") ?? "");
  await sql(
    `update pagina_conteudo
     set titulo = $2, corpo = $3, ordem = $4, visivel = $5
     where id = $1`,
    [
      id,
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
  await currentEdicaoId();
  await sql(`delete from pagina_conteudo where id = $1`, [
    String(formData.get("id") ?? ""),
  ]);
  revalidateConteudo();
  redirect("/admin/paginas");
}
