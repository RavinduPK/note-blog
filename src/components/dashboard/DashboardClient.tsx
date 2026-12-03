"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Pencil, Pin, Plus, Trash2, X } from "lucide-react";
import { CategoryModal } from "@/components/dashboard/CategoryModal";
import {
  NoteFormModal,
  type NoteFormPayload,
} from "@/components/dashboard/NoteFormModal";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { NoteCard } from "@/components/notes/NoteCard";
import { SearchFilter } from "@/components/notes/SearchFilter";
import {
  ToastContainer,
  type ToastItem,
  type ToastVariant,
} from "@/components/ui/Toast";
import {
  clearClientLoginCookie,
  getClientLoginTimestampMs,
  SESSION_MAX_AGE_MS,
} from "@/lib/authSession";
import { parseNoteBlocks } from "@/lib/noteBlocks";
import { createClient } from "@/lib/supabase/client";
import type { Category, Note } from "@/types/note";

const STORAGE_CATEGORIES_KEY = "cybervault_categories_v1";
const STORAGE_NOTES_KEY = "cybervault_notes_v1";
const STORAGE_CLEANUP_KEY = "cybervault_devops_only_v1";

const LEGACY_CATEGORY_IDS = new Set([
  "cat-network",
  "cat-web",
  "cat-privesc",
  "cat-ctf",
  "cat-blueteam",
]);

const LEGACY_NOTE_IDS = new Set([
  "note-1",
  "note-2",
  "note-3",
  "note-4",
  "note-5",
  "note-6",
]);

interface DashboardClientProps {
  initialNotes: Note[];
  initialCategories: Category[];
  userId?: string | null;
  userEmail?: string | null;
  userName?: string | null;
  sessionExpiresAt?: number | null;
  dbWarning?: string | null;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Calm, spacious Light/Dark notes workspace backed by Supabase per-user storage or local fallback. */
export function DashboardClient({
  initialNotes,
  initialCategories,
  userId = null,
  userEmail = null,
  userName = null,
  sessionExpiresAt = null,
  dbWarning = null,
}: DashboardClientProps) {
  const router = useRouter();
  const isCloudMode = Boolean(userId);

  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [hydrated, setHydrated] = useState(false);

  const [query, setQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null
  );
  const [activeView, setActiveView] = useState<"all" | "pinned">("all");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [previewNote, setPreviewNote] = useState<Note | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimers = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  function dismissToast(id: number) {
    if (toastTimers.current[id]) {
      clearTimeout(toastTimers.current[id]);
      delete toastTimers.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  function showToast(
    title: string,
    description?: string,
    variant: ToastVariant = "success"
  ) {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, title, description, variant }]);
    toastTimers.current[id] = setTimeout(() => {
      dismissToast(id);
    }, 3200);
  }

