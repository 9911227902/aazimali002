from __future__ import annotations

from typing import Any
from render import TaskContext, Workflows

app = Workflows()


def _normalise(value: Any) -> str:
    if isinstance(value, list):
        return " ".join(str(item) for item in value).lower()
    return str(value or "").lower()


@app.task(name="evaluate_candidate", timeout_seconds=300)
def evaluate_candidate(
    ctx: TaskContext,
    candidate: dict[str, Any],
    scorecard: dict[str, Any],
) -> dict[str, Any]:
    """
    Evidence-led starter evaluator.

    scorecard.criteria: [{name, weight, required, evidence_keywords}]
    candidate: {name, location, resume_text, skills, experience_years}
    """
    criteria = scorecard.get("criteria", [])
    if not isinstance(criteria, list) or not criteria:
        raise ValueError("scorecard.criteria must be a non-empty list")

    evidence_text = " ".join(
        [
            _normalise(candidate.get("resume_text")),
            _normalise(candidate.get("skills")),
            _normalise(candidate.get("experience")),
        ]
    )
    total_weight = 0.0
    earned = 0.0
    findings = []
    missing_required = []

    for criterion in criteria:
        name = str(criterion.get("name", "Unnamed criterion"))
        weight = float(criterion.get("weight", 0))
        required = bool(criterion.get("required", False))
        keywords = criterion.get("evidence_keywords", [])
        if weight < 0:
            raise ValueError(f"Criterion weight cannot be negative: {name}")
        if not isinstance(keywords, list) or not keywords:
            raise ValueError(f"Criterion '{name}' needs evidence_keywords")

        matched = [str(k) for k in keywords if str(k).lower() in evidence_text]
        # This is a transparent keyword signal, not semantic/technical validation.
        ratio = len(matched) / len(keywords)
        points = weight * ratio
        total_weight += weight
        earned += points

        supported = bool(matched)
        if required and not supported:
            missing_required.append(name)
        findings.append(
            {
                "criterion": name,
                "weight": weight,
                "points": round(points, 2),
                "matched_evidence_terms": matched,
                "required": required,
                "evidence_status": "keyword_signal_found" if supported else "not_found",
            }
        )

    score = round((earned / total_weight) * 100, 1) if total_weight else 0.0
    return {
        "candidate_name": candidate.get("name", "Not provided"),
        "candidate_location": candidate.get("location", "Not provided"),
        "score": score,
        "missing_required_criteria": missing_required,
        "criteria_findings": findings,
        "pipeline_recommendation": "recruiter_review_required",
        "limitations": [
            "Keyword matches are screening signals only; they do not prove proficiency.",
            "Validate dates, employment history, location/onsite availability, work authorization, and technical depth with a human reviewer.",
            "Do not reject or advance a candidate solely from this automated score.",
        ],
        "outreach_sent": False,
        "client_name_disclosed": False,
    }


if __name__ == "__main__":
    app.start()
