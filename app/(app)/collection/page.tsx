import { connection } from "next/server";
import { ensureProfile, getMyPopLogs, getPopFlavors, getUserFlavorStickers } from "@/lib/data";
import { CollectionView } from "@/components/collection/collection-view";

export const instant = false;

export default async function CollectionPage() {
  await connection();
  const ctx = await ensureProfile();

  if (!ctx) {
    return (
      <div className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-lg font-extrabold text-foreground">could not load your collection</p>
        <p className="mt-2 text-sm text-muted">try refreshing the page.</p>
      </div>
    );
  }

  const [flavors, logs, stickerChoices] = await Promise.all([
    getPopFlavors(),
    getMyPopLogs(ctx.profile.id),
    getUserFlavorStickers(ctx.profile.id),
  ]);

  return (
    <CollectionView
      userId={ctx.profile.id}
      flavors={flavors}
      logs={logs.map((l) => ({
        flavor_id: l.flavor_id,
        flavor: l.flavor,
        edition: l.edition,
        drank_at: l.drank_at,
        image_url: l.image_url,
      }))}
      stickerChoices={stickerChoices}
    />
  );
}
