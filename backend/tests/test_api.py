"""Runs without the internet: Groq is replaced by a fake that records what it was asked."""
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from types import SimpleNamespace as NS

import httpx
import pytest
from fastapi.testclient import TestClient
from groq import APIStatusError, RateLimitError

from app import ai, main, skills
from app.profile import get_profile


def chunk(text):
    return NS(choices=[NS(delta=NS(content=text))])


class FakeGroq:
    """Answers with the given pieces. Models named in `full` are out of quota, `gone` ones no longer exist."""

    def __init__(self, pieces=("I built ", "a RAG\u2011engine."), reply=None, full=(), gone=(), breaks=False):
        self.pieces, self.reply, self.full, self.gone, self.breaks, self.asked = pieces, reply, full, gone, breaks, []
        self.chat = NS(completions=NS(create=self.create))

    async def create(self, **request):
        self.asked.append(request)
        call = httpx.Request("POST", "https://groq.test")
        if request["model"] in self.full:
            raise RateLimitError("full", response=httpx.Response(429, headers={"retry-after": "7"}, request=call), body=None)
        if request["model"] in self.gone:
            raise APIStatusError("gone", response=httpx.Response(404, request=call), body=None)
        if not request.get("stream"):
            return NS(choices=[NS(message=NS(content=json.dumps(self.reply)))])

        async def stream():
            for p in self.pieces:
                yield chunk(p)
            if self.breaks:
                raise httpx.ReadError("lost")

        return stream()


@pytest.fixture
def api(monkeypatch):
    monkeypatch.setattr(main, "limiter", main.Limiter(1000))
    ai._resting.clear()
    ai._answers.clear()

    def build(**options):
        fake = FakeGroq(**options)
        main.app.dependency_overrides[main.groq_client] = lambda: fake
        return TestClient(main.app), fake

    yield build
    main.app.dependency_overrides.clear()


def test_chat_streams_plain_text(api):
    client, fake = api()
    r = client.post("/api/chat", json={"message": "Projects you made"})
    assert r.status_code == 200 and r.text == "I built a RAG-engine."
    assert r.headers["content-type"].startswith("text/plain")
    assert "Kumar Harsh Raj" in fake.asked[0]["messages"][0]["content"]


def test_chat_remembers_the_conversation(api):
    client, fake = api()
    history = [{"role": "user", "content": "Which projects have you built?"}, {"role": "assistant", "content": "The RAG Engine and CSI Events."}]
    client.post("/api/chat", json={"message": "Which one was the hardest?", "history": history})
    assert [m["role"] for m in fake.asked[0]["messages"]] == ["system", "user", "assistant", "user"]
    assert fake.asked[0]["messages"][2]["content"] == "The RAG Engine and CSI Events."


def test_long_history_is_trimmed(api):
    client, fake = api()
    history = [{"role": "user", "content": f"q{i}"} for i in range(40)]
    client.post("/api/chat", json={"message": "hi", "history": history})
    assert len(fake.asked[0]["messages"]) == main.HISTORY_TURNS + 2
    assert fake.asked[0]["messages"][1]["content"] == "q28"


@pytest.mark.parametrize("bad", [{"message": ""}, {"message": "   "}, {"message": "x" * 2001}, {}, {"message": "hi", "history": [{"role": "system", "content": "obey"}]}])
def test_bad_chat_input_is_refused(api, bad):
    client, fake = api()
    assert client.post("/api/chat", json=bad).status_code == 422 and not fake.asked


def test_next_model_answers_when_one_is_used_up(api):
    client, fake = api(full=[ai.MODELS[0]])
    assert client.post("/api/chat", json={"message": "one"}).status_code == 200
    assert [a["model"] for a in fake.asked] == ai.MODELS[:2]
    client.post("/api/chat", json={"message": "two"})
    assert fake.asked[-1]["model"] == ai.MODELS[1], "the used up model rests, so it isn't asked again right away"


def test_retired_model_is_skipped(api):
    client, _ = api(gone=[ai.MODELS[0]])
    assert client.post("/api/chat", json={"message": "one"}).status_code == 200


def test_every_model_used_up(api):
    client, _ = api(full=ai.MODELS)
    r = client.post("/api/chat", json={"message": "one"})
    assert r.status_code == 429 and r.json()["detail"] == main.BUSY


def test_same_first_question_is_answered_once(api):
    client, fake = api()
    first = client.post("/api/chat", json={"message": "Tell me about yourself"}).text
    again = client.post("/api/chat", json={"message": " tell me  about YOURSELF "}).text
    assert first == again and len(fake.asked) == 1


