import { useId, useRef, useState, type ReactNode } from "react";

/**
 * Inspector inputs. Each focus starts one undo step: every edit typed or nudged while the field
 * keeps focus merges into it (the coalesce key carries a per-focus token).
 */
function useCoalesceKey(name: string) {
  const token = useRef(0);
  return {
    onFocus: () => {
      token.current += 1;
    },
    key: () => `${name}#${token.current}`,
  };
}

const fieldFrame =
  "flex h-8 items-center gap-2 rounded-control border border-rule bg-raised px-2 focus-within:border-accent";
const fieldLabel = "w-11 shrink-0 text-label text-ink-soft";
/** For a field with a longer name, such as "Brightness", on its own row. */
const wideLabel = "w-24 shrink-0 text-label text-ink-soft";

export function NumberField({
  label,
  value,
  onCommit,
  min,
  max,
  step = 1,
  suffix,
  wide = false,
}: {
  label: string;
  value: number;
  onCommit: (value: number, coalesceKey: string) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  wide?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const coalesce = useCoalesceKey(label);
  const id = useId();
  return (
    <div className={fieldFrame}>
      <label htmlFor={id} className={wide ? wideLabel : fieldLabel}>
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        value={draft ?? String(Number(value.toFixed(3)))}
        min={min}
        max={max}
        step={step}
        onFocus={coalesce.onFocus}
        onChange={(event) => {
          setDraft(event.target.value);
          const parsed = Number(event.target.value);
          if (event.target.value.trim() === "" || !Number.isFinite(parsed)) return;
          const clamped = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, parsed));
          onCommit(clamped, coalesce.key());
        }}
        onBlur={() => setDraft(null)}
        className="min-w-0 flex-1 bg-transparent text-right font-mono text-body outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      {suffix && <span className="text-label text-ink-soft">{suffix}</span>}
    </div>
  );
}

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

/** Hex colour: type it, or pick it with the system colour picker. */
export function ColorField({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: string;
  onCommit: (value: string, coalesceKey: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const coalesce = useCoalesceKey(label);
  const id = useId();
  const invalid = draft !== null && !HEX.test(draft);
  return (
    <div className={`${fieldFrame} ${invalid ? "border-error focus-within:border-error" : ""}`}>
      <label htmlFor={id} className={fieldLabel}>
        {label}
      </label>
      <input
        type="color"
        aria-label={`${label} colour picker`}
        value={value.slice(0, 7)}
        onFocus={coalesce.onFocus}
        onChange={(event) => onCommit(event.target.value, coalesce.key())}
        className="size-5 shrink-0 cursor-pointer rounded-control border border-rule bg-transparent p-0 [&::-webkit-color-swatch]:rounded-[2px] [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
      />
      <input
        id={id}
        value={draft ?? value.toUpperCase()}
        spellCheck={false}
        aria-invalid={invalid}
        onFocus={coalesce.onFocus}
        onChange={(event) => {
          setDraft(event.target.value);
          if (HEX.test(event.target.value))
            onCommit(event.target.value.toLowerCase(), coalesce.key());
        }}
        onBlur={() => setDraft(null)}
        className="min-w-0 flex-1 bg-transparent text-right font-mono text-body uppercase outline-none"
      />
    </div>
  );
}

export function TextField({
  label,
  value,
  onCommit,
  required = false,
}: {
  label: string;
  value: string;
  onCommit: (value: string, coalesceKey: string) => void;
  required?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const coalesce = useCoalesceKey(label);
  const id = useId();
  return (
    <div className={fieldFrame}>
      <label htmlFor={id} className={fieldLabel}>
        {label}
      </label>
      <input
        id={id}
        value={draft ?? value}
        required={required}
        onFocus={coalesce.onFocus}
        onChange={(event) => {
          setDraft(event.target.value);
          if (required && event.target.value.trim() === "") return;
          onCommit(event.target.value, coalesce.key());
        }}
        onBlur={() => setDraft(null)}
        className="min-w-0 flex-1 bg-transparent text-body outline-none"
      />
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  children,
  wide = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const id = useId();
  return (
    <div className={fieldFrame}>
      <label htmlFor={id} className={wide ? wideLabel : fieldLabel}>
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-right text-body outline-none"
      >
        {children}
      </select>
    </div>
  );
}

/** Multi-line text, e.g. a text layer's content. Enter adds a line; each focus is one undo step. */
export function TextAreaField({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: string;
  onCommit: (value: string, coalesceKey: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const coalesce = useCoalesceKey(label);
  const id = useId();
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-label text-ink-soft">
        {label}
      </label>
      <textarea
        id={id}
        rows={Math.min(6, Math.max(2, (draft ?? value).split("\n").length))}
        value={draft ?? value}
        onFocus={coalesce.onFocus}
        onChange={(event) => {
          setDraft(event.target.value);
          onCommit(event.target.value, coalesce.key());
        }}
        onBlur={() => setDraft(null)}
        className="resize-y rounded-control border border-rule bg-raised px-2 py-1.5 text-body outline-none focus:border-accent"
      />
    </div>
  );
}

/** A row of mutually exclusive choices, drawn like the editor's other segmented controls. */
export function SegmentedField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | undefined;
  options: { id: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="relative flex h-8 items-center gap-2">
      <legend className="sr-only">{label}</legend>
      <span className="w-11 shrink-0 text-label text-ink-soft" aria-hidden>
        {label}
      </span>
      <div className="flex flex-1 overflow-hidden rounded-control border border-rule">
        {options.map((option, index) => (
          <label
            key={option.id}
            title={option.label}
            className={`relative flex h-[30px] flex-1 cursor-pointer items-center justify-center text-label font-semibold text-ink hover:bg-row-hover has-checked:bg-ink has-checked:text-surface has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent ${
              index > 0 ? "border-l border-rule" : ""
            }`}
          >
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={value === option.id}
              onChange={() => onChange(option.id)}
              className="sr-only"
              aria-label={option.label}
            />
            {option.icon ?? option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A row of independent on/off choices (italic, underline…), drawn like a segmented control. */
export function ToggleGroupField<T extends string>({
  label,
  options,
  isOn,
  onToggle,
}: {
  label: string;
  options: { id: T; label: string; icon: ReactNode }[];
  isOn: (id: T) => boolean;
  onToggle: (id: T, on: boolean) => void;
}) {
  return (
    <fieldset className="relative flex h-8 items-center gap-2">
      <legend className="sr-only">{label}</legend>
      <span className="w-11 shrink-0 text-label text-ink-soft" aria-hidden>
        {label}
      </span>
      <div className="flex flex-1 overflow-hidden rounded-control border border-rule">
        {options.map((option, index) => (
          <label
            key={option.id}
            title={option.label}
            className={`relative flex h-[30px] flex-1 cursor-pointer items-center justify-center text-label font-semibold text-ink hover:bg-row-hover has-checked:bg-ink has-checked:text-surface has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent ${
              index > 0 ? "border-l border-rule" : ""
            }`}
          >
            <input
              type="checkbox"
              checked={isOn(option.id)}
              onChange={(event) => onToggle(option.id, event.target.checked)}
              className="sr-only"
              aria-label={option.label}
            />
            {option.icon}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
