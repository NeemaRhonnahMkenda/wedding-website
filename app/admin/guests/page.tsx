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
};

export default function GuestsPage() {
  const [guests, setGuests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<any>(INITIAL_FORM_STATE);
  const [isSaving, setIsSaving] = useState(false);

  async function loadGuests() {
    setLoading(true);

    const { data, error } = await supabase
      .from("guest_list")
      .select("*")
      .order("id", { ascending: true });

    if (error) {
      console.error(error);
      alert("Failed to load guests.");
    } else {
      setGuests(data || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadGuests();

    const channel = supabase
      .channel("guest-list")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "guest_list" },
        () => loadGuests()
      )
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
        guest.priority_tier?.toLowerCase().includes(query)
      );
    });
  }, [guests, search]);

  // Form Handlers
  const handleOpenAdd = () => {
    setFormData(INITIAL_FORM_STATE);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (guest: any) => {
    setFormData(guest);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    // Confirm before deleting
    if (!window.confirm("Are you sure you want to delete this guest? This cannot be undone.")) {
      return;
    }

    const { error } = await supabase.from("guest_list").delete().eq("id", id);
    
    if (error) {
      console.error(error);
      alert("Error deleting guest: " + error.message);
    } else {
      loadGuests(); // Reload list after deletion
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    // Parse numbers for the score fields
    if (["relationship_closeness", "family_importance", "relationship_longevity", "life_impact"].includes(name)) {
      setFormData((prev: any) => ({ ...prev, [name]: Number(value) || 0 }));
    } else {
      setFormData((prev: any) => ({ ...prev, [name]: value }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    // Auto-calculate Score and Tier
    const score = 
      (Number(formData.relationship_closeness) || 0) +
      (Number(formData.family_importance) || 0) +
      (Number(formData.relationship_longevity) || 0) +
      (Number(formData.life_impact) || 0);

    let tier = "Tier 3";
    if (score >= 16) tier = "Tier 1";
    else if (score >= 12) tier = "Tier 2";

    // Extract 'id' out of formData so it doesn't get sent in the update payload
    const { id, ...dataToSave } = formData;

    const payload = {
      ...dataToSave,
      total_score: score,
      priority_tier: tier,
    };

    let error;

    if (id) {
      // Update existing
      const res = await supabase.from("guest_list").update(payload).eq("id", id);
      error = res.error;
    } else {
      // Insert new
      const res = await supabase.from("guest_list").insert([payload]);
      error = res.error;
    }

    setIsSaving(false);

    if (error) {
      console.error(error);
      alert("Error saving guest: " + error.message);
    } else {
      setIsModalOpen(false);
      loadGuests(); // Fallback reload just in case realtime is sluggish
    }
  };

  return (
    <main className="min-h-screen bg-[#0a0a0c] text-zinc-300 p-4 md:p-6 lg:p-8 overflow-x-hidden selection:bg-[#7C6BAE] selection:text-white">
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Parisienne&family=Inter:wght@400;500;600&display=swap");

        .font-display { font-family: "Playfair Display", serif; }
        .font-script { font-family: "Parisienne", cursive; }
        .font-body { font-family: "Inter", sans-serif; }
      `}</style>

      <div className="w-full mx-auto font-body">
        
        {/* Header */}
        <div className="mb-10 text-center">
          <p className="font-script text-3xl text-[#9D87CD] mb-1">
            with love, always
          </p>

          {/* Cream color for primary text pop */}
          <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#FDFBF7] tracking-tight">
            Our Wedding Guest List
          </h1>

          <div className="flex items-center justify-center gap-3 mt-5">
            <span className="h-px w-20 bg-gradient-to-r from-transparent to-[#7C6BAE]" />
            <Laurel />
            <span className="h-px w-20 bg-gradient-to-l from-transparent to-[#7C6BAE]" />
          </div>

          <p className="text-zinc-400 mt-4">
            Every guest, every detail, kept in one place.
          </p>
        </div>

        {/* Action Bar */}
        <div className="bg-[#121016] rounded-xl shadow-lg border border-[#7C6BAE]/20 p-4 md:p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
            
            {/* Search Input */}
            <div className="relative w-full md:max-w-lg flex-1">
              <svg
                className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9D87CD]"
                fill="none" viewBox="0 0 24 24" stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search by name, side, tier..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-black border border-[#7C6BAE]/30 text-[#FDFBF7] placeholder-[#7C6BAE]/50 rounded-full pl-11 pr-4 py-2.5 w-full focus:outline-none focus:ring-2 focus:ring-[#7C6BAE] focus:border-[#7C6BAE] transition"
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-[#2A203B] text-[#D4C5ED] border border-[#7C6BAE]/40 rounded-full px-5 py-2.5 font-medium text-center whitespace-nowrap text-sm shadow-inner">
                {filteredGuests.length} Guests
              </div>
              <button
                onClick={handleOpenAdd}
                className="bg-[#7C6BAE] hover:bg-[#685994] text-white border border-[#9D87CD] rounded-full px-6 py-2.5 font-semibold transition shadow-[0_0_15px_rgba(124,107,174,0.3)]"
              >
                + Add Guest
              </button>
            </div>
          </div>
        </div>

        {loading && (
          <div className="text-center py-20">
            <p className="font-display text-xl text-[#9D87CD]">Gathering your guests...</p>
          </div>
        )}

        {!loading && filteredGuests.length === 0 && (
          <div className="bg-[#121016] rounded-3xl shadow-sm border border-[#7C6BAE]/20 p-12 text-center">
            <div className="flex justify-center mb-3 opacity-70"><Laurel /></div>
            <h2 className="font-display text-3xl font-semibold text-[#FDFBF7] mt-3">
              No guests found
            </h2>
          </div>
        )}

        {/* Desktop Table */}
        <div className="hidden xl:block overflow-x-auto w-full rounded-xl shadow-lg border border-[#7C6BAE]/20 bg-[#121016]">
          <table className="w-full text-xs">
            <thead className="bg-[#1A1625] text-[#D4C5ED] border-b border-[#7C6BAE]/30">
              <tr>
                <th className="text-left py-3 px-4 font-display font-medium tracking-wide whitespace-nowrap">Name</th>
                <th className="text-left py-3 px-3 font-display font-medium tracking-wide whitespace-nowrap">Side</th>
                <th className="text-left py-3 px-3 font-display font-medium tracking-wide whitespace-nowrap">Category</th>
                <th className="text-center py-3 px-2 font-display font-medium tracking-wide whitespace-nowrap">Closeness</th>
                <th className="text-center py-3 px-2 font-display font-medium tracking-wide whitespace-nowrap">Family</th>
                <th className="text-center py-3 px-2 font-display font-medium tracking-wide whitespace-nowrap">Longevity</th>
                <th className="text-center py-3 px-2 font-display font-medium tracking-wide whitespace-nowrap">Impact</th>
                <th className="text-center py-3 px-3 font-display font-medium tracking-wide whitespace-nowrap">Score</th>
                <th className="text-left py-3 px-3 font-display font-medium tracking-wide whitespace-nowrap">Tier</th>
                <th className="text-left py-3 px-3 font-display font-medium tracking-wide whitespace-nowrap">Location</th>
                <th className="text-right py-3 px-4 font-display font-medium tracking-wide whitespace-nowrap">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredGuests.map((guest, idx) => (
                <tr
                  key={guest.id}
                  className={`border-b border-[#7C6BAE]/10 hover:bg-[#2A203B]/40 transition ${
                    idx % 2 === 1 ? "bg-[#16131C]" : "bg-transparent"
                  }`}
                >
                  <td className="py-2 px-4 font-semibold text-[#FDFBF7] whitespace-nowrap">
                    {guest.first_name} {guest.last_name}
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap"><SidePill side={guest.side} /></td>
                  <td className="py-2 px-3 text-zinc-400 whitespace-nowrap">{guest.category}</td>
                  <td className="py-2 px-2 text-center text-zinc-400">{guest.relationship_closeness}</td>
                  <td className="py-2 px-2 text-center text-zinc-400">{guest.family_importance}</td>
                  <td className="py-2 px-2 text-center text-zinc-400">{guest.relationship_longevity}</td>
                  <td className="py-2 px-2 text-center text-zinc-400">{guest.life_impact}</td>
                  <td className="py-2 px-3 text-center"><ScoreSeal score={guest.total_score} /></td>
                  <td className="py-2 px-3 whitespace-nowrap"><TierPill tier={guest.priority_tier} /></td>
                  <td className="py-2 px-3 text-zinc-400 whitespace-nowrap">{guest.location}</td>
                  <td className="py-2 px-4 text-right whitespace-nowrap space-x-3">
                    <button onClick={() => handleOpenEdit(guest)} className="text-[#9D87CD] hover:text-[#FDFBF7] transition font-medium">
                      Edit
                    </button>
                    <button onClick={() => handleDelete(guest.id)} className="text-[#e27d80] hover:text-[#ff9c9f] transition font-medium">
                      Delete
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
            <div key={guest.id} className="relative bg-[#121016] rounded-2xl shadow-lg border border-[#7C6BAE]/20 p-5 overflow-hidden">
              <span className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#4E3A66] via-[#7C6BAE] to-[#4E3A66]" />

              <div className="flex justify-between items-start">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#FDFBF7]">
                    {guest.first_name} {guest.last_name}
                  </h2>
                  <div className="flex items-center gap-2 mt-2">
                    <SidePill side={guest.side} />
                    <span className="text-[#7C6BAE]/50">•</span>
                    <span className="text-zinc-400 text-xs">{guest.category}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-3">
                  <ScoreSeal score={guest.total_score} />
                  <div className="flex gap-2">
                    <button onClick={() => handleOpenEdit(guest)} className="text-xs text-[#9D87CD] hover:text-white border border-[#9D87CD]/30 rounded-full px-3 py-1 bg-[#2A203B]/50 transition">
                      Edit
                    </button>
                    <button onClick={() => handleDelete(guest.id)} className="text-xs text-[#e27d80] hover:text-white border border-[#e27d80]/30 rounded-full px-3 py-1 bg-[#4a1c20]/40 transition">
                      Delete
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-y-4 gap-x-2 mt-6">
                <Info title="Tier" value={<TierPill tier={guest.priority_tier} />} />
                <Info title="Location" value={guest.location} />
                <Info title="Closeness" value={guest.relationship_closeness} />
                <Info title="Family" value={guest.family_importance} />
                <Info title="Longevity" value={guest.relationship_longevity} />
                <Info title="Impact" value={guest.life_impact} />
                <Info title="Email" value={guest.email} />
                <Info title="Phone" value={guest.phone} />
              </div>

              {guest.notes && (
                <div className="mt-5 pt-4 border-t border-[#7C6BAE]/20">
                  <div className="text-[10px] uppercase tracking-wide text-[#9D87CD] font-medium">Notes</div>
                  <div className="mt-1 text-sm text-zinc-300">{guest.notes}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Add / Edit Guest Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-[#121016] border border-[#7C6BAE]/40 rounded-2xl w-full max-w-3xl shadow-[0_0_40px_rgba(124,107,174,0.15)] my-auto relative">
            
            <div className="p-6 md:p-8">
              <h2 className="font-display text-2xl text-[#FDFBF7] mb-6 border-b border-[#7C6BAE]/20 pb-4">
                {formData.id ? "Edit Guest Details" : "Add New Guest"}
              </h2>

              <form onSubmit={handleSave} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormInput label="First Name" name="first_name" value={formData.first_name} onChange={handleInputChange} required />
                  <FormInput label="Last Name" name="last_name" value={formData.last_name} onChange={handleInputChange} required />
                  
                  <div className="space-y-1">
                    <label className="text-xs uppercase text-[#9D87CD] font-medium tracking-wider">Side</label>
                    <select name="side" value={formData.side} onChange={handleInputChange} className="w-full bg-black border border-[#7C6BAE]/30 rounded-lg p-2.5 text-[#FDFBF7] focus:outline-none focus:border-[#7C6BAE]">
                      <option value="Bride">Bride</option>
                      <option value="Groom">Groom</option>
                      <option value="Both">Both</option>
                    </select>
                  </div>

                  <FormInput label="Category" name="category" value={formData.category} onChange={handleInputChange} placeholder="e.g. Family, Friends, Work" />
                </div>

                <div className="bg-[#1A1625] border border-[#7C6BAE]/20 p-5 rounded-xl">
                  <h3 className="text-sm font-semibold text-[#D4C5ED] mb-4">Grading System (1 - 5)</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <FormInput label="Closeness" name="relationship_closeness" type="number" min="1" max="5" value={formData.relationship_closeness} onChange={handleInputChange} />
                    <FormInput label="Family" name="family_importance" type="number" min="1" max="5" value={formData.family_importance} onChange={handleInputChange} />
                    <FormInput label="Longevity" name="relationship_longevity" type="number" min="1" max="5" value={formData.relationship_longevity} onChange={handleInputChange} />
                    <FormInput label="Impact" name="life_impact" type="number" min="1" max="5" value={formData.life_impact} onChange={handleInputChange} />
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-4">* Score and Tier are calculated automatically upon saving.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormInput label="Location" name="location" value={formData.location} onChange={handleInputChange} />
                  <FormInput label="Phone" name="phone" value={formData.phone} onChange={handleInputChange} />
                  <FormInput label="Email" name="email" type="email" value={formData.email} onChange={handleInputChange} />
                  
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs uppercase text-[#9D87CD] font-medium tracking-wider">Notes</label>
                    <textarea name="notes" value={formData.notes} onChange={handleInputChange} rows={3} className="w-full bg-black border border-[#7C6BAE]/30 rounded-lg p-2.5 text-[#FDFBF7] focus:outline-none focus:border-[#7C6BAE] resize-none"></textarea>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-[#7C6BAE]/20">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-full text-zinc-300 hover:bg-white/5 font-medium transition">
                    Cancel
                  </button>
                  <button type="submit" disabled={isSaving} className="bg-[#7C6BAE] hover:bg-[#685994] text-white px-8 py-2.5 rounded-full font-semibold transition disabled:opacity-50 shadow-lg">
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

// Reusable Input Component for the form
function FormInput({ label, name, type = "text", value, onChange, required = false, min, max, placeholder }: any) {
  return (
    <div className="space-y-1">
      <label className="text-xs uppercase text-[#9D87CD] font-medium tracking-wider">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      <input
        type={type} name={name} value={value} onChange={onChange} required={required} min={min} max={max} placeholder={placeholder}
        className="w-full bg-black border border-[#7C6BAE]/30 rounded-lg p-2.5 text-[#FDFBF7] focus:outline-none focus:border-[#7C6BAE] transition"
      />
    </div>
  );
}

function Info({ title, value }: { title: string; value: any }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-[#9D87CD] font-medium">{title}</div>
      <div className="font-medium text-[#FDFBF7] mt-1 text-sm">
        {value === null || value === undefined || value === "" ? <span className="text-zinc-700">-</span> : value}
      </div>
    </div>
  );
}

function ScoreSeal({ score }: { score: any }) {
  return (
    <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#2A203B] border border-[#7C6BAE]">
      <span className="font-display font-semibold text-[#FDFBF7] text-[11px]">{score ?? "-"}</span>
    </div>
  );
}

function TierPill({ tier }: { tier: string }) {
  if (!tier) return <span className="text-zinc-700">-</span>;
  const t = tier.toLowerCase();
  
  // Adjusted colors for pops of cream and purple
  let classes = "bg-[#1A1625] text-zinc-400 border-zinc-700"; 
  if (t.includes("tier 1") || t.includes("vip")) {
    classes = "bg-[#FDFBF7] text-[#121016] border-transparent shadow-[0_0_10px_rgba(253,251,247,0.3)]"; // Cream pop
  } else if (t.includes("tier 2")) {
    classes = "bg-[#4E3A66] text-[#FDFBF7] border-[#9D87CD]/50"; // Purple pop
  } else if (t.includes("tier 3")) {
    classes = "bg-transparent text-[#D4C5ED] border-[#7C6BAE]/40";
  }

  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${classes}`}>
      {tier}
    </span>
  );
}

function SidePill({ side }: { side: string }) {
  if (!side) return <span className="text-zinc-700">-</span>;
  const s = side.toLowerCase();
  
  const classes = s.includes("groom")
    ? "bg-[#1A1625] text-[#9D87CD] border border-[#4E3A66]"
    : s.includes("bride")
    ? "bg-[#2A203B] text-[#FDFBF7] border border-[#7C6BAE]/50"
    : "bg-transparent text-zinc-400 border border-zinc-700";

  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${classes}`}>
      {side}
    </span>
  );
}

function Laurel() {
  return (
    <svg width="40" height="24" viewBox="0 0 40 24" fill="none" className="shrink-0">
      <path d="M20 2v20" stroke="#7C6BAE" strokeWidth="1.2" />
      <path d="M20 4c-3 1-6 3-6 6M20 8c-3 1-5 3-5 5M20 12c-2.5 1-4 2.5-4 4.5" stroke="#FDFBF7" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M20 4c3 1 6 3 6 6M20 8c3 1 5 3 5 5M20 12c2.5 1 4 2.5 4 4.5" stroke="#9D87CD" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}