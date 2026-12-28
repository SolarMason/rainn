/* Rainns price service: the whole back end, one small file (Cloudflare Worker + one key-value store).
   GET  /prices                anyone     { updated, prices:{path:dollars}, booked:[dates], note, log }
   POST /check  {password}                is this the owner password?
   POST /save   {password, changes:[{key, price}], booked?, note?}
   The password is never stored: only a salted, stretched hash of it (PBKDF2-SHA256).
   Wrong guesses are counted per address: 8 in 15 minutes, then that address waits. */
const ORIGINS = ['https://rainn.io', 'https://www.rainn.io'];
const KEY_OK = /^[A-Za-z0-9]{1,30}(\.[A-Za-z0-9]{1,30}){1,2}$/, MAX_KEYS = 300, LOG_MAX = 80, ROUNDS = 100000, TRIES = 8, WINDOW = 900;
const DAY_OK = /^\d{4}-\d{2}-\d{2}$/;

const hex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
const unhex = s => new Uint8Array((s.match(/../g) || []).map(h => parseInt(h, 16)));
async function stretch(password, salt, rounds) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, base, 256));
}
export async function makeHash(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { rounds: ROUNDS, salt: hex(salt), hash: hex(await stretch(password, salt, ROUNDS)) };
}
async function matches(password, rec) {
  if (!rec || typeof password !== 'string' || !password) return false;
  const got = await stretch(password, unhex(rec.salt), rec.rounds || ROUNDS), want = unhex(rec.hash);
  if (got.length !== want.length) return false;
  let d = 0; for (let i = 0; i < got.length; i++) d |= got[i] ^ want[i];
  return d === 0;
}
const dollars = v => (Number.isInteger(v) && v >= 1 && v <= 9999) ? v : null;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    const allow = ORIGINS.includes(origin) || (env.ALLOW_LOCAL === '1' && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin));
    const cors = { 'Access-Control-Allow-Origin': url.pathname === '/prices' ? '*' : (allow ? origin : ORIGINS[0]), 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    const send = (code, body, extra) => new Response(JSON.stringify(body), { status: code, headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, cors, extra || {}) });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const doc = async () => Object.assign({ updated: null, prices: {}, booked: [], note: '', log: [] }, (await env.STORE.get('doc', 'json')) || {});
    if (url.pathname === '/prices' && req.method === 'GET') return send(200, await doc(), { 'Cache-Control': 'public, max-age=20' });
    if (req.method !== 'POST' || !['/check', '/save'].includes(url.pathname)) return send(404, { error: 'Not found.' });
    if (!allow) return send(403, { error: 'This page may not change prices.' });   // writes only from the website itself

    let body; try { body = await req.json(); } catch (e) { return send(400, { error: 'The request could not be read.' }); }
    const ip = req.headers.get('CF-Connecting-IP') || 'unknown', gate = 'tries:' + ip;
    const tries = (await env.STORE.get(gate, 'json')) || { n: 0 };
    if (tries.n >= TRIES) return send(429, { error: 'Too many wrong passwords. Wait 15 minutes and try again.' });
    const rec = await env.STORE.get('admin', 'json');
    if (!rec) return send(503, { error: 'No owner password has been set on the price service yet.' });
    if (!(await matches(body.password, rec))) {
      await env.STORE.put(gate, JSON.stringify({ n: tries.n + 1 }), { expirationTtl: WINDOW });
      return send(401, { error: 'That password is not right.', left: Math.max(0, TRIES - tries.n - 1) });
    }
    if (tries.n) await env.STORE.delete(gate);
    if (url.pathname === '/check') return send(200, { ok: true });

    /* /save */
    const changes = Array.isArray(body.changes) ? body.changes : [];
    if (changes.length > MAX_KEYS || !changes.every(c => c && typeof c.key === 'string' && KEY_OK.test(c.key) && dollars(c.price) !== null)) return send(400, { error: 'One of the prices is not a whole-dollar amount from 1 to 9999.' });
    const d = await doc(), at = new Date().toISOString();
    changes.forEach(c => {
      const was = d.prices[c.key] === undefined ? null : d.prices[c.key];
      if (was === c.price) return;
      d.prices[c.key] = c.price;
      d.log.unshift({ key: c.key, from: was, to: c.price, at });
    });
    if (Object.keys(d.prices).length > MAX_KEYS) return send(400, { error: 'Too many priced items.' });
    if (body.booked !== undefined) {
      if (!Array.isArray(body.booked) || body.booked.length > 400 || !body.booked.every(t => typeof t === 'string' && DAY_OK.test(t))) return send(400, { error: 'One of the days is not a valid date.' });
      d.booked = Array.from(new Set(body.booked)).sort();
    }
    if (body.note !== undefined) {
      if (typeof body.note !== 'string' || body.note.length > 120) return send(400, { error: 'The note is too long.' });
      d.note = body.note.trim();
    }
    d.log = d.log.slice(0, LOG_MAX); d.updated = at;
    await env.STORE.put('doc', JSON.stringify(d));
    return send(200, d);
  }
};
