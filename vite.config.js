import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  // .env'deki gizli değerler (Groq anahtarı) derlenen koda asla girmesin
  envPrefix: 'CHICLET_PUBLIC_',
  plugins: [react()],
  server: {
    port: 3000,
    open: true
  }
});