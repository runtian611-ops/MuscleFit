import { randomUUID } from 'node:crypto';
import { config } from '../config.js';
import { actionById } from './store.js';
import { chatJson } from './ai-client.js';
import { buildMessages } from './prompt.js';
import { generateTemplatePlan, estimateDayMinutes } from './mock-engine.js';
import { validatePlan } from './validator.js';
import { DISCLAIMER, DEFAULT_SAFETY_NOTE } from './domain.js';

const INJURY_NOTE = {
  shoulder: '肩部有伤：任何动作出现肩前侧刺痛立即停止。',
  knee: '膝部有伤：膝盖始终与脚尖同向，疼痛时减小幅度。',
  lower_back: '腰部有伤：全程保持脊柱中立，训练中不要憋气。',
  ankle: '踝部有伤：训练前充分活动踝关节。',
  wrist: '腕部有伤：腕关节保持中立位。',
  elbow: '肘部有伤：弯举类动作降低负荷。',
  neck: '颈部有伤：避免颈部代偿用力。',
};

/** 把模型输出补齐为内部计划结构（不改动作选择） */
export function normalizePlan(raw, user) {
  const days = (Array.isArray(raw?.days) ? raw.days : []).map((d, i) => {
    const blocks = (Array.isArray(d.blocks) ? d.blocks : []).slice(0, 8).map((b) => {
      const action = actionById.get(b.actionId);
      return {
        actionId: b.actionId,
        nameCn: action?.nameCn || b.nameCn || b.actionId,
        sets: Math.min(6, Math.max(1, Number(b.sets) || 3)),
        reps: String(b.reps || '8-12'),
        restSec: Math.min(300, Math.max(20, Number(b.restSec) || 90)),
        loadHint: b.loadHint || '',
      };
    });
    const stretches = (Array.isArray(d.stretches) ? d.stretches : []).slice(0, 6).map((s) => {
      const action = actionById.get(s.actionId);
      return {
        actionId: s.actionId,
        nameCn: action?.nameCn || s.actionId,
        sets: Math.min(4, Math.max(1, Number(s.sets) || 2)),
        durationSec: Math.min(60, Math.max(15, Number(s.durationSec) || 30)),
      };
    });
    return {
      dayOfWeek: Number(d.dayOfWeek) || i + 1,
      title: String(d.title || `训练日 ${i + 1}`),
      focusMuscles: Array.isArray(d.focusMuscles) ? d.focusMuscles : [],
      blocks,
      stretches,
      estimatedMinutes: Number(d.estimatedMinutes) || estimateDayMinutes(blocks, stretches),
    };
  });

  const safetyNotes = (Array.isArray(raw?.safetyNotes) ? raw.safetyNotes : [])
    .filter((n) => typeof n === 'string' && n.trim())
    .slice(0, 6);
  for (const injury of user.injuries) {
    if (INJURY_NOTE[injury]) safetyNotes.push(INJURY_NOTE[injury]);
  }
  if (safetyNotes.length === 0) safetyNotes.push(DEFAULT_SAFETY_NOTE);

  return {
    planId: `plan_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}_${randomUUID().slice(0, 4)}`,
    createdAt: new Date().toISOString(),
    goal: user.goal,
    weeks: Math.min(12, Math.max(1, Number(raw?.weeks) || 4)),
    daysPerWeek: user.daysPerWeek,
    source: 'ai',
    days,
    safetyNotes: [...new Set(safetyNotes)],
    disclaimer: typeof raw?.disclaimer === 'string' && raw.disclaimer.trim() ? raw.disclaimer : DISCLAIMER,
  };
}

/**
 * 生成计划：AI 优先，两次失败则降级为规则模板（source=template），
 * 任何情况下都不会把未通过校验的计划交给用户。
 */
export async function generatePlan(user) {
  if (config.ai.mock) {
    return { plan: generateTemplatePlan(user), meta: { source: 'template', mocked: true } };
  }

  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const raw = await chatJson(buildMessages(user));
      const plan = normalizePlan(raw, user);
      const result = validatePlan(plan, user, actionById);
      if (result.valid) return { plan, meta: { source: 'ai', attempt } };
      lastError = result.errors;
    } catch (err) {
      lastError = [{ rule: err.code || 'AI_ERROR', message: err.message }];
      if (err.code === 'AI_TIMEOUT') break;
    }
  }

  return {
    plan: generateTemplatePlan(user),
    meta: { source: 'template', fallbackReason: lastError, mocked: false },
  };
}
