import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function Home() {
  await connection();
  const hasEnv =
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!hasEnv) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="text-6xl">🥤</div>
        <h1 className="text-3xl font-extrabold text-pink-dark">Fizzy Behavior</h1>
        <p className="max-w-md text-muted">
          Almost ready! Add your Supabase keys to <code className="rounded bg-pink-soft px-2 py-1">.env.local</code> and restart the app.
        </p>
        <p className="text-sm text-muted">See README.md for the exact steps.</p>
      </main>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect("/home");
  redirect("/login");
}
