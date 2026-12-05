"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createEvento } from "@/app/actions/conteudo";
import { EventoDataAssistente } from "@/app/admin/(dashboard)/EventoDataAssistente";
import type { EventoAgendaRef } from "@/app/admin/(dashboard)/calendar-shared";
import {
  ComunidadeSelect,
  HorarioRangeInputs,
  LocalInput,
  SegmentoSelect,
  TituloEventoInput,
} from "@/app/admin/(dashboard)/fields";
import {
  fieldClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/app/admin/(dashboard)/form-styles";

export function EventoNovoModal({
  open,
  onClose,
  defaultInicio,
  agenda,
  comunidades,
  segmentos,
  locais,
  locked,
}: {
  open: boolean;
  onClose: () => void;
  defaultInicio: string;
  agenda: EventoAgendaRef[];
  comunidades: { id: string; nome: string }[];
  segmentos: { id: string; nome: string }[];
  locais: string[];
  locked: boolean;
}) {
  const router = useRouter();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    setError(null);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, pending]);

  if (!open) return null;

  function handleSubmit(formData: FormData) {
    if (locked || pending) return;
    const scrollY = window.scrollY;
    setError(null);
    startTransition(async () => {
      try {
        await createEvento(formData);
        onClose();
        router.refresh();
        requestAnimationFrame(() => window.scrollTo(0, scrollY));
        setTimeout(() => window.scrollTo(0, scrollY), 50);
        setTimeout(() => window.scrollTo(0, scrollY), 200);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Não foi possível criar o evento",
        );
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        className="absolute inset-0 bg-ink/40"
        aria-label="Fechar"
        disabled={pending}
        onClick={() => {
          if (!pending) onClose();
        }}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-line bg-white p-5 shadow-lg"
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id={titleId}
            className="text-lg font-semibold text-ink"
          >
            Novo evento
          </h2>
          <button
            type="button"
            className={secondaryBtnClass}
            disabled={pending}
            onClick={onClose}
          >
            Fechar
          </button>
        </div>
        {defaultInicio ? (
          <p className="mt-1 text-sm text-ink-muted">
            Data sugerida a partir da navegação: {defaultInicio.slice(0, 10)}
          </p>
        ) : null}
        {error ? (
          <p className="mt-3 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}

        <form action={handleSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <fieldset disabled={locked || pending} className="contents">
            <div className="sm:col-span-2">
              <TituloEventoInput listId="titulos-novo-evento-modal" />
            </div>
            <EventoDataAssistente
              key={`novo-data-${defaultInicio.slice(0, 10)}`}
              eventos={agenda}
              defaultInicio={defaultInicio.slice(0, 10)}
              disabled={locked || pending}
            />
            <HorarioRangeInputs required />
            <LocalInput
              suggestions={locais}
              listId="locais-novo-evento-modal"
            />
            <ComunidadeSelect
              comunidades={comunidades}
              emptyLabel="Paroquial"
            />
            <SegmentoSelect segmentos={segmentos} />
            <label className={`sm:col-span-2 ${labelClass}`}>
              Descrição
              <textarea name="descricao" rows={2} className={fieldClass} />
            </label>
            <label className={labelClass}>
              Ordem
              <input
                name="ordem"
                type="number"
                defaultValue={0}
                className={fieldClass}
              />
            </label>
            <div className="flex items-end gap-2 sm:col-span-2 sm:justify-end">
              <button
                type="button"
                className={secondaryBtnClass}
                disabled={pending}
                onClick={onClose}
              >
                Cancelar
              </button>
              <button type="submit" className={primaryBtnClass}>
                {pending ? "Salvando…" : "Adicionar"}
              </button>
            </div>
          </fieldset>
        </form>
      </div>
    </div>
  );
}