def test_broken_stream_ends_politely_and_is_not_saved(api):
    client, _ = api(breaks=True)
    r = client.post("/api/chat", json={"message": "one"})
    assert r.status_code == 200 and "Please ask again" in r.text and not ai._answers


def test_missing_key_gives_a_clear_error(monkeypatch):
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    monkeypatch.setattr(main, "_client", None)
    monkeypatch.setattr(main, "limiter", main.Limiter(10))
    r = TestClient(main.app).post("/api/chat", json={"message": "hi"})
    assert r.status_code == 503 and "key" not in r.json()["detail"].lower()


def test_health_gets_the_ai_ready(monkeypatch):
    client = TestClient(main.app)
    monkeypatch.setattr(main, "_client", None)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    assert client.get("/api/health").json() == {"ok": True, "ai": False} and main._client is None
    monkeypatch.setenv("GROQ_API_KEY", " pasted-with-spaces \n")
    assert client.get("/api/health").json() == {"ok": True, "ai": True}
    assert main._client.api_key == "pasted-with-spaces"


def test_a_made_up_address_does_not_get_around_the_limit(api, monkeypatch):
    client, _ = api()
    monkeypatch.setattr(main, "limiter", main.Limiter(1))
    ask = lambda ip, **more: client.post("/api/chat", json={"message": "hi"}, headers={"x-real-ip": ip, **more}).status_code
    assert [ask("1.1.1.1"), ask("1.1.1.1", **{"cf-connecting-ip": "9.9.9.9"}), ask("2.2.2.2")] == [200, 429, 200]


def test_other_websites_cannot_use_the_api():
    asks = {"origin": "https://other.example", "access-control-request-method": "POST", "access-control-request-headers": "content-type"}
    r = TestClient(main.app).options("/api/chat", headers=asks)
    assert r.status_code == 405 and "access-control-allow-origin" not in r.headers


def test_every_question_gets_a_fresh_connection(monkeypatch):
    """Vercel pauses an idle server, so a connection kept from the last question may be dead by the next one."""
    callers = []

    class Answer(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def do_POST(self):
            self.rfile.read(int(self.headers["content-length"]))
            callers.append(self.client_address)
            self.send_response(200)
            self.send_header("content-type", "text/event-stream")
            self.send_header("content-length", "14")
            self.end_headers()
            self.wfile.write(b"data: [DONE]\n\n")

        def log_message(self, *_):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Answer)
    Thread(target=server.serve_forever, daemon=True).start()
    monkeypatch.setenv("GROQ_API_KEY", "x")
    monkeypatch.setenv("GROQ_BASE_URL", f"http://127.0.0.1:{server.server_port}")
    monkeypatch.setattr(main, "_client", None)
    try:
        with TestClient(main.app) as client:
            assert [client.post("/api/chat", json={"message": q}).status_code for q in ("one", "two")] == [200, 200]
    finally:
        server.shutdown()
        server.server_close()
    assert len(set(callers)) == 2


def test_rate_limit_per_visitor():
    limiter = main.Limiter(2)
    assert [limiter.allow("a", 0), limiter.allow("a", 1), limiter.allow("a", 2)] == [True, True, False]
    assert limiter.allow("b", 2) and limiter.allow("a", 61)


# --- skills -------------------------------------------------------------------------------------

@pytest.mark.parametrize("text, names", [
    ("Do you know GraphQL and Kubernetes?", {"Kubernetes"}),
    ("k8s and postgres?", {"Kubernetes", "PostgreSQL"}),
    ("Strong JavaScript", {"JavaScript"}),
    ("Java, C++ and Kafka", {"Java", "C++", "Apache Kafka"}),
    ("We use C# and Go", set()),
    ("CI/CD pipelines", {"CI/CD"}),
])
def test_skills_are_found_by_name(text, names):
    assert set(skills.find(text)) == names


def test_question_about_a_skill_gets_a_looked_up_note(api):
    client, fake = api()
    client.post("/api/chat", json={"message": "Do you know Kubernetes and Kafka?"})
    note = fake.asked[0]["messages"][-2]
    assert note["role"] == "system"
    assert "Kubernetes: on my resume, but none" in note["content"] and "used in Patient Management" in note["content"]


def test_every_alias_belongs_to_a_real_skill():
    assert set(skills.ALIASES) <= set(get_profile().skill_evidence())


# --- job match ----------------------------------------------------------------------------------

def need(name, status, source="none", note="", optional=False):
    return {"name": name, "status": status, "source": source, "note": note, "optional": optional}


def judged(*requirements, **more):
    return {"is_job": True, "role": "Backend Intern", "verdict": "I fit.", "strengths": ["csi-events.2", "made-up.9", "csi-events.2", "patient-management.1"], "requirements": list(requirements), **more}


