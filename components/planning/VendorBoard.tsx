"use client";

import { useMemo, useState } from "react";
import { CATEGORIES, VENDOR_STATUSES } from "@/lib/planning/constants";
import {
  isLegacyCurrency, overCapacity, serviceInBudget, servicePrice, serviceTotal, servicesTotal, vendorCategories, vendorTotal,
} from "@/lib/planning/estimates";
import { formatMoney, num, rowCurrency, toView } from "@/lib/planning/money";
import type { Expense, PlanningContext, Vendor, VendorService } from "@/lib/planning/types";
import { Btn, Card, ConfirmButton, EmptyState, Pill, Segmented, vendorTone } from "./ui";

type View = "compare" | "all";

const catOrder = (c: string) => (CATEGORIES.indexOf(c) === -1 ? 999 : CATEGORIES.indexOf(c));

/**
 * Vendors and what they provide.
 * "Compare" groups by service (Venue, Catering, Decor...) so quotes sit side by side; a vendor that
 * offers venue + food + decor appears under each. "All vendors" shows each vendor's full package once.
 */
export function VendorBoard({ vendors, expenses, ctx, onAdd, onEdit, onDelete, onAddToBudget }: {
  vendors: Vendor[];
  expenses: Expense[];
  ctx: PlanningContext;
  onAdd: (category?: string) => void;
  onEdit: (v: Vendor) => void;
  onDelete: (v: Vendor) => void;
  onAddToBudget: (v: Vendor, services: VendorService[]) => void;
}) {
  const [view, setView] = useState<View>("compare");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [hideDeclined, setHideDeclined] = useState(true);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vendors.filter(
      (v) =>
        (status === "All" || v.status === status) &&
        (!hideDeclined || v.status !== "Declined" || status === "Declined") &&
        (!q ||
          [v.name, v.contact_person, v.notes, ...v.services.flatMap((s) => [s.category, s.label])].some((x) =>
            x?.toLowerCase().includes(q)
          ))
    );
  }, [vendors, query, status, hideDeclined]);

  const compareGroups = useMemo(() => {
    const inView = (v: Vendor, services: VendorService[]) => toView(servicesTotal(services, ctx.headcount), v.currency, ctx.money);
    const cats = [...new Set(visible.flatMap(vendorCategories))].sort((a, b) => catOrder(a) - catOrder(b));
    return cats.map((cat) => {
      const entries = visible
        .map((v) => ({ v, services: v.services.filter((s) => (s.category || "Other") === cat) }))
        .filter((e) => e.services.length > 0)
        .sort((a, b) => inView(a.v, a.services) - inView(b.v, b.services));
      const eligible = entries.filter(
        (e) =>
          e.services.some((s) => servicePrice(s) > 0) &&
          e.v.status !== "Declined" &&
          !isLegacyCurrency(e.v) &&
          !(cat === "Venue" && overCapacity(e.v, ctx.headcount))
      );
      return { cat, entries, cheapestId: eligible.length > 1 ? eligible[0].v.id : undefined };
    });
  }, [visible, ctx]);

  const allSorted = useMemo(
    () => [...visible].sort((a, b) => catOrder(a.category) - catOrder(b.category) || a.name.localeCompare(b.name)),
    [visible]
  );

  return (
    <div className="space-y-5">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1">
            <h2 className="font-display text-2xl font-semibold">Vendors &amp; venues</h2>
            <p className="text-xs text-[#3A3F44]/60">
              Per-guest prices are totalled for {ctx.headcount} Must Invite guests. One vendor can cover several services.
            </p>
          </div>
          <Btn onClick={() => onAdd()}>+ Add vendor / venue</Btn>
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <Segmented
            ariaLabel="View"
            value={view}
            onChange={setView}
            options={[{ value: "compare", label: "Compare by service" }, { value: "all", label: "All vendors" }]}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search vendors or services..."
            className="flex-1 min-w-[10rem] bg-[#FDFBF7] border border-[#E5D3B3] rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5D3B3]"
          />
          <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="bg-[#FDFBF7] border border-[#E5D3B3] rounded-full px-3 py-2 text-xs focus:outline-none">
            <option value="All">All statuses</option>
            {VENDOR_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <label className="flex items-center gap-2 text-xs px-1 cursor-pointer">
            <input type="checkbox" checked={hideDeclined} onChange={(e) => setHideDeclined(e.target.checked)} className="w-4 h-4 accent-[#A8B39B]" />
            Hide declined
          </label>
        </div>
      </Card>

      {vendors.length === 0 && (
        <Card><EmptyState title="No vendors yet">Add the venues, caterers and decorators you&apos;re considering to compare them here.</EmptyState></Card>
      )}
      {vendors.length > 0 && visible.length === 0 && <Card><EmptyState title="Nothing matches these filters" /></Card>}

      {view === "compare" &&
        compareGroups.map(({ cat, entries, cheapestId }) => (
          <section key={cat}>
            <div className="flex items-center justify-between mb-2 px-1 gap-2">
              <h3 className="font-display text-lg font-semibold">
                {cat} <span className="text-sm font-body text-[#3A3F44]/45">({entries.length} {entries.length === 1 ? "option" : "options"})</span>
              </h3>
              <button onClick={() => onAdd(cat)} className="text-xs text-[#A8B39B] hover:text-[#3A3F44] font-semibold shrink-0">+ Add option</button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {entries.map(({ v }) => (
                <VendorCard
                  key={`${cat}-${v.id}`}
                  v={v}
                  ctx={ctx}
                  expenses={expenses}
                  focus={cat}
                  cheapest={v.id === cheapestId}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onAddToBudget={onAddToBudget}
                />
              ))}
            </div>
          </section>
        ))}

      {view === "all" && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {allSorted.map((v) => (
            <VendorCard key={v.id} v={v} ctx={ctx} expenses={expenses} onEdit={onEdit} onDelete={onDelete} onAddToBudget={onAddToBudget} />
          ))}
        </div>
      )}
    </div>
  );
}

