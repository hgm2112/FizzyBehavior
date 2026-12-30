"use client";

import { useMemo, useState } from "react";
import { MonthlyWrapModal, monthKey, previousMonth } from "@/components/monthly-wrap";
import { popDayDate } from "@/lib/utils";
import type { PopLog } from "@/lib/types";

export function MonthlyWrapEntry({
  displayName,
  userId,
  logs,
}: {
  displayName: string;
  userId: string;
  logs: PopLog[];
}) {
  const [open, setOpen] = useState(false);
  const [now] = useState(() => new Date());
  const prev = useMemo(() => previousMonth(now), [now]);
  const prevKey = monthKey(prev.year, prev.month);
  const storageKey = `fizzy-wrap-viewed-${prevKey}`;
  const myLogs = useMemo(() => logs.filter((l) => l.user_id === userId), [logs, userId]);
  const [viewed, setViewed] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      return window.localStorage.getItem(storageKey) === "1";
    } catch {
      return false;
    }
  });

  const isEarlyInMonth = popDayDate(now).getDate() <= 7;
  const showTakeover = isEarlyInMonth && !viewed;

  function openWrap() {
    setOpen(true);
    try {
      window.localStorage.setItem(storageKey, "1");
    } catch {
      // ignore
    }
    setViewed(true);
  }

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-3">
        {showTakeover ? (
          <button
            type="button"
            onClick={openWrap}
            className="text-left text-sm font-semibold text-pink-dark hover:underline"
          >
            did you pop off last month? 🫧
          </button>
        ) : (
          <p className="text-sm font-semibold text-pink-dark">hi, {displayName}! 👋</p>
        )}

        <button
          type="button"
          onClick={openWrap}
          className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pink-soft/70 text-lg transition hover:bg-pink-soft"
          aria-label="open monthly wrap"
          title="monthly wrap"
        >
          <span aria-hidden="true">🫧</span>
          {showTakeover && (
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-pink ring-2 ring-[#fff7fa]" aria-label="new" />
          )}
        </button>
      </div>

      {open && (
        <MonthlyWrapModal
          year={prev.year}
          month={prev.month}
          logs={myLogs}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
