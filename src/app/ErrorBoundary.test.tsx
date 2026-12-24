import { fireEvent, render, screen } from '@testing-library/react';
import { lazy, type ReactNode, Suspense } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ErrorBoundary } from '@/app/ErrorBoundary';

const TITLE = 'No pudimos mostrar la página';

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function Broken(): ReactNode {
  throw new Error('detalle interno');
}

test('sin errores muestra el contenido', () => {
  render(<ErrorBoundary>Contenido</ErrorBoundary>);

  expect(screen.getByText('Contenido')).toBeInTheDocument();
});

test('si algo falla al dibujar, avisa con el foco en el título y sin el detalle interno', () => {
  const { container } = render(
    <ErrorBoundary>
      <Broken />
    </ErrorBoundary>,
  );

  expect(screen.getByRole('heading', { level: 1, name: TITLE })).toHaveFocus();
  expect(container).not.toHaveTextContent('detalle interno');
});

test('si no carga el archivo del panel, muestra el aviso y "Recargar" recarga la página', async () => {
  const onReload = vi.fn();
  const Panel = lazy(() =>
    Promise.reject<{ default: () => ReactNode }>(
      new TypeError('Failed to fetch dynamically imported module'),
    ),
  );
  render(
    <ErrorBoundary onReload={onReload}>
      <Suspense fallback="Cargando">
        <Panel />
      </Suspense>
    </ErrorBoundary>,
  );

  expect(await screen.findByRole('heading', { level: 1, name: TITLE })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Recargar' }));
  expect(onReload).toHaveBeenCalledOnce();
});
