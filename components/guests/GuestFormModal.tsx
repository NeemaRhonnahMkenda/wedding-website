"use client";

import { useEffect, useState, type FormEvent } from "react";
import { DECISIONS, DECISION_BY_ID, GRADING_FIELDS, RSVP_STATUSES, SIDES } from "@/lib/guests/constants";
import type { ActionResult, GuestFormData, InviteDecision } from "@/lib/guests/types";
import { computeScore, suggestedDecision, tierFromScore } from "@/lib/guests/utils";
import { CheckboxField, HeartRating, SelectField, TextArea, TextField } from "./FormFields";
import { ScoreSeal, TierPill } from "./Pills";
import { Flourish, SectionHeading } from "./theme";

/**
 * Add / edit a guest. Give it a `key` (e.g. the guest id) so it resets when a different guest opens.
 */
export function GuestFormModal({ initial, onSave, onDelete, onClose }: {
  initial: GuestFormData;
  onSave: (form: GuestFormData) => Promise<ActionResult>;
  onDelete: (id: number) => Promise<ActionResult>;
  onClose: () => void;
}) {
  const [form, setForm] = useState<GuestFormData>(initial);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = !!form.id;
  const score = computeScore(form);
  const tier = tierFromScore(score);
  const suggestion = suggestedDecision(score);

  // Close on Escape and lock background scroll while open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const update = (name: string, value: unknown) => setForm((f) => ({ ...f, [name]: value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await onSave(form);
    setSaving(false);
    if (!res.ok) setError(res.message);
  };

  const handleDelete = async () => {
    if (!form.id) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    const res = await onDelete(form.id);
    setSaving(false);
    if (!res.ok) setError(res.message);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3A3F44]/60 backdrop-blur-sm p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-form-title"
    >
      <div className="paper-texture border border-[#E5D3B3] rounded-3xl w-full max-w-4xl shadow-2xl relative max-h-[92vh] overflow-y-auto overflow-x-hidden fade-up">
        <div className="absolute inset-2 rounded-[1.25rem] border border-[#E5D3B3]/50 pointer-events-none" />

        <form onSubmit={handleSubmit} className="relative p-6 md:p-10 space-y-8 font-body">
          {/* Header */}
          <div className="text-center">
            <p className="font-script text-2xl text-[#A8B39B]">{isEdit ? "the details of" : "adding someone special"}</p>
            <h2 id="guest-form-title" className="font-display text-3xl md:text-4xl text-[#3A3F44]">
              {isEdit ? `${form.first_name} ${form.last_name}`.trim() || "Guest" : "A New Guest"}
            </h2>
            <div className="mt-4"><Flourish width="w-16" /></div>
            <button type="button" onClick={onClose} aria-label="Close" className="absolute top-5 right-5 w-9 h-9 rounded-full text-[#3A3F44]/50 hover:text-[#3A3F44] hover:bg-[#E5D3B3]/30 transition text-xl leading-none">
              ×
            </button>
          </div>

          {/* Section 1: invite decision */}
          <div>
            <SectionHeading color="#B8975A">Where do they stand?</SectionHeading>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {DECISIONS.map((d) => {
                const active = form.invite_decision === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => update("invite_decision", d.id as InviteDecision)}
                    aria-pressed={active}
                    className={`relative rounded-2xl border-2 p-3 text-left transition ${active ? "shadow-md" : "opacity-75 hover:opacity-100"}`}
                    style={{ background: d.tint, borderColor: active ? d.accent : `${d.accent}30` }}
                  >
                    {suggestion === d.id && (
                      <span className="absolute -top-2 right-2 text-[9px] uppercase tracking-wider font-bold bg-white border rounded-full px-2 py-0.5" style={{ color: d.accent, borderColor: d.accent }}>
                        suggested
                      </span>
                    )}
                    <span className="block font-display font-semibold text-[#3A3F44]">{d.label}</span>
                    <span className="block text-[11px] text-[#3A3F44]/55 mt-0.5">{d.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: grading */}
          <div>
            <SectionHeading color="#B5657A" aside="(score and tier update as you go)">How important is it to invite them?</SectionHeading>
            <div className="grid md:grid-cols-[1fr_auto] gap-4 items-stretch">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {GRADING_FIELDS.map((f) => (
                  <HeartRating key={f.name} label={f.label} hint={f.hint} name={f.name} value={Number(form[f.name]) || 0} onChange={update} />
                ))}
              </div>
              <div className="flex md:flex-col items-center justify-center gap-3 bg-white rounded-2xl border border-[#E5D3B3]/60 px-6 py-4 text-center">
                <ScoreSeal score={score} size="lg" />
                <div>
                  <TierPill tier={tier} />
                  <p className="text-[11px] text-[#3A3F44]/50 mt-1.5 max-w-[9rem]">
                    Suggests <span className="font-semibold">{DECISION_BY_ID[suggestion].label}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: personal details */}
          <div>
            <SectionHeading>Personal details</SectionHeading>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-white p-5 rounded-2xl border border-[#E5D3B3]/50 shadow-sm">
              <TextField label="First name" name="first_name" value={form.first_name} onChange={update} required autoFocus={!isEdit} />
              <TextField label="Last name" name="last_name" value={form.last_name} onChange={update} required />
              <SelectField label="Side" name="side" value={form.side} options={SIDES} onChange={update} />
              <TextField label="Category" name="category" value={form.category} onChange={update} placeholder="e.g. Family, Uni friends, Work" list="guest-categories" />
              <datalist id="guest-categories">
                {["Family", "Extended Family", "Friends", "School Friends", "Work", "Church", "Neighbours", "Family Friends"].map((c) => <option key={c} value={c} />)}
              </datalist>
              <TextField label="Location" name="location" value={form.location} onChange={update} placeholder="City / town" />
              <TextField label="Phone" name="phone" type="tel" value={form.phone} onChange={update} />
              <TextField label="Email" name="email" type="email" value={form.email} onChange={update} />
            </div>
          </div>

          {/* Section 4: RSVP */}
          <div>
            <SectionHeading color="#9C86C2">Invitation &amp; RSVP</SectionHeading>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-5 rounded-2xl border border-[#E5D3B3]/50 shadow-sm">
              <SelectField label="RSVP status" name="rsvp_status" value={form.rsvp_status} options={RSVP_STATUSES} onChange={update} />
              <TextField label="Invitation date" name="invitation_date" type="date" value={form.invitation_date} onChange={update} />
              <CheckboxField label="Invitation sent" name="invitation_sent" checked={form.invitation_sent} onChange={update} />
              <CheckboxField label="Has a plus one" name="plus_one" checked={form.plus_one} onChange={update} />
              {form.plus_one && (
                <div className="md:col-span-2">
                  <TextField label="Plus one name" name="plus_one_name" value={form.plus_one_name} onChange={update} placeholder="Leave blank if unknown" />
                </div>
              )}
            </div>
          </div>

          {/* Section 5: day-of */}
          <div>
            <SectionHeading color="#B8975A">On the day</SectionHeading>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 bg-white p-5 rounded-2xl border border-[#E5D3B3]/50 shadow-sm">
              <div className="lg:col-span-2"><TextField label="Meal choice" name="meal_choice" value={form.meal_choice} onChange={update} placeholder="e.g. Chicken, Beef, Vegetarian" /></div>
              <div className="lg:col-span-2"><TextField label="Dietary requirements" name="dietary_requirements" value={form.dietary_requirements} onChange={update} placeholder="e.g. Nut allergy, Gluten-free" /></div>
              <div className="lg:col-span-2"><TextField label="Table number" name="table_number" value={form.table_number} onChange={update} /></div>
              <div className="lg:col-span-2"><TextField label="Seat number" name="seat_number" value={form.seat_number} onChange={update} /></div>
              <div className="md:col-span-2 lg:col-span-4">
                <TextArea label="Notes" name="notes" value={form.notes} onChange={update} placeholder="Anything to remember: who they'll know, why we're debating..." />
              </div>
            </div>
          </div>

          {error && (
            <p className="text-sm text-[#B5657A] bg-[#B5657A]/10 border border-[#B5657A]/30 rounded-xl px-4 py-3">{error}</p>
          )}

          {/* Actions */}
          <div className="flex flex-wrap justify-between items-center gap-3 pt-6 border-t border-[#E5D3B3] sticky bottom-0 bg-[#FDFBF7]/95 backdrop-blur pb-2 -mx-2 px-2">
            {isEdit ? (
              <button
                type="button"
                onClick={handleDelete}
                onBlur={() => setConfirmDelete(false)}
                disabled={saving}
                className={`text-xs rounded-full px-4 py-2 font-semibold border transition ${
                  confirmDelete ? "bg-[#B5657A] text-white border-[#B5657A]" : "text-[#B5657A] border-[#B5657A]/30 bg-[#B5657A]/10 hover:bg-[#B5657A]/20"
                }`}
              >
                {confirmDelete ? "Click again to delete" : "Remove guest"}
              </button>
            ) : <span />}
            <div className="flex gap-3">
              <button type="button" onClick={onClose} className="px-6 py-3 rounded-full text-[#3A3F44] hover:bg-[#E5D3B3]/30 font-medium transition">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="bg-[#3A3F44] hover:bg-[#2A2E33] text-[#FDFBF7] px-10 py-3 rounded-full font-semibold transition disabled:opacity-50 shadow-md border border-[#E5D3B3]">
                {saving ? "Saving..." : isEdit ? "Save changes" : "Add to the list"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
