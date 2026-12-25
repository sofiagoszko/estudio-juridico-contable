import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { alias } from '../vite.config.ts';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    cloudflare({ configPath: './e2e/wrangler.jsonc', persistState: false, inspectorPort: false }),
  ],
  resolve: { alias },
  cacheDir: './node_modules/.vite-e2e',
  server: { port: 5174, strictPort: true },
});
