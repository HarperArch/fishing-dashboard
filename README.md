# Fishing Dashboard 🎣

A daily-use PWA for Florida saltwater/intercoastal fishing: live tide, wind, wave, pressure, and solunar conditions, a scored "should I go" verdict with an hour-by-hour bite timeline, saved spots with a map, a species reference, a live-lookup fishing chatbot (regulations + general technique/species questions), a catch log with AI photo-based species identification, and gear checklists. Installable to a phone home screen.

## Stack

- Vite + React + TypeScript + Tailwind v4
- `vite-plugin-pwa` for the manifest/service worker (offline app shell, live data always network-first)
- Data: NOAA Tides & Currents, Open-Meteo (weather + marine), NWS active alerts — all free, no API key
- Moon phase / solunar feeding windows / golden hour computed client-side (no API)
- Accounts via [Clerk](https://clerk.com) — every API endpoint verifies the caller's session token server-side (`requireUserId` in `api/_shared.ts`) before touching any data; there's no unauthenticated data access.
- Spots/catch log/gear lists persist in Postgres (Neon, via serverless functions in `api/`), each row scoped to its owning account. `activeSpotId`/`selectedSpecies` (last-viewed prefs, not real data) still live in `localStorage`.
- Catch photos upload to Vercel Blob; the database stores the URL, not the image bytes.
- Fishing chatbot: a Vercel serverless function (`api/fishing-chat.ts`) calls the Claude API, streaming the response. Regulations questions force a live `web_fetch`/`web_search` lookup against official Florida (FWC/state) sources so answers can't go stale; general technique/species/gear questions answer directly for speed.
- Catch log photo ID: a Vercel serverless function (`api/identify-fish.ts`) calls the [Fishial](https://www.fishial.ai) recognition API to identify the species in an attached catch photo, then shows the app's existing species info/offline regs for a match — and tries live GPS first (`src/lib/geo.ts`) to auto-pick the closest saved spot.
- A full searchable regulations database (`/regulations`, `api/regulations.ts`) beyond the 10-species curated set, extracted from the official FWC pamphlet by `scripts/extract-regs.mjs`.

## Local development

```bash
npm install
npm run dev
```

Opens at http://localhost:5173. Plain Vite doesn't serve the `/api` functions (chat, fish ID) on its own — to test those locally, also run the Vercel CLI in a second terminal and Vite will proxy `/api` requests to it (see the `server.proxy` entry in `vite.config.ts`):

```bash
npm install -g vercel
vercel login
vercel link       # first time only, links this folder to a Vercel project
vercel dev        # serves /api on http://localhost:3000 — leave this running
```

Keep using **http://localhost:5173** as the app URL either way — don't open localhost:3000 directly, `vercel dev`'s own SPA-rewrite handling doesn't reliably serve Vite's dev-server endpoints and the page will come up blank.

Set `ANTHROPIC_API_KEY` in a local `.env` file (see `.env.example`) for the chatbot to respond, and `FISHIAL_CLIENT_ID`/`FISHIAL_CLIENT_SECRET` (from a free developer account at [portal.fishial.ai](https://portal.fishial.ai)) for catch photo identification to work. See **Database setup** and **Auth setup** below for the rest — the app won't render past the sign-in screen without Clerk configured, and API calls will 401 without the database.

### Database setup (one-time)

Spots/catch log/gear lists need Postgres + Blob storage connected to the Vercel project. Provision both via the Vercel CLI (needs `vercel login` + `vercel link` first, per above):

```bash
vercel integration add neon --plan free_v3 -m auth=false --name fishing-dashboard-db
vercel blob create-store fishing-dashboard-photos --access public --yes
```

Both pull their env vars (`DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`) into `.env.local` automatically. Then create the tables (and seed the default spot, preset gear lists, and `regulations/fl-saltwater-regs.json` if present):

```bash
node scripts/migrate-db.mjs
```

Safe to re-run — it only seeds tables that are still empty.

### Auth setup (one-time)

```bash
vercel integration add clerk
```

Pulls `CLERK_SECRET_KEY` and `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` into `.env.local`. Vite only exposes `VITE_`-prefixed vars to client code, so copy the publishable key's value into `.env` as `VITE_CLERK_PUBLISHABLE_KEY` (see `.env.example`) — it won't work left under the Next.js-style name.

If you ran the database setup above *before* auth existed, any spots/catches/gear created back then have no owner. After creating your first account through the app, claim them:

```bash
node scripts/claim-existing-data.mjs <your-clerk-user-id>
```

Find your user id in the Clerk dashboard, or log it from `useUser()` in the app. Safe to run once; it only touches rows that are still unowned.

## Deploying (GitHub + Vercel)

1. Push this repo to GitHub.
2. In Vercel, "Add New Project" → import the GitHub repo. Vercel auto-detects Vite; no config changes needed.
3. In the Vercel project's **Settings → Environment Variables**, add:
   - `ANTHROPIC_API_KEY` — your Anthropic API key (console.anthropic.com), used only by the serverless function in `api/fishing-chat.ts`. It never reaches the browser.
   - `FISHIAL_CLIENT_ID` / `FISHIAL_CLIENT_SECRET` — from a developer account at portal.fishial.ai, used only by `api/identify-fish.ts`. Also never reaches the browser.
4. Run the **Database setup** and **Auth setup** steps above (Neon, Blob, and Clerk integrations) if not already done — their env vars get added to the Vercel project automatically when provisioned. `VITE_CLERK_PUBLISHABLE_KEY` still needs adding by hand in Vercel's dashboard too (same Vite-vs-Next.js naming gotcha as local dev).
5. Deploy by merging into the `uat` branch, which Vercel treats as production (see [Branches and releases](#branches-and-releases)). Pushing to `main` does not update the live app.
6. Store every secret in Vercel as a **Sensitive** variable (it can't be read back after saving). Only the Clerk publishable key is safe to expose to the browser.

### Tests

`npm test` runs the logic tests in `tests/` (about a second): the weekly report job and its source checks, the daily AI limits, catch photo handling, the best-window logic and date handling. They use an in-memory Postgres and stand-ins for Clerk, Anthropic and Vercel Blob, so they never touch real data or spend money. The database tables are created from `scripts/migrate-db.mjs`, so a change to the code that the migration script doesn't match fails a test. The same tests run on every pull request.

### Branches and releases

Nobody pushes to `main` or `uat` directly; both are protected on GitHub, and the rules apply to admins too.

1. Make changes on a new branch and open a pull request into `main`. The **Lint, type-check and build** check (`.github/workflows/checks.yml`) must pass before it can be merged. Vercel also builds a preview of the branch.
2. To release, open a pull request from `main` into `uat` and merge it once the check passes. `uat` is Vercel's production branch (Project Settings → Environments → Production → Branch Tracking), so this updates the live app and keeps the weekly report schedule running. Don't delete `main` when merging it.
3. To add a real production branch later: create `production`, protect it the same way, and make it Vercel's production branch. `uat` then becomes a preview, which should first get its own database and Clerk settings, because every Vercel environment currently shares the live database, photo storage and sign-in.

If you ever need an emergency override of the branch rules, relax them under the repo's Settings → Branches.

### Add to phone home screen

Open the deployed URL on the phone in Safari (iOS) or Chrome (Android), then "Add to Home Screen" from the share/menu — it installs as a standalone app icon using the manifest in `vite.config.ts`.

## Project structure

```
src/
  pages/          one file per bottom-nav screen (Dashboard, Spots, FishingChat, Log, Gear, Regulations) + Reports, AddSpot, HourlyDetail
  components/      shared UI (verdict widget, bite timeline, tide chart, conditions grid, map, AuthGate, SpotForm, etc.)
  context/         AppState.tsx — fetches/mutates spots, catch log, gear lists via api/*.ts (auth'd via useAuthedFetch); activeSpotId/selectedSpecies stay in localStorage
  lib/
    api/           NOAA tides, Open-Meteo, NWS alerts fetchers
    solunar.ts      moon phase + solunar major/minor period calculations (incl. moonrise/moonset)
    verdict.ts       daily 0-100 score: solunar timing, tide movement, pressure trend, wind, rainfall, water temp
    biteTimeline.ts  same scoring model applied hour-by-hour (also backs the /hourly detail view, with the full per-hour stats)
    geo.ts           haversine distance — nearest tide station, nearest saved spot for GPS auto-select
    useAuthedFetch.ts  wraps fetch() to attach the caller's Clerk session token; every api/*.ts call goes through this
    speciesData.ts, reportSources.ts   static content
api/
  fishing-chat.ts    Vercel serverless function (Node runtime) — Claude, streamed, web_fetch/web_search scoped to myfwc.com/flsenate.gov for regulations questions
  identify-fish.ts   Vercel serverless function (Node runtime) — calls the Fishial recognition API on a catch photo, maps its scientific-name match back to the app's species list
  weekly-reports.ts  private function run by the `weekly-fishing-reports` schedule in vercel.json (Thursdays 6 AM Florida time) — Claude + web search writes one cited report per region that has a saved spot (_regions.ts, _generate-report.ts) into `fishing_reports`. Run it by hand with `vercel schedules invoke weekly-fishing-reports`
  fishing-reports.ts serves those reports to the Reports page
  spots.ts, catches.ts, gear-lists.ts, gear-items.ts, regulations.ts   endpoints backing AppState.tsx and the regulations browser (Postgres via @neondatabase/serverless; catches.ts also uploads photos to Vercel Blob)
  _ai-limits.ts      daily per-user and app-wide limits for chat and photo ID, counted in the `ai_usage` table. Both features refuse requests if that table is missing, so run migrate-db.mjs before deploying
  _shared.ts         helpers shared across the functions above, incl. requireUserId (Clerk token verification) — not its own route, Vercel skips underscore-prefixed files
scripts/
  extract-regs.mjs        dev tool: `node scripts/extract-regs.mjs <path-to-pdf>` re-extracts a new FWC regulations pamphlet into regulations/fl-saltwater-regs.json (uses Claude's PDF document support, no OCR/rasterization needed)
  migrate-db.mjs          one-time/idempotent DB setup: creates tables, seeds the default spot + preset gear lists, loads regulations/fl-saltwater-regs.json
  claim-existing-data.mjs one-off: assigns unowned rows to a given Clerk user id, for data created before auth existed
regulations/
  fl-saltwater-regs.json   structured dataset extracted from the official FWC saltwater regs pamphlet, also loaded into the `regulations` table by migrate-db.mjs and browsable at /regulations — broader than the 10-species curated set in src/lib/offlineRegs.ts
```

## Notes

- Placeholder spot data is seeded by `scripts/migrate-db.mjs` on first run — replace it with real go-to spots from the Spots tab (or edit the default in that script before running it).
- Red tide status is a link-out to the official FWC page rather than pulled data — there's no reliable public API for it.
- The chatbot always cites its sources for regulations questions; treat it as a starting point, not a substitute for checking myfwc.com directly before keeping a fish.
- The `api/fishing-chat.ts` function must stay on the Node runtime (`export const config = { runtime: 'nodejs' }`), not Edge — the Anthropic SDK's credential-resolution code imports `node:fs`/`node:path`, which the Edge bundler can't resolve.