  useEffect(() => {
    const timers = toastTimers.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  // Automatically sign out 24 hours after login (handles open tabs and OS sleep/wake)
  useEffect(() => {
    if (!isCloudMode) return;

    const supabase = createClient();
    const loginAt = getClientLoginTimestampMs();
    const expiresAt =
      loginAt !== null
        ? loginAt + SESSION_MAX_AGE_MS
        : sessionExpiresAt ?? Date.now() + SESSION_MAX_AGE_MS;

    let loggedOut = false;

    async function enforceSessionTimeout() {
      if (loggedOut || Date.now() < expiresAt) return;
      loggedOut = true;
      clearClientLoginCookie();
      await supabase.auth.signOut();
      router.push("/login?reason=session_expired");
      router.refresh();
    }

    const remainingMs = expiresAt - Date.now();
    if (remainingMs <= 0) {
      void enforceSessionTimeout();
      return;
    }

    const timer = setTimeout(() => {
      void enforceSessionTimeout();
    }, remainingMs);

    function handleFocusOrVisibility() {
      if (document.visibilityState === "visible") {
        void enforceSessionTimeout();
      }
    }

    window.addEventListener("focus", handleFocusOrVisibility);
    document.addEventListener("visibilitychange", handleFocusOrVisibility);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", handleFocusOrVisibility);
      document.removeEventListener("visibilitychange", handleFocusOrVisibility);
    };
  }, [isCloudMode, sessionExpiresAt, router]);

  // Local fallback hydration ONLY when not authenticated against Supabase
  useEffect(() => {
    if (isCloudMode) {
      setHydrated(true);
      return;
    }

    try {
      const cleaned = localStorage.getItem(STORAGE_CLEANUP_KEY);
      const savedCats = localStorage.getItem(STORAGE_CATEGORIES_KEY);
      const savedNotes = localStorage.getItem(STORAGE_NOTES_KEY);

      let nextCats = initialCategories;
      if (savedCats) {
        const parsedCats = JSON.parse(savedCats) as Category[];
        if (Array.isArray(parsedCats)) {
          nextCats = cleaned
            ? parsedCats
            : parsedCats.filter((c) => !LEGACY_CATEGORY_IDS.has(c.id));
        }
      }

      if (!cleaned && nextCats.length === 0) {
        nextCats = initialCategories;
      }

      setCategories(nextCats);

      if (savedNotes) {
        const parsedNotes = JSON.parse(savedNotes) as Note[];
        if (Array.isArray(parsedNotes)) {
          const validCatIds = new Set(nextCats.map((c) => c.id));
          const filteredNotes = cleaned
            ? parsedNotes
            : parsedNotes
                .filter((n) => !LEGACY_NOTE_IDS.has(n.id))
                .map((n) =>
                  n.category_id && !validCatIds.has(n.category_id)
                    ? { ...n, category_id: null, category: null }
                    : n
                );
          setNotes(filteredNotes);
        }
      }

      if (!cleaned) {
        localStorage.setItem(STORAGE_CLEANUP_KEY, "1");
      }
    } catch {
      // Ignore malformed local storage
    } finally {
      setHydrated(true);
    }
  }, [initialCategories, isCloudMode]);

  useEffect(() => {
    if (!hydrated || isCloudMode) return;
    try {
      localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(categories));
    } catch {
      // Ignore storage quota errors
    }
  }, [categories, hydrated, isCloudMode]);

