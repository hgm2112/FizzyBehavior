"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SquadJoinForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setPending(true);
    try {
      const form = new FormData(e.currentTarget);
      const code = String(form.get("code") || "").trim().toUpperCase();
      if (code.length !== 6) {
        setMessage({ ok: false, text: "Friend codes are 6 characters." });
        return;
      }
      const supabase = createClient();
      const { error } = await supabase.rpc("join_squad_by_code", { code });
      if (error) {
        setMessage({ ok: false, text: error.message });
        return;
      }
      (e.target as HTMLFormElement).reset();
      setMessage({ ok: true, text: "You're in the squad! 💞" });
      router.refresh();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Something went wrong." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        friend code
        <input
          name="code"
          required
          maxLength={6}
          placeholder="ABC123"
          className="rounded-2xl border border-card-border bg-background px-4 py-3 uppercase tracking-[0.12em] outline-none focus:border-pink sm:tracking-[0.2em]"
        />
      </label>
      {message && (
        <p className={`rounded-2xl px-4 py-3 text-sm ${message.ok ? "bg-mint/40 text-mint-dark" : "bg-red-soft text-red-dark"}`}>
          {message.text}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-pink px-5 py-3 font-bold text-white shadow-sm transition hover:bg-pink-dark disabled:opacity-60"
      >
        {pending ? "joining..." : "join squad 💞"}
      </button>
    </form>
  );
}
