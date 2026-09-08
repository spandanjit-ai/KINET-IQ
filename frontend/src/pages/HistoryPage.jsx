import React, { useState, useEffect } from 'react';
import { Dumbbell, Calendar, Clock, Flame, Trash2, ChevronDown, ChevronUp, Award } from 'lucide-react';
import { api } from '../services/api';

export default function HistoryPage() {
  const [sessions, setSessions] = useState([]);
  const [selectedExercise, setSelectedExercise] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [detailedSession, setDetailedSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSessions();
  }, [selectedExercise]);

  async function loadSessions() {
    try {
      setLoading(true);
      const data = await api.listWorkoutSessions(selectedExercise === 'all' ? null : selectedExercise);
      setSessions(data || []);
    } catch (err) {
      console.error("Error loading workout history:", err);
    } finally {
      setLoading(false);
    }
  }

  async function toggleExpand(sessionId) {
    if (expandedId === sessionId) {
      setExpandedId(null);
      setDetailedSession(null);
      return;
    }
    setExpandedId(sessionId);
    try {
      const detail = await api.getWorkoutSessionDetail(sessionId);
      setDetailedSession(detail);
    } catch (err) {
      console.error("Failed to load session details:", err);
    }
  }

  async function handleDeleteSession(e, sessionId) {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this workout log?")) return;
    try {
      await api.deleteWorkoutSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (err) {
      console.error("Failed to delete session:", err);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header & Filter */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: '2.2rem' }}>Workout History</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Review all past training sessions and biomechanical accuracy.</p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {['all', 'squat', 'pushup', 'lunge', 'bicep_curl'].map((ex) => (
            <button
              key={ex}
              onClick={() => setSelectedExercise(ex)}
              className={selectedExercise === ex ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '6px 14px', fontSize: '0.85rem', textTransform: 'capitalize' }}
            >
              {ex === 'all' ? 'All Exercises' : ex.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* List of Sessions */}
      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
          Loading your workout history...
        </div>
      ) : sessions.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 50, color: 'var(--text-muted)' }}>
          <Dumbbell size={48} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
          <h3>No workout logs found</h3>
          <p style={{ marginTop: 6 }}>Complete a live training session to record your progress.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {sessions.map((session) => {
            const isExpanded = expandedId === session.id;
            const minutes = Math.floor(session.duration_seconds / 60);
            const seconds = Math.floor(session.duration_seconds % 60);

            return (
              <div key={session.id} className="card" style={{ padding: 20 }}>
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', flexWrap: 'wrap', gap: 16 }}
                  onClick={() => toggleExpand(session.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 12, background: 'var(--primary-light)',
                      color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      <Dumbbell size={22} />
                    </div>
                    <div>
                      <h3 style={{ textTransform: 'capitalize', fontSize: '1.15rem' }}>{session.exercise}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        <Calendar size={14} />
                        <span>{new Date(session.created_at).toLocaleDateString()}</span>
                        <span>•</span>
                        <Clock size={14} />
                        <span>{minutes}m {seconds}s</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--primary)' }}>
                        {session.total_reps} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>reps</span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--success)' }}>
                        {session.valid_reps} clean reps
                      </div>
                    </div>

                    <div style={{
                      padding: '8px 16px',
                      borderRadius: var(--radius-full, 9999px),
                      fontSize: '0.9rem',
                      fontWeight: 800,
                      backgroundColor: session.average_form_score >= 80 ? 'var(--success-light)' : 'var(--warning-light)',
                      color: session.average_form_score >= 80 ? '#065f46' : '#92400e'
                    }}>
                      {Math.round(session.average_form_score)}% Form
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        className="btn-secondary"
                        style={{ padding: '6px 10px', color: 'var(--danger)' }}
                        onClick={(e) => handleDeleteSession(e, session.id)}
                        title="Delete session"
                      >
                        <Trash2 size={16} />
                      </button>
                      {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && detailedSession && detailedSession.id === session.id && (
                  <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
                    <h4 style={{ fontSize: '0.92rem', marginBottom: 12, color: 'var(--text-secondary)' }}>
                      Repetition-by-Repetition Breakdown:
                    </h4>

                    {detailedSession.reps && detailedSession.reps.length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
                        {detailedSession.reps.map((rep) => (
                          <div
                            key={rep.id}
                            style={{
                              padding: '10px 14px',
                              background: 'var(--bg-subtle)',
                              borderRadius: 'var(--radius-sm)',
                              border: rep.is_valid ? '1px solid var(--border-color)' : '1px solid #fecaca'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.88rem' }}>
                              <span>Rep #{rep.rep_number}</span>
                              <span style={{ color: rep.form_score >= 80 ? 'var(--success)' : 'var(--warning)' }}>
                                {Math.round(rep.form_score)}%
                              </span>
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                              Depth: {Math.round(rep.peak_flexion_angle)}° • {rep.duration_seconds.toFixed(1)}s
                            </div>
                            {rep.faults && rep.faults.length > 0 && (
                              <div style={{ fontSize: '0.75rem', color: 'var(--danger)', marginTop: 4 }}>
                                {rep.faults[0]}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No per-rep logs recorded for this set.</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
