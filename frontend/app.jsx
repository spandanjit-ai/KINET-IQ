const { useState, useEffect, useRef, useCallback } = React;

// ==========================================
// 1. Voice Coach (Web Speech API)
// ==========================================
class VoiceCoachService {
  constructor() {
    this.enabled = true;
    this.cooldownSeconds = 3.5;
    this.rate = 1.05;
    this.pitch = 1.0;
    this.volume = 1.0;
    this.lastSpokenMap = new Map();
  }

  speak(text, severity = 'warning') {
    if (!this.enabled || !text || !('speechSynthesis' in window)) return;

    const now = Date.now() / 1000;
    const lastSpoken = this.lastSpokenMap.get(text) || 0;

    if (now - lastSpoken < this.cooldownSeconds) return;
    this.lastSpokenMap.set(text, now);

    if (severity === 'critical') {
      window.speechSynthesis.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = this.rate;
    utterance.pitch = this.pitch;
    utterance.volume = this.volume;
    window.speechSynthesis.speak(utterance);
  }

  speakRepCount(count) {
    if (!this.enabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(String(count));
      utterance.rate = 1.25;
      utterance.pitch = 1.1;
      utterance.volume = this.volume;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech synthesis error:", e);
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  setRate(rate) { this.rate = Math.max(0.5, Math.min(2.0, rate)); }
  setVolume(volume) { this.volume = Math.max(0.0, Math.min(1.0, volume)); }
}

const voiceCoach = new VoiceCoachService();

// ==========================================
// 2. Geometry & Biomechanics Helpers (Client)
// ==========================================
function calculateAngle2D(p1, p2, p3) {
  if (!p1 || !p2 || !p3) return 180.0;
  const a = [p1.x - p2.x, p1.y - p2.y];
  const b = [p3.x - p2.x, p3.y - p2.y];
  const dot = a[0] * b[0] + a[1] * b[1];
  const magA = Math.sqrt(a[0] * a[0] + a[1] * a[1]);
  const magB = Math.sqrt(b[0] * b[0] + b[1] * b[1]);
  if (magA * magB === 0) return 180.0;
  const cosAngle = Math.max(-1.0, Math.min(1.0, dot / (magA * magB)));
  return (Math.acos(cosAngle) * 180.0) / Math.PI;
}

function angleToHorizontal2D(p1, p2) {
  if (!p1 || !p2) return 90.0;
  const dx = Math.abs(p2.x - p1.x);
  const dy = Math.abs(p2.y - p1.y);
  return (Math.atan2(dy, dx) * 180.0) / Math.PI;
}

// Complete 33-point MediaPipe Pose Skeletal Connections
const ALL_POSE_CONNECTIONS = [
  // Head & Facial Landmarks
  [0, 1], [1, 2], [2, 3], [3, 7],
  [0, 4], [4, 5], [5, 6], [6, 8],
  [9, 10],
  // Shoulders & Torso Bridge
  [11, 12], // Left shoulder to Right shoulder
  [11, 23], // Left shoulder to Left hip
  [12, 24], // Right shoulder to Right hip
  [23, 24], // Left hip to Right hip
  // Left Arm & Hand
  [11, 13], // Left shoulder to Left elbow
  [13, 15], // Left elbow to Left wrist
  [15, 17], [15, 19], [15, 21], [17, 19], // Left wrist to Fingers
  // Right Arm & Hand
  [12, 14], // Right shoulder to Right elbow
  [14, 16], // Right elbow to Right wrist
  [16, 18], [16, 20], [16, 22], [18, 20], // Right wrist to Fingers
  // Left Leg & Foot
  [23, 25], // Left hip to Left knee
  [25, 27], // Left knee to Left ankle
  [27, 29], [27, 31], [29, 31], // Left ankle to Heel & Foot Index
  // Right Leg & Foot
  [24, 26], // Right hip to Right knee
  [26, 28], // Right knee to Right ankle
  [28, 30], [28, 32], [30, 32]  // Right ankle to Heel & Foot Index
];

// Landmark indices
const LM = {
  NOSE: 0,
  LEFT_EYE_INNER: 1, LEFT_EYE: 2, LEFT_EYE_OUTER: 3,
  RIGHT_EYE_INNER: 4, RIGHT_EYE: 5, RIGHT_EYE_OUTER: 6,
  LEFT_EAR: 7, RIGHT_EAR: 8,
  MOUTH_LEFT: 9, MOUTH_RIGHT: 10,
  LEFT_SHOULDER: 11, RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13, RIGHT_ELBOW: 14,
  LEFT_WRIST: 15, RIGHT_WRIST: 16,
  LEFT_PINKY: 17, RIGHT_PINKY: 18,
  LEFT_INDEX: 19, RIGHT_INDEX: 20,
  LEFT_THUMB: 21, RIGHT_THUMB: 22,
  LEFT_HIP: 23, RIGHT_HIP: 24,
  LEFT_KNEE: 25, RIGHT_KNEE: 26,
  LEFT_ANKLE: 27, RIGHT_ANKLE: 28,
  LEFT_HEEL: 29, RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31, RIGHT_FOOT_INDEX: 32,
};

// ==========================================
// 3. REST API Client
// ==========================================
const API_BASE = '/api';

const apiClient = {
  async saveWorkoutSession(sessionData) {
    const res = await fetch(`${API_BASE}/workouts/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sessionData)
    });
    if (!res.ok) throw new Error("Failed to save session");
    return res.json();
  },

  async listWorkoutSessions(exercise = null) {
    const url = new URL(`${window.location.origin}${API_BASE}/workouts/sessions`);
    if (exercise && exercise !== 'all') url.searchParams.append('exercise', exercise);
    const res = await fetch(url.toString());
    if (!res.ok) throw new Error("Failed to list sessions");
    return res.json();
  },

  async getWorkoutSessionDetail(sessionId) {
    const res = await fetch(`${API_BASE}/workouts/sessions/${sessionId}`);
    if (!res.ok) throw new Error("Failed to get session detail");
    return res.json();
  },

  async deleteWorkoutSession(sessionId) {
    const res = await fetch(`${API_BASE}/workouts/sessions/${sessionId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error("Failed to delete session");
    return true;
  },

  async getAnalyticsSummary() {
    const res = await fetch(`${API_BASE}/analytics/summary`);
    if (!res.ok) throw new Error("Failed to get analytics");
    return res.json();
  }
};

// ==========================================
// 4. UI Components
// ==========================================

function Navbar({ activePage, setActivePage, wsConnected, isDarkMode, setIsDarkMode }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="nav-brand" style={{ cursor: 'pointer' }} onClick={() => setActivePage('landing')}>
          <div style={{
            background: isDarkMode 
              ? 'linear-gradient(135deg, #00F5A0 0%, #00D9F5 100%)' 
              : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
            color: isDarkMode ? '#030712' : '#fff',
            width: 36,
            height: 36,
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: isDarkMode ? '0 0 14px rgba(0,245,160,0.45)' : '0 2px 10px rgba(37,99,235,0.3)',
            fontSize: '1.2rem',
            fontWeight: 800
          }}>
            ⚡
          </div>
          <span>KINETIQ</span>
          <span className="brand-badge">AI COACH</span>
        </div>

        <nav className="nav-links">
          {[
            { id: 'landing', label: 'Home' },
            { id: 'dashboard', label: 'Dashboard' },
            { id: 'exercises', label: 'Exercises' },
            { id: 'history', label: 'History' },
            { id: 'analytics', label: 'Analytics' },
            { id: 'settings', label: 'Settings' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          {/* Quick Theme Switcher */}
          <button
            className="theme-switch-btn"
            onClick={() => setIsDarkMode(!isDarkMode)}
            title={isDarkMode ? "Switch to Light Theme" : "Switch to PPT Cyber Dark Theme"}
          >
            <span>{isDarkMode ? '☀️ Light' : '🌙 PPT Dark'}</span>
          </button>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.8rem',
            fontWeight: 600,
            color: wsConnected ? 'var(--success)' : 'var(--text-muted)',
            background: 'var(--bg-subtle)',
            padding: '6px 12px',
            borderRadius: 'var(--radius-full)'
          }}>
            <span style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: wsConnected ? '#10b981' : '#f59e0b',
              boxShadow: wsConnected ? '0 0 8px #10b981' : 'none'
            }} />
            <span>{wsConnected ? 'Live AI Engine Active' : 'Edge Engine'}</span>
          </div>

          <button className="btn-primary" onClick={() => setActivePage('workout')}>
            <span>▶ Start Workout</span>
          </button>
        </div>
      </div>
    </header>
  );
}

function FormScoreGauge({ score = 100, label = "Form Score" }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const normalizedScore = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (normalizedScore / 100) * circumference;

  let color = '#10b981';
  let qualityText = 'Excellent Form';

  if (normalizedScore < 60) {
    color = '#ef4444';
    qualityText = 'Needs Adjustment';
  } else if (normalizedScore < 80) {
    color = '#f59e0b';
    qualityText = 'Good Effort';
  }

  return (
    <div className="stat-box">
      <div className="stat-label">{label}</div>
      <div className="score-gauge-wrap">
        <svg width="120" height="120">
          <circle className="gauge-bg" cx="60" cy="60" r={radius} />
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
        <div style={{ marginTop: 6, fontSize: '0.82rem', fontWeight: 700, color, textTransform: 'uppercase' }}>
          {qualityText}
        </div>
      </div>
    </div>
  );
}

function RepCounterBadge({ repCount, validReps }) {
  return (
    <div className="stat-box">
      <div className="stat-label">REPETITIONS</div>
      <div className="stat-val-large">{repCount}</div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 8, fontSize: '0.82rem', fontWeight: 600 }}>
        <span style={{ color: 'var(--success)' }}>✔ {validReps} Clean</span>
        {repCount - validReps > 0 && (
          <span style={{ color: 'var(--warning)' }}>⚠ {repCount - validReps} Imprecise</span>
        )}
      </div>
    </div>
  );
}

function FeedbackBanner({ feedbackList = [] }) {
  if (!feedbackList || feedbackList.length === 0) {
    return (
      <div className="feedback-banner perfect">
        <span>✔ Clean biomechanics! Maintain depth and posture.</span>
      </div>
    );
  }

  const top = feedbackList[0];
  const severity = top.severity || 'warning';

  return (
    <div className={`feedback-banner ${severity}`}>
      <span>⚠ {top.message}</span>
    </div>
  );
}

// ==========================================
// 5. Camera Feed with Skeleton Points & Lines
// ==========================================
function CameraFeed({
  onLandmarksDetected,
  currentAngle = 180,
  currentPhase = 'idle',
  feedbackList = [],
  exerciseName = 'squat',
  onLocalRepCount,
  mirrored = true
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const poseRef = useRef(null);
  const animFrameIdRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [fps, setFps] = useState(0);

  // Local state tracking for zero-latency client-side counting
  const localPhaseRef = useRef('idle');
  const depthAchievedRef = useRef(false);
  const repCountRef = useRef(0);
  const minAngleRef = useRef(180);
  const fpsCounterRef = useRef({ count: 0, lastTime: performance.now() });

  useEffect(() => {
    if (currentPhase && currentPhase !== 'idle') {
      localPhaseRef.current = currentPhase;
    }
  }, [currentPhase]);

  // Main Camera & Pose Detection Setup
  useEffect(() => {
    let isMounted = true;
    let localStream = null;
    let cameraUtil = null;
    let isProcessing = false;

    async function setupCameraAndPose() {
      try {
        // 1. Wait for MediaPipe Pose to be available on window
        let retries = 0;
        while (!window.Pose && retries < 25) {
          await new Promise(r => setTimeout(r, 200));
          retries++;
        }

        if (!window.Pose) {
          throw new Error("MediaPipe Pose library could not be loaded. Please check your network connection.");
        }

        // 2. Initialize MediaPipe Pose Instance
        const pose = new window.Pose({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
        });

        pose.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          enableSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        pose.onResults((results) => {
          if (!isMounted) return;

          // Compute FPS
          const now = performance.now();
          fpsCounterRef.current.count++;
          if (now - fpsCounterRef.current.lastTime >= 1000) {
            setFps(fpsCounterRef.current.count);
            fpsCounterRef.current.count = 0;
            fpsCounterRef.current.lastTime = now;
          }

          // Render Skeleton with Points, Lines, Angles
          drawFullBodySkeleton(results);

          // Biomechanical Repetition Counting on Client Side
          if (results.poseLandmarks && results.poseLandmarks.length > 0) {
            processBiomechanicalRep(results.poseLandmarks);
            if (onLandmarksDetected) {
              onLandmarksDetected(results.poseLandmarks);
            }
          }
        });

        poseRef.current = pose;

        // 3. Start Camera via CameraUtils or getUserMedia
        const video = videoRef.current;
        if (!video) return;

        if (window.Camera) {
          cameraUtil = new window.Camera(video, {
            onFrame: async () => {
              if (video && video.readyState >= 2 && poseRef.current) {
                await poseRef.current.send({ image: video });
              }
            },
            width: 640,
            height: 480
          });
          await cameraUtil.start();
          if (isMounted) setCameraActive(true);
        } else {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
            audio: false
          });
          localStream = stream;
          video.srcObject = stream;
          await video.play();
          if (isMounted) setCameraActive(true);

          const processLoop = async () => {
            if (!isMounted) return;
            if (video && video.readyState >= 2 && !video.paused && !isProcessing && poseRef.current) {
              isProcessing = true;
              try {
                await poseRef.current.send({ image: video });
              } catch (err) {}
              finally { isProcessing = false; }
            }
            if (isMounted) {
              animFrameIdRef.current = requestAnimationFrame(processLoop);
            }
          };
          animFrameIdRef.current = requestAnimationFrame(processLoop);
        }

      } catch (err) {
        console.error("Camera/Pose init error:", err);
        if (isMounted) {
          setCameraError(err.message || "Failed to access webcam or initialize AI pose tracker.");
        }
      }
    }

    setupCameraAndPose();

    return () => {
      isMounted = false;
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      if (cameraUtil) cameraUtil.stop();
      if (localStream) localStream.getTracks().forEach(track => track.stop());
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(t => t.stop());
      }
    };
  }, [exerciseName]);

  // Client-Side Biomechanical Repetition Engine
  function processBiomechanicalRep(landmarks) {
    if (!landmarks || landmarks.length < 33) return;

    const ex = exerciseName.toLowerCase();
    let angle = 180.0;
    let isRepDone = false;
    let repScore = 100.0;
    let activeFaults = [];

    if (ex === 'squat') {
      const lKnee = calculateAngle2D(landmarks[LM.LEFT_HIP], landmarks[LM.LEFT_KNEE], landmarks[LM.LEFT_ANKLE]);
      const rKnee = calculateAngle2D(landmarks[LM.RIGHT_HIP], landmarks[LM.RIGHT_KNEE], landmarks[LM.RIGHT_ANKLE]);
      angle = Math.min(lKnee, rKnee);

      const torsoAngle = angleToHorizontal2D(landmarks[LM.LEFT_HIP], landmarks[LM.LEFT_SHOULDER]);
      if (torsoAngle < 45.0) {
        activeFaults.push("Keep chest up! Straighten your back.");
        repScore -= 15;
      }

      const currentPhase = localPhaseRef.current;
      if (currentPhase === 'idle' || currentPhase === 'standing') {
        if (angle < 145.0) {
          localPhaseRef.current = 'descending';
          minAngleRef.current = angle;
          depthAchievedRef.current = false;
        }
      } else if (currentPhase === 'descending') {
        if (angle < minAngleRef.current) minAngleRef.current = angle;
        if (angle <= 105.0) {
          localPhaseRef.current = 'bottom';
          depthAchievedRef.current = true;
        } else if (angle > 155.0) {
          localPhaseRef.current = 'idle';
        }
      } else if (currentPhase === 'bottom') {
        if (angle < minAngleRef.current) minAngleRef.current = angle;
        if (angle > 115.0) {
          localPhaseRef.current = 'ascending';
        }
      } else if (currentPhase === 'ascending') {
        if (angle >= 150.0) {
          repCountRef.current += 1;
          isRepDone = true;
          localPhaseRef.current = 'idle';

          if (depthAchievedRef.current) {
            voiceCoach.speakRepCount(repCountRef.current);
          } else {
            activeFaults.push("Go deeper for full parallel depth");
            voiceCoach.speak("Go deeper next rep", "warning");
            repScore -= 20;
          }

          if (onLocalRepCount) {
            onLocalRepCount({
              repCount: repCountRef.current,
              valid: depthAchievedRef.current,
              score: Math.max(50, repScore),
              angle: minAngleRef.current,
              faults: activeFaults
            });
          }

          depthAchievedRef.current = false;
          minAngleRef.current = 180.0;
        }
      }

    } else if (ex === 'pushup') {
      const lElbow = calculateAngle2D(landmarks[LM.LEFT_SHOULDER], landmarks[LM.LEFT_ELBOW], landmarks[LM.LEFT_WRIST]);
      const rElbow = calculateAngle2D(landmarks[LM.RIGHT_SHOULDER], landmarks[LM.RIGHT_ELBOW], landmarks[LM.RIGHT_WRIST]);
      angle = Math.min(lElbow, rElbow);

      const currentPhase = localPhaseRef.current;
      if (currentPhase === 'idle' || currentPhase === 'plank') {
        if (angle < 135.0) {
          localPhaseRef.current = 'descending';
          depthAchievedRef.current = false;
        }
      } else if (currentPhase === 'descending') {
        if (angle <= 95.0) {
          localPhaseRef.current = 'bottom';
          depthAchievedRef.current = true;
        } else if (angle > 155.0) {
          localPhaseRef.current = 'idle';
        }
      } else if (currentPhase === 'bottom') {
        if (angle > 115.0) {
          localPhaseRef.current = 'ascending';
        }
      } else if (currentPhase === 'ascending') {
        if (angle >= 150.0) {
          repCountRef.current += 1;
          localPhaseRef.current = 'idle';
          voiceCoach.speakRepCount(repCountRef.current);

          if (onLocalRepCount) {
            onLocalRepCount({
              repCount: repCountRef.current,
              valid: depthAchievedRef.current,
              score: depthAchievedRef.current ? 100 : 75,
              angle,
              faults: activeFaults
            });
          }
        }
      }

    } else if (ex === 'lunge') {
      const lKnee = calculateAngle2D(landmarks[LM.LEFT_HIP], landmarks[LM.LEFT_KNEE], landmarks[LM.LEFT_ANKLE]);
      const rKnee = calculateAngle2D(landmarks[LM.RIGHT_HIP], landmarks[LM.RIGHT_KNEE], landmarks[LM.RIGHT_ANKLE]);
      angle = Math.min(lKnee, rKnee);

      const currentPhase = localPhaseRef.current;
      if (currentPhase === 'idle') {
        if (angle < 135.0) localPhaseRef.current = 'descending';
      } else if (currentPhase === 'descending') {
        if (angle <= 105.0) {
          localPhaseRef.current = 'bottom';
          depthAchievedRef.current = true;
        }
      } else if (currentPhase === 'bottom') {
        if (angle > 120.0) localPhaseRef.current = 'ascending';
      } else if (currentPhase === 'ascending') {
        if (angle >= 150.0) {
          repCountRef.current += 1;
          localPhaseRef.current = 'idle';
          voiceCoach.speakRepCount(repCountRef.current);
          if (onLocalRepCount) {
            onLocalRepCount({ repCount: repCountRef.current, valid: true, score: 95, angle, faults: [] });
          }
        }
      }

    } else if (ex === 'bicep_curl') {
      const lElbow = calculateAngle2D(landmarks[LM.LEFT_SHOULDER], landmarks[LM.LEFT_ELBOW], landmarks[LM.LEFT_WRIST]);
      const rElbow = calculateAngle2D(landmarks[LM.RIGHT_SHOULDER], landmarks[LM.RIGHT_ELBOW], landmarks[LM.RIGHT_WRIST]);
      angle = Math.min(lElbow, rElbow);

      const currentPhase = localPhaseRef.current;
      if (currentPhase === 'idle') {
        if (angle < 120.0) localPhaseRef.current = 'flexing';
      } else if (currentPhase === 'flexing') {
        if (angle <= 55.0) {
          localPhaseRef.current = 'top';
          depthAchievedRef.current = true;
        }
      } else if (currentPhase === 'top') {
        if (angle > 85.0) localPhaseRef.current = 'extending';
      } else if (currentPhase === 'extending') {
        if (angle >= 145.0) {
          repCountRef.current += 1;
          localPhaseRef.current = 'idle';
          voiceCoach.speakRepCount(repCountRef.current);
          if (onLocalRepCount) {
            onLocalRepCount({ repCount: repCountRef.current, valid: true, score: 100, angle, faults: [] });
          }
        }
      }
    }
  }

  // Draw Skeleton with Every Joint Marked by Points and Lines
  function drawFullBodySkeleton(results) {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    ctx.save();
    ctx.clearRect(0, 0, width, height);

    if (!results.poseLandmarks || results.poseLandmarks.length === 0) {
      ctx.restore();
      return;
    }

    const landmarks = results.poseLandmarks;

    // 1. Draw Connecting Lines
    if (window.drawConnectors && window.POSE_CONNECTIONS) {
      window.drawConnectors(ctx, landmarks, window.POSE_CONNECTIONS, {
        color: '#00f59b',
        lineWidth: 4
      });
    } else {
      ALL_POSE_CONNECTIONS.forEach(([sIdx, eIdx]) => {
        const p1 = landmarks[sIdx];
        const p2 = landmarks[eIdx];
        if (p1 && p2) {
          ctx.beginPath();
          ctx.moveTo(p1.x * width, p1.y * height);
          ctx.lineTo(p2.x * width, p2.y * height);
          ctx.strokeStyle = '#00f59b';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      });
    }

    // 2. Draw Every Single Joint Point
    if (window.drawLandmarks) {
      window.drawLandmarks(ctx, landmarks, {
        color: '#ffffff',
        fillColor: '#ef4444',
        lineWidth: 2,
        radius: 5
      });
    } else {
      landmarks.forEach((lm) => {
        if (lm) {
          const x = lm.x * width;
          const y = lm.y * height;
          ctx.beginPath();
          ctx.arc(x, y, 6, 0, 2 * Math.PI);
          ctx.fillStyle = '#10b981';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });
    }

    // 3. Highlight Key Biomechanical Joints
    [LM.LEFT_KNEE, LM.RIGHT_KNEE, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, LM.LEFT_HIP, LM.RIGHT_HIP].forEach(idx => {
      const lm = landmarks[idx];
      if (lm) {
        const x = lm.x * width;
        const y = lm.y * height;
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, 2 * Math.PI);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    });

    ctx.restore();
  }

  return (
    <div className="camera-container">
      {cameraError ? (
        <div style={{ padding: 32, textAlign: 'center', color: '#fff', maxWidth: 440, zIndex: 10 }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>📹</div>
          <h3 style={{ color: '#fff' }}>Camera Access Required</h3>
          <p style={{ color: '#94a3b8', margin: '8px 0 18px', fontSize: '0.9rem' }}>{cameraError}</p>
          <button className="btn-primary" onClick={() => window.location.reload()}>
            Retry Camera Access
          </button>
        </div>
      ) : (
        <>
          <video
            ref={videoRef}
            className="camera-video"
            playsInline
            muted
            autoPlay
            style={{ transform: mirrored ? 'scaleX(-1)' : 'none' }}
          />
          <canvas
            ref={canvasRef}
            className="camera-canvas"
            style={{ transform: mirrored ? 'scaleX(-1)' : 'none' }}
          />

          {/* Real-Time Live HUD Elements */}
          <div className="camera-hud">
            <div className="hud-pill">
              <span style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: cameraActive ? '#10b981' : '#f59e0b',
                boxShadow: cameraActive ? '0 0 8px #10b981' : 'none'
              }} />
              <span>{exerciseName.toUpperCase()}</span>
              {fps > 0 && <span style={{ opacity: 0.65, fontSize: '0.75rem' }}>({fps} FPS)</span>}
            </div>

            {currentAngle > 0 && (
              <div className="hud-pill" style={{ background: 'rgba(37, 99, 235, 0.88)', borderColor: 'rgba(255,255,255,0.3)' }}>
                <span>Angle: {Math.round(currentAngle)}°</span>
              </div>
            )}
          </div>

          {/* Phase Badge */}
          {currentPhase && currentPhase !== 'idle' && (
            <div className="phase-indicator">
              <span style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                backgroundColor: currentPhase === 'bottom' ? '#10b981' : '#3b82f6',
                boxShadow: currentPhase === 'bottom' ? '0 0 10px #10b981' : '0 0 8px #3b82f6'
              }} />
              <span>{currentPhase}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ==========================================
// 6. Workout Summary Modal
// ==========================================
function WorkoutSummaryModal({ isOpen, onClose, summaryData, onSaveAndExit }) {
  if (!isOpen || !summaryData) return null;

  const { exercise = 'Squat', totalReps = 0, validReps = 0, averageScore = 100, durationSeconds = 0, calories = 0, faults = [] } = summaryData;
  const minutes = Math.floor(durationSeconds / 60);
  const seconds = Math.floor(durationSeconds % 60);

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12, fontSize: '2rem'
          }}>
            🏆
          </div>
          <h2>Workout Completed!</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            Great job finishing your <strong style={{ color: 'var(--primary)', textTransform: 'capitalize' }}>{exercise}</strong> session.
          </p>
        </div>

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
            <div style={{ fontWeight: 700, fontSize: '1.4rem' }}>{minutes}m {seconds}s</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Est. Calories</div>
            <div style={{ fontWeight: 700, fontSize: '1.4rem', color: '#f97316' }}>{Math.round(calories)} kcal</div>
          </div>
        </div>

        {faults && faults.length > 0 ? (
          <div style={{ background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)', padding: 16, marginBottom: 24 }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
              ⚠ Form Areas to Focus On:
            </div>
            <ul style={{ paddingLeft: 20, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              {faults.slice(0, 3).map((f, i) => <li key={i}>{f}</li>)}
            </ul>
          </div>
        ) : (
          <div style={{ background: 'var(--success-light)', color: '#065f46', borderRadius: 'var(--radius-md)', padding: 14, marginBottom: 24, fontWeight: 600 }}>
            ✔ Mastery Form! Zero biomechanical errors detected throughout the workout.
          </div>
        )}

        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn-secondary" style={{ flex: 1 }} onClick={onClose}>Discard</button>
          <button className="btn-primary" style={{ flex: 2 }} onClick={onSaveAndExit}>Save to History →</button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 7. Pages
// ==========================================

function LandingPage({ onStartWorkout, onSelectExercise, isDarkMode }) {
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

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 16, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button className="btn-primary" style={{ fontSize: '1.05rem', padding: '14px 32px' }} onClick={() => onStartWorkout('squat')}>
            ▶ Launch Squat Prototype
          </button>
          <button className="btn-secondary" style={{ fontSize: '1.05rem', padding: '14px 28px' }} onClick={onSelectExercise}>
            Explore All Movements →
          </button>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="grid-3" style={{ maxWidth: 1040, margin: '0 auto', width: '100%' }}>
        <div className="card">
          <h3>🎯 33-Joint Skeletal Points & Lines</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: 8 }}>
            Full body joint tracking with neon connecting lines, fault highlights, and live joint angle badges.
          </p>
        </div>
        <div className="card">
          <h3>🔊 Real-Time Voice Audio Coach</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: 8 }}>
            Spoken rep counts and posture alerts for shallow squat depth, back rounding, and knee cave-in.
          </p>
        </div>
        <div className="card">
          <h3>📊 0–100% Form Quality Scorer</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: 8 }}>
            Biomechanical compliance scoring with historical progress trends and SQLite database logging.
          </p>
        </div>
      </section>
    </div>
  );
}

