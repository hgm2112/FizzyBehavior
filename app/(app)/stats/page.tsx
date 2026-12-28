import { connection } from "next/server";
import { getMySquad, getSquadPopLogs, getMyPopLogs } from "@/lib/data";
import { computeStats } from "@/lib/stats";
import type { PopLog, Profile, SquadMember } from "@/lib/types";

export const instant = false;

type StatsData =
  | { ok: true; profile: Profile; members: SquadMember[]; logs: PopLog[] }
  | { ok: false; message: string };

async function loadStatsData(): Promise<StatsData> {
  try {
    await connection();
    const ctx = await getMySquad();
    if (!ctx) return { ok: false, message: "Could not load your profile. Try refreshing." };
    const { profile, squadId, members } = ctx;
    const logs: PopLog[] = squadId ? await getSquadPopLogs(squadId) : await getMyPopLogs(profile.id);
    return { ok: true, profile, members, logs };
  } catch (err) {
    console.error("StatsPage load error:", err);
    return { ok: false, message: err instanceof Error ? err.message : "Unknown error" };
  }
}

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

function PersonStatsBlock({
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

export default async function StatsPage() {
  const data = await loadStatsData();

  if (!data.ok) {
    return (
      <div className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-lg font-extrabold text-foreground">Something went wrong loading stats</p>
        <pre className="mt-3 overflow-auto rounded-2xl bg-pink-soft p-4 text-xs text-foreground">{data.message}</pre>
      </div>
    );
  }

  const { profile, members, logs } = data;
  const people: Profile[] = members.length > 0 ? members.map((m) => m.profiles) : [profile];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm font-semibold text-pink-dark">the numbers 🫧</p>
        <h1 className="mt-1 text-2xl font-extrabold text-foreground">pop stats</h1>
        <p className="mt-1 text-sm text-muted">
          A little look at everyone&apos;s pop habits.
        </p>
      </div>

      {people.map((p) => (
        <PersonStatsBlock
          key={p.id}
          profile={p}
          logs={logs.filter((l) => l.user_id === p.id)}
          isMe={p.id === profile.id}
        />
      ))}
    </div>
  );
}
