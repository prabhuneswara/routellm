
from router import generate_response
from router import circuit_breakers
import json

# Simulate repeated failures

for name in ["Gemini", "Groq"]:

    breaker = circuit_breakers[name]

    for i in range(breaker.failure_threshold):
        breaker.record_failure()

# Test fallback to OpenRouter

response = generate_response(
    "Explain artificial intelligence in one sentence."
)

print(json.dumps(response, indent=4))
