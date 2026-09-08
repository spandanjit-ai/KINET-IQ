import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship, declarative_base

Base = declarative_base()

def get_utc_now():
    return datetime.datetime.now(datetime.timezone.utc)

class WorkoutSession(Base):
    __tablename__ = "workout_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_uuid = Column(String(64), unique=True, index=True)
    exercise = Column(String(32), index=True, nullable=False)
    start_time = Column(DateTime, default=get_utc_now)
    end_time = Column(DateTime, nullable=True)
    duration_seconds = Column(Float, default=0.0)
    total_reps = Column(Integer, default=0)
    valid_reps = Column(Integer, default=0)
    average_form_score = Column(Float, default=100.0)
    calories_burned = Column(Float, default=0.0)
    primary_faults = Column(JSON, default=list)
    created_at = Column(DateTime, default=get_utc_now)

    # Relationships
    reps = relationship("RepetitionLog", back_populates="session", cascade="all, delete-orphan")


class RepetitionLog(Base):
    __tablename__ = "repetition_logs"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("workout_sessions.id", ondelete="CASCADE"), nullable=False)
    rep_number = Column(Integer, nullable=False)
    is_valid = Column(Boolean, default=True)
    form_score = Column(Float, default=100.0)
    duration_seconds = Column(Float, default=0.0)
    peak_flexion_angle = Column(Float, default=0.0)
    faults = Column(JSON, default=list)
    created_at = Column(DateTime, default=get_utc_now)

    session = relationship("WorkoutSession", back_populates="reps")
