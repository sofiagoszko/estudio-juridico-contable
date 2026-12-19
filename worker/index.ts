import { Hono } from 'hono';
import type { AppEnv } from './app-env';
import { errorHandler } from './middlewares/error-handler';
import { requestId } from './middlewares/request-id';
import { requestLogger } from './middlewares/request-logger';
import { securityHeaders } from './middlewares/security-headers';
import { notFound } from './models/app-error';
import { assets } from './routes/assets';
import { health } from './routes/health';

const app = new Hono<AppEnv>();

app.onError(errorHandler);
app.use(requestId, requestLogger(), securityHeaders);

app.route('/api/health', health);

app.all('/api/*', () => {
  throw notFound();
});
app.route('/', assets);

export default app;
