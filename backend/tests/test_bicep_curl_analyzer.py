import pytest
from app.cv.landmarks import PoseLandmark
from app.engine.base import RepetitionPhase
from app.engine.bicep_curl_analyzer import BicepCurlAnalyzer


def create_curl_frame(phase_type="extended", arm_sway=False):
    coords = {}
    vis = {i: 0.95 for i in range(33)}

    # Shoulder and Hip
    coords[PoseLandmark.LEFT_SHOULDER] = (0.5, 0.3)
    coords[PoseLandmark.RIGHT_SHOULDER] = (0.52, 0.3)
    coords[PoseLandmark.LEFT_HIP] = (0.5, 0.6)
    coords[PoseLandmark.RIGHT_HIP] = (0.52, 0.6)

    # Elbow pinned at side (0.5, 0.45) or swaying forward (0.35, 0.45)
    el_x = 0.35 if arm_sway else 0.5
    coords[PoseLandmark.LEFT_ELBOW] = (el_x, 0.45)
    coords[PoseLandmark.RIGHT_ELBOW] = (el_x + 0.02, 0.45)

    if phase_type == "extended":
        # Straight arms down (~180°)
        coords[PoseLandmark.LEFT_WRIST] = (0.5, 0.62)
        coords[PoseLandmark.RIGHT_WRIST] = (0.52, 0.62)
    elif phase_type == "flexing":
        # ~110° flexion
        coords[PoseLandmark.LEFT_WRIST] = (0.45, 0.48)
        coords[PoseLandmark.RIGHT_WRIST] = (0.47, 0.48)
    elif phase_type == "contracted":
        # ~45° top peak contraction
        coords[PoseLandmark.LEFT_WRIST] = (0.5, 0.32)
        coords[PoseLandmark.RIGHT_WRIST] = (0.52, 0.32)

    return coords, vis


def test_bicep_curl_repetition_cycle():
    analyzer = BicepCurlAnalyzer()

    # 1. Extended arms
    c, v = create_curl_frame("extended")
    res1 = analyzer.process_frame(c, v)
    assert res1.phase == RepetitionPhase.IDLE

    # 2. Flexing upwards
    c, v = create_curl_frame("flexing")
    res2 = analyzer.process_frame(c, v)
    assert res2.phase == RepetitionPhase.DESCENDING

    # 3. Peak contraction
    c, v = create_curl_frame("contracted")
    res3 = analyzer.process_frame(c, v)
    assert res3.phase == RepetitionPhase.BOTTOM
    assert analyzer.depth_achieved_in_current_rep is True

    # 4. Extended back down
    c, v = create_curl_frame("extended")
    res4 = analyzer.process_frame(c, v)
    assert res4.rep_count == 1
    assert res4.is_rep_completed is True
    assert res4.last_completed_rep.form_score >= 85.0
