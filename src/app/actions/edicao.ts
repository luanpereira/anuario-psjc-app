"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import {
  countRevisao,
  getEdicaoById,
  getParoquia,
  listEventos,
  revisaoCompleta,
  seedFeriadosNaEdicao,
} from "@/lib/data";
import { sql } from "@/lib/db";
import { EDICAO_COOKIE } from "@/lib/edicao-context";
import { editionHasHardConflicts } from "@/lib/event-conflicts";
import { UFS_BRASIL } from "@/lib/feriados";
import { importDiretorioGradesFromPdf2026 } from "@/lib/import-2026";

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/diretorio");
  revalidatePath("/admin/grades");
  revalidatePath("/admin/eventos");
  revalidatePath("/admin/paginas");
}

export async function selectEdicao(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("edicao_id") ?? "").trim();
  const found = id ? await getEdicaoById(id) : null;
  if (!found) {
    redirect("/admin?error=edicao");
  }
  const jar = await cookies();
  jar.set(EDICAO_COOKIE, found.id, {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
  });
  revalidateAll();
  redirect("/admin");
}

export async function updateEdicaoStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("edicao_id") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  if (status !== "aberto" && status !== "homologado") {
    redirect("/admin?error=status");
  }
  const found = await getEdicaoById(id);
  if (!found) redirect("/admin?error=edicao");

  if (status === "homologado") {
    const eventos = await listEventos(found.id);
    const hasConflict = editionHasHardConflicts(
      eventos.map((e) => ({
        id: e.id,
        titulo: e.titulo,
        data_inicio: e.data_inicio,
        data_fim: e.data_fim,
        horario: e.horario,
        horario_fim: e.horario_fim,
        local: e.local,
      })),
    );
    if (hasConflict) {
      redirect("/admin?error=conflitos");
    }
    const revisao = await countRevisao(found.id);
    if (!revisaoCompleta(revisao)) {
      redirect("/admin?error=revisao");
    }
  }

  await sql(
    `update edicao
     set status = $2,
         publicada_em = case when $2 = 'homologado' then coalesce(publicada_em, now()) else publicada_em end
     where id = $1`,
    [id, status],
  );
  revalidateAll();
  redirect("/admin");
}

export async function updateParoquiaLocalidade(formData: FormData) {
  await requireAdmin();
  const paroquia = await getParoquia();
  if (!paroquia) redirect("/admin?error=paroquia");

  const uf = String(formData.get("uf") ?? "")
    .trim()
    .toUpperCase();
  const cidade = String(formData.get("cidade") ?? "").trim();
  if (!(UFS_BRASIL as readonly string[]).includes(uf) || !cidade) {
    redirect("/admin?error=localidade");
  }

  await sql(`update paroquia set uf = $2, cidade = $3 where id = $1`, [
    paroquia.id,
    uf,
    cidade,
  ]);
  revalidateAll();
  redirect("/admin");
}

export async function carregarFeriadosEdicao(formData: FormData) {
  await requireAdmin();
  const paroquia = await getParoquia();
  if (!paroquia) redirect("/admin?error=paroquia");

  const id = String(formData.get("edicao_id") ?? "").trim();
  const edicao = id ? await getEdicaoById(id) : null;
  if (!edicao) redirect("/admin?error=edicao");
  if (edicao.status === "homologado") redirect("/admin?error=homologado");

  await seedFeriadosNaEdicao(edicao.id, edicao.ano, paroquia.uf, paroquia.cidade);
  revalidateAll();
  redirect("/admin/eventos");
}

export async function importarDiretorioMissas2026(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("edicao_id") ?? "").trim();
  const edicao = id ? await getEdicaoById(id) : null;
  if (!edicao) redirect("/admin?error=edicao");
  if (edicao.ano !== 2027) redirect("/admin?error=ano");
  if (edicao.status === "homologado") redirect("/admin?error=homologado");

  try {
    await importDiretorioGradesFromPdf2026(edicao.id);
  } catch {
    redirect("/admin?error=import");
  }
  revalidateAll();
  redirect("/admin/diretorio");
}

export async function createEdicao(formData: FormData) {
  await requireAdmin();
  const paroquia = await getParoquia();
  if (!paroquia) redirect("/admin?error=paroquia");

  const ano = Number(String(formData.get("ano") ?? "").trim());
  const descricao = String(formData.get("descricao") ?? "").trim();
  if (!Number.isFinite(ano) || ano < 2000 || ano > 2100) {
    redirect("/admin?error=ano");
  }

  const titulo = `Anuário Paróquia São João Calábria ${ano}`;
  const inserted = await sql<{ id: string }>(
    `insert into edicao (paroquia_id, ano, titulo, descricao, status)
     values ($1, $2, $3, $4, 'aberto')
     on conflict (paroquia_id, ano) do nothing
     returning id`,
    [paroquia.id, ano, titulo, descricao],
  );

  const createdId = inserted[0]?.id;
  const id =
    createdId ??
    (
      await sql<{ id: string }>(
        `select id from edicao where paroquia_id = $1 and ano = $2 limit 1`,
        [paroquia.id, ano],
      )
    )[0]?.id;

  // Só carrega feriados quando a edição é nova (não reabre ano existente).
  if (createdId) {
    await seedFeriadosNaEdicao(
      createdId,
      ano,
      paroquia.uf,
      paroquia.cidade,
    );
  }

  if (id) {
    const jar = await cookies();
    jar.set(EDICAO_COOKIE, id, {
      path: "/",
      sameSite: "lax",
      httpOnly: true,
    });
  }
  revalidateAll();
  redirect(createdId ? "/admin/eventos" : "/admin");
}
