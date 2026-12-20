from rate_limiter import check_rate_limit
from uuid import uuid4

for role in ["guest", "team"]:

    print(f"\nTesting {role.upper()}")

    client_id = f"test_{uuid4().hex}"

    for i in range(1, 8):

        result = check_rate_limit(
            client_id,
            role
        )

        print(
            "Request", i,
            ":", result
        )