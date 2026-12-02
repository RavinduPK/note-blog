"use client";

import { Plus, Search, X } from "lucide-react";
import type { Category } from "@/types/note";

interface SearchFilterProps {
  query?: string;
  onQueryChange?: (value: string) => void;
  categories?: Category[];
  selectedCategoryId?: string | null;
  onSelectCategory?: (id: string | null) => void;
  onOpenAddCategory?: () => void;
}

/** Calm search input paired with soft sage category filter pills. */
export function SearchFilter({
  query = "",
  onQueryChange,
  categories = [],
  selectedCategoryId = null,
  onSelectCategory,
  onOpenAddCategory,
}: SearchFilterProps) {
  return (
    <div className="space-y-3.5">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#6b8b79] dark:text-[#6fa788]" />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange?.(e.target.value)}
          placeholder="Search notes or keywords..."
          className="w-full rounded-2xl border border-[#e2ede6] bg-white py-3 pr-10 pl-11 text-sm text-[#14281d] shadow-[0_1px_2px_rgba(16,42,27,0.03)] transition-colors placeholder:text-[#98aba0] focus:border-[#94cbb0] focus:ring-2 focus:ring-[#e3f3ea] focus:outline-none dark:border-[#22382c] dark:bg-[#121f19] dark:text-[#e5f0ea] dark:placeholder:text-[#658072] dark:focus:border-[#397c5a] dark:focus:ring-[#193326]"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange?.("")}
            aria-label="Clear search"
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-[#8ba094] hover:bg-[#eef7f1] hover:text-[#14281d] dark:text-[#7a9486] dark:hover:bg-[#192d23] dark:hover:text-[#e5f0ea]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {(categories.length > 0 || onOpenAddCategory) && (
        <div className="flex flex-wrap items-center gap-2">
          {categories.length > 0 && (
            <button
              type="button"
              onClick={() => onSelectCategory?.(null)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selectedCategoryId === null
                  ? "bg-[#1f7a53] text-white shadow-2xs dark:bg-[#2a8f62]"
                  : "border border-[#e2ede6] bg-white text-[#52695d] hover:border-[#c3dfd0] hover:bg-[#f4faf6] dark:border-[#22382c] dark:bg-[#121f19] dark:text-[#9cb3a6] dark:hover:border-[#345443] dark:hover:bg-[#172820]"
              }`}
            >
              All
            </button>
          )}

          {categories.map((category) => {
            const active = selectedCategoryId === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelectCategory?.(active ? null : category.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#1f7a53] text-white shadow-2xs dark:bg-[#2a8f62]"
                    : "border border-[#e2ede6] bg-white text-[#52695d] hover:border-[#c3dfd0] hover:bg-[#f4faf6] dark:border-[#22382c] dark:bg-[#121f19] dark:text-[#9cb3a6] dark:hover:border-[#345443] dark:hover:bg-[#172820]"
                }`}
              >
                {category.name}
              </button>
            );
          })}

          {onOpenAddCategory && (
            <button
              type="button"
              onClick={onOpenAddCategory}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#bdd9c8] bg-white/70 px-3 py-1.5 text-xs font-medium text-[#1f7a53] transition-colors hover:bg-[#eef7f1] dark:border-[#2d4c3b] dark:bg-[#121f19]/80 dark:text-[#5cc894] dark:hover:bg-[#182c22]"
            >
              <Plus className="h-3 w-3" />
              Category
            </button>
          )}
        </div>
      )}
    </div>
  );
}
