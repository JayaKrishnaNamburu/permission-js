import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { h, insertHtml } from 'vite-plugin-insert-html';

const llmsPath = fileURLToPath(new URL('../../llms.txt', import.meta.url));

/**
 * Serves the repository-root llms.txt at /llms.txt in dev and emits it in the
 * production build. Keeps one canonical copy instead of a public/ duplicate.
 */
function rootLlms(): Plugin {
  return {
    name: 'permissionjs-root-llms',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url ?? '').split('?')[0] !== '/llms.txt') {
          next();
          return;
        }

        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end(readFileSync(llmsPath, 'utf8'));
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'llms.txt',
        source: readFileSync(llmsPath, 'utf8'),
      });
    },
  };
}

export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    rootLlms(),
    ...(command === 'build'
      ? [
          insertHtml({
            head: [
              h('script', {
                defer: true,
                src: 'https://analytics.jkrishna.dev/script.js',
                'data-website-id': '09570c24-1721-4e98-ad42-47944a7001b8',
              }),
            ],
          }),
        ]
      : []),
  ],
  server: {
    port: 5173,
  },
}));
