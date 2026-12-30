import type { PopLog } from "@/lib/types";
import { dayName, hourLabel, isHomeLocation, popDayDate, popDayKey, titleCase } from "@/lib/utils";

export type PersonStats = {
  totalPops: number;
  streak: number;
  favoritePop: string | null;
  bestSpot: { name: string; avgHit: number; count: number } | null;
  topDays: { label: string; count: number }[];
  topTimes: { label: string; count: number }[];
};

export function computeStats(logs: PopLog[]): PersonStats {
  if (logs.length === 0) {
    return { totalPops: 0, streak: 0, favoritePop: null, bestSpot: null, topDays: [], topTimes: [] };
  }

  // Streak: consecutive pop-days with >=1 pop, ending today or yesterday (4am boundary).
  const daySet = new Set(logs.map((l) => popDayKey(l.drank_at)));
  const today = popDayDate(new Date());
  const todayKey = popDayKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayKey = popDayKey(yesterday);

  let streak = 0;
  let cursor: Date | null = null;
  if (daySet.has(todayKey)) cursor = new Date(today);
  else if (daySet.has(yesterdayKey)) cursor = yesterday;

  if (cursor) {
    while (daySet.has(popDayKey(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  // Favorite pop (by flavor, case-insensitive)
  const flavorCounts = new Map<string, { label: string; count: number }>();
  for (const l of logs) {
    const key = l.flavor.trim().toLowerCase();
    const prev = flavorCounts.get(key);
    if (prev) prev.count++;
    else flavorCounts.set(key, { label: titleCase(l.flavor), count: 1 });
  }
  const favorite = [...flavorCounts.values()].sort((a, b) => b.count - a.count)[0];

  // Top days of week (by pop day)
  const dayCounts = new Array(7).fill(0) as number[];
  for (const l of logs) {
    dayCounts[popDayDate(l.drank_at).getDay()]++;
  }
  const topDays = dayCounts
    .map((count, i) => ({ label: dayName(i), count, i }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count || a.i - b.i)
    .slice(0, 3)
    .map(({ label, count }) => ({ label, count }));

  // Top times of day (by actual hour)
  const hourCounts = new Array(24).fill(0) as number[];
  for (const l of logs) {
    hourCounts[new Date(l.drank_at).getHours()]++;
  }
  const topTimes = hourCounts
    .map((count, h) => ({ label: hourLabel(h), count, h }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count || a.h - b.h)
    .slice(0, 3)
    .map(({ label, count }) => ({ label, count }));

  // Best spot overall (highest avg hit, tie = most visits, min 2 logs)
  const spotStats = new Map<string, { name: string; totalHit: number; count: number }>();
  for (const l of logs) {
    const raw = l.location?.trim();
    if (!raw || isHomeLocation(raw)) continue;
    const key = (l.location_id ?? raw.toLowerCase()).toString().toLowerCase();
    const prev = spotStats.get(key);
    if (prev) {
      prev.totalHit += l.hit;
      prev.count += 1;
    } else {
      spotStats.set(key, { name: raw, totalHit: l.hit, count: 1 });
    }
  }
  const bestSpot =
    [...spotStats.values()]
      .filter((s) => s.count >= 2)
      .map((s) => ({ name: s.name, avgHit: s.totalHit / s.count, count: s.count }))
      .sort((a, b) => b.avgHit - a.avgHit || b.count - a.count || a.name.localeCompare(b.name))[0] ?? null;

  return {
    totalPops: logs.length,
    streak,
    favoritePop: favorite ? favorite.label : null,
    bestSpot,
    topDays,
    topTimes,
  };
}
