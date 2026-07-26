import { errorResponse, requireUserId } from './_shared.js';

export const config = { runtime: 'nodejs' };

export async function GET(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  try {
    const res = await fetch('https://www.ndbc.noaa.gov/data/latest_obs/latest_obs.txt');
    if (!res.ok) throw new Error(`NDBC buoy feed request failed: ${res.status}`);
    const text = await res.text();

    const buoys = text
      .split('\n')
      .filter((line) => line.trim() && !line.startsWith('#'))
      .map((line) => {
        const c = line.trim().split(/\s+/);
        const num = (v: string) => (v === 'MM' ? null : parseFloat(v));
        return {
          id: c[0],
          lat: parseFloat(c[1]),
          lon: parseFloat(c[2]),
          time: `${c[3]}-${c[4]}-${c[5]}T${c[6]}:${c[7]}:00Z`,
          windDirDeg: num(c[8]),
          windSpeedMs: num(c[9]),
          windGustMs: num(c[10]),
          waveHeightM: num(c[11]),
          dominantPeriodS: num(c[12]),
          avgPeriodS: num(c[13]),
          pressureHpa: num(c[15]),
          airTempC: num(c[17]),
          waterTempC: num(c[18]),
        };
      })
      .filter((b) => !Number.isNaN(b.lat) && !Number.isNaN(b.lon));

    return new Response(JSON.stringify(buoys), {
      status: 200,
      headers: { 'content-type': 'application/json', 'cache-control': 'private, max-age=600' },
    });
  } catch (err) {
    console.error('buoys error', err);
    return errorResponse("Couldn't load buoy data. Try again later.", 502);
  }
}
