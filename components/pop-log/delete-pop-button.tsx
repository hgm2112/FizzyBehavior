"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function DeletePopButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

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
    }
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={pending}
      className="rounded-full px-2 py-1 text-xs text-muted hover:bg-red-soft hover:text-red-dark disabled:opacity-60"
      title="Delete this pop"
    >
      {pending ? "…" : "✕"}
    </button>
  );
}
