import os
import secrets

from dotenv import load_dotenv
from fastapi import HTTPException, Security
from fastapi.security import APIKeyHeader

load_dotenv()

api_key_header = APIKeyHeader(
    name="X-API-Key",
    auto_error=False
)

TEAMS = {
    "engineering": os.getenv("ENGINEERING_API_KEY"),
    "research": os.getenv("RESEARCH_API_KEY")
}


def authenticate_team(
    api_key: str = Security(api_key_header)
):

    # Allow guest access
    if api_key is None:
        return {
            "team_id": None,
            "team_name": "Guest",
            "role": "guest"
        }

    # Verify team API key
    for team_id, stored_key in TEAMS.items():

        if stored_key and secrets.compare_digest(
            api_key.encode("utf-8"),
            stored_key.encode("utf-8")
        ):
            return {
                "team_id": team_id,
                "team_name": team_id.capitalize(),
                "role": "team"
            }

    raise HTTPException(
        status_code=401,
        detail="Invalid API key"
    )