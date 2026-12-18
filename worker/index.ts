import { Hono } from 'hono';
import { health } from './routes/health';

const app = new Hono<{ Bindings: Env }>();

app.route('/api/health', health);

export default app;
