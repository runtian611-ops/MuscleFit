export const ErrorCodes = {
  INVALID_INPUT: 'INVALID_INPUT',
  NOT_FOUND: 'NOT_FOUND',
  PLAN_VALIDATION_FAILED: 'PLAN_VALIDATION_FAILED',
  RATE_LIMITED: 'RATE_LIMITED',
  AI_TIMEOUT: 'AI_TIMEOUT',
  AI_UPSTREAM_ERROR: 'AI_UPSTREAM_ERROR',
  TTS_FAILED: 'TTS_FAILED',
  NOT_CONFIGURED: 'NOT_CONFIGURED',
  INTERNAL: 'INTERNAL',
};

const STATUS = {
  INVALID_INPUT: 400,
  NOT_FOUND: 404,
  PLAN_VALIDATION_FAILED: 422,
  RATE_LIMITED: 429,
  AI_TIMEOUT: 504,
  AI_UPSTREAM_ERROR: 502,
  TTS_FAILED: 502,
  NOT_CONFIGURED: 503,
  INTERNAL: 500,
};

export class ApiError extends Error {
  constructor(code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.code = code in STATUS ? code : 'INTERNAL';
    this.status = STATUS[this.code] ?? 500;
    this.details = details;
  }
}
