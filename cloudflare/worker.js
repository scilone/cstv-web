// Page sécurisée sur Cloudflare : sert les fichiers, relaie le compte CSTV vers son serveur, et reprend les relais
// déjà écrits (catalogue du fournisseur, fiches enrichies, logos). Rien n'est gardé ni journalisé, sauf la clé des laissez-passer.
import {handle as catalogue} from './catalogue.js';
import logo from './logo.js';
import relais from './relais.js';
const API = 'https://api.vpn-cstv.com';
// Les seules adresses du serveur utiles à la page ; le reste n'est pas relayé.
const ROUTES = /^\/v1\/(me|account\/(iptv-credentials|access|playback-lock(\/.*)?|crypto-v2\/.*)|auth\/otp\/.+|catalog\/.+|parental\/(mutations|verify)|profiles(\/.*)?)$/;
const SENT = ['accept', 'authorization', 'content-type', 'if-match', 'if-none-match', 'x-schema-version'], BACK = ['content-type', 'cache-control', 'etag', 'retry-after'];
const no = (status, code) => new Response(JSON.stringify({error: {code}}), {status, headers: {'content-type': 'application/json', 'cache-control': 'no-store'}});
export const routed = path => ROUTES.test(path) && !/%2e|%2f|%5c|\\|\/\.\.?(\/|$)/i.test(path);

export async function account(request, call = fetch) {
  const u = new URL(request.url), headers = new Headers(), out = new Headers({'x-content-type-options': 'nosniff'}), origin = request.headers.get('origin');
  if (!routed(u.pathname)) return no(404, 'ROUTE');
  if (origin && origin !== u.origin) return no(403, 'ORIGINE');
  for (const [k, v] of request.headers) if (SENT.includes(k) || k.startsWith('x-cstv-')) headers.set(k, v);
  try {
    const body = ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer();
    const r = await call(API + u.pathname + u.search, {method: request.method, headers, body: body?.byteLength ? body : undefined, redirect: 'manual', signal: AbortSignal.timeout(30000)});
    for (const k of BACK) if (r.headers.get(k)) out.set(k, r.headers.get(k));
    if (!out.has('cache-control')) out.set('cache-control', 'no-store');
    return new Response([204, 304].includes(r.status) ? null : r.body, {status: r.status, headers: out});
  } catch { return no(504, 'INJOIGNABLE'); }
}

/** Clé des laissez-passer : créée au premier besoin, gardée par Cloudflare, jamais publiée. */
export class Cle {
  constructor(state) { this.state = state; }
  async fetch() {
    let k = await this.state.storage.get('cle');
    if (!k) await this.state.storage.put('cle', k = [...crypto.getRandomValues(new Uint8Array(32))]);
    return Response.json(k);
  }
}
let kept = null;
const key = async env => kept ??= new Uint8Array(await (await env.CLE.get(env.CLE.idFromName('cle')).fetch('https://cle/')).json());

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname, ip = request.headers.get('cf-connecting-ip') ?? '';
    if (path.startsWith('/v1/')) return account(request);
    // Les logos ont leur propre limite : une longue liste ne doit pas bloquer les fiches.
    if (path === '/logo') return env.LIMITE && !(await env.LIMITE.limit({key: 'logo:' + ip})).success ? no(429, 'TROP') : logo(request);
    const own = path === '/relais' || path === '/passe' || path.startsWith('/catalogue/');
    if (!own) return env.ASSETS.fetch(request);
    if (env.LIMITE && !(await env.LIMITE.limit({key: ip})).success) return no(429, 'TROP');
    return path === '/relais' ? relais(request) : catalogue(request, () => key(env));
  },
};
