# RouteLLM Atlas

### Intelligence, intelligently routed.

RouteLLM Atlas is an intelligent LLM Gateway designed to provide reliable access to multiple Large Language Model (LLM) providers through a single unified API.

It combines automatic fallback routing, circuit breakers, Redis-based rate limiting, API key authentication, persistent request analytics, and an interactive dashboard to improve the reliability of AI-powered applications.

The project is designed to operate using free-tier AI providers in a local Docker environment.

---

## Problem Statement

AI-powered applications often depend on a single LLM provider. However, these providers may experience:

- API downtime
- Rate limit errors
- High response latency
- Server overload
- Request timeouts
- Temporary service unavailability

When a provider fails, the entire application may stop responding.

RouteLLM addresses this problem by automatically redirecting eligible failed requests to alternative LLM providers without requiring manual intervention.

---

## Project Objectives

- Provide a unified interface for multiple LLM providers.
- Improve the reliability of AI-powered applications.
- Automatically recover from provider failures.
- Prevent excessive API requests using rate limiting.
- Avoid repeatedly calling temporarily unavailable providers.
- Monitor request performance and provider usage.
- Visualize the complete request routing journey.
- Provide a containerized and reproducible development environment.

---

## Who Can Use RouteLLM?

RouteLLM is designed for:

- AI and Machine Learning developers
- Generative AI application developers
- Backend engineers
- AI startups
- Software development teams
- Students building AI-powered projects
- Developers integrating multiple LLM APIs

Instead of individually managing different AI providers, developers can communicate with a single gateway.

---

## Key Features

### 1. Unified LLM Gateway

Provides a single API endpoint for accessing multiple AI providers.

Currently configured providers:

| Provider | Role |
|----------|------|
| Gemini | Primary provider |
| Groq | First fallback |
| OpenRouter | Second fallback |

### 2. Automatic Fallback Routing

If the primary provider encounters a supported temporary failure, the gateway automatically attempts the next available provider.

Routing priority:

Gemini → Groq → OpenRouter

The routing process stops as soon as a provider successfully generates a response.

### 3. Circuit Breaker

The circuit breaker prevents repeated requests to temporarily unavailable providers.

It operates using three states:

- CLOSED: Requests are allowed normally.
- OPEN: Requests to the failing provider are temporarily blocked.
- HALF-OPEN: A trial request is allowed to check provider recovery.

Current configuration:

- Failure threshold: 3 consecutive failures
- Recovery period: 60 seconds

### 4. Redis-Based Rate Limiting

Uses the Token Bucket algorithm to control incoming traffic.

| User Type | Bucket Capacity | Refill Rate |
|-----------|-----------------|-------------|
| Guest | 3 requests | 3 per minute |
| Team | 5 requests | 5 per minute |
| Global Gateway | 15 requests | 15 per minute |

Requests exceeding the available capacity receive an HTTP 429 response.

### 5. API Key Authentication

Supports two access modes:

- Guest access without an API key
- Team access using an API key

Team authentication is handled through the X-API-Key request header.

### 6. Persistent Request Analytics

PostgreSQL stores request metadata for performance monitoring.

The analytics system tracks:

- Total logged requests
- Successful requests
- Failed requests
- Average successful request latency
- Fallback usage
- Provider distribution
- Request success rate
- Recent request history

Prompt and response contents are not stored in the request analytics database.

### 7. Interactive Request Journey

The dashboard visualizes how requests travel through the gateway.

Users can inspect:

- Incoming requests
- Redis traffic checkpoints
- Routing engine
- Provider attempts
- Provider failures
- Fallback decisions
- Successful responses
- Request event logs

The request journey visualization is replayed using the routing result returned by the backend.

### 8. Chaos Lab

An interactive simulation environment demonstrating gateway resilience.

Available experiments:

- Normal operation
- Primary provider outage
- Double provider failure
- Traffic overload

These experiments demonstrate routing behavior without making actual LLM API calls.

### 9. Docker Containerization

The application, Redis, and PostgreSQL run as separate Docker containers managed through Docker Compose.

This simplifies installation, configuration, and local development.

---

## System Architecture

