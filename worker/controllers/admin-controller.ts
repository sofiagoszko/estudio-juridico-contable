import type { Context } from 'hono';
import type { AdminEnv } from '../app-env';
import { createAdminNames, type NameFor } from '../services/admin-names';

export function adminNamesFor(c: Context<AdminEnv>): NameFor {
  return createAdminNames(c.env.ADMIN_NAMES, () => {
    console.error(
      JSON.stringify({
        requestId: c.get('requestId'),
        path: c.req.path,
        errorCode: 'invalid_admin_names',
      }),
    );
  });
}

export function getMe(c: Context<AdminEnv>) {
  const email = c.get('userEmail');
  return c.json({ email, nombre: adminNamesFor(c)(email) });
}
