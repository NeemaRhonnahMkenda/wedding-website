"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ApprovedSongsPage() {
  const [songs, setSongs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  async function loadApprovedSongs() {
    setLoading(true);
    
    // Fetch only songs that have been approved
    const { data, error } = await supabase
      .from("song_requests")
      .select("*")
      .eq("status", "approved")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
    } else {
      setSongs(data || []);
    }
    
    setLoading(false);
  }

  useEffect(() => {
    loadApprovedSongs();

    // Listen for realtime updates
    const channel = supabase
      .channel("public-approved-songs")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "song_requests" },
        () => loadApprovedSongs()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  function togglePlayer(id: number) {
    setExpandedId((current) => (current === id ? null : id));
  }

  return (
    <main className="min-h-screen bg-[#FDFBF7] text-[#3A3F44] p-4 md:p-6 lg:p-10 overflow-x-hidden selection:bg-[#E5D3B3] selection:text-[#3A3F44]">
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Parisienne&family=Inter:wght@400;500;600&display=swap");

        .font-display { font-family: "Playfair Display", serif; }
        .font-script { font-family: "Parisienne", cursive; }
        .font-body { font-family: "Inter", sans-serif; }
      `}</style>

      <div className="max-w-4xl mx-auto font-body">
        
        {/* Header */}
        <div className="mb-12 text-center">
          <p className="font-script text-3xl text-[#C9B6E4] mb-2">
            the soundtrack to our forever
          </p>

          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-semibold text-[#3A3F44] tracking-tight">
            Our Official Playlist
          </h1>

          <div className="flex items-center justify-center gap-3 mt-6">
            <span className="h-px w-16 md:w-24 bg-gradient-to-r from-transparent to-[#E5D3B3]" />
            <Laurel />
            <span className="h-px w-16 md:w-24 bg-gradient-to-l from-transparent to-[#E5D3B3]" />
          </div>

          <p className="text-[#3A3F44]/70 mt-6 max-w-xl mx-auto leading-relaxed">
            Here is a sneak peek at the songs that will keep us dancing all night. 
            Hit play, turn up the volume, and get into the wedding mood!
          </p>
          
          <div className="mt-8">
            <Link 
              href="/playlist" 
              className="inline-block bg-white hover:bg-[#FDFBF7] text-[#A8B39B] border border-[#A8B39B]/40 px-8 py-3 rounded-full text-sm font-semibold transition shadow-sm"
            >
              Request a Song
            </Link>
          </div>
        </div>

        {loading && (
          <div className="text-center py-24">
            <p className="font-display text-xl text-[#A8B39B] animate-pulse">
              Loading the playlist...
            </p>
          </div>
        )}

        {!loading && songs.length === 0 && (
          <div className="bg-white rounded-3xl shadow-sm border border-[#E5D3B3]/60 p-16 text-center">
            <div className="flex justify-center mb-4 opacity-70"><Laurel /></div>
            <h2 className="font-display text-3xl font-semibold text-[#3A3F44] mt-3">
              The Playlist is Empty
            </h2>
            <p className="mt-4 text-[#3A3F44]/60">
              We are still curating our perfect wedding soundtrack. Check back soon!
            </p>
          </div>
        )}

        {/* Playable List */}
        <div className="space-y-3">
          {songs.map((song) => {
            const isExpanded = expandedId === song.id;

            return (
              <div
                key={song.id}
                className="relative bg-white rounded-2xl shadow-sm border border-[#E5D3B3]/60 overflow-hidden transition-all duration-300"
              >
                {/* Subtle side gradient accent */}
                <span className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-[#A8B39B] via-[#E5D3B3] to-[#C9B6E4]" />

                <div className="flex items-center gap-4 pl-6 pr-4 py-3">
                  {/* Album Art */}
                  <img
                    src={song.album_image}
                    alt={song.song_name}
                    className="w-14 h-14 rounded-lg shadow-sm object-cover border border-[#E5D3B3]/40 shrink-0"
                  />

                  {/* Song Details */}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display font-bold text-[#3A3F44] truncate text-lg">
                      {song.song_name}
                    </h3>
                    <p className="text-[#3A3F44]/60 text-sm truncate mt-0.5">
                      {song.artist_name}
                    </p>
                  </div>

                  {/* Right Side Actions */}
                  <div className="shrink-0 flex items-center gap-3">
                    
                    {/* Play Toggle Button */}
                    <button
                      onClick={() => togglePlayer(song.id)}
                      aria-label={isExpanded ? "Close preview" : "Play preview"}
                      className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition border ${
                        isExpanded
                          ? "bg-[#3A3F44] border-[#3A3F44] text-[#FDFBF7] shadow-sm"
                          : "bg-[#FDFBF7] border-[#E5D3B3] text-[#A8B39B] hover:bg-[#A8B39B]/10 hover:text-[#3A3F44]"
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

                    {/* Spotify Outbound Link */}
                    <a
                      href={song.spotify_url}
                      target="_blank"
                      rel="noreferrer"
                      title="Open in Spotify"
                      className="hidden sm:flex w-10 h-10 rounded-full items-center justify-center border border-[#E5D3B3] text-[#C9B6E4] hover:bg-[#C9B6E4]/10 hover:text-[#3A3F44] transition shrink-0"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14V3zM5 5h6v2H5v12h12v-6h2v6a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z" />
                      </svg>
                    </a>
                  </div>
                </div>

                {/* Inline Spotify Player (Only renders when the user clicks Play) */}
                {isExpanded && (
                  <div className="px-6 pb-4 pt-1 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="bg-[#FDFBF7] rounded-xl overflow-hidden border border-[#E5D3B3]/40">
                      <iframe
                        src={`https://open.spotify.com/embed/track/${song.spotify_id}?utm_source=generator&theme=0`}
                        width="100%"
                        height="80"
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        loading="lazy"
                        className="block"
                        style={{ border: "none" }}
                      />
                    </div>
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