```mermaid
flowchart TD

    A[Client Application] --> B[FastAPI Gateway]

    B --> C[API Key Authentication]

    C --> D[Redis Rate Limiter]

    D -->|Request Allowed| E[Routing Engine]

    D -->|Limit Exceeded| X[HTTP 429 Response]

    E --> F[Circuit Breaker]

    F --> G[Gemini - Primary]

    G -->|Failure| H[Groq - Fallback 1]

    H -->|Failure| I[OpenRouter - Fallback 2]

    G -->|Success| J[Unified Response]

    H -->|Success| J

    I -->|Success| J

    I -->|Failure| K[Gateway Error]

    J --> L[Request Logging]

    K --> L

    L --> M[(PostgreSQL)]

    M --> N[Analytics Dashboard]

    J --> O[Client Response]
```

---

## How RouteLLM Works

1. A user submits a prompt through the dashboard or API.
2. FastAPI receives and validates the request.
3. The authentication module identifies the user as a guest or team member.
4. Redis checks the available rate limit capacity.
5. The routing engine selects Gemini as the primary provider.
6. The circuit breaker checks whether the provider is available for requests.
7. If Gemini encounters an eligible failure, the gateway attempts Groq.
8. If Groq also fails, OpenRouter is attempted.
9. The first successful provider returns the generated response.
10. Request metadata is recorded in PostgreSQL.
11. The dashboard displays the response, provider, latency, fallback status, and request journey.

If all providers fail, the gateway returns an error response.

---

## Technology Stack

| Technology | Purpose |
|------------|---------|
| Python | Core backend programming language |
| FastAPI | REST API development |
| LiteLLM | Unified LLM provider integration |
| Gemini API | Primary LLM provider |
| Groq API | First fallback provider |
| OpenRouter API | Second fallback provider |
| Redis | Token bucket rate limiting |
| PostgreSQL | Persistent request storage |
| SQLAlchemy | Database ORM |
| Pydantic | Request validation |
| Uvicorn | ASGI application server |
| HTML5 | Frontend structure |
| CSS3 | Dashboard styling |
| JavaScript | Frontend functionality |
| SVG | Architecture and routing visualization |
| Docker | Application containerization |
| Docker Compose | Multi-container orchestration |
| Git | Version control |

---

## Dashboard Overview

RouteLLM Atlas includes five dedicated dashboard sections.

### Overview

- Project introduction
- Animated system topology
- Provider configuration
- Architecture overview
- Core infrastructure features

### Playground

- Interactive AI prompt interface
- AI-generated responses
- Request journey visualization
- Provider status
- Response latency
- Fallback status
- Available rate limit tokens
- Request event logs

### Network

- System architecture
- Gateway infrastructure
- Provider hierarchy
- Technology stack

### Chaos Lab

- Provider failure simulations
- Fallback demonstrations
- Rate limiting experiments
- Resilience testing interface

### Analytics

- Total logged requests
- Successful requests
- Average latency
- Fallback count
- Provider distribution charts
- Success rate visualization
- Persistent request history

---

## Project Structure

```text
RouteLLM/
│
├── static/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── main.py
├── router.py
├── circuit_breaker.py
├── rate_limiter.py
├── auth.py
├── database.py
├── models.py
├── init_db.py
├── usagetracker.py
├── analytics.py
│
├── check_models.py
├── check_groq.py
├── checkopenrouter.py
├── test_fallback.py
├── test_rate_limiter.py
│
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .gitignore
├── .env
├── requirements.txt
└── README.md
```

The .env file is required locally but must not be committed to GitHub.

---

## Installation and Setup

### Prerequisites

Make sure the following tools are installed:

- Git
- Docker Desktop
- Visual Studio Code (optional)

For Windows systems, Docker Desktop may require:

- WSL 2
- Virtual Machine Platform
- Hardware virtualization enabled

Python 3.12 is provided inside the application Docker container, so a separate local Python installation is not required for the Docker-based setup.

