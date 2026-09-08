import os
from pydantic import BaseModel

class Settings:
    # App Settings
    PROJECT_NAME: str = "KINETIQ AI Fitness Coach"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./kinetiq.db")
    
    # Pose Estimation Defaults
    MIN_DETECTION_CONFIDENCE: float = 0.65
    MIN_TRACKING_CONFIDENCE: float = 0.65
    MODEL_COMPLEXITY: int = 1  # 0=lite, 1=full, 2=heavy
    EMA_ALPHA: float = 0.45    # Landmark smoothing factor (0.0 = static, 1.0 = raw)

    # Orientation & Classification Thresholds
    UPRIGHT_ANGLE_MIN: float = 52.0      # Torso > 52° relative to horizontal = upright
    HORIZONTAL_ANGLE_MAX: float = 38.0   # Torso < 38° = horizontal (pushup/plank)
    EXERCISE_LOCK_FRAMES: int = 25       # Avoid rapid jitter between exercises

    # SQUAT Thresholds
    SQUAT_KNEE_FLEXED_MAX: float = 100.0   # Knees bent below 100° = bottom depth reached
    SQUAT_KNEE_EXTENDED_MIN: float = 160.0 # Knees straight above 160° = rep completed
    SQUAT_BACK_ANGLE_MIN: float = 150.0    # Back warning threshold (mild lean)
    SQUAT_BACK_ANGLE_CRIT: float = 135.0   # Severe forward lean threshold
    SQUAT_KNEE_VALGUS_THRESHOLD: float = 0.035 # Inward knee cave threshold
    
    # PUSH-UP Thresholds
    PUSHUP_ELBOW_FLEXED_MAX: float = 95.0    # Elbow bent < 95° = bottom position
    PUSHUP_ELBOW_EXTENDED_MIN: float = 155.0 # Elbow straight > 155° = top lockout
    PUSHUP_BODY_LINE_ANGLE_MIN: float = 158.0 # Torso-leg alignment (anti-sag/pike)
    PUSHUP_ELBOW_FLARE_MAX: float = 70.0     # Excessive flare angle relative to torso

    # LUNGE Thresholds
    LUNGE_FRONT_KNEE_FLEXED_MAX: float = 105.0 # Front knee bent at ~90-105°
    LUNGE_KNEE_EXTENDED_MIN: float = 155.0     # Standing lockout
    LUNGE_BACK_KNEE_FLEXED_MAX: float = 115.0  # Back knee bent toward floor
    LUNGE_TORSO_ANGLE_MIN: float = 75.0        # Upright torso relative to horizontal

    # BICEP CURL Thresholds
    CURL_ELBOW_FLEXED_MAX: float = 50.0      # Full contraction at top
    CURL_ELBOW_EXTENDED_MIN: float = 150.0   # Full extension at bottom
    CURL_UPPER_ARM_SWAY_MAX: float = 25.0    # Elbow stay pinned near torso

    # Voice & Audio Feedback
    VOICE_COOLDOWN_SECONDS: float = 4.5
    VOICE_MAX_QUEUE_SIZE: int = 3
    VOICE_PRIORITY: dict = {
        "critical": 0,
        "warning": 1,
        "info": 2,
    }

    # Visual Overlay Colors (BGR for OpenCV / Hex for Web)
    COLOR_PERFECT_BGR = (0, 230, 115)     # Vibrant Green
    COLOR_WARNING_BGR = (0, 170, 255)     # Vivid Orange
    COLOR_ERROR_BGR = (50, 50, 255)       # Bright Red
    COLOR_NEUTRAL_BGR = (220, 220, 220)   # Light Gray

settings = Settings()
