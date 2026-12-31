"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/avatar";
import type { AvatarConfig } from "@/lib/types";

type NavLink = {
  href: string;
  label: string;
  emoji?: string;
  icon?: string;
};

const links: NavLink[] = [
  { href: "/home", label: "home", icon: "/iconhome.svg" },
  { href: "/stats", label: "stats", icon: "/iconstats.svg" },
  { href: "/squad", label: "squad", icon: "/iconsquad.svg" },
];

export function Nav({
  displayName,
  avatarUrl,
  avatarConfig,
}: {
  displayName: string;
  avatarUrl: string | null;
  avatarConfig: AvatarConfig | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [prevPathname, setPrevPathname] = useState(pathname);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (open) setOpen(false);
  }

  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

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
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold transition ${
                    active
                      ? "bg-pink-soft text-pink-dark"
                      : "text-muted hover:bg-pink-soft/60"
                  }`}
                >
                  {l.icon ? (
                    <Image src={l.icon} alt="" width={20} height={20} className="h-5 w-5 shrink-0" aria-hidden="true" />
                  ) : (
                    <span className="leading-none">{l.emoji}</span>
                  )}
                  {l.label}
                </Link>
              );
            })}
          </div>

          <div className="relative ml-1" ref={menuRef}>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-card-border bg-pink-soft shadow-sm transition hover:border-pink"
              aria-label="open account menu"
              title={displayName}
            >
              {avatarConfig ? (
                <Avatar config={avatarConfig} size={40} />
              ) : avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
              ) : (
                <Avatar config={null} size={40} />
              )}
            </button>

            {open && (
              <div className="absolute right-0 mt-2 w-44 rounded-2xl border border-card-border bg-white p-2 shadow-lg">
                <p className="truncate px-3 py-2 text-xs font-semibold text-muted">{displayName.toLowerCase()}</p>
                <Link
                  href="/settings"
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm font-bold text-foreground hover:bg-pink-soft/60"
                >
                  settings
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  className="block w-full rounded-xl px-3 py-2 text-left text-sm font-bold text-foreground hover:bg-pink-soft/60"
                >
                  log out
                </button>
              </div>
            )}
          </div>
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
              {l.icon ? (
                <Image src={l.icon} alt="" width={24} height={24} className="h-6 w-6" aria-hidden="true" />
              ) : (
                <span className="text-lg leading-none">{l.emoji}</span>
              )}
              <span>{l.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
