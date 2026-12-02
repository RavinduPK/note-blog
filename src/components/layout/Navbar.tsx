"use client";

import Link from "next/link";
import { FolderPlus, LogOut, Menu, Plus, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

interface NavbarProps {
  onToggleSidebar?: () => void;
  onAddNote?: () => void;
  onAddCategory?: () => void;
  userEmail?: string | null;
  onSignOut?: () => void;
}

/** Calm navigation bar supporting Light/Dark modes, quick actions, and user sign-out. */
export function Navbar({
  onToggleSidebar,
  onAddNote,
  onAddCategory,
  userEmail,
  onSignOut,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#e6efe9] bg-white/90 backdrop-blur-md transition-colors dark:border-[#1e3227] dark:bg-[#0e1914]/90">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
        <div className="flex items-center gap-3">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle navigation sidebar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#e2ede6] bg-white text-[#1f7a53] transition-colors hover:bg-[#eef7f1] lg:hidden dark:border-[#243a2e] dark:bg-[#13221b] dark:text-[#4cc38a] dark:hover:bg-[#1a2e24]"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}

          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef7f1] text-[#1f7a53] ring-1 ring-[#d7ebdf] dark:bg-[#172b21] dark:text-[#4cc38a] dark:ring-[#264234]">
              <ShieldCheck className="h-4.5 w-4.5" />
            </span>
            <div className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight text-[#14281d] dark:text-[#e5f0ea]">
                CyberVault
              </span>
              <span className="block text-[11px] text-[#6a8175] dark:text-[#86a192]">
                Personal Notes
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <ThemeToggle />

          {onAddCategory && (
            <button
              type="button"
              onClick={onAddCategory}
              className="hidden items-center gap-1.5 rounded-full border border-[#dcebe1] bg-white px-3.5 py-2 text-xs font-medium text-[#2c493a] transition-colors hover:border-[#b9dcc7] hover:bg-[#f4faf6] sm:inline-flex dark:border-[#243a2e] dark:bg-[#13221b] dark:text-[#cbe0d3] dark:hover:border-[#345443] dark:hover:bg-[#192d23]"
            >
              <FolderPlus className="h-3.5 w-3.5 text-[#1f7a53] dark:text-[#4cc38a]" />
              New Category
            </button>
          )}

          {onAddNote ? (
            <button
              type="button"
              onClick={onAddNote}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1f7a53] px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#186242] dark:bg-[#2a8f62] dark:hover:bg-[#247b54]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Note
            </button>
          ) : (
            <Link
              href="/notes/new"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1f7a53] px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#186242] dark:bg-[#2a8f62] dark:hover:bg-[#247b54]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Note
            </Link>
          )}

          {onSignOut ? (
            <button
              type="button"
              onClick={onSignOut}
              title={
                userEmail
                  ? `Signed in as ${userEmail} — Click to logout`
                  : "Logout"
              }
              aria-label="Logout"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#dcebe1] bg-white px-3.5 text-xs font-medium text-[#52695d] transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-[#243a2e] dark:bg-[#13221b] dark:text-[#9cb3a6] dark:hover:border-rose-900/60 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-full border border-[#dcebe1] bg-white px-3.5 text-xs font-medium text-[#2c493a] transition-colors hover:bg-[#f4faf6] dark:border-[#243a2e] dark:bg-[#13221b] dark:text-[#cbe0d3] dark:hover:bg-[#192d23]"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
