from analytics import get_analytics
from usagetracker import log_request
import time

from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from redis.exceptions import RedisError
from pathlib import Path

from router import generate_response
from rate_limiter import check_rate_limit, check_global_limit
from auth import authenticate_team

app = FastAPI(title="RouteLLM Gateway")

BASE_DIR = Path(__file__).resolve().parent

app.mount(
    "/static",
    StaticFiles(directory=BASE_DIR / "static"),
    name="static"
)


class ChatRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=10000)


@app.get("/")
def home():
    return FileResponse(
        BASE_DIR / "static" / "index.html"
    )


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/chat")
def chat(
    request: ChatRequest,
    http_request: Request,
    user: dict = Depends(authenticate_team)
):

    # Identify guest or team
    role = user["role"]

    if role == "guest":
        client_id = (
            http_request.client.host
            if http_request.client
            else "unknown"
        )
    else:
        client_id = user["team_id"]

    # Check rate limits
    try:

        limit = check_rate_limit(client_id, role)

        if not limit["allowed"]:
            raise HTTPException(
                status_code=429,
                detail={
                    "message": "Too many requests",
                    "retry_after": limit["retry_after"]
                },
                headers={
                    "Retry-After": str(limit["retry_after"])
                }
            )

        global_limit = check_global_limit()

        if not global_limit["allowed"]:
            raise HTTPException(
                status_code=429,
                detail={
                    "message": "Gateway is busy. Try again shortly.",
                    "retry_after": global_limit["retry_after"]
                },
                headers={
                    "Retry-After": str(
                        global_limit["retry_after"]
                    )
                }
            )

    except RedisError:
        raise HTTPException(
            status_code=503,
            detail="Rate limiter unavailable"
        )

        # Generate AI response
    start = time.monotonic()

    try:

        response = generate_response(request.prompt)

        response["remaining_tokens"] = limit["remaining_tokens"]
        response["rate_limit_capacity"] = limit["capacity"]
        response["team"] = user["team_name"]
        response["role"] = role

        log_request(
            user=user,
            response=response,
            status="success"
        )

        return response

    except Exception as e:

        log_request(
            user=user,
            status="failed",
            latency=round(time.monotonic() - start, 2)
        )

        print("ERROR TYPE:", type(e).__name__)

        raise HTTPException(
            status_code=502,
            detail=type(e).__name__
        )
@app.get("/analytics")
def analytics():
    return get_analytics()
