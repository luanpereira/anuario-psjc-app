"use client";

import { useTransition } from "react";
import { toggleRevisao, type RevisaoTipo } from "@/app/actions/conteudo";

export function RevisaoToggle({
  id,
  tipo,
  revisado,
  revisadoPor,
  disabled,
}: {
  id: string;
  tipo: RevisaoTipo;
  revisado: boolean;
  revisadoPor?: string | null;
  disabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div
      className="inline-flex flex-col items-end gap-0.5"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        role="switch"
        aria-checked={revisado}
        aria-label={revisado ? "Marcado como revisado" : "Não revisado"}
        disabled={disabled || pending}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition ${
          revisado
            ? "border-brand bg-brand"
            : "border-pending-review/50 bg-pending-review/25"
        } ${disabled || pending ? "opacity-60" : ""}`}
        onClick={() => {
          const fd = new FormData();
          fd.set("id", id);
          fd.set("tipo", tipo);
          fd.set("revisado", revisado ? "0" : "1");
          startTransition(() => {
            void toggleRevisao(fd);
          });
        }}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
            revisado ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
      <span
        className={`text-[10px] leading-tight ${
          revisado ? "text-brand" : "text-pending-review"
        }`}
      >
        {revisado
          ? revisadoPor
            ? `Revisado · ${revisadoPor}`
            : "Revisado"
          : "Não revisado"}
      </span>
    </div>
  );
}
