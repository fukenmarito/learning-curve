# The Learning Curve

Every room is a ladder of real markers: got barreled, sub-3 marathon, fed six people on time. People tap the ones they've hit and roughly when, draw how it felt over those days, and the room shows how long people really took to reach each marker, how many never did, and what they were going through at each one. Skill is computed from markers, never drawn, so nobody can flatter a line. The front door and the exhibition are the same galaxy of paint: the exhibition is seen from outside, every room a knot you fly into; inside, the dust is tinted by what people felt.

Built with Next.js (App Router, TypeScript), Tailwind, D3, Framer Motion and Supabase. Deploys to Vercel.

## Run it locally

```bash
npm install
cp .env.example .env.local   # already done if you're reading this in the project
npm run dev
```

Open http://localhost:3000.

**Local mode.** With the Supabase variables left empty, the app runs against a JSON file at `data/local.json` (created on first run with the six starter topics). Sign-in accepts any email with no verification. This is enough to use the site yourself and show friends on your machine. Delete `data/local.json` to start over.

**Sample data (local development only).** `npm run seed` builds a sandbox exhibition: synthetic curves per topic, twelve invented people with profiles, stories pinned to the wall and the low point, replies and likes. Curves carry an `is_seed` flag and pages say "includes sample data"; people have ids prefixed `seed-`. `npm run seed:purge` removes all of it. Never seed production.

Other scripts: `npm run build`, `npm run lint`, `npm run typecheck`.

## Environment variables

Names only; values go in `.env.local` locally and in Vercel's project settings in production.

| Name | What it is |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. Leave empty for local mode. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (public) key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key. Server only, never exposed to the browser. |
| `NEXT_PUBLIC_SITE_URL` | Fallback public URL for local scripts. On a deployment the site reads its own host from each request, so custom domains need no change here. |
| `NEXT_PUBLIC_INSTAGRAM_URL` | The project's Instagram profile. Placeholder until the account exists. |
| `NEXT_PUBLIC_DONATE_URL` | "Buy me a coffee" link in the footer and About page. |
| `ADMIN_EMAILS` | Comma-separated emails allowed into `/admin`. |
| `ALLOW_DEV_SIGNIN` | Optional. The no-verification local sign-in is off on production deployments; set to `1` to allow it anyway (only for a site nobody else can reach). |
| `BLOB_READ_WRITE_TOKEN` | Optional. With no Supabase, the data lives in a private Vercel Blob instead of a local file. Vercel sets it when a Blob store is connected to the project. |

## Three places the data can live

1. **Local file** (default): `data/local.json`. For your machine.
2. **Vercel Blob** (deployed, before Supabase): set `BLOB_READ_WRITE_TOKEN` and the same JSON document lives in a private blob. Fine for sharing with friends; one document, re-read every few seconds, written back on every change.
3. **Supabase** (real launch): set the three Supabase variables and everything moves to Postgres with Row Level Security, magic links and Google sign-in.

## Supabase setup

After applying the migrations, `npm run ladders:sync` writes the starter ladders into the `markers` table (Blob and local mode do this on first load).

1. Create a project at supabase.com. Copy the project URL, anon key and service role key from Project Settings → API into the three variables above.
2. Open the SQL editor and run `supabase/migrations/0001_init.sql`. It creates the tables, triggers (like counts, report auto-hide at 3), Row Level Security policies and the six starter topics.
3. **Auth → URL configuration.** Set Site URL to your site URL and add these redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `https://<your-domain>/auth/callback`
4. **Email magic links** work out of the box with Supabase's built-in email provider (rate-limited; fine for an MVP). For volume, add a custom SMTP provider under Auth → SMTP settings.
5. **Google sign-in.**
   - In Google Cloud Console, create an OAuth 2.0 Client ID (Web application). Add `https://<your-project-ref>.supabase.co/auth/v1/callback` as an authorised redirect URI.
   - In Supabase, Auth → Providers → Google: enable it and paste the client ID and secret.
