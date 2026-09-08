from dataclasses import dataclass, field
from typing import List, Tuple

from pose_estimator import LandmarkData
from exercise_classifier import Exercise, ExerciseState
from angle_utils import calculate_angle, point_to_line_distance
import config


@dataclass
class PostureFeedback:
    message: str
    severity: str  # "critical", "warning", "info"
    affected_landmarks: List[int] = field(default_factory=list)


class SquatAnalyzer:
    def analyze(
        self, ld: LandmarkData, state: ExerciseState
    ) -> List[PostureFeedback]:
        feedback = []
        coords = ld.normalized_coords
        vis = ld.visibility

        # Use whichever side has better visibility
        left_vis = min(vis.get(11, 0), vis.get(23, 0), vis.get(25, 0), vis.get(27, 0))
        right_vis = min(vis.get(12, 0), vis.get(24, 0), vis.get(26, 0), vis.get(28, 0))

        # --- Back Straightness ---
        back_angles = []
        if left_vis > 0.5:
            back_angles.append(
                calculate_angle(coords[11], coords[23], coords[25])
            )
        if right_vis > 0.5:
            back_angles.append(
                calculate_angle(coords[12], coords[24], coords[26])
            )

        if back_angles:
            back_angle = sum(back_angles) / len(back_angles)
            if back_angle < config.SQUAT_BACK_ANGLE_WARN:
                feedback.append(PostureFeedback(
                    message="Straighten your back! Too much forward lean",
                    severity="critical",
                    affected_landmarks=[11, 12, 23, 24],
                ))
            elif back_angle < config.SQUAT_BACK_ANGLE_MIN:
                feedback.append(PostureFeedback(
                    message="Keep your back straight, chest up",
                    severity="warning",
                    affected_landmarks=[11, 12, 23, 24],
                ))

        # --- Knee Valgus (knees caving in) ---
        # Only meaningful from front view
        if vis.get(25, 0) > 0.5 and vis.get(27, 0) > 0.5:
            left_diff = coords[25][0] - coords[27][0]  # knee.x - ankle.x
            if left_diff > config.SQUAT_KNEE_VALGUS_THRESHOLD:
                # Left knee is caving inward (right of ankle in image)
                feedback.append(PostureFeedback(
                    message="Push your knees outward",
                    severity="warning",
                    affected_landmarks=[25, 26],
                ))

        if vis.get(26, 0) > 0.5 and vis.get(28, 0) > 0.5:
            right_diff = coords[28][0] - coords[26][0]  # ankle.x - knee.x
            if right_diff > config.SQUAT_KNEE_VALGUS_THRESHOLD:
                feedback.append(PostureFeedback(
                    message="Push your knees outward",
                    severity="warning",
                    affected_landmarks=[25, 26],
                ))

        # --- Squat Depth ---
        if state == ExerciseState.REP_DOWN:
            hip_y_vals = []
            knee_y_vals = []
            if vis.get(23, 0) > 0.5 and vis.get(25, 0) > 0.5:
                hip_y_vals.append(coords[23][1])
                knee_y_vals.append(coords[25][1])
            if vis.get(24, 0) > 0.5 and vis.get(26, 0) > 0.5:
                hip_y_vals.append(coords[24][1])
                knee_y_vals.append(coords[26][1])

            if hip_y_vals and knee_y_vals:
                avg_hip_y = sum(hip_y_vals) / len(hip_y_vals)
                avg_knee_y = sum(knee_y_vals) / len(knee_y_vals)
                # In image coords, y increases downward — hip below knee means hip_y > knee_y
                if avg_hip_y < avg_knee_y - 0.02:
                    feedback.append(PostureFeedback(
                        message="Go deeper for a full squat",
                        severity="info",
                        affected_landmarks=[23, 24, 25, 26],
                    ))

        # --- Knees Over Toes ---
        if vis.get(25, 0) > 0.5 and vis.get(31, 0) > 0.5:
            knee_x = coords[25][0]
            toe_x = coords[31][0]
            if abs(knee_x - toe_x) > config.SQUAT_KNEE_TOE_THRESHOLD:
                # Check which side the camera is on
                if knee_x < toe_x - config.SQUAT_KNEE_TOE_THRESHOLD or knee_x > toe_x + config.SQUAT_KNEE_TOE_THRESHOLD:
                    pass  # Only flag if clearly past toes from side view

        return feedback


