"use client";

import Image from "next/image";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "ok"; text: string } | null>(null);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const supabase = createClient();

    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: name.trim() || "Pop Pal" },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        setMessage({ type: "error", text: error.message });
      } else {
        // If email confirmation is off, user is signed in. If on, they'll get an email.
        const { data } = await supabase.auth.getUser();
        if (data.user) {
          router.push("/home");
          router.refresh();
          return;
        }
        setMessage({
          type: "ok",
          text: "Check your email for a confirmation link! Then come back and sign in. 💌",
        });
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage({ type: "error", text: error.message });
      } else {
        router.push("/home");
        router.refresh();
        return;
      }
    }
    setLoading(false);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl border border-card-border bg-card px-8 py-6 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image
            src="/brand/fizzybehaviorsfull.svg"
            alt="Fizzy Behavior"
            width={420}
            height={420}
            className="h-auto w-full max-w-[260px]"
            priority
          />
          <p className="mt-3 text-sm text-muted">track your pop, the cutesy way</p>
        </div>

        <div className="mb-5 flex rounded-full bg-pink-soft p-1">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className={`flex-1 rounded-full px-4 py-2 text-sm font-bold transition ${
              mode === "signin" ? "bg-white text-pink-dark shadow-sm" : "text-muted"
            }`}
          >
            sign in
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`flex-1 rounded-full px-4 py-2 text-sm font-bold transition ${
              mode === "signup" ? "bg-white text-pink-dark shadow-sm" : "text-muted"
            }`}
          >
            sign up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {mode === "signup" && (
            <label className="flex flex-col gap-1 text-sm font-semibold text-foreground">
              your name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Pop Pal"
                className="rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink"
              />
            </label>
          )}
          <label className="flex flex-col gap-1 text-sm font-semibold text-foreground">
            email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold text-foreground">
            password
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="at least 6 characters"
              className="rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink"
            />
          </label>

          {message && (
            <p
              className={`rounded-2xl px-4 py-3 text-sm ${
                message.type === "error"
                  ? "bg-red-soft text-red-dark"
                  : "bg-mint/40 text-mint-dark"
              }`}
            >
              {message.text}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 rounded-full bg-pink px-5 py-3 font-bold text-white shadow-sm transition hover:bg-pink-dark disabled:opacity-60"
          >
            {loading ? "one sec..." : mode === "signup" ? "join the fizz ✨" : "let's go! ✨"}
          </button>
        </form>
      </div>
      <p className="mt-6 text-xs text-muted">a Pop Squad project 🫧</p>
    </main>
  );
}
