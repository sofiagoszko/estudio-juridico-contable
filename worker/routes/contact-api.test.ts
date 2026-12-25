import { reset } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { CONTACT_MESSAGES } from '@shared/contact';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import * as z from 'zod';
import { GMAIL_SEND_URL, GOOGLE_TOKEN_URL, TURNSTILE_VERIFY_URL } from '../config';
import app from '../index';
import { createContentRepository } from '../repositories/content-repository';
import { example, kvWith } from '../test/content';

const ALLOWED_ORIGIN = 'https://estudio.example';
const DESTINATIONS = { juridica: 'abogada@example.com', contable: 'contadora@example.com' };
const SECRETS = {
  TURNSTILE_SECRET_KEY: 'secreto-turnstile',
  GMAIL_CLIENT_ID: 'cliente',
  GMAIL_CLIENT_SECRET: 'secreto-cliente',
  GMAIL_REFRESH_TOKEN: 'token-de-actualizacion',
  GMAIL_SENDER: 'formulario@example.com',
  CONTACT_EMAILS: JSON.stringify(DESTINATIONS),
};
const VISITOR_IP = '203.0.113.7';

const valid = {
  nombre: 'Juana Pérez',
  email: 'juana.visitante@example.net',
  telefono: '221 555 0199',
  area: 'contable',
  mensaje: 'Consulta privada sobre mi monotributo atrasado.',
  consentimiento: true,
  avisoLegal: true,
  turnstileToken: 'token-del-widget',
};

interface Calls {
  turnstile: FormData[];
  token: URLSearchParams[];
  gmail: { authorization: string | null; raw: string }[];
}

interface Responses {
  turnstile?: () => Response;
  token?: () => Response;
  gmail?: () => Response;
}

let calls: Calls;
let logs: string[];

function respond(responses: Responses, url: string, init: RequestInit | undefined): Response {
  const body = init?.body;

  if (url === TURNSTILE_VERIFY_URL && body instanceof FormData) {
    calls.turnstile.push(body);
    return responses.turnstile?.() ?? Response.json({ success: true });
  }
  if (url === GOOGLE_TOKEN_URL && body instanceof URLSearchParams) {
    calls.token.push(body);
    return responses.token?.() ?? Response.json({ access_token: 'token-de-acceso' });
  }
  if (url === GMAIL_SEND_URL && typeof body === 'string') {
    const { raw } = z.object({ raw: z.string() }).parse(JSON.parse(body));
    calls.gmail.push({ authorization: new Headers(init?.headers).get('Authorization'), raw });
    return responses.gmail?.() ?? Response.json({ id: 'mensaje' });
  }
  throw new Error(`fetch inesperado: ${url}`);
}

function mockGoogleAndTurnstile(responses: Responses = {}) {
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    return Promise.resolve().then(() => respond(responses, url, init));
  });
}

beforeEach(() => {
  calls = { turnstile: [], token: [], gmail: [] };
  logs = [];
  const record = (...args: unknown[]) => {
    logs.push(args.map(String).join(' '));
  };
  vi.spyOn(console, 'log').mockImplementation(record);
  vi.spyOn(console, 'error').mockImplementation(record);
  mockGoogleAndTurnstile();
});

afterEach(async () => {
  vi.restoreAllMocks();
  await reset();
});

const allowAll = { limit: () => Promise.resolve({ success: true }) };

function post(
  body: unknown,
  { headers = {}, vars = {} }: { headers?: Record<string, string>; vars?: Partial<Env> } = {},
) {
  return app.request(
    '/api/contact',
    {
      method: 'POST',
      headers: {
        Origin: ALLOWED_ORIGIN,
        'Content-Type': 'application/json',
        'CF-Connecting-IP': VISITOR_IP,
        ...headers,
      },
      body: JSON.stringify(body),
    },
    {
      ...env,
      ENVIRONMENT: 'production',
      ALLOWED_ORIGIN,
      CONTACT_RATE_LIMITER: allowAll,
      ...SECRETS,
      ...vars,
    },
  );
}

async function errorOf(response: Response) {
  return (await response.json<{ error: { code: string; message: string; fields?: unknown } }>())
    .error;
}

function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  return decodeBase64(base64);
}

