import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Three pages: the app, "How it works" (gifts, money, refunds) and the FAQ. The two guides don't load the app.
export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { input: { main: 'index.html', how: 'how.html', faq: 'faq.html' } } },
});
