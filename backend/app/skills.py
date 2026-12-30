"""Looks skills up in the profile by name, so the AI never has to remember whether one is on the resume."""
from __future__ import annotations

import re
from functools import lru_cache

from .profile import get_profile

# Other ways people write a skill that the profile names differently
ALIASES: dict[str, list[str]] = {
    "Apache Kafka": ["kafka"],
    "Spring Boot": ["springboot", "spring framework"],
    "REST APIs": ["rest", "rest api", "restful", "restful api", "restful apis", "rest services"],
    "Microservices": ["microservice", "microservices architecture"],
    "PostgreSQL": ["postgres", "postgre"],
    "Kubernetes": ["k8s"],
    "JavaScript": ["js"],
    "TypeScript": ["ts"],
    "C++": ["cpp"],
    "Android SDK": ["android", "android development"],
    "Jetpack Compose": ["compose"],
    "Coroutines": ["kotlin coroutines"],
    "Flow": ["kotlin flow", "stateflow"],
    "Room": ["room database"],
    "Vector Databases (Qdrant)": ["vector database", "vector databases", "vector db", "vector search", "qdrant"],
    "LLMs": ["llm", "large language models"],
    "RAG": ["retrieval augmented generation", "retrieval-augmented generation"],
    "Reranking": ["rerank", "reranker"],
    "CI/CD": ["ci cd", "cicd", "ci/cd pipelines", "continuous integration", "continuous delivery"],
    "GitHub Actions": ["github action"],
    "Data Structures & Algorithms": ["dsa", "data structures", "algorithms", "data structures and algorithms"],
    "OOP": ["object oriented programming", "object-oriented programming", "oops"],
    "Unit Testing": ["unit tests", "unit test", "integration tests", "integration testing", "testing", "automated tests"],
    "Code Reviews": ["code review"],
    "NoSQL": ["no-sql"],
    "Material Design": ["material 3", "material ui for android"],
}


def _norm(text: str) -> str:
    return " ".join(text.lower().split())


@lru_cache
def _table() -> list[tuple[str, re.Pattern[str], set[str]]]:
    rows = []
    for skill in get_profile().skill_evidence():
        names = {_norm(skill), *ALIASES.get(skill, [])}
        # letters, digits, + and # belong to a name, so "java" is not found in "javascript", or "c" in "c++"
        alternatives = "|".join(re.escape(n) for n in sorted(names, key=len, reverse=True))
        rows.append((skill, re.compile(rf"(?<![\w+#]){alternatives and f'(?:{alternatives})'}(?![\w+#])"), names))
    return rows


def find(text: str) -> dict[str, list[str]]:
    """Every profile skill named in the text, with the places it was used."""
    low, evidence = _norm(text), get_profile().skill_evidence()
    return {skill: evidence[skill] for skill, pattern, _ in _table() if pattern.search(low)}


def exact(name: str) -> str | None:
    """The profile skill this name stands for, if it is nothing but that skill."""
    key = _norm(name)
    return next((skill for skill, _, names in _table() if key in names), None)


def checked_facts(text: str) -> str:
    """A short note for the model about the skills in a question."""
    lines = [
        f"- {skill}: on my resume, used in {', '.join(used)}." if used
        else f"- {skill}: on my resume, but none of my listed projects or jobs show it."
        for skill, used in find(text).items()
    ]
    if not lines:
        return ""
    return "Looked up just now for the visitor's question (trust this over your memory):\n" + "\n".join(lines[:14])
