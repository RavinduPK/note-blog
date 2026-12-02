"use client";

import { ArrowUpRight, Image as ImageIcon, Pin } from "lucide-react";
import type { Note } from "@/types/note";

interface NoteCardProps {
  note: Note;
  onTogglePin?: (noteId: string) => void;
  onPreview?: (note: Note) => void;
}

function formatDate(isoString: string) {
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/** Crafted note card with optional image thumbnail supporting Light and Dark modes. */
export function NoteCard({ note, onTogglePin, onPreview }: NoteCardProps) {
  const attachments = note.attachment_urls ?? [];
  const coverImage = attachments[0];

  return (
    <article
      onClick={() => onPreview?.(note)}
      className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-[#e3ede7] bg-white p-6 shadow-[0_1px_3px_rgba(16,42,27,0.04),0_8px_24px_-14px_rgba(16,42,27,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#b9dcc7] hover:shadow-[0_14px_32px_-16px_rgba(31,122,83,0.16)] dark:border-[#203429] dark:bg-[#121f19] dark:shadow-[0_2px_10px_rgba(0,0,0,0.22)] dark:hover:border-[#345945] dark:hover:bg-[#15241d] dark:hover:shadow-[0_14px_32px_-14px_rgba(0,0,0,0.45)]"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef7f1] px-2.5 py-1 text-[11px] font-medium text-[#1b5e3f] dark:bg-[#182e23] dark:text-[#74dca8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1f7a53] dark:bg-[#4cc38a]" />
            {note.category?.name ?? "Uncategorized"}
          </span>

          {onTogglePin && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin(note.id);
              }}
              title={note.is_pinned ? "Unpin note" : "Pin note"}
              aria-label={note.is_pinned ? "Unpin note" : "Pin note"}
              className={`rounded-full p-1.5 transition-colors ${
                note.is_pinned
                  ? "bg-[#eef7f1] text-[#1f7a53] dark:bg-[#193226] dark:text-[#5cc894]"
                  : "text-[#9db2a6] opacity-0 group-hover:opacity-100 hover:bg-[#eef7f1] hover:text-[#1f7a53] dark:text-[#6b8677] dark:hover:bg-[#193226] dark:hover:text-[#5cc894]"
              }`}
            >
              <Pin
                className={`h-3.5 w-3.5 ${
                  note.is_pinned
                    ? "fill-[#1f7a53]/20 dark:fill-[#5cc894]/25"
                    : ""
                }`}
              />
            </button>
          )}
        </div>

        {coverImage && (
          <div className="relative mt-3.5 h-36 w-full overflow-hidden rounded-xl border border-[#e3ede7] bg-[#f4faf6] dark:border-[#203429] dark:bg-[#0e1914]">
            <img
              src={coverImage}
              alt={note.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            {attachments.length > 1 && (
              <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                <ImageIcon className="h-3 w-3" />+{attachments.length - 1}
              </span>
            )}
          </div>
        )}

        <h3 className="mt-4 text-[16px] leading-snug font-semibold tracking-tight text-[#14281d] transition-colors group-hover:text-[#17593b] dark:text-[#e5f0ea] dark:group-hover:text-[#86e3b5]">
          {note.title}
        </h3>

        {note.summary && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#5c7266] dark:text-[#94ac9f]">
            {note.summary}
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-end border-t border-[#f0f6f2] pt-3.5 dark:border-[#1c2e24]">
        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#8ba094] transition-colors group-hover:text-[#1f7a53] dark:text-[#6d8779] dark:group-hover:text-[#5cc894]">
          {formatDate(note.updated_at)}
          <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
        </span>
      </div>
    </article>
  );
}
