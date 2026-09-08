import React from 'react';
import { Play, Check, Camera, Eye, Activity, Shield } from 'lucide-react';

export default function ExerciseSelect({ onSelectExercise }) {
  const exercises = [
    {
      id: 'squat',
      name: 'Squat',
      category: 'Lower Body & Core',
      difficulty: 'Beginner to Advanced',
      cameraTip: 'Side view at hip height, 2.5 meters away so feet and head are both visible.',
      checkpoints: [
        'Knee flexion angle < 100° at bottom (parallel depth)',
        'Upright torso > 55° (no severe forward spine collapse)',
        'Knee alignment tracking over toes (no inward knee cave)',
        'Full hip and knee lockout extension (> 160°) at top'
      ],
      recommendedReps: '10–15 reps per set'
    },
    {
      id: 'pushup',
      name: 'Push-up',
      category: 'Chest, Triceps & Core',
      difficulty: 'Intermediate',
      cameraTip: 'Side view at floor level, 2–3 meters away capturing full body line.',
      checkpoints: [
        'Elbow flexion angle < 95° at bottom inflection',
        'Straight plank line from shoulders through hips to ankles',
        'Anti-sag and anti-pike core engagement',
        'Controlled cadence and full top lockout (> 155°)'
      ],
      recommendedReps: '8–12 reps per set'
    },
    {
      id: 'lunge',
      name: 'Forward / Reverse Lunge',
      category: 'Legs, Glutes & Balance',
      difficulty: 'Intermediate',
      cameraTip: 'Side profile view, full body from head to back foot visible.',
      checkpoints: [
        'Lead knee flexion to ~90°–105°',
        'Back knee dips smoothly toward floor',
        'Vertical upright torso posture',
        'Smooth drive back to standing position'
      ],
      recommendedReps: '10 reps per leg'
    },
    {
      id: 'bicep_curl',
      name: 'Bicep Curl',
      category: 'Arms & Forearms',
      difficulty: 'Beginner',
      cameraTip: 'Front or 45° angle view, waist-up framing with arms clearly visible.',
      checkpoints: [
        'Full peak contraction at top (< 50° elbow flexion)',
        'Full extension at bottom (> 150°)',
        'Elbows pinned at sides (no upper arm forward swinging)',
        'Controlled eccentric descent'
      ],
      recommendedReps: '10–12 reps per set'
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div>
        <h1 style={{ fontSize: '2.2rem' }}>Exercise Library</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Select a movement to view coaching checkpoints and launch the real-time AI session.
        </p>
      </div>

      <div className="grid-2" style={{ gap: 24 }}>
        {exercises.map((ex) => (
          <div key={ex.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <span className="brand-badge">{ex.category}</span>
                  <h2 style={{ fontSize: '1.6rem', marginTop: 6 }}>{ex.name}</h2>
                </div>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>{ex.difficulty}</span>
              </div>

              {/* Camera Tip */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: 'var(--bg-subtle)',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.85rem',
                color: 'var(--text-secondary)',
                marginBottom: 16
              }}>
                <Camera size={18} color="var(--primary)" />
                <span><strong>Camera Setup:</strong> {ex.cameraTip}</span>
              </div>

              {/* Form Checkpoints */}
              <div style={{ marginBottom: 20 }}>
                <h4 style={{ fontSize: '0.9rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.04em' }}>
                  AI Biomechanical Checkpoints:
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {ex.checkpoints.map((cp, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                      <Check size={16} color="var(--success)" style={{ marginTop: 3, flexShrink: 0 }} />
                      <span>{cp}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              className="btn-primary"
              style={{ width: '100%', padding: '12px' }}
              onClick={() => onSelectExercise(ex.id)}
            >
              <Play size={18} fill="#ffffff" /> Start {ex.name} Session
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
