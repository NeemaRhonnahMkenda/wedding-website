"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      // On success, send you to the planning dashboard
      router.push("/admin/planning");
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#FDFBF7] text-[#3A3F44] p-6 selection:bg-[#E5D3B3] selection:text-[#3A3F44]">
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Parisienne&family=Inter:wght@400;500;600&display=swap");

        .font-display { font-family: "Playfair Display", serif; }
        .font-script { font-family: "Parisienne", cursive; }
        .font-body { font-family: "Inter", sans-serif; }
      `}</style>

      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-[#E5D3B3]/60 p-8 md:p-10 relative overflow-hidden">
        {/* Decorative Top Border */}
        <span className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#A8B39B] via-[#E5D3B3] to-[#C9B6E4]" />

        <div className="text-center mb-8">
          <p className="font-script text-3xl text-[#A8B39B] mb-1">
            welcome back
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#3A3F44]">
            Admin Access
          </h1>
          <div className="flex items-center justify-center gap-2 mt-4 opacity-70">
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#E5D3B3]" />
            <svg width="24" height="14" viewBox="0 0 40 24" fill="none">
              <path d="M20 2v20" stroke="#E5D3B3" strokeWidth="1.2" />
              <path d="M20 4c-3 1-6 3-6 6M20 8c-3 1-5 3-5 5M20 12c-2.5 1-4 2.5-4 4.5" stroke="#A8B39B" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M20 4c3 1 6 3 6 6M20 8c3 1 5 3 5 5M20 12c2.5 1 4 2.5 4 4.5" stroke="#C9B6E4" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#E5D3B3]" />
          </div>
        </div>

        {error && (
          <div className="bg-[#B5657A]/10 border border-[#B5657A]/30 text-[#B5657A] px-4 py-3 rounded-xl text-sm font-medium mb-6 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-[#FDFBF7] border border-[#E5D3B3] rounded-xl p-3.5 text-[#3A3F44] focus:outline-none focus:ring-2 focus:ring-[#E5D3B3] transition font-body"
              placeholder="Enter e-mail"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs uppercase text-[#A8B39B] font-medium tracking-wider">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-[#FDFBF7] border border-[#E5D3B3] rounded-xl p-3.5 text-[#3A3F44] focus:outline-none focus:ring-2 focus:ring-[#E5D3B3] transition font-body"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#3A3F44] hover:bg-[#2A2E33] text-[#FDFBF7] py-3.5 rounded-xl font-semibold transition disabled:opacity-50 shadow-md border border-[#E5D3B3] mt-4"
          >
            {loading ? "Verifying..." : "Access Dashboard"}
          </button>
        </form>
      </div>
    </main>
  );
}