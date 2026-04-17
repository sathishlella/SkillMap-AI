// SkillMap AI — Supervisor Agent
// Validates the Executor's roadmap for quality, completeness, and coherence.
// Second LLM pass for hallucination detection and quality scoring.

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

export class Supervisor {
  /**
   * Validate the Executor's roadmap against the Analyst's structured data.
   * @param {Object} roadmap - Executor's generated roadmap
   * @param {Object} analystData - Original Analyst output
   * @returns {Object} Validated roadmap with quality scores
   */
  async validate(roadmap, analystData) {
    const startMs = Date.now();

    // 1. Structural validation (no LLM needed)
    const structuralChecks = this.checkStructure(roadmap);

    // 2. Coverage check — does the roadmap cover all Analyst subtopics?
    const coverageCheck = this.checkCoverage(roadmap, analystData);

    // 3. Time feasibility check — do daily tasks fit the time budget?
    const timeCheck = this.checkTimeFeasibility(roadmap, analystData);

    // 4. LLM quality check — validate content quality and detect hallucinations
    let qualityCheck;
    try {
      qualityCheck = await this.llmQualityCheck(roadmap, analystData);
    } catch (e) {
      qualityCheck = { score: 70, issues: [], note: 'LLM validation skipped (API error)' };
    }

    // 5. Compute final score
    const scores = {
      structure: structuralChecks.score,
      coverage: coverageCheck.score,
      timeFit: timeCheck.score,
      quality: qualityCheck.score,
    };
    const overallScore = Math.round(
      scores.structure * 0.2 + scores.coverage * 0.25 + scores.timeFit * 0.25 + scores.quality * 0.3
    );
    const overallGrade = overallScore >= 90 ? 'A' : overallScore >= 75 ? 'B' : overallScore >= 60 ? 'C' : 'D';

    // 6. Compile all issues
    const allIssues = [
      ...structuralChecks.issues.map(i => ({ ...i, source: 'structure' })),
      ...coverageCheck.issues.map(i => ({ ...i, source: 'coverage' })),
      ...timeCheck.issues.map(i => ({ ...i, source: 'time' })),
      ...(qualityCheck.issues || []).map(i => ({ ...i, source: 'quality' })),
    ];

    return {
      ...roadmap,
      validation: {
        overallScore,
        overallGrade,
        scores,
        issues: allIssues,
        issueCount: allIssues.length,
        confidence: overallScore >= 75 ? 'high' : overallScore >= 50 ? 'medium' : 'low',
      },
      timing: {
        ...roadmap.timing,
        supervisorMs: Date.now() - startMs,
        totalMs: (roadmap.timing?.totalMs || 0) + (Date.now() - startMs),
      },
    };
  }

  checkStructure(roadmap) {
    const issues = [];
    let score = 100;

    if (!roadmap.weeks || !Array.isArray(roadmap.weeks)) {
      issues.push({ severity: 'error', message: 'Missing weeks array' });
      score -= 50;
    } else {
      if (roadmap.weeks.length < 4) {
        issues.push({ severity: 'warning', message: `Only ${roadmap.weeks.length} weeks (expected 4)` });
        score -= 15;
      }
      let totalDays = 0;
      for (const week of roadmap.weeks) {
        if (!week.days || !Array.isArray(week.days)) {
          issues.push({ severity: 'error', message: `Week ${week.week} missing days array` });
          score -= 20;
        } else {
          totalDays += week.days.length;
          for (const day of week.days) {
            if (!day.tasks || day.tasks.length === 0) {
              issues.push({ severity: 'warning', message: `Day ${day.day} has no tasks` });
              score -= 5;
            }
          }
        }
      }
      if (totalDays < 25) {
        issues.push({ severity: 'warning', message: `Only ${totalDays} days covered (expected ~30)` });
        score -= 10;
      }
    }

    if (!roadmap.title) { issues.push({ severity: 'minor', message: 'Missing title' }); score -= 5; }
    if (!roadmap.finalProject) { issues.push({ severity: 'minor', message: 'Missing final project' }); score -= 5; }

    return { score: Math.max(0, score), issues };
  }

