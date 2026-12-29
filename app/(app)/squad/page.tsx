export const instant = false;

export default function SquadPage() {
  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-3xl border border-card-border bg-card px-6 py-10 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-pink-soft text-3xl">
          💞
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-foreground">your pop squad 🫧</h1>
        <p className="mt-2 text-sm text-muted">your squad roster will live here soon!</p>
      </section>
    </div>
  );
}
