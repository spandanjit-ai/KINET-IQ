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


class SquatAnalyzer(BaseExerciseAnalyzer):
    """
    Biomechanical analyzer and repetition state machine for Squats.
    """
    def __init__(self):
        super().__init__(ExerciseType.SQUAT)
        self.target_depth_angle = settings.SQUAT_KNEE_FLEXED_MAX # 100°
        self.lockout_angle = settings.SQUAT_KNEE_EXTENDED_MIN     # 160°
        self.depth_achieved_in_current_rep = False

    def process_frame(
        self,
        coords: Dict[int, Tuple[float, float]],
        visibilities: Dict[int, float],
        timestamp_ms: Optional[int] = None,
    ) -> FrameAnalysisResult:
        # Check minimum visibility for core joints
        core_joints = [
            PoseLandmark.LEFT_HIP, PoseLandmark.RIGHT_HIP,
            PoseLandmark.LEFT_KNEE, PoseLandmark.RIGHT_KNEE,
            PoseLandmark.LEFT_ANKLE, PoseLandmark.RIGHT_ANKLE
        ]
        if not any(visibilities.get(j, 0) > 0.25 for j in core_joints):
            return FrameAnalysisResult(
                exercise=self.exercise_type,
                phase=self.current_phase,
                rep_count=self.rep_count,
                current_form_score=100.0,
                current_angle=180.0,
                feedback_list=[PostureFeedback(
                    message="Ensure your full lower body is visible to camera",
                    severity=FeedbackSeverity.INFO
                )]
            )

        # 1. Compute Knee Angles (Left and Right)
        left_knee_ok = all(visibilities.get(i, 0) > 0.25 for i in [PoseLandmark.LEFT_HIP, PoseLandmark.LEFT_KNEE, PoseLandmark.LEFT_ANKLE])
        right_knee_ok = all(visibilities.get(i, 0) > 0.25 for i in [PoseLandmark.RIGHT_HIP, PoseLandmark.RIGHT_KNEE, PoseLandmark.RIGHT_ANKLE])

        knee_angles = []
        if left_knee_ok:
            knee_angles.append(calculate_angle(
                coords[PoseLandmark.LEFT_HIP],
                coords[PoseLandmark.LEFT_KNEE],
                coords[PoseLandmark.LEFT_ANKLE]
            ))
        if right_knee_ok:
            knee_angles.append(calculate_angle(
                coords[PoseLandmark.RIGHT_HIP],
                coords[PoseLandmark.RIGHT_KNEE],
                coords[PoseLandmark.RIGHT_ANKLE]
            ))

        if not knee_angles:
            # Fallback to computing best available side
            l_conf = sum(visibilities.get(i, 0) for i in [PoseLandmark.LEFT_HIP, PoseLandmark.LEFT_KNEE, PoseLandmark.LEFT_ANKLE])
            r_conf = sum(visibilities.get(i, 0) for i in [PoseLandmark.RIGHT_HIP, PoseLandmark.RIGHT_KNEE, PoseLandmark.RIGHT_ANKLE])
            if l_conf >= r_conf and PoseLandmark.LEFT_HIP in coords and PoseLandmark.LEFT_KNEE in coords and PoseLandmark.LEFT_ANKLE in coords:
                knee_angles.append(calculate_angle(coords[PoseLandmark.LEFT_HIP], coords[PoseLandmark.LEFT_KNEE], coords[PoseLandmark.LEFT_ANKLE]))
            elif PoseLandmark.RIGHT_HIP in coords and PoseLandmark.RIGHT_KNEE in coords and PoseLandmark.RIGHT_ANKLE in coords:
                knee_angles.append(calculate_angle(coords[PoseLandmark.RIGHT_HIP], coords[PoseLandmark.RIGHT_KNEE], coords[PoseLandmark.RIGHT_ANKLE]))

        knee_angle = float(np.mean(knee_angles)) if knee_angles else 180.0

        # Track minimum inflection angle during rep
        if self.current_phase in [RepetitionPhase.DESCENDING, RepetitionPhase.BOTTOM]:
            if knee_angle < self.min_angle_reached:
                self.min_angle_reached = knee_angle

        # 2. Real-Time Posture Checks
        frame_feedback: List[PostureFeedback] = []

        # Check A: Torso Inclination / Forward Lean
        torso_angles = []
        if visibilities.get(PoseLandmark.LEFT_HIP, 0) > 0.4 and visibilities.get(PoseLandmark.LEFT_SHOULDER, 0) > 0.4:
            torso_angles.append(angle_to_horizontal(
                coords[PoseLandmark.LEFT_HIP],
                coords[PoseLandmark.LEFT_SHOULDER]
            ))
        if visibilities.get(PoseLandmark.RIGHT_HIP, 0) > 0.4 and visibilities.get(PoseLandmark.RIGHT_SHOULDER, 0) > 0.4:
            torso_angles.append(angle_to_horizontal(
                coords[PoseLandmark.RIGHT_HIP],
                coords[PoseLandmark.RIGHT_SHOULDER]
            ))

        if torso_angles:
            avg_torso_angle = float(np.mean(torso_angles))
            # Upright is ~70-90°. Mild lean in squat is ~55-70°. Under 48° is excessive forward lean.
            if avg_torso_angle < 42.0:
                fb = PostureFeedback(
                    message="Straighten your back! Chest up, do not bend forward",
                    severity=FeedbackSeverity.CRITICAL,
                    affected_landmarks=[PoseLandmark.LEFT_SHOULDER, PoseLandmark.RIGHT_SHOULDER, PoseLandmark.LEFT_HIP, PoseLandmark.RIGHT_HIP],
                    penalty_points=15.0
                )
                frame_feedback.append(fb)
                self._record_rep_fault(fb)
            elif avg_torso_angle < 48.0:
                fb = PostureFeedback(
                    message="Keep your chest proud and spine neutral",
                    severity=FeedbackSeverity.WARNING,
                    affected_landmarks=[PoseLandmark.LEFT_SHOULDER, PoseLandmark.RIGHT_SHOULDER],
                    penalty_points=8.0
                )
                frame_feedback.append(fb)
                self._record_rep_fault(fb)

        # Check B: Knee Valgus (knees caving inward - active in frontal view)
        shoulder_width = abs(coords.get(PoseLandmark.LEFT_SHOULDER, (0,0))[0] - coords.get(PoseLandmark.RIGHT_SHOULDER, (0,0))[0])
        # Only evaluate valgus if front view (shoulder width > 0.08)
        if shoulder_width > 0.08:
            if visibilities.get(PoseLandmark.LEFT_KNEE, 0) > 0.5 and visibilities.get(PoseLandmark.LEFT_ANKLE, 0) > 0.5:
                left_valgus = coords[PoseLandmark.LEFT_KNEE][0] - coords[PoseLandmark.LEFT_ANKLE][0]
                if left_valgus > settings.SQUAT_KNEE_VALGUS_THRESHOLD:
                    fb = PostureFeedback(
                        message="Push knees outward, don't let knees cave in",
                        severity=FeedbackSeverity.WARNING,
                        affected_landmarks=[PoseLandmark.LEFT_KNEE, PoseLandmark.RIGHT_KNEE],
                        penalty_points=10.0
                    )
                    frame_feedback.append(fb)
                    self._record_rep_fault(fb)

            if visibilities.get(PoseLandmark.RIGHT_KNEE, 0) > 0.5 and visibilities.get(PoseLandmark.RIGHT_ANKLE, 0) > 0.5:
                right_valgus = coords[PoseLandmark.RIGHT_ANKLE][0] - coords[PoseLandmark.RIGHT_KNEE][0]
                if right_valgus > settings.SQUAT_KNEE_VALGUS_THRESHOLD:
                    fb = PostureFeedback(
                        message="Push knees outward, don't let knees cave in",
                        severity=FeedbackSeverity.WARNING,
                        affected_landmarks=[PoseLandmark.LEFT_KNEE, PoseLandmark.RIGHT_KNEE],
                        penalty_points=10.0
                    )
                    frame_feedback.append(fb)
                    self._record_rep_fault(fb)

        # Check C: Squat Depth Check
        if self.current_phase in [RepetitionPhase.DESCENDING, RepetitionPhase.BOTTOM]:
            if knee_angle <= self.target_depth_angle:
                self.depth_achieved_in_current_rep = True
            elif knee_angle < 125.0 and not self.depth_achieved_in_current_rep:
                frame_feedback.append(PostureFeedback(
                    message="Go deeper for full parallel depth",
                    severity=FeedbackSeverity.INFO,
                    affected_landmarks=[PoseLandmark.LEFT_KNEE, PoseLandmark.RIGHT_KNEE]
                ))

        # 3. Repetition State Machine Transitions
        is_rep_completed = False
        completed_rep_summary: Optional[RepetitionSummary] = None

        if self.current_phase == RepetitionPhase.IDLE:
            if knee_angle < 145.0:
                self.current_phase = RepetitionPhase.DESCENDING
                self.rep_start_time = time.time()
                self.min_angle_reached = knee_angle
                self.depth_achieved_in_current_rep = False
                self.current_rep_faults.clear()

        elif self.current_phase == RepetitionPhase.DESCENDING:
            if knee_angle <= self.target_depth_angle:
                self.current_phase = RepetitionPhase.BOTTOM
                self.depth_achieved_in_current_rep = True
            elif knee_angle > self.lockout_angle - 10.0:
                # Returned back up without hitting depth
                self.current_phase = RepetitionPhase.IDLE

        elif self.current_phase == RepetitionPhase.BOTTOM:
            if knee_angle >= self.lockout_angle:
                self.current_phase = RepetitionPhase.ASCENDING
            elif knee_angle > self.target_depth_angle + 10.0:
                self.current_phase = RepetitionPhase.ASCENDING

        if self.current_phase == RepetitionPhase.ASCENDING:
            if knee_angle >= self.lockout_angle:
                # Rep completed successfully!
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
                
                # Reset for next rep
                self.current_phase = RepetitionPhase.IDLE
                self.min_angle_reached = 180.0
                self.depth_achieved_in_current_rep = False
                self.current_rep_faults.clear()

        # Compute live instantaneous score
        live_score = 100.0
        for f in frame_feedback:
            if f.severity == FeedbackSeverity.CRITICAL:
                live_score -= 25.0
            elif f.severity == FeedbackSeverity.WARNING:
                live_score -= 12.0

        return FrameAnalysisResult(
            exercise=self.exercise_type,
            phase=self.current_phase,
            rep_count=self.rep_count,
            current_form_score=float(np.clip(live_score, 0.0, 100.0)),
            current_angle=float(knee_angle),
            feedback_list=frame_feedback,
            is_rep_completed=is_rep_completed,
            last_completed_rep=completed_rep_summary
        )

    def _record_rep_fault(self, feedback: PostureFeedback):
        """Append unique fault to current repetition log."""
        if not any(f.message == feedback.message for f in self.current_rep_faults):
            self.current_rep_faults.append(feedback)

    def reset(self):
        super().reset()
        self.depth_achieved_in_current_rep = False
