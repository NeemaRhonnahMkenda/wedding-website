"use client";

import type { ReactNode } from "react";

/** Fonts and animations for the guest pages. Render once near the top of the page. */
export function GuestsTheme() {
  return (
    <style jsx global>{`
      @import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Playfair+Display:wght@500;600;700&family=Parisienne&family=Inter:wght@400;500;600&display=swap");

      .font-display { font-family: "Playfair Display", serif; }
      .font-serif-soft { font-family: "Cormorant Garamond", serif; }
      .font-script { font-family: "Parisienne", cursive; }
      .font-body { font-family: "Inter", sans-serif; }

      .paper-texture {
        background-color: #fdfbf7;
        background-image:
          radial-gradient(circle at 20% 10%, rgba(229, 211, 179, 0.25), transparent 40%),
          radial-gradient(circle at 85% 90%, rgba(201, 182, 228, 0.18), transparent 45%);
      }

      @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      .toast-enter { animation: slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

      @keyframes fadeUp {
        from { transform: translateY(12px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }
      .fade-up { animation: fadeUp 0.35s ease-out both; }
    `}</style>
  );
}

export function Laurel({ className = "" }: { className?: string }) {
  return (
    <svg width="40" height="24" viewBox="0 0 40 24" fill="none" className={`shrink-0 ${className}`} aria-hidden>
      <path d="M20 2v20" stroke="#E5D3B3" strokeWidth="1.2" />
      <path d="M20 4c-3 1-6 3-6 6M20 8c-3 1-5 3-5 5M20 12c-2.5 1-4 2.5-4 4.5" stroke="#A8B39B" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M20 4c3 1 6 3 6 6M20 8c3 1 5 3 5 5M20 12c2.5 1 4 2.5 4 4.5" stroke="#C9B6E4" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

/** Thin gold rule with a laurel in the middle. */
export function Flourish({ width = "w-20" }: { width?: string }) {
  return (
    <div className="flex items-center justify-center gap-3">
      <span className={`h-px ${width} bg-gradient-to-r from-transparent to-[#E5D3B3]`} />
      <Laurel />
      <span className={`h-px ${width} bg-gradient-to-l from-transparent to-[#E5D3B3]`} />
    </div>
  );
}

export function Heart({ filled, className = "w-5 h-5", color = "#B5657A" }: { filled: boolean; className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill={filled ? color : "none"} stroke={color} strokeWidth="1.6">
      <path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2 0 3.5 1.1 5.1 3 1.6-1.9 3.1-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" strokeLinejoin="round" />
    </svg>
  );
}

/** Page header in the style of an invitation card. */
export function PageHeader({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: ReactNode }) {
  return (
    <header className="mb-10 text-center">
      <p className="font-script text-3xl md:text-4xl text-[#A8B39B] mb-1">{eyebrow}</p>
      <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#3A3F44] tracking-tight">{title}</h1>
      {subtitle && <p className="font-serif-soft italic text-lg text-[#3A3F44]/60 mt-2">{subtitle}</p>}
      <div className="mt-5">
        <Flourish />
      </div>
    </header>
  );
}

export function SectionHeading({ children, color = "#A8B39B", aside }: { children: ReactNode; color?: string; aside?: ReactNode }) {
  return (
    <h3 className="font-display text-xl mb-4 flex items-center gap-2" style={{ color }}>
      <span className="w-6 h-px bg-[#E5D3B3]" />
      {children}
      {aside && <span className="text-xs font-body text-[#3A3F44]/40 font-normal">{aside}</span>}
    </h3>
  );
}
