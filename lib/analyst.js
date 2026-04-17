// SkillMap AI — Analyst Agent
// Pure rule-based logic. ZERO LLM calls.
// Takes Scout's raw intelligence and structures it into a 30-day learning plan skeleton.

export class Analyst {
  /**
   * Transform Scout's data into a structured 30-day plan skeleton.
   * @param {Object} scoutData - Output from Scout.gather()
   * @returns {Object} Structured plan skeleton for the Executor
   */
  analyze(scoutData) {
    const startMs = Date.now();

    // 1. Compute weekly learning budget
    const weeklyBudget = this.computeWeeklyBudget(scoutData.dailyHours);

    // 2. Split subtopics across 4 weeks with pacing
    const weeklyPlan = this.distributeTopics(scoutData.subtopics, scoutData.difficultyProfile, scoutData.currentLevel);

    // 3. Assign resources to each week
    const resourcePlan = this.assignResources(weeklyPlan, scoutData.resources);

    // 4. Generate daily time allocation breakdown
    const dailyStructure = this.buildDailyStructure(scoutData.dailyHours, scoutData.category);

    // 5. Score the plan's feasibility
    const feasibility = this.scoreFeasibility(scoutData);

    // 6. Build the full 30-day skeleton (day-by-day)
    const daySkeleton = this.buildDaySkeleton(weeklyPlan, resourcePlan, dailyStructure, scoutData);

    return {
      skill: scoutData.skill,
      category: scoutData.category,
      currentLevel: scoutData.currentLevel,
      dailyHours: scoutData.dailyHours,
      weeklyBudget,
      weeklyPlan,
      resourcePlan,
      dailyStructure,
      feasibility,
      daySkeleton,
      milestones: scoutData.milestones,
      prerequisites: scoutData.prerequisites,
      difficultyProfile: scoutData.difficultyProfile,
      totalResources: scoutData.resources.length,
      analystDurationMs: Date.now() - startMs,
      scoutDurationMs: scoutData.scoutDurationMs,
    };
  }

  computeWeeklyBudget(dailyHours) {
    const daily = parseFloat(dailyHours) || 1;
    const weeklyHours = daily * 7;
    return {
      dailyMinutes: Math.round(daily * 60),
      weeklyHours: Math.round(weeklyHours * 10) / 10,
      monthlyHours: Math.round(weeklyHours * 4.3),
      // Learning science: 70% study, 20% practice, 10% review
      studyMinutes: Math.round(daily * 60 * 0.7),
      practiceMinutes: Math.round(daily * 60 * 0.2),
      reviewMinutes: Math.round(daily * 60 * 0.1),
    };
  }

  distributeTopics(subtopics, difficultyProfile, level) {
    const weeks = [
      { week: 1, label: 'Foundation', focus: 'Setup + core concepts', topics: [], intensity: 0.7 },
      { week: 2, label: 'Building', focus: 'Apply fundamentals + guided practice', topics: [], intensity: 0.9 },
      { week: 3, label: 'Applying', focus: 'Independent projects + intermediate concepts', topics: [], intensity: 1.0 },
      { week: 4, label: 'Consolidating', focus: 'Portfolio project + review + next steps', topics: [], intensity: 0.85 },
    ];

    // Adjust distribution based on level
    const topicCount = subtopics.length;
    let distribution;
    if (level === 'beginner') {
      distribution = [0.3, 0.3, 0.25, 0.15]; // heavier early weeks
    } else if (level === 'intermediate') {
      distribution = [0.15, 0.3, 0.35, 0.2]; // heavier middle
    } else {
      distribution = [0.1, 0.2, 0.35, 0.35]; // heavier later weeks
    }

    let idx = 0;
    for (let w = 0; w < 4; w++) {
      const count = Math.max(1, Math.round(topicCount * distribution[w]));
      weeks[w].topics = subtopics.slice(idx, idx + count);
      idx += count;
    }
    // Push any remaining to week 4
    if (idx < topicCount) {
      weeks[3].topics.push(...subtopics.slice(idx));
    }

    return weeks;
  }

  assignResources(weeklyPlan, resources) {
    const assignments = [];
    for (const week of weeklyPlan) {
      const weekResources = resources
        .filter(r => r.phase === `week-${week.week}` || r.phase === `week-${week.week}-${week.week + 1}` ||
          (week.week === 1 && r.phase === 'week-1') ||
          (week.week <= 3 && r.phase === 'week-2-3') ||
          (week.week === 4 && r.phase === 'week-4'))
        .slice(0, 4);

      // If no phase-matched resources, pull top general ones
      if (weekResources.length === 0) {
        weekResources.push(...resources.filter(r => r.relevance === 'primary').slice(0, 3));
      }

      assignments.push({
        week: week.week,
        resources: weekResources.map(r => ({
          name: r.name,
          url: r.url,
          type: r.type,
          quality: r.quality,
        })),
      });
    }
    return assignments;
  }

