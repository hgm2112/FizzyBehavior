import type { PopLog } from "@/lib/types";
import { popDayDate, popDayKey } from "@/lib/utils";

export type BadgeCategory = "easy" | "medium" | "hard" | "long-term";

export type BadgeDef = {
  id: string;
  name: string;
  emoji: string;
  description: string;
  step: number; // earn 1 badge per `step` qualifying events/milestones
  maxCount: number | null; // null = unlimited
  category: BadgeCategory;
};

export type UserBadgeAward = {
  user_id: string;
  badge_id: string;
  count: number;
  first_earned_at: string;
  updated_at: string;
};

export const BADGES: BadgeDef[] = [
  // easy
  { id: "first-fizz", name: "first fizz", emoji: "🥤", description: "Log your very first pop.", step: 1, maxCount: 1, category: "easy" },
  { id: "the-trifecta", name: "the trifecta", emoji: "🥫", description: "Log all 3 types: can, fountain, and bottle.", step: 1, maxCount: 1, category: "easy" },
  { id: "paparazzi-debut", name: "paparazzi debut", emoji: "📸", description: "Log your first pop with a photo.", step: 1, maxCount: 1, category: "easy" },
  { id: "brain-freeze", name: "brain freeze", emoji: "🧊", description: "log a pop that's straight-up frozen 🧊", step: 1, maxCount: 1, category: "easy" },
  { id: "room-temp-rebel", name: "room temp rebel", emoji: "🌡️", description: "log a pop at room temp, no chill 🌡️", step: 1, maxCount: 1, category: "easy" },
  { id: "the-flat-tire", name: "the flat tire", emoji: "🫠", description: "Rate a pop 1/10 on crispy (every 5th time).", step: 5, maxCount: null, category: "easy" },
  { id: "basically-water", name: "basically water", emoji: "💧", description: "Rate a pop 1/10 on syrup (every 5th time).", step: 5, maxCount: null, category: "easy" },
  { id: "sugar-rush", name: "sugar rush", emoji: "🍭", description: "Rate a pop 10/10 on syrup (every 5th time).", step: 5, maxCount: null, category: "easy" },
  // medium
  { id: "double-digits", name: "double digits", emoji: "🔢", description: "Log 10 pops total (every 10).", step: 10, maxCount: null, category: "medium" },
  { id: "perfect-chill", name: "perfect chill", emoji: "❄️", description: "every 15 chilled pops you nail the temp ❄️", step: 15, maxCount: null, category: "medium" },
  { id: "the-streak", name: "the streak", emoji: "🔥", description: "Hit a 3-day pop streak (every 3 days).", step: 3, maxCount: null, category: "medium" },
  { id: "night-owl", name: "night owl", emoji: "🦉", description: "Log pops between 10:00 PM and 3:59 AM (every 5th time).", step: 5, maxCount: null, category: "medium" },
  { id: "early-bird", name: "early bird", emoji: "🐦", description: "Log pops between 4:00 AM and 9:59 AM (every 5th time).", step: 5, maxCount: null, category: "medium" },
  { id: "explorer", name: "explorer", emoji: "🗺️", description: "Log pops at 5 different spots (every 5).", step: 5, maxCount: null, category: "medium" },
  { id: "connoisseur", name: "connoisseur", emoji: "🧐", description: "Keep an average hit of 8+ over 10+ pops.", step: 1, maxCount: 1, category: "medium" },
  { id: "weekend-warrior", name: "weekend warrior", emoji: "🎉", description: "Log pops on a weekend (every 4).", step: 4, maxCount: null, category: "medium" },
  { id: "bestie-bubbles", name: "bestie bubbles", emoji: "🫧", description: "Log a pop within 5 mins of a squad-mate (every 5th time).", step: 5, maxCount: null, category: "medium" },
  { id: "super-bestie-bubbles", name: "super bestie bubbles", emoji: "💖", description: "log a pop within 60 seconds of your squad 🫧", step: 1, maxCount: null, category: "medium" },
  // hard
  { id: "perfect-pop", name: "perfect pop", emoji: "💯", description: "Rate a pop 10/10 on crispy, syrup, and hit (every 3rd time).", step: 3, maxCount: null, category: "hard" },
  { id: "loyal-customer", name: "loyal customer", emoji: "📍", description: "Log the same spot 10 times.", step: 1, maxCount: 1, category: "hard" },
  { id: "taste-twins", name: "taste twins", emoji: "👯", description: "You and a squad-mate log the same new flavor in the same week (every 3rd time).", step: 3, maxCount: null, category: "hard" },
  { id: "debate-winner", name: "debate winner", emoji: "🥊", description: "Rate a shared flavor's hit higher than your squad's average (every 5th time).", step: 5, maxCount: null, category: "hard" },
  { id: "the-vault", name: "the vault", emoji: "🔐", description: "Unlock 10 unique flavors (every 10).", step: 10, maxCount: null, category: "hard" },
  // long-term
  { id: "century-club", name: "century club", emoji: "🏆", description: "Log 100 pops total (every 100).", step: 100, maxCount: null, category: "long-term" },
  { id: "the-habit", name: "the habit", emoji: "🌱", description: "Hit a 30-day pop streak.", step: 1, maxCount: 1, category: "long-term" },
  { id: "globe-trotter", name: "globe trotter", emoji: "🌍", description: "Log pops at 10 different spots (every 10).", step: 10, maxCount: null, category: "long-term" },
  { id: "four-seasons", name: "four seasons", emoji: "🍂", description: "Log a pop in all 4 seasons.", step: 1, maxCount: 1, category: "long-term" },
  { id: "the-relapse", name: "the relapse", emoji: "😅", description: "Log a pop after a 7+ day gap (every 2nd time).", step: 2, maxCount: null, category: "long-term" },
  { id: "dry-spell", name: "dry spell", emoji: "🌵", description: "Your most recent dry spell (2+ full days between pops).", step: 1, maxCount: null, category: "long-term" },
  { id: "the-drought", name: "the drought", emoji: "🏜️", description: "Your longest dry spell ever (2+ full days between pops).", step: 1, maxCount: null, category: "long-term" },
];

