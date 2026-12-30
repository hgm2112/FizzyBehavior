import { connection } from "next/server";
import { ensureProfile } from "@/lib/data";
import { SquadView } from "@/components/squad/squad-view";

export const instant = false;

export default async function SquadPage() {
  await connection();
  const ctx = await ensureProfile();

  if (!ctx) {
    return (
      <div className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-lg font-extrabold text-foreground">could not load your squad</p>
        <p className="mt-2 text-sm text-muted">try refreshing the page.</p>
      </div>
    );
  }

  return <SquadView profile={ctx.profile} />;
}
