"""The candidate profile: the only facts the AI is allowed to use."""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from pydantic import BaseModel, ConfigDict

PROFILE_PATH = Path(__file__).with_name("profile.json")


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Contact(Strict):
    email: str
    linkedin: str
    github: str
    leetcode: str


class Education(Strict):
    id: str
    school: str
    degree: str
    cgpa: str
    expected_graduation: str
    location: str
    coursework: list[str]


class Experience(Strict):
    id: str
    company: str
    role: str
    type: str
    period: str | None
    location: str
    facts: list[str]
    stack: list[str]


class Project(Strict):
    id: str
    name: str
    full_name: str
    summary: str
    area: str
    repos: dict[str, str]
    facts: list[str]
    stack: list[str]
    note: str = ""  # only the AI reads this, to keep it from claiming too much


class Award(Strict):
    id: str
    title: str
    detail: str


class Profile(Strict):
    name: str
    short_name: str
    headline: str
    location: str
    summary: str
    open_to: str
    contact: Contact
    education: list[Education]
    experience: list[Experience]
    projects: list[Project]
    skills: dict[str, list[str]]
    awards: list[Award]

    def source_ids(self) -> list[str]:
        """Ids of everything that can prove a skill."""
        return [x.id for x in (*self.experience, *self.projects, *self.education, *self.awards)]

    def skill_evidence(self) -> dict[str, list[str]]:
        """Each skill with the projects and jobs that used it. An empty list means it is only listed."""
        used = [(e.company, e.stack) for e in self.experience] + [(p.name, p.stack) for p in self.projects]
        return {s: [name for name, stack in used if s in stack] for group in self.skills.values() for s in group}

    def facts_by_code(self) -> dict[str, str]:
        """Every fact under a short code, so the AI can point at one instead of rewording it."""
        out = {f"{x.id}.{i}": f"{x.company}: {f}" for x in self.experience for i, f in enumerate(x.facts, 1)}
        out |= {f"{p.id}.{i}": f"{p.name}: {f}" for p in self.projects for i, f in enumerate(p.facts, 1)}
        out |= {e.id: f"{e.degree} at {e.school}, CGPA {e.cgpa}." for e in self.education}
        return out | {a.id: f"{a.title}. {a.detail}" for a in self.awards}

    def id_of(self, name: str) -> str:
        """The id behind a company or project name."""
        return next((x.id for x in (*self.experience, *self.projects) if name in (getattr(x, "company", ""), getattr(x, "name", ""))), "skills")

    def as_text(self, codes: bool = False) -> str:
        """The whole profile as compact text for the model. `codes` puts each fact's code in front of it."""
        c = self.contact
        out = [
            f"Name: {self.name} (goes by {self.short_name})",
            f"Headline: {self.headline}",
            f"Based in: {self.location}",
            f"Summary: {self.summary}",
            f"Open to: {self.open_to}",
            f"Contact: email {c.email} | LinkedIn {c.linkedin} | GitHub {c.github} | LeetCode {c.leetcode}",
            "\nEDUCATION",
        ]
        for e in self.education:
            out.append(
                f"[{e.id}] {e.degree}, {e.school}, {e.location}. CGPA {e.cgpa}. "
                f"Expected graduation: {e.expected_graduation}. Coursework: {', '.join(e.coursework)}."
            )
        out.append("\nEXPERIENCE")
        for x in self.experience:
            area = " Android work." if "Android SDK" in x.stack else ""
            out.append(f"[{x.id}] {x.role} at {x.company} ({x.type}), {x.location}, {x.period or 'dates not given'}.{area}")
            out += [f"  - ({x.id}.{i}) {f}" if codes else f"  - {f}" for i, f in enumerate(x.facts, 1)]
        out.append("\nPROJECTS")
        for p in self.projects:
            repos = ", ".join(f"{k} {v}" for k, v in p.repos.items())
            out.append(f"[{p.id}] {p.name} ({p.area}): {p.full_name}. Code: {repos}")
            out += [f"  - ({p.id}.{i}) {f}" if codes else f"  - {f}" for i, f in enumerate(p.facts, 1)]
            if p.note:
                out.append(f"  Note: {p.note}")
        out.append("\nAWARDS")
        out += [f"[{a.id}] {a.title}. {a.detail}" for a in self.awards]
        evidence = self.skill_evidence()
        out.append("\nSKILLS WITH PROOF (and where I used them)")
        for group, skills in self.skills.items():
            shown = [f"{s} ({', '.join(evidence[s])})" for s in skills if evidence[s]]
            if shown:
                out.append(f"{group}: {'; '.join(shown)}")
        out.append("SKILLS WITHOUT PROOF (on my resume, but no project or job above shows them): "
                   + ", ".join(s for s, used in evidence.items() if not used))
        return "\n".join(out)


@lru_cache
def get_profile() -> Profile:
    return Profile.model_validate(json.loads(PROFILE_PATH.read_text(encoding="utf-8")))
