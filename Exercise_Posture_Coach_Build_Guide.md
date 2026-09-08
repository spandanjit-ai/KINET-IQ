# Building a Real-Time Exercise Posture Coach — Complete Development Guide

This is the full plan for building the app in your `KINETIQ` / Exercise Posture Coach project: a browser-based tool that watches you through your webcam, figures out whether you're doing a squat, push-up, or plank, counts your reps, and speaks corrections out loud when your form breaks down.

Your project already implements this end-to-end (app.py, pose_estimator.py, exercise_classifier.py, posture_analyzer.py, voice_feedback.py, angle_utils.py, config.py). This guide explains **how to build it from zero**, piece by piece, in the same order the pipeline actually runs, and shows where the four reference repos you linked fit in and what you can borrow from each.

---

## 1. What You're Actually Building — Architecture First

Before touching code, understand the pipeline. Every webcam frame flows through five stages:

```
Webcam Frame (browser, via WebRTC)
   ↓
1. Pose Estimation      → MediaPipe finds 33 body landmarks (x, y, visibility)
   ↓
2. Exercise Classifier  → joint angles + body orientation → "this is a squat, rep 4, going down"
   ↓
3. Posture Analyzer     → rule checks per exercise → "your back is rounding"
   ↓
4. Visual Overlay       → color-coded skeleton + on-screen text drawn with OpenCV
   ↓
5. Voice Feedback Queue → throttled text-to-speech spoken in the browser
```

Two things make this architecture non-trivial and worth planning for up front:

- **The camera runs in the browser, the AI runs in Python.** `streamlit-webrtc` bridges these — it captures frames in JavaScript/WebRTC and hands them to a Python callback function running in a background thread.
- **That callback runs in a different thread than your Streamlit UI code.** Any data you want to display (rep count, feedback text) has to cross a thread boundary safely — hence the `threading.Lock()` and shared-state dictionary pattern in `app.py`.

---

## 2. Software & Tools You Need

### Hardware
- A webcam (built-in laptop cam is fine)
- A machine that can do ~30fps CPU inference (any laptop from the last 6 years works; MediaPipe is CPU-friendly, no GPU required)

### Core software
| Tool | Purpose | Notes |
|---|---|---|
| **Python 3.10+** | Runs everything | 3.10–3.11 has the smoothest MediaPipe wheel support |
| **pip + venv** | Dependency isolation | Always work inside a virtual environment |
| **Git** | Version control | To clone/manage the repo |
| **A code editor** | VS Code recommended | Python + Pylance extension helps a lot with the typed dataclasses used here |
| **A modern browser** | Chrome or Edge | Needed for both `getUserMedia` (webcam access) and the **Web Speech API** (`speechSynthesis`) that powers voice feedback — Firefox's TTS support is patchier |

### Python packages (from your `requirements.txt`)
```
streamlit>=1.28.0          # Web UI framework
streamlit-webrtc>=0.47.0   # Browser webcam <-> Python bridge over WebRTC
mediapipe>=0.10.9          # Pose landmark detection (33-point skeleton)
opencv-python-headless>=4.8.0  # Frame resizing, drawing overlays
numpy>=1.24.0               # Angle math
av>=10.0.0                  # PyAV — video frame container used by streamlit-webrtc
```

