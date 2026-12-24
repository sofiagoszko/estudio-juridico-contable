import { Hono } from 'hono';
import type { AppEnv } from './app-env';
import { SITEMAP_PATH } from './config';
import { runDailyBackup } from './controllers/backup-controller';
import { requireAllowedOrigin } from './middlewares/csrf';
import { errorHandler } from './middlewares/error-handler';
import { requestId } from './middlewares/request-id';
import { requestLogger } from './middlewares/request-logger';
import { robotsTag } from './middlewares/robots-tag';
import { securityHeaders } from './middlewares/security-headers';
import { notFound } from './models/app-error';
import { admin } from './routes/admin';
import { assets } from './routes/assets';
import { contact } from './routes/contact';
import { content } from './routes/content';
import { health } from './routes/health';
import { media } from './routes/media';
import { robots } from './routes/robots';
import { sitemap } from './routes/sitemap';

const app = new Hono<AppEnv>();

app.onError(errorHandler);
app.use(requestId, requestLogger(), securityHeaders, robotsTag);
app.use('/api/*', requireAllowedOrigin);

app.route('/api/health', health);
app.route('/api/content', content);
app.route('/api/contact', contact);
app.route('/api/admin', admin);

app.all('/api/*', () => {
  throw notFound();
});
app.route('/media', media);
app.route('/robots.txt', robots);
app.route(SITEMAP_PATH, sitemap);
app.route('/', assets);

export default Object.assign(app, { scheduled: runDailyBackup });
