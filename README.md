# SkillMap AI

**Day 11 of 100 Days, 100 AI Agents** — Tell it any skill you want to learn and it builds a personalized 30-day roadmap with daily tasks, curated free resources, milestones, and a capstone project. Works for programming, languages, music, fitness, business, design — anything.

## What It Does

Enter a skill (e.g., "Python," "Guitar," "Machine Learning," "Spanish"), your current level, and how much time you have per day. SkillMap generates a complete 30-day plan in under 15 seconds:

- **Day-by-day tasks** — specific, actionable items (not vague "study more")
- **Curated free resources** — from 80+ vetted platforms (freeCodeCamp, Kaggle, Khan Academy, etc.)
- **Weekly milestones** — checkpoint every 7 days to track progress
- **Feasibility score** — rates whether the plan is realistic for your time budget
- **Capstone project** — a portfolio-worthy achievement for Day 30
- **Quality validation** — Supervisor agent catches hallucinations and gaps

## System Architecture — 4-Agent Swarm

```
USER INPUT: "Python" + beginner + 1hr/day
            |
            v
+-----------+   +-----------+   +-----------+   +------------+
|   SCOUT   |-->|  ANALYST  |-->|  EXECUTOR |-->| SUPERVISOR |
| (zero LLM)|   | (zero LLM)|   | (1 LLM)   |   | (1 LLM)    |
|           |   |           |   |           |   |            |
| Categorize|   | 4-week    |   | Generate  |   | Structural |
| Resources |   | structure |   | 30-day    |   | Coverage   |
| Difficulty|   | Time plan |   | roadmap   |   | Time check |
| Prereqs   |   | Feasiblty |   | Daily     |   | Quality    |
| Subtopics |   | Day skel. |   | tasks     |   | Score      |
+-----------+   +-----------+   +-----------+   +------------+
```

**Anti-Wrapper Moat**: Scout has a curated database of 80+ resources across 8 categories. Analyst uses rule-based logic (zero LLM) for plan structuring, feasibility scoring, and time budgeting. LLM is only used for task generation (Executor) and quality validation (Supervisor).

## Quick Start

```bash
cd Day-11-SkillMap
ln -s ../Day-03-ScenarioMind/node_modules . # or: npm install
cp .env.example .env                        # add your GROQ_API_KEY
node server.js                              # → http://localhost:3000
```

## API

```bash
POST /api/generate
Content-Type: application/json

{
  "skill": "Python",
  "level": "beginner",      # beginner | intermediate | advanced
  "dailyHours": "1"         # 0.5 | 1 | 1.5 | 2 | 3
}
```

Returns a complete 30-day roadmap JSON with weeks, days, tasks, resources, milestones, validation scores, and timing.

## File Structure

```
Day-11-SkillMap/
├── api/generate.js        — Vercel serverless endpoint
├── lib/scout.js           — Resource gathering + skill categorization (zero LLM)
├── lib/analyst.js         — Plan structuring + feasibility scoring (zero LLM)
├── lib/executor.js        — Roadmap generation (1 LLM call)
├── lib/supervisor.js      — Quality validation (1 LLM call)
├── public/index.html      — Frontend (vanilla JS, Inter font, black/white)
├── server.js              — Local Express dev server
├── vercel.json            — Deployment routing
└── .env.example           — GROQ_API_KEY
```

## Supported Skill Categories

| Category | Example Skills | Resource Count |
|----------|---------------|---------------|
| Programming | Python, JavaScript, React, Rust, Docker | 10+ |
| Data Science | ML, Deep Learning, NLP, Data Analysis | 8+ |
| Design | UI/UX, Figma, Graphic Design, Typography | 7+ |
| Languages | Spanish, French, Japanese, German | 7+ |
| Music | Guitar, Piano, Music Theory, Production | 6+ |
| Business | Startups, Marketing, Product Management | 6+ |
| Fitness | Strength, Running, Yoga, Nutrition | 6+ |
| General | Any other skill (uses general resources) | 7+ |

## License

MIT — Day 11 of 100 Days, 100 AI Agents Challenge by Sathish Lella.
