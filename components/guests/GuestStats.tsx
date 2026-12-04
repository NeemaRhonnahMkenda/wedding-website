"use client";

import { DECISIONS } from "@/lib/guests/constants";
import type { GuestStatsData } from "@/lib/guests/utils";

/**
 * Guest count settings.
 * For now the count is Must Invite guests only, without plus ones.
 * Set INCLUDE_PLUS_ONES to true when you're ready to count plus ones.
 */
const INCLUDE_PLUS_ONES = false;

/** Headcount vs venue capacity, plus a count for each invite group and RSVP progress. */
export function GuestStats({ stats, capacity, onCapacityChange }: {
  stats: GuestStatsData;
  capacity: number;
  onCapacityChange: (n: number) => void;
}) {
  const must = stats.byDecision.must_invite;
  const plusOnes = must.people - must.entries;
  const guestCount = INCLUDE_PLUS_ONES ? must.people : must.entries;

  const pct = capacity > 0 ? Math.min(100, Math.round((guestCount / capacity) * 100)) : 0;
  const over = guestCount - capacity;

  return (
    <section className="grid gap-4 lg:grid-cols-3 mb-6">
      {/* Capacity card */}
      <div className="lg:col-span-2 relative bg-white rounded-2xl border border-[#E5D3B3]/70 shadow-sm p-5 md:p-6 overflow-hidden">
        <div className="absolute inset-1.5 rounded-xl border border-[#E5D3B3]/40 pointer-events-none" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-script text-2xl text-[#B8975A] leading-none">the guest count</p>
            <p className="font-display text-4xl text-[#3A3F44] mt-1">
              {guestCount}
              <span className="text-xl text-[#3A3F44]/40"> / {capacity}</span>
            </p>
            <p className="text-xs text-[#3A3F44]/55 mt-1">
              {INCLUDE_PLUS_ONES
                ? "Must Invite guests, plus ones included"
                : "Must Invite guests only (plus ones not counted yet)"}
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#3A3F44]/60">
            Venue capacity
            <input
              type="number"
              min={0}
              value={capacity}
              onChange={(e) => onCapacityChange(Math.max(0, Number(e.target.value) || 0))}
              className="w-20 bg-[#FDFBF7] border border-[#E5D3B3] rounded-full px-3 py-1.5 text-center text-[#3A3F44] focus:outline-none focus:ring-2 focus:ring-[#E5D3B3]"
            />
          </label>
        </div>

        <div className="relative mt-5 h-3 rounded-full bg-[#FDFBF7] border border-[#E5D3B3]/70 overflow-hidden" aria-hidden>
          <div className="absolute inset-y-0 left-0 bg-[#B8975A]/80 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="relative mt-2 flex flex-wrap justify-between gap-2 text-[11px] text-[#3A3F44]/60">
          <span className="flex items-center gap-3">
            <Legend color="#B8975A" label={`Must invite: ${guestCount}`} />
            {!INCLUDE_PLUS_ONES && plusOnes > 0 && (
              <span className="text-[#3A3F44]/45">+{plusOnes} plus {plusOnes === 1 ? "one" : "ones"} not counted</span>
            )}
          </span>
          {over > 0 ? (
            <span className="font-semibold text-[#B5657A]">{over} over capacity</span>
          ) : (
            <span>{capacity - guestCount} seats to spare</span>
          )}
        </div>
      </div>

      {/* RSVP card */}
      <div className="bg-white rounded-2xl border border-[#E5D3B3]/70 shadow-sm p-5 md:p-6">
        <p className="font-script text-2xl text-[#A8B39B] leading-none">kindly reply</p>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <Stat label="Attending" value={stats.attendingPeople} />
          <Stat label="Awaiting reply" value={stats.pending} />
          <Stat label="Invites sent" value={`${stats.invitationsSent}/${stats.invitedEntries}`} />
          <Stat label="Declined" value={stats.declined} />
        </dl>
      </div>

      {/* Group strip */}
      <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-3">
        {DECISIONS.map((d) => {
          const group = stats.byDecision[d.id];
          return (
            <div
              key={d.id}
              className="rounded-xl border px-4 py-3 flex items-center justify-between"
              style={{ background: d.tint, borderColor: `${d.accent}40` }}
            >
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: d.accent }}>{d.label}</p>
                <p className="text-[11px] text-[#3A3F44]/50">
                  {INCLUDE_PLUS_ONES ? `${group.entries} entries` : `${group.people - group.entries} plus ones not counted`}
                </p>
              </div>
              <p className="font-display text-2xl text-[#3A3F44]">{INCLUDE_PLUS_ONES ? group.people : group.entries}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="bg-[#FDFBF7] rounded-lg border border-[#E5D3B3]/50 px-3 py-2">
      <dt className="text-[10px] uppercase tracking-wider text-[#A8B39B] font-medium">{label}</dt>
      <dd className="font-display text-xl text-[#3A3F44]">{value}</dd>
    </div>
  );
}