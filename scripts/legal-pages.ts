// Writes the published legal pages from their sources, for every brand: site/<slug>.html from
// legal/*.md, and site/<brand>/<slug>.html from legal/<brand>/*.md for a white-label brand such as
// Edify Rota. Run after editing any legal source: npm run legal. server/legal.test.ts fails if a page is stale.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { BRANDS } from '../src/brand';
import { legalDir, legalPageHtml, legalPagesFor, legalSiteDir } from '../src/engine/legalPages';

const root = path.resolve(import.meta.dirname, '..');
for (const brand of Object.values(BRANDS)) {
  for (const page of legalPagesFor(brand)) {
    const html = legalPageHtml(page, readFileSync(path.join(root, legalDir(brand), page.source), 'utf8'), brand);
    const out = path.join(legalSiteDir(brand), `${page.slug}.html`);
    writeFileSync(path.join(root, out), html);
    console.log(out);
  }
}
