from __future__ import annotations

import re
from typing import List, Set

from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="ResuMatch AI Service", version="0.1.0")


class MatchRequest(BaseModel):
    resumeText: str = Field(min_length=20)
    jobDescriptionText: str = Field(min_length=20)


class MatchResponse(BaseModel):
    fitScore: int
    keywordCoverage: int
    matchedSkills: List[str]
    missingSkills: List[str]
    recommendations: List[str]


def tokenize(text: str) -> List[str]:
    normalized = re.sub(r"[^a-zA-Z0-9+#.\s]", " ", text.lower())
    return [token for token in normalized.split() if len(token) > 2]


def unique(tokens: List[str]) -> List[str]:
    seen: Set[str] = set()
    output: List[str] = []
    for token in tokens:
        if token not in seen:
            seen.add(token)
            output.append(token)
    return output


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "ai-service"}


@app.post("/keywords")
def keywords(payload: MatchRequest) -> dict:
    words = unique(tokenize(payload.jobDescriptionText))[:40]
    return {"keywords": words, "totalKeywords": len(words)}


@app.post("/score", response_model=MatchResponse)
def score(payload: MatchRequest) -> MatchResponse:
    resume_tokens = set(unique(tokenize(payload.resumeText)))
    job_tokens = unique(tokenize(payload.jobDescriptionText))

    matched = [token for token in job_tokens if token in resume_tokens]
    missing = [token for token in job_tokens if token not in resume_tokens]

    keyword_coverage = round((len(matched) / len(job_tokens)) * 100) if job_tokens else 0
    fit_score = min(100, round(keyword_coverage * 0.8 + len(matched) * 0.6))

    recommendations = [
        "Use metrics in at least 60% of experience bullets.",
        "Place top 8 role-specific skills near the top third of the resume.",
        "Align project descriptions with required tools and business outcomes.",
    ]

    return MatchResponse(
        fitScore=fit_score,
        keywordCoverage=keyword_coverage,
        matchedSkills=matched[:12],
        missingSkills=missing[:12],
        recommendations=recommendations,
    )
