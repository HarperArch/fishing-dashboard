import { useEffect, useState } from 'react';
import { fetchWeather, fetchMarine, nearestHourIndex, weatherCodeDescriptions, type WeatherData, type MarineData } from './api/openMeteo';
import { findNearestTideStation, fetchTidePredictions, type TideEvent, type TideStation } from './api/noaaTides';
import { findNearestCurrentStation, fetchCurrentPredictions, type CurrentEvent, type CurrentStation } from './api/noaaCurrents';
import { getSolunarTimes, getMoonPhase, type SolunarResult, type MoonPhaseInfo, type Period } from './solunar';
import type { Coordinates } from '../types';

export type PressureTrend = 'rising' | 'falling' | 'steady';

export interface ConditionsSnapshot {
  now: {
    airTempF: number;
    weatherDescription: string;
    precipProbability: number;
    recentRainfallMm: number;
    windSpeedMph: number;
    windGustMph: number;
    windDirectionDeg: number;
    pressureMb: number;
    pressureTrend: PressureTrend;
    waveHeightFt: number;
    swellPeriodS: number;
    seaSurfaceTempF: number;
  };
  sunrise: Date;
  sunset: Date;
  tides: TideEvent[];
  tideStation: TideStation | null;
  tideStationDistanceMiles: number | null;
  currents: CurrentEvent[];
  currentStation: CurrentStation | null;
  currentStationDistanceMiles: number | null;
  solunar: SolunarResult;
  /** Same solunar periods as `solunar`, but spanning the next 7 days instead
   * of just today — kept separate so `computeVerdict` (which scans all of
   * `solunar` with no date filtering) doesn't start considering future days'
   * windows as part of "today's" verdict. Only the weekly outlook uses this. */
  solunarWeek: { major: Period[]; minor: Period[] };
  moon: MoonPhaseInfo;
  /** Hourly forecast for today, used to score bite windows across the day rather than just "now". */
  hourly: {
    time: Date[];
    windSpeedMph: number[];
    pressureMb: number[];
    waveHeightFt: number[];
    seaSurfaceTempF: number[];
  };
}

interface UseConditionsResult {
  data: ConditionsSnapshot | null;
  loading: boolean;
  errors: { weather?: string; marine?: string; tides?: string; currents?: string };
}

const mToFt = (m: number) => m * 3.28084;
const cToF = (c: number) => (c * 9) / 5 + 32;

