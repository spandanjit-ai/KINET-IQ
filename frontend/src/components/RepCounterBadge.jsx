import React from 'react';
import { Award, Flame } from 'lucide-react';

export default function RepCounterBadge({ repCount, validReps, currentPhase }) {
  return (
    <div className="stat-box" style={{ background: 'var(--bg-card)', position: 'relative', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute',
        top: -15,
        right: -15,
        width: 60,
        height: 60,
        background: 'var(--primary-glow)',
        borderRadius: '50%',
        zIndex: 0
      }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <div className="stat-label">REPETITIONS</div>
        <div className="stat-val-large" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <span>{repCount}</span>
        </div>

        <div style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 12,
          marginTop: 8,
          fontSize: '0.82rem',
          fontWeight: 600,
          color: 'var(--text-secondary)'
        }}>
          <span style={{ color: 'var(--success)' }}>✔ {validReps} Perfect</span>
          {repCount - validReps > 0 && (
            <span style={{ color: 'var(--warning)' }}>⚠ {repCount - validReps} Imprecise</span>
          )}
        </div>
      </div>
    </div>
  );
}
