import { configDefaults, defineConfig } from 'vitest/config';
import type { Plugin, ProxyOptions } from 'vite';
import { existsSync, readFileSync, readdirSync, writeFileSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { BRANDS, brandIdFrom, markDataUrl, type Brand } from './src/brand';

/**
 * The brand (src/brand.ts) written into the pages and files the bundle cannot reach: the HTML
 * shells of the app, the staff app and the kiosk, and the staff app's manifest, service worker
 * and home-screen icons. Tokens in the HTML read {{brand.product}} and so on.
 */
function brandPlugin(brand: Brand): Plugin {
  const tokens: Record<string, string> = {
    'brand.id': brand.id,
    'brand.product': brand.product,
    'brand.byline': brand.byline.replace(/&/g, '&amp;'),
    'brand.theme': brand.colours.theme,
    'brand.primary': brand.colours.primary,
    'brand.wash': brand.colours.wash,
    'brand.onPrimaryQuiet': brand.colours.onPrimaryQuiet,
    'brand.fonts': brand.fonts.href.replace(/&/g, '&amp;'),
    'brand.icon': markDataUrl(brand),
    'brand.mark': brand.markSvg,
  };
  const fill = (text: string) => text.replace(/\{\{\s*(brand\.[a-zA-Z]+)\s*\}\}/g, (all, key: string) => tokens[key] ?? all);
  // Files copied from a public folder that name the brand, rewritten for this one.
  const rewrite = (name: string, text: string) => {
    if (name === 'manifest.webmanifest') {
      const m = JSON.parse(text);
      m.name = `${brand.product} for staff`;
      m.short_name = brand.product;
      m.theme_color = brand.colours.theme;
      return JSON.stringify(m, null, 2) + '\n';
    }
    if (name === 'sw.js') return text.replace(/Preshift Rota/g, brand.product);
    return text;
  };
  let root = process.cwd();
  let outDir = 'dist';
  // Brand-specific copies of public files (icons), in <root>/brand-<id>/, laid over the public folder.
  const overlay = () => path.join(root, `brand-${brand.id}`);
  return {
    name: 'brand',
    configResolved(c) {
      root = c.root;
      outDir = path.resolve(c.root, c.build.outDir);
    },
    transformIndexHtml: { order: 'pre', handler: fill },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = (req.url ?? '').split('?')[0].split('/').pop() ?? '';
        const over = path.join(overlay(), name);
        if (name && brand.id !== 'preshift' && existsSync(over)) {
          res.end(readFileSync(over));
          return;
        }
        if (name === 'manifest.webmanifest' || name === 'sw.js') {
          const file = path.join(server.config.publicDir, name);
          if (existsSync(file)) {
            res.setHeader('Content-Type', name.endsWith('.js') ? 'text/javascript' : 'application/manifest+json');
            res.end(rewrite(name, readFileSync(file, 'utf8')));
            return;
          }
        }
        next();
      });
    },
    writeBundle() {
      for (const name of ['manifest.webmanifest', 'sw.js']) {
        const file = path.join(outDir, name);
        if (existsSync(file)) writeFileSync(file, rewrite(name, readFileSync(file, 'utf8')));
      }
      if (brand.id !== 'preshift' && existsSync(overlay())) {
        for (const name of readdirSync(overlay())) copyFileSync(path.join(overlay(), name), path.join(outDir, name));
      }
    },
  };
}

export default defineConfig(({ command }) => {
  // One variable, BRAND, chooses the brand for the API and the browser builds alike.
  const brandId = brandIdFrom(process.env.BRAND ?? process.env.VITE_BRAND);
  process.env.VITE_BRAND = brandId;
  const brand = BRANDS[brandId];

  // The API runs on :8787 in development (npm run dev starts both). It also handles
  // sign-in, the sign-in page, the rota assistant's route to Claude, and the MCP connector with its sign-in.
  const api = 'http://localhost:8787';
  const proxy: Record<string, string | ProxyOptions> = {
    '/v1': api,
    '/docs': api,
    '/auth': api,
    '/login': api,
    '/demo': api,
    '/api': api,
    '/mcp': api,
    '/oauth': api,
    '/.well-known/oauth-protected-resource': api,
    '/.well-known/oauth-authorization-server': api,
  };

  return {
    plugins: [react(), brandPlugin(brand)],
    // Built releases carry only their own brand (src/brand.ts); development and tests read BRAND.
    define: command === 'build' ? { __BRAND__: JSON.stringify(brandId) } : {},
    server: { proxy },
    preview: { proxy },
    // The Postgres tests run a real database engine in-process (PGlite), which is slow under parallel load.
    // The browser checks in e2e/ run under Playwright, not vitest.
    test: { globals: true, environment: 'node', testTimeout: 30_000, exclude: [...configDefaults.exclude, 'e2e/**'] },
  };
});
