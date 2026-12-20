import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Card } from '@/components/Card';
import { Link } from '@/components/Link';

test('muestra el título, la descripción y las acciones dentro del ancla', () => {
  render(
    <Card
      id="s-laboral"
      title="Laboral"
      actions={
        <Link variant="action" href="#contacto">
          Dejar un mensaje
        </Link>
      }
    >
      Despidos y liquidaciones.
    </Card>,
  );
  const card = screen.getByRole('article');

  expect(card).toHaveAttribute('id', 's-laboral');
  expect(card).toContainElement(screen.getByRole('heading', { level: 3, name: 'Laboral' }));
  expect(card).toContainElement(screen.getByText('Despidos y liquidaciones.'));
  expect(card).toContainElement(screen.getByRole('link', { name: 'Dejar un mensaje' }));
});
