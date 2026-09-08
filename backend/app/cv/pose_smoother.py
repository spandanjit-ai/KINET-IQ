from typing import Dict, Tuple, Optional
import numpy as np

class PoseSmoother:
    """
    Exponential Moving Average (EMA) smoothing for normalized pose coordinates.
    Formula: S_t = alpha * X_t + (1 - alpha) * S_{t-1}
    """
    def __init__(self, alpha: float = 0.45):
        self.alpha = float(np.clip(alpha, 0.05, 1.0))
        self.smoothed_coords: Dict[int, Tuple[float, float]] = {}

    def update(
        self, coords: Dict[int, Tuple[float, float]], visibilities: Optional[Dict[int, float]] = None
    ) -> Dict[int, Tuple[float, float]]:
        """
        Apply smoothing across all detected landmarks.
        If a landmark has low visibility, retain previous position with slight decay.
        """
        result: Dict[int, Tuple[float, float]] = {}

        for idx, current_pt in coords.items():
            vis = visibilities.get(idx, 1.0) if visibilities else 1.0
            
            if idx not in self.smoothed_coords or vis < 0.35:
                # First detection or unreliable visibility
                self.smoothed_coords[idx] = current_pt
                result[idx] = current_pt
            else:
                prev_pt = self.smoothed_coords[idx]
                # Adaptive alpha based on distance: larger motions adapt faster
                dist = np.hypot(current_pt[0] - prev_pt[0], current_pt[1] - prev_pt[1])
                adaptive_alpha = min(1.0, self.alpha + dist * 1.5)

                sx = adaptive_alpha * current_pt[0] + (1.0 - adaptive_alpha) * prev_pt[0]
                sy = adaptive_alpha * current_pt[1] + (1.0 - adaptive_alpha) * prev_pt[1]
                
                self.smoothed_coords[idx] = (sx, sy)
                result[idx] = (sx, sy)

        return result

    def reset(self):
        """Reset internal history cache."""
        self.smoothed_coords.clear()
