import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { horizonLocalApi } from './server/local-api.ts';

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    // API local (gcc + proxy NVIDIA). A chave vem de NVIDIA_API_KEY (ambiente, .env.local ou
    // variável de usuário do Windows) e fica só no servidor — nunca vai para o bundle do navegador.
    horizonLocalApi({ nvidiaKeyFromEnvFile: loadEnv(mode, process.cwd(), 'NVIDIA_').NVIDIA_API_KEY }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const norm = id.replace(/\\/g, '/');
          if (!norm.includes('/node_modules/')) return undefined;
          if (
            norm.includes('/node_modules/react/') ||
            norm.includes('/node_modules/react-dom/') ||
            norm.includes('/node_modules/react-router') ||
            norm.includes('/node_modules/scheduler/')
          ) {
            return 'react-vendor';
          }
          if (norm.includes('/node_modules/katex/')) {
            return 'katex';
          }
          if (
            norm.includes('/node_modules/prism-react-renderer/') ||
            norm.includes('/node_modules/prismjs/')
          ) {
            return 'prism';
          }
          if (norm.includes('/node_modules/dexie/')) {
            return 'dexie';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts'],
  },
}));
