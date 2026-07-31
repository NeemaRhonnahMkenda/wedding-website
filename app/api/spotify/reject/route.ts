import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const { id, spotifyId } = await request.json();

    console.log("Rejecting:", id, spotifyId);

    // Later we'll add the Spotify API call here

    const { data, error } = await supabase
      .from("song_requests")
      .update({
        status: "rejected",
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