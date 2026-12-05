export const fieldClass =
  "mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink";
export const labelClass = "block text-xs font-semibold tracking-wide text-ink-muted uppercase";
export const primaryBtnClass =
  "rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-soft";
export const dangerBtnClass =
  "rounded-md border border-danger/40 px-3 py-1.5 text-sm font-medium text-danger transition hover:bg-danger/5";
export const secondaryBtnClass =
  "rounded-md border border-line px-3 py-1.5 text-sm font-medium text-ink transition hover:border-brand hover:text-brand";

/** Classes do card conforme status de revisão (ok em Server Components). */
export function cardRevisaoClass(revisado: boolean, extra = ""): string {
  if (revisado) {
    return `rounded-lg border border-line bg-white/80 p-4 ${extra}`.trim();
  }
  return `rounded-lg border border-pending-review/40 bg-pending-review/5 p-4 ${extra}`.trim();
}
