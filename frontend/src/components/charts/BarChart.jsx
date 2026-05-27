/**
 * Pure CSS/SVG Horizontal Bar Chart — no external dependencies.
 * @param {{ data: { label: string, value: number, color?: string }[], maxValue?: number, title?: string }} props
 */
export default function BarChart({ data = [], maxValue, title }) {
  const max = maxValue || Math.max(...data.map(d => d.value), 1);
  const COLORS = ['#7c5cfc', '#06b6d4', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

  return (
    <div>
      {title && <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>{title}</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {data.map((d, i) => {
          const pct = max > 0 ? (d.value / max) * 100 : 0;
          const color = d.color || COLORS[i % COLORS.length];
          return (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: '65%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.label}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{d.value}</span>
              </div>
              <div style={{ height: 8, borderRadius: 4, background: 'var(--border-glass)', overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: 4, background: `linear-gradient(90deg, ${color}, ${color}dd)`,
                  width: `${pct}%`, transition: 'width 0.6s ease',
                }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
