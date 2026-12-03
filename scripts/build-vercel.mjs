// Builds the Vercel deployment with the Build Output API (.vercel/output), for the brand BRAND names
// (src/brand.ts). Unset, it builds Preshift Rota from site/. BRAND=edify builds Edify Rota: the
// marketing site, sign-in, demo and legal pages come from site/edify/, and vite.config.ts passes the
// brand to the app, staff app and kiosk builds. Deploy Edify Rota as its own Vercel project on the
// same repository with the environment variable BRAND=edify set for Build and Runtime (the API
// reads it at runtime for emails and pages), and its own domain, database and secrets.
//
//   /         marketing site (site/, or site/<brand>/)
//   /walkthrough   the narrated product walkthrough video (site/walkthrough.html, site/video/)
//   /v1, /docs, /health   Preshift Rota API as one bundled Node function, which also serves:
//   /mcp                  the MCP connector for Claude and other MCP clients (server/mcp.ts)
//   /oauth/*, /.well-known/oauth-*   Sign in with Preshift Rota for that connector (server/oauth.ts)
//   /login, /auth/*       sign-in, first-run owner setup and sign-out
//   /demo, /demo/start    the public demo's start page and a sandbox per visitor (PRESHIFT_DEMO=1)
//   /app/                 the rota web app (Vite build), only to signed-in people
//   /staff/               the staff app for clocking on their own phones (public page, own sign-in)
//   /kiosk/               the clocking kiosk for shared iPads (public page, paired by a manager)
//   /api/anthropic/v1/messages   the rota assistant's route to Claude
//   /internal/dispatch    daily cron retry of undelivered payroll changes
//   /internal/webhooks    webhook retries every 15 minutes
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { build as esbuild } from 'esbuild';
import { build as viteBuild } from 'vite';

const out = '.vercel/output';
// The brand's site folder, as siteDir() in src/brand.ts works it out.
const brand = (process.env.BRAND ?? '').trim().toLowerCase() === 'edify' ? 'edify' : 'preshift';
const site = brand === 'preshift' ? 'site' : `site/${brand}`;
process.env.BRAND = brand;
const fn = `${out}/functions/api.func`;
const require = createRequire(import.meta.url);

await rm(out, { recursive: true, force: true });

// The app is built into the API function, not static output, so nothing under /app is public.
await viteBuild({ base: '/app/', build: { outDir: `${fn}/app`, emptyOutDir: true }, logLevel: 'warn' });
// The staff app is its own small build, rooted in staff/, so none of the manager app ships with it.
await viteBuild({
  root: 'staff',
  configFile: path.resolve('vite.config.ts'),
  base: '/staff/',
  build: { outDir: path.resolve(`${fn}/staff`), emptyOutDir: true },
  logLevel: 'warn',
});
// The kiosk is its own small build too, rooted in kiosk/.
await viteBuild({
  root: 'kiosk',
  configFile: path.resolve('vite.config.ts'),
  base: '/kiosk/',
  build: { outDir: path.resolve(`${fn}/kiosk`), emptyOutDir: true },
  logLevel: 'warn',
});
await mkdir(fn, { recursive: true });
await cp(`${site}/login.html`, `${fn}/login.html`);
await cp(`${site}/demo.html`, `${fn}/demo.html`);

// The legal pages are generated from legal/*.md by npm run legal (src/engine/legal.ts lists them).
const legalPages = ['terms', 'privacy', 'dpa', 'staff-terms', 'cookies', 'subprocessors'];
// The narrated video belongs to the default brand; Edify's walkthrough is a written tour.
const media = brand === 'preshift' ? ['img', 'video'] : ['img'];
for (const f of ['index.html', 'walkthrough.html', 'styles.css', 'main.js', ...media, ...legalPages.map((p) => `${p}.html`)]) {
  await cp(`${site}/${f}`, `${out}/static/${f}`, { recursive: true });
}

// Each function is one CommonJS file exporting the (req, res) handler itself.
async function nodeFunction(dir, entry, extra = {}) {
  await esbuild({
    ...entry,
    outfile: `${dir}/index.cjs`,
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'cjs',
    footer: { js: 'module.exports = module.exports.default;' },
    logLevel: 'warning',
  });
  await writeFile(
    `${dir}/.vc-config.json`,
    JSON.stringify({ runtime: 'nodejs22.x', handler: 'index.cjs', launcherType: 'Nodejs', shouldAddHelpers: false, ...extra }, null, 2),
  );
}

// The assistant's calls to Claude can run for minutes, so the function gets the full allowance.
// The brand is written into the API bundle too, so it carries only this brand's words (src/brand.ts).
await nodeFunction(fn, { entryPoints: ['server/vercel.ts'], define: { __BRAND__: JSON.stringify(brand) }, minifySyntax: true }, { maxDuration: 300 });
// Swagger UI reads its assets from disk at runtime.
const swaggerUi = path.dirname(require.resolve('@fastify/swagger-ui/package.json'));
await cp(path.join(swaggerUi, 'static'), `${fn}/static`, { recursive: true });

await mkdir(out, { recursive: true });
await writeFile(
  `${out}/config.json`,
  JSON.stringify(
    {
      version: 3,
      routes: [
        {
          src: '^/(v1(?:/.*)?|docs(?:/.*)?|health|mcp|\\.well-known/oauth-(?:protected-resource|authorization-server)(?:/mcp)?|oauth/.*|internal/(?:dispatch|webhooks|demo-reset|digest|reminders)|login|demo(?:/start)?|auth/.*|app(?:/.*)?|staff(?:/.*)?|kiosk(?:/.*)?|api/anthropic/.*)$',
          dest: '/api?__p=/$1',
        },
        // The narrated product walkthrough, a static page beside the marketing site.
        { src: '^/walkthrough/?$', dest: '/walkthrough.html' },
        // The legal pages, at /terms, /privacy, /dpa, /staff-terms, /cookies and /subprocessors.
        { src: `^/(${legalPages.join('|')})/?$`, dest: '/$1.html' },
        { handle: 'filesystem' },
      ],
      // Safety nets (need CRON_SECRET): payroll changes TeamPay has not confirmed, daily; webhook
      // retries every 15 minutes, which needs a Vercel plan that runs cron jobs more than daily;
      // the demo's midnight reset, 23:05 UTC in summer and 00:05 UTC in winter (00:05 UK time); and the
      // managers' morning digest of staff requests, 06:35 UTC (07:35 UK time in summer, 06:35 in winter).
      crons: [
        { path: '/internal/dispatch', schedule: '0 6 * * *' },
        { path: '/internal/webhooks', schedule: '*/15 * * * *' },
        { path: '/internal/demo-reset?run=summer', schedule: '5 23 * * *' },
        { path: '/internal/demo-reset?run=winter', schedule: '5 0 * * *' },
        { path: '/internal/digest', schedule: '35 6 * * *' },
        // Shift reminders and not-clocked-in alerts; like the webhook retries, needs a plan that runs crons more than daily.
        { path: '/internal/reminders', schedule: '*/5 * * * *' },
      ],
    },
    null,
    2,
  ),
);

console.log(`Built ${out} for ${brand}`);
