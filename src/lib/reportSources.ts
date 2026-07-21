export interface ReportSource {
  name: string;
  url: string;
  region: string;
  description: string;
}

// Curated real, existing report sources — not a scraped/fabricated feed.
// URLs verified directly (not guessed) — myfwc.com only publishes forecast
// pages for freshwater, so saltwater conditions are covered by this app's
// own dashboard instead of an FWC link here.
export const REPORT_SOURCES: ReportSource[] = [
  {
    name: 'Florida Sportsman — Northeast Reports',
    url: 'https://www.floridasportsman.com/listing/regions-northeast/394209',
    region: 'Northeast FL (Fernandina to Flagler)',
    description: 'Regional reports and forecasts covering Nassau Sound, Jacksonville, and the surrounding Northeast coast.',
  },
  {
    name: 'FWC Saltwater Recreational Hub',
    url: 'https://myfwc.com/fishing/saltwater/recreational/',
    region: 'Statewide',
    description: "Florida Fish and Wildlife's official saltwater fishing hub — licenses, regulations, and species info.",
  },
  {
    name: 'The Hull Truth — Florida & Georgia Forum',
    url: 'https://www.thehulltruth.com/florida-georgia-32/',
    region: 'Statewide',
    description: 'Active angler forum with day-to-day, spot-specific reports posted by local boaters.',
  },
  {
    name: 'BD Outdoors — Florida Sport Fishing Reports',
    url: 'https://www.bdoutdoors.com/forums/forum/florida-sport-fishing-reports/',
    region: 'Statewide',
    description: 'Community fishing report threads covering Florida Gulf and Atlantic coast activity.',
  },
  {
    name: 'Local Tackle Shop Reports (search)',
    url: 'https://www.google.com/search?q=fishing+report+near+me+tackle+shop',
    region: 'Local',
    description: 'Quick search to find the nearest tackle shop’s posted report — often the most current, hyper-local intel.',
  },
];
