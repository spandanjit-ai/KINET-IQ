import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, AlertCircle, Maximize2 } from 'lucide-react';

// Joint connection pairs for skeleton overlay
const POSE_CONNECTIONS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], // Upper body & arms
  [11, 23], [12, 24], [23, 24],                      // Torso
  [23, 25], [25, 27], [27, 31],                      // Left leg
  [24, 26], [26, 28], [28, 32],                      // Right leg
];

export default function CameraFeed({
  onLandmarksDetected,
  currentAngle,
  currentPhase,
  feedbackList = [],
  mirrored = true,
  exerciseName = 'Squat'
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const poseRef = useRef(null);
  const cameraUtilRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    async function initCameraAndPose() {
      try {
        setCameraError(null);

        // Check MediaPipe Pose script availability
        if (!window.Pose) {
          console.warn("MediaPipe Pose script not loaded yet, waiting...");
          setTimeout(initCameraAndPose, 500);
          return;
        }

        const pose = new window.Pose({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
        });

        pose.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          enableSegmentation: false,
          minDetectionConfidence: 0.6,
          minTrackingConfidence: 0.6,
        });

        pose.onResults((results) => {
          if (!isMounted) return;
          drawSkeleton(results);
          if (results.poseLandmarks && onLandmarksDetected) {
            onLandmarksDetected(results.poseLandmarks);
          }
        });

        poseRef.current = pose;

        if (videoRef.current && window.Camera) {
          const camera = new window.Camera(videoRef.current, {
            onFrame: async () => {
              if (poseRef.current && videoRef.current) {
                await poseRef.current.send({ image: videoRef.current });
              }
            },
            width: 640,
            height: 480,
          });
          await camera.start();
          cameraUtilRef.current = camera;
          if (isMounted) setCameraActive(true);
        } else {
          // Direct getUserMedia fallback
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480, facingMode: 'user' }
          });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play();
            if (isMounted) setCameraActive(true);
          }
        }
      } catch (err) {
        console.error("Camera init error:", err);
        if (isMounted) {
          setCameraError(err.message || "Failed to access webcam. Please check browser permissions.");
        }
      }
    }

    initCameraAndPose();

    return () => {
      isMounted = false;
      if (cameraUtilRef.current) {
        cameraUtilRef.current.stop();
      }
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, []);

  function drawSkeleton(results) {
    const canvas = canvasRef.current;
    if (!canvas || !results.image) return;

    const ctx = canvas.getContext('2d');
    canvas.width = results.image.width || 640;
    canvas.height = results.image.height || 480;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!results.poseLandmarks) {
      ctx.restore();
      return;
    }

    const landmarks = results.poseLandmarks;
    const w = canvas.width;
    const h = canvas.height;

    // Collect affected landmarks from critical/warning feedback
    const faultJoints = new Set();
    feedbackList.forEach(fb => {
      if (fb.severity === 'critical' || fb.severity === 'warning') {
        (fb.affected_landmarks || []).forEach(idx => faultJoints.add(idx));
      }
    });

    // 1. Draw Bones / Connections
    ctx.lineWidth = 4;
    POSE_CONNECTIONS.forEach(([startIdx, endIdx]) => {
      const p1 = landmarks[startIdx];
      const p2 = landmarks[endIdx];

      if (p1 && p2 && p1.visibility > 0.4 && p2.visibility > 0.4) {
        const isFaultBone = faultJoints.has(startIdx) || faultJoints.has(endIdx);
        ctx.strokeStyle = isFaultBone ? '#ef4444' : '#10b981';
        ctx.shadowColor = isFaultBone ? 'rgba(239, 68, 68, 0.5)' : 'rgba(16, 185, 129, 0.5)';
        ctx.shadowBlur = 8;

        ctx.beginPath();
        ctx.moveTo(p1.x * w, p1.y * h);
        ctx.lineTo(p2.x * w, p2.y * h);
        ctx.stroke();
      }
    });

    // 2. Draw Joint Keypoints
    landmarks.forEach((lm, idx) => {
      if (lm.visibility > 0.4 && idx >= 11) { // Skip face points for clean aesthetic
        const isFault = faultJoints.has(idx);
        ctx.fillStyle = isFault ? '#ef4444' : '#ffffff';
        ctx.strokeStyle = isFault ? '#991b1b' : '#10b981';
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.arc(lm.x * w, lm.y * h, isFault ? 7 : 5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }
    });

    ctx.restore();
  }

  return (
    <div className="camera-container">
      {cameraError ? (
        <div style={{
          padding: 32,
          textAlign: 'center',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12
        }}>
          <AlertCircle size={48} color="#ef4444" />
          <h3 style={{ color: '#ffffff' }}>Camera Access Required</h3>
          <p style={{ color: '#94a3b8', maxWidth: 400 }}>
            {cameraError}
          </p>
          <button
            className="btn-primary"
            onClick={() => window.location.reload()}
            style={{ marginTop: 8 }}
          >
            <RefreshCw size={16} /> Retry Camera
          </button>
        </div>
      ) : (
        <>
          <video
            ref={videoRef}
            className="camera-video"
            playsInline
            muted
            style={{ transform: mirrored ? 'scaleX(-1)' : 'none' }}
          />
          <canvas
            ref={canvasRef}
            className="camera-canvas"
            style={{ transform: mirrored ? 'scaleX(-1)' : 'none' }}
          />

          {/* Top HUD elements */}
          <div className="camera-hud">
            <div className="hud-pill">
              <span style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: cameraActive ? '#10b981' : '#f59e0b',
                display: 'inline-block'
              }} />
              <span>{exerciseName.toUpperCase()}</span>
            </div>

            {currentAngle > 0 && (
              <div className="hud-pill" style={{ background: 'rgba(37,99,235,0.85)' }}>
                <span>Angle: {Math.round(currentAngle)}°</span>
              </div>
            )}
          </div>

          {/* Bottom Phase Badge */}
          {currentPhase && currentPhase !== 'idle' && (
            <div className="phase-indicator">
              <span style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                backgroundColor: currentPhase === 'bottom' ? '#10b981' : '#3b82f6',
                boxShadow: '0 0 10px rgba(59,130,246,0.8)'
              }} />
              <span>{currentPhase}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
