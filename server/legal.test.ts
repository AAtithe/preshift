import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRANDS } from '../src/brand';
import { LEGAL_VERSION } from '../src/engine/legal';
import { LEGAL_ENTITY, legalDir, legalPageHtml, legalPagesFor, legalSiteDir, markdownToHtml, publishedPart } from '../src/engine/legalPages';

const LEGAL_BRANDS = Object.values(BRANDS);
const LEGAL_PAGES = legalPagesFor(BRANDS.preshift);

// The legal pages on the website are generated from legal/*.md. What a business agrees to at
// sign-up must be exactly the text that was approved: this fails when a page is stale, when a
// placeholder or internal note would be published, or when the sign-up form and the site disagree
// on the version being accepted.

const root = path.resolve(__dirname, '..');
const read = (...parts: string[]) => readFileSync(path.join(root, ...parts), 'utf8');

describe('published legal pages', () => {
  // Every brand's pages, whichever brand this run is built for: site/ from legal/, site/edify/ from legal/edify/.
  for (const brand of LEGAL_BRANDS) for (const page of legalPagesFor(brand)) {
    const src = legalDir(brand);
    const out = legalSiteDir(brand);
    it(`${out}/${page.slug}.html is generated from ${src}/${page.source} (run npm run legal)`, () => {
      expect(read(out, `${page.slug}.html`)).toBe(legalPageHtml(page, read(src, page.source), brand));
    });

    it(`${src}/${page.source} publishes no placeholder or internal note`, () => {
      const published = publishedPart(read(src, page.source));
      // A square bracket is only allowed as the text of a site link: [Terms](/terms) or [here](#staff).
      const withoutLinks = published.replace(/\[[^\]]+\]\((?:\/|#)[^)]*\)/g, '');
      expect(withoutLinks).not.toMatch(/\[|\]/);
      expect(published).not.toMatch(/legal\/0|to-do list|solicitor/i);
      expect(published).not.toMatch(/DRAFT/);
    });
  }

  it('names the contracting company on every page', () => {
    for (const page of legalPagesFor(BRANDS.preshift)) expect(read('site', `${page.slug}.html`)).toContain('TeamPay Payroll Limited, registered in England and Wales, company number 17197586');
    for (const page of legalPagesFor(BRANDS.edify)) {
      const html = read('site', 'edify', `${page.slug}.html`);
      expect(html).toContain(LEGAL_ENTITY.edify.footer);
      expect(html).toContain('Edify Software Limited, trading as Edify Systems, registered in England and Wales, company number 13107360');
    }
  });

  it('names nobody but Edify, WS Payroll and TeamPay on the Edify pages and sources', () => {
    for (const page of legalPagesFor(BRANDS.edify)) {
      for (const text of [read('site', 'edify', `${page.slug}.html`), read('legal', 'edify', page.source)]) {
        // Case-sensitive: the analytics opt-out's storage key (ANALYTICS_OFF_KEY) is code, not copy.
        expect(text).not.toMatch(/Preshift|Williams|Stanley|preshift\.co\.uk|[Jj]oint venture/);
        expect(text).not.toMatch(/\bWS\b(?! Payroll)/);
      }
    }
  });

  it('publishes the same pages at the same addresses for every brand', () => {
    for (const brand of LEGAL_BRANDS) expect(legalPagesFor(brand).map((p) => p.slug)).toEqual(LEGAL_PAGES.map((p) => p.slug));
  });

  it('is linked from the footer, the sign-in page and the demo, and served by the deployment', () => {
    const index = read('site', 'index.html');
    for (const slug of ['privacy', 'cookies', 'dpa', 'subprocessors', 'terms']) expect(index).toContain(`href="/${slug}"`);
    expect(index).not.toMatch(/<nav class="mono" aria-label="Legal">[\s\S]*?href="#"/);
    const login = read('site', 'login.html');
    for (const slug of ['terms', 'privacy', 'dpa', 'cookies']) expect(login).toContain(`href="/${slug}"`);
    expect(read('site', 'demo.html')).toContain('href="/terms"');
    const build = read('scripts', 'build-vercel.mjs');
    expect(build).toContain(`const legalPages = [${LEGAL_PAGES.map((p) => `'${p.slug}'`).join(', ')}];`);
  });

  it('is linked from the Edify site, sign-in page and demo too', () => {
    const index = read('site', 'edify', 'index.html');
    for (const slug of ['privacy', 'cookies', 'dpa', 'subprocessors', 'terms']) expect(index).toContain(`href="/${slug}"`);
    const login = read('site', 'edify', 'login.html');
    for (const slug of ['terms', 'privacy', 'dpa', 'cookies']) expect(login).toContain(`href="/${slug}"`);
    expect(read('site', 'edify', 'demo.html')).toContain('href="/terms"');
  });

  it('asks sign-up to accept the current version, on every brand', () => {
    for (const dir of [['site'], ['site', 'edify']]) {
      const login = read(...dir, 'login.html');
      const boxes = [...login.matchAll(/<input type="checkbox" name="terms" value="([^"]+)"/g)].map((m) => m[1]);
      expect(boxes).toEqual([LEGAL_VERSION, LEGAL_VERSION]);
    }
  });

  it('asks sign-up to accept the current version', () => {
    const login = read('site', 'login.html');
    const boxes = [...login.matchAll(/<input type="checkbox" name="terms" value="([^"]+)"/g)].map((m) => m[1]);
    expect(boxes).toEqual([LEGAL_VERSION, LEGAL_VERSION]);
    expect(login).toMatch(/<input type="checkbox" name="terms" value="[^"]+" required \/>/);
  });
});

describe('legal markdown', () => {
  it('drops everything above the first rule', () => {
    expect(publishedPart('internal\n\n---\n\n# Public')).toBe('\n# Public');
    expect(() => publishedPart('# No rule')).toThrow();
  });

  it('renders headings, lists, tables, bold, code and site links, and escapes the rest', () => {
    const html = markdownToHtml(
      [
        '## 9. Staff {#staff}',
        'A & B <script> **bold** `code` [Terms](/terms) [out](https://example.com)',
        'continues here.',
        '',
        '- one',
        '  more',
        '- two',
        '',
        '1. first',
        '',
        '2. second',
        '',
        '| A | B |',
        '| --- | --- |',
        '| 1 | 2 |',
      ].join('\n'),
    );
    expect(html).toContain('<h2 id="staff">9. Staff</h2>');
    expect(html).toContain('<p>A &amp; B &lt;script&gt; <strong>bold</strong> <code>code</code> <a href="/terms">Terms</a> [out](https://example.com) continues here.</p>');
    expect(html).toContain('<ul><li>one more</li><li>two</li></ul>');
    expect(html).toContain('<ol><li>first</li><li>second</li></ol>');
    expect(html).toContain('<thead><tr><th>A</th><th>B</th></tr></thead>');
    expect(html).toContain('<tbody><tr><td>1</td><td>2</td></tr></tbody>');
  });

  it('fills named blocks and refuses an unknown one', () => {
    expect(markdownToHtml('{{x}}', { x: '<div>x</div>' })).toBe('<div>x</div>');
    expect(() => markdownToHtml('{{y}}', {})).toThrow();
  });
});
