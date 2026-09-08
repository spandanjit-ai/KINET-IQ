import pytest
from app.cv.landmarks import PoseLandmark
from app.engine.base import RepetitionPhase
from app.engine.pushup_analyzer import PushupAnalyzer


def create_pushup_frame(phase_type="top", hip_sag=False):
    coords = {}
    vis = {i: 0.95 for i in range(33)}

    # Shoulder and Ankle form standard horizontal plank baseline
    coords[PoseLandmark.LEFT_SHOULDER] = (0.3, 0.5)
    coords[PoseLandmark.RIGHT_SHOULDER] = (0.3, 0.52)
    coords[PoseLandmark.LEFT_ANKLE] = (0.8, 0.5)
    coords[PoseLandmark.RIGHT_ANKLE] = (0.8, 0.52)

    # Hip position: in line (0.55, 0.5) or sagging (0.55, 0.65)
    hip_y = 0.65 if hip_sag else 0.5
    coords[PoseLandmark.LEFT_HIP] = (0.55, hip_y)
    coords[PoseLandmark.RIGHT_HIP] = (0.55, hip_y + 0.02)

    if phase_type == "top":
        # Straight arms (elbow 180°)
        coords[PoseLandmark.LEFT_ELBOW] = (0.3, 0.65)
        coords[PoseLandmark.RIGHT_ELBOW] = (0.3, 0.67)
        coords[PoseLandmark.LEFT_WRIST] = (0.3, 0.8)
        coords[PoseLandmark.RIGHT_WRIST] = (0.3, 0.82)
    elif phase_type == "descending":
        # ~125° elbow
        coords[PoseLandmark.LEFT_ELBOW] = (0.24, 0.6)
        coords[PoseLandmark.RIGHT_ELBOW] = (0.24, 0.62)
        coords[PoseLandmark.LEFT_WRIST] = (0.3, 0.7)
        coords[PoseLandmark.RIGHT_WRIST] = (0.3, 0.72)
    elif phase_type == "bottom":
        # ~85° elbow depth
        coords[PoseLandmark.LEFT_ELBOW] = (0.2, 0.5)
        coords[PoseLandmark.RIGHT_ELBOW] = (0.2, 0.52)
        coords[PoseLandmark.LEFT_WRIST] = (0.3, 0.6)
        coords[PoseLandmark.RIGHT_WRIST] = (0.3, 0.62)

    return coords, vis


def test_pushup_repetition_cycle():
    analyzer = PushupAnalyzer()

    # 1. Top position
    c, v = create_pushup_frame("top")
    res1 = analyzer.process_frame(c, v)
    assert res1.phase == RepetitionPhase.IDLE

    # 2. Descending
    c, v = create_pushup_frame("descending")
    res2 = analyzer.process_frame(c, v)
    assert res2.phase == RepetitionPhase.DESCENDING

    # 3. Bottom depth
    c, v = create_pushup_frame("bottom")
    res3 = analyzer.process_frame(c, v)
    assert res3.phase == RepetitionPhase.BOTTOM
    assert analyzer.depth_achieved_in_current_rep is True

    # 4. Lockout
    c, v = create_pushup_frame("top")
    res4 = analyzer.process_frame(c, v)
    assert res4.rep_count == 1
    assert res4.is_rep_completed is True
    assert res4.last_completed_rep.form_score >= 80.0


def test_pushup_hip_sag_detection():
    analyzer = PushupAnalyzer()
    c, v = create_pushup_frame("descending", hip_sag=True)
    res = analyzer.process_frame(c, v)
    has_sag_warning = any("sag" in f.message.lower() or "core" in f.message.lower() for f in res.feedback_list)
    assert has_sag_warning is True