class PushupAnalyzer:
    def analyze(
        self, ld: LandmarkData, state: ExerciseState
    ) -> List[PostureFeedback]:
        feedback = []
        coords = ld.normalized_coords
        vis = ld.visibility

        # --- Body Alignment (shoulder-hip-ankle) ---
        body_angles = []
        if all(vis.get(i, 0) > 0.5 for i in [11, 23, 27]):
            body_angles.append(calculate_angle(coords[11], coords[23], coords[27]))
        if all(vis.get(i, 0) > 0.5 for i in [12, 24, 28]):
            body_angles.append(calculate_angle(coords[12], coords[24], coords[28]))

        if body_angles:
            body_angle = sum(body_angles) / len(body_angles)
            if body_angle < config.PUSHUP_BODY_LINE_ANGLE_WARN:
                # Determine sag vs pike
                if all(vis.get(i, 0) > 0.5 for i in [11, 23, 27]):
                    dist = point_to_line_distance(
                        coords[23], coords[11], coords[27]
                    )
                    if dist > 0:
                        msg = "Your hips are sagging, engage your core"
                    else:
                        msg = "Your hips are too high, lower them"
                else:
                    msg = "Straighten your body line"
                feedback.append(PostureFeedback(
                    message=msg,
                    severity="critical",
                    affected_landmarks=[11, 12, 23, 24, 27, 28],
                ))
            elif body_angle < config.PUSHUP_BODY_LINE_ANGLE_MIN:
                feedback.append(PostureFeedback(
                    message="Tighten your core, keep body straight",
                    severity="warning",
                    affected_landmarks=[23, 24],
                ))

        # --- Elbow Flare ---
        flare_angles = []
        if all(vis.get(i, 0) > 0.5 for i in [13, 11, 23]):
            flare_angles.append(calculate_angle(coords[13], coords[11], coords[23]))
        if all(vis.get(i, 0) > 0.5 for i in [14, 12, 24]):
            flare_angles.append(calculate_angle(coords[14], coords[12], coords[24]))

        if flare_angles:
            flare = sum(flare_angles) / len(flare_angles)
            if flare > config.PUSHUP_ELBOW_FLARE_MAX:
                feedback.append(PostureFeedback(
                    message="Tuck your elbows closer to your body",
                    severity="warning",
                    affected_landmarks=[13, 14],
                ))

        # --- Range of Motion ---
        if state == ExerciseState.REP_DOWN:
            elbow_angles = []
            if all(vis.get(i, 0) > 0.5 for i in [11, 13, 15]):
                elbow_angles.append(
                    calculate_angle(coords[11], coords[13], coords[15])
                )
            if all(vis.get(i, 0) > 0.5 for i in [12, 14, 16]):
                elbow_angles.append(
                    calculate_angle(coords[12], coords[14], coords[16])
                )

            if elbow_angles:
                avg_elbow = sum(elbow_angles) / len(elbow_angles)
                if avg_elbow > config.PUSHUP_ROM_ELBOW_MIN:
                    feedback.append(PostureFeedback(
                        message="Go lower for full range of motion",
                        severity="info",
                        affected_landmarks=[13, 14],
                    ))

        # --- Head Position ---
        head_angles = []
        if all(vis.get(i, 0) > 0.5 for i in [7, 11, 23]):
            head_angles.append(calculate_angle(coords[7], coords[11], coords[23]))
        if all(vis.get(i, 0) > 0.5 for i in [8, 12, 24]):
            head_angles.append(calculate_angle(coords[8], coords[12], coords[24]))

        if head_angles:
            head_angle = sum(head_angles) / len(head_angles)
            if head_angle < config.PUSHUP_HEAD_ANGLE_MIN:
                feedback.append(PostureFeedback(
                    message="Keep your head neutral, look at the floor",
                    severity="warning",
                    affected_landmarks=[7, 8],
                ))

        return feedback