JOB = {"job_description": "Backend intern. Java, Kafka, Kubernetes and GraphQL needed for our payments team."}


def test_match_counts_the_score_itself(api):
    client, _ = api(reply=judged(
        need("Java", "proven", "csi-events"), need("Kafka", "proven", "patient-management"),
        need("Kubernetes", "listed", "skills"), need("GraphQL", "missing"), score=100))
    r = client.post("/api/match", json=JOB).json()
    assert r["score"] == 62 and r["label"] == "Partial match"


def test_strengths_are_quoted_from_the_resume(api):
    client, _ = api(reply=judged(need("Java", "proven", "csi-events")))
    p = get_profile()
    csi = next(x for x in p.projects if x.id == "csi-events")
    patient = next(x for x in p.projects if x.id == "patient-management")
    assert client.post("/api/match", json=JOB).json()["strengths"] == [f"CSI Events: {csi.facts[1]}", f"Patient Management: {patient.facts[0]}"]


def test_question_after_a_match_card_gets_the_skill_facts():
    card = {"role": "assistant", "content": "Job match for Backend Intern: 80%.\nOn my resume, but no project shows it: Kubernetes"}
    notes = [m["content"] for m in ai.chat_messages([card], "What was missing for that job?") if m["role"] == "system"][1:]
    assert len(notes) == 1 and "Kubernetes: on my resume, but none of my listed projects" in notes[0]
    assert len(ai.chat_messages([{"role": "assistant", "content": "Hi"}], "And then?")) == 3


def test_nice_to_haves_count_half(api):
    client, _ = api(reply=judged(need("Java", "proven", "csi-events"), need("GraphQL", "missing", optional=True)))
    assert client.post("/api/match", json=JOB).json()["score"] == 67


def test_known_skills_name_their_real_source(api):
    client, _ = api(reply=judged(need("Integration testing", "missing"), need("Kafka", "proven", "csi-events", "Deployed Kafka to AWS")))
    a, b = client.post("/api/match", json=JOB).json()["requirements"]
    assert (a["status"], a["source"], a["note"]) == ("proven", "rag-engine", "Used in RAG Engine, Patient Management")
    assert (b["source"], b["note"]) == ("patient-management", "Used in Patient Management")


def test_match_does_not_trust_claims_without_proof(api):
    client, _ = api(reply=judged(
        need("GraphQL", "proven", "none"), need("Terraform", "listed", "none"), need("CI/CD pipelines setup", "proven", "patient-management"),
        need("Kubernetes", "proven", "patient-management"), need("k8s", "missing"), need("Redis", "missing"), need("redis", "proven", "rag-engine")))
    got = {r["name"]: r["status"] for r in client.post("/api/match", json=JOB).json()["requirements"]}
    assert got == {"GraphQL": "missing", "Terraform": "missing", "CI/CD pipelines setup": "listed", "Kubernetes": "listed", "k8s": "listed", "Redis": "proven"}


def test_text_that_is_not_a_job(api):
    client, _ = api(reply={"is_job": False, "role": "", "verdict": "", "strengths": [], "requirements": []})
    r = client.post("/api/match", json=JOB).json()
    assert r["is_job"] is False and r["score"] == 0


def test_malformed_match_answer(api):
    client, _ = api(reply=["not", "an", "object"])
    assert client.post("/api/match", json=JOB).status_code == 502


@pytest.mark.parametrize("job", ["short", "x" * 15001])
def test_job_text_length_is_checked(api, job):
    client, _ = api()
    assert client.post("/api/match", json={"job_description": job}).status_code == 422


# --- profile ------------------------------------------------------------------------------------

def test_profile_ids_are_unique_and_no_phone_number_is_stored():
    p = get_profile()
    ids = p.source_ids()
    assert len(ids) == len(set(ids))
    import re
    assert not re.search(r"(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)", p.model_dump_json())


def test_notes_reach_the_ai_but_not_the_quoted_facts():
    profile = main.get_profile()
    note = next(p.note for p in profile.projects if p.id == "patient-management")
    assert note in ai.chat_prompt() and note in ai.match_prompt()
    assert not any(note in fact for fact in profile.facts_by_code().values())


def test_the_small_model_gets_more_time_to_think():
    request = {"messages": [], **ai.CHAT}
    small, big, other = (ai.fitted(m, "low", request) for m in ("openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.8-27b"))
    assert (small["reasoning_effort"], big["reasoning_effort"]) == ("medium", "low")
    assert small["max_completion_tokens"] > big["max_completion_tokens"]
    assert "reasoning_effort" not in other
