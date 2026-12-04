"use client";

import { useEffect, useMemo, useState, type DragEvent, type MouseEvent } from "react";
import { DECISIONS, type DecisionConfig } from "@/lib/guests/constants";
import type { Guest, InviteDecision } from "@/lib/guests/types";
import { fullName, headcount } from "@/lib/guests/utils";

/**
 * Compact board built for long guest lists (100+).
 * - One slim row per guest, each column scrolls on its own
 * - Tick guests (shift-click for a range) and move them all at once
 * - Drag a row, or a whole selection, onto any column or tab
 * - Sort and sub-group within columns; filter inside each column
 * - Below 1280px, columns become tabs (tabs are drop targets too)
 */

type SortKey = "score" | "name" | "side";
type GroupKey = "none" | "category" | "side" | "tier";

const DRAG_TYPE = "application/x-guest-ids";
const SIDE_DOT: Record<string, string> = { Bride: "#C9B6E4", Groom: "#A8B39B", Both: "#E5D3B3" };
const ORDER = DECISIONS.map((d) => d.id);

function sortList(list: Guest[], key: SortKey): Guest[] {
  const byName = (a: Guest, b: Guest) => fullName(a).localeCompare(fullName(b));
  return [...list].sort((a, b) => {
    if (key === "name") return byName(a, b);
    if (key === "side") return (a.side ?? "").localeCompare(b.side ?? "") || byName(a, b);
    return (b.total_score ?? 0) - (a.total_score ?? 0) || byName(a, b);
  });
}

function subgroups(list: Guest[], key: GroupKey): [string, Guest[]][] {
  if (key === "none") return [["", list]];
  const map = new Map<string, Guest[]>();
  for (const g of list) {
    const label =
      (key === "category" ? g.category : key === "side" ? g.side : g.priority_tier)?.toString().trim() || "Unassigned";
    if (!map.has(label)) map.set(label, []);
    map.get(label)!.push(g);
  }
  return [...map.entries()].sort(([a], [b]) =>
    a === "Unassigned" ? 1 : b === "Unassigned" ? -1 : a.localeCompare(b)
  );
}

const people = (list: Guest[]) => list.reduce((n, g) => n + headcount(g), 0);

function readDragIds(e: DragEvent): number[] {
  const raw = e.dataTransfer.getData(DRAG_TYPE) || e.dataTransfer.getData("text/plain");
  try {
    const parsed = JSON.parse(raw);
    return (Array.isArray(parsed) ? parsed : [parsed]).map(Number).filter(Boolean);
  } catch {
    return [];
  }
}

