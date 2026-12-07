import React from 'react';
import { Play, Sparkles, ShieldCheck, Volume2, Award, Zap, ArrowRight, Video, Target } from 'lucide-react';

export default function LandingPage({ onStartWorkout, onSelectExercise, isDarkMode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 40, padding: '10px 0 60px' }}>
      {/* Hero Section matching PPT Slide */}
      <section style={{ textAlign: 'center', maxWidth: 960, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <h1 className="hero-title">
          <span className="hero-title-underline">KINET-IQ</span>
        </h1>

        <div className="hero-subtitle">
          AI-Assisted Exercise Form & Repetition Analysis Using Real-Time Computer Vision
        </div>

        <div className="hero-tagline">
          Train. Analyze. Improve.
        </div>

        <div className="hero-meta">
          Innovative Design Project (IDP) 2026–2027 | School of Computer Science and Engineering (SCOPE), Vellore Institute of Technology (VIT)
        </div>

        {/* PPT Team & Faculty Cards with Glowing Neon Borders */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 24,
          width: '100%',
          maxWidth: 900,
          marginTop: 18,
          marginBottom: 16
        }}>
          {/* Project Team Card */}
          <div className="ppt-card">
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 16, color: isDarkMode ? '#ffffff' : 'var(--text-primary)' }}>
              Project Team
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '1.02rem', color: isDarkMode ? '#cbd5e1' : 'var(--text-secondary)', lineHeight: 1.6 }}>
              <div>Rishav Singh (25BCE5224)</div>
              <div>Spandanjit Mishra (25BCE5310)</div>
              <div>Sai Subham Panda (25BCE5524)</div>
            </div>
          </div>

          {/* Guides & HOD Card */}
          <div className="ppt-card">
            <div style={{ marginBottom: 14 }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 6, color: isDarkMode ? '#ffffff' : 'var(--text-primary)' }}>
                Panel Guide
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '1.02rem', color: isDarkMode ? '#cbd5e1' : 'var(--text-secondary)' }}>
                <div>Dr. Jayanthi R</div>
                <div>Dr.Sharmila Devi S</div>
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 4, color: isDarkMode ? '#ffffff' : 'var(--text-primary)' }}>
                Faculty Guide
              </h3>
              <div style={{ fontSize: '1.02rem', color: isDarkMode ? '#cbd5e1' : 'var(--text-secondary)' }}>
                Dr. Kumar K
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 4, color: isDarkMode ? '#ffffff' : 'var(--text-primary)' }}>
                Head of Department
              </h3>
              <div style={{ fontSize: '1.02rem', color: isDarkMode ? '#cbd5e1' : 'var(--text-secondary)' }}>
                Dr. Prassanna J
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            className="btn-primary"
            style={{ fontSize: '1.05rem', padding: '14px 32px' }}
            onClick={() => onStartWorkout('squat')}
          >
            <Play size={20} fill="currentColor" /> Launch Squat Prototype
          </button>
          <button
            className="btn-secondary"
            style={{ fontSize: '1.05rem', padding: '14px 28px' }}
            onClick={onSelectExercise}
          >
            Explore All Exercises <ArrowRight size={18} />
          </button>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="grid-3">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12, background: '#dbeafe', color: '#2563eb',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Target size={24} />
          </div>
          <h3>Joint-Angle Kinematics</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6 }}>
            Accurate vector dot-product angle calculations across knees, elbows, hips, and spine with adaptive EMA jitter reduction.
          </p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12, background: '#d1fae5', color: '#059669',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Volume2 size={24} />
          </div>
          <h3>Spoken Audio Corrections</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6 }}>
            Instant voice cues in your browser for back rounding, shallow squat depth, and knee cave with smart repetition anti-spam throttling.
          </p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12, background: '#fef3c7', color: '#d97706',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Award size={24} />
          </div>
          <h3>0–100% Form Score</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6 }}>
            Every repetition is scored objectively against biomechanical standards, providing instant feedback and long-term session trends.
          </p>
        </div>
      </section>

      {/* Exercises Showcase Banner */}
      <section className="card" style={{
        background: 'linear-gradient(135deg, var(--bg-card) 0%, var(--bg-subtle) 100%)',
        border: '1px solid var(--border-color)',
        padding: 36
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 24 }}>
          <div>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>Supported Movements</span>
            <h2 style={{ fontSize: '1.8rem', marginTop: 4 }}>Squats, Push-ups, Lunges & Bicep Curls</h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6, maxWidth: 540 }}>
              Engineered with dedicated state machines, range-of-motion detection, and posture fault classification for each movement.
            </p>
          </div>
          <button className="btn-primary" onClick={onSelectExercise}>
            Select Exercise <ArrowRight size={18} />
          </button>
        </div>
      </section>
    </div>
  );
}
