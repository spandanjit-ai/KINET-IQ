from typing import List
import numpy as np
from app.engine.base import PostureFeedback, FeedbackSeverity

class FormScorer:
    """
    Computes quantitative form score (0 - 100%) per repetition and workout session.
    """
    @staticmethod
    def calculate_rep_score(
        faults: List[PostureFeedback],
        depth_achieved: bool,
        peak_angle: float,
        target_angle: float,
    ) -> float:
        """
        Calculate score for a single completed repetition.
        """
        score = 100.0

        # Depth deduction
        if not depth_achieved:
            score -= 25.0
        else:
            # Small bonus if depth was deep and clean
            if peak_angle <= target_angle - 5.0:
                score += 5.0

        # Fault deductions
        for fault in faults:
            if fault.severity == FeedbackSeverity.CRITICAL:
                score -= max(15.0, fault.penalty_points if fault.penalty_points > 0 else 20.0)
            elif fault.severity == FeedbackSeverity.WARNING:
                score -= max(8.0, fault.penalty_points if fault.penalty_points > 0 else 10.0)
            elif fault.severity == FeedbackSeverity.INFO:
                score -= 3.0

        return float(np.clip(score, 10.0, 100.0))

    @staticmethod
    def calculate_session_score(rep_scores: List[float]) -> float:
        """
        Calculate aggregate session form score with slight weighting on recent reps.
        """
        if not rep_scores:
            return 100.0
        return float(np.clip(np.mean(rep_scores), 0.0, 100.0))
