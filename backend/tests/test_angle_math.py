import pytest
import numpy as np
from app.core.angle_math import (
    calculate_angle,
    angle_to_horizontal,
    angle_to_vertical,
    point_to_line_distance,
    midpoint,
    euclidean_distance
)

def test_calculate_angle_right_angle():
    # Right angle at (0, 0)
    a = (0.0, 1.0)
    b = (0.0, 0.0)
    c = (1.0, 0.0)
    angle = calculate_angle(a, b, c)
    assert pytest.approx(angle, 0.1) == 90.0

def test_calculate_angle_straight_line():
    # 180 degrees line
    a = (-1.0, 0.0)
    b = (0.0, 0.0)
    c = (1.0, 0.0)
    angle = calculate_angle(a, b, c)
    assert pytest.approx(angle, 0.1) == 180.0

def test_calculate_angle_acute_45():
    # 45 degrees
    a = (1.0, 1.0)
    b = (0.0, 0.0)
    c = (1.0, 0.0)
    angle = calculate_angle(a, b, c)
    assert pytest.approx(angle, 0.1) == 45.0

def test_angle_to_horizontal():
    # Horizontal line
    a = (0.0, 0.0)
    b = (5.0, 0.0)
    assert pytest.approx(angle_to_horizontal(a, b), 0.1) == 0.0

    # Vertical line
    c = (0.0, 5.0)
    assert pytest.approx(angle_to_horizontal(a, c), 0.1) == 90.0

    # 45 degree line
    d = (5.0, 5.0)
    assert pytest.approx(angle_to_horizontal(a, d), 0.1) == 45.0

def test_point_to_line_distance():
    line_start = (0.0, 0.0)
    line_end = (10.0, 0.0)
    # Point at (5, 3) is 3 units below horizontal line y=0 in image coords
    pt = (5.0, 3.0)
    dist = point_to_line_distance(pt, line_start, line_end)
    assert pytest.approx(dist, 0.01) == 3.0

def test_midpoint_and_distance():
    a = (0.0, 0.0)
    b = (4.0, 6.0)
    assert midpoint(a, b) == (2.0, 3.0)
    assert pytest.approx(euclidean_distance((0,0), (3,4)), 0.01) == 5.0