class PlankAnalyzer:
    def analyze(
        self, ld: LandmarkData, state: ExerciseState
    ) -> List[PostureFeedback]:
        feedback = []
        coords = ld.normalized_coords
        vis = ld.visibility

        # --- Hip Position / Body Line ---
        body_angles = []
        if all(vis.get(i, 0) > 0.5 for i in [11, 23, 27]):
            body_angles.append(calculate_angle(coords[11], coords[23], coords[27]))
        if all(vis.get(i, 0) > 0.5 for i in [12, 24, 28]):
            body_angles.append(calculate_angle(coords[12], coords[24], coords[28]))

        if body_angles:
            body_angle = sum(body_angles) / len(body_angles)
            if body_angle < config.PLANK_BODY_LINE_ANGLE_WARN:
                if all(vis.get(i, 0) > 0.5 for i in [11, 23, 27]):
                    dist = point_to_line_distance(
                        coords[23], coords[11], coords[27]
                    )
                    if dist > 0:
                        msg = "Your hips are sagging, push them up"
                    else:
                        msg = "Your hips are too high, lower them"
                else:
                    msg = "Straighten your body line"
                feedback.append(PostureFeedback(
                    message=msg,
                    severity="critical",
                    affected_landmarks=[23, 24],
                ))
            elif body_angle < config.PLANK_BODY_LINE_ANGLE_MIN:
                feedback.append(PostureFeedback(
                    message="Keep your body in a straight line",
                    severity="warning",
                    affected_landmarks=[23, 24],
                ))

        # --- Head Position ---
        head_angles = []
        if all(vis.get(i, 0) > 0.5 for i in [7, 11, 23]):
            head_angles.append(calculate_angle(coords[7], coords[11], coords[23]))
        if all(vis.get(i, 0) > 0.5 for i in [8, 12, 24]):
            head_angles.append(calculate_angle(coords[8], coords[12], coords[24]))

        if head_angles:
            head_angle = sum(head_angles) / len(head_angles)
            if head_angle < config.PLANK_HEAD_ANGLE_MIN:
                feedback.append(PostureFeedback(
                    message="Keep your head in line with your body",
                    severity="warning",
                    affected_landmarks=[7, 8],
                ))

        # --- Arm Placement (elbows under shoulders) ---
        if vis.get(11, 0) > 0.5 and vis.get(13, 0) > 0.5:
            offset = abs(coords[11][0] - coords[13][0])
            if offset > config.PLANK_ARM_OFFSET_THRESHOLD:
                feedback.append(PostureFeedback(
                    message="Position elbows directly under shoulders",
                    severity="info",
                    affected_landmarks=[11, 13, 12, 14],
                ))

        return feedback


class PostureAnalyzer:
    """Routes to the correct per-exercise analyzer."""

    def __init__(self):
        self.squat = SquatAnalyzer()
        self.pushup = PushupAnalyzer()
        self.plank = PlankAnalyzer()

    def analyze(
        self,
        landmark_data: LandmarkData,
        exercise: Exercise,
        state: ExerciseState,
    ) -> List[PostureFeedback]:
        if exercise == Exercise.SQUAT:
            return self.squat.analyze(landmark_data, state)
        elif exercise == Exercise.PUSHUP:
            return self.pushup.analyze(landmark_data, state)
        elif exercise == Exercise.PLANK:
            return self.plank.analyze(landmark_data, state)
        return []
