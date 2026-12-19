import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Four pages: the app, "How it works" (gifts, money, refunds), the FAQ and the privacy policy. The others don't load the app.
export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { input: { main: 'index.html', how: 'how.html', faq: 'faq.html', privacy: 'privacy.html' } } },
});
