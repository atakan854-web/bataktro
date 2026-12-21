import { installLan } from './tools/lan.js';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the build works at https://<user>.github.io/bataktro/
  plugins: [{ name: 'bataktro-lan', configureServer: installLan, configurePreviewServer: installLan }],
  base: './',
  build: {
    // Three.js alone is ~600 kB minified (~170 kB gzipped) — expected, not a problem.
    chunkSizeWarningLimit: 900,
  },
  test: {
    include: ['tests/**/*.test.js'],
  },
});
