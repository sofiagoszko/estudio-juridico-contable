import { fireEvent, render, screen } from '@testing-library/react';
import { type ReactNode, useRef } from 'react';
import { expect, test } from 'vitest';
import { useFocusTrap } from '@/hooks/useFocusTrap';

function Trap({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, true);

  return (
    <div ref={ref}>
      {children}
      <button type="button">Primero</button>
      <button type="button">Último visible</button>
      <div hidden>
        <a href="/oculto">Oculto</a>
      </div>
    </div>
  );
}

test('Tab desde el último elemento visible vuelve al primero, salteando lo oculto', () => {
  render(<Trap />);
  screen.getByRole('button', { name: 'Último visible' }).focus();

  fireEvent.keyDown(document, { key: 'Tab' });

  expect(screen.getByRole('button', { name: 'Primero' })).toHaveFocus();
});

test.each([
  ['un campo', <input key="campo" aria-label="Campo" />],
  ['un desplegable', <select key="campo" aria-label="Campo" />],
  ['un texto largo', <textarea key="campo" aria-label="Campo" />],
])('si lo primero es %s, Tab desde el último vuelve ahí', (_case, field) => {
  render(<Trap>{field}</Trap>);
  screen.getByRole('button', { name: 'Último visible' }).focus();

  fireEvent.keyDown(document, { key: 'Tab' });

  expect(screen.getByLabelText('Campo')).toHaveFocus();
});

test('Shift+Tab desde el primero va al último visible', () => {
  render(<Trap />);
  screen.getByRole('button', { name: 'Primero' }).focus();

  fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });

  expect(screen.getByRole('button', { name: 'Último visible' })).toHaveFocus();
});