function Dashboard({ onStartWorkout, onNavigateHistory }) {
  const [analytics, setAnalytics] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    apiClient.getAnalyticsSummary().then(setAnalytics).catch(() => {});
    apiClient.listWorkoutSessions(null).then(s => setRecent(s.slice(0, 5))).catch(() => {});
  }, []);

  const exercises = [
    { id: 'squat', title: 'Squats', target: 'Quads & Core', tag: 'Milestone 1' },
    { id: 'pushup', title: 'Push-ups', target: 'Chest & Triceps', tag: 'Upper Body' },
    { id: 'lunge', title: 'Lunges', target: 'Legs & Balance', tag: 'Lower Body' },
    { id: 'bicep_curl', title: 'Bicep Curls', target: 'Biceps & Forearms', tag: 'Arms' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div>
        <h1 style={{ fontSize: '2.2rem' }}>Workout Dashboard</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Welcome to KINETIQ. Ready for your training session?</p>
      </div>

      <div className="grid-4">
        <div className="card stat-box">
          <div className="stat-label">Total Workouts</div>
          <div className="stat-val-large">{analytics?.total_workouts ?? 0}</div>
        </div>
        <div className="card stat-box">
          <div className="stat-label">Total Reps</div>
          <div className="stat-val-large" style={{ color: 'var(--success)' }}>{analytics?.total_reps ?? 0}</div>
        </div>
        <div className="card stat-box">
          <div className="stat-label">Avg Form Score</div>
          <div className="stat-val-large" style={{ color: (analytics?.overall_form_score ?? 100) >= 80 ? 'var(--primary)' : 'var(--warning)' }}>
            {analytics ? Math.round(analytics.overall_form_score) : 100}%
          </div>
        </div>
        <div className="card stat-box">
          <div className="stat-label">Calories Burned</div>
          <div className="stat-val-large" style={{ color: '#f97316' }}>{analytics ? Math.round(analytics.total_calories) : 0} kcal</div>
        </div>
      </div>

      <div>
        <h2 style={{ fontSize: '1.4rem', marginBottom: 16 }}>Start an Exercise</h2>
        <div className="grid-4">
          {exercises.map((ex) => (
            <div key={ex.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span className="brand-badge" style={{ marginBottom: 10, display: 'inline-block' }}>{ex.tag}</span>
                <h3 style={{ fontSize: '1.25rem' }}>{ex.title}</h3>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary)', margin: '6px 0 16px' }}>{ex.target}</div>
              </div>
              <button className="btn-primary" style={{ width: '100%' }} onClick={() => onStartWorkout(ex.id)}>
                ▶ Start {ex.title}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: '1.3rem' }}>Recent Workouts</h2>
          <button className="btn-secondary" style={{ fontSize: '0.85rem' }} onClick={onNavigateHistory}>View All →</button>
        </div>
        {recent.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>No workouts recorded yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recent.map((s) => (
              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                <span style={{ fontWeight: 700, textTransform: 'capitalize' }}>{s.exercise} Session</span>
                <span style={{ fontWeight: 800, color: 'var(--primary)' }}>{s.total_reps} reps ({Math.round(s.average_form_score)}% Form)</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ExerciseSelect({ onSelectExercise }) {
  const list = [
    { id: 'squat', name: 'Squats', category: 'Lower Body & Core', tip: 'Side view at hip height, 2.5m away.', rules: ['Knee depth < 100° (parallel)', 'Back straight > 55°', 'No knee valgus cave-in'] },
    { id: 'pushup', name: 'Push-ups', category: 'Chest & Core', tip: 'Side view at floor level.', rules: ['Elbow angle < 95° at bottom', 'Straight plank body line', 'Core anti-sag engaged'] },
    { id: 'lunge', name: 'Lunges', category: 'Legs & Balance', tip: 'Side profile view.', rules: ['Lead knee flexion 90°', 'Back knee dips smoothly', 'Vertical torso posture'] },
    { id: 'bicep_curl', name: 'Bicep Curls', category: 'Arms & Biceps', tip: 'Front or 45° angle view.', rules: ['Full top squeeze < 50°', 'Full extension > 150°', 'Pin elbows at your sides'] }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div>
        <h1 style={{ fontSize: '2.2rem' }}>Exercise Library</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Select a movement to view AI checkpoints and start tracking.</p>
      </div>

      <div className="grid-2">
        {list.map((ex) => (
          <div key={ex.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <span className="brand-badge">{ex.category}</span>
              <h2 style={{ fontSize: '1.6rem', margin: '8px 0 12px' }}>{ex.name}</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 14 }}>📹 {ex.tip}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 20 }}>
                {ex.rules.map((r, i) => (
                  <div key={i} style={{ fontSize: '0.88rem' }}>✔ {r}</div>
                ))}
              </div>
            </div>
            <button className="btn-primary" style={{ width: '100%' }} onClick={() => onSelectExercise(ex.id)}>
              ▶ Start {ex.name} Session
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function LiveWorkout({ selectedExercise = 'squat', onFinishAndNavigate }) {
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
  const [faultsSet, setFaultsSet] = useState(new Set());
  const [showSummary, setShowSummary] = useState(false);
  const [summaryData, setSummaryData] = useState(null);

  const wsRef = useRef(null);

  useEffect(() => {
    setExercise(selectedExercise);
  }, [selectedExercise]);

  useEffect(() => {
    let timer = null;
    if (!isPaused && !showSummary) {
      timer = setInterval(() => setWorkoutDuration(p => p + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [isPaused, showSummary]);

  // Bi-directional WebSocket Connection
  useEffect(() => {
    let ws = null;
    let isSubscribed = true;

    function connectWebSocket() {
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws/live`;
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          if (!isSubscribed) return;
          ws.send(JSON.stringify({ type: 'SET_EXERCISE', exercise }));
        };

        ws.onmessage = (event) => {
          if (!isSubscribed || isPaused) return;
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'ANALYSIS_UPDATE') {
              if (data.rep_count !== undefined && data.rep_count > repCount) {
                setRepCount(data.rep_count);
              }
              if (data.current_form_score !== undefined) setCurrentScore(data.current_form_score);
              if (data.current_angle !== undefined) setCurrentAngle(data.current_angle);
              if (data.phase) setCurrentPhase(data.phase);
              if (data.feedback) setFeedbackList(data.feedback);

              if (data.feedback && data.feedback.length > 0) {
                const top = data.feedback[0];
                if (top.severity === 'critical' || top.severity === 'warning') {
                  voiceCoach.speak(top.message, top.severity);
                  setFaultsSet(prev => new Set([...prev, top.message]));
                }
              }

              if (data.is_rep_completed && data.last_rep) {
                if (data.last_rep.is_valid) setValidReps(v => v + 1);
                setRepLogs(prev => [...prev, data.last_rep]);
              }
            }
          } catch (e) {}
        };

        ws.onerror = () => {};
        ws.onclose = () => {
          if (isSubscribed) {
            setTimeout(connectWebSocket, 3000);
          }
        };

        wsRef.current = ws;
      } catch (e) {
        console.warn("WebSocket init error:", e);
      }
    }

    connectWebSocket();

    return () => {
      isSubscribed = false;
      if (ws) ws.close();
    };
  }, [exercise, isPaused]);

  // Stream landmarks to backend
  const handleLandmarks = useCallback((landmarks) => {
    if (isPaused || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({
      type: 'FRAME_LANDMARKS',
      exercise,
      landmarks,
      timestamp_ms: Date.now()
    }));
  }, [exercise, isPaused]);

  // Local Client Rep Handler (Instant Zero-Latency Update)
  const handleLocalRep = useCallback((repData) => {
    setRepCount(repData.repCount);
    if (repData.valid) setValidReps(v => v + 1);
    setCurrentScore(repData.score);
    if (repData.angle) setCurrentAngle(repData.angle);

    if (repData.faults && repData.faults.length > 0) {
      setFaultsSet(prev => new Set([...prev, ...repData.faults]));
      setFeedbackList(repData.faults.map(m => ({ message: m, severity: 'warning', affected_landmarks: [] })));
    }

    setRepLogs(prev => [...prev, {
      rep_number: repData.repCount,
      is_valid: repData.valid,
      form_score: repData.score,
      duration_seconds: 2.0,
      peak_flexion_angle: repData.angle,
      faults: repData.faults
    }]);
  }, []);

  const handleFinish = () => {
    const avgScore = repLogs.length > 0
      ? repLogs.reduce((acc, r) => acc + r.form_score, 0) / repLogs.length
      : currentScore;

    const calories = repCount * 0.35 + (workoutDuration / 60) * 4.0;
    setSummaryData({
      exercise,
      totalReps: repCount,
      validReps,
      averageScore: avgScore,
      durationSeconds: workoutDuration,
      calories,
      faults: Array.from(faultsSet),
      reps: repLogs
    });
    setShowSummary(true);
  };

  const handleSaveAndExit = async () => {
    if (!summaryData) return;
    try {
      await apiClient.saveWorkoutSession({
        session_uuid: `session-${Date.now()}`,
        exercise: summaryData.exercise,
        duration_seconds: summaryData.durationSeconds,
        total_reps: summaryData.totalReps,
        valid_reps: summaryData.validReps,
        average_form_score: summaryData.averageScore,
        calories_burned: summaryData.calories,
        primary_faults: summaryData.faults,
        reps: summaryData.reps
      });
    } catch (e) {
      console.error(e);
    } finally {
      setShowSummary(false);
      onFinishAndNavigate('history');
    }
  };

  const minutes = Math.floor(workoutDuration / 60);
  const seconds = workoutDuration % 60;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <select
            value={exercise}
            onChange={(e) => {
              setExercise(e.target.value);
              setRepCount(0);
              setValidReps(0);
            }}
            style={{ padding: '8px 14px', borderRadius: 'var(--radius-md)', fontWeight: 700, background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
          >
            <option value="squat">Squats (Milestone 1)</option>
            <option value="pushup">Push-ups</option>
            <option value="lunge">Lunges</option>
            <option value="bicep_curl">Bicep Curls</option>
          </select>
          <div className="hud-pill" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
            ⏱ {minutes}:{seconds < 10 ? '0' : ''}{seconds}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn-secondary" onClick={() => { setVoiceEnabled(!voiceEnabled); voiceCoach.setEnabled(!voiceEnabled); }}>
            {voiceEnabled ? '🔊 Voice On' : '🔇 Muted'}
          </button>
          <button className="btn-secondary" onClick={() => setIsPaused(!isPaused)}>
            {isPaused ? '▶ Resume' : '⏸ Pause'}
          </button>
          <button className="btn-primary" onClick={handleFinish}>
            ✔ Finish Workout
          </button>
        </div>
      </div>

      <div className="workout-arena">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <CameraFeed
            onLandmarksDetected={handleLandmarks}
            onLocalRepCount={handleLocalRep}
            currentAngle={currentAngle}
            currentPhase={currentPhase}
            feedbackList={feedbackList}
            exerciseName={exercise}
          />
          <FeedbackBanner feedbackList={feedbackList} />
        </div>

        <div className="workout-sidebar">
          <RepCounterBadge repCount={repCount} validReps={validReps} />
          <FormScoreGauge score={currentScore} label="Live Form Quality" />
          <div className="card" style={{ padding: 18 }}>
            <h4 style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>Form Checklist</h4>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {exercise === 'squat' && "Ensure side view. Thighs must reach parallel (knee angle < 105°). Keep chest up and back straight."}
              {exercise === 'pushup' && "Keep straight plank line. Lower chest until elbows reach < 95° without sagging hips."}
              {exercise === 'lunge' && "Lower front thigh to 90° with tall vertical torso."}
              {exercise === 'bicep_curl' && "Pin elbows at sides and curl up past 55° for full contraction."}
            </p>
          </div>
        </div>
      </div>

      <WorkoutSummaryModal
        isOpen={showSummary}
        onClose={() => setShowSummary(false)}
        summaryData={summaryData}
        onSaveAndExit={handleSaveAndExit}
      />
    </div>
  );
}

function HistoryPage() {
  const [sessions, setSessions] = useState([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    apiClient.listWorkoutSessions(filter === 'all' ? null : filter).then(setSessions).catch(() => {});
  }, [filter]);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!confirm("Delete session?")) return;
    await apiClient.deleteWorkoutSession(id);
    setSessions(s => s.filter(x => x.id !== id));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: '2.2rem' }}>Workout History</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Review all past training sessions and form quality logs.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {['all', 'squat', 'pushup', 'lunge', 'bicep_curl'].map(f => (
            <button key={f} className={filter === f ? 'btn-primary' : 'btn-secondary'} style={{ padding: '6px 14px', fontSize: '0.85rem', textTransform: 'capitalize' }} onClick={() => setFilter(f)}>
              {f.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
          No workout history found for this filter.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {sessions.map(s => (
            <div key={s.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 18 }}>
              <div>
                <h3 style={{ textTransform: 'capitalize' }}>{s.exercise} Session</h3>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{new Date(s.created_at).toLocaleDateString()}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--primary)' }}>{s.total_reps} reps</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--success)' }}>{s.valid_reps} clean</div>
                </div>
                <div style={{ padding: '6px 14px', borderRadius: 'var(--radius-full)', fontWeight: 800, backgroundColor: s.average_form_score >= 80 ? 'var(--success-light)' : 'var(--warning-light)', color: s.average_form_score >= 80 ? '#065f46' : '#92400e' }}>
                  {Math.round(s.average_form_score)}%
                </div>
                <button className="btn-secondary" style={{ color: 'var(--danger)', padding: '6px 10px' }} onClick={(e) => handleDelete(e, s.id)}>🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AnalyticsPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    apiClient.getAnalyticsSummary().then(setData).catch(() => {});
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div>
        <h1 style={{ fontSize: '2.2rem' }}>Progress Analytics</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Exercise consistency, repetition volume, and form score trends.</p>
      </div>

      <div className="grid-4">
        <div className="card stat-box">
          <div className="stat-label">Total Workouts</div>
          <div className="stat-val-large">{data?.total_workouts ?? 0}</div>
        </div>
        <div className="card stat-box">
          <div className="stat-label">Total Reps</div>
          <div className="stat-val-large" style={{ color: 'var(--success)' }}>{data?.total_reps ?? 0}</div>
        </div>
        <div className="card stat-box">
          <div className="stat-label">Avg Form Score</div>
          <div className="stat-val-large" style={{ color: (data?.overall_form_score ?? 100) >= 80 ? 'var(--primary)' : 'var(--warning)' }}>
            {data ? Math.round(data.overall_form_score) : 100}%
          </div>
        </div>
        <div className="card stat-box">
          <div className="stat-label">Total Calories</div>
          <div className="stat-val-large" style={{ color: '#f97316' }}>{data ? Math.round(data.total_calories) : 0} kcal</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.3rem', marginBottom: 16 }}>Movement Performance Breakdown</h2>
        {(!data?.exercise_breakdown || data.exercise_breakdown.length === 0) ? (
          <p style={{ color: 'var(--text-muted)' }}>No workout sessions recorded yet.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
            {data.exercise_breakdown.map((ex, i) => (
              <div key={i} style={{ padding: 14, background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                <h4 style={{ textTransform: 'capitalize', marginBottom: 6 }}>{ex.exercise}</h4>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>Sessions: <strong>{ex.total_workouts}</strong></div>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>Reps: <strong>{ex.total_reps} ({ex.valid_reps} clean)</strong></div>
                <div style={{ fontSize: '0.88rem', color: 'var(--primary)', fontWeight: 700, marginTop: 4 }}>Avg Score: {Math.round(ex.average_form_score)}%</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SettingsPage({ isDarkMode, setIsDarkMode }) {
  const [voice, setVoice] = useState(true);
  const [saved, setSaved] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 640 }}>
      <div>
        <h1 style={{ fontSize: '2.2rem' }}>Settings</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Configure audio coaching and appearance.</p>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
          <span style={{ fontWeight: 600 }}>Enable Voice Coaching</span>
          <input type="checkbox" checked={voice} onChange={e => { setVoice(e.target.checked); voiceCoach.setEnabled(e.target.checked); }} style={{ width: 20, height: 20 }} />
        </label>
        <button className="btn-secondary" style={{ alignSelf: 'flex-start' }} onClick={() => voiceCoach.speak("KINETIQ voice coach active. Keep chest up!", "info")}>
          🔊 Test Voice
        </button>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h3>Appearance Theme</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          Choose between standard Light Mode and the PPT Slide Cyber Dark Mode with glowing neon accents.
        </p>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className={!isDarkMode ? 'btn-primary' : 'btn-secondary'} style={{ flex: 1, padding: 12 }} onClick={() => setIsDarkMode(false)}>
            ☀ Light Mode
          </button>
          <button className={isDarkMode ? 'btn-primary' : 'btn-secondary'} style={{ flex: 1, padding: 12 }} onClick={() => setIsDarkMode(true)}>
            🌙 PPT Cyber Dark
          </button>
        </div>
      </div>

      <button className="btn-primary" style={{ padding: '12px 24px', alignSelf: 'flex-start' }} onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 2000); }}>
        {saved ? '✔ Settings Saved!' : 'Save Preferences'}
      </button>
    </div>
  );
}

// ==========================================
// 8. Main Application Root
// ==========================================
function App() {
  const [activePage, setActivePage] = useState('landing');
  const [selectedExercise, setSelectedExercise] = useState('squat');
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('kinetiq_theme');
      return saved !== null ? saved === 'dark' : true; // Default to dark mode matching PPT screenshot
    } catch (e) {
      return true;
    }
  });
  const [wsConnected, setWsConnected] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('kinetiq_theme', isDarkMode ? 'dark' : 'light');
    } catch (e) {}
    if (isDarkMode) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
  }, [isDarkMode]);

  useEffect(() => {
    fetch('/health').then(r => setWsConnected(r.ok)).catch(() => setWsConnected(false));
  }, []);

  const handleStartWorkout = (ex = 'squat') => {
    setSelectedExercise(ex);
    setActivePage('workout');
  };

  return (
    <div className="app-container">
      <Navbar 
        activePage={activePage} 
        setActivePage={setActivePage} 
        wsConnected={wsConnected} 
        isDarkMode={isDarkMode} 
        setIsDarkMode={setIsDarkMode} 
      />
      <main className="main-content">
        {activePage === 'landing' && (
          <LandingPage 
            onStartWorkout={handleStartWorkout} 
            onSelectExercise={() => setActivePage('exercises')} 
            isDarkMode={isDarkMode} 
          />
        )}
        {activePage === 'dashboard' && <Dashboard onStartWorkout={handleStartWorkout} onNavigateHistory={() => setActivePage('history')} />}
        {activePage === 'exercises' && <ExerciseSelect onSelectExercise={handleStartWorkout} />}
        {activePage === 'workout' && <LiveWorkout selectedExercise={selectedExercise} onFinishAndNavigate={setActivePage} />}
        {activePage === 'history' && <HistoryPage />}
        {activePage === 'analytics' && <AnalyticsPage />}
        {activePage === 'settings' && <SettingsPage isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />}
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
