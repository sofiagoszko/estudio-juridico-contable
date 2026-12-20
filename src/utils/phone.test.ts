import { expect, test } from 'vitest';
import { telHref } from '@/utils/phone';

test.each([
  ['+54 9 221 555-0101', 'tel:+5492215550101'],
  ['(0221) 555-0101', 'tel:02215550101'],
])('arma el enlace para llamar a %s', (phone, href) => {
  expect(telHref(phone)).toBe(href);
});
