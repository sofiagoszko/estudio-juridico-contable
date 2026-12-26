import { env } from 'cloudflare:workers';
import { Hono } from 'hono';
import { createLocalJWKSet, errors, generateKeyPair, type JWTVerifyGetKey } from 'jose';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { AdminEnv } from '../app-env';
import { LOCAL_USER_EMAIL } from '../config';
import {
  ACCESS_AUD,
  ACCESS_TEAM_DOMAIN,
  jwks,
  secondsFromNow,
  signToken,
  USER_EMAIL,
} from '../test/access';
import { accessAuth } from './access-auth';
import { errorHandler } from './error-handler';

const PRODUCTION = { ENVIRONMENT: 'production', ACCESS_TEAM_DOMAIN, ACCESS_AUD };

const { privateKey: otherKey } = await generateKeyPair('RS256');

function createApp(auth = accessAuth({ getKeys: () => createLocalJWKSet(jwks) })) {
  const app = new Hono<AdminEnv>().use(auth).get('/', (c) => c.text(c.get('userEmail')));
  app.onError(errorHandler);

  return (token?: string, vars: Partial<Env> = {}) =>
    app.request('/', token ? { headers: { 'Cf-Access-Jwt-Assertion': token } } : undefined, {
      ...env,
      ...PRODUCTION,
      ...vars,
    });
}

const request = createApp();

afterEach(() => {
  vi.restoreAllMocks();
});

test('con un token válido, el mail queda en el contexto', async () => {
  const response = await request(await signToken());

  expect(response.status).toBe(200);
  expect(await response.text()).toBe(USER_EMAIL);
});

describe('responde 401', () => {
  test('sin la cabecera de Access', async () => {
    const response = await request();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: { code: 'unauthorized', message: 'Tenés que iniciar sesión para continuar.' },
    });
  });

  test.each([
    ['algo que no es un JWT', () => 'no-es-un-jwt'],
    ['una firma de otra clave', () => signToken({}, otherKey)],
    ['el aud de otra aplicación', () => signToken({ aud: ['otra-aplicacion'] })],
    ['el iss de otro equipo', () => signToken({ iss: 'https://otro.cloudflareaccess.com' })],
    ['un token vencido', () => signToken({ exp: secondsFromNow(-1) })],
    ['un token que todavía no vale', () => signToken({ nbf: secondsFromNow(60) })],
    ['un token sin vencimiento', () => signToken({ exp: undefined })],
    ['un token sin mail', () => signToken({ email: undefined })],
    ['un mail vacío', () => signToken({ email: '' })],
  ])('con %s', async (_case, createToken) => {
    expect((await request(await createToken())).status).toBe(401);
  });

  test.each(['ACCESS_TEAM_DOMAIN', 'ACCESS_AUD'])('si falta configurar %s', async (name) => {
    expect((await request(await signToken(), { [name]: '' })).status).toBe(401);
  });
});

describe('claves de Cloudflare', () => {
  test.each([
    ['no se puede conectar', new TypeError('fetch failed')],
    ['tarda demasiado', new errors.JWKSTimeout()],
    ['responde con un error', new errors.JOSEError('Expected 200 OK')],
  ])('si %s, responde 502 y no deja pasar', async (_case, error) => {
    const unavailable: JWTVerifyGetKey = () => Promise.reject(error);
    const requestWithoutKeys = createApp(accessAuth({ getKeys: () => unavailable }));

    expect((await requestWithoutKeys(await signToken())).status).toBe(502);
  });

  test('las pide una sola vez y las reutiliza', async () => {
    const fetchKeys = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => Promise.resolve(Response.json(jwks)));
    const requestWithRemoteKeys = createApp(accessAuth());

    expect((await requestWithRemoteKeys(await signToken())).status).toBe(200);
    expect((await requestWithRemoteKeys(await signToken())).status).toBe(200);

    expect(fetchKeys).toHaveBeenCalledOnce();
    expect(fetchKeys.mock.calls[0]?.[0]).toBe(`https://${ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);
  });
});

describe('usuario simulado', () => {
  test('en local con DEV_AUTH_BYPASS activo, entra sin token', async () => {
    const response = await request(undefined, { ENVIRONMENT: 'local', DEV_AUTH_BYPASS: 'true' });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe(LOCAL_USER_EMAIL);
  });

  test.each([
    ['production', 'true'],
    ['', 'true'],
    ['Local', 'true'],
    ['local', ''],
    ['local', 'false'],
    ['local', '1'],
  ])(
    'con ENVIRONMENT "%s" y DEV_AUTH_BYPASS "%s" no se activa',
    async (ENVIRONMENT, DEV_AUTH_BYPASS) => {
      expect((await request(undefined, { ENVIRONMENT, DEV_AUTH_BYPASS })).status).toBe(401);
    },
  );
});
