"use client";

import { useMemo, useState } from "react";
import { CATEGORIES, PAYMENT_STATUSES } from "@/lib/planning/constants";
import {
  expenseBalance, expenseCommitted, expenseEstimate, expenseGuests, isLegacyCurrency, relativeDue, todayISO,
} from "@/lib/planning/estimates";
import { formatMoney, num, rowCurrency, toView } from "@/lib/planning/money";
import type { Expense, PlanningContext } from "@/lib/planning/types";
import { Btn, Card, ConfirmButton, EmptyState, Pill, ProgressBar, paymentTone } from "./ui";

/** Budget lines grouped by category, with per-guest items priced live from the headcount. */
export function ExpenseTracker({ expenses, ctx, onAdd, onEdit, onDelete, onMarkPaid }: {
  expenses: Expense[];
  ctx: PlanningContext;
  onAdd: (category?: string) => void;
  onEdit: (e: Expense) => void;
  onDelete: (e: Expense) => void;
  onMarkPaid: (e: Expense) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [category, setCategory] = useState("All");

  const categories = useMemo(
    () => [...new Set([...CATEGORIES, ...expenses.map((e) => e.category || "Other")])].filter((c) => expenses.some((e) => (e.category || "Other") === c)),
    [expenses]
  );

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = expenses.filter(
      (e) =>
        (status === "All" || e.payment_status === status) &&
        (category === "All" || (e.category || "Other") === category) &&
        (!q || [e.item_name, e.category, e.notes].some((v) => v?.toLowerCase().includes(q)))
    );
    const map = new Map<string, Expense[]>();
    for (const e of list) {
      const c = e.category || "Other";
      if (!map.has(c)) map.set(c, []);
      map.get(c)!.push(e);
    }
    const order = (c: string) => (CATEGORIES.indexOf(c) === -1 ? 999 : CATEGORIES.indexOf(c));
    return [...map.entries()].sort(([a], [b]) => order(a) - order(b));
  }, [expenses, query, status, category]);

  const selectClass = "bg-[#FDFBF7] border border-[#E5D3B3] rounded-full px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#E5D3B3]";

  return (
    <div className="space-y-5">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1">
            <h2 className="font-display text-2xl font-semibold">Expense tracker</h2>
            <p className="text-xs text-[#3A3F44]/60">Per-guest items recalculate whenever the headcount changes.</p>
          </div>
          <Btn onClick={() => onAdd()}>+ Add expense</Btn>
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search items..."
            className="flex-1 min-w-[10rem] bg-[#FDFBF7] border border-[#E5D3B3] rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5D3B3]"
          />
          <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className={selectClass}>
            <option value="All">All categories</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select aria-label="Payment status" value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
            <option value="All">All statuses</option>
            {PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </Card>

      {expenses.length === 0 && (
        <Card><EmptyState title="No expenses yet">Start with the venue and catering; they shape everything else.</EmptyState></Card>
      )}
      {expenses.length > 0 && groups.length === 0 && (
        <Card><EmptyState title="Nothing matches these filters" /></Card>
      )}

      {groups.map(([cat, list]) => {
        const subtotal = list.reduce((n, e) => n + (isLegacyCurrency(e) ? 0 : toView(expenseCommitted(e, ctx.headcount), e.currency, ctx.money)), 0);
        return (
          <Card key={cat} className="overflow-hidden">
            <header className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-[#FDFBF7] border-b border-[#E5D3B3]/60">
              <h3 className="font-display text-lg font-semibold">{cat}</h3>
              <div className="flex items-center gap-3">
                <span className="text-sm font-display">{formatMoney(subtotal, ctx.money.view)}</span>
                <button onClick={() => onAdd(cat)} className="text-xs text-[#A8B39B] hover:text-[#3A3F44] font-semibold">+ Add</button>
              </div>
            </header>

            {/* Desktop table */}
            <table className="hidden md:table w-full text-xs table-fixed">
              <thead className="text-[#3A3F44]/60">
                <tr className="border-b border-[#E5D3B3]/40">
                  <th className="w-[22%] text-left py-2.5 px-5 font-medium">Item</th>
                  <th className="w-[16%] text-left py-2.5 px-3 font-medium">Pricing</th>
                  <th className="w-[10%] text-right py-2.5 px-3 font-medium">Estimate</th>
                  <th className="w-[10%] text-right py-2.5 px-3 font-medium">Actual</th>
                  <th className="w-[10%] text-right py-2.5 px-3 font-medium">Paid</th>
                  <th className="w-[10%] text-right py-2.5 px-3 font-medium">Balance</th>
                  <th className="w-[10%] text-center py-2.5 px-3 font-medium">Status</th>
                  <th className="w-[12%] py-2.5 px-5" />
                </tr>
              </thead>
              <tbody>
                {list.map((e) => <ExpenseRow key={e.id} e={e} ctx={ctx} onEdit={onEdit} onDelete={onDelete} onMarkPaid={onMarkPaid} />)}
              </tbody>
            </table>

            {/* Mobile cards */}
            <ul className="md:hidden divide-y divide-[#E5D3B3]/40">
              {list.map((e) => <ExpenseCard key={e.id} e={e} ctx={ctx} onEdit={onEdit} onDelete={onDelete} onMarkPaid={onMarkPaid} />)}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}

type RowProps = {
  e: Expense;
  ctx: PlanningContext;
  onEdit: (e: Expense) => void;
  onDelete: (e: Expense) => void;
  onMarkPaid: (e: Expense) => void;
};

function rowFigures(e: Expense, ctx: PlanningContext) {
  const cur = rowCurrency(e.currency);
  const committed = expenseCommitted(e, ctx.headcount);
  return {
    cur,
    legacy: isLegacyCurrency(e),
    estimate: expenseEstimate(e, ctx.headcount),
    committed,
    balance: expenseBalance(e, ctx.headcount),
    paidPct: committed > 0 ? (num(e.paid_amount) / committed) * 100 : 0,
    guests: expenseGuests(e, ctx.headcount),
    overdue: !!e.due_date && e.due_date < todayISO() && expenseBalance(e, ctx.headcount) > 0,
    m: (n: number) => formatMoney(n, cur),
  };
}

function PricingText({ e, ctx }: { e: Expense; ctx: PlanningContext }) {
  const r = rowFigures(e, ctx);
  if (e.pricing_type !== "per_guest") return <span className="text-[#3A3F44]/50">Fixed price</span>;
  return (
    <span>
      {r.m(num(e.unit_price))} <span className="text-[#3A3F44]/50">×</span> {r.guests}
      <span className="text-[#3A3F44]/50"> guests</span>
      {e.guest_count_override ? <span className="ml-1 text-[10px] text-[#B8975A]">(set)</span> : null}
    </span>
  );
}

function ExpenseRow({ e, ctx, onEdit, onDelete, onMarkPaid }: RowProps) {
  const r = rowFigures(e, ctx);
  return (
    <tr className="border-b border-[#E5D3B3]/30 last:border-0 hover:bg-[#E5D3B3]/10 align-top">
      <td className="py-3 px-5">
        <button onClick={() => onEdit(e)} className="font-semibold text-sm text-left hover:text-[#B8975A]">{e.item_name || "Untitled"}</button>
        {r.legacy && <span className="ml-2"><Pill tone="rose">{r.cur}: update</Pill></span>}
        {e.due_date && (
          <p className={`text-[10px] mt-0.5 ${r.overdue ? "text-[#B5657A] font-semibold" : "text-[#3A3F44]/45"}`}>
            Due {e.due_date} ({relativeDue(e.due_date)})
          </p>
        )}
      </td>
      <td className="py-3 px-3"><PricingText e={e} ctx={ctx} /></td>
      <td className="py-3 px-3 text-right whitespace-nowrap text-[#3A3F44]/70">{r.m(r.estimate)}</td>
      <td className="py-3 px-3 text-right whitespace-nowrap">{num(e.actual_cost) > 0 ? r.m(num(e.actual_cost)) : <span className="text-[#3A3F44]/30">-</span>}</td>
      <td className="py-3 px-3 text-right whitespace-nowrap text-[#8E9B80] font-semibold">
        {r.m(num(e.paid_amount))}
        <ProgressBar value={r.paidPct} className="h-1 mt-1" />
      </td>
      <td className="py-3 px-3 text-right whitespace-nowrap font-semibold text-[#B5657A]">{r.m(r.balance)}</td>
      <td className="py-3 px-3 text-center"><Pill tone={paymentTone(e.payment_status)}>{e.payment_status}</Pill></td>
      <td className="py-3 px-5 text-right"><div className="flex flex-wrap justify-end gap-1.5">
        {r.balance > 0 && !r.legacy && <button onClick={() => onMarkPaid(e)} title="Mark paid" className="text-xs font-medium px-2.5 py-1 rounded-md text-[#3A3F44] bg-[#A8B39B]/15 hover:bg-[#A8B39B]/30">Mark paid</button>}
        <button onClick={() => onEdit(e)} className="text-xs font-medium px-2.5 py-1 rounded-md text-[#A8B39B] bg-[#A8B39B]/10 hover:text-[#3A3F44]">Edit</button>
        <ConfirmButton onConfirm={() => onDelete(e)} />
      </div></td>
    </tr>
  );
}

function ExpenseCard({ e, ctx, onEdit, onDelete, onMarkPaid }: RowProps) {
  const r = rowFigures(e, ctx);
  return (
    <li className="p-4 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <button onClick={() => onEdit(e)} className="font-semibold text-left">{e.item_name || "Untitled"}</button>
          <p className="text-xs mt-0.5"><PricingText e={e} ctx={ctx} /></p>
        </div>
        <Pill tone={paymentTone(e.payment_status)}>{e.payment_status}</Pill>
      </div>
      {r.legacy && <Pill tone="rose">{r.cur}: edit to update</Pill>}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div><p className="text-[#3A3F44]/50">Total</p><p className="font-semibold">{r.m(r.committed)}</p></div>
        <div><p className="text-[#3A3F44]/50">Paid</p><p className="font-semibold text-[#8E9B80]">{r.m(num(e.paid_amount))}</p></div>
        <div><p className="text-[#3A3F44]/50">Balance</p><p className="font-semibold text-[#B5657A]">{r.m(r.balance)}</p></div>
      </div>
      <ProgressBar value={r.paidPct} className="h-1.5" />
      {e.due_date && (
        <p className={`text-[11px] ${r.overdue ? "text-[#B5657A] font-semibold" : "text-[#3A3F44]/50"}`}>Due {e.due_date} ({relativeDue(e.due_date)})</p>
      )}
      <div className="flex gap-1.5 justify-end">
        {r.balance > 0 && !r.legacy && <button onClick={() => onMarkPaid(e)} className="text-xs font-medium px-2.5 py-1 rounded-md bg-[#A8B39B]/15">Mark paid</button>}
        <button onClick={() => onEdit(e)} className="text-xs font-medium px-2.5 py-1 rounded-md text-[#A8B39B] bg-[#A8B39B]/10">Edit</button>
        <ConfirmButton onConfirm={() => onDelete(e)} />
      </div>
    </li>
  );
}
