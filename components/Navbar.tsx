"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  // Adjust these paths to match your actual file structure
  const navLinks = [
    { name: "Our Story", href: "/" },
    { name: "Planning & Budget", href: "/admin/planning" },
    { name: "Guest List", href: "/admin/guests" },
    { name: "Song Approvals", href: "/admin/songs" },
    { name: "Request a Song", href: "/playlist" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#FDFBF7]/90 backdrop-blur-md border-b border-[#E5D3B3]">
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Parisienne&family=Inter:wght@400;500;600&display=swap");
        .font-display { font-family: "Playfair Display", serif; }
        .font-script { font-family: "Parisienne", cursive; }
        .font-body { font-family: "Inter", sans-serif; }
      `}</style>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo / Brand */}
          <div className="flex-shrink-0 flex items-center">
            <Link 
              href="/" 
              className="relative flex items-center w-24 h-20 md:w-32 transition-opacity hover:opacity-75 duration-300"
            >
              <Image 
                src="/images/logo.png" 
                alt="M & N Logo" 
                fill
                priority
                // The 'scale-[2.5]' forcefully zooms in on the image to bypass the empty canvas space. 
                // You can change 2.5 to 3, 4, or 1.5 to get the exact size you want!
                className="object-contain scale-[1.8]" 
              />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:block">
            <div className="ml-10 flex items-center space-x-8">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    className={`font-body text-sm font-medium tracking-wide transition-all duration-300 ${
                      isActive
                        ? "text-[#3A3F44] border-b-2 border-[#A8B39B] pb-1"
                        : "text-[#3A3F44]/70 hover:text-[#C9B6E4]"
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-[#3A3F44] hover:text-[#C9B6E4] focus:outline-none transition-colors"
            >
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {isOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Dropdown */}
      <div 
        className={`md:hidden absolute w-full bg-[#FDFBF7] border-b border-[#E5D3B3] transition-all duration-300 ease-in-out shadow-lg ${
          isOpen ? "max-h-64 opacity-100" : "max-h-0 opacity-0 overflow-hidden"
        }`}
      >
        <div className="px-4 pt-2 pb-6 space-y-2">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setIsOpen(false)} // Close menu on click
                className={`block px-4 py-3 rounded-xl font-body text-base font-medium transition-colors ${
                  isActive
                    ? "bg-[#A8B39B]/15 text-[#3A3F44] border border-[#A8B39B]/30"
                    : "text-[#3A3F44]/80 hover:bg-[#A8B39B]/10 hover:text-[#C9B6E4]"
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}