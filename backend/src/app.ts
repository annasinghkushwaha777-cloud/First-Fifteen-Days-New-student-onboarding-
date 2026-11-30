import cors from 'cors';
import express from 'express';
import { createAuthRouter } from './auth/auth.controller.js';
import { createFirstFifteenDaysModule } from './modules/first-fifteen-days/onboarding.module.js';

export function createApp() {
  const app = express();
  const ffdModule = createFirstFifteenDaysModule();

  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'first-fifteen-days-api' });
  });

  app.use('/api/v1/auth', createAuthRouter());
  app.use('/api/v1', ffdModule.router);

  return { app, ffdModule };
}
