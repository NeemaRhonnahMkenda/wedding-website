import { DECISION_BY_ID, DECISIONS } from "./constants";
import type { Guest, GuestFilters, GuestFormData, InviteDecision, Tier } from "./types";

type Gradeable = Pick<
  GuestFormData,
  "relationship_closeness" | "family_importance" | "relationship_longevity" | "life_impact"
>;

export function computeScore(g: Gradeable): number {
  return (
    (Number(g.relationship_closeness) || 0) +
    (Number(g.family_importance) || 0) +
    (Number(g.relationship_longevity) || 0) +
    (Number(g.life_impact) || 0)
  );
}

export function tierFromScore(score: number): Tier {
  if (score >= 16) return "Tier 1";
  if (score >= 12) return "Tier 2";
  return "Tier 3";
}

/** What the grading suggests. Never suggests "not inviting": that call is always yours. */
export function suggestedDecision(score: number): InviteDecision {
  const tier = tierFromScore(score);
  if (tier === "Tier 1") return "must_invite";
  if (tier === "Tier 2") return "invite";
  return "debating";
}

export const fullName = (g: Pick<Guest, "first_name" | "last_name">) =>
  `${g.first_name ?? ""} ${g.last_name ?? ""}`.trim();

/** People this entry brings: the guest plus any plus-one. */
export const headcount = (g: Pick<Guest, "plus_one">) => (g.plus_one ? 2 : 1);

const isDecision = (v: unknown): v is InviteDecision =>
  typeof v === "string" && v in DECISION_BY_ID;

/** Fill gaps in rows from the database (older rows, missing column before migration). */
export function normalizeGuest(row: Record<string, unknown>): Guest {
  const g = row as unknown as Guest;
  const score = g.total_score ?? computeScore(g);
  return {
    ...g,
    total_score: score,
    priority_tier: g.priority_tier ?? tierFromScore(score),
    rsvp_status: g.rsvp_status ?? "Pending",
    invite_decision: isDecision(g.invite_decision) ? g.invite_decision : "debating",
  };
}

export function toFormData(g: Guest): GuestFormData {
  const { total_score: _s, priority_tier: _t, ...rest } = g;
  void _s;
  void _t;
  return rest;
}

const NULLABLE_WHEN_EMPTY = ["invitation_date", "table_number", "seat_number"] as const;

/** Build the row sent to Supabase, with score and tier recalculated. */
export function toPayload(form: GuestFormData) {
  const { id: _id, created_at: _c, updated_at: _u, ...data } = form;
  void _id;
  void _c;
  void _u;
  const score = computeScore(data);
  const payload: Record<string, unknown> = {
    ...data,
    first_name: data.first_name.trim(),
    last_name: data.last_name.trim(),
    plus_one_name: data.plus_one ? data.plus_one_name : null,
    total_score: score,
    priority_tier: tierFromScore(score),
  };
  for (const key of NULLABLE_WHEN_EMPTY) {
    if (payload[key] === "" || payload[key] === undefined) payload[key] = null;
  }
  return payload;
}

export function filterGuests(guests: Guest[], f: GuestFilters): Guest[] {
  const q = f.search.trim().toLowerCase();
  return guests.filter((g) => {
    if (f.side !== "All" && g.side !== f.side) return false;
    if (f.tier !== "All" && g.priority_tier !== f.tier) return false;
    if (f.rsvp !== "All" && g.rsvp_status !== f.rsvp) return false;
    if (!q) return true;
    return [
      g.first_name,
      g.last_name,
      fullName(g),
      g.plus_one_name,
      g.category,
      g.location,
      g.notes,
      g.side,
      g.priority_tier,
      g.rsvp_status,
      DECISION_BY_ID[g.invite_decision]?.label,
    ].some((v) => v?.toString().toLowerCase().includes(q));
  });
}

/** Highest score first, then alphabetical. */
export function sortGuests(guests: Guest[]): Guest[] {
  return [...guests].sort(
    (a, b) => (b.total_score ?? 0) - (a.total_score ?? 0) || fullName(a).localeCompare(fullName(b))
  );
}

export function groupByDecision(guests: Guest[]) {
  const groups = Object.fromEntries(DECISIONS.map((d) => [d.id, [] as Guest[]])) as Record<
    InviteDecision,
    Guest[]
  >;
  for (const g of sortGuests(guests)) groups[g.invite_decision].push(g);
  return groups;
}

export function computeStats(guests: Guest[]) {
  const byDecision = Object.fromEntries(
    DECISIONS.map((d) => {
      const list = guests.filter((g) => g.invite_decision === d.id);
      return [d.id, { entries: list.length, people: list.reduce((n, g) => n + headcount(g), 0) }];
    })
  ) as Record<InviteDecision, { entries: number; people: number }>;

  const invitedList = guests.filter((g) => DECISION_BY_ID[g.invite_decision].invited);
  const attending = guests.filter((g) => g.rsvp_status === "Attending");

  return {
    total: guests.length,
    byDecision,
    mustInvitePeople: byDecision.must_invite.people,
    invitedPeople: invitedList.reduce((n, g) => n + headcount(g), 0),
    invitationsSent: invitedList.filter((g) => g.invitation_sent).length,
    invitedEntries: invitedList.length,
    attendingPeople: attending.reduce((n, g) => n + headcount(g), 0),
    pending: invitedList.filter((g) => g.rsvp_status === "Pending").length,
    declined: guests.filter((g) => g.rsvp_status === "Declined").length,
  };
}

export type GuestStatsData = ReturnType<typeof computeStats>;

/** Turn raw Postgres errors into something actionable. */
export function friendlyError(message: string): string {
  if (/invite_decision/i.test(message)) {
    return "The invite_decision column is missing. Run supabase/migrations/20261204_guest_invite_decision.sql in Supabase.";
  }
  return message;
}
