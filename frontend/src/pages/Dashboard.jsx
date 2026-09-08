import React, { useEffect, useState } from 'react';
import { Play, Dumbbell, Award, Flame, Clock, ArrowRight, CheckCircle, TrendingUp } from 'lucide-react';
import { api } from '../services/api';

export default function Dashboard({ onStartWorkout, onNavigateHistory }) {
  const [analytics, setAnalytics] = useState(null);
  const [recentSessions, setRecentSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [summary, sessions] = await Promise.all([
          api.getAnalyticsSummary().catch(() => null),
          api.listWorkoutSessions(null, 5).catch(() => [])
        ]);
        if (summary) setAnalytics(summary);
        if (sessions) setRecentSessions(sessions);
      } catch (err) {
        console.error("Error loading dashboard data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const exercises = [
    {
      id: 'squat',
      title: 'Squats',
      target: 'Quads, Glutes & Core',
      desc: 'Deep parallel flexion with neutral spine and knee stability.',
      tag: 'Milestone 1 Core'
    },
    {
      id: 'pushup',
      title: 'Push-ups',
      target: 'Chest, Shoulders & Triceps',
      desc: '90° elbow depth with straight body-line anti-sag check.',
      tag: 'Upper Body'
    },
    {
      id: 'lunge',
      title: 'Lunges',
      target: 'Hamstrings, Quads & Balance',
      desc: 'Dual knee flexion with upright torso posture.',
      tag: 'Lower Body'
    },
    {
      id: 'bicep_curl',
      title: 'Bicep Curls',
      target: 'Biceps & Forearms',
      desc: 'Full elbow contraction with anti-sway elbow pinning.',
      tag: 'Arms'
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '2.2rem' }}>Workout Dashboard</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Welcome to KINETIQ. Ready for your training session?</p>
      </div>

      {/* Top 4 Metrics */}
      <div className="grid-4">
        <div className="card stat-box">
          <div className="stat-label">Total Workouts</div>
          <div className="stat-val-large">{analytics?.total_workouts ?? 0}</div>
        </div>

        <div className="card stat-box">
          <div className="stat-label">Total Reps</div>
          <div className="stat-val-large" style={{ color: 'var(--success)' }}>
            {analytics?.total_reps ?? 0}
          </div>
        </div>

        <div className="card stat-box">
          <div className="stat-label">Avg Form Score</div>
          <div className="stat-val-large" style={{ color: (analytics?.overall_form_score ?? 100) >= 80 ? 'var(--primary)' : 'var(--warning)' }}>
            {analytics ? Math.round(analytics.overall_form_score) : 100}%
          </div>
        </div>

        <div className="card stat-box">
          <div className="stat-label">Calories Burned</div>
          <div className="stat-val-large" style={{ color: '#f97316' }}>
            {analytics ? Math.round(analytics.total_calories) : 0} <span style={{ fontSize: '1rem' }}>kcal</span>
          </div>
        </div>
      </div>

      {/* Quick Start Exercises */}
      <div>
        <h2 style={{ fontSize: '1.4rem', marginBottom: 16 }}>Start an Exercise</h2>
        <div className="grid-4">
          {exercises.map((ex) => (
            <div key={ex.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span className="brand-badge" style={{ marginBottom: 12, display: 'inline-block' }}>{ex.tag}</span>
                <h3 style={{ fontSize: '1.25rem', marginBottom: 4 }}>{ex.title}</h3>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary)', marginBottom: 8 }}>
                  {ex.target}
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 18 }}>
                  {ex.desc}
                </p>
              </div>

              <button
                className="btn-primary"
                style={{ width: '100%' }}
                onClick={() => onStartWorkout(ex.id)}
              >
                <Play size={16} fill="#ffffff" /> Start {ex.title}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Sessions */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ fontSize: '1.3rem' }}>Recent Workouts</h2>
          <button className="btn-secondary" style={{ padding: '6px 14px', fontSize: '0.85rem' }} onClick={onNavigateHistory}>
            View All History <ArrowRight size={14} />
          </button>
        </div>

        {recentSessions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-muted)' }}>
            <p>No workouts recorded yet. Click "Start Squats" above to log your first session!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {recentSessions.map((session) => (
              <div
                key={session.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '14px 18px',
                  background: 'var(--bg-subtle)',
                  borderRadius: 'var(--radius-md)',
                  flexWrap: 'wrap',
                  gap: 12
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 10, background: 'var(--primary-light)',
                    color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Dumbbell size={20} />
                  </div>
                  <div>
                    <h4 style={{ textTransform: 'capitalize', fontSize: '1rem' }}>{session.exercise} Session</h4>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(session.created_at).toLocaleDateString()} at {new Date(session.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{session.total_reps} reps</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--success)' }}>{session.valid_reps} valid</div>
                  </div>

                  <div style={{
                    padding: '6px 12px',
                    borderRadius: var(--radius-full, 9999px),
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    backgroundColor: session.average_form_score >= 80 ? 'var(--success-light)' : 'var(--warning-light)',
                    color: session.average_form_score >= 80 ? '#065f46' : '#92400e'
                  }}>
                    {Math.round(session.average_form_score)}% Form
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
