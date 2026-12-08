import type { Currency, Expense, HeadcountSettings, MoneySettings, Task, Vendor, VendorService } from "./types";

export const CURRENCIES: Currency[] = ["KSH", "TSH"];
export const CURRENCY_LABEL: Record<Currency, string> = { KSH: "KSh", TSH: "TSh" };

/** Default TSH per 1 KSH. Editable on the page; check the current rate before relying on it. */
export const DEFAULT_RATE = 20.4;

/** One category list shared by expenses and vendors, so a vendor can become a budget line. */
export const CATEGORIES = [
  "Venue",
  "Catering",
  "Cake",
  "Drinks",
  "Photography",
  "Videography",
  "Attire",
  "Rings",
  "Hair & Makeup",
  "Floral & Decor",
  "Music / DJ / Band",
  "MC",
  "Planner",
  "Stationery",
  "Favors",
  "Transport",
  "Accommodation",
  "Other",
];

/** Categories usually priced per head; new items in these default to per-guest pricing. */
export const PER_GUEST_CATEGORIES = new Set(["Catering", "Cake", "Drinks", "Favors", "Stationery"]);

export const PAYMENT_STATUSES = ["Unpaid", "Deposit Paid", "Paid in Full"] as const;
export const VENDOR_STATUSES = ["Researching", "Contacted", "Shortlisted", "Booked", "Declined"] as const;
export const TASK_STATUSES = ["To Do", "In Progress", "Completed"] as const;
export const PRIORITIES = ["High", "Medium", "Low"] as const;
export const ASSIGNEES = ["Bride", "Groom", "Both"] as const;
export const MILESTONES = ["12+ Months", "9-11 Months", "6-8 Months", "3-5 Months", "1-2 Months", "Week Of", "Day Of"];

export const DEFAULT_HEADCOUNT: HeadcountSettings = { includePlusOnes: false };
export const DEFAULT_MONEY: MoneySettings = { view: "KSH", rate: DEFAULT_RATE };

export const newExpense = (currency: Currency, category = "Venue"): Expense => ({
  category,
  item_name: "",
  currency,
  pricing_type: PER_GUEST_CATEGORIES.has(category) ? "per_guest" : "fixed",
  unit_price: 0,
  guest_count_override: null,
  estimated_cost: 0,
  actual_cost: 0,
  paid_amount: 0,
  payment_status: "Unpaid",
  due_date: "",
  notes: "",
  vendor_id: null,
});

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s${Date.now()}${Math.random().toString(36).slice(2)}`;

export const newService = (category = "Venue"): VendorService => ({
  id: uid(),
  category,
  label: "",
  pricing_type: PER_GUEST_CATEGORIES.has(category) ? "per_guest" : "fixed",
  quoted_price: 0,
  final_price: 0,
});

/** Categories offered as one-tap chips when adding services to a vendor. */
export const QUICK_SERVICES = ["Venue", "Catering", "Drinks", "Floral & Decor", "Cake", "Music / DJ / Band", "MC"];

export const newVendor = (currency: Currency, category = "Venue"): Vendor => ({
  name: "",
  category,
  contact_person: "",
  phone: "",
  email: "",
  website: "",
  currency,
  status: "Researching",
  services: [newService(category)],
  capacity: null,
  contract_signed: false,
  rating: null,
  notes: "",
});

export const newTask = (): Task => ({
  task_name: "",
  category: "3-5 Months",
  due_date: "",
  assigned_to: "Both",
  status: "To Do",
  priority: "Medium",
  notes: "",
});
