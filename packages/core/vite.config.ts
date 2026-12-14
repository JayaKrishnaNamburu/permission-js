import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const src = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  build: {
    target: 'es2022',
    lib: {
      entry: {
        client: src('./src/client.ts'),
        'capabilities/camera': src('./src/capabilities/camera.ts'),
        'capabilities/microphone': src('./src/capabilities/microphone.ts'),
        'capabilities/geolocation': src('./src/capabilities/geolocation.ts'),
        'capabilities/notifications': src('./src/capabilities/notifications.ts'),
        'capabilities/clipboard': src('./src/capabilities/clipboard.ts'),
        'capabilities/media': src('./src/capabilities/media.ts'),
        browser: src('./src/browser.ts'),
        constants: src('./src/constants.ts'),
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    sourcemap: true,
    minify: true,
    emptyOutDir: true,
  },
});
