from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Boolean,
    DateTime,
    ForeignKey
)

from sqlalchemy.sql import func
from database import Base


class Team(Base):

    __tablename__ = "teams"

    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)

    monthly_budget = Column(Float, default=10.0)
    used_budget = Column(Float, default=0.0)

    total_requests = Column(Integer, default=0)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class RequestLog(Base):

    __tablename__ = "request_logs"

    id = Column(Integer, primary_key=True)

    team_id = Column(
        String,
        ForeignKey("teams.id"),
        nullable=True
    )

    role = Column(String, nullable=False)
    provider = Column(String, nullable=True)
    model = Column(String, nullable=True)

    latency = Column(Float, default=0.0)
    fallback_used = Column(Boolean, default=False)

    status = Column(String, nullable=False)

    estimated_cost = Column(Float, default=0.0)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )