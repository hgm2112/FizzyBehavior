"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { BADGES } from "@/lib/badges";

function csvEscape(value: string | number | null | undefined) {
  const s = value === null || value === undefined ? "" : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const date = d.toLocaleDateString(undefined, { year: "numeric", month: "2-digit", day: "2-digit" });
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `${date} ${time}`;
}

export function ExportBadgesButton({ userId }: { userId: string }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleExport() {
    setPending(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("user_badges")
        .select("badge_id, count, first_earned_at, updated_at")
        .eq("user_id", userId);

      if (error) {
        setMessage("could not export right now.");
        return;
      }

      const rows = (data ?? [])
        .filter((row) => Number(row.count ?? 0) > 0)
        .map((row) => {
          const def = BADGES.find((b) => b.id === row.badge_id);
          return {
            badge: def?.name ?? String(row.badge_id),
            emoji: def?.emoji ?? "",
            times_earned: Number(row.count ?? 0),
            first_earned_at: formatDateTime(row.first_earned_at as string | null),
            last_earned_at: formatDateTime(row.updated_at as string | null),
          };
        })
        .sort((a, b) => a.badge.localeCompare(b.badge));

      const header = ["badge", "emoji", "times_earned", "first_earned_at", "last_earned_at"];
      const lines = rows.map((row) =>
        [row.badge, row.emoji, row.times_earned, row.first_earned_at, row.last_earned_at]
          .map(csvEscape)
          .join(","),
      );

      const csv = [header.join(","), ...lines].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "pop-badges.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMessage(rows.length === 0 ? "no badges to export yet." : "exported! 🏅");
    } catch {
      setMessage("could not export right now.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-2">
      <button
        type="button"
        onClick={handleExport}
        disabled={pending}
        className="inline-flex w-full items-center justify-center rounded-full bg-pink-soft px-4 py-2 text-sm font-bold text-pink-dark hover:bg-pink/20 disabled:opacity-60"
      >
        {pending ? "exporting..." : "export my badges (.csv)"}
      </button>
      {message && <p className="text-xs text-muted">{message}</p>}
    </div>
  );
}
