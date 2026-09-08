# ============================================================
# Pose Estimation
# ============================================================
MIN_DETECTION_CONFIDENCE = 0.7
MIN_TRACKING_CONFIDENCE = 0.7
MODEL_COMPLEXITY = 1  # 0=lite, 1=full, 2=heavy

# ============================================================
# Exercise Classification Thresholds
# ============================================================
UPRIGHT_ANGLE_MIN = 55        # above this = person is upright
HORIZONTAL_ANGLE_MAX = 35     # below this = person is horizontal

# Squat: knee angle thresholds
SQUAT_KNEE_FLEXED_MAX = 110
SQUAT_KNEE_EXTENDED_MIN = 160

# Push-up: elbow angle thresholds
PUSHUP_ELBOW_FLEXED_MAX = 110
PUSHUP_ELBOW_EXTENDED_MIN = 155

# Plank: static hold detection
PLANK_VARIANCE_THRESHOLD = 0.005
PLANK_MIN_HOLD_FRAMES = 15

# Exercise lock to prevent rapid switching
EXERCISE_LOCK_FRAMES = 30

# ============================================================
# Posture Correction — SQUAT
# ============================================================
SQUAT_BACK_ANGLE_MIN = 160
SQUAT_BACK_ANGLE_WARN = 145
SQUAT_KNEE_VALGUS_THRESHOLD = 0.03
SQUAT_KNEE_TOE_THRESHOLD = 0.05

# ============================================================
# Posture Correction — PUSH-UP
# ============================================================
PUSHUP_BODY_LINE_ANGLE_MIN = 160
PUSHUP_BODY_LINE_ANGLE_WARN = 150
PUSHUP_ELBOW_FLARE_MAX = 75
PUSHUP_ELBOW_FLARE_IDEAL = 45
PUSHUP_ROM_ELBOW_MIN = 90
PUSHUP_HEAD_ANGLE_MIN = 150

# ============================================================
# Posture Correction — PLANK
# ============================================================
PLANK_BODY_LINE_ANGLE_MIN = 160
PLANK_BODY_LINE_ANGLE_WARN = 150
PLANK_HEAD_ANGLE_MIN = 150
PLANK_ARM_OFFSET_THRESHOLD = 0.05

# ============================================================
# Voice Feedback
# ============================================================
VOICE_COOLDOWN_SECONDS = 5.0
VOICE_MAX_QUEUE_SIZE = 3
VOICE_PRIORITY = {
    "critical": 0,
    "warning": 1,
    "info": 2,
}

# ============================================================
# Visual Overlay
# ============================================================
COLOR_GOOD = (0, 255, 0)          # green
COLOR_WARNING = (0, 165, 255)     # orange
COLOR_ERROR = (0, 0, 255)         # red
COLOR_TEXT = (255, 255, 255)      # white
COLOR_BG = (0, 0, 0)             # black
LANDMARK_RADIUS = 5
CONNECTION_THICKNESS = 2
FONT_SCALE = 0.6

# ============================================================
# Landmark Smoothing
# ============================================================
EMA_ALPHA = 0.4  # smoothing factor (0=full smooth, 1=no smooth)
