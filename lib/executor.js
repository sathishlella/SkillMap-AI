// SkillMap AI — Executor Agent
// One LLM call to transform the Analyst's structured skeleton into a rich,
// personalized 30-day learning roadmap with specific daily tasks.

// Lazy init workaround for top-level await
let _groqPromise = null;
async function lazyGroq() {
  if (!_groqPromise) {
    _groqPromise = (async () => {
      const { default: Groq } = await import('groq-sdk');
      return new Groq({ apiKey: process.env.GROQ_API_KEY });
    })();
  }
  return _groqPromise;
}

export class Executor {
  /**
   * Generate a full 30-day personalized learning roadmap.
   * @param {Object} analystData - Structured plan from Analyst
   * @returns {Object} Complete roadmap with daily tasks
   */
  async generate(analystData) {
    const startMs = Date.now();
    const groq = await lazyGroq();

    const prompt = this.buildPrompt(analystData);

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: this.systemPrompt() },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 4000,
      response_format: { type: 'json_object' },
    });

    const raw = completion.choices[0]?.message?.content || '{}';
    let roadmap;
    try {
      roadmap = JSON.parse(raw);
    } catch (e) {
      // Try to extract JSON from the response
      const match = raw.match(/\{[\s\S]*\}/);
      roadmap = match ? JSON.parse(match[0]) : { error: 'Failed to parse roadmap', raw };
    }

    return {
      ...roadmap,
      metadata: {
        skill: analystData.skill,
        category: analystData.category,
        currentLevel: analystData.currentLevel,
        dailyHours: analystData.dailyHours,
        feasibility: analystData.feasibility,
        milestones: analystData.milestones,
        prerequisites: analystData.prerequisites,
        difficultyProfile: analystData.difficultyProfile,
        totalResources: analystData.totalResources,
        weeklyBudget: analystData.weeklyBudget,
      },
      timing: {
        scoutMs: analystData.scoutDurationMs,
        analystMs: analystData.analystDurationMs,
        executorMs: Date.now() - startMs,
        totalMs: analystData.scoutDurationMs + analystData.analystDurationMs + (Date.now() - startMs),
      },
    };
  }

  systemPrompt() {
    return `You are SkillMap AI, an expert learning coach that creates personalized 30-day learning roadmaps.

RULES:
1. Every daily task must be SPECIFIC and ACTIONABLE (not vague like "study more")
2. Include exact resource names, chapter numbers, or exercise types where possible
3. Each day should have 2-4 tasks that fit within the allocated time
4. Day 7, 14, 21 are checkpoint/review days
5. Day 30 is the final project/achievement day
6. Tasks should build on each other progressively
7. Include a mix of theory, practice, and project work
8. Be realistic about what can be achieved in the time budget

OUTPUT FORMAT: Return a JSON object with this exact structure:
{
  "title": "30-Day [Skill] Roadmap",
  "tagline": "One sentence motivational tagline",
  "weeks": [
    {
      "week": 1,
      "theme": "Week theme",
      "days": [
        {
          "day": 1,
          "title": "Day title",
          "tasks": [
            {"task": "Specific task description", "duration": "15min", "type": "study|practice|project|review"},
            ...
          ],
          "resource": "Primary resource for today",
          "tip": "One practical tip"
        }
      ]
    }
  ],
  "finalProject": "Description of the capstone project or achievement",
  "nextSteps": ["What to do after the 30 days", "...", "..."]
}`;
  }

  buildPrompt(data) {
    const weekSummary = data.weeklyPlan.map(w =>
      `Week ${w.week} (${w.label}): ${w.topics.join(', ')}`
    ).join('\n');

    const topResources = data.resourcePlan
      .flatMap(w => w.resources)
      .filter((r, i, arr) => arr.findIndex(x => x.url === r.url) === i)
      .slice(0, 8)
      .map(r => `- ${r.name} (${r.type}) — ${r.url}`)
      .join('\n');

    return `Create a personalized 30-day learning roadmap for:

SKILL: ${data.skill}
CURRENT LEVEL: ${data.currentLevel}
DAILY TIME: ${data.dailyHours} hour(s) per day (${data.weeklyBudget.dailyMinutes} minutes)
DIFFICULTY: ${data.difficultyProfile.label} (${data.difficultyProfile.score}/10)
CATEGORY: ${data.category}

WEEKLY STRUCTURE:
${weekSummary}

DAILY TIME BLOCKS:
${data.dailyStructure.blocks.map(b => `- ${b.label}: ${b.minutes} min`).join('\n')}

TOP RESOURCES TO USE:
${topResources}

PREREQUISITES: ${data.prerequisites.join(', ')}

MILESTONES:
${data.milestones.map(m => `- Day ${m.day}: ${m.label} — ${m.description}`).join('\n')}

FEASIBILITY: ${data.feasibility.label} (${data.feasibility.score}/100)
${data.feasibility.warnings.length > 0 ? `WARNINGS: ${data.feasibility.warnings.join('; ')}` : ''}

Generate a complete 30-day roadmap with specific, actionable daily tasks. Every task should be something a learner can sit down and DO, not just "learn about X." Be concrete: "Complete freeCodeCamp JavaScript basics section 1-3" not "Study JavaScript."`;
  }
}
