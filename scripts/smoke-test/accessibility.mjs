// Runs axe-core on the pages of the three sites (docs, tutorials, blog) and
// fails when a page breaks a rule of the Web Content Accessibility Guidelines
// (WCAG 2.2, levels A and AA). Every page is checked twice: on a computer with
// the light theme, and on a phone with the dark one. It finds what a tool can
// find: contrast, links told apart only by color, missing names and alt text.
// It doesn't replace going through a page with the keyboard and with a screen
// reader.
//
// Usage: node accessibility.mjs [base URL] [path...]
//   base URL: where the sites are served, http://localhost:8080 by default.
//     For the three at once, a deploy preview or the build
//     (`yarn build && python3 -m http.server 8080 --directory build`).
//   path: pages to check instead of the ones of the sitemaps, for a dev
//     server, which has no sitemap (`node accessibility.mjs
//     http://localhost:8080 /docs/ /docs/reference/okteto-cli/`).
//   PAGES_PER_SITE: pages taken from each sitemap. By default, all of them.
//   CHROME: path of a Chrome binary, instead of the browser of Playwright
//     (`npx playwright install chromium` downloads it).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

const [baseArg, ...pathArgs] = process.argv.slice(2);
const base = (baseArg || 'http://localhost:8080').replace(/\/$/, '');
const perSite = Number(process.env.PAGES_PER_SITE || Infinity);
const sitemaps = ['/docs/sitemap-docs.xml', '/tutorials/sitemap-tutorials.xml', '/blog/sitemap-blog.xml'];
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const RUNS = {
  'desktop light': { theme: 'light', viewport: { width: 1440, height: 900 } },
  // An iPhone, the phone width AGENTS.md asks to check
  'phone dark': { theme: 'dark', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};
// Analytics are not part of the page, and a test is not a visit
const BLOCK = /mixpanel\.com|hs-analytics\.net|track\.hubspot\.com|google-analytics\.com|doubleclick\.net|googletagmanager\.com/;
// Not a failure: the search button of DocSearch is named "Search (Meta+k)"
// and shows "Search ⌘K". Its name starts with its visible label, which is
// what 2.5.3 Label in Name asks for; the keys next to it are a hint.
const ignored = (violation, node) => violation.id === 'label-content-name-mismatch' && node.target.join(' ') === '.DocSearch';

async function sitemapPaths(sitemap) {
  const res = await fetch(base + sitemap);
  if (!res.ok) throw new Error(`${sitemap}: HTTP ${res.status}`);
  const paths = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const step = Math.max(1, Math.floor(paths.length / perSite));
  return paths.filter((_, i) => i % step === 0).slice(0, perSite);
}

const paths = [...pathArgs];
if (!paths.length) {
  for (const sitemap of sitemaps) paths.push(...(await sitemapPaths(sitemap)));
}

const browser = await chromium.launch({
  ...(process.env.CHROME && { executablePath: process.env.CHROME }),
  args: ['--no-sandbox'],
});
let failed = 0;
for (const [name, { theme, ...options }] of Object.entries(RUNS)) {
  const context = await browser.newContext(options);
  // The theme switch of the navbar keeps its choice here
  await context.addInitScript((value) => window.localStorage.setItem('theme', value), theme);
  await context.route((url) => BLOCK.test(url.href), (route) => route.abort());
  for (const path of [...new Set(paths)]) {
    const page = await context.newPage();
    let violations = [];
    try {
      const response = await page.goto(base + path, { waitUntil: 'load', timeout: 45000 });
      if (response?.status() !== 200) throw new Error(`HTTP ${response?.status()}`);
      // Down the page and back, so what loads or appears on scroll is there
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += 700) {
          window.scrollTo(0, y);
          await new Promise((resolve) => setTimeout(resolve, 40));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(2000);
      await page.evaluate(axe);
      ({ violations } = await page.evaluate(
        (tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] }),
        TAGS,
      ));
      violations = violations
        .map((violation) => ({ ...violation, nodes: violation.nodes.filter((node) => !ignored(violation, node)) }))
        .filter((violation) => violation.nodes.length);
    } catch (e) {
      violations = [{ id: 'load', help: e.message.split('\n')[0], nodes: [] }];
    }
    if (violations.length) failed++;
    console.log(`${violations.length ? 'FAIL' : 'ok  '} ${name} ${path}`);
    for (const violation of violations) {
      console.log(`    ${violation.id}: ${violation.help} (${violation.nodes.length})`);
      for (const node of violation.nodes.slice(0, 3)) console.log(`      ${node.target.join(' ')}`);
    }
    await page.close();
  }
  await context.close();
}
await browser.close();
console.log(failed ? `${failed} page(s) break a WCAG rule` : 'no page breaks a WCAG rule that axe checks');
process.exit(failed ? 1 : 0);
