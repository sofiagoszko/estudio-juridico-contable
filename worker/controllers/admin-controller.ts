import type { Context } from 'hono';
import type { AdminEnv } from '../app-env';
import { createAdminNames, type NameFor } from '../services/admin-names';
import { parseSupportContact } from '../services/support-contact';

const logConfigError = (c: Context<AdminEnv>, errorCode: string) => () => {
  console.error(JSON.stringify({ requestId: c.get('requestId'), path: c.req.path, errorCode }));
};

export function adminNamesFor(c: Context<AdminEnv>): NameFor {
  return createAdminNames(c.env.ADMIN_NAMES, logConfigError(c, 'invalid_admin_names'));
}

export function getMe(c: Context<AdminEnv>) {
  const email = c.get('userEmail');
  return c.json({ email, nombre: adminNamesFor(c)(email) });
}

export function getSupport(c: Context<AdminEnv>) {
  return c.json({
    soporte: parseSupportContact(
      c.env.SUPPORT_CONTACT,
      logConfigError(c, 'invalid_support_contact'),
    ),
  });
}
