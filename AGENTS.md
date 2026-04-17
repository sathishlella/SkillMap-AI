# SkillMap AI — Agent Guide

This document contains everything an AI coding agent needs to know to work effectively on the SkillMap AI project.

---

## Project Overview

SkillMap AI is Day 11 of the "100 Days, 100 AI Agents" challenge. It generates personalized 30-day learning roadmaps for any skill (programming, languages, music, fitness, business, design, etc.).

Users enter a skill, their current level, and daily time budget. The system returns a complete day-by-day plan with curated free resources, weekly milestones, feasibility scoring, and a Day-30 capstone project.

**Key design principle**: Most of the pipeline is rule-based (zero LLM). LLM calls are reserved only for task generation (Executor) and quality validation (Supervisor). This keeps latency low and costs minimal.

---

## Technology Stack

- **Runtime**: Node.js (ES modules, `"type": "module"`)
- **Local dev server**: Express (`server.js`)
- **Deployment target**: Vercel serverless functions
- **LLM provider**: Groq (`groq-sdk`), model `llama-3.3-70b-versatile`
- **Frontend**: Single static HTML file (`public/index.html`), vanilla JS, Inter font, minimal black/white design
- **Dependencies**: `groq-sdk`, `dotenv`, `express`, `cheerio`

---

## File Structure

```
.
├── api/
│   └── generate.js          # Vercel serverless endpoint (POST /api/generate)
├── lib/
│   ├── scout.js             # Scout agent — categorization, resources, prerequisites (zero LLM)
│   ├── analyst.js           # Analyst agent — plan structuring, feasibility scoring (zero LLM)
│   ├── executor.js          # Executor agent — roadmap generation (1 LLM call)
│   └── supervisor.js        # Supervisor agent — quality validation (1 LLM call)
├── public/
│   └── index.html           # Frontend UI
├── server.js                # Local Express dev server (port 3000)
├── vercel.json              # Vercel routing config
├── package.json             # Node dependencies and scripts
├── .env.example             # Required env vars
├── test-skillmap.js         # Validation tests for Scout + Analyst (no LLM)
├── README.md                # Human-facing docs
└── AGENTS.md                # This file
```

---

## Architecture — 4-Agent Swarm

The request flows through four agents in series:

```
USER INPUT  →  SCOUT  →  ANALYST  →  EXECUTOR  →  SUPERVISOR  →  JSON RESPONSE
```

1. **Scout** (`lib/scout.js`)
   - Categorizes the skill using keyword matching against 8 categories.
   - Estimates difficulty (1-10) and time-to-competency.
   - Returns curated resources from `RESOURCE_HUBS` (80+ resources).
   - Detects prerequisites and generates subtopic skeletons.
   - **Zero LLM calls.**

2. **Analyst** (`lib/analyst.js`)
   - Computes weekly/daily time budgets (70% study, 20% practice, 10% review).
   - Distributes subtopics across 4 weeks with level-aware pacing.
   - Assigns resources to weeks and builds a 30-day day skeleton.
   - Scores feasibility based on difficulty vs. time budget.
   - **Zero LLM calls.**

3. **Executor** (`lib/executor.js`)
   - Sends one LLM call to Groq to expand the Analyst skeleton into a rich, personalized 30-day roadmap.
   - Enforces specific, actionable tasks (no vague "study more").
   - Returns JSON with weeks, days, tasks, resources, tips, final project, and next steps.
   - **1 LLM call.**

4. **Supervisor** (`lib/supervisor.js`)
   - Runs structural validation (weeks array, day coverage, tasks present).
   - Runs coverage check against Analyst subtopics.
   - Runs time-feasibility check against the daily minute budget.
   - Sends one LLM call for quality scoring and hallucination detection.
   - Computes an overall grade (A/B/C/D) and confidence level.
   - **1 LLM call.**

The API endpoint (`api/generate.js`) orchestrates this pipeline and returns the Supervisor's validated output.

---

## Environment Variables

Copy `.env.example` to `.env` and fill in:

```
GROQ_API_KEY=your_groq_api_key_here
```

**Security note**: Never commit `.env` files. The application will fail with a 500 error if `GROQ_API_KEY` is missing at runtime.

---

## Build and Run Commands

Install dependencies:
```bash
npm install
```

