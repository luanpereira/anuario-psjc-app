"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { getEdicaoById, getParoquia } from "@/lib/data";
import { sql } from "@/lib/db";
import { EDICAO_COOKIE } from "@/lib/edicao-context";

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

  const id =
    inserted[0]?.id ??
    (
      await sql<{ id: string }>(
        `select id from edicao where paroquia_id = $1 and ano = $2 limit 1`,
        [paroquia.id, ano],
      )
    )[0]?.id;

  if (id) {
    const jar = await cookies();
    jar.set(EDICAO_COOKIE, id, {
      path: "/",
      sameSite: "lax",
      httpOnly: true,
    });
  }
  revalidateAll();
  redirect("/admin");
}
