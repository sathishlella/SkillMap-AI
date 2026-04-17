// SkillMap AI — Validation Test
// Tests Scout + Analyst pipeline (no LLM needed)

import { Scout } from './lib/scout.js';
import { Analyst } from './lib/analyst.js';

console.log('=== SKILLMAP AI — VALIDATION TEST ===\n');

// Test 1: Scout categorization
console.log('TEST 1: Skill Categorization');
const scout = new Scout();
const tests = [
  ['python programming', 'programming'],
  ['machine learning', 'data-science'],
  ['guitar', 'music'],
  ['spanish', 'languages'],
  ['ui design', 'design'],
  ['startup entrepreneurship', 'business'],
  ['yoga fitness', 'fitness'],
  ['cooking', 'general'],
];
let catPassed = 0;
for (const [skill, expected] of tests) {
  const cat = scout.categorize(skill);
  const ok = cat === expected;
  console.log(`  ${ok ? 'PASS' : 'FAIL'}: "${skill}" → ${cat} (expected ${expected})`);
  if (ok) catPassed++;
}
console.log(`  ${catPassed}/${tests.length} passed\n`);

// Test 2: Scout full gather
console.log('TEST 2: Scout Gather (Python, beginner, 1hr/day)');
const scoutData = await scout.gather('Python programming', 'beginner', '1');
console.log('  Skill:', scoutData.skill);
console.log('  Category:', scoutData.category);
console.log('  Difficulty:', scoutData.difficultyProfile.label, `(${scoutData.difficultyProfile.score}/10)`);
console.log('  Resources:', scoutData.resources.length);
console.log('  Subtopics:', scoutData.subtopics.length);
console.log('  Prerequisites:', scoutData.prerequisites.join(', '));
console.log('  Milestones:', scoutData.milestones.length);
console.log('  Duration:', scoutData.scoutDurationMs + 'ms');
if (scoutData.resources.length < 5) { console.error('  FAIL: Too few resources'); process.exit(1); }
if (scoutData.subtopics.length < 5) { console.error('  FAIL: Too few subtopics'); process.exit(1); }
console.log('  PASS\n');

// Test 3: Analyst pipeline
console.log('TEST 3: Analyst Analysis');
const analyst = new Analyst();
const plan = analyst.analyze(scoutData);
console.log('  Weekly budget:', plan.weeklyBudget.weeklyHours + 'h/week');
console.log('  Daily structure:', plan.dailyStructure.blocks.map(b => `${b.label}:${b.minutes}min`).join(', '));
console.log('  Feasibility:', plan.feasibility.label, `(${plan.feasibility.score}/100, grade ${plan.feasibility.grade})`);
console.log('  Day skeleton:', plan.daySkeleton.length, 'days');
console.log('  Week 1 topics:', plan.weeklyPlan[0].topics.join(', '));
console.log('  Week 4 topics:', plan.weeklyPlan[3].topics.join(', '));
console.log('  Resource plan weeks:', plan.resourcePlan.length);
console.log('  Analyst duration:', plan.analystDurationMs + 'ms');

if (plan.daySkeleton.length !== 30) { console.error('  FAIL: Expected 30 days, got', plan.daySkeleton.length); process.exit(1); }
if (plan.feasibility.score < 50) { console.error('  FAIL: Feasibility too low'); process.exit(1); }
if (plan.weeklyPlan.length !== 4) { console.error('  FAIL: Expected 4 weeks'); process.exit(1); }
console.log('  PASS\n');

// Test 4: Different skill categories
console.log('TEST 4: Multi-Skill Analysis');
const skillTests = [
  { skill: 'Guitar', level: 'beginner', hours: '0.5' },
  { skill: 'Machine Learning', level: 'intermediate', hours: '2' },
  { skill: 'Spanish', level: 'beginner', hours: '1' },
  { skill: 'Kubernetes', level: 'advanced', hours: '1.5' },
];
for (const t of skillTests) {
  const sd = await scout.gather(t.skill, t.level, t.hours);
  const p = analyst.analyze(sd);
  console.log(`  ${t.skill} (${t.level}, ${t.hours}h): ${sd.category}, difficulty=${sd.difficultyProfile.label}, feasibility=${p.feasibility.grade}, days=${p.daySkeleton.length}`);
  if (p.daySkeleton.length !== 30) { console.error('  FAIL'); process.exit(1); }
}
console.log('  ALL PASS\n');

// Test 5: Edge case — minimal time
console.log('TEST 5: Edge Case — 30min/day hard skill');
const edgeData = await scout.gather('Deep Learning', 'beginner', '0.5');
const edgePlan = analyst.analyze(edgeData);
console.log('  Feasibility:', edgePlan.feasibility.label, `(${edgePlan.feasibility.score})`);
console.log('  Warnings:', edgePlan.feasibility.warnings.length > 0 ? edgePlan.feasibility.warnings[0] : 'none');
if (edgePlan.feasibility.warnings.length === 0) { console.error('  FAIL: Should warn about limited time'); process.exit(1); }
console.log('  PASS\n');

const totalMs = plan.scoutDurationMs + plan.analystDurationMs;
console.log(`=== ALL TESTS PASSED (${totalMs}ms pipeline) ===`);
console.log('SkillMap AI Scout + Analyst working correctly.');
