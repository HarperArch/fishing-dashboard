# Fishing Dashboard 🎣

A daily-use PWA for Florida saltwater/intercoastal fishing: live tide, wind, wave, pressure, and solunar conditions, a scored "should I go" verdict with an hour-by-hour bite timeline, saved spots with a map, a species reference, a live-lookup fishing chatbot (regulations + general technique/species questions), a catch log, and gear checklists. Installable to a phone home screen.

## Stack

- Vite + React + TypeScript + Tailwind v4
- `vite-plugin-pwa` for the manifest/service worker (offline app shell, live data always network-first)
- Data: NOAA Tides & Currents, Open-Meteo (weather + marine), NWS active alerts — all free, no API key
- Moon phase / solunar feeding windows / golden hour computed client-side (no API)
- Spots/catch log/gear lists persist in `localStorage` (no backend/database)
- Fishing chatbot: a Vercel serverless function (`api/fishing-chat.ts`) calls the Claude API, streaming the response. Regulations questions force a live `web_fetch`/`web_search` lookup against official Florida (FWC/state) sources so answers can't go stale; general technique/species/gear questions answer directly for speed.

## Local development

```bash
npm install
npm run dev
```

Opens at http://localhost:5173. The chatbot's `/api` function isn't served by plain Vite — to test it locally you need the Vercel CLI instead:

```bash
npm install -g vercel
vercel login
vercel link       # first time only, links this folder to a Vercel project
vercel dev        # serves the app + /api on http://localhost:3000
```

Either way, set `ANTHROPIC_API_KEY` in a local `.env` file (see `.env.example`) for the chatbot to respond.

## Deploying (GitHub + Vercel)

1. Push this repo to GitHub.
2. In Vercel, "Add New Project" → import the GitHub repo. Vercel auto-detects Vite; no config changes needed.
3. In the Vercel project's **Settings → Environment Variables**, add:
   - `ANTHROPIC_API_KEY` — your Anthropic API key (console.anthropic.com), used only by the serverless function in `api/fishing-chat.ts`. It never reaches the browser.
4. Deploy. Every push to the main branch auto-deploys.

### Add to phone home screen

Open the deployed URL on the phone in Safari (iOS) or Chrome (Android), then "Add to Home Screen" from the share/menu — it installs as a standalone app icon using the manifest in `vite.config.ts`.

## Project structure

```
src/
  pages/          one file per bottom-nav screen (Dashboard, Spots, FishingChat, Log, Gear) + Reports
  components/      shared UI (verdict widget, bite timeline, tide chart, conditions grid, map, etc.)
  context/         AppState.tsx — localStorage-backed spots/catch log/gear lists/species selection
  lib/
    api/           NOAA tides, Open-Meteo, NWS alerts fetchers
    solunar.ts      moon phase + solunar major/minor period calculations (incl. moonrise/moonset)
    verdict.ts       daily 0-100 score: solunar timing, tide movement, pressure trend, wind, rainfall, water temp
    biteTimeline.ts  same scoring model applied hour-by-hour for the "next several hours" bar chart
    speciesData.ts, gearPresets.ts, reportSources.ts   static content
api/
  fishing-chat.ts   Vercel serverless function (Node runtime) — Claude, streamed, web_fetch/web_search scoped to myfwc.com/flsenate.gov for regulations questions
```

## Notes

- Placeholder spot data ships in `src/context/AppState.tsx` — replace it with real go-to spots from the Spots tab (or edit the default before first deploy).
- Red tide status is a link-out to the official FWC page rather than pulled data — there's no reliable public API for it.
- The chatbot always cites its sources for regulations questions; treat it as a starting point, not a substitute for checking myfwc.com directly before keeping a fish.
- The `api/fishing-chat.ts` function must stay on the Node runtime (`export const config = { runtime: 'nodejs' }`), not Edge — the Anthropic SDK's credential-resolution code imports `node:fs`/`node:path`, which the Edge bundler can't resolve.
