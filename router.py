
import os
import time
import litellm

from litellm import completion
from dotenv import load_dotenv
from circuit_breaker import CircuitBreaker

load_dotenv()


# Provider configuration

providers = [
    {
        "name": "Gemini",
        "model": os.getenv("GEMINI_MODEL"),
        "api_key": os.getenv("GEMINI_API_KEY"),
        "timeout": 5
    },
    {
        "name": "Groq",
        "model": os.getenv("GROQ_MODEL"),
        "api_key": os.getenv("GROQ_API_KEY"),
        "timeout": 20
    },
    {
        "name": "OpenRouter",
        "model": "openrouter/openrouter/free",
        "api_key": os.getenv("OPENROUTER_API_KEY"),
        "timeout": 30
    }
]


# Independent circuit breaker for each provider

circuit_breakers = {
    provider["name"]: CircuitBreaker()
    for provider in providers
}


# Main routing function

def generate_response(prompt):

    start = time.monotonic()
    failed_attempts = []

    for provider in providers:

        name = provider["name"]
        breaker = circuit_breakers[name]

        if not breaker.allow_request():

            print("Circuit blocked:", name)

            failed_attempts.append({
                "provider": name,
                "error": "CircuitBreakerBlocked"
            })

            continue

        try:

            print("Trying:", name)

            response = completion(
                model=provider["model"],
                api_key=provider["api_key"],
                messages=[
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                timeout=provider["timeout"],
                num_retries=0
            )

            breaker.record_success()

            print("Success:", name)

            return {
                "provider": name,
                "model": provider["model"],
                "actual_model": response.model,
                "answer": response.choices[0].message.content,
                "latency": round(
                    time.monotonic() - start, 2
                ),
                "fallback_used": len(failed_attempts) > 0,
                "failed_attempts": failed_attempts
            }

        except (
            litellm.ServiceUnavailableError,
            litellm.RateLimitError,
            litellm.Timeout,
            litellm.APIConnectionError,
            litellm.InternalServerError
        ) as e:

            breaker.record_failure()

            print("Failed:", name)
            print("Reason:", type(e).__name__)
            print("Circuit state:", breaker.state)

            failed_attempts.append({
                "provider": name,
                "error": type(e).__name__
            })

        except Exception:

            breaker.cancel_probe()
            raise

    raise RuntimeError(
        "All LLM providers unavailable"
    )

