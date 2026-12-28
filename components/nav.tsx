"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const links = [
  { href: "/home", label: "home", emoji: "🏠" },
  { href: "/stats", label: "stats", emoji: "📊" },
  { href: "/squad", label: "squad", emoji: "💞" },
];

export function Nav({ displayName }: { displayName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [confirmBye, setConfirmBye] = useState(false);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-20 border-b border-card-border bg-[#fff7fa]/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-1.5">
        <Link href="/home" className="flex min-w-0 flex-1 items-center">
          <Image
            src="/brand/fizzyfullbanner.svg"
            alt="Fizzy Behavior Daily Pop Tracker"
            width={1296}
            height={360}
            className="h-14 w-auto max-w-full sm:h-16"
            priority
          />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <div className="hidden items-center gap-1 sm:flex sm:gap-2">
            {links.map((l) => {
              const active = pathname.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-full px-3 py-2 text-sm font-bold transition ${
                    active
                      ? "bg-pink-soft text-pink-dark"
                      : "text-muted hover:bg-pink-soft/60"
                  }`}
                >
                  <span className="mr-1">{l.emoji}</span>
                  {l.label}
                </Link>
              );
            })}
          </div>
          {confirmBye ? (
            <div className="ml-1 flex items-center gap-1 rounded-full border border-card-border bg-white px-2 py-1 shadow-sm">
              <span className="px-1 text-xs font-bold text-pink-dark">leaving? 🥺</span>
              <button
                onClick={signOut}
                className="rounded-full bg-pink-soft px-2.5 py-1 text-xs font-bold text-pink-dark hover:bg-pink/20"
              >
                yes
              </button>
              <button
                onClick={() => setConfirmBye(false)}
                className="rounded-full px-2.5 py-1 text-xs font-semibold text-muted hover:bg-pink-soft/60"
              >
                stay
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmBye(true)}
              className="ml-1 rounded-full px-3 py-2 text-sm font-semibold text-muted hover:bg-pink-soft/60"
              title={`Signed in as ${displayName}`}
            >
              bye!
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}

export function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-card-border bg-[#fff7fa]/95 backdrop-blur sm:hidden">
      <div className="mx-auto flex max-w-md items-center justify-around px-4 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2">
        {links.map((l) => {
          const active = pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex min-w-16 flex-col items-center gap-0.5 rounded-2xl px-3 py-2 text-xs font-bold transition ${
                active ? "bg-pink-soft text-pink-dark" : "text-muted"
              }`}
            >
              <span className="text-lg leading-none">{l.emoji}</span>
              <span>{l.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
