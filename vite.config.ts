import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    host: '127.0.0.1'
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    // three.js (~520 kB minified) is split into its own long-cacheable chunk, so game code changes
    // do not invalidate it. Both the three chunk and the app chunk are ~520 kB, so the default
    // 500 kB warning would always fire; 600 keeps the warning meaningful for further growth.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('/node_modules/three/')) return 'three';
          return undefined;
        }
      }
    }
  }
});
