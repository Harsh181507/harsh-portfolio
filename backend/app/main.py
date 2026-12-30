"""API for Harsh's portfolio. The Groq key stays here and never reaches the browser."""
from __future__ import annotations

import logging
import os
import time
from collections import deque
from collections.abc import AsyncIterator
from typing import Annotated, Literal

from dotenv import load_dotenv

load_dotenv()

from fastapi import Depends, FastAPI, HTTPException, Request  # noqa: E402
from fastapi.responses import StreamingResponse  # noqa: E402
from groq import APIError, AsyncGroq, RateLimitError  # noqa: E402
from pydantic import BaseModel, Field, field_validator  # noqa: E402

from . import ai  # noqa: E402
from .profile import get_profile  # noqa: E402

log = logging.getLogger("portfolio")
BUSY = "I'm getting a lot of questions right now. Please try again in a minute."
DOWN = "I can't reach my AI right now. Please try again in a moment."
HISTORY_TURNS = 12


class Limiter:
    """At most `limit` requests a minute from one address."""

    def __init__(self, limit: int, window: float = 60.0) -> None:
        self.limit, self.window = limit, window
        self.hits: dict[str, deque[float]] = {}

    def allow(self, who: str, now: float | None = None) -> bool:
        now = time.monotonic() if now is None else now
        if len(self.hits) > 5000:
            self.hits = {k: v for k, v in self.hits.items() if v and now - v[-1] < self.window}
        seen = self.hits.setdefault(who, deque())
        while seen and now - seen[0] >= self.window:
            seen.popleft()
        if len(seen) >= self.limit:
            return False
        seen.append(now)
        return True


limiter = Limiter(int(os.getenv("RATE_LIMIT_PER_MINUTE") or 20))


def rate_limit(request: Request) -> None:
    # Vercel always writes this header itself, so a visitor can't make up an address
    who = request.headers.get("x-real-ip") or (request.client.host if request.client else "unknown")
    if not limiter.allow(who):
        raise HTTPException(429, BUSY)


_client: AsyncGroq | None = None


def groq_key() -> str:
    return (os.getenv("GROQ_API_KEY") or "").strip()  # pasted by hand, so a space may come along


def groq_client() -> AsyncGroq:
    global _client
    if _client is None:
        if not groq_key():
            log.error("GROQ_API_KEY is not set")
            raise HTTPException(503, DOWN)
        # Vercel pauses an idle server. A connection kept open since the last question would be dead by the next one.
        fresh = {"Connection": "close"}
        _client = AsyncGroq(api_key=groq_key(), timeout=30, max_retries=0, default_headers=fresh)
    return _client


Groq = Annotated[AsyncGroq, Depends(groq_client)]


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=8000)


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[Turn] = Field(default_factory=list, max_length=60)

    @field_validator("message")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Type a question first.")
        return v.strip()


class MatchIn(BaseModel):
    job_description: str = Field(min_length=40, max_length=15000)


app = FastAPI(title="Harsh's portfolio API", docs_url=None, redoc_url=None, openapi_url=None)
get_profile()  # fail at start, not on the first question, if profile.json is broken


@app.get("/api/health")
def health() -> dict:
    """The site asks this as soon as it opens, so the server is up and ready before the first question."""
    ready = bool(groq_key())
    if ready:
        groq_client()
    return {"ok": True, "ai": ready}


@app.post("/api/chat", dependencies=[Depends(rate_limit)])
async def chat(body: ChatIn, client: Groq) -> StreamingResponse:
    history = [{"role": t.role, "content": t.content[:4000]} for t in body.history[-HISTORY_TURNS:] if t.content.strip()]
    try:
        pieces = await ai.stream_chat(client, history, body.message)
    except RateLimitError as e:
        raise HTTPException(429, BUSY) from e
    except APIError as e:
        log.warning("chat failed: %s", type(e).__name__)
        raise HTTPException(502, DOWN) from e

    async def relay() -> AsyncIterator[str]:
        try:
            async for text in pieces:
                yield text
        except Exception as e:  # the answer has already started, so finish it politely
            log.warning("stream broke: %s", type(e).__name__)
            yield "\n\nMy connection dropped there. Please ask again."

    return StreamingResponse(
        relay(),
        media_type="text/plain; charset=utf-8",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )


@app.post("/api/match", dependencies=[Depends(rate_limit)])
async def match(body: MatchIn, client: Groq) -> ai.MatchResult:
    try:
        return await ai.match_job(client, body.job_description.strip())
    except RateLimitError as e:
        raise HTTPException(429, BUSY) from e
    except (APIError, ValueError) as e:  # ValueError covers a malformed model answer
        log.warning("match failed: %s", type(e).__name__)
        raise HTTPException(502, DOWN) from e
