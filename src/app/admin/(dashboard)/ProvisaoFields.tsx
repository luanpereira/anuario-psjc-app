"use client";

import { useState } from "react";
import { fieldClass, labelClass } from "@/app/admin/(dashboard)/form-styles";
import { isPapelClero, PAPEIS_DIRETORIO, sortAlpha } from "@/lib/catalog";

export function PapelComProvisaoFields({
  papelDefault = "",
  inicioDefault = "",
  fimDefault = "",
  disabled = false,
}: {
  papelDefault?: string;
  inicioDefault?: string;
  fimDefault?: string;
  disabled?: boolean;
}) {
  const [papel, setPapel] = useState(papelDefault);
  const showProvisao = isPapelClero(papel);
  const options = sortAlpha(
    papelDefault &&
      !(PAPEIS_DIRETORIO as readonly string[]).includes(papelDefault)
      ? [...PAPEIS_DIRETORIO, papelDefault]
      : [...PAPEIS_DIRETORIO],
  );

  return (
    <>
      <label className={labelClass}>
        Papel
        <select
          name="papel"
          className={fieldClass}
          value={papel}
          disabled={disabled}
          onChange={(e) => setPapel(e.target.value)}
        >
          <option value="">—</option>
          {options.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </label>
      {showProvisao ? (
        <>
          <label className={labelClass}>
            Provisão — início
            <input
              name="provisao_inicio"
              type="date"
              className={fieldClass}
              defaultValue={inicioDefault.slice(0, 10)}
              disabled={disabled}
            />
          </label>
          <label className={labelClass}>
            Provisão — fim
            <input
              name="provisao_fim"
              type="date"
              className={fieldClass}
              defaultValue={fimDefault.slice(0, 10)}
              disabled={disabled}
            />
          </label>
        </>
      ) : null}
    </>
  );
}