  useEffect(() => {
    if (!hydrated || isCloudMode) return;
    try {
      localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(notes));
    } catch {
      showToast(
        "Storage limit reached",
        "Try removing large images or keeping fewer screenshots.",
        "delete"
      );
    }
  }, [notes, hydrated, isCloudMode]);

  const noteCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const note of notes) {
      if (note.category_id) {
        counts[note.category_id] = (counts[note.category_id] ?? 0) + 1;
      }
    }
    return counts;
  }, [notes]);

  const pinnedCount = useMemo(
    () => notes.filter((note) => note.is_pinned).length,
    [notes]
  );

  const activeCategory = useMemo(() => {
    if (!selectedCategoryId) return null;
    return categories.find((c) => c.id === selectedCategoryId) ?? null;
  }, [categories, selectedCategoryId]);

  const filteredNotes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return notes
      .filter((note) => {
        if (activeView === "pinned" && !note.is_pinned) return false;
        if (selectedCategoryId && note.category_id !== selectedCategoryId) {
          return false;
        }

        if (!normalizedQuery) return true;

        const haystack = [
          note.title,
          note.summary ?? "",
          note.content,
          note.category?.name ?? "",
        ]
          .join(" ")
          .toLowerCase();

        return haystack.includes(normalizedQuery);
      })
      .sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) {
          return Number(b.is_pinned) - Number(a.is_pinned);
        }
        return (
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
        );
      });
  }, [notes, query, selectedCategoryId, activeView]);

  async function createCategory(
    name: string,
    description = ""
  ): Promise<Category | null> {
    const trimmed = name.trim();
    if (!trimmed) return null;

    const existing = categories.find(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) return existing;

    const baseSlug = slugify(trimmed) || `category-${Date.now()}`;

    if (isCloudMode && userId) {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("categories")
        .insert({
          user_id: userId,
          name: trimmed,
          slug: baseSlug,
          description: description || null,
        })
        .select()
        .single();

      if (error || !data) {
        showToast(
          "Could not add category",
          error?.message ?? "Please try again.",
          "delete"
        );
        return null;
      }

      const created = data as Category;
      setCategories((prev) => [...prev, created]);
      setSelectedCategoryId(created.id);
      setActiveView("all");
      showToast("Category added", created.name, "success");
      return created;
    }

    const newCat: Category = {
      id: `cat-${Date.now()}`,
      name: trimmed,
      slug: baseSlug,
      description: description || null,
      created_at: new Date().toISOString(),
    };

    setCategories((prev) => [...prev, newCat]);
    setSelectedCategoryId(newCat.id);
    setActiveView("all");
    showToast("Category added", newCat.name, "success");
    return newCat;
  }

  async function handleSaveNote(payload: NoteFormPayload) {
    const matchedCategory =
      categories.find((c) => c.id === payload.category_id) ?? null;
    const now = new Date().toISOString();

    if (isCloudMode && userId) {
      const supabase = createClient();

      if (editingNote) {
        const { data, error } = await supabase
          .from("notes")
          .update({
            title: payload.title,
            slug: slugify(payload.title) || editingNote.slug,
            summary: payload.summary,
            content: payload.content,
            category_id: payload.category_id,
            tags: payload.tags,
            is_pinned: payload.is_pinned,
            attachment_urls: payload.attachment_urls,
            updated_at: now,
          })
          .eq("id", editingNote.id)
          .select("*, category:categories(*)")
          .single();

        if (error || !data) {
          showToast(
            "Could not update note",
            error?.message ?? "Please try again.",
            "delete"
          );
          return;
        }

        const updated = data as Note;
        setNotes((prev) =>
          prev.map((n) => (n.id === editingNote.id ? updated : n))
        );
        setPreviewNote(updated);
        setEditingNote(null);
        showToast("Note updated", updated.title, "success");
        return;
      }

      const { data, error } = await supabase
        .from("notes")
        .insert({
          user_id: userId,
          title: payload.title,
          slug: `${slugify(payload.title) || "note"}-${Date.now()}`,
          summary: payload.summary,
          content: payload.content,
          category_id: payload.category_id,
          tags: payload.tags,
          is_pinned: payload.is_pinned,
          attachment_urls: payload.attachment_urls,
        })
        .select("*, category:categories(*)")
        .single();

      if (error || !data) {
        showToast(
          "Could not save note",
          error?.message ?? "Please try again.",
          "delete"
        );
        return;
      }

      const created = data as Note;
      setNotes((prev) => [created, ...prev]);
      if (payload.category_id) {
        setSelectedCategoryId(payload.category_id);
        setActiveView("all");
      }
      showToast("Note added", created.title, "success");
      return;
    }

    if (editingNote) {
      const updated: Note = {
        ...editingNote,
        title: payload.title,
        slug: slugify(payload.title) || editingNote.slug,
        summary: payload.summary,
        content: payload.content,
        category_id: payload.category_id,
        category: matchedCategory,
        tags: payload.tags,
        is_pinned: payload.is_pinned,
        attachment_urls: payload.attachment_urls,
        updated_at: now,
      };
      setNotes((prev) =>
        prev.map((n) => (n.id === editingNote.id ? updated : n))
      );
      setPreviewNote(updated);
      setEditingNote(null);
      showToast("Note updated", updated.title, "success");
      return;
    }

    const newNote: Note = {
      id: `note-${Date.now()}`,
      title: payload.title,
      slug: slugify(payload.title) || `note-${Date.now()}`,
      summary: payload.summary,
      content: payload.content,
      category_id: payload.category_id,
      category: matchedCategory,
      tags: payload.tags,
      is_pinned: payload.is_pinned,
      attachment_urls: payload.attachment_urls,
      user_id: "local-user",
      created_at: now,
      updated_at: now,
    };

    setNotes((prev) => [newNote, ...prev]);
    if (payload.category_id) {
      setSelectedCategoryId(payload.category_id);
      setActiveView("all");
    }
    showToast("Note added", newNote.title, "success");
  }

  async function handleDeleteNote(noteId: string) {
    const deletedNote = notes.find((n) => n.id === noteId);

    if (isCloudMode && userId) {
      const supabase = createClient();
      const { error } = await supabase.from("notes").delete().eq("id", noteId);
      if (error) {
        showToast("Could not delete note", error.message, "delete");
        return;
      }
    }

    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    setPreviewNote(null);
    showToast("Note deleted", deletedNote?.title, "delete");
  }

  async function handleDeleteCategory(categoryId: string) {
    const deletedCat = categories.find((c) => c.id === categoryId);

    if (isCloudMode && userId) {
      const supabase = createClient();
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", categoryId);
      if (error) {
        showToast("Could not remove category", error.message, "delete");
        return;
      }
    }

    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    setNotes((prev) =>
      prev.map((n) =>
        n.category_id === categoryId
          ? { ...n, category_id: null, category: null }
          : n
      )
    );
    if (selectedCategoryId === categoryId) {
      setSelectedCategoryId(null);
    }
    if (deletedCat) {
      showToast("Category removed", deletedCat.name, "delete");
    }
  }

  async function handleTogglePin(noteId: string) {
    const target = notes.find((n) => n.id === noteId);
    if (!target) return;
    const nextPinned = !target.is_pinned;

    setNotes((prev) =>
      prev.map((note) =>
        note.id === noteId ? { ...note, is_pinned: nextPinned } : note
      )
    );
    setPreviewNote((prev) =>
      prev && prev.id === noteId ? { ...prev, is_pinned: nextPinned } : prev
    );

    if (isCloudMode && userId) {
      const supabase = createClient();
      const { error } = await supabase
        .from("notes")
        .update({ is_pinned: nextPinned })
        .eq("id", noteId);
      if (error) {
        // Revert optimistic update on failure
        setNotes((prev) =>
          prev.map((note) =>
            note.id === noteId ? { ...note, is_pinned: !nextPinned } : note
          )
        );
        showToast("Could not update pin", error.message, "delete");
      }
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    clearClientLoginCookie();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  function handleOpenNewNote() {
    setEditingNote(null);
    setShowNoteModal(true);
  }

  function handleClearFilters() {
    setQuery("");
    setSelectedCategoryId(null);
    setActiveView("all");
  }

  const pageTitle = activeCategory
    ? activeCategory.name
    : activeView === "pinned"
      ? "Pinned Notes"
      : userName
        ? `${userName}'s Notes`
        : "My Notes";

  const pageSubtitle = activeCategory?.description
    ? activeCategory.description
    : userEmail
      ? `Private workspace for ${userEmail}`
      : "Organize what you discover into clean, calm categories.";

  return (
    <div className="min-h-screen bg-[#f7faf8] text-[#14281d] transition-colors dark:bg-[#0b1410] dark:text-[#e5f0ea]">
      <Navbar
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
        userEmail={userEmail}
        onSignOut={isCloudMode ? handleSignOut : undefined}
      />

      <div className="mx-auto flex max-w-6xl">
        <Sidebar
          categories={categories}
          noteCounts={noteCounts}
          totalNotes={notes.length}
          pinnedCount={pinnedCount}
          selectedCategoryId={selectedCategoryId}
          activeView={activeView}
          onSelectCategory={setSelectedCategoryId}
          onSelectView={setActiveView}
          onOpenAddCategory={() => setShowCategoryModal(true)}
          onDeleteCategory={handleDeleteCategory}
          userEmail={userEmail}
          onSignOut={isCloudMode ? handleSignOut : undefined}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:py-10">
          <div className="mx-auto max-w-4xl space-y-6">
            {dbWarning && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
                {dbWarning}
              </div>
            )}

            {/* Calm Header */}
            <header className="flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-[#e5efe9] bg-gradient-to-br from-white via-white to-[#eff8f2] p-6 shadow-[0_1px_2px_rgba(16,42,27,0.03)] dark:border-[#1f3428] dark:from-[#121f19] dark:via-[#121f19] dark:to-[#162920] dark:shadow-none">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl font-semibold tracking-tight text-[#14281d] dark:text-[#e5f0ea]">
                    {pageTitle}
                  </h1>
                  <span className="rounded-full bg-[#eaf5ee] px-2.5 py-0.5 text-xs font-medium text-[#1b5e3f] dark:bg-[#193226] dark:text-[#74dca8]">
                    {filteredNotes.length}
                  </span>
                </div>
                <p className="text-sm text-[#5c7266] dark:text-[#93ab9e]">
                  {pageSubtitle}
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenNewNote}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1f7a53] px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#186242] dark:bg-[#2a8f62] dark:hover:bg-[#247b54]"
              >
                <Plus className="h-3.5 w-3.5" />
                {activeCategory
                  ? `Add to ${activeCategory.name}`
                  : "Add Note"}
              </button>
            </header>

            {/* Quiet Search & Filter */}
            <SearchFilter
              query={query}
              onQueryChange={setQuery}
              categories={categories}
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={setSelectedCategoryId}
              onOpenAddCategory={() => setShowCategoryModal(true)}
            />

            {/* Notes Grid */}
            {filteredNotes.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#cbe0d3] bg-white/80 p-12 text-center dark:border-[#243d30] dark:bg-[#111e18]/80">
                <p className="text-sm font-medium text-[#2c493a] dark:text-[#cbe0d3]">
                  {activeCategory
                    ? `No notes in "${activeCategory.name}" yet.`
                    : "No notes yet."}
                </p>
                <p className="mt-1 text-xs text-[#6c8276] dark:text-[#86a192]">
                  Add a new note right here or create a category to get started.
                </p>
                <div className="mt-5 flex items-center justify-center gap-3">
                  {(query || selectedCategoryId || activeView === "pinned") && (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="rounded-full border border-[#dcebe1] bg-white px-4 py-2 text-xs font-medium text-[#375143] hover:bg-[#f4faf6] dark:border-[#243a2e] dark:bg-[#13221b] dark:text-[#cbe0d3] dark:hover:bg-[#192d23]"
                    >
                      Show All Notes
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleOpenNewNote}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1f7a53] px-4 py-2 text-xs font-medium text-white hover:bg-[#186242] dark:bg-[#2a8f62] dark:hover:bg-[#247b54]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Note
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredNotes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    onTogglePin={handleTogglePin}
                    onPreview={setPreviewNote}
                  />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Add Category Modal */}
      {showCategoryModal && (
        <CategoryModal
          existingNames={categories.map((c) => c.name)}
          onClose={() => setShowCategoryModal(false)}
          onAddCategory={(name, description) => {
            void createCategory(name, description);
          }}
        />
      )}

      {/* Add / Edit Note Modal */}
      {showNoteModal && (
        <NoteFormModal
          categories={categories}
          defaultCategoryId={selectedCategoryId}
          editingNote={editingNote}
          onClose={() => {
            setShowNoteModal(false);
            setEditingNote(null);
          }}
          onSave={handleSaveNote}
          onQuickCreateCategory={(name) => createCategory(name)}
        />
      )}

      {/* Calm Note Reader Modal */}
      {previewNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#10261b]/20 p-4 backdrop-blur-xs dark:bg-black/55"
          onClick={() => setPreviewNote(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#dcebe1] bg-white p-6 shadow-[0_24px_60px_-15px_rgba(16,42,27,0.18)] sm:p-8 dark:border-[#243a2e] dark:bg-[#121f19] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef7f1] px-2.5 py-1 text-xs font-medium text-[#1b5e3f] dark:bg-[#182e23] dark:text-[#74dca8]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1f7a53] dark:bg-[#4cc38a]" />
                  {previewNote.category?.name ?? "Uncategorized"}
                </span>
                <h2 className="mt-3 text-xl font-semibold tracking-tight text-[#14281d] dark:text-[#e5f0ea]">
                  {previewNote.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setPreviewNote(null)}
                aria-label="Close note"
                className="rounded-full p-2 text-[#7a9084] transition-colors hover:bg-[#eef7f1] hover:text-[#14281d] dark:text-[#86a192] dark:hover:bg-[#192d23] dark:hover:text-[#e5f0ea]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              {parseNoteBlocks(
                previewNote.content,
                previewNote.attachment_urls ?? []
              ).map((block) =>
                block.type === "text" ? (
                  <div
                    key={block.id}
                    className="space-y-3 text-sm leading-relaxed text-[#2c4237] [&_code]:rounded [&_code]:bg-[#eef7f1] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-[#17593b] [&_h2]:mt-5 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-[#14281d] [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_pre]:rounded-2xl [&_pre]:border [&_pre]:border-[#e2ede6] [&_pre]:bg-[#f7faf8] [&_pre]:p-4 [&_pre_code]:bg-transparent [&_pre_code]:p-0 dark:text-[#c7dcd0] dark:[&_code]:bg-[#1a3025] dark:[&_code]:text-[#7ee2b0] dark:[&_h2]:text-[#eef7f2] dark:[&_pre]:border-[#243a2e] dark:[&_pre]:bg-[#0e1914]"
                  >
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {block.text}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <figure key={block.id} className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(block.src)}
                      className="group block w-full overflow-hidden rounded-2xl border border-[#e2ede6] bg-[#f7faf8] text-left dark:border-[#243a2e] dark:bg-[#0e1914]"
                    >
                      <img
                        src={block.src}
                        alt={block.caption || previewNote.title}
                        className="max-h-96 w-full object-contain transition-transform duration-200 group-hover:scale-[1.01]"
                      />
                    </button>
                    {block.caption && (
                      <figcaption className="px-1 text-center text-xs text-[#6a8175] dark:text-[#86a192]">
                        {block.caption}
                      </figcaption>
                    )}
                  </figure>
                )
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-end gap-2 border-t border-[#edf4ef] pt-4 dark:border-[#1e3227]">
              <button
                type="button"
                onClick={() => handleTogglePin(previewNote.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#dcebe1] bg-white px-3.5 py-1.5 text-xs font-medium text-[#375143] hover:bg-[#f4faf6] dark:border-[#243a2e] dark:bg-[#13221b] dark:text-[#cbe0d3] dark:hover:bg-[#192d23]"
              >
                <Pin className="h-3.5 w-3.5 text-[#1f7a53] dark:text-[#5cc894]" />
                {previewNote.is_pinned ? "Unpin" : "Pin"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingNote(previewNote);
                  setPreviewNote(null);
                  setShowNoteModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#dcebe1] bg-white px-3.5 py-1.5 text-xs font-medium text-[#375143] hover:bg-[#f4faf6] dark:border-[#243a2e] dark:bg-[#13221b] dark:text-[#cbe0d3] dark:hover:bg-[#192d23]"
              >
                <Pencil className="h-3.5 w-3.5 text-[#1f7a53] dark:text-[#5cc894]" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDeleteNote(previewNote.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-[#1c1618] dark:text-rose-400 dark:hover:bg-rose-950/60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close full image"
            className="absolute top-5 right-5 rounded-full bg-white/15 p-2 text-white transition-colors hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Full size attachment"
            className="max-h-[90vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
