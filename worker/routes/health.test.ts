import { exports } from 'cloudflare:workers';
import { expect, test } from 'vitest';
import '../index';

test('GET /api/health responde que el Worker está activo', async () => {
  const response = await exports.default.fetch('http://localhost/api/health');

  expect(response.status).toBe(200);
  expect(response.headers.get('Content-Type')).toContain('application/json');
  expect(await response.json()).toEqual({ ok: true });
});
