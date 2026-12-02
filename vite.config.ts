/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative asset paths, so the build works at any address,
  // including GitHub Pages project sites (https://<user>.github.io/<repo>/).
  base: './',
  plugins: [react()],
  test: {
    // Unit tests live next to the code. Playwright specs in tests/e2e are run separately.
    include: ['src/**/*.test.ts'],
    // The generator tests draw thousands of tasks; give slow CI machines room.
    testTimeout: 30_000,
  },
});
