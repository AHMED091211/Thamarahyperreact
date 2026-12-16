import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

// الـ build بيطلع جوّه public/ (index.html + assets/) فسيرفر Express شغّال زي ما هو من غير أي تعديل.
export default defineConfig({
  root: here,
  base: '/',
  publicDir: false,
  plugins: [react()],
  build: { outDir: path.resolve(here, '../public'), emptyOutDir: false, assetsDir: 'assets', sourcemap: false },
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000', '/admin.html': 'http://localhost:3000', '/img': 'http://localhost:3000' } }
});
