// One rule for "kept out of search": a built page is noindex exactly when its HTML carries the robots noindex tag
// (Base.astro writes it for every page whose `noindex` prop is true: thin model-years/models/makes, short rankings, 404).
// The sitemap filter and check-adsense read the built HTML with this same test, so the sitemap can never list a
// page that tells Google not to index it, whatever page or condition set the flag.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const NOINDEX_RE = /<meta name="robots" content="[^"]*noindex/;
export const isNoindexHtml = (html) => NOINDEX_RE.test(html);

/** URL path as the sitemap filter sees it: leading slash, no trailing slash ('/' for home) */
export const normPath = (p) => '/' + p.replace(/^\/+|\/+$/g, '');

/**
 * Astro integration: after the build, read every generated page and collect the noindex ones.
 * Put it before @astrojs/sitemap in `integrations` (build:done hooks run in that order) and pass `has` to its filter.
 */
export function noindexScan() {
  let hidden = null;
  return {
    has(path) {
      if (!hidden) throw new Error('noindexScan: sitemap filter ran before the noindex scan; list noindexScan() before sitemap()');
      return hidden.has(normPath(path));
    },
    integration: {
      name: 'noindex-scan',
      hooks: {
        'astro:build:done': async ({ dir, pages, logger }) => {
          const root = fileURLToPath(dir);
          const found = new Set();
          let missing = 0;
          const list = pages.map((p) => p.pathname.replace(/^\/+|\/+$/g, ''));
          for (let i = 0; i < list.length; i += 200) {
            await Promise.all(list.slice(i, i + 200).map(async (p) => {
              const candidates = p === '' ? ['index.html'] : [`${p}.html`, `${p}/index.html`];
              for (const f of candidates) {
                try {
                  if (isNoindexHtml(await readFile(join(root, f), 'utf8'))) found.add(normPath(p));
                  return;
                } catch {}
              }
              missing++;
            }));
          }
          hidden = found;
          logger.info(`${found.size} noindex pages of ${list.length} kept out of the sitemap${missing ? ` (${missing} pages had no HTML file)` : ''}`);
        },
      },
    },
  };
}
