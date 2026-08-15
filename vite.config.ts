import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [viteSingleFile()],
  base: './',
  build: {
    target: 'es2022',
    minify: 'terser',
    terserOptions: {
      compress: {
        passes: 3
      },
      mangle: true,
      format: {
        comments: false
      }
    },
    cssCodeSplit: false,
    sourcemap: false,
    assetsInlineLimit: 100_000_000,
    rollupOptions: { output: { inlineDynamicImports: true } }
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: { reporter: ['text', 'json-summary'] }
  }
});
