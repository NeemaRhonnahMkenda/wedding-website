"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

const INITIAL_FORM_STATE = {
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
  // New Management Fields
  invitation_sent: false,
  invitation_date: "",
  rsvp_status: "Pending",
  plus_one: false,
  plus_one_name: "",
  meal_choice: "",
  dietary_requirements: "",
  table_number: "",
  seat_number: "",
};

export default function GuestsPage() {
  const [guests, setGuests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Modal & Toast State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<any>(INITIAL_FORM_STATE);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  async function loadGuests() {
    setLoading(true);
    const { data, error } = await supabase
      .from("guest_list")
      .select("*")
      .order("id", { ascending: true });

    if (error) {
      console.error(error);
      showToast("Failed to load guests.", "error");
    } else {
      setGuests(data || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadGuests();

    const channel = supabase
      .channel("guest-list")
      .on("postgres_changes", { event: "*", schema: "public", table: "guest_list" }, () => loadGuests())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredGuests = useMemo(() => {
    return guests.filter((guest) => {
      const query = search.toLowerCase();
      return (
        guest.first_name?.toLowerCase().includes(query) ||
        guest.last_name?.toLowerCase().includes(query) ||
        guest.side?.toLowerCase().includes(query) ||
        guest.category?.toLowerCase().includes(query) ||
        guest.priority_tier?.toLowerCase().includes(query) ||
        guest.rsvp_status?.toLowerCase().includes(query)
      );
    });
  }, [guests, search]);

  const stats = useMemo(() => {
    const total = filteredGuests.length;
    const attending = filteredGuests.filter(g => g.rsvp_status === "Attending").length;
    const plusOnes = filteredGuests.filter(g => g.plus_one && g.rsvp_status === "Attending").length;
    return { total, attending, plusOnes, totalHeadcount: attending + plusOnes };
  }, [filteredGuests]);

  const handleOpenAdd = () => {
    setFormData(INITIAL_FORM_STATE);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (guest: any) => {
    setFormData({ ...INITIAL_FORM_STATE, ...guest });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this guest? This cannot be undone.")) return;
    const { error } = await supabase.from("guest_list").delete().eq("id", id);
    
    if (error) {
      console.error(error);
      showToast("Error deleting guest.", "error");
    } else {
      showToast("Guest deleted successfully.", "success");
      loadGuests(); 
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const target = e.target as HTMLInputElement;
    const { name, value, type, checked } = target;

    if (type === "checkbox") {
      setFormData((prev: any) => ({ ...prev, [name]: checked }));
    } else if (["relationship_closeness", "family_importance", "relationship_longevity", "life_impact"].includes(name)) {
      setFormData((prev: any) => ({ ...prev, [name]: Number(value) || 0 }));
    } else {
      setFormData((prev: any) => ({ ...prev, [name]: value }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const score = 
      (Number(formData.relationship_closeness) || 0) +
      (Number(formData.family_importance) || 0) +
      (Number(formData.relationship_longevity) || 0) +
      (Number(formData.life_impact) || 0);

    let tier = "Tier 3";
    if (score >= 16) tier = "Tier 1";
    else if (score >= 12) tier = "Tier 2";

    const { id, created_at, updated_at, ...dataToSave } = formData;
    
    // Clean up empty strings for date fields to avoid Postgres errors
    if (!dataToSave.invitation_date) dataToSave.invitation_date = null;

    const payload = {
      ...dataToSave,
      total_score: score,
      priority_tier: tier,
    };

    let error;

    if (id) {
      const res = await supabase.from("guest_list").update(payload).eq("id", id);
      error = res.error;
    } else {
      const res = await supabase.from("guest_list").insert([payload]);
      error = res.error;
    }

    setIsSaving(false);

    if (error) {
      console.error(error);
      showToast(`Error saving guest: ${error.message}`, "error");
    } else {
      showToast("Guest saved successfully!", "success");
      setIsModalOpen(false);
      loadGuests();
    }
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

      {/* Toast Notification Container */}
      {toast && (
        <div className="fixed top-24 right-6 z-50 toast-enter">
          <div className={`flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-lg border ${
            toast.type === "success" 
              ? "bg-[#FDFBF7] border-[#A8B39B]/50 text-[#3A3F44]" 
              : "bg-[#FDFBF7] border-[#B5657A]/50 text-[#3A3F44]"
          }`}>
            {toast.type === "success" ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#A8B39B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#B5657A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            )}
            <span className="font-medium text-sm font-body">{toast.message}</span>
          </div>
        </div>
      )}

      <div className="w-full mx-auto font-body">
        
        {/* Header */}
        <div className="mb-10 text-center">
          <p className="font-script text-3xl text-[#A8B39B] mb-1">
            with love, always
          </p>

          <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#3A3F44] tracking-tight">
            Guest Management
          </h1>

          <div className="flex items-center justify-center gap-3 mt-5">
            <span className="h-px w-20 bg-gradient-to-r from-transparent to-[#E5D3B3]" />
            <Laurel />
            <span className="h-px w-20 bg-gradient-to-l from-transparent to-[#E5D3B3]" />
          </div>
        </div>

        {/* Action Bar & Stats */}
        <div className="bg-white rounded-2xl shadow-sm border border-[#E5D3B3]/60 p-5 md:p-6 mb-6">
          <div className="flex flex-col lg:flex-row gap-6 justify-between items-center">
            
            {/* Search Input */}
            <div className="relative w-full lg:max-w-md">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A8B39B]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search guests, sides, status..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-[#FDFBF7] border border-[#E5D3B3] text-[#3A3F44] placeholder-[#3A3F44]/40 rounded-full pl-11 pr-4 py-2.5 w-full focus:outline-none focus:ring-2 focus:ring-[#E5D3B3] transition"
              />
            </div>

            {/* Quick Stats */}
            <div className="flex items-center gap-4 text-sm bg-[#FDFBF7] border border-[#E5D3B3] rounded-full px-5 py-2.5 w-full lg:w-auto justify-center">
              <div className="font-medium">Total: <span className="font-bold text-[#A8B39B]">{stats.total}</span></div>
              <div className="w-px h-4 bg-[#E5D3B3]"></div>
              <div className="font-medium">Attending: <span className="font-bold text-[#A8B39B]">{stats.totalHeadcount}</span> <span className="text-[10px] text-[#3A3F44]/50">(inc. plus ones)</span></div>
            </div>

            <button
              onClick={handleOpenAdd}
              className="w-full lg:w-auto bg-[#3A3F44] hover:bg-[#2A2E33] text-[#FDFBF7] border border-[#E5D3B3] rounded-full px-8 py-2.5 font-semibold transition shadow-sm whitespace-nowrap"
            >
              + Add Guest
            </button>
          </div>
        </div>

        {loading && (
          <div className="text-center py-20">
            <p className="font-display text-xl text-[#C9B6E4] animate-pulse">Gathering your guests...</p>
          </div>
        )}

        {!loading && filteredGuests.length === 0 && (
          <div className="bg-white rounded-3xl shadow-sm border border-[#E5D3B3]/60 p-12 text-center">
            <div className="flex justify-center mb-3"><Laurel /></div>
            <h2 className="font-display text-3xl font-semibold text-[#3A3F44] mt-3">
              No guests found
            </h2>
          </div>
        )}

        {/* Desktop Table - Optimized for Planning */}
        <div className="hidden xl:block overflow-x-auto w-full rounded-2xl shadow-sm border border-[#E5D3B3]/60 bg-white">
          <table className="w-full text-xs">
            <thead className="bg-[#FDFBF7] text-[#3A3F44] border-b border-[#E5D3B3]">
              <tr>
                <th className="text-left py-4 px-5 font-display font-medium tracking-wide whitespace-nowrap">Name</th>
                <th className="text-left py-4 px-3 font-display font-medium tracking-wide whitespace-nowrap">RSVP Status</th>
                <th className="text-left py-4 px-3 font-display font-medium tracking-wide whitespace-nowrap">Side</th>
                <th className="text-left py-4 px-3 font-display font-medium tracking-wide whitespace-nowrap">Tier</th>
                <th className="text-center py-4 px-3 font-display font-medium tracking-wide whitespace-nowrap">Score</th>
                <th className="text-center py-4 px-3 font-display font-medium tracking-wide whitespace-nowrap">Plus One</th>
                <th className="text-center py-4 px-3 font-display font-medium tracking-wide whitespace-nowrap">Table</th>
                <th className="text-left py-4 px-3 font-display font-medium tracking-wide whitespace-nowrap">Dietary / Meal</th>
                <th className="text-right py-4 px-5 font-display font-medium tracking-wide whitespace-nowrap">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredGuests.map((guest, idx) => (
                <tr
                  key={guest.id}
                  className={`border-b border-[#E5D3B3]/30 hover:bg-[#E5D3B3]/10 transition ${
                    idx % 2 === 1 ? "bg-[#FDFBF7]/50" : "bg-white"
                  }`}
                >
                  <td className="py-3 px-5 font-semibold text-[#3A3F44] whitespace-nowrap">
                    {guest.first_name} {guest.last_name}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap"><RsvpPill status={guest.rsvp_status} /></td>
                  <td className="py-3 px-3 whitespace-nowrap"><SidePill side={guest.side} /></td>
                  <td className="py-3 px-3 whitespace-nowrap"><TierPill tier={guest.priority_tier} /></td>
                  <td className="py-3 px-3 text-center"><ScoreSeal score={guest.total_score} /></td>
                  <td className="py-3 px-3 text-center text-[#3A3F44]/70 whitespace-nowrap">
                    {guest.plus_one ? (
                      <span className="font-medium text-[#A8B39B]">{guest.plus_one_name || "Yes (Unnamed)"}</span>
                    ) : "No"}
                  </td>
                  <td className="py-3 px-3 text-center font-medium text-[#3A3F44]">{guest.table_number || "-"}</td>
                  <td className="py-3 px-3 text-[#3A3F44]/70 max-w-[150px] truncate">
                    {guest.meal_choice || guest.dietary_requirements ? `${guest.meal_choice || 'Any'} ${guest.dietary_requirements ? `(${guest.dietary_requirements})` : ''}` : '-'}
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap space-x-3">
                    <button onClick={() => handleOpenEdit(guest)} className="text-[#A8B39B] hover:text-[#3A3F44] transition font-medium bg-[#A8B39B]/10 px-3 py-1.5 rounded-md">
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="xl:hidden space-y-5">
          {filteredGuests.map((guest) => (
            <div key={guest.id} className="relative bg-white rounded-2xl shadow-sm border border-[#E5D3B3]/60 p-5 overflow-hidden">
              <span className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#A8B39B] via-[#E5D3B3] to-[#C9B6E4]" />

              <div className="flex justify-between items-start">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#3A3F44]">
                    {guest.first_name} {guest.last_name}
                  </h2>
                  <div className="flex items-center gap-2 mt-2">
                    <RsvpPill status={guest.rsvp_status} />
                    <TierPill tier={guest.priority_tier} />
                  </div>
                </div>
                <button onClick={() => handleOpenEdit(guest)} className="text-xs text-[#A8B39B] hover:text-[#3A3F44] border border-[#A8B39B]/30 rounded-full px-4 py-1.5 bg-[#A8B39B]/10 transition font-medium">
                  Manage
                </button>
              </div>

              <div className="grid grid-cols-2 gap-y-4 gap-x-2 mt-6 p-4 bg-[#FDFBF7] rounded-xl border border-[#E5D3B3]/40">
                <Info title="Side" value={<SidePill side={guest.side} />} />
                <Info title="Table" value={guest.table_number ? `Table ${guest.table_number}` : '-'} />
                <Info title="Plus One" value={guest.plus_one ? guest.plus_one_name || "Yes" : "No"} />
                <Info title="Meal" value={guest.meal_choice} />
                <Info title="Dietary" value={guest.dietary_requirements} />
                <Info title="Score" value={<ScoreSeal score={guest.total_score} />} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add / Edit Guest Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3A3F44]/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-[#FDFBF7] border border-[#E5D3B3] rounded-3xl w-full max-w-4xl shadow-2xl my-auto relative max-h-[90vh] overflow-y-auto overflow-x-hidden">
            
            <div className="p-6 md:p-8">
              <div className="flex justify-between items-center mb-6 border-b border-[#E5D3B3] pb-4">
                <h2 className="font-display text-3xl text-[#3A3F44]">
                  {formData.id ? "Manage Guest" : "Add New Guest"}
                </h2>
                {formData.id && (
                  <button type="button" onClick={() => handleDelete(formData.id)} className="text-xs text-[#B5657A] hover:text-[#7A3B48] border border-[#B5657A]/30 rounded-full px-3 py-1 bg-[#B5657A]/10 transition font-medium">
                    Delete Guest
                  </button>
                )}
              </div>

              <form onSubmit={handleSave} className="space-y-8">
                
                {/* Section 1: Personal Details */}
                <div>
                  <h3 className="font-display text-xl text-[#A8B39B] mb-4 flex items-center gap-2">
                    <span className="w-6 h-px bg-[#E5D3B3]"></span> Personal Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-white p-5 rounded-2xl border border-[#E5D3B3]/50 shadow-sm">
                    <FormInput label="First Name" name="first_name" value={formData.first_name} onChange={handleInputChange} required />
                    <FormInput label="Last Name" name="last_name" value={formData.last_name} onChange={handleInputChange} required />
                    <div className="space-y-1">
                      <label className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider">Side</label>
                      <select name="side" value={formData.side} onChange={handleInputChange} className="w-full bg-[#FDFBF7] border border-[#E5D3B3] rounded-lg p-2.5 text-[#3A3F44] focus:outline-none focus:border-[#A8B39B]">
                        <option value="Bride">Bride</option>
                        <option value="Groom">Groom</option>
                        <option value="Both">Both</option>
                      </select>
                    </div>
                    <FormInput label="Category" name="category" value={formData.category} onChange={handleInputChange} placeholder="e.g. Family, Friends" />
                    <FormInput label="Phone" name="phone" value={formData.phone} onChange={handleInputChange} />
                    <FormInput label="Email" name="email" type="email" value={formData.email} onChange={handleInputChange} />
                  </div>
                </div>

                {/* Section 2: RSVP & Logistics */}
                <div>
                  <h3 className="font-display text-xl text-[#C9B6E4] mb-4 flex items-center gap-2">
                    <span className="w-6 h-px bg-[#E5D3B3]"></span> RSVP & Logistics
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-5 rounded-2xl border border-[#E5D3B3]/50 shadow-sm">
                    <div className="space-y-1">
                      <label className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider">RSVP Status</label>
                      <select name="rsvp_status" value={formData.rsvp_status} onChange={handleInputChange} className="w-full bg-[#FDFBF7] border border-[#E5D3B3] rounded-lg p-2.5 text-[#3A3F44] focus:outline-none focus:border-[#A8B39B]">
                        <option value="Pending">Pending</option>
                        <option value="Attending">Attending</option>
                        <option value="Declined">Declined</option>
                      </select>
                    </div>
                    
                    <FormInput label="Invitation Date" name="invitation_date" type="date" value={formData.invitation_date || ""} onChange={handleInputChange} />
                    
                    <div className="flex items-center gap-3 bg-[#FDFBF7] border border-[#E5D3B3] p-3 rounded-lg">
                      <input type="checkbox" id="invitation_sent" name="invitation_sent" checked={formData.invitation_sent} onChange={handleInputChange} className="w-5 h-5 accent-[#A8B39B]" />
                      <label htmlFor="invitation_sent" className="text-sm font-medium text-[#3A3F44]">Invitation Sent</label>
                    </div>
                    
                    <div className="flex items-center gap-3 bg-[#FDFBF7] border border-[#E5D3B3] p-3 rounded-lg">
                      <input type="checkbox" id="plus_one" name="plus_one" checked={formData.plus_one} onChange={handleInputChange} className="w-5 h-5 accent-[#A8B39B]" />
                      <label htmlFor="plus_one" className="text-sm font-medium text-[#3A3F44]">Has Plus One</label>
                    </div>

                    {formData.plus_one && (
                      <div className="md:col-span-2">
                         <FormInput label="Plus One Name" name="plus_one_name" value={formData.plus_one_name || ""} onChange={handleInputChange} placeholder="Leave blank if unknown" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Section 3: Day-Of Details */}
                <div>
                  <h3 className="font-display text-xl text-[#E5D3B3] mb-4 flex items-center gap-2">
                    <span className="w-6 h-px bg-[#E5D3B3]"></span> Day-Of Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 bg-white p-5 rounded-2xl border border-[#E5D3B3]/50 shadow-sm">
                    <div className="lg:col-span-2"><FormInput label="Meal Choice" name="meal_choice" value={formData.meal_choice || ""} onChange={handleInputChange} placeholder="e.g. Chicken, Beef, Vegan" /></div>
                    <div className="lg:col-span-2"><FormInput label="Dietary Requirements" name="dietary_requirements" value={formData.dietary_requirements || ""} onChange={handleInputChange} placeholder="e.g. Nut allergy, Gluten-free" /></div>
                    <div className="lg:col-span-2"><FormInput label="Table Number" name="table_number" value={formData.table_number || ""} onChange={handleInputChange} /></div>
                    <div className="lg:col-span-2"><FormInput label="Seat Number" name="seat_number" value={formData.seat_number || ""} onChange={handleInputChange} /></div>
                    <div className="col-span-1 md:col-span-2 lg:col-span-4 space-y-1">
                      <label className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider">Notes</label>
                      <textarea name="notes" value={formData.notes || ""} onChange={handleInputChange} rows={2} className="w-full bg-[#FDFBF7] border border-[#E5D3B3] rounded-lg p-2.5 text-[#3A3F44] focus:outline-none focus:border-[#A8B39B] resize-none"></textarea>
                    </div>
                  </div>
                </div>

                {/* Section 4: Guest Grading */}
                <div>
                  <h3 className="font-display text-xl text-[#3A3F44]/60 mb-4 flex items-center gap-2">
                    <span className="w-6 h-px bg-[#E5D3B3]"></span> Initial Guest Grading <span className="text-xs font-sans text-[#3A3F44]/40 font-normal">(Auto-calculates Tier)</span>
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-[#FDFBF7] p-5 rounded-2xl border border-[#E5D3B3]/50 shadow-inner">
                    <FormInput label="Closeness" name="relationship_closeness" type="number" min="1" max="5" value={formData.relationship_closeness} onChange={handleInputChange} />
                    <FormInput label="Family" name="family_importance" type="number" min="1" max="5" value={formData.family_importance} onChange={handleInputChange} />
                    <FormInput label="Longevity" name="relationship_longevity" type="number" min="1" max="5" value={formData.relationship_longevity} onChange={handleInputChange} />
                    <FormInput label="Impact" name="life_impact" type="number" min="1" max="5" value={formData.life_impact} onChange={handleInputChange} />
                  </div>
                </div>

                {/* Submit */}
                <div className="flex justify-end gap-3 pt-6 border-t border-[#E5D3B3] sticky bottom-0 bg-[#FDFBF7] pb-4">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-3 rounded-full text-[#3A3F44] hover:bg-[#E5D3B3]/30 font-medium transition">
                    Cancel
                  </button>
                  <button type="submit" disabled={isSaving} className="bg-[#3A3F44] hover:bg-[#2A2E33] text-[#FDFBF7] px-10 py-3 rounded-full font-semibold transition disabled:opacity-50 shadow-md border border-[#E5D3B3]">
                    {isSaving ? "Saving..." : "Save Guest"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function FormInput({ label, name, type = "text", value, onChange, required = false, min, max, placeholder }: any) {
  return (
    <div className="space-y-1">
      <label className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider">
        {label} {required && <span className="text-[#B5657A]">*</span>}
      </label>
      <input
        type={type} name={name} value={value} onChange={onChange} required={required} min={min} max={max} placeholder={placeholder}
        className="w-full bg-[#FDFBF7] border border-[#E5D3B3] rounded-lg p-2.5 text-[#3A3F44] focus:outline-none focus:border-[#A8B39B] transition"
      />
    </div>
  );
}

function Info({ title, value }: { title: string; value: any }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-[#A8B39B] font-medium">{title}</div>
      <div className="font-medium text-[#3A3F44] mt-1 text-sm">
        {value === null || value === undefined || value === "" ? <span className="text-[#3A3F44]/40">-</span> : value}
      </div>
    </div>
  );
}

function ScoreSeal({ score }: { score: any }) {
  return (
    <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white border border-[#E5D3B3] shadow-sm">
      <span className="font-display font-semibold text-[#3A3F44] text-[11px]">{score ?? "-"}</span>
    </div>
  );
}

function TierPill({ tier }: { tier: string }) {
  if (!tier) return <span className="text-[#3A3F44]/40">-</span>;
  const t = tier.toLowerCase();
  
  let classes = "bg-white text-[#3A3F44]/60 border-[#E5D3B3]"; 
  if (t.includes("tier 1") || t.includes("vip")) {
    classes = "bg-[#E5D3B3] text-[#3A3F44] border-transparent"; 
  } else if (t.includes("tier 2")) {
    classes = "bg-[#A8B39B]/30 text-[#3A3F44] border-[#A8B39B]/50"; 
  } else if (t.includes("tier 3")) {
    classes = "bg-[#C9B6E4]/30 text-[#3A3F44] border-[#C9B6E4]/50"; 
  }

  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${classes}`}>
      {tier}
    </span>
  );
}

function RsvpPill({ status }: { status: string }) {
  if (!status) status = "Pending";
  const s = status.toLowerCase();
  
  let classes = "bg-white text-[#3A3F44]/60 border-[#E5D3B3]"; 
  if (s === "attending") {
    classes = "bg-[#A8B39B]/20 text-[#3A3F44] border-[#A8B39B]/40"; 
  } else if (s === "declined") {
    classes = "bg-[#3A3F44]/10 text-[#3A3F44]/70 border-[#3A3F44]/20"; 
  }

  return (
    <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${classes}`}>
      {status}
    </span>
  );
}

function SidePill({ side }: { side: string }) {
  if (!side) return <span className="text-[#3A3F44]/40">-</span>;
  const s = side.toLowerCase();
  
  const classes = s.includes("groom")
    ? "bg-[#A8B39B]/20 text-[#3A3F44] border border-[#A8B39B]/40"
    : s.includes("bride")
    ? "bg-[#C9B6E4]/20 text-[#3A3F44] border border-[#C9B6E4]/40"
    : "bg-transparent text-[#3A3F44]/60 border border-[#E5D3B3]";

  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${classes}`}>
      {side}
    </span>
  );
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