import { connection } from "next/server";
import { getMySquad, getSquadPopLogs, getMyPopLogs, getBadgesForUsers } from "@/lib/data";
import { StatsView } from "@/components/stats/stats-view";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import type { PopLog, Profile, SquadMember, UserBadgeAward } from "@/lib/types";

export const instant = false;

type StatsData =
  | { ok: true; profile: Profile; squadId: string | null; members: SquadMember[]; logs: PopLog[]; badges: UserBadgeAward[] }
  | { ok: false; message: string };

async function loadStatsData(): Promise<StatsData> {
  try {
    await connection();
    const ctx = await getMySquad();
    if (!ctx) return { ok: false, message: "Could not load your profile. Try refreshing." };
    const { profile, squadId, members } = ctx;
    const logs: PopLog[] = squadId ? await getSquadPopLogs(squadId) : await getMyPopLogs(profile.id);
    const peopleIds = members.length > 0 ? members.map((m) => m.user_id) : [profile.id];
    const badges = await getBadgesForUsers(peopleIds);
    return { ok: true, profile, squadId, members, logs, badges };
  } catch (err) {
    console.error("StatsPage load error:", err);
    return { ok: false, message: err instanceof Error ? err.message : "Unknown error" };
  }
}

export default async function StatsPage() {
  const data = await loadStatsData();

  if (!data.ok) {
    return (
      <div className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-lg font-extrabold text-foreground">something went wrong loading stats</p>
        <pre className="mt-3 overflow-auto rounded-2xl bg-pink-soft p-4 text-xs text-foreground">{data.message}</pre>
      </div>
    );
  }

  const { profile, squadId, members, logs, badges } = data;
  const people: Profile[] = members.length > 0 ? members.map((m) => m.profiles) : [profile];
  people.sort((a, b) => (a.id === profile.id ? -1 : b.id === profile.id ? 1 : 0));

  return (
    <>
      <RealtimeRefresh squadId={squadId} userId={profile.id} />
      <StatsView profile={profile} people={people} logs={logs} badges={badges} />
    </>
  );
}
