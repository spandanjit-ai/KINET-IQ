import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, CheckCircle, Volume2, VolumeX, Eye, Flame, Clock } from 'lucide-react';
import CameraFeed from '../components/CameraFeed';
import RepCounterBadge from '../components/RepCounterBadge';
import FormScoreGauge from '../components/FormScoreGauge';
import FeedbackBanner from '../components/FeedbackBanner';
import WorkoutSummaryModal from '../components/WorkoutSummaryModal';
import { voiceCoach } from '../services/voiceCoach';
import { api } from '../services/api';

export default function LiveWorkout({ selectedExercise = 'squat', onFinishAndNavigate }) {
  const [exercise, setExercise] = useState(selectedExercise);
  const [isPaused, setIsPaused] = useState(false);
  const [repCount, setRepCount] = useState(0);
  const [validReps, setValidReps] = useState(0);
  const [currentScore, setCurrentScore] = useState(100);
  const [currentAngle, setCurrentAngle] = useState(180);
  const [currentPhase, setCurrentPhase] = useState('idle');
  const [feedbackList, setFeedbackList] = useState([]);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [workoutDuration, setWorkoutDuration] = useState(0);
  const [repLogs, setRepLogs] = useState([]);
  const [allSessionFaults, setAllSessionFaults] = useState(new Set());
  const [showSummary, setShowSummary] = useState(false);
  const [summaryData, setSummaryData] = useState(null);

  const wsRef = useRef(null);
  const timerRef = useRef(null);

  // Sync selected exercise prop
  useEffect(() => {
    setExercise(selectedExercise);
    resetWorkout();
  }, [selectedExercise]);

  // Workout duration timer
  useEffect(() => {
    if (!isPaused && !showSummary) {
      timerRef.current = setInterval(() => {
        setWorkoutDuration((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isPaused, showSummary]);

  // WebSocket connection for real-time inference
  useEffect(() => {
    let ws = null;
    try {
      ws = new WebSocket('ws://localhost:8000/ws/live');

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'SET_EXERCISE', exercise }));
      };

      ws.onmessage = (event) => {
        if (isPaused) return;
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'ANALYSIS_UPDATE') {
            setRepCount(data.rep_count);
            setCurrentScore(data.current_form_score);
            setCurrentAngle(data.current_angle);
            setCurrentPhase(data.phase);
            setFeedbackList(data.feedback || []);

            // Audio coaching
            if (data.feedback && data.feedback.length > 0) {
              const topFb = data.feedback[0];
              if (topFb.severity === 'critical' || topFb.severity === 'warning') {
                voiceCoach.speak(topFb.message, topFb.severity);
                setAllSessionFaults((prev) => new Set([...prev, topFb.message]));
              }
            }

            // On rep completed
            if (data.is_rep_completed && data.last_rep) {
              voiceCoach.speakRepCount(data.rep_count);
              if (data.last_rep.is_valid) {
                setValidReps((prev) => prev + 1);
              }
              setRepLogs((prev) => [...prev, data.last_rep]);
            }
          }
        } catch (err) {
          console.error("WS message parse error:", err);
        }
      };

      wsRef.current = ws;
    } catch (e) {
      console.warn("Could not connect WebSocket:", e);
    }

    return () => {
      if (ws) ws.close();
    };
  }, [exercise, isPaused]);

  // Handle landmarks detected from CameraFeed
  const handleLandmarksDetected = (landmarks) => {
    if (isPaused || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return;
    }

    wsRef.current.send(JSON.stringify({
      type: 'FRAME_LANDMARKS',
      exercise,
      landmarks,
      timestamp_ms: Date.now()
    }));
  };

  const handleToggleVoice = () => {
    const nextState = !voiceEnabled;
    setVoiceEnabled(nextState);
    voiceCoach.setEnabled(nextState);
  };

  const resetWorkout = () => {
    setRepCount(0);
    setValidReps(0);
    setCurrentScore(100);
    setWorkoutDuration(0);
    setRepLogs([]);
    setAllSessionFaults(new Set());
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'RESET' }));
    }
  };

  const handleFinishWorkout = () => {
    const avgScore = repLogs.length > 0
      ? repLogs.reduce((acc, r) => acc + r.form_score, 0) / repLogs.length
      : currentScore;

    // Estimate calories (~0.32 kcal per squat/pushup)
    const calories = repCount * 0.35 + (workoutDuration / 60) * 4.0;

    const summary = {
      exercise,
      totalReps: repCount,
      validReps: validReps,
      averageScore: avgScore,
      durationSeconds: workoutDuration,
      calories: calories,
      faults: Array.from(allSessionFaults),
      reps: repLogs
    };

    setSummaryData(summary);
    setShowSummary(true);
  };

  const handleSaveAndExit = async () => {
    if (!summaryData) return;
    try {
      const payload = {
        session_uuid: `session-${Date.now()}`,
        exercise: summaryData.exercise,
        duration_seconds: summaryData.durationSeconds,
        total_reps: summaryData.totalReps,
        valid_reps: summaryData.validReps,
        average_form_score: summaryData.averageScore,
        calories_burned: summaryData.calories,
        primary_faults: summaryData.faults,
        reps: summaryData.reps.map((r, i) => ({
          rep_number: r.rep_number || i + 1,
          is_valid: r.is_valid ?? true,
          form_score: r.form_score || 100.0,
          duration_seconds: r.duration_seconds || 2.0,
          peak_flexion_angle: r.peak_flexion_angle || 90.0,
          faults: r.faults || []
        }))
      };

      await api.saveWorkoutSession(payload);
    } catch (err) {
      console.error("Failed to save session to DB:", err);
    } finally {
      setShowSummary(false);
      if (onFinishAndNavigate) onFinishAndNavigate('history');
    }
  };

  const minutes = Math.floor(workoutDuration / 60);
  const seconds = workoutDuration % 60;
  const timeDisplay = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Controls Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <select
            value={exercise}
            onChange={(e) => setExercise(e.target.value)}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-card)',
              color: 'var(--text-primary)',
              fontWeight: 700,
              fontSize: '0.95rem'
            }}
          >
            <option value="squat">Squats</option>
            <option value="pushup">Push-ups</option>
            <option value="lunge">Lunges</option>
            <option value="bicep_curl">Bicep Curls</option>
          </select>

          <div className="hud-pill" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
            <Clock size={16} color="var(--primary)" />
            <span>{timeDisplay}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className="btn-secondary"
            onClick={handleToggleVoice}
            title={voiceEnabled ? "Mute Voice Coach" : "Unmute Voice Coach"}
          >
            {voiceEnabled ? <Volume2 size={18} color="var(--primary)" /> : <VolumeX size={18} color="var(--text-muted)" />}
            <span>{voiceEnabled ? 'Voice On' : 'Muted'}</span>
          </button>

          <button
            className="btn-secondary"
            onClick={() => setIsPaused(!isPaused)}
          >
            {isPaused ? <Play size={18} /> : <Pause size={18} />}
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            className="btn-secondary"
            onClick={resetWorkout}
          >
            <RotateCcw size={16} />
            <span>Reset</span>
          </button>

          <button
            className="btn-primary"
            onClick={handleFinishWorkout}
          >
            <CheckCircle size={18} />
            <span>Finish Workout</span>
          </button>
        </div>
      </div>

      {/* Main Live Workout Arena */}
      <div className="workout-arena">
        {/* Left: Camera Video & Canvas */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <CameraFeed
            onLandmarksDetected={handleLandmarksDetected}
            currentAngle={currentAngle}
            currentPhase={currentPhase}
            feedbackList={feedbackList}
            exerciseName={exercise}
          />
          <FeedbackBanner feedbackList={feedbackList} />
        </div>

        {/* Right: Real-time Stats & Score */}
        <div className="workout-sidebar">
          <RepCounterBadge
            repCount={repCount}
            validReps={validReps}
            currentPhase={currentPhase}
          />

          <FormScoreGauge
            score={currentScore}
            label="Live Form Quality"
          />

          <div className="card" style={{ padding: 18 }}>
            <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
              Form Guidance Tip
            </h4>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {exercise === 'squat' && "Ensure side-profile visibility. Squat until your thighs reach parallel to the ground (knee angle < 100°)."}
              {exercise === 'pushup' && "Keep a straight line from neck to ankles. Don't let your hips sag down."}
              {exercise === 'lunge' && "Lower your front knee to 90° while keeping your chest upright."}
              {exercise === 'bicep_curl' && "Pin your elbows at your ribcage and curl up all the way."}
            </p>
          </div>
        </div>
      </div>

      {/* Post-Workout Summary Modal */}
      <WorkoutSummaryModal
        isOpen={showSummary}
        onClose={() => setShowSummary(false)}
        summaryData={summaryData}
        onSaveAndExit={handleSaveAndExit}
      />
    </div>
  );
}
