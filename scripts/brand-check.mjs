// Builds everything a person can see under one brand and fails if another brand's name, or the
// firm's, is anywhere in it. Run: BRAND=edify node scripts/brand-check.mjs (npm run brand:check).
//
// Scans the built web app, staff app and kiosk (minified, so comments are gone), the API bundled
// as it ships (only its strings), and the brand's site folder. Code identifiers, storage keys and
// PRESHIFT_* environment variables are lower or upper case and never match these words.
import { mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { build as esbuild } from 'esbuild';
import { build as viteBuild } from 'vite';

const brand = (process.env.BRAND ?? '').toLowerCase();
if (brand !== 'edify') {
  console.error('Set BRAND=edify: the check is for a white-label brand, which must not name Preshift or Williams, Stanley & Co.');
  process.exit(2);
}
process.env.VITE_BRAND = brand;

// The words that must not reach an Edify Rota user. WS on its own is the firm; "WS Payroll", who
// runs the service, is allowed.
const BANNED = [/Preshift/g, /Williams/g, /Stanley/g, /preshift\.co\.uk/g, /williamsstanley/g, /(?<![A-Za-z0-9_$])WS(?! Payroll)(?=[ ,.:;'"’)\]-])/g];

const tmp = await mkdtemp(path.join(os.tmpdir(), 'brand-check-'));
const outputs = [];
const quiet = { logLevel: 'error' };
await viteBuild({ ...quiet, base: '/app/', build: { outDir: path.join(tmp, 'app'), emptyOutDir: true } });
outputs.push(path.join(tmp, 'app'));
for (const root of ['staff', 'kiosk']) {
  await viteBuild({ ...quiet, root, configFile: path.resolve('vite.config.ts'), base: `/${root}/`, build: { outDir: path.join(tmp, root), emptyOutDir: true } });
  outputs.push(path.join(tmp, root));
}
// The API: only string literals are read from it, so its comments and names are not counted.
await esbuild({ entryPoints: ['server/vercel.ts'], outfile: path.join(tmp, 'api', 'index.cjs'), bundle: true, platform: 'node', target: 'node22', format: 'cjs', minify: true, logLevel: 'error', define: { 'process.env.BRAND': '"edify"' } });
outputs.push(path.join(tmp, 'api'));
outputs.push(path.resolve('site', brand));

async function* files(dir) {
  for (const entry of await readdir(dir)) {
    const full = path.join(dir, entry);
    if ((await stat(full)).isDirectory()) yield* files(full);
    else if (/\.(html|js|cjs|css|json|webmanifest|txt|md|vtt|svg)$/.test(entry)) yield full;
  }
}

// Strings in the API bundle, so a name in node_modules or a code identifier does not count.
const stringsOf = (code) => code.match(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g) ?? [];

let found = 0;
for (const out of outputs) {
  for await (const file of files(out)) {
    let text = await readFile(file, 'utf8');
    if (file.includes(`${path.sep}api${path.sep}`)) text = stringsOf(text).filter((s) => !s.includes('node_modules')).join('\n');
    for (const re of BANNED) {
      for (const m of text.matchAll(re)) {
        found++;
        if (found <= 400) {
          const at = m.index ?? 0;
          const near = text.slice(Math.max(0, at - 70), at + 70).replace(/\s+/g, ' ');
          console.log(`${path.relative(tmp, file).startsWith('..') ? path.relative(process.cwd(), file) : path.relative(tmp, file)}: ${m[0]}  …${near}…`);
        }
      }
    }
  }
}
await rm(tmp, { recursive: true, force: true });
if (found) {
  console.error(`\n${found} mention(s) of another brand in the ${brand} build.`);
  process.exit(1);
}
console.log(`Brand check passed: nothing in the ${brand} build names Preshift or Williams, Stanley & Co.`);
