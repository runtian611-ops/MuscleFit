import { config } from '../config.js';
import { ApiError } from '../lib/errors.js';

/** 极简内存限流：单 IP 每分钟 N 次，仅用于 AI 生成等昂贵接口 */
export function rateLimit({ max = config.rateLimitPerMin, windowMs = 60000 } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || now > entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
      res.set('retry-after', String(retryAfterSec));
      return next(new ApiError('RATE_LIMITED', '请求过于频繁，请稍后再试', { retryAfterSec }));
    }
    return next();
  };
}
