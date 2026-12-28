// Relais du catalogue seul : listes, fiches et programmes en JSON. Jamais de vidéo, rien n'est gardé ni journalisé.
// Les identifiants arrivent dans le corps de la requête, pas dans l'adresse, pour ne pas finir dans un journal d'accès.
const LISTS = ['', 'get_live_categories', 'get_live_streams', 'get_vod_categories', 'get_vod_streams', 'get_series_categories', 'get_series'];
const DETAILS = {get_series_info: 'series_id', get_vod_info: 'vod_id', get_short_epg: 'stream_id', get_simple_data_table: 'stream_id'};
const MAX = 80e6;

const answer = (status, error, extra = {}) => new Response(JSON.stringify({error, ...extra}), {status, headers: HEADERS});
const HEADERS = {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer'};

/** Seulement des serveurs publics : ni réseau interne, ni adresse IP réservée. */
export function publicUrl(text) {
  let u; try { u = new URL(text); } catch { return null; }
  const h = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || h.startsWith('[') || !h.includes('.') || /(^|\.)(localhost|local|internal|lan|home|arpa|test)$/.test(h)) return null;
  const ip = h.match(/^(\d+)\.(\d+)\.\d+\.\d+$/), a = +ip?.[1], b = +ip?.[2];
  if (ip && (a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || b === 0)) || (a === 100 && b >= 64 && b < 128) || (a === 198 && (b === 18 || b === 19)))) return null;
  return u;
}

export default async function relais(request) {
  if (request.method !== 'POST') return answer(405, 'methode');
  // Un autre site ne peut pas se servir de ce relais depuis un navigateur.
  if (request.headers.get('origin') !== new URL(request.url).origin) return answer(403, 'origine');
  let q; try { const t = await request.text(); if (t.length > 4000) throw 0; q = JSON.parse(t); } catch { return answer(400, 'demande'); }
  const {url, user, pass, action = '', id} = q ?? {}, base = typeof url === 'string' ? publicUrl(url) : null;
  if (!base || typeof user !== 'string' || typeof pass !== 'string' || !user || !pass) return answer(400, 'demande');
  const params = new URLSearchParams({username: user, password: pass});
  if (Object.hasOwn(DETAILS, action)) {
    if (!/^\d{1,12}$/.test(String(id))) return answer(400, 'demande');
    params.set('action', action); params.set(DETAILS[action], String(id));
    if (action === 'get_short_epg') params.set('limit', '6');
  } else if (!LISTS.includes(action)) return answer(400, 'demande');
  else if (action) params.set('action', action);

  let target = new URL(base.origin + base.pathname.replace(/\/+$/, '') + '/player_api.php?' + params), r;
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 35000);
  try {
    for (let hop = 0; ; hop++) {
      r = await fetch(target, {redirect: 'manual', signal: stop.signal, headers: {accept: 'application/json', 'user-agent': 'Mozilla/5.0'}});
      const to = r.status >= 300 && r.status < 400 && r.headers.get('location');
      if (!to) break;
      await r.body?.cancel();
      target = publicUrl(new URL(to, target).href);
      if (!target || hop === 2) return answer(502, 'fournisseur', {status: r.status});
    }
  } catch { return answer(504, 'injoignable'); } finally { clearTimeout(timer); }
  if (!r.ok || !r.body) { await r.body?.cancel(); return answer(502, 'fournisseur', {status: r.status}); }

  // Seul du JSON ressort : une page d'erreur ou une vidéo est coupée dès le premier octet utile.
  const reader = r.body.getReader(); let first, size = 0;
  try { do { first = await reader.read(); } while (!first.done && !first.value.length); } catch { return answer(502, 'fournisseur', {status: r.status}); }
  const start = first.done ? '' : new TextDecoder().decode(first.value.subarray(0, 64)).replace(/^\ufeff/, '').trimStart()[0];
  if (start !== '[' && start !== '{') { await reader.cancel(); return answer(502, 'illisible', {status: r.status}); }
  return new Response(new ReadableStream({
    async pull(c) {
      const n = first ?? await reader.read(); first = null;
      if (n.done) return c.close();
      if ((size += n.value.length) > MAX) { await reader.cancel(); return c.error(Error('trop gros')); }
      c.enqueue(n.value);
    },
    cancel: () => reader.cancel(),
  }), {headers: HEADERS});
}
export const config = {path: '/relais', rateLimit: {windowLimit: 300, windowSize: 60, aggregateBy: ['ip', 'domain']}};
