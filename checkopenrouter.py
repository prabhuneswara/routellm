
import os
from dotenv import load_dotenv
from litellm import completion

load_dotenv()

try:
    response = completion(
        model=os.getenv("OPENROUTER_MODEL"),
        api_key=os.getenv("OPENROUTER_API_KEY"),
        messages=[
            {
                "role": "user",
                "content": "Explain Python in one sentence."
            }
        ],
        timeout=30,
        max_tokens=200,
        num_retries=0
    )

    print("OpenRouter connected successfully!")
    print("Model:", response.model)
    print("Answer:", response.choices[0].message.content)

except Exception as e:
    print("Error type:", type(e).__name__)
