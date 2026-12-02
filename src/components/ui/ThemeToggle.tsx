"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const THEME_STORAGE_KEY = "cybervault_theme";

/** Switches between calm Light (Sage-White) and Dark (Forest-Slate) themes. */
export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggleTheme() {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextDark ? "dark" : "light");
    } catch {
      // Ignore storage restrictions
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#dcebe1] bg-white px-3 text-xs font-medium text-[#2c493a] transition-colors hover:border-[#b9dcc7] hover:bg-[#f4faf6] dark:border-[#243a2e] dark:bg-[#13221b] dark:text-[#cbe0d3] dark:hover:border-[#345443] dark:hover:bg-[#192d23]"
    >
      {mounted && isDark ? (
        <>
          <Sun className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden sm:inline">Light</span>
        </>
      ) : (
        <>
          <Moon className="h-3.5 w-3.5 text-[#1f7a53] dark:text-[#4cc38a]" />
          <span className="hidden sm:inline">Dark</span>
        </>
      )}
    </button>
  );
}
