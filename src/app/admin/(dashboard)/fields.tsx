import {
  GRADE_TIPOS,
  HORARIOS_COMUNS,
  PAPEIS_DIRETORIO,
  REGRA_DIAS,
  REGRA_EXTRA,
  REGRA_FAIXAS,
  REGRA_ORDINAIS,
  TITULOS_EVENTO,
  TITULOS_GRADE,
  sortAlpha,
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
  const options = sortAlpha(
    defaultValue &&
      !(PAPEIS_DIRETORIO as readonly string[]).includes(defaultValue)
      ? [...PAPEIS_DIRETORIO, defaultValue]
      : [...PAPEIS_DIRETORIO],
  );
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
  return (
    <label className={labelClass}>
      {label}
      <input
        name={name}
        type="tel"
        inputMode="numeric"
        placeholder="(98) 90000-0000"
        defaultValue={defaultValue}
        disabled={disabled}
        className={fieldClass}
      />
    </label>
  );
}

export function GradeTipoSelect({
  name = "tipo",
  defaultValue = "missa",
  disabled = false,
}: {
  name?: string;
  defaultValue?: string;
  disabled?: boolean;
}) {
  return (
    <label className={labelClass}>
      Tipo
      <select
        name={name}
        className={fieldClass}
        defaultValue={defaultValue}
        disabled={disabled}
      >
        {GRADE_TIPOS.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function TituloInput({
  name = "titulo",
  defaultValue = "",
  suggestions,
  listId,
  required = false,
  disabled = false,
}: {
  name?: string;
  defaultValue?: string;
  suggestions: readonly string[];
  listId: string;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className={labelClass}>
      Título
      <input
        name={name}
        required={required}
        list={listId}
        defaultValue={defaultValue}
        disabled={disabled}
        className={fieldClass}
        autoComplete="off"
      />
      <datalist id={listId}>
        {suggestions.map((titulo) => (
          <option key={titulo} value={titulo} />
        ))}
      </datalist>
    </label>
  );
}

export function TituloGradeInput(props: {
  defaultValue?: string;
  listId: string;
  disabled?: boolean;
}) {
  return (
    <TituloInput
      suggestions={TITULOS_GRADE}
      required
      listId={props.listId}
      defaultValue={props.defaultValue}
      disabled={props.disabled}
    />
  );
}

export function TituloEventoInput(props: {
  defaultValue?: string;
  listId: string;
  disabled?: boolean;
}) {
  return (
    <TituloInput
      suggestions={TITULOS_EVENTO}
      required
      listId={props.listId}
      defaultValue={props.defaultValue}
      disabled={props.disabled}
    />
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
      <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="mb-1 text-xs text-ink-muted">Ordem</p>
          <div className="flex flex-wrap gap-2">
            {REGRA_ORDINAIS.map((opt) => (
              <label
                key={opt}
                className="flex items-center gap-1.5 text-sm text-ink"
              >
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
          <p className="mb-1 text-xs text-ink-muted">Faixa</p>
          <div className="flex flex-wrap gap-2">
            {REGRA_FAIXAS.map((opt) => (
              <label
                key={opt}
                className="flex items-center gap-1.5 text-sm text-ink"
              >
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
              <label
                key={opt}
                className="flex items-center gap-1.5 text-sm text-ink"
              >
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
              <label
                key={opt}
                className="flex items-center gap-1.5 text-sm text-ink"
              >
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

function normalizeTime(value: string): string {
  return /^\d{2}:\d{2}/.test(value) ? value.slice(0, 5) : "";
}

export function HorarioInput({
  name = "horario",
  label = "Horário",
  defaultValue = "",
  required = false,
  disabled = false,
}: {
  name?: string;
  label?: string;
  defaultValue?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const normalized = normalizeTime(defaultValue);
  const listId = `${name}-comuns`;
  return (
    <label className={labelClass}>
      {label}
      <input
        name={name}
        type="time"
        step={300}
        required={required}
        list={listId}
        defaultValue={normalized}
        disabled={disabled}
        className={fieldClass}
      />
      <datalist id={listId}>
        {HORARIOS_COMUNS.map((h) => (
          <option key={h} value={h} />
        ))}
      </datalist>
    </label>
  );
}

export function HorarioRangeInputs({
  inicioDefault = "",
  fimDefault = "",
  required = false,
  disabled = false,
}: {
  inicioDefault?: string;
  fimDefault?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <>
      <HorarioInput
        name="horario"
        label="Horário início"
        defaultValue={inicioDefault}
        required={required}
        disabled={disabled}
      />
      <HorarioInput
        name="horario_fim"
        label="Horário fim"
        defaultValue={fimDefault}
        disabled={disabled}
      />
    </>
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
        placeholder="Ex.: Igreja Matriz, Salão Paroquial…"
      />
      <datalist id={listId}>
        {sortAlpha(suggestions).map((nome) => (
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
  const list = sortAlpha(
    defaultValue && !options.includes(defaultValue)
      ? [...options, defaultValue]
      : [...options],
  );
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
  const ordered = [...comunidades].sort((a, b) =>
    a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }),
  );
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
        {ordered.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nome}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SegmentoSelect({
  name = "segmento_id",
  defaultValue = "",
  segmentos,
  disabled = false,
}: {
  name?: string;
  defaultValue?: string;
  segmentos: { id: string; nome: string }[];
  disabled?: boolean;
}) {
  const ordered = [...segmentos].sort((a, b) =>
    a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }),
  );
  return (
    <label className={labelClass}>
      Segmento
      <select
        name={name}
        className={fieldClass}
        defaultValue={defaultValue}
        disabled={disabled}
      >
        <option value="">—</option>
        {ordered.map((s) => (
          <option key={s.id} value={s.id}>
            {s.nome}
          </option>
        ))}
      </select>
    </label>
  );
}
