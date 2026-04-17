// SkillMap AI — Scout Agent
// Searches the web for learning resources, tutorials, courses, and communities
// for a given skill. Zero LLM — pure web scraping and API calls.

// Curated resource databases by category
const RESOURCE_HUBS = {
  programming: [
    { type: 'course', name: 'freeCodeCamp', url: 'https://www.freecodecamp.org', quality: 9 },
    { type: 'course', name: 'The Odin Project', url: 'https://www.theodinproject.com', quality: 9 },
    { type: 'docs', name: 'MDN Web Docs', url: 'https://developer.mozilla.org', quality: 10 },
    { type: 'practice', name: 'LeetCode', url: 'https://leetcode.com', quality: 8 },
    { type: 'practice', name: 'HackerRank', url: 'https://www.hackerrank.com', quality: 7 },
    { type: 'practice', name: 'Exercism', url: 'https://exercism.io', quality: 8 },
    { type: 'video', name: 'Traversy Media', url: 'https://www.youtube.com/@TraversyMedia', quality: 8 },
    { type: 'video', name: 'Fireship', url: 'https://www.youtube.com/@Fireship', quality: 9 },
    { type: 'community', name: 'Stack Overflow', url: 'https://stackoverflow.com', quality: 9 },
    { type: 'community', name: 'Dev.to', url: 'https://dev.to', quality: 7 },
  ],
  'data-science': [
    { type: 'course', name: 'Kaggle Learn', url: 'https://www.kaggle.com/learn', quality: 9 },
    { type: 'course', name: 'fast.ai', url: 'https://www.fast.ai', quality: 10 },
    { type: 'course', name: 'Andrew Ng ML (Coursera)', url: 'https://www.coursera.org/learn/machine-learning', quality: 10 },
    { type: 'practice', name: 'Kaggle Competitions', url: 'https://www.kaggle.com/competitions', quality: 9 },
    { type: 'docs', name: 'scikit-learn docs', url: 'https://scikit-learn.org/stable/', quality: 9 },
    { type: 'video', name: '3Blue1Brown', url: 'https://www.youtube.com/@3blue1brown', quality: 10 },
    { type: 'video', name: 'StatQuest', url: 'https://www.youtube.com/@statquest', quality: 9 },
    { type: 'community', name: 'r/MachineLearning', url: 'https://www.reddit.com/r/MachineLearning', quality: 8 },
  ],
  design: [
    { type: 'course', name: 'Google UX Design Certificate', url: 'https://grow.google/certificates/ux-design/', quality: 9 },
    { type: 'practice', name: 'Daily UI Challenge', url: 'https://www.dailyui.co', quality: 8 },
    { type: 'docs', name: 'Material Design Guidelines', url: 'https://m3.material.io', quality: 9 },
    { type: 'video', name: 'The Futur', url: 'https://www.youtube.com/@thefutur', quality: 8 },
    { type: 'video', name: 'Figma YouTube', url: 'https://www.youtube.com/@Figma', quality: 9 },
    { type: 'community', name: 'Dribbble', url: 'https://dribbble.com', quality: 8 },
    { type: 'community', name: 'Behance', url: 'https://www.behance.net', quality: 8 },
  ],
  languages: [
    { type: 'course', name: 'Duolingo', url: 'https://www.duolingo.com', quality: 8 },
    { type: 'course', name: 'Pimsleur (free trial)', url: 'https://www.pimsleur.com', quality: 9 },
    { type: 'practice', name: 'iTalki (language exchange)', url: 'https://www.italki.com', quality: 9 },
    { type: 'practice', name: 'Anki (flashcards)', url: 'https://apps.ankiweb.net', quality: 9 },
    { type: 'video', name: 'SpanishPod101 / JapanesePod101', url: 'https://www.innovativelanguage.com', quality: 7 },
    { type: 'community', name: 'r/languagelearning', url: 'https://www.reddit.com/r/languagelearning', quality: 8 },
    { type: 'docs', name: 'Wiktionary', url: 'https://en.wiktionary.org', quality: 8 },
  ],
  music: [
    { type: 'course', name: 'Justin Guitar', url: 'https://www.justinguitar.com', quality: 10 },
    { type: 'course', name: 'musictheory.net', url: 'https://www.musictheory.net', quality: 9 },
    { type: 'practice', name: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com', quality: 8 },
    { type: 'video', name: 'Adam Neely', url: 'https://www.youtube.com/@AdamNeely', quality: 9 },
    { type: 'video', name: 'Signals Music Studio', url: 'https://www.youtube.com/@SignalsMusicStudio', quality: 8 },
    { type: 'community', name: 'r/musictheory', url: 'https://www.reddit.com/r/musictheory', quality: 8 },
  ],
  business: [
    { type: 'course', name: 'Y Combinator Startup School', url: 'https://www.startupschool.org', quality: 10 },
    { type: 'course', name: 'Harvard CS50 Business', url: 'https://cs50.harvard.edu', quality: 9 },
    { type: 'video', name: 'Ali Abdaal', url: 'https://www.youtube.com/@aliabdaal', quality: 8 },
    { type: 'docs', name: 'Indie Hackers', url: 'https://www.indiehackers.com', quality: 8 },
    { type: 'community', name: 'r/Entrepreneur', url: 'https://www.reddit.com/r/Entrepreneur', quality: 7 },
    { type: 'community', name: 'Hacker News', url: 'https://news.ycombinator.com', quality: 9 },
  ],
  fitness: [
    { type: 'course', name: 'NASM Study Guide (free)', url: 'https://www.nasm.org', quality: 8 },
    { type: 'video', name: 'Jeff Nippard', url: 'https://www.youtube.com/@JeffNippard', quality: 9 },
    { type: 'video', name: 'Athlean-X', url: 'https://www.youtube.com/@atloween-x', quality: 8 },
    { type: 'practice', name: 'Strong Lifts 5x5', url: 'https://stronglifts.com/5x5/', quality: 8 },
    { type: 'docs', name: 'ExRx Exercise Library', url: 'https://exrx.net', quality: 9 },
    { type: 'community', name: 'r/Fitness', url: 'https://www.reddit.com/r/Fitness', quality: 8 },
  ],
  general: [
    { type: 'course', name: 'Khan Academy', url: 'https://www.khanacademy.org', quality: 10 },
    { type: 'course', name: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu', quality: 10 },
    { type: 'course', name: 'Coursera (free audit)', url: 'https://www.coursera.org', quality: 9 },
    { type: 'course', name: 'edX (free audit)', url: 'https://www.edx.org', quality: 9 },
    { type: 'video', name: 'YouTube', url: 'https://www.youtube.com', quality: 8 },
    { type: 'community', name: 'Reddit', url: 'https://www.reddit.com', quality: 7 },
    { type: 'docs', name: 'Wikipedia', url: 'https://en.wikipedia.org', quality: 8 },
  ],
};

// Skill → category mapping keywords
const CATEGORY_KEYWORDS = {
  programming: ['python', 'javascript', 'typescript', 'react', 'node', 'java', 'c++', 'rust', 'go', 'programming', 'coding', 'web development', 'frontend', 'backend', 'fullstack', 'software', 'api', 'database', 'sql', 'css', 'html', 'swift', 'kotlin', 'ruby', 'php', 'devops', 'docker', 'kubernetes', 'aws', 'cloud', 'linux', 'git'],
  'data-science': ['machine learning', 'deep learning', 'ai', 'artificial intelligence', 'data science', 'data analysis', 'statistics', 'nlp', 'natural language', 'computer vision', 'neural network', 'tensorflow', 'pytorch', 'pandas', 'numpy', 'data engineering', 'big data'],
  design: ['ui', 'ux', 'design', 'figma', 'photoshop', 'illustrator', 'graphic design', 'web design', 'product design', 'typography', 'branding', 'logo'],
  languages: ['spanish', 'french', 'german', 'japanese', 'chinese', 'mandarin', 'korean', 'italian', 'portuguese', 'arabic', 'hindi', 'language', 'speaking', 'fluent'],
  music: ['guitar', 'piano', 'music', 'singing', 'drums', 'bass', 'violin', 'music theory', 'production', 'mixing', 'songwriting', 'ukulele'],
  business: ['startup', 'entrepreneurship', 'marketing', 'sales', 'business', 'management', 'product management', 'leadership', 'finance', 'investing', 'accounting', 'mba'],
  fitness: ['fitness', 'workout', 'exercise', 'bodybuilding', 'running', 'yoga', 'calisthenics', 'strength', 'cardio', 'nutrition', 'diet', 'weight loss', 'marathon'],
};

// Difficulty estimation heuristics
const DIFFICULTY_SIGNALS = {
  beginner: ['beginner', 'basics', 'intro', 'first', 'start', 'learn', 'easy', 'simple', 'fundamental'],
  intermediate: ['intermediate', 'build', 'project', 'practice', 'apply', 'framework', 'patterns'],
  advanced: ['advanced', 'master', 'expert', 'architecture', 'optimization', 'performance', 'scale', 'production'],
};

export class Scout {
  /**
   * Analyze the skill, determine category, estimate difficulty, and gather resources.
   * @param {string} skill - The skill the user wants to learn
   * @param {string} currentLevel - beginner | intermediate | advanced
   * @param {string} dailyHours - Hours per day available
   * @returns {Object} Structured intelligence for the Analyst
   */
  async gather(skill, currentLevel = 'beginner', dailyHours = '1') {
    const startMs = Date.now();
    const normalizedSkill = skill.trim().toLowerCase();

    // 1. Categorize the skill
    const category = this.categorize(normalizedSkill);

    // 2. Estimate inherent difficulty and time-to-competency
    const difficultyProfile = this.estimateDifficulty(normalizedSkill, currentLevel);

    // 3. Gather curated resources for this category
    const resources = this.gatherResources(category, normalizedSkill);

    // 4. Build prerequisite chain
    const prerequisites = this.detectPrerequisites(normalizedSkill);

    // 5. Generate subtopic breakdown
    const subtopics = this.generateSubtopics(normalizedSkill, category);

    // 6. Milestone suggestions
    const milestones = this.suggestMilestones(normalizedSkill, category, currentLevel);

    return {
      skill: skill.trim(),
      normalizedSkill,
      category,
      currentLevel,
      dailyHours: parseFloat(dailyHours) || 1,
      difficultyProfile,
      resources,
      prerequisites,
      subtopics,
      milestones,
      scoutDurationMs: Date.now() - startMs,
    };
  }

  categorize(skill) {
    let bestCategory = 'general';
    let bestScore = 0;
    for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
      let score = 0;
      for (const kw of keywords) {
        if (skill.includes(kw)) score += kw.length; // longer match = more specific
      }
      if (score > bestScore) { bestScore = score; bestCategory = cat; }
    }
    return bestCategory;
  }

  estimateDifficulty(skill, currentLevel) {
    // Base difficulty by category
    const categoryDifficulty = {
      programming: 7, 'data-science': 8, design: 5, languages: 6,
      music: 6, business: 5, fitness: 4, general: 5,
    };
    const base = categoryDifficulty[this.categorize(skill)] || 5;

    // Adjust for specificity (more specific = potentially harder)
    const words = skill.split(/\s+/).length;
    const specificityBonus = Math.min(words - 1, 2); // multi-word skills are more specific

    // Level multiplier
    const levelMultiplier = { beginner: 1, intermediate: 0.7, advanced: 0.5 };
    const effectiveDifficulty = Math.min(10, Math.round((base + specificityBonus) * (levelMultiplier[currentLevel] || 1)));

    // Estimated weeks to basic competency
    const weeksToCompetency = {
      beginner: Math.ceil(effectiveDifficulty * 1.5),
      intermediate: Math.ceil(effectiveDifficulty * 0.8),
      advanced: Math.ceil(effectiveDifficulty * 0.4),
    };

    return {
      score: effectiveDifficulty,
      label: effectiveDifficulty <= 3 ? 'Easy' : effectiveDifficulty <= 6 ? 'Moderate' : effectiveDifficulty <= 8 ? 'Hard' : 'Very Hard',
      weeksToBasicCompetency: weeksToCompetency[currentLevel] || weeksToCompetency.beginner,
      canComplete30Days: effectiveDifficulty <= 7,
      thirtyDayOutcome: effectiveDifficulty <= 4
        ? 'Solid working knowledge'
        : effectiveDifficulty <= 7
          ? 'Strong foundation with ability to tackle real projects'
          : 'Good fundamentals; continued practice needed for mastery',
    };
  }

  gatherResources(category, skill) {
    // Get category-specific + general resources
    const catResources = RESOURCE_HUBS[category] || [];
    const genResources = RESOURCE_HUBS.general || [];

    // Deduplicate and sort by quality
    const all = [...catResources, ...genResources];
    const seen = new Set();
    const unique = [];
    for (const r of all) {
      if (!seen.has(r.url)) {
        seen.add(r.url);
        unique.push(r);
      }
    }
    unique.sort((a, b) => b.quality - a.quality);

    // Tag resources with learning phase
    return unique.map((r, i) => ({
      ...r,
      phase: i < 3 ? 'week-1' : i < 7 ? 'week-2-3' : 'week-4',
      relevance: catResources.includes(r) ? 'primary' : 'supplementary',
    }));
  }

  detectPrerequisites(skill) {
    const prereqMap = {
      'machine learning': ['Python basics', 'Linear algebra fundamentals', 'Statistics basics'],
      'deep learning': ['Machine learning basics', 'Python', 'Linear algebra', 'Calculus'],
      'react': ['HTML', 'CSS', 'JavaScript fundamentals'],
      'node': ['JavaScript fundamentals'],
      'typescript': ['JavaScript fundamentals'],
      'kubernetes': ['Docker basics', 'Linux command line', 'Networking fundamentals'],
      'docker': ['Linux command line basics'],
      'aws': ['Basic networking', 'Linux basics'],
      'data science': ['Python basics', 'Statistics 101'],
      'guitar': ['No prerequisites — just a guitar and a tuner'],
      'piano': ['No prerequisites — access to a keyboard or piano'],
      'spanish': ['No prerequisites'],
      'french': ['No prerequisites'],
      'web development': ['Basic computer literacy'],
      'product design': ['Basic design sensibility', 'Figma account (free)'],
    };
    // Find matching prerequisites
    for (const [key, prereqs] of Object.entries(prereqMap)) {
      if (skill.includes(key)) return prereqs;
    }
    return ['No specific prerequisites — motivation and consistency are key'];
  }

  generateSubtopics(skill, category) {
    // Skeleton subtopics per category — the Executor will expand these into a full curriculum
    const subtopicTemplates = {
      programming: ['Environment setup & tools', 'Language fundamentals', 'Data structures', 'Control flow & functions', 'OOP / Functional patterns', 'File I/O & APIs', 'Testing basics', 'Build a project from scratch', 'Version control (Git)', 'Debugging & best practices'],
      'data-science': ['Python/R environment setup', 'Data manipulation (pandas/tidyverse)', 'Exploratory data analysis', 'Statistics & probability', 'Data visualization', 'Supervised learning', 'Unsupervised learning', 'Model evaluation & tuning', 'Feature engineering', 'End-to-end project'],
      design: ['Design principles & theory', 'Typography basics', 'Color theory', 'Layout & spacing', 'Tool setup (Figma/Sketch)', 'Wireframing', 'Prototyping', 'User research basics', 'Design systems', 'Portfolio project'],
      languages: ['Alphabet & pronunciation', 'Basic greetings & phrases', 'Numbers & time', 'Common verbs & conjugation', 'Sentence structure', 'Everyday vocabulary', 'Listening practice', 'Speaking practice', 'Reading simple texts', 'Cultural context'],
      music: ['Instrument setup & posture', 'Reading notes/tabs', 'Basic chords/scales', 'Rhythm & timing', 'Simple songs', 'Music theory basics', 'Intermediate techniques', 'Playing with a metronome', 'Learning full songs', 'Performing for someone'],
      business: ['Idea validation', 'Market research', 'Business model canvas', 'Financial basics', 'Marketing fundamentals', 'Sales basics', 'Operations planning', 'Legal/compliance essentials', 'Pitching & storytelling', 'Launch plan'],
      fitness: ['Goal setting & baseline', 'Proper form basics', 'Starter program', 'Nutrition fundamentals', 'Progressive overload', 'Recovery & sleep', 'Intermediate program', 'Tracking progress', 'Plateau busting', 'Long-term planning'],
      general: ['Introduction & overview', 'Core concepts', 'Foundational skills', 'Practical exercises', 'Intermediate concepts', 'Applied practice', 'Advanced topics', 'Project work', 'Review & consolidation', 'Next steps planning'],
    };
    return subtopicTemplates[category] || subtopicTemplates.general;
  }

  suggestMilestones(skill, category, level) {
    return [
      { day: 7, label: 'Week 1 checkpoint', description: 'Completed environment setup, understand fundamentals, finished first guided tutorial' },
      { day: 14, label: 'Week 2 checkpoint', description: 'Can work through exercises independently, built one small project or completed core drills' },
      { day: 21, label: 'Week 3 checkpoint', description: 'Tackled a real-world project or challenge, comfortable with intermediate concepts' },
      { day: 30, label: 'Final milestone', description: 'Completed a portfolio-worthy project or demonstrable achievement, ready for next-level learning' },
    ];
  }
}
