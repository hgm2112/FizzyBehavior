"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { DailyPopCheck } from "@/components/daily-pop-check";
import { PopCard } from "@/components/pop-log/pop-card";
import { isSameLocalDay, popDayDate } from "@/lib/utils";
import type { AvatarConfig, PopLog, Profile, SquadMember } from "@/lib/types";

type MemberViewModel = {
  id: string;
  name: string;
  isYou?: boolean;
  avatarConfig: AvatarConfig | null;
  todayCount: number;
  unlockedStickers: number;
  recentPops: PopLog[];
};

type Moment = {
  key: string;
  text: string;
  at: number;
};

function dotColor(count: number) {
  if (count <= 1) return "bg-green-400";
  if (count === 2) return "bg-yellow-400";
  return "bg-red-400";
}

function localWeekKey(dateStr: string) {
  const d = popDayDate(dateStr);
  // week starting Sunday (matches calendar)
  const start = new Date(d);
  start.setDate(d.getDate() - d.getDay());
  return `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`;
}

function pairKey(a: string, b: string) {
  return [a, b].sort().join("::");
}

function pairLabel(myId: string, a: { id: string; name: string }, b: { id: string; name: string }) {
  if (a.id === myId) return `you + ${b.name.toLowerCase()}`;
  if (b.id === myId) return `you + ${a.name.toLowerCase()}`;
  return `${a.name.toLowerCase()} + ${b.name.toLowerCase()}`;
}

function formatMomentTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }).toLowerCase();
}

