import React from 'react';
import { Play, Sparkles, ShieldCheck, Volume2, Award, Zap, ArrowRight, Video, Target } from 'lucide-react';

export default function LandingPage({ onStartWorkout, onSelectExercise }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 60, padding: '20px 0 60px' }}>
      {/* Hero Section */}
      <section style={{ textAlign: 'center', maxWidth: 840, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          background: 'var(--primary-light)',
          color: 'var(--primary)',
          padding: '6px 16px',
          borderRadius: 'var(--radius-full)',
          fontSize: '0.88rem',
          fontWeight: 700
        }}>
          <Sparkles size={16} /> Second-Year CSE Innovative Design Project
        </div>

        <h1 style={{ fontSize: '3.4rem', lineHeight: 1.15, fontWeight: 800 }}>
          Master Your Form with Real-Time <span style={{ color: 'var(--primary)' }}>AI Fitness Coaching</span>
        </h1>

        <p style={{ fontSize: '1.15rem', color: 'var(--text-secondary)', maxWidth: 680, lineHeight: 1.6 }}>
          KINETIQ turns your ordinary laptop webcam into an intelligent biomechanical coach. Detect 33 body joints, track repetition cadence, receive live audio corrections, and track form improvement.
        </p>

        <div style={{ display: 'flex', gap: 16, marginTop: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            className="btn-primary"
            style={{ fontSize: '1.05rem', padding: '14px 32px' }}
            onClick={() => onStartWorkout('squat')}
          >
            <Play size={20} fill="#ffffff" /> Launch Squat Prototype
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
