import React from 'react';
import { Trophy, Clock, Flame, CheckCircle, AlertTriangle, ArrowRight } from 'lucide-react';

export default function WorkoutSummaryModal({
  isOpen,
  onClose,
  summaryData,
  onSaveAndExit
}) {
  if (!isOpen || !summaryData) return null;

  const {
    exercise = 'Squat',
    totalReps = 0,
    validReps = 0,
    averageScore = 100,
    durationSeconds = 0,
    calories = 0,
    faults = []
  } = summaryData;

  const minutes = Math.floor(durationSeconds / 60);
  const seconds = Math.floor(durationSeconds % 60);
  const timeFormatted = `${minutes}m ${seconds < 10 ? '0' : ''}${seconds}s`;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            color: '#ffffff',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
            boxShadow: '0 4px 16px rgba(16,185,129,0.3)'
          }}>
            <Trophy size={32} />
          </div>
          <h2>Workout Completed!</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Great job finishing your <strong style={{ color: 'var(--primary)', textTransform: 'capitalize' }}>{exercise}</strong> session.
          </p>
        </div>

        {/* 4-Stat Grid */}
        <div className="grid-2" style={{ marginBottom: 24 }}>
          <div className="stat-box">
            <div className="stat-label">Total Reps</div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800, color: 'var(--primary)' }}>
              {totalReps} <span style={{ fontSize: '0.9rem', color: 'var(--success)' }}>({validReps} clean)</span>
            </div>
          </div>

          <div className="stat-box">
            <div className="stat-label">Avg Form Score</div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800, color: averageScore >= 80 ? 'var(--success)' : 'var(--warning)' }}>
              {Math.round(averageScore)}%
            </div>
          </div>

          <div className="stat-box">
            <div className="stat-label">Duration</div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Clock size={18} color="var(--primary)" /> {timeFormatted}
            </div>
          </div>

          <div className="stat-box">
            <div className="stat-label">Est. Calories</div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Flame size={18} color="#f97316" /> {Math.round(calories)} kcal
            </div>
          </div>
        </div>

        {/* Form Coaching Insights */}
        {faults && faults.length > 0 ? (
          <div style={{
            background: 'var(--bg-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: 16,
            marginBottom: 24
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
              <AlertTriangle size={16} color="var(--warning)" /> Form Areas to Focus On Next Time:
            </div>
            <ul style={{ paddingLeft: 20, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {faults.slice(0, 3).map((fault, i) => (
                <li key={i}>{fault}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div style={{
            background: 'var(--success-light)',
            color: '#065f46',
            borderRadius: 'var(--radius-md)',
            padding: 14,
            marginBottom: 24,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: '0.9rem',
            fontWeight: 600
          }}>
            <CheckCircle size={20} />
            <span>Mastery Level Form! Zero biomechanical errors detected throughout the workout.</span>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn-secondary" style={{ flex: 1 }} onClick={onClose}>
            Discard Session
          </button>
          <button className="btn-primary" style={{ flex: 2 }} onClick={onSaveAndExit}>
            Save to History <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
