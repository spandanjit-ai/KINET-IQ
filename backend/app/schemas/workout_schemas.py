from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict


class RepLogCreate(BaseModel):
    rep_number: int
    is_valid: bool = True
    form_score: float = 100.0
    duration_seconds: float = 0.0
    peak_flexion_angle: float = 0.0
    faults: List[str] = Field(default_factory=list)


class RepLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    rep_number: int
    is_valid: bool
    form_score: float
    duration_seconds: float
    peak_flexion_angle: float
    faults: List[str]
    created_at: datetime


class WorkoutSessionCreate(BaseModel):
    session_uuid: str
    exercise: str
    duration_seconds: float
    total_reps: int
    valid_reps: int
    average_form_score: float
    calories_burned: float = 0.0
    primary_faults: List[str] = Field(default_factory=list)
    reps: List[RepLogCreate] = Field(default_factory=list)


class WorkoutSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    session_uuid: str
    exercise: str
    start_time: datetime
    duration_seconds: float
    total_reps: int
    valid_reps: int
    average_form_score: float
    calories_burned: float
    primary_faults: List[str]
    created_at: datetime


class WorkoutSessionDetailResponse(WorkoutSessionResponse):
    reps: List[RepLogResponse] = Field(default_factory=list)


class ExerciseStat(BaseModel):
    exercise: str
    total_workouts: int
    total_reps: int
    valid_reps: int
    average_form_score: float


class DailyVolumeMetric(BaseModel):
    date: str
    total_reps: int
    average_score: float
    duration_minutes: float


class AnalyticsSummaryResponse(BaseModel):
    total_workouts: int
    total_reps: int
    total_valid_reps: int
    overall_form_score: float
    total_duration_minutes: float
    total_calories: float
    exercise_breakdown: List[ExerciseStat]
    daily_volume: List[DailyVolumeMetric]
