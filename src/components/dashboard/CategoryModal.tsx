"use client";

import { useState } from "react";
import { FolderPlus, X } from "lucide-react";

interface CategoryModalProps {
  existingNames: string[];
  onClose: () => void;
  onAddCategory: (name: string, description: string) => void;
}

/** Calm modal for creating a new note category in Light and Dark modes. */
export function CategoryModal({
  existingNames,
  onClose,
  onAddCategory,
}: CategoryModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter a category name.");
      return;
    }
    const alreadyExists = existingNames.some(
      (n) => n.toLowerCase() === trimmed.toLowerCase()
    );
    if (alreadyExists) {
      setError("This category already exists.");
      return;
    }

    onAddCategory(trimmed, description.trim());
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#10261b]/20 p-4 backdrop-blur-xs dark:bg-black/55"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[#dcebe1] bg-white p-6 shadow-[0_24px_60px_-15px_rgba(16,42,27,0.16)] dark:border-[#243a2e] dark:bg-[#121f19] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef7f1] text-[#1f7a53] dark:bg-[#183024] dark:text-[#5cc894]">
              <FolderPlus className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#14281d] dark:text-[#e5f0ea]">
                New Category
              </h2>
              <p className="text-xs text-[#5c7266] dark:text-[#93ab9e]">
                Group your research notes cleanly
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close category modal"
            className="rounded-full p-1.5 text-[#7a9084] transition-colors hover:bg-[#eef7f1] hover:text-[#14281d] dark:text-[#86a192] dark:hover:bg-[#192d23] dark:hover:text-[#e5f0ea]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#375143] dark:text-[#b4cabe]">
              Category Name
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              placeholder="e.g. Docker, Kubernetes, CI/CD"
              className="w-full rounded-xl border border-[#dcebe1] bg-[#fbfdfc] px-3.5 py-2.5 text-sm text-[#14281d] placeholder:text-[#98aba0] focus:border-[#1f7a53] focus:bg-white focus:ring-2 focus:ring-[#dff2e6] focus:outline-none dark:border-[#243a2e] dark:bg-[#0e1914] dark:text-[#e5f0ea] dark:placeholder:text-[#658072] dark:focus:border-[#397c5a] dark:focus:bg-[#111e18] dark:focus:ring-[#193326]"
            />
            {error && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#375143] dark:text-[#b4cabe]">
              Short Description{" "}
              <span className="text-[#8ba094] dark:text-[#6d8779]">
                (optional)
              </span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What kind of notes go here?"
              className="w-full rounded-xl border border-[#dcebe1] bg-[#fbfdfc] px-3.5 py-2.5 text-sm text-[#14281d] placeholder:text-[#98aba0] focus:border-[#1f7a53] focus:bg-white focus:ring-2 focus:ring-[#dff2e6] focus:outline-none dark:border-[#243a2e] dark:bg-[#0e1914] dark:text-[#e5f0ea] dark:placeholder:text-[#658072] dark:focus:border-[#397c5a] dark:focus:bg-[#111e18] dark:focus:ring-[#193326]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-xs font-medium text-[#5c7266] transition-colors hover:bg-[#f2f7f4] dark:text-[#9cb3a6] dark:hover:bg-[#192d23]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#1f7a53] px-5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#186242] dark:bg-[#2a8f62] dark:hover:bg-[#247b54]"
            >
              Create Category
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
