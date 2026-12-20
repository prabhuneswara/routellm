from database import engine, Base, SessionLocal
from models import Team, RequestLog

Base.metadata.create_all(bind=engine)

db = SessionLocal()

try:

    teams = [
        {
            "id": "engineering",
            "name": "Engineering"
        },
        {
            "id": "research",
            "name": "Research"
        }
    ]

    for team in teams:

        existing = db.get(Team, team["id"])

        if not existing:

            new_team = Team(
                id=team["id"],
                name=team["name"],
                monthly_budget=10.0,
                used_budget=0.0,
                total_requests=0
            )

            db.add(new_team)

    db.commit()

    print("Database initialized successfully!")
    print("Teams created successfully!")

except Exception:

    db.rollback()
    raise

finally:

    db.close()