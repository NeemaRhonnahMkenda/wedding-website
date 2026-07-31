import { NextRequest, NextResponse } from "next/server";

async function getSpotifyToken() {
  const clientId = process.env.SPOTIFY_CLIENT_ID!;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET!;

  const response = await fetch(
    "https://accounts.spotify.com/api/token",
    {
      method: "POST",
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(
            `${clientId}:${clientSecret}`
          ).toString("base64"),
        "Content-Type":
          "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    }
  );

  const data = await response.json();

  return data.access_token;
}

export async function GET(
  request: NextRequest
) {
  const query =
    request.nextUrl.searchParams.get("q");

  if (!query) {
    return NextResponse.json([]);
  }

  const token = await getSpotifyToken();

  const spotifyResponse = await fetch(
    `https://api.spotify.com/v1/search?q=${encodeURIComponent(
      query
    )}&type=track&limit=10`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const data = await spotifyResponse.json();

  return NextResponse.json(
    data.tracks?.items ?? []
  );
}