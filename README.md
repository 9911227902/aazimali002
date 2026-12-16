# Recruitment Agent Workflow — starter

This repository contains the first deployable Render Workflows component for a technical recruiting workflow.

## Current capability

- Registers an `evaluate_candidate` Render task.
- Accepts a candidate profile and a role scorecard as JSON.
- Produces a transparent, keyword-based evidence summary and weighted score.
- Flags missing required criteria.
- Returns a recruiter-review recommendation; it does not make hiring decisions.

## Not connected / not enabled yet

- Candidate sourcing (LinkedIn, job boards, or other databases)
- Apollo enrichment
- Gmail, LinkedIn, SMS, or other outbound messaging
- Ceipal or another ATS
- Automated daily target of 50 unique profiles per requisition
- Scheduled recurring runs and daily reporting

No candidate outreach is sent by this starter. Client identity is not included in candidate-facing messages because no outreach function exists yet.

## Deploy on Render

- Runtime: Python
- Build command: `pip install -r requirements.txt`
- Start command: `python main.py`
- Python 3.11 or later; dependency: `render>=1.7.0`

## Input contract

Example scorecard:

```json
{
  "criteria": [
    {
      "name": "Python",
      "weight": 30,
      "required": true,
      "evidence_keywords": ["python", "pandas", "fastapi"]
    },
    {
      "name": "Robotics simulation",
      "weight": 40,
      "required": true,
      "evidence_keywords": ["mujoco", "isaac sim", "gazebo"]
    },
    {
      "name": "C++",
      "weight": 30,
      "required": false,
      "evidence_keywords": ["c++", "modern c++"]
    }
  ]
}
```

Candidate object fields can include `name`, `location`, `resume_text`, `skills`, and `experience`.

## Important scoring note

The starter checks literal keyword presence only. It is not an LLM assessment, does not infer missing qualifications, and must not be used as an automatic rejection or hiring decision. A recruiter should validate evidence against the full JD and scorecard.

## Next integration steps

Connect approved sourcing/enrichment/ATS providers through their supported APIs or plugins, store credentials as Render environment secrets (never commit secrets), add deduplication and consent/opt-out controls, then add human-approved outreach with the required client-name disclosure rule.
