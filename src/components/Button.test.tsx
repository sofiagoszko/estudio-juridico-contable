import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { Button } from '@/components/Button';

test('ejecuta la acción al hacer clic', () => {
  const onClick = vi.fn();
  render(<Button onClick={onClick}>Enviar consulta</Button>);

  fireEvent.click(screen.getByRole('button', { name: 'Enviar consulta' }));

  expect(onClick).toHaveBeenCalledOnce();
});

test('mientras envía queda deshabilitado y lo dice con texto', () => {
  const onClick = vi.fn();
  render(
    <Button sending onClick={onClick}>
      Enviar consulta
    </Button>,
  );
  const button = screen.getByRole('button', { name: 'Enviando…' });

  fireEvent.click(button);

  expect(button).toBeDisabled();
  expect(onClick).not.toHaveBeenCalled();
});

test('no envía un formulario salvo que se lo pida', () => {
  render(<Button>Ver servicios</Button>);

  expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
});
