import {
  REGRA_DIAS,
  REGRA_EXTRA,
  REGRA_ORDINAIS,
  PAPEIS_DIRETORIO,
} from "@/lib/catalog";
import { fieldClass, labelClass } from "@/app/admin/(dashboard)/form-styles";

export function HomologadoBanner({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p className="mt-4 rounded-md border border-accent/30 bg-accent/5 px-3 py-2 text-sm text-ink">
      Edição homologada — alterações desabilitadas. Mude o status no painel
      para editar.
    </p>
  );
}

export function PapelSelect({
  name = "papel",
  defaultValue = "",
  disabled = false,
}: {
  name?: string;
  defaultValue?: string;
  disabled?: boolean;
}) {
  const options = [...PAPEIS_DIRETORIO];
  if (defaultValue && !options.includes(defaultValue as (typeof options)[number])) {
    options.unshift(defaultValue as (typeof options)[number]);
  }
  return (
    <label className={labelClass}>
      Papel
      <select
        name={name}
        className={fieldClass}
        defaultValue={defaultValue}
        disabled={disabled}
      >
        <option value="">—</option>
        {options.map((papel) => (
          <option key={papel} value={papel}>
            {papel}
          </option>
        ))}
      </select>
    </label>
  );
}

export function RegraMultiSelect({
  selected = [],
  disabled = false,
}: {
  selected?: string[];
  disabled?: boolean;
}) {
  const set = new Set(selected);
  return (
    <fieldset className="sm:col-span-2" disabled={disabled}>
      <legend className={labelClass}>Regra</legend>
      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        <div>
          <p className="mb-1 text-xs text-ink-muted">Ordem</p>
          <div className="flex flex-wrap gap-2">
            {REGRA_ORDINAIS.map((opt) => (
              <label key={opt} className="flex items-center gap-1.5 text-sm text-ink">
                <input
                  type="checkbox"
                  name="regra"
                  value={opt}
                  defaultChecked={set.has(opt)}
                />
                {opt}
              </label>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1 text-xs text-ink-muted">Dia</p>
          <div className="flex flex-wrap gap-2">
            {REGRA_DIAS.map((opt) => (
              <label key={opt} className="flex items-center gap-1.5 text-sm text-ink">
                <input
                  type="checkbox"
                  name="regra"
                  value={opt}
                  defaultChecked={set.has(opt)}
                />
                {opt}
              </label>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1 text-xs text-ink-muted">Extra</p>
          <div className="flex flex-wrap gap-2">
            {REGRA_EXTRA.map((opt) => (
              <label key={opt} className="flex items-center gap-1.5 text-sm text-ink">
                <input
                  type="checkbox"
                  name="regra"
                  value={opt}
                  defaultChecked={set.has(opt)}
                />
                {opt}
              </label>
            ))}
          </div>
        </div>
      </div>
    </fieldset>
  );
}

export function HorarioInput({
  name = "horario",
  defaultValue = "",
  required = false,
  disabled = false,
}: {
  name?: string;
  defaultValue?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const normalized = /^\d{2}:\d{2}/.test(defaultValue)
    ? defaultValue.slice(0, 5)
    : "";
  return (
    <label className={labelClass}>
      Horário
      <input
        name={name}
        type="time"
        required={required}
        defaultValue={normalized}
        disabled={disabled}
        className={fieldClass}
      />
    </label>
  );
}

export function LocalInput({
  name = "local",
  defaultValue = "",
  suggestions = [],
  listId = "locais-sugeridos",
  disabled = false,
}: {
  name?: string;
  defaultValue?: string;
  suggestions?: string[];
  listId?: string;
  disabled?: boolean;
}) {
  return (
    <label className={labelClass}>
      Local
      <input
        name={name}
        list={listId}
        defaultValue={defaultValue}
        disabled={disabled}
        className={fieldClass}
        autoComplete="off"
      />
      <datalist id={listId}>
        {suggestions.map((nome) => (
          <option key={nome} value={nome} />
        ))}
      </datalist>
    </label>
  );
}

export function CelebranteSelect({
  name = "celebrante",
  defaultValue = "",
  options,
  disabled = false,
}: {
  name?: string;
  defaultValue?: string;
  options: string[];
  disabled?: boolean;
}) {
  const list = [...options];
  if (defaultValue && !list.includes(defaultValue)) {
    list.unshift(defaultValue);
  }
  return (
    <label className={labelClass}>
      Celebrante
      <select
        name={name}
        className={fieldClass}
        defaultValue={defaultValue}
        disabled={disabled}
      >
        <option value="">—</option>
        {list.map((nome) => (
          <option key={nome} value={nome}>
            {nome}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ComunidadeSelect({
  name = "comunidade_id",
  defaultValue = "",
  comunidades,
  emptyLabel = "—",
  disabled = false,
}: {
  name?: string;
  defaultValue?: string;
  comunidades: { id: string; nome: string }[];
  emptyLabel?: string;
  disabled?: boolean;
}) {
  return (
    <label className={labelClass}>
      Comunidade
      <select
        name={name}
        className={fieldClass}
        defaultValue={defaultValue}
        disabled={disabled}
      >
        <option value="">{emptyLabel}</option>
        {comunidades.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nome}
          </option>
        ))}
      </select>
    </label>
  );
}
