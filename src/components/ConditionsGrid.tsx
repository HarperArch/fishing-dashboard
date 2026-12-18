import { Wind, Gauge, Thermometer, Waves as WavesIcon, Sunrise, Sunset, CloudRain, Moon, Sun, ArrowUp, ArrowDown } from 'lucide-react';
import type { ConditionsSnapshot } from '../lib/useConditions';
import { Card, StatTile } from './ui';

function windCompass(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

function fmtTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function fmtCountdown(target: Date): string {
  const diffMs = target.getTime() - Date.now();
  if (diffMs <= 0) return 'now';
  const totalMin = Math.round(diffMs / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `in ${h}h ${m}m` : `in ${m}m`;
}

interface GoldenWindow {
  label: string;
  start: Date;
  end: Date;
  active: boolean;
}

function nextGoldenHour(sunrise: Date, sunset: Date): GoldenWindow {
  const morningEnd = new Date(sunrise.getTime() + 45 * 60000);
  const eveningStart = new Date(sunset.getTime() - 45 * 60000);
  const now = new Date();

  if (now < morningEnd) {
    return { label: 'Morning golden hour', start: sunrise, end: morningEnd, active: now >= sunrise };
  }
  if (now < sunset) {
    return { label: 'Evening golden hour', start: eveningStart, end: sunset, active: now >= eveningStart };
  }
  return { label: 'Evening golden hour', start: eveningStart, end: sunset, active: false };
}

const trendArrow: Record<string, string> = { rising: '↑', falling: '↓', steady: '→' };

/** The three numbers worth checking before anything else. */
export function GlanceTiles({ snapshot }: { snapshot: ConditionsSnapshot }) {
  const { now, tides } = snapshot;
  const nextTide = tides.find((t) => t.time.getTime() > Date.now());
  const rising = nextTide?.type === 'high';

  return (
    <div className="grid grid-cols-3 gap-2">
      <StatTile
        icon={!nextTide ? <WavesIcon size={14} /> : rising ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
        label="Tide"
        value={nextTide ? (rising ? 'Rising' : 'Falling') : '—'}
        sub={nextTide && `${rising ? 'High' : 'Low'} ${fmtTime(nextTide.time)}`}
      />
      <StatTile
        icon={<Wind size={14} />}
        label="Wind"
        value={Math.round(now.windSpeedMph)}
        unit="mph"
        sub={`${windCompass(now.windDirectionDeg)} · gust ${Math.round(now.windGustMph)}`}
      />
      <StatTile
        icon={<Thermometer size={14} />}
        label="Water"
        value={now.seaSurfaceTempF > 0 ? `${Math.round(now.seaSurfaceTempF)}°F` : '—'}
      />
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-sm text-ink-muted">{title}</h3>
      <div className="grid grid-cols-2 gap-2">{children}</div>
    </div>
  );
}

export function ConditionsGrid({ snapshot }: { snapshot: ConditionsSnapshot }) {
  const { now, sunrise, sunset, moon, solunar } = snapshot;
  const golden = nextGoldenHour(sunrise, sunset);

  return (
    <div className="space-y-4">
      <Group title="Weather and water">
        <StatTile icon={<Thermometer size={14} />} label="Air temp" value={`${Math.round(now.airTempF)}°F`} sub={now.weatherDescription} />
        <StatTile
          icon={<Gauge size={14} />}
          label="Pressure"
          value={Math.round(now.pressureMb)}
          unit="mb"
          sub={`${trendArrow[now.pressureTrend]} ${now.pressureTrend}`}
        />
        <StatTile
          icon={<WavesIcon size={14} />}
          label="Waves"
          value={now.waveHeightFt.toFixed(1)}
          unit="ft"
          sub={`swell period ${Math.round(now.swellPeriodS)}s`}
        />
        <StatTile
          icon={<CloudRain size={14} />}
          label="Rain (24h)"
          value={`${(now.recentRainfallMm / 25.4).toFixed(2)}"`}
          sub={`${Math.round(now.precipProbability)}% chance now`}
        />
      </Group>

      <Group title="Sun and moon">
        <StatTile icon={<Sunrise size={14} />} label="Sunrise" value={fmtTime(sunrise)} />
        <StatTile icon={<Sunset size={14} />} label="Sunset" value={fmtTime(sunset)} />
        {solunar.moonrise && <StatTile icon={<Moon size={14} />} label="Moonrise" value={fmtTime(solunar.moonrise)} />}
        {solunar.moonset && <StatTile icon={<Moon size={14} />} label="Moonset" value={fmtTime(solunar.moonset)} />}
        <div className="col-span-2">
          <StatTile
            icon={<Sun size={14} />}
            label={golden.label}
            value={`${fmtTime(golden.start)} – ${fmtTime(golden.end)}`}
            sub={golden.active ? 'Happening now' : fmtCountdown(golden.start)}
          />
        </div>
        <Card className="col-span-2 flex items-center gap-3">
          <span className="text-3xl leading-none">{moon.emoji}</span>
          <div>
            <p className="text-lg font-semibold text-ink">{moon.phaseName}</p>
            <p className="text-xs text-ink-muted">{Math.round(moon.illumination * 100)}% illuminated</p>
          </div>
        </Card>
      </Group>
    </div>
  );
}
