import { Router } from 'express';
import { config } from '../config.js';
import { ApiError } from '../lib/errors.js';
import { ok, parseList, parseNumberList } from '../lib/response.js';
import {
  muscles,
  muscleById,
  actions,
  actionById,
  toMuscleCard,
  toActionSummary,
  queryActions,
} from '../lib/store.js';
import { buildTtsText } from '../lib/tts-text.js';

export const metaRouter = Router();

metaRouter.get('/health', (req, res) => {
  return ok(res, {
    status: 'ok',
    version: config.version,
    mode: config.ai.mock ? 'mock' : 'ai',
    counts: { muscles: muscles.length, actions: actions.length },
    uptimeSec: Math.round(process.uptime()),
  });
});

metaRouter.get('/muscles', (req, res) => {
  return ok(res, muscles.map(toMuscleCard));
});

metaRouter.get('/muscles/:id', (req, res) => {
  const muscle = muscleById.get(req.params.id);
  if (!muscle) throw new ApiError('NOT_FOUND', `肌群不存在：${req.params.id}`);

  const exerciseIds = muscle.exerciseIds.filter((id) => actionById.has(id));
  const stretchIds = muscle.stretchIds.filter((id) => actionById.has(id));
  return ok(res, {
    ...muscle,
    exercises: exerciseIds.map((id) => toActionSummary(actionById.get(id))),
    stretches: stretchIds.map((id) => toActionSummary(actionById.get(id))),
  });
});

metaRouter.get('/actions', (req, res) => {
  const list = queryActions({
    muscleId: typeof req.query.muscleId === 'string' ? req.query.muscleId : undefined,
    equipment: parseList(req.query.equipment),
    category: parseList(req.query.category),
    difficulty: parseNumberList(req.query.difficulty),
    q: typeof req.query.q === 'string' ? req.query.q : undefined,
  });
  return ok(res, list.map(toActionSummary), { total: list.length });
});

metaRouter.get('/actions/:id', (req, res) => {
  const action = actionById.get(req.params.id);
  if (!action) throw new ApiError('NOT_FOUND', `动作不存在：${req.params.id}`);
  return ok(res, { ...action, ttsText: buildTtsText(action) });
});
