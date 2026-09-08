import time
from typing import Dict, Tuple, List, Optional
import numpy as np

from app.core.config import settings
from app.core.angle_math import calculate_angle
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


class BicepCurlAnalyzer(BaseExerciseAnalyzer):
    """
    Biomechanical analyzer and repetition counter for Dumbbell / Barbell Bicep Curls.
    """
    def __init__(self):
        super().__init__(ExerciseType.BICEP_CURL)
        self.target_contraction_angle = settings.CURL_ELBOW_FLEXED_MAX # 50°
        self.lockout_angle = settings.CURL_ELBOW_EXTENDED_MIN          # 150°
        self.depth_achieved_in_current_rep = False

    def process_frame(
        self,
        coords: Dict[int, Tuple[float, float]],
        visibilities: Dict[int, float],
        timestamp_ms: Optional[int] = None,
    ) -> FrameAnalysisResult:
        # 1. Compute Elbow Flexion Angles (Left and Right)
        left_elbow_ok = all(visibilities.get(i, 0) > 0.4 for i in [PoseLandmark.LEFT_SHOULDER, PoseLandmark.LEFT_ELBOW, PoseLandmark.LEFT_WRIST])
        right_elbow_ok = all(visibilities.get(i, 0) > 0.4 for i in [PoseLandmark.RIGHT_SHOULDER, PoseLandmark.RIGHT_ELBOW, PoseLandmark.RIGHT_WRIST])

        curl_angles = []
        if left_elbow_ok:
            curl_angles.append(calculate_angle(
                coords[PoseLandmark.LEFT_SHOULDER],
                coords[PoseLandmark.LEFT_ELBOW],
                coords[PoseLandmark.LEFT_WRIST]
            ))
        if right_elbow_ok:
            curl_angles.append(calculate_angle(
                coords[PoseLandmark.RIGHT_SHOULDER],
                coords[PoseLandmark.RIGHT_ELBOW],
                coords[PoseLandmark.RIGHT_WRIST]
            ))

        # Active curl angle is the most flexed arm
        curl_angle = min(curl_angles) if curl_angles else 180.0

        if self.current_phase in [RepetitionPhase.DESCENDING, RepetitionPhase.BOTTOM]:
            if curl_angle < self.min_angle_reached:
                self.min_angle_reached = curl_angle

        frame_feedback: List[PostureFeedback] = []

        # 2. Upper Arm Sway Check (Elbows must stay pinned near torso)
        sway_angles = []
        if left_elbow_ok and visibilities.get(PoseLandmark.LEFT_HIP, 0) > 0.4:
            sway_angles.append(calculate_angle(
                coords[PoseLandmark.LEFT_HIP],
                coords[PoseLandmark.LEFT_SHOULDER],
                coords[PoseLandmark.LEFT_ELBOW]
            ))
        if right_elbow_ok and visibilities.get(PoseLandmark.RIGHT_HIP, 0) > 0.4:
            sway_angles.append(calculate_angle(
                coords[PoseLandmark.RIGHT_HIP],
                coords[PoseLandmark.RIGHT_SHOULDER],
                coords[PoseLandmark.RIGHT_ELBOW]
            ))

        if sway_angles:
            max_sway = float(np.max(sway_angles))
            if max_sway > settings.CURL_UPPER_ARM_SWAY_MAX + 15.0:
                fb = PostureFeedback(
                    message="Keep your elbows pinned to your sides, avoid swinging",
                    severity=FeedbackSeverity.WARNING,
                    affected_landmarks=[PoseLandmark.LEFT_ELBOW, PoseLandmark.RIGHT_ELBOW],
                    penalty_points=12.0
                )
                frame_feedback.append(fb)
                self._record_rep_fault(fb)

        # 3. Peak Contraction Check
        if self.current_phase in [RepetitionPhase.DESCENDING, RepetitionPhase.BOTTOM]:
            if curl_angle <= self.target_contraction_angle:
                self.depth_achieved_in_current_rep = True
            elif curl_angle < 80.0 and not self.depth_achieved_in_current_rep:
                frame_feedback.append(PostureFeedback(
                    message="Curl all the way up for full bicep squeeze",
                    severity=FeedbackSeverity.INFO,
                    affected_landmarks=[PoseLandmark.LEFT_WRIST, PoseLandmark.RIGHT_WRIST]
                ))

        # 4. State Machine (For curls, flexion is lifting UP towards shoulder)
        is_rep_completed = False
        completed_rep_summary: Optional[RepetitionSummary] = None

        if self.current_phase == RepetitionPhase.IDLE:
            if curl_angle < 135.0:
                self.current_phase = RepetitionPhase.DESCENDING # Curled upwards
                self.rep_start_time = time.time()
                self.min_angle_reached = curl_angle
                self.depth_achieved_in_current_rep = False
                self.current_rep_faults.clear()

        elif self.current_phase == RepetitionPhase.DESCENDING:
            if curl_angle <= self.target_contraction_angle:
                self.current_phase = RepetitionPhase.BOTTOM
                self.depth_achieved_in_current_rep = True
            elif curl_angle > self.lockout_angle - 10.0:
                self.current_phase = RepetitionPhase.IDLE

        elif self.current_phase == RepetitionPhase.BOTTOM:
            if curl_angle >= self.lockout_angle:
                self.current_phase = RepetitionPhase.ASCENDING
            elif curl_angle > self.target_contraction_angle + 15.0:
                self.current_phase = RepetitionPhase.ASCENDING

        if self.current_phase == RepetitionPhase.ASCENDING:
            if curl_angle >= self.lockout_angle:
                self.rep_count += 1
                is_rep_completed = True
                duration = max(0.5, time.time() - self.rep_start_time)
                
                rep_score = FormScorer.calculate_rep_score(
                    faults=self.current_rep_faults,
                    depth_achieved=self.depth_achieved_in_current_rep,
                    peak_angle=self.min_angle_reached,
                    target_angle=self.target_contraction_angle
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
            current_angle=float(curl_angle),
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
