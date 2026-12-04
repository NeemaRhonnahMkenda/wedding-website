"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DecisionBoard,
  GuestFormModal,
  GuestList,
  GuestStats,
  GuestToolbar,
  GuestsTheme,
  Laurel,
  PageHeader,
  Toast,
  useToast,
} from "@/components/guests";
import { DEFAULT_CAPACITY, DEFAULT_FILTERS, DECISION_BY_ID, EMPTY_GUEST } from "@/lib/guests/constants";
import type { Guest, GuestFilters, GuestFormData, GuestView, InviteDecision } from "@/lib/guests/types";
import { useGuests } from "@/lib/guests/useGuests";
import { computeStats, filterGuests, toFormData } from "@/lib/guests/utils";

const CAPACITY_KEY = "guest-list:capacity";
const VIEW_KEY = "guest-list:view";

export default function GuestsPage() {
  const { guests, loading, loadError, saveGuest, deleteGuest, moveGuest, applySuggestions } = useGuests();
  const { toast, showToast } = useToast();

  const [filters, setFilters] = useState<GuestFilters>(DEFAULT_FILTERS);
  const [view, setView] = useState<GuestView>("board");
  const [capacity, setCapacity] = useState(DEFAULT_CAPACITY);
  const [editing, setEditing] = useState<GuestFormData | null>(null);
  const [sorting, setSorting] = useState(false);

  // Restore per-browser preferences after mount (avoids hydration mismatch).
  useEffect(() => {
    try {
      const c = Number(localStorage.getItem(CAPACITY_KEY));
      const v = localStorage.getItem(VIEW_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (c > 0) setCapacity(c);
      if (v === "board" || v === "list") setView(v);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const persist = (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage unavailable */
    }
  };

  const filtered = useMemo(() => filterGuests(guests, filters), [guests, filters]);
  const stats = useMemo(() => computeStats(guests), [guests]);

  const openNew = (decision: InviteDecision = "debating") => setEditing({ ...EMPTY_GUEST, invite_decision: decision });
  const openEdit = (g: Guest) => setEditing(toFormData(g));
  const closeModal = useCallback(() => setEditing(null), []);

  const handleMove = async (id: number, decision: InviteDecision) => {
    const res = await moveGuest(id, decision);
    if (!res.ok) showToast(res.message, "error");
    else {
      const g = guests.find((x) => x.id === id);
      if (g && g.invite_decision !== decision) showToast(`${g.first_name} moved to ${DECISION_BY_ID[decision].label}.`);
    }
  };

  const handleSave = async (form: GuestFormData) => {
    const res = await saveGuest(form);
    if (res.ok) {
      showToast(form.id ? "Guest updated." : `${form.first_name} added to the list!`);
      setEditing(null);
    }
    return res;
  };

  const handleDelete = async (id: number) => {
    const res = await deleteGuest(id);
    if (res.ok) {
      showToast("Guest removed.");
      setEditing(null);
    }
    return res;
  };

  const handleSortUndecided = async () => {
    setSorting(true);
    const res = await applySuggestions();
    setSorting(false);
    showToast(res.message ?? "Done.", res.ok ? "success" : "error");
  };

  return (
    <main className="paper-texture min-h-screen text-[#3A3F44] p-4 md:p-6 lg:p-8 overflow-x-hidden font-body selection:bg-[#E5D3B3] selection:text-[#3A3F44]">
      <GuestsTheme />
      <Toast toast={toast} />

      <div className="w-full max-w-[1600px] mx-auto">
        <PageHeader
          eyebrow="with love, always"
          title="Our Guest List"
          subtitle="Who we can't imagine the day without"
        />

        <GuestStats
          stats={stats}
          capacity={capacity}
          onCapacityChange={(n) => {
            setCapacity(n);
            persist(CAPACITY_KEY, String(n));
          }}
        />

        <GuestToolbar
          filters={filters}
          onFiltersChange={setFilters}
          view={view}
          onViewChange={(v) => {
            setView(v);
            persist(VIEW_KEY, v);
          }}
          onAdd={() => openNew()}
          onSortUndecided={handleSortUndecided}
          resultCount={filtered.length}
          sorting={sorting}
        />

        {loadError && (
          <p className="mb-6 text-sm text-[#B5657A] bg-[#B5657A]/10 border border-[#B5657A]/30 rounded-xl px-4 py-3">
            Could not load guests: {loadError}
          </p>
        )}

        {loading ? (
          <div className="text-center py-20">
            <p className="font-display text-xl text-[#C9B6E4] animate-pulse">Gathering your guests...</p>
          </div>
        ) : guests.length === 0 ? (
          <div className="bg-white rounded-3xl shadow-sm border border-[#E5D3B3]/60 p-12 text-center">
            <div className="flex justify-center"><Laurel /></div>
            <h2 className="font-display text-3xl font-semibold mt-3">The list begins here</h2>
            <p className="font-serif-soft italic text-[#3A3F44]/60 mt-2">Add the first person you can&apos;t imagine the day without.</p>
            <button onClick={() => openNew()} className="mt-6 bg-[#3A3F44] text-[#FDFBF7] rounded-full px-8 py-2.5 font-semibold border border-[#E5D3B3]">
              + Add Guest
            </button>
          </div>
        ) : view === "board" ? (
          <DecisionBoard guests={filtered} onOpen={openEdit} onMove={handleMove} onAddTo={openNew} />
        ) : (
          <GuestList guests={filtered} onOpen={openEdit} onMove={handleMove} />
        )}
      </div>

      {editing && (
        <GuestFormModal
          key={editing.id ?? "new"}
          initial={editing}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={closeModal}
        />
      )}
    </main>
  );
}
