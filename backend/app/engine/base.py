from abc import ABC, abstractmethod
from enum import Enum
from dataclasses import dataclass, field
from typing import Dict, Tuple, List, Optional
import time

class ExerciseType(str, Enum):
    NONE = "none"
    SQUAT = "squat"
    PUSHUP = "pushup"
    LUNGE = "lunge"
    BICEP_CURL = "bicep_curl"
    PLANK = "plank"

class RepetitionPhase(str, Enum):
    IDLE = "idle"
    DESCENDING = "descending" # Inward flexion / loading phase
    BOTTOM = "bottom"         # Peak inflection / inflection hold
    ASCENDING = "ascending"   # Extension / drive phase
    COMPLETED = "completed"   # Top lockout completion

class FeedbackSeverity(str, Enum):
    PERFECT = "perfect"
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"

@dataclass
class PostureFeedback:
    message: str
    severity: FeedbackSeverity = FeedbackSeverity.INFO
    affected_landmarks: List[int] = field(default_factory=list)
    penalty_points: float = 0.0  # Points deducted from 100% form score
    timestamp: float = field(default_factory=time.time)

@dataclass
class RepetitionSummary:
    rep_number: int
    exercise: ExerciseType
    is_valid: bool
    form_score: float # 0 to 100%
    duration_seconds: float
    peak_flexion_angle: float
    faults_detected: List[str] = field(default_factory=list)
    timestamp: float = field(default_factory=time.time)

@dataclass
class FrameAnalysisResult:
    exercise: ExerciseType
    phase: RepetitionPhase
    rep_count: int
    current_form_score: float # Real-time instantaneous score (0–100)
    current_angle: float
    feedback_list: List[PostureFeedback] = field(default_factory=list)
    is_rep_completed: bool = False
    last_completed_rep: Optional[RepetitionSummary] = None

class BaseExerciseAnalyzer(ABC):
    """
    Abstract base class for all kinematic exercise analyzers in KINETIQ.
    """
    def __init__(self, exercise_type: ExerciseType):
        self.exercise_type = exercise_type
        self.rep_count = 0
        self.current_phase = RepetitionPhase.IDLE
        self.rep_start_time: float = 0.0
        self.min_angle_reached: float = 180.0
        self.current_rep_faults: List[PostureFeedback] = []
        self.completed_reps_history: List[RepetitionSummary] = []

    @abstractmethod
    def process_frame(
        self,
        coords: Dict[int, Tuple[float, float]],
        visibilities: Dict[int, float],
        timestamp_ms: Optional[int] = None,
    ) -> FrameAnalysisResult:
        """Analyze landmark positions and compute repetition phase, feedback, and score."""
        pass

    @abstractmethod
    def reset(self) -> None:
        """Reset rep counts and internal state tracking."""
        self.rep_count = 0
        self.current_phase = RepetitionPhase.IDLE
        self.min_angle_reached = 180.0
        self.current_rep_faults.clear()
        self.completed_reps_history.clear()
