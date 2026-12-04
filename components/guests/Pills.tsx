import { DECISION_BY_ID } from "@/lib/guests/constants";
import type { InviteDecision } from "@/lib/guests/types";

const pillBase = "inline-block rounded-full text-[10px] font-semibold border whitespace-nowrap";

export function DecisionPill({ decision }: { decision: InviteDecision }) {
  const d = DECISION_BY_ID[decision];
  return (
    <span
      className={`${pillBase} px-2.5 py-0.5`}
      style={{ background: d.tint, color: d.accent, borderColor: `${d.accent}55` }}
    >
      {d.label}
    </span>
  );
}

export function TierPill({ tier }: { tier?: string | null }) {
  if (!tier) return <span className="text-[#3A3F44]/40">-</span>;
  const t = tier.toLowerCase();
  let classes = "bg-white text-[#3A3F44]/60 border-[#E5D3B3]";
  if (t.includes("tier 1")) classes = "bg-[#E5D3B3] text-[#3A3F44] border-transparent";
  else if (t.includes("tier 2")) classes = "bg-[#A8B39B]/30 text-[#3A3F44] border-[#A8B39B]/50";
  else if (t.includes("tier 3")) classes = "bg-[#C9B6E4]/30 text-[#3A3F44] border-[#C9B6E4]/50";
  return <span className={`${pillBase} px-2 py-0.5 ${classes}`}>{tier}</span>;
}

export function RsvpPill({ status }: { status?: string | null }) {
  const label = status || "Pending";
  const s = label.toLowerCase();
  let classes = "bg-white text-[#3A3F44]/60 border-[#E5D3B3]";
  if (s === "attending") classes = "bg-[#A8B39B]/20 text-[#3A3F44] border-[#A8B39B]/40";
  else if (s === "declined") classes = "bg-[#3A3F44]/10 text-[#3A3F44]/70 border-[#3A3F44]/20";
  return <span className={`${pillBase} px-2.5 py-1 font-bold uppercase tracking-wider ${classes}`}>{label}</span>;
}

export function SidePill({ side }: { side?: string | null }) {
  if (!side) return <span className="text-[#3A3F44]/40">-</span>;
  const s = side.toLowerCase();
  const classes = s.includes("groom")
    ? "bg-[#A8B39B]/20 text-[#3A3F44] border-[#A8B39B]/40"
    : s.includes("bride")
      ? "bg-[#C9B6E4]/20 text-[#3A3F44] border-[#C9B6E4]/40"
      : "bg-transparent text-[#3A3F44]/60 border-[#E5D3B3]";
  return <span className={`${pillBase} px-2 py-0.5 ${classes}`}>{side}</span>;
}

/** Wax-seal style score badge. */
export function ScoreSeal({ score, size = "sm" }: { score?: number | null; size?: "sm" | "lg" }) {
  const dims = size === "lg" ? "w-12 h-12 text-base" : "w-7 h-7 text-[11px]";
  return (
    <div
      className={`inline-flex items-center justify-center rounded-full bg-white border border-[#E5D3B3] shadow-sm ring-2 ring-[#E5D3B3]/30 ring-offset-1 ${dims}`}
      title="Guest score (out of 20)"
    >
      <span className="font-display font-semibold text-[#3A3F44]">{score ?? "-"}</span>
    </div>
  );
}
