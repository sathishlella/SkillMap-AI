// SkillMap AI — API Endpoint
// POST /api/generate
// Body: { skill: string, level?: string, dailyHours?: string }
// Returns: Full 30-day learning roadmap

import dotenv from 'dotenv';
dotenv.config();

import { Scout } from '../lib/scout.js';
import { Analyst } from '../lib/analyst.js';
import { Executor } from '../lib/executor.js';
import { Supervisor } from '../lib/supervisor.js';

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  try {
    const { skill, level = 'beginner', dailyHours = '1' } = req.body || {};

    if (!skill || typeof skill !== 'string' || skill.trim().length < 2) {
      return res.status(400).json({ error: 'Please provide a skill to learn (at least 2 characters)' });
    }
    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ error: 'GROQ_API_KEY not configured' });
    }

    // 1. Scout — gather intelligence
    const scout = new Scout();
    const scoutData = await scout.gather(skill, level, dailyHours);

    // 2. Analyst — structure the plan (zero LLM)
    const analyst = new Analyst();
    const analystData = analyst.analyze(scoutData);

    // 3. Executor — generate full roadmap (1 LLM call)
    const executor = new Executor();
    const roadmap = await executor.generate(analystData);

    // 4. Supervisor — validate quality (1 LLM call)
    const supervisor = new Supervisor();
    const validated = await supervisor.validate(roadmap, analystData);

    return res.status(200).json(validated);
  } catch (err) {
    console.error('SkillMap API error:', err);
    return res.status(500).json({
      error: 'Failed to generate roadmap',
      message: err.message,
    });
  }
}
