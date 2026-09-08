import streamlit as st
from streamlit_webrtc import webrtc_streamer, WebRtcMode
import av
import threading
import time

from pose_estimator import PoseEstimator
from exercise_classifier import ExerciseClassifier, Exercise, ExerciseState
from posture_analyzer import PostureAnalyzer
from voice_feedback import VoiceFeedbackManager

# ============================================================
# Page Config
# ============================================================
st.set_page_config(
    page_title="Exercise Posture Coach",
    layout="wide",
)

st.title("Real-Time Exercise Posture Coach")
st.markdown("Position yourself in front of the camera and start exercising. "
            "The app will detect your exercise, count reps, and correct your form with voice feedback.")

# ============================================================
# Sidebar Controls
# ============================================================
with st.sidebar:
    st.header("Settings")
    voice_enabled = st.toggle("Voice Feedback", value=True)
    sensitivity = st.select_slider(
        "Detection Sensitivity",
        options=["Low", "Medium", "High"],
        value="Medium",
    )
    if st.button("Reset Rep Counter"):
        if "classifier" in st.session_state:
            st.session_state.classifier.reset()

    st.markdown("---")
    st.subheader("Tips")
    st.markdown("""
    - **Squats**: Position camera from the side
    - **Push-ups**: Position camera from the side
    - **Planks**: Position camera from the side
    - Ensure your full body is visible
    - Good lighting helps detection
    """)

# ============================================================
# Initialize Components (persist across reruns)
# ============================================================
if "pose_estimator" not in st.session_state:
    conf_map = {"Low": 0.5, "Medium": 0.7, "High": 0.85}
    det_conf = conf_map.get(sensitivity, 0.7)
    st.session_state.pose_estimator = PoseEstimator(
        min_detection_conf=det_conf,
        min_tracking_conf=det_conf,
    )
    st.session_state.classifier = ExerciseClassifier()
    st.session_state.posture_analyzer = PostureAnalyzer()
    st.session_state.voice_manager = VoiceFeedbackManager()

# Thread-safe shared state for passing data from callback to main thread
if "shared_state" not in st.session_state:
    st.session_state.shared_state = {
        "exercise": Exercise.NONE,
        "state": ExerciseState.IDLE,
        "rep_count": 0,
        "hold_time": 0.0,
        "feedback": [],
    }
    st.session_state.state_lock = threading.Lock()

# Get references (closures for the callback)
estimator = st.session_state.pose_estimator
classifier = st.session_state.classifier
posture_analyzer = st.session_state.posture_analyzer
voice_manager = st.session_state.voice_manager
shared_state = st.session_state.shared_state
state_lock = st.session_state.state_lock


# ============================================================
# Video Frame Callback
# ============================================================
def video_frame_callback(frame: av.VideoFrame) -> av.VideoFrame:
    img = frame.to_ndarray(format="bgr24")

    # Resize for performance if too large
    h, w = img.shape[:2]
    if w > 640:
        scale = 640 / w
        img = __import__("cv2").resize(img, (640, int(h * scale)))

    landmark_data, annotated = estimator.process_frame(img)

    if landmark_data is not None:
        exercise, state, rep_count, hold_time = classifier.classify(landmark_data)
        feedback_list = posture_analyzer.analyze(landmark_data, exercise, state)

        annotated = estimator.draw_custom_overlay(
            annotated, landmark_data,
            exercise_name=exercise.value,
            rep_count=rep_count,
            feedback_list=feedback_list,
            hold_time=hold_time,
        )

        # Enqueue voice feedback
        if voice_enabled:
            for fb in feedback_list:
                if fb.severity in ("critical", "warning"):
                    voice_manager.enqueue(fb.message, fb.severity)

        # Update shared state
        with state_lock:
            shared_state["exercise"] = exercise
            shared_state["state"] = state
            shared_state["rep_count"] = rep_count
            shared_state["hold_time"] = hold_time
            shared_state["feedback"] = [fb.message for fb in feedback_list]

    return av.VideoFrame.from_ndarray(annotated, format="bgr24")


# ============================================================
# WebRTC Streamer
# ============================================================
ctx = webrtc_streamer(
    key="posture-coach",
    mode=WebRtcMode.SENDRECV,
    video_frame_callback=video_frame_callback,
    media_stream_constraints={"video": True, "audio": False},
    async_processing=True,
    rtc_configuration={"iceServers": [{"urls": ["stun:stun.l.google.com:19302"]}]},
)

# ============================================================
# Dashboard (below video)
# ============================================================
col1, col2, col3 = st.columns(3)

exercise_display = st.empty()
feedback_display = st.empty()
voice_placeholder = st.empty()

if ctx.state.playing:
    while ctx.state.playing:
        with state_lock:
            current = dict(shared_state)

        exercise = current["exercise"]
        ex_name = exercise.value.title() if exercise != Exercise.NONE else "Detecting..."

        with exercise_display.container():
            c1, c2, c3 = st.columns(3)
            with c1:
                st.metric("Exercise", ex_name)
            with c2:
                if exercise == Exercise.PLANK:
                    st.metric("Hold Time", f"{current['hold_time']:.1f}s")
                else:
                    st.metric("Reps", current["rep_count"])
            with c3:
                state_name = current["state"].value.replace("_", " ").title()
                st.metric("State", state_name)

        with feedback_display.container():
            msgs = current.get("feedback", [])
            if msgs:
                for msg in msgs:
                    st.warning(msg)
            else:
                st.success("Good form! Keep it up!")

        # Render voice TTS
        if voice_enabled:
            pending = voice_manager.get_pending_messages()
            if pending:
                tts_html = voice_manager.generate_tts_html(pending)
                voice_placeholder.empty()
                with voice_placeholder:
                    st.components.v1.html(tts_html, height=0)

        time.sleep(0.5)
else:
    st.info("Click START to begin. Make sure to allow camera access in your browser.")
