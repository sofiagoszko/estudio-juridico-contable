import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { CopyButton } from '@/components/CopyButton';

const writeText = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  writeText.mockReset();
  vi.stubGlobal('navigator', { clipboard: { writeText } });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function renderButton() {
  render(<CopyButton value="+54 9 221 555-0101" description="teléfono del área jurídica" />);
}

test('copia el valor y anuncia "Copiado"', async () => {
  writeText.mockResolvedValue();
  renderButton();

  fireEvent.click(screen.getByRole('button', { name: 'Copiar teléfono del área jurídica' }));

  expect(
    await screen.findByRole('button', { name: 'Copiado teléfono del área jurídica' }),
  ).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Copiado');
  expect(writeText).toHaveBeenCalledExactlyOnceWith('+54 9 221 555-0101');
});

test('vuelve a "Copiar" después de unos segundos', async () => {
  vi.useFakeTimers();
  writeText.mockResolvedValue();
  renderButton();

  await act(async () => {
    fireEvent.click(screen.getByRole('button'));
    await Promise.resolve();
  });
  expect(screen.getByRole('button')).toHaveAccessibleName('Copiado teléfono del área jurídica');

  act(() => {
    vi.runAllTimers();
  });
  expect(screen.getByRole('button')).toHaveAccessibleName('Copiar teléfono del área jurídica');
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

test('avisa si el navegador no deja copiar', async () => {
  writeText.mockRejectedValue(new Error('sin permiso'));
  renderButton();

  fireEvent.click(screen.getByRole('button'));

  expect(await screen.findByText(/No se pudo copiar/)).toHaveAttribute('role', 'status');
  expect(screen.getByRole('button')).toHaveAccessibleName('No se copió teléfono del área jurídica');
});
