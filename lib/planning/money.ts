import { CURRENCY_LABEL } from "./constants";
import type { Currency, MoneySettings } from "./types";

export const isSupportedCurrency = (c: unknown): c is Currency => c === "KSH" || c === "TSH";

/** Read a currency from a row. Missing means KSH; anything else (e.g. old USD rows) is returned as-is. */
export const rowCurrency = (c: string | null | undefined) => (c || "KSH").toUpperCase();

/** Convert between KSH and TSH. `rate` is TSH per 1 KSH. Unsupported currencies return null. */
export function convert(amount: number, from: string, to: Currency, rate: number): number | null {
  const f = rowCurrency(from);
  if (!isSupportedCurrency(f)) return null;
  if (f === to) return amount;
  if (!rate || rate <= 0) return null;
  return f === "KSH" ? amount * rate : amount / rate;
}

/** Convert into the view currency, treating unsupported currencies as 0. */
export const toView = (amount: number, from: string, money: MoneySettings) =>
  convert(amount, from, money.view, money.rate) ?? 0;

export function formatMoney(amount: number, currency: string, opts: { compact?: boolean } = {}) {
  const label = CURRENCY_LABEL[currency as Currency] ?? currency;
  const n = Number.isFinite(amount) ? amount : 0;
  const text = opts.compact
    ? new Intl.NumberFormat("en-KE", { notation: "compact", maximumFractionDigits: 1 }).format(n)
    : new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(Math.round(n));
  return `${label} ${text}`;
}

export const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
