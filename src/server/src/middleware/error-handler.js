import { ApiError } from '../lib/errors.js';
import { fail } from '../lib/response.js';

export function notFoundHandler(req, res) {
  return fail(res, 404, 'NOT_FOUND', `接口不存在：${req.method} ${req.path}`);
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return fail(res, err.status, err.code, err.message, err.details);
  }
  // express.json 解析失败
  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return fail(res, 400, 'INVALID_INPUT', '请求体不是合法 JSON');
  }
  if (err?.type === 'entity.too.large') {
    return fail(res, 400, 'INVALID_INPUT', '请求体过大');
  }
  console.error('[internal]', err);
  return fail(res, 500, 'INTERNAL', '服务器内部错误');
}
