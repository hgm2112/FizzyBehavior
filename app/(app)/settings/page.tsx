import { connection } from "next/server";
import { getMySquad } from "@/lib/data";
import { SquadJoinForm } from "@/components/squad-join-form";
import { NameForm } from "@/components/name-form";
import { CopyCodeButton } from "@/components/copy-code-button";
import { BackButton } from "@/components/back-button";
import { AvatarEditor } from "@/components/avatar-editor";
import { ExportPopsButton } from "@/components/export-pops-button";
import { ExportBadgesButton } from "@/components/export-badges-button";
import { ExportCollectionButton } from "@/components/export-collection-button";
import type { Profile } from "@/lib/types";

export const instant = false;

type SettingsData =
  | { ok: true; profile: Profile }
  | { ok: false; message: string };

async function loadSettingsData(): Promise<SettingsData> {
  try {
    await connection();
    const ctx = await getMySquad();
    if (!ctx) return { ok: false, message: "Could not load your profile. Try refreshing." };
    return { ok: true, profile: ctx.profile };
  } catch (err) {
    console.error("SettingsPage load error:", err);
    return { ok: false, message: err instanceof Error ? err.message : "Unknown error" };
  }
}

export default async function SettingsPage() {
  const data = await loadSettingsData();

  if (!data.ok) {
    return (
      <div className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-lg font-extrabold text-foreground">something went wrong loading settings</p>
        <pre className="mt-3 overflow-auto rounded-2xl bg-pink-soft p-4 text-xs text-foreground">{data.message}</pre>
      </div>
    );
  }

  const { profile } = data;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <BackButton />
        <h1 className="mt-2 text-2xl font-extrabold text-foreground">settings</h1>
        <p className="mt-1 text-sm text-muted">your account + squad stuff.</p>
      </div>

      <section className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-sm font-semibold text-pink-dark">your avatar 🫧</p>
        <h2 className="mt-1 text-xl font-extrabold text-foreground">make it cute</h2>
        <p className="mt-2 text-sm text-muted">pick a pop can, bubble, star, or mermer — then make it yours.</p>
        <div className="mt-5">
          <AvatarEditor userId={profile.id} initialConfig={profile.avatar_config} />
        </div>
      </section>

      <section className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-sm font-semibold text-pink-dark">your account 💌</p>
        <h2 className="mt-1 text-xl font-extrabold text-foreground">friend code & name</h2>
        <p className="mt-2 text-sm text-muted">
          share your friend code so someone can join your squad. if they&apos;re already in a squad, you&apos;ll join theirs.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="min-w-0 rounded-2xl bg-pink-soft p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">your friend code</p>
            <p className="mt-2 break-all text-2xl font-extrabold tracking-[0.12em] text-pink-dark sm:text-3xl sm:tracking-[0.2em]">
              {profile.friend_code}
            </p>
            <p className="mt-2 text-xs text-muted">share this with a friend 💌</p>
            <CopyCodeButton code={profile.friend_code} />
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
        <p className="mt-1 text-sm text-muted">got a friend&apos;s code? pop it in here.</p>
        <div className="mt-4 max-w-sm">
          <SquadJoinForm />
        </div>
      </section>

      <section className="rounded-3xl border border-card-border bg-card px-6 py-4 shadow-sm">
        <p className="text-sm font-semibold text-pink-dark">your data 📄</p>
        <h2 className="mt-1 text-lg font-extrabold text-foreground">export your stuff</h2>
        <p className="mt-2 text-sm text-muted">download your pop logs, badges, or collection as a spreadsheet (csv).</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <ExportPopsButton userId={profile.id} />
          <ExportBadgesButton userId={profile.id} />
          <ExportCollectionButton userId={profile.id} />
        </div>
      </section>
    </div>
  );
}
