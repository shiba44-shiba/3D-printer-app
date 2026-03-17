# ResuMatch AI

ResuMatch AI is an AI-powered resume builder and job matcher that helps users create highly targeted resumes, identify skill gaps, and improve application outcomes.

## Current Repository Status

This repository now includes a runnable MVP scaffold with:

1. Web app: React + Vite at apps/web
2. API service: Node.js + Express at apps/api
3. AI service: Python + FastAPI at apps/ai-service
4. Shared contracts: Type definitions at packages/shared-types

## Quick Start

1. Install JavaScript dependencies:

```bash
npm install
```

2. Install Python dependencies:

```bash
python3 -m pip install -r apps/ai-service/requirements.txt
```

3. Run all services in parallel:

```bash
npm run dev
```

4. Open the app:

```bash
http://localhost:5173
```

## Repository Structure

```text
apps/
	web/               # React frontend
	api/               # Express orchestration API
	ai-service/        # FastAPI NLP and scoring service
packages/
	shared-types/      # Shared request/response contracts
```

## UI/UX and Module Mapping (Implemented)

### Dashboard Tabs

1. Resume
2. Job Matches
3. Analytics
4. Learning
5. Applications

### Wizard Flow

1. Upload Resume
2. Add Job
3. AI Suggestions
4. Tailored Resume
5. Download/Apply

### Visual and Interaction Patterns

1. Match score feedback with bands and icons: fire, bolt, check.
2. Skill gap visuals with bars and pie summary.
3. Suggestion highlighting with add/fix color coding.
4. Click-to-edit suggestion rows and tooltip explanations.
5. Drag-and-drop resume area for quick text-based uploads.
6. Theme toggle and template style switcher.

### AI-Friendly Module Contract Map

| Module | Input | Endpoint | Output |
|---|---|---|---|
| Resume Parser | Resume text | POST /resume/parse | sections, detectedSkills, softSkills |
| Job Analyzer | Job description | POST /jobs/analyze | keywords, seniority |
| Match Scorer | Resume + Job | POST /match/score | fitScore, gap list, score band |
| Resume Tailor | Resume + Job | POST /resume/tailor | tailored summary, add/fix highlights |
| Keyword Density | Resume + Job | POST /keyword-density | underused/overused keyword states |
| Soft Skill Analyzer | Resume | POST /soft-skills/analyze | found skills, rewrite tips |
| Project Optimizer | Resume + Job | POST /projects/recommend | project emphasis recommendations |
| Company Research | Company + Job | POST /company/research | tone recommendations |
| Salary Predictor | Job + Location | POST /salary/estimate | pay range + benefits |
| Skill Gap Advisor | Resume + Job | POST /skills/roadmap | monthly learning roadmap |
| Interview Coach | Resume + Job | POST /interview/questions | question list |
| Cover Letter Generator | Resume + Job | POST /cover-letter/generate | tailored cover letter |
| ATS Checker | Resume | POST /ats/check | ATS score + warnings |
| Resume Versioning | Resume + Job + title | POST/GET /resume/versions | saved variants |
| Application Tracker | Company + role + status | POST/GET /applications | trackable records |
| Notification Planner | Resume + Job | POST /notifications/recommend | reminders and nudges |

## Vision

Build a full AI career assistant that can:

1. Understand a user profile, resume, and target jobs.
2. Tailor resumes and cover letters per job.
3. Score job fit, explain gaps, and suggest upskilling.
4. Prepare users for interviews.
5. Track outcomes and optimize over time.

## Core Product Pillars

1. Resume intelligence:
	- Parsing, structuring, rewriting, ATS optimization, and multi-version generation.
2. Job intelligence:
	- Job description parsing, keyword extraction, fit scoring, and trend insights.
3. Career growth:
	- Skill gap analysis, learning recommendations, roadmap planning, and progress tracking.
4. Application acceleration:
	- Cover letters, networking guidance, job alerts, and optional auto-apply workflows.

## AI Feature Map

### 1) Smart Resume Tailoring

1. Keyword Optimization AI
2. ATS Compliance AI
3. Tone and Style AI
4. Accomplishment Generator AI
5. Skill Emphasis AI

### 2) Job Matching and Gap Analysis

1. Skill Gap Detector AI
2. Job Fit Scorer AI (0-100)
3. Career Path Suggestion AI
4. Salary Prediction AI
5. Trend Analysis AI

### 3) Cover Letter and Networking

1. Cover Letter Generator AI
2. LinkedIn Profile Optimizer AI
3. Networking Recommendation AI

### 4) Interview Preparation

1. Question Generator AI
2. Answer Suggestion AI
3. Mock Interview AI
4. Behavioral Analysis AI

### 5) Content Enhancement

1. Paraphrasing AI
2. Grammar and Readability AI
3. Portfolio and Project Optimizer AI
4. Multi-Version AI

### 6) Learning and Upskilling

1. Course Recommendation AI
2. Micro-Goal Planner AI
3. Skill Progress Tracker AI

### 7) Automation and Productivity

1. Auto Apply AI (optional and policy-sensitive)
2. Job Scraper AI
3. Notification AI
4. Resume Update Reminder AI

### 8) Analytics and Insights

1. Match Trend AI
2. Resume Strength Score AI
3. Recruiter Engagement AI

## User Flow

1. Sign up / login (email + OAuth).
2. Upload resume or create from template.
3. Parse and structure resume content.
4. Paste/import job description or URL.
5. AI analyzes requirements and computes fit score.
6. AI proposes resume improvements and skill gaps.
7. Generate tailored resume and cover letter.
8. Export PDF/DOCX and save version history.
9. Track outcomes and get upskilling recommendations.

