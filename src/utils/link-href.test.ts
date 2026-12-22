import { expect, test } from 'vitest';
import { linkHref } from '@/utils/link-href';

test.each([
  ['una dirección https', 'https://www.argentina.gob.ar/aaip', 'https://www.argentina.gob.ar/aaip'],
  ['una dirección con espacios en los extremos', '  https://example.com ', 'https://example.com'],
  ['una dirección que empieza con www.', 'www.argentina.gob.ar', 'https://www.argentina.gob.ar'],
  ['un mail', 'juridico@example.com', 'mailto:juridico@example.com'],
  ['un mailto', 'mailto:juridico@example.com', 'mailto:juridico@example.com'],
])('acepta %s', (_caso, input, href) => {
  expect(linkHref(input)).toBe(href);
});

test.each([
  ['javascript:', 'javascript:alert(1)'],
  ['http sin s', 'http://example.com'],
  ['un texto suelto', 'argentina.gob.ar'],
  ['vacío', '   '],
  ['data:', 'data:text/html,<script>alert(1)</script>'],
])('rechaza %s', (_caso, input) => {
  expect(linkHref(input)).toBeNull();
});
