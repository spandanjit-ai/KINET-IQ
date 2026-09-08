import pytest
from app.cv.landmarks import PoseLandmark
from app.engine.base import RepetitionPhase
from app.engine.squat_analyzer import SquatAnalyzer


def create_pose_frame(knee_angle_type="standing", back_lean=False, knee_valgus=False):
    """
    Generate realistic 2D normalized pose landmarks for squat testing.
    """
    coords = {}
    vis = {i: 0.95 for i in range(33)}

    if back_lean:
        # Severe forward torso lean (shoulder bent far forward horizontally)
        coords[PoseLandmark.LEFT_SHOULDER] = (0.2, 0.45)
        coords[PoseLandmark.RIGHT_SHOULDER] = (0.22, 0.45)
    else:
        # Upright torso aligned with hips
        hx = 0.44 if knee_angle_type in ["descending", "bottom"] else 0.5
        coords[PoseLandmark.LEFT_SHOULDER] = (hx, 0.2)
        coords[PoseLandmark.RIGHT_SHOULDER] = (hx + 0.02, 0.2)

    if knee_angle_type == "standing":
        # 180° straight standing
        coords[PoseLandmark.LEFT_HIP] = (0.5, 0.5)
        coords[PoseLandmark.RIGHT_HIP] = (0.52, 0.5)
        coords[PoseLandmark.LEFT_KNEE] = (0.5, 0.7)
        coords[PoseLandmark.RIGHT_KNEE] = (0.52, 0.7)
        coords[PoseLandmark.LEFT_ANKLE] = (0.5, 0.9)
        coords[PoseLandmark.RIGHT_ANKLE] = (0.52, 0.9)

    elif knee_angle_type == "descending":
        # ~125° knee flexion
        coords[PoseLandmark.LEFT_HIP] = (0.44, 0.60)
        coords[PoseLandmark.RIGHT_HIP] = (0.46, 0.60)
        coords[PoseLandmark.LEFT_KNEE] = (0.54, 0.70)
        coords[PoseLandmark.RIGHT_KNEE] = (0.56, 0.70)
        coords[PoseLandmark.LEFT_ANKLE] = (0.50, 0.90)
        coords[PoseLandmark.RIGHT_ANKLE] = (0.52, 0.90)

    elif knee_angle_type == "bottom":
        # Deep squat (~85° knee angle)
        coords[PoseLandmark.LEFT_HIP] = (0.42, 0.70)
        coords[PoseLandmark.RIGHT_HIP] = (0.44, 0.70)
        coords[PoseLandmark.LEFT_KNEE] = (0.56, 0.70)
        coords[PoseLandmark.RIGHT_KNEE] = (0.58, 0.70)
        coords[PoseLandmark.LEFT_ANKLE] = (0.50, 0.90)
        coords[PoseLandmark.RIGHT_ANKLE] = (0.52, 0.90)

    return coords, vis


def test_squat_repetition_cycle():
    analyzer = SquatAnalyzer()

    # 1. Start standing
    c, v = create_pose_frame("standing")
    res1 = analyzer.process_frame(c, v)
    assert res1.phase == RepetitionPhase.IDLE
    assert res1.rep_count == 0

    # 2. Begin descending (125°)
    c, v = create_pose_frame("descending")
    res2 = analyzer.process_frame(c, v)
    assert res2.phase == RepetitionPhase.DESCENDING
    assert res2.rep_count == 0

    # 3. Reach bottom depth (below 100°)
    c, v = create_pose_frame("bottom")
    res3 = analyzer.process_frame(c, v)
    assert res3.phase == RepetitionPhase.BOTTOM
    assert analyzer.depth_achieved_in_current_rep is True

    # 4. Stand back up (180° lockout)
    c, v = create_pose_frame("standing")
    res4 = analyzer.process_frame(c, v)
    assert res4.rep_count == 1
    assert res4.is_rep_completed is True
    assert res4.last_completed_rep is not None
    assert res4.last_completed_rep.is_valid is True
    assert res4.last_completed_rep.form_score >= 85.0


def test_squat_back_lean_detection():
    analyzer = SquatAnalyzer()
    # Create pose with severe back forward lean
    c, v = create_pose_frame("descending", back_lean=True)
    res = analyzer.process_frame(c, v)
    
    # Should detect warning or critical back lean
    has_back_warning = any("back" in f.message.lower() or "chest" in f.message.lower() for f in res.feedback_list)
    assert has_back_warning is True
