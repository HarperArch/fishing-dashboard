export interface ReportSource {
  name: string;
  url: string;
  region: string;
  description: string;
}

// Curated real, existing report sources — not a scraped/fabricated feed.
export const REPORT_SOURCES: ReportSource[] = [
  {
    name: 'FWC Fishing Forecast',
    url: 'https://myfwc.com/fishing/saltwater/recreational/fishing-forecast/',
    region: 'Statewide',
    description: "Florida Fish and Wildlife's own regional saltwater forecast pages, updated regularly.",
  },
  {
    name: 'Florida Sportsman Fishing Reports',
    url: 'https://www.floridasportsman.com/category/fishing-reports/',
    region: 'Statewide',
    description: 'Long-running regional fishing report roundups from Florida Sportsman magazine.',
  },
  {
    name: 'The Hull Truth — Florida Fishing Reports Forum',
    url: 'https://www.thehulltruth.com/florida-fishing-reports/',
    region: 'Statewide',
    description: 'Active angler forum with day-to-day, spot-specific reports posted by local boaters.',
  },
  {
    name: 'BD Outdoors Fishing Reports',
    url: 'https://www.bdoutdoors.com/forums/fishing-reports/',
    region: 'Gulf & Atlantic',
    description: 'Community fishing report threads, includes Florida Gulf and Atlantic coast activity.',
  },
  {
    name: 'Local Tackle Shop Reports (search)',
    url: 'https://www.google.com/search?q=fishing+report+near+me+tackle+shop',
    region: 'Local',
    description: 'Quick search to find the nearest tackle shop’s posted report — often the most current, hyper-local intel.',
  },
];
