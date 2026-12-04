import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { authRouter } from './routes/authRoutes.js';
import { coupleRouter } from './routes/coupleRoutes.js';
import { letterRouter } from './routes/letterRoutes.js';
import { aiRouter } from './routes/aiRoutes.js';
import { galleryRouter } from './routes/galleryRoutes.js';
import { datesRouter } from './routes/datesRoutes.js';
import { timelineRouter } from './routes/timelineRoutes.js';
import { billingRouter } from './routes/billingRoutes.js';
import { adminRouter } from './routes/adminRoutes.js';
import { UPLOADS_ROOT } from './middleware/upload.js';
import { logSystemEvent } from './lib/logger.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin:
        process.env.NODE_ENV === 'production'
          ? process.env.APP_URL || 'http://localhost:5173'
          : true,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Muitas tentativas seguidas. Aguarde alguns minutos.' },
  });

  app.use('/uploads', express.static(UPLOADS_ROOT));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'nosso-cantinho-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authLimiter, authRouter);
  app.use('/api/couple', coupleRouter);
  app.use('/api/letters', letterRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/gallery', galleryRouter);
  app.use('/api/dates', datesRouter);
  app.use('/api/timeline', timelineRouter);
  app.use('/api/billing', billingRouter);
  app.use('/api/admin', adminRouter);

  // Produção: servir o frontend compilado na mesma origem (client/dist).
  // Mantém /api e /uploads intactos e faz fallback de SPA para o roteador do React.
  if (process.env.NODE_ENV === 'production') {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const clientDist = path.resolve(__dirname, '../../client/dist');

    app.use(express.static(clientDist));

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return next();
      }
      res.sendFile(path.join(clientDist, 'index.html'), (err) => {
        if (err) next(err);
      });
    });
  }

  // Tratamento global de erros
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[UnhandledError]', err);
    void logSystemEvent({
      level: 'ERROR',
      category: 'UNHANDLED_API_ERROR',
      message: err.message || 'Erro interno inesperado',
    });
    res.status(400).json({ error: err.message || 'Ocorreu um erro na requisição.' });
  });

  return app;
}

const entry = typeof process !== 'undefined' && process.argv[1] ? process.argv[1].replace(/\\/g, '/') : '';
const isMainModule = entry.endsWith('/src/index.ts') || entry.endsWith('/dist/index.js');

if (isMainModule || process.env.START_SERVER === 'true') {
  const port = Number(process.env.PORT || 4000);
  const app = createApp();
  app.listen(port, () => {
    console.log(`💌 Nosso Cantinho API rodando em http://localhost:${port}`);
  });
}
