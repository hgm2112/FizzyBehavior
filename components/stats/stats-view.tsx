"use client";

import { useRef, useState } from "react";
import { computeStats } from "@/lib/stats";
import type { PopLog, Profile } from "@/lib/types";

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

function PersonHighlights({
  profile,
  logs,
  isMe,
}: {
  profile: Profile;
  logs: PopLog[];
  isMe: boolean;
}) {
  const stats = computeStats(logs);

  return (
    <section className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-soft text-xl">
          {isMe ? "🌸" : "🫧"}
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-foreground">
            {profile.display_name}
            {isMe && <span className="ml-2 text-sm font-semibold text-muted">(you)</span>}
          </h2>
          <p className="text-xs text-muted">{stats.totalPops} pops logged total</p>
        </div>
      </div>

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
      </div>
    </section>
  );
}

function MiniCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: string;
}) {
  return (
    <div className="rounded-2xl border border-card-border bg-pink-soft/40 p-3 text-center sm:p-4">
      {icon && <p className="text-lg leading-none">{icon}</p>}
      <p className={`whitespace-nowrap text-xs font-bold lowercase tracking-tight text-muted ${icon ? "mt-2" : ""}`}>
        {label}
      </p>
      <p className="mt-1 text-2xl font-extrabold text-foreground">{value}</p>
    </div>
  );
}

function PersonRatings({ profile, isMe }: { profile: Profile; isMe: boolean }) {
  // Mock data so the UI is easy to preview.
  const mock = isMe
    ? { crispy: "7.4", syrup: "6.2", hit: "8.1", week: "9", month: "24" }
    : { crispy: "6.8", syrup: "7.5", hit: "7.9", week: "6", month: "18" };

  const topFlavors = isMe
    ? [
        { rank: 1, name: "dr pepper", score: "9.5" },
        { rank: 2, name: "diet coke", score: "8.8" },
        { rank: 3, name: "coke zero", score: "8.2" },
      ]
    : [
        { rank: 1, name: "sprite", score: "9.1" },
        { rank: 2, name: "fanta orange", score: "8.4" },
        { rank: 3, name: "dr pepper", score: "7.9" },
      ];

  return (
    <section className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-soft text-xl">
          {isMe ? "🌸" : "🫧"}
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-foreground">
            {profile.display_name}
            {isMe && <span className="ml-2 text-sm font-semibold text-muted">(you)</span>}
          </h2>
          <p className="text-xs text-muted">rating vibes (mock preview)</p>
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">your vibe</p>
        <div className="grid grid-cols-3 gap-3">
          <MiniCard label="avg crispy" value={mock.crispy} icon="✨" />
          <MiniCard label="avg syrup" value={mock.syrup} icon="🍭" />
          <MiniCard label="avg hit" value={mock.hit} icon="💥" />
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">your flavor</p>
        <div className="rounded-2xl border border-card-border bg-background p-4">
          <ul className="space-y-2">
            {topFlavors.map((f) => (
              <li key={f.rank} className="flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-foreground">
                  <span className="mr-2 text-muted">#{f.rank}</span>
                  {f.name}
                </span>
                <span className="font-bold text-pink-dark">{f.score} 💥</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">your type</p>
        <div className="rounded-2xl border border-card-border bg-pink-soft/40 p-4">
          <p className="text-base font-extrabold text-foreground">🥫 cans win for crispiness!</p>
          <p className="mt-1 text-sm text-muted">avg 8/10 crispy</p>
        </div>
      </div>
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

function getMockCount(day: number, isMe: boolean): number {
  // Deterministic mock pattern for preview.
  const seed = (day * (isMe ? 7 : 11) + (isMe ? 3 : 5)) % 10;
  if (seed === 0) return 3;
  if (seed === 1 || seed === 2) return 2;
  if (seed === 3 || seed === 4 || seed === 5) return 1;
  return 0;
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
}: {
  profile: Profile;
  isMe: boolean;
  year: number;
  month: number;
}) {
  const totalDays = daysInMonth(year, month);
  const start = firstWeekday(year, month);
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;

  const cells: Array<{ day: number | null; count: number; future: boolean }> = [];
  for (let i = 0; i < start; i++) cells.push({ day: null, count: 0, future: false });
  for (let day = 1; day <= totalDays; day++) {
    const future = isCurrentMonth && day > today.getDate();
    const count = future ? 0 : getMockCount(day, isMe);
    cells.push({ day, count, future });
  }
  while (cells.length % 7 !== 0) cells.push({ day: null, count: 0, future: false });

  const weekTotal = isMe ? 9 : 6;
  const monthTotal = isMe ? 24 : 18;

  return (
    <section className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-soft text-xl">
          {isMe ? "🌸" : "🫧"}
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-foreground">
            {profile.display_name}
            {isMe && <span className="ml-2 text-sm font-semibold text-muted">(you)</span>}
          </h2>
          <p className="text-xs text-muted">calendar (mock preview)</p>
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
      </div>
    </section>
  );
}

export function StatsView({
  profile,
  people,
  logs,
}: {
  profile: Profile;
  people: Profile[];
  logs: PopLog[];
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
              isMe={p.id === profile.id}
            />
          ))}
        </div>
      )}

      {tab === "ratings" && (
        <div className="flex flex-col gap-6">
          {people.map((p) => (
            <PersonRatings key={p.id} profile={p} isMe={p.id === profile.id} />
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
            />
          ))}
        </div>
      )}
    </div>
  );
}
