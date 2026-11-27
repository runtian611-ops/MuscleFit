import { Router } from 'express';
import { ApiError } from '../lib/errors.js';
import { ok } from '../lib/response.js';
import { actionById } from '../lib/store.js';
import { normalizeProfile, defaultProfile } from '../lib/profile.js';
import { getUserProfile, saveUserProfile, savePlan, getPlan } from '../lib/storage.js';
import { generatePlan } from '../lib/plan-service.js';
import { rebuildDay } from '../lib/mock-engine.js';
import { buildCycle } from '../lib/cycle.js';
import { validatePlan } from '../lib/validator.js';
import { rateLimit } from '../middleware/rate-limit.js';

export const planRouter = Router();
const aiLimiter = rateLimit();

function resolveUser(body) {
  if (body?.profile) return normalizeProfile(body.profile);
  const saved = getUserProfile();
  if (saved) return normalizeProfile(saved);
  return defaultProfile();
}

function ensureValid(plan, user) {
  const result = validatePlan(plan, user, actionById);
  if (!result.valid) {
    throw new ApiError('PLAN_VALIDATION_FAILED', '计划未通过安全校验，已拦截', result.errors);
  }
  return plan;
}

planRouter.post('/plan/generate', aiLimiter, async (req, res, next) => {
  try {
    const user = resolveUser(req.body);
    if (req.body?.profile) saveUserProfile({ ...user, updatedAt: new Date().toISOString() });

    const { plan, meta } = await generatePlan(user);
    ensureValid(plan, user);
    savePlan(plan);

    return ok(res, plan, { ...meta, cached: false });
  } catch (err) {
    return next(err);
  }
});

planRouter.post('/plan/adjust', (req, res) => {
  const { planId, dayOfWeek } = req.body || {};
  if (!planId) throw new ApiError('INVALID_INPUT', '缺少 planId');

  const plan = getPlan(planId);
  if (!plan) throw new ApiError('NOT_FOUND', `计划不存在：${planId}`);

  const user = getUserProfile() ? normalizeProfile(getUserProfile()) : defaultProfile();
  const target = dayOfWeek ?? plan.days[0].dayOfWeek;
  const adjusted = rebuildDay(plan, Number(target), user);
  adjusted.source = plan.source;
  ensureValid(adjusted, user);
  savePlan(adjusted);

  return res.json({
    ok: true,
    data: adjusted,
    meta: { requestId: req.requestId, adjustedDay: Number(target) },
  });
});

planRouter.get('/plan/:planId', (req, res) => {
  const plan = getPlan(req.params.planId);
  if (!plan) throw new ApiError('NOT_FOUND', `计划不存在：${req.params.planId}`);
  return ok(res, plan, { cached: true });
});

planRouter.post('/plan/cycle', (req, res) => {
  const { planId, months, startDate } = req.body || {};
  if (!planId) throw new ApiError('INVALID_INPUT', '缺少 planId');
  const plan = getPlan(planId);
  if (!plan) throw new ApiError('NOT_FOUND', `计划不存在：${planId}`);
  const cycle = buildCycle(plan, { months, startDate });
  return ok(res, cycle);
});
