import { connection } from "next/server";
import { getMySquad, getSquadPopLogs, getMyPopLogs } from "@/lib/data";
import { PopForm } from "@/components/pop-log/pop-form";
import { PopFeed } from "@/components/pop-log/pop-feed";
import { dailyIntakeColor, isSameLocalDay } from "@/lib/utils";
import type { PopLog, Profile, SquadMember } from "@/lib/types";

export const instant = false;

type HomeData =
  | { ok: true; profile: Profile; squadId: string | null; members: SquadMember[]; logs: PopLog[] }
  | { ok: false; message: string };

async function loadHomeData(): Promise<HomeData> {
  try {
    await connection();
    const ctx = await getMySquad();
    if (!ctx) {
      return { ok: false, message: "Could not load your profile. Try refreshing." };
    }
    const { profile, squadId, members } = ctx;
    const logs: PopLog[] = squadId
      ? await getSquadPopLogs(squadId)
      : await getMyPopLogs(profile.id);
    return { ok: true, profile, squadId, members, logs };
  } catch (err) {
    console.error("HomePage load error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return { ok: false, message };
  }
}

export default async function HomePage() {
  const data = await loadHomeData();

  if (!data.ok) {
    return (
      <div className="rounded-3xl border border-card-border bg-card p-6 shadow-sm">
        <p className="text-lg font-extrabold text-foreground">Something went wrong loading this page</p>
        <p className="mt-2 text-sm text-muted">The real error (so we can fix it):</p>
        <pre className="mt-3 overflow-auto rounded-2xl bg-pink-soft p-4 text-xs text-foreground">{data.message}</pre>
      </div>
    );
  }

  const { profile, squadId, members, logs } = data;
  const today = new Date();
  const todayLogs = logs.filter((l) => isSameLocalDay(l.drank_at, today));
  const myTodayCount = todayLogs.filter((l) => l.user_id === profile.id).length;
  const myColor = dailyIntakeColor(myTodayCount);

  const memberToday = members.map((m) => {
    const count = todayLogs.filter((l) => l.user_id === m.user_id).length;
    return { ...m, count, color: dailyIntakeColor(count) };
  });

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-3xl border border-card-border bg-card p-6 shadow-sm">
        <p className="text-sm font-semibold text-pink-dark">hi, {profile.display_name}! 👋</p>
        <h1 className="mt-1 text-2xl font-extrabold text-foreground">
          today&apos;s pop check
        </h1>
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <div
            className={`inline-flex items-center gap-3 rounded-2xl border px-5 py-4 ${myColor.classes}`}
          >
            <span className="text-3xl">{myColor.emoji}</span>
            <div>
              <p className="text-2xl font-extrabold leading-none">{myTodayCount}</p>
              <p className="text-sm font-semibold">
                {myTodayCount === 1 ? "pop today" : "pops today"}
              </p>
            </div>
          </div>
          <p className="max-w-sm text-sm text-muted">
            {myTodayCount === 0 && "No pops yet today. A fresh start! ✨"}
            {myTodayCount === 1 && "One pop down. Nice and easy. 🫧"}
            {myTodayCount === 2 && "Two pops today — in the yellow zone! 💛"}
            {myTodayCount >= 3 && "Three or more — red zone! Maybe sip some water too. 💗"}
          </p>
        </div>

        {squadId && memberToday.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">
              squad today
            </p>
            <div className="flex flex-wrap gap-2">
              {memberToday.map((m) => (
                <div
                  key={m.user_id}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold ${m.color.classes}`}
                >
                  <span>{m.color.emoji}</span>
                  <span>{m.profiles.display_name}</span>
                  <span className="font-extrabold">{m.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}


      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <PopForm userId={profile.id} defaultName={profile.display_name} />

        <PopFeed
          logs={logs}
          showOwner={!!squadId}
          currentUserId={profile.id}
        />
      </div>
    </div>
  );
}
