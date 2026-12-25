export const MAX_VERSIONS = 5;
export const MAX_CONTENT_BYTES = 256 * 1024;
export const LOCAL_USER_EMAIL = 'desarrollo@example.com';

export const MEDIA_PREFIX = '/media/';
export const MEDIA_TYPES = new Map([
  ['webp', 'image/webp'],
  ['jpg', 'image/jpeg'],
  ['png', 'image/png'],
]);

export const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

export const BACKUP_CONTENT_PREFIX = 'contenido/';
export const BACKUP_MEDIA_PREFIX = 'media/';
export const MAX_BACKUPS = 30;

export const HOME_PATH = '/';
export const LEGAL_PAGES = [
  { path: '/privacidad', seccion: 'privacidad', title: 'Política de privacidad' },
  { path: '/aviso-legal', seccion: 'aviso-legal', title: 'Aviso legal' },
] as const;
export const INDEXABLE_PATHS: string[] = [HOME_PATH, ...LEGAL_PAGES.map(({ path }) => path)];
export const ADMIN_PATH = '/admin';
export const API_PREFIX = '/api/';
export const BUILD_ASSETS_PREFIX = '/assets/';
export const SITEMAP_PATH = '/sitemap.xml';
export const NOT_FOUND_TITLE = 'Página no encontrada';
export const NOINDEX = 'noindex, nofollow';
export const ROBOTS_TXT_PRODUCTION =
  'User-agent: *\nAllow: /api/content\nDisallow: /admin\nDisallow: /api\n';
export const ROBOTS_TXT_BLOCK_ALL = 'User-agent: *\nDisallow: /\n';

export const CONTENT_CACHE_CONTROL = 'public, max-age=30';

export const MAX_CONTACT_BYTES = 16 * 1024;
export const EXTERNAL_TIMEOUT_MS = 10_000;
export const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const GMAIL_SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
