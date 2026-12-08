"use client";

import Link from "next/link";
import { CURRENCIES, CURRENCY_LABEL } from "@/lib/planning/constants";
import { relativeDue, budgetTotals, upcomingPayments, expenseBalance } from "@/lib/planning/estimates";
import { formatMoney, num, rowCurrency } from "@/lib/planning/money";
import type { Currency, Expense, GuestCounts, HeadcountSettings, MoneySettings } from "@/lib/planning/types";
import { Card, ProgressBar, Segmented } from "./ui";

/**
 * Top of the planning page: the headcount every per-guest price uses,
 * currency settings, budget totals, spend by category and payments due.
 */
export function PlanningOverview({
  expenses, guestCounts, headcount, headcountSettings, onHeadcountChange,
  money, onMoneyChange, budgetCap, onBudgetCapChange, legacyCount,
}: {
  expenses: Expense[];
  guestCounts: GuestCounts;
  headcount: number;
  headcountSettings: HeadcountSettings;
  onHeadcountChange: (s: HeadcountSettings) => void;
  money: MoneySettings;
  onMoneyChange: (m: MoneySettings) => void;
  budgetCap: number;
  onBudgetCapChange: (n: number) => void;
  legacyCount: number;
}) {
  const totals = budgetTotals(expenses, headcount, money);
  const upcoming = upcomingPayments(expenses, headcount);
  const fmt = (n: number) => formatMoney(n, money.view);
  const capPct = budgetCap > 0 ? (totals.committed / budgetCap) * 100 : 0;
  const paidPct = totals.committed > 0 ? (totals.paid / totals.committed) * 100 : 0;
  const other: Currency = money.view === "KSH" ? "TSH" : "KSH";

  return (
    <section className="space-y-4 mb-8">
      {legacyCount > 0 && (
        <p className="text-sm bg-[#E5D3B3]/40 border border-[#E5D3B3] rounded-xl px-4 py-3">
          <strong>{legacyCount}</strong> {legacyCount === 1 ? "record is" : "records are"} still in USD and left out of the totals.
          Edit {legacyCount === 1 ? "it" : "them"} and pick KSh or TSh.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Headcount: Must Invite only */}
        <Card className="p-5 lg:col-span-2 flex flex-col">
          <p className="font-script text-2xl text-[#B8975A] leading-none">planning for</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-display text-5xl sm:text-6xl text-[#3A3F44]">{headcount}</span>
            <span className="text-sm text-[#3A3F44]/55">guests</span>
          </div>
          <p className="text-xs text-[#3A3F44]/60 mt-1">
            Our Must Invite guests. Every per-guest price (food, drinks, cake, favours) is multiplied by this number and updates as the guest list changes.
          </p>

          <div className="mt-4 rounded-xl bg-[#F7F0E2] border border-[#B8975A]/40 px-4 py-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold">Must Invite</span>
              <span className="font-display text-lg">{guestCounts.must}</span>
            </div>
            <label className="mt-2 flex items-center justify-between gap-3 cursor-pointer text-xs text-[#3A3F44]/70">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={headcountSettings.includePlusOnes}
                  onChange={(e) => onHeadcountChange({ includePlusOnes: e.target.checked })}
                  className="w-4 h-4 accent-[#B8975A]"
                />
                Count their plus ones
              </span>
              <span>{headcountSettings.includePlusOnes ? "+" : ""}{guestCounts.mustPlusOnes}</span>
            </label>
          </div>

          <p className="mt-3 text-[11px] text-[#3A3F44]/50">
            Not counted: {guestCounts.hoping} hoping to invite, {guestCounts.debating} still debating.
          </p>
          {guestCounts.must === 0 && (
            <p className="mt-2 text-xs text-[#B5657A]">No one is marked Must Invite yet, so per-guest prices show as 0.</p>
          )}
          <Link href="/admin/guests" className="mt-auto pt-3 text-xs font-semibold text-[#8E9B80] hover:text-[#3A3F44]">
            Manage the guest list →
          </Link>
        </Card>

        {/* Budget */}
        <Card className="p-5 lg:col-span-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-script text-2xl text-[#A8B39B] leading-none">the budget</p>
              <h2 className="font-display text-xl font-semibold mt-1">Overview in {CURRENCY_LABEL[money.view]}</h2>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Segmented
                ariaLabel="Display currency"
                value={money.view}
                onChange={(view) => onMoneyChange({ ...money, view })}
                options={CURRENCIES.map((c) => ({ value: c, label: CURRENCY_LABEL[c] }))}
              />
              <label className="flex items-center gap-1.5 text-[11px] text-[#3A3F44]/60">
                1 KSh =
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={money.rate}
                  onChange={(e) => onMoneyChange({ ...money, rate: num(e.target.value) })}
                  className="w-16 bg-[#FDFBF7] border border-[#E5D3B3] rounded-full px-2 py-0.5 text-center focus:outline-none"
                  aria-label="Exchange rate, TSh per KSh"
                />
                TSh
              </label>
            </div>
          </div>

          <dl className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
            <Figure label="Estimated" value={fmt(totals.estimated)} hint="Quotes and per-guest estimates" />
            <Figure label="Committed" value={fmt(totals.committed)} hint="Actual where known, else estimate" />
            <Figure label="Paid" value={fmt(totals.paid)} tone="#8E9B80" />
            <Figure label="Still to pay" value={fmt(totals.balance)} tone="#B5657A" />
          </dl>

          <div className="mt-4 space-y-3">
            <div>
              <div className="flex justify-between text-[11px] text-[#3A3F44]/60 mb-1">
                <span>Paid so far</span>
                <span>{Math.round(paidPct)}%</span>
              </div>
              <ProgressBar value={paidPct} color="#A8B39B" />
            </div>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#3A3F44]/60 mb-1">
                <label className="flex items-center gap-1.5">
                  Total budget
                  <input
                    type="number"
                    min={0}
                    value={budgetCap || ""}
                    placeholder="Set a budget"
                    onChange={(e) => onBudgetCapChange(Math.max(0, num(e.target.value)))}
                    className="w-32 bg-[#FDFBF7] border border-[#E5D3B3] rounded-full px-3 py-0.5 text-center focus:outline-none"
                  />
                  {CURRENCY_LABEL[money.view]}
                </label>
                {budgetCap > 0 && (
                  <span className={capPct > 100 ? "text-[#B5657A] font-semibold" : ""}>
                    {capPct > 100
                      ? `${fmt(totals.committed - budgetCap)} over budget`
                      : `${fmt(budgetCap - totals.committed)} left to allocate`}
                  </span>
                )}
              </div>
              {budgetCap > 0 && <ProgressBar value={capPct} color={capPct > 100 ? "#B5657A" : "#B8975A"} />}
            </div>
          </div>
          <p className="text-[10px] text-[#3A3F44]/40 mt-3">
            Items in {CURRENCY_LABEL[other]} are converted at the rate above. Check the current rate before relying on totals.
          </p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* By category */}
        <Card className="p-5">
          <h3 className="font-display text-lg font-semibold mb-3">Where the money goes</h3>
          {totals.categories.length === 0 ? (
            <p className="text-sm text-[#3A3F44]/50 font-serif-soft italic">Add expenses to see a breakdown.</p>
          ) : (
            <ul className="space-y-2.5">
              {totals.categories.slice(0, 8).map(([cat, amount]) => (
                <li key={cat}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium">{cat}</span>
                    <span className="text-[#3A3F44]/70">
                      {fmt(amount)}
                      <span className="text-[#3A3F44]/40"> · {totals.committed > 0 ? Math.round((amount / totals.committed) * 100) : 0}%</span>
                    </span>
                  </div>
                  <ProgressBar value={totals.committed > 0 ? (amount / totals.committed) * 100 : 0} color="#C9B6E4" className="h-1.5" />
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Payments due */}
        <Card className="p-5">
          <h3 className="font-display text-lg font-semibold mb-3">Payments coming up</h3>
          {upcoming.length === 0 ? (
            <p className="text-sm text-[#3A3F44]/50 font-serif-soft italic">Nothing due. Add due dates to expenses to see them here.</p>
          ) : (
            <ul className="divide-y divide-[#E5D3B3]/40">
              {upcoming.map((e) => {
                const overdue = e.due_date! < new Date().toISOString().slice(0, 10);
                return (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{e.item_name}</p>
                      <p className={`text-[11px] ${overdue ? "text-[#B5657A] font-semibold" : "text-[#3A3F44]/50"}`}>
                        {e.due_date} · {relativeDue(e.due_date!)}
                      </p>
                    </div>
                    <span className="font-display whitespace-nowrap">{formatMoney(expenseBalance(e, headcount), rowCurrency(e.currency))}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </section>
  );
}

function Figure({ label, value, hint, tone = "#3A3F44" }: { label: string; value: string; hint?: string; tone?: string }) {
  return (
    <div className="bg-[#FDFBF7] rounded-xl border border-[#E5D3B3]/50 px-3 py-2.5 min-w-0" title={hint}>
      <dt className="text-[10px] uppercase tracking-wider text-[#A8B39B] font-semibold">{label}</dt>
      <dd className="font-display text-lg sm:text-xl truncate" style={{ color: tone }}>{value}</dd>
    </div>
  );
}
