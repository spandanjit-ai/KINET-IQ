from typing import Dict, Tuple, Optional
from collections import deque
import numpy as np

from app.core.config import settings
from app.core.angle_math import angle_to_horizontal, calculate_angle, midpoint
from app.cv.landmarks import PoseLandmark
from app.engine.base import BaseExerciseAnalyzer, ExerciseType, FrameAnalysisResult
from app.engine.squat_analyzer import SquatAnalyzer
from app.engine.pushup_analyzer import PushupAnalyzer
from app.engine.lunge_analyzer import LungeAnalyzer
from app.engine.bicep_curl_analyzer import BicepCurlAnalyzer


class ExerciseEngineManager:
    """
    Coordinates active analyzers, handles exercise switching, auto-classification, and state locking.
    """
    def __init__(self, default_exercise: ExerciseType = ExerciseType.SQUAT):
        self.analyzers: Dict[ExerciseType, BaseExerciseAnalyzer] = {
            ExerciseType.SQUAT: SquatAnalyzer(),
            ExerciseType.PUSHUP: PushupAnalyzer(),
            ExerciseType.LUNGE: LungeAnalyzer(),
            ExerciseType.BICEP_CURL: BicepCurlAnalyzer(),
        }
        self.active_exercise = default_exercise
        self.lock_frames_remaining = 0
        self.auto_detect_enabled = False
        self.orientation_history: deque = deque(maxlen=20)

    def set_active_exercise(self, exercise: ExerciseType):
        """Explicitly switch target exercise."""
        if exercise in self.analyzers:
            if exercise != self.active_exercise:
                self.active_exercise = exercise
                self.analyzers[exercise].reset()
                self.lock_frames_remaining = settings.EXERCISE_LOCK_FRAMES

    def enable_auto_detection(self, enable: bool = True):
        self.auto_detect_enabled = enable

    def process_frame(
        self,
        coords: Dict[int, Tuple[float, float]],
        visibilities: Dict[int, float],
        timestamp_ms: Optional[int] = None,
    ) -> FrameAnalysisResult:
        """
        Process current frame landmarks with the active analyzer (or auto-detected analyzer).
        """
        # Auto-detection if enabled
        if self.auto_detect_enabled and self.lock_frames_remaining <= 0:
            detected = self._auto_classify(coords, visibilities)
            if detected != ExerciseType.NONE and detected != self.active_exercise:
                self.set_active_exercise(detected)

        if self.lock_frames_remaining > 0:
            self.lock_frames_remaining -= 1

        analyzer = self.analyzers.get(self.active_exercise, self.analyzers[ExerciseType.SQUAT])
        return analyzer.process_frame(coords, visibilities, timestamp_ms)

    def _auto_classify(
        self, coords: Dict[int, Tuple[float, float]], visibilities: Dict[int, float]
    ) -> ExerciseType:
        """Determine likely exercise from body orientation and kinematics."""
        if not (visibilities.get(PoseLandmark.LEFT_SHOULDER, 0) > 0.4 and visibilities.get(PoseLandmark.LEFT_HIP, 0) > 0.4):
            return ExerciseType.NONE

        mid_sh = midpoint(coords[PoseLandmark.LEFT_SHOULDER], coords.get(PoseLandmark.RIGHT_SHOULDER, coords[PoseLandmark.LEFT_SHOULDER]))
        mid_hp = midpoint(coords[PoseLandmark.LEFT_HIP], coords.get(PoseLandmark.RIGHT_HIP, coords[PoseLandmark.LEFT_HIP]))
        orientation = angle_to_horizontal(mid_sh, mid_hp)
        self.orientation_history.append(orientation)

        avg_orient = float(np.mean(self.orientation_history))

        if avg_orient <= settings.HORIZONTAL_ANGLE_MAX:
            return ExerciseType.PUSHUP
        elif avg_orient >= settings.UPRIGHT_ANGLE_MIN:
            # Check if arm motion dominates (bicep curl) vs lower body (squat/lunge)
            return self.active_exercise if self.active_exercise in [ExerciseType.SQUAT, ExerciseType.LUNGE, ExerciseType.BICEP_CURL] else ExerciseType.SQUAT

        return ExerciseType.NONE

    def reset_current(self):
        """Reset the current analyzer."""
        if self.active_exercise in self.analyzers:
            self.analyzers[self.active_exercise].reset()
        self.lock_frames_remaining = 0
