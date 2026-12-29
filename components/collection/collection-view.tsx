"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SodaCanSticker } from "@/components/collection/soda-can-sticker";
import { getFlavorColor } from "@/lib/flavor-colors";
import { createClient } from "@/lib/supabase/client";
import type { PopFlavor } from "@/lib/types";

type FlavorLog = {
  flavor_id: string | null;
  flavor: string | null;
  drank_at: string;
  image_url: string | null;
};

type StickerChoice = {
  flavor_key: string;
  image_url: string | null;
};

type SortMode = "recent" | "most-drunk" | "a-z";

function flavorKey(name: string) {
  return name.trim().toLowerCase();
}

export function CollectionView({
  userId,
  flavors,
  logs,
  stickerChoices,
}: {
  userId: string;
  flavors: PopFlavor[];
  logs: FlavorLog[];
  stickerChoices: StickerChoice[];
}) {
  const [sort, setSort] = useState<SortMode>("recent");
  const [choices, setChoices] = useState<Record<string, string | null>>(() => {
    const map: Record<string, string | null> = {};
    for (const c of stickerChoices) map[c.flavor_key] = c.image_url;
    return map;
  });
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const { items, unlockedCount, useMock } = useMemo(() => {
    const stats = new Map<
      string,
      { count: number; lastDrankAt: string | null; name: string; photos: string[] }
    >();

    // Seed with dictionary flavors
    for (const f of flavors) {
      stats.set(flavorKey(f.name), { count: 0, lastDrankAt: null, name: f.name, photos: [] });
    }

    // Tally logs
    for (const log of logs) {
      const name = log.flavor?.trim();
      if (!name) continue;
      const key = flavorKey(name);
      const prev = stats.get(key);
      const addPhoto = (photos: string[]) => {
        if (log.image_url && !photos.includes(log.image_url)) photos.push(log.image_url);
      };
      if (prev) {
        prev.count += 1;
        if (!prev.lastDrankAt || new Date(log.drank_at).getTime() > new Date(prev.lastDrankAt).getTime()) {
          prev.lastDrankAt = log.drank_at;
        }
        addPhoto(prev.photos);
      } else {
        // Flavor logged but not in dictionary (should be rare) - still show it
        stats.set(key, {
          count: 1,
          lastDrankAt: log.drank_at,
          name,
          photos: log.image_url ? [log.image_url] : [],
        });
      }
    }

    let list = Array.from(stats.entries()).map(([key, s]) => ({
      key,
      ...s,
      unlocked: s.count > 0,
      color: getFlavorColor(s.name),
    }));

    let unlockedCount = list.filter((x) => x.unlocked).length;
    let useMock = false;

    // Mock preview when there are no real logs/unlocks yet.
    if (unlockedCount === 0 && list.length > 0) {
      useMock = true;
      const mockCounts: Record<string, { count: number; daysAgo: number; photos?: string[] }> = {
        "coke zero": { count: 12, daysAgo: 1, photos: ["/cokezero1.jpg"] },
        "diet coke": { count: 7, daysAgo: 3 },
        "dr pepper zero": { count: 4, daysAgo: 2 },
        "sprite zero": { count: 2, daysAgo: 5 },
        "fanta orange": { count: 1, daysAgo: 8 },
        "root beer": { count: 1, daysAgo: 12 },
      };
      const now = new Date("2026-12-29T12:00:00Z").getTime();
      list = list.map((item) => {
        const mock = mockCounts[item.key];
        if (mock) {
          return {
            ...item,
            count: mock.count,
            unlocked: true,
            lastDrankAt: new Date(now - mock.daysAgo * 86400000).toISOString(),
            color: getFlavorColor(item.name),
            photos: mock.photos ?? item.photos,
          };
        }
        return item;
      });
      unlockedCount = list.filter((x) => x.unlocked).length;
    }

    list.sort((a, b) => {
      if (sort === "recent") {
        if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
        const at = a.lastDrankAt ? new Date(a.lastDrankAt).getTime() : -1;
        const bt = b.lastDrankAt ? new Date(b.lastDrankAt).getTime() : -1;
        if (at !== bt) return bt - at;
        return a.name.localeCompare(b.name);
      }
      if (sort === "most-drunk") {
        if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
        if (a.count !== b.count) return b.count - a.count;
        const at = a.lastDrankAt ? new Date(a.lastDrankAt).getTime() : -1;
        const bt = b.lastDrankAt ? new Date(b.lastDrankAt).getTime() : -1;
        if (at !== bt) return bt - at;
        return a.name.localeCompare(b.name);
      }
      // a-z
      return a.name.localeCompare(b.name);
    });

    return { items: list, unlockedCount, useMock };
  }, [flavors, logs, sort]);

  const total = items.length;
  const pickerItem = pickerFor ? items.find((i) => i.key === pickerFor) ?? null : null;
  const pickerHasChoice = pickerFor ? Object.prototype.hasOwnProperty.call(choices, pickerFor) : false;
  const pickerChoice = pickerFor && pickerHasChoice ? (choices[pickerFor] ?? null) : null;

  async function saveChoice(flavorKeyValue: string, imageUrl: string | null) {
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("user_flavor_stickers").upsert(
        {
          user_id: userId,
          flavor_key: flavorKeyValue,
          image_url: imageUrl,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,flavor_key" },
      );
      if (error) {
        console.error("save sticker choice error:", error);
        return;
      }
      setChoices((prev) => ({ ...prev, [flavorKeyValue]: imageUrl }));
      setPickerFor(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link href="/stats" className="text-sm font-semibold text-pink-dark hover:underline">
            ← back to stats
          </Link>
          <h1 className="mt-2 text-2xl font-extrabold text-foreground">pop collection</h1>
          <p className="mt-1 text-sm text-muted">
            {unlockedCount} / {total} flavors discovered 🥤
            {useMock && <span className="ml-2 text-[11px] font-semibold text-muted">(mock preview)</span>}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wide text-muted">your stickers</p>
        <label className="flex items-center gap-2 text-xs font-semibold text-muted">
          <span>sort</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
            className="rounded-full border border-card-border bg-white px-3 py-2 text-xs font-semibold text-foreground outline-none focus:border-pink"
          >
            <option value="recent">recent</option>
            <option value="most-drunk">most drunk</option>
            <option value="a-z">a-z</option>
          </select>
        </label>
      </div>

      <p className="text-xs text-muted">tap a sticker to swap in your own photo 📸</p>

      <div className="grid grid-cols-2 gap-3">
        {items.map((item) => {
          const hasChoice = Object.prototype.hasOwnProperty.call(choices, item.key);
          const chosenPhoto = item.unlocked && hasChoice ? (choices[item.key] ?? null) : null;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                if (item.unlocked) setPickerFor(item.key);
              }}
              className={`relative flex aspect-square flex-col items-center justify-center rounded-3xl border px-3 py-4 text-center shadow-sm transition ${
                item.unlocked
                  ? "border-card-border bg-white/90 hover:-translate-y-0.5 hover:shadow-md"
                  : "border-card-border/70 bg-gray-100/70 opacity-70"
              }`}
              aria-label={item.unlocked ? `choose sticker for ${item.name}` : `${item.name} locked`}
            >
              <div className="flex h-20 w-20 items-center justify-center sm:h-24 sm:w-24">
                {item.unlocked ? (
                  chosenPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={chosenPhoto}
                      alt={item.name}
                      className="h-20 w-20 rounded-full border-4 border-pink-soft object-cover shadow-sm sm:h-24 sm:w-24"
                    />
                  ) : (
                    <SodaCanSticker color={item.color} className="h-full w-auto drop-shadow-sm" title={item.name} />
                  )
                ) : (
                  <div className="relative flex h-full w-full items-center justify-center grayscale opacity-60">
                    <SodaCanSticker color="#D8D8D8" className="h-full w-auto" title={`${item.name} (locked)`} />
                    <span className="absolute text-lg font-extrabold text-gray-400">?</span>
                  </div>
                )}
              </div>

              <div className="mt-3">
                <p className={`text-sm font-extrabold leading-tight ${item.unlocked ? "text-foreground" : "text-gray-400"}`}>
                  {item.name.toLowerCase()}
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  {item.unlocked ? (chosenPhoto ? "your photo" : "can sticker") : "locked"}
                </p>
              </div>

              {item.unlocked && (
                <span className="absolute bottom-3 right-3 rounded-full bg-pink-soft px-2 py-1 text-[10px] font-extrabold text-pink-dark">
                  x{item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {pickerItem && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/20 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-3xl border border-card-border bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-extrabold text-foreground">{pickerItem.name.toLowerCase()}</p>
                <p className="mt-1 text-xs text-muted">pick a sticker or one of your photos</p>
              </div>
              <button
                type="button"
                onClick={() => setPickerFor(null)}
                className="rounded-full px-2 py-1 text-sm font-bold text-muted hover:bg-pink-soft/50"
                aria-label="close"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveChoice(pickerItem.key, null)}
                className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition ${
                  !pickerChoice ? "border-pink bg-pink-soft/40" : "border-card-border bg-white hover:bg-pink-soft/20"
                }`}
              >
                <div className="flex h-14 w-14 items-center justify-center">
                  <SodaCanSticker color={pickerItem.color} className="h-full w-auto" title="can sticker" />
                </div>
                <span className="text-[11px] font-bold text-foreground">can sticker</span>
              </button>

              {pickerItem.photos.map((url) => (
                <button
                  key={url}
                  type="button"
                  disabled={saving}
                  onClick={() => saveChoice(pickerItem.key, url)}
                  className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition ${
                    pickerChoice === url ? "border-pink bg-pink-soft/40" : "border-card-border bg-white hover:bg-pink-soft/20"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="your pop photo" className="h-14 w-14 rounded-full object-cover border-2 border-pink-soft" />
                  <span className="text-[11px] font-bold text-foreground">your photo</span>
                </button>
              ))}
            </div>

            {pickerItem.photos.length === 0 && (
              <p className="mt-4 text-xs text-muted">
                no photos for this pop yet — log one with a photo to use it here.
              </p>
            )}

            {saving && <p className="mt-3 text-xs text-muted">saving...</p>}
          </div>
        </div>
      )}
    </div>
  );
}
