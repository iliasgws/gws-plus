import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Application autonome servie sous n'importe quel chemin statique.
// Le routage par ancre (HashRouter) évite toute règle de réécriture serveur.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: process.env.VITE_DEV_API_TARGET ?? 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: false,
    restoreMocks: true,
  },
});
