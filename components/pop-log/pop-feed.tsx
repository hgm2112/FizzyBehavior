"use client";

import { useEffect, useState } from "react";
import type { PopLog } from "@/lib/types";
import { PopCard } from "@/components/pop-log/pop-card";
import { BackfillPopModal } from "@/components/pop-log/backfill-pop-modal";

export function PopFeed({
  logs,
  showOwner,
  currentUserId,
}: {
  logs: PopLog[];
  showOwner: boolean;
  currentUserId: string;
}) {
  const [compact, setCompact] = useState(false);
  const [backfillOpen, setBackfillOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate client-only preference after mount to avoid mismatch
    setCompact(window.localStorage.getItem("fizzy-feed-compact") === "1");
  }, []);

  function toggle() {
    const next = !compact;
    setCompact(next);
    window.localStorage.setItem("fizzy-feed-compact", next ? "1" : "0");
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-foreground">
            {showOwner ? "squad pop feed" : "your recent pops"}
          </h2>
          {!showOwner && (
            <button
              type="button"
              onClick={() => setBackfillOpen(true)}
              className="mt-1 text-xs font-semibold lowercase text-pink-dark hover:underline"
            >
              add a past one →
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-muted sm:inline">latest first</span>
          <button
            type="button"
            onClick={toggle}
            className="rounded-full border border-card-border bg-card px-3 py-1.5 text-xs font-bold text-muted hover:bg-pink-soft/60"
            aria-pressed={compact}
            title={compact ? "Show photos" : "Compact view"}
          >
            {compact ? "🖼️ photos" : "☰ compact"}
          </button>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-card-border bg-card px-8 py-6 text-center">
          <div className="text-4xl">🫧</div>
          <p className="mt-2 font-bold text-foreground">no pops logged yet</p>
          <p className="text-sm text-muted">log your first pop and it&apos;ll show up here!</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {logs.slice(0, 10).map((pop) => (
            <PopCard
              key={pop.id}
              pop={pop}
              showOwner={showOwner}
              canDelete={pop.user_id === currentUserId}
              compact={compact}
              currentUserId={currentUserId}
              socialEnabled={showOwner}
            />
          ))}
        </div>
      )}

      {!showOwner && backfillOpen && (
        <BackfillPopModal userId={currentUserId} onClose={() => setBackfillOpen(false)} />
      )}
    </section>
  );
}