  checkCoverage(roadmap, analystData) {
    const issues = [];
    let score = 100;
    const subtopics = analystData.weeklyPlan.flatMap(w => w.topics);
    const roadmapText = JSON.stringify(roadmap).toLowerCase();

    let covered = 0;
    for (const topic of subtopics) {
      // Check if any key words from the subtopic appear in the roadmap
      const keywords = topic.toLowerCase().split(/[\s&/]+/).filter(w => w.length > 3);
      const hit = keywords.some(kw => roadmapText.includes(kw));
      if (hit) covered++;
      else {
        issues.push({ severity: 'minor', message: `Topic may be under-covered: "${topic}"` });
        score -= 5;
      }
    }

    const coverageRatio = subtopics.length > 0 ? covered / subtopics.length : 1;
    if (coverageRatio < 0.6) {
      issues.push({ severity: 'warning', message: `Low topic coverage: ${Math.round(coverageRatio * 100)}%` });
      score -= 15;
    }

    return { score: Math.max(0, score), issues, coverageRatio: Math.round(coverageRatio * 100) };
  }

  checkTimeFeasibility(roadmap, analystData) {
    const issues = [];
    let score = 100;
    const budgetMin = analystData.weeklyBudget.dailyMinutes;

    if (!roadmap.weeks) return { score: 50, issues: [{ severity: 'error', message: 'Cannot check time without weeks' }] };

    for (const week of roadmap.weeks) {
      if (!week.days) continue;
      for (const day of week.days) {
        if (!day.tasks) continue;
        let dayMinutes = 0;
        for (const task of day.tasks) {
          const mins = this.parseDuration(task.duration);
          dayMinutes += mins;
        }
        if (dayMinutes > budgetMin * 1.5) {
          issues.push({ severity: 'warning', message: `Day ${day.day}: ${dayMinutes}min tasks exceed ${budgetMin}min budget` });
          score -= 5;
        }
      }
    }

    return { score: Math.max(0, score), issues };
  }

  parseDuration(str) {
    if (!str) return 15; // default
    const match = String(str).match(/(\d+)\s*(min|hr|hour)/i);
    if (!match) return 15;
    const num = parseInt(match[1]);
    if (match[2].startsWith('hr') || match[2].startsWith('hour')) return num * 60;
    return num;
  }

  async llmQualityCheck(roadmap, analystData) {
    const groq = await lazyGroq();

    // Summarize the roadmap for the LLM (keep it concise to save tokens)
    const summary = {
      skill: analystData.skill,
      level: analystData.currentLevel,
      dailyHours: analystData.dailyHours,
      weekThemes: roadmap.weeks?.map(w => w.theme) || [],
      sampleDays: roadmap.weeks?.slice(0, 2).flatMap(w => (w.days || []).slice(0, 2).map(d => ({
        day: d.day, title: d.title, taskCount: d.tasks?.length || 0,
        firstTask: d.tasks?.[0]?.task || 'N/A',
      }))) || [],
      finalProject: roadmap.finalProject,
    };

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content: `You are a learning plan quality auditor. Score this 30-day learning roadmap on a scale of 0-100. Check for:
1. Task specificity (are tasks actionable, not vague?)
2. Progressive difficulty (does it build correctly?)
3. Realism (achievable in the time budget?)
4. Resource accuracy (are resource names real?)
5. Coherence (does the plan make logical sense?)

Return JSON: {"score": number, "issues": [{"severity": "warning|minor", "message": "..."}], "verdict": "one sentence summary"}`
        },
        { role: 'user', content: JSON.stringify(summary) }
      ],
      temperature: 0.3,
      max_tokens: 500,
      response_format: { type: 'json_object' },
    });

    const raw = completion.choices[0]?.message?.content || '{}';
    try {
      return JSON.parse(raw);
    } catch (e) {
      return { score: 70, issues: [], verdict: 'Could not parse quality check response' };
    }
  }
}
