from typing import Dict, List
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.models.workout_models import WorkoutSession
from app.schemas.workout_schemas import (
    AnalyticsSummaryResponse,
    ExerciseStat,
    DailyVolumeMetric
)

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/summary", response_model=AnalyticsSummaryResponse)
async def get_analytics_summary(db: AsyncSession = Depends(get_db)):
    """
    Get aggregated progress analytics across all past workout sessions.
    """
    stmt = select(WorkoutSession)
    result = await db.execute(stmt)
    sessions = result.scalars().all()

    if not sessions:
        return AnalyticsSummaryResponse(
            total_workouts=0,
            total_reps=0,
            total_valid_reps=0,
            overall_form_score=100.0,
            total_duration_minutes=0.0,
            total_calories=0.0,
            exercise_breakdown=[],
            daily_volume=[]
        )

    total_workouts = len(sessions)
    total_reps = sum(s.total_reps for s in sessions)
    total_valid_reps = sum(s.valid_reps for s in sessions)
    total_duration_minutes = sum(s.duration_seconds for s in sessions) / 60.0
    total_calories = sum(s.calories_burned for s in sessions)
    overall_form_score = sum(s.average_form_score for s in sessions) / total_workouts

    # Exercise Breakdown
    ex_map: Dict[str, Dict] = {}
    for s in sessions:
        if s.exercise not in ex_map:
            ex_map[s.exercise] = {
                "count": 0, "total_reps": 0, "valid_reps": 0, "score_sum": 0.0
            }
        ex_map[s.exercise]["count"] += 1
        ex_map[s.exercise]["total_reps"] += s.total_reps
        ex_map[s.exercise]["valid_reps"] += s.valid_reps
        ex_map[s.exercise]["score_sum"] += s.average_form_score

    exercise_stats: List[ExerciseStat] = []
    for ex_name, data in ex_map.items():
        exercise_stats.append(ExerciseStat(
            exercise=ex_name,
            total_workouts=data["count"],
            total_reps=data["total_reps"],
            valid_reps=data["valid_reps"],
            average_form_score=data["score_sum"] / data["count"] if data["count"] > 0 else 100.0
        ))

    # Daily Volume
    daily_map: Dict[str, Dict] = {}
    for s in sessions:
        date_str = s.created_at.strftime("%Y-%m-%d") if s.created_at else "Unknown"
        if date_str not in daily_map:
            daily_map[date_str] = {"reps": 0, "score_sum": 0.0, "duration": 0.0, "count": 0}
        daily_map[date_str]["reps"] += s.total_reps
        daily_map[date_str]["score_sum"] += s.average_form_score
        daily_map[date_str]["duration"] += s.duration_seconds / 60.0
        daily_map[date_str]["count"] += 1

    daily_volume: List[DailyVolumeMetric] = []
    for d, data in sorted(daily_map.items())[-14:]: # Last 14 days
        daily_volume.append(DailyVolumeMetric(
            date=d,
            total_reps=data["reps"],
            average_score=data["score_sum"] / data["count"] if data["count"] > 0 else 100.0,
            duration_minutes=round(data["duration"], 1)
        ))

    return AnalyticsSummaryResponse(
        total_workouts=total_workouts,
        total_reps=total_reps,
        total_valid_reps=total_valid_reps,
        overall_form_score=round(overall_form_score, 1),
        total_duration_minutes=round(total_duration_minutes, 1),
        total_calories=round(total_calories, 1),
        exercise_breakdown=exercise_stats,
        daily_volume=daily_volume
    )
