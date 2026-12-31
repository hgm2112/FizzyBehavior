"use client";

import { useState } from "react";
import { formatDay, formatTime, isHomeLocation } from "@/lib/utils";
import { getFlavorColor } from "@/lib/flavor-colors";
import { PopTypeSticker } from "@/components/collection/pop-type-sticker";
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
  mediaStyle = "default",
}: {
  pop: PopLog;
  showOwner?: boolean;
  canDelete?: boolean;
  compact?: boolean;
  mediaStyle?: "default" | "sticker";
}) {
  const owner = pop.profiles?.display_name ?? "Someone";
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const canColor = getFlavorColor(pop.flavor);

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
              <h3 className="truncate text-sm font-extrabold text-foreground">{pop.flavor.toLowerCase()}</h3>
              <p className="text-[11px] text-muted">
                {pop.type}
                {pop.location && !isHomeLocation(pop.location) ? ` · ${pop.location.toLowerCase()}` : ""} · {formatDay(pop.drank_at)} · {formatTime(pop.drank_at)}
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
      {mediaStyle === "sticker" ? (
        pop.image_url ? (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-pink-soft bg-pink-soft shadow-sm transition hover:scale-[1.02]"
            aria-label={`open ${pop.flavor.toLowerCase()} photo`}
            title="tap to enlarge"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pop.image_url}
              alt={`${pop.flavor.toLowerCase()} pop`}
              className="h-full w-full object-cover"
            />
          </button>
        ) : (
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-card-border bg-pink-soft/40 p-2">
            <PopTypeSticker type={pop.type} color={canColor} className="h-full w-auto drop-shadow-sm" title={pop.flavor} />
          </div>
        )
      ) : pop.image_url ? (
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-card-border bg-pink-soft transition hover:scale-[1.02]"
          aria-label={`open ${pop.flavor.toLowerCase()} photo`}
          title="tap to enlarge"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={pop.image_url}
            alt={`${pop.flavor.toLowerCase()} pop`}
            className="h-full w-full object-cover"
          />
        </button>
      ) : (
        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-card-border bg-pink-soft/40 p-2">
          <PopTypeSticker type={pop.type} color={canColor} className="h-full w-auto drop-shadow-sm" title={pop.flavor} />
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
              {pop.flavor.toLowerCase()}
            </h3>
            <p className="text-xs text-muted">
              {pop.type}
              {pop.location && !isHomeLocation(pop.location) ? ` · ${pop.location.toLowerCase()}` : ""} · {formatDay(pop.drank_at)} · {formatTime(pop.drank_at)}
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

      {lightboxOpen && pop.image_url && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-label={`${pop.flavor.toLowerCase()} photo`}
        >
          <div className="relative max-h-[85vh] w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute -top-3 -right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-bold text-foreground shadow"
              aria-label="close photo"
            >
              ✕
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pop.image_url}
              alt={`${pop.flavor.toLowerCase()} pop`}
              className="max-h-[85vh] w-full rounded-3xl border-4 border-white object-contain bg-white shadow-xl"
            />
          </div>
        </div>
      )}
    </article>
  );
}
