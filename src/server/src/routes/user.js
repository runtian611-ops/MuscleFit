import { Router } from 'express';
import { ok } from '../lib/response.js';
import { normalizeProfile, defaultProfile } from '../lib/profile.js';
import { getUserProfile, saveUserProfile } from '../lib/storage.js';

export const userRouter = Router();

userRouter.get('/user/profile', (req, res) => {
  const saved = getUserProfile();
  return ok(res, saved || defaultProfile(), { hasProfile: Boolean(saved) });
});

userRouter.put('/user/profile', (req, res) => {
  const profile = normalizeProfile(req.body?.profile ?? req.body);
  const saved = saveUserProfile({ ...profile, updatedAt: new Date().toISOString() });
  return ok(res, saved);
});
