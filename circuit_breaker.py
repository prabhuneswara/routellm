
import time
from threading import Lock


class CircuitBreaker:

    def __init__(self, failure_threshold=3, recovery_time=60):
        self.failure_threshold = failure_threshold
        self.recovery_time = recovery_time
        self.failures = 0
        self.last_failure_time = 0
        self.state = "CLOSED"
        self.lock = Lock()

    def allow_request(self):
        with self.lock:
            if self.state == "OPEN":
                elapsed = time.monotonic() - self.last_failure_time

                if elapsed >= self.recovery_time:
                    self.state = "HALF-OPEN"
                    return True

                return False

            if self.state == "HALF-OPEN":
                return False

            return True

    def record_success(self):
        with self.lock:
            self.failures = 0
            self.state = "CLOSED"

    def record_failure(self):
        with self.lock:
            self.failures += 1
            self.last_failure_time = time.monotonic()

            if (
                self.failures >= self.failure_threshold
                or self.state == "HALF-OPEN"
            ):
                self.state = "OPEN"

    def cancel_probe(self):
        with self.lock:
            if self.state == "HALF-OPEN":
                self.state = "OPEN"
                self.last_failure_time = time.monotonic()
