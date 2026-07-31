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
    <main className="min-h-screen bg-[#0a0a0c] text-zinc-300 p-4 md:p-6 lg:p-8 overflow-x-hidden selection:bg-[#7C6BAE] selection:text-white">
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
          className={`toast-enter fixed top-24 right-6 z-50 max-w-sm rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] border px-5 py-4 flex items-start gap-3 ${
            message.type === "success"
              ? "bg-[#162319] border-[#4A724E]/50 text-[#A3C29D]" // Green theme
              : "bg-[#2A1618] border-[#E27D80]/50 text-[#FDFBF7]" // Red theme
          }`}
        >
          <span className="mt-0.5 shrink-0">
            {message.type === "success" ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#A3C29D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E27D80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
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
          <p className="font-script text-3xl text-[#9D87CD] mb-1">
            help us build the playlist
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
            Help us create the soundtrack to our forever ❤️
          </p>
        </div>

        {/* Search box */}
        <div className="bg-[#121016] rounded-3xl shadow-lg border border-[#7C6BAE]/20 p-6 md:p-8 mb-8">
          <h2 className="font-display text-2xl font-semibold text-[#FDFBF7] mb-5">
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
              className="flex-1 bg-black border border-[#7C6BAE]/30 text-[#FDFBF7] placeholder-[#7C6BAE]/50 rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-[#7C6BAE] focus:border-[#7C6BAE] transition"
            />

            <button
              onClick={searchSongs}
              className="bg-[#7C6BAE] hover:bg-[#685994] text-white px-8 py-3.5 rounded-xl font-semibold transition shadow-[0_0_15px_rgba(124,107,174,0.3)] whitespace-nowrap"
            >
              Search
            </button>
          </div>
        </div>

        {loading && (
          <div className="text-center mb-10">
            <p className="font-display text-xl text-[#9D87CD] animate-pulse">
              Searching Spotify...
            </p>
          </div>
        )}

        {/* Compact results grid — uses full screen width */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-4">
          {songs.map((song) => (
            <div
              key={song.id}
              className="bg-[#121016] rounded-2xl shadow-lg border border-[#7C6BAE]/20 overflow-hidden flex flex-col group hover:border-[#7C6BAE]/50 transition-colors"
            >
              <div className="aspect-square relative overflow-hidden">
                <img
                  src={song.album?.images?.[0]?.url}
                  alt={song.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {/* Subtle gradient overlay to make image feel moody */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#121016] via-transparent to-transparent opacity-80" />
              </div>

              <div className="p-3.5 flex flex-col flex-1 relative z-10 -mt-4 bg-[#121016]">
                <h3 className="font-display font-semibold text-sm text-[#FDFBF7] truncate">
                  {song.name}
                </h3>

                <p className="text-zinc-400 text-xs truncate mb-3">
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
                    className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border border-[#7C6BAE]/40 text-[#9D87CD] hover:bg-[#2A203B] hover:text-[#FDFBF7] transition"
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

// Request button — styled for dark mode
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
        className="flex-1 bg-transparent text-[#D4C5ED] border border-[#7C6BAE]/40 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider cursor-not-allowed opacity-70"
      >
        Pending
      </button>
    );
  }

  if (status === "approved") {
    return (
      <button
        disabled
        className="flex-1 bg-[#162319] text-[#A3C29D] border border-[#4A724E]/50 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider cursor-not-allowed opacity-90"
      >
        Approved
      </button>
    );
  }

  if (status === "rejected") {
    return (
      <button
        disabled
        className="flex-1 bg-[#2A1618] text-[#E27D80] border border-[#E27D80]/30 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider cursor-not-allowed opacity-70"
      >
        Rejected
      </button>
    );
  }

  return (
    <button
      onClick={onRequest}
      className="flex-1 bg-[#7C6BAE] hover:bg-[#685994] text-white py-1.5 rounded-lg text-xs font-semibold transition border border-[#9D87CD]"
    >
      Request ❤
    </button>
  );
}

// Signature botanical divider matches the dark monochrome styling
function Laurel() {
  return (
    <svg width="40" height="24" viewBox="0 0 40 24" fill="none" className="shrink-0 mx-auto">
      <path d="M20 2v20" stroke="#7C6BAE" strokeWidth="1.2" />
      <path
        d="M20 4c-3 1-6 3-6 6M20 8c-3 1-5 3-5 5M20 12c-2.5 1-4 2.5-4 4.5"
        stroke="#FDFBF7"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M20 4c3 1 6 3 6 6M20 8c3 1 5 3 5 5M20 12c2.5 1 4 2.5 4 4.5"
        stroke="#9D87CD"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}