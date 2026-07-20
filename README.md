# Dad's Fishing Dashboard 🎣

A daily-use PWA for Florida saltwater/intercoastal fishing: live tide, wind, wave, pressure, and solunar conditions, a plain-language "should I go" verdict, saved spots with a map, a species reference, a live-lookup FWC regulations chatbot, a catch log, and gear checklists. Installable to a phone home screen.

## Stack

- Vite + React + TypeScript + Tailwind v4
- `vite-plugin-pwa` for the manifest/service worker (offline app shell, live data always network-first)
- Data: NOAA Tides & Currents, Open-Meteo (weather + marine), NWS active alerts — all free, no API key
- Moon phase / solunar feeding windows computed client-side (no API)
- Spots/catch log/gear lists persist in `localStorage` (no backend/database)
- Regulations chatbot: a Vercel serverless function (`api/regulations-chat.ts`) calls the Claude API with the web search tool scoped to official Florida sources, so answers are looked up live instead of hardcoded

## Local development

```bash
npm install
npm run dev
```

Opens at http://localhost:5173. The regulations chatbot needs `ANTHROPIC_API_KEY` set to work locally — see below.

## Deploying (GitHub + Vercel)

1. Push this repo to GitHub.
2. In Vercel, "Add New Project" → import the GitHub repo. Vercel auto-detects Vite; no config changes needed.
3. In the Vercel project's **Settings → Environment Variables**, add:
   - `ANTHROPIC_API_KEY` — your Anthropic API key (console.anthropic.com), used only by the serverless function in `api/regulations-chat.ts`. It never reaches the browser.
4. Deploy. Every push to the main branch auto-deploys.

### Add to phone home screen

Open the deployed URL on the phone in Safari (iOS) or Chrome (Android), then "Add to Home Screen" from the share/menu — it installs as a standalone app icon using the manifest in `vite.config.ts`.

## Project structure

```
src/
  pages/          one file per bottom-nav screen (Dashboard, Spots, Regulations, Log, Gear) + Reports
  components/      shared UI (verdict widget, tide chart, conditions grid, map, etc.)
  context/         AppState.tsx — localStorage-backed spots/catch log/gear lists/species selection
  lib/
    api/           NOAA tides, Open-Meteo, NWS alerts fetchers
    solunar.ts      moon phase + solunar major/minor period calculations
    verdict.ts       combines tide movement + pressure trend + solunar timing into the daily verdict
    speciesData.ts, gearPresets.ts, reportSources.ts   static content
api/
  regulations-chat.ts   Vercel Edge Function — Claude + web search, scoped to myfwc.com/flrules.org/flsenate.gov
```

## Notes

- Placeholder spot data ships in `src/context/AppState.tsx` — replace it with real go-to spots from the Spots tab (or edit the default before first deploy).
- Red tide status is a link-out to the official FWC page rather than pulled data — there's no reliable public API for it.
- The regulations chatbot always cites its sources; treat it as a starting point, not a substitute for checking myfwc.com directly before keeping a fish.
