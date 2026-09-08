import React, { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Award, Flame, Calendar, CheckCircle2 } from 'lucide-react';
import AnalyticsChart from '../components/AnalyticsChart';
import { api } from '../services/api';

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const data = await api.getAnalyticsSummary();
        setAnalytics(data);
      } catch (err) {
        console.error("Failed to load analytics:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div>
        <h1 style={{ fontSize: '2.2rem' }}>Progress Analytics</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Track your exercise consistency, repetition volume, and biomechanical accuracy.</p>
      </div>

      {/* Metric Cards */}
      <div className="grid-4">
        <div className="card stat-box">
          <div className="stat-label">Total Workouts</div>
          <div className="stat-val-large">{analytics?.total_workouts ?? 0}</div>
        </div>

        <div className="card stat-box">
          <div className="stat-label">Total Reps Completed</div>
          <div className="stat-val-large" style={{ color: 'var(--success)' }}>
            {analytics?.total_reps ?? 0}
          </div>
        </div>

        <div className="card stat-box">
          <div className="stat-label">Overall Form Accuracy</div>
          <div className="stat-val-large" style={{ color: (analytics?.overall_form_score ?? 100) >= 80 ? 'var(--primary)' : 'var(--warning)' }}>
            {analytics ? Math.round(analytics.overall_form_score) : 100}%
          </div>
        </div>

        <div className="card stat-box">
          <div className="stat-label">Total Calories</div>
          <div className="stat-val-large" style={{ color: '#f97316' }}>
            {analytics ? Math.round(analytics.total_calories) : 0} <span style={{ fontSize: '1rem' }}>kcal</span>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid-2">
        <AnalyticsChart
          data={analytics?.daily_volume || []}
          title="Daily Repetition Volume"
          valueKey="total_reps"
          color="#2563eb"
        />

        <AnalyticsChart
          data={analytics?.daily_volume || []}
          title="Daily Average Form Score (%)"
          valueKey="average_score"
          color="#10b981"
        />
      </div>

      {/* Exercise Performance Breakdown */}
      <div className="card">
        <h2 style={{ fontSize: '1.3rem', marginBottom: 18 }}>Movement Accuracy Breakdown</h2>
        {(!analytics?.exercise_breakdown || analytics.exercise_breakdown.length === 0) ? (
          <p style={{ color: 'var(--text-muted)' }}>No exercise data recorded yet.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
            {analytics.exercise_breakdown.map((stat, i) => (
              <div key={i} style={{ padding: 16, background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                <h4 style={{ textTransform: 'capitalize', fontSize: '1.1rem', marginBottom: 8 }}>{stat.exercise}</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.88rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Sessions:</span>
                    <strong>{stat.total_workouts}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Total Reps:</span>
                    <strong>{stat.total_reps} ({stat.valid_reps} clean)</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Avg Form Score:</span>
                    <strong style={{ color: stat.average_form_score >= 80 ? 'var(--success)' : 'var(--warning)' }}>
                      {Math.round(stat.average_form_score)}%
                    </strong>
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
