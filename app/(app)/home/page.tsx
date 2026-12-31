import { connection } from "next/server";
import { getMySquad, getSquadPopLogs, getMyPopLogs } from "@/lib/data";
import { PopForm } from "@/components/pop-log/pop-form";
import { PopFeed } from "@/components/pop-log/pop-feed";
import { BackfillLink } from "@/components/pop-log/backfill-link";
import { MonthlyWrapEntry } from "@/components/monthly-wrap-entry";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { TodayPopSection } from "@/components/today-pop-section";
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
      <div className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-lg font-extrabold text-foreground">Something went wrong loading this page</p>
        <p className="mt-2 text-sm text-muted">The real error (so we can fix it):</p>
        <pre className="mt-3 overflow-auto rounded-2xl bg-pink-soft p-4 text-xs text-foreground">{data.message}</pre>
      </div>
    );
  }

  const { profile, squadId, members, logs } = data;

  return (
    <div className="flex flex-col gap-6">
      <RealtimeRefresh squadId={squadId} userId={profile.id} />
      <div>
        <MonthlyWrapEntry displayName={profile.display_name} userId={profile.id} logs={logs} />
        <TodayPopSection
          logs={logs}
          members={members}
          profileId={profile.id}
          showSquad={!!squadId}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className="flex flex-col gap-2">
          <PopForm userId={profile.id} />
          <BackfillLink userId={profile.id} />
        </div>

        <PopFeed
          logs={logs}
          showOwner={!!squadId}
          currentUserId={profile.id}
        />
      </div>
    </div>
  );
}
