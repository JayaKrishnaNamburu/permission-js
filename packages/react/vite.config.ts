import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const external = new Set(['react', 'react-dom', 'react/jsx-runtime', '@permissionjs/core']);

export default defineConfig({
  build: {
    target: 'es2022',
    lib: {
      entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      formats: ['es'],
      fileName: 'index',
    },
    rolldownOptions: {
      external: (id) =>
        external.has(id) || id.startsWith('react/') || id.startsWith('@permissionjs/core/'),
    },
    sourcemap: true,
    minify: false,
    emptyOutDir: true,
  },
});
