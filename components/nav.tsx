"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const links = [
  { href: "/home", label: "home", emoji: "🏠" },
  { href: "/stats", label: "stats", emoji: "📊" },
  { href: "/squad", label: "squad", emoji: "💞" },
];

export function Nav({ displayName }: { displayName: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-20 border-b border-card-border bg-[#fff7fa]/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-1.5">
        <Link href="/home" className="flex items-center">
          <Image
            src="/brand/fizzybehaviorsbanner.svg"
            alt="Fizzy Behavior"
            width={420}
            height={90}
            className="h-16 w-auto sm:h-20"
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
          <button
            onClick={signOut}
            className="ml-1 rounded-full px-3 py-2 text-sm font-semibold text-muted hover:bg-pink-soft/60"
            title={`Signed in as ${displayName}`}
          >
            bye!
          </button>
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