function decodeBase64(base64: string): string {
  const binary = atob(base64.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

const decodeWords = (value: string) =>
  value.replace(/=\?UTF-8\?B\?([^?]*)\?=/g, (_match, base64: string) => decodeBase64(base64));

function sentMessage() {
  expect(calls.gmail).toHaveLength(1);
  const mime = decodeBase64Url(calls.gmail[0]?.raw ?? '');
  const [head = ''] = mime.split('\r\n\r\n');
  const header = (name: string) => {
    const line = head.split('\r\n').find((each) => each.startsWith(`${name}: `)) ?? '';
    return decodeWords(line.slice(name.length + 2));
  };
  const boundary = /boundary="([^"]+)"/.exec(head)?.[1] ?? '';
  const [text = '', html = ''] = mime
    .split(`--${boundary}`)
    .slice(1, -1)
    .map((part) => decodeBase64(part.split('\r\n\r\n')[1] ?? ''));

  return { header, text, html };
}

describe('POST /api/contact', () => {
  test('envía la consulta al área elegida, con Reply-To al visitante', async () => {
    const response = await post(valid);

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({ ok: true });
    expect(calls.gmail[0]?.authorization).toBe('Bearer token-de-acceso');

    const { header, text } = sentMessage();
    expect(header('To')).toBe(`<${DESTINATIONS.contable}>`);
    expect(header('Reply-To')).toBe(`Juana Pérez <${valid.email}>`);
    expect(header('Subject')).toBe('Consulta web – Área contable');
    expect(header('From')).toContain(`<${SECRETS.GMAIL_SENDER}>`);
    expect(text).toContain(valid.mensaje);
    expect(text).toContain(valid.telefono);
  });

  test('el mail deja constancia de la versión publicada de cada texto legal', async () => {
    const repository = createContentRepository(env.CONTENT, {
      now: () => new Date('2027-01-10T12:15:00.000Z'),
    });
    const { hash } = await repository.getSection('privacidad');
    await repository.saveSection('privacidad', example.avisoLegal, hash, 'editora@example.com');

    await post(valid);

    const { text } = sentMessage();
    expect(text).toContain('política de privacidad (versión del 10/01/2027 a las 09:15)');
    expect(text).toContain('aviso legal (texto provisorio');
  });

  test('con KV caído la consulta se envía igual, y la constancia lo dice', async () => {
    const CONTENT = kvWith({ get: () => Promise.reject(new Error('KV caído')) });

    const response = await post(valid, { vars: { CONTENT } });

    expect(response.status).toBe(200);
    expect(sentMessage().text).toContain('No se pudo consultar qué versión de los textos');
  });

  test('verifica Turnstile con la clave secreta y la IP del visitante', async () => {
    await post(valid);

    const [form] = calls.turnstile;
    expect(form?.get('secret')).toBe(SECRETS.TURNSTILE_SECRET_KEY);
    expect(form?.get('response')).toBe(valid.turnstileToken);
    expect(form?.get('remoteip')).toBe(VISITOR_IP);
  });

  test('pide el token de acceso con el token de actualización', async () => {
    await post(valid);

    const [form] = calls.token;
    expect(form?.get('grant_type')).toBe('refresh_token');
    expect(form?.get('refresh_token')).toBe(SECRETS.GMAIL_REFRESH_TOKEN);
    expect(form?.get('client_id')).toBe(SECRETS.GMAIL_CLIENT_ID);
  });

  test('un nombre con HTML sale escapado en el mail', async () => {
    await post({ ...valid, nombre: '<script>alert(1)</script>' });

    const { html } = sentMessage();
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>');
  });

  test('Turnstile inválido da 400 en el campo y no envía nada', async () => {
    mockGoogleAndTurnstile({ turnstile: () => Response.json({ success: false }) });

    const response = await post(valid);

    expect(response.status).toBe(400);
    expect((await errorOf(response)).fields).toStrictEqual([
      { path: 'turnstileToken', message: CONTACT_MESSAGES.turnstile },
    ]);
    expect(calls.gmail).toHaveLength(0);
  });

  test.each(['consentimiento', 'avisoLegal'] as const)(
    'sin aceptar "%s" da 400 sin consultar Turnstile',
    async (path) => {
      const response = await post({ ...valid, [path]: false });

      expect(response.status).toBe(400);
      expect((await errorOf(response)).fields).toStrictEqual([
        { path, message: CONTACT_MESSAGES[path] },
      ]);
      expect(calls.turnstile).toHaveLength(0);
    },
  );

  test('un nombre con salto de línea da 400 y no llega a armar el mail', async () => {
    const response = await post({ ...valid, nombre: 'Juana\r\nBcc: otra@example.com' });

    expect(response.status).toBe(400);
    expect(calls.gmail).toHaveLength(0);
  });

  test('superar el límite de intentos da 429 por IP, antes de validar', async () => {
    const limit = vi.fn(() => Promise.resolve({ success: false }));

    const response = await post({}, { vars: { CONTACT_RATE_LIMITER: { limit } } });

    expect(response.status).toBe(429);
    expect((await errorOf(response)).message).toBe(CONTACT_MESSAGES.demasiadosIntentos);
    expect(limit).toHaveBeenCalledWith({ key: `contact:${VISITOR_IP}` });
    expect(calls.turnstile).toHaveLength(0);
  });

  test.each<[string, Responses]>([
    [
      'Google rechaza el token',
      { token: () => Response.json({ error: 'invalid_grant' }, { status: 400 }) },
    ],
    ['Gmail falla', { gmail: () => new Response('error', { status: 500 }) }],
    [
      'la red falla',
      {
        gmail: () => {
          throw new TypeError('network');
        },
      },
    ],
  ])('%s: 502 que sugiere WhatsApp', async (_case, responses) => {
    mockGoogleAndTurnstile(responses);

    const response = await post(valid);

    expect(response.status).toBe(502);
    expect((await errorOf(response)).message).toBe(CONTACT_MESSAGES.envioFallido);
  });

  test.each<[string, Responses, Partial<Env>, string]>([
    ['falta la clave de Turnstile', {}, { TURNSTILE_SECRET_KEY: '' }, 'turnstile_config_failed'],
    [
      'Cloudflare rechaza la clave',
      {
        turnstile: () => Response.json({ success: false, 'error-codes': ['invalid-input-secret'] }),
      },
      {},
      'turnstile_config_failed',
    ],
    [
      'Turnstile está caído',
      { turnstile: () => new Response('error', { status: 503 }) },
      {},
      'turnstile_unreachable',
    ],
  ])('%s: 502, lo registra y no envía', async (_case, responses, vars, errorCode) => {
    mockGoogleAndTurnstile(responses);

    const response = await post(valid, { vars });

    expect(response.status).toBe(502);
    expect((await errorOf(response)).message).toBe(CONTACT_MESSAGES.envioFallido);
    expect(logs.join('\n')).toContain(errorCode);
    expect(calls.gmail).toHaveLength(0);
  });

  test('sin credenciales de Gmail da 502 y lo registra', async () => {
    const response = await post(valid, { vars: { GMAIL_REFRESH_TOKEN: '' } });

    expect(response.status).toBe(502);
    expect(logs.join('\n')).toContain('email_config_failed');
  });

  test('CONTACT_EMAILS mal formado da 502 y no envía', async () => {
    const response = await post(valid, { vars: { CONTACT_EMAILS: '{"juridica":"no-es-mail"}' } });

    expect(response.status).toBe(502);
    expect(logs.join('\n')).toContain('invalid_contact_emails');
    expect(calls.gmail).toHaveLength(0);
  });

  test('un Origin ajeno da 403', async () => {
    const response = await post(valid, { headers: { Origin: 'https://otro.example' } });

    expect(response.status).toBe(403);
  });

  test('sin JSON da 415', async () => {
    const response = await post(valid, { headers: { 'Content-Type': 'text/plain' } });

    expect(response.status).toBe(415);
  });

  test.each<[string, Responses]>([
    ['un envío correcto', {}],
    ['un fallo del envío', { gmail: () => new Response('error', { status: 500 }) }],
    ['un fallo del token', { token: () => new Response('error', { status: 401 }) }],
    ['un fallo de Turnstile', { turnstile: () => new Response('error', { status: 503 }) }],
  ])('en %s, los logs no llevan datos personales ni secretos', async (_case, responses) => {
    mockGoogleAndTurnstile(responses);

    await post(valid);

    const written = logs.join('\n');
    expect(written).not.toBe('');
    for (const value of [
      valid.nombre,
      valid.email,
      valid.telefono,
      valid.mensaje,
      VISITOR_IP,
      DESTINATIONS.contable,
      SECRETS.GMAIL_SENDER,
      SECRETS.GMAIL_REFRESH_TOKEN,
      SECRETS.GMAIL_CLIENT_SECRET,
      SECRETS.TURNSTILE_SECRET_KEY,
      valid.turnstileToken,
      'token-de-acceso',
    ]) {
      expect(written).not.toContain(value);
    }
  });
});
