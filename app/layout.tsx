import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// 1. Import the Navbar
import Navbar from "@/components/Navbar"; 

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Michael & Neema",
  description: "Our Wedding Journey",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {/* 2. Place the Navbar above your children */}
        <Navbar />
        
        {/* 3. Add top padding (pt-20) so the fixed navbar doesn't cover the top of your pages */}
        <div className="pt-20 bg-black min-h-screen">
          {children}
        </div>
      </body>
    </html>
  );
}