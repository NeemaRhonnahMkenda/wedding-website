"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { num } from "./money";
import { expenseEstimate } from "./estimates";
import type { ActionResult, Expense, GuestCounts, PlanningTable, PricingType, Task, Vendor, VendorService } from "./types";

const EMPTY_COUNTS: GuestCounts = { must: 0, mustPlusOnes: 0, hoping: 0, debating: 0 };

const MIGRATION = "supabase/migrations/20261207_planning_per_guest_pricing.sql and 20261208_vendor_services.sql";

export function friendlyError(message: string) {
  if (/(pricing_type|unit_price|guest_count_override|vendor_id|capacity|services)/i.test(message)) {
    return `New planning columns are missing. Run ${MIGRATION} in Supabase.`;
  }
  if (/invite_decision/i.test(message)) {
    return "Guest groups are missing. Run supabase/migrations/20261204_guest_invite_decision.sql in Supabase.";
  }
  return message;
}

/* Fill defaults so rows from before the migration still work. */
const normExpense = (r: Record<string, unknown>): Expense => {
  const e = r as unknown as Expense;
  return {
    ...e,
    currency: e.currency || "KSH",
    pricing_type: e.pricing_type === "per_guest" ? "per_guest" : "fixed",
    unit_price: num(e.unit_price),
    guest_count_override: e.guest_count_override ?? null,
    estimated_cost: num(e.estimated_cost),
    actual_cost: num(e.actual_cost),
    paid_amount: num(e.paid_amount),
    vendor_id: e.vendor_id ?? null,
  };
};

const pricing = (p: unknown): PricingType => (p === "per_guest" ? "per_guest" : "fixed");

const normService = (s: Partial<VendorService>, i: number): VendorService => ({
  id: s.id || `svc-${i}`,
  category: s.category || "Other",
  label: s.label ?? "",
  pricing_type: pricing(s.pricing_type),
  quoted_price: num(s.quoted_price),
  final_price: num(s.final_price),
});

const normVendor = (r: Record<string, unknown>): Vendor => {
  const v = r as unknown as Vendor;
  // Older vendors had one price; turn it into a single service so they keep working.
  const services =
    Array.isArray(v.services) && v.services.length > 0
      ? v.services.map(normService)
      : [normService({ id: `legacy-${v.id}`, category: v.category, pricing_type: v.pricing_type, quoted_price: v.quoted_price, final_price: v.final_price }, 0)];
  return {
    ...v,
    currency: v.currency || "KSH",
    services,
    capacity: v.capacity ?? null,
    contract_signed: !!v.contract_signed,
  };
};

function countGuests(rows: { invite_decision?: string; plus_one?: boolean }[]): GuestCounts {
  const c = { ...EMPTY_COUNTS };
  for (const g of rows) {
    if (g.invite_decision === "must_invite") {
      c.must++;
      if (g.plus_one) c.mustPlusOnes++;
    } else if (g.invite_decision === "invite") c.hoping++;
    else if (g.invite_decision === "debating") c.debating++;
  }
  return c;
}

const DATE_FIELDS = ["due_date"];
const NUMBER_FIELDS = [
  "unit_price", "estimated_cost", "actual_cost", "paid_amount",
  "quoted_price", "final_price", "rating",
];
const NULLABLE_INT_FIELDS = ["guest_count_override", "capacity", "vendor_id"];

/** Strip read-only fields and coerce types before writing. */
function clean(table: PlanningTable, data: Record<string, unknown>, headcount: number) {
  const { id: _id, created_at: _c, updated_at: _u, ...rest } = data;
  void _id; void _c; void _u;
  for (const k of DATE_FIELDS) if (k in rest && !rest[k]) rest[k] = null;
  for (const k of NUMBER_FIELDS) if (k in rest) rest[k] = rest[k] === null || rest[k] === "" ? null : num(rest[k]);
  for (const k of NULLABLE_INT_FIELDS) if (k in rest) rest[k] = num(rest[k]) > 0 ? Math.round(num(rest[k])) : null;
  // Keep a stored estimate in step with per-guest pricing, so the database stays meaningful too.
  if (table === "wedding_vendors") {
    const services = ((rest.services as VendorService[]) ?? []).map((s, i) => normService(s, i));
    rest.services = services;
    rest.category = services[0]?.category ?? rest.category ?? "Other";
    delete rest.pricing_type;
    delete rest.quoted_price;
    delete rest.final_price;
  }
  if (table === "wedding_expenses" && rest.pricing_type === "per_guest") {
    rest.estimated_cost = expenseEstimate(rest as unknown as Expense, headcount);
  }
  return rest;
}

