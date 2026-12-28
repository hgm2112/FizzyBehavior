"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function NameForm({ currentName }: { currentName: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setPending(true);
    try {
      const form = new FormData(e.currentTarget);
      const name = String(form.get("display_name") || "").trim();
      if (!name) {
        setMessage({ ok: false, text: "Name can't be empty." });
        return;
      }
      if (name.length > 40) {
        setMessage({ ok: false, text: "Name is a bit too long." });
        return;
      }
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setMessage({ ok: false, text: "You need to be signed in." });
        return;
      }
      const { error } = await supabase
        .from("profiles")
        .update({ display_name: name })
        .eq("id", user.id);
      if (error) {
        setMessage({ ok: false, text: error.message });
        return;
      }
      setMessage({ ok: true, text: "Name updated! ✨" });
      router.refresh();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Something went wrong." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input
          name="display_name"
          defaultValue={currentName}
          maxLength={40}
          className="min-w-0 flex-1 rounded-2xl border border-card-border bg-white px-3 py-2 text-sm outline-none focus:border-pink"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-pink-soft px-4 py-2 text-sm font-bold text-pink-dark hover:bg-pink/20 disabled:opacity-60"
        >
          {pending ? "..." : "save"}
        </button>
      </div>
      {message && (
        <p className={`text-xs ${message.ok ? "text-mint-dark" : "text-red-dark"}`}>{message.text}</p>
      )}
    </form>
  );
}
