"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

function csvEscape(value: string | number | null | undefined) {
  const s = value === null || value === undefined ? "" : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function ExportPopsButton({ userId }: { userId: string }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleExport() {
    setPending(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pop_logs")
        .select("drank_at, flavor, edition, type, location, temp, crispy, syrup, hit, notes")
        .eq("user_id", userId)
        .order("drank_at", { ascending: false });

      if (error) {
        setMessage("could not export right now.");
        return;
      }

      const rows = data ?? [];
      const header = ["date", "time", "flavor", "edition", "type", "location", "temp", "crispy", "syrup", "hit", "notes"];
      const lines = rows.map((row) => {
        const d = new Date(row.drank_at as string);
        const date = d.toLocaleDateString(undefined, { year: "numeric", month: "2-digit", day: "2-digit" });
        const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
        const location = (row.location as string | null)?.trim().toLowerCase() === "home" ? "" : (row.location as string | null) ?? "";
        return [
          date,
          time,
          (row.flavor as string | null) ?? "",
          (row.edition as string | null) ?? "",
          (row.type as string | null) ?? "",
          location,
          (row.temp as string | null) ?? "",
          row.crispy as number,
          row.syrup as number,
          row.hit as number,
          (row.notes as string | null) ?? "",
        ].map(csvEscape).join(",");
      });

      const csv = [header.join(","), ...lines].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "pop-history.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMessage(rows.length === 0 ? "no pops to export yet." : "exported! 📄");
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
        {pending ? "exporting..." : "export my pops (.csv)"}
      </button>
      {message && <p className="text-xs text-muted">{message}</p>}
    </div>
  );
}
