import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const projectRoot = __dirname;

export default defineConfig({
  root: path.resolve(projectRoot, 'client'),
  base: './',
  publicDir: false,
  define: {
    'import.meta.env.VITE_OFFLINE': JSON.stringify('1'),
    global: 'globalThis',
  },
  resolve: {
    alias: {
      '@': path.resolve(projectRoot, 'client/src'),
      '@client': path.resolve(projectRoot, 'client'),
      '@shared': path.resolve(projectRoot, 'shared'),
      '@server': path.resolve(projectRoot, 'server'),
      '@lark-apaas/client-toolkit/logger': path.resolve(
        projectRoot,
        'client/src/offline/logger-shim.ts',
      ),
      '@lark-apaas/client-toolkit/utils/getAxiosForBackend': path.resolve(
        projectRoot,
        'client/src/offline/axios-stub.ts',
      ),
    },
  },
  plugins: [react()],
  build: {
    outDir: path.resolve(projectRoot, 'offline-dist'),
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      input: path.resolve(projectRoot, 'client/offline.html'),
    },
  },
});
