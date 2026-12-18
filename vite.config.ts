import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export const alias = {
  '@': fileURLToPath(new URL('./src', import.meta.url)),
  '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
};

export default defineConfig(({ command, mode }) => {
  // El entorno de Wrangler se elige al compilar: `wrangler deploy` ya no puede cambiarlo.
  if (command === 'build' && mode === 'production') {
    process.env.CLOUDFLARE_ENV = 'production';
  }

  return {
    plugins: [react(), tailwindcss(), cloudflare()],
    resolve: { alias },
  };
});
