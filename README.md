# ResuMatch AI

ResuMatch AI is an AI-powered resume tailoring and job-matching platform.

It helps users:

1. Parse and improve resumes.
2. Match resumes against jobs.
3. Identify skill gaps.
4. Generate tailored cover letters.
5. Track applications and resume versions.
6. Discover hiring locations and role-related learning resources.

## What You Get In This Repository

This repo is a runnable monorepo with three services:

1. Web app (React + Vite): `apps/web`
2. API service (Node.js + Express): `apps/api`
3. AI service (Python + FastAPI): `apps/ai-service`

It also includes shared type contracts in `packages/shared-types`.

## Who This README Is For

This guide is written to be beginner-friendly.

If you are:

1. A developer trying to run the project locally
2. A teammate integrating with the API
3. A contributor extending features

You should be able to get started end-to-end from this file.

## Table Of Contents

1. Prerequisites
2. Quick Start (5 minutes)
3. Project Structure
4. Environment Variables
5. Running Services Individually
6. Deploy To A Real Website
7. API Reference (Comprehensive)
8. Typical App Flows
9. Debugging and Troubleshooting
10. Screenshots
11. Development Notes and Next Steps

## Prerequisites

Install these first:

1. Node.js 20+
2. npm 10+
3. Python 3.10+
4. pip

Check versions:

```bash
node -v
npm -v
python3 --version
pip --version
```

## Quick Start (5 Minutes)

### 1) Install JavaScript dependencies

```bash
npm install
```

### 2) Install Python dependencies

```bash
python3 -m pip install -r apps/ai-service/requirements.txt
```

### 3) Start all services

```bash
npm run dev
```

### 4) Open the app

`http://localhost:5173`

## Project Structure

```text
apps/
  web/                 React dashboard and wizard UI
  api/                 Express API and orchestration logic
  ai-service/          FastAPI scoring/AI utility service
packages/
  shared-types/        Shared request/response interfaces
screenshots/           Captured UI states
.env.example           Environment template
package.json           Root workspaces + scripts
```

## Environment Variables

Copy values from `.env.example`.

Current defaults used by the app:

```env
NODE_ENV=development
API_PORT=4000
AI_SERVICE_URL=http://localhost:8000
AI_PORT=8000
VITE_API_BASE=http://localhost:4000
```

### API Keys

No external API key is required for core local development right now.

Optional future integrations may use keys (OpenAI, job boards, etc.), but this implementation works without them.

## Running Services Individually

If you do not want all services together:

```bash
npm run dev:web
npm run dev:api
npm run dev:ai
```

## Deploy To A Real Website

This section explains the easiest production path for this project:

1. Frontend on Vercel
2. API on Render
3. AI service on Render

This split is beginner-friendly and works well for small to medium traffic.

### Before You Deploy

1. Push your repo to GitHub.
2. Make sure local checks pass:

```bash
npm run build -w @resumatch/web
node --check apps/api/src/index.js
curl -sS http://localhost:4000/health
curl -sS http://localhost:8000/health
```

3. Keep a copy of required environment variables:
  - `API_PORT`
  - `AI_SERVICE_URL`
  - `VITE_API_BASE`

### Deploy API Service (Render)

1. Create a Render account and click New + Web Service.
2. Connect your GitHub repository.
3. Configure:
  - Name: `resumatch-api`
  - Root directory: `apps/api`
  - Runtime: `Node`
  - Build command: `npm install`
  - Start command: `npm run start`
4. Add environment variables:
  - `API_PORT=10000`
  - `AI_SERVICE_URL=https://YOUR-AI-SERVICE.onrender.com`
5. Deploy and copy the public URL.

### Deploy AI Service (Render)

1. Create another Render Web Service.
2. Configure:
  - Name: `resumatch-ai-service`
  - Root directory: `apps/ai-service`
  - Runtime: `Python`
  - Build command: `pip install -r requirements.txt`
  - Start command: `python3 -m uvicorn app.main:app --host 0.0.0.0 --port 10000`
