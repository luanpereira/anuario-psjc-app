import "server-only";

import { cookies } from "next/headers";
import {
  getEdicaoById,
  getEdicaoCorrentePadrao,
  listEdicoes,
  type Edicao,
} from "@/lib/data";

export const EDICAO_COOKIE = "anuario_edicao_id";

/** Selected edition for admin work (cookie), falling back to newest aberto then newest overall. */
export async function getEdicaoTrabalho(): Promise<Edicao | null> {
  const jar = await cookies();
  const selected = jar.get(EDICAO_COOKIE)?.value?.trim() ?? "";
  if (selected) {
    const found = await getEdicaoById(selected);
    if (found) return found;
  }
  return getEdicaoCorrentePadrao();
}

export async function getEdicaoPublica(): Promise<Edicao | null> {
  // Produção: edição homologada mais recente.
  // Local (PGlite): preferir a edição aberta de trabalho — o calendário
  // importado fica em 2027 aberto enquanto 2026 homologada segue vazia.
  const { usingLocalDatabase } = await import("@/lib/db");
  if (usingLocalDatabase()) {
    return getEdicaoCorrentePadrao();
  }
  const all = await listEdicoes();
  return (
    all.find((e) => e.status === "homologado") ??
    all[0] ??
    null
  );
}
