const colorFor = (score: number) =>
  score >= 70 ? 'var(--color-teal-300)' : score >= 40 ? 'var(--color-sun-400)' : 'var(--color-sand-200)';

export function ScoreGauge({ score, size = 118 }: { score: number; size?: number }) {
  const strokeWidth = size * 0.085;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  const color = colorFor(score);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={strokeWidth} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 0.4s ease' }}
      />
      <text x="50%" y="47%" textAnchor="middle" dominantBaseline="middle" fontFamily="var(--font-display)" fontSize={size * 0.29} fontWeight={600} fill={color}>
        {Math.round(score)}
      </text>
      <text x="50%" y="70%" textAnchor="middle" dominantBaseline="middle" fontSize={size * 0.085} letterSpacing={1} fill="var(--color-sand-200)" opacity={0.45}>
        SCORE
      </text>
    </svg>
  );
}