export const BADGE_BY_ID = new Map(BADGES.map((b) => [b.id, b]));

// Backfilled timestamps are guesses, so these must never be awarded for backfilled pops.
export const TIME_BASED_BADGE_IDS = new Set([
  "the-streak",
  "night-owl",
  "early-bird",
  "weekend-warrior",
  "bestie-bubbles",
  "super-bestie-bubbles",
  "taste-twins",
  "four-seasons",
  "the-relapse",
  "the-habit",
  "dry-spell",
  "the-drought",
]);

function localDateKey(dateStr: string): string {
  return popDayKey(dateStr);
}

function dayStartMs(dateStr: string): number {
  return popDayDate(dateStr).getTime();
}

function daysBetween(aMs: number, bMs: number): number {
  return Math.round(Math.abs(aMs - bMs) / 86400000);
}

function getSeason(month: number): "spring" | "summer" | "fall" | "winter" {
  if (month >= 2 && month <= 4) return "spring";
  if (month >= 5 && month <= 7) return "summer";
  if (month >= 8 && month <= 10) return "fall";
  return "winter";
}

function calendarWeekKey(dateStr: string): string {
  const d = popDayDate(dateStr);
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  start.setDate(start.getDate() - start.getDay());
  return `${start.getFullYear()}-${start.getMonth() + 1}-${start.getDate()}`;
}

export function maxStreakDays(logs: PopLog[]): number {
  const daySet = new Set(logs.map((l) => localDateKey(l.drank_at)));
  if (daySet.size === 0) return 0;
  const days = [...daySet].sort();
  const toDayNum = (key: string) => {
    const [y, m, d] = key.split("-").map(Number);
    return Math.round(new Date(y, m - 1, d).getTime() / 86400000);
  };
  const nums = days.map(toDayNum).sort((a, b) => a - b);
  let max = 1;
  let cur = 1;
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] === nums[i - 1] + 1) {
      cur++;
      if (cur > max) max = cur;
    } else if (nums[i] !== nums[i - 1]) {
      cur = 1;
    }
  }
  return max;
}

function awardCount(qualifying: number, step: number, maxCount: number | null): number {
  const raw = Math.floor(qualifying / step);
  return maxCount === null ? raw : Math.min(maxCount, raw);
}