export function DecisionBoard({ guests, onOpen, onMove, onAddTo, onMoveMany }: {
  guests: Guest[];
  onOpen: (g: Guest) => void;
  onMove: (id: number, decision: InviteDecision) => void;
  onAddTo: (decision: InviteDecision) => void;
  /** Optional batch handler. Without it, bulk moves call onMove once per guest. */
  onMoveMany?: (ids: number[], decision: InviteDecision) => void;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [groupKey, setGroupKey] = useState<GroupKey>("none");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [activeTab, setActiveTab] = useState<InviteDecision>("debating");
  const [dragOver, setDragOver] = useState<InviteDecision | null>(null);

  const columns = useMemo(() => {
    const out = Object.fromEntries(ORDER.map((id) => [id, [] as Guest[]])) as Record<InviteDecision, Guest[]>;
    for (const g of guests) out[g.invite_decision]?.push(g);
    for (const id of ORDER) out[id] = sortList(out[id], sortKey);
    return out;
  }, [guests, sortKey]);

  // Only count selections that are still visible (filters may hide some).
  const selectedGuests = useMemo(() => guests.filter((g) => selected.has(g.id)), [guests, selected]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(new Set());
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const moveMany = (ids: number[], decision: InviteDecision) => {
    const toMove = ids.filter((id) => guests.find((g) => g.id === id)?.invite_decision !== decision);
    if (toMove.length === 0) return;
    if (onMoveMany) onMoveMany(toMove, decision);
    else toMove.forEach((id) => onMove(id, decision));
    setSelected(new Set());
  };

  const setMany = (ids: number[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });

  const dropProps = (id: InviteDecision) => ({
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (dragOver !== id) setDragOver(id);
    },
    onDragLeave: (e: DragEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(null);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setDragOver(null);
      moveMany(readDragIds(e), id);
    },
  });

  const startDrag = (e: DragEvent, g: Guest) => {
    const ids = selected.has(g.id) ? selectedGuests.map((x) => x.id) : [g.id];
    e.dataTransfer.setData(DRAG_TYPE, JSON.stringify(ids));
    e.dataTransfer.setData("text/plain", JSON.stringify(ids));
    e.dataTransfer.effectAllowed = "move";
  };

  return (
    <div className="relative pb-24">
      {/* Board controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4 text-xs">
        <Segmented label="Sort" value={sortKey} onChange={setSortKey} options={[["score", "Score"], ["name", "A–Z"], ["side", "Side"]]} />
        <Segmented label="Group by" value={groupKey} onChange={setGroupKey} options={[["none", "None"], ["category", "Category"], ["side", "Side"], ["tier", "Tier"]]} />
        <p className="ml-auto text-[#3A3F44]/45 font-serif-soft italic text-sm hidden md:block">
          Tick guests to move several at once. Shift-click selects a range.
        </p>
      </div>

      {/* Tabs (below xl) */}
      <div className="xl:hidden grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3" role="tablist">
        {DECISIONS.map((d) => {
          const active = activeTab === d.id;
          return (
            <button
              key={d.id}
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(d.id)}
              {...dropProps(d.id)}
              className="rounded-xl border-2 px-3 py-2 text-left transition"
              style={{
                background: active ? d.tint : "white",
                borderColor: dragOver === d.id ? d.accent : active ? `${d.accent}90` : `${d.accent}25`,
                borderStyle: dragOver === d.id ? "dashed" : "solid",
              }}
            >
              <span className="block text-[11px] font-semibold uppercase tracking-wider" style={{ color: d.accent }}>{d.label}</span>
              <span className="block text-xs text-[#3A3F44]/60">{columns[d.id].length} · {people(columns[d.id])} people</span>
            </button>
          );
        })}
      </div>

      <div className="grid xl:grid-cols-4 gap-4 items-start">
        {DECISIONS.map((d) => (
          <Column
            key={d.id}
            config={d}
            guests={columns[d.id]}
            groupKey={groupKey}
            hiddenOnSmall={activeTab !== d.id}
            isOver={dragOver === d.id}
            dropProps={dropProps(d.id)}
            selected={selected}
            setMany={setMany}
            onOpen={onOpen}
            onQuickMove={(id, dir) => {
              const next = ORDER[ORDER.indexOf(d.id) + dir];
              if (next) moveMany([id], next);
            }}
            onDragStart={startDrag}
            onAdd={() => onAddTo(d.id)}
          />
        ))}
      </div>

      {/* Bulk action bar */}
      {selectedGuests.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl fade-up">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5D3B3] bg-[#3A3F44] text-[#FDFBF7] shadow-2xl px-4 py-3">
            <span className="text-sm font-semibold mr-1">
              {selectedGuests.length} selected
              <span className="font-normal text-[#FDFBF7]/60"> · {people(selectedGuests)} people</span>
            </span>
            <span className="text-xs text-[#FDFBF7]/60 mr-1">Move to</span>
            {DECISIONS.map((d) => (
              <button
                key={d.id}
                onClick={() => moveMany(selectedGuests.map((g) => g.id), d.id)}
                className="rounded-full px-3 py-1.5 text-xs font-semibold border transition hover:brightness-95"
                style={{ background: d.tint, color: "#3A3F44", borderColor: d.accent }}
              >
                {d.label}
              </button>
            ))}
            <button onClick={() => setSelected(new Set())} className="ml-auto text-xs text-[#FDFBF7]/70 hover:text-white underline">
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Column({ config: d, guests, groupKey, hiddenOnSmall, isOver, dropProps, selected, setMany, onOpen, onQuickMove, onDragStart, onAdd }: {
  config: DecisionConfig;
  guests: Guest[];
  groupKey: GroupKey;
  hiddenOnSmall: boolean;
  isOver: boolean;
  dropProps: Record<string, unknown>;
  selected: Set<number>;
  setMany: (ids: number[], on: boolean) => void;
  onOpen: (g: Guest) => void;
  onQuickMove: (id: number, dir: -1 | 1) => void;
  onDragStart: (e: DragEvent, g: Guest) => void;
  onAdd: () => void;
}) {
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [anchor, setAnchor] = useState<number | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter((g) =>
      [fullName(g), g.plus_one_name, g.category].some((v) => v?.toLowerCase().includes(q))
    );
  }, [guests, query]);

  const groups = useMemo(() => subgroups(visible, groupKey), [visible, groupKey]);
  const order = useMemo(() => groups.flatMap(([, list]) => list.map((g) => g.id)), [groups]);
  const visibleIds = visible.map((g) => g.id);
  const allTicked = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
  const index = ORDER.indexOf(d.id);

  const toggle = (e: MouseEvent, id: number) => {
    const on = !selected.has(id);
    if (e.shiftKey && anchor !== null && order.includes(anchor)) {
      const [a, b] = [order.indexOf(anchor), order.indexOf(id)].sort((x, y) => x - y);
      setMany(order.slice(a, b + 1), true);
    } else {
      setMany([id], on);
    }
    setAnchor(id);
  };

  return (
    <section
      aria-label={d.label}
      {...dropProps}
      className={`${hiddenOnSmall ? "hidden xl:flex" : "flex"} flex-col rounded-2xl border-2 transition overflow-hidden`}
      style={{
        background: d.tint,
        borderColor: isOver ? d.accent : `${d.accent}30`,
        borderStyle: isOver ? "dashed" : "solid",
      }}
    >
      {/* Header */}
      <header className="px-4 pt-4 pb-3 text-center border-b" style={{ borderColor: `${d.accent}25` }}>
        <p className="font-script text-lg leading-none" style={{ color: d.accent }}>{d.script}</p>
        <h2 className="font-display text-lg font-semibold text-[#3A3F44] mt-1">{d.label}</h2>
        <p className="text-[11px] text-[#3A3F44]/50 mt-0.5">
          {query ? `${visible.length} of ${guests.length}` : guests.length} entries · {people(visible)} people
        </p>

        <div className="mt-3 flex items-center gap-2">
          <input
            type="checkbox"
            aria-label={`Select all in ${d.label}`}
            checked={allTicked}
            onChange={() => setMany(visibleIds, !allTicked)}
            className="w-4 h-4 accent-[#3A3F44] shrink-0"
            disabled={visibleIds.length === 0}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter this group..."
            className="flex-1 min-w-0 bg-white/80 border rounded-full px-3 py-1.5 text-xs text-[#3A3F44] placeholder-[#3A3F44]/35 focus:outline-none focus:ring-2 focus:ring-[#E5D3B3]"
            style={{ borderColor: `${d.accent}40` }}
          />
        </div>
      </header>

      {/* Scrollable body */}
      <div className="max-h-[62vh] min-h-[160px] overflow-y-auto px-2 py-2 [scrollbar-width:thin]">
        {visible.length === 0 && (
          <p className="text-center font-serif-soft italic text-sm text-[#3A3F44]/40 py-8">
            {query ? "No matches" : "Drag guests here"}
          </p>
        )}

        {groups.map(([label, list]) => {
          const isCollapsed = collapsed.has(label);
          return (
            <div key={label || "all"} className="mb-1">
              {label && (
                <button
                  type="button"
                  onClick={() =>
                    setCollapsed((c) => {
                      const n = new Set(c);
                      if (n.has(label)) n.delete(label);
                      else n.add(label);
                      return n;
                    })
                  }
                  className="sticky top-0 z-10 w-full flex items-center justify-between px-2 py-1 mt-1 rounded-md text-[10px] uppercase tracking-wider font-semibold backdrop-blur"
                  style={{ color: d.accent, background: `${d.tint}E6` }}
                  aria-expanded={!isCollapsed}
                >
                  <span>{label}</span>
                  <span className="text-[#3A3F44]/40">{list.length} {isCollapsed ? "▸" : "▾"}</span>
                </button>
              )}
              {!isCollapsed && (
                <ul className="space-y-0.5">
                  {list.map((g) => (
                    <Row
                      key={g.id}
                      guest={g}
                      accent={d.accent}
                      checked={selected.has(g.id)}
                      onToggle={(e) => toggle(e, g.id)}
                      onOpen={() => onOpen(g)}
                      onDragStart={(e) => onDragStart(e, g)}
                      prevLabel={index > 0 ? DECISIONS[index - 1].label : null}
                      nextLabel={index < ORDER.length - 1 ? DECISIONS[index + 1].label : null}
                      onPrev={() => onQuickMove(g.id, -1)}
                      onNext={() => onQuickMove(g.id, 1)}
                    />
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onAdd}
        className="m-2 mt-0 rounded-xl border border-dashed py-1.5 text-xs font-semibold text-[#3A3F44]/50 hover:text-[#3A3F44] hover:bg-white/60 transition"
        style={{ borderColor: `${d.accent}60` }}
      >
        + Add to {d.label}
      </button>
    </section>
  );
}

function Row({ guest: g, accent, checked, onToggle, onOpen, onDragStart, prevLabel, nextLabel, onPrev, onNext }: {
  guest: Guest;
  accent: string;
  checked: boolean;
  onToggle: (e: MouseEvent) => void;
  onOpen: () => void;
  onDragStart: (e: DragEvent) => void;
  prevLabel: string | null;
  nextLabel: string | null;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <li
      draggable
      onDragStart={onDragStart}
      className={`group flex items-center gap-2 rounded-lg px-2 py-1.5 border transition cursor-grab active:cursor-grabbing ${
        checked ? "bg-white shadow-sm" : "border-transparent hover:bg-white/80"
      }`}
      style={checked ? { borderColor: accent } : undefined}
    >
      <input
        type="checkbox"
        checked={checked}
        readOnly
        onClick={onToggle}
        aria-label={`Select ${fullName(g)}`}
        className="w-3.5 h-3.5 accent-[#3A3F44] shrink-0 cursor-pointer"
      />
      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: SIDE_DOT[g.side] ?? "#E5D3B3" }} title={g.side} />

      <button type="button" onClick={onOpen} className="flex-1 min-w-0 text-left leading-tight">
        <span className="block text-[13px] font-medium text-[#3A3F44] truncate hover:text-[#B8975A]">
          {fullName(g) || "Unnamed guest"}
          {g.plus_one && <span className="ml-1 text-[10px] font-semibold text-[#A8B39B]">+1</span>}
        </span>
        {g.category && <span className="block text-[10px] text-[#3A3F44]/45 truncate">{g.category}</span>}
      </button>

      {g.rsvp_status === "Attending" && <span className="text-[10px] text-[#8E9B80] font-bold" title="Attending">✓</span>}
      {g.rsvp_status === "Declined" && <span className="text-[10px] text-[#B5657A] font-bold" title="Declined">✕</span>}
      {g.invitation_sent && (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#B8975A] shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-label="Invitation sent">
          <rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" />
        </svg>
      )}

      {/* Quick move: always visible on touch, on hover with a mouse */}
      <span className="flex gap-0.5 opacity-100 xl:opacity-0 xl:group-hover:opacity-100 xl:group-focus-within:opacity-100 transition">
        {prevLabel && <QuickBtn label={`Move to ${prevLabel}`} onClick={onPrev}>‹</QuickBtn>}
        {nextLabel && <QuickBtn label={`Move to ${nextLabel}`} onClick={onNext}>›</QuickBtn>}
      </span>

      <span
        className="w-6 h-6 shrink-0 rounded-full bg-white border border-[#E5D3B3] inline-flex items-center justify-center font-display text-[10px] font-semibold text-[#3A3F44]"
        title="Score (out of 20)"
      >
        {g.total_score ?? "-"}
      </span>
    </li>
  );
}

function QuickBtn({ label, onClick, children }: { label: string; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="w-5 h-5 rounded-full text-sm leading-none text-[#3A3F44]/60 hover:text-[#3A3F44] hover:bg-[#E5D3B3]/50 transition"
    >
      {children}
    </button>
  );
}

function Segmented<T extends string>({ label, value, onChange, options }: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: [T, string][];
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="uppercase tracking-wider text-[10px] text-[#A8B39B] font-medium">{label}</span>
      <div className="inline-flex rounded-full border border-[#E5D3B3] bg-white p-0.5">
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            aria-pressed={value === v}
            className={`px-2.5 py-1 rounded-full transition ${value === v ? "bg-[#3A3F44] text-[#FDFBF7]" : "text-[#3A3F44]/60 hover:text-[#3A3F44]"}`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}