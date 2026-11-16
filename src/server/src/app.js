import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'node:url';
import { apiRouter } from './routes/index.js';
import { requestContext } from './middleware/request-context.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { config } from './config.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use(cors({ origin: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(requestContext);
  app.use(express.static(fileURLToPath(new URL('../../public/', import.meta.url))));
  // 预生成的语音文件（assets/audio），不存在则由客户端本地 TTS 兜底
  app.use('/audio', express.static(config.tts.dir));

  app.use('/api', apiRouter);
  // 兼容文档中的无前缀路径
  app.use(apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
