import React from 'react';

export default function AnalyticsChart({ data = [], title = "Daily Repetition Volume", valueKey = "total_reps", color = "#2563eb" }) {
  if (!data || data.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
        <p>No workout data recorded yet. Complete your first session to unlock trends!</p>
      </div>
    );
  }

  const maxVal = Math.max(...data.map(d => d[valueKey] || 0), 10);
  const chartHeight = 160;

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h3 style={{ fontSize: '1.1rem' }}>{title}</h3>
        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Last {data.length} Days</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: chartHeight, paddingTop: 20 }}>
        {data.map((item, idx) => {
          const val = item[valueKey] || 0;
          const barHeight = (val / maxVal) * (chartHeight - 30);
          const dateLabel = item.date ? item.date.slice(5) : `#${idx + 1}`;

          return (
            <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                {val}
              </span>
              <div
                style={{
                  width: '100%',
                  maxWidth: 32,
                  height: Math.max(6, barHeight),
                  backgroundColor: color,
                  borderRadius: '6px 6px 0 0',
                  transition: 'height 0.3s ease',
                  boxShadow: `0 2px 8px ${color}40`
                }}
              />
              <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                {dateLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
