import { connection } from "next/server";
import { getMyPopLogs, getMySquad, getPopFlavors, getSquadPopLogs, getUserFlavorStickers } from "@/lib/data";
import { CollectionView } from "@/components/collection/collection-view";

export const instant = false;

export default async function CollectionPage({
  searchParams,
}: {
  searchParams: Promise<{ user?: string }>;
}) {
  await connection();
  const [{ user }, ctx] = await Promise.all([searchParams, getMySquad()]);

  if (!ctx) {
    return (
      <div className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-lg font-extrabold text-foreground">could not load your collection</p>
        <p className="mt-2 text-sm text-muted">try refreshing the page.</p>
      </div>
    );
  }

  const { profile, squadId, members } = ctx;
  const memberIds = new Set(members.map((m) => m.user_id));
  const requestedUserId = user && memberIds.has(user) ? user : profile.id;
  const isOwner = requestedUserId === profile.id;
  const ownerName = isOwner ? profile.display_name : (members.find((m) => m.user_id === requestedUserId)?.profiles.display_name ?? "friend");

  const [flavors, logs, stickerChoices] = await Promise.all([
    getPopFlavors(),
    // Use squad logs when viewing a squad mate (same source as stats) else own logs.
    !isOwner && squadId ? getSquadPopLogs(squadId) : getMyPopLogs(requestedUserId),
    getUserFlavorStickers(requestedUserId),
  ]);

  const filteredLogs = isOwner ? logs : logs.filter((l) => l.user_id === requestedUserId);

  return (
    <CollectionView
      userId={requestedUserId}
      isOwner={isOwner}
      ownerName={ownerName}
      flavors={flavors}
      logs={filteredLogs.map((l) => ({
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
