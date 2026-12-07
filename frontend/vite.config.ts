import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ command, mode }) => {
  // Read on the Node side only (no VITE_ prefix), so it never ends up in the browser bundle.
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.API_PROXY_TARGET;
  if (command === 'serve' && !apiTarget) {
    throw new Error('API_PROXY_TARGET is not set: copy .env.example to .env');
  }

  return {
    plugins: [react()],
    server: {
      port: 5173,
      // The browser talks to /api on its own origin, so the httpOnly SameSite=Strict cookie just works.
      proxy: apiTarget ? { '/api': { target: apiTarget, changeOrigin: false } } : undefined,
    },
    build: {
      sourcemap: 'hidden',
      // Strip console/debugger from every production build (keyed on the build command, not NODE_ENV).
      rolldownOptions: {
        output: { minify: { compress: { dropConsole: true, dropDebugger: true } } },
      },
    },
  };
});