export function useConditions(coords: Coordinates | null): UseConditionsResult {
  const [data, setData] = useState<ConditionsSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<UseConditionsResult['errors']>({});

  useEffect(() => {
    if (!coords) return;
    let cancelled = false;
    setLoading(true);
    setErrors({});

    (async () => {
      const now = new Date();
      const results = await Promise.allSettled([
        fetchWeather(coords.lat, coords.lon),
        fetchMarine(coords.lat, coords.lon),
        findNearestTideStation(coords.lat, coords.lon).then(({ station, distanceMiles }) =>
          fetchTidePredictions(station.id, now).then((tides) => ({ tides, station, distanceMiles }))
        ),
        findNearestCurrentStation(coords.lat, coords.lon).then(({ station, distanceMiles }) =>
          fetchCurrentPredictions(station.id, now).then((currents) => ({ currents, station, distanceMiles }))
        ),
      ]);

      if (cancelled) return;

      const [weatherRes, marineRes, tideRes, currentRes] = results;
      const nextErrors: UseConditionsResult['errors'] = {};

      const weather: WeatherData | null = weatherRes.status === 'fulfilled' ? weatherRes.value : null;
      if (weatherRes.status === 'rejected') nextErrors.weather = String(weatherRes.reason?.message ?? weatherRes.reason);

      const marine: MarineData | null = marineRes.status === 'fulfilled' ? marineRes.value : null;
      if (marineRes.status === 'rejected') nextErrors.marine = String(marineRes.reason?.message ?? marineRes.reason);

      let tides: TideEvent[] = [];
      let tideStation: TideStation | null = null;
      let tideStationDistanceMiles: number | null = null;
      if (tideRes.status === 'fulfilled') {
        tides = tideRes.value.tides;
        tideStation = tideRes.value.station;
        tideStationDistanceMiles = tideRes.value.distanceMiles;
      } else {
        nextErrors.tides = String(tideRes.reason?.message ?? tideRes.reason);
      }

      let currents: CurrentEvent[] = [];
      let currentStation: CurrentStation | null = null;
      let currentStationDistanceMiles: number | null = null;
      if (currentRes.status === 'fulfilled') {
        currents = currentRes.value.currents;
        currentStation = currentRes.value.station;
        currentStationDistanceMiles = currentRes.value.distanceMiles;
      } else {
        nextErrors.currents = String(currentRes.reason?.message ?? currentRes.reason);
      }

      setErrors(nextErrors);

      if (!weather) {
        setData(null);
        setLoading(false);
        return;
      }

      const idx = nearestHourIndex(weather.hourly.time, now);
      const pressureNow = weather.hourly.pressureMsl[idx];
      const pressure3hAgo = weather.hourly.pressureMsl[Math.max(0, idx - 3)];
      const delta = pressureNow - pressure3hAgo;
      const pressureTrend: PressureTrend = delta > 0.7 ? 'rising' : delta < -0.7 ? 'falling' : 'steady';

      const marineIdx = marine ? nearestHourIndex(marine.hourly.time, now) : -1;

      // Per-hour marine lookups for the hourly arrays below — same
      // nearest-hour approach as `marineIdx` above, just per timestamp
      // since weather and marine hourly time arrays don't align 1:1
      // (different forecast_days/past_days ranges).
      const waveHeightFtHourly = weather.hourly.time.map((t) => {
        const mIdx = marine ? nearestHourIndex(marine.hourly.time, new Date(t)) : -1;
        return marine && mIdx >= 0 ? mToFt(marine.hourly.waveHeightM[mIdx]) : 0;
      });
      const seaSurfaceTempFHourly = weather.hourly.time.map((t) => {
        const mIdx = marine ? nearestHourIndex(marine.hourly.time, new Date(t)) : -1;
        return marine && mIdx >= 0 ? cToF(marine.hourly.seaSurfaceTempC[mIdx]) : 0;
      });

      // Sum actual precipitation (not just probability) over the trailing 24h.
      let recentRainfallMm = 0;
      for (let i = Math.max(0, idx - 24); i <= idx; i++) {
        recentRainfallMm += weather.hourly.precipitationMm[i] ?? 0;
      }

      const solunarWeek: ConditionsSnapshot['solunarWeek'] = { major: [], minor: [] };
      for (let d = 0; d < 7; d++) {
        const day = new Date(now);
        day.setDate(day.getDate() + d);
        const s = getSolunarTimes(day, coords.lat, coords.lon);
        solunarWeek.major.push(...s.major);
        solunarWeek.minor.push(...s.minor);
      }

      const snapshot: ConditionsSnapshot = {
        now: {
          airTempF: weather.hourly.temperature2m[idx],
          weatherDescription: weatherCodeDescriptions[weather.hourly.weatherCode[idx]] ?? 'Unknown',
          precipProbability: weather.hourly.precipitationProbability[idx],
          recentRainfallMm,
          windSpeedMph: weather.hourly.windSpeed10m[idx],
          windGustMph: weather.hourly.windGusts10m[idx],
          windDirectionDeg: weather.hourly.windDirection10m[idx],
          pressureMb: pressureNow,
          pressureTrend,
          waveHeightFt: marine && marineIdx >= 0 ? mToFt(marine.hourly.waveHeightM[marineIdx]) : 0,
          swellPeriodS: marine && marineIdx >= 0 ? marine.hourly.swellWavePeriodS[marineIdx] : 0,
          seaSurfaceTempF: marine && marineIdx >= 0 ? cToF(marine.hourly.seaSurfaceTempC[marineIdx]) : 0,
        },
        sunrise: new Date(weather.daily.sunrise),
        sunset: new Date(weather.daily.sunset),
        tides,
        tideStation,
        tideStationDistanceMiles,
        currents,
        currentStation,
        currentStationDistanceMiles,
        solunar: getSolunarTimes(now, coords.lat, coords.lon),
        solunarWeek,
        moon: getMoonPhase(now),
        hourly: {
          time: weather.hourly.time.map((t) => new Date(t)),
          windSpeedMph: weather.hourly.windSpeed10m,
          pressureMb: weather.hourly.pressureMsl,
          waveHeightFt: waveHeightFtHourly,
          seaSurfaceTempF: seaSurfaceTempFHourly,
        },
      };

      setData(snapshot);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [coords?.lat, coords?.lon]);

  return { data, loading, errors };
}
