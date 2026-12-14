// Cloudflare Pages Function: GET /api/lookup?title=...&year=...
// Looks a film up on TMDB (search + details + German streaming offers) and returns a compact record.
// The TMDB token stays on the server (environment variable TMDB_TOKEN). Results are cached at the edge for 12 hours.

const TMDB = 'https://api.themoviedb.org/3';

async function tmdb(path, env) {
  const r = await fetch(TMDB + path, {
    headers: { Authorization: 'Bearer ' + env.TMDB_TOKEN, accept: 'application/json' },
    cf: { cacheTtl: 43200, cacheEverything: true },
  });
  if (!r.ok) throw new Error('TMDB ' + r.status);
  return r.json();
}

const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

export async function onRequestGet({ request, env, waitUntil }) {
  const url = new URL(request.url);
  const title = (url.searchParams.get('title') || '').trim();
  const year = parseInt(url.searchParams.get('year') || '', 10) || null;
  if (!title) return json({ error: 'title missing' }, 400);
  if (!env.TMDB_TOKEN) return json({ error: 'TMDB_TOKEN not set' }, 500);

  const cache = caches.default;
  const key = new Request(url.origin + '/api/lookup?v=2&title=' + encodeURIComponent(title) + '&year=' + (year || ''));
  const hit = await cache.match(key);
  if (hit) return hit;

  try {
    // 1. find the film: search with year first, then without, prefer exact title + year
    let res = [];
    if (year) res = (await tmdb(`/search/movie?query=${encodeURIComponent(title)}&year=${year}&include_adult=false&language=en-US`, env)).results || [];
    if (!res.length) res = (await tmdb(`/search/movie?query=${encodeURIComponent(title)}&include_adult=false&language=en-US`, env)).results || [];
    const y = m => parseInt((m.release_date || '').slice(0, 4), 10) || null;
    const nt = norm(title);
    const pick =
      res.find(m => (norm(m.title) === nt || norm(m.original_title) === nt) && year && y(m) === year) ||
      res.find(m => (norm(m.title) === nt || norm(m.original_title) === nt) && year && y(m) && Math.abs(y(m) - year) <= 1) ||
      res.find(m => year && y(m) && Math.abs(y(m) - year) <= 1) ||
      (year ? null : res[0]);
    if (!pick) return store(cache, key, { nf: 1 }, waitUntil);

    // 2. details + director + German offers in one call
    const d = await tmdb(`/movie/${pick.id}?language=en-US&append_to_response=credits,watch/providers`, env);
    const de = (d['watch/providers'] && d['watch/providers'].results && d['watch/providers'].results.DE) || {};
    const offers = [];
    for (const kind of ['flatrate', 'free', 'ads']) for (const p of de[kind] || []) offers.push(p.provider_name);
    const out = {
      id: d.id,
      t: d.title,
      y: y(d),
      rt: d.runtime || null,
      g: (d.genres || []).map(x => x.name),
      ol: d.original_language || '',
      dir: ((d.credits && d.credits.crew) || []).filter(c => c.job === 'Director').map(c => c.name).slice(0, 3).join(', '),
      offers: [...new Set(offers)],
      link: de.link || `https://www.themoviedb.org/movie/${d.id}/watch?locale=DE`,
      rd: d.release_date || '',
    };
    return store(cache, key, out, waitUntil);
  } catch (e) {
    return json({ error: String(e.message || e) }, 502);
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=43200' },
  });
}

async function store(cache, key, obj, waitUntil) {
  const r = json(obj);
  waitUntil(cache.put(key, r.clone()));
  return r;
}