3. Add environment variables:
  - `AI_PORT=10000`
4. Deploy and copy the public URL.
5. Go back to API Render service and set:
  - `AI_SERVICE_URL=https://YOUR-AI-SERVICE.onrender.com`
6. Redeploy API service once after updating this variable.

### Deploy Frontend (Vercel)

1. Create a Vercel account and import your GitHub repo.
2. Configure project:
  - Framework preset: `Vite`
  - Root directory: `apps/web`
  - Build command: `npm run build`
  - Output directory: `dist`
3. Add environment variable:
  - `VITE_API_BASE=https://YOUR-API-SERVICE.onrender.com`
4. Deploy and open the generated Vercel URL.

### Connect A Real Domain (Optional)

1. In Vercel, open your project Settings -> Domains.
2. Add your domain (example: `app.yourdomain.com`).
3. Follow Vercel DNS instructions at your domain provider.
4. For API and AI services on Render, you can also attach custom domains in Render settings.

### Production Validation Checklist

After deployment, test these from your deployed frontend and by direct curl:

1. API health:

```bash
curl -sS https://YOUR-API-SERVICE.onrender.com/health
```

2. AI health:

```bash
curl -sS https://YOUR-AI-SERVICE.onrender.com/health
```

3. Core scoring path:

```bash
curl -sS -X POST https://YOUR-API-SERVICE.onrender.com/match/score \
  -H 'Content-Type: application/json' \
  -d '{"resumeText":"Engineer with React Node AWS testing","jobDescriptionText":"Need React TypeScript Node AWS"}'
```

4. Online hiring search path:

```bash
curl -sS -X POST https://YOUR-API-SERVICE.onrender.com/jobs/online-search \
  -H 'Content-Type: application/json' \
  -d '{"query":"frontend engineer","limit":3}'
```

### Alternative One-Host Deployment (Advanced)

If you want all services in one host (VM/container), you can:

1. Build web app static files.
2. Serve web via Nginx.
3. Run API and AI as systemd services behind reverse proxy.
4. Point frontend API base to your same-domain API path.

The split Vercel + Render setup above is simpler for most users.

## API Reference (Comprehensive)

Base URL (local): `http://localhost:4000`

### Health

1. `GET /health`

Response:

```json
{
  "status": "ok",
  "service": "api",
  "timestamp": "2026-03-17T00:00:00.000Z"
}
```

### Resume and Job Analysis

1. `POST /resume/parse`

Body:

```json
{
  "resumeText": "..."
}
```

Returns extracted sections, skills, soft skills.

2. `POST /jobs/analyze`

Body:

```json
{
  "jobDescriptionText": "..."
}
```

Returns keywords and seniority detection.

3. `POST /match/score`

Body:

```json
{
  "resumeText": "...",
  "jobDescriptionText": "..."
}
```

Returns fit score, matched/missing skills, recommendations, and score band.

### Tailoring and Writing

1. `POST /resume/tailor`

Generates tailored summary and add/fix highlights.

2. `POST /resume/multi-version`

Returns multiple resume variants (minimalist/modern/creative style outputs).

3. `POST /cover-letter/generate`

Generates a tailored cover letter.

4. `POST /content/paraphrase`

Body:

```json
{
  "text": "Responsible for ..."
}
```

Returns improved phrasing.

### ATS and Skill Intelligence

1. `POST /ats/check`

Checks ATS readiness and returns score and warnings.

2. `POST /keyword-density`

Returns underused/overused/balanced keyword counts.

3. `POST /soft-skills/analyze`

Returns detected soft skills and rewrite tips.

4. `POST /skills/roadmap`

Returns monthly upskilling roadmap based on gaps.

### Interview and Career Guidance

1. `POST /interview/questions`

Generates likely interview questions.

2. `POST /career/suggestions`

