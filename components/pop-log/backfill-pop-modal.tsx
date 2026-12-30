"use client";

import { PopForm } from "@/components/pop-log/pop-form";

export function BackfillPopModal({
  userId,
  onClose,
}: {
  userId: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-label="log a past pop"
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-card-border bg-background p-4 shadow-xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white px-3 py-1.5 text-sm font-bold text-muted shadow-sm"
            aria-label="close"
          >
            ✕
          </button>
        </div>

        <PopForm userId={userId} backfill onSuccess={onClose} />
      </div>
    </div>
  );
}
