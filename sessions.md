# Sessions

Rolling journal of dev sessions — newest at top. Add an entry when wrapping
up and commit it with the session's work; git history is the source of truth
for "what changed", this is for "what's true now / what's next".


## 2027-01-01 — comments, temp tags, exports, nav icons, fixes

**Shipped / changed**
- Squad feed comments: visible by default, per-pop collapse memory (auto-opens on new comment), hidden empty comment box, relative timestamps, live refresh for comments/likes, and fixed server feed loading so comments/likes don’t get silently dropped.
- Pop temp tag: optional temp selector on log/edit (warm/room/cool/chilled/frozen, defaults to chilled), shown on cards/history, with 3 temp badges (`brain freeze`, `room temp rebel`, `perfect chill` every 15 chilled).
- Exports: CSV export now includes temp/edition/notes and added separate badges + collection CSV exports (collection includes first collected date).
- UI/polish: custom home/stats/squad nav SVG icons, tappable squad-today pills to member page, pop card location/date layout tweak, smaller rating pills, tighter log-form spacing, and settings copy update.

**Verified**
- `npm run lint` and `npx tsc --noEmit` passed during work (spot checks per change).
- `npm run build` not rerun in this session.

**Durable notes / decisions**
- Comment/like live updates rely on Supabase realtime publication for `pop_comments` and `pop_likes` (migration added).
- Pop temp is stored as `pop_logs.temp` (`warm|room|cool|chilled|frozen`); it does not affect crispy/syrup/hit or badge math except the temp badges.

**Open / next**
- Confirm Supabase has migrations `20261231000012_pop_temp.sql` and `20261231000013_realtime_comments_likes.sql` run (temp migration was run; realtime migration was run per chat).
- Manual mobile smoke test: comment live updates (two devices), temp picker/save/edit, export buttons, and nav icons.
## 2026-12-31 — feed/social, pop editing, ratings, squad cards, polish

**Shipped / changed**
- Squad feed/home: likes + comments on squad pop posts, tappable pop photos + squad avatars (lightbox), delete confirmation, cleaner card layout, and `add a past pop` link back under the log form.
- Pop logging: lowercase pop/spot names, optional `edition` (`diet coke (christmas)` style), cute type icon picker (can/fountain/glass/plastic), notes (📝 popup in feed), and bubble rating sliders (crispy/syrup/hit with 0.5 steps).
- Editing: pops can be edited. Normal (live-logged) pops can’t change time/ratings; backfilled pops can change time but not ratings. Backfilled timestamps are treated as guesses, so time-based badges are suppressed for backfilled pops (create/edit). Badge checks re-run on edit.
- Stats/collection: combined calendar + pop history into one card per person, centered expanded rating pills, and fixed “see full collection” to open the correct squad member’s collection.
- Squad/home: fixed live-site “today’s pop check” counts (browser-local time), combined home pop check + squad today into one card, added squad collection meter (diet/zero-sugar flavors only) + monthly “most adventurous” leaderboard, and reordered squad moments.
- Other polish: holiday greetings on home, glass bottle artwork, avatar updates, small mobile fixes (rating tap scroll jump, note popup).

**Verified**
- `npm run lint` and `npx tsc --noEmit` passed during work (spot checks per change).
- `npm run build` not rerun in this session.

**Durable notes / decisions**
- Pop day boundary is 4:00am (`drank_at`); late-night 12:00–3:59am counts as previous day.
- Backfilled (`is_backfill=true`) pops never award time-based badges: streak, night owl, early bird, weekend warrior, bestie bubbles, super bestie bubbles, taste twins, four seasons, the relapse, the habit, dry spell, the drought. Non-time badges still evaluate.
- Editions are separate from flavor (`flavor` + optional `edition`); display as `flavor (edition)`.
- Squad collection/leaderboard count only `pop_flavors.is_diet = true`.
- Rating sliders now allow 0.5–10; DB must allow half steps.

**Open / next**
- Confirm Supabase has all recent migrations run: `20261231000005_pop_likes_comments.sql`, `20261231000006_pop_edition.sql`, `20261231000007_pop_is_backfill.sql`, `20261231000008_rating_half_steps.sql`, `20261231000009_rating_allow_half_min.sql`, `20261231000010_pop_notes.sql`, `20261231000011_pop_flavors_is_diet.sql`.
- Consider a quick manual smoke test on mobile (notes popup, bubble ratings, edit/backfill, squad collection counts).

## 2026-12-28 — UI polish + stats revamp + flavor dictionary

**Shipped / changed**
- Refreshed branding/UI: split/updated banner assets, blue accent borders, tighter spacing, updated today’s pop check card (green/yellow/red states, static icon, friendly messages), and small mobile/header/feed fixes.
- Revamped Stats page with a 3-tab view: `highlights`, `ratings`, `calendar` (month nav shared for squad). Ratings now includes vibe averages, fizz trend (SVG), top flavors, flops, type winner, and squad comparison; highlights/calendar show mock preview when there’s no real data yet.
- Added Global Pop Dictionary (`pop_flavors`) migration and switched pop logging to a searchable flavor picker (case-insensitive, must pick from list, can add a new flavor to the shared list). New logs save `flavor_id` + canonical `flavor`.

**Verified**
- `npm run lint` passed.
- `npm run build` passed.

**Durable notes / decisions**
- Flavor names are normalized through `pop_flavors` (case-insensitive) to avoid duplicate stats.
- Fizz trend is based on `hit` score (daily avg) over recent logged days; not flavor-specific.
- Some stats views use mock preview when no real logs exist yet.

**Open / next**
- Confirm real-data wiring for ratings/calendar once enough logs exist (replace mock previews where appropriate).
- Decide/define what `crispy`, `syrup`, and `hit` mean for consistent rating.
- Decide whether to add a user-picked “when did you drink it?” time (currently uses log time).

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
