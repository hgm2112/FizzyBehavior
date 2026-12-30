"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { DailyPopCheck } from "@/components/daily-pop-check";
import { PopCard } from "@/components/pop-log/pop-card";
import type { AvatarConfig, PopLog, Profile } from "@/lib/types";

type MockMember = {
  id: string;
  name: string;
  isYou?: boolean;
  avatarConfig: AvatarConfig;
  todayCount: number;
  unlockedStickers: number;
  recentPops: PopLog[];
};

function dotColor(count: number) {
  if (count <= 1) return "bg-green-400";
  if (count === 2) return "bg-yellow-400";
  return "bg-red-400";
}

function makePop(partial: Partial<PopLog> & Pick<PopLog, "id" | "user_id" | "flavor" | "type" | "drank_at" | "crispy" | "syrup" | "hit">): PopLog {
  return {
    squad_id: "mock-squad",
    flavor_id: null,
    location: null,
    location_id: null,
    image_url: null,
    created_at: partial.drank_at,
    ...partial,
  };
}

export function SquadView({ profile }: { profile: Profile }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showEmpty, setShowEmpty] = useState(false);

  const members: MockMember[] = useMemo(() => {
    const youAvatar: AvatarConfig = profile.avatar_config ?? {
      type: "can",
      color: "#F4C6D7",
      eyeColor: "#5C3B3B",
      mouthColor: "#8B4A5E",
    };

    const base = new Date("2026-12-29T12:00:00");
    const todayAt = (h: number, m: number) => {
      const d = new Date(base);
      d.setHours(h, m, 0, 0);
      return d.toISOString();
    };
    const yesterdayAt = (h: number, m: number) => {
      const d = new Date(base);
      d.setDate(d.getDate() - 1);
      d.setHours(h, m, 0, 0);
      return d.toISOString();
    };

    return [
      {
        id: "you",
        name: "you",
        isYou: true,
        avatarConfig: youAvatar,
        todayCount: 1,
        unlockedStickers: 8,
        recentPops: [
          makePop({
            id: "you-1",
            user_id: "you",
            flavor: "coke zero",
            type: "Can",
            drank_at: todayAt(20, 12),
            crispy: 8,
            syrup: 4,
            hit: 9,
            image_url: "/cokezero1.jpg",
          }),
          makePop({
            id: "you-2",
            user_id: "you",
            flavor: "sprite zero",
            type: "Fountain",
            drank_at: yesterdayAt(14, 30),
            crispy: 9,
            syrup: 6,
            hit: 8,
            location: "mcdonald's",
          }),
        ],
      },
      {
        id: "anna",
        name: "anna",
        avatarConfig: { type: "star", color: "#F4C6D7", eyeColor: "#9B7DFF", mouthColor: "#F06C9B" },
        todayCount: 2,
        unlockedStickers: 12,
        recentPops: [
          makePop({
            id: "anna-1",
            user_id: "anna",
            flavor: "coke zero",
            type: "Can",
            drank_at: todayAt(20, 12),
            crispy: 8,
            syrup: 4,
            hit: 9,
          }),
          makePop({
            id: "anna-2",
            user_id: "anna",
            flavor: "dr pepper",
            type: "Fountain",
            drank_at: todayAt(13, 5),
            crispy: 7,
            syrup: 8,
            hit: 10,
            location: "qt",
          }),
          makePop({
            id: "anna-3",
            user_id: "anna",
            flavor: "diet coke",
            type: "Glass Bottle",
            drank_at: yesterdayAt(18, 40),
            crispy: 7,
            syrup: 5,
            hit: 8,
          }),
        ],
      },
      {
        id: "amy",
        name: "amy",
        avatarConfig: { type: "bubble", color: "#BFE8D5", eyeColor: "#59B8FF", mouthColor: "#63D2A3" },
        todayCount: 3,
        unlockedStickers: 5,
        recentPops: [
          makePop({
            id: "amy-1",
            user_id: "amy",
            flavor: "dr pepper",
            type: "Can",
            drank_at: todayAt(15, 2),
            crispy: 6,
            syrup: 9,
            hit: 9,
          }),
          makePop({
            id: "amy-2",
            user_id: "amy",
            flavor: "root beer",
            type: "Fountain",
            drank_at: todayAt(12, 10),
            crispy: 8,
            syrup: 8,
            hit: 7,
          }),
          makePop({
            id: "amy-3",
            user_id: "amy",
            flavor: "fanta orange",
            type: "Can",
            drank_at: todayAt(9, 45),
            crispy: 7,
            syrup: 9,
            hit: 8,
          }),
        ],
      },
    ];
  }, [profile.avatar_config]);

  const selected = members.find((m) => m.id === selectedId) ?? null;

  if (selected) {
    return <MemberView member={selected} onBack={() => setSelectedId(null)} />;
  }

  if (showEmpty) {
    return <EmptySquadState onShowMock={() => setShowEmpty(false)} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-3xl border border-card-border bg-card px-6 py-5 shadow-sm">
        <h1 className="text-2xl font-extrabold text-foreground">your pop squad 💗</h1>
        <p className="mt-1 text-sm text-muted">tap someone to see their pop day.</p>

        <div className="mt-5 -mx-1 flex gap-4 overflow-x-auto px-1 pb-2">
          {members.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => setSelectedId(member.id)}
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
                {member.isYou ? "you" : member.name}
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

        <div className="mt-4 space-y-3">
          <Moment text="you + anna both logged a pop at 8:12pm 🫧" />
          <Moment text="you + amy tried dr pepper the same week 👯" />
          <Moment text="anna + amy were both sipping at 2:05pm 🫧" />
        </div>
      </section>

      <div className="flex items-center justify-center gap-3 text-[11px] text-muted">
        <span>(mock preview)</span>
        <button type="button" onClick={() => setShowEmpty(true)} className="font-semibold text-pink-dark hover:underline">
          preview empty state
        </button>
      </div>
    </div>
  );
}

function Moment({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-pink-soft/40 px-4 py-3">
      <span className="mt-0.5 text-sm">💞</span>
      <p className="text-sm text-foreground">{text}</p>
    </div>
  );
}

function MemberView({ member, onBack }: { member: MockMember; onBack: () => void }) {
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
          <div className="rounded-full border-2 border-white shadow-sm">
            <Avatar config={member.avatarConfig} size={52} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-foreground">{member.name}</h1>
            <p className="text-sm text-muted">{member.isYou ? "that's you!" : "squad member"}</p>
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
        <Link href="/collection" className="mt-2 inline-block text-sm font-semibold text-pink-dark hover:underline">
          {member.isYou ? "see your collection →" : "see their collection →"}
        </Link>
        {!member.isYou && (
          <p className="mt-1 text-[11px] text-muted">(your collection for now — friend collections coming soon)</p>
        )}
      </section>
    </div>
  );
}

function EmptySquadState({ onShowMock }: { onShowMock: () => void }) {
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
      <button type="button" onClick={onShowMock} className="text-center text-[11px] font-semibold text-pink-dark hover:underline">
        back to mock preview
      </button>
    </div>
  );
}
