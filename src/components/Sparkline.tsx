interface SparklineProps {
  values: number[];
  max?: number;
  min?: number;
  color?: string;
  height?: number;
  className?: string;
}

export function Sparkline({
  values,
  max = 100,
  min = 0,
  color = 'var(--accent)',
  height = 56,
  className = '',
}: SparklineProps) {
  if (values.length < 2) {
    return <div style={{ height }} className={className} />;
  }

  const width = 260;
  const span = Math.max(1, max - min);
  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const clamped = Math.min(max, Math.max(min, v));
    const y = height - ((clamped - min) / span) * (height - 8) - 4;
    return { x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const gradId = `spark-${Math.abs(color.split('').reduce((a, c) => a + c.charCodeAt(0), 0))}-${height}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={`w-full overflow-visible ${className}`}
      style={{ height }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
