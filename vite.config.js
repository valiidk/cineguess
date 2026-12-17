import { defineConfig } from 'vite';

// Relative Pfade: der Build läuft so unter jeder Adresse,
// z. B. https://<name>.github.io/cineguess/ oder auf Netlify.
export default defineConfig({
  base: './',
});
