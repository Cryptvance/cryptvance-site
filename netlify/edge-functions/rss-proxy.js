// First-party RSS proxy: GET /api/rss?url=<feed>. Replaces the public allorigins.win proxy.
// Only fetches feeds from the publishers below, never follows a redirect off that list,
// refuses non-feed responses and caches at the edge, so it cannot be used as an open proxy.
const ALLOWED = new Set([
  'cointelegraph.com',
  'www.coindesk.com',
  'decrypt.co',
  'bitcoinmagazine.com',
  'www.theblock.co',
  'cryptoslate.com',
]);
const MAX_BYTES = 2_000_000;
const MAX_HOPS = 3;

const reply = (status, body, extra = {}) => new Response(body, {
  status,
  headers: { 'X-Content-Type-Options': 'nosniff', ...extra },
});

export default async (request) => {
  if (request.method !== 'GET') return reply(405, 'Method not allowed', { Allow: 'GET' });
  const raw = new URL(request.url).searchParams.get('url') || '';
  let target;
  try { target = new URL(raw); } catch (e) { return reply(400, 'Bad url'); }
  if (target.protocol !== 'https:' || target.username || target.password || (target.port && target.port !== '443') || !ALLOWED.has(target.hostname)) {
    return reply(403, 'Feed not allowed');
  }

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 7000);
  try {
    let res, url = target;
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      res = await fetch(url, {
        redirect: 'manual',
        signal: ctl.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CryptvanceFeedBot/1.0; +https://cryptvance.netlify.app)', Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.5' },
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        let next;
        try { next = new URL(res.headers.get('location'), url); } catch (e) { return reply(502, 'Bad redirect'); }
        if (next.protocol !== 'https:' || !ALLOWED.has(next.hostname)) return reply(502, 'Redirect not allowed');
        url = next; continue;
      }
      break;
    }
    if (!res || !res.ok) return reply(502, 'Feed unavailable');
    const len = Number(res.headers.get('content-length') || 0);
    if (len > MAX_BYTES) return reply(502, 'Feed too large');
    const text = await res.text();
    if (text.length > MAX_BYTES) return reply(502, 'Feed too large');
    if (!/<(rss|feed|rdf:RDF)[\s>]/i.test(text.slice(0, 2000))) return reply(502, 'Not a feed');
    return reply(200, text, {
      'Content-Type': 'application/xml; charset=utf-8',
      // keep a separate cached copy for each feed address
      'Netlify-Vary': 'query=url',
      // 5 min in browsers and on the edge, serve stale for 10 min while refreshing
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600',
    });
  } catch (e) {
    return reply(502, 'Feed unavailable');
  } finally {
    clearTimeout(timer);
  }
};
