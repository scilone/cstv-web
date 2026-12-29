// Logo d'une chaîne que le navigateur refuse de charger chez son hébergeur. Une petite image et rien d'autre ; rien n'est gardé ni journalisé.
import {publicUrl} from './relais.js';
import {PAGE} from './catalogue.js';
const MAX = 2e6;
/** Le type annoncé est souvent faux : seuls les premiers octets comptent. */
export function kind(b) {
  const at = (n, ...x) => x.every((v, i) => b[n + i] === v), text = new TextDecoder().decode(b.subarray(0, 300)).trimStart();
  return at(0, 0x89, 0x50, 0x4e, 0x47) ? 'image/png' : at(0, 0xff, 0xd8, 0xff) ? 'image/jpeg' : at(0, 0x47, 0x49, 0x46, 0x38) ? 'image/gif' : at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50) ? 'image/webp'
    : at(4, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69) ? 'image/avif' : at(0, 0, 0, 1, 0) ? 'image/x-icon' : at(0, 0x42, 0x4d) ? 'image/bmp' : /^(<\?xml[^>]*>\s*)?(<!--.*?-->\s*)?(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/is.test(text) ? 'image/svg+xml' : '';
}
export default async function logo(request, call = fetch) {
  const origin = request.headers.get('origin'), own = new URL(request.url).origin;
  const head = {vary: 'origin', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox", ...(origin === PAGE && {'access-control-allow-origin': PAGE})}, no = status => new Response(null, {status, headers: head});
  if (request.method !== 'POST') return no(405);
  if (origin !== own && origin !== PAGE) return no(403);
  const text = await request.text(); let target = text.length < 2000 ? publicUrl(text) : null, r; if (!target) return no(400);
  try {
    const signal = AbortSignal.timeout(10000);
    for (let hop = 0; ; hop++) {
      r = await call(target, {redirect: 'manual', signal, headers: {accept: 'image/*', 'user-agent': 'Mozilla/5.0'}});
      const to = r.status >= 300 && r.status < 400 && r.headers.get('location'); if (!to) break;
      await r.body?.cancel(); target = publicUrl(new URL(to, target).href); if (!target || hop === 2) return no(502);
    }
    if (!r.ok || !r.body) { await r.body?.cancel(); return no(502); }
    const parts = [], reader = r.body.getReader(); let size = 0;
    for (;;) { const n = await reader.read(); if (n.done) break; if ((size += n.value.length) > MAX) { await reader.cancel(); return no(502); } parts.push(n.value); if (parts.length === 1 && n.value.length > 300 && !kind(n.value)) { await reader.cancel(); return no(502); } }
    const all = new Uint8Array(size); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
    const type = kind(all); return type ? new Response(all, {headers: {...head, 'content-type': type}}) : no(502);
  } catch { return no(504); }
}
