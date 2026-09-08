import numpy as np
from typing import Tuple

Point = Tuple[float, float]


def calculate_angle(a: Point, b: Point, c: Point) -> float:
    """Calculate angle at point b formed by segments a-b and b-c.
    Returns angle in degrees [0, 180]."""
    a = np.array(a)
    b = np.array(b)
    c = np.array(c)

    ba = a - b
    bc = c - b

    cosine = np.dot(ba, bc) / (np.linalg.norm(ba) * np.linalg.norm(bc) + 1e-8)
    cosine = np.clip(cosine, -1.0, 1.0)
    angle = np.degrees(np.arccos(cosine))
    return float(angle)


def angle_to_horizontal(a: Point, b: Point) -> float:
    """Angle of line a->b relative to horizontal axis.
    Returns [0, 90]. 0=horizontal, 90=vertical."""
    dx = b[0] - a[0]
    dy = b[1] - a[1]
    angle = abs(np.degrees(np.arctan2(abs(dy), abs(dx) + 1e-8)))
    return float(angle)


def point_to_line_distance(point: Point, line_start: Point, line_end: Point) -> float:
    """Signed perpendicular distance from point to line.
    Positive = point is below the line (in image coords where y increases downward)."""
    x0, y0 = point
    x1, y1 = line_start
    x2, y2 = line_end

    num = (y2 - y1) * x0 - (x2 - x1) * y0 + x2 * y1 - y2 * x1
    den = np.sqrt((y2 - y1) ** 2 + (x2 - x1) ** 2) + 1e-8
    return float(num / den)


def midpoint(a: Point, b: Point) -> Point:
    """Average of two points."""
    return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