  buildDailyStructure(dailyHours, category) {
    const mins = Math.round(parseFloat(dailyHours) * 60);

    // Different structures based on available time
    if (mins <= 30) {
      return {
        totalMinutes: mins,
        blocks: [
          { label: 'Focused study', minutes: Math.round(mins * 0.6), type: 'study' },
          { label: 'Quick practice', minutes: Math.round(mins * 0.4), type: 'practice' },
        ],
        tip: 'With limited time, focus on one concept per day and do deliberate practice.',
      };
    } else if (mins <= 60) {
      return {
        totalMinutes: mins,
        blocks: [
          { label: 'Study / video / reading', minutes: Math.round(mins * 0.5), type: 'study' },
          { label: 'Hands-on practice', minutes: Math.round(mins * 0.35), type: 'practice' },
          { label: 'Review & notes', minutes: Math.round(mins * 0.15), type: 'review' },
        ],
        tip: 'One hour is the sweet spot. Cover one topic, practice it, then journal what you learned.',
      };
    } else {
      return {
        totalMinutes: mins,
        blocks: [
          { label: 'Concept study (video/docs)', minutes: Math.round(mins * 0.35), type: 'study' },
          { label: 'Guided practice', minutes: Math.round(mins * 0.3), type: 'practice' },
          { label: 'Independent project work', minutes: Math.round(mins * 0.25), type: 'project' },
          { label: 'Review, notes & planning', minutes: Math.round(mins * 0.1), type: 'review' },
        ],
        tip: 'Extended sessions let you go deeper. Alternate between learning and building.',
      };
    }
  }

  scoreFeasibility(scoutData) {
    let score = 100;
    const warnings = [];

    // Difficulty vs time budget
    if (scoutData.difficultyProfile.score >= 8 && scoutData.dailyHours < 1.5) {
      score -= 20;
      warnings.push('This is a hard skill with limited daily time. Consider focusing on fundamentals only.');
    }
    if (scoutData.difficultyProfile.score >= 6 && scoutData.dailyHours < 0.5) {
      score -= 30;
      warnings.push('30 minutes/day is tight for this skill. Progress will be slower — stay consistent.');
    }

    // Level mismatch
    if (scoutData.currentLevel === 'advanced' && scoutData.difficultyProfile.score <= 3) {
      score -= 10;
      warnings.push('You may find this too easy. Consider a more advanced specialization.');
    }

    // Resource availability
    if (scoutData.resources.length < 5) {
      score -= 10;
      warnings.push('Limited curated resources found. You may need to supplement with your own searches.');
    }

    // Prerequisites
    if (scoutData.prerequisites.length > 3) {
      score -= 15;
      warnings.push('Multiple prerequisites detected. Week 1 will include prerequisite review.');
    }

    return {
      score: Math.max(0, score),
      label: score >= 80 ? 'Highly feasible' : score >= 60 ? 'Feasible with effort' : score >= 40 ? 'Challenging but possible' : 'Very ambitious',
      grade: score >= 80 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : 'D',
      warnings,
    };
  }

  buildDaySkeleton(weeklyPlan, resourcePlan, dailyStructure, scoutData) {
    const days = [];
    for (let day = 1; day <= 30; day++) {
      const weekIdx = Math.min(3, Math.floor((day - 1) / 7));
      const week = weeklyPlan[weekIdx];
      const dayInWeek = ((day - 1) % 7) + 1;

      // Determine which topic this day covers
      const topicIdx = Math.min(week.topics.length - 1, Math.floor((dayInWeek - 1) / 7 * week.topics.length));
      const topic = week.topics[topicIdx] || week.topics[week.topics.length - 1] || 'Review & practice';

      // Determine day type
      let dayType;
      if (dayInWeek === 7) dayType = 'rest-and-review';
      else if (dayInWeek <= 2) dayType = 'learn';
      else if (dayInWeek <= 5) dayType = 'practice';
      else dayType = 'project';

      // Get week resources
      const weekRes = resourcePlan.find(r => r.week === week.week)?.resources || [];

      // Is this a milestone day?
      const milestone = scoutData.milestones.find(m => m.day === day);

      days.push({
        day,
        week: weekIdx + 1,
        weekLabel: week.label,
        dayInWeek,
        topic,
        dayType,
        timeMinutes: dailyStructure.totalMinutes,
        blocks: dailyStructure.blocks,
        suggestedResources: weekRes.slice(0, 2).map(r => r.name),
        milestone: milestone || null,
        isRestDay: dayInWeek === 7,
      });
    }
    return days;
  }
}