export function usePlanning() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [guestCounts, setGuestCounts] = useState<GuestCounts>(EMPTY_COUNTS);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);

  const load = useCallback(async () => {
    const [exp, ven, tsk, gst] = await Promise.all([
      supabase.from("wedding_expenses").select("*").order("id", { ascending: true }),
      supabase.from("wedding_vendors").select("*").order("id", { ascending: true }),
      supabase.from("wedding_tasks").select("*").order("due_date", { ascending: true, nullsFirst: false }),
      supabase.from("guest_list").select("invite_decision, plus_one"),
    ]);
    const errs = [exp.error, ven.error, tsk.error, gst.error]
      .filter(Boolean)
      .map((e) => friendlyError(e!.message));
    if (exp.data) setExpenses(exp.data.map(normExpense));
    if (ven.data) setVendors(ven.data.map(normVendor));
    if (tsk.data) setTasks(tsk.data as Task[]);
    if (gst.data) setGuestCounts(countGuests(gst.data));
    setErrors(errs);
    setLoading(false);
  }, []);

  useEffect(() => {
    // load() only sets state after awaiting Supabase, so this is not a synchronous cascade.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const reload = () => void load();
    const channel = supabase
      .channel("wedding-planning-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "wedding_expenses" }, reload)
      .on("postgres_changes", { event: "*", schema: "public", table: "wedding_vendors" }, reload)
      .on("postgres_changes", { event: "*", schema: "public", table: "wedding_tasks" }, reload)
      .on("postgres_changes", { event: "*", schema: "public", table: "guest_list" }, reload)
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load]);

  const save = useCallback(
    async (table: PlanningTable, data: Expense | Vendor | Task, headcount = 0): Promise<ActionResult> => {
      const payload = clean(table, data as unknown as Record<string, unknown>, headcount);
      const { error } = data.id
        ? await supabase.from(table).update(payload).eq("id", data.id)
        : await supabase.from(table).insert([payload]);
      if (error) {
        console.error(error);
        return { ok: false, message: friendlyError(error.message) };
      }
      await load();
      return { ok: true };
    },
    [load]
  );

  const remove = useCallback(
    async (table: PlanningTable, id: number): Promise<ActionResult> => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) return { ok: false, message: friendlyError(error.message) };
      await load();
      return { ok: true };
    },
    [load]
  );

  const insertMany = useCallback(
    async (table: PlanningTable, rows: (Expense | Vendor | Task)[], headcount = 0): Promise<ActionResult> => {
      if (rows.length === 0) return { ok: true };
      const payload = rows.map((r) => clean(table, r as unknown as Record<string, unknown>, headcount));
      const { error } = await supabase.from(table).insert(payload);
      if (error) return { ok: false, message: friendlyError(error.message) };
      await load();
      return { ok: true };
    },
    [load]
  );

  /** Quick field update with optimistic UI (task ticks, payment status). */
  const patch = useCallback(
    async (table: PlanningTable, id: number, fields: Record<string, unknown>): Promise<ActionResult> => {
      const apply = <T extends { id?: number }>(list: T[]) => list.map((r) => (r.id === id ? { ...r, ...fields } : r));
      if (table === "wedding_tasks") setTasks(apply);
      if (table === "wedding_expenses") setExpenses(apply);
      if (table === "wedding_vendors") setVendors(apply);
      const { error } = await supabase.from(table).update(fields).eq("id", id);
      if (error) {
        await load();
        return { ok: false, message: friendlyError(error.message) };
      }
      return { ok: true };
    },
    [load]
  );

  return { expenses, vendors, tasks, guestCounts, loading, errors, save, insertMany, remove, patch };
}
