import type { CurrentEvent } from '../lib/api/noaaCurrents';

function formatTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function label(type: CurrentEvent['type']): string {
  return type === 'flood' ? 'Flood' : type === 'ebb' ? 'Ebb' : 'Slack';
}

/** Draws a speed curve through today's flood/ebb/slack points and marks "now". */
export function CurrentChart({ currents }: { currents: CurrentEvent[] }) {
  const today = currents.filter((c) => {
    const now = new Date();
    return c.time.toDateString() === now.toDateString();
  });

  if (today.length < 2) {
    return <p className="text-sm text-sand-200/60">Current data unavailable for today.</p>;
  }

  const width = 320;
  const height = 120;
  const padX = 12;
  const padY = 28;

  const minTime = today[0].time.getTime();
  const maxTime = today[today.length - 1].time.getTime();
  const maxSpeed = Math.max(...today.map((c) => c.speedKnots), 0.1);

  const x = (t: number) => padX + ((t - minTime) / (maxTime - minTime || 1)) * (width - padX * 2);
  const y = (s: number) => height - padY - (s / maxSpeed) * (height - padY * 2);

  const points = today.map((c) => `${x(c.time.getTime())},${y(c.speedKnots)}`).join(' ');
  const now = new Date();
  const nowX = x(Math.min(Math.max(now.getTime(), minTime), maxTime));

  // Rough per-character width at fontSize 10 in viewBox units — used to skip
  // a label when it would overlap the previously drawn one, rather than
  // letting adjacent labels render on top of each other.
  const estWidth = (s: string) => s.length * 5.3;
  let lastLabelEnd = -Infinity;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
      <polyline points={points} fill="none" stroke="var(--color-teal-400)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      {now.getTime() >= minTime && now.getTime() <= maxTime && (
        <line x1={nowX} y1={0} x2={nowX} y2={height - padY} stroke="var(--color-sun-400)" strokeDasharray="3 3" strokeWidth={1.5} />
      )}
      {today.map((c, i) => {
        const cx = x(c.time.getTime());
        const cy = y(c.speedKnots);
        const anchor = i === 0 ? 'start' : i === today.length - 1 ? 'end' : 'middle';
        const text = `${label(c.type)} ${formatTime(c.time)}`;
        const w = estWidth(text);
        const left = anchor === 'start' ? cx : anchor === 'end' ? cx - w : cx - w / 2;
        const showLabel = left > lastLabelEnd + 4;
        if (showLabel) lastLabelEnd = left + w;

        return (
          <g key={i}>
            <circle
              cx={cx}
              cy={cy}
              r={c.type === 'slack' ? 3 : 4}
              fill={c.type === 'flood' ? 'var(--color-tide-rising)' : c.type === 'ebb' ? 'var(--color-tide-falling)' : 'var(--color-sand-300)'}
            />
            {showLabel && (
              <text
                x={cx}
                y={cy - 10}
                textAnchor={anchor}
                fontSize={10}
                fill="var(--color-sand-300)"
                stroke="var(--color-deep-950)"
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
