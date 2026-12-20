export const MAX_VERSIONS = 20;
export const MAX_CONTENT_BYTES = 256 * 1024;
export const LOCAL_USER_EMAIL = 'desarrollo@example.com';

export const MEDIA_PREFIX = '/media/';
export const MEDIA_TYPES = new Map([
  ['webp', 'image/webp'],
  ['jpg', 'image/jpeg'],
  ['png', 'image/png'],
]);

export const MEDIA_CACHE_CONTROL = 'public, max-age=31536000, immutable';

export const PRIVACY_PATH = '/privacidad';
export const INDEXABLE_PATHS = ['/', PRIVACY_PATH];
export const ADMIN_PATH = '/admin';
export const NOINDEX = 'noindex, nofollow';
export const ROBOTS_TXT_PRODUCTION = 'User-agent: *\nDisallow: /admin\nDisallow: /api\n';
export const ROBOTS_TXT_BLOCK_ALL = 'User-agent: *\nDisallow: /\n';
