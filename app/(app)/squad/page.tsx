import { connection } from "next/server";
import { getMySquad, getPopFlavors, getSquadPopLogs } from "@/lib/data";
import { SquadView } from "@/components/squad/squad-view";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import type { PopLog, SquadMember } from "@/lib/types";

export const instant = false;

export default async function SquadPage({
  searchParams,
}: {
  searchParams: Promise<{ member?: string }>;
}) {
  await connection();
  const [ctx, flavors] = await Promise.all([getMySquad(), getPopFlavors()]);
  const sp = await searchParams;

  if (!ctx) {
    return (
      <div className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-lg font-extrabold text-foreground">could not load your squad</p>
        <p className="mt-2 text-sm text-muted">try refreshing the page.</p>
      </div>
    );
  }

  const members: SquadMember[] = ctx.members ?? [];
  const logs: PopLog[] = ctx.squadId ? await getSquadPopLogs(ctx.squadId) : [];

  return (
    <>
      <RealtimeRefresh squadId={ctx.squadId} userId={ctx.profile.id} />
      <SquadView
        profile={ctx.profile}
        squadId={ctx.squadId}
        members={members}
        logs={logs}
        selectedId={sp.member ?? null}
        totalFlavorCount={flavors.length}
      />
    </>
  );
}
