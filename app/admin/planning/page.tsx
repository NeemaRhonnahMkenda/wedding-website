"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { GuestsTheme, PageHeader, Toast, useToast } from "@/components/guests";
import {
  ExpenseForm, ExpenseTracker, PlanningOverview, TaskChecklist, TaskForm, VendorBoard, VendorForm,
} from "@/components/planning";
import { DEFAULT_HEADCOUNT, DEFAULT_MONEY, newExpense, newTask, newVendor } from "@/lib/planning/constants";
import { expenseCommitted, isLegacyCurrency, planningHeadcount, servicePrice } from "@/lib/planning/estimates";
import { isSupportedCurrency, rowCurrency } from "@/lib/planning/money";
import type {
  Expense, HeadcountSettings, MoneySettings, PlanningContext, PlanningTable, Task, Vendor, VendorService,
} from "@/lib/planning/types";
import { usePlanning } from "@/lib/planning/usePlanning";

type Tab = "budget" | "vendors" | "tasks";
type Editing =
  | { kind: "expense"; data: Expense }
  | { kind: "vendor"; data: Vendor }
  | { kind: "task"; data: Task }
  | null;

const STORE = { headcount: "planning:headcount-v2", money: "planning:money", cap: "planning:budget-cap", tab: "planning:tab" };

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
function writeStore(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

export default function PlanningPage() {
  const { expenses, vendors, tasks, guestCounts, loading, errors, save, insertMany, remove, patch } = usePlanning();
  const { toast, showToast } = useToast();

  const [tab, setTab] = useState<Tab>("budget");
  const [headcountSettings, setHeadcountSettings] = useState<HeadcountSettings>(DEFAULT_HEADCOUNT);
  const [money, setMoney] = useState<MoneySettings>(DEFAULT_MONEY);
  const [budgetCap, setBudgetCap] = useState(0);
  const [editing, setEditing] = useState<Editing>(null);

  // Restore per-browser settings after mount (avoids hydration mismatch).
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setHeadcountSettings(readStore(STORE.headcount, DEFAULT_HEADCOUNT));
    const m = readStore(STORE.money, DEFAULT_MONEY);
    setMoney(isSupportedCurrency(m.view) ? m : DEFAULT_MONEY);
    setBudgetCap(readStore(STORE.cap, { v: 0 }).v);
    const t = readStore(STORE.tab, { v: "budget" as Tab }).v;
    if (t === "budget" || t === "vendors" || t === "tasks") setTab(t);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const headcount = planningHeadcount(guestCounts, headcountSettings);
  const ctx: PlanningContext = useMemo(() => ({ money, headcount }), [money, headcount]);
  const legacyCount = useMemo(
    () => expenses.filter(isLegacyCurrency).length + vendors.filter(isLegacyCurrency).length,
    [expenses, vendors]
  );
  const close = useCallback(() => setEditing(null), []);

  const persist = <T,>(setter: (v: T) => void, key: string, wrap = false) => (v: T) => {
    setter(v);
    writeStore(key, wrap ? { v } : v);
  };

  const saveAs = (table: PlanningTable, label: string) => async (data: Expense | Vendor | Task) => {
    const res = await save(table, data, headcount);
    if (res.ok) {
      showToast(`${label} ${data.id ? "updated" : "added"}.`);
      setEditing(null);
    }
    return res;
  };

  const del = async (table: PlanningTable, id: number | undefined, label: string) => {
    if (!id) return;
    const res = await remove(table, id);
    showToast(res.ok ? `${label} deleted.` : res.message, res.ok ? "success" : "error");
  };

  const quick = async (table: PlanningTable, id: number | undefined, fields: Record<string, unknown>, msg?: string) => {
    if (!id) return;
    const res = await patch(table, id, fields);
    if (!res.ok) showToast(res.message, "error");
    else if (msg) showToast(msg);
  };

  /** Turn a vendor's services into budget lines, one per service, linked back to the vendor. */
  const addVendorToBudget = async (v: Vendor, services: VendorService[]) => {
    const cur = rowCurrency(v.currency);
    const currency = isSupportedCurrency(cur) ? cur : money.view;
    const rows: Expense[] = services.map((s) => ({
      ...newExpense(currency, s.category),
      item_name: s.label ? `${v.name} · ${s.label}` : `${v.name} · ${s.category}`,
      pricing_type: s.pricing_type,
      unit_price: s.pricing_type === "per_guest" ? servicePrice(s) : 0,
      estimated_cost: s.pricing_type === "per_guest" ? 0 : servicePrice(s),
      due_date: null,
      vendor_id: v.id ?? null,
    }));
    const res = await insertMany("wedding_expenses", rows, headcount);
    showToast(
      res.ok ? `Added ${rows.length} ${rows.length === 1 ? "line" : "lines"} from ${v.name} to the budget.` : res.message,
      res.ok ? "success" : "error"
    );
  };

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "budget", label: "Budget", count: expenses.length },
    { id: "vendors", label: "Vendors & venues", count: vendors.length },
    { id: "tasks", label: "Checklist", count: tasks.filter((t) => t.status !== "Completed").length },
  ];

  return (
    <main className="paper-texture min-h-screen text-[#3A3F44] p-3 sm:p-6 lg:p-8 overflow-x-hidden font-body selection:bg-[#E5D3B3]">
      <GuestsTheme />
      <Toast toast={toast} />

      <div className="max-w-[1400px] mx-auto">
        <PageHeader eyebrow="together forever" title="Planning & Budget" subtitle="Every shilling, every vendor, every to-do" />

        {errors.length > 0 && (
          <div className="mb-6 text-sm text-[#B5657A] bg-[#B5657A]/10 border border-[#B5657A]/30 rounded-xl px-4 py-3 space-y-1">
            {[...new Set(errors)].map((e) => <p key={e}>{e}</p>)}
          </div>
        )}

        {loading ? (
          <p className="text-center py-20 font-display text-xl text-[#C9B6E4] animate-pulse">Gathering your plans...</p>
        ) : (
          <>
            <PlanningOverview
              expenses={expenses}
              guestCounts={guestCounts}
              headcount={headcount}
              headcountSettings={headcountSettings}
              onHeadcountChange={persist(setHeadcountSettings, STORE.headcount)}
              money={money}
              onMoneyChange={persist(setMoney, STORE.money)}
              budgetCap={budgetCap}
              onBudgetCapChange={persist(setBudgetCap, STORE.cap, true)}
              legacyCount={legacyCount}
            />

            {/* Tabs */}
            <nav className="sticky top-20 z-30 -mx-3 sm:mx-0 px-3 sm:px-0 py-2 mb-5 bg-[#FDFBF7]/90 backdrop-blur" aria-label="Planning sections">
              <div className="flex gap-2 overflow-x-auto">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => persist(setTab, STORE.tab, true)(t.id)}
                    aria-current={tab === t.id ? "page" : undefined}
                    className={`shrink-0 px-5 py-2.5 rounded-full font-display font-semibold text-sm transition ${
                      tab === t.id ? "bg-[#3A3F44] text-[#FDFBF7] shadow-sm" : "bg-white border border-[#E5D3B3] text-[#3A3F44]/70 hover:text-[#3A3F44]"
                    }`}
                  >
                    {t.label} <span className="opacity-60">({t.count})</span>
                  </button>
                ))}
              </div>
            </nav>

            {tab === "budget" && (
              <ExpenseTracker
                expenses={expenses}
                ctx={ctx}
                onAdd={(cat) => setEditing({ kind: "expense", data: newExpense(money.view, cat) })}
                onEdit={(e) => setEditing({ kind: "expense", data: e })}
                onDelete={(e) => del("wedding_expenses", e.id, "Expense")}
                onMarkPaid={(e) =>
                  quick("wedding_expenses", e.id, { paid_amount: expenseCommitted(e, headcount), payment_status: "Paid in Full" }, `${e.item_name} marked as paid.`)
                }
              />
            )}

            {tab === "vendors" && (
              <VendorBoard
                vendors={vendors}
                expenses={expenses}
                ctx={ctx}
                onAdd={(cat) => setEditing({ kind: "vendor", data: newVendor(money.view, cat) })}
                onEdit={(v) => setEditing({ kind: "vendor", data: v })}
                onDelete={(v) => del("wedding_vendors", v.id, "Vendor")}
                onAddToBudget={addVendorToBudget}
              />
            )}

            {tab === "tasks" && (
              <TaskChecklist
                tasks={tasks}
                onAdd={(m) => setEditing({ kind: "task", data: { ...newTask(), ...(m ? { category: m } : {}) } })}
                onEdit={(t) => setEditing({ kind: "task", data: t })}
                onDelete={(t) => del("wedding_tasks", t.id, "Task")}
                onToggle={(t) => quick("wedding_tasks", t.id, { status: t.status === "Completed" ? "To Do" : "Completed" })}
              />
            )}
          </>
        )}
      </div>

      {editing?.kind === "expense" && (
        <ExpenseForm key={editing.data.id ?? "new"} initial={editing.data} ctx={ctx} onSave={saveAs("wedding_expenses", "Expense")} onClose={close} />
      )}
      {editing?.kind === "vendor" && (
        <VendorForm key={editing.data.id ?? "new"} initial={editing.data} ctx={ctx} onSave={saveAs("wedding_vendors", "Vendor")} onClose={close} />
      )}
      {editing?.kind === "task" && (
        <TaskForm key={editing.data.id ?? "new"} initial={editing.data} onSave={saveAs("wedding_tasks", "Task")} onClose={close} />
      )}
    </main>
  );
}
