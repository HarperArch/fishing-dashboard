export interface TideStation {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export interface TideEvent {
  time: Date;
  type: 'high' | 'low';
  heightFt: number;
}

const STATIONS_CACHE_KEY = 'fishing:noaaStationsCache:v1';
const STATIONS_CACHE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days, station list rarely changes

let inMemoryStations: TideStation[] | null = null;

async function loadStations(): Promise<TideStation[]> {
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
    'https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=tidepredictions'
  );
  if (!res.ok) throw new Error(`NOAA station list request failed: ${res.status}`);
  const json = await res.json();
  const stations: TideStation[] = json.stations.map((s: { id: string; name: string; lat: number; lng: number }) => ({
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

function haversineMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(a));
}

export async function findNearestTideStation(
  lat: number,
  lon: number
): Promise<{ station: TideStation; distanceMiles: number }> {
  const stations = await loadStations();
  let best: TideStation | null = null;
  let bestDist = Infinity;
  for (const s of stations) {
    const d = haversineMiles(lat, lon, s.lat, s.lon);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  if (!best) throw new Error('No NOAA tide stations found');
  return { station: best, distanceMiles: bestDist };
}

function fmtDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

export async function fetchTidePredictions(stationId: string, forDate: Date): Promise<TideEvent[]> {
  const begin = fmtDate(forDate);
  const end = new Date(forDate);
  end.setDate(end.getDate() + 1);
  const endStr = fmtDate(end);

  const url = new URL('https://api.tidesandcurrents.noaa.gov/api/prod/datagetter');
  url.searchParams.set('product', 'predictions');
  url.searchParams.set('application', 'dads-fishing-dashboard');
  url.searchParams.set('begin_date', begin);
  url.searchParams.set('end_date', endStr);
  url.searchParams.set('datum', 'MLLW');
  url.searchParams.set('station', stationId);
  url.searchParams.set('time_zone', 'lst_ldt');
  url.searchParams.set('units', 'english');
  url.searchParams.set('interval', 'hilo');
  url.searchParams.set('format', 'json');

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`NOAA tide predictions request failed: ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(json.error.message ?? 'NOAA tide station has no prediction data');

  const predictions: { t: string; v: string; type: 'H' | 'L' }[] = json.predictions ?? [];
  return predictions.map((p) => ({
    time: new Date(p.t.replace(' ', 'T')),
    type: p.type === 'H' ? 'high' : 'low',
    heightFt: parseFloat(p.v),
  }));
}
