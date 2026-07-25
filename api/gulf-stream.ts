import { errorResponse, requireUserId } from './_shared.js';

export const config = { runtime: 'nodejs' };

export async function GET(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  try {
    const res = await fetch('https://ocean.weather.gov/gulf_stream_latest.txt');
    if (!res.ok) throw new Error(`NAVO Gulf Stream request failed: ${res.status}`);
    const text = await res.text();

    const dateMatch = text.match(/GULF STREAM NORTH WALL DATA FOR (.+?):/);
    const asOf = dateMatch?.[1]?.trim() ?? null;

    const pointsBlock = text.split(/GULF STREAM NORTH WALL DATA FOR .+?:/)[1]?.split(/^\d+\.\s/m)[0] ?? '';
    const points: [number, number][] = [...pointsBlock.matchAll(/(\d+\.\d+)N(\d+\.\d+)W/g)].map((m) => [
      parseFloat(m[1]),
      -parseFloat(m[2]),
    ]);

    if (points.length === 0) throw new Error('No Gulf Stream points parsed');

    return new Response(JSON.stringify({ asOf, points }), {
      status: 200,
      headers: { 'content-type': 'application/json', 'cache-control': 'private, max-age=3600' },
    });
  } catch (err) {
    console.error('gulf-stream error', err);
    return errorResponse("Couldn't load the Gulf Stream position. Try again later.", 502);
  }
}
