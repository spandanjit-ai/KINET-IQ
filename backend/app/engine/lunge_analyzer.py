import time
from typing import Dict, Tuple, List, Optional
import numpy as np

from app.core.config import settings
from app.core.angle_math import calculate_angle, angle_to_horizontal
from app.cv.landmarks import PoseLandmark
from app.engine.base import (
    BaseExerciseAnalyzer,
    ExerciseType,
    RepetitionPhase,
    FeedbackSeverity,
    PostureFeedback,
    RepetitionSummary,
    FrameAnalysisResult,
)
from app.engine.scoring import FormScorer


class LungeAnalyzer(BaseExerciseAnalyzer):
    """
    Biomechanical analyzer and repetition counter for Forward / Reverse Lunges.
    """
    def __init__(self):
        super().__init__(ExerciseType.LUNGE)
        self.target_depth_angle = settings.LUNGE_FRONT_KNEE_FLEXED_MAX # 105°
        self.lockout_angle = settings.LUNGE_KNEE_EXTENDED_MIN          # 155°
        self.depth_achieved_in_current_rep = False

    def process_frame(
        self,
        coords: Dict[int, Tuple[float, float]],
        visibilities: Dict[int, float],
        timestamp_ms: Optional[int] = None,
    ) -> FrameAnalysisResult:
        # Calculate knee angles for both legs
        left_knee_angle = 180.0
        if all(visibilities.get(i, 0) > 0.4 for i in [PoseLandmark.LEFT_HIP, PoseLandmark.LEFT_KNEE, PoseLandmark.LEFT_ANKLE]):
            left_knee_angle = calculate_angle(coords[PoseLandmark.LEFT_HIP], coords[PoseLandmark.LEFT_KNEE], coords[PoseLandmark.LEFT_ANKLE])

        right_knee_angle = 180.0
        if all(visibilities.get(i, 0) > 0.4 for i in [PoseLandmark.RIGHT_HIP, PoseLandmark.RIGHT_KNEE, PoseLandmark.RIGHT_ANKLE]):
            right_knee_angle = calculate_angle(coords[PoseLandmark.RIGHT_HIP], coords[PoseLandmark.RIGHT_KNEE], coords[PoseLandmark.RIGHT_ANKLE])

        # In a lunge, the working lead leg is the one with greater flexion (lower angle)
        lead_knee_angle = min(left_knee_angle, right_knee_angle)

        if self.current_phase in [RepetitionPhase.DESCENDING, RepetitionPhase.BOTTOM]:
            if lead_knee_angle < self.min_angle_reached:
                self.min_angle_reached = lead_knee_angle

        frame_feedback: List[PostureFeedback] = []

        # Check Torso Upright Angle
        torso_angles = []
        if visibilities.get(PoseLandmark.LEFT_HIP, 0) > 0.4 and visibilities.get(PoseLandmark.LEFT_SHOULDER, 0) > 0.4:
            torso_angles.append(angle_to_horizontal(coords[PoseLandmark.LEFT_HIP], coords[PoseLandmark.LEFT_SHOULDER]))
        if visibilities.get(PoseLandmark.RIGHT_HIP, 0) > 0.4 and visibilities.get(PoseLandmark.RIGHT_SHOULDER, 0) > 0.4:
            torso_angles.append(angle_to_horizontal(coords[PoseLandmark.RIGHT_HIP], coords[PoseLandmark.RIGHT_SHOULDER]))

        if torso_angles:
            avg_torso = float(np.mean(torso_angles))
            if avg_torso < settings.LUNGE_TORSO_ANGLE_MIN - 15.0:
                fb = PostureFeedback(
                    message="Keep your torso tall and vertical, do not lean forward",
                    severity=FeedbackSeverity.WARNING,
                    affected_landmarks=[PoseLandmark.LEFT_SHOULDER, PoseLandmark.RIGHT_SHOULDER, PoseLandmark.LEFT_HIP, PoseLandmark.RIGHT_HIP],
                    penalty_points=10.0
                )
                frame_feedback.append(fb)
                self._record_rep_fault(fb)

        # Depth check
        if self.current_phase in [RepetitionPhase.DESCENDING, RepetitionPhase.BOTTOM]:
            if lead_knee_angle <= self.target_depth_angle:
                self.depth_achieved_in_current_rep = True
            elif lead_knee_angle < 125.0 and not self.depth_achieved_in_current_rep:
                frame_feedback.append(PostureFeedback(
                    message="Lower front thigh to 90° for full lunge depth",
                    severity=FeedbackSeverity.INFO,
                    affected_landmarks=[PoseLandmark.LEFT_KNEE, PoseLandmark.RIGHT_KNEE]
                ))

        # State machine
        is_rep_completed = False
        completed_rep_summary: Optional[RepetitionSummary] = None

        if self.current_phase == RepetitionPhase.IDLE:
            if lead_knee_angle < 140.0:
                self.current_phase = RepetitionPhase.DESCENDING
                self.rep_start_time = time.time()
                self.min_angle_reached = lead_knee_angle
                self.depth_achieved_in_current_rep = False
                self.current_rep_faults.clear()

        elif self.current_phase == RepetitionPhase.DESCENDING:
            if lead_knee_angle <= self.target_depth_angle:
                self.current_phase = RepetitionPhase.BOTTOM
                self.depth_achieved_in_current_rep = True
            elif lead_knee_angle > self.lockout_angle - 10.0:
                self.current_phase = RepetitionPhase.IDLE

        elif self.current_phase == RepetitionPhase.BOTTOM:
            if lead_knee_angle >= self.lockout_angle:
                self.current_phase = RepetitionPhase.ASCENDING
            elif lead_knee_angle > self.target_depth_angle + 10.0:
                self.current_phase = RepetitionPhase.ASCENDING

        if self.current_phase == RepetitionPhase.ASCENDING:
            if lead_knee_angle >= self.lockout_angle:
                self.rep_count += 1
                is_rep_completed = True
                duration = max(0.5, time.time() - self.rep_start_time)
                
                rep_score = FormScorer.calculate_rep_score(
                    faults=self.current_rep_faults,
                    depth_achieved=self.depth_achieved_in_current_rep,
                    peak_angle=self.min_angle_reached,
                    target_angle=self.target_depth_angle
                )
                
                unique_fault_msgs = list({f.message for f in self.current_rep_faults})
                completed_rep_summary = RepetitionSummary(
                    rep_number=self.rep_count,
                    exercise=self.exercise_type,
                    is_valid=self.depth_achieved_in_current_rep and (rep_score >= 60.0),
                    form_score=rep_score,
                    duration_seconds=duration,
                    peak_flexion_angle=self.min_angle_reached,
                    faults_detected=unique_fault_msgs
                )
                self.completed_reps_history.append(completed_rep_summary)
                
                self.current_phase = RepetitionPhase.IDLE
                self.min_angle_reached = 180.0
                self.depth_achieved_in_current_rep = False
                self.current_rep_faults.clear()

        # Compute live score
        live_score = 100.0
        for f in frame_feedback:
            if f.severity == FeedbackSeverity.WARNING:
                live_score -= 10.0

        return FrameAnalysisResult(
            exercise=self.exercise_type,
            phase=self.current_phase,
            rep_count=self.rep_count,
            current_form_score=float(np.clip(live_score, 0.0, 100.0)),
            current_angle=float(lead_knee_angle),
            feedback_list=frame_feedback,
            is_rep_completed=is_rep_completed,
            last_completed_rep=completed_rep_summary
        )

    def _record_rep_fault(self, feedback: PostureFeedback):
        if not any(f.message == feedback.message for f in self.current_rep_faults):
            self.current_rep_faults.append(feedback)

    def reset(self):
        super().reset()
        self.depth_achieved_in_current_rep = False
