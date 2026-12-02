import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the same build works on GitHub Pages and inside the iOS wrapper.
export default defineConfig({
  base: './',
  plugins: [react()],
});
