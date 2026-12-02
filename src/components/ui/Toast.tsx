"use client";

import { CheckCircle2, Trash2, X } from "lucide-react";

export type ToastVariant = "success" | "delete";

export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  variant?: ToastVariant;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

/** Calm toast popups anchored at the bottom-right corner for Light and Dark modes. */
export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-5 bottom-5 z-50 flex w-full max-w-xs flex-col gap-2.5 sm:max-w-sm"
    >
      {toasts.map((toast) => {
        const isDelete = toast.variant === "delete";
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-[#dcebe1] bg-white/95 p-3.5 shadow-[0_14px_34px_-12px_rgba(16,42,27,0.18)] backdrop-blur-md transition-all dark:border-[#243c2f] dark:bg-[#14231c]/95 dark:shadow-[0_18px_40px_-12px_rgba(0,0,0,0.55)]"
          >
            <span
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                isDelete
                  ? "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
                  : "bg-[#eef7f1] text-[#1f7a53] dark:bg-[#183024] dark:text-[#5cc894]"
              }`}
            >
              {isDelete ? (
                <Trash2 className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#14281d] dark:text-[#e5f0ea]">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 truncate text-xs text-[#5c7266] dark:text-[#93ab9e]">
                  {toast.description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-full p-1 text-[#8ba094] transition-colors hover:bg-[#eef7f1] hover:text-[#14281d] dark:text-[#748e80] dark:hover:bg-[#1c3026] dark:hover:text-[#e5f0ea]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
