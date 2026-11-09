// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE_URL } from './src/config/site-url.mjs';
import { noindexScan } from './scripts/lib/noindex.mjs';

// Reads the built pages: any page rendered with the robots noindex tag stays out of the sitemap
const noindex = noindexScan();

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [
    noindex.integration, // must run before sitemap
    sitemap({
      filter: (page) => !noindex.has(new URL(page).pathname),
    }),
  ],
});
