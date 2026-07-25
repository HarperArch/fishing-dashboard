import { haversineMiles } from '../geo';

export interface CurrentStation {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export interface CurrentEvent {
  time: Date;
  type: 'flood' | 'ebb' | 'slack';
  speedKnots: number;
  directionDeg: number;
}

const STATIONS_CACHE_KEY = 'fishing:noaaCurrentStationsCache:v1';
const STATIONS_CACHE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days, station list rarely changes

let inMemoryStations: CurrentStation[] | null = null;

async function loadStations(): Promise<CurrentStation[]> {
  if (inMemoryStations) return inMemoryStations;

  try {
    const cached = localStorage.getItem(STATIONS_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Date.now() - parsed.fetchedAt < STATIONS_CACHE_MAX_AGE_MS) {
        inMemoryStations = parsed.stations;
        return inMemoryStations!;
      }
    }
  } catch {
    // ignore corrupt cache, refetch
  }

  const res = await fetch(
    'https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=currentpredictions'
  );
  if (!res.ok) throw new Error(`NOAA current station list request failed: ${res.status}`);
  const json = await res.json();
  const stations: CurrentStation[] = json.stations.map((s: { id: string; name: string; lat: number; lng: number }) => ({
    id: s.id,
    name: s.name,
    lat: s.lat,
    lon: s.lng,
  }));

  inMemoryStations = stations;
  try {
    localStorage.setItem(STATIONS_CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), stations }));
  } catch {
    // localStorage full — non-fatal, just skip persisting the cache
  }

  return stations;
}

export async function findNearestCurrentStation(
  lat: number,
  lon: number
): Promise<{ station: CurrentStation; distanceMiles: number }> {
  const stations = await loadStations();
  let best: CurrentStation | null = null;
  let bestDist = Infinity;
  for (const s of stations) {
    const d = haversineMiles(lat, lon, s.lat, s.lon);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  if (!best) throw new Error('No NOAA current stations found');
  return { station: best, distanceMiles: bestDist };
}

function fmtDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

export async function fetchCurrentPredictions(stationId: string, forDate: Date): Promise<CurrentEvent[]> {
  const begin = fmtDate(forDate);
  const end = new Date(forDate);
  end.setDate(end.getDate() + 1);
  const endStr = fmtDate(end);

  const url = new URL('https://api.tidesandcurrents.noaa.gov/api/prod/datagetter');
  url.searchParams.set('product', 'currents_predictions');
  url.searchParams.set('application', 'dads-fishing-dashboard');
  url.searchParams.set('begin_date', begin);
  url.searchParams.set('end_date', endStr);
  url.searchParams.set('station', stationId);
  url.searchParams.set('time_zone', 'lst_ldt');
  url.searchParams.set('units', 'english');
  url.searchParams.set('interval', 'MAX_SLACK');
  url.searchParams.set('format', 'json');

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`NOAA current predictions request failed: ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(json.error.message ?? 'NOAA current station has no prediction data');

  const predictions: {
    Type: 'flood' | 'ebb' | 'slack';
    Time: string;
    Velocity_Major: number;
    meanFloodDir: number;
    meanEbbDir: number;
  }[] = json.current_predictions?.cp ?? [];

  return predictions.map((p) => ({
    time: new Date(p.Time.replace(' ', 'T')),
    type: p.Type,
    speedKnots: Math.abs(p.Velocity_Major),
    directionDeg: p.Type === 'ebb' ? p.meanEbbDir : p.meanFloodDir,
  }));
}
