from typing import Tuple, Sequence, Union
import numpy as np

Point2D = Tuple[float, float]
Point3D = Tuple[float, float, float]
Point = Union[Point2D, Point3D, Sequence[float], np.ndarray]


def calculate_angle(a: Point, b: Point, c: Point) -> float:
    """
    Calculate planar angle in degrees [0, 180] at vertex `b` 
    formed by lines segment `b->a` and `b->c`.
    
    Args:
        a: Start landmark (e.g., hip or shoulder)
        b: Joint vertex landmark (e.g., knee or elbow)
        c: End landmark (e.g., ankle or wrist)
    
    Returns:
        Angle in degrees between 0.0 and 180.0
    """
    va = np.array(a[:2], dtype=np.float64) - np.array(b[:2], dtype=np.float64)
    vc = np.array(c[:2], dtype=np.float64) - np.array(b[:2], dtype=np.float64)

    norm_va = np.linalg.norm(va)
    norm_vc = np.linalg.norm(vc)

    if norm_va < 1e-7 or norm_vc < 1e-7:
        return 180.0

    cosine = np.dot(va, vc) / (norm_va * norm_vc)
    cosine = np.clip(cosine, -1.0, 1.0)
    angle_deg = np.degrees(np.arccos(cosine))
    return float(angle_deg)


def calculate_angle_3d(a: Point, b: Point, c: Point) -> float:
    """
    Calculate 3D space angle at joint vertex `b`.
    """
    va = np.array(a[:3], dtype=np.float64) - np.array(b[:3], dtype=np.float64)
    vc = np.array(c[:3], dtype=np.float64) - np.array(b[:3], dtype=np.float64)

    norm_va = np.linalg.norm(va)
    norm_vc = np.linalg.norm(vc)

    if norm_va < 1e-7 or norm_vc < 1e-7:
        return 180.0

    cosine = np.dot(va, vc) / (norm_va * norm_vc)
    cosine = np.clip(cosine, -1.0, 1.0)
    return float(np.degrees(np.arccos(cosine)))


def angle_to_horizontal(a: Point, b: Point) -> float:
    """
    Calculate the angle in degrees [0, 90] of line segment `a->b` relative to the horizontal axis.
    0° = perfectly horizontal, 90° = perfectly vertical.
    """
    dx = float(b[0] - a[0])
    dy = float(b[1] - a[1])
    angle = np.degrees(np.arctan2(abs(dy), abs(dx) + 1e-8))
    return float(np.clip(angle, 0.0, 90.0))


def angle_to_vertical(a: Point, b: Point) -> float:
    """
    Calculate the angle in degrees [0, 90] of line segment `a->b` relative to the vertical axis.
    0° = vertical upright, 90° = horizontal.
    """
    return float(90.0 - angle_to_horizontal(a, b))


def point_to_line_distance(point: Point, line_start: Point, line_end: Point) -> float:
    """
    Perpendicular 2D distance from a point to a line segment.
    """
    x0, y0 = float(point[0]), float(point[1])
    x1, y1 = float(line_start[0]), float(line_start[1])
    x2, y2 = float(line_end[0]), float(line_end[1])

    numerator = abs((y2 - y1) * x0 - (x2 - x1) * y0 + x2 * y1 - y2 * x1)
    denominator = np.sqrt((y2 - y1) ** 2 + (x2 - x1) ** 2) + 1e-8
    return float(numerator / denominator)


def euclidean_distance(a: Point, b: Point) -> float:
    """
    Compute Euclidean distance between two points.
    """
    arr_a = np.array(a[:2], dtype=np.float64)
    arr_b = np.array(b[:2], dtype=np.float64)
    return float(np.linalg.norm(arr_a - arr_b))


def midpoint(a: Point, b: Point) -> Tuple[float, float]:
    """
    Compute coordinate midpoint between two points.
    """
    return (float((a[0] + b[0]) / 2.0), float((a[1] + b[1]) / 2.0))
