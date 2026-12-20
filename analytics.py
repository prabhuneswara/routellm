from database import SessionLocal
from models import RequestLog


def get_analytics():

    db = SessionLocal()

    try:

        logs = db.query(RequestLog).all()

        total_requests = len(logs)

        successful = [
            log for log in logs
            if log.status == "success"
        ]

        successful_requests = len(successful)

        failed_requests = (
            total_requests - successful_requests
        )

        average_latency = (
            sum(log.latency for log in successful)
            / successful_requests
            if successful_requests else 0
        )

        total_fallbacks = sum(
            1 for log in successful
            if log.fallback_used
        )

        success_rate = (
            successful_requests / total_requests * 100
            if total_requests else 0
        )

        provider_counts = {
            "gemini": 0,
            "groq": 0,
            "openrouter": 0
        }

        for log in successful:

            if log.provider:

                provider = log.provider.lower()

                if provider in provider_counts:

                    provider_counts[provider] += 1

        recent_logs = (
            db.query(RequestLog)
            .order_by(RequestLog.id.desc())
            .limit(20)
            .all()
        )

        history = []

        for log in recent_logs:

            history.append({
                "id": log.id,
                "role": log.role,
                "provider": log.provider,
                "model": log.model,
                "latency": log.latency,
                "fallback_used": log.fallback_used,
                "status": log.status,
                "created_at": log.created_at.isoformat()
            })

        return {
            "total_requests": total_requests,
            "successful_requests": successful_requests,
            "failed_requests": failed_requests,
            "average_latency": round(average_latency, 2),
            "total_fallbacks": total_fallbacks,
            "success_rate": round(success_rate, 2),
            "provider_counts": provider_counts,
            "history": history
        }

    finally:

        db.close()