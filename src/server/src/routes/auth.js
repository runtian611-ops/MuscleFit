import { Router } from 'express';
import { ok } from '../lib/response.js';
import { getAuthStatus, bindWechat } from '../lib/auth.js';

export const authRouter = Router();

authRouter.get('/auth/status', (req, res) => ok(res, getAuthStatus()));

authRouter.post('/auth/bind-wechat', async (req, res, next) => {
  try {
    const result = await bindWechat(req.body?.code);
    return ok(res, result);
  } catch (e) {
    return next(e);
  }
});
