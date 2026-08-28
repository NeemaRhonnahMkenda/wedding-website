"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkUser = async () => {
      // Check if there is an active logged-in session
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        // If no session exists, kick them to the login page
        router.push("/login");
      } else {
        // If they are logged in, stop loading and show the page
        setLoading(false);
      }
    };

    checkUser();
  }, [router]);

  // Show a beautifully themed loading screen while checking
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7]">
        <p className="font-display text-2xl text-[#A8B39B] animate-pulse">
          Verifying access...
        </p>
      </div>
    );
  }

  // If logged in, render the admin page (Guests, Planning, etc.)
  return <>{children}</>;
}