// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // El workflow de Pages proporciona ambos valores.
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || '/',
  // No se usa el Markdown de Astro; su resaltador no es compatible con la CSP.
  markdown: { syntaxHighlight: false },
  security: {
    // Astro añade script-src y style-src con los hashes de lo que genera.
    csp: {
      directives: ["default-src 'self'", "img-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'"],
    },
  },
});
