#!/usr/bin/env node
// Release stamp. Run before every deploy:  node scripts/build.mjs
// Netlify runs it for you through netlify.toml ([build] command).
//
// 1. Hashes every deployable file (ignoring the stamps themselves).
// 2. Writes that hash into sw.js as the cache name (cv-<hash>), so a changed site always gets a fresh
//    app-shell cache and an unchanged site keeps the old one.
// 3. Rewrites every "?v=<anything>" cache-buster on /assets URLs in .html and .js files to the same hash,
//    which also fixes any number that was forgotten by hand (search.js still pointed at ?v=108).
// Re-running on an unchanged site changes nothing.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(import.meta.url), '..', '..');
const SKIP_DIRS = new Set(['node_modules', '.git', 'scripts', 'netlify']);
const SKIP_FILES = new Set(['sw.js']);
const TEXT = new Set(['.html', '.js', '.css', '.json', '.xml', '.svg', '.txt', '.webmanifest', '.toml']);
const STAMP = /(\/assets\/[A-Za-z0-9._\/-]+\?v=)[A-Za-z0-9]+/g;
const STAMP_REL = /(assets\/[A-Za-z0-9._\/-]+\?v=)[A-Za-z0-9]+/g;

function walk(dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name), st = statSync(p);
    if (st.isDirectory()) { if (!SKIP_DIRS.has(name)) walk(p, out); }
    else if (!SKIP_FILES.has(name) && !name.endsWith('.zip')) out.push(p);
  }
  return out;
}
// RSS feed of the site's own articles, dated by each page's "Last reviewed" line.
const xml = (s) => s.replace(/<[^>]*>/g, '').replace(/&(?!(amp|lt|gt|quot|#\d+|#x[0-9a-f]+);)/gi, '&amp;');
const items = ['scams', 'guides', 'facts', 'security'].flatMap((d) => readdirSync(join(root, d)).filter((n) => n.endsWith('.html')).map((n) => {
  const s = readFileSync(join(root, d, n), 'utf8');
  const date = /Last reviewed: (\d+ \w+ \d{4})/.exec(s);
  return date && { url: `https://cryptvance.netlify.app/${d}/${n}`, title: /<title>([^<|]*)/.exec(s)[1].trim(), desc: (/name="description" content="([^"]*)"/.exec(s) || [])[1] || '', date: new Date(date[1] + ' 00:00 UTC') };
})).filter(Boolean).sort((a, b) => b.date - a.date || a.url.localeCompare(b.url));
writeFileSync(join(root, 'feed.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Cryptvance updates</title><link>https://cryptvance.netlify.app/</link><description>Scam alerts, guides, fact checks and security tips.</description>\n'
  + items.map((i) => `<item><title>${xml(i.title)}</title><link>${i.url}</link><guid>${i.url}</guid><pubDate>${i.date.toUTCString()}</pubDate><description>${xml(i.desc)}</description></item>`).join('\n') + '\n</channel></rss>\n');

const page = join(root, 'updates.html');
writeFileSync(page, readFileSync(page, 'utf8').replace(/<!--updates-->[\s\S]*<!--\/updates-->/, () => '<!--updates-->\n'
  + items.slice(0, 20).map((i) => `<li><a class="lnk" href="${i.url.replace('https://cryptvance.netlify.app', '')}">${xml(i.title)}</a><br>Reviewed ${i.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</li>`).join('\n') + '\n<!--/updates-->'));

const files = walk(root);
const normalise = (s) => s.replace(STAMP, '$1X').replace(STAMP_REL, '$1X');

const h = createHash('sha1');
for (const f of files) {
  h.update(relative(root, f).split(sep).join('/'));
  h.update(TEXT.has(extname(f)) ? normalise(readFileSync(f, 'utf8')) : readFileSync(f));
}
const hash = h.digest('hex').slice(0, 8);

let changed = 0;
for (const f of files) {
  const ext = extname(f);
  if (ext !== '.html' && ext !== '.js') continue;
  const s = readFileSync(f, 'utf8');
  const t = s.replace(STAMP, `$1${hash}`).replace(STAMP_REL, `$1${hash}`);
  if (t !== s) { writeFileSync(f, t); changed++; }
}
const swPath = join(root, 'sw.js');
const sw = readFileSync(swPath, 'utf8');
if (!/V='cv-[^']*'/.test(sw)) { console.error("sw.js: could not find V='cv-...'"); process.exit(1); }
const sw2 = sw.replace(/V='cv-[^']*'/, `V='cv-${hash}'`);
if (sw2 !== sw) writeFileSync(swPath, sw2);
console.log(`release ${hash}: sw cache cv-${hash}, ${changed} files restamped`);
