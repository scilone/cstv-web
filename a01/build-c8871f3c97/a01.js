/* CSTV Web A01, « Mes chaînes » : règles pures (aucun DOM, aucun stockage, aucune requête). */
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.A01Grille = fabrique();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const DE_FRONT = 4; // séries menées en même temps

  /** « 01:42:00 », « 102 min », « 1h42 », 6120 → secondes ; 0 si inconnue. */
  function secondes(v) {
    const s = String(v == null ? '' : v).trim();
    let m = /^(\d+):(\d+)(?::(\d+))?/.exec(s);
    if (m) return m[3] === undefined ? (+m[1] * 60 + +m[2]) * (+m[1] > 5 ? 1 : 60) : +m[1] * 3600 + +m[2] * 60 + +m[3];
    m = /^(\d+)\s*h(?:eures?)?\s*(\d+)?/i.exec(s);
    if (m) return +m[1] * 3600 + (+m[2] || 0) * 60;
    m = /^(\d+(?:\.\d+)?)/.exec(s);
    return m ? Math.round(+m[1] > 600 ? +m[1] : +m[1] * 60) : 0;
  }

  function hache(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return (h ^ (h >>> 15)) >>> 0;
  }

  /** Ordre reproductible. `an` : du plus ancien au plus récent, sans année à la fin. */
  const memo = new WeakMap();
  function ranger(liste, ordre, graine, tour) {
    const cle = [ordre, graine, tour].join();
    let m = memo.get(liste);
    if (!m) memo.set(liste, (m = new Map()));
    if (!m.has(cle)) {
      const c = liste.map((x) => [ordre === 'annees' ? x.an || 9999 : 0, hache(graine + '|' + (ordre === 'annees' ? 0 : tour) + '|' + x.k), x]);
      c.sort((a, b) => a[0] - b[0] || a[1] - b[1] || (a[2].k < b[2].k ? -1 : 1));
      if (m.size > 6) m.clear();
      m.set(cle, c.map((x) => x[2]));
    }
    return m.get(cle);
  }

  const debut = () => ({ n: 0, f: 0, q: 0, dernier: '', actives: [], ep: {}, serie: 0, reste: 0 });

  /** Prochain programme : { k, e? }, ou null. `io.episodes(k)` renvoie les épisodes autorisés, dans l'ordre. */
  async function suivant(offre, regle, etat, io) {
    const film = () => {
      const n = offre.films.length;
      if (!n) return null;
      let x = ranger(offre.films, regle.ordre, regle.graine, Math.floor(etat.f / n))[etat.f++ % n];
      if (n > 1 && x.k === etat.dernier) x = ranger(offre.films, regle.ordre, regle.graine, Math.floor(etat.f / n))[etat.f++ % n];
      etat.dernier = x.k;
      return { k: x.k };
    };
    const episode = async () => {
      const n = offre.series.length, max = Math.min(regle.ordre === 'annees' ? 1 : DE_FRONT, n), connues = new Set(offre.series.map((x) => x.k));
      etat.actives = etat.actives.filter((k) => connues.has(k));
      const entrer = (sauf) => {
        for (let i = 0; i < n && etat.actives.length < max; i++) {
          const x = ranger(offre.series, regle.ordre, regle.graine, Math.floor(etat.q / n))[etat.q++ % n];
          if (!etat.actives.includes(x.k) && (x.k !== sauf || n === 1)) etat.actives.push(x.k);
        }
      };
      for (let essai = 0; essai < Math.min(20, n + DE_FRONT); essai++) {
        entrer();
        if (!etat.actives.length) return null;
        const pos = etat.serie % etat.actives.length, k = etat.actives[pos], l = await io.episodes(k);
        const i = l && l.length ? l.findIndex((e) => e.id === etat.ep[k]) + 1 : 0;
        if (!l || !l.length || i >= l.length) { // série vide ou terminée : la suivante prend sa place
          delete etat.ep[k]; etat.actives.splice(pos, 1); etat.reste = 0;
          if (l && l.length && n === 1) continue;
          entrer(k); continue;
        }
        etat.ep[k] = l[i].id;
        if (regle.ordre === 'marathon') { if (!etat.reste) etat.reste = 3; if (!--etat.reste) etat.serie++; } else etat.serie++;
        return { k, e: l[i] };
      }
      return null;
    };
    // Films et séries mêlés : un film, puis deux épisodes (trois en marathon).
    const cycle = regle.ordre === 'marathon' ? 4 : 3, veutFilm = !offre.series.length || (offre.films.length > 0 && etat.n % cycle === 0);
    etat.n++;
    return veutFilm ? film() || episode() : (await episode()) || film();
  }

  const a = (lignes, t) => lignes.find((r) => r.from <= t && r.to > t);

  /** Donne sa vraie fin à la ligne `i` et recale les suivantes, bout à bout. */
  function finir(lignes, i, fin) {
    let d = fin - lignes[i].to;
    if (!d) return;
    lignes[i].to = fin;
    for (let j = i + 1; j < lignes.length; j++) { lignes[j].from += d; lignes[j].to += d; }
  }

  /** Fraction déjà diffusée quand on crée la chaîne : elle tourne comme si elle existait avant. */
  const entame = (graine) => 0.15 + (hache('entame' + graine) % 40) / 100;

  return { secondes, hache, ranger, debut, suivant, a, finir, entame };
});

/* CSTV Web A01, « Mes chaînes » : chaînes personnelles faites de tes films et séries, rangées avec les vraies chaînes.
   Tout reste dans la base `cstv-a01-web` de cet appareil, jamais envoyé au compte. */
