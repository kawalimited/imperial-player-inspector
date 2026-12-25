"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield, Users, Swords } from "lucide-react";

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/" || pathname.startsWith("/players");
  const isAdmin = pathname.startsWith("/admin");

  return (
    <header className="sticky top-0 z-40 bg-zinc-950/95 border-b-2 border-red-900/70">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 min-w-0 group"
          aria-label="Imperial Player Inspector Home"
        >
          <span className="w-9 h-9 bg-imperial-red border-2 border-red-400/70 shadow-pixel-sm flex items-center justify-center shrink-0">
            <Swords className="w-5 h-5 text-white" />
          </span>
          <div className="min-w-0">
            <div className="font-pixel text-xs sm:text-sm tracking-wider text-white group-hover:text-red-400 transition-colors truncate">
              IMPERIAL INSPECTOR
            </div>
            <div className="text-[10px] sm:text-[11px] text-zinc-400 tracking-wide uppercase truncate">
              Imperial Hardcore
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-2 shrink-0">
          <Link
            href="/"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium border-2 transition-colors ${
              isHome
                ? "bg-red-950/80 border-imperial-red text-white"
                : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-white"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Pemain</span>
          </Link>

          <Link
            href="/admin"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium border-2 transition-colors ${
              isAdmin
                ? "bg-red-950/80 border-imperial-red text-white"
                : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-white"
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Admin</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
