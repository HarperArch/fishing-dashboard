import { useId } from 'react';

export interface CurvePoint {
  time: Date;
  value: number;
  label: string;
  color: string;
  /** The line passes through this point at an angle (slack current) rather
   * than flattening out at it (a tide high/low or a current peak). */
  crossing?: boolean;
  /** Put the label under the point, for troughs and slack water. */
  labelBelow?: boolean;
}

const WIDTH = 320;
const HEIGHT = 140;
const PAD_X = 12;
const PAD_TOP = 28;
const PAD_BOTTOM = 24;

function formatTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

// Bezier approximations of sine segments: a half wave between two extremes,
// or a quarter wave between a zero crossing and an extreme.
function segment(a: { x: number; y: number; crossing?: boolean }, b: { x: number; y: number; crossing?: boolean }): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (a.crossing && !b.crossing) {
    return `C${a.x + dx * 0.326},${a.y + dy * 0.512} ${a.x + dx * 0.638},${b.y} ${b.x},${b.y}`;
  }
  if (!a.crossing && b.crossing) {
    return `C${b.x - dx * 0.638},${a.y} ${b.x - dx * 0.326},${b.y - dy * 0.512} ${b.x},${b.y}`;
  }
  return `C${a.x + dx * 0.364},${a.y} ${b.x - dx * 0.364},${b.y} ${b.x},${b.y}`;
}

/** Smooth curve through a day's labelled events, with a marker for "now".
 * Expects at least two points in time order. */
export function EventCurveChart({ points, minValue, title }: { points: CurvePoint[]; minValue?: number; title: string }) {
  const gradientId = useId();
  const minTime = points[0].time.getTime();
  const maxTime = points[points.length - 1].time.getTime();
  const min = minValue ?? Math.min(...points.map((p) => p.value));
  const max = Math.max(...points.map((p) => p.value));
  const baseline = HEIGHT - PAD_BOTTOM;

  const x = (t: number) => PAD_X + ((t - minTime) / (maxTime - minTime || 1)) * (WIDTH - PAD_X * 2);
  const y = (v: number) => baseline - ((v - min) / (max - min || 1)) * (baseline - PAD_TOP);

  const placed = points.map((p) => ({ ...p, x: x(p.time.getTime()), y: y(p.value) }));
  const line = placed.map((p, i) => (i === 0 ? `M${p.x},${p.y}` : segment(placed[i - 1], p))).join(' ');
  const area = `${line} L${placed[placed.length - 1].x},${HEIGHT} L${placed[0].x},${HEIGHT} Z`;

  const now = Date.now();
  const showNow = now >= minTime && now <= maxTime;

  // Rough per-character width at fontSize 10 — used to skip a label that
  // would overlap the previous one in the same row (above or below the line).
  const estWidth = (s: string) => s.length * 5.5;
  const lastLabelEnd = { above: -Infinity, below: -Infinity };

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-auto w-full"
      role="img"
      aria-label={`${title}: ${points.map((p) => `${p.label} ${formatTime(p.time)}`).join(', ')}`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-teal-400)" stopOpacity={0.4} />
          <stop offset="100%" stopColor="var(--color-teal-400)" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path d={line} fill="none" stroke="var(--color-teal-400)" strokeWidth={2.5} strokeLinecap="round" />
      {showNow && (
        <line x1={x(now)} y1={4} x2={x(now)} y2={HEIGHT} stroke="var(--color-ink)" strokeDasharray="3 3" strokeWidth={1.5} />
      )}
      {placed.map((p, i) => {
        const anchor = i === 0 ? 'start' : i === placed.length - 1 ? 'end' : 'middle';
        const row = p.labelBelow ? 'below' : 'above';
        // Slack points already read as zero speed, so the time alone is enough.
        const text = p.crossing ? formatTime(p.time) : `${p.label} ${formatTime(p.time)}`;
        const w = estWidth(text);
        const left = anchor === 'start' ? p.x : anchor === 'end' ? p.x - w : p.x - w / 2;
        const showLabel = left > lastLabelEnd[row] + 4;
        if (showLabel) lastLabelEnd[row] = left + w;

        return (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={p.crossing ? 3 : 4} fill={p.color} />
            {showLabel && (
              <text
                x={p.x}
                y={p.labelBelow ? p.y + 17 : p.y - 10}
                textAnchor={anchor}
                fontSize={10}
                fontWeight={600}
                fill={p.crossing ? 'var(--color-ink-muted)' : 'var(--color-ink)'}
                stroke="var(--color-surface)"
                strokeWidth={3}
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {text}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
