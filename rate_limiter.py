import os
import redis
from dotenv import load_dotenv

load_dotenv()

redis_client = redis.Redis.from_url(
    os.getenv("REDIS_URL", "redis://localhost:6379/0"),
    decode_responses=True,
    socket_timeout=2
)

LIMITS = {
    "guest": 3,
    "team": 5,
    "global": 15
}

TOKEN_BUCKET_SCRIPT = """
local key = KEYS[1]
local capacity = tonumber(ARGV[1])
local refill_rate = tonumber(ARGV[2])

local clock = redis.call("TIME")
local now = tonumber(clock[1]) +
            tonumber(clock[2]) / 1000000

local data = redis.call(
    "HMGET", key, "tokens", "last_refill"
)

local tokens = tonumber(data[1]) or capacity
local last_refill = tonumber(data[2]) or now

local elapsed = math.max(0, now - last_refill)

tokens = math.min(
    capacity,
    tokens + elapsed * refill_rate
)

local allowed = 0
local retry_after = 0

if tokens >= 1 then
    tokens = tokens - 1
    allowed = 1
else
    retry_after = math.ceil(
        (1 - tokens) / refill_rate
    )
end

redis.call(
    "HSET", key,
    "tokens", tokens,
    "last_refill", now
)

redis.call("EXPIRE", key, 120)

return {
    allowed,
    math.floor(tokens),
    retry_after
}
"""

token_bucket = redis_client.register_script(
    TOKEN_BUCKET_SCRIPT
)


def check_rate_limit(client_id, role="guest"):

    capacity = LIMITS[role]
    refill_rate = capacity / 60

    key = f"rate_limit:{role}:{client_id}"

    result = token_bucket(
        keys=[key],
        args=[capacity, refill_rate]
    )

    return {
        "allowed": bool(result[0]),
        "remaining_tokens": result[1],
        "retry_after": result[2],
        "capacity": capacity
    }


def check_global_limit():

    return check_rate_limit(
        "gateway",
        role="global"
    )