### Things that trip people up during setup
- `av` (PyAV) sometimes needs system `ffmpeg` libraries on Linux (`sudo apt install ffmpeg libavformat-dev`) before `pip install av` succeeds.
- `streamlit-webrtc` needs a STUN server to establish the peer connection (already configured in your `app.py` via Google's public STUN: `stun:stun.l.google.com:19302`). This works for local dev and most home networks. If you deploy behind a strict corporate firewall or want it to work everywhere, you'll eventually need a **TURN server** (e.g., self-hosted `coturn`, or a paid TURN provider like Twilio/Metered) — STUN alone fails on symmetric NATs.
- MediaPipe's Tasks API (which your `pose_estimator.py` uses) auto-downloads the `.task` model file on first run — make sure the machine has outbound internet access the first time it starts.

---

## 3. What the Reference Repos Do Differently (and What to Borrow)

You linked four related projects. Here's how they compare to your architecture and what's worth stealing from each:

| Repo | Stack | Approach | What to borrow |
|---|---|---|---|
| **Fitt** (sudhanvarajesh) | React + Tailwind frontend, Flask backend, MediaPipe/OpenCV | Full-stack split: a separate JS frontend calls a Python Flask API for inference, deployed as two services (Vercel + Flask) | If you ever outgrow Streamlit (e.g., need custom UI/animations/multi-page routing), this is the pattern: keep the CV pipeline as a Flask/FastAPI backend and build a proper SPA frontend on top instead of Streamlit's component model |
| **AI-Gym-Trainer** (shrishashegde) | MediaPipe *and* YOLOv7 pose, plus Google's **RepNet** and a video-alignment algorithm (LAMV) | Not real-time — it processes pre-recorded video files, counts "true" reps with RepNet (a class-agnostic repetition-counting network), and scores similarity against an expert's reference video | Two advanced ideas worth stealing later: (1) comparing a user's video against an expert's for a similarity score instead of just angle thresholds, (2) using RepNet-style periodicity detection to count reps that don't fit clean angle thresholds (e.g., pull-ups, jumping jacks) |
| **AI-Pushup-Trainer** / **exercise_counter**-style repos | Plain OpenCV + MediaPipe script, single or few exercises, angle thresholds, often just a `cv2.imshow` window (no web UI) | This is the *minimal viable version* of what `exercise_classifier.py` + `posture_analyzer.py` already do, just without the multi-exercise state machine, EMA smoothing, or web deployment | These are good references for isolating one exercise's logic while debugging thresholds — start there when tuning a brand-new exercise before wiring it into the full classifier |

**Bottom line:** your existing project is actually the most advanced of the bunch for *real-time, in-browser, multi-exercise* use — it combines the rule-based angle approach every repo above uses, but adds smoothing, an exercise-lock state machine to prevent flicker between exercises, and a genuine web UI with voice feedback. The main upgrade path available from these repos is Fitt's full-stack split (if you need a richer frontend) and AI-Gym-Trainer's RepNet/similarity-scoring ideas (if you want smarter rep counting beyond angle thresholds).

---

## 4. Step-by-Step Build Plan

Build in this order — each layer depends on the one below it, and you can test each in isolation before wiring it together.

### Step 1 — Project scaffolding
```bash
mkdir exercise-posture-coach && cd exercise-posture-coach
python3 -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
git init
```
Create `requirements.txt` with the packages listed above, then `pip install -r requirements.txt`.

### Step 2 — `angle_utils.py`: the geometry layer
This is the pure-math foundation everything else calls. It needs zero dependencies on MediaPipe or Streamlit — just numpy.

Functions to implement:
- `calculate_angle(a, b, c)` — the angle at vertex `b` formed by points `a` and `c`, using the dot-product/arccos formula. This is the single most-used function in the whole app (knee angle, elbow angle, back angle, body-line angle all call this).
- `angle_to_horizontal(a, b)` — used to decide *orientation* (is the person standing upright for squats, or horizontal for push-ups/planks?).
- `point_to_line_distance(point, line_start, line_end)` — signed distance, used to tell whether hips are sagging *below* or piking *above* the shoulder-ankle line in push-ups/planks.
- `midpoint(a, b)` — trivial averaging helper for combining left/right landmarks.

Build and unit-test this file completely before moving on — every downstream bug is easier to catch here than after MediaPipe is in the loop.

### Step 3 — `config.py`: centralize every magic number
Don't hardcode thresholds inline in your logic. Put every angle threshold, confidence value, color, and timing constant in one file:
- Detection/tracking confidence for MediaPipe
- Orientation thresholds (`UPRIGHT_ANGLE_MIN`, `HORIZONTAL_ANGLE_MAX`) that decide squat vs. push-up/plank
- Per-exercise flexed/extended angle thresholds for rep counting
- Posture-correction thresholds (back angle, knee valgus, body-line sag, elbow flare, etc.)
- Voice cooldown/queue size, EMA smoothing alpha, overlay colors

This file will be the one you tune the most once you start testing with a real body in front of the camera — expect trial and error here.

### Step 4 — `pose_estimator.py`: wrap MediaPipe
This is the only file that talks to MediaPipe directly. Responsibilities:
1. **Auto-download the model** (`pose_landmarker_full.task`) on first run if it isn't already on disk.
2. **Initialize `PoseLandmarker`** in `VIDEO` running mode (not `IMAGE` mode — video mode expects monotonically increasing timestamps per frame, which matters for tracking smoothness across frames).
3. **`process_frame(bgr_frame)`**: convert BGR→RGB, wrap in `mp.Image`, call `detect_for_video`, and if a pose was found, extract:
   - `pixel_coords` (for drawing)
   - `normalized_coords` (0–1 range, for angle math — resolution-independent)
   - `visibility` (per-landmark confidence, used everywhere to gate whether a joint is trustworthy enough to use)
4. **EMA smoothing**: raw landmark coordinates jitter frame to frame. Apply `smoothed = alpha * new + (1-alpha) * previous` per landmark before computing angles — this alone removes most flicker in feedback text.
5. **`draw_custom_overlay(...)`**: color-code each landmark green/orange/red based on which joints triggered which severity of feedback, plus render exercise name, rep count/hold time, and stacked feedback text boxes.

Test this file standalone first: point it at your own webcam via plain `cv2.VideoCapture`, print landmark coordinates, and visually confirm the skeleton draws correctly before adding classification on top.

### Step 5 — `exercise_classifier.py`: turn angles into exercise + rep state
This is the trickiest logic in the app because it solves two problems at once: **"what exercise is this?"** and **"what rep-phase are we in?"**

Build it as an explicit state machine:
1. **Orientation check** — compute the angle between shoulder-midpoint and hip-midpoint relative to horizontal. Above ~55° = upright (squat candidate); below ~35° = horizontal (push-up/plank candidate).
2. **Exercise detection** within each orientation branch:
   - Upright + flexed knee angle → squat
   - Horizontal + rapidly changing elbow angle → push-up
   - Horizontal + a run of near-zero landmark movement over N frames → plank (this is why you need a rolling variance calculation across recent frames, not just the current frame)
3. **Exercise lock** — once an exercise is detected, freeze classification for ~30 frames (`EXERCISE_LOCK_FRAMES`) so a single noisy frame doesn't flicker you between "squat" and "none." Reset rep count and state whenever the locked-in exercise actually changes.
4. **Per-exercise rep state machine** — IDLE → REP_DOWN → REP_UP → REP_DOWN..., incrementing the counter on each DOWN→UP transition. Planks skip rep counting entirely and instead track a continuous HOLD timer.

Use `deque(maxlen=history_size)` for angle/landmark history — you need short rolling windows for both the plank-variance check and the "did the knee ever bend enough recently" fallback logic.

### Step 6 — `posture_analyzer.py`: the actual coaching rules
One analyzer class per exercise, each returning a list of `PostureFeedback(message, severity, affected_landmarks)`. This is where domain knowledge (what "good form" means) gets encoded as geometry:

- **Squat**: back angle (hip-shoulder-knee) for forward lean, knee-x vs ankle-x for valgus (knees caving in), hip-y vs knee-y for depth, knee-x vs toe-x for knees-over-toes.
- **Push-up**: shoulder-hip-ankle angle for body-line sag/pike (use `point_to_line_distance` to tell *which direction* it's off), elbow flare angle, elbow ROM at the bottom of the rep, head-neck angle.
- **Plank**: same body-line and head checks as push-up, plus elbow-under-shoulder horizontal offset.

Severity levels matter for downstream behavior: `critical` → red skeleton + spoken immediately; `warning` → orange + spoken; `info` → shown on-screen only, not spoken (keeps the voice feed from nagging about minor things like "go a bit deeper").

### Step 7 — `voice_feedback.py`: throttled browser TTS
Two problems to solve here, both non-obvious until you actually run the app once without them:
1. **Repetition throttling** — without a cooldown, the same "straighten your back" message fires 20+ times a second while you're stuck in bad form, which is unusable. Track `last_spoken[text]` timestamps and suppress repeats within a cooldown window (5s is a good default).
2. **Priority queue with a cap** — cap the queue (`VOICE_MAX_QUEUE_SIZE`), and when it's full, only admit a new message if it outranks (lower priority number = more severe) the worst message currently queued.

The actual speaking happens **in the browser**, not in Python — generate a small `<script>` snippet using the **Web Speech API** (`SpeechSynthesisUtterance`), stagger multiple messages with `setTimeout`, and inject it via `st.components.v1.html(...)`. This is why voice feedback only works in browsers that support Web Speech (Chrome/Edge/Safari — not all mobile browsers).

### Step 8 — `app.py`: wire it all together with Streamlit + WebRTC
This is the integration layer:
1. **Sidebar controls** — voice on/off toggle, sensitivity slider (maps to MediaPipe confidence thresholds), reset button.
2. **Session-state initialization** — instantiate `PoseEstimator`, `ExerciseClassifier`, `PostureAnalyzer`, `VoiceFeedbackManager` once and store them in `st.session_state` so they persist across Streamlit's frequent re-runs (Streamlit re-executes the whole script on every interaction — without session_state, your rep counter would reset constantly).
3. **Thread-safe shared state** — a plain dict plus a `threading.Lock()`, because `video_frame_callback` runs on a separate WebRTC media thread, not Streamlit's main thread. Never touch Streamlit UI elements directly from inside the callback — write results to the shared dict, and read/render them from the main loop instead.
4. **`video_frame_callback(frame)`** — this is the actual per-frame pipeline: resize → pose estimate → classify → analyze posture → draw overlay → enqueue voice messages → update shared state → return the annotated frame.
5. **`webrtc_streamer(...)`** — configure `SENDRECV` mode, video-only constraints, and the STUN server.
6. **Main-thread render loop** — while the stream is playing, poll the shared state every 0.5s and update `st.metric` displays, feedback warnings, and inject the TTS HTML snippet.

### Step 9 — Test and tune thresholds with your own body
No amount of code review substitutes for standing in front of the camera. For each exercise:
- Do 10 reps of clean form and confirm the counter matches
- Deliberately do bad form (round your back, flare elbows, sag hips) and confirm the right message fires — and that it fires *at the right severity*
- Watch for exercise misclassification at the transition points (e.g., squatting down partway sometimes reads as neither upright nor horizontal) and adjust `UPRIGHT_ANGLE_MIN` / `HORIZONTAL_ANGLE_MAX`
- Try different camera distances/angles — side view is critical for accuracy on all three exercises (call this out clearly in your UI, which your sidebar already does)

### Step 10 — Run and deploy
Local run:
```bash
streamlit run app.py
```
For public deployment, two realistic paths:
- **Streamlit Community Cloud** — free, simplest, but WebRTC can be flaky through some networks without a TURN server (test thoroughly first).
- **Docker + your own host** (Fly.io, Render, a VPS) — more control, and lets you add a TURN server (`coturn`) alongside the app for reliable webcam access from restrictive networks.

---

## 5. Where to Go Next (borrowing from the reference repos)

Once the core app works, here are concrete next features, each mapped to one of the repos you linked:

1. **More exercises** — add lunges, bicep curls, jumping jacks by writing a new angle-threshold + state-machine block per exercise, following the same pattern as squat/push-up. The simple single-exercise repos (like the OpenCV+MediaPipe push-up counters) are good for prototyping one exercise's thresholds in isolation before merging it into `exercise_classifier.py`.
2. **"True rep" counting via RepNet** (from AI-Gym-Trainer) — for exercises where a clean angle threshold is hard to define (pull-ups, burpees), a periodicity-detection model like RepNet can count reps from raw video without hand-tuned thresholds at all.
3. **Expert-vs-user similarity scoring** (from AI-Gym-Trainer) — record a "gold standard" rep from a trainer, then score the user's rep against it frame-by-frame for a form score instead of only pass/fail rule checks.
4. **A richer frontend** (from Fitt) — if Streamlit's layout constraints start to feel limiting, split into a Flask/FastAPI backend serving the CV pipeline over a websocket, with a custom React frontend for the dashboard, charts, and progress history.
5. **Session history & progress tracking** — persist rep counts/session data (a simple SQLite table or a Streamlit + local JSON file) so users can see improvement over time — none of the referenced repos do this, and it's a natural gap to fill.

---

## 6. Common Pitfalls Checklist

- ☐ Webcam permission denied → check browser site settings, not just OS permissions
- ☐ No skeleton showing → confirm the `.task` model file downloaded successfully (check `pose_landmarker.task` exists next to `pose_estimator.py`)
- ☐ Rep counter double-counts or misses reps → your flexed/extended thresholds probably overlap; add a small deadband between them
- ☐ Exercise flickers between two types → increase `EXERCISE_LOCK_FRAMES` or tighten `UPRIGHT_ANGLE_MIN`/`HORIZONTAL_ANGLE_MAX`
- ☐ Voice feedback silent → confirms your browser supports `window.speechSynthesis`; also check the voice toggle and that `st.components.v1.html` isn't being blocked
- ☐ Laggy video → lower `MODEL_COMPLEXITY` in config, reduce frame resize target below 640px width
- ☐ Works locally, fails when deployed → almost always a STUN/TURN/NAT traversal issue with WebRTC, not a code bug
