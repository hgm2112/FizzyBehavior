"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DailyPopCheck } from "@/components/daily-pop-check";
import { dailyIntakeColor, isSameLocalDay } from "@/lib/utils";
import type { PopLog, SquadMember } from "@/lib/types";

type MemberToday = (SquadMember & { profiles: { id: string; display_name: string } }) & {
  count: number;
  color: ReturnType<typeof dailyIntakeColor>;
};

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
  const [myTodayCount, setMyTodayCount] = useState(0);
  const [memberToday, setMemberToday] = useState<MemberToday[]>([]);

  useEffect(() => {
    const now = new Date();
    const todayLogs = logs.filter((l) => isSameLocalDay(l.drank_at, now));
    const myCount = todayLogs.filter((l) => l.user_id === profileId).length;
    const others = members
      .filter((m) => m.user_id !== profileId)
      .map((m) => {
        const count = todayLogs.filter((l) => l.user_id === m.user_id).length;
        return { ...m, count, color: dailyIntakeColor(count) };
      });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- compute local-day counts after mount to avoid server timezone mismatch
    setMyTodayCount(myCount);
    setMemberToday(others);
  }, [logs, members, profileId]);

  return (
    <section className="rounded-3xl border border-card-border bg-white px-5 py-4 shadow-sm">
      <DailyPopCheck count={myTodayCount} embedded />

      {showSquad && memberToday.length > 0 && (
        <div className="mt-5 border-t border-card-border pt-4">
          <p className="mb-3 text-center text-xs font-bold uppercase tracking-wide text-muted">
            squad today
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {memberToday.map((m) => (
              <Link
                key={m.user_id}
                href={`/squad?member=${encodeURIComponent(m.user_id)}`}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold transition hover:brightness-95 active:scale-[0.98] ${m.color.classes}`}
              >
                <span>{m.color.emoji}</span>
                <span>{m.profiles.display_name}</span>
                <span className="font-extrabold">{m.count}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
