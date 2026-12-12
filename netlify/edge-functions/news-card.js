// Gives every shared story link (/news/<id>) its own social card (X, WhatsApp, Telegram, Facebook...).
// Crawlers do not run JavaScript, so the headline/summary/image are written into the HTML here.
// The id is the same short hash that assets/news.js builds from the story's address.
const SITE = 'https://cryptvance.netlify.app';

function sid(u) {
  let h = 2166136261;
  const t = String(u).split('?')[0].replace(/\/$/, '');
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(36);
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const plain = (s) => String(s || '').replace(/<[^>]*>/g, ' ')
  .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => { try { if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)); } catch (x) { return ' '; } return ENT[e.toLowerCase()] ?? m; })
  .replace(/\s+/g, ' ').trim();
async function getJson(url, ms = 2500) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) return null; return await r.json(); } catch (e) { return null; } finally { clearTimeout(t); }
}

async function findStory(id) {
  // feed.json is written every 30 min by the GitHub Action in cryptvance-data (same job as the AI summaries).
  const [fd, own] = await Promise.all([
    getJson('https://raw.githubusercontent.com/Cryptvance/cryptvance-data/main/feed.json'),
    getJson('https://raw.githubusercontent.com/Cryptvance/cryptvance-data/main/news.json'),
  ]);
  const hit = fd && fd.items && fd.items[id];
  if (hit && hit.h && /^https:\/\//.test(hit.u || '')) return { url: hit.u, title: hit.h, desc: hit.d || '', img: hit.i || '' };
  const posts = (own && Array.isArray(own.posts) ? own.posts : []).map((p) => ({ url: p.url, title: p.title, desc: p.desc || p.summary || '', img: p.img || p.image || '' }));
  return posts.find((n) => n && /^https:\/\//.test(n.url || '') && sid(n.url) === id) || null;
}

export default async (request, context) => {
  const url = new URL(request.url);
  const m = /^\/news\/([a-z0-9]{1,10})\/?$/.exec(url.pathname);
  const res = await context.rewrite('/news.html');
  if (!m) return res;
  let html = await res.text();
  const story = await findStory(m[1]);
  if (story && story.title) {
    const title = plain(story.title).slice(0, 110);
    let desc = plain(story.desc).slice(0, 200); if (!desc) desc = 'Read the original story from our news feed on Cryptvance.';
    const img = /^https:\/\//.test(story.img || '') ? story.img : SITE + '/og-image.png';
    const link = SITE + '/news/' + m[1];
    const set = (re, val) => { html = html.replace(re, (x, a) => a + esc(val) + '">'); };
    const ttl = '<title>' + esc(title) + ' | Cryptvance</title>';
    html = html.replace(/<title>[^<]*<\/title>/, () => ttl);   // function form: a headline containing $& or $' must not be read as a replace pattern
    set(/(<meta property="og:title" content=")[^"]*">/, title);
    set(/(<meta name="twitter:title" content=")[^"]*">/, title);
    set(/(<meta name="description" content=")[^"]*">/, desc);
    set(/(<meta property="og:description" content=")[^"]*">/, desc);
    set(/(<meta name="twitter:description" content=")[^"]*">/, desc);
    set(/(<meta property="og:image" content=")[^"]*">/, img);
    set(/(<meta name="twitter:image" content=")[^"]*">/, img);
    set(/(<meta property="og:url" content=")[^"]*">/, link);
    set(/(<link rel="canonical" href=")[^"]*">/, link);
    set(/(<meta property="og:image:alt" content=")[^"]*">/, title);
    html = html.replace(/<meta property="og:type" content="website">/, () => '<meta property="og:type" content="article">');
    // the image's real size is unknown, so drop the fixed 1200x630 hints when it is not our own image
    if (!img.startsWith(SITE)) html = html.replace(/<meta property="og:image:(width|height)" content="\d+">/g, '');
  }
  html = html.replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex,follow">');
  const h = new Headers(res.headers);
  h.set('content-type', 'text/html; charset=utf-8'); h.delete('content-length');
  // cache:"manual" in netlify.toml lets Netlify's edge reuse this; a story we could not find is kept only briefly
  h.set('cache-control', story && story.title ? 'public, max-age=0, s-maxage=600' : 'public, max-age=0, s-maxage=60');
  return new Response(html, { status: 200, headers: h });
};
