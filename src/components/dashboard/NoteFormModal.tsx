"use client";

import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  FilePlus2,
  FolderPlus,
  ImagePlus,
  Link2,
  Pin,
  Plus,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { compressImageToDataUrl } from "@/lib/imageUtils";
import {
  createBlockId,
  parseNoteBlocks,
  serializeNoteBlocks,
  type NoteBlock,
} from "@/lib/noteBlocks";
import type { Category, Note } from "@/types/note";

export interface NoteFormPayload {
  title: string;
  summary: string;
  content: string;
  category_id: string | null;
  tags: string[];
  is_pinned: boolean;
  attachment_urls: string[];
}

interface NoteFormModalProps {
  categories: Category[];
  defaultCategoryId?: string | null;
  editingNote?: Note | null;
  onClose: () => void;
  onSave: (payload: NoteFormPayload) => Promise<void> | void;
  onQuickCreateCategory: (name: string) => Promise<Category | null> | Category | null;
}

/** Calm modal with an interleaved Text + Optional Image block flow. */
export function NoteFormModal({
  categories,
  defaultCategoryId = null,
  editingNote = null,
  onClose,
  onSave,
  onQuickCreateCategory,
}: NoteFormModalProps) {
  const [title, setTitle] = useState(editingNote?.title ?? "");
  const [categoryId, setCategoryId] = useState<string>(
    editingNote?.category_id ?? defaultCategoryId ?? categories[0]?.id ?? ""
  );
  const [summary, setSummary] = useState(editingNote?.summary ?? "");
  const [blocks, setBlocks] = useState<NoteBlock[]>(() =>
    editingNote
      ? parseNoteBlocks(editingNote.content, editingNote.attachment_urls ?? [])
      : [{ id: createBlockId(), type: "text", text: "" }]
  );
  const [isPinned, setIsPinned] = useState(editingNote?.is_pinned ?? false);
  const [isProcessingImages, setIsProcessingImages] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [insertAfterIndex, setInsertAfterIndex] = useState<number | null>(null);
  const [error, setError] = useState("");

  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleAddInlineCategory() {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const created = await onQuickCreateCategory(trimmed);
    if (created) {
      setCategoryId(created.id);
      setNewCategoryName("");
      setCreatingCategory(false);
    }
  }

  function insertImagesAt(
    urls: string[],
    afterIndex: number | null,
    splitCursor?: { blockId: string; cursorPos: number }
  ) {
    if (urls.length === 0) return;

    setBlocks((prev) => {
      const next = [...prev];

      // Split text block at cursor if pasted inside a textarea
      if (splitCursor) {
        const idx = next.findIndex((b) => b.id === splitCursor.blockId);
        if (idx !== -1 && next[idx].type === "text") {
          const target = next[idx];
          const before = target.text.slice(0, splitCursor.cursorPos).trimEnd();
          const after = target.text.slice(splitCursor.cursorPos).trimStart();

          const inserted: NoteBlock[] = urls.map((src) => ({
            id: createBlockId(),
            type: "image",
            src,
            caption: "",
          }));

          const replacement: NoteBlock[] = [];
          if (before) {
            replacement.push({ ...target, text: before });
          }
          replacement.push(...inserted);
          replacement.push({
            id: createBlockId(),
            type: "text",
            text: after,
          });

          next.splice(idx, 1, ...replacement);
          return next;
        }
      }

      const targetIdx =
        afterIndex !== null && afterIndex >= 0 && afterIndex < next.length
          ? afterIndex + 1
          : next.length;

      const inserted: NoteBlock[] = urls.map((src) => ({
        id: createBlockId(),
        type: "image",
        src,
        caption: "",
      }));

      // Ensure there is always a text block right below so the user can keep writing
      const needsTrailingText =
        targetIdx >= next.length || next[targetIdx]?.type !== "text";
      if (needsTrailingText) {
        inserted.push({ id: createBlockId(), type: "text", text: "" });
      }

      next.splice(targetIdx, 0, ...inserted);
      return next;
    });
  }

  async function processFiles(
    files: FileList | File[],
    afterIndex: number | null,
    splitCursor?: { blockId: string; cursorPos: number }
  ) {
    const imageFiles = Array.from(files).filter((f) =>
      f.type.startsWith("image/")
    );
    if (imageFiles.length === 0) {
      setError("Please select valid image files (PNG, JPG, WebP, GIF).");
      return;
    }

    setError("");
    setIsProcessingImages(true);
    try {
      const encoded = await Promise.all(
        imageFiles.map((file) => compressImageToDataUrl(file))
      );
      insertImagesAt(encoded, afterIndex, splitCursor);
    } catch {
      setError("Could not process one of the selected images.");
    } finally {
      setIsProcessingImages(false);
    }
  }

  function triggerImagePicker(afterIndex: number | null) {
    setInsertAfterIndex(afterIndex);
    fileInputRef.current?.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      void processFiles(e.target.files, insertAfterIndex);
      e.target.value = "";
      setInsertAfterIndex(null);
    }
  }

  function handleTextareaPaste(
    e: React.ClipboardEvent<HTMLTextAreaElement>,
    blockId: string
  ) {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedImages: File[] = [];
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) pastedImages.push(file);
      }
    }
    if (pastedImages.length > 0) {
      e.preventDefault();
      const cursorPos = e.currentTarget.selectionStart ?? 0;
      void processFiles(pastedImages, null, { blockId, cursorPos });
    }
  }

  function handleAddImageUrl() {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      setError("Image URL should start with http:// or https://");
      return;
    }
    insertImagesAt([trimmed], insertAfterIndex);
    setImageUrlInput("");
    setShowUrlInput(false);
    setInsertAfterIndex(null);
    setError("");
  }

  function handleAddTextBlock() {
    setBlocks((prev) => [
      ...prev,
      { id: createBlockId(), type: "text", text: "" },
    ]);
  }

  function handleUpdateText(id: string, text: string) {
    setError("");
    setBlocks((prev) =>
      prev.map((b) => (b.id === id && b.type === "text" ? { ...b, text } : b))
    );
  }

  function handleUpdateCaption(id: string, caption: string) {
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id && b.type === "image" ? { ...b, caption } : b
      )
    );
  }

  function handleMoveBlock(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    setBlocks((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function handleRemoveBlock(id: string) {
    setBlocks((prev) => {
      const filtered = prev.filter((b) => b.id !== id);
      return filtered.length > 0
        ? filtered
        : [{ id: createBlockId(), type: "text", text: "" }];
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please add a title for your note.");
      return;
    }

    const { content, attachment_urls, plainSummary } =
      serializeNoteBlocks(blocks);

    if (!content.trim() && !summary.trim() && attachment_urls.length === 0) {
      setError("Please write some note details (images are optional).");
      return;
    }

    await onSave({
      title: title.trim(),
      summary: summary.trim() || plainSummary,
      content: content || summary.trim(),
      category_id: categoryId || null,
      tags: editingNote?.tags ?? [],
      is_pinned: isPinned,
      attachment_urls,
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#10261b]/20 p-4 backdrop-blur-xs dark:bg-black/55"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#dcebe1] bg-white p-6 shadow-[0_24px_60px_-15px_rgba(16,42,27,0.18)] sm:p-7 dark:border-[#243a2e] dark:bg-[#121f19] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#edf4ef] pb-4 dark:border-[#1e3227]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#eef7f1] text-[#1f7a53] dark:bg-[#183024] dark:text-[#5cc894]">
              <FilePlus2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-[#14281d] dark:text-[#e5f0ea]">
                {editingNote ? "Edit Note" : "Add New Note"}
              </h2>
              <p className="text-xs text-[#5c7266] dark:text-[#93ab9e]">
                Write sections and optionally insert images wherever they fit
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close note form"
            className="rounded-full p-2 text-[#7a9084] transition-colors hover:bg-[#eef7f1] hover:text-[#14281d] dark:text-[#86a192] dark:hover:bg-[#192d23] dark:hover:text-[#e5f0ea]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Category Picker */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-[#375143] dark:text-[#b4cabe]">
                Category
              </label>
              <button
                type="button"
                onClick={() => setCreatingCategory((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1f7a53] hover:text-[#186242] dark:text-[#5cc894] dark:hover:text-[#7ce0af]"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                {creatingCategory ? "Cancel" : "New Category"}
              </button>
            </div>

            {creatingCategory ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Enter new category name..."
                  className="flex-1 rounded-xl border border-[#cfe3d6] bg-[#fbfdfc] px-3.5 py-2 text-sm text-[#14281d] focus:border-[#1f7a53] focus:bg-white focus:outline-none dark:border-[#243a2e] dark:bg-[#0e1914] dark:text-[#e5f0ea] dark:focus:border-[#397c5a] dark:focus:bg-[#111e18]"
                />
                <button
                  type="button"
                  onClick={handleAddInlineCategory}
                  className="rounded-xl bg-[#1f7a53] px-4 py-2 text-xs font-medium text-white hover:bg-[#186242] dark:bg-[#2a8f62] dark:hover:bg-[#247b54]"
                >
                  Add
                </button>
              </div>
            ) : (
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-[#dcebe1] bg-[#fbfdfc] px-3.5 py-2.5 text-sm text-[#14281d] focus:border-[#1f7a53] focus:bg-white focus:ring-2 focus:ring-[#dff2e6] focus:outline-none dark:border-[#243a2e] dark:bg-[#0e1914] dark:text-[#e5f0ea] dark:focus:border-[#397c5a] dark:focus:bg-[#111e18] dark:focus:ring-[#193326]"
              >
                <option value="">Uncategorized</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Title */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#375143] dark:text-[#b4cabe]">
              Note Title
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError("");
              }}
              placeholder="e.g. Docker Compose Setup or CI/CD Pipeline Flow"
              className="w-full rounded-xl border border-[#dcebe1] bg-[#fbfdfc] px-3.5 py-2.5 text-sm text-[#14281d] placeholder:text-[#98aba0] focus:border-[#1f7a53] focus:bg-white focus:ring-2 focus:ring-[#dff2e6] focus:outline-none dark:border-[#243a2e] dark:bg-[#0e1914] dark:text-[#e5f0ea] dark:placeholder:text-[#658072] dark:focus:border-[#397c5a] dark:focus:bg-[#111e18] dark:focus:ring-[#193326]"
            />
          </div>

          {/* Summary */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#375143] dark:text-[#b4cabe]">
              Short Summary{" "}
              <span className="text-[#8ba094] dark:text-[#6d8779]">
                (optional)
              </span>
            </label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Brief 1-line description shown on the card..."
              className="w-full rounded-xl border border-[#dcebe1] bg-[#fbfdfc] px-3.5 py-2.5 text-sm text-[#14281d] placeholder:text-[#98aba0] focus:border-[#1f7a53] focus:bg-white focus:ring-2 focus:ring-[#dff2e6] focus:outline-none dark:border-[#243a2e] dark:bg-[#0e1914] dark:text-[#e5f0ea] dark:placeholder:text-[#658072] dark:focus:border-[#397c5a] dark:focus:bg-[#111e18] dark:focus:ring-[#193326]"
            />
          </div>

          {/* Interleaved Note Details & Optional Inline Images */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#375143] dark:text-[#b4cabe]">
                Note Details{" "}
                <span className="text-[#8ba094] dark:text-[#6d8779]">
                  (write text & insert images anywhere — optional)
                </span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setInsertAfterIndex(null);
                  setShowUrlInput((v) => !v);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1f7a53] hover:text-[#186242] dark:text-[#5cc894] dark:hover:text-[#7ce0af]"
              >
                <Link2 className="h-3.5 w-3.5" />
                {showUrlInput ? "Hide URL" : "Image URL"}
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="space-y-3">
              {blocks.map((block, index) => (
                <div
                  key={block.id}
                  className="rounded-2xl border border-[#e2ede6] bg-[#fbfdfc] p-3 transition-colors dark:border-[#22382c] dark:bg-[#0e1914]"
                >
                  <div className="mb-2 flex items-center justify-between text-[11px] text-[#7d9387] dark:text-[#748e80]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      {block.type === "text" ? (
                        <>
                          <Type className="h-3 w-3 text-[#1f7a53] dark:text-[#5cc894]" />
                          Text Section
                        </>
                      ) : (
                        <>
                          <ImagePlus className="h-3 w-3 text-[#1f7a53] dark:text-[#5cc894]" />
                          Image Block
                        </>
                      )}
                    </span>

                    <div className="flex items-center gap-1">
                      {block.type === "text" && (
                        <button
                          type="button"
                          onClick={() => triggerImagePicker(index)}
                          className="mr-1 inline-flex items-center gap-1 rounded-full bg-[#eef7f1] px-2.5 py-0.5 text-[11px] font-medium text-[#1b5e3f] transition-colors hover:bg-[#dff1e6] dark:bg-[#183024] dark:text-[#74dca8] dark:hover:bg-[#1e3c2d]"
                        >
                          <ImagePlus className="h-3 w-3" />
                          Insert Image Below
                        </button>
                      )}

                      {blocks.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleMoveBlock(index, -1)}
                            disabled={index === 0}
                            title="Move up"
                            aria-label="Move section up"
                            className="rounded-lg p-1 hover:bg-[#eef7f1] disabled:opacity-30 dark:hover:bg-[#192d23]"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveBlock(index, 1)}
                            disabled={index === blocks.length - 1}
                            title="Move down"
                            aria-label="Move section down"
                            className="rounded-lg p-1 hover:bg-[#eef7f1] disabled:opacity-30 dark:hover:bg-[#192d23]"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveBlock(block.id)}
                            title="Remove section"
                            aria-label="Remove section"
                            className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {block.type === "text" ? (
                    <textarea
                      rows={4}
                      value={block.text}
                      onChange={(e) =>
                        handleUpdateText(block.id, e.target.value)
                      }
                      onPaste={(e) => handleTextareaPaste(e, block.id)}
                      placeholder="Write your notes or commands here... (Tip: paste a screenshot with Ctrl+V or click 'Insert Image Below')"
                      className="w-full rounded-xl border border-[#e6efe9] bg-white p-3 font-mono text-xs leading-relaxed text-[#14281d] placeholder:font-sans placeholder:text-xs placeholder:text-[#98aba0] focus:border-[#1f7a53] focus:outline-none dark:border-[#1e3227] dark:bg-[#121f19] dark:text-[#e5f0ea] dark:placeholder:text-[#658072] dark:focus:border-[#397c5a]"
                    />
                  ) : (
                    <div className="space-y-2">
                      <div className="overflow-hidden rounded-xl border border-[#e2ede6] bg-white dark:border-[#1e3227] dark:bg-[#121f19]">
                        <img
                          src={block.src}
                          alt={block.caption || "Uploaded note image"}
                          className="max-h-64 w-full object-contain"
                        />
                      </div>
                      <input
                        type="text"
                        value={block.caption}
                        onChange={(e) =>
                          handleUpdateCaption(block.id, e.target.value)
                        }
                        placeholder="Image caption (optional)..."
                        className="w-full rounded-xl border border-[#e6efe9] bg-white px-3 py-1.5 text-xs text-[#14281d] placeholder:text-[#98aba0] focus:border-[#1f7a53] focus:outline-none dark:border-[#1e3227] dark:bg-[#121f19] dark:text-[#e5f0ea] dark:placeholder:text-[#658072]"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {showUrlInput && (
              <div className="flex gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="https://example.com/diagram.png"
                  className="flex-1 rounded-xl border border-[#dcebe1] bg-[#fbfdfc] px-3.5 py-2 text-sm text-[#14281d] placeholder:text-[#98aba0] focus:border-[#1f7a53] focus:bg-white focus:outline-none dark:border-[#243a2e] dark:bg-[#0e1914] dark:text-[#e5f0ea] dark:placeholder:text-[#658072]"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="rounded-xl bg-[#1f7a53] px-4 py-2 text-xs font-medium text-white hover:bg-[#186242] dark:bg-[#2a8f62]"
                >
                  Insert
                </button>
              </div>
            )}

            {/* Quick Append Controls */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleAddTextBlock}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#dcebe1] bg-white px-3.5 py-1.5 text-xs font-medium text-[#2c493a] transition-colors hover:bg-[#f4faf6] dark:border-[#243a2e] dark:bg-[#13221b] dark:text-[#cbe0d3] dark:hover:bg-[#192d23]"
              >
                <Plus className="h-3.5 w-3.5 text-[#1f7a53] dark:text-[#5cc894]" />
                Add Text Section
              </button>

              <button
                type="button"
                disabled={isProcessingImages}
                onClick={() => triggerImagePicker(null)}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#b9dcc7] bg-[#f5faf7] px-3.5 py-1.5 text-xs font-medium text-[#1b5e3f] transition-colors hover:bg-[#eaf5ee] disabled:opacity-60 dark:border-[#2d4c3b] dark:bg-[#15251d] dark:text-[#74dca8] dark:hover:bg-[#1a2f24]"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                {isProcessingImages
                  ? "Processing..."
                  : "Add Image (Optional)"}
              </button>
            </div>
          </div>

          {/* Pin Option */}
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => setIsPinned((p) => !p)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                isPinned
                  ? "border-[#b8dec8] bg-[#eef7f1] text-[#1f7a53] dark:border-[#2c4f3c] dark:bg-[#183024] dark:text-[#6fd9a5]"
                  : "border-[#dcebe1] bg-[#fbfdfc] text-[#5c7266] hover:bg-[#f2f7f4] dark:border-[#243a2e] dark:bg-[#0e1914] dark:text-[#9cb3a6] dark:hover:bg-[#192d23]"
              }`}
            >
              <Pin
                className={`h-3.5 w-3.5 ${
                  isPinned
                    ? "fill-[#1f7a53]/20 dark:fill-[#6fd9a5]/25"
                    : ""
                }`}
              />
              {isPinned ? "Pinned Note" : "Pin to Top"}
            </button>
          </div>

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-[#edf4ef] pt-4 dark:border-[#1e3227]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-xs font-medium text-[#5c7266] transition-colors hover:bg-[#f2f7f4] dark:text-[#9cb3a6] dark:hover:bg-[#192d23]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessingImages}
              className="rounded-full bg-[#1f7a53] px-5 py-2.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#186242] disabled:opacity-60 dark:bg-[#2a8f62] dark:hover:bg-[#247b54]"
            >
              {editingNote ? "Save Changes" : "Save Note"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