6. Restart `npm run dev`. The app detects the Supabase variables and switches from local mode to Supabase automatically.

Deleting an account goes through the Supabase admin API and cascades to the person's profile, curves, stories and likes.

## Deploy to Vercel

1. Push the project to a Git repository.
2. In Vercel, import the repository (framework preset: Next.js, no build settings to change).
3. Add every environment variable from the table above in Project → Settings → Environment Variables. Set `NEXT_PUBLIC_SITE_URL` to the `*.vercel.app` URL Vercel gives you.
4. Deploy. Add the deployed `/auth/callback` URL to Supabase's redirect list (step 3 above).
5. Do not run `npm run seed` against production. Real curves come from you and your friends first.

Notes on production: rate limiting is in-memory per server instance (good enough for an MVP; swap in Upstash or Vercel KV when traffic grows). Crowd curves are cached per instance for 60 seconds and invalidated on each new contribution.

## How it's put together

- `src/lib/aggregate.ts` turns contributions into the crowd curve: every curve is resampled onto a fixed log-spaced day grid, and each grid point gets the median (the typical path) and the 25th–75th percentile band (where most people are), only where at least 5 people have data.
- `src/lib/time.ts` holds the stretched time scale (d3 symlog) and the plain-words time formatting.
- `src/lib/ladders.ts` holds the starter ladders (markers per topic, in five tiers: first steps, getting there, solid, advanced, elite; `counts: false` marks flavour that doesn't move your tier). `src/lib/aggregate.ts` turns placements into a skill line (`skillFromPlacements`) and into per-marker time spreads (`ladderStats`). New rooms write their own ladder on `/new`; anyone can propose a marker, adopted at 3 placements (`ADOPT_AT`).
- `src/components/Galaxy.tsx` is the one three.js point cloud, used three ways: `gate` (scroll flies you through), `orbit` (exhibition, rooms as clusters with projected labels and a fly-in), `dust` (a room's backdrop, tinted by feeling through `tintRef`).
- `src/components/PlaceFlow.tsx` is the contribute flow: how long, how often, the ladder, then feeling drawn on `DrawCanvas.tsx` over your own markers. `LadderChart.tsx` is the spread per marker; `Journey.tsx` is "walk the path".
- `src/components/CurveChart.tsx` renders crowd layers, bands, individuals, scrubbing and story markers.
- `src/lib/db/` is the data layer: `local.ts` (JSON file), `blob.ts` (same logic, stored in Vercel Blob) and `supabase.ts` share one interface, picked at startup by `index.ts`.
- `src/components/Galaxy3D.tsx` is the front door: a three.js point cloud of paint dots in three spiral arms; each feeling is a region of space, and scrolling moves the camera along a path through them.
- `src/lib/hooks.ts` finds the wall, the low point and the click in a crowd curve, and writes the teasers, rabbit holes, draw captions and reveal stats from them.
- `src/app/api/share/[id]` and `src/app/api/og/[slug]` render the Strava-style share image and the Open Graph images with `next/og`.
- `src/app/admin` is the moderation page (hide, restore, delete, merge duplicate topics).

## Your own domain

The site lives at `learning.mariocardona.com` (mariocardona.com is managed by Vercel, so the subdomain was a one-click add under the project's Domains). A path like `mariocardona.com/learning-curve` is possible too but needs the main site to proxy to this project.

## What to build next

1. Edit a placement after submitting (owners can currently delete and redo).
2. A proper moderation queue with reasons and moderator roles beyond `ADMIN_EMAILS`.
3. Email verification or a magic-link nudge for anonymous contributions, so emails collected through the funnel are real.
4. Mobile polish for the feeling canvas (bigger touch targets, landscape hint).
5. Topic aliases editable from the admin page, plus a "did you mean" on topic creation.
6. Self-host the fonts used in share images (currently fetched from Google Fonts at render time).
7. Server-side rate limiting backed by a store that survives across instances.
