import time
from typing import Dict, Tuple, List, Optional
import numpy as np

from app.core.config import settings
from app.core.angle_math import calculate_angle, point_to_line_distance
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


class PushupAnalyzer(BaseExerciseAnalyzer):
    """
    Biomechanical analyzer and repetition counter for Push-ups.
    """
    def __init__(self):
        super().__init__(ExerciseType.PUSHUP)
        self.target_depth_angle = settings.PUSHUP_ELBOW_FLEXED_MAX # 95°
        self.lockout_angle = settings.PUSHUP_ELBOW_EXTENDED_MIN     # 155°
        self.depth_achieved_in_current_rep = False

    def process_frame(
        self,
        coords: Dict[int, Tuple[float, float]],
        visibilities: Dict[int, float],
        timestamp_ms: Optional[int] = None,
    ) -> FrameAnalysisResult:
        # 1. Compute Elbow Flexion Angles
        left_elbow_ok = all(visibilities.get(i, 0) > 0.25 for i in [PoseLandmark.LEFT_SHOULDER, PoseLandmark.LEFT_ELBOW, PoseLandmark.LEFT_WRIST])
        right_elbow_ok = all(visibilities.get(i, 0) > 0.25 for i in [PoseLandmark.RIGHT_SHOULDER, PoseLandmark.RIGHT_ELBOW, PoseLandmark.RIGHT_WRIST])

        elbow_angles = []
        if left_elbow_ok:
            elbow_angles.append(calculate_angle(
                coords[PoseLandmark.LEFT_SHOULDER],
                coords[PoseLandmark.LEFT_ELBOW],
                coords[PoseLandmark.LEFT_WRIST]
            ))
        if right_elbow_ok:
            elbow_angles.append(calculate_angle(
                coords[PoseLandmark.RIGHT_SHOULDER],
                coords[PoseLandmark.RIGHT_ELBOW],
                coords[PoseLandmark.RIGHT_WRIST]
            ))

        elbow_angle = float(min(elbow_angles)) if elbow_angles else 180.0

        if self.current_phase in [RepetitionPhase.DESCENDING, RepetitionPhase.BOTTOM]:
            if elbow_angle < self.min_angle_reached:
                self.min_angle_reached = elbow_angle

        frame_feedback: List[PostureFeedback] = []

        # 2. Body-Line Alignment (Anti-Sag / Anti-Pike)
        body_line_angles = []
        if visibilities.get(PoseLandmark.LEFT_SHOULDER, 0) > 0.4 and visibilities.get(PoseLandmark.LEFT_HIP, 0) > 0.4 and visibilities.get(PoseLandmark.LEFT_ANKLE, 0) > 0.4:
            body_line_angles.append(calculate_angle(
                coords[PoseLandmark.LEFT_SHOULDER],
                coords[PoseLandmark.LEFT_HIP],
                coords[PoseLandmark.LEFT_ANKLE]
            ))
        if visibilities.get(PoseLandmark.RIGHT_SHOULDER, 0) > 0.4 and visibilities.get(PoseLandmark.RIGHT_HIP, 0) > 0.4 and visibilities.get(PoseLandmark.RIGHT_ANKLE, 0) > 0.4:
            body_line_angles.append(calculate_angle(
                coords[PoseLandmark.RIGHT_SHOULDER],
                coords[PoseLandmark.RIGHT_HIP],
                coords[PoseLandmark.RIGHT_ANKLE]
            ))

        if body_line_angles:
            avg_body_angle = float(np.mean(body_line_angles))
            if avg_body_angle < settings.PUSHUP_BODY_LINE_ANGLE_MIN:
                # Determine sag vs pike using perpendicular distance
                sh = coords[PoseLandmark.LEFT_SHOULDER] if left_elbow_ok else coords[PoseLandmark.RIGHT_SHOULDER]
                ak = coords[PoseLandmark.LEFT_ANKLE] if left_elbow_ok else coords[PoseLandmark.RIGHT_ANKLE]
                hp = coords[PoseLandmark.LEFT_HIP] if left_elbow_ok else coords[PoseLandmark.RIGHT_HIP]
                
                dist = point_to_line_distance(hp, sh, ak)
                # In image coordinates, y increases downward
                if hp[1] > (sh[1] + ak[1]) / 2.0:
                    fb = PostureFeedback(
                        message="Engage your core! Do not let your hips sag",
                        severity=FeedbackSeverity.CRITICAL,
                        affected_landmarks=[PoseLandmark.LEFT_HIP, PoseLandmark.RIGHT_HIP],
                        penalty_points=15.0
                    )
                else:
                    fb = PostureFeedback(
                        message="Lower your hips to keep a flat back line",
                        severity=FeedbackSeverity.WARNING,
                        affected_landmarks=[PoseLandmark.LEFT_HIP, PoseLandmark.RIGHT_HIP],
                        penalty_points=10.0
                    )
                frame_feedback.append(fb)
                self._record_rep_fault(fb)

        # 3. Depth Cue
        if self.current_phase in [RepetitionPhase.DESCENDING, RepetitionPhase.BOTTOM]:
            if elbow_angle <= self.target_depth_angle:
                self.depth_achieved_in_current_rep = True
            elif elbow_angle < 120.0 and not self.depth_achieved_in_current_rep:
                frame_feedback.append(PostureFeedback(
                    message="Lower chest closer to floor for full 90° depth",
                    severity=FeedbackSeverity.INFO,
                    affected_landmarks=[PoseLandmark.LEFT_ELBOW, PoseLandmark.RIGHT_ELBOW]
                ))

        # 4. State Machine
        is_rep_completed = False
        completed_rep_summary: Optional[RepetitionSummary] = None

        if self.current_phase == RepetitionPhase.IDLE:
            if elbow_angle < 140.0:
                self.current_phase = RepetitionPhase.DESCENDING
                self.rep_start_time = time.time()
                self.min_angle_reached = elbow_angle
                self.depth_achieved_in_current_rep = False
                self.current_rep_faults.clear()

        elif self.current_phase == RepetitionPhase.DESCENDING:
            if elbow_angle <= self.target_depth_angle:
                self.current_phase = RepetitionPhase.BOTTOM
                self.depth_achieved_in_current_rep = True
            elif elbow_angle > self.lockout_angle - 10.0:
                self.current_phase = RepetitionPhase.IDLE

        elif self.current_phase == RepetitionPhase.BOTTOM:
            if elbow_angle >= self.lockout_angle:
                self.current_phase = RepetitionPhase.ASCENDING
            elif elbow_angle > self.target_depth_angle + 10.0:
                self.current_phase = RepetitionPhase.ASCENDING

        if self.current_phase == RepetitionPhase.ASCENDING:
            if elbow_angle >= self.lockout_angle:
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
            if f.severity == FeedbackSeverity.CRITICAL:
                live_score -= 20.0
            elif f.severity == FeedbackSeverity.WARNING:
                live_score -= 10.0

        return FrameAnalysisResult(
            exercise=self.exercise_type,
            phase=self.current_phase,
            rep_count=self.rep_count,
            current_form_score=float(np.clip(live_score, 0.0, 100.0)),
            current_angle=float(elbow_angle),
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
