import { useMemo } from 'react';

/**
 * Pure SVG Donut Chart — no external dependencies.
 * @param {{ data: { label: string, value: number, color: string }[], size?: number, strokeWidth?: number, title?: string }} props
 */
export default function DonutChart({ data = [], size = 180, strokeWidth = 28, title }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  const segments = useMemo(() => {
    let offset = 0;
    return data.map(d => {
      const pct = total > 0 ? d.value / total : 0;
      const dashLen = pct * circumference;
      const seg = { ...d, pct, dashLen, offset };
      offset += dashLen;
      return seg;
    });
  }, [data, total, circumference]);

  return (
    <div style={{ textAlign: 'center' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        {/* Background ring */}
        <circle cx={center} cy={center} r={radius} fill="none"
          stroke="var(--border-glass)" strokeWidth={strokeWidth} opacity={0.3} />
        {/* Data segments */}
        {segments.map((s, i) => (
          <circle key={i} cx={center} cy={center} r={radius} fill="none"
            stroke={s.color} strokeWidth={strokeWidth}
            strokeDasharray={`${s.dashLen} ${circumference - s.dashLen}`}
            strokeDashoffset={-s.offset}
            style={{ transition: 'stroke-dasharray 0.6s ease, stroke-dashoffset 0.6s ease' }}
          />
        ))}
        {/* Center text */}
        <text x={center} y={center} textAnchor="middle" dominantBaseline="central"
          fill="var(--text-primary)" fontSize={size * 0.16} fontWeight={700}
          style={{ transform: 'rotate(90deg)', transformOrigin: 'center' }}>
          {total}
        </text>
      </svg>
      {title && <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginTop: 8 }}>{title}</div>}
      {/* Legend */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', justifyContent: 'center', marginTop: 10 }}>
        {data.map((d, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-secondary)' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: d.color, flexShrink: 0 }} />
            <span>{d.label}</span>
            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
