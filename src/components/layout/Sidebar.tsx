"use client";

import { Layers, LogOut, Pin, Plus, Trash2, User, X } from "lucide-react";
import type { Category } from "@/types/note";

interface SidebarProps {
  categories?: Category[];
  noteCounts?: Record<string, number>;
  totalNotes?: number;
  pinnedCount?: number;
  selectedCategoryId?: string | null;
  activeView?: "all" | "pinned";
  onSelectCategory?: (categoryId: string | null) => void;
  onSelectView?: (view: "all" | "pinned") => void;
  onOpenAddCategory?: () => void;
  onDeleteCategory?: (categoryId: string) => void;
  userEmail?: string | null;
  onSignOut?: () => void;
  isOpen?: boolean;
  onClose?: () => void;
}

/** Calm sidebar supporting Light and Dark modes with inline category management and account logout. */
export function Sidebar({
  categories = [],
  noteCounts = {},
  totalNotes = 0,
  pinnedCount = 0,
  selectedCategoryId = null,
  activeView = "all",
  onSelectCategory,
  onSelectView,
  onOpenAddCategory,
  onDeleteCategory,
  userEmail,
  onSignOut,
  isOpen = false,
  onClose,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col justify-between gap-6 px-4 py-7">
      <div className="space-y-7">
        <div className="flex items-center justify-between lg:hidden">
          <span className="text-sm font-semibold text-[#14281d] dark:text-[#e5f0ea]">
            Library
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-full p-1.5 text-[#6a8175] hover:bg-[#eef7f1] dark:text-[#8fa89a] dark:hover:bg-[#192c23]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Primary Views */}
        <nav className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectView?.("all");
              onSelectCategory?.(null);
              onClose?.();
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13px] transition-colors ${
              activeView === "all" && !selectedCategoryId
                ? "bg-[#eaf5ee] font-semibold text-[#17593b] dark:bg-[#183024] dark:text-[#6fd9a5]"
                : "font-medium text-[#52695d] hover:bg-[#f2f8f4] hover:text-[#14281d] dark:text-[#9cb3a6] dark:hover:bg-[#15261e] dark:hover:text-[#e5f0ea]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Layers className="h-4 w-4 text-[#1f7a53] dark:text-[#4cc38a]" />
              All Notes
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-[#5c7266] ring-1 ring-[#e2ede6] dark:bg-[#121f19] dark:text-[#9cb3a6] dark:ring-[#243a2e]">
              {totalNotes}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectView?.("pinned");
              onSelectCategory?.(null);
              onClose?.();
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13px] transition-colors ${
              activeView === "pinned"
                ? "bg-[#eaf5ee] font-semibold text-[#17593b] dark:bg-[#183024] dark:text-[#6fd9a5]"
                : "font-medium text-[#52695d] hover:bg-[#f2f8f4] hover:text-[#14281d] dark:text-[#9cb3a6] dark:hover:bg-[#15261e] dark:hover:text-[#e5f0ea]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Pin className="h-4 w-4 text-[#1f7a53] dark:text-[#4cc38a]" />
              Pinned
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-[#5c7266] ring-1 ring-[#e2ede6] dark:bg-[#121f19] dark:text-[#9cb3a6] dark:ring-[#243a2e]">
              {pinnedCount}
            </span>
          </button>
        </nav>

        {/* Categories */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-3">
            <p className="text-[11px] font-semibold tracking-wider text-[#7d9387] uppercase dark:text-[#748e80]">
              Categories
            </p>
            {onOpenAddCategory && (
              <button
                type="button"
                onClick={() => {
                  onOpenAddCategory();
                  onClose?.();
                }}
                title="Add new category"
                aria-label="Add new category"
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-[#1f7a53] transition-colors hover:bg-[#eaf5ee] dark:text-[#4cc38a] dark:hover:bg-[#183024]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="space-y-1">
            {categories.length === 0 && onOpenAddCategory && (
              <button
                type="button"
                onClick={() => {
                  onOpenAddCategory();
                  onClose?.();
                }}
                className="flex w-full items-center gap-2 rounded-xl border border-dashed border-[#cde2d5] px-3 py-2 text-left text-xs font-medium text-[#1f7a53] transition-colors hover:bg-[#f2f8f4] dark:border-[#243d30] dark:text-[#5cc894] dark:hover:bg-[#15261e]"
              >
                <Plus className="h-3.5 w-3.5" />
                Create your first category
              </button>
            )}

            {categories.map((cat) => {
              const isSelected = selectedCategoryId === cat.id;
              return (
                <div
                  key={cat.id}
                  className={`group flex items-center gap-1 rounded-xl pr-1.5 transition-colors ${
                    isSelected
                      ? "bg-[#eaf5ee] text-[#17593b] dark:bg-[#183024] dark:text-[#6fd9a5]"
                      : "text-[#52695d] hover:bg-[#f2f8f4] hover:text-[#14281d] dark:text-[#9cb3a6] dark:hover:bg-[#15261e] dark:hover:text-[#e5f0ea]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectView?.("all");
                      onSelectCategory?.(isSelected ? null : cat.id);
                      onClose?.();
                    }}
                    className={`flex min-w-0 flex-1 items-center justify-between px-3 py-2 text-left text-[13px] ${
                      isSelected ? "font-semibold" : "font-medium"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          isSelected
                            ? "bg-[#1f7a53] dark:bg-[#4cc38a]"
                            : "bg-[#b6d4c2] dark:bg-[#335242]"
                        }`}
                      />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="text-[11px] text-[#7d9387] dark:text-[#748e80]">
                      {noteCounts[cat.id] ?? 0}
                    </span>
                  </button>

                  {onDeleteCategory && (
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat.id)}
                      title={`Remove ${cat.name}`}
                      aria-label={`Remove ${cat.name}`}
                      className="rounded-lg p-1 text-[#8ba094] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600 dark:text-[#748e80] dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Signed-in Account & Logout */}
      {onSignOut && (
        <div className="space-y-2.5 rounded-2xl border border-[#e2ede6] bg-[#f7faf8] p-3 dark:border-[#1e3227] dark:bg-[#111e18]">
          {userEmail && (
            <div className="flex items-center gap-2 text-xs text-[#52695d] dark:text-[#9cb3a6]">
              <User className="h-3.5 w-3.5 shrink-0 text-[#1f7a53] dark:text-[#4cc38a]" />
              <span className="truncate font-medium">{userEmail}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onSignOut();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#dcebe1] bg-white px-3 py-2 text-xs font-medium text-[#375143] transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-[#243a2e] dark:bg-[#13221b] dark:text-[#cbe0d3] dark:hover:border-rose-900/60 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-[#e8f0eb] bg-white/75 transition-colors lg:block dark:border-[#1c2f25] dark:bg-[#0e1914]/75">
        <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
          {navContent}
        </div>
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#10261b]/20 backdrop-blur-xs dark:bg-black/50"
            onClick={onClose}
          />
          <aside className="relative z-50 h-full w-72 overflow-y-auto border-r border-[#e2ede6] bg-white shadow-xl dark:border-[#1e3227] dark:bg-[#0f1c16]">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
