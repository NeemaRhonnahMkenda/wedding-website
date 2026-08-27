"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function PlaylistPage() {
  const [query, setQuery] = useState("");
  const [songs, setSongs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [requestedSongs, setRequestedSongs] = useState<
    Record<string, "pending" | "approved" | "rejected">
  >({});

  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Auto-dismiss toast
  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => {
      setMessage(null);
    }, 5000);

    return () => clearTimeout(timer);
  }, [message]);

  // Load requested songs + realtime updates
  useEffect(() => {
    loadRequestedSongs();

    const channel = supabase
      .channel("song-requests")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "song_requests",
        },
        () => {
          loadRequestedSongs();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function searchSongs() {
    if (!query.trim()) return;

    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch(
        `/api/spotify/search?q=${encodeURIComponent(query)}`
      );

      const data = await response.json();

      setSongs(data);
    } catch (error) {
      console.error(error);

      setMessage({
        type: "error",
        text: "Something went wrong while searching Spotify.",
      });
    }

    setLoading(false);
  }

  async function loadRequestedSongs() {
    const { data, error } = await supabase
      .from("song_requests")
      .select("spotify_id, status");

    if (error) {
      console.error(error);
      return;
    }

    const map: Record<string, "pending" | "approved" | "rejected"> = {};

    data.forEach((song) => {
      map[song.spotify_id] = song.status;
    });

    setRequestedSongs(map);
  }

  async function requestSong(song: any) {
    const artistNames = song.artists
      .map((artist: any) => artist.name)
      .join(", ");

    const { error } = await supabase.from("song_requests").insert([
      {
        spotify_id: song.id,
        song_name: song.name,
        artist_name: artistNames,
        album_image: song.album?.images?.[0]?.url || "",
        spotify_url: song.external_urls?.spotify || "",
        status: "pending",
      },
    ]);

    if (error) {
      console.error(error);

      setMessage({
        type: "error",
        text: `Failed to submit "${song.name}".`,
      });

      return;
    }

    setMessage({
      type: "success",
      text: `Successfully requested "${song.name}" by ${artistNames} ❤️`,
    });

    // Refresh the status map so the button changes immediately
    await loadRequestedSongs();
  }

  return (
    <main className="min-h-screen bg-[#FDFBF7] text-[#3A3F44] p-4 md:p-6 lg:p-8 overflow-x-hidden selection:bg-[#E5D3B3] selection:text-[#3A3F44]">
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Parisienne&family=Inter:wght@400;500;600&display=swap");

        .font-display {
          font-family: "Playfair Display", serif;
        }
        .font-script {
          font-family: "Parisienne", cursive;
        }
        .font-body {
          font-family: "Inter", sans-serif;
        }

        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .toast-enter {
          animation: slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* Toast notification (Right Side) */}
      {message && (
        <div
          className={`toast-enter fixed top-24 right-6 z-50 max-w-sm rounded-xl shadow-lg border px-5 py-4 flex items-start gap-3 ${
            message.type === "success"
              ? "bg-[#FDFBF7] border-[#A8B39B]/50 text-[#3A3F44]" 
              : "bg-[#FDFBF7] border-[#B5657A]/50 text-[#3A3F44]"
          }`}
        >
          <span className="mt-0.5 shrink-0">
            {message.type === "success" ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#A8B39B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#B5657A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            )}
          </span>

          <p className="font-medium text-sm leading-snug flex-1 font-body">
            {message.text}
          </p>

          <button
            onClick={() => setMessage(null)}
            className="shrink-0 opacity-60 hover:opacity-100 transition mt-0.5"
            aria-label="Dismiss"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}

      {/* Expanded to full width */}
      <div className="w-full mx-auto font-body">
        
        {/* Header */}
        <div className="mb-10 text-center">
          <p className="font-script text-3xl text-[#C9B6E4] mb-1">
            help us build the playlist
          </p>

          <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#3A3F44] tracking-tight">
            Wedding Song Requests
          </h1>

          <div className="flex items-center justify-center gap-3 mt-5">
            <span className="h-px w-20 bg-gradient-to-r from-transparent to-[#E5D3B3]" />
            <Laurel />
            <span className="h-px w-20 bg-gradient-to-l from-transparent to-[#E5D3B3]" />
          </div>

          <p className="text-[#3A3F44]/60 mt-4">
            Help us create the soundtrack to our forever ❤️
          </p>
        </div>

        {/* Search box */}
        <div className="bg-white rounded-3xl shadow-sm border border-[#E5D3B3]/60 p-6 md:p-8 mb-8">
          <h2 className="font-display text-2xl font-semibold text-[#3A3F44] mb-5">
            Search Spotify
          </h2>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Search for a song..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  searchSongs();
                }
              }}
              className="flex-1 bg-[#FDFBF7] border border-[#E5D3B3] text-[#3A3F44] placeholder-[#3A3F44]/40 rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-[#E5D3B3] focus:border-[#E5D3B3] transition"
            />

            <button
              onClick={searchSongs}
              className="bg-[#3A3F44] hover:bg-[#2A2E33] text-[#FDFBF7] px-8 py-3.5 rounded-xl font-semibold transition shadow-sm border border-[#E5D3B3] whitespace-nowrap"
            >
              Search
            </button>
          </div>
        </div>

        {loading && (
          <div className="text-center mb-10">
            <p className="font-display text-xl text-[#C9B6E4] animate-pulse">
              Searching Spotify...
            </p>
          </div>
        )}

        {/* Compact results grid — uses full screen width */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-4">
          {songs.map((song) => (
            <div
              key={song.id}
              className="bg-white rounded-2xl shadow-sm border border-[#E5D3B3]/60 overflow-hidden flex flex-col group hover:border-[#E5D3B3] hover:shadow-md transition-all"
            >
              <div className="aspect-square relative overflow-hidden bg-[#FDFBF7]">
                <img
                  src={song.album?.images?.[0]?.url}
                  alt={song.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>

              <div className="p-3.5 flex flex-col flex-1 relative z-10 bg-white border-t border-[#E5D3B3]/20">
                <h3 className="font-display font-semibold text-sm text-[#3A3F44] truncate">
                  {song.name}
                </h3>

                <p className="text-[#3A3F44]/60 text-xs truncate mb-3">
                  {song.artists?.map((artist: any) => artist.name).join(", ")}
                </p>

                <div className="flex items-center gap-2 mt-auto">
                  <RequestButton
                    status={requestedSongs[song.id]}
                    onRequest={() => requestSong(song)}
                  />

                  <a
                    href={song.external_urls?.spotify}
                    target="_blank"
                    rel="noreferrer"
                    title="Open in Spotify"
                    className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border border-[#E5D3B3] text-[#A8B39B] hover:bg-[#A8B39B]/10 hover:text-[#3A3F44] transition"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14V3zM5 5h6v2H5v12h12v-6h2v6a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

// Request button — styled for the wedding palette
function RequestButton({
  status,
  onRequest,
}: {
  status?: "pending" | "approved" | "rejected";
  onRequest: () => void;
}) {
  if (status === "pending") {
    return (
      <button
        disabled
        className="flex-1 bg-[#FDFBF7] text-[#3A3F44]/50 border border-[#E5D3B3] py-1.5 rounded-lg text-[10px] font-semibold uppercase tracking-wider cursor-not-allowed"
      >
        Pending
      </button>
    );
  }

  if (status === "approved") {
    return (
      <button
        disabled
        className="flex-1 bg-[#A8B39B]/20 text-[#3A3F44] border border-[#A8B39B]/40 py-1.5 rounded-lg text-[10px] font-semibold uppercase tracking-wider cursor-not-allowed"
      >
        Approved
      </button>
    );
  }

  if (status === "rejected") {
    return (
      <button
        disabled
        className="flex-1 bg-[#B5657A]/10 text-[#B5657A] border border-[#B5657A]/30 py-1.5 rounded-lg text-[10px] font-semibold uppercase tracking-wider cursor-not-allowed"
      >
        Rejected
      </button>
    );
  }

  return (
    <button
      onClick={onRequest}
      className="flex-1 bg-[#3A3F44] hover:bg-[#2A2E33] text-[#FDFBF7] py-1.5 rounded-lg text-xs font-semibold transition border border-[#E5D3B3]"
    >
      Request ❤
    </button>
  );
}

// Custom botanical divider using the full wedding palette
function Laurel() {
  return (
    <svg width="40" height="24" viewBox="0 0 40 24" fill="none" className="shrink-0 mx-auto">
      {/* Center stem: Champagne Gold */}
      <path d="M20 2v20" stroke="#E5D3B3" strokeWidth="1.2" />
      {/* Left leaves: Sage Green */}
      <path d="M20 4c-3 1-6 3-6 6M20 8c-3 1-5 3-5 5M20 12c-2.5 1-4 2.5-4 4.5" stroke="#A8B39B" strokeWidth="1.2" strokeLinecap="round" />
      {/* Right leaves: Soft Lavender */}
      <path d="M20 4c3 1 6 3 6 6M20 8c3 1 5 3 5 5M20 12c2.5 1 4 2.5 4 4.5" stroke="#C9B6E4" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}