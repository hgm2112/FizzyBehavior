import { formatDay, formatTime } from "@/lib/utils";
import type { PopLog } from "@/lib/types";
import { DeletePopButton } from "@/components/pop-log/delete-pop-button";

function Pill({ emoji, label, value }: { emoji: string; label: string; value: number }) {
  return (
    <span className="whitespace-nowrap rounded-full bg-pink-soft px-2 py-1 text-[11px] font-bold text-pink-dark">
      <span className="sm:hidden">{emoji} {value}</span>
      <span className="hidden sm:inline">{emoji} {label} {value}/10</span>
    </span>
  );
}

export function PopCard({
  pop,
  showOwner,
  canDelete,
  compact,
}: {
  pop: PopLog;
  showOwner?: boolean;
  canDelete?: boolean;
  compact?: boolean;
}) {
  const owner = pop.profiles?.display_name ?? "Someone";

  if (compact) {
    return (
      <article className="rounded-2xl border border-card-border bg-card px-4 py-3 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {showOwner && (
              <p className="text-[11px] font-bold uppercase tracking-wide text-pink-dark">
                {owner}
              </p>
            )}
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h3 className="truncate text-sm font-extrabold text-foreground">{pop.flavor}</h3>
              <p className="text-[11px] text-muted">
                {pop.type}
                {pop.location ? ` · ${pop.location}` : ""} · {formatDay(pop.drank_at)} · {formatTime(pop.drank_at)}
              </p>
            </div>
          </div>
          {canDelete && <DeletePopButton id={pop.id} />}
        </div>
        <div className="mt-2 flex flex-nowrap gap-1.5 overflow-hidden">
          <Pill emoji="✨" label="crispy" value={pop.crispy} />
          <Pill emoji="🍭" label="syrup" value={pop.syrup} />
          <Pill emoji="💥" label="hit" value={pop.hit} />
        </div>
      </article>
    );
  }

  return (
    <article className="flex gap-4 rounded-3xl border border-card-border bg-card px-4 py-3 shadow-sm">
      {pop.image_url ? (
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-card-border bg-pink-soft">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={pop.image_url}
            alt={`${pop.flavor} pop`}
            className="h-full w-full object-cover"
          />
        </div>
      ) : (
        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-card-border bg-pink-soft text-3xl">
          🥤
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            {showOwner && (
              <p className="text-[11px] font-bold uppercase tracking-wide text-pink-dark">
                {owner}
              </p>
            )}
            <h3 className="truncate text-base font-extrabold text-foreground">
              {pop.flavor}
            </h3>
            <p className="text-xs text-muted">
              {pop.type}
              {pop.location ? ` · ${pop.location}` : ""} · {formatDay(pop.drank_at)} · {formatTime(pop.drank_at)}
            </p>
          </div>
          {canDelete && <DeletePopButton id={pop.id} />}
        </div>

        <div className="mt-2 flex flex-nowrap gap-1.5 overflow-hidden">
          <Pill emoji="✨" label="crispy" value={pop.crispy} />
          <Pill emoji="🍭" label="syrup" value={pop.syrup} />
          <Pill emoji="💥" label="hit" value={pop.hit} />
        </div>
      </div>
    </article>
  );
}
