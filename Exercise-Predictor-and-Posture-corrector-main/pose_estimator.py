import os
import urllib.request
import cv2
import numpy as np
import mediapipe as mp
from dataclasses import dataclass, field
from typing import Optional, Dict, Tuple, List

import config

# New Tasks API imports
BaseOptions = mp.tasks.BaseOptions
PoseLandmarker = mp.tasks.vision.PoseLandmarker
PoseLandmarkerOptions = mp.tasks.vision.PoseLandmarkerOptions
RunningMode = mp.tasks.vision.RunningMode
draw_landmarks = mp.tasks.vision.drawing_utils.draw_landmarks
DrawingSpec = mp.tasks.vision.drawing_utils.DrawingSpec
PoseConnections = mp.tasks.vision.PoseLandmarksConnections.POSE_LANDMARKS

MODEL_URL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task"
MODEL_PATH = os.path.join(os.path.dirname(__file__), "pose_landmarker.task")


def _ensure_model():
    """Download the pose landmarker model if not present."""
    if not os.path.exists(MODEL_PATH):
        print(f"Downloading pose landmarker model to {MODEL_PATH}...")
        urllib.request.urlretrieve(MODEL_URL, MODEL_PATH)
        print("Download complete.")


@dataclass
class LandmarkData:
    """Structured container for extracted pose landmarks."""
    pixel_coords: Dict[int, Tuple[int, int]] = field(default_factory=dict)
    normalized_coords: Dict[int, Tuple[float, float]] = field(default_factory=dict)
    visibility: Dict[int, float] = field(default_factory=dict)
    image_shape: Tuple[int, int] = (0, 0)
    # Keep raw landmark list for drawing
    raw_landmarks: Optional[list] = None


class PoseEstimator:
    def __init__(
        self,
        min_detection_conf: float = config.MIN_DETECTION_CONFIDENCE,
        min_tracking_conf: float = config.MIN_TRACKING_CONFIDENCE,
    ):
        _ensure_model()
        options = PoseLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=MODEL_PATH),
            running_mode=RunningMode.VIDEO,
            min_pose_detection_confidence=min_detection_conf,
            min_tracking_confidence=min_tracking_conf,
            num_poses=1,
        )
        self.landmarker = PoseLandmarker.create_from_options(options)
        self._frame_timestamp_ms = 0
        # EMA smoothed landmarks
        self._smoothed: Optional[Dict[int, Tuple[float, float]]] = None

    def process_frame(
        self, bgr_frame: np.ndarray
    ) -> Tuple[Optional[LandmarkData], np.ndarray]:
        """Process a BGR frame and return (LandmarkData | None, annotated_frame)."""
        h, w = bgr_frame.shape[:2]

        # Convert to MediaPipe Image
        rgb = cv2.cvtColor(bgr_frame, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)

        # Detect pose (VIDEO mode requires increasing timestamps)
        self._frame_timestamp_ms += 33  # ~30fps
        results = self.landmarker.detect_for_video(mp_image, self._frame_timestamp_ms)

        if not results.pose_landmarks or len(results.pose_landmarks) == 0:
            self._smoothed = None
            return None, bgr_frame

        landmarks = results.pose_landmarks[0]  # first (only) person

        # Draw skeleton using new API
        draw_landmarks(
            bgr_frame,
            landmarks,
            PoseConnections,
            DrawingSpec(color=(0, 255, 0), thickness=2, circle_radius=2),
            DrawingSpec(color=(224, 224, 224), thickness=2, circle_radius=2),
        )

        # Extract landmark data
        data = LandmarkData(image_shape=(h, w), raw_landmarks=landmarks)
        for idx, lm in enumerate(landmarks):
            data.normalized_coords[idx] = (lm.x, lm.y)
            data.pixel_coords[idx] = (int(lm.x * w), int(lm.y * h))
            data.visibility[idx] = lm.visibility if lm.visibility else 0.5

        # Apply EMA smoothing
        data.normalized_coords = self._apply_smoothing(data.normalized_coords)
        for idx, (nx, ny) in data.normalized_coords.items():
            data.pixel_coords[idx] = (int(nx * w), int(ny * h))

        return data, bgr_frame

    def _apply_smoothing(
        self, coords: Dict[int, Tuple[float, float]]
    ) -> Dict[int, Tuple[float, float]]:
        """Exponential moving average smoothing to reduce landmark jitter."""
        alpha = config.EMA_ALPHA
        if self._smoothed is None:
            self._smoothed = dict(coords)
            return dict(coords)

        smoothed = {}
        for idx, (x, y) in coords.items():
            if idx in self._smoothed:
                sx = alpha * x + (1 - alpha) * self._smoothed[idx][0]
                sy = alpha * y + (1 - alpha) * self._smoothed[idx][1]
                smoothed[idx] = (sx, sy)
            else:
                smoothed[idx] = (x, y)
        self._smoothed = smoothed
        return smoothed

    def draw_custom_overlay(
        self,
        frame: np.ndarray,
        landmark_data: LandmarkData,
        exercise_name: str,
        rep_count: int,
        feedback_list: List,
        hold_time: float = 0.0,
    ) -> np.ndarray:
        """Draw feedback overlay on the frame."""
        _, w = frame.shape[:2]

        # Color-code landmarks based on feedback
        error_landmarks = set()
        warn_landmarks = set()
        for fb in feedback_list:
            for lm_idx in fb.affected_landmarks:
                if fb.severity == "critical":
                    error_landmarks.add(lm_idx)
                else:
                    warn_landmarks.add(lm_idx)

        for idx, (px, py) in landmark_data.pixel_coords.items():
            if idx in error_landmarks:
                color = config.COLOR_ERROR
            elif idx in warn_landmarks:
                color = config.COLOR_WARNING
            else:
                color = config.COLOR_GOOD
            cv2.circle(frame, (px, py), config.LANDMARK_RADIUS, color, -1)

        # Exercise name + rep counter (top-right)
        display_name = exercise_name.upper() if exercise_name != "none" else "DETECTING..."
        cv2.putText(
            frame, display_name, (w - 250, 40),
            cv2.FONT_HERSHEY_SIMPLEX, 1.0, config.COLOR_TEXT, 2,
        )
        if exercise_name != "none" and exercise_name != "plank":
            cv2.putText(
                frame, f"Reps: {rep_count}", (w - 250, 80),
                cv2.FONT_HERSHEY_SIMPLEX, 0.8, config.COLOR_TEXT, 2,
            )
        elif exercise_name == "plank":
            cv2.putText(
                frame, f"Hold: {hold_time:.1f}s", (w - 250, 80),
                cv2.FONT_HERSHEY_SIMPLEX, 0.8, config.COLOR_TEXT, 2,
            )

        # Feedback panel (top-left)
        y_offset = 30
        for fb in feedback_list:
            color = config.COLOR_ERROR if fb.severity == "critical" else config.COLOR_WARNING
            text = fb.message
            (tw, th), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, config.FONT_SCALE, 1)
            cv2.rectangle(frame, (8, y_offset - th - 4), (12 + tw, y_offset + 4), config.COLOR_BG, -1)
            cv2.putText(
                frame, text, (10, y_offset),
                cv2.FONT_HERSHEY_SIMPLEX, config.FONT_SCALE, color, 1,
            )
            y_offset += 30

        return frame

    def cleanup(self):
        """Release MediaPipe resources."""
        self.landmarker.close()
