import type { Species } from '../types';

// A static snapshot of common Florida saltwater regulations, bundled into the
// app so it's available with zero signal (unlike the live Chat, which needs
// a connection). This is NOT live data — it's a point-in-time reference
// gathered on the date below. Regulations change; always verify via Chat or
// myfwc.com once signal is back before keeping a fish based on this alone.
export const OFFLINE_REGS_AS_OF = 'July 20, 2026';

export interface OfflineRegEntry {
  species: Species;
  bagLimit: string;
  sizeLimit: string;
  season: string;
  regionalNote?: string;
  sourceUrl: string;
}

export const OFFLINE_REGS: OfflineRegEntry[] = [
  {
    species: 'redfish',
    bagLimit: '1 per person per day',
    sizeLimit: '18"–27" total length (slot)',
    season: 'Open year-round in most regions',
    regionalNote: 'Indian River Lagoon is catch-and-release only. Vessel limits (2 or 4 fish) vary by region.',
    sourceUrl: 'https://myfwc.com/fishing/saltwater/recreational/red-drum/',
  },
  {
    species: 'snook',
    bagLimit: '1 per person per day',
    sizeLimit: 'Gulf coast: 28"–33" total length (slot)',
    season: 'Closed roughly Dec 1–end of Feb and again in summer — exact dates vary by region',
    regionalNote: 'Slot and season both differ between Gulf and Atlantic coasts. Snook permit required in addition to your license.',
    sourceUrl: 'https://myfwc.com/fishing/saltwater/recreational/snook/',
  },
  {
    species: 'spotted-seatrout',
    bagLimit: '3 per person per day in most regions',
    sizeLimit: '15"–19" total length, plus one fish over 19" allowed per vessel/person',
    season: 'Mostly year-round; some regions have closed seasons',
    regionalNote: 'Varies a lot by region — Big Bend allows 5/day, Indian River Lagoon only 2/day with no oversize fish. Confirm your zone.',
    sourceUrl: 'https://myfwc.com/fishing/saltwater/recreational/spotted-seatrout/',
  },
  {
    species: 'tarpon',
    bagLimit: 'Catch-and-release only (no bag) unless pursuing a record with a paid tarpon tag',
    sizeLimit: 'No minimum; fish over 40" must stay in the water unless tagged',
    season: 'Open year-round, catch-and-release',
    regionalNote: 'Boca Grande Pass has special gear rules — check before fishing there.',
    sourceUrl: 'https://myfwc.com/fishing/saltwater/recreational/tarpon/',
  },
  {
    species: 'flounder',
    bagLimit: '5 per person per day',
    sizeLimit: '14" total length minimum',
    season: 'Closed annually Oct 15–Nov 30',
    sourceUrl: 'https://myfwc.com/fishing/saltwater/recreational/flounder/',
  },
  {
    species: 'sheepshead',
    bagLimit: '8 per person per day (50/vessel limit in March–April)',
    sizeLimit: '12" total length minimum',
    season: 'Open year-round',
    sourceUrl: 'https://myfwc.com/fishing/saltwater/recreational/sheepshead/',
  },
  {
    species: 'mangrove-snapper',
    bagLimit: '5 per person per day (within the 10-fish snapper aggregate)',
    sizeLimit: '10" total length minimum in state waters (12" in federal waters)',
    season: 'Open year-round',
    sourceUrl: 'https://myfwc.com/fishing/saltwater/recreational/snappers/',
  },
  {
    species: 'spanish-mackerel',
    bagLimit: '15 per person per day',
    sizeLimit: '12" fork length minimum',
    season: 'Open year-round',
    sourceUrl: 'https://myfwc.com/fishing/saltwater/recreational/spanish-mackerel/',
  },
  {
    species: 'pompano',
    bagLimit: '6 per person per day',
    sizeLimit: '11" fork length minimum',
    season: 'Open year-round',
    sourceUrl: 'https://myfwc.com/fishing/saltwater/recreational/permit/',
  },
  {
    species: 'black-drum',
    bagLimit: '5 per person per day (one may be over 24")',
    sizeLimit: '14"–24" total length (slot), plus one oversize fish',
    season: 'Open year-round',
    sourceUrl: 'https://myfwc.com/fishing/saltwater/recreational/black-drum/',
  },
];

export function getOfflineReg(species: Species): OfflineRegEntry | undefined {
  return OFFLINE_REGS.find((r) => r.species === species);
}
