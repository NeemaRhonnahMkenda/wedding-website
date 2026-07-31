import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSpotifyAccessToken } from "@/lib/spotify";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const { id, spotifyId } = await request.json();

    console.log("Approving:", id, spotifyId);

    // Later we'll add the Spotify API call here
    const accessToken = await getSpotifyAccessToken();

const spotifyResponse = await fetch(
  `https://api.spotify.com/v1/playlists/${process.env.SPOTIFY_PLAYLIST_ID}/items`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      uris: [`spotify:track:${spotifyId}`],
    }),
  }
);

const spotifyData = await spotifyResponse.json();

console.log("Spotify response:", spotifyData);

if (!spotifyResponse.ok) {
  return NextResponse.json(
    {
      error: spotifyData,
    },
    { status: 500 }
  );
}

    const { data, error } = await supabase
      .from("song_requests")
      .update({
        status: "approved",
      })
      .eq("id", id)
      .select();

    console.log("Updated row:", data);
    console.log("Update error:", error);

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data,
    });

  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Server error" },
      { status: 500 }
    );
  }
}