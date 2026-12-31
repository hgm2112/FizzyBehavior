"use client";

import { useMemo } from "react";
import { DailyPopCheck } from "@/components/daily-pop-check";
import { dailyIntakeColor, isSameLocalDay } from "@/lib/utils";
import type { PopLog, SquadMember } from "@/lib/types";

export function TodayPopSection({
  logs,
  members,
  profileId,
  showSquad,
}: {
  logs: PopLog[];
  members: (SquadMember & { profiles: { id: string; display_name: string } })[];
  profileId: string;
  showSquad: boolean;
}) {
  const { myTodayCount, memberToday } = useMemo(() => {
    const now = new Date();
    const todayLogs = logs.filter((l) => isSameLocalDay(l.drank_at, now));
    const myCount = todayLogs.filter((l) => l.user_id === profileId).length;
    const others = members
      .filter((m) => m.user_id !== profileId)
      .map((m) => {
        const count = todayLogs.filter((l) => l.user_id === m.user_id).length;
        return { ...m, count, color: dailyIntakeColor(count) };
      });
    return { myTodayCount: myCount, memberToday: others };
  }, [logs, members, profileId]);

  return (
    <div>
      <DailyPopCheck count={myTodayCount} />

      {showSquad && memberToday.length > 0 && (
        <div className="mt-4 rounded-3xl border border-card-border bg-card px-4 py-3 shadow-sm">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">
            squad today
          </p>
          <div className="flex flex-wrap gap-2">
            {memberToday.map((m) => (
              <div
                key={m.user_id}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold ${m.color.classes}`}
              >
                <span>{m.color.emoji}</span>
                <span>{m.profiles.display_name}</span>
                <span className="font-extrabold">{m.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
