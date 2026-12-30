/* CSTV Web BXX, « Téléphone et TV » : piloter un écran depuis un autre et emporter le film.
   Aucun serveur : liaison directe entre appareils (WebRTC), entre fenêtres (BroadcastChannel) ou simple QR code.
   Rien n'est ouvert ni enregistré tant que la personne n'a pas ouvert cet écran. */
(function () {
  'use strict';
  const BASE = 'cstv-bxx99368914-web', CANAL = 'cstv-bxx99368914', ICI = location.origin + '/bxx99368914/', DUREE = 300000;
  const ID = 'cstv-bxx99368914:', T = { ping: 2000, silence: 3, reponse: 4000, arrivee: 35000 };
  let A = null, P = null;           // l'application, puis son lecteur quand il est ouvert
  const S = { nom: '', lien: null, film: null, vu: 0, file: [], offre: null, voisins: new Map(), demande: null, jointe: null, depart: null, erreur: '', essai: false };
  const oreilles = new Set();
  const dire = () => { oreilles.forEach(f => f()); mini(); };
  const hasard = () => [...crypto.getRandomValues(new Uint8Array(9))].map(b => b.toString(36)).join('').slice(0, 14);
  const attendre = ms => new Promise(r => setTimeout(r, ms));

  // ---------- Base locale, séparée de celle de l'application ----------
  function base(mode, fn) {
    return new Promise((ok, ko) => {
      const o = indexedDB.open(BASE, 1);
      o.onupgradeneeded = () => o.result.createObjectStore('data');
      o.onerror = () => ko(o.error);
      o.onsuccess = () => {
        const t = o.result.transaction('data', mode), q = fn(t.objectStore('data'));
        t.oncomplete = () => { o.result.close(); ok(q.result); };
        t.onabort = t.onerror = () => { o.result.close(); ko(t.error); };
      };
    });
  }
  const lire = k => base('readonly', s => s.get(k)).catch(() => undefined);
  const ecrire = (k, v) => base('readwrite', s => v === undefined ? s.delete(k) : s.put(v, k)).catch(() => {});

  // ---------- Codes compacts ----------
  const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const enc = s => new TextEncoder().encode(s), dec = u => new TextDecoder().decode(u);

  function tasser(sdp, tag, nom) {
    const un = r => sdp.match(r)?.[1] ?? '', o = [1, ...tag];
    const texte = s => { const b = enc(s); o.push(b.length, ...b); };
    o.push(...un(/a=fingerprint:sha-256 ([\dA-F:]+)/i).split(':').map(x => parseInt(x, 16)));
    texte(un(/a=ice-ufrag:(\S+)/)); texte(un(/a=ice-pwd:(\S+)/));
    const c = [...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].map(([, h, p]) => {
      const port = [p >> 8, p & 255], v4 = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/), md = h.match(/^([\da-f-]{36})\.local$/i);
      return v4 ? [4, ...v4.slice(1).map(Number), ...port] : md ? [1, ...md[1].replace(/-/g, '').match(/../g).map(x => parseInt(x, 16)), ...port] : null;
    }).filter(Boolean).slice(0, 4);
    o.push(c.length, ...c.flat()); texte([...nom].slice(0, 24).join(''));
    return b64(new Uint8Array(o));
  }
  function detasser(code, setup) {
    const u = unb64(code); let i = 0;
    const prend = n => { if (i + n > u.length) throw Error('court'); return u.slice(i, i += n); }, texte = () => dec(prend(prend(1)[0]));
    if (prend(1)[0] !== 1) throw Error('version');
    const tag = [...prend(4)], hex = a => [...a].map(b => b.toString(16).padStart(2, '0'));
    const fp = hex(prend(32)).join(':').toUpperCase(), ufrag = texte(), pwd = texte(), c = [];
    if (!/^[\w+/]{4,}$/.test(ufrag) || !/^[\w+/]{22,}$/.test(pwd)) throw Error('illisible');
    for (let n = prend(1)[0]; n > 0; n--) {
      const v4 = prend(1)[0] === 4, a = prend(v4 ? 4 : 16), p = prend(2);
      c.push([v4 ? a.join('.') : hex(a).join('').replace(/(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-') + '.local', p[0] * 256 + p[1]]);
    }
    const nom = texte();
    return { tag, nom, sdp: ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
      ...c.map(([h, p], n) => `a=candidate:${n + 1} 1 udp ${2113937151 - n} ${h} ${p} typ host generation 0`),
      'a=ice-ufrag:' + ufrag, 'a=ice-pwd:' + pwd, 'a=fingerprint:sha-256 ' + fp, 'a=setup:' + setup, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n') };
  }

  // ---------- QR code (octets, correction L, versions 1 à 20) ----------
  const ECC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28], BLOCS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8];
  function qr(texte) {
    const data = enc(texte), brut = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; } return r >> 3; };
    let v = 1; while (v <= 20 && brut(v) - ECC[v] * BLOCS[v] < data.length + (v < 10 ? 2 : 3)) v++;
    if (v > 20) throw Error('trop long');
    const place = brut(v) - ECC[v] * BLOCS[v], bits = [], met = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); };
    met(4, 4); met(data.length, v < 10 ? 8 : 16); data.forEach(b => met(b, 8)); met(0, Math.min(4, place * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    for (let p = 236; bits.length < place * 8; p ^= 253) met(p, 8);
    const mots = []; for (let i = 0; i < bits.length; i += 8) mots.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) z = (z << 1) ^ ((z >>> 7) * 285) ^ ((y >>> i & 1) * x); return z; };
    const div = Array(ECC[v]).fill(0); div[ECC[v] - 1] = 1;
    for (let i = 0, r = 1; i < ECC[v]; i++, r = mul(r, 2)) for (let j = 0; j < ECC[v]; j++) { div[j] = mul(div[j], r); if (j + 1 < ECC[v]) div[j] ^= div[j + 1]; }
    const nb = BLOCS[v], total = brut(v), courts = nb - total % nb, lc = Math.floor(total / nb), blocs = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const d = mots.slice(k, k += lc - ECC[v] + (i < courts ? 0 : 1)), e = Array(ECC[v]).fill(0);
      for (const b of d) { const f = b ^ e.shift(); e.push(0); div.forEach((c, j) => { e[j] ^= mul(c, f); }); }
      if (i < courts) d.push(null); blocs.push([...d, ...e]);
    }
    const flux = []; for (let i = 0; i < blocs[0].length; i++) for (const b of blocs) if (b[i] !== null) flux.push(b[i]);
    const N = v * 4 + 17, M = Array.from({ length: N }, () => Array(N).fill(false)), fixe = Array.from({ length: N }, () => Array(N).fill(false));
    const pose = (x, y, n) => { if (x >= 0 && y >= 0 && x < N && y < N) { M[y][x] = n; fixe[y][x] = true; } };
    for (let i = 0; i < N; i++) { pose(6, i, i % 2 === 0); pose(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); pose(cx + x, cy + y, d !== 2 && d !== 4); }
    const al = []; if (v > 1) { const n = Math.floor(v / 7) + 2, pas = Math.ceil((N - 13) / (n * 2 - 2)) * 2; al.push(6); for (let p = N - 7; al.length < n; p -= pas) al.splice(1, 0, p); }
    al.forEach((x, i) => al.forEach((y, j) => { if ((i || j) && !(i === 0 && j === al.length - 1) && !(i === al.length - 1 && j === 0) || (i && j)) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) pose(x + a, y + b, Math.max(Math.abs(a), Math.abs(b)) !== 1); }));
    const format = m => {
      const d = 1 << 3 | m; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 1335; const b = (d << 10 | r) ^ 21522, t = i => (b >>> i & 1) === 1;
      for (let i = 0; i <= 5; i++) pose(8, i, t(i)); pose(8, 7, t(6)); pose(8, 8, t(7)); pose(7, 8, t(8)); for (let i = 9; i < 15; i++) pose(14 - i, 8, t(i));
      for (let i = 0; i < 8; i++) pose(N - 1 - i, 8, t(i)); for (let i = 8; i < 15; i++) pose(8, N - 15 + i, t(i)); pose(8, N - 8, true);
    };
    format(0);
    if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 7973; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const t = (b >>> i & 1) === 1, x = N - 11 + i % 3, y = Math.floor(i / 3); pose(x, y, t); pose(y, x, t); } }
    let k = 0; for (let d = N - 1; d >= 1; d -= 2) { if (d === 6) d = 5; for (let w = 0; w < N; w++) for (let j = 0; j < 2; j++) { const x = d - j, y = (d + 1 & 2) === 0 ? N - 1 - w : w; if (!fixe[y][x] && k < flux.length * 8) { M[y][x] = (flux[k >> 3] >>> 7 - (k & 7) & 1) === 1; k++; } } }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!fixe[y][x] && (x + y) % 2 === 0) M[y][x] = !M[y][x];
    let p = ''; M.forEach((l, y) => l.forEach((n, x) => { if (n) p += `M${x} ${y}h1v1h-1z`; }));
    return { N, p, M };
  }

  // ---------- Liaison ----------
  let bc = null, moi = '', epoque = 0, rythme = 0, absent = 0, seq = 0;
  const suites = new Map();
  const appareil = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android.*TV|AFT|BRAVIA/i.test(u) ? 'TV' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Téléphone' : 'Tablette') : 'Ordinateur'; };
  const monNom = () => S.nom || appareil();
  const poche = () => matchMedia('(max-width:899px) and (pointer:coarse)').matches;

  function canal() {
    if (bc || typeof BroadcastChannel === 'undefined') return;
    if (!window.name.startsWith(ID)) window.name = ID + hasard();
    moi = window.name.slice(ID.length);
    bc = new BroadcastChannel(CANAL); bc.onmessage = e => voisin(e.data);
  }
  const crier = (t, plus = {}) => bc?.postMessage({ de: moi, nom: monNom(), t, ...plus });

  function voisin(m) {
    if (!m || m.de === moi || m.a && m.a !== moi) return;
    const l = S.lien, connu = l?.type === 'fenetre' && l.id === m.de && l.jeton === m.jeton;
    if (m.t === 'ici' && vues) { S.voisins.set(m.de, { nom: String(m.nom).slice(0, 24), vu: Date.now() }); dire(); }
    else if (m.t === 'parti') { S.voisins.delete(m.de); if (S.demande?.id === m.de) S.demande = null; dire(); }
    else if (m.t === 'demande' && vues && !l) { S.demande = { id: m.de, nom: String(m.nom).slice(0, 24) }; dire(); }
    else if (m.t === 'oui' && S.essai === m.de) { S.essai = false; relier({ type: 'fenetre', role: 'telecommande', id: m.de, nom: String(m.nom).slice(0, 24), jeton: m.jeton }); }
    else if (m.t === 'non' && S.essai === m.de) { S.essai = false; S.erreur = 'L’autre fenêtre a refusé.'; dire(); }
    else if (m.t === 'lien' && connu) recevoir(m.m);
    else if (m.t === 'salut' && connu) { crier('resalut', { a: m.de, jeton: l.jeton }); retrouver(); }
    else if (m.t === 'resalut' && connu) retrouver();
    else if (m.t === 'salut' && !connu) crier('inconnu', { a: m.de, jeton: m.jeton });
    else if (m.t === 'inconnu' && connu) couper('L’autre fenêtre n’est plus associée.');
    else if (m.t === 'retour' && S.offre) accepter(m.code).then(ok => crier(ok ? 'retour-ok' : 'retour-non', { a: m.de }));
    else if (/^retour-/.test(m.t)) suites.get('retour')?.(m.t);
  }

  function relier(l) {
    jeter(); S.demande = S.jointe = null; S.erreur = '';
    S.lien = { ...l, etat: 'ok' }; S.film = null; absent = 0; epoque = Math.random();
    clearInterval(rythme); rythme = setInterval(battre, T.ping);
    if (l.type === 'fenetre') ecrire('lien:' + moi, { ...l, vu: Date.now() });
    if (l.role === 'ecran') envoyer({ t: 'file', file: S.file, chef: true });
    publier(true);
    if (/^companion$/.test(A.route()[0]) && A.route()[1]) A.remplacer('companion');
    A.toast(l.role === 'ecran' ? `« ${l.nom} » pilote maintenant cet écran.` : `Vous pilotez « ${l.nom} ».`); dire();
  }
  function envoyer(m) {
    const l = S.lien; if (!l || l.etat !== 'ok' && !/^(ping|pong)$/.test(m.t)) return false;
    try { if (l.type === 'fenetre') crier('lien', { a: l.id, jeton: l.jeton, m }); else l.dc.send(JSON.stringify(m)); return true; } catch { return false; }
  }
  function battre() {
    const l = S.lien; if (!l) return;
    if (l.etat === 'ok' && ++absent > T.silence) return perdre();
    if (l.etat === 'ok') envoyer({ t: 'ping' }); else if (l.type === 'fenetre') crier('salut', { a: l.id, jeton: l.jeton }); else envoyer({ t: 'ping' });
  }
  function perdre(fin) {
    const l = S.lien; if (!l) return;
    if (fin) l.fini = true;
    if (l.etat !== 'perdu') { l.etat = 'perdu'; epoque = Math.random(); if (S.arrivee) S.arrivee.seul = true; suites.forEach(f => f(null)); suites.clear(); A.toast(`Liaison perdue avec « ${l.nom} ».`); }
    dire();
  }
  function retrouver() {
    const l = S.lien; if (!l) return; absent = 0;
    if (l.etat === 'perdu') { l.etat = 'ok'; A.toast(`Liaison rétablie avec « ${l.nom} ».`); }
    if (l.role === 'ecran') envoyer({ t: 'file', file: S.file, chef: true });
    publier(true); dire();
  }
  /** Fin voulue ou retrait : l'autre côté perd ses droits tout de suite. */
  function couper(texte, prevenir) {
    const l = S.lien; if (!l) return;
    if (prevenir) envoyer({ t: 'fin' });
    clearInterval(rythme); S.lien = S.film = null; suites.forEach(f => f(null)); suites.clear();
    if (l.type === 'fenetre') ecrire('lien:' + moi); else setTimeout(() => l.pc?.close(), prevenir ? 300 : 0);
    if (texte) A.toast(texte); dire();
  }

  async function pair() {
    const pc = new RTCPeerConnection({ iceServers: [] }), dc = pc.createDataChannel('cstv', { negotiated: true, id: 1 });
    return { pc, dc };
  }
  const pret = pc => Promise.race([new Promise(r => { const f = () => pc.iceGatheringState === 'complete' && r(); pc.addEventListener('icegatheringstatechange', f); f(); }), attendre(2500)]);
  function brancher({ pc, dc }, l) {
    dc.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (S.lien?.dc !== dc) return; if (S.lien.etat === 'perdu') retrouver(); recevoir(m); };
    dc.onclose = () => S.lien?.dc === dc && perdre(true);
    pc.onconnectionstatechange = () => { if (/failed|closed/.test(pc.connectionState) && S.lien?.dc === dc) perdre(true); };
    const go = () => relier({ type: 'direct', pc, dc, ...l });
    if (dc.readyState === 'open') go(); else dc.onopen = go;
  }
  async function offrir() {
    if (S.offre || S.lien || typeof RTCPeerConnection === 'undefined') return;
    const o = S.offre = { fin: Date.now() + DUREE };
    try {
      Object.assign(o, await pair()); await o.pc.setLocalDescription(await o.pc.createOffer()); await pret(o.pc);
      if (S.offre !== o) return o.pc.close();
      const sdp = o.pc.localDescription.sdp; o.tag = sdp.match(/sha-256 ([\dA-F:]+)/i)[1].split(':').slice(0, 4).map(x => parseInt(x, 16));
      if (!/typ host/.test(sdp)) throw Error('reseau');
      o.url = ICI + '#/companion/l/' + tasser(sdp, o.tag, monNom());
    } catch { o.pc?.close(); o.rate = true; }
    dire();
  }
  function jeter() { const o = S.offre; S.offre = null; if (o?.pc && !o.pris) o.pc.close(); }
  function expirer() { if (S.offre && !S.offre.pris && Date.now() > S.offre.fin) { jeter(); offrir(); dire(); } }
  async function accepter(texte) {
    const code = String(texte).trim().match(/(?:companion\/r\/)?([\w-]{60,})\s*$/)?.[1], o = S.offre; S.erreur = '';
    const non = t => { S.erreur = t; dire(); return false; };
    if (!code) return non('Ce code est incomplet. Copiez-le en entier depuis l’autre appareil.');
    if (!o?.pc) return non('Le code affiché a changé. Scannez le nouveau.');
    let r; try { r = detasser(code, 'active'); } catch { return non('Ce code n’est pas lisible. Copiez-le en entier depuis l’autre appareil.'); }
    if (String(r.tag) !== String(o.tag)) return non('Cette réponse correspond à un ancien code. Scannez celui qui est affiché maintenant.');
    if (o.pris) return true;
    try { await o.pc.setRemoteDescription({ type: 'answer', sdp: r.sdp }); } catch { return non('Ce code n’est pas lisible. Scannez à nouveau le code affiché.'); }
    o.pris = true; brancher(o, { role: 'ecran', nom: r.nom || 'Téléphone' }); dire();
    setTimeout(() => { if (S.offre === o) { o.pc.close(); S.offre = null; S.erreur = SOURD; offrir(); dire(); } }, 15000);
    return true;
  }
  const SOURD = 'Les deux appareils ne se joignent pas. Vérifiez qu’ils sont sur le même Wi-Fi. Certains réseaux et navigateurs bloquent cette liaison : dans le lecteur, « Emporter avec un QR code » fonctionne quand même.';
  async function rejoindre(code) {
    const j = S.jointe = { code, etape: 'lecture' };
    try { Object.assign(j, detasser(code, 'actpass')); j.etape = 'nom'; } catch { j.etape = 'illisible'; }
    dire();
  }
  async function repondre() {
    const j = S.jointe; if (!j || j.etape !== 'nom') return; j.etape = 'prepare'; dire();
    try {
      const p = await pair(); j.pc = p.pc;
      await p.pc.setRemoteDescription({ type: 'offer', sdp: j.sdp }); await p.pc.setLocalDescription(await p.pc.createAnswer()); await pret(p.pc);
      j.retour = tasser(p.pc.localDescription.sdp, j.tag, monNom()); j.etape = 'retour'; j.fin = Date.now() + DUREE;
      brancher(p, { role: 'telecommande', nom: j.nom || 'Écran' });
      // L'adresse de la page devient la réponse : « Partager › Envoyer à vos appareils » la transmet telle quelle.
      history.replaceState(history.state, '', '#/companion/r/' + j.retour);
      p.pc.addEventListener('connectionstatechange', () => { if (p.pc.connectionState === 'failed' && S.jointe === j) { j.etape = 'sourd'; dire(); } });
    } catch { j.etape = 'illisible'; }
    dire();
  }
  /** Lien de réponse ouvert sur l'écran : il le remet à la fenêtre qui attend. */
  async function rapporter(code) {
    S.jointe = { etape: 'rapport' }; canal(); dire();
    const r = await new Promise(ok => { suites.set('retour', ok); crier('retour', { code }); setTimeout(() => ok(null), 2500); });
    suites.delete('retour'); if (S.jointe?.etape !== 'rapport') return;
    S.jointe = { etape: r === 'retour-ok' ? 'rapporte' : 'perime' }; dire();
    if (r === 'retour-ok') setTimeout(() => window.close(), 1500);
  }

  // ---------- Ce qui est lu ici ----------
  function photo() {
    const f = P?.film(); if (!f) return null;
    const t = f.tracks[f.at], direct = P.direct(), ep = t.ep, son = P.audio(), st = P.subs();
    return { k: f.g.k, id: f.item.id, ...ep ? { eid: ep.id, s: ep.s, e: ep.e } : {}, ti: direct ? f.g.main.t : f.item.t, st: direct ? P.programme() || '' : ep ? `S${ep.s} · É${ep.e} · ${ep.t}` : f.item.y || '',
      etat: P.etat(), pause: !!P.el()?.paused, direct, pos: direct ? 0 : +P.el()?.currentTime.toFixed(2) || 0, dur: direct ? 0 : P.dur(), suiv: P.aSuivant(),
      audio: son.map(x => [x.id, x.label]), subs: st.map(x => [x.id, x.label]), son: P.son() ?? 0, texte: P.texte() ?? -1, plus: P.muet() };
  }
  let dernier = '', compte = 0;
  function publier(force) {
    if (S.lien?.etat !== 'ok') return;
    const f = S.arrivee ? { ...S.arrivee.f, etat: 'wait' } : photo(), sig = JSON.stringify({ ...f, pos: 0 });
    if (!force && sig === dernier && (!f || f.pause || ++compte % 2)) return;
    dernier = sig; envoyer({ t: 'etat', film: f, ep: epoque });
  }
  setInterval(() => { if (S.lien) publier(); if (S.arrivee) surveiller(); if (vues) { expirer(); if (bc && !S.lien) { crier('ici'); const n = S.voisins.size; S.voisins.forEach((v, k) => Date.now() - v.vu > 3500 && S.voisins.delete(k)); if (n !== S.voisins.size) dire(); } } battement(); }, 500);

  async function trouver(q) {
    if (!q || !['live', 'vod', 'series'].includes(q.k) || !/^[\w:.-]{1,200}$/.test(String(q.id))) return null;
    const g = A.titre(q.k, String(q.id)); if (!g) return null;
    const item = g.all.find(e => e.id === String(q.id)) ?? g.main; if (q.k !== 'series') return { g, item, eps: [], at: 0 };
    const eps = await A.episodes(item); let at = eps?.findIndex(e => e.id === String(q.eid)) ?? -1;
    if (at < 0) at = eps?.findIndex(e => e.s === q.s && e.e === q.e) ?? -1;
    return at < 0 ? null : { g, item, eps, at };
  }
  function jouer(r, o = {}) {
    const ouvert = !!P; fermerPanneau();
    S.voulu = o.audio || o.subs ? { audio: o.audio, subs: o.subs } : null;
    A.ob(r.g, r.item, r.eps, { at: r.at, ...o.pos === undefined ? {} : { pos: o.pos } });
    if (ouvert) P?.relancer();
  }
  function appliquer() {
    const v = S.voulu; if (!v || !P) return; let reste = 40;
    const t = setInterval(() => {
      if (!P || S.voulu !== v || !--reste) return clearInterval(t);
      for (const [k, liste, ici] of [['audio', P.audio(), P.son()], ['subs', P.subs(), P.texte()]]) if (v[k] && liste.length) { const x = liste.find(e => e.label === v[k]); v[k] = ''; if (x && x.id !== ici) P.piste(k, x.id); }
      if (!v.audio && !v.subs) { S.voulu = null; clearInterval(t); }
    }, 400);
  }

  // ---------- Passage d'un appareil à l'autre ----------
  const attends = (cle, ms = T.reponse) => new Promise(ok => { suites.set(cle, ok); setTimeout(() => { if (suites.get(cle) === ok) { suites.delete(cle); ok(undefined); } }, ms); });
  const repond = (cle, v) => { const f = suites.get(cle); suites.delete(cle); f?.(v); };
  const NON = { absent: 'Ce titre n’est pas disponible sur l’autre appareil.', annule: 'Passage annulé, la lecture reprend ici.', illisible: 'L’autre appareil n’a pas pu lire ce titre, la lecture reprend ici.', lent: 'L’autre appareil met trop de temps, la lecture reprend ici.', adresse: 'L’appareil qui doit lire ne peut pas ouvrir votre fournisseur à cette adresse. Utilisez l’adresse de test en http.', occupe: 'Un passage est déjà en cours.' };
  const choix = f => ({ audio: f.son > 0 ? f.audio.find(x => x[0] === f.son)?.[1] : '', subs: f.texte >= 0 ? f.subs.find(x => x[0] === f.texte)?.[1] : '' });

  /** Celui qui lit donne le film : il ne s'arrête qu'une fois certain que l'autre a ce titre. */
  async function donner() {
    if (!P || S.lien?.etat !== 'ok' || S.depart?.actif) return; const f = photo();
    if (!f) return; if (f.etat !== 'on') return A.toast('Attendez que la lecture démarre.');
    envoyer({ t: 'voici', q: { k: f.k, id: f.id, eid: f.eid, s: f.s, e: f.e } });
    const r = await attends('voici'); if (r !== 'oui') { envoyer({ t: 'laisse' }); return A.toast(r ? NON[r] ?? NON.absent : 'L’autre appareil ne répond pas. La lecture continue ici.'); }
    const g = photo(); if (!g || g.id !== f.id) return;
    S.depart = { f: { ...g, ...choix(g) }, actif: true }; fermerPanneau(); P.fermer(); envoyer({ t: 'prends', film: S.depart.f }); dire();
  }
  /** Celui qui demande : « Continuer ici ». */
  function demander() { if (!A.lisible()) return A.toast(NON.adresse); if (S.film && envoyer({ t: 'donne', ep: S.ep })) { S.essai = 'donne'; dire(); setTimeout(() => { if (S.essai === 'donne') { S.essai = false; dire(); } }, T.reponse); } }
  async function prendre(f) {
    const r = await trouver(f); S.essai = false; if (!r) return envoyer({ t: 'rends', pourquoi: 'absent' });
    const a = S.arrivee = { f, fin: Date.now() + T.arrivee }; dire();
    if (A.verrou()) await attendre(2200);   // le compte n'accepte qu'une lecture : l'autre appareil doit avoir rendu la sienne
    if (S.arrivee !== a) return;
    jouer(r, { pos: f.direct ? undefined : Math.max(0, Number(f.pos) || 0), audio: String(f.audio || ''), subs: String(f.subs || '') });
  }
  function surveiller() {
    const a = S.arrivee; if (P) a.vu = true;
    if (P?.etat() === 'failed') refuser('illisible'); else if (Date.now() > a.fin) refuser('lent');
  }
  function refuser(pourquoi) {
    const a = S.arrivee; if (!a) return; S.arrivee = null; dernier = '';
    if (envoyer({ t: 'rends', pourquoi }) && P) P.fermer(); dire();
  }
  async function reprendre(texte) {
    const d = S.depart; if (!d) return; S.depart = null; const r = await trouver(d.f); if (texte) A.toast(texte);
    if (r) { S.pause = d.f.pause; jouer(r, { pos: d.f.direct ? undefined : d.f.pos, audio: d.f.audio, subs: d.f.subs }); } dire();
  }

  // ---------- Commandes reçues ----------
  const nombre = v => Number.isFinite(v) ? v : 0;
  const ORDRES = {
    pause: v => { if (P.el().paused !== !!v) P.pause(); }, aller: v => P.aller(nombre(v)), saut: v => P.saut(Math.max(-600, Math.min(600, nombre(v)))),
    suivant: () => P.aSuivant() && P.suivant(), zap: v => P.direct() && P.zap(v < 0 ? -1 : 1), pistes: () => P.inspecter(),
    piste: ([k, id]) => { const l = k === 'audio' ? P.audio() : P.subs(); if (l.some(x => x.id === id) || k === 'subs' && id === -1) P.piste(k === 'audio' ? 'audio' : 'subs', id); },
  };
  async function obeir(m) {
    const rep = (ok, msg) => envoyer({ t: 'recu', n: m.n, ok, msg });
    if (m.ep !== epoque) return rep(false, 'perime');            // ordre parti avant une coupure : jamais rejoué
    if (m.o === 'lire' && !A.lisible()) return rep(false, 'adresse'); if (m.o === 'lire') { const r = await trouver(m.v); if (!r) return rep(false, 'absent'); rep(true); return jouer(r); }
    if (!Object.hasOwn(ORDRES, m.o) || !P || P.etat() !== 'on') return rep(false, 'rien');
    try { ORDRES[m.o](m.v); P.montrer(); rep(true); setTimeout(() => publier(true), 60); } catch { rep(false, 'rien'); }
  }
  async function ordonner(o, v) {
    const n = ++seq; if (!envoyer({ t: 'ordre', n, o, v, ep: S.ep })) return A.toast('Liaison perdue : rien n’a été envoyé.');
    const r = await attends('n' + n, 3000);
    if (r === undefined) A.toast('L’autre appareil ne répond pas.'); else if (r && !r.ok) A.toast(r.msg === 'adresse' ? NON.adresse : r.msg === 'absent' ? 'Ce titre n’est pas disponible sur l’autre appareil.' : r.msg === 'perime' ? 'La liaison vient de changer. Réessayez.' : 'Rien n’est en lecture sur l’autre appareil.');
    return !!r?.ok;
  }
  const poli = f => f && typeof f === 'object' && typeof f.ti === 'string' && ['live', 'vod', 'series'].includes(f.k) ? { ...f, audio: Array.isArray(f.audio) ? f.audio : [], subs: Array.isArray(f.subs) ? f.subs : [], pos: nombre(f.pos), dur: nombre(f.dur) } : null;
  const propre = l => (Array.isArray(l) ? l : []).filter(x => x && typeof x.ti === 'string' && ['live', 'vod', 'series'].includes(x.k)).slice(0, 50).map(x => ({ k: x.k, id: String(x.id), ti: x.ti.slice(0, 200), ...x.eid ? { eid: String(x.eid), s: x.s, e: x.e } : {} }));
  function recevoir(m) {
    if (!m || typeof m !== 'object') return; absent = 0;
    switch (m.t) {
      case 'ping': return void envoyer({ t: 'pong' });
      case 'pong': return;
      case 'etat': S.film = poli(m.film); S.ep = m.ep; S.vu = Date.now(); if (S.depart && S.film?.etat === 'on' && S.film.id === S.depart.f.id) S.depart = null; return dire();
      case 'ordre': return void obeir(m);
      case 'recu': return repond('n' + m.n, m);
      case 'file': if (m.chef && !m.file?.length && S.file.length) return void envoyer({ t: 'file', file: S.file }); S.file = propre(m.file); garder(); return dire();
      case 'fin': return couper(`« ${S.lien.nom} » a mis fin à l’association.`);
      case 'voici': return void trouver(m.q).then(r => envoyer({ t: 'avis', v: !A.lisible() ? 'adresse' : S.arrivee ? 'occupe' : r ? 'oui' : 'absent' }));
      case 'avis': return repond('voici', m.v);
      case 'laisse': S.essai = false; return dire();
      case 'donne': return void (m.ep === epoque && donner());
      case 'prends': return void prendre(m.film);
      case 'pris': if (S.depart) { S.depart = null; A.toast(`La lecture continue sur « ${S.lien.nom} ».`); dire(); } return;
      case 'rends': return void reprendre(NON[m.pourquoi] ?? NON.annule);
    }
  }

  // ---------- File « À suivre » ----------
  let profil = null;
  const garder = () => ecrire('file:' + A.profil(), S.file.length ? S.file : undefined);
  function filer(l) { S.file = l; garder(); envoyer({ t: 'file', file: l }); dire(); }
  async function chargerFile() { if (!S.lien || profil === A.profil()) return; profil = A.profil(); if (S.lien.role === 'ecran') { S.file = propre(await lire('file:' + profil)); envoyer({ t: 'file', file: S.file }); dire(); } }

  // ---------- Affichage ----------
  let vues = 0, panneau = null, barre = null;
  const ICO = {
    tel: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>', tv: '<path d="m17 2-5 5-5-5"/><rect width="20" height="15" x="2" y="7" rx="2"/>',
    qr: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/>',
    retour: '<path d="m15 18-6-6 6-6"/>', fermer: '<path d="M18 6 6 18M6 6l12 12"/>', lire: '<path fill="currentColor" d="M6 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 6 4.5z"/>', pause: '<path fill="currentColor" d="M7 4h2a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM15 4h2a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/>',
    moins: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>', plus: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>', suivant: '<path fill="currentColor" d="m5 4 10 8-10 8z"/><path d="M19 5v14"/>',
    haut: '<path d="m18 15-6-6-6 6"/>', bas: '<path d="m6 9 6 6 6-6"/>', file: '<path d="M11 12H3M16 6H3M16 18H3M18 9v6M21 12h-6"/>', copie: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2"/>' };
  const svg = (n, t = 20) => { const s = document.createElement('span'); s.className = 'bxx-i'; s.innerHTML = `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]}</svg>`; return s.firstChild; };
  function n(tag, a = {}, ...enfants) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(a)) if (v === false || v == null) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v);
    e.append(...enfants.flat(9).filter(x => x != null && x !== false)); return e;
  }
  const bouton = (cle, classe, clic, ...k) => n('button', { class: classe, 'data-f': cle, type: 'button', onclick: clic }, ...k);
  const heure = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const ouEn = () => { const f = S.film; if (!f) return 0; const p = f.pos + (f.pause || f.etat !== 'on' || S.lien?.etat !== 'ok' ? 0 : (Date.now() - S.vu) / 1000); return f.dur ? Math.min(p, f.dur) : p; };
  const affiche = f => { const g = A.titre(f.k, f.id), i = g && A.image(g); return n('span', { class: 'bxx-img ' + f.k }, i ? n('img', { src: i, alt: '', onerror() { this.remove(); } }) : null, svg('tv', 22)); };
  const code = new Map();
  const image = (url, nom) => { if (!code.has(url)) { code.clear(); code.set(url, qr(url)); } const q = code.get(url), d = n('div', { class: 'bxx-qr', role: 'img', 'aria-label': nom, 'data-url': url }); d.innerHTML = `<svg viewBox="-4 -4 ${q.N + 8} ${q.N + 8}" shape-rendering="crispEdges"><path d="${q.p}"/></svg>`; return d; };
  const p = (...t) => n('p', { class: 'bxx-p' }, ...t);

  async function copier(t) {
    try { await navigator.clipboard.writeText(t); } catch {
      const z = n('textarea', { readonly: true, class: 'bxx-hors', value: t }); (panneau ?? document.body).append(z); z.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} z.remove(); if (!ok) return A.toast('Copie refusée : sélectionnez le code à la main.');
    }
    A.toast('Code copié.');
  }
  const nomme = () => n('label', { class: 'field' }, 'Nom de cet appareil', n('input', { 'data-f': 'nom', maxlength: 24, value: monNom(), onchange: e => { S.nom = e.target.value.trim(); ecrire('nom', S.nom || undefined); if (S.offre && !S.offre.pris) { jeter(); offrir(); } } }));
  const erreur = () => S.erreur && n('p', { class: 'bxx-err', role: 'alert' }, S.erreur);

  function associer(v) {
    const o = S.offre, ecran = v.ecran ??= !poche() || v.panneau, vs = [...S.voisins], d = S.demande;
    if (ecran) offrir();
    const bloc = [];
    if (d) bloc.push(n('section', { class: 'card stack bxx-dem', role: 'alert' }, n('h2', {}, `« ${d.nom} » veut piloter cet écran`), p('L’autre fenêtre pourra choisir un titre, mettre en pause et emporter la lecture.'),
      n('div', { class: 'bxx-duo' }, bouton('refuse', 'btn', () => { crier('non', { a: d.id }); S.demande = null; dire(); }, 'Refuser'), bouton('autorise', 'btn main', () => { const jeton = hasard(); crier('oui', { a: d.id, jeton }); relier({ type: 'fenetre', role: 'ecran', id: d.id, nom: d.nom, jeton }); }, 'Autoriser'))));
    if (!ecran) bloc.push(n('section', { class: 'card stack' }, n('h2', {}, 'Piloter un écran avec ce téléphone'), p('Sur l’ordinateur ou la TV, ouvrez cette même page, puis ', n('b', {}, 'Mon espace › Téléphone et TV'), '. Scannez le code affiché avec l’appareil photo de ce téléphone.'),
      bouton('ecran', 'btn', () => { v.ecran = true; dire(); }, svg('qr'), 'Afficher un code sur cet appareil')));
    else if (typeof RTCPeerConnection === 'undefined' || o?.rate) bloc.push(n('section', { class: 'card stack' }, n('h2', {}, 'Liaison impossible ici'), p('Ce navigateur ne permet pas la liaison directe. Pendant un film, « Emporter avec un QR code » reste disponible.')));
    else bloc.push(n('section', { class: 'card bxx-ass' }, o?.url ? image(o.url, 'QR code à scanner avec le téléphone') : n('div', { class: 'bxx-qr vide' }),
      n('div', { class: 'stack' }, n('h2', {}, '1. Scannez ce code'), p('Avec l’appareil photo du téléphone, sur le même Wi-Fi. Le code change dans ', n('b', { class: 'bxx-reste' }), '.'),
        n('h2', {}, '2. Rapportez la réponse'), p('Le téléphone donne un lien à ouvrir ici, ou un code à coller :'),
        n('form', { class: 'bxx-code', onsubmit: e => { e.preventDefault(); accepter(e.target.elements[0].value); } }, n('input', { 'data-f': 'code', class: 'bxx-champ', 'aria-label': 'Code de réponse', placeholder: 'Code de réponse', autocomplete: 'off', spellcheck: 'false', onpaste: e => { const t = e.clipboardData?.getData('text') ?? ''; if (t.length > 60) { e.preventDefault(); e.target.value = t; accepter(t); } } }), n('button', { class: 'btn main', 'data-f': 'valider' }, o?.pris ? 'Liaison…' : 'Associer')), erreur())));
    bloc.push(n('section', { class: 'card stack' }, n('h2', {}, 'Dans ce navigateur'), vs.length ? vs.map(([id, x]) => bouton('v' + id, 'set', () => { S.essai = id; S.erreur = ''; crier('demande', { a: id }); dire(); }, svg('tv'), n('span', { class: 'grow' }, n('b', {}, `Piloter l’autre fenêtre (${x.nom})`), n('small', {}, S.essai === id ? 'Acceptez la demande dans l’autre fenêtre.' : 'Elle est ouverte sur cette page.')))) : p('Un second écran branché à cet ordinateur ? Ouvrez-y une autre fenêtre de CSTV sur cette page : elle apparaîtra ici.'), !ecran && erreur()));
    bloc.push(n('section', { class: 'card stack' }, nomme()));
    return bloc;
  }
  function jointure() {
    const j = S.jointe, carte = (t, ...k) => n('section', { class: 'card stack' }, n('h2', {}, t), ...k), sortir = bouton('sortir', 'btn', () => { j.pc?.close(); S.jointe = null; A.remplacer('companion'); dire(); }, 'Annuler');
    if (j.etape === 'nom' || j.etape === 'prepare') return [carte(`Piloter « ${j.nom} » ?`, p('Ce téléphone pourra choisir un titre, mettre en pause et emporter la lecture. Rien n’est envoyé à votre compte CSTV.'), nomme(), n('div', { class: 'bxx-duo' }, sortir, bouton('continuer', 'btn main', repondre, j.etape === 'nom' ? 'Continuer' : 'Préparation…')))];
    if (j.etape === 'retour') return [carte(`Rapportez la réponse sur « ${j.nom} »`, p(n('b', {}, 'Avec Chrome des deux côtés : '), 'menu ⋮, Partager, puis « Envoyer à vos appareils ». Ouvrez la notification sur l’écran.'), navigator.share && bouton('part', 'btn main', () => navigator.share({ title: 'Associer CSTV', url: location.href }).catch(() => {}), 'Partager le lien de réponse'),
      p(n('b', {}, 'Ou : '), 'copiez ce code, envoyez-le-vous, puis collez-le sur l’écran.'), n('output', { class: 'bxx-long', 'data-code': '' }, j.retour), bouton('copier', navigator.share ? 'btn' : 'btn main', () => copier(j.retour), svg('copie'), 'Copier le code'), n('p', { class: 'bxx-p', role: 'status' }, 'En attente de l’écran… Gardez cette page ouverte.'), sortir)];
    const T2 = { rapport: ['Remise de la réponse…', ''], rapporte: ['Réponse remise', 'L’association continue dans l’autre fenêtre. Vous pouvez fermer cet onglet.'], perime: ['Aucun écran n’attend cette réponse', 'Ouvrez ce lien sur l’appareil qui affiche le QR code, dans le même navigateur. Si le code a changé, scannez-le à nouveau.'], illisible: ['Ce code n’est plus lisible', 'Affichez un nouveau code sur l’écran, puis scannez-le.'], sourd: ['Liaison impossible', SOURD], lecture: ['Lecture du code…', ''] }[j.etape];
    return [carte(T2[0], T2[1] && p(T2[1]), /rapport$|lecture/.test(j.etape) ? null : bouton('sortir', 'btn main', () => { S.jointe = null; A.remplacer('companion'); dire(); }, 'Téléphone et TV'))];
  }

  function telecommande(v) {
    const l = S.lien, f = S.film, ok = l.etat === 'ok', bloc = [];
    bloc.push(n('div', { class: 'row bxx-qui' }, svg(l.role === 'ecran' ? 'tel' : 'tv', 26), n('span', { class: 'grow' }, n('b', { class: 'one' }, l.nom), n('small', { class: ok ? 'ok' : 'ko', role: 'status' }, ok ? (l.role === 'ecran' ? 'Pilote cet écran' : 'Associé') : l.fini ? 'Liaison terminée' : 'Liaison perdue, nouvel essai…')), bouton('retirer', 'btn warn', () => couper('Association terminée.', true), l.role === 'ecran' ? 'Retirer' : 'Quitter')));
    if (!ok) bloc.push(n('section', { class: 'card stack' }, p('La lecture en cours n’est pas touchée. Aucune commande n’est gardée pour plus tard.'), l.fini && bouton('refaire', 'btn main', () => couper('', false), 'Associer à nouveau')));
    if (S.depart && !(S.depart.actif && ok)) bloc.push(n('section', { class: 'card stack' }, p(`« ${S.depart.f.ti} » a été envoyé à « ${l.nom} » juste avant la coupure.`), bouton('ici', 'btn', () => reprendre(), 'Reprendre sur cet appareil')));
    if (f) {
      const pret = ok && f.etat === 'on', b = (cle, nom, ico, clic, t = 26, c = '') => n('button', { class: 'bxx-rond ' + c, 'data-f': cle, type: 'button', 'aria-label': nom, disabled: !pret, onclick: clic }, svg(ico, t), /moins|plus/.test(ico) && n('i', {}, '10'));
      bloc.push(n('section', { class: 'card stack bxx-en' }, n('div', { class: 'row' }, affiche(f), n('span', { class: 'grow' }, n('small', {}, `Sur « ${l.nom} »`), n('b', { class: 'clip' }, f.ti), n('small', { class: 'one' }, f.etat === 'wait' ? 'Chargement…' : f.etat === 'failed' ? 'Lecture impossible' : f.st))),
        !f.direct && n('div', { class: 'bxx-temps' }, n('input', { type: 'range', class: 'bxx-pos', 'data-f': 'pos', 'aria-label': 'Position', min: 0, max: Math.max(1, Math.floor(f.dur)), step: 1, value: Math.floor(ouEn()), disabled: !pret || !f.dur, oninput: e => { v.tire = true; v.el.querySelector('.bxx-t').textContent = heure(e.target.value); }, onchange: e => { v.tire = false; ordonner('aller', +e.target.value); } }), n('div', { class: 'row' }, n('span', { class: 'bxx-t grow' }), n('span', { class: 'bxx-d' }))),
        n('div', { class: 'bxx-cmd' }, f.direct ? b('zapm', 'Chaîne précédente', 'haut', () => ordonner('zap', -1)) : b('moins', 'Reculer de 10 secondes', 'moins', () => ordonner('saut', -10)), b('pp', f.pause ? 'Lire' : 'Pause', f.pause ? 'lire' : 'pause', () => ordonner('pause', !f.pause), 30, 'main'), f.direct ? b('zapp', 'Chaîne suivante', 'bas', () => ordonner('zap', 1)) : b('plus', 'Avancer de 10 secondes', 'plus', () => ordonner('saut', 10)), f.suiv && b('suiv', 'Épisode suivant', 'suivant', () => ordonner('suivant'))),
        n('button', { class: 'btn main wide', 'data-f': 'continuer', type: 'button', disabled: !pret || S.essai === 'donne', onclick: demander }, svg(l.role === 'ecran' ? 'tv' : 'tel'), l.role === 'ecran' ? 'Reprendre sur cet écran' : 'Continuer sur cet appareil'),
        ok && (f.audio.length > 1 || f.subs.length ? [['audio', 'Audio', f.audio, f.son], ['subs', 'Sous-titres', [[-1, 'Désactivés'], ...f.subs], f.texte]].filter(x => x[2].length > 1).map(([k, t, li, ici]) => n('label', { class: 'field' }, t, n('select', { 'data-f': k, onchange: e => ordonner('piste', [k, +e.target.value]) }, li.map(([id, x]) => n('option', { value: id, selected: id === ici }, x))))) : f.plus && bouton('pistes', 'btn', () => ordonner('pistes'), 'Chercher les pistes audio et sous-titres'))));
    } else if (ok && !S.arrivee) bloc.push(n('section', { class: 'card stack' }, n('h2', {}, 'Rien en lecture sur « ' + l.nom + ' »'), p(l.role === 'ecran' ? 'Lancez un titre ici : il pourra continuer sur l’autre appareil depuis le lecteur.' : 'Ouvrez une fiche dans CSTV, puis « Lire sur ' + l.nom + ' ».'), n('a', { class: 'btn main', href: A.url('search') }, 'Chercher un titre')));
    if (S.file.length) bloc.push(n('section', { class: 'card stack' }, n('h2', {}, 'À suivre'), S.file.map((x, i) => {
      const bouge = d => { const q = [...S.file]; q.splice(i + d, 0, q.splice(i, 1)[0]); filer(q); }, petit = (c, nom, ico, clic, non) => n('button', { class: 'icon', type: 'button', 'data-f': c + x.k + x.id, 'aria-label': `${nom} « ${x.ti} »`, disabled: non || !ok, onclick: clic }, svg(ico));
      return n('div', { class: 'row bxx-file' }, affiche(x), n('b', { class: 'grow clip' }, x.ti + (x.s ? ` · S${x.s} É${x.e}` : '')), petit('h', 'Monter', 'haut', () => bouge(-1), !i), petit('b', 'Descendre', 'bas', () => bouge(1), i === S.file.length - 1), petit('r', 'Retirer', 'fermer', () => filer(S.file.filter(y => y !== x))));
    })));
    return bloc;
  }

  // Film reçu par QR code : aucune liaison, la même page suffit.
  const paquet = f => ICI + '#/companion/f/' + b64(enc(JSON.stringify([1, f.k, f.id, f.eid ?? 0, f.s ?? 0, f.e ?? 0, Math.round(f.pos * 10) / 10, f.pause ? 1 : 0, choix(f).audio ?? '', choix(f).subs ?? '', [...f.ti].slice(0, 60).join('')])));
  function recu(v, c) {
    let f = null; try { const a = JSON.parse(dec(unb64(c))); if (a[0] === 1) f = { k: a[1], id: String(a[2]), eid: a[3] ? String(a[3]) : undefined, s: a[4], e: a[5], pos: nombre(a[6]), pause: !!a[7], audio: String(a[8]), subs: String(a[9]), ti: String(a[10]).slice(0, 80) }; } catch {}
    const g = f && A.titre(f.k, f.id), oui = async () => { const r = await trouver(f); if (!r) { v.absent = true; return dire(); } A.remplacer('home'); S.pause = false; jouer(r, { pos: f.k === 'live' ? undefined : f.pos, audio: f.audio, subs: f.subs }); };
    if (!g || v.absent) return [n('section', { class: 'card stack' }, n('h2', {}, f ? 'Ce titre n’est pas disponible ici' : 'Ce code n’est plus lisible'), p(f ? 'Ouvrez ce lien sur un appareil qui a le même catalogue et un profil qui y a accès.' : 'Affichez un nouveau code depuis le lecteur.'), n('a', { class: 'btn main', href: A.url('home') }, 'Accueil'))];
    return [n('section', { class: 'card stack' }, n('div', { class: 'row' }, affiche(f), n('span', { class: 'grow' }, n('small', {}, 'Reçu d’un autre appareil'), n('b', { class: 'clip' }, g.main.t), f.s ? n('small', {}, `S${f.s} · É${f.e}`) : null)), bouton('reprendre', 'btn main wide', oui, svg('lire', 18), f.k === 'live' ? 'Regarder ici' : `Reprendre à ${heure(f.pos)}`), p('Fermez ensuite le lecteur de l’autre appareil.'))];
  }

  function vue(v) {
    const [r, a, b] = A.route(), bloc = v.panneau ? [] : [n('div', { class: 'bartitle' }, n('button', { class: 'icon', 'aria-label': 'Retour', 'data-f': 'retour', type: 'button', onclick: () => A.retour() }, svg('retour', 24)), n('h1', {}, 'Téléphone et TV'))];
    if (v.panneau) return passage(v);
    if (r === 'companion' && a === 'f') return bloc.concat(recu(v, b));
    if (S.lien) return bloc.concat(telecommande(v));
    if (r === 'companion' && a && v.lu !== a + b) { v.lu = a + b; if (a === 'l') rejoindre(b); else if (a === 'r' && S.jointe?.retour !== b) rapporter(b); }
    return bloc.concat(S.jointe ? jointure() : associer(v));
  }
  const signe = v => JSON.stringify([A.route(), S.lien && [S.lien.nom, S.lien.etat, S.lien.fini, S.lien.role], S.film && { ...S.film, pos: 0 }, S.file, S.offre && [S.offre.url, S.offre.rate, S.offre.pris], [...S.voisins].map(x => [x[0], x[1].nom]), S.demande, S.jointe && [S.jointe.etape, S.jointe.retour], S.erreur, S.essai, S.depart, !!S.arrivee, v.ecran, v.mode, v.absent, A.version()]);
  function peindre(v) {
    let s = signe(v);
    if (s !== v.sig && !v.tire) {
      const act = v.el.contains(document.activeElement) ? document.activeElement : null, f = act?.dataset.f, val = act?.matches('input:not([type=range])') ? [act.value, act.selectionStart] : null, haut = v.el.scrollTop;
      const c = v.el.querySelector('[data-f=code]')?.value; v.el.replaceChildren(...vue(v).flat(9).filter(Boolean)); v.sig = signe(v); v.el.scrollTop = haut;
      const champ = v.el.querySelector('[data-f=code]'); if (champ && c && S.erreur) champ.value = c;
      const x = f && v.el.querySelector(`[data-f="${CSS.escape(f)}"]`); if (x) { x.focus({ preventScroll: true }); if (val) { x.value = val[0]; try { x.setSelectionRange(val[1], val[1]); } catch {} } }
    }
    const t = v.el.querySelector('.bxx-t'); if (t && !v.tire && S.film) { const o = ouEn(); t.textContent = heure(o); v.el.querySelector('.bxx-d').textContent = S.film.dur ? '−' + heure(S.film.dur - o) : ''; v.el.querySelector('.bxx-pos').value = Math.floor(o); }
    const q = v.el.querySelector('.bxx-reste'); if (q && S.offre) q.textContent = heure((S.offre.fin - Date.now()) / 1000);
  }
  function battement() { if (vues) oreilles.forEach(f => f()); if (barre) mini(); }

  function ouvrir(v) {
    vues++; canal(); crier('ici'); const f = () => peindre(v); v.fermer = () => { oreilles.delete(f); vues--; if (!vues) { if (!S.lien) { crier('parti'); } S.voisins.clear(); S.demande = null; S.erreur = ''; if (!S.offre?.pris) jeter(); if (S.jointe && !S.jointe.pc) S.jointe = null; } };
    if (!S.nomLu) { S.nomLu = true; lire('nom').then(x => { if (x) { S.nom = x; if (S.offre && !S.offre.pris) jeter(); dire(); } }); }
    oreilles.add(f); f(); return v;
  }

  // ---------- Dans le lecteur ----------
  function fermerPanneau() { panneau?.close(); }
  function ouvrirPanneau() {
    if (panneau || !P) return; const racine = P.el().closest('.player'), corps = n('div', { class: 'bxx-corps' }), d = panneau = n('dialog', { class: 'bxx-pan', 'aria-label': 'Téléphone et TV', onclick: e => e.target === d && d.close() }, corps), v = { el: corps, panneau: true, mode: 'choix' };
    d.addEventListener('close', () => { v.fermer(); d.remove(); panneau = null; if (v.arret && P?.el().paused) P.pause(); });
    racine.append(d); d.showModal(); ouvrir(v);
  }
  function passage(v) {
    const f = P && photo(), l = S.lien, tete = t => n('header', { class: 'row' }, v.mode !== 'choix' && !l ? n('button', { class: 'icon', type: 'button', 'aria-label': 'Retour', 'data-f': 'arriere', onclick: () => { v.mode = 'choix'; if (v.arret) { v.arret = false; if (P.el().paused) P.pause(); } dire(); } }, svg('retour', 24)) : null, n('h2', { class: 'grow' }, t), n('button', { class: 'icon', type: 'button', 'aria-label': 'Fermer', 'data-f': 'ferme', onclick: fermerPanneau }, svg('fermer', 24)));
    const ligne = (c, ico, t, s, clic, non) => n('button', { class: 'set', 'data-f': c, type: 'button', disabled: non, onclick: clic }, svg(ico), n('span', { class: 'grow' }, n('b', {}, t), n('small', {}, s)));
    if (!f) return [tete('Téléphone et TV')];
    if (v.mode === 'qr') return [tete('Emporter le film'), image(v.lien, 'QR code qui reprend le film sur le téléphone'), p(f.direct ? 'Scannez ce code avec le téléphone pour retrouver cette chaîne.' : `En pause à ${heure(f.pos)}. Scannez ce code avec le téléphone : la lecture y reprend au même instant.`), n('div', { class: 'bxx-duo' }, bouton('annule', 'btn', () => fermerPanneau(), 'Annuler'), bouton('fini', 'btn main', () => { v.arret = false; fermerPanneau(); P.fermer(); }, 'C’est repris, fermer ici'))];
    if (l) return [tete(l.nom), l.etat === 'ok' ? ligne('donner', l.role === 'ecran' ? 'tel' : 'tv', `Continuer sur « ${l.nom} »`, f.direct ? 'La chaîne s’arrête ici et démarre là-bas.' : 'La lecture s’arrête ici et reprend là-bas au même instant.', donner) : p('Liaison perdue. La lecture continue ici.'), S.file.length ? p(`À suivre : ${S.file[0].ti}`) : null, l.etat !== 'ok' && qrLigne(v, ligne), ligne('retirer', 'fermer', l.role === 'ecran' ? `Retirer « ${l.nom} »` : 'Terminer l’association', 'Il ne pourra plus rien commander.', () => couper('Association terminée.', true))];
    if (v.mode === 'lien') return [tete('Associer un téléphone'), ...associer(v)];
    return [tete('Téléphone et TV'), qrLigne(v, ligne), ligne('assoc', 'tel', 'Associer un téléphone', 'Il devient la télécommande de cet écran.', () => { v.mode = 'lien'; dire(); })];
  }
  const qrLigne = (v, ligne) => ligne('qr', 'qr', 'Emporter avec un QR code', 'Aucune association : le téléphone reprend au même instant.', () => { const f = photo(); if (f.etat !== 'on') return A.toast('Attendez que la lecture démarre.'); v.arret = !f.pause; if (!f.pause && !f.direct) P.pause(); else v.arret = false; v.lien = paquet({ ...photo(), pause: false }); v.mode = 'qr'; oreilles.forEach(g => g()); });

  // ---------- Barre au-dessus du menu ----------
  function mini() {
    const f = S.film, on = !!(A && S.lien && f && !P && !S.arrivee && !/^(companion|lend|got)$/.test(A.route()[0]));
    document.body?.classList.toggle('bxx-mini', on);
    if (!on) { barre?.remove(); barre = null; return; }
    const s = JSON.stringify([f.ti, f.pause, f.etat, S.lien.etat, S.lien.nom, f.id]);
    if (!barre) document.body.append(barre = n('section', { class: 'bxx-barre', 'aria-label': 'Lecture sur l’autre appareil' }));
    if (barre.dataset.s !== s) { const foc = document.activeElement?.dataset?.f; barre.dataset.s = s; const non = S.lien.etat !== 'ok' || f.etat !== 'on';
      barre.replaceChildren(n('a', { class: 'row grow', href: A.url('companion'), 'data-f': 'm-ouvre' }, affiche(f), n('span', { class: 'grow' }, n('b', { class: 'one' }, f.ti), n('small', { class: 'one' }, S.lien.etat === 'ok' ? `Sur « ${S.lien.nom} »` : 'Liaison perdue'))), n('button', { class: 'icon', type: 'button', 'data-f': 'm-pp', 'aria-label': f.pause ? 'Lire sur l’autre appareil' : 'Pause sur l’autre appareil', disabled: non, onclick: () => ordonner('pause', !S.film.pause) }, svg(f.pause ? 'lire' : 'pause', 22)));
      if (/^m-/.test(foc ?? '')) barre.querySelector(`[data-f=${foc}]`)?.focus(); }
  }

  // ---------- Points d'appel des greffes ----------
  window.BXX = {
    connecter(app) { A = app; },
    /** Au démarrage : retrouve seulement une association déjà faite dans cette fenêtre. */
    async charger() {
      if (!window.name.startsWith(ID)) return; const l = await lire('lien:' + window.name.slice(ID.length));
      if (!l || Date.now() - l.vu > 864e5) return; canal(); S.nom = await lire('nom') ?? ''; S.nomLu = true; S.lien = { ...l, etat: 'perdu' }; epoque = Math.random(); await chargerFile(); rythme = setInterval(battre, T.ping); battre();
    },
    async effacer() { if (S.lien) couper('', true); S.file = []; S.nom = ''; await new Promise(r => { const q = indexedDB.deleteDatabase(BASE); q.onsuccess = q.onerror = q.onblocked = r; }); },
    monter(el) { BXX.demonter(); BXX.page = ouvrir({ el }); }, demonter() { BXX.page?.fermer(); BXX.page = null; },
    bouge() { if (!A) return; chargerFile(); dire(); },
    lecteur(p) { P = p; if (!p) { fermerPanneau(); if (S.arrivee) refuser('annule'); } setTimeout(() => { publier(true); dire(); }); },
    pret() {
      const a = S.arrivee, pause = a ? a.f.pause : S.pause; S.arrivee = null; S.pause = false;
      if (pause) P.el().pause(); appliquer();
      if (a) { envoyer({ t: 'pris' }); A.toast(a.f.direct ? 'La chaîne continue ici.' : `Reprise à ${heure(a.f.pos)}.`); } setTimeout(() => { publier(true); dire(); }, 50);
    },
    fini() { const x = S.lien && S.file[0]; if (!x) return; filer(S.file.slice(1)); trouver(x).then(r => r ? jouer(r) : A.toast(`« ${x.ti} » n’est pas disponible ici.`)); },
    pistes: () => ({ ...S.voulu?.audio ? { audio: S.voulu.audio } : {}, ...S.voulu?.subs ? { subs: S.voulu.subs } : {} }), convertir: () => !!S.voulu,
    lie: () => !!S.lien || !!S.jointe || !!S.offre?.pris || /^#\/companion/.test(location.hash),
    lien: () => S.lien && { nom: S.lien.nom, ok: S.lien.etat === 'ok', role: S.lien.role }, panneau: ouvrirPanneau,
    lireLa(g, item, ep) { ordonner('lire', { k: g.k, id: item.id, ...ep ? { eid: ep.id, s: ep.s, e: ep.e } : {} }).then(ok => ok && A.toast(`« ${item.t} » démarre sur « ${S.lien?.nom} ».`)); },
    suivre(g, item, ep) { if (S.lien?.etat !== 'ok') return; if (S.file.some(x => x.k === g.k && x.id === item.id && x.eid === ep?.id)) return A.toast('Déjà dans « À suivre ».'); filer([...S.file, { k: g.k, id: item.id, ti: item.t, ...ep ? { eid: ep.id, s: ep.s, e: ep.e } : {} }].slice(-50)); A.toast('Ajouté à « À suivre ».'); },
    ecouter: f => oreilles.add(f), ICO, essai: { S, T, photo },
  };
})();
