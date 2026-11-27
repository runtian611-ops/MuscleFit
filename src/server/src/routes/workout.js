import { Router } from 'express';
import { ok } from '../lib/response.js';
import { ApiError } from '../lib/errors.js';
import { logWorkout, queryWorkouts, getWorkoutStats, getProgressionFor } from '../lib/workout.js';

export const workoutRouter = Router();

workoutRouter.post('/workout/log', (req, res) => {
  const entry = logWorkout(req.body);
  return ok(res, entry);
});

workoutRouter.get('/workout/log', (req, res) => {
  const { from, to, limit } = req.query;
  const list = queryWorkouts({
    from: from || undefined,
    to: to || undefined,
    limit: limit ? Number(limit) : undefined,
  });
  return ok(res, list, { count: list.length });
});

workoutRouter.get('/workout/stats', (req, res) => {
  return ok(res, getWorkoutStats());
});

workoutRouter.get('/workout/progression/:actionId', (req, res) => {
  const result = getProgressionFor(req.params.actionId);
  return ok(res, result);
});
