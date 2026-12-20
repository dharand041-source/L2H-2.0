"""
Sliding-window in-process rate limiter for FastAPI routes (uses RATE_LIMIT_MAX_REQUESTS_PER_MINUTE).
"""

from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict, Tuple

from fastapi import HTTPException, Request

from app.core.config import settings

_LOCK = threading.Lock()
_BUCKETS: Dict[str, Deque[float]] = defaultdict(deque)


def _client_key(request: Request, scope: str) -> str:
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    host = forwarded or (request.client.host if request.client else "local")
    return f"{scope}:{host}"


def check_rate_limit(request: Request, scope: str = "global", max_requests: int | None = None) -> Tuple[int, int]:
    """
    Record a request in a 60-second sliding window and raise HTTP 429 if exceeded.
    Returns (remaining, limit).
    """
    limit = max_requests if max_requests is not None else max(10, int(settings.RATE_LIMIT_MAX_REQUESTS_PER_MINUTE or 120))
    now = time.monotonic()
    cutoff = now - 60.0
    key = _client_key(request, scope)

    with _LOCK:
        dq = _BUCKETS[key]
        while dq and dq[0] < cutoff:
            dq.popleft()
        if len(dq) >= limit:
            retry_after = max(1, int(60 - (now - dq[0])))
            raise HTTPException(
                status_code=429,
                detail=f"Rate limit exceeded ({limit} requests/min). Retry in {retry_after}s.",
                headers={"Retry-After": str(retry_after)},
            )
        dq.append(now)
        remaining = max(0, limit - len(dq))
        return remaining, limit


def reset_rate_limits(scope: str | None = None) -> None:
    """Clear in-memory rate-limit buckets (used by isolated automated tests)."""
    with _LOCK:
        if scope is None:
            _BUCKETS.clear()
        else:
            prefix = f"{scope}:"
            for k in [key for key in _BUCKETS if key.startswith(prefix)]:
                _BUCKETS.pop(k, None)
