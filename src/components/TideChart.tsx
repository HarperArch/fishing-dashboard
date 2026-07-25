import type { TideEvent } from '../lib/api/noaaTides';

function formatTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/** Draws a smooth sine-ish tide curve through today's high/low points and marks "now". */
export function TideChart({ tides }: { tides: TideEvent[] }) {
  const today = tides.filter((t) => {
    const now = new Date();
    return t.time.toDateString() === now.toDateString();
  });

  if (today.length < 2) {
    return <p className="text-sm text-sand-200/60">Tide data unavailable for today.</p>;
  }

  const width = 320;
  const height = 120;
  const padX = 12;
  const padY = 28;

  const minTime = today[0].time.getTime();
  const maxTime = today[today.length - 1].time.getTime();
  const minH = Math.min(...today.map((t) => t.heightFt));
  const maxH = Math.max(...today.map((t) => t.heightFt));

  const x = (t: number) => padX + ((t - minTime) / (maxTime - minTime || 1)) * (width - padX * 2);
  const y = (h: number) => height - padY - ((h - minH) / (maxH - minH || 1)) * (height - padY * 2);

  const points = today.map((t) => `${x(t.time.getTime())},${y(t.heightFt)}`).join(' ');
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
      {today.map((t, i) => {
        const cx = x(t.time.getTime());
        const cy = y(t.heightFt);
        const anchor = i === 0 ? 'start' : i === today.length - 1 ? 'end' : 'middle';
        const text = `${t.type === 'high' ? 'H' : 'L'} ${formatTime(t.time)}`;
        const w = estWidth(text);
        const left = anchor === 'start' ? cx : anchor === 'end' ? cx - w : cx - w / 2;
        const showLabel = left > lastLabelEnd + 4;
        if (showLabel) lastLabelEnd = left + w;

        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={4} fill={t.type === 'high' ? 'var(--color-tide-rising)' : 'var(--color-tide-falling)'} />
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
