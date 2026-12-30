import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const proxy = { '/api': process.env.API_URL ?? 'http://localhost:3200' };

export default defineConfig({
  plugins: [react()],
  server: { port: 5500, strictPort: true, proxy },
  preview: { port: 5500, strictPort: true, proxy },
});
