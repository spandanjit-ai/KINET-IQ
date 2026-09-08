import pytest
import uuid
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database import init_db

@pytest.mark.anyio
async def test_health_and_root():
    await init_db()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        res = await ac.get("/health")
        assert res.status_code == 200
        assert res.json() == {"status": "healthy"}

        res_root = await ac.get("/")
        assert res_root.status_code == 200
        assert "KINETIQ" in res_root.text

@pytest.mark.anyio
async def test_workout_sessions_and_analytics_flow():
    await init_db()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        # 1. Create a session with unique uuid
        test_uuid = f"test-uuid-{uuid.uuid4()}"
        payload = {
            "session_uuid": test_uuid,
            "exercise": "squat",
            "duration_seconds": 65.0,
            "total_reps": 5,
            "valid_reps": 4,
            "average_form_score": 88.5,
            "calories_burned": 18.2,
            "primary_faults": ["Go deeper for full parallel depth"],
            "reps": [
                {
                    "rep_number": 1,
                    "is_valid": True,
                    "form_score": 95.0,
                    "duration_seconds": 2.1,
                    "peak_flexion_angle": 88.0,
                    "faults": []
                },
                {
                    "rep_number": 2,
                    "is_valid": True,
                    "form_score": 85.0,
                    "duration_seconds": 2.3,
                    "peak_flexion_angle": 92.0,
                    "faults": ["Keep chest proud"]
                }
            ]
        }
        res = await ac.post("/api/workouts/sessions", json=payload)
        assert res.status_code == 201
        data = res.json()
        assert data["exercise"] == "squat"
        assert data["total_reps"] == 5
        session_id = data["id"]

        # 2. Get list of sessions
        res_list = await ac.get("/api/workouts/sessions")
        assert res_list.status_code == 200
        assert len(res_list.json()) >= 1

        # 3. Get detail
        res_detail = await ac.get(f"/api/workouts/sessions/{session_id}")
        assert res_detail.status_code == 200
        assert len(res_detail.json()["reps"]) == 2

        # 4. Get analytics summary
        res_analytics = await ac.get("/api/analytics/summary")
        assert res_analytics.status_code == 200
        analytics = res_analytics.json()
        assert analytics["total_workouts"] >= 1
        assert analytics["total_reps"] >= 5