function VendorCard({ v, ctx, expenses, focus, cheapest, onEdit, onDelete, onAddToBudget }: {
  v: Vendor;
  ctx: PlanningContext;
  expenses: Expense[];
  /** When set, the card leads with this service category's price. */
  focus?: string;
  cheapest?: boolean;
  onEdit: (v: Vendor) => void;
  onDelete: (v: Vendor) => void;
  onAddToBudget: (v: Vendor, services: VendorService[]) => void;
}) {
  const cur = rowCurrency(v.currency);
  const m = (n: number) => formatMoney(n, cur);
  const hc = ctx.headcount;
  const declined = v.status === "Declined";
  const full = overCapacity(v, hc);
  const website = v.website ? (v.website.startsWith("http") ? v.website : `https://${v.website}`) : null;

  const focused = focus ? v.services.filter((s) => (s.category || "Other") === focus) : v.services;
  const others = focus ? v.services.filter((s) => (s.category || "Other") !== focus) : [];
  const headline = servicesTotal(focused, hc);
  const packageTotal = vendorTotal(v, hc);
  const notInBudget = (list: VendorService[]) => list.filter((s) => servicePrice(s) > 0 && !serviceInBudget(v, s, expenses));
  const addable = notInBudget(focused);
  const allAddable = notInBudget(v.services);

  return (
    <Card className={`p-4 flex flex-col gap-3 ${declined ? "opacity-60" : ""} ${v.status === "Booked" ? "ring-2 ring-[#A8B39B]/60" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <button onClick={() => onEdit(v)} className="font-display text-lg font-semibold text-left leading-tight hover:text-[#B8975A]">{v.name}</button>
          {v.contact_person && <p className="text-xs text-[#3A3F44]/60">{v.contact_person}</p>}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <Pill tone={vendorTone(v.status)}>{v.status}</Pill>
          {cheapest && <Pill tone="gold">Best price</Pill>}
        </div>
      </div>

      {/* Headline price */}
      <div className="rounded-xl bg-[#FDFBF7] border border-[#E5D3B3]/50 p-3">
        {isLegacyCurrency(v) && <p className="mb-1"><Pill tone="rose">{cur}: edit to update</Pill></p>}
        <p className="text-[10px] uppercase tracking-wider font-semibold text-[#A8B39B]">{focus ?? "Package total"}</p>
        {headline > 0 ? <p className="font-display text-2xl">{m(focus ? headline : packageTotal)}</p> : <p className="text-sm italic text-[#3A3F44]/50">No quote yet</p>}
        <ServiceLines services={focused} cur={cur} hc={hc} v={v} expenses={expenses} showCategory={!focus} />
        {focus === "Venue" || (!focus && v.capacity) ? (
          v.capacity ? (
            <p className={`text-[11px] mt-1.5 ${full ? "text-[#B5657A] font-semibold" : "text-[#3A3F44]/60"}`}>
              Holds {v.capacity} guests{full ? `, ${hc - num(v.capacity)} too many` : ""}
            </p>
          ) : null
        ) : null}
      </div>

      {/* The rest of the package */}
      {others.length > 0 && (
        <div className="rounded-xl border border-dashed border-[#E5D3B3] p-3">
          <p className="text-[10px] uppercase tracking-wider font-semibold text-[#3A3F44]/50">Also provides</p>
          <ServiceLines services={others} cur={cur} hc={hc} v={v} expenses={expenses} showCategory />
          <p className="mt-2 pt-2 border-t border-[#E5D3B3]/50 flex justify-between text-xs font-semibold">
            <span>Package total</span>
            <span>{m(packageTotal)}</span>
          </p>
        </div>
      )}

      {(v.phone || v.email || website) && (
        <div className="text-xs text-[#3A3F44]/75 space-y-1">
          {v.phone && <a href={`tel:${v.phone}`} className="block hover:text-[#B8975A]">📞 {v.phone}</a>}
          {v.email && <a href={`mailto:${v.email}`} className="block truncate hover:text-[#B8975A]">✉️ {v.email}</a>}
          {website && <a href={website} target="_blank" rel="noopener noreferrer" className="block truncate text-[#8E9B80] underline">🔗 {v.website}</a>}
        </div>
      )}
      {v.notes && <p className="text-xs text-[#3A3F44]/60 line-clamp-2 font-serif-soft italic">{v.notes}</p>}

      <div className="mt-auto pt-3 border-t border-[#E5D3B3]/40 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-[#3A3F44]/60">
          Contract: {v.contract_signed ? <span className="text-[#8E9B80] font-bold">Signed ✓</span> : "Pending"}
        </span>
        <div className="flex flex-wrap gap-1.5 justify-end">
          {!declined && addable.length > 0 && (
            <button onClick={() => onAddToBudget(v, addable)} className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#E5D3B3]/50 hover:bg-[#E5D3B3]">
              {focus ? `Add ${focus.toLowerCase()} to budget` : "Add to budget"}
            </button>
          )}
          {!declined && focus && others.length > 0 && allAddable.length > addable.length && (
            <button onClick={() => onAddToBudget(v, allAddable)} className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#E5D3B3]/30 hover:bg-[#E5D3B3]">
              Add whole package
            </button>
          )}
          <button onClick={() => onEdit(v)} className="text-xs font-medium px-2.5 py-1 rounded-md text-[#A8B39B] bg-[#A8B39B]/10 hover:text-[#3A3F44]">Edit</button>
          <ConfirmButton onConfirm={() => onDelete(v)} />
        </div>
      </div>
    </Card>
  );
}

function ServiceLines({ services, cur, hc, v, expenses, showCategory = false }: {
  services: VendorService[];
  cur: string;
  hc: number;
  v: Vendor;
  expenses: Expense[];
  showCategory?: boolean;
}) {
  const m = (n: number) => formatMoney(n, cur);
  return (
    <ul className="mt-1 space-y-1">
      {services.map((s) => {
        const price = servicePrice(s);
        const quotedHigher = num(s.final_price) > 0 && num(s.quoted_price) > num(s.final_price);
        return (
          <li key={s.id} className="flex items-start justify-between gap-2 text-[11px] text-[#3A3F44]/70">
            <span className="min-w-0">
              {showCategory && <span className="font-semibold text-[#3A3F44]">{s.category}</span>}
              {showCategory && s.label && " · "}
              {s.label && <span className="italic">{s.label}</span>}
              {(showCategory || s.label) && <br />}
              {price > 0
                ? s.pricing_type === "per_guest"
                  ? `${m(price)} per guest × ${hc}`
                  : "Fixed price"
                : "No quote yet"}
              {price > 0 && (num(s.final_price) > 0 ? " · final" : " · quoted")}
              {quotedHigher && <span className="line-through ml-1 text-[#3A3F44]/40">{m(num(s.quoted_price))}</span>}
              {serviceInBudget(v, s, expenses) && <span className="ml-1 text-[#8E9B80] font-semibold">· in budget ✓</span>}
            </span>
            {showCategory && <span className="font-semibold text-[#3A3F44] whitespace-nowrap">{m(serviceTotal(s, hc))}</span>}
          </li>
        );
      })}
    </ul>
  );
}
