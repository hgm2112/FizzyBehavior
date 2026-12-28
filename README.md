# 🥤 Fizzy Behavior

A small, cutesy passion project for a friend group ("Pop Squad") to track daily pop intake.

## ✨ Features
- **Daily Logging:** Record a pop with Date/time, Flavor, Type (Can, Fountain, Bottle), and rate it on the Crispy, Syrup, and Hit scales (each out of 10).
- **Pop Photos:** Add a photo by uploading it or pasting an image link.
- **Daily Intake Scale:** A quick visual check: 🟢 Green (0-1), 🟡 Yellow (2), 🔴 Red (3+).
- **Pop Squad:** Join friends with a 6-character friend code and see each other's pop logs.
- **Shared Stats:** Per person — current streak (days in a row with a pop logged), all-time favorite pop, and top days/times for pop consumption.

## 🎨 Theme
Pastel pink, cutesy, fun, and minimal text. Rounded corners, soft vibes.

## 🛠️ Tech Stack
- **Framework:** Next.js (App Router)
- **Styling:** Tailwind CSS
- **Backend:** Supabase (Authentication, Database, Image Storage)

## 🚀 Getting Started
1. Clone the repository and open this folder.
2. Run `npm install` to install dependencies.
3. Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (Find these in Supabase → Project Settings → API.)
4. In Supabase, open the **SQL Editor** and run the contents of `supabase/migrations/20261228000000_initial_schema.sql`. This creates the tables and the storage rules for pop photos.
5. In Supabase → **Authentication** → **Providers**, make sure Email is enabled. (For easy local testing you can turn off "Confirm email" in Auth settings; turn it back on if you want email confirmation.)
6. Run `npm run dev` to start the local development server.
7. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure
- `app/` - Next.js routes and pages
- `components/` - Reusable UI components (grouped by feature)
- `lib/` - Shared logic, types, and Supabase client
- `supabase/migrations/` - Database schema (SQL migrations)

## ☁️ Deploying (Vercel)
- Push this repo to GitHub, import it in Vercel, and add the same two `NEXT_PUBLIC_SUPABASE_*` environment variables in Vercel project settings.
- In Supabase → Authentication → URL Configuration, add your Vercel URL to the allowed redirect URLs.
