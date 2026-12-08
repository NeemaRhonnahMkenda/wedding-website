"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { CheckboxField, SelectField, TextArea, TextField } from "@/components/guests/FormFields";
import {
  ASSIGNEES, CATEGORIES, CURRENCIES, CURRENCY_LABEL, MILESTONES, PAYMENT_STATUSES, PER_GUEST_CATEGORIES,
  PRIORITIES, QUICK_SERVICES, TASK_STATUSES, VENDOR_STATUSES, newService,
} from "@/lib/planning/constants";
import { expenseCommitted, expenseEstimate, servicePrice, serviceTotal, servicesTotal } from "@/lib/planning/estimates";
import { formatMoney, isSupportedCurrency, num, rowCurrency } from "@/lib/planning/money";
import type { ActionResult, Currency, Expense, PlanningContext, PricingType, Task, Vendor, VendorService } from "@/lib/planning/types";
import { FormActions, Modal, Segmented, withCurrent } from "./ui";

type Submit<T> = (data: T) => Promise<ActionResult>;

/** Shared form state: fixes old USD rows to the view currency and tracks saving/errors. */
function useForm<T extends object>(initial: T, fallback: Currency) {
  const cur = (initial as { currency?: string }).currency;
  const legacyFrom = cur && !isSupportedCurrency(rowCurrency(cur)) ? rowCurrency(cur) : null;
  const [data, setData] = useState<T>(legacyFrom ? { ...initial, currency: fallback } : initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const update = (name: string, value: unknown) => setData((d) => ({ ...d, [name]: value }));
  const run = async (fn: () => Promise<ActionResult>) => {
    setSaving(true);
    setError(null);
    const res = await fn();
    setSaving(false);
    if (!res.ok) setError(res.message);
  };
  return { data, setData, update, saving, error, run, legacyFrom };
}

function Notice({ children, tone = "gold" }: { children: ReactNode; tone?: "gold" | "rose" }) {
  return (
    <p className={`text-xs rounded-xl px-3 py-2 border ${tone === "rose" ? "text-[#B5657A] bg-[#B5657A]/10 border-[#B5657A]/30" : "bg-[#E5D3B3]/40 border-[#E5D3B3]"}`}>
      {children}
    </p>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="bg-white rounded-2xl border border-[#E5D3B3]/60 p-4 space-y-4">
      <legend className="px-2 font-display text-[#A8B39B]">{title}</legend>
      {children}
    </fieldset>
  );
}

function PricingToggle({ value, onChange }: { value: PricingType; onChange: (v: PricingType) => void }) {
  return (
    <div className="space-y-1">
      <span className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider block">How is it priced?</span>
      <Segmented
        ariaLabel="Pricing"
        value={value}
        onChange={onChange}
        options={[
          { value: "fixed", label: "Fixed total" },
          { value: "per_guest", label: "Per guest" },
        ]}
      />
    </div>
  );
}

function EstimateBox({ label, amount, currency, detail }: { label: string; amount: number; currency: string; detail?: string }) {
  return (
    <div className="rounded-xl bg-[#F7F0E2] border border-[#B8975A]/40 px-4 py-3 flex flex-wrap items-baseline justify-between gap-2">
      <span className="text-xs uppercase tracking-wider font-semibold text-[#B8975A]">{label}</span>
      <span className="text-right">
        <span className="font-display text-2xl">{formatMoney(amount, currency)}</span>
        {detail && <span className="block text-[11px] text-[#3A3F44]/60">{detail}</span>}
      </span>
    </div>
  );
}

const currencyOptions = CURRENCIES.map((c) => ({ value: c, label: CURRENCY_LABEL[c] }));

/* ------------------------------------------------------------------ */

export function ExpenseForm({ initial, ctx, onSave, onClose }: {
  initial: Expense;
  ctx: PlanningContext;
  onSave: Submit<Expense>;
  onClose: () => void;
}) {
  const f = useForm(initial, ctx.money.view);
  const e = f.data;
  const perGuest = e.pricing_type === "per_guest";
  const usePlanningCount = !e.guest_count_override;
  const estimate = expenseEstimate(e, ctx.headcount);
  const committed = expenseCommitted(e, ctx.headcount);
  const guests = usePlanningCount ? ctx.headcount : num(e.guest_count_override);

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const paid = num(e.paid_amount);
    // Keep the payment status in step with what has been paid.
    let payment_status = e.payment_status;
    if (committed > 0 && paid >= committed) payment_status = "Paid in Full";
    else if (paid > 0 && payment_status === "Unpaid") payment_status = "Deposit Paid";
    else if (paid === 0 && payment_status === "Paid in Full") payment_status = "Unpaid";
    void f.run(() => onSave({ ...e, payment_status }));
  };

  return (
    <Modal title={e.id ? "Edit expense" : "New expense"} eyebrow="the budget" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {f.legacyFrom && <Notice>This item was in {f.legacyFrom}. Re-enter the amounts in {CURRENCY_LABEL[e.currency as Currency]}; they were not converted.</Notice>}

        <Section title="What is it?">
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="Item" name="item_name" value={e.item_name} onChange={f.update} required placeholder="e.g. Reception dinner" />
            <SelectField
              label="Category"
              name="category"
              value={e.category}
              options={withCurrent(CATEGORIES, e.category)}
              onChange={(n, v) => {
                f.update(n, v);
                if (!e.id && !num(e.unit_price) && !num(e.estimated_cost)) f.update("pricing_type", PER_GUEST_CATEGORIES.has(v) ? "per_guest" : "fixed");
              }}
            />
          </div>
        </Section>

        <Section title="Price">
          <div className="flex flex-wrap gap-4 items-end">
            <PricingToggle value={e.pricing_type} onChange={(v) => f.update("pricing_type", v)} />
            <div className="space-y-1">
              <span className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider block">Currency</span>
              <Segmented ariaLabel="Currency" value={e.currency as Currency} onChange={(v) => f.update("currency", v)} options={currencyOptions} />
            </div>
          </div>

          {perGuest ? (
            <div className="grid sm:grid-cols-2 gap-4">
              <TextField label={`Price per guest (${CURRENCY_LABEL[e.currency as Currency]})`} name="unit_price" type="number" min={0} step="any" value={e.unit_price || ""} onChange={(n, v) => f.update(n, num(v))} required />
              <div className="space-y-2">
                <CheckboxField
                  label={`Use Must Invite count (${ctx.headcount})`}
                  name="use_planning"
                  checked={usePlanningCount}
                  onChange={(_, on) => f.update("guest_count_override", on ? null : ctx.headcount || 1)}
                />
                {!usePlanningCount && (
                  <TextField label="Guests for this item" name="guest_count_override" type="number" min={1} value={e.guest_count_override ?? ""} onChange={(n, v) => f.update(n, num(v) || null)} />
                )}
              </div>
            </div>
          ) : (
            <TextField label="Estimated total" name="estimated_cost" type="number" min={0} step="any" value={e.estimated_cost || ""} onChange={(n, v) => f.update(n, num(v))} />
          )}

          <EstimateBox
            label="Estimate"
            amount={estimate}
            currency={e.currency}
            detail={perGuest ? `${formatMoney(num(e.unit_price), e.currency)} × ${guests} guests` : undefined}
          />
        </Section>

        <Section title="Payments">
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="Actual / invoiced (optional)" name="actual_cost" type="number" min={0} step="any" value={e.actual_cost || ""} onChange={(n, v) => f.update(n, num(v))} placeholder="Leave blank to use estimate" />
            <TextField label="Paid so far" name="paid_amount" type="number" min={0} step="any" value={e.paid_amount || ""} onChange={(n, v) => f.update(n, num(v))} />
            <SelectField label="Payment status" name="payment_status" value={e.payment_status} options={withCurrent(PAYMENT_STATUSES, e.payment_status)} onChange={f.update} />
            <TextField label="Next payment due" name="due_date" type="date" value={e.due_date} onChange={f.update} />
          </div>
          <p className="text-xs text-[#3A3F44]/60">
            Balance: <strong className="text-[#B5657A]">{formatMoney(Math.max(0, committed - num(e.paid_amount)), e.currency)}</strong>. Status updates from the amount paid when you save.
          </p>
        </Section>

        <TextArea label="Notes" name="notes" value={e.notes} onChange={f.update} placeholder="Deposit terms, what's included..." />
        {f.error && <Notice tone="rose">{f.error}</Notice>}
        <FormActions saving={f.saving} onCancel={onClose} label={e.id ? "Save changes" : "Add expense"} />
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */

export function VendorForm({ initial, ctx, onSave, onClose }: {
  initial: Vendor;
  ctx: PlanningContext;
  onSave: Submit<Vendor>;
  onClose: () => void;
}) {
  const f = useForm(initial, ctx.money.view);
  const v = f.data;
  const cur = v.currency as Currency;
  const total = servicesTotal(v.services, ctx.headcount);
  const offered = new Set(v.services.map((s) => s.category));

  const setServices = (services: VendorService[]) => f.update("services", services);
  const updateService = (id: string, patch: Partial<VendorService>) =>
    setServices(v.services.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const addService = (category = "Other") => setServices([...v.services, newService(category)]);
  const removeService = (id: string) => setServices(v.services.filter((s) => s.id !== id));

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (v.services.length === 0) return void f.run(async () => ({ ok: false, message: "Add at least one service." }));
    void f.run(() => onSave(v));
  };

  return (
    <Modal title={v.id ? v.name || "Edit vendor" : "New vendor or venue"} eyebrow="our vendors" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {f.legacyFrom && <Notice>This vendor was quoted in {f.legacyFrom}. Re-enter the prices in {CURRENCY_LABEL[cur]}; they were not converted.</Notice>}

        <Section title="Who">
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="Vendor / venue name" name="name" value={v.name} onChange={f.update} required />
            <SelectField label="Status" name="status" value={v.status} options={withCurrent(VENDOR_STATUSES, v.status)} onChange={f.update} />
            <TextField label="Capacity (guests, for venues)" name="capacity" type="number" min={0} value={v.capacity ?? ""} onChange={(n, val) => f.update(n, num(val) || null)} placeholder="Leave blank if not a venue" />
            <div className="flex items-end"><CheckboxField label="Contract signed" name="contract_signed" checked={v.contract_signed} onChange={f.update} /></div>
          </div>
        </Section>

        <Section title="What they provide">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#3A3F44]/60 max-w-sm">
              Add each service they quote for, for example venue hire, food per guest and decor.
            </p>
            <div className="space-y-1">
              <span className="text-[10px] uppercase text-[#A8B39B] font-medium tracking-wider block">Currency</span>
              <Segmented ariaLabel="Currency" value={cur} onChange={(c) => f.update("currency", c)} options={currencyOptions} />
            </div>
          </div>

          <ul className="space-y-3">
            {v.services.map((s, i) => (
              <ServiceRow
                key={s.id}
                index={i}
                service={s}
                currency={cur}
                headcount={ctx.headcount}
                canRemove={v.services.length > 1}
                onChange={(patch) => updateService(s.id, patch)}
                onRemove={() => removeService(s.id)}
              />
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#3A3F44]/60">Add:</span>
            {QUICK_SERVICES.filter((c) => !offered.has(c)).map((c) => (
              <button key={c} type="button" onClick={() => addService(c)} className="text-xs rounded-full border border-[#E5D3B3] bg-[#FDFBF7] px-3 py-1 hover:border-[#B8975A]">
                + {c}
              </button>
            ))}
            <button type="button" onClick={() => addService()} className="text-xs rounded-full border border-dashed border-[#B8975A] px-3 py-1 font-semibold text-[#B8975A]">
              + Other service
            </button>
          </div>

          <EstimateBox
            label={`Package total for ${ctx.headcount} guests`}
            amount={total}
            currency={cur}
            detail={v.capacity && ctx.headcount > num(v.capacity) ? `Venue holds ${v.capacity}: ${ctx.headcount - num(v.capacity)} guests over` : `${v.services.length} ${v.services.length === 1 ? "service" : "services"}`}
          />
        </Section>

        <Section title="Contact">
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="Contact person" name="contact_person" value={v.contact_person} onChange={f.update} />
            <TextField label="Phone" name="phone" type="tel" value={v.phone} onChange={f.update} />
            <TextField label="Email" name="email" type="email" value={v.email} onChange={f.update} />
            <TextField label="Website / portfolio" name="website" value={v.website} onChange={f.update} placeholder="https://..." />
          </div>
        </Section>

        <TextArea label="Notes & packages included" name="notes" value={v.notes} onChange={f.update} rows={3} />
        {f.error && <Notice tone="rose">{f.error}</Notice>}
        <FormActions saving={f.saving} onCancel={onClose} label={v.id ? "Save changes" : "Add vendor"} />
      </form>
    </Modal>
  );
}

/** One service line: category, optional detail, pricing, quote and final price. Stacks on mobile. */
function ServiceRow({ index, service: s, currency, headcount, canRemove, onChange, onRemove }: {
  index: number;
  service: VendorService;
  currency: Currency;
  headcount: number;
  canRemove: boolean;
  onChange: (patch: Partial<VendorService>) => void;
  onRemove: () => void;
}) {
  const perGuest = s.pricing_type === "per_guest";
  const unit = perGuest ? "per guest" : "total";
  const fid = (k: string) => `svc-${s.id}-${k}`;
  const input = "w-full bg-[#FDFBF7] border border-[#E5D3B3] rounded-lg p-2 text-sm focus:outline-none focus:border-[#A8B39B] focus:ring-2 focus:ring-[#E5D3B3]/50";
  const lbl = "text-[10px] uppercase text-[#A8B39B] font-medium tracking-wider";

  return (
    <li className="rounded-xl border border-[#E5D3B3] bg-[#FDFBF7]/60 p-3">
      <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
        <div className="col-span-2 sm:col-span-4 space-y-1">
          <label htmlFor={fid("cat")} className={lbl}>Service {index + 1}</label>
          <select
            id={fid("cat")}
            value={s.category}
            onChange={(e) => {
              const category = e.target.value;
              const untouched = !num(s.quoted_price) && !num(s.final_price);
              onChange({ category, ...(untouched ? { pricing_type: PER_GUEST_CATEGORIES.has(category) ? "per_guest" : "fixed" } : {}) });
            }}
            className={input}
          >
            {withCurrent(CATEGORIES, s.category).map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="col-span-2 sm:col-span-8 space-y-1">
          <label htmlFor={fid("label")} className={lbl}>Details (optional)</label>
          <input id={fid("label")} value={s.label} onChange={(e) => onChange({ label: e.target.value })} placeholder="e.g. Buffet, 3 mains" className={input} />
        </div>

        <div className="col-span-2 sm:col-span-4 space-y-1">
          <span className={`${lbl} block`}>Priced</span>
          <Segmented
            ariaLabel={`Service ${index + 1} pricing`}
            value={s.pricing_type}
            onChange={(p) => onChange({ pricing_type: p })}
            options={[{ value: "fixed", label: "Fixed" }, { value: "per_guest", label: "Per guest" }]}
          />
        </div>
        <div className="col-span-1 sm:col-span-3 space-y-1">
          <label htmlFor={fid("q")} className={lbl}>Quoted {unit}</label>
          <input id={fid("q")} type="number" min={0} step="any" inputMode="decimal" value={s.quoted_price || ""} onChange={(e) => onChange({ quoted_price: num(e.target.value) })} className={input} />
        </div>
        <div className="col-span-1 sm:col-span-3 space-y-1">
          <label htmlFor={fid("f")} className={lbl}>Final {unit}</label>
          <input id={fid("f")} type="number" min={0} step="any" inputMode="decimal" value={s.final_price || ""} onChange={(e) => onChange({ final_price: num(e.target.value) })} placeholder="Optional" className={input} />
        </div>
        <div className="col-span-2 sm:col-span-2 flex sm:flex-col items-center sm:items-end justify-between gap-1">
          <span className="text-sm font-display whitespace-nowrap">{formatMoney(serviceTotal(s, headcount), currency)}</span>
          {canRemove && (
            <button type="button" onClick={onRemove} className="text-[11px] text-[#B5657A] hover:underline">Remove</button>
          )}
        </div>
      </div>
      {perGuest && servicePrice(s) > 0 && (
        <p className="mt-2 text-[11px] text-[#3A3F44]/55">
          {formatMoney(servicePrice(s), currency)} × {headcount} Must Invite guests
        </p>
      )}
    </li>
  );
}

/* ------------------------------------------------------------------ */

export function TaskForm({ initial, onSave, onClose }: {
  initial: Task;
  onSave: Submit<Task>;
  onClose: () => void;
}) {
  const f = useForm(initial, "KSH");
  const t = f.data;
  return (
    <Modal title={t.id ? "Edit task" : "New task"} eyebrow="to do" onClose={onClose}>
      <form onSubmit={(ev) => { ev.preventDefault(); void f.run(() => onSave(t)); }} className="space-y-4">
        <TextField label="Task" name="task_name" value={t.task_name} onChange={f.update} required placeholder="e.g. Book the photographer" />
        <div className="grid sm:grid-cols-3 gap-4">
          <SelectField label="Timeline" name="category" value={t.category} options={withCurrent(MILESTONES, t.category)} onChange={f.update} />
          <SelectField label="Assigned to" name="assigned_to" value={t.assigned_to} options={withCurrent(ASSIGNEES, t.assigned_to)} onChange={f.update} />
          <SelectField label="Priority" name="priority" value={t.priority} options={withCurrent(PRIORITIES, t.priority)} onChange={f.update} />
          <SelectField label="Status" name="status" value={t.status} options={withCurrent(TASK_STATUSES, t.status)} onChange={f.update} />
          <TextField label="Due date" name="due_date" type="date" value={t.due_date} onChange={f.update} />
        </div>
        <TextArea label="Notes" name="notes" value={t.notes} onChange={f.update} />
        {f.error && <Notice tone="rose">{f.error}</Notice>}
        <FormActions saving={f.saving} onCancel={onClose} label={t.id ? "Save changes" : "Add task"} />
      </form>
    </Modal>
  );
}
