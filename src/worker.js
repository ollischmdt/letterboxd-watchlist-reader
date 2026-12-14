// Worker entry: serves the page from /public and the two API routes.
import { onRequestGet as lookup } from '../functions/api/lookup.js';
import { onRequestGet as letterboxd } from '../functions/api/letterboxd.js';

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    const c = { request, env, waitUntil: p => ctx.waitUntil(p) };
    if (request.method === 'GET' && pathname === '/api/lookup') return lookup(c);
    if (request.method === 'GET' && pathname === '/api/letterboxd') return letterboxd(c);
    return env.ASSETS.fetch(request);
  },
};
