import { Wind, Gauge, Thermometer, Waves as WavesIcon, Sunrise, Sunset, CloudRain } from 'lucide-react';
import type { ConditionsSnapshot } from '../lib/useConditions';

function windCompass(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

function fmtTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

const trendArrow: Record<string, string> = { rising: '↑', falling: '↓', steady: '→' };

function Tile({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-deep-700 bg-deep-900/50 p-3.5">
      <div className="flex items-center gap-1.5 text-teal-400/80 mb-1.5">
        {icon}
        <span className="text-xs uppercase tracking-wide text-sand-200/50">{label}</span>
      </div>
      <div className="font-display text-xl text-sand-200">{value}</div>
      {sub && <div className="text-xs text-sand-200/50 mt-0.5">{sub}</div>}
    </div>
  );
}

export function ConditionsGrid({ snapshot }: { snapshot: ConditionsSnapshot }) {
  const { now, sunrise, sunset, moon } = snapshot;

  return (
    <div className="grid grid-cols-2 gap-3">
      <Tile
        icon={<Wind size={16} />}
        label="Wind"
        value={`${Math.round(now.windSpeedMph)} mph`}
        sub={`${windCompass(now.windDirectionDeg)} · gusts ${Math.round(now.windGustMph)}`}
      />
      <Tile
        icon={<Gauge size={16} />}
        label="Pressure"
        value={`${Math.round(now.pressureMb)} mb`}
        sub={`${trendArrow[now.pressureTrend]} ${now.pressureTrend}`}
      />
      <Tile icon={<WavesIcon size={16} />} label="Waves" value={`${now.waveHeightFt.toFixed(1)} ft`} sub={`swell period ${Math.round(now.swellPeriodS)}s`} />
      <Tile icon={<Thermometer size={16} />} label="Water Temp" value={`${Math.round(now.seaSurfaceTempF)}°F`} />
      <Tile icon={<Thermometer size={16} />} label="Air Temp" value={`${Math.round(now.airTempF)}°F`} sub={now.weatherDescription} />
      <Tile icon={<CloudRain size={16} />} label="Rain Chance" value={`${Math.round(now.precipProbability)}%`} />
      <Tile icon={<Sunrise size={16} />} label="Sunrise" value={fmtTime(sunrise)} />
      <Tile icon={<Sunset size={16} />} label="Sunset" value={fmtTime(sunset)} />
      <div className="col-span-2 rounded-xl border border-deep-700 bg-deep-900/50 p-3.5 flex items-center gap-3">
        <span className="text-3xl leading-none">{moon.emoji}</span>
        <div>
          <div className="font-display text-lg text-sand-200">{moon.phaseName}</div>
          <div className="text-xs text-sand-200/50">{Math.round(moon.illumination * 100)}% illuminated</div>
        </div>
      </div>
    </div>
  );
}
