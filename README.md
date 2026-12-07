<div align="center">

# ⚡ KINET-IQ
### AI-Assisted Exercise Form & Repetition Analysis Using Real-Time Computer Vision
**Train. Analyze. Improve.**

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-Pose-00F5A0?style=for-the-badge)](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker)

*Innovative Design Project (IDP) 2026–2027 | School of Computer Science and Engineering (SCOPE), Vellore Institute of Technology (VIT)*

</div>

---

## 🌟 Overview

**KINET-IQ** turns any standard laptop or phone webcam into an intelligent, real-time biomechanical fitness coach—with **zero wearable sensors** and **100% client-side privacy**.

Unlike conventional fitness trackers that only count total reps, KINET-IQ evaluates **movement quality** frame-by-frame using 33-point skeletal pose estimation, phase-aware repetition counting, and throttled spoken audio corrections.

---

## 🚀 Key Features

- **🎯 33-Joint Skeletal Tracking**: Real-time MediaPipe Pose landmark detection with adaptive **EMA (Exponential Moving Average)** jitter suppression.
- **🔄 5-Phase Anti-Cheat Rep Counter**: Finite State Machine (`IDLE → DOWN → BOTTOM → UP → RESET`) that validates full Range of Motion (ROM) before crediting a repetition.
- **📊 0–100% Form Quality Scoring**: Evaluates joint angles, spine alignment, knee stability, and depth on a continuous scale.
- **🚨 3-Tier Hierarchical Fault Detection**:
  - 🔴 **Critical**: Immediate injury risks (e.g., lumbar rounding, knee valgus)
  - 🟡 **Warning**: Form degradation (e.g., shallow depth, elbow flare)
  - 🟢 **Info**: Pacing and cadence guidance
- **🔊 Smart Throttled Voice Coach**: Browser-native Web Speech API with cooldowns and priority preemption to prevent repetitive voice spam.
- **🌗 PPT Cyber Dark & Light Mode**: Instant theme switcher with glowing neon cyber-athletic dark mode and clean light mode, persisted in `localStorage`.
- **📈 Workout History & Analytics**: SQLite-backed session logging, rep breakdowns, and form-score trends.

---

## 🏋️ Supported Exercises

| Exercise | Biomechanical Checks |
| :--- | :--- |
| **Squats** | Back straightness, knee valgus, parallel depth, knees-over-toes |
| **Push-ups** | Body-line alignment (hip sag / pike), elbow flare, 90° depth |
| **Lunges** | Dual knee flexion, upright torso posture |
| **Bicep Curls** | Full elbow contraction, anti-sway elbow pinning |

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, CSS3 (Custom Design System), Web Speech API
- **Computer Vision**: MediaPipe Pose (33 landmarks), OpenCV, NumPy
- **Backend**: FastAPI, Uvicorn, WebSockets, SQLAlchemy + SQLite (`aiosqlite`)
- **Testing**: Pytest

---

## ⚡ Quick Start (Run Locally)

### 1. Clone the repository
```bash
git clone https://github.com/spandanjit-ai/KINET-IQ.git
cd KINET-IQ
```

### 2. Backend Setup
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

### 3. Start the Application
```bash
./start_server.sh
```
Or manually:
```bash
cd backend
../.venv/bin/python run.py
```

Open **[http://localhost:8000](http://localhost:8000)** in your browser (Chrome or Edge recommended for webcam + Web Speech API).

---

## 🧪 Running Tests

```bash
cd backend
PYTHONPATH=. ../.venv/bin/pytest tests/
```

---

## 👥 Project Team & Guidance

**Project Team**
- **Rishav Singh** (`25BCE5224`)
- **Spandanjit Mishra** (`25BCE5310`)
- **Sai Subham Panda** (`25BCE5524`)

**Guidance**
- **Panel Guide**: Dr. Jayanthi R, Dr. Sharmila Devi S
- **Faculty Guide**: Dr. Kumar K
- **Head of Department**: Dr. Prassanna J