### Step 1: Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/RouteLLM.git
cd RouteLLM
```

Replace YOUR_USERNAME with the repository owner's GitHub username.

### Step 2: Configure Environment Variables

Create a file named .env in the root directory.

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini/your_available_free_model

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=groq/openai/gpt-oss-20b

OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=openrouter/openrouter/free

ENGINEERING_API_KEY=your_engineering_team_key
RESEARCH_API_KEY=your_research_team_key

REDIS_URL=redis://localhost:6379/0

DATABASE_URL=postgresql+psycopg2://routellm:routellm_dev_2026@localhost:5432/routellm
```

Select a Gemini model that is available under your free-tier API account.

The Docker Compose configuration overrides the local Redis and PostgreSQL connection URLs with the corresponding container service addresses.

The database password shown is intended for local development only.

### Step 3: Obtain API Keys

Create API keys from the following platforms:

- Google AI Studio: https://aistudio.google.com/
- Groq Console: https://console.groq.com/
- OpenRouter: https://openrouter.ai/

Use free-tier models and avoid enabling paid billing if you want to maintain a zero-cost setup.

Free-tier availability and usage limits depend on each provider.

### Step 4: Generate Team API Keys

Team API keys can be generated using Python:

```python
import secrets

print(secrets.token_urlsafe(32))
```

Generate separate keys for the Engineering and Research teams.

Alternatively, use guest access if team authentication is not required.

### Step 5: Create the PostgreSQL Volume

The project uses an external Docker volume for persistent database storage.

```bash
docker volume create routellm_pgdata
```

### Step 6: Build and Start the Application

Make sure Docker Desktop is running.

```bash
docker compose up -d --build
```

This starts:

- RouteLLM application container
- Redis container
- PostgreSQL container

The database tables are initialized automatically during application startup.

### Step 7: Verify Running Containers

```bash
docker compose ps
```

### Step 8: Access the Application

Dashboard:

http://localhost:8000

Swagger API Documentation:

http://localhost:8000/docs

Health Endpoint:

http://localhost:8000/health

Analytics Endpoint:

http://localhost:8000/analytics

---

## API Documentation

### Available Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | / | RouteLLM dashboard |
| GET | /health | Application health status |
| POST | /chat | Generate an AI response |
| GET | /analytics | Retrieve request analytics |
| GET | /docs | Interactive Swagger documentation |

### Generate an AI Response

Endpoint:

```http
POST /chat
```

Request body:

```json
{
    "prompt": "Explain artificial intelligence in simple words."
}
```

Optional authentication header:

```http
X-API-Key: your_team_api_key
```

Example response:

```json
{
    "provider": "Groq",
    "model": "groq/openai/gpt-oss-20b",
    "actual_model": "openai/gpt-oss-20b",
    "answer": "Artificial intelligence enables machines to perform tasks that normally require human intelligence.",
    "latency": 7.64,
    "fallback_used": true,
    "failed_attempts": [
        {
            "provider": "Gemini",
            "error": "Timeout"
        }
    ],
    "remaining_tokens": 2,
    "rate_limit_capacity": 3,
    "team": "Guest",
    "role": "guest"
}
```

The response above is illustrative. Actual model names, responses, latency, and remaining capacity may vary.

### Health Check

```http
GET /health
```

Response:

```json
{
    "status": "healthy"
}
```

This endpoint confirms that the FastAPI application is responding. It does not independently verify every external LLM provider.

### Analytics

```http
GET /analytics
```

Returns:

- Total logged requests
- Successful requests
- Failed requests
- Average latency
- Total fallbacks
- Success rate
- Provider counts
- Recent request history

### HTTP Status Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Successful request |
| 401 | Invalid API key |
| 422 | Invalid request body |
| 429 | Rate limit exceeded |
| 502 | Gateway or provider routing failure |
| 503 | Rate limiter unavailable |

---

## Database Design

The project uses PostgreSQL with SQLAlchemy ORM.

### Teams Table

Stores team-related information, including:

- Team ID
- Team name
- Total requests
- Creation timestamp

### Request Logs Table

Stores request metadata, including:

- Request ID
- Team ID
- User role
- Selected provider
- Model name
- Response latency
- Fallback status
- Request status
- Creation timestamp

The schema also contains reserved budget and cost fields. Active budget management and cost calculation are not implemented in the current version.

---

## Testing

### Rate Limiter Testing

```bash
docker compose exec app python test_rate_limiter.py
```

