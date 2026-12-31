"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { computeStats } from "@/lib/stats";
import { BADGES, computeBadgeCounts } from "@/lib/badges";
import { formatDay, formatTime, isHomeLocation, popDayDate, popDayKey, popDisplayName } from "@/lib/utils";
import { getFlavorColor } from "@/lib/flavor-colors";
import { PopTypeSticker } from "@/components/collection/pop-type-sticker";
import { MonthlyWrapModal, isCompletedMonth } from "@/components/monthly-wrap";
import { Avatar } from "@/components/avatar";
import type { PopLog, Profile, UserBadgeAward } from "@/lib/types";
import { popTempEmoji } from "@/lib/types";

type Tab = "highlights" | "ratings" | "calendar";

function StatCard({
  emoji,
  label,
  value,
  sub,
}: {
  emoji: string;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-2xl border border-card-border bg-background p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-muted">
        {emoji} {label}
      </p>
      <p className="mt-2 text-xl font-extrabold text-foreground">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

function badgeCounterLabel(badgeId: string, count: number): string {
  if (badgeId === "double-digits") return String(count * 10);
  if (badgeId === "century-club") return String(count * 100);
  if (badgeId === "dry-spell" || badgeId === "the-drought") return String(count);
  return `x${count}`;
}

function badgeProgressText(badgeId: string, count: number): string {
  if (badgeId === "double-digits") return `${count * 10} pops`;
  if (badgeId === "century-club") return `${count * 100} pops`;
  if (badgeId === "dry-spell" || badgeId === "the-drought") return `${count} day${count === 1 ? "" : "s"}`;
  return `Earned ${count} time${count === 1 ? "" : "s"}`;
}

function formatBadgeDate(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const time = d
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase()
    .replace(" ", "");
  return `${date} at ${time}`;
}

function BadgeRow({
  awards,
}: {
  awards: Record<string, { count: number; earnedAt: string | null }>;
}) {
  const [selected, setSelected] = useState<string | null>(null);

  const selectedDef = selected ? BADGES.find((b) => b.id === selected) ?? null : null;
  const selectedInfo = selected ? awards[selected] : null;
  const selectedCount = selectedInfo?.count ?? 0;
  const selectedEarnedAt = selectedInfo?.earnedAt ?? null;

  const sortedBadges = [...BADGES].sort((a, b) => {
    const aInfo = awards[a.id];
    const bInfo = awards[b.id];
    const aEarned = (aInfo?.count ?? 0) > 0;
    const bEarned = (bInfo?.count ?? 0) > 0;
    if (aEarned !== bEarned) return aEarned ? -1 : 1;
    if (aEarned && bEarned) {
      const aTime = aInfo?.earnedAt ? new Date(aInfo.earnedAt).getTime() : 0;
      const bTime = bInfo?.earnedAt ? new Date(bInfo.earnedAt).getTime() : 0;
      if (aTime !== bTime) return bTime - aTime; // most recent first
    }
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wide text-muted">badges</p>
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-2 pb-2 pt-2">
        {sortedBadges.map((badge) => {
          const info = awards[badge.id];
          const rawCount = info?.count ?? 0;
          const count = badge.maxCount === null ? rawCount : Math.min(badge.maxCount, rawCount);
          const earned = count > 0;
          const isSuperBestie = badge.id === "super-bestie-bubbles";
          return (
            <button
              key={badge.id}
              type="button"
              onClick={() => setSelected((cur) => (cur === badge.id ? null : badge.id))}
              className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border text-2xl transition ${
                earned
                  ? isSuperBestie
                    ? "border-[#D9C2A3] bg-[#FFF8F2] shadow-[0_0_10px_rgba(217,194,163,0.45)]"
                    : "border-pink/40 bg-pink-soft/70 shadow-sm"
                  : "border-card-border bg-gray-100/80 grayscale opacity-60"
              } ${selected === badge.id ? "ring-2 ring-pink/50" : ""}`}
              aria-label={`${badge.name} badge`}
              title={badge.name}
            >
              <span aria-hidden="true">{badge.emoji}</span>
              {badge.maxCount !== 1 && (count >= 2 || ((isSuperBestie || badge.id === "perfect-chill") && count >= 1)) && (
                <span className={`absolute -right-1 -top-1 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-white shadow ${isSuperBestie ? "bg-[#D9C2A3] text-[#5C4A3A]" : "bg-pink"}`}>
                  {badgeCounterLabel(badge.id, count)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {selectedDef && (
        <div className="mt-2 rounded-2xl border border-card-border bg-pink-soft/40 px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-extrabold text-foreground">
                <span className="mr-1">{selectedDef.emoji}</span>
                {selectedDef.name}
                {selectedCount > 0 && selectedDef.maxCount !== 1 && (
                  <span className="ml-2 text-xs font-bold text-pink-dark">
                    {badgeProgressText(selectedDef.id, selectedCount)}
                  </span>
                )}
                {selectedCount > 0 && selectedDef.maxCount === 1 && (
                  <span className="ml-2 text-xs font-bold text-mint-dark">earned!</span>
                )}
              </p>
              {selectedCount > 0 ? (
                <div className="mt-1">
                  <p className="text-xs font-semibold text-pink-dark">
                    {selectedEarnedAt ? `Unlocked: ${formatBadgeDate(selectedEarnedAt)}` : "Unlocked!"}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{selectedDef.description}</p>
                </div>
              ) : (
                <p className="mt-1 text-xs text-muted">how to unlock: {selectedDef.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="shrink-0 rounded-full px-2 py-1 text-xs font-bold text-muted hover:bg-white/70"
              aria-label="close"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

type SmartInsight = { id: string; text: string; score: number };

function buildSmartInsights(logs: PopLog[]): SmartInsight[] {
  const insights: SmartInsight[] = [];
  if (logs.length === 0) return insights;

  const avg = (nums: number[]) => nums.reduce((s, n) => s + n, 0) / nums.length;

  // A: Vessel verdict (type vs hit)
  const typeGroups: Record<string, number[]> = { can: [], fountain: [], bottle: [] };
  for (const l of logs) {
    if (l.type === "Can") typeGroups.can.push(l.hit);
    else if (l.type === "Fountain") typeGroups.fountain.push(l.hit);
    else if (l.type === "Glass Bottle" || l.type === "Plastic Bottle") typeGroups.bottle.push(l.hit);
  }
  const typeLabel: Record<string, string> = { can: "can pops", fountain: "fountain pops", bottle: "bottled pops" };
  const typeStats = Object.entries(typeGroups)
    .filter(([, vals]) => vals.length >= 2)
    .map(([key, vals]) => ({ label: typeLabel[key], avgHit: avg(vals), count: vals.length }))
    .sort((a, b) => b.avgHit - a.avgHit);
  if (typeStats.length >= 2) {
    const [best, second] = typeStats;
    const margin = best.avgHit - second.avgHit;
    if (margin >= 0.5) {
      insights.push({
        id: "vessel",
        text: `${best.label} hit harder for you! (avg ${best.avgHit.toFixed(1)} hit)`,
        score: 2 + margin,
      });
    }
  }

  // B: Golden hour (time of day vs hit)
  const timeGroups: Record<string, number[]> = { morning: [], afternoon: [], night: [] };
  for (const l of logs) {
    const h = new Date(l.drank_at).getHours();
    if (h < 10) timeGroups.morning.push(l.hit);
    else if (h < 17) timeGroups.afternoon.push(l.hit);
    else timeGroups.night.push(l.hit);
  }
  const timeStats = Object.entries(timeGroups)
    .filter(([, vals]) => vals.length >= 2)
    .map(([label, vals]) => ({ label, avgHit: avg(vals), count: vals.length }))
    .sort((a, b) => b.avgHit - a.avgHit);
  if (timeStats.length >= 2) {
    const [best, second] = timeStats;
    const margin = best.avgHit - second.avgHit;
    if (margin >= 0.5) {
      insights.push({
        id: "golden-hour",
        text: `your pops taste best in the ${best.label}. (avg ${best.avgHit.toFixed(1)} hit)`,
        score: 1.8 + margin,
      });
    }
  }

  // C: Happy place (location vs hit)
  const byLocation = new Map<string, { name: string; hits: number[] }>();
  for (const l of logs) {
    const name = l.location?.trim();
    if (!name) continue;
    const key = (l.location_id ?? name.toLowerCase()).toString().toLowerCase();
    const prev = byLocation.get(key);
    if (prev) prev.hits.push(l.hit);
    else byLocation.set(key, { name, hits: [l.hit] });
  }
  const locStats = [...byLocation.values()]
    .filter((v) => v.hits.length >= 2)
    .map((v) => ({ name: v.name, avgHit: avg(v.hits), count: v.hits.length }))
    .sort((a, b) => b.avgHit - a.avgHit || b.count - a.count);
  if (locStats.length > 0) {
    const best = locStats[0];
    insights.push({
      id: "happy-place",
      text: `${best.name.toLowerCase()} is your lucky spot! (avg ${best.avgHit.toFixed(1)} hit)`,
      score: 1.5 + (best.avgHit - 7) * 0.2 + Math.min(best.count, 5) * 0.05,
    });
  }

  // D: Crispy vs Syrup
  if (logs.length >= 3) {
    const avgCrispy = avg(logs.map((l) => l.crispy));
    const avgSyrup = avg(logs.map((l) => l.syrup));
    const diff = avgCrispy - avgSyrup;
    if (Math.abs(diff) < 0.5) {
      insights.push({
        id: "balance",
        text: "you like a perfect balance! ⚖️",
        score: 1.2 + (0.5 - Math.abs(diff)),
      });
    } else if (diff > 0) {
      insights.push({
        id: "crispy",
        text: "you're all about that crispy crunch! ✨",
        score: 1.2 + Math.min(diff, 3) * 0.2,
      });
    } else {
      insights.push({
        id: "syrup",
        text: "you've got a sweet tooth! 🍭",
        score: 1.2 + Math.min(Math.abs(diff), 3) * 0.2,
      });
    }
  }

  return insights.sort((a, b) => b.score - a.score).slice(0, 2);
}

function PersonHighlights({
  profile,
  logs,
  isMe,
  allLogs,
  badges,
}: {
  profile: Profile;
  logs: PopLog[];
  isMe: boolean;
  allLogs: PopLog[];
  badges: UserBadgeAward[];
}) {
  const stats = computeStats(logs);

  const computed = computeBadgeCounts(profile.id, logs, allLogs);
  const stored: Record<string, { count: number; earnedAt: string }> = {};
  for (const b of badges) {
    if (b.user_id === profile.id) {
      stored[b.badge_id] = { count: b.count, earnedAt: b.updated_at || b.first_earned_at };
    }
  }
  const awardMap: Record<string, { count: number; earnedAt: string | null }> = {};
  for (const def of BADGES) {
    const c = computed[def.id] ?? 0;
    const s = stored[def.id];
    // Use computed as source of truth (rules may change); keep stored date if present.
    awardMap[def.id] = { count: c, earnedAt: s?.earnedAt ?? null };
  }

  const insights = buildSmartInsights(logs).map((i) => i.text);

  return (
    <section className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="rounded-full border-2 border-white shadow-sm">
          <Avatar config={profile.avatar_config} size={44} />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-foreground">
            {profile.display_name}
            {isMe && <span className="ml-2 text-sm font-semibold text-muted">(you)</span>}
          </h2>
          <p className="text-xs text-muted">
            {stats.totalPops} pop{stats.totalPops === 1 ? "" : "s"} logged total
          </p>
        </div>
      </div>

      <BadgeRow awards={awardMap} />

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          emoji="🔥"
          label="streak"
          value={stats.streak > 0 ? `${stats.streak} day${stats.streak === 1 ? "" : "s"}` : "no streak yet"}
          sub="days in a row with a pop"
        />
        <StatCard
          emoji="💖"
          label="favorite pop"
          value={stats.favoritePop ?? "—"}
          sub={stats.favoritePop ? "your #1 pick" : "log some pops first"}
        />
        <StatCard
          emoji="📅"
          label="top days"
          value={stats.topDays.length > 0 ? stats.topDays[0].label : "—"}
          sub={
            stats.topDays.length > 0
              ? stats.topDays.map((d) => `${d.label.slice(0, 3)} (${d.count})`).join(" · ")
              : "no data yet"
          }
        />
        <StatCard
          emoji="⏰"
          label="top time"
          value={stats.topTimes.length > 0 ? stats.topTimes[0].label : "—"}
          sub={
            stats.topTimes.length > 0
              ? stats.topTimes.map((t) => `${t.label} (${t.count})`).join(" · ")
              : "based on log time for now"
          }
        />
        {stats.bestSpot && (
          <StatCard
            emoji="⛲"
            label="best spot"
            value={stats.bestSpot.name}
            sub={`avg hit ${stats.bestSpot.avgHit.toFixed(1)} · ${stats.bestSpot.count} pop${stats.bestSpot.count === 1 ? "" : "s"}`}
          />
        )}
      </div>

      <div className="mt-5 rounded-2xl border border-card-border bg-pink-soft/30 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-muted">💡 smart insights</p>
        {insights.length > 0 ? (
          <div className="mt-3 flex flex-col gap-2">
            {insights.map((text, i) => (
              <p key={i} className="text-sm text-foreground">
                <span className="mr-2 text-pink">•</span>
                {text}
              </p>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">log a few more pops to unlock your insights! 🥤</p>
        )}
      </div>
    </section>
  );
}

function MiniStatCard({
  label,
  value,
  icon,
  meter,
}: {
  label: string;
  value: string;
  icon?: string;
  meter?: number; // 0-10
}) {
  return (
    <div className="rounded-2xl border border-card-border bg-pink-soft/40 p-3 text-center sm:p-4">
      {icon && <p className="text-lg leading-none">{icon}</p>}
      <p className={`whitespace-nowrap text-xs font-bold lowercase tracking-tight text-muted ${icon ? "mt-2" : ""}`}>
        {label}
      </p>
      <p className="mt-1 text-2xl font-extrabold text-foreground">{value}</p>
      {typeof meter === "number" && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
          <div
            className="h-full rounded-full bg-pink"
            style={{ width: `${Math.max(0, Math.min(10, meter)) * 10}%` }}
          />
        </div>
      )}
    </div>
  );
}

type TrendPoint = { label: string; value: number };

function FizzTrendChart({
  points,
  squadPoints,
}: {
  points: TrendPoint[];
  squadPoints?: TrendPoint[];
}) {
  const width = 320;
  const height = 160;
  const padLeft = 28;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 20;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const xFor = (i: number) => padLeft + (points.length === 1 ? innerW / 2 : (i * innerW) / (points.length - 1));
  const yFor = (v: number) => padTop + ((10 - v) / 9) * innerH;

  const lineD = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(p.value).toFixed(1)}`)
    .join(" ");

  const squadMap = new Map((squadPoints ?? []).map((p) => [p.label, p.value]));
  const squadLine = squadPoints && squadPoints.length > 1
    ? points
        .map((p, i) => {
          const v = squadMap.get(p.label);
          if (typeof v !== "number") return null;
          return { x: xFor(i), y: yFor(v) };
        })
        .filter((p): p is { x: number; y: number } => p !== null)
    : [];

  const squadD = squadLine
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="hit score trend over last 30 days">
        {[2, 4, 6, 8, 10].map((tick) => (
          <g key={tick}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={yFor(tick)}
              y2={yFor(tick)}
              stroke="#f7d6e3"
              strokeDasharray="4 4"
            />
            <text
              x={padLeft - 6}
              y={yFor(tick) + 3}
              textAnchor="end"
              fontSize="8"
              fill="#b89aa8"
            >
              {tick}
            </text>
          </g>
        ))}
        {squadD && (
          <path d={squadD} fill="none" stroke="#6ee7b7" strokeWidth="2.5" strokeDasharray="5 4" strokeLinecap="round" />
        )}
        <path d={lineD} fill="none" stroke="#f9a8d4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={`${p.label}-${i}`}>
            <circle cx={xFor(i)} cy={yFor(p.value)} r="4.5" fill="#fff7fa" stroke="#f9a8d4" strokeWidth="2" />
          </g>
        ))}
        {squadLine.map((p, i) => (
          <circle key={`s-${i}`} cx={p.x} cy={p.y} r="3.5" fill="#ecfdf5" stroke="#6ee7b7" strokeWidth="1.5" />
        ))}
      </svg>
      <div className="mt-2 flex items-center gap-4 text-[11px] font-semibold lowercase text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#f9a8d4]" />you</span>
        {squadPoints && squadPoints.length > 1 && (
          <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-3 rounded bg-[#6ee7b7]" />squad</span>
        )}
      </div>
    </div>
  );
}

function flavorKey(flavor: string) {
  return flavor.trim().toLowerCase();
}

function PersonRatings({
  profile,
  isMe,
  hasSquad,
  logs,
  allLogs,
}: {
  profile: Profile;
  isMe: boolean;
  hasSquad: boolean;
  logs: PopLog[];
  allLogs: PopLog[];
}) {
  const rated = logs.filter((l) => l.crispy != null && l.syrup != null && l.hit != null);
  const avg = (arr: number[]) => (arr.length ? arr.reduce((s, n) => s + n, 0) / arr.length : 0);
  const youAvg = {
    crispy: avg(rated.map((l) => l.crispy)),
    syrup: avg(rated.map((l) => l.syrup)),
    hit: avg(rated.map((l) => l.hit)),
  };

  const trendMap = new Map<string, { label: string; total: number; count: number; t: number }>();
  for (const l of [...rated].sort((a, b) => new Date(a.drank_at).getTime() - new Date(b.drank_at).getTime())) {
    const d = popDayDate(l.drank_at);
    const key = popDayKey(l.drank_at);
    const label = d.toLocaleDateString(undefined, { month: "short", day: "numeric" }).toLowerCase();
    const prev = trendMap.get(key);
    if (prev) { prev.total += l.hit; prev.count += 1; }
    else trendMap.set(key, { label, total: l.hit, count: 1, t: d.getTime() });
  }
  const trend: TrendPoint[] = Array.from(trendMap.values())
    .sort((a, b) => a.t - b.t)
    .slice(-12)
    .map((p) => ({ label: p.label, value: +(p.total / p.count).toFixed(1) }));

  const squadTrendMap = new Map<string, { label: string; total: number; count: number; t: number }>();
  for (const l of allLogs
    .filter((x) => x.crispy != null && x.syrup != null && x.hit != null)
    .sort((a, b) => new Date(a.drank_at).getTime() - new Date(b.drank_at).getTime())) {
    const d = popDayDate(l.drank_at);
    const key = popDayKey(l.drank_at);
    const label = d.toLocaleDateString(undefined, { month: "short", day: "numeric" }).toLowerCase();
    const prev = squadTrendMap.get(key);
    if (prev) { prev.total += l.hit; prev.count += 1; }
    else squadTrendMap.set(key, { label, total: l.hit, count: 1, t: d.getTime() });
  }
  const squadTrend: TrendPoint[] = Array.from(squadTrendMap.values())
    .sort((a, b) => a.t - b.t)
    .slice(-12)
    .map((p) => ({ label: p.label, value: +(p.total / p.count).toFixed(1) }));

  const byFlavor = new Map<string, { name: string; total: number; count: number }>();
  for (const l of rated) {
    const name = (l.flavor || "").trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const prev = byFlavor.get(key);
    if (prev) { prev.total += l.hit; prev.count += 1; }
    else byFlavor.set(key, { name, total: l.hit, count: 1 });
  }
  const flavorScores = Array.from(byFlavor.values()).map((f) => ({ name: f.name.toLowerCase(), score: +(f.total / f.count).toFixed(1), count: f.count }));
  const topFlavors = [...flavorScores].sort((a, b) => b.score - a.score || b.count - a.count).slice(0, 3);
  const flops = [...flavorScores].sort((a, b) => a.score - b.score || b.count - a.count).slice(0, 3).filter((f) => f.score < 7);

  const byType = new Map<string, { total: number; count: number }>();
  for (const l of rated) {
    const t = l.type || "Can";
    const prev = byType.get(t);
    if (prev) { prev.total += l.crispy; prev.count += 1; }
    else byType.set(t, { total: l.crispy, count: 1 });
  }
  const typeMeta: Record<string, { emoji: string; label: string }> = {
    Can: { emoji: "🥫", label: "cans" },
    "Glass Bottle": { emoji: "🍾", label: "glass bottles" },
    "Plastic Bottle": { emoji: "🧴", label: "plastic bottles" },
    Fountain: { emoji: "⛲", label: "fountain" },
  };
  const typeWinner = Array.from(byType.entries())
    .map(([type, v]) => ({ type, score: v.total / v.count, count: v.count }))
    .sort((a, b) => b.score - a.score || b.count - a.count)[0];

  const squadRated = allLogs.filter((l) => l.crispy != null && l.syrup != null && l.hit != null);
  const squadAvg = {
    crispy: avg(squadRated.map((l) => l.crispy)),
    syrup: avg(squadRated.map((l) => l.syrup)),
    hit: avg(squadRated.map((l) => l.hit)),
  };

  const verdict =
    youAvg.hit - squadAvg.hit >= 0.3
      ? "you're carrying the squad 💪"
      : squadAvg.hit - youAvg.hit >= 0.3
        ? "the squad's got the better taste 👀"
        : "dead even, twins 🥤";

  return (
    <section className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="rounded-full border-2 border-white shadow-sm">
          <Avatar config={profile.avatar_config} size={44} />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-foreground">
            {profile.display_name}
            {isMe && <span className="ml-2 text-sm font-semibold text-muted">(you)</span>}
          </h2>
          <p className="text-xs text-muted">rating vibes</p>
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">your vibe</p>
        {rated.length === 0 ? (
          <div className="rounded-2xl border border-card-border bg-background p-4 text-sm text-muted">no ratings yet — log a pop to see your vibe 🥤</div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            <MiniStatCard label="avg crispy" value={youAvg.crispy.toFixed(1)} icon="✨" meter={youAvg.crispy} />
            <MiniStatCard label="avg syrup" value={youAvg.syrup.toFixed(1)} icon="🍭" meter={youAvg.syrup} />
            <MiniStatCard label="avg hit" value={youAvg.hit.toFixed(1)} icon="💥" meter={youAvg.hit} />
          </div>
        )}
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">the fizz trend</p>
        <div className="rounded-2xl border border-card-border bg-background p-4">
          {trend.length < 2 ? (
            <p className="py-6 text-center text-sm text-muted">log a few more pops to see your trend 🥤</p>
          ) : (
            <FizzTrendChart points={trend} squadPoints={hasSquad && squadTrend.length > 1 ? squadTrend : undefined} />
          )}
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">your flavor</p>
        <div className="rounded-2xl border border-card-border bg-background p-4">
          {topFlavors.length === 0 ? (
            <p className="text-sm text-muted">no flavors yet — log a pop first 🥤</p>
          ) : (
            <ul className="space-y-2">
              {topFlavors.map((f, i) => (
                <li key={`${flavorKey(f.name)}-${i}`} className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-foreground">
                    <span className="mr-2 text-muted">#{i + 1}</span>
                    {f.name}
                  </span>
                  <span className="font-bold text-pink-dark">{f.score.toFixed(1)} 💥</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 border-t border-card-border pt-3">
            <Link href={isMe ? "/collection" : `/collection?user=${profile.id}`} className="text-sm font-semibold text-pink-dark hover:underline">
              {isMe ? "see full collection →" : "see their collection →"}
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">the flops</p>
        <div className="rounded-2xl border border-card-border bg-background p-4">
          {flops.length === 0 ? (
            <p className="text-sm text-muted">no flops yet. keep sipping 🫧</p>
          ) : (
            <ul className="space-y-2">
              {flops.map((f, i) => (
                <li key={`${flavorKey(f.name)}-${i}`} className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-foreground">
                    <span className="mr-2 text-muted">#{i + 1}</span>
                    {f.name}
                  </span>
                  <span className="font-bold text-muted">{f.score.toFixed(1)} 💥</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">your type</p>
        <div className="rounded-2xl border border-card-border bg-pink-soft/40 p-4">
          {typeWinner ? (
            <>
              <div className="flex items-center gap-2">
                <PopTypeSticker
                  type={typeWinner.type}
                  color="#F07FA5"
                  className="h-8 w-auto shrink-0"
                  title={typeMeta[typeWinner.type]?.label ?? typeWinner.type.toLowerCase()}
                />
                <p className="text-base font-extrabold text-foreground">
                  {(typeMeta[typeWinner.type]?.label ?? typeWinner.type.toLowerCase())} win for crispiness!
                </p>
              </div>
              <p className="mt-1 text-sm text-muted">avg {typeWinner.score.toFixed(1)}/10 crispy</p>
            </>
          ) : (
            <p className="text-sm text-muted">log a pop to see your type 🥤</p>
          )}
        </div>
      </div>

      {isMe && (
        <div className="mt-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">squad check</p>
          {hasSquad && rated.length > 0 && squadRated.length > 0 ? (
            <div className="rounded-2xl border border-card-border bg-background p-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-pink-soft/40 p-3">
                  <p className="text-xs font-bold lowercase text-muted">you</p>
                  <p className="mt-1 text-2xl font-extrabold text-foreground">{youAvg.hit.toFixed(1)}</p>
                  <p className="text-[11px] text-muted">avg hit</p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                    <div className="h-full rounded-full bg-pink" style={{ width: `${youAvg.hit * 10}%` }} />
                  </div>
                  <p className="mt-2 text-[11px] text-muted">crispy {youAvg.crispy.toFixed(1)} · syrup {youAvg.syrup.toFixed(1)}</p>
                </div>
                <div className="rounded-2xl bg-[#ecfdf5] p-3">
                  <p className="text-xs font-bold lowercase text-muted">squad</p>
                  <p className="mt-1 text-2xl font-extrabold text-foreground">{squadAvg.hit.toFixed(1)}</p>
                  <p className="text-[11px] text-muted">avg hit</p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                    <div className="h-full rounded-full bg-[#6ee7b7]" style={{ width: `${squadAvg.hit * 10}%` }} />
                  </div>
                  <p className="mt-2 text-[11px] text-muted">crispy {squadAvg.crispy.toFixed(1)} · syrup {squadAvg.syrup.toFixed(1)}</p>
                </div>
              </div>
              <p className="mt-3 text-sm font-semibold lowercase text-foreground">{verdict}</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-card-border bg-background p-4">
              <p className="text-sm font-semibold lowercase text-foreground">no squad yet — invite a friend to see how you compare!</p>
              <Link href="/squad" className="mt-3 inline-flex rounded-full bg-pink-soft px-4 py-2 text-sm font-bold text-pink-dark hover:bg-pink/20">
                go to squad →
              </Link>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function monthLabel(year: number, month: number) {
  return new Date(year, month, 1).toLocaleString("en-US", { month: "long", year: "numeric" }).toLowerCase();
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function firstWeekday(year: number, month: number) {
  return new Date(year, month, 1).getDay(); // 0=Sun
}


function dayColor(count: number) {
  if (count >= 3) return "bg-red-300 text-red-700";
  if (count === 2) return "bg-yellow-200 text-yellow-700";
  return "bg-green-200 text-green-700";
}

function PersonCalendar({
  profile,
  isMe,
  year,
  month,
  logs,
}: {
  profile: Profile;
  isMe: boolean;
  year: number;
  month: number;
  logs: PopLog[];
}) {
  const [wrapOpen, setWrapOpen] = useState(false);
  const [now] = useState(() => new Date());
  const [openMonths, setOpenMonths] = useState<Record<string, boolean>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lightboxAlt, setLightboxAlt] = useState<string>("");

  const totalDays = daysInMonth(year, month);
  const start = firstWeekday(year, month);
  const todayPop = popDayDate(now);
  const isCurrentMonth = todayPop.getFullYear() === year && todayPop.getMonth() === month;

  const countsByDay = new Map<number, number>();
  for (const log of logs) {
    const d = popDayDate(log.drank_at);
    if (d.getFullYear() === year && d.getMonth() === month) {
      const day = d.getDate();
      countsByDay.set(day, (countsByDay.get(day) ?? 0) + 1);
    }
  }

  const cells: Array<{ day: number | null; count: number; future: boolean }> = [];
  for (let i = 0; i < start; i++) cells.push({ day: null, count: 0, future: false });
  for (let day = 1; day <= totalDays; day++) {
    const future = isCurrentMonth && day > todayPop.getDate();
    const count = future ? 0 : (countsByDay.get(day) ?? 0);
    cells.push({ day, count, future });
  }
  while (cells.length % 7 !== 0) cells.push({ day: null, count: 0, future: false });

  const monthTotal = Array.from(countsByDay.values()).reduce((sum, n) => sum + n, 0);
  const startOfWeek = new Date(todayPop);
  startOfWeek.setDate(todayPop.getDate() - todayPop.getDay());
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);
  const weekTotal = logs.filter((log) => {
    const t = popDayDate(log.drank_at).getTime();
    return t >= startOfWeek.getTime() && t < endOfWeek.getTime();
  }).length;

  const groups = (() => {
    const map = new Map<string, { key: string; year: number; month: number; items: PopLog[] }>();
    for (const log of logs) {
      const d = popDayDate(log.drank_at);
      const y = d.getFullYear();
      const m = d.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, "0")}`;
      const g = map.get(key);
      if (g) g.items.push(log);
      else map.set(key, { key, year: y, month: m, items: [log] });
    }
    return Array.from(map.values()).sort((a, b) => (a.key < b.key ? 1 : -1));
  })();

  function isOpen(key: string, index: number) {
    if (key in openMonths) return openMonths[key];
    return index === 0;
  }

  return (
    <section className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="rounded-full border-2 border-white shadow-sm">
          <Avatar config={profile.avatar_config} size={44} />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-foreground">
            {profile.display_name}
            {isMe && <span className="ml-2 text-sm font-semibold text-muted">(you)</span>}
          </h2>
          <p className="text-xs text-muted">calendar</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-card-border bg-pink-soft/40 p-4">
          <p className="text-xs font-bold lowercase tracking-wide text-muted">this week</p>
          <p className="mt-2 text-2xl font-extrabold text-foreground">{weekTotal}</p>
          <p className="mt-1 text-xs text-muted">pops</p>
        </div>
        <div className="rounded-2xl border border-card-border bg-pink-soft/40 p-4">
          <p className="text-xs font-bold lowercase tracking-wide text-muted">this month</p>
          <p className="mt-2 text-2xl font-extrabold text-foreground">{monthTotal}</p>
          <p className="mt-1 text-xs text-muted">pops</p>
        </div>
      </div>

      <div className="mt-5">
        <div className="grid grid-cols-7 gap-1.5">
          {["s", "m", "t", "w", "t", "f", "s"].map((d, i) => (
            <div key={`${d}-${i}`} className="flex h-6 items-center justify-center text-[11px] font-bold lowercase text-gray-400">
              {d}
            </div>
          ))}
          {cells.map((cell, i) => {
            if (cell.day === null) {
              return <div key={`blank-${i}`} className="h-8 w-8 rounded-md" aria-hidden="true" />;
            }
            const bg = cell.future ? "bg-gray-100 text-gray-400" : dayColor(cell.count);
            return (
              <div
                key={`${year}-${month}-${cell.day}`}
                className={`flex h-8 w-8 items-center justify-center rounded-md text-[11px] font-bold ${bg}`}
                title={`${cell.count} pop${cell.count === 1 ? "" : "s"}`}
              >
                {!cell.future && cell.count > 0 ? cell.count : ""}
              </div>
            );
          })}
        </div>

        {isCompletedMonth(year, month, now) && (
          <div className="mt-4 border-t border-card-border pt-3">
            <button
              type="button"
              onClick={() => setWrapOpen(true)}
              className="text-sm font-semibold lowercase text-pink-dark hover:underline"
            >
              view your fizzy behavior →
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 border-t border-card-border pt-4">
        <p className="text-sm font-extrabold lowercase text-foreground">pop history</p>
        <p className="mt-1 text-xs text-muted">by month</p>

        {groups.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-card-border bg-background px-4 py-6 text-center">
            <p className="text-sm font-bold text-foreground">no pop history yet 🥤</p>
            <p className="mt-1 text-xs text-muted">logged pops will show up here by month.</p>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {groups.map((group, index) => {
              const open = isOpen(group.key, index);
              return (
                <div key={group.key} className="rounded-2xl border border-card-border bg-background">
                  <button
                    type="button"
                    onClick={() => setOpenMonths((prev) => ({ ...prev, [group.key]: !open }))}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                  >
                    <div>
                      <p className="text-sm font-extrabold lowercase text-foreground">
                        {monthLabel(group.year, group.month)}
                      </p>
                      <p className="text-[11px] text-muted">{group.items.length} pop{group.items.length === 1 ? "" : "s"}</p>
                    </div>
                    <span className="text-sm font-bold text-muted">{open ? "−" : "+"}</span>
                  </button>

                  {open && (
                    <div className="border-t border-card-border px-3 py-2">
                      {group.items.map((pop) => {
                        const place = pop.location && !isHomeLocation(pop.location) ? pop.location.toLowerCase() : null;
                        const expanded = expandedId === pop.id;
                        const flavorLabel = popDisplayName(pop.flavor, pop.edition);
                        return (
                          <div
                            key={pop.id}
                            className="border-b border-card-border/60 py-2 last:border-b-0"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center">
                                {pop.image_url ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLightboxUrl(pop.image_url!);
                                      setLightboxAlt(`${flavorLabel} pop`);
                                    }}
                                    className="h-10 w-10 overflow-hidden rounded-full border-2 border-pink-soft bg-pink-soft"
                                    aria-label={`open ${flavorLabel} photo`}
                                    title="tap to view photo"
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={pop.image_url} alt={`${flavorLabel} pop`} className="h-full w-full object-cover" />
                                  </button>
                                ) : (
                                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-pink-soft/40">
                                    <PopTypeSticker type={pop.type} color={getFlavorColor(pop.flavor)} className="h-8 w-auto" title={flavorLabel} />
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => setExpandedId(expanded ? null : pop.id)}
                                className="min-w-0 flex-1 text-left"
                                aria-expanded={expanded}
                                aria-label={`show details for ${flavorLabel}`}
                              >
                                <div className="flex items-baseline justify-between gap-2">
                                  <p className="truncate text-sm font-bold text-foreground">{flavorLabel}</p>
                                  <div className="flex shrink-0 items-center gap-2">
                                    <p className="text-[11px] text-muted">{formatDay(pop.drank_at)}</p>
                                    <span className="text-[10px] font-bold text-muted">{expanded ? "▴" : "▾"}</span>
                                  </div>
                                </div>
                                <p className="truncate text-[11px] text-muted">
                                  {formatTime(pop.drank_at)} · {pop.type.toLowerCase()}{place ? ` · ${place}` : ""}{popTempEmoji(pop.temp) ? ` · ${popTempEmoji(pop.temp)}` : ""}
                                </p>
                              </button>
                            </div>

                            {expanded && (
                              <div className={`mt-2 grid gap-1.5 ${popTempEmoji(pop.temp) ? "grid-cols-4" : "grid-cols-3"}`}>
                                <span className="rounded-full bg-pink-soft px-2 py-1 text-center text-[11px] font-bold text-pink-dark">✨ crispy {pop.crispy}/10</span>
                                <span className="rounded-full bg-pink-soft px-2 py-1 text-center text-[11px] font-bold text-pink-dark">🍭 syrup {pop.syrup}/10</span>
                                <span className="rounded-full bg-pink-soft px-2 py-1 text-center text-[11px] font-bold text-pink-dark">💥 hit {pop.hit}/10</span>
                                {popTempEmoji(pop.temp) && (
                                  <span className="rounded-full bg-pink-soft px-2 py-1 text-center text-[11px] font-bold text-pink-dark">
                                    {popTempEmoji(pop.temp)} temp
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {wrapOpen && (
        <MonthlyWrapModal
          year={year}
          month={month}
          logs={logs}
          onClose={() => setWrapOpen(false)}
        />
      )}

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setLightboxUrl(null)}
          role="dialog"
          aria-label={lightboxAlt}
        >
          <div className="relative max-h-[85vh] w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              className="absolute -top-3 -right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-bold text-foreground shadow"
              aria-label="close photo"
            >
              ✕
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxUrl}
              alt={lightboxAlt}
              className="max-h-[85vh] w-full rounded-3xl border-4 border-white object-contain bg-white shadow-xl"
            />
          </div>
        </div>
      )}
    </section>
  );
}

export function StatsView({
  profile,
  people,
  logs,
  badges,
}: {
  profile: Profile;
  people: Profile[];
  logs: PopLog[];
  badges: UserBadgeAward[];
}) {
  const [tab, setTab] = useState<Tab>("highlights");
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const lastMonthShiftAt = useRef(0);

  const { year, month } = monthCursor;

  function shiftMonth(delta: number) {
    const now = Date.now();
    if (now - lastMonthShiftAt.current < 250) return;
    lastMonthShiftAt.current = now;
    setMonthCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "highlights", label: "highlights" },
    { id: "ratings", label: "ratings" },
    { id: "calendar", label: "calendar" },
  ];

  const hasSquad = people.length > 1;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-extrabold text-foreground">pop stats</h1>
        <p className="mt-1 text-sm text-muted">a little look at everyone&apos;s pop habits.</p>
      </div>

      <div className="grid grid-cols-3 rounded-full border border-card-border bg-pink-soft/40 p-1">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[44px] rounded-full px-3 py-3 text-sm font-bold lowercase transition ${
                active ? "bg-pink/35 text-pink-dark" : "bg-transparent font-normal text-gray-400"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "highlights" && (
        <div className="flex flex-col gap-6">
          {people.map((p) => (
            <PersonHighlights
              key={p.id}
              profile={p}
              logs={logs.filter((l) => l.user_id === p.id)}
              allLogs={logs}
              badges={badges}
              isMe={p.id === profile.id}
            />
          ))}
        </div>
      )}

      {tab === "ratings" && (
        <div className="flex flex-col gap-6">
          {people.map((p) => (
            <PersonRatings
              key={p.id}
              profile={p}
              isMe={p.id === profile.id}
              hasSquad={hasSquad}
              logs={logs.filter((l) => l.user_id === p.id)}
              allLogs={logs}
            />
          ))}
        </div>
      )}

      {tab === "calendar" && (
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between rounded-3xl border border-card-border bg-card px-4 py-3 shadow-sm">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="rounded-full px-3 py-2 text-sm font-bold text-muted hover:bg-pink-soft/60"
              aria-label="previous month"
            >
              ←
            </button>
            <p className="text-sm font-extrabold lowercase text-foreground">{monthLabel(year, month)}</p>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="rounded-full px-3 py-2 text-sm font-bold text-muted hover:bg-pink-soft/60"
              aria-label="next month"
            >
              →
            </button>
          </div>

          {people.map((p) => (
            <PersonCalendar
              key={p.id}
              profile={p}
              isMe={p.id === profile.id}
              year={year}
              month={month}
              logs={logs.filter((l) => l.user_id === p.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
