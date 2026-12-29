// Fiches enrichies pour la page HTTP. Elle ne reçoit jamais la session CSTV : la page HTTPS lui remet un laissez-passer,
// la session chiffrée par une clé que seul ce serveur détient, valable pour les seules routes ci-dessous (aucun favori,
// aucun identifiant IPTV, aucun réglage du compte).
const API = 'https://api.vpn-cstv.com', PAGE = 'http://cstv.web.en.mode.test.185.199.108.153.nip.io', LIFE = 45 * 864e5;
const ALLOWED = [
  ['GET', /^\/v1\/catalog\/(trending|popular)$/], ['POST', /^\/v1\/catalog\/(matches\/batch|items\/batch|intro-identities)$/],
  ['GET', /^\/v1\/catalog\/items\/[\w:-]{3,60}(\/(recommendations|videos|credits|continuity|intros|end-credits|seasons\/\d{1,4}))?$/], ['POST', /^\/v1\/catalog\/items\/[\w-]{36}\/seasons\/\d{1,4}\/summary$/],
  ['GET', /^\/v1\/account\/(access|playback-lock|playback-lock\/settings)$/], ['POST', /^\/v1\/account\/playback-lock(\/heartbeat)?$/], ['DELETE', /^\/v1\/account\/playback-lock$/],
];
const FORWARD = ['content-type', 'x-cstv-app-version-code', 'x-cstv-account-capabilities', 'x-cstv-catalog-capabilities', 'x-cstv-device-type', 'x-cstv-playback-lock-token', 'if-match'];
export const allowed = (method, path) => ALLOWED.some(([m, r]) => m === method && r.test(path));

const b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const aes = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
export async function issue(raw, token, device, now = Date.now()) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), data = new TextEncoder().encode(JSON.stringify({token, device, exp: now + LIFE}));
  return b64(new Uint8Array([...iv, ...new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, await aes(raw), data))]));
}
export async function open(raw, pass, now = Date.now()) {
  try { const b = unb64(pass), t = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: b.slice(0, 12)}, await aes(raw), b.slice(12)))); return t.exp > now ? t : null; } catch { return null; }
}

/** Clé créée au premier besoin, gardée par Netlify, jamais publiée. */
let kept = null;
async function key() {
  if (kept) return kept;
  const {getStore} = await import('https://esm.sh/@netlify/blobs@10.0.8'), store = getStore({name: 'cstv-web', consistency: 'strong'});
  let t = await store.get('laissez-passer');
  if (!t) { await store.set('laissez-passer', b64(crypto.getRandomValues(new Uint8Array(32))), {onlyIfNew: true}); t = await store.get('laissez-passer'); }
  return kept = unb64(t);
}

const CORS = {'access-control-allow-origin': PAGE, vary: 'origin', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff'};
const no = (status, code) => new Response(JSON.stringify({error: {code}}), {status, headers: {...CORS, 'content-type': 'application/json'}});

export async function handle(request, getKey = key) {
  const u = new URL(request.url), origin = request.headers.get('origin');
  if (u.pathname === '/passe') {
    const token = request.headers.get('authorization')?.match(/^Bearer ([\w.-]{20,2000})$/)?.[1];
    if (request.method !== 'POST' || origin !== u.origin || !token) return no(403, 'REFUSE');
    try { return new Response(JSON.stringify({pass: await issue(await getKey(), token, String(request.headers.get('x-cstv-device-id') ?? '').slice(0, 64))}), {headers: {'content-type': 'application/json', 'cache-control': 'no-store'}}); }
    catch { return no(503, 'CLE'); }
  }
  const path = u.pathname.replace(/^\/catalogue/, '');
  if (origin !== PAGE) return no(403, 'ORIGINE');
  if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: {...CORS, 'access-control-allow-methods': 'GET, POST, DELETE', 'access-control-allow-headers': [...FORWARD, 'x-cstv-passe'].join(', '), 'access-control-max-age': '7200'}});
  if (!allowed(request.method, path)) return no(404, 'ROUTE');
  let raw; try { raw = await getKey(); } catch { return no(503, 'CLE'); }
  const t = await open(raw, request.headers.get('x-cstv-passe') ?? ''); if (!t) return no(401, 'PASSE');
  const body = request.method === 'GET' ? undefined : await request.text(); if (body && body.length > 60000) return no(413, 'TAILLE');
  const headers = {accept: 'application/json', authorization: 'Bearer ' + t.token, 'x-cstv-device-id': t.device};
  for (const h of FORWARD) if (request.headers.get(h)) headers[h] = request.headers.get(h);
  try {
    const r = await fetch(API + path + u.search, {method: request.method, headers, body: body || undefined, redirect: 'manual', signal: AbortSignal.timeout(25000)});
    const out = {...CORS, 'content-type': r.headers.get('content-type') ?? 'application/json'}; if (r.headers.get('retry-after')) out['retry-after'] = r.headers.get('retry-after');
    return new Response([204, 304].includes(r.status) ? null : r.body, {status: r.status, headers: out});
  } catch { return no(504, 'INJOIGNABLE'); }
}
export default request => handle(request);
export const config = {path: ['/passe', '/catalogue/*'], rateLimit: {windowLimit: 240, windowSize: 60, aggregateBy: ['ip', 'domain']}};
