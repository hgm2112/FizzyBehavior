"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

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

export function ExportCollectionButton({ userId }: { userId: string }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleExport() {
    setPending(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pop_logs")
        .select("flavor, drank_at, edition")
        .eq("user_id", userId)
        .order("drank_at", { ascending: true });

      if (error) {
        setMessage("could not export right now.");
        return;
      }

      const rows = data ?? [];
      const byFlavor = new Map<
        string,
        { flavor: string; times_logged: number; first_collected: string; last_logged: string; editions: Set<string> }
      >();

      for (const row of rows) {
        const flavor = String(row.flavor ?? "").trim().toLowerCase();
        if (!flavor) continue;
        const drankAt = String(row.drank_at ?? "");
        const edition = String(row.edition ?? "").trim().toLowerCase();
        const existing = byFlavor.get(flavor);
        if (!existing) {
          byFlavor.set(flavor, {
            flavor,
            times_logged: 1,
            first_collected: drankAt,
            last_logged: drankAt,
            editions: edition ? new Set([edition]) : new Set(),
          });
        } else {
          existing.times_logged += 1;
          if (drankAt && (!existing.first_collected || drankAt < existing.first_collected)) existing.first_collected = drankAt;
          if (drankAt && drankAt > existing.last_logged) existing.last_logged = drankAt;
          if (edition) existing.editions.add(edition);
        }
      }

      const list = Array.from(byFlavor.values()).sort((a, b) => {
        if (a.first_collected !== b.first_collected) return a.first_collected.localeCompare(b.first_collected);
        return a.flavor.localeCompare(b.flavor);
      });

      const header = ["flavor", "times_logged", "first_collected", "last_logged", "editions"];
      const lines = list.map((row) =>
        [
          row.flavor,
          row.times_logged,
          formatDateTime(row.first_collected),
          formatDateTime(row.last_logged),
          Array.from(row.editions).sort().join(" | "),
        ]
          .map(csvEscape)
          .join(","),
      );

      const csv = [header.join(","), ...lines].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "pop-collection.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMessage(list.length === 0 ? "no collection to export yet." : "exported! 📖");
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
        {pending ? "exporting..." : "export my collection (.csv)"}
      </button>
      {message && <p className="text-xs text-muted">{message}</p>}
    </div>
  );
}