Verifies token consumption and rate limit enforcement.

### Fallback Routing Testing

```bash
docker compose exec app python test_fallback.py
```

Tests routing behavior when primary providers are unavailable or their circuits are blocked.

### Redis Health Check

```bash
docker compose exec redis redis-cli ping
```

Expected output:

```text
PONG
```

### PostgreSQL Health Check

```bash
docker compose exec postgres pg_isready -U routellm -d routellm
```

### View Stored Request Logs

```bash
docker compose exec postgres psql -U routellm -d routellm -c "SELECT id, role, provider, latency, fallback_used, status FROM request_logs;"
```

### Observed Development Test Results

| Test Scenario | Observed Result |
|---------------|-----------------|
| Primary provider available | Gemini returned a response |
| Gemini timeout | Request redirected to Groq |
| Gemini and Groq circuits blocked | OpenRouter returned a response |
| Circuit breaker activated | Unavailable provider skipped |
| Guest rate limit exceeded | Additional requests blocked |
| Request logging | Metadata stored in PostgreSQL |

One observed double-fallback test completed in approximately 4.48 seconds.

These are individual development test results, not production performance benchmarks.

---

## Useful Docker Commands

Start the application:

```bash
docker compose up -d
```

Stop the application:

```bash
docker compose down
```

Rebuild after code changes:

```bash
docker compose up -d --build
```

Check container status:

```bash
docker compose ps
```

View application logs:

```bash
docker compose logs -f app
```

Restart the application:

```bash
docker compose restart app
```

---

## Security Considerations

- API keys are stored in environment variables.
- The .env file is excluded from version control.
- Team API keys are validated by the backend.
- Redis controls excessive incoming requests.
- Request body validation is implemented using Pydantic.
- Prompt and response contents are not stored in the analytics database.
- The application is configured for local access.
- Database credentials are intended for local development only.

Before public deployment, additional security measures such as HTTPS, stronger access controls, secret management, and protected analytics endpoints should be implemented.

---

## Current Limitations

- The project currently runs in a local development environment.
- Free-tier LLM providers have usage restrictions.
- External provider availability is not guaranteed.
- Circuit breaker state is maintained in application memory.
- Analytics are designed for small-scale usage.
- Authentication and analytics access controls require further development before public deployment.
- Request journey animations visualize completed routing results rather than streaming live backend events.
- Requests rejected during authentication or rate limiting are not included in the current routing analytics.
- Chaos Lab experiments are simulations.

---

## Future Scope

Potential future improvements include:

- Cloud deployment
- Additional LLM provider integrations
- Latency-based provider selection
- Intelligent model selection
- Distributed circuit breaker state
- Real-time request streaming
- Response caching
- Advanced team management
- Cost-aware routing
- Production-grade monitoring
- Horizontal scaling

These features are proposed enhancements and are not part of the current implementation.

---

## Real-World Applications

RouteLLM can serve as a foundation for:

- AI-powered chatbots
- Generative AI applications
- AI coding assistants
- AI customer support systems
- Enterprise AI platforms
- AI agents
- Retrieval-Augmented Generation applications
- Multi-provider AI infrastructure

---

## What I Learned

Through the development of RouteLLM Atlas, I gained practical experience in:

- Integrating multiple LLM APIs
- Developing REST APIs using FastAPI
- Designing fault-tolerant AI systems
- Implementing automatic fallback mechanisms
- Understanding circuit breaker design patterns
- Implementing Redis-based rate limiting
- Working with PostgreSQL and SQLAlchemy
- Managing environment variables and API keys
- Containerizing applications using Docker
- Building interactive frontend dashboards
- Monitoring AI application performance
- Testing and debugging backend infrastructure

---

## Author

**Swara Prabhune**

Information Technology Engineering Student

Interests: Artificial Intelligence, Generative AI, AI Engineering,
Backend Development and AI Infrastructure.

---

## Project Status

Local functional prototype.

RouteLLM Atlas demonstrates how multiple AI providers can be integrated
into a unified, fault-tolerant gateway using modern backend engineering
and infrastructure technologies.

---

### RouteLLM Atlas

**One gateway. Infinite possibilities.**

Built for reliability. Designed for developers.