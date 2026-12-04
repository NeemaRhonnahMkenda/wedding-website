import type { GradingField, GuestFilters, GuestFormData, InviteDecision } from "./types";

export const GUEST_TABLE = "guest_list";

/** Wedding palette, shared by every guest component. */
export const palette = {
  ivory: "#FDFBF7",
  ink: "#3A3F44",
  champagne: "#E5D3B3",
  gold: "#B8975A",
  sage: "#A8B39B",
  lilac: "#C9B6E4",
  rose: "#B5657A",
} as const;

export interface DecisionConfig {
  id: InviteDecision;
  label: string;
  script: string;
  description: string;
  accent: string;
  tint: string;
  /** Counts toward the projected invited headcount. */
  invited: boolean;
}

export const DECISIONS: DecisionConfig[] = [
  {
    id: "must_invite",
    label: "Must Invite",
    script: "our nearest & dearest",
    description: "Non-negotiable. They are on the list.",
    accent: "#B8975A",
    tint: "#F7F0E2",
    invited: true,
  },
  {
    id: "invite",
    label: "Hoping to Invite",
    script: "if the numbers allow",
    description: "We want them there, space permitting.",
    accent: "#8E9B80",
    tint: "#EFF2EB",
    invited: true,
  },
  {
    id: "debating",
    label: "Still Debating",
    script: "let's talk it over",
    description: "Undecided. Revisit together.",
    accent: "#9C86C2",
    tint: "#F3EFF9",
    invited: false,
  },
  {
    id: "not_inviting",
    label: "Not This Time",
    script: "with love, from afar",
    description: "Not on this guest list.",
    accent: "#A8848C",
    tint: "#F6EFF0",
    invited: false,
  },
];

export const DECISION_BY_ID = Object.fromEntries(DECISIONS.map((d) => [d.id, d])) as Record<
  InviteDecision,
  DecisionConfig
>;

export const GRADING_FIELDS: { name: GradingField; label: string; hint: string }[] = [
  { name: "relationship_closeness", label: "Closeness", hint: "How close are we today?" },
  { name: "family_importance", label: "Family", hint: "How much does family expect them?" },
  { name: "relationship_longevity", label: "Longevity", hint: "How long have we known them?" },
  { name: "life_impact", label: "Impact", hint: "How much have they shaped our lives?" },
];

export const SIDES = ["Bride", "Groom", "Both"] as const;
export const RSVP_STATUSES = ["Pending", "Attending", "Declined"] as const;
export const TIERS = ["Tier 1", "Tier 2", "Tier 3"] as const;

export const DEFAULT_FILTERS: GuestFilters = { search: "", side: "All", tier: "All", rsvp: "All" };

export const DEFAULT_CAPACITY = 150;

export const EMPTY_GUEST: GuestFormData = {
  first_name: "",
  last_name: "",
  side: "Bride",
  category: "Family",
  relationship_closeness: 3,
  family_importance: 3,
  relationship_longevity: 3,
  life_impact: 3,
  location: "",
  phone: "",
  email: "",
  notes: "",
  invitation_sent: false,
  invitation_date: "",
  rsvp_status: "Pending",
  plus_one: false,
  plus_one_name: "",
  meal_choice: "",
  dietary_requirements: "",
  table_number: "",
  seat_number: "",
  invite_decision: "debating",
};