function computeMoments(myId: string, members: { id: string; name: string }[], logs: PopLog[]): Moment[] {
  const byId = new Map(members.map((m) => [m.id, m]));
  const moments: Moment[] = [];
  const seen = new Set<string>();

  // Same-time sips: within 5 minutes, pair once per 5-min window.
  const sortedDesc = [...logs].sort((a, b) => new Date(b.drank_at).getTime() - new Date(a.drank_at).getTime());
  for (let i = 0; i < sortedDesc.length; i++) {
    for (let j = i + 1; j < sortedDesc.length; j++) {
      const a = sortedDesc[i];
      const b = sortedDesc[j];
      if (a.user_id === b.user_id) continue;
      const ta = new Date(a.drank_at).getTime();
      const tb = new Date(b.drank_at).getTime();
      const diff = Math.abs(ta - tb);
      if (diff > 5 * 60 * 1000) {
        break; // sorted desc: b gets older as j increases
      }
      const ma = byId.get(a.user_id);
      const mb = byId.get(b.user_id);
      if (!ma || !mb) continue;
      const windowKey = Math.floor(Math.min(ta, tb) / (5 * 60 * 1000));
      const key = `sip:${pairKey(a.user_id, b.user_id)}:${windowKey}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const at = Math.max(ta, tb);
      const when = formatMomentTime(at === ta ? a.drank_at : b.drank_at);
      moments.push({
        key,
        at,
        text: `${pairLabel(myId, ma, mb)} were both sipping a pop at ${when} 🫧`,
      });
    }
  }

  // Same flavor, same week: once per pair + flavor + week.
  const flavorWeek = new Map<string, { flavor: string; week: string; users: Map<string, string>; at: number }>();
  for (const log of logs) {
    const flavor = log.flavor?.trim();
    if (!flavor) continue;
    const flavorNorm = flavor.toLowerCase();
    const week = localWeekKey(log.drank_at);
    const key = `${flavorNorm}::${week}`;
    const at = new Date(log.drank_at).getTime();
    const g = flavorWeek.get(key);
    if (g) {
      if (!g.users.has(log.user_id)) g.users.set(log.user_id, log.user_id);
      if (at > g.at) g.at = at;
    } else {
      flavorWeek.set(key, { flavor: flavorNorm, week, users: new Map([[log.user_id, log.user_id]]), at });
    }
  }
  for (const g of flavorWeek.values()) {
    const userIds = Array.from(g.users.keys());
    for (let i = 0; i < userIds.length; i++) {
      for (let j = i + 1; j < userIds.length; j++) {
        const ma = byId.get(userIds[i]);
        const mb = byId.get(userIds[j]);
        if (!ma || !mb) continue;
        const key = `flavor:${pairKey(userIds[i], userIds[j])}:${g.flavor}:${g.week}`;
        if (seen.has(key)) continue;
        seen.add(key);
        moments.push({
          key,
          at: g.at,
          text: `${pairLabel(myId, ma, mb)} were both sipping ${g.flavor} this week 👯`,
        });
      }
    }
  }

  return moments.sort((a, b) => b.at - a.at).slice(0, 5);
}

export function SquadView({
  profile,
  squadId,
  members,
  logs,
  selectedId,
  totalFlavorCount,
  dietFlavorKeys,
  dietFlavorIds,
}: {
  profile: Profile;
  squadId: string | null;
  members: SquadMember[];
  logs: PopLog[];
  selectedId: string | null;
  totalFlavorCount: number;
  dietFlavorKeys: string[];
  dietFlavorIds: string[];
}) {
  const router = useRouter();

  const roster: MemberViewModel[] = useMemo(() => {
    const now = new Date();
    const source = members.length > 0
      ? members.map((m) => ({ id: m.user_id, name: m.profiles.display_name, avatarConfig: m.profiles.avatar_config }))
      : [{ id: profile.id, name: profile.display_name || "you", avatarConfig: profile.avatar_config }];

    // Ensure "you" first
    source.sort((a, b) => (a.id === profile.id ? -1 : b.id === profile.id ? 1 : a.name.localeCompare(b.name)));

    return source.map((m) => {
      const memberLogs = logs
        .filter((l) => l.user_id === m.id)
        .sort((a, b) => new Date(b.drank_at).getTime() - new Date(a.drank_at).getTime());
      const todayCount = memberLogs.filter((l) => isSameLocalDay(l.drank_at, now)).length;
      const unlockedStickers = new Set(
        memberLogs
          .map((l) => (l.flavor ?? "").trim().toLowerCase())
          .filter(Boolean),
      ).size;
      return {
        id: m.id,
        name: m.id === profile.id ? "you" : m.name,
        isYou: m.id === profile.id,
        avatarConfig: m.avatarConfig,
        todayCount,
        unlockedStickers,
        recentPops: memberLogs.slice(0, 10),
      };
    });
  }, [members, logs, profile.id, profile.display_name, profile.avatar_config]);

  const moments = useMemo(() => {
    if (!squadId || members.length < 2) return [] as Moment[];
    const memberNames = members.map((m) => ({ id: m.user_id, name: m.profiles.display_name || "friend" }));
    return computeMoments(profile.id, memberNames, logs);
  }, [squadId, members, logs, profile.id]);

  const collectionMeter = useMemo(() => {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    const dietIdSet = new Set(dietFlavorIds);
    const dietNameSet = new Set(dietFlavorKeys);
    const flavorKey = (l: PopLog) => (l.flavor_id ?? l.flavor ?? "").trim().toLowerCase();
    const isDietLog = (l: PopLog) => {
      if (l.flavor_id && dietIdSet.size > 0) return dietIdSet.has(l.flavor_id);
      const name = (l.flavor ?? "").trim().toLowerCase();
      return name ? dietNameSet.has(name) : false;
    };
    const union = new Set<string>();
    const perPersonAllTime = new Map<string, Set<string>>();
    const perPersonMonth = new Map<string, Set<string>>();

    for (const m of roster) {
      perPersonAllTime.set(m.id, new Set());
      perPersonMonth.set(m.id, new Set());
    }

    for (const l of logs) {
      const key = flavorKey(l);
      if (!key || !isDietLog(l)) continue;
      union.add(key);
      perPersonAllTime.get(l.user_id)?.add(key);
      const d = popDayDate(l.drank_at);
      if (d.getFullYear() === year && d.getMonth() === month) {
        perPersonMonth.get(l.user_id)?.add(key);
      }
    }

    const perPerson = roster.map((m) => ({
      id: m.id,
      name: m.isYou ? "you" : m.name.toLowerCase(),
      unlocked: perPersonAllTime.get(m.id)?.size ?? 0,
      monthFinds: perPersonMonth.get(m.id)?.size ?? 0,
      avatarConfig: m.avatarConfig,
      isYou: !!m.isYou,
    }));

    const leaderboard = [...perPerson].sort((a, b) => b.monthFinds - a.monthFinds || a.name.localeCompare(b.name));
    return { unionCount: union.size, perPerson, leaderboard };
  }, [logs, roster, dietFlavorIds, dietFlavorKeys]);

  const selected = roster.find((m) => m.id === selectedId) ?? null;

  if (selected) {
    return <MemberView member={selected} onBack={() => router.push("/squad")} />;
  }

  if (!squadId) {
    return <EmptySquadState />;
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-3xl border border-card-border bg-card px-6 py-5 shadow-sm">
        <h1 className="text-2xl font-extrabold text-foreground">your pop squad 💗</h1>
        <p className="mt-1 text-sm text-muted">tap someone to see their pop day.</p>

        <div className="mt-5 -mx-1 flex gap-4 overflow-x-auto px-1 pb-2">
          {roster.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => router.push(`/squad?member=${encodeURIComponent(member.id)}`)}
              className="flex w-24 shrink-0 flex-col items-center rounded-2xl border border-card-border bg-background px-3 py-4 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative">
                <div className="rounded-full border-2 border-white shadow-sm">
                  <Avatar config={member.avatarConfig} size={64} />
                </div>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-white ${dotColor(member.todayCount)}`}
                  aria-label={`${member.todayCount} pops today`}
                  title={`${member.todayCount} pops today`}
                />
              </div>
              <p className="mt-3 w-full truncate text-sm font-extrabold text-foreground">
                {member.isYou ? "you" : member.name.toLowerCase()}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">
                {member.todayCount} today
              </p>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-card-border bg-card px-6 py-5 shadow-sm">
        <h2 className="text-lg font-extrabold text-foreground">squad moments 🫧</h2>
        <p className="mt-1 text-sm text-muted">little shared pop moments.</p>

        {moments.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-card-border bg-background px-4 py-6 text-center">
            <p className="text-sm text-foreground">no shared moments yet — log a pop around the same time as your friend! 🫧</p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {moments.map((m) => (
              <MomentRow key={m.key} text={m.text} />
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-card-border bg-card px-6 py-5 shadow-sm">
        <h2 className="text-lg font-extrabold text-foreground">squad collection 📖</h2>
        <p className="mt-1 text-sm text-muted">everything your squad has found together.</p>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-semibold text-foreground">
              {totalFlavorCount > 0 && collectionMeter.unionCount >= totalFlavorCount
                ? "squad complete 🎉 you've found every pop"
                : `together you've unlocked ${collectionMeter.unionCount} of ${totalFlavorCount} diet flavors 🥤`}
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-pink-soft/70">
            <div
              className="h-full rounded-full bg-pink transition-all"
              style={{ width: `${totalFlavorCount > 0 ? Math.min(100, (collectionMeter.unionCount / totalFlavorCount) * 100) : 0}%` }}
            />
          </div>
          <p className="mt-3 text-[11px] text-muted">
            {collectionMeter.perPerson.map((p, i) => (
              <span key={p.id}>
                {i > 0 ? " · " : ""}
                <span className="font-semibold text-foreground/80">{p.name}</span> {p.unlocked}
              </span>
            ))}
          </p>
        </div>
      </section>

      <section className="rounded-3xl border border-card-border bg-card px-6 py-5 shadow-sm">
        <h2 className="text-lg font-extrabold text-foreground">most adventurous this month 🏆</h2>
        <p className="mt-1 text-sm text-muted">who&apos;s finding the most flavors this month.</p>

        {collectionMeter.leaderboard.every((p) => p.monthFinds === 0) ? (
          <div className="mt-4 rounded-2xl border border-dashed border-card-border bg-background px-4 py-5 text-center">
            <p className="text-sm text-foreground">new month, fresh shelves 🥤</p>
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {(() => {
              let lastCount: number | null = null;
              let lastRank = 0;
              return collectionMeter.leaderboard.map((p, index) => {
                if (lastCount === null || p.monthFinds !== lastCount) {
                  lastRank = index + 1;
                  lastCount = p.monthFinds;
                }
                return (
                  <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-pink-soft/30 px-3 py-2">
                    <span className="w-5 text-center text-xs font-extrabold text-pink-dark">{lastRank}</span>
                    <div className="rounded-full border-2 border-white shadow-sm">
                      <Avatar config={p.avatarConfig} size={34} />
                    </div>
                    <p className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                      {p.name}
                      {lastRank === 1 && p.monthFinds > 0 ? " 🏆" : ""}
                    </p>
                    <p className="text-xs font-bold text-muted">{p.monthFinds} find{p.monthFinds === 1 ? "" : "s"}</p>
                  </div>
                );
              });
            })()}
          </div>
        )}
      </section>


    </div>
  );
}

function MomentRow({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-pink-soft/40 px-4 py-3">
      <span className="mt-0.5 text-sm">💞</span>
      <p className="text-sm text-foreground">{text}</p>
    </div>
  );
}

function MemberView({ member, onBack }: { member: MemberViewModel; onBack: () => void }) {
  const [avatarOpen, setAvatarOpen] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="text-sm font-semibold text-pink-dark hover:underline"
        >
          ← back to squad
        </button>
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setAvatarOpen(true)}
            className="rounded-full border-2 border-white shadow-sm transition hover:scale-[1.03]"
            aria-label={`open ${member.name}'s avatar`}
            title="tap to enlarge"
          >
            <Avatar config={member.avatarConfig} size={52} />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-foreground">{member.name}</h1>
          </div>
        </div>
      </div>

      <DailyPopCheck count={member.todayCount} />

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold text-foreground">their recent pops</h2>
        {member.recentPops.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-card-border bg-card px-8 py-6 text-center">
            <div className="text-4xl">🫧</div>
            <p className="mt-2 font-bold text-foreground">no pops logged yet 🥤</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {member.recentPops.map((pop) => (
              <PopCard key={pop.id} pop={pop} showOwner={false} canDelete={false} mediaStyle="sticker" />
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-card-border bg-card px-5 py-4 shadow-sm">
        <p className="text-sm text-foreground">
          they&apos;ve unlocked {member.unlockedStickers} stickers 📖
        </p>
        <Link href={member.isYou ? "/collection" : `/collection?user=${member.id}`} className="mt-2 inline-block text-sm font-semibold text-pink-dark hover:underline">
          {member.isYou ? "see your collection →" : "see their collection →"}
        </Link>
      </section>

      {avatarOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setAvatarOpen(false)}
          role="dialog"
          aria-label={`${member.name}'s avatar`}
        >
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setAvatarOpen(false)}
              className="absolute -top-3 -right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-bold text-foreground shadow"
              aria-label="close avatar"
            >
              ✕
            </button>
            <div className="rounded-full border-4 border-white bg-pink-soft p-2 shadow-xl">
              <Avatar config={member.avatarConfig} size={220} />
            </div>
            <p className="mt-3 text-center text-sm font-bold text-white">{member.name}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptySquadState() {
  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-3xl border border-card-border bg-card px-6 py-10 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-pink-soft text-3xl">
          💞
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-foreground">no squad yet 🫧</h1>
        <p className="mt-2 text-sm text-muted">invite a friend to see each other&apos;s pops!</p>
        <Link
          href="/settings"
          className="mt-5 inline-block rounded-full bg-pink px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-pink-dark"
        >
          go to settings to invite →
        </Link>
      </section>
    </div>
  );
}
