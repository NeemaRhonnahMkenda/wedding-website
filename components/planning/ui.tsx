"use client";

import { useEffect, useState, type ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative bg-white rounded-2xl border border-[#E5D3B3]/70 shadow-sm ${className}`}>{children}</div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, size = "sm", ariaLabel }: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  size?: "sm" | "md";
  ariaLabel?: string;
}) {
  const pad = size === "md" ? "px-4 py-2 text-sm" : "px-3 py-1 text-xs";
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex flex-wrap rounded-full border border-[#E5D3B3] bg-[#FDFBF7] p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`${pad} rounded-full font-semibold transition ${
            value === o.value ? "bg-[#3A3F44] text-[#FDFBF7] shadow-sm" : "text-[#3A3F44]/60 hover:text-[#3A3F44]"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Click once to arm, again to confirm. Replaces window.confirm. */
export function ConfirmButton({ onConfirm, children = "Delete", className = "" }: {
  onConfirm: () => void;
  children?: ReactNode;
  className?: string;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      onClick={() => (armed ? onConfirm() : setArmed(true))}
      className={`text-xs font-medium px-2.5 py-1 rounded-md transition ${
        armed ? "bg-[#B5657A] text-white" : "text-[#B5657A] bg-[#B5657A]/10 hover:bg-[#B5657A]/20"
      } ${className}`}
    >
      {armed ? "Sure?" : children}
    </button>
  );
}

export function Btn({ children, onClick, variant = "primary", className = "", type = "button", disabled }: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "soft";
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  const styles = {
    primary: "bg-[#3A3F44] hover:bg-[#2A2E33] text-[#FDFBF7] border border-[#E5D3B3] shadow-sm px-5 py-2.5 text-sm",
    ghost: "text-[#3A3F44] hover:bg-[#E5D3B3]/30 px-5 py-2.5 text-sm",
    soft: "text-[#3A3F44] bg-[#A8B39B]/15 hover:bg-[#A8B39B]/30 border border-[#A8B39B]/40 px-3 py-1.5 text-xs",
  }[variant];
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`rounded-full font-semibold transition disabled:opacity-50 whitespace-nowrap ${styles} ${className}`}>
      {children}
    </button>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "sage" | "lilac" | "rose" | "gold" | "ink" }) {
  const tones = {
    neutral: "bg-[#FDFBF7] text-[#3A3F44]/60 border-[#E5D3B3]",
    sage: "bg-[#A8B39B]/20 text-[#3A3F44] border-[#A8B39B]/40",
    lilac: "bg-[#C9B6E4]/20 text-[#3A3F44] border-[#C9B6E4]/40",
    rose: "bg-[#B5657A]/10 text-[#B5657A] border-[#B5657A]/30",
    gold: "bg-[#E5D3B3]/60 text-[#3A3F44] border-transparent",
    ink: "bg-[#3A3F44]/10 text-[#3A3F44]/70 border-[#3A3F44]/20",
  }[tone];
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border whitespace-nowrap ${tones}`}>
      {children}
    </span>
  );
}

export const paymentTone = (s: string) =>
  s === "Paid in Full" ? "sage" : s === "Deposit Paid" ? "lilac" : "rose";
export const vendorTone = (s: string) =>
  s === "Booked" ? "sage" : s === "Shortlisted" ? "gold" : s === "Contacted" ? "lilac" : s === "Declined" ? "ink" : "neutral";

export function ProgressBar({ value, color = "#A8B39B", className = "h-2" }: { value: number; color?: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={`w-full rounded-full bg-[#FDFBF7] border border-[#E5D3B3]/70 overflow-hidden ${className}`} aria-hidden>
      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Modal({ title, eyebrow, onClose, children }: {
  title: string;
  eyebrow?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#3A3F44]/60 backdrop-blur-sm sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="paper-texture border border-[#E5D3B3] rounded-t-3xl sm:rounded-3xl w-full max-w-2xl shadow-2xl max-h-[94vh] overflow-y-auto fade-up">
        <div className="relative p-5 sm:p-8">
          <button type="button" onClick={onClose} aria-label="Close" className="absolute top-4 right-4 w-9 h-9 rounded-full text-xl text-[#3A3F44]/50 hover:text-[#3A3F44] hover:bg-[#E5D3B3]/30">
            ×
          </button>
          <div className="text-center mb-6">
            {eyebrow && <p className="font-script text-2xl text-[#A8B39B]">{eyebrow}</p>}
            <h2 className="font-display text-2xl sm:text-3xl text-[#3A3F44]">{title}</h2>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function FormActions({ saving, onCancel, label = "Save" }: { saving: boolean; onCancel: () => void; label?: string }) {
  return (
    <div className="flex justify-end gap-2 pt-5 mt-2 border-t border-[#E5D3B3] sticky bottom-0 bg-[#FDFBF7]/95 backdrop-blur -mx-1 px-1 pb-1">
      <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>
      <Btn type="submit" disabled={saving}>{saving ? "Saving..." : label}</Btn>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="text-center py-12 px-4">
      <p className="font-display text-xl text-[#3A3F44]">{title}</p>
      {children && <p className="font-serif-soft italic text-[#3A3F44]/55 mt-1">{children}</p>}
    </div>
  );
}

/** Ensures the current value stays selectable even if it is not in the standard list (older rows). */
export const withCurrent = (options: readonly string[], current?: string | null) =>
  current && !options.includes(current) ? [...options, current] : [...options];
