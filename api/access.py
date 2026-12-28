"""Single-process local API policy. Set a project ID to require signed ID tokens."""

import os
import time
from collections import OrderedDict, deque
from threading import Lock
from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool


class Quota:
    def __init__(self, limit=60):
        self.limit = limit
        self.clients = OrderedDict()
        self.lock = Lock()

    def accept(self, key, now):
        with self.lock:
            entries = self.clients.setdefault(key, deque())
            self.clients.move_to_end(key)
            while len(self.clients) > 4096:
                self.clients.popitem(last=False)
            while entries and entries[0] <= now - 60:
                entries.popleft()
            if len(entries) >= self.limit:
                return False
            entries.append(now)
            return True


quota = Quota(int(os.getenv("THAW_RATE_LIMIT", "60")))
project = os.getenv("THAW_FIREBASE_PROJECT_ID", "").strip()


def verify(token, audience):
    from google.auth.transport.requests import Request as GoogleRequest
    from google.oauth2.id_token import verify_firebase_token

    def fetch(url, **kwargs):
        return GoogleRequest()(url, **{**kwargs, "timeout": 5})

    claims = verify_firebase_token(
        token, fetch, audience=audience, clock_skew_in_seconds=0
    )
    now = time.time()
    uid = claims.get("sub")
    if (
        claims.get("iss") != f"https://securetoken.google.com/{audience}"
        or claims.get("aud") != audience
        or not isinstance(uid, str)
        or not 0 < len(uid) <= 128
        or not 0 < claims.get("auth_time", 0) <= now
        or not 0 < claims.get("iat", 0) <= now
        or claims.get("exp", 0) <= now
    ):
        raise ValueError("Invalid identity")
    return uid


async def protect(request: Request, call_next):
    if request.method == "POST":
        ip = request.client.host if request.client else "unknown"
        if not quota.accept(ip, time.monotonic()):
            return JSONResponse(
                {"detail": "Too many requests"}, 429, headers={"Retry-After": "60"}
            )
        header = request.headers.get("authorization", "")
        if project or header:
            scheme, _, token = header.partition(" ")
            if (
                not project
                or scheme.lower() != "bearer"
                or not token
                or len(token) > 8192
            ):
                return JSONResponse({"detail": "Authentication required"}, 401)
            try:
                request.state.uid = await run_in_threadpool(verify, token, project)
            except Exception:
                return JSONResponse({"detail": "Token could not be verified"}, 401)
    return await call_next(request)
