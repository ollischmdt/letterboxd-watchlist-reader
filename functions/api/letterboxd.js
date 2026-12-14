// Cloudflare Pages Function: GET /api/letterboxd?user=NAME&page=N
// Reads ONE page of a public Letterboxd watchlist and returns [{t, y, u}].
// The browser calls it page by page until a page comes back empty (keeps each request small).
// Letterboxd has no open API and may block server requests at any time: the page then shows a hint and the CSV upload.

export async function onRequestGet({ request, waitUntil }) {
  const url = new URL(request.url);
  const user = (url.searchParams.get('user') || '').trim().toLowerCase();
  const page = Math.min(Math.max(parseInt(url.searchParams.get('page') || '1', 10) || 1, 1), 100);
  if (!/^[a-z0-9_]{1,40}$/.test(user)) return json({ error: 'bad_user' }, 400);

  const cache = caches.default;
  const key = new Request(`${url.origin}/api/letterboxd?v=1&user=${user}&page=${page}`);
  const hit = await cache.match(key);
  if (hit) return hit;

  let r;
  try {
    r = await fetch(`https://letterboxd.com/${user}/watchlist/page/${page}/`, {
      headers: {
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        accept: 'text/html,application/xhtml+xml',
        'accept-language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
    });
  } catch (e) {
    return json({ error: 'unreachable' }, 502);
  }
  if (r.status === 404) return json({ error: 'not_found' }, 404);
  if (r.status === 403 || r.status === 429 || r.status === 503) return json({ error: 'blocked', status: r.status }, 502);
  if (!r.ok) return json({ error: 'http_' + r.status }, 502);

  const html = await r.text();
  if (/just a moment|cf-challenge|challenge-platform/i.test(html) && !/data-(item|film)-slug/.test(html)) {
    return json({ error: 'blocked', status: 'challenge' }, 502);
  }
  const items = [];
  const seen = new Set();
  // poster elements carry data-item-slug / data-item-name="Title (Year)" (older markup: data-film-slug / data-film-name)
  const re = /<[^>]+data-(?:item|film)-slug="([^"]+)"[^>]*>/g;
  let m;
  while ((m = re.exec(html))) {
    const tag = m[0], slug = m[1];
    if (seen.has(slug)) continue;
    const nm = (tag.match(/data-(?:item|film)-name="([^"]*)"/) || [])[1];
    if (!nm) continue;
    seen.add(slug);
    const name = decode(nm);
    const ym = name.match(/^(.*) \((\d{4})\)$/);
    items.push({ t: ym ? ym[1] : name, y: ym ? +ym[2] : null, u: `https://letterboxd.com/film/${slug}/` });
  }
  const res = json({ items, page });
  waitUntil(cache.put(key, res.clone()));
  return res;
}

function decode(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': status === 200 ? 'public, max-age=3600' : 'no-store' },
  });
}
