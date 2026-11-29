"use client";

import { useState } from "react";
import { fieldClass, labelClass } from "@/app/admin/(dashboard)/form-styles";

/** Máscara BR: (DD) NNNNN-NNNN ou (DD) NNNN-NNNN. */
export function maskTelefone(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function TelefoneInput({
  name = "telefone",
  label = "Telefone",
  defaultValue = "",
  disabled = false,
}: {
  name?: string;
  label?: string;
  defaultValue?: string;
  disabled?: boolean;
}) {
  const [value, setValue] = useState(() => maskTelefone(defaultValue));

  return (
    <label className={labelClass}>
      {label}
      <input
        name={name}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="(98) 90000-0000"
        value={value}
        disabled={disabled}
        className={fieldClass}
        onChange={(event) => setValue(maskTelefone(event.target.value))}
      />
    </label>
  );
}
