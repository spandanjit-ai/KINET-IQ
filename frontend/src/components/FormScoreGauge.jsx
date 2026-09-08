import React from 'react';

export default function FormScoreGauge({ score = 100, label = "Form Score" }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const normalizedScore = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (normalizedScore / 100) * circumference;

  let color = '#10b981'; // Green
  let qualityText = 'Excellent Form';

  if (normalizedScore < 60) {
    color = '#ef4444'; // Red
    qualityText = 'Needs Adjustment';
  } else if (normalizedScore < 80) {
    color = '#f59e0b'; // Orange
    qualityText = 'Good Effort';
  }

  return (
    <div className="stat-box">
      <div className="stat-label">{label}</div>
      <div className="score-gauge-wrap">
        <svg width="120" height="120">
          <circle
            className="gauge-bg"
            cx="60"
            cy="60"
            r={radius}
          />
          <circle
            className="gauge-progress"
            cx="60"
            cy="60"
            r={radius}
            stroke={color}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
          <text
            x="60"
            y="66"
            textAnchor="middle"
            fontFamily="var(--font-heading)"
            fontSize="26"
            fontWeight="800"
            fill="var(--text-primary)"
          >
            {Math.round(normalizedScore)}%
          </text>
        </svg>

        <div style={{
          marginTop: 6,
          fontSize: '0.82rem',
          fontWeight: 700,
          color: color,
          textTransform: 'uppercase',
          letterSpacing: '0.04em'
        }}>
          {qualityText}
        </div>
      </div>
    </div>
  );
}
