export type Side = "Bride" | "Groom" | "Both";
export type RsvpStatus = "Pending" | "Attending" | "Declined";
export type InviteDecision = "must_invite" | "invite" | "debating" | "not_inviting";
export type Tier = "Tier 1" | "Tier 2" | "Tier 3";

export type GradingField =
  | "relationship_closeness"
  | "family_importance"
  | "relationship_longevity"
  | "life_impact";

export interface Guest {
  id: number;
  created_at?: string;
  updated_at?: string;
  first_name: string;
  last_name: string;
  side: Side;
  category: string | null;
  relationship_closeness: number;
  family_importance: number;
  relationship_longevity: number;
  life_impact: number;
  total_score: number | null;
  priority_tier: Tier | string | null;
  location: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  invitation_sent: boolean;
  invitation_date: string | null;
  rsvp_status: RsvpStatus;
  plus_one: boolean;
  plus_one_name: string | null;
  meal_choice: string | null;
  dietary_requirements: string | null;
  table_number: string | number | null;
  seat_number: string | number | null;
  invite_decision: InviteDecision;
}

/** Shape used by the add/edit form. `id` is absent for new guests. */
export type GuestFormData = Omit<Guest, "id" | "total_score" | "priority_tier"> & {
  id?: number;
};

export interface GuestFilters {
  search: string;
  side: Side | "All";
  tier: Tier | "All";
  rsvp: RsvpStatus | "All";
}

export type GuestView = "board" | "list";

export type ActionResult = { ok: true; message?: string } | { ok: false; message: string };
