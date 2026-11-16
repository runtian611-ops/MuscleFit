import { randomUUID } from 'node:crypto';

/** 统一成功体：{ ok, data, meta } */
export function ok(res, data, meta = {}) {
  return res.json({
    ok: true,
    data,
    meta: {
      requestId: res.locals.requestId,
      cached: meta.cached ?? false,
      ...meta,
    },
  });
}

/** 统一失败体：{ ok:false, error:{ code, message, details } } */
export function fail(res, status, code, message, details) {
  return res.status(status).json({
    ok: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
      requestId: res.locals.requestId,
    },
  });
}

export function newRequestId() {
  return randomUUID().replace(/-/g, '').slice(0, 12);
}

/** 解析 `a,b,c` 形式的查询参数为数组，并去重 */
export function parseList(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const arr = String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return arr.length ? [...new Set(arr)] : undefined;
}

export function parseNumberList(value) {
  const arr = parseList(value);
  if (!arr) return undefined;
  const nums = arr.map(Number).filter((n) => Number.isFinite(n));
  return nums.length ? nums : undefined;
}
