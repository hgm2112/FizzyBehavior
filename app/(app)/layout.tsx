import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ensureProfile } from "@/lib/data";
import { Nav, MobileTabBar } from "@/components/nav";

export const instant = false;

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const ctx = await ensureProfile();
  if (!ctx) redirect("/login");

  return (
    <div className="min-h-screen bg-background">
      <Nav displayName={ctx.profile.display_name} />
      <main className="mx-auto max-w-5xl px-4 py-6 pb-24 sm:pb-6">{children}</main>
      <MobileTabBar />
    </div>
  );
}
