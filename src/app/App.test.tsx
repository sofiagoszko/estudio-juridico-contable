import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { App } from '@/app/App';
import { NOMBRE_ESTUDIO } from '@shared/sitio';

test('muestra el nombre del estudio como título principal', () => {
  render(<App />);

  expect(screen.getByRole('heading', { level: 1, name: NOMBRE_ESTUDIO })).toBeInTheDocument();
});
