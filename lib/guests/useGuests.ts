"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { GUEST_TABLE } from "./constants";
import type { ActionResult, Guest, GuestFormData, InviteDecision } from "./types";
import { friendlyError, normalizeGuest, suggestedDecision, toPayload } from "./utils";

/** All guest-list data access: load, realtime sync, save, delete, move between groups. */
export function useGuests() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from(GUEST_TABLE)
      .select("*")
      .order("id", { ascending: true });
    if (error) {
      console.error(error);
      setLoadError(friendlyError(error.message));
    } else {
      setGuests((data ?? []).map(normalizeGuest));
      setLoadError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // load() only sets state after awaiting Supabase, so this is not a synchronous cascade.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const channel = supabase
      .channel("guest-list")
      .on("postgres_changes", { event: "*", schema: "public", table: GUEST_TABLE }, () => {
        void load();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load]);

  const saveGuest = useCallback(
    async (form: GuestFormData): Promise<ActionResult> => {
      const payload = toPayload(form);
      const { error } = form.id
        ? await supabase.from(GUEST_TABLE).update(payload).eq("id", form.id)
        : await supabase.from(GUEST_TABLE).insert([payload]);
      if (error) {
        console.error(error);
        return { ok: false, message: friendlyError(error.message) };
      }
      await load();
      return { ok: true };
    },
    [load]
  );

  const deleteGuest = useCallback(
    async (id: number): Promise<ActionResult> => {
      const { error } = await supabase.from(GUEST_TABLE).delete().eq("id", id);
      if (error) {
        console.error(error);
        return { ok: false, message: friendlyError(error.message) };
      }
      setGuests((prev) => prev.filter((g) => g.id !== id));
      return { ok: true };
    },
    []
  );

  /** Optimistic move between groups; rolls back on failure. */
  const moveGuest = useCallback(
    async (id: number, decision: InviteDecision): Promise<ActionResult> => {
      const before = guests.find((g) => g.id === id);
      if (!before || before.invite_decision === decision) return { ok: true };
      setGuests((prev) => prev.map((g) => (g.id === id ? { ...g, invite_decision: decision } : g)));
      const { error } = await supabase
        .from(GUEST_TABLE)
        .update({ invite_decision: decision })
        .eq("id", id);
      if (error) {
        console.error(error);
        setGuests((prev) =>
          prev.map((g) => (g.id === id ? { ...g, invite_decision: before.invite_decision } : g))
        );
        return { ok: false, message: friendlyError(error.message) };
      }
      return { ok: true };
    },
    [guests]
  );

  /** Move every "Still debating" guest whose grading clearly places them into that group. */
  const applySuggestions = useCallback(async (): Promise<ActionResult> => {
    const moves: Partial<Record<InviteDecision, number[]>> = {};
    for (const g of guests) {
      if (g.invite_decision !== "debating") continue;
      const s = suggestedDecision(g.total_score ?? 0);
      if (s !== "debating") (moves[s] ??= []).push(g.id);
    }
    const entries = Object.entries(moves) as [InviteDecision, number[]][];
    const moved = entries.reduce((n, [, ids]) => n + ids.length, 0);
    if (moved === 0) return { ok: true, message: "Nothing to sort: no undecided guests score high enough." };

    const results = await Promise.all(
      entries.map(([decision, ids]) =>
        supabase.from(GUEST_TABLE).update({ invite_decision: decision }).in("id", ids)
      )
    );
    const failed = results.find((r) => r.error);
    await load();
    if (failed?.error) return { ok: false, message: friendlyError(failed.error.message) };
    return { ok: true, message: `Sorted ${moved} undecided ${moved === 1 ? "guest" : "guests"} by their grading.` };
  }, [guests, load]);

  return { guests, loading, loadError, reload: load, saveGuest, deleteGuest, moveGuest, applySuggestions };
}
