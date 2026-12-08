import { isSupportedCurrency, num, rowCurrency, toView } from "./money";
import type { Expense, GuestCounts, HeadcountSettings, MoneySettings, Task, Vendor, VendorService } from "./types";

/** Planning headcount: Must Invite guests only (plus their plus ones if switched on). */
export const planningHeadcount = (counts: GuestCounts, s: HeadcountSettings) =>
  counts.must + (s.includePlusOnes ? counts.mustPlusOnes : 0);

/* ---------- Expenses ---------- */

export const expenseGuests = (e: Expense, headcount: number) =>
  e.guest_count_override != null && num(e.guest_count_override) > 0 ? num(e.guest_count_override) : headcount;

/** Estimated cost in the item's own currency. Per-guest items follow the headcount live. */
export const expenseEstimate = (e: Expense, headcount: number) =>
  e.pricing_type === "per_guest" ? num(e.unit_price) * expenseGuests(e, headcount) : num(e.estimated_cost);

/** What we expect to pay: the invoice/actual if known, otherwise the estimate. */
export const expenseCommitted = (e: Expense, headcount: number) =>
  num(e.actual_cost) > 0 ? num(e.actual_cost) : expenseEstimate(e, headcount);

export const expenseBalance = (e: Expense, headcount: number) =>
  Math.max(0, expenseCommitted(e, headcount) - num(e.paid_amount));

export const isLegacyCurrency = (row: { currency: string }) => !isSupportedCurrency(rowCurrency(row.currency));

export function budgetTotals(expenses: Expense[], headcount: number, money: MoneySettings) {
  let estimated = 0, committed = 0, paid = 0, balance = 0;
  const byCategory = new Map<string, number>();
  for (const e of expenses) {
    if (isLegacyCurrency(e)) continue;
    const v = (n: number) => toView(n, e.currency, money);
    estimated += v(expenseEstimate(e, headcount));
    const c = v(expenseCommitted(e, headcount));
    committed += c;
    paid += v(num(e.paid_amount));
    balance += v(expenseBalance(e, headcount));
    byCategory.set(e.category || "Other", (byCategory.get(e.category || "Other") ?? 0) + c);
  }
  return {
    estimated,
    committed,
    paid,
    balance,
    categories: [...byCategory.entries()].sort((a, b) => b[1] - a[1]),
  };
}

/** Unpaid items with a due date, soonest first. */
export function upcomingPayments(expenses: Expense[], headcount: number, limit = 5) {
  return expenses
    .filter((e) => e.due_date && expenseBalance(e, headcount) > 0 && !isLegacyCurrency(e))
    .sort((a, b) => (a.due_date! < b.due_date! ? -1 : 1))
    .slice(0, limit);
}

/* ---------- Vendors ---------- */

/** Best known price for a service: the final price if set, otherwise the quote. */
export const servicePrice = (s: VendorService) => (num(s.final_price) > 0 ? num(s.final_price) : num(s.quoted_price));

/** Service total in the vendor's currency for the given headcount. */
export const serviceTotal = (s: VendorService, headcount: number) =>
  s.pricing_type === "per_guest" ? servicePrice(s) * headcount : servicePrice(s);

export const servicesTotal = (services: VendorService[], headcount: number) =>
  services.reduce((n, s) => n + serviceTotal(s, headcount), 0);

/** Whole package total across every service the vendor provides. */
export const vendorTotal = (v: Vendor, headcount: number) => servicesTotal(v.services, headcount);

export const vendorHasPrice = (v: Vendor) => v.services.some((s) => servicePrice(s) > 0);

export const vendorCategories = (v: Vendor) => [...new Set(v.services.map((s) => s.category || "Other"))];

export const overCapacity = (v: Vendor, headcount: number) =>
  v.capacity != null && num(v.capacity) > 0 && headcount > num(v.capacity);

/** Is this service already a budget line? Matched by vendor and category. */
export const serviceInBudget = (v: Vendor, s: VendorService, expenses: Expense[]) =>
  expenses.some((e) => e.vendor_id === v.id && (e.category || "Other") === (s.category || "Other"));

/* ---------- Tasks ---------- */

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const isOverdue = (t: Task) => !!t.due_date && t.status !== "Completed" && t.due_date < todayISO();

export function daysUntil(date: string) {
  const ms = new Date(`${date}T00:00:00`).getTime() - new Date(`${todayISO()}T00:00:00`).getTime();
  return Math.round(ms / 86_400_000);
}

export function relativeDue(date: string) {
  const d = daysUntil(date);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return d > 0 ? `in ${d} days` : `${-d} days ago`;
}
