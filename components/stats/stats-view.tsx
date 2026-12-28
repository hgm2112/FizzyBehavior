"use client";

import Link from "next/link";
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
  const useMock = stats.totalPops === 0;

  const mock = isMe
    ? {
        totalPops: 24,
        streak: "5 days",
        streakSub: "days in a row with a pop",
        favorite: "coke zero",
        favoriteSub: "your #1 pick",
        topDay: "friday",
        topDaySub: "fri (6) · sat (5) · sun (4)",
        topTime: "2:00 pm",
        topTimeSub: "2 pm (7) · 8 pm (5) · 12 pm (4)",
      }
    : {
        totalPops: 18,
        streak: "3 days",
        streakSub: "days in a row with a pop",
        favorite: "sprite zero",
        favoriteSub: "your #1 pick",
        topDay: "saturday",
        topDaySub: "sat (5) · fri (4) · wed (3)",
        topTime: "7:00 pm",
        topTimeSub: "7 pm (5) · 1 pm (4) · 9 pm (3)",
      };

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
          <p className="text-xs text-muted">
            {useMock ? `${mock.totalPops} pops logged total (mock preview)` : `${stats.totalPops} pops logged total`}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          emoji="🔥"
          label="streak"
          value={useMock ? mock.streak : (stats.streak > 0 ? `${stats.streak} day${stats.streak === 1 ? "" : "s"}` : "no streak yet")}
          sub={useMock ? mock.streakSub : "days in a row with a pop"}
        />
        <StatCard
          emoji="💖"
          label="favorite pop"
          value={useMock ? mock.favorite : (stats.favoritePop ?? "—")}
          sub={useMock ? mock.favoriteSub : (stats.favoritePop ? "your #1 pick" : "log some pops first")}
        />
        <StatCard
          emoji="📅"
          label="top days"
          value={useMock ? mock.topDay : (stats.topDays.length > 0 ? stats.topDays[0].label : "—")}
          sub={
            useMock
              ? mock.topDaySub
              : stats.topDays.length > 0
                ? stats.topDays.map((d) => `${d.label.slice(0, 3)} (${d.count})`).join(" · ")
                : "no data yet"
          }
        />
        <StatCard
          emoji="⏰"
          label="top time"
          value={useMock ? mock.topTime : (stats.topTimes.length > 0 ? stats.topTimes[0].label : "—")}
          sub={
            useMock
              ? mock.topTimeSub
              : stats.topTimes.length > 0
                ? stats.topTimes.map((t) => `${t.label} (${t.count})`).join(" · ")
                : "based on log time for now"
          }
        />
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
}: {
  profile: Profile;
  isMe: boolean;
  hasSquad: boolean;
}) {
  // Mock preview data (real account/data not populated yet).
  const mock = isMe
    ? { crispy: 7.4, syrup: 6.2, hit: 8.1 }
    : { crispy: 6.8, syrup: 7.5, hit: 7.9 };

  const trend: TrendPoint[] = isMe
    ? [
        { label: "mar 1", value: 6.5 },
        { label: "mar 3", value: 7.0 },
        { label: "mar 6", value: 8.0 },
        { label: "mar 9", value: 7.5 },
        { label: "mar 12", value: 8.5 },
        { label: "mar 15", value: 7.8 },
        { label: "mar 18", value: 9.0 },
        { label: "mar 22", value: 8.2 },
        { label: "mar 26", value: 8.8 },
      ]
    : [
        { label: "mar 2", value: 7.0 },
        { label: "mar 7", value: 7.8 },
        { label: "mar 14", value: 8.1 },
        { label: "mar 21", value: 7.4 },
        { label: "mar 27", value: 8.0 },
      ];

  const squadTrend: TrendPoint[] = [
    { label: "mar 1", value: 6.8 },
    { label: "mar 3", value: 6.9 },
    { label: "mar 6", value: 7.2 },
    { label: "mar 9", value: 7.4 },
    { label: "mar 12", value: 7.6 },
    { label: "mar 15", value: 7.5 },
    { label: "mar 18", value: 7.9 },
    { label: "mar 22", value: 7.8 },
    { label: "mar 26", value: 8.0 },
  ];

  const topFlavors = isMe
    ? [
        { name: "dr pepper zero", score: 9.5 },
        { name: "diet coke", score: 8.8 },
        { name: "coke zero", score: 8.2 },
      ]
    : [
        { name: "sprite zero", score: 9.1 },
        { name: "fanta zero", score: 8.4 },
        { name: "dr pepper zero", score: 7.9 },
      ];

  const flops = isMe
    ? [
        { name: "diet mountain dew", score: 4.2 },
        { name: "pepsi zero", score: 5.1 },
        { name: "starry zero", score: 5.8 },
      ]
    : [
        { name: "diet pepsi", score: 4.8 },
        { name: "sunkist zero", score: 5.5 },
      ];

  const typeWinner = isMe
    ? { emoji: "🥫", label: "cans", score: 8.2 }
    : { emoji: "⛲", label: "fountain", score: 8.0 };

  const squadAvg = { hit: 7.6, crispy: 7.1, syrup: 6.8 };
  const youAvg = { hit: mock.hit, crispy: mock.crispy, syrup: mock.syrup };

  const verdict =
    youAvg.hit - squadAvg.hit >= 0.3
      ? "you're carrying the squad 💪"
      : squadAvg.hit - youAvg.hit >= 0.3
        ? "the squad's got the better taste 👀"
        : "dead even, twins 🥤";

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
          <MiniStatCard label="avg crispy" value={mock.crispy.toFixed(1)} icon="✨" meter={mock.crispy} />
          <MiniStatCard label="avg syrup" value={mock.syrup.toFixed(1)} icon="🍭" meter={mock.syrup} />
          <MiniStatCard label="avg hit" value={mock.hit.toFixed(1)} icon="💥" meter={mock.hit} />
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">the fizz trend</p>
        <div className="rounded-2xl border border-card-border bg-background p-4">
          {trend.length < 2 ? (
            <p className="py-6 text-center text-sm text-muted">log a few more pops to see your trend 🥤</p>
          ) : (
            <FizzTrendChart points={trend} squadPoints={hasSquad ? squadTrend : undefined} />
          )}
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">your flavor</p>
        <div className="rounded-2xl border border-card-border bg-background p-4">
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
          <p className="text-base font-extrabold text-foreground">{typeWinner.emoji} {typeWinner.label} win for crispiness!</p>
          <p className="mt-1 text-sm text-muted">avg {typeWinner.score.toFixed(1)}/10 crispy</p>
        </div>
      </div>

      {isMe && (
        <div className="mt-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">squad check</p>
          {hasSquad ? (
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
            />
          ))}
        </div>
      )}
    </div>
  );
}
