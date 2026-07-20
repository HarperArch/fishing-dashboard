export interface WeatherAlert {
  id: string;
  event: string;
  headline: string;
  severity: string;
  url: string;
}

export async function fetchActiveAlerts(lat: number, lon: number): Promise<WeatherAlert[]> {
  const url = `https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`;
  const res = await fetch(url, { headers: { Accept: 'application/geo+json' } });
  if (!res.ok) throw new Error(`NWS alerts request failed: ${res.status}`);
  const json = await res.json();

  return (json.features ?? []).map((f: { id: string; properties: { event: string; headline: string; severity: string } }) => ({
    id: f.id,
    event: f.properties.event,
    headline: f.properties.headline,
    severity: f.properties.severity,
    url: 'https://www.weather.gov/',
  }));
}

const MARINE_KEYWORDS = ['Small Craft', 'Marine', 'Coastal', 'Hurricane', 'Tropical Storm', 'Rip Current', 'Storm'];

export function isMarineRelevant(alert: WeatherAlert): boolean {
  return MARINE_KEYWORDS.some((k) => alert.event.includes(k));
}
