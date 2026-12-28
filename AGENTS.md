<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project agent guide

## Project snapshot
- **What this project is:** A small passion project for a friend group ("Pop Squad") to track daily pop intake with fun, specific metrics and shared stats.
- **Stack:** Next.js (App Router), React, Tailwind CSS, Supabase (Auth, Database, Storage).
- **Key folders:** `app/` (routes), `components/` (feature-grouped UI), `lib/` (shared logic and Supabase client), `supabase/migrations/` (database schema).
- **How to run locally:** `npm install` then `npm run dev`
- **How to check work:** `npm run lint` and `npm run build`

## Current status (keep short)
- **Goal:** MVP — auth, Pop Squad join-by-code, pop logging (with photo upload or URL), shared squad view, and basic stats.
- The full session journal lives in `sessions.md` (newest at top). Keep this file for standing rules + current pointers; don't re-add dated session archives here.

## Durable notes (things that must stay true)
- **Design Theme:** Pastel pink, cutesy, fun, and NOT too wordy. Use rounded corners, soft shadows, and playful emojis.
- **Data Model:** Each pop entry includes: Date/time (`drank_at`, defaults to log time), Flavor, Type (Can, Fountain, Bottle), Crispy Scale (1-10), Syrup Scale (1-10), Hit Scale (1-10), and an optional Image (upload to Supabase Storage or a pasted URL).
- **Daily Intake Scale:** Visual indicator for daily pop count: Green (0-1), Yellow (2), Red (3+).
- **Multi-user / Pop Squad:** Designed for a small friend group (2+ people). People join a squad using a 6-character friend code. Squad members can view each other's logs and aggregate stats (streaks, favorite pop, top days/times). No one outside a squad can see its data.
- **Naming:** Always refer to the beverage as "pop", never "soda" or "coke" (unless it's the specific flavor name like "Diet Coke").
- **Time:** "Time of day" stats use `drank_at` (currently set to log time by default; may become a user-picked time later).

## Safety: destructive and irreversible actions
Before taking any destructive or irreversible action, you MUST get the user's explicit confirmation that clearly states the action and its scope. Do not proceed on assumptions.

Destructive/irreversible actions include (but are not limited to):
- Deleting user accounts/auth users, profiles, or identity records
- Deleting or wiping application data (rows/records), especially in bulk or for an entire user/account
- Dropping/truncating tables or schemas, running destructive migrations, or removing production/stored data
- Any operation that cannot be reliably undone

When requesting confirmation:
- State exactly what will be deleted/changed, for whom/which target (and which environment), and that it is permanent/irreversible (and whether backups exist, if known).
- Treat different scopes as different actions (e.g. “delete this user’s app data” vs “delete the account/auth user”) and confirm each separately if both apply.
- Wait for an explicit “yes/proceed” to that specific scope before acting. If intent is ambiguous, ask instead of guessing.

## How to explain changes (novice-friendly)
When you finish work or answer questions, include a short **plain-English summary** first (2–5 sentences) for someone who isn't technical:
- Say **what changed** in everyday words (what the app can do now).
- Say **exactly what I need to do next**, if anything — be specific and spell it out (exact steps/clicks/command). If I don't need to do anything, say that clearly.
- Avoid jargon and long technical run-downs. If technical details are needed, put them **after** the simple summary under a separate “Details (optional)” heading.
