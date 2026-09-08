from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.workout_models import WorkoutSession, RepetitionLog
from app.schemas.workout_schemas import (
    WorkoutSessionCreate,
    WorkoutSessionResponse,
    WorkoutSessionDetailResponse,
)

router = APIRouter(prefix="/workouts", tags=["Workouts"])


@router.post("/sessions", response_model=WorkoutSessionResponse, status_code=201)
async def create_workout_session(
    payload: WorkoutSessionCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    Save a completed workout session with rep logs and computed metrics.
    """
    session_obj = WorkoutSession(
        session_uuid=payload.session_uuid,
        exercise=payload.exercise,
        duration_seconds=payload.duration_seconds,
        total_reps=payload.total_reps,
        valid_reps=payload.valid_reps,
        average_form_score=payload.average_form_score,
        calories_burned=payload.calories_burned,
        primary_faults=payload.primary_faults,
    )
    db.add(session_obj)
    await db.flush() # Flush to populate session_obj.id

    for rep in payload.reps:
        rep_obj = RepetitionLog(
            session_id=session_obj.id,
            rep_number=rep.rep_number,
            is_valid=rep.is_valid,
            form_score=rep.form_score,
            duration_seconds=rep.duration_seconds,
            peak_flexion_angle=rep.peak_flexion_angle,
            faults=rep.faults,
        )
        db.add(rep_obj)

    await db.commit()
    await db.refresh(session_obj)
    return session_obj


@router.get("/sessions", response_model=List[WorkoutSessionResponse])
async def list_workout_sessions(
    exercise: Optional[str] = Query(None, description="Filter by exercise type"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db)
):
    """
    Retrieve historical workout sessions ordered by latest first.
    """
    stmt = select(WorkoutSession).order_by(desc(WorkoutSession.created_at)).offset(offset).limit(limit)
    if exercise:
        stmt = stmt.where(WorkoutSession.exercise == exercise)

    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/sessions/{session_id}", response_model=WorkoutSessionDetailResponse)
async def get_workout_session_detail(
    session_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Get detailed breakdown of a single workout session including per-rep metrics.
    """
    stmt = select(WorkoutSession).options(selectinload(WorkoutSession.reps)).where(WorkoutSession.id == session_id)
    result = await db.execute(stmt)
    session_obj = result.scalar_one_or_none()

    if not session_obj:
        raise HTTPException(status_code=404, detail="Workout session not found")
    return session_obj


@router.delete("/sessions/{session_id}", status_code=204)
async def delete_workout_session(
    session_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Delete a workout session and its associated logs.
    """
    stmt = select(WorkoutSession).where(WorkoutSession.id == session_id)
    result = await db.execute(stmt)
    session_obj = result.scalar_one_or_none()

    if not session_obj:
        raise HTTPException(status_code=404, detail="Workout session not found")

    await db.delete(session_obj)
    await db.commit()
    return None
