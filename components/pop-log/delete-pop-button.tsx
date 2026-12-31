"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function DeletePopButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function handleDelete() {
    if (pending) return;
    setPending(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      await supabase.from("pop_logs").delete().eq("id", id).eq("user_id", user.id);
      router.refresh();
    } finally {
      setPending(false);
      setConfirming(false);
    }
  }

  if (confirming) {
    return (
      <div className="flex flex-col items-center gap-0.5 rounded-2xl bg-red-soft/60 px-2 py-1.5">
        <span className="text-[10px] font-bold text-red-dark">delete?</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleDelete}
            disabled={pending}
            className="rounded-full px-1.5 py-0.5 text-[10px] font-extrabold text-red-dark hover:bg-white/70 disabled:opacity-60"
            aria-label="confirm delete pop"
          >
            {pending ? "…" : "yes"}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={pending}
            className="rounded-full px-1.5 py-0.5 text-[10px] font-bold text-muted hover:bg-white/70 disabled:opacity-60"
            aria-label="cancel delete"
          >
            no
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      disabled={pending}
      className="flex w-full items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold text-muted translate-x-[3px] hover:bg-red-soft hover:text-red-dark disabled:opacity-60"
      title="Delete this pop"
      aria-label="delete this pop"
    >
      <span className="text-sm leading-none">×</span>
    </button>
  );
}
