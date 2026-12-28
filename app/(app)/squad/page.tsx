import { connection } from "next/server";
import { getMySquad } from "@/lib/data";
import { SquadJoinForm } from "@/components/squad-join-form";
import { NameForm } from "@/components/name-form";
import type { Profile, SquadMember } from "@/lib/types";

export const instant = false;

type SquadData =
  | { ok: true; profile: Profile; squadId: string | null; members: SquadMember[] }
  | { ok: false; message: string };

async function loadSquadData(): Promise<SquadData> {
  try {
    await connection();
    const ctx = await getMySquad();
    if (!ctx) return { ok: false, message: "Could not load your profile. Try refreshing." };
    return { ok: true, profile: ctx.profile, squadId: ctx.squadId, members: ctx.members };
  } catch (err) {
    console.error("SquadPage load error:", err);
    return { ok: false, message: err instanceof Error ? err.message : "Unknown error" };
  }
}

export default async function SquadPage() {
  const data = await loadSquadData();

  if (!data.ok) {
    return (
      <div className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-lg font-extrabold text-foreground">Something went wrong loading this page</p>
        <pre className="mt-3 overflow-auto rounded-2xl bg-pink-soft p-4 text-xs text-foreground">{data.message}</pre>
      </div>
    );
  }

  const { profile, squadId, members } = data;

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-sm font-semibold text-pink-dark">your pop squad 💞</p>
        <h1 className="mt-1 text-2xl font-extrabold text-foreground">
          {squadId ? "squad vibes" : "find your squad"}
        </h1>
        <p className="mt-2 text-sm text-muted">
          Share your friend code so someone can join your squad. If they&apos;re already in a squad, you&apos;ll join theirs.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="min-w-0 rounded-2xl bg-pink-soft p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">your friend code</p>
            <p className="mt-2 break-all text-2xl font-extrabold tracking-[0.12em] text-pink-dark sm:text-3xl sm:tracking-[0.2em]">
              {profile.friend_code}
            </p>
            <p className="mt-2 text-xs text-muted">share this with a friend 💌</p>
          </div>

          <div className="min-w-0 rounded-2xl border border-card-border bg-background p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">your name</p>
            <p className="mt-2 break-words text-lg font-extrabold text-foreground">{profile.display_name}</p>
            <div className="mt-3">
              <NameForm currentName={profile.display_name} />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <h2 className="text-lg font-extrabold text-foreground">join a squad</h2>
        <p className="mt-1 text-sm text-muted">Got a friend&apos;s code? Pop it in here.</p>
        <div className="mt-4 max-w-sm">
          <SquadJoinForm />
        </div>
      </section>

      <section className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <h2 className="text-lg font-extrabold text-foreground">
          {squadId ? "your squad members" : "no squad yet"}
        </h2>
        {!squadId ? (
          <p className="mt-2 text-sm text-muted">
            Once you join a squad, everyone in it will show up here.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {members.map((m) => (
              <li
                key={m.user_id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-card-border bg-background px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-soft text-lg">
                    {m.user_id === profile.id ? "🌸" : "🫧"}
                  </div>
                  <div className="min-w-0">
                    <p className="break-words font-bold text-foreground">
                      {m.profiles.display_name}
                      {m.user_id === profile.id && (
                        <span className="ml-2 text-xs font-semibold text-muted">(you)</span>
                      )}
                    </p>
                    <p className="text-xs text-muted">code: {m.profiles.friend_code}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