Run local dev server:
```bash
npm run dev      # vercel dev --listen 3000
# or directly:
node server.js   # http://localhost:3000
```

Deploy to production:
```bash
npm run deploy   # vercel --prod
```

---

## Testing

There is one test file: `test-skillmap.js`. It validates the Scout + Analyst pipeline without making any LLM calls.

Run it with:
```bash
node test-skillmap.js
```

What it tests:
- Skill categorization accuracy for 8 sample skills.
- Full `Scout.gather()` output shape (resources, subtopics, prerequisites, milestones).
- Full `Analyst.analyze()` output shape (30-day skeleton, 4 weekly plans, feasibility score, resource assignments).
- Multi-skill analysis (Guitar, Machine Learning, Spanish, Kubernetes).
- Edge case: hard skill with minimal daily time should produce a feasibility warning.

**Note**: There are currently no automated tests for Executor or Supervisor because they require a live Groq API key. Manual end-to-end testing can be done via the frontend or by curling `/api/generate`.

---

## API Contract

### `POST /api/generate`

**Request body**:
```json
{
  "skill": "Python",
  "level": "beginner",
  "dailyHours": "1"
}
```

- `skill` (string, required): At least 2 characters.
- `level` (string, optional): `beginner` | `intermediate` | `advanced`. Defaults to `beginner`.
- `dailyHours` (string, optional): `0.5` | `1` | `1.5` | `2` | `3`. Defaults to `1`.

**Success response** (200):
Returns the validated roadmap JSON. Key top-level fields:
- `title`, `tagline`
- `weeks` — array of 4 weeks, each with `theme` and `days`
- `finalProject`
- `nextSteps`
- `metadata` — skill info, feasibility, milestones, prerequisites, difficulty
- `validation` — overall score, grade, per-dimension scores, issues list
- `timing` — millisecond timings for each agent

**Error responses**:
- `400` — invalid skill input
- `405` — method not allowed (POST only)
- `500` — missing `GROQ_API_KEY` or internal error

---

## Code Style Guidelines

- **Modules**: Always use ES modules (`import`/`export`). No CommonJS (`require`).
- **Comments**: Top-of-file header comments explain the agent's purpose. JSDoc is used for public methods.
- **Async**: Agents that call the LLM use `async` methods; Scout and Analyst are synchronous.
- **Error handling**: The API endpoint wraps the pipeline in a `try/catch` and returns `{ error, message }` on failure. Supervisor gracefully falls back to a default quality score if the LLM call fails.
- **Timing**: Each agent tracks its own duration in milliseconds and appends it to a `timing` object passed through the pipeline.
- **No top-level await in `executor.js`**: The Groq client is lazily initialized via `lazyGroq()` to avoid top-level await issues.

---

## Deployment

The app is configured for Vercel via `vercel.json`:

```json
{
  "version": 2,
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/$1" },
    { "source": "/(.*)", "destination": "/public/$1" }
  ]
}
```

- API routes under `/api/` are served as serverless functions.
- All other routes serve static assets from `/public/`.

Make sure `GROQ_API_KEY` is configured in the Vercel dashboard environment variables before deploying.

---

## Security Considerations

- The API endpoint sets CORS headers (`Access-Control-Allow-Origin: *`) to allow frontend access from any origin.
- No user input is passed directly into LLM prompts without basic validation (skill length check).
- No authentication or rate limiting is implemented; add it if exposing to public traffic.
- Do not log or expose the `GROQ_API_KEY`.

---

## Common Tasks for Agents

- **Add a new skill category**: Update `CATEGORY_KEYWORDS` and `RESOURCE_HUBS` in `lib/scout.js`, and add a subtopic template in `generateSubtopics()`.
- **Add new resources**: Append entries to `RESOURCE_HUBS[category]` in `lib/scout.js` with `type`, `name`, `url`, and `quality` (1-10).
- **Change LLM model**: Update the `model` string in `lib/executor.js` and `lib/supervisor.js`.
- **Adjust feasibility scoring**: Modify `scoreFeasibility()` in `lib/analyst.js`.
- **Change frontend styling**: Edit the inline CSS inside `public/index.html`.
- **Add tests**: Extend `test-skillmap.js` with new categorization cases or edge-case time budgets.

---

## License

MIT — Part of the 100 Days, 100 AI Agents challenge by Sathish Lella.
