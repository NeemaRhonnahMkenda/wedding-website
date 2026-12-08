export type Currency = "KSH" | "TSH";
export type PricingType = "fixed" | "per_guest";
export type PaymentStatus = "Unpaid" | "Deposit Paid" | "Paid in Full";
export type VendorStatus = "Researching" | "Contacted" | "Shortlisted" | "Booked" | "Declined";
export type TaskStatus = "To Do" | "In Progress" | "Completed";
export type Priority = "High" | "Medium" | "Low";
export type Assignee = "Bride" | "Groom" | "Both";


export interface Expense {
  id?: number;
  category: string;
  item_name: string;
  /** "KSH" | "TSH". Older rows may still say "USD"; those are flagged, not counted. */
  currency: string;
  pricing_type: PricingType;
  /** Price per guest when pricing_type is per_guest. */
  unit_price: number;
  /** Optional fixed guest number for this item (e.g. catering for 120). Null = planning headcount. */
  guest_count_override: number | null;
  estimated_cost: number;
  actual_cost: number;
  paid_amount: number;
  payment_status: PaymentStatus | string;
  due_date: string | null;
  notes: string | null;
  vendor_id: number | null;
}

/** One priced thing a vendor provides (venue hire, food, decor...). Stored as JSON on the vendor. */
export interface VendorService {
  id: string;
  category: string;
  /** Optional detail, e.g. "Buffet, 3 mains". */
  label: string;
  pricing_type: PricingType;
  /** Per guest when pricing_type is per_guest, otherwise the total. */
  quoted_price: number;
  final_price: number;
}

export interface Vendor {
  id?: number;
  name: string;
  /** Primary category (first service). Kept for older rows and sorting. */
  category: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  currency: string;
  status: VendorStatus | string;
  /** Everything this vendor provides, each priced separately. */
  services: VendorService[];
  /** Legacy single-price fields from before services existed. Read once, then superseded. */
  pricing_type?: PricingType;
  quoted_price?: number;
  final_price?: number;
  /** Max guests (venues). Null when not relevant. */
  capacity: number | null;
  contract_signed: boolean;
  rating: number | null;
  notes: string | null;
}

export interface Task {
  id?: number;
  task_name: string;
  category: string;
  due_date: string | null;
  assigned_to: Assignee | string;
  status: TaskStatus | string;
  priority: Priority | string;
  notes: string | null;
}

export interface GuestCounts {
  must: number;
  mustPlusOnes: number;
  /** Not used for planning; shown for context only. */
  hoping: number;
  debating: number;
}

export interface HeadcountSettings {
  /** Planning always uses Must Invite guests; this only adds their plus ones. */
  includePlusOnes: boolean;
}

export interface MoneySettings {
  view: Currency;
  /** Tanzanian shillings per 1 Kenyan shilling. */
  rate: number;
}

/** Everything a planning component needs to price things. */
export interface PlanningContext {
  money: MoneySettings;
  headcount: number;
}

export type PlanningTable = "wedding_expenses" | "wedding_vendors" | "wedding_tasks";
export type ActionResult = { ok: true } | { ok: false; message: string };