Suggests potential roles based on resume profile.

3. `POST /career/articles`

Returns curated links on how to get into the target role.

### Networking, Salary, and Planning

1. `POST /company/research`

Returns culture/tone guidance.

2. `POST /networking/recommendations`

Returns outreach strategy and message template.

3. `POST /salary/estimate`

Returns estimated salary range and benefits.

4. `POST /notifications/recommend`

Returns reminder suggestions.

5. `POST /dashboard/summary`

Returns KPI summary used by dashboard cards.

### Online Hiring Search (Location Visibility)

1. `POST /jobs/online-search`

Body:

```json
{
  "query": "full stack engineer",
  "limit": 8
}
```

Returns jobs with location fields.

If live data source is empty/unavailable, fallback sample opportunities are returned so UI remains usable.

### Tracking Data

1. `POST /applications`

Add application record.

2. `GET /applications`

Read application list.

3. `POST /resume/versions`

Save resume version.

4. `GET /resume/versions`

Read saved versions.

## Example cURL Calls

### Match score

```bash
curl -sS -X POST http://localhost:4000/match/score \
  -H 'Content-Type: application/json' \
  -d '{
    "resumeText":"Engineer with React Node AWS testing experience.",
    "jobDescriptionText":"Looking for full stack engineer with React TypeScript Node AWS and collaboration."
  }'
```

### Online hiring search

```bash
curl -sS -X POST http://localhost:4000/jobs/online-search \
  -H 'Content-Type: application/json' \
  -d '{"query":"frontend engineer","limit":5}'
```

### Career articles

```bash
curl -sS -X POST http://localhost:4000/career/articles \
  -H 'Content-Type: application/json' \
  -d '{
    "roleTitle":"frontend engineer",
    "jobDescriptionText":"Need React TypeScript UI testing and design collaboration"
  }'
```

## Typical App Flows

### Wizard flow

1. Upload/paste resume.
2. Add target job description.
3. Run AI suggestions.
4. Review tailored output and gaps.
5. Generate cover letter and track application.

### Job discovery flow

1. Go to Job Matches tab.
2. Enter query in Job Search Query.
3. Click Search Hiring Locations.
4. Review company + location cards.

### Learning flow

1. Run AI suggestions.
2. Open Learning tab.
3. Use roadmap, project optimizer, and interview coach outputs.

## Debugging and Troubleshooting

### 1) Port already in use

Symptoms:

1. `EADDRINUSE` on API port 4000
2. AI service `[Errno 98] Address already in use`

Fix:

```bash
lsof -i :4000 -sTCP:LISTEN -n -P
lsof -i :8000 -sTCP:LISTEN -n -P
lsof -i :5173 -sTCP:LISTEN -n -P
kill <pid1> <pid2> ...
npm run dev
```

### 2) Build errors

Run:

```bash
npm run build -w @resumatch/web
node --check apps/api/src/index.js
```

### 3) API not responding

Check:

```bash
curl -sS http://localhost:4000/health
curl -sS http://localhost:8000/health
```

### 4) Online job search returns empty jobs

The app includes a fallback list if live provider returns no matches.

This keeps the UI operational and testable.

## Screenshots

Latest captures include:

1. `screenshots/resumatch-cleaner-rich-desktop.png`
2. `screenshots/resumatch-cleaner-rich-mobile.png`
3. `screenshots/resumatch-jobs-articles-desktop.png`
4. `screenshots/resumatch-jobs-articles-mobile.png`

## Development Notes

Current app is optimized for rapid iteration and local prototyping.

Recommended next improvements:

1. Add persistent database (PostgreSQL) for users and history.
2. Add auth (email/OAuth) and role-based permissions.
3. Replace sample/fallback jobs with multiple live providers and ranking.
4. Add richer charting for trends and conversion metrics.
5. Add proper PDF/DOCX parsing pipeline beyond TXT/MD direct parsing.

## License

No license file is currently defined in this repository.
