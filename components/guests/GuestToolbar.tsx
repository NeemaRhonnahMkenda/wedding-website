"use client";

import { DEFAULT_FILTERS, RSVP_STATUSES, SIDES, TIERS } from "@/lib/guests/constants";
import type { GuestFilters, GuestView } from "@/lib/guests/types";

const chip = (active: boolean) =>
  `px-3 py-1.5 rounded-full text-xs font-medium border transition ${
    active
      ? "bg-[#3A3F44] text-[#FDFBF7] border-[#3A3F44]"
      : "bg-[#FDFBF7] text-[#3A3F44]/70 border-[#E5D3B3] hover:border-[#A8B39B]"
  }`;

const selectClass =
  "bg-[#FDFBF7] border border-[#E5D3B3] text-[#3A3F44] text-xs rounded-full px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#E5D3B3]";

export function GuestToolbar({ filters, onFiltersChange, view, onViewChange, onAdd, onSortUndecided, resultCount, sorting }: {
  filters: GuestFilters;
  onFiltersChange: (f: GuestFilters) => void;
  view: GuestView;
  onViewChange: (v: GuestView) => void;
  onAdd: () => void;
  onSortUndecided: () => void;
  resultCount: number;
  sorting?: boolean;
}) {
  const set = <K extends keyof GuestFilters>(key: K, value: GuestFilters[K]) =>
    onFiltersChange({ ...filters, [key]: value });
  const filtered = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-[#E5D3B3]/60 p-4 md:p-5 mb-6 space-y-4">
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="relative flex-1">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A8B39B]" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="search"
            placeholder="Search names, plus ones, notes, groups..."
            value={filters.search}
            onChange={(e) => set("search", e.target.value)}
            className="bg-[#FDFBF7] border border-[#E5D3B3] text-[#3A3F44] placeholder-[#3A3F44]/40 rounded-full pl-11 pr-4 py-2.5 w-full focus:outline-none focus:ring-2 focus:ring-[#E5D3B3] transition"
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          <div className="inline-flex rounded-full border border-[#E5D3B3] bg-[#FDFBF7] p-1" role="tablist" aria-label="View">
            {(["board", "list"] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => onViewChange(v)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
                  view === v ? "bg-white shadow-sm text-[#3A3F44]" : "text-[#3A3F44]/50 hover:text-[#3A3F44]"
                }`}
              >
                {v === "board" ? "Group board" : "Full list"}
              </button>
            ))}
          </div>

          <button
            onClick={onSortUndecided}
            disabled={sorting}
            title="Move 'Still Debating' guests into a group based on their grading"
            className="rounded-full border border-[#C9B6E4] text-[#3A3F44] bg-[#C9B6E4]/15 hover:bg-[#C9B6E4]/30 px-4 py-2 text-xs font-semibold transition disabled:opacity-50"
          >
            {sorting ? "Sorting..." : "Sort undecided by grading"}
          </button>

          <button
            onClick={onAdd}
            className="bg-[#3A3F44] hover:bg-[#2A2E33] text-[#FDFBF7] border border-[#E5D3B3] rounded-full px-6 py-2 font-semibold text-sm transition shadow-sm whitespace-nowrap"
          >
            + Add Guest
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] uppercase tracking-wider text-[#A8B39B] font-medium mr-1">Side</span>
        {(["All", ...SIDES] as const).map((s) => (
          <button key={s} onClick={() => set("side", s)} className={chip(filters.side === s)}>
            {s}
          </button>
        ))}

        <span className="w-px h-5 bg-[#E5D3B3] mx-1 hidden sm:block" />

        <select aria-label="Tier" value={filters.tier} onChange={(e) => set("tier", e.target.value as GuestFilters["tier"])} className={selectClass}>
          <option value="All">All tiers</option>
          {TIERS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select aria-label="RSVP" value={filters.rsvp} onChange={(e) => set("rsvp", e.target.value as GuestFilters["rsvp"])} className={selectClass}>
          <option value="All">All RSVPs</option>
          {RSVP_STATUSES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>

        <span className="ml-auto text-xs text-[#3A3F44]/50">
          {resultCount} shown
          {filtered && (
            <button onClick={() => onFiltersChange(DEFAULT_FILTERS)} className="ml-2 underline decoration-[#E5D3B3] hover:text-[#3A3F44]">
              clear filters
            </button>
          )}
        </span>
      </div>
    </div>
  );
}
