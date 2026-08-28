"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type TabType = "budget" | "vendors" | "tasks";

export default function PlanningPage() {
  const [activeTab, setActiveTab] = useState<TabType>("budget");
  const [loading, setLoading] = useState(true);
  const [viewCurrency, setViewCurrency] = useState("KSH"); // Dashboard toggle

  // Data States
  const [expenses, setExpenses] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);

  // Modals
  const [modalType, setModalType] = useState<"expense" | "vendor" | "task" | null>(null);
  const [formData, setFormData] = useState<any>({});
  const [isSaving, setIsSaving] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Data Loaders
  async function loadAllData() {
    setLoading(true);
    const [expRes, venRes, taskRes] = await Promise.all([
      supabase.from("wedding_expenses").select("*").order("id", { ascending: true }),
      supabase.from("wedding_vendors").select("*").order("id", { ascending: true }),
      supabase.from("wedding_tasks").select("*").order("due_date", { ascending: true }),
    ]);

    if (expRes.data) setExpenses(expRes.data);
    if (venRes.data) setVendors(venRes.data);
    if (taskRes.data) setTasks(taskRes.data);

    setLoading(false);
  }

  useEffect(() => {
    loadAllData();

    const channel = supabase
      .channel("wedding-planning-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "wedding_expenses" }, () => loadAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "wedding_vendors" }, () => loadAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "wedding_tasks" }, () => loadAllData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Budget Calculations - Filtered by the selected Dashboard Currency
  const budgetStats = useMemo(() => {
    const filteredExpenses = expenses.filter(e => (e.currency || "KSH") === viewCurrency);
    const estimated = filteredExpenses.reduce((acc, curr) => acc + (Number(curr.estimated_cost) || 0), 0);
    const actual = filteredExpenses.reduce((acc, curr) => acc + (Number(curr.actual_cost) || 0), 0);
    const paid = filteredExpenses.reduce((acc, curr) => acc + (Number(curr.paid_amount) || 0), 0);
    const remaining = (actual > 0 ? actual : estimated) - paid;
    return { estimated, actual, paid, remaining };
  }, [expenses, viewCurrency]);

  // Form Handlers
  const handleOpenAdd = (type: "expense" | "vendor" | "task") => {
    if (type === "expense") {
      setFormData({ category: "Venue", item_name: "", currency: "KSH", estimated_cost: 0, actual_cost: 0, paid_amount: 0, payment_status: "Unpaid", notes: "" });
    } else if (type === "vendor") {
      setFormData({ name: "", category: "Venue", contact_person: "", phone: "", email: "", website: "", currency: "KSH", status: "Researching", quoted_price: 0, final_price: 0, contract_signed: false, rating: 5, notes: "" });
    } else if (type === "task") {
      setFormData({ task_name: "", category: "3-5 Months", due_date: "", assigned_to: "Both", status: "To Do", priority: "Medium", notes: "" });
    }
    setModalType(type);
  };

  const handleOpenEdit = (type: "expense" | "vendor" | "task", item: any) => {
    setFormData({ ...item, currency: item.currency || "KSH" });
    setModalType(type);
  };

  const handleDelete = async (table: string, id: number) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) {
      showToast("Error deleting item.", "error");
    } else {
      showToast("Item deleted successfully.", "success");
      loadAllData();
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const { id, created_at, updated_at, ...cleanPayload } = formData;
    let table = "";
    if (modalType === "expense") table = "wedding_expenses";
    if (modalType === "vendor") table = "wedding_vendors";
    if (modalType === "task") table = "wedding_tasks";

    let error;
    if (id) {
      const res = await supabase.from(table).update(cleanPayload).eq("id", id);
      error = res.error;
    } else {
      const res = await supabase.from(table).insert([cleanPayload]);
      error = res.error;
    }

    setIsSaving(false);
    if (error) {
      showToast(`Error: ${error.message}`, "error");
    } else {
      showToast("Saved successfully!", "success");
      setModalType(null);
      loadAllData();
    }
  };

  const toggleTaskStatus = async (task: any) => {
    const nextStatus = task.status === "Completed" ? "To Do" : "Completed";
    await supabase.from("wedding_tasks").update({ status: nextStatus }).eq("id", task.id);
    loadAllData();
  };

  return (
    <main className="min-h-screen bg-[#FDFBF7] text-[#3A3F44] p-4 md:p-6 lg:p-8 overflow-x-hidden selection:bg-[#E5D3B3] selection:text-[#3A3F44]">
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Parisienne&family=Inter:wght@400;500;600&display=swap");
        .font-display { font-family: "Playfair Display", serif; }
        .font-script { font-family: "Parisienne", cursive; }
        .font-body { font-family: "Inter", sans-serif; }
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .toast-enter { animation: slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-24 right-6 z-50 toast-enter">
          <div className={`flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-lg border ${
            toast.type === "success" 
              ? "bg-[#FDFBF7] border-[#A8B39B]/50 text-[#3A3F44]" 
              : "bg-[#FDFBF7] border-[#B5657A]/50 text-[#3A3F44]"
          }`}>
            <span className="font-medium text-sm">{toast.message}</span>
          </div>
        </div>
      )}

      <div className="w-full mx-auto font-body">
        
        {/* Header */}
        <div className="mb-10 text-center">
          <p className="font-script text-3xl text-[#A8B39B] mb-1">together forever</p>
          <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#3A3F44] tracking-tight">
            Wedding Planning & Logistics
          </h1>
          <div className="flex items-center justify-center gap-3 mt-5">
            <span className="h-px w-20 bg-gradient-to-r from-transparent to-[#E5D3B3]" />
            <Laurel />
            <span className="h-px w-20 bg-gradient-to-l from-transparent to-[#E5D3B3]" />
          </div>
          <p className="text-[#3A3F44]/60 mt-4">
            Manage your finances, evaluate vendors, and organize tasks in one place.
          </p>
        </div>

        {/* Financial Highlights Card */}
        <div className="bg-white p-6 rounded-3xl border border-[#E5D3B3]/60 shadow-sm mb-8 relative">
          
          {/* Currency Toggle */}
          <div className="absolute top-4 right-4 md:top-6 md:right-6 flex items-center bg-[#FDFBF7] rounded-lg border border-[#E5D3B3] p-1">
            <button onClick={() => setViewCurrency("KSH")} className={`px-3 py-1 text-xs font-semibold rounded-md transition ${viewCurrency === "KSH" ? "bg-[#3A3F44] text-white" : "text-[#3A3F44]/60 hover:text-[#3A3F44]"}`}>KSH</button>
            <button onClick={() => setViewCurrency("TSH")} className={`px-3 py-1 text-xs font-semibold rounded-md transition ${viewCurrency === "TSH" ? "bg-[#3A3F44] text-white" : "text-[#3A3F44]/60 hover:text-[#3A3F44]"}`}>TSH</button>
            <button onClick={() => setViewCurrency("USD")} className={`px-3 py-1 text-xs font-semibold rounded-md transition ${viewCurrency === "USD" ? "bg-[#3A3F44] text-white" : "text-[#3A3F44]/60 hover:text-[#3A3F44]"}`}>USD</button>
          </div>

          <h2 className="font-display text-xl font-semibold mb-6">Budget Overview</h2>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#A8B39B] font-semibold mb-1">Estimated ({viewCurrency})</p>
              <p className="font-display text-2xl md:text-3xl font-bold text-[#3A3F44]">
                {budgetStats.estimated.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#3A3F44]/60 font-semibold mb-1">Contracted ({viewCurrency})</p>
              <p className="font-display text-2xl md:text-3xl font-bold text-[#3A3F44]">
                {budgetStats.actual.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#A8B39B] font-semibold mb-1">Paid ({viewCurrency})</p>
              <p className="font-display text-2xl md:text-3xl font-bold text-[#A8B39B]">
                {budgetStats.paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#C9B6E4] font-semibold mb-1">Balance ({viewCurrency})</p>
              <p className="font-display text-2xl md:text-3xl font-bold text-[#B5657A]">
                {budgetStats.remaining.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex justify-center gap-3 mb-8 border-b border-[#E5D3B3]/60 pb-6 overflow-x-auto">
          <TabButton label="Budget & Expenses" count={expenses.length} active={activeTab === "budget"} onClick={() => setActiveTab("budget")} />
          <TabButton label="Vendors & Venues" count={vendors.length} active={activeTab === "vendors"} onClick={() => setActiveTab("vendors")} />
          <TabButton label="Planning Checklist" count={tasks.length} active={activeTab === "tasks"} onClick={() => setActiveTab("tasks")} />
        </div>

        {/* TAB 1: BUDGET & EXPENSES */}
        {activeTab === "budget" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-white p-5 rounded-2xl border border-[#E5D3B3]/60 shadow-sm">
              <div>
                <h2 className="font-display text-2xl font-semibold">Expense Tracker</h2>
                <p className="text-xs text-[#3A3F44]/60">Track vendor quotes, invoices, and payment statuses.</p>
              </div>
              <button
                onClick={() => handleOpenAdd("expense")}
                className="bg-[#3A3F44] hover:bg-[#2A2E33] text-[#FDFBF7] border border-[#E5D3B3] rounded-full px-6 py-2.5 font-semibold text-sm transition shadow-sm"
              >
                + Add Expense
              </button>
            </div>

            <div className="overflow-x-auto w-full rounded-2xl shadow-sm border border-[#E5D3B3]/60 bg-white">
              <table className="w-full text-xs">
                <thead className="bg-[#FDFBF7] text-[#3A3F44] border-b border-[#E5D3B3]">
                  <tr>
                    <th className="text-left py-4 px-5 font-display font-medium">Category</th>
                    <th className="text-left py-4 px-3 font-display font-medium">Item Name</th>
                    <th className="text-right py-4 px-3 font-display font-medium">Estimated</th>
                    <th className="text-right py-4 px-3 font-display font-medium">Actual</th>
                    <th className="text-right py-4 px-3 font-display font-medium">Paid</th>
                    <th className="text-right py-4 px-3 font-display font-medium">Balance</th>
                    <th className="text-center py-4 px-3 font-display font-medium">Status</th>
                    <th className="text-right py-4 px-5 font-display font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((exp, idx) => {
                    const balance = (Number(exp.actual_cost) || Number(exp.estimated_cost)) - Number(exp.paid_amount);
                    const curr = exp.currency || "KSH";
                    return (
                      <tr key={exp.id} className={`border-b border-[#E5D3B3]/30 hover:bg-[#E5D3B3]/10 transition ${idx % 2 === 1 ? "bg-[#FDFBF7]/50" : "bg-white"}`}>
                        <td className="py-3 px-5 font-medium whitespace-nowrap"><span className="bg-[#A8B39B]/20 text-[#3A3F44] px-2.5 py-1 rounded-md text-[11px] font-semibold">{exp.category}</span></td>
                        <td className="py-3 px-3 font-semibold text-[#3A3F44] whitespace-nowrap">{exp.item_name}</td>
                        <td className="py-3 px-3 text-right text-[#3A3F44]/70"><span className="text-[10px] mr-1 opacity-50">{curr}</span>{Number(exp.estimated_cost).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="py-3 px-3 text-right font-medium text-[#3A3F44]"><span className="text-[10px] mr-1 opacity-50">{curr}</span>{Number(exp.actual_cost).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="py-3 px-3 text-right text-[#A8B39B] font-semibold"><span className="text-[10px] mr-1 opacity-50">{curr}</span>{Number(exp.paid_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="py-3 px-3 text-right font-semibold text-[#B5657A]"><span className="text-[10px] mr-1 opacity-50">{curr}</span>{balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="py-3 px-3 text-center whitespace-nowrap"><PaymentStatusPill status={exp.payment_status} /></td>
                        <td className="py-3 px-5 text-right whitespace-nowrap space-x-2">
                          <button onClick={() => handleOpenEdit("expense", exp)} className="text-[#A8B39B] hover:text-[#3A3F44] font-medium px-2 py-1 bg-[#A8B39B]/10 rounded">Edit</button>
                          <button onClick={() => handleDelete("wedding_expenses", exp.id)} className="text-[#B5657A] hover:text-[#7A3B48] font-medium px-2 py-1 bg-[#B5657A]/10 rounded">Delete</button>
                        </td>
                      </tr>
                    );
                  })}
                  {expenses.length === 0 && (
                    <tr><td colSpan={8} className="text-center py-10 text-zinc-400">No expenses logged yet. Click "+ Add Expense" to start.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: VENDORS & VENUES */}
        {activeTab === "vendors" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-white p-5 rounded-2xl border border-[#E5D3B3]/60 shadow-sm">
              <div>
                <h2 className="font-display text-2xl font-semibold">Vendors & Venues</h2>
                <p className="text-xs text-[#3A3F44]/60">Compare quotes, track contracts, and maintain contact info.</p>
              </div>
              <button
                onClick={() => handleOpenAdd("vendor")}
                className="bg-[#3A3F44] hover:bg-[#2A2E33] text-[#FDFBF7] border border-[#E5D3B3] rounded-full px-6 py-2.5 font-semibold text-sm transition shadow-sm"
              >
                + Add Vendor / Venue
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {vendors.map((vendor) => {
                const curr = vendor.currency || "KSH";
                return (
                <div key={vendor.id} className="bg-white rounded-2xl border border-[#E5D3B3]/60 p-5 shadow-sm relative flex flex-col justify-between hover:shadow-md transition">
                  <span className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#A8B39B] via-[#E5D3B3] to-[#C9B6E4]" />
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#A8B39B]">{vendor.category}</span>
                      <VendorStatusPill status={vendor.status} />
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#3A3F44] mb-1">{vendor.name}</h3>
                    {vendor.contact_person && <p className="text-xs text-[#3A3F44]/70 mb-3">Contact: {vendor.contact_person}</p>}

                    <div className="space-y-1.5 text-xs text-[#3A3F44]/80 bg-[#FDFBF7] p-3 rounded-xl border border-[#E5D3B3]/40 mb-4">
                      {vendor.phone && <p>📞 {vendor.phone}</p>}
                      {vendor.email && <p>✉️ {vendor.email}</p>}
                      {vendor.website && (
                        <p className="truncate">
                          🔗 <a href={vendor.website.startsWith("http") ? vendor.website : `https://${vendor.website}`} target="_blank" rel="noreferrer" className="text-[#A8B39B] underline">{vendor.website}</a>
                        </p>
                      )}
                      <div className="pt-2 flex justify-between border-t border-[#E5D3B3]/40 mt-2 font-medium">
                        <span>Quoted: <span className="opacity-60">{curr}</span> {Number(vendor.quoted_price).toLocaleString()}</span>
                        <span>Final: <span className="opacity-60">{curr}</span> {Number(vendor.final_price).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#E5D3B3]/30">
                    <span className="text-[11px] font-medium text-[#3A3F44]/60">
                      Contract: {vendor.contract_signed ? <span className="text-[#A8B39B] font-bold">Signed ✓</span> : "Pending"}
                    </span>
                    <div className="space-x-2">
                      <button onClick={() => handleOpenEdit("vendor", vendor)} className="text-xs text-[#A8B39B] hover:text-[#3A3F44] font-medium px-2.5 py-1 bg-[#A8B39B]/10 rounded">Edit</button>
                      <button onClick={() => handleDelete("wedding_vendors", vendor.id)} className="text-xs text-[#B5657A] hover:text-[#7A3B48] font-medium px-2.5 py-1 bg-[#B5657A]/10 rounded">Delete</button>
                    </div>
                  </div>
                </div>
              )})}
              {vendors.length === 0 && (
                <div className="col-span-full text-center py-12 bg-white rounded-2xl border border-[#E5D3B3]/60 text-zinc-400">
                  No vendors or venues logged yet. Click "+ Add Vendor / Venue" to start researching!
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CHECKLIST & TASKS */}
        {activeTab === "tasks" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-white p-5 rounded-2xl border border-[#E5D3B3]/60 shadow-sm">
              <div>
                <h2 className="font-display text-2xl font-semibold">Wedding Checklist & Milestones</h2>
                <p className="text-xs text-[#3A3F44]/60">Track your to-do items, deadlines, and assigned responsibilities.</p>
              </div>
              <button
                onClick={() => handleOpenAdd("task")}
                className="bg-[#3A3F44] hover:bg-[#2A2E33] text-[#FDFBF7] border border-[#E5D3B3] rounded-full px-6 py-2.5 font-semibold text-sm transition shadow-sm"
              >
                + Add Task
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-[#E5D3B3]/60 divide-y divide-[#E5D3B3]/30 shadow-sm overflow-hidden">
              {tasks.map((task) => (
                <div key={task.id} className="p-4 md:p-5 flex items-center justify-between gap-4 hover:bg-[#FDFBF7]/60 transition">
                  <div className="flex items-center gap-4 flex-1">
                    <input
                      type="checkbox"
                      checked={task.status === "Completed"}
                      onChange={() => toggleTaskStatus(task)}
                      className="w-5 h-5 accent-[#A8B39B] cursor-pointer rounded"
                    />
                    <div>
                      <h4 className={`font-semibold text-sm ${task.status === "Completed" ? "line-through text-[#3A3F44]/40" : "text-[#3A3F44]"}`}>
                        {task.task_name}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[#3A3F44]/60">
                        <span className="bg-[#FDFBF7] border border-[#E5D3B3] px-2 py-0.5 rounded font-medium">{task.category}</span>
                        <span>Assigned to: <strong className="text-[#3A3F44]">{task.assigned_to}</strong></span>
                        {task.due_date && <span>Due: <strong>{task.due_date}</strong></span>}
                        <PriorityPill priority={task.priority} />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button onClick={() => handleOpenEdit("task", task)} className="text-xs text-[#A8B39B] hover:text-[#3A3F44] font-medium px-2.5 py-1 bg-[#A8B39B]/10 rounded">Edit</button>
                    <button onClick={() => handleDelete("wedding_tasks", task.id)} className="text-xs text-[#B5657A] hover:text-[#7A3B48] font-medium px-2.5 py-1 bg-[#B5657A]/10 rounded">Delete</button>
                  </div>
                </div>
              ))}
              {tasks.length === 0 && (
                <div className="text-center py-12 text-zinc-400">No tasks logged yet. Add your milestones to stay organized!</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* MODAL (Universal for Expense, Vendor, Task) */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3A3F44]/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-[#FDFBF7] border border-[#E5D3B3] rounded-3xl w-full max-w-2xl shadow-2xl my-auto p-6 md:p-8 max-h-[90vh] overflow-y-auto">
            <h2 className="font-display text-2xl font-bold mb-6 border-b border-[#E5D3B3] pb-3 text-[#3A3F44]">
              {formData.id ? "Edit" : "Add"} {modalType.toUpperCase()}
            </h2>

            <form onSubmit={handleSave} className="space-y-4">
              {/* EXPENSE FORM */}
              {modalType === "expense" && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <FormSelect label="Category" value={formData.category} onChange={(v: string) => setFormData({ ...formData, category: v })} options={["Venue", "Catering", "Photography", "Videography", "Attire", "Floral/Decor", "Music/DJ", "Hair & Makeup", "Stationery", "Favors", "Other"]} />
                    <FormInput label="Item Name" value={formData.item_name} onChange={(v: string) => setFormData({ ...formData, item_name: v })} required />
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    <FormSelect label="Currency" value={formData.currency} onChange={(v: string) => setFormData({ ...formData, currency: v })} options={["KSH", "TSH", "USD"]} />
                    <FormInput label="Estimated" type="number" step="0.01" value={formData.estimated_cost} onChange={(v: string) => setFormData({ ...formData, estimated_cost: Number(v) })} />
                    <FormInput label="Actual" type="number" step="0.01" value={formData.actual_cost} onChange={(v: string) => setFormData({ ...formData, actual_cost: Number(v) })} />
                    <FormInput label="Paid" type="number" step="0.01" value={formData.paid_amount} onChange={(v: string) => setFormData({ ...formData, paid_amount: Number(v) })} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormSelect label="Payment Status" value={formData.payment_status} onChange={(v: string) => setFormData({ ...formData, payment_status: v })} options={["Unpaid", "Deposit Paid", "Paid in Full"]} />
                    <FormInput label="Due Date" type="date" value={formData.due_date || ""} onChange={(v: string) => setFormData({ ...formData, due_date: v })} />
                  </div>
                  <FormTextarea label="Notes" value={formData.notes || ""} onChange={(v: string) => setFormData({ ...formData, notes: v })} />
                </>
              )}

              {/* VENDOR FORM */}
              {modalType === "vendor" && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <FormInput label="Vendor / Venue Name" value={formData.name} onChange={(v: string) => setFormData({ ...formData, name: v })} required />
                    <FormSelect label="Category" value={formData.category} onChange={(v: string) => setFormData({ ...formData, category: v })} options={["Venue", "Catering", "Photography", "Videography", "Florist", "Cake", "Attire", "Hair & Makeup", "DJ/Band", "Planner", "Decor", "Other"]} />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <FormInput label="Contact Person" value={formData.contact_person || ""} onChange={(v: string) => setFormData({ ...formData, contact_person: v })} />
                    <FormInput label="Phone" value={formData.phone || ""} onChange={(v: string) => setFormData({ ...formData, phone: v })} />
                    <FormInput label="Email" value={formData.email || ""} onChange={(v: string) => setFormData({ ...formData, email: v })} />
                  </div>
                  <FormInput label="Website / Portfolio URL" value={formData.website || ""} onChange={(v: string) => setFormData({ ...formData, website: v })} placeholder="https://..." />
                  <div className="grid grid-cols-4 gap-4">
                    <FormSelect label="Status" value={formData.status} onChange={(v: string) => setFormData({ ...formData, status: v })} options={["Researching", "Contacted", "Shortlisted", "Booked", "Declined"]} />
                    <FormSelect label="Currency" value={formData.currency} onChange={(v: string) => setFormData({ ...formData, currency: v })} options={["KSH", "TSH", "USD"]} />
                    <FormInput label="Quoted" type="number" step="0.01" value={formData.quoted_price} onChange={(v: string) => setFormData({ ...formData, quoted_price: Number(v) })} />
                    <FormInput label="Final" type="number" step="0.01" value={formData.final_price} onChange={(v: string) => setFormData({ ...formData, final_price: Number(v) })} />
                  </div>
                  <div className="flex items-center gap-2 py-2">
                    <input type="checkbox" id="contract_signed" checked={formData.contract_signed} onChange={(e) => setFormData({ ...formData, contract_signed: e.target.checked })} className="w-5 h-5 accent-[#A8B39B]" />
                    <label htmlFor="contract_signed" className="text-sm font-medium">Contract Signed & Confirmed</label>
                  </div>
                  <FormTextarea label="Notes & Packages Included" value={formData.notes || ""} onChange={(v: string) => setFormData({ ...formData, notes: v })} />
                </>
              )}

              {/* TASK FORM */}
              {modalType === "task" && (
                <>
                  <FormInput label="Task Description" value={formData.task_name} onChange={(v: string) => setFormData({ ...formData, task_name: v })} required />
                  <div className="grid grid-cols-3 gap-4">
                    <FormSelect label="Timeline Milestone" value={formData.category} onChange={(v: string) => setFormData({ ...formData, category: v })} options={["12+ Months", "9-11 Months", "6-8 Months", "3-5 Months", "1-2 Months", "Week Of", "Day Of"]} />
                    <FormSelect label="Assigned To" value={formData.assigned_to} onChange={(v: string) => setFormData({ ...formData, assigned_to: v })} options={["Bride", "Groom", "Both"]} />
                    <FormSelect label="Priority" value={formData.priority} onChange={(v: string) => setFormData({ ...formData, priority: v })} options={["High", "Medium", "Low"]} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormSelect label="Status" value={formData.status} onChange={(v: string) => setFormData({ ...formData, status: v })} options={["To Do", "In Progress", "Completed"]} />
                    <FormInput label="Due Date" type="date" value={formData.due_date || ""} onChange={(v: string) => setFormData({ ...formData, due_date: v })} />
                  </div>
                  <FormTextarea label="Notes" value={formData.notes || ""} onChange={(v: string) => setFormData({ ...formData, notes: v })} />
                </>
              )}

              <div className="flex justify-end gap-3 pt-6 border-t border-[#E5D3B3]">
                <button type="button" onClick={() => setModalType(null)} className="px-5 py-2.5 rounded-full text-[#3A3F44] hover:bg-[#E5D3B3]/30 font-medium">Cancel</button>
                <button type="submit" disabled={isSaving} className="bg-[#3A3F44] hover:bg-[#2A2E33] text-[#FDFBF7] px-8 py-2.5 rounded-full font-semibold transition border border-[#E5D3B3]">
                  {isSaving ? "Saving..." : "Save Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

// Subcomponents & UI Helpers
function TabButton({ label, count, active, onClick }: any) {
  return (
    <button
      onClick={onClick}
      className={`px-6 py-2.5 rounded-full font-display font-semibold transition tracking-wide text-sm ${
        active
          ? "bg-[#3A3F44] text-[#FDFBF7] shadow-sm border border-[#3A3F44]"
          : "bg-white hover:bg-[#FDFBF7] border border-[#E5D3B3] text-[#3A3F44]/70"
      }`}
    >
      {label} ({count})
    </button>
  );
}

function FormInput({ label, type = "text", value, onChange, required = false, step, placeholder }: any) {
  return (
    <div className="space-y-1">
      <label className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider">{label} {required && "*"}</label>
      <input
        type={type} step={step} value={value} onChange={(e) => onChange(e.target.value)} required={required} placeholder={placeholder}
        className="w-full bg-white border border-[#E5D3B3] rounded-lg p-2.5 text-[#3A3F44] focus:outline-none focus:border-[#A8B39B] text-sm"
      />
    </div>
  );
}

function FormSelect({ label, value, onChange, options }: any) {
  return (
    <div className="space-y-1">
      <label className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider">{label}</label>
      <select
        value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full bg-white border border-[#E5D3B3] rounded-lg p-2.5 text-[#3A3F44] focus:outline-none focus:border-[#A8B39B] text-sm"
      >
        {options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    </div>
  );
}

function FormTextarea({ label, value, onChange }: any) {
  return (
    <div className="space-y-1">
      <label className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider">{label}</label>
      <textarea
        value={value} onChange={(e) => onChange(e.target.value)} rows={3}
        className="w-full bg-white border border-[#E5D3B3] rounded-lg p-2.5 text-[#3A3F44] focus:outline-none focus:border-[#A8B39B] text-sm resize-none"
      />
    </div>
  );
}

function PaymentStatusPill({ status }: { status: string }) {
  let classes = "bg-[#FDFBF7] text-[#3A3F44]/60 border-[#E5D3B3]";
  if (status === "Paid in Full") classes = "bg-[#A8B39B]/20 text-[#3A3F44] border-[#A8B39B]/40";
  if (status === "Deposit Paid") classes = "bg-[#C9B6E4]/20 text-[#3A3F44] border-[#C9B6E4]/40";
  if (status === "Unpaid") classes = "bg-[#B5657A]/10 text-[#B5657A] border-[#B5657A]/30";
  return <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${classes}`}>{status}</span>;
}

function VendorStatusPill({ status }: { status: string }) {
  let classes = "bg-[#FDFBF7] text-[#3A3F44]/60 border-[#E5D3B3]";
  if (status === "Booked") classes = "bg-[#A8B39B]/20 text-[#3A3F44] border-[#A8B39B]/40";
  if (status === "Shortlisted") classes = "bg-[#E5D3B3] text-[#3A3F44] border-transparent";
  if (status === "Contacted") classes = "bg-[#C9B6E4]/20 text-[#3A3F44] border-[#C9B6E4]/40";
  return <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${classes}`}>{status}</span>;
}

function PriorityPill({ priority }: { priority: string }) {
  let classes = "text-[#3A3F44]/50";
  if (priority === "High") classes = "text-[#B5657A] font-bold";
  return <span className={`text-[11px] ${classes}`}>• {priority} Priority</span>;
}

function Laurel() {
  return (
    <svg width="40" height="24" viewBox="0 0 40 24" fill="none" className="shrink-0">
      <path d="M20 2v20" stroke="#E5D3B3" strokeWidth="1.2" />
      <path d="M20 4c-3 1-6 3-6 6M20 8c-3 1-5 3-5 5M20 12c-2.5 1-4 2.5-4 4.5" stroke="#A8B39B" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M20 4c3 1 6 3 6 6M20 8c3 1 5 3 5 5M20 12c2.5 1 4 2.5 4 4.5" stroke="#C9B6E4" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}