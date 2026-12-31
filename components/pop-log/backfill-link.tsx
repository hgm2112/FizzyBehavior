"use client";

import { useState } from "react";
import { BackfillPopModal } from "@/components/pop-log/backfill-pop-modal";

export function BackfillLink({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-2xl border border-card-border/70 bg-card/70 px-4 py-2 text-xs font-semibold lowercase text-pink-dark/80 shadow-sm transition hover:bg-pink-soft/40 hover:text-pink-dark"
      >
        add a past pop →
      </button>

      {open && <BackfillPopModal userId={userId} onClose={() => setOpen(false)} />}
    </>
  );
}
