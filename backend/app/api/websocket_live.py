import json
import logging
from typing import Dict, Tuple
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.engine.state_machine import ExerciseEngineManager
from app.engine.base import ExerciseType

router = APIRouter(tags=["Real-time Live Stream"])
logger = logging.getLogger("kinetiq.ws")


@router.websocket("/ws/live")
async def websocket_live_endpoint(websocket: WebSocket):
    """
    Bi-directional high-frequency WebSocket for real-time exercise tracking,
    repetition counting, and posture feedback.
    """
    await websocket.accept()
    engine = ExerciseEngineManager(default_exercise=ExerciseType.SQUAT)

    try:
        while True:
            raw_data = await websocket.receive_text()
            message = json.loads(raw_data)
            msg_type = message.get("type", "FRAME_LANDMARKS")

            if msg_type == "SET_EXERCISE":
                target_ex = message.get("exercise", "squat")
                try:
                    engine.set_active_exercise(ExerciseType(target_ex))
                    await websocket.send_json({
                        "type": "STATUS",
                        "status": "EXERCISE_CHANGED",
                        "exercise": engine.active_exercise.value
                    })
                except ValueError:
                    pass
                continue

            elif msg_type == "RESET":
                engine.reset_current()
                await websocket.send_json({
                    "type": "STATUS",
                    "status": "RESET_SUCCESS"
                })
                continue

            elif msg_type == "FRAME_LANDMARKS":
                landmarks_list = message.get("landmarks", [])
                target_exercise = message.get("exercise")

                if target_exercise and target_exercise != engine.active_exercise.value:
                    try:
                        engine.set_active_exercise(ExerciseType(target_exercise))
                    except ValueError:
                        pass

                coords: Dict[int, Tuple[float, float]] = {}
                visibilities: Dict[int, float] = {}

                for idx, lm in enumerate(landmarks_list):
                    if isinstance(lm, dict):
                        coords[idx] = (float(lm.get("x", 0.0)), float(lm.get("y", 0.0)))
                        visibilities[idx] = float(lm.get("visibility", 0.9))
                    elif isinstance(lm, (list, tuple)) and len(lm) >= 2:
                        coords[idx] = (float(lm[0]), float(lm[1]))
                        visibilities[idx] = float(lm[2]) if len(lm) > 2 else 0.9

                if not coords:
                    continue

                res = engine.process_frame(coords, visibilities)

                last_rep_dict = None
                if res.last_completed_rep:
                    last_rep_dict = {
                        "rep_number": res.last_completed_rep.rep_number,
                        "is_valid": res.last_completed_rep.is_valid,
                        "form_score": round(res.last_completed_rep.form_score, 1),
                        "duration_seconds": round(res.last_completed_rep.duration_seconds, 1),
                        "peak_flexion_angle": round(res.last_completed_rep.peak_flexion_angle, 1),
                        "faults": res.last_completed_rep.faults_detected,
                    }

                response_payload = {
                    "type": "ANALYSIS_UPDATE",
                    "exercise": res.exercise.value,
                    "phase": res.phase.value,
                    "rep_count": res.rep_count,
                    "current_form_score": round(res.current_form_score, 1),
                    "current_angle": round(res.current_angle, 1),
                    "is_rep_completed": res.is_rep_completed,
                    "feedback": [
                        {
                            "message": fb.message,
                            "severity": fb.severity.value,
                            "affected_landmarks": fb.affected_landmarks,
                        }
                        for fb in res.feedback_list
                    ],
                    "last_rep": last_rep_dict
                }

                await websocket.send_json(response_payload)

    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        try:
            await websocket.close()
        except Exception:
            pass
