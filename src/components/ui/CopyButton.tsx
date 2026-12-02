"use client";

export function CopyButton({ text }: { text: string }) {
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(text)}
      className="rounded border border-slate-700 px-2 py-1 text-xs"
    >
      Copy
    </button>
  );
}
