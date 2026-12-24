import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'game-data': [
            './src/data/skills.ts',
            './src/data/ascendancies.ts',
            './src/data/monsters.ts',
            './src/data/guideCodex.ts',
            './src/data/artifacts.ts',
          ],
        },
      },
    },
  },
});
