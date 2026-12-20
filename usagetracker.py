from database import SessionLocal
from models import Team, RequestLog
from sqlalchemy import update


def log_request(
    user,
    response=None,
    status="success",
    latency=0.0
):

    db = SessionLocal()

    try:

        response = response or {}

        log = RequestLog(
            team_id=user["team_id"],
            role=user["role"],
            provider=response.get("provider"),
            model=response.get("actual_model")
                  or response.get("model"),
            latency=response.get("latency", latency),
            fallback_used=response.get(
                "fallback_used", False
            ),
            status=status,
            estimated_cost=0.0
        )

        db.add(log)

        if user["team_id"]:

            db.execute(
                update(Team)
                .where(Team.id == user["team_id"])
                .values(
                    total_requests=Team.total_requests + 1
                )
            )

        db.commit()

        print("Request logged successfully")

    except Exception as e:

        db.rollback()
        print("Logging error:", type(e).__name__)

    finally:

        db.close()