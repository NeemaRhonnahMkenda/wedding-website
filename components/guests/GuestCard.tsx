"use client";

import { DECISIONS } from "@/lib/guests/constants";
import type { Guest, InviteDecision } from "@/lib/guests/types";
import { fullName } from "@/lib/guests/utils";
import { RsvpPill, ScoreSeal, SidePill, TierPill } from "./Pills";

/** Place-card style guest card. Draggable between groups, with a "Move to" fallback for touch screens. */
export function GuestCard({ guest, onOpen, onMove, draggable = true }: {
  guest: Guest;
  onOpen: (g: Guest) => void;
  onMove: (id: number, decision: InviteDecision) => void;
  draggable?: boolean;
}) {
  return (
    <article
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", String(guest.id));
        e.dataTransfer.effectAllowed = "move";
      }}
      className="group relative bg-white rounded-xl border border-[#E5D3B3]/70 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition p-3.5 cursor-grab active:cursor-grabbing fade-up"
    >
      <div className="absolute inset-1 rounded-lg border border-dashed border-[#E5D3B3]/50 pointer-events-none" />

      <div className="relative flex items-start justify-between gap-3">
        <button type="button" onClick={() => onOpen(guest)} className="text-left min-w-0 flex-1 focus:outline-none">
          <h4 className="font-display text-base font-semibold text-[#3A3F44] truncate group-hover:text-[#B8975A] transition">
            {fullName(guest) || "Unnamed guest"}
          </h4>
          {guest.plus_one && (
            <p className="font-serif-soft italic text-sm text-[#3A3F44]/60 truncate">
              &amp; {guest.plus_one_name || "guest"}
            </p>
          )}
          {guest.category && <p className="text-[11px] text-[#3A3F44]/45 mt-0.5 truncate">{guest.category}</p>}
        </button>
        <ScoreSeal score={guest.total_score} />
      </div>

      <div className="relative flex flex-wrap items-center gap-1.5 mt-3">
        <SidePill side={guest.side} />
        <TierPill tier={guest.priority_tier} />
        {guest.rsvp_status !== "Pending" && <RsvpPill status={guest.rsvp_status} />}
        {guest.invitation_sent && (
          <span className="text-[10px] text-[#B8975A] font-semibold flex items-center gap-1" title="Invitation sent">
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" />
            </svg>
            sent
          </span>
        )}
      </div>

      <div className="relative mt-3 pt-2.5 border-t border-[#E5D3B3]/40 flex items-center justify-between gap-2">
        <label className="sr-only" htmlFor={`move-${guest.id}`}>Move {fullName(guest)} to</label>
        <select
          id={`move-${guest.id}`}
          value={guest.invite_decision}
          onChange={(e) => onMove(guest.id, e.target.value as InviteDecision)}
          onClick={(e) => e.stopPropagation()}
          className="text-[11px] bg-[#FDFBF7] border border-[#E5D3B3] rounded-full px-2.5 py-1 text-[#3A3F44]/70 focus:outline-none focus:ring-2 focus:ring-[#E5D3B3]"
        >
          {DECISIONS.map((d) => (
            <option key={d.id} value={d.id}>{d.label}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onOpen(guest)}
          className="text-[11px] text-[#A8B39B] hover:text-[#3A3F44] font-semibold transition"
        >
          Manage
        </button>
      </div>
    </article>
  );
}
