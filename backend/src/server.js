import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import client from 'prom-client';
import routes from './routes/index.js';
import { query } from './config/db.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { httpLogger } from './middleware/logger.js';
import { slidingWindowRateLimiter } from './middleware/rateLimiter.js';
import { initSocket, emitEvent } from './services/socketService.js';

export const register = new client.Registry();
client.collectDefaultMetrics({ register });
export const activeBedsTotal = new client.Gauge({ name: 'active_beds_total', help: 'Total active beds' });
export const occupiedBedsTotal = new client.Gauge({ name: 'occupied_beds_total', help: 'Total occupied beds' });
export const alertsFiredTotal = new client.Counter({ name: 'alerts_fired_total', help: 'Alerts fired', labelNames: ['severity', 'type'] });
export const apiRequestDuration = new client.Histogram({ name: 'api_request_duration_seconds', help: 'API request duration', labelNames: ['method', 'route', 'status_code'] });
register.registerMetric(activeBedsTotal);
register.registerMetric(occupiedBedsTotal);
register.registerMetric(alertsFiredTotal);
register.registerMetric(apiRequestDuration);

export const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(express.json());
app.use(httpLogger);
app.use(slidingWindowRateLimiter());
app.use((req, res, next) => {
  const end = apiRequestDuration.startTimer();
  res.on('finish', () => end({ method: req.method, route: req.route?.path || req.path, status_code: res.statusCode }));
  next();
});
app.get('/health', (_req, res) => res.json({ ok: true }));
app.get('/metrics', async (_req, res) => {
  const { rows } = await query("SELECT COUNT(*)::int total, COUNT(*) FILTER (WHERE status='occupied')::int occupied FROM beds");
  activeBedsTotal.set(rows[0].total);
  occupiedBedsTotal.set(rows[0].occupied);
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

const server = http.createServer(app);
initSocket(server);

if (process.env.NODE_ENV !== 'test') {
  setInterval(async () => {
    const request = { user: { role: 'SYSTEM' } };
    const response = { json: (payload) => emitEvent('dashboard:stats', payload) };
    const { dashboardStats } = await import('./controllers/analytics.js');
    dashboardStats(request, response).catch(() => {});
  }, 30000);
  server.listen(process.env.PORT || 5000, () => console.log(`Backend listening on ${process.env.PORT || 5000}`));
}

export default server;
