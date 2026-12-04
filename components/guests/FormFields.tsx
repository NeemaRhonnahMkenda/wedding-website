"use client";

import type { ChangeEvent, InputHTMLAttributes, ReactNode } from "react";
import { Heart } from "./theme";

const fieldClass =
  "w-full bg-[#FDFBF7] border border-[#E5D3B3] rounded-lg p-2.5 text-[#3A3F44] placeholder-[#3A3F44]/35 focus:outline-none focus:border-[#A8B39B] focus:ring-2 focus:ring-[#E5D3B3]/50 transition";

function Label({ children, required, htmlFor }: { children: ReactNode; required?: boolean; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider">
      {children} {required && <span className="text-[#B5657A]">*</span>}
    </label>
  );
}

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  label: string;
  name: string;
  value: string | number | null | undefined;
  onChange: (name: string, value: string) => void;
};

export function TextField({ label, name, value, onChange, required, ...rest }: TextFieldProps) {
  return (
    <div className="space-y-1">
      <Label required={required} htmlFor={name}>{label}</Label>
      <input
        id={name}
        name={name}
        value={value ?? ""}
        required={required}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(name, e.target.value)}
        className={fieldClass}
        {...rest}
      />
    </div>
  );
}

export function TextArea({ label, name, value, onChange, rows = 2, placeholder }: {
  label: string;
  name: string;
  value: string | null | undefined;
  onChange: (name: string, value: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={name}>{label}</Label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(name, e.target.value)}
        className={`${fieldClass} resize-none`}
      />
    </div>
  );
}

export function SelectField<T extends string>({ label, name, value, options, onChange }: {
  label: string;
  name: string;
  value: T;
  options: readonly T[] | { value: T; label: string }[];
  onChange: (name: string, value: T) => void;
}) {
  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  return (
    <div className="space-y-1">
      <Label htmlFor={name}>{label}</Label>
      <select id={name} name={name} value={value} onChange={(e) => onChange(name, e.target.value as T)} className={fieldClass}>
        {opts.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

export function CheckboxField({ label, name, checked, onChange }: {
  label: string;
  name: string;
  checked: boolean;
  onChange: (name: string, checked: boolean) => void;
}) {
  return (
    <label
      htmlFor={name}
      className="flex items-center gap-3 bg-[#FDFBF7] border border-[#E5D3B3] p-3 rounded-lg cursor-pointer hover:border-[#A8B39B] transition"
    >
      <input
        type="checkbox"
        id={name}
        name={name}
        checked={!!checked}
        onChange={(e) => onChange(name, e.target.checked)}
        className="w-5 h-5 accent-[#A8B39B]"
      />
      <span className="text-sm font-medium text-[#3A3F44]">{label}</span>
    </label>
  );
}

/** 1 to 5 hearts. Replaces the bare number inputs for grading. */
export function HeartRating({ label, hint, name, value, onChange }: {
  label: string;
  hint?: string;
  name: string;
  value: number;
  onChange: (name: string, value: number) => void;
}) {
  return (
    <div className="space-y-1.5 bg-white rounded-xl border border-[#E5D3B3]/60 p-3">
      <div className="flex items-baseline justify-between">
        <span className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider">{label}</span>
        <span className="font-display text-sm text-[#3A3F44]">{value}/5</span>
      </div>
      <div className="flex gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${label} ${n} of 5`}
            onClick={() => onChange(name, n)}
            className="p-0.5 rounded hover:scale-110 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5D3B3]"
          >
            <Heart filled={n <= value} className="w-5 h-5" />
          </button>
        ))}
      </div>
      {hint && <p className="text-[11px] text-[#3A3F44]/45 font-serif-soft italic">{hint}</p>}
    </div>
  );
}