export function computeBadgeCounts(
  userId: string,
  userLogs: PopLog[],
  squadLogs: PopLog[],
): Record<string, number> {
  // Backfilled timestamps are guesses, so time-based badges ignore backfilled pops.
  const timeLogs = userLogs.filter((l) => !l.is_backfill);
  const timeSquadLogs = squadLogs.filter((l) => !l.is_backfill);

  const total = userLogs.length;
  const frozenCount = userLogs.filter((l) => l.temp === "frozen").length;
  const warmCount = userLogs.filter((l) => l.temp === "warm").length;
  const chilledCount = userLogs.filter((l) => l.temp === "chilled").length;
  const distinctLocations = new Set(
    userLogs
      .map((l) => (l.location_id ?? l.location?.trim().toLowerCase() ?? ""))
      .filter((v) => v.length > 0),
  );
  const distinctFlavors = new Set(
    userLogs.map((l) => (l.flavor_id ?? l.flavor.trim().toLowerCase())),
  );

  const hasCan = userLogs.some((l) => l.type === "Can");
  const hasFountain = userLogs.some((l) => l.type === "Fountain");
  const hasBottle = userLogs.some((l) => l.type === "Glass Bottle" || l.type === "Plastic Bottle");

  const streakMax = maxStreakDays(timeLogs);

  const nightCount = timeLogs.filter((l) => {
    const h = new Date(l.drank_at).getHours();
    return h >= 22 || h < 4;
  }).length;
  const earlyCount = timeLogs.filter((l) => {
    const h = new Date(l.drank_at).getHours();
    return h >= 4 && h < 10;
  }).length;
  const weekendCount = timeLogs.filter((l) => {
    const d = popDayDate(l.drank_at).getDay();
    return d === 0 || d === 6;
  }).length;

  const avgHit = total > 0 ? userLogs.reduce((s, l) => s + l.hit, 0) / total : 0;

  const otherLogs = squadLogs.filter((l) => l.user_id !== userId);
  const otherTimeLogs = timeSquadLogs.filter((l) => l.user_id !== userId);
  const bestieCount = timeLogs.filter((l) => {
    const t = new Date(l.drank_at).getTime();
    return otherTimeLogs.some((o) => Math.abs(new Date(o.drank_at).getTime() - t) <= 5 * 60 * 1000);
  }).length;
  const superBestieCount = timeLogs.filter((l) => {
    const t = new Date(l.drank_at).getTime();
    return otherTimeLogs.some((o) => Math.abs(new Date(o.drank_at).getTime() - t) <= 60 * 1000);
  }).length;

  const sortedUserLogs = [...timeLogs].sort(
    (a, b) => new Date(a.drank_at).getTime() - new Date(b.drank_at).getTime(),
  );
  const seenFlavor = new Set<string>();
  let tasteTwins = 0;
  for (const l of sortedUserLogs) {
    const flavorKey = (l.flavor_id ?? l.flavor.trim().toLowerCase()).toString().toLowerCase();
    if (seenFlavor.has(flavorKey)) continue;
    seenFlavor.add(flavorKey);
    const week = calendarWeekKey(l.drank_at);
    const mateMatched = otherTimeLogs.some((o) => {
      const oKey = (o.flavor_id ?? o.flavor.trim().toLowerCase()).toString().toLowerCase();
      return oKey === flavorKey && calendarWeekKey(o.drank_at) === week;
    });
    if (mateMatched) tasteTwins++;
  }

  let debateWinner = 0;
  for (const l of userLogs) {
    const flavorKey = (l.flavor_id ?? l.flavor.trim().toLowerCase()).toString().toLowerCase();
    const mateRatings = otherLogs
      .filter((o) => (o.flavor_id ?? o.flavor.trim().toLowerCase()).toString().toLowerCase() === flavorKey)
      .map((o) => o.hit);
    if (mateRatings.length === 0) continue;
    const mateAvg = mateRatings.reduce((s, v) => s + v, 0) / mateRatings.length;
    if (l.hit > mateAvg) debateWinner++;
  }

  const sortedByDay = [...timeLogs].sort(
    (a, b) => new Date(a.drank_at).getTime() - new Date(b.drank_at).getTime(),
  );
  let relapseCount = 0;
  let mostRecentDrySpell = 0;
  let longestDrySpell = 0;
  for (let i = 1; i < sortedByDay.length; i++) {
    const prev = dayStartMs(sortedByDay[i - 1].drank_at);
    const cur = dayStartMs(sortedByDay[i].drank_at);
    const gap = daysBetween(prev, cur);
    if (gap >= 7) relapseCount++;
    if (gap >= 2) {
      mostRecentDrySpell = gap;
      if (gap > longestDrySpell) longestDrySpell = gap;
    }
  }

  const seasons = new Set(timeLogs.map((l) => getSeason(popDayDate(l.drank_at).getMonth())));
  const hasAllSeasons = (["spring", "summer", "fall", "winter"] as const).every((s) => seasons.has(s));

  const spotCounts = new Map<string, number>();
  for (const l of userLogs) {
    const k = (l.location_id ?? l.location?.trim().toLowerCase() ?? "").toString();
    if (!k) continue;
    spotCounts.set(k, (spotCounts.get(k) ?? 0) + 1);
  }
  const maxSpotCount = Math.max(0, ...spotCounts.values());

  const targets: Record<string, number> = {
    "first-fizz": total >= 1 ? 1 : 0,
    "the-trifecta": hasCan && hasFountain && hasBottle ? 1 : 0,
    "paparazzi-debut": userLogs.some((l) => !!l.image_url) ? 1 : 0,
    "brain-freeze": frozenCount >= 1 ? 1 : 0,
    "room-temp-rebel": warmCount >= 1 ? 1 : 0,
    "the-flat-tire": awardCount(userLogs.filter((l) => l.crispy === 1).length, 5, null),
    "basically-water": awardCount(userLogs.filter((l) => l.syrup === 1).length, 5, null),
    "sugar-rush": awardCount(userLogs.filter((l) => l.syrup === 10).length, 5, null),
    "double-digits": awardCount(total, 10, null),
    "perfect-chill": awardCount(chilledCount, 15, null),
    "the-streak": awardCount(streakMax, 3, null),
    "night-owl": awardCount(nightCount, 5, null),
    "early-bird": awardCount(earlyCount, 5, null),
    "explorer": awardCount(distinctLocations.size, 5, null),
    "connoisseur": total >= 10 && avgHit >= 8 ? 1 : 0,
    "weekend-warrior": awardCount(weekendCount, 4, null),
    "bestie-bubbles": awardCount(bestieCount, 5, null),
    "super-bestie-bubbles": awardCount(superBestieCount, 1, null),
    "perfect-pop": awardCount(userLogs.filter((l) => l.crispy === 10 && l.syrup === 10 && l.hit === 10).length, 3, null),
    "loyal-customer": maxSpotCount >= 10 ? 1 : 0,
    "taste-twins": awardCount(tasteTwins, 3, null),
    "debate-winner": awardCount(debateWinner, 5, null),
    "the-vault": awardCount(distinctFlavors.size, 10, null),
    "century-club": awardCount(total, 100, null),
    "the-habit": streakMax >= 30 ? 1 : 0,
    "globe-trotter": awardCount(distinctLocations.size, 10, null),
    "four-seasons": hasAllSeasons ? 1 : 0,
    "the-relapse": awardCount(relapseCount, 2, null),
    "dry-spell": mostRecentDrySpell >= 2 ? mostRecentDrySpell : 0,
    "the-drought": longestDrySpell >= 2 ? longestDrySpell : 0,
  };

  return targets;
}

export function diffBadgeAwards(
  targets: Record<string, number>,
  existing: Record<string, number>,
): { id: string; count: number; previous: number }[] {
  const unlocked: { id: string; count: number; previous: number }[] = [];
  for (const def of BADGES) {
    const prev = existing[def.id] ?? 0;
    const next = targets[def.id] ?? 0;
    if (next > prev) unlocked.push({ id: def.id, count: next, previous: prev });
  }
  return unlocked;
}

export function getBadgeDef(id: string): BadgeDef | undefined {
  return BADGE_BY_ID.get(id);
}
