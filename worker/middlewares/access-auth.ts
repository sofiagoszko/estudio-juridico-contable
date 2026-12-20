import { defineMiddleware } from 'hono/handler';
import { createRemoteJWKSet, errors, type JWTVerifyGetKey, jwtVerify } from 'jose';
import type { AdminEnv } from '../app-env';
import { LOCAL_USER_EMAIL } from '../config';
import { badGateway, unauthorized } from '../models/app-error';

interface AccessAuthDeps {
  getKeys?: (issuer: string) => JWTVerifyGetKey;
}

export const accessAuth = ({ getKeys = cachedRemoteKeys() }: AccessAuthDeps = {}) =>
  defineMiddleware<AdminEnv>(async (c, next) => {
    const { ENVIRONMENT, DEV_AUTH_BYPASS, ACCESS_TEAM_DOMAIN, ACCESS_AUD } = c.env;

    if (ENVIRONMENT === 'local' && DEV_AUTH_BYPASS === 'true') {
      c.set('userEmail', LOCAL_USER_EMAIL);
      return next();
    }

    const token = c.req.header('Cf-Access-Jwt-Assertion');
    if (!token || !ACCESS_TEAM_DOMAIN || !ACCESS_AUD) {
      throw unauthorized();
    }

    const issuer = `https://${ACCESS_TEAM_DOMAIN}`;
    c.set('userEmail', await verifyEmail(token, issuer, ACCESS_AUD, getKeys(issuer)));
    return next();
  });

async function verifyEmail(
  token: string,
  issuer: string,
  audience: string,
  keys: JWTVerifyGetKey,
): Promise<string> {
  const { payload } = await jwtVerify(token, keys, {
    issuer,
    audience,
    algorithms: ['RS256'],
    requiredClaims: ['exp', 'email'],
  }).catch((error: unknown) => {
    throw isInvalidToken(error) ? unauthorized() : badGateway();
  });

  if (typeof payload.email !== 'string' || !payload.email) {
    throw unauthorized();
  }
  return payload.email;
}

function isInvalidToken(error: unknown): boolean {
  const keyErrors = [errors.JWKSTimeout.code, errors.JWKSInvalid.code, errors.JOSEError.code];

  return error instanceof errors.JOSEError && !keyErrors.includes(error.code);
}

function cachedRemoteKeys() {
  const cache = new Map<string, JWTVerifyGetKey>();

  return (issuer: string): JWTVerifyGetKey => {
    const keys = cache.get(issuer) ?? createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer));
    cache.set(issuer, keys);
    return keys;
  };
}
