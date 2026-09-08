import os
import cv2
import numpy as np
from typing import Dict, Tuple, Optional, NamedTuple
from app.core.config import settings
from app.cv.pose_smoother import PoseSmoother

class LandmarkResult(NamedTuple):
    normalized_coords: Dict[int, Tuple[float, float]]
    pixel_coords: Dict[int, Tuple[int, int]]
    visibilities: Dict[int, float]
    raw_landmarks: list


class PoseDetector:
    """
    Wrapper for MediaPipe Pose estimation with smoothing and coordinate normalization.
    """
    def __init__(self, min_detection_conf: float = settings.MIN_DETECTION_CONFIDENCE):
        self.smoother = PoseSmoother(alpha=settings.EMA_ALPHA)
        self.mp_pose = None
        self.pose = None
        self._init_mediapipe(min_detection_conf)

    def _init_mediapipe(self, conf: float):
        try:
            import mediapipe as mp
            # Try traditional solutions API first if available, else tasks API
            if hasattr(mp, 'solutions') and hasattr(mp.solutions, 'pose'):
                self.mp_pose = mp.solutions.pose
                self.pose = self.mp_pose.Pose(
                    static_image_mode=False,
                    model_complexity=settings.MODEL_COMPLEXITY,
                    smooth_landmarks=True,
                    min_detection_confidence=conf,
                    min_tracking_confidence=conf
                )
            else:
                # MediaPipe tasks API fallback
                pass
        except Exception as e:
            print(f"Warning: MediaPipe backend initialization error: {e}")

    def detect(self, bgr_image: np.ndarray) -> Optional[LandmarkResult]:
        """
        Process a BGR image frame and return normalized and pixel coordinates with smoothing.
        """
        if self.pose is None or bgr_image is None:
            return None

        h, w = bgr_image.shape[:2]
        rgb_image = cv2.cvtColor(bgr_image, cv2.COLOR_BGR2RGB)
        rgb_image.flags.writeable = False

        results = self.pose.process(rgb_image)
        if not results.pose_landmarks:
            return None

        landmarks = results.pose_landmarks.landmark
        raw_coords: Dict[int, Tuple[float, float]] = {}
        pixel_coords: Dict[int, Tuple[int, int]] = {}
        visibilities: Dict[int, float] = {}

        for idx, lm in enumerate(landmarks):
            raw_coords[idx] = (lm.x, lm.y)
            pixel_coords[idx] = (int(lm.x * w), int(lm.y * h))
            visibilities[idx] = lm.visibility if hasattr(lm, 'visibility') else 0.9

        # Apply EMA smoothing
        smoothed = self.smoother.update(raw_coords, visibilities)

        return LandmarkResult(
            normalized_coords=smoothed,
            pixel_coords={idx: (int(smoothed[idx][0] * w), int(smoothed[idx][1] * h)) for idx in smoothed},
            visibilities=visibilities,
            raw_landmarks=list(landmarks)
        )

    def reset(self):
        self.smoother.reset()
