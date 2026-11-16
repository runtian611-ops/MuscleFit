import { Router } from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ApiError } from '../lib/errors.js';
import { ok } from '../lib/response.js';
import { actionById } from '../lib/store.js';
import { buildTtsText } from '../lib/tts-text.js';
import { config } from '../config.js';

export const ttsRouter = Router();

const VOICES = ['female', 'male'];

/**
 * GET /tts?actionId=db-bench-press&voice=female&speed=1
 * 若服务端已预生成 mp3 则返回音频地址；否则返回文本，由客户端本地 TTS 播报。
 */
ttsRouter.get('/tts', (req, res) => {
  const actionId = String(req.query.actionId || '').trim();
  if (!actionId) throw new ApiError('INVALID_INPUT', '缺少 actionId');

  const action = actionById.get(actionId);
  if (!action) throw new ApiError('NOT_FOUND', `动作不存在：${actionId}`);

  const voice = VOICES.includes(req.query.voice) ? req.query.voice : config.tts.voice;
  const rawSpeed = Number(req.query.speed);
  const speed = Number.isFinite(rawSpeed) ? Math.min(2, Math.max(0.5, rawSpeed)) : 1;

  const text = buildTtsText(action);
  const fileName = `${actionId}-${voice}-${speed}.mp3`;
  const filePath = join(config.tts.dir, fileName);
  const hasAudio = existsSync(filePath);

  return ok(
    res,
    {
      actionId,
      text,
      voice,
      speed,
      engine: hasAudio ? 'edge' : 'client',
      audioUrl: hasAudio ? `/audio/${fileName}` : null,
    },
    { cached: hasAudio },
  );
});
