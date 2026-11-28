"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  HeartPulse,
  QrCode,
  ScanLine,
  KeyRound,
  Activity,
} from "lucide-react";
import { clsx } from "clsx";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/responder", label: "Responder", icon: KeyRound },
  { href: "/register", label: "Register", icon: HeartPulse },
  { href: "/vault", label: "My QR", icon: QrCode },
  { href: "/scan", label: "Scan", icon: ScanLine },
] as const;

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-ink-800/80 bg-ink-950/80 backdrop-blur-lg safe-top">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
        
        {/* Brand */}
        <Link href="/" className="group flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emergency-600 to-emergency-800 shadow-glow">
            <Activity className="h-5 w-5 text-white" strokeWidth={2.5} />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight text-ink-100">
              MedVault
            </p>
            <p className="text-[10px] uppercase tracking-wider text-ink-500">
              Zero-Knowledge
            </p>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 sm:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                  active
                    ? "bg-ink-800 text-ink-100"
                    : "text-ink-400 hover:bg-ink-800/60 hover:text-ink-200"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Mobile status pill */}
        <div className="flex items-center gap-1.5 rounded-full border border-medical-800/60 bg-medical-950/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-medical-300 sm:hidden">
          <div className="relative flex h-1.5 w-1.5 items-center justify-center">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-medical-400 opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-medical-400" />
          </div>
          Offline Ready
        </div>
      </div>

      {/* Mobile bottom nav */}
      <MobileTabBar pathname={pathname} />
    </header>
  );
}

function MobileTabBar({ pathname }: { pathname: string }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-800/80 bg-ink-950/95 backdrop-blur-lg sm:hidden safe-bottom"
      aria-label="Primary"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-2 py-1.5">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={clsx(
                  "flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium transition-colors",
                  active
                    ? "text-emergency-400"
                    : "text-ink-500 hover:text-ink-300"
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.5 : 2} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}