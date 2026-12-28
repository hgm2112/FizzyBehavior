# Sessions

Rolling journal of dev sessions — newest at top. Add an entry when wrapping
up and commit it with the session's work; git history is the source of truth
for "what changed", this is for "what's true now / what's next".

## 2026-12-28 — MVP build (scaffold + core features)

**Shipped / changed**
- Initialized Next.js (App Router) + Tailwind app and added project docs (`AGENTS.md`, `sessions.md`, `README.md`).
- Added pastel-pink theme and core UI.
- Added Supabase client helpers (browser/server/proxy) and a `proxy.ts` session-refresh hook.
- Built auth (email/password), profile + 6-character friend code, and Pop Squad join-by-code flow.
- Built pop logging (flavor, type, crispy/syrup/hit 1-10, optional photo upload or pasted URL) and today's log with daily intake color (🟢0-1 🟡2 🔴3+).
- Built squad view and basic stats (streak = days in a row with >=1 pop logged, favorite pop, top days, top times). "Time of day" uses `drank_at` (defaults to log time for now).
- Added `supabase/migrations/20261228000000_initial_schema.sql` with the database + storage/RLS setup to run in Supabase.

**Verified**
- `npm run lint` passed.
- `npm run build` passed (Next.js 16.5.3 Turbopack).

**Durable notes / decisions**
- Pop Squad is 2+ people (join by friend code), not limited to exactly 2.
- Photos support both upload (Supabase Storage) and pasted URL.
- `drank_at` defaults to log time; can become a user-picked time later.
- Open sign-up; data is only visible within a squad.

**Open / next**
- User must add Supabase env vars to `.env.local` and run `supabase/migrations/20261228000000_initial_schema.sql` in the Supabase SQL editor (and create the `pop-photos` storage bucket per the SQL notes).
- Connect the local folder to the GitHub repo and push.
- Confirm "streak" definition and whether to add a "when did you drink it?" time picker.
