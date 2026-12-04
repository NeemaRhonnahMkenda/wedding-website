"use client";

import { useState } from "react";
import { DECISIONS } from "@/lib/guests/constants";
import type { Guest, InviteDecision } from "@/lib/guests/types";
import { fullName, groupByDecision, headcount } from "@/lib/guests/utils";
import { GuestCard } from "./GuestCard";
import { RsvpPill, ScoreSeal, SidePill, TierPill } from "./Pills";

/** The full list, split into collapsible sections by invite decision. */
export function GuestList({ guests, onOpen, onMove }: {
  guests: Guest[];
  onOpen: (g: Guest) => void;
  onMove: (id: number, decision: InviteDecision) => void;
}) {
  const groups = groupByDecision(guests);
  const [collapsed, setCollapsed] = useState<Partial<Record<InviteDecision, boolean>>>({ not_inviting: true });

  return (
    <div className="space-y-6">
      {DECISIONS.map((d) => {
        const list = groups[d.id];
        const isCollapsed = !!collapsed[d.id];
        const people = list.reduce((n, g) => n + headcount(g), 0);
        return (
          <section key={d.id} className="rounded-2xl border bg-white shadow-sm overflow-hidden" style={{ borderColor: `${d.accent}40` }}>
            <button
              type="button"
              onClick={() => setCollapsed((c) => ({ ...c, [d.id]: !isCollapsed }))}
              aria-expanded={!isCollapsed}
              className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
              style={{ background: d.tint }}
            >
              <div className="flex items-baseline gap-3 flex-wrap">
                <h2 className="font-display text-xl font-semibold text-[#3A3F44]">{d.label}</h2>
                <span className="font-script text-lg" style={{ color: d.accent }}>{d.script}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs text-[#3A3F44]/60">{list.length} entries · {people} people</span>
                <svg viewBox="0 0 24 24" className={`w-4 h-4 transition ${isCollapsed ? "" : "rotate-180"}`} fill="none" stroke={d.accent} strokeWidth="2" aria-hidden>
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>
            </button>

            {!isCollapsed && (
              list.length === 0 ? (
                <p className="text-center font-serif-soft italic text-[#3A3F44]/40 py-8">No one here yet</p>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="hidden lg:block overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="text-[#3A3F44]/70 border-b border-[#E5D3B3]/60">
                        <tr>
                          {["Name", "Side", "Tier", "Score", "Plus one", "RSVP", "Invite", "Table", "Meal / Dietary", "Group", ""].map((h, i) => (
                            <th key={i} className={`py-3 px-3 font-display font-medium whitespace-nowrap ${h === "Score" || h === "Table" ? "text-center" : "text-left"} ${i === 0 ? "pl-5" : ""}`}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {list.map((g, idx) => (
                          <tr key={g.id} className={`border-b border-[#E5D3B3]/30 hover:bg-[#E5D3B3]/10 transition ${idx % 2 ? "bg-[#FDFBF7]/60" : ""}`}>
                            <td className="py-3 pl-5 pr-3 whitespace-nowrap">
                              <button onClick={() => onOpen(g)} className="font-semibold text-[#3A3F44] hover:text-[#B8975A] transition text-left">
                                {fullName(g)}
                              </button>
                              {g.category && <div className="text-[10px] text-[#3A3F44]/45">{g.category}</div>}
                            </td>
                            <td className="py-3 px-3"><SidePill side={g.side} /></td>
                            <td className="py-3 px-3"><TierPill tier={g.priority_tier} /></td>
                            <td className="py-3 px-3 text-center"><ScoreSeal score={g.total_score} /></td>
                            <td className="py-3 px-3 whitespace-nowrap text-[#3A3F44]/70">
                              {g.plus_one ? <span className="text-[#A8B39B] font-medium">{g.plus_one_name || "Yes (unnamed)"}</span> : "No"}
                            </td>
                            <td className="py-3 px-3"><RsvpPill status={g.rsvp_status} /></td>
                            <td className="py-3 px-3 whitespace-nowrap text-[#3A3F44]/70">{g.invitation_sent ? "Sent" : "Not yet"}</td>
                            <td className="py-3 px-3 text-center font-medium">{g.table_number || "-"}</td>
                            <td className="py-3 px-3 text-[#3A3F44]/70 max-w-[160px] truncate">
                              {[g.meal_choice, g.dietary_requirements && `(${g.dietary_requirements})`].filter(Boolean).join(" ") || "-"}
                            </td>
                            <td className="py-3 px-3">
                              <select
                                aria-label={`Move ${fullName(g)} to`}
                                value={g.invite_decision}
                                onChange={(e) => onMove(g.id, e.target.value as InviteDecision)}
                                className="text-[11px] bg-[#FDFBF7] border border-[#E5D3B3] rounded-full px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-[#E5D3B3]"
                              >
                                {DECISIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                              </select>
                            </td>
                            <td className="py-3 pr-5 pl-3 text-right">
                              <button onClick={() => onOpen(g)} className="text-[#A8B39B] hover:text-[#3A3F44] transition font-medium bg-[#A8B39B]/10 px-3 py-1.5 rounded-md">
                                Manage
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile cards */}
                  <div className="lg:hidden grid sm:grid-cols-2 gap-3 p-4">
                    {list.map((g) => (
                      <GuestCard key={g.id} guest={g} onOpen={onOpen} onMove={onMove} draggable={false} />
                    ))}
                  </div>
                </>
              )
            )}
          </section>
        );
      })}
    </div>
  );
}
