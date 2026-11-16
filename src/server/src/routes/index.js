import { Router } from 'express';
import { metaRouter } from './meta.js';
import { userRouter } from './user.js';
import { planRouter } from './plan.js';
import { ttsRouter } from './tts.js';

export const apiRouter = Router();

apiRouter.use(metaRouter);
apiRouter.use(ttsRouter);
apiRouter.use(userRouter);
apiRouter.use(planRouter);