(function (racine, G) {
  'use strict';
  const BASE = 'cstv-a01-web', TABLE = 'a01', CAT = 'a01', PAGE = 'mes-chaines', JOUR = 86400, PROCHE = 45, RETARD = 12, RELECTURE = 3 * JOUR;
  let api, tic, etat = { v: 1, profils: {}, durees: {} };
  const grilles = new Map(), attentes = new Map(), groupes = new Map(), fiches = new WeakMap(), titres = new Map(), eps = new Map();
  const maintenant = () => Date.now() / 1000, est = (id) => typeof id === 'string' && id.startsWith('a01:');
  const bouger = () => { tic.value++; }, copie = (o) => JSON.parse(JSON.stringify(o));

  // --- Base propre à l'essai ---------------------------------------------------
  function base(mode, f) {
    return new Promise((ok, non) => {
      const q = indexedDB.open(BASE, 1);
      q.onupgradeneeded = () => q.result.createObjectStore(TABLE);
      q.onerror = () => non(q.error);
      q.onsuccess = () => {
        const d = q.result, t = d.transaction(TABLE, mode), r = f(t.objectStore(TABLE));
        t.oncomplete = () => { d.close(); ok(r && r.result); };
        t.onerror = t.onabort = () => { d.close(); non(t.error); };
      };
    });
  }
  let averti = false;
  const ecrire = (cle, v) => base('readwrite', (s) => { v === undefined ? s.delete(cle) : s.put(v, cle); }).catch(() => { if (!averti) { averti = true; api.toast('Stockage bloqué : tes chaînes ne seront pas gardées.'); } });
  const garder = () => ecrire('etat', copie(etat));
  const garderGrille = (id) => ecrire('grille:' + id, grilles.has(id) ? copie(grilles.get(id)) : undefined);
  async function load() {
    try {
      const d = await base('readonly', (s) => s.get('etat'));
      if (d && d.v === 1 && d.profils) etat = { v: 1, profils: d.profils, durees: d.durees || {} };
      for (const l of Object.values(etat.profils)) for (const c of l) { const g = await base('readonly', (s) => s.get('grille:' + c.id)); if (g && Array.isArray(g.lignes)) grilles.set(c.id, g); }
    } catch (e) { /* navigation privée : la page marche, sans rien garder */ }
    bouger();
    setTimeout(entretenir, 1500); setInterval(entretenir, 6e5);
    let marque = ''; setInterval(() => { const l = chaines(); if (!l.length) return; const t = maintenant(), m = l.map((c) => (G.a(lignes(c.id), t) || {}).from).join(); if (m !== marque) { marque = m; bouger(); } }, 1e4);
  }
  async function wipe() { etat = { v: 1, profils: {}, durees: {} }; grilles.clear(); await base('readwrite', (s) => { s.clear(); }).catch(() => {}); bouger(); }

  // --- Chaînes du profil -------------------------------------------------------
  const VIDE = Object.freeze([]);
  const chaines = () => { tic.value; return etat.profils[api.profil()] || VIDE; };
  const chaine = (id) => chaines().find((c) => c.id === id);
  const has = (id) => est(id);
  const poser = (l) => { etat.profils = { ...etat.profils, [api.profil()]: l }; garder(); bouger(); };

  const VISUELS = { neon: ['Néon', '#ff5fa2', '#6b3cff'], canape: ['Canapé', '#ffb057', '#d9543f'], vhs: ['VHS', '#3fd6c1', '#2456b8'], cine: ['Ciné', '#f2c14e', '#8a4b12'], brume: ['Brume', '#8fb7d9', '#22405e'], plage: ['Plage', '#ffd166', '#1fa3a3'] };
  const GLYPHES = {
    neon: '<path d="M35 6 22 22h9l-4 12 15-17h-9z" fill="#fff"/>',
    canape: '<path d="M18 20q0-9 8-9h12q8 0 8 9" fill="none" stroke="#fff" stroke-width="3"/><path d="M14 20q5-2 6 5h24q1-7 6-5t2 5v6H12v-6q0-4 2-5z" fill="#fff"/>',
    vhs: '<rect x="14" y="10" width="36" height="21" rx="3" fill="#fff"/><circle cx="25" cy="20" r="4.500" fill="#2456b8"/><circle cx="39" cy="20" r="4.500" fill="#2456b8"/><path d="m20 31 3-5h18l3 5z" fill="#2456b8"/>',
    cine: '<path d="M15 18h34v15H15zM14 15l33-8 1.500 6-33 8z" fill="#fff"/><path d="m21 13.300 5 5M30 11l5 5M39 9l5 5" stroke="#8a4b12" stroke-width="3"/>',
    brume: '<circle cx="29" cy="17" r="8" fill="none" stroke="#fff" stroke-width="3.500"/><path d="m35 23 9 9" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/><path d="M12 32h16M10 27h10" stroke="#fff" stroke-width="2.500" opacity=".6" stroke-linecap="round"/>',
    plage: '<circle cx="32" cy="18" r="7" fill="#fff"/><path d="M12 30q5-5 10 0t10 0 10 0 10 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M32 5v3M20 10l2 2M44 10l-2 2" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>',
  };
  const logos = Object.fromEntries(Object.entries(VISUELS).map(([id, [, a, b]]) => [id, 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="160" viewBox="0 0 64 40"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="64" height="40" rx="6" fill="url(#g)"/>${GLYPHES[id]}</svg>`)]));
  const dessins = new Set(Object.values(logos));
  /** Seuls les dessins de ce fichier échappent à la règle « images http(s) » de CSTV Web. */
  const image = (u) => (dessins.has(u) ? u : '');

  /** Une chaîne au format des chaînes de CSTV Web : le guide et le lecteur n'y voient pas de différence. */
  function group(id) {
    const c = est(id) && chaine(id); if (!c) return undefined;
    const s = c.nom + '|' + c.visuel, m = groupes.get(id);
    if (m && m.s === s) return m.g;
    const main = { id, k: 'live', t: c.nom, l: '', q: '', y: '', c: CAT, img: logos[c.visuel] || logos.cine, r: 0, d: 0, x: 'mp4', arch: 3 };
    const g = { key: 'live:' + id, k: 'live', main, all: [main], f: c.nom.toLowerCase() };
    groupes.set(id, { s, g }); return g;
  }
  const rows = () => chaines().map((c) => { const g = group(c.id); return { g, item: g.main }; });
  const cats = () => (chaines().length ? [{ id: CAT, n: 'Mes chaînes' }] : []);

  // --- Catalogue : contenus retenus, épisodes et durées ---------------------------
  const VUS = { tous: 'Tout', non: 'Jamais vus', oui: 'Déjà vus' };
  function filtrer(c) {
    const f = c.filtre, seuls = c.titres.length ? new Set(c.titres) : null, r = { films: [], series: [] };
    for (const k of ['vod', 'series']) {
      if (f.k && f.k !== k) continue;
      let l = api.groupes(k);
      if (seuls) l = l.filter((g) => seuls.has(g.key)); else if (c.favoris) { const fav = new Set(api.favoris()); l = l.filter((g) => fav.has(g.key)); }
      // Une catégorie ne vaut que pour son type : cocher une catégorie de films n'écarte pas les séries, et inversement.
      const cc = f.cats.filter((x) => x.startsWith(k + ':'));
      if (f.cats.length && !cc.length) continue;
      l = api.filtrer(l, { ...f, k: '', cats: cc });
      if (k === 'vod' && c.vus !== 'tous') l = l.filter((g) => api.vu(g.key, g) === (c.vus === 'oui'));
      r[k === 'vod' ? 'films' : 'series'] = l.map((g) => ({ k: g.key, an: Number(g.main.y) || 0 }));
    }
    return r;
  }
  const offres = new Map();
  /** Même objet tant que rien ne change : l'ordre calculé une fois resservira. */
  function offre(c) {
    const cle = JSON.stringify([c.filtre, c.titres, c.favoris, c.vus]), s = api.signature();
    let o = offres.get(cle);
    if (!o || o.s !== s || c.vus !== 'tous' || c.favoris) { o = { s, r: filtrer(c) }; if (offres.size > 12) offres.clear(); offres.set(cle, o); }
    return o.r;
  }

  let places = 2; const file = [];
  /** Deux demandes à la fois au fournisseur, espacées. */
  async function poli(f) {
    if (places) places--; else await new Promise((ok) => file.push(ok));
    try { return await f(); } finally { setTimeout(() => { const n = file.shift(); n ? n() : places++; }, 120); }
  }
  async function episodesDe(k) {
    const g = api.trouver(k); if (!g) return [];
    const m = eps.get(k); if (m && m.t > Date.now()) return m.l;
    let l = null;
    for (const it of g.all) { l = await poli(() => api.episodes(it)).catch(() => null); if (l && l.length) { l = l.map((e) => ({ ...e, de: it.id })); break; } }
    eps.set(k, { t: Date.now() + (l && l.length ? 36e5 : 6e4), l: l || [] });
    return l || [];
  }
  const io = (c) => ({ episodes: async (k) => { const l = await episodesDe(k); return c.vus === 'tous' ? l : l.filter((e) => api.vu('ep:' + e.id) === (c.vus === 'oui')); } });
  const supposee = (g, e) => { const x = api.fiche(g); return x && x.mins ? x.mins * 60 : e ? (/Comédie|Animation/.test(api.genres(g)) ? 1500 : 2700) : 6300; };
  const cleDuree = (g, e) => (e ? 'e:' + e.id : 'f:' + g.main.id);
  /** Durée connue en secondes, ou 0. `demander` autorise une demande au fournisseur. */
  async function duree(g, e, demander) {
    const k = cleDuree(g, e); if (etat.durees[k]) return etat.durees[k];
    let s = e ? G.secondes(e.dur) : 0;
    if (!s && !e && demander) {
      if (!titres.has(k)) { titres.set(k, poli(() => api.info(g.main)).catch(() => ({}))); if (titres.size > 400) titres.delete(titres.keys().next().value); }
      s = G.secondes((await titres.get(k)).dur);
    }
    if (!s) { const x = api.fiche(g); s = x && x.mins && !e ? x.mins * 60 : 0; }
    if (s < 60 || s > 43200) return 0;
    if (demander) retenir(k, s);
    return s;
  }
  function retenir(k, s) { etat.durees[k] = Math.round(s); const l = Object.keys(etat.durees); if (l.length > 4000) for (const x of l.slice(0, 1000)) delete etat.durees[x]; }

  // --- Grille ------------------------------------------------------------------
  const SANS = { vide: 'Aucun titre ne correspond à ces réglages.', duree: 'Aucun titre assez court trouvé, ou ton fournisseur ne donne pas les durées. Augmente la durée maximale.', episodes: 'Ton fournisseur ne donne pas les épisodes de ces séries.' };
  /** Ajoute des programmes bout à bout jusqu'à `fin`. Les durées proches sont demandées, les lointaines supposées. */
  async function remplir(c, g, fin, tenir, exact = JOUR) {
    const o = offre(c), entrees = io(c); let rates = 0, trop = false;
    if (!o.films.length && !o.series.length) return 'vide';
    while (tenir() && (!g.lignes.length || g.lignes.at(-1).to < fin)) {
      const p = await G.suivant(o, c, g.suite, entrees);
      if (!tenir()) return '';
      if (!p) return o.films.length ? 'vide' : 'episodes';
      const t = api.trouver(p.k); if (!t) { if (++rates > 60) return 'vide'; continue; }
      const de = g.lignes.length ? g.lignes.at(-1).to : g.debut, proche = de < maintenant() + exact, s = await duree(t, p.e, c.max > 0 || proche);
      if (!tenir()) return '';
      if (c.max && !(s && s < c.max * 60)) { trop = true; if (++rates > 60) break; continue; }
      const d = s || supposee(t, p.e); rates = 0;
      g.lignes.push({ k: p.k, from: de, to: de + d, ok: !!s, ...(p.e && { e: { id: p.e.id, s: p.e.s, e: p.e.e, t: p.e.t, x: p.e.x, de: p.e.de, plot: (p.e.plot || '').slice(0, 300) } }) });
      if (g.lignes.length === 1 && g.neuf) { const x = Math.floor(d * G.entame(c.graine)); g.debut -= x; g.lignes[0].from -= x; g.lignes[0].to -= x; g.neuf = false; }
      if (g.vu) g.vu();
    }
    return g.lignes.length ? '' : trop ? 'duree' : 'vide';
  }
  const neuve = () => ({ debut: Math.floor(maintenant()), neuf: true, suite: G.debut(), lignes: [] });

  /** Prolonge la grille de quatre jours, précise les durées des prochaines 24 h, oublie les vieux programmes. */
  function assurer(id) {
    if (attentes.has(id)) return attentes.get(id);
    const p = (async () => {
      await 0; const c = chaine(id), t = maintenant(); if (!c || !api.pret()) return '';
      let g = grilles.get(id);
      if (!g) grilles.set(id, (g = neuve()));
      g.lignes = g.lignes.filter((r) => r.to > t - RELECTURE && (r.to <= t || api.trouver(r.k)));
      for (let i = 1; i < g.lignes.length; i++) if (g.lignes[i].from !== g.lignes[i - 1].to && g.lignes[i].to > t) { const d = g.lignes[i].to - g.lignes[i].from; g.lignes[i].from = g.lignes[i - 1].to; g.lignes[i].to = g.lignes[i].from + d; }
      if (g.lignes.length && g.lignes.at(-1).to < t - 1.5 * JOUR) { g.lignes = []; g.debut = Math.floor(t); g.neuf = true; }
      let dernier = 0; g.vu = () => { if (g.lignes.at(-1).to > t && Date.now() - dernier > 400) { dernier = Date.now(); bouger(); } };
      const mot = await remplir(c, g, api.minuit(t) + 4.5 * JOUR, () => grilles.get(id) === g);
      for (let i = 0; i < g.lignes.length && grilles.get(id) === g; i++) {
        const r = g.lignes[i]; if (r.ok || r.cherche || r.from <= maintenant() || r.from > maintenant() + JOUR) continue;
        const x = api.trouver(r.k), s = x && await duree(x, r.e, true); r.cherche = true; r.ok = !!s;
        if (s && r.from > maintenant()) recaler(g.lignes, i, r.from + s);
      }
      delete g.vu;
      if (grilles.get(id) === g) { g.mot = mot; garderGrille(id); garder(); bouger(); }
      return mot;
    })().catch(() => '').finally(() => { if (attentes.get(id) === p) attentes.delete(id); });
    attentes.set(id, p); return p;
  }
  async function entretenir() { if (!api.pret() || api.lecture()) return; for (const c of chaines()) await assurer(c.id); }
  /** Donne sa vraie fin à un programme ; le guide déjà affiché suit. */
  function recaler(l, i, fin) { G.finir(l, i, fin); for (let j = i; j < l.length; j++) if (fiches.has(l[j])) emission(l[j]); }
  const lignes = (id) => { const g = grilles.get(id); return g ? g.lignes : VIDE; };

  const nomDe = (r) => { const g = api.trouver(r.k), t = g ? g.main.t : 'Titre retiré du catalogue'; return r.e ? `${t} · ${api.code(r.e)}` : t; };
  /** Une ligne de grille au format du programme TV de CSTV Web. */
  function emission(r) {
    let f = fiches.get(r); if (!f) fiches.set(r, (f = { arch: true }));
    const g = api.trouver(r.k), x = g && api.fiche(g), resume = (r.e && r.e.plot) || (g && (g.main.plot || (x && x.plot))) || '';
    f.t = nomDe(r); f.from = r.from; f.to = r.to;
    f.plot = [r.e ? r.e.t : '', g && g.main.y, g && api.genres(g), r.ok ? '' : 'durée estimée'].filter(Boolean).join(' · ') + (resume ? '. ' + resume : '');
    return f;
  }
  async function guide(id) {
    if (!chaine(id)) return [];
    const l = assurer(id); if (!G.a(lignes(id), maintenant())) await Promise.race([l, new Promise((ok) => setTimeout(ok, 9000))]);
    return lignes(id).map(emission);
  }
  /** Ce qui passe maintenant, pour les vignettes des chaînes. */
  function air(id, table) {
    tic.value;
    const r = G.a(lignes(id), maintenant()), e = r && emission(r), v = table.value.get(id);
    if (!r && chaine(id) && api.pret() && !attentes.has(id)) assurer(id);
    if (e ? v === e : !v) return;
    queueMicrotask(() => { const m = new Map(table.value); e ? m.set(id, e) : m.delete(id); table.value = m; });
  }

  // --- Lecture -----------------------------------------------------------------
  /** Lance la chaîne : au direct, ou à l'instant `o.at` d'un programme déjà passé. */
  function tune(g, item, o = {}) {
    const src = api.source(); if (!src) return;
    const c = chaine(item.id); if (!c) return api.toast('Cette chaîne n’existe plus.');
    const t = maintenant(), l = lignes(item.id), quand = o.at === undefined ? t : Math.min(o.at, t), r = G.a(l, quand);
    if (!r) { api.toast('La grille se prépare…'); assurer(item.id).then((m) => { G.a(lignes(item.id), maintenant()) ? !api.lecture() && tune(g, item, o) : api.toast(SANS[m] || 'Grille indisponible. Réessaie dans un instant.'); }); return; }
    const piste = (x, start) => { const f = api.trouver(x.k); if (!f) return null; const y = x.e; return { title: nomDe(x), url: y ? api.adresse(src, 'series', y.id, y.x) : api.adresse(src, 'vod', f.main.id, f.main.x), k: 'live', a01: x, ...(start > 0 && { start: Math.floor(start) }) }; };
    const p = piste(r, quand - r.from);
    if (!p) { l.splice(l.indexOf(r), 1); assurer(item.id); return api.toast('Ce titre n’est plus dans ton catalogue.'); }
    if (o.out || !api.dansLaPage()) return api.vlc([p, ...l.slice(l.indexOf(r) + 1, l.indexOf(r) + 6).map((x) => piste(x, 0)).filter(Boolean)]);
    p.direct = o.at === undefined;
    api.ouvrir({ tracks: [p], at: 0, g: group(item.id) || g, item, cat: o.cat || CAT, shift: { from: r.from, prog: emission(r) } });
  }
  /** La vidéo démarre : on apprend sa vraie durée, puis on se cale au bon instant. */
  function started(L, video) {
    const p = L.tracks[L.at], r = p.a01, t = maintenant(), l = lignes(L.item.id), i = l.indexOf(r);
    if (Number.isFinite(video.duration) && video.duration > 60) {
      const x = api.trouver(r.k); if (x) retenir(cleDuree(x, r.e), video.duration);
      if (i >= 0 && !(r.ok && Math.abs(r.to - r.from - video.duration) < 2) && r.to > t) { p.fini = r.from + video.duration < t; recaler(l, i, Math.round(r.from + video.duration)); r.ok = true; garderGrille(L.item.id); bouger(); }
    }
    let s = p.direct ? t - r.from : p.start || 0;
    p.direct = false; // une relance technique reprend au même endroit
    if (Number.isFinite(video.duration)) s = Math.min(s, video.duration - 2);
    return Math.max(0, s);
  }
  /** Position du direct dans la vidéo en cours, ou null si un autre programme passe. */
  const edge = (L) => { const r = L.tracks[L.at].a01, t = maintenant(); return t < r.to ? t - r.from : null; };
  /** Fin du programme : la suite, avec le même retard que celui de la personne. */
  function ended(L, video) {
    const r = L.tracks[L.at].a01, id = L.item.id, l = lignes(id), i = l.indexOf(r), t = maintenant(), retard = t - r.from - video.currentTime;
    if (i >= 0 && r.to > t) { recaler(l, i, Math.floor(t)); garderGrille(id); bouger(); }
    const n = i >= 0 ? l[i + 1] : G.a(l, t);
    tune(L.g, L.item, L.tracks[L.at].fini || retard < PROCHE || !n || n.from > t ? { cat: L.cat } : { cat: L.cat, at: n.from });
    return api.enCours() !== L;
  }
  const late = (L, me) => maintenant() - me > RETARD;
  /** Fiche réelle du programme en cours, pour quitter la chaîne et le regarder normalement. */
  const sheet = (L) => { const g = api.trouver(L.tracks[L.at].a01.k); return g ? { k: g.k, id: g.main.id } : { k: 'live', id: '' }; };

  // --- Écrans --------------------------------------------------------------------
  const DUREES = [[0, 'Toutes'], [30, 'Moins de 30 min'], [60, 'Moins de 1 h'], [100, 'Moins de 1 h 40'], [120, 'Moins de 2 h']];
  const ORDRES = [['varie', 'Varié', 'Les séries alternent, leurs épisodes restent dans l’ordre'], ['marathon', 'Marathon', 'Trois épisodes d’affilée'], ['annees', 'Par année', 'Du plus ancien au plus récent']];
  const nb = (n, mot) => `${n.toLocaleString('fr-FR')} ${mot}${n > 1 && !mot.endsWith('s') ? 's' : ''}`;
  const contenu = (o) => [o.films.length && nb(o.films.length, 'film'), o.series.length && nb(o.series.length, 'série')].filter(Boolean).join(' et ') || 'Aucun titre';
  const graine = () => crypto.getRandomValues(new Uint32Array(1))[0] % 1e6;
  const modele = () => ({ id: '', nom: '', visuel: 'cine', filtre: api.filtreVide(), favoris: false, titres: [], max: 0, vus: 'tous', ordre: 'varie', graine: graine() });
  const DEPARTS = [
    ['Sitcoms du soir', 'Séries, moins de 30 min', { visuel: 'canape', f: { k: 'series', genres: ['Comédie'] }, max: 30 }],
    ['Comédies 90', 'Films de 1990 à 1999', { visuel: 'vhs', f: { k: 'vod', genres: ['Comédie'], years: [1990, 1999] } }],
    ['Nuit d’enquête', 'Séries policières', { visuel: 'brume', f: { k: 'series', genres: ['Policier'] }, ordre: 'marathon' }],
    ['Ciné famille', 'Films familiaux', { visuel: 'plage', f: { k: 'vod', genres: ['Familial'] } }],
  ];

  function ecrans() {
    const { h, ref, shallowRef, computed, watch, onMounted, onUnmounted, Sheet, Choice, Filters, Poster, I } = api;
    const clic = (f, plus) => ({ type: 'button', onClick: f, ...plus });
    const reglage = (titre, aide, valeur, f) => h('button', clic(f, { class: 'set' }), [h('span', { class: 'grow' }, [h('b', titre), aide ? h('small', aide) : null]), h('em', { class: 'one' }, valeur), h(I.droite, { size: 19 })]);
    const entete = (titre, retour) => h('div', { class: 'bartitle' }, [h('button', clic(retour, { class: 'icon', 'aria-label': 'Retour' }), h(I.retour)), h('h1', titre)]);

    /** Sélection par morceaux : des centaines de catégories, des dizaines de milliers de titres. */
    const Choisir = {
      props: ['titre', 'liste', 'choisis', 'invite'], emits: ['basculer', 'close'],
      setup(p, { emit }) {
        const texte = ref(''), n = ref(60), vus = computed(() => { const q = api.plier(texte.value.trim()).split(' ').filter(Boolean); return q.length ? p.liste().filter((x) => q.every((m) => api.plier(x.n).includes(m))) : p.liste(); });
        watch(texte, () => { n.value = 60; });
        return () => h(Sheet, { title: p.titre, big: true, onClose: () => emit('close') }, { default: () => [
          h('input', { class: 'a01-champ', type: 'search', placeholder: p.invite, 'aria-label': p.invite, value: texte.value, onInput: (e) => { texte.value = e.target.value; } }),
          h('div', { class: 'radios a01-liste' }, vus.value.slice(0, n.value).map((x) => h('button', clic(() => emit('basculer', x.id), { key: x.id, class: 'radio box', role: 'checkbox', 'aria-checked': p.choisis.includes(x.id) }), [h('i'), h('span', { class: 'grow' }, h('b', { class: 'one' }, x.n)), h('small', x.d)]))),
          vus.value.length > n.value ? h('button', clic(() => { n.value += 60; }, { class: 'btn wide' }), `Afficher la suite (${(vus.value.length - n.value).toLocaleString('fr-FR')})`) : vus.value.length ? null : h('p', { class: 'dim small' }, 'Aucun résultat'),
          h('button', clic(() => emit('close'), { class: 'btn main wide a01-fin' }), `Valider${p.choisis.length ? ` (${p.choisis.length})` : ''}`),
        ] });
      },
    };

    const Editeur = {
      props: ['de'],
      setup(p) {
        const b = shallowRef(p.de ? copie(p.de) : modele()), feuille = ref(''), essai = shallowRef({ lignes: [], mot: '', occupe: true, o: { films: [], series: [] } });
        let tour = 0, minuterie = 0, grille = null;
        const mettre = (x) => { b.value = { ...b.value, ...x }; };
        const cleGrille = computed(() => { const { nom, visuel, id, ...r } = b.value; return JSON.stringify(r) + api.signature(); });
        async function apercu() {
          const n = ++tour, c = b.value, g = neuve(), o = offre(c);
          essai.value = { ...essai.value, o, occupe: true, mot: '' };
          const mot = await remplir(c, g, maintenant() + 1, () => n === tour), fin = () => n === tour;
          if (!fin()) return;
          if (!mot) for (let i = 0; i < 3 && fin(); i++) if (await remplir(c, g, g.lignes.at(-1).to + 1, fin)) break;
          if (fin()) { grille = g; essai.value = { lignes: g.lignes.slice(), mot, occupe: false, o }; }
        }
        watch(cleGrille, () => { tour++; grille = null; essai.value = { ...essai.value, occupe: true }; clearTimeout(minuterie); minuterie = setTimeout(apercu, 250); });
        onMounted(apercu); onUnmounted(() => { tour++; clearTimeout(minuterie); });
        const nomAuto = () => { const { filtre: f } = b.value, y = f.years; return [f.genres[0] || (f.k === 'vod' ? 'Films' : f.k === 'series' ? 'Séries' : 'Ma chaîne'), y ? (y[0] < 1900 ? 'avant ' + (y[1] + 1) : y[0]) : ''].filter(Boolean).join(' '); };
        function valider() {
          if (!grille) return;
          const c = { ...copie(b.value), nom: b.value.nom.trim().slice(0, 40) || nomAuto() }, l = chaines(), g = grille;
          if (c.id) { // le programme en cours va jusqu'au bout, la suite prend les nouveaux réglages
            const t = maintenant(), a = lignes(c.id).filter((r) => r.from <= t), change = JSON.stringify({ ...p.de, nom: 0, visuel: 0 }) !== JSON.stringify({ ...c, nom: 0, visuel: 0 });
            if (change) { attentes.delete(c.id); grilles.set(c.id, a.length && a.at(-1).to > t ? { debut: a.at(-1).to, neuf: false, suite: G.debut(), lignes: a } : g); }
            poser(l.map((x) => (x.id === c.id ? c : x)));
          } else {
            if (l.length >= 30) return api.toast('Limite de 30 chaînes atteinte.');
            c.id = 'a01:' + Date.now().toString(36) + graine().toString(36); grilles.set(c.id, g); poser([...l, c]);
          }
          garderGrille(c.id); assurer(c.id); api.toast(p.de ? 'Chaîne modifiée.' : `« ${c.nom} » est à l’antenne.`); api.aller('live', '', c.id);
        }
        const changer = (cle, id) => { const l = b.value[cle]; mettre({ [cle]: l.includes(id) ? l.filter((x) => x !== id) : [...l, id] }); };
        const listeCats = () => ['vod', 'series'].filter((k) => !b.value.filtre.k || b.value.filtre.k === k).flatMap((k) => api.categories(k).map((c) => ({ id: k + ':' + c.id, n: c.n, d: k === 'vod' ? 'Films' : 'Séries' })));
        let titresPrets = null; const listeTitres = () => (titresPrets ||= ['series', 'vod'].flatMap((k) => api.groupes(k).map((g) => ({ id: g.key, n: g.main.t, d: [k === 'vod' ? 'Film' : 'Série', g.main.y].filter(Boolean).join(' · ') }))));
        const departs = computed(() => (p.de ? [] : DEPARTS.map(([nom, sous, r]) => ({ nom, sous, r, c: { ...modele(), nom, visuel: r.visuel, max: r.max || 0, ordre: r.ordre || 'varie', filtre: { ...api.filtreVide(), ...copie(r.f) } } })).filter((d) => { const o = offre(d.c); return o.films.length + o.series.length > 0; })));
        return () => {
          const c = b.value, f = c.filtre, e = essai.value, now = maintenant(), nomme = (id) => { const g = api.trouver(id); return g ? g.main.t : '1 titre'; };
          const resume = [f.k === 'vod' ? 'Films' : f.k === 'series' ? 'Séries' : 'Films et séries', ...f.genres, f.years && (f.years[0] < 1900 ? 'avant ' + (f.years[1] + 1) : f.years.join('-')), f.note && `note ${f.note}+`, ...f.versions].filter(Boolean).join(' · ');
          return h('main', { class: 'page sheet a01' }, [
            entete(p.de ? 'Modifier ma chaîne' : 'Créer ma chaîne', api.retour),
            departs.value.length ? h('div', { class: 'scroll a01-departs' }, departs.value.map((d) => h('button', clic(() => { b.value = d.c; }, { key: d.nom, class: ['a01-depart', { on: c.nom === d.nom }] }), [h('img', { src: logos[d.r.visuel], alt: '' }), h('b', d.nom), h('small', d.sous)]))) : null,
            h('label', { class: 'field' }, ['Nom', h('input', { value: c.nom, maxlength: 40, placeholder: nomAuto(), onInput: (x) => mettre({ nom: x.target.value }) })]),
            h('div', { class: 'a01-visuels', role: 'radiogroup', 'aria-label': 'Visuel' }, Object.keys(VISUELS).map((v) => h('button', clic(() => mettre({ visuel: v }), { key: v, role: 'radio', 'aria-checked': c.visuel === v, 'aria-label': 'Visuel ' + VISUELS[v][0] }), h('img', { src: logos[v], alt: '' })))),
            h('section', { class: 'sec a01-apercu', 'aria-live': 'polite', 'aria-busy': e.occupe }, [
              h('div', { class: 'row' }, [h('h3', { class: 'grow' }, contenu(e.o)), h('button', clic(() => mettre({ graine: graine() }), { class: 'btn' }), 'Rebattre')]),
              e.mot ? h('p', { role: 'alert' }, SANS[e.mot]) : e.lignes.length ? h('div', { class: 'a01-suite', style: { opacity: e.occupe ? 0.5 : 1 } }, e.lignes.slice(0, 4).map((r, i) => { const g = api.trouver(r.k); return h('div', { key: r.from + r.k }, [g ? h(Poster, { src: api.affiche(g), title: g.main.t, width: 185 }) : null, h('small', { class: r.from <= now && r.to > now ? 'a01-direct' : '' }, r.from <= now && r.to > now ? 'À l’antenne' : api.heure(r.from)), h('b', { class: 'clip' }, r.e ? `${api.code(r.e)} · ${r.e.t}` : nomDe(r)), h('small', (r.ok ? '' : '≈ ') + api.minutes(r.to - r.from))]); })) : h('p', 'Préparation de la grille…'),
            ]),
            h('div', { class: 'group' }, [
              reglage('Type, genres et années', '', resume, () => { feuille.value = 'filtres'; }),
              reglage('Catégories', '', f.cats.length ? nb(f.cats.length, 'choisie') : 'Toutes', () => { feuille.value = 'cats'; }),
              reglage('Titres précis', '', c.titres.length === 1 ? nomme(c.titres[0]) : c.titres.length ? nb(c.titres.length, 'titre') : 'Tous', () => { feuille.value = 'titres'; }),
              h('button', clic(() => mettre({ favoris: !c.favoris }), { class: 'set', role: 'switch', 'aria-checked': c.favoris, disabled: c.titres.length > 0 }), [h('span', { class: 'grow' }, h('b', 'Seulement mes favoris')), h('i', { class: ['tgl', { on: c.favoris }] })]),
              h(Choice, { title: 'Durée maximale', options: DUREES, modelValue: c.max, 'onUpdate:modelValue': (v) => mettre({ max: v }) }),
              h(Choice, { title: 'Déjà vus', options: Object.entries(VUS), modelValue: c.vus, 'onUpdate:modelValue': (v) => mettre({ vus: v }) }),
              h(Choice, { title: 'Ordre', options: ORDRES, modelValue: c.ordre, 'onUpdate:modelValue': (v) => mettre({ ordre: v }) }),
            ]),
            h('div', { class: 'a01-actions' }, [h('button', clic(api.retour, { class: 'btn' }), 'Annuler'), h('button', clic(valider, { class: 'btn main grow', disabled: e.occupe || !e.lignes.length }), p.de ? 'Enregistrer' : 'Créer la chaîne')]),
            feuille.value === 'filtres' ? h(Filters, { modelValue: f, total: e.o.films.length + e.o.series.length, category: true, 'onUpdate:modelValue': (v) => mettre({ filtre: { ...v, cats: v.k ? f.cats.filter((x) => x.startsWith(v.k + ':')) : f.cats } }), onClose: () => { feuille.value = ''; } }) : null,
            feuille.value === 'cats' ? h(Choisir, { titre: 'Catégories', invite: 'Filtrer les catégories…', liste: listeCats, choisis: f.cats, onBasculer: (id) => mettre({ filtre: { ...f, cats: f.cats.includes(id) ? f.cats.filter((x) => x !== id) : [...f.cats, id] } }), onClose: () => { feuille.value = ''; } }) : null,
            feuille.value === 'titres' ? h(Choisir, { titre: 'Titres précis', invite: 'Chercher un film ou une série…', liste: listeTitres, choisis: c.titres, onBasculer: (id) => changer('titres', id), onClose: () => { feuille.value = ''; } }) : null,
          ]);
        };
      },
    };

    const Liste = {
      setup() {
        const t = ref(maintenant()), m = setInterval(() => { t.value = maintenant(); }, 15e3); onUnmounted(() => clearInterval(m));
        return () => h('main', { class: 'page sheet a01' }, [
          entete('Mes chaînes', api.retour),
          h('div', { class: 'group' }, rows().map(({ g, item }) => {
            const r = G.a(lignes(item.id), t.value), mot = (grilles.get(item.id) || {}).mot;
            return h('div', { key: item.id, class: 'a01-ligne' }, [
              h('button', clic(() => tune(g, item), { class: 'a01-va', 'aria-label': 'Regarder ' + g.main.t }), [h(Poster, { src: item.img, title: g.main.t, logo: true, width: 185 }), h('span', { class: 'grow' }, [h('b', { class: 'one' }, g.main.t), h('small', { class: 'one' }, r ? nomDe(r) : SANS[mot] || 'Préparation de la grille…'), r ? h('span', { class: 'bar' }, h('i', { style: { width: ((t.value - r.from) / (r.to - r.from)) * 100 + '%' } })) : null])]),
              h('button', clic(() => api.menu({ g, item, cat: CAT }), { class: 'icon', 'aria-label': 'Options de ' + g.main.t }), h(I.points)),
            ]);
          })),
          chaines().length ? null : h('p', { class: 'dim' }, 'Une chaîne enchaîne tes films et tes séries, avec un direct, une grille et le retour au début. Elle rejoint ensuite « TV en direct ».'),
          h('a', { class: 'btn main wide', href: api.lien(PAGE, 'creer') }, 'Créer ma chaîne'),
          h('p', { class: 'dim small' }, 'Essai A01. Tes chaînes restent sur cet appareil et n’existent que dans cette version de test. Les regarder ne change ni ta progression ni tes vus.'),
        ]);
      },
    };

    A.Page = { props: ['id'], setup: (p) => () => { tic.value; if (!p.id) return h(Liste); const c = p.id === 'creer' ? null : chaine(p.id); return c || p.id === 'creer' ? h(Editeur, { key: p.id, de: c }) : h(Liste); } };

    A.Menu = {
      setup() {
        const m = api.menuOuvert(), { g, item } = m, sur = ref(false), fermer = () => api.menu(null), puis = (f) => () => { fermer(); f(); };
        const bouton = (t, f, cl) => h('button', clic(f, { class: ['btn', cl] }), t);
        const supprimer = () => { poser(chaines().filter((c) => c.id !== item.id)); attentes.delete(item.id); grilles.delete(item.id); garderGrille(item.id); if (api.route()[2] === item.id || (api.route()[0] === 'live' && !chaines().length)) api.aller(PAGE); api.toast('Chaîne supprimée.'); };
        const rebattre = () => { const t = maintenant(), a = lignes(item.id).filter((r) => r.from <= t); attentes.delete(item.id); if (a.length) grilles.set(item.id, { debut: a.at(-1).to, neuf: false, suite: G.debut(), lignes: a }); else grilles.delete(item.id); poser(chaines().map((c) => (c.id === item.id ? { ...c, graine: graine() } : c))); assurer(item.id); api.toast('Grille rebattue après le programme en cours.'); };
        return () => (sur.value
          ? h(Sheet, { title: 'Supprimer cette chaîne ?', center: true, onClose: fermer }, { default: () => `« ${g.main.t} » et sa grille disparaissent de cet appareil. Tes films et séries ne changent pas.`, actions: () => [bouton('Annuler', fermer), bouton('Supprimer', puis(supprimer), 'main')] })
          : h(Sheet, { title: g.main.t, center: true, onClose: fermer }, { default: () => h('div', { class: 'a01-menu' }, [
            bouton('Regarder', puis(() => tune(g, item, { cat: m.cat }))),
            bouton('Depuis le début du programme', puis(() => { const r = G.a(lignes(item.id), maintenant()); tune(g, item, { cat: m.cat, at: r ? r.from : undefined }); })),
            bouton('Modifier', puis(() => api.aller(PAGE, item.id))),
            bouton('Rebattre la suite', puis(rebattre)),
            bouton('Lire avec un lecteur externe', puis(() => tune(g, item, { out: true }))),
            bouton('Supprimer', () => { sur.value = true; }, 'red'),
          ]) }));
      },
    };
    /** Dans « TV en direct », seulement quand une chaîne existe : sans réglage, l'écran reste celui de la production. */
    A.Bouton = { setup: () => () => (chaines().length ? h('a', { class: 'btn a01-plus', href: api.lien(PAGE) }, 'Gérer mes chaînes') : null) };
    A.Entree = { setup: () => () => h('a', { class: 'set', href: api.lien(PAGE) }, [h(I.tele), h('span', { class: 'grow' }, [h('b', 'Mes chaînes'), h('small', 'Des chaînes faites de vos films et séries.')]), h(I.droite, { size: 24 })]) };
  }

  const A = {
    connect(x) { api = x; tic = api.ref(0); ecrans(); },
    id: CAT, page: PAGE, has, image, group, rows, cats, guide, air, tune, started, edge, ended, late, sheet, load, wipe,
    refus: () => api.toast('Tes chaînes sont déjà rangées dans « Mes chaînes ».'),
    essai: { lignes, chaines: () => chaines(), assurer, etat: () => etat, grille: (id) => grilles.get(id) },
  };
  racine.A01 = A;
})(globalThis, globalThis.A01Grille);
