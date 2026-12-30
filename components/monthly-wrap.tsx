"use client";

import { useMemo } from "react";
import { computeStats } from "@/lib/stats";
import { popDayDate } from "@/lib/utils";
import type { PopLog } from "@/lib/types";

export function monthKey(year: number, monthIndex: number) {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

export function monthLabelLong(year: number, monthIndex: number) {
  return new Date(year, monthIndex, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" }).toLowerCase();
}

export function previousMonth(date: Date) {
  const base = popDayDate(date);
  const d = new Date(base.getFullYear(), base.getMonth() - 1, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

export function isCompletedMonth(year: number, monthIndex: number, now: Date) {
  const base = popDayDate(now);
  const firstOfCurrent = new Date(base.getFullYear(), base.getMonth(), 1).getTime();
  const firstOfTarget = new Date(year, monthIndex, 1).getTime();
  return firstOfTarget < firstOfCurrent;
}

function logsForMonth(logs: PopLog[], year: number, monthIndex: number) {
  return logs.filter((l) => {
    const d = popDayDate(l.drank_at);
    return d.getFullYear() === year && d.getMonth() === monthIndex;
  });
}

export function MonthlyWrapModal({
  year,
  month,
  logs,
  onClose,
}: {
  year: number;
  month: number;
  logs: PopLog[];
  onClose: () => void;
}) {
  const monthLogs = useMemo(() => logsForMonth(logs, year, month), [logs, year, month]);
  const stats = useMemo(() => computeStats(monthLogs), [monthLogs]);

  const flavorCounts = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    for (const l of monthLogs) {
      const name = (l.flavor || "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const prev = map.get(key);
      if (prev) prev.count += 1;
      else map.set(key, { name, count: 1 });
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [monthLogs]);

  const topFlavor = flavorCounts[0] ?? null;
  const uniqueFlavors = flavorCounts.length;
  const hasData = monthLogs.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
      onClick={onClose}
      role="dialog"
      aria-label="monthly wrap"
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-card-border bg-[#fff7fa] p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-pink-dark">your fizzy behavior</p>
            <h2 className="mt-1 text-2xl font-extrabold lowercase text-foreground">{monthLabelLong(year, month)}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white px-3 py-1.5 text-sm font-bold text-muted shadow-sm"
            aria-label="close"
          >
            ✕
          </button>
        </div>

        {!hasData ? (
          <div className="mt-6 rounded-2xl border border-dashed border-card-border bg-white px-5 py-8 text-center">
            <div className="text-4xl">🫧</div>
            <p className="mt-3 text-sm font-semibold lowercase text-foreground">keep logging — your recap builds itself 🥤</p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <div className="rounded-2xl border border-card-border bg-white p-4">
              <p className="text-xs font-bold lowercase text-muted">total pops</p>
              <p className="mt-1 text-3xl font-extrabold text-foreground">{stats.totalPops}</p>
              <p className="mt-1 text-xs text-muted">you were definitely sipping 🫧</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-card-border bg-white p-4">
                <p className="text-xs font-bold lowercase text-muted">top pop</p>
                <p className="mt-1 text-sm font-extrabold text-foreground">{topFlavor ? topFlavor.name.toLowerCase() : "—"}</p>
                {topFlavor && <p className="mt-1 text-[11px] text-muted">{topFlavor.count} time{topFlavor.count === 1 ? "" : "s"}</p>}
              </div>
              <div className="rounded-2xl border border-card-border bg-white p-4">
                <p className="text-xs font-bold lowercase text-muted">unique flavors</p>
                <p className="mt-1 text-sm font-extrabold text-foreground">{uniqueFlavors}</p>
                <p className="mt-1 text-[11px] text-muted">different pops</p>
              </div>
            </div>

            <div className="rounded-2xl border border-card-border bg-white p-4">
              <p className="text-xs font-bold lowercase text-muted">your vibe</p>
              <div className="mt-2 space-y-1.5 text-sm text-foreground">
                <p><span className="font-semibold">busiest day:</span> <span className="lowercase">{stats.topDays[0]?.label ?? "—"}</span></p>
                <p><span className="font-semibold">usual time:</span> <span className="lowercase">{stats.topTimes[0]?.label ?? "—"}</span></p>
                {stats.favoritePop && <p><span className="font-semibold">highest rated:</span> <span className="lowercase">{stats.favoritePop}</span></p>}
              </div>
            </div>

            <p className="pt-1 text-center text-xs text-muted">that&apos;s your fizzy behavior 🫧</p>
          </div>
        )}
      </div>
    </div>
  );
}
