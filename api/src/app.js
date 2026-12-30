import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config.js';
import { authenticate, authorize, optionalAuthenticate } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { authRouter } from './routes/auth.js';
import { equipmentRouter } from './routes/equipment.js';
import { loansRouter } from './routes/loans.js';
import { usersRouter } from './routes/users.js';

export function createApp({ db, cache, events, logger = true }) {
  const app = express();
  app.set('etag', 'weak'); // enables conditional GET (If-None-Match -> 304)
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigin, exposedHeaders: ['ETag', 'X-Cache', 'Location', 'X-Correlation-Id'] }));
  // Echo the caller's correlation id (the Next.js app forwards it) so logs can be joined across services.
  app.use((req, res, next) => {
    const cid = req.get('x-correlation-id');
    if (cid) res.set('X-Correlation-Id', cid);
    next();
  });
  app.use(express.json({ limit: '100kb' }));
  if (logger) app.use(morgan(':method :url :status :response-time ms cid=:req[x-correlation-id]'));

  const deps = { db, cache, events };
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
  app.use('/api/auth', authRouter(deps));
  app.use('/api/equipment', authenticate, equipmentRouter(deps));
  app.use('/api/loans', authenticate, loansRouter(deps));
  app.use('/api/users', authenticate, authorize('admin'), usersRouter(deps));

  // ---- Final-term contract (v1). A = resources (lab equipment), B = bookings (loans). ----
  const v1Login = authRouter(deps);
  app.get('/api/v1/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime(), time: new Date().toISOString() }));
  app.post('/api/v1/auth/login', (req, res, next) => { req.url = '/v1-login'; v1Login(req, res, next); });
  app.post('/api/v1/auth/register', (req, res, next) => { req.url = '/v1-register'; v1Login(req, res, next); });
  // Browsing resources is public; write operations still require a staff token (authorize -> 401/403).
  app.use('/api/v1/resources', optionalAuthenticate, equipmentRouter(deps));
  app.use('/api/v1/bookings', authenticate, loansRouter(deps));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
