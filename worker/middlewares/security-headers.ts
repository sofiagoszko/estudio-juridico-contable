import { defineMiddleware } from 'hono/handler';
import { secureHeaders } from 'hono/secure-headers';
import type { AppEnv } from '../app-env';

const TURNSTILE = 'https://challenges.cloudflare.com';

const withInlineSources = (inline: string[]) =>
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'none'"],
      scriptSrc: ["'self'", TURNSTILE, 'https://static.cloudflareinsights.com', ...inline],
      styleSrc: ["'self'", ...inline],
      imgSrc: ["'self'"],
      fontSrc: ["'self'"],
      connectSrc: ["'self'", 'https://cloudflareinsights.com'],
      frameSrc: [TURNSTILE],
      manifestSrc: ["'self'"],
      formAction: ["'self'"],
      baseUri: ["'none'"],
      frameAncestors: ["'none'"],
    },
    strictTransportSecurity: 'max-age=31536000',
    referrerPolicy: 'strict-origin-when-cross-origin',
    xFrameOptions: 'DENY',
    permissionsPolicy: {
      accelerometer: false,
      bluetooth: false,
      camera: false,
      displayCapture: false,
      geolocation: false,
      gyroscope: false,
      hid: false,
      magnetometer: false,
      microphone: false,
      midi: false,
      payment: false,
      serial: false,
      usb: false,
    },
  });

const strict = withInlineSources([]);
const local = withInlineSources(["'unsafe-inline'"]);

export const securityHeaders = defineMiddleware<AppEnv>((c, next) =>
  c.env.ENVIRONMENT === 'local' ? local(c, next) : strict(c, next),
);
