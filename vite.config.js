import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/api-studio-playground/',
  plugins: [react()],
});