## Suggested Architecture

### Frontend

1. React (web) with TypeScript.
2. Tailwind CSS for UI.
3. State management via React Query + lightweight local store.
4. Document editor components for resume and cover letter drafting.

### Backend

1. API service: Node.js (Express or NestJS) for auth, billing, workflow orchestration.
2. AI service: Python (FastAPI) for NLP, scoring, and generation pipelines.
3. Async jobs: Redis + queue workers (BullMQ or Celery).

### Data Layer

1. PostgreSQL for users, resumes, jobs, scores, analytics.
2. Redis for caching and rate limiting.
3. Object storage (S3/GCS/Azure Blob) for original files and exports.
4. Optional vector DB (pgvector or dedicated store) for semantic matching.

### Integrations

1. OpenAI/Hugging Face models.
2. OAuth: Google + LinkedIn.
3. Job sources: LinkedIn/Indeed/company pages (respect ToS).
4. Email/push notifications.

## AI/ML Pipeline Design

### Resume Parsing Pipeline

1. Ingest PDF/DOCX/TXT.
2. OCR fallback for image-heavy PDFs.
3. Section segmentation (contact, summary, experience, education, skills, projects).
4. Entity extraction (skills, tools, certifications, dates, organizations).
5. Normalization to canonical schema.

### Job Parsing Pipeline

1. Ingest job text/URL.
2. Extract responsibilities, required/preferred qualifications, seniority, location.
3. Build weighted keyword graph (hard skills, soft skills, domain terms).

### Matching and Scoring

Proposed fit score:

$$
	ext{Fit} = 0.35K + 0.30S + 0.20E + 0.10I + 0.05L
$$

Where:

1. $K$: keyword overlap score
2. $S$: skill coverage score
3. $E$: experience relevance score
4. $I$: industry/domain alignment
5. $L$: location/work-mode compatibility

### Tailoring Generation Loop

1. Detect missing/misaligned content.
2. Generate candidate rewrites.
3. Run ATS and readability checks.
4. Rank alternatives by fit gain and factual consistency.
5. Present explainable suggestions (what changed and why).

### Guardrails

1. No fabrication policy for achievements and credentials.
2. Confidence labels for inferred suggestions.
3. User approval required before final export.
4. PII protection and encryption at rest/in transit.

## Data Model (MVP)

1. users
2. resumes
3. resume_versions
4. job_descriptions
5. match_results
6. skill_gaps
7. cover_letters
8. interview_sessions
9. learning_plans
10. notifications

Example entities:

1. ResumeVersion
	- id, user_id, resume_id, content_json, ats_score, readability_score, created_at
2. MatchResult
	- id, user_id, resume_version_id, job_id, fit_score, missing_skills_json, recommendations_json

## API Surface (MVP)

1. POST /auth/signup
2. POST /auth/login
3. POST /resumes/upload
4. POST /resumes/parse
5. POST /jobs/parse
6. POST /match/score
7. POST /resume/tailor
8. POST /cover-letter/generate
9. GET /analytics/dashboard
10. POST /learning/recommendations

## ATS Optimization Rules

1. Use single-column layout for ATS-safe export mode.
2. Standard headings: Summary, Experience, Skills, Education, Certifications.
3. Avoid table-heavy structures and icon-only labels.
4. Enforce keyword density bounds to avoid stuffing.
5. Validate date formats and chronology consistency.

## Security and Privacy

1. Encrypt files and sensitive fields.
2. Role-based access and audit logging.
3. Consent-based processing for personal data.
4. Retention controls and account-level data deletion.
5. Vendor risk review for external AI providers.

## Monetization

1. Free tier: limited monthly tailored resumes.
2. Premium tier: unlimited tailoring, cover letters, advanced analytics.
3. Add-ons: interview coaching, human review, course affiliate links.

## MVP Scope (Phase 1)

Ship these first:

1. Auth + profile
2. Resume upload and parsing
3. Job description parsing
4. Match score + gap analysis
5. Resume tailoring suggestions
6. ATS checks
7. Export PDF/DOCX
8. Basic dashboard

Defer to Phase 2:

1. Mock interview engine
2. Networking recommendations
3. Salary prediction
4. Auto-apply
5. Advanced trend analysis

## Delivery Roadmap

1. Week 1-2
	- Finalize schema, API contracts, parser prototypes.
2. Week 3-4
	- Build upload, parsing, and matching services.
3. Week 5-6
	- Implement tailoring, ATS checks, and exports.
4. Week 7-8
	- Dashboard, learning recommendations, and beta launch.

## Success Metrics

1. Resume-to-job average fit score improvement.
2. Suggestion acceptance rate.
3. Interview callback rate uplift (self-reported).
4. Time-to-tailored-application.
5. User retention at day 7 and day 30.

## Risks and Mitigations

1. Parsing quality variance
	- Use hybrid parsing + user correction UI.
2. Hallucinated suggestions
	- Add factuality checks and mandatory user confirmation.
3. Job board compliance constraints
	- Keep integrations compliant and configurable.
4. Sensitive personal data
	- Enforce strict security, minimization, and data controls.

## Local Development (Proposed)

1. Monorepo
	- apps/web
	- apps/api
	- apps/ai-service
	- packages/shared-types
2. Tooling
	- pnpm workspaces, Docker Compose, CI for lint/test/build.

## Next Build Steps

1. Initialize monorepo scaffolding.
2. Define database schema and migrations.
3. Implement resume/job parsers with sample fixtures.
4. Add match scoring endpoint and explainability payload.
5. Build first UI flow: upload -> parse -> score -> tailor -> export.