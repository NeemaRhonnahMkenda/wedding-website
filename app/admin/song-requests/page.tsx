"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Status = "pending" | "approved" | "rejected";

export default function SongRequestsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<Status>("pending");

  // Custom Toast State
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Helper to show toasts
  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  async function loadRequests() {
    setLoading(true);

    const { data, error } = await supabase
      .from("song_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      showToast("Failed to load requests.", "error");
      setLoading(false);
      return;
    }

    setRequests(data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadRequests();

    const channel = supabase
      .channel("song-requests")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "song_requests" },
        () => { loadRequests(); }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function updateStatus(request: any, status: Status) {
    setProcessingId(request.id);

    try {
      let response;

      if (status === "rejected") {
        response = await fetch("/api/spotify/reject", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: request.id, spotifyId: request.spotify_id }),
        });
      } else if (status === "approved") {
        response = await fetch("/api/spotify/approve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: request.id, spotifyId: request.spotify_id }),
        });
      } else {
        const { error } = await supabase
          .from("song_requests")
          .update({ status })
          .eq("id", request.id);

        if (error) throw error;
        response = { ok: true };
      }

      if (!response.ok) {
        throw new Error("Unable to update status.");
      }

      await loadRequests();
      showToast(`Song successfully ${status}!`, "success");
    } catch (err) {
      console.error(err);
      showToast(`Failed to mark song as ${status}.`, "error");
    }

    setProcessingId(null);
  }

  const pending = useMemo(() => requests.filter((r) => r.status === "pending"), [requests]);
  const approved = useMemo(() => requests.filter((r) => r.status === "approved"), [requests]);
  const rejected = useMemo(() => requests.filter((r) => r.status === "rejected"), [requests]);

  const visibleRequests = useMemo(() => {
    switch (activeTab) {
      case "approved": return approved;
      case "rejected": return rejected;
      default: return pending;
    }
  }, [activeTab, pending, approved, rejected]);

  function togglePlayer(id: number) {
    setExpandedId((current) => (current === id ? null : id));
  }

  // Adjusted Badges matching the guest list tier pills
  function badge(status: string) {
    switch (status) {
      case "approved":
        return (
          <span className="inline-flex items-center gap-1.5 bg-[#FDFBF7] text-[#121016] border-transparent shadow-[0_0_10px_rgba(253,251,247,0.3)] px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-bold whitespace-nowrap border">
            Approved
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1.5 bg-[#4E3A66] text-[#FDFBF7] border-[#9D87CD]/50 px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-bold whitespace-nowrap border">
            Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 bg-transparent text-[#D4C5ED] border-[#7C6BAE]/40 px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-bold whitespace-nowrap border">
            Pending
          </span>
        );
    }
  }

  function tabButton(label: string, value: Status, count: number) {
    const active = activeTab === value;
    return (
      <button
        onClick={() => setActiveTab(value)}
        className={`px-6 py-2.5 rounded-full font-display font-semibold transition tracking-wide text-sm ${
          active
            ? "bg-[#7C6BAE] text-white shadow-[0_0_15px_rgba(124,107,174,0.3)] border border-[#9D87CD]"
            : "bg-[#121016] hover:bg-[#2A203B] border border-[#7C6BAE]/30 text-[#9D87CD]"
        }`}
      >
        {label} ({count})
      </button>
    );
  }

  return (
    <main className="min-h-screen bg-[#0a0a0c] text-zinc-300 p-4 md:p-6 lg:p-8 overflow-x-hidden selection:bg-[#7C6BAE] selection:text-white relative">
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Parisienne&family=Inter:wght@400;500;600&display=swap");

        .font-display { font-family: "Playfair Display", serif; }
        .font-script { font-family: "Parisienne", cursive; }
        .font-body { font-family: "Inter", sans-serif; }

        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .toast-enter {
          animation: slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* Toast Notification Container (Right Side) */}
      {toast && (
        <div className="fixed top-24 right-6 z-50 toast-enter">
          <div className={`flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] border ${
            toast.type === "success" 
              ? "bg-[#1A1625] border-[#7C6BAE]/50 text-[#FDFBF7]" 
              : "bg-[#2A1618] border-[#E27D80]/50 text-[#FDFBF7]"
          }`}>
            {toast.type === "success" ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9D87CD" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E27D80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            )}
            <span className="font-medium text-sm font-body">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Full width container */}
      <div className="w-full mx-auto font-body">
        
        {/* Header */}
        <div className="mb-10 text-center">
          <p className="font-script text-3xl text-[#9D87CD] mb-1">
            the soundtrack to our day
          </p>

          <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#FDFBF7] tracking-tight">
            Wedding Song Requests
          </h1>

          <div className="flex items-center justify-center gap-3 mt-5">
            <span className="h-px w-20 bg-gradient-to-r from-transparent to-[#7C6BAE]" />
            <Laurel />
            <span className="h-px w-20 bg-gradient-to-l from-transparent to-[#7C6BAE]" />
          </div>

          <p className="text-zinc-400 mt-4">
            Review guest requests before adding them to your Spotify playlist.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex justify-center gap-3 mb-8 border-b border-[#7C6BAE]/20 pb-6 overflow-x-auto">
          {tabButton("Pending", "pending", pending.length)}
          {tabButton("Approved", "approved", approved.length)}
          {tabButton("Rejected", "rejected", rejected.length)}
        </div>

        {loading && (
          <div className="text-center py-20">
            <p className="font-display text-xl text-[#9D87CD]">
              Gathering song requests...
            </p>
          </div>
        )}

        {!loading && visibleRequests.length === 0 && (
          <div className="bg-[#121016] rounded-3xl shadow-lg border border-[#7C6BAE]/20 p-16 text-center max-w-4xl mx-auto">
            <div className="flex justify-center mb-3 opacity-70"><Laurel /></div>
            <h2 className="font-display text-3xl font-semibold text-[#FDFBF7] mt-3">
              No {activeTab} songs
            </h2>
            <p className="mt-4 text-zinc-400">
              Songs in this category will appear here.
            </p>
          </div>
        )}

        {/* Full width list layout */}
        <div className="flex flex-col gap-4">
          {visibleRequests.map((request) => {
            const isExpanded = expandedId === request.id;

            return (
              <div
                key={request.id}
                className="relative bg-[#121016] hover:bg-[#16131C] rounded-2xl shadow-lg border border-[#7C6BAE]/20 overflow-hidden transition"
              >
                <span className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-[#4E3A66] via-[#7C6BAE] to-[#4E3A66]" />

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 pl-6 pr-4 py-4">
                  
                  {/* Left Side: Art & Info */}
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <img
                      src={request.album_image}
                      alt={request.song_name}
                      className="w-14 h-14 rounded-lg shadow-md object-cover border border-[#7C6BAE]/30 shrink-0"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <h2 className="font-display text-lg font-semibold text-[#FDFBF7] truncate">
                          {request.song_name}
                        </h2>
                        {badge(request.status)}
                      </div>
                      <p className="text-zinc-400 text-sm truncate">
                        {request.artist_name}
                      </p>
                    </div>
                  </div>

                  {/* Right Side: Actions */}
                  <div className="shrink-0 flex items-center justify-end gap-3 sm:w-auto w-full border-t sm:border-t-0 border-[#7C6BAE]/10 pt-3 sm:pt-0">
                    
                    {/* Play Toggle */}
                    <button
                      onClick={() => togglePlayer(request.id)}
                      aria-label={isExpanded ? "Close preview" : "Play preview"}
                      className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition border ${
                        isExpanded
                          ? "bg-[#7C6BAE] border-[#9D87CD] text-white shadow-[0_0_10px_rgba(124,107,174,0.4)]"
                          : "bg-[#2A203B] border-[#7C6BAE]/40 text-[#9D87CD] hover:bg-[#4E3A66] hover:text-[#FDFBF7]"
                      }`}
                    >
                      {isExpanded ? (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                          <rect x="5" y="4" width="5" height="16" rx="1" />
                          <rect x="14" y="4" width="5" height="16" rx="1" />
                        </svg>
                      ) : (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M6 4.5v15l13-7.5-13-7.5z" />
                        </svg>
                      )}
                    </button>

                    {/* Pending Actions */}
                    {request.status === "pending" && (
                      <>
                        <button
                          onClick={() => updateStatus(request, "approved")}
                          disabled={processingId === request.id}
                          className="bg-[#7C6BAE] hover:bg-[#685994] text-white px-5 py-2 rounded-full text-sm font-semibold transition disabled:opacity-50 shadow-md border border-[#9D87CD]/50"
                        >
                          {processingId === request.id ? "..." : "Approve"}
                        </button>

                        <button
                          onClick={() => updateStatus(request, "rejected")}
                          disabled={processingId === request.id}
                          className="bg-[#2A203B] hover:bg-[#4E3A66] text-[#D4C5ED] border border-[#7C6BAE]/40 px-5 py-2 rounded-full text-sm font-semibold transition disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {/* Move to Rejected (From Approved) */}
                    {request.status === "approved" && (
                      <button
                        onClick={() => updateStatus(request, "rejected")}
                        disabled={processingId === request.id}
                        className="text-xs border border-[#E27D80]/40 text-[#E27D80] hover:bg-[#4a1c20]/40 rounded-full px-4 py-2 transition font-medium"
                      >
                        {processingId === request.id ? "..." : "Move to Rejected"}
                      </button>
                    )}

                    {/* Move to Approved (From Rejected) */}
                    {request.status === "rejected" && (
                      <button
                        onClick={() => updateStatus(request, "approved")}
                        disabled={processingId === request.id}
                        className="text-xs border border-[#7C6BAE]/50 text-[#9D87CD] hover:bg-[#2A203B] hover:text-[#FDFBF7] rounded-full px-4 py-2 transition font-medium"
                      >
                        {processingId === request.id ? "..." : "Move to Approved"}
                      </button>
                    )}

                    {/* Spotify Link */}
                    <a
                      href={request.spotify_url}
                      target="_blank"
                      rel="noreferrer"
                      title="Open in Spotify"
                      className="w-10 h-10 rounded-full flex items-center justify-center border border-[#7C6BAE]/40 text-[#9D87CD] hover:bg-[#2A203B] hover:text-[#FDFBF7] transition shrink-0"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14V3zM5 5h6v2H5v12h12v-6h2v6a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z" />
                      </svg>
                    </a>
                  </div>
                </div>

                {/* Inline preview player */}
                {isExpanded && (
                  <div className="px-6 pb-4 pt-0">
                    <iframe
                      src={`https://open.spotify.com/embed/track/${request.spotify_id}?utm_source=generator&theme=0`}
                      width="100%"
                      height="80"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      className="rounded-xl shadow-md border border-[#7C6BAE]/30"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}

// Signature botanical divider matches the theme
function Laurel() {
  return (
    <svg width="40" height="24" viewBox="0 0 40 24" fill="none" className="shrink-0 mx-auto">
      <path d="M20 2v20" stroke="#7C6BAE" strokeWidth="1.2" />
      <path d="M20 4c-3 1-6 3-6 6M20 8c-3 1-5 3-5 5M20 12c-2.5 1-4 2.5-4 4.5" stroke="#FDFBF7" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M20 4c3 1 6 3 6 6M20 8c3 1 5 3 5 5M20 12c2.5 1 4 2.5 4 4.5" stroke="#9D87CD" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}