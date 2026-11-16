import { newRequestId } from '../lib/response.js';

export function requestContext(req, res, next) {
  const id = newRequestId();
  res.locals.requestId = id;
  res.setHeader('X-Request-Id', id);
  const startedAt = Date.now();
  res.on('finish', () => {
    if (process.env.LOG_LEVEL === 'silent') return;
    const ms = Date.now() - startedAt;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms ${id}`);
  });
  next();
}
