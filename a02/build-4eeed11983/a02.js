/* CSTV Web A02 — règles du match, sans écran, réseau, stockage ni horloge. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.A02Regles = f(); })(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const TAILLE = 8, SECOND = 3, MIN = 2, MAX = 6, VOTES = ['oui', 'peut', 'non'];
  const REGLAGES = { duree: 105, horreur: false, age: null, langue: 'fr', epoque: 2000, vus: false };
  const copie = x => JSON.parse(JSON.stringify(x)), dans = (l, x) => l.includes(x), ajoute = (l, x) => { if (!l.includes(x)) l.push(x); };
  function hasard(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; return (h >>> 0) / 4294967295; }

  // ---------- Choix des films ----------
  const PREFIXE = /^\s*[[(|┃│]*\s*(VOSTFR|VOST|VFF|VFQ|VFI|VF|VO|MULTI|FR|EN|US|UK|DE|ES|IT|PT|NL|AR|TR|PL|RU|RO)\s*(?:[\])|┃│:]|[-–]\s)/i;
  const langue = (item, cat) => (item.l || (/\bvostfr\b/i.test(cat || '') ? 'VOSTFR' : (String(cat || '').match(PREFIXE) || [])[1]) || '').toUpperCase();
  const francais = l => !l || /^(FR|VF|VFF|VFI|VFQ|MULTI)$/.test(l);
  const minutes = t => { const m = /^(\d+):(\d+)/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : /^\d+$/.test(t || '') ? +t : 0; };
  /** Ce que le catalogue suffit à décider. f = {annee, genres, vu, adulte, versions:[{id, langue}]}. */
  function exclu(f, r) {
    if (f.adulte) return 'adulte';
    if (!r.horreur && f.genres.includes('Horreur')) return 'horreur';
    if (!r.vus && f.vu) return 'vu';
    if (r.langue === 'fr' && !f.versions.some(v => francais(v.langue))) return 'langue';
    if (r.epoque && f.annee && f.annee < r.epoque) return 'epoque';
    return '';
  }
  const version = (f, r) => (r.langue === 'fr' ? f.versions.find(v => francais(v.langue)) : f.versions[0]) || null;
  /** Ce qui demande la fiche. Durée ou âge inconnus : refusés dès qu'une limite s'applique. */
  function recale(fiche, r) {
    if (!r.horreur && (fiche.genres || []).some(g => /horr|[ée]pouvante/i.test(g))) return 'horreur';
    if (r.epoque && fiche.annee && fiche.annee < r.epoque) return 'epoque';
    if (r.duree && !(fiche.mins > 0)) return 'duree inconnue';
    if (r.duree && fiche.mins > r.duree) return 'duree';
    if (r.age !== null && fiche.age == null) return 'age inconnu';
    if (r.age !== null && fiche.age > r.age) return 'age';
    return '';
  }
  const besoinFiche = r => !!r.duree || r.age !== null;
  /** Un peu d'ordre du groupe, un peu de variété : stable pour un même tirage. */
  const score = (f, tirage) => (f.note >= 9.6 ? 5 : f.note || 4.5) / 10 + (f.reco ? 0.35 : 0) + (f.top ? 0.35 : 0) + (f.favori ? 0.3 : 0) + (f.annee >= 2010 ? 0.1 : 0) - (f.image ? 0 : 0.6) + 0.8 * hasard(tirage + '|' + f.cle);
  /** Trois films au plus du même genre principal, tant que le reste permet de compléter. */
  function varier(liste, n) {
    const par = {}, a = [], b = [];
    for (const f of liste) { const g = f.genre || ''; if (g && (par[g] = (par[g] || 0) + 1) > 3) b.push(f); else a.push(f); }
    return a.concat(b).slice(0, n);
  }

  // ---------- Déroulé ----------
  const actifs = m => m.gens.filter(p => p.actif), de = (m, id) => m.votes[id] || {}, faits = (m, id) => Object.keys(de(m, id)).length;
  const fini = (m, id) => faits(m, id) >= m.films.length, tousFinis = m => actifs(m).every(p => fini(m, p.id));
  const unanimes = m => m.films.filter(x => !dans(m.vetos, x.cle) && actifs(m).every(p => de(m, p.id)[x.cle] === 'oui'));
  const fermable = m => m.phase === 'vote' && (unanimes(m).length > 0 || tousFinis(m));
  function ouvrir(m, films, second) {
    Object.assign(m, { tour: m.tour + 1, second: !!second, films, votes: {}, retour: false, tenant: null, touches: [], gagnants: [], phase: 'vote', suivant: actifs(m)[0].id });
    if (!films.length) { m.phase = 'bilan'; m.suivant = null; }
    return m;
  }
  function creer({ gens, reglages, films, tirage }) {
    if (gens.length < MIN || gens.length > MAX) return null;
    return ouvrir({ v: 1, tirage, reglages: { ...REGLAGES, ...reglages }, gens: gens.map(p => ({ id: p.id, nom: p.nom, couleur: p.couleur, actif: true })),
      tour: 0, vetos: [], vus: [], complets: [], ouis: {}, seconds: [], gardes: [], refuse: false, debut: 0, duree: 0 }, films.slice(0, TAILLE));
  }
  function apres(m, id) { const l = actifs(m), i = l.findIndex(p => p.id === id); for (let k = 1; k <= l.length; k++) { const p = l[(i + k + l.length) % l.length]; if (!fini(m, p.id)) return p.id; } return null; }
  const candidats = m => m.complets.filter(x => !dans(m.vetos, x.cle) && !dans(m.seconds, x.cle) && !m.gardes.some(g => g.cle === x.cle)).map((x, i) => ({ x, i }))
    .sort((a, b) => (m.ouis[b.x.cle] || 0) - (m.ouis[a.x.cle] || 0) || a.i - b.i).slice(0, SECOND).sort((a, b) => a.i - b.i).map(y => y.x);
  const ACTIONS = {
    voter(m, a) {
      if (m.phase !== 'vote' || !m.tenant || a.id !== m.tenant || !dans(VOTES, a.vote) || fermable(m) || fini(m, a.id)) return false;
      const x = m.films[faits(m, a.id)]; if (a.cle && a.cle !== x.cle) return false;
      (m.votes[a.id] ||= {})[x.cle] = a.vote; m.retour = true; if (!m.debut) m.debut = a.t || 0; m.fin = a.t || 0;
    },
    annuler(m) { if (m.phase !== 'vote' || !m.tenant || !m.retour) return false; delete m.votes[m.tenant][m.films[faits(m, m.tenant) - 1].cle]; m.retour = false; },
    prendre(m) { if (m.phase !== 'vote' || m.tenant || !m.suivant) return false; m.tenant = m.suivant; m.suivant = null; m.retour = false; },
    passer(m) { if (m.phase !== 'vote' || !m.tenant || !fini(m, m.tenant)) return false; const s = apres(m, m.tenant); if (!s) return false; m.tenant = null; m.suivant = s; m.retour = false; },
    fermer(m) {
      if (!fermable(m)) return false;
      const g = unanimes(m);
      for (const x of m.films) {
        const recus = actifs(m).map(p => de(m, p.id)[x.cle]), n = recus.filter(Boolean).length;
        if (dans(recus, 'non')) ajoute(m.vetos, x.cle);
        if (n || dans(m.touches, x.cle)) ajoute(m.vus, x.cle);
        if (m.second) ajoute(m.seconds, x.cle);
        else if (n === recus.length && !g.some(y => y.cle === x.cle)) { m.complets.push(x); m.ouis[x.cle] = recus.filter(r => r === 'oui').length; }
      }
      // Le détail par personne disparaît ici.
      Object.assign(m, { votes: {}, retour: false, touches: [], tenant: null, suivant: null, gagnants: g, phase: g.length ? 'accord' : 'bilan' });
    },
    garder(m) { if (m.phase !== 'accord') return false; for (const g of m.gagnants) if (!m.gardes.some(x => x.cle === g.cle)) m.gardes.push(g); m.gagnants = []; m.phase = 'bilan'; m.refuse = true; },
    revoir(m) { if (m.phase !== 'bilan' || !m.gardes.length) return false; m.gagnants = m.gardes.slice(); m.phase = 'accord'; },
    second(m) { const c = candidats(m); if (m.phase !== 'bilan' || m.second || m.refuse || !c.length) return false; ouvrir(m, c, true); },
    refuser(m) { if (m.phase !== 'bilan') return false; m.refuse = true; },
    suite(m, a) { // nouvelle sélection, éventuellement après avoir assoupli un seul critère
      if (m.phase !== 'bilan') return false;
      const films = a.films.filter(x => !dans(m.vus, x.cle) && !dans(m.vetos, x.cle)).slice(0, TAILLE); if (!films.length) return false;
      if (a.critere === 'langue') m.reglages.langue = 'toutes'; else if (a.critere === 'epoque') m.reglages.epoque = 0; else if (a.critere) return false;
      m.refuse = false; ouvrir(m, films);
    },
    partir(m, a) {
      const p = actifs(m).find(x => x.id === a.id); if (!p || actifs(m).length <= MIN || (m.phase !== 'vote' && m.phase !== 'bilan')) return false;
      for (const [c, x] of Object.entries(de(m, a.id))) { ajoute(m.touches, c); if (x === 'non') ajoute(m.vetos, c); } // le refus survit au départ
      const i = m.gens.indexOf(p); delete m.votes[a.id]; p.actif = false;
      if (m.phase === 'vote' && (m.tenant === a.id || m.suivant === a.id)) { m.tenant = m.suivant = null; m.retour = false; for (let j = 1; j < m.gens.length && !m.suivant; j++) { const q = m.gens[(i + j) % m.gens.length]; if (q.actif && !fini(m, q.id)) m.suivant = q.id; } }
    },
  };
  function agir(m, type, a = {}) { if (!Object.hasOwn(ACTIONS, type)) return m; const c = copie(m); return ACTIONS[type](c, a) === false ? m : c; }
  /** Relu depuis l'appareil : personne ne retombe sur les cartes d'un autre. */
  function reprise(m, existe) {
    try {
      if (!m || m.v !== 1 || !['vote', 'accord', 'bilan'].includes(m.phase)) return null;
      m = copie(m); if (m.tenant) { m.suivant = fini(m, m.tenant) ? apres(m, m.tenant) : m.tenant; m.tenant = null; m.retour = false; }
      return m.films.concat(m.gagnants, m.gardes, m.complets).every(x => existe(x.cle)) ? m : null;
    } catch { return null; }
  }
  /** Seule matière des écrans : aucun vote, seulement l'avancement. */
  const vue = m => ({ phase: m.phase, tour: m.tour, second: m.second, total: m.films.length, tenant: m.tenant, suivant: m.suivant, gens: m.gens.map(p => ({ id: p.id, nom: p.nom, couleur: p.couleur, actif: p.actif, fini: m.phase === 'vote' && fini(m, p.id) })),
    rang: m.tenant ? faits(m, m.tenant) : 0, carte: m.tenant && !fermable(m) ? m.films[faits(m, m.tenant)] || null : null, retour: m.retour, fermable: fermable(m) ? (tousFinis(m) ? 'fini' : 'accord') : '',
    gagnants: m.phase === 'accord' ? m.gagnants : [], candidats: m.phase === 'bilan' && !m.second && !m.refuse ? candidats(m).length : 0, gardes: m.gardes.length, temps: m.fin && m.debut ? m.fin - m.debut : 0 });
  return { TAILLE, MIN, MAX, REGLAGES, langue, francais, minutes, exclu, version, recale, besoinFiche, score, varier, creer, agir, reprise, vue, hasard };
});

/* CSTV Web · essai A02 — « Le match du canapé », ajouté à la copie de l'app.
   Lit le catalogue, les fiches et les profils que l'app a déjà. N'écrit que dans sa propre base, jamais dans le compte. */
(function (R) {
  'use strict';
  const BASE = 'cstv-a02-web', LOT = 20, ESSAIS = 100, SEUL = 30, GARDE = 800;
  const COULEURS = ['#9c86ff', '#ff8a5c', '#37c6b0', '#ffb300', '#f06292', '#64b5f6'];
  let api, zone = null, pid = null, etat = neuf(), fiches = null, cherche = null, geste = null, dernier = '', depart = false, ecrit = Promise.resolve(), avis = '';
  function neuf() { return { v: 1, reglages: { ...R.REGLAGES }, gens: null, invites: [], match: null }; }

  // ---------- Base propre à l'essai ----------
  function base(mode, f) {
    return new Promise((ok, no) => {
      const q = indexedDB.open(BASE, 1); q.onupgradeneeded = () => q.result.createObjectStore('a02'); q.onerror = () => no(q.error);
      q.onsuccess = () => { const d = q.result, t = d.transaction('a02', mode), r = f(t.objectStore('a02')); t.oncomplete = () => { d.close(); ok(r && r.result); }; t.onabort = t.onerror = () => { d.close(); no(t.error); }; };
    });
  }
  const cle = p => 'profil:' + (p || 'appareil');
  function garder() { const t = JSON.stringify(etat), k = cle(pid); ecrit = ecrit.then(() => base('readwrite', s => s.put(t, k))).catch(() => api.toast('Stockage plein : le match n’est pas enregistré.')); }
  function garderFiches() { const l = Object.entries(fiches).sort((a, b) => b[1].at - a[1].at).slice(0, GARDE); fiches = Object.fromEntries(l); const x = fiches; ecrit = ecrit.then(() => base('readwrite', s => s.put(x, 'fiches'))).catch(() => {}); }
  async function charger() {
    const p = api.pid(); stop(); pid = p; dernier = ''; etat = neuf(); depart = false;
    try {
      fiches ??= Object.fromEntries(Object.entries((await base('readonly', s => s.get('fiches'))) || {}).filter(([, x]) => Date.now() - x.at < 12096e5));
      const t = await base('readonly', s => s.get(cle(p))); if (p !== api.pid()) return;
      const x = t ? JSON.parse(t) : null;
      if (x && x.v === 1) { etat = { ...neuf(), ...x, reglages: { ...R.REGLAGES, ...x.reglages } }; if (etat.match) etat.match = R.reprise(etat.match, c => !!api.groupe(c)); }
    } catch { fiches ??= {}; }
    dessiner();
  }
  const effacer = () => { stop(); etat = neuf(); fiches = {}; pid = null; return ecrit.then(() => base('readwrite', s => s.clear())).catch(() => {}); };

  // ---------- Films ----------
  function fiche(g) { // ce que l'app sait déjà, puis ce que l'essai a appris
    const x = api.fiche(g), y = (fiches && fiches[g.key]) || {};
    return { mins: y.mins || (x && x.mins) || 0, age: x && x.age != null ? x.age : y.age, genres: (x && x.genres && x.genres.length ? x.genres : y.genres) || [], fond: (x && x.bg) || y.fond || g.main.bg || '', image: api.image(g) || y.image || '', texte: (x && x.plot) || y.texte || g.main.plot || '', note: (x && x.r) || y.note || g.main.r || 0, annee: +(g.main.y || (x && x.y) || y.annee) || 0, lu: !!x || y.lu };
  }
  function apprendre(g, x) { fiches[g.key] = { ...fiches[g.key], ...Object.fromEntries(Object.entries(x).filter(([, v]) => v != null && v !== '')), at: Date.now() }; }
  function film(g) {
    const f = fiche(g), t = api.traits(g), peur = t.genres.includes('Horreur') || g.all.some(i => /horr|[ée]pouvante/i.test(api.categorie(i.c)));
    return { cle: g.key, g, annee: f.annee || t.year, genres: peur ? ['Horreur'] : t.genres, genre: t.genres[0] || f.genres[0] || '', note: f.note, vu: api.vu(g), adulte: api.adulte(g), image: f.image, versions: g.all.map(i => ({ id: i.id, langue: R.langue(i, api.categorie(i.c)) })) };
  }
  function eligibles(r, sauf) {
    const reco = new Set(api.recos()), top = new Set(api.tops()), fav = new Set(api.favoris()), l = [];
    for (const g of api.films()) { if (sauf.has(g.key)) continue; const f = film(g); if (R.exclu(f, r)) continue; f.reco = reco.has(g); f.top = top.has(g); f.favori = fav.has(g); l.push(f); }
    return l;
  }
  async function duFournisseur(g, id) { const x = await api.info(id); apprendre(g, { mins: R.minutes(x.dur), genres: (x.genre || '').split(/[,/]/).map(s => s.trim()).filter(Boolean), texte: x.plot, fond: x.bg, annee: x.y }); }
  /** Prend les films les mieux classés et vérifie leur vraie durée et leur âge, lot par lot, sans tout interroger. */
  async function chercher(r, sauf, tirage, tache) {
    const tous = eligibles(r, sauf).map(f => ({ f, s: R.score(f, tirage) })).sort((a, b) => b.s - a.s || (a.f.cle < b.f.cle ? -1 : 1)).map(x => x.f);
    const pris = []; let essais = 0, seuls = 0, pannes = 0, inconnus = 0;
    const strict = R.besoinFiche(r);
    for (let i = 0; i < tous.length && essais < ESSAIS && pris.length < R.TAILLE + 4; i += LOT) {
      const lot = tous.slice(i, i + LOT); essais += lot.length;
      const demander = lot.filter(f => { const x = fiche(f.g); return !x.lu && !(x.mins && r.age === null); });
      if (demander.length && api.compte()) {
        try { (await api.lot(demander.map(f => f.g))).forEach((x, j) => { if (x) apprendre(demander[j].g, { lu: true, mins: x.mins, age: x.age, genres: x.genres, texte: x.plot, fond: x.bg, image: x.img, note: x.r, annee: x.y }); else if (x === null) apprendre(demander[j].g, { lu: true }); }); } catch { pannes++; }
        if (tache.fin) return null;
      }
      if (r.duree && !api.demo()) { // sans durée au catalogue CSTV : la fiche du fournisseur, trois à la fois
        const sans = lot.filter(f => { const x = fiche(f.g), y = fiches[f.cle]; return !x.mins && !(y && y.vide) && !R.recale({ ...x, mins: 1 }, r); }).slice(0, SEUL - seuls); seuls += sans.length;
        let k = 0; await Promise.all([0, 1, 2].map(async () => { while (k < sans.length && !tache.fin && pris.length + k < 60) { const f = sans[k++]; try { await duFournisseur(f.g, R.version(f, r).id); if (!fiche(f.g).mins) apprendre(f.g, { vide: true }); } catch { pannes++; } } }));
        if (tache.fin) return null;
      }
      for (const f of lot) { const x = fiche(f.g), m = strict ? R.recale(x, r) : R.recale({ ...x, mins: 1 }, { ...r, duree: 0, age: null }); if (/inconnu/.test(m)) inconnus++; if (!m) pris.push({ cle: f.cle, id: R.version(f, r).id, genre: f.genre }); }
      tache.trouves = Math.min(R.TAILLE, pris.length); tache.vus = essais; avancer();
      if (!strict && pris.length >= R.TAILLE) break;
    }
    garderFiches();
    return { films: R.varier(pris, R.TAILLE).map(({ cle, id }) => ({ cle, id })), essais, inconnus, pannes, total: tous.length };
  }
  function stop() { if (cherche) cherche.fin = true; cherche = null; }
  async function lancer(critere) {
    if (cherche) return; const m = etat.match, r = { ...(m ? m.reglages : etat.reglages) }, tache = cherche = { trouves: 0, vus: 0, fin: false };
    if (critere === 'langue') r.langue = 'toutes'; if (critere === 'epoque') r.epoque = 0;
    avis = ''; dessiner(); await new Promise(f => setTimeout(f, 30));
    const tirage = m ? m.tirage : Date.now().toString(36); let x = null;
    try { x = await chercher(r, new Set(m ? m.vus.concat(m.vetos, m.gardes.map(g => g.cle)) : []), tirage, tache); } catch { x = tache.fin ? null : { films: [], pannes: 1 }; }
    if (tache.fin || cherche !== tache) return; cherche = null; if (!x) return dessiner();
    if (!x.films.length) avis = x.pannes || (x.inconnus && x.inconnus >= x.essais * 0.7) ? 'panne' : 'vide';
    else if (m) etat.match = R.agir(m, 'suite', { films: x.films, critere });
    else etat.match = R.creer({ gens: groupe(), reglages: r, films: x.films, tirage });
    garder(); dessiner(true); if (zone) scrollTo(0, 0);
  }

  // ---------- Le groupe ----------
  const profils = () => api.profils().map((p, i) => ({ id: 'p:' + p.id, nom: p.name, couleur: p.color || COULEURS[i % 6], enfant: p.child, age: p.age }));
  const dispo = () => { const l = profils(), moi = api.moi(); if (!l.length) l.push({ id: moi ? 'p:' + moi.profile : 'moi', nom: (moi && moi.name) || 'Vous', couleur: (moi && moi.color) || COULEURS[0] }); return l.concat(etat.invites); };
  function choisis() { const ids = dispo().map(p => p.id), moi = api.moi() ? 'p:' + api.moi().profile : ids[0]; return (etat.gens || [ids.includes(moi) ? moi : ids[0]]).filter(x => ids.includes(x)); }
  const groupe = () => { const l = dispo(); return choisis().map(id => l.find(p => p.id === id)); };
  function basculer(id) {
    const l = choisis(), i = l.indexOf(id), p = dispo().find(x => x.id === id); if (i >= 0) l.splice(i, 1); else if (l.length >= R.MAX) return api.toast('Six personnes au maximum.'); else l.push(id);
    etat.gens = l;
    if (i < 0 && p.enfant && api.compte()) { const a = p.age == null ? 0 : p.age; if (etat.reglages.age === null || etat.reglages.age > a) { etat.reglages.age = [16, 12, 10, 0].find(x => x <= a); api.toast(p.age == null ? `${p.nom} a un profil limité : films tous publics.` : `Limite d’âge de ${p.nom} appliquée.`); } }
  }

  // ---------- Écrans ----------
  const h = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = { retour: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', non: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', peut: '<path d="M4 9c3-4 5-4 8-1s5 3 8-1M4 17c3-4 5-4 8-1s5 3 8-1"/>', oui: '<path d="M20 6 9 17l-5-5"/>', annuler: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', lire: '<path d="M6 4.5v15l13-7.5z" fill="currentColor"/>', aller: '<path d="m9 18 6-6-6-6"/>', gens: '<path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3"/><path d="M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H6v-2a2 2 0 0 0-4 0z"/><path d="M4 18v2M20 18v2"/>', partir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>', plus: '<path d="M5 12h14M12 5v14"/>' };
  const ic = (n, t = 20) => `<svg class="lucide" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${T[n]}</svg>`;
  const b = (a, t, c = '', i = '') => `<button type="button" class="btn ${c}" data-a="${h(a)}">${i ? ic(i) : ''}<span>${t}</span></button>`;
  const av = (p, t = 40) => `<span class="a02-av" style="width:${t}px;height:${t}px;font-size:${t * 0.42}px;background:${h(/^#[0-9a-f]{3,8}$/i.test(p.couleur) ? p.couleur : COULEURS[0])}">${h([...(p.nom || '?')][0].toUpperCase())}</span>`;
  const duree = m => m < 60 ? m + ' min' : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`, s = n => (n > 1 ? 's' : '');
  const nom = id => (etat.match.gens.find(p => p.id === id) || {}).nom || '', temps = t => { const n = Math.max(1, Math.round(t / 1000)); return n < 60 ? n + ' s' : `${Math.floor(n / 60)} min ${String(n % 60).padStart(2, '0')}`; };
  const nomAge = a => (a ? a + ' ans' : 'Tous publics');
  function carte(x) {
    const g = api.groupe(x.cle), f = fiche(g), i = g.all.find(y => y.id === x.id) || g.main, l = R.langue(i, api.categorie(i.c));
    const genres = (f.genres.length ? f.genres : api.traits(g).genres).slice(0, 3).join(', ');
    return { g, i, f, titre: i.t || g.main.t, l1: [f.mins ? duree(f.mins) : '', f.annee, f.age == null ? '' : nomAge(f.age)].filter(Boolean).join(' · '), genres, tags: [l, i.q].filter(Boolean), note: f.note ? f.note.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '' };
  }
  const affiche = (c, w) => { const u = api.url(c.f.image, w); return `<div class="a02-img"><b>${h(c.titre)}</b>${u ? `<img src="${h(u)}" alt="" decoding="async">` : ''}</div>`; };
  const tete = (t = 'Le match du canapé', d = '') => `<div class="bartitle"><button type="button" class="icon" data-a="retour" aria-label="Retour">${ic('retour', 24)}</button><h1>${t}</h1>${d}</div>`;
  const plein = (haut, bas) => `<section class="a02-plein"><div>${haut}</div><div class="a02-bas">${bas}</div></section>`;
  const gens = v => `<ul class="a02-gens">${v.gens.map(p => `<li class="${p.actif ? '' : 'parti'}">${av(p, 34)}<span>${h(p.nom)}</span><small>${!p.actif ? 'parti' : p.fini ? 'a voté' : ''}</small></li>`).join('')}</ul>`;
  const partir = v => (v.gens.filter(p => p.actif).length > R.MIN ? b('depart', 'Quelqu’un part', 'ghost', 'partir') : '');

  function ecranReglages() {
    const r = etat.reglages, sel = choisis(), l = dispo(), c = api.compte();
    const rang = (t, k, o, aide = '', non = false) => `<div class="a02-rang" role="group" aria-label="${t}"><b>${t}</b><div>${o.map(([x, y]) => `<button type="button" class="opt" data-a="regle:${k}:${x}" aria-pressed="${String(r[k]) === String(x)}"${non ? ' disabled' : ''}>${y}</button>`).join('')}</div>${aide ? `<p>${aide}</p>` : ''}</div>`;
    return tete() + `<p class="a02-intro">Huit films de votre catalogue. Chacun vote en secret, puis passe le téléphone. Un film gagne seulement si tout le monde dit oui.</p>
      <section class="sec"><h3>Qui regarde ce soir ?</h3><div class="a02-choix">${l.map(p => `<button type="button" class="chip a02-p${sel.includes(p.id) ? ' on' : ''}" data-a="gens:${h(p.id)}" aria-pressed="${sel.includes(p.id)}">${av(p, 26)}<span class="one">${h(p.nom)}</span></button>`).join('')}</div>
        <form class="a02-ajout"><input name="nom" maxlength="20" autocomplete="off" enterkeyhint="done" placeholder="Prénom d’un invité" aria-label="Prénom d’un invité"><button class="btn" type="submit">${ic('plus')}<span>Ajouter</span></button></form>
        ${etat.invites.length ? b('oublier', 'Retirer les invités', 'ghost') : ''}</section>
      <section class="sec"><h3>Vos règles</h3>
        ${rang('Temps disponible', 'duree', [[90, '1 h 30'], [105, '1 h 45'], [120, '2 h'], [0, 'Libre']], api.demo() ? 'Les durées manquent dans la démo de CSTV Web : ajoutez votre fournisseur.' : '')}
        ${rang('Âge du plus jeune', 'age', [['null', 'Adultes'], [16, '16 ans'], [12, '12 ans'], [10, '10 ans'], [0, 'Tous publics']], c ? (r.age !== null ? 'Un film sans classification connue est écarté.' : '') : 'Connectez votre compte CSTV pour utiliser l’âge conseillé.', !c)}
        ${rang('Horreur', 'horreur', [[false, 'Exclue'], [true, 'Acceptée']])}${rang('Langue', 'langue', [['fr', 'En français'], ['toutes', 'Toutes']])}
        ${rang('Années', 'epoque', [[2000, 'Depuis 2000'], [0, 'Toutes']])}${rang('Films déjà vus', 'vus', [[false, 'Exclus'], [true, 'Acceptés']], r.vus ? '' : 'D’après l’historique du profil actif.')}</section>
      <div class="a02-go">${sel.length < R.MIN ? '<p>Ajoutez au moins une deuxième personne.</p>' : ''}<button type="button" class="btn main wide" data-a="lancer"${sel.length < R.MIN ? ' disabled' : ''}><span>Commencer le match${sel.length >= R.MIN ? ' à ' + sel.length : ''}</span></button></div>`;
  }
  const ecranRecherche = () => tete() + plein(`<div class="a02-tas" aria-hidden="true"><i></i><i></i><i></i></div><h2>Je prépare vos films</h2><p role="status" class="a02-etat"></p>`, b('stop', 'Annuler', 'wide'));
  function avancer() { const z = zone && zone.querySelector('.a02-etat'); if (z && cherche) z.textContent = !cherche.vus ? 'Lecture de votre catalogue…' : `${cherche.trouves} sur ${R.TAILLE} trouvé${s(cherche.trouves)}, ${cherche.vus} fiches vérifiées`; }
  function ecranAvis() {
    const m = etat.match, r = m ? m.reglages : etat.reglages;
    return avis === 'panne' ? tete() + plein(`<h2>Durées indisponibles</h2><p>Je n’ai pas pu vérifier ${r.age !== null ? 'la durée ou l’âge' : 'la durée'} de ces films. Aucun film n’est proposé au hasard.</p>`, b('reessayer', 'Réessayer', 'main wide') + (r.age === null && !m ? b('sansduree', 'Continuer sans limite de temps', 'wide') : '') + b('avis', m ? 'Revenir au résultat' : 'Changer les règles', 'ghost wide'))
      : tete() + plein(`<h2>${m ? 'Plus d’autre film' : 'Aucun film avec ces règles'}</h2><p>${m ? 'Aucun autre film ne respecte vos règles parmi ceux vérifiés.' : 'Élargissez le temps, la langue ou les années, puis recommencez.'}</p>`, b('avis', m ? 'Revenir au résultat' : 'Changer les règles', 'main wide'));
  }
  function ecranVote(v) {
    const t = v.second ? 'Second tour' : v.tour > 1 ? 'Tour ' + v.tour : 'Premier tour';
    if (v.fermable) return tete() + plein(`<h2>${v.fermable === 'accord' ? 'Vous avez un accord' : 'Tout le monde a voté'}</h2><p>Posez le téléphone au milieu, puis découvrez le résultat ensemble.</p>${gens(v)}`, (v.retour ? b('annuler', 'Reprendre mon dernier vote', 'wide', 'annuler') : '') + b('fermer', 'Révéler le résultat', 'main wide'));
    if (!v.tenant) { const p = v.gens.find(x => x.id === v.suivant); return tete() + plein(`<p class="over">${t.toUpperCase()}</p>${av(p, 96)}<h2>Au tour de ${h(p.nom)}</h2><p>${v.gens.some(x => x.fini) ? 'Passez le téléphone. Les votes précédents ne s’affichent plus.' : `${v.total} film${s(v.total)} à départager. Personne ne verra vos réponses.`}</p>${gens(v)}`, b('prendre', 'C’est moi, je commence', 'main wide') + partir(v)); }
    if (!v.carte) { return tete() + plein(`<h2>C’est noté</h2><p>Passez le téléphone : votre dernier vote sera alors verrouillé.</p>`, (v.retour ? b('annuler', 'Reprendre mon dernier vote', 'wide', 'annuler') : '') + b('passer', 'Passer le téléphone', 'main wide', 'aller')); }
    const c = carte(v.carte);
    return tete(h(nom(v.tenant)), `<span class="a02-rg">${v.rang + 1} / ${v.total}</span>`) + `<div class="a02-pas" aria-hidden="true">${Array.from({ length: v.total }, (_, i) => `<i class="${i < v.rang ? 'on' : i === v.rang ? 'ici' : ''}"></i>`).join('')}</div>
      <article class="a02-carte" data-cle="${h(v.carte.cle)}">${affiche(c, 780)}<div class="a02-txt"><h2 class="clip">${h(c.titre)}</h2><p class="a02-meta">${c.note ? `<b>★ ${c.note}</b>` : ''}<span>${h(c.l1)}</span>${c.tags.map(x => `<i class="tag">${h(x)}</i>`).join('')}</p>${c.genres ? `<p class="dim one">${h(c.genres)}</p>` : ''}${c.f.texte ? `<p class="a02-res">${h(c.f.texte)}</p>` : ''}</div><span class="a02-tampon"></span></article>
      <div class="a02-votes"><button type="button" data-a="vote:non" class="non">${ic('non', 24)}<span>Non</span></button><button type="button" data-a="vote:peut" class="peut">${ic('peut', 24)}<span>Peut-être</span></button><button type="button" data-a="vote:oui" class="oui">${ic('oui', 24)}<span>Oui</span></button></div>
      <div class="a02-pied">${v.retour ? `<button type="button" class="btn ghost" data-a="annuler">${ic('annuler', 18)}<span>Dernier vote</span></button>` : '<span>« Non » écarte le film pour de bon.</span>'}</div>`;
  }
  function ecranAccord(v) {
    const l = v.gagnants.map(carte), c = l[0], u = api.url(c.f.fond || c.f.image, 1280);
    return `<div class="a02-fond">${u ? `<img src="${h(u)}" alt="">` : ''}</div>` + tete('') + `<section class="a02-gagne">${affiche(c, 500)}<p class="over">TOUT LE MONDE A DIT OUI</p><h2>${h(c.titre)}</h2><p class="a02-meta">${c.note ? `<b>★ ${c.note}</b>` : ''}<span>${h(c.l1)}</span>${c.tags.map(x => `<i class="tag">${h(x)}</i>`).join('')}</p>${v.temps ? `<p class="dim small">Choisi en ${temps(v.temps)}.</p>` : ''}
      <div class="a02-bas">${b('lire:0', 'Regarder', 'main wide', 'lire')}<a class="btn wide" href="${h(api.lien(c.g, c.i.id))}">Voir la fiche</a>${l.slice(1).map((x, i) => b('lire:' + (i + 1), 'Aussi unanime : ' + h(x.titre), 'wide', 'lire')).join('')}<div class="a02-duo">${b('garder', 'Garder et continuer', 'ghost')}${b('fin', 'Terminer', 'ghost')}</div></div></section>`;
  }
  let souples = { de: null, l: [] };
  function assouplir(m) { // combien de films en plus, d'après le catalogue seul
    if (souples.de === m) return souples.l; const sauf = new Set(m.vus.concat(m.vetos, m.gardes.map(g => g.cle))), n = r => eligibles(r, sauf).length, a = n(m.reglages), l = [];
    if (m.reglages.langue === 'fr') l.push(['langue', 'Accepter les autres langues', n({ ...m.reglages, langue: 'toutes' }) - a]);
    if (m.reglages.epoque) l.push(['epoque', 'Remonter avant 2000', n({ ...m.reglages, epoque: 0 }) - a]);
    souples = { de: m, l: l.filter(x => x[2] > 0), reste: a }; return souples.l;
  }
  function ecranBilan(v) {
    const m = etat.match, garde = v.gardes ? b('revoir', `Revenir ${v.gardes > 1 ? 'aux accords gardés' : 'à l’accord gardé'}`, 'wide') : '';
    if (v.candidats) return tete() + plein(`<h2>Pas encore d’accord</h2><p>${v.candidats > 1 ? `${v.candidats} films n’ont été refusés par personne.` : 'Un film n’a été refusé par personne.'} Un second tour vous tente ?</p>${gens(v)}`, b('second', 'Oui, on revote', 'main wide') + b('refuser', 'Non merci', 'wide') + garde + partir(v));
    const l = assouplir(m);
    return tete() + plein(`<h2>${v.gardes && m.refuse ? 'On continue ?' : 'Pas d’accord cette fois'}</h2><p>${souples.reste ? 'Tirez huit autres films, ou changez un seul critère.' : l.length ? 'Vous pouvez changer un seul critère.' : 'Vous avez fait le tour des films possibles.'} Les refus${m.reglages.duree ? (m.reglages.age !== null ? ', le temps et l’âge' : ' et le temps') : m.reglages.age !== null ? ' et l’âge' : ''} restent respectés.</p>${gens(v)}`,
      (souples.reste ? b('suite:', 'Voir d’autres films', 'main wide') : '') + l.map(([k, t, n]) => `<button type="button" class="set" data-a="suite:${k}"><span class="grow"><b>${t}</b><small>Jusqu’à ${n.toLocaleString('fr-FR')} film${s(n)} de plus</small></span>${ic('aller')}</button>`).join('') + garde + `<div class="a02-duo">${b('fin', 'Terminer', 'ghost')}${partir(v)}</div>`);
  }
  function ecranDepart(v) { return `<dialog class="a02-feuille" aria-label="Qui part ?"><div><i></i><h2>Qui part ?</h2><p class="dim small">Ses refus restent valables. Ses autres votes sont effacés.</p>${v.gens.filter(p => p.actif).map(p => `<button type="button" class="set" data-a="part:${h(p.id)}">${av(p, 32)}<span class="grow"><b>${h(p.nom)}</b></span></button>`).join('')}${b('rester', 'Personne', 'wide')}</div></dialog>`; }

  function dessiner(annonce) {
    if (zone) {
      const m = etat.match, v = m && R.vue(m), t = cherche ? ecranRecherche() : avis ? ecranAvis() : !m ? ecranReglages() : v.phase === 'vote' ? ecranVote(v) : v.phase === 'accord' ? ecranAccord(v) : ecranBilan(v), html = t + (depart && v ? ecranDepart(v) : '');
      if (html !== dernier) {
        dernier = html; const champ = zone.querySelector('.a02-ajout input'), garde = champ ? champ.value : '', actif = document.activeElement, a = actif && zone.contains(actif) ? actif.dataset.a || (actif === champ ? '@' : '') : '';
        zone.innerHTML = html; zone.classList.toggle('jeu', !!(m && v.phase === 'vote' && v.carte && !cherche && !avis));
        const c2 = zone.querySelector('.a02-ajout input'); if (c2 && garde) c2.value = garde;
        for (const i of zone.querySelectorAll('img')) { i.onerror = () => i.remove(); }
        const d = zone.querySelector('dialog'); if (d) { d.showModal(); d.oncancel = e => { e.preventDefault(); depart = false; dessiner(); }; }
        const cible = a === '@' ? c2 : [...zone.querySelectorAll('[data-a]')].find(x => x.dataset.a === a); if (a && !d) (cible || zone.querySelector('.btn.main') || zone.querySelector('button')).focus({ preventScroll: true });
        if (annonce) dire();
      }
      avancer();
    }
    for (const p of portes) porte(p);
  }
  function dire() { const x = zone.querySelector('h2'), z = document.querySelector('.a02-dit'); if (x && z) z.textContent = x.textContent; }
  function jouer(type, a) { const x = R.agir(etat.match, type, a); if (x === etat.match) return false; etat.match = x; garder(); dessiner(true); return true; }
  function voter(vote, sens) {
    const v = R.vue(etat.match), el = zone.querySelector('.a02-carte'); if (!v.carte) return;
    const f = el && !matchMedia('(prefers-reduced-motion:reduce)').matches ? el.cloneNode(true) : null, r = f && el.getBoundingClientRect();
    if (!jouer('voter', { id: v.tenant, vote, cle: v.carte.cle, t: Date.now() }) || !f) return;
    f.className += ' fantome ' + vote; f.setAttribute('aria-hidden', 'true'); f.querySelector('.a02-tampon').textContent = { oui: 'Oui', non: 'Non', peut: 'Peut-être' }[vote];
    Object.assign(f.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); zone.append(f);
    const n = vote === 'non' ? -1 : vote === 'oui' ? 1 : 0, w = f.animate([{ transform: sens || 'none', opacity: 1 }, { transform: n ? `translateX(${n * 115}vw) rotate(${n * 14}deg)` : 'translateY(-70vh)', opacity: 0.4 }], { duration: 240, easing: 'ease-in' }); w.onfinish = w.oncancel = () => f.remove();
  }
  const FAIRE = {
    retour() { if (cherche) stop(); api.retour(); }, regle(k, v) { etat.reglages[k] = v === 'null' ? null : v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; garder(); dessiner(); },
    gens(...x) { basculer(x.join(':')); garder(); dessiner(); }, oublier() { const l = etat.invites.map(p => p.id); etat.gens = choisis().filter(x => !l.includes(x)); etat.invites = []; garder(); dessiner(); },
    lancer: () => lancer(), stop() { stop(); dessiner(); }, reessayer: () => lancer(), avis() { avis = ''; dessiner(); }, sansduree() { etat.reglages.duree = 0; garder(); lancer(); },
    prendre: () => jouer('prendre'), passer: () => jouer('passer'), annuler: () => jouer('annuler'), fermer: () => jouer('fermer'), vote: v => voter(v),
    garder: () => jouer('garder'), revoir: () => jouer('revoir'), second: () => jouer('second'), refuser: () => jouer('refuser'), suite: c => lancer(c),
    lire(n) { const c = carte(R.vue(etat.match).gagnants[+n]); api.lire(c.g, c.i); }, fin() { etat.match = null; avis = ''; garder(); dessiner(true); scrollTo(0, 0); },
    depart() { depart = true; dessiner(); }, rester() { depart = false; dessiner(); }, part(...x) { depart = false; if (!jouer('partir', { id: x.join(':') })) dessiner(); },
  };
  function clic(ev) { const x = ev.target.closest('[data-a]'); if (!x || x.disabled || !zone.contains(x)) return; const [a, ...r] = x.dataset.a.split(':'); FAIRE[a](...r); }
  function envoi(ev) {
    ev.preventDefault(); const c = ev.target.nom, n = c.value.replace(/\s+/g, ' ').trim().slice(0, 20); if (choisis().length >= R.MAX) return api.toast('Six personnes au maximum.');
    const p = { id: 'i:' + Date.now().toString(36), nom: n || 'Invité ' + (etat.invites.length + 1), couleur: COULEURS[(dispo().length) % 6] }; const l = choisis(); etat.invites.push(p); etat.gens = l.concat(p.id); c.value = ''; garder(); dessiner();
  }
  // Glisser la carte : droite oui, gauche non, haut peut-être.
  const sens = g => { const x = Math.abs(g.dx), y = -g.dy; return x > 90 && x > y ? (g.dx > 0 ? 'oui' : 'non') : y > 110 && y > x ? 'peut' : ''; };
  function bas(ev) { const c = ev.target.closest('.a02-carte'); if (!c || ev.button || c.classList.contains('fantome')) return; geste = { c, id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; try { c.setPointerCapture(ev.pointerId); } catch { /* déjà relâché */ } }
  function bouge(ev) { const g = geste; if (!g || ev.pointerId !== g.id) return; g.dx = ev.clientX - g.x; g.dy = Math.min(0, ev.clientY - g.y); g.t = `translate(${g.dx}px,${g.dy}px) rotate(${g.dx / 24}deg)`; g.c.style.transform = g.t; const v = sens(g); g.c.classList.remove('oui', 'non', 'peut'); if (v) g.c.classList.add(v); g.c.querySelector('.a02-tampon').textContent = v ? { oui: 'Oui', non: 'Non', peut: 'Peut-être' }[v] : ''; }
  function leve(ev) { const g = geste; if (!g || ev.pointerId !== g.id) return; geste = null; const v = ev.type === 'pointerup' ? sens(g) : ''; g.c.style.transform = ''; g.c.classList.remove('oui', 'non', 'peut'); if (v) voter(v, g.t); }
  function touche(ev) {
    if (!zone || ev.ctrlKey || ev.metaKey || ev.altKey || api.occupe() || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
    const l = [...(zone.querySelector('dialog') || zone).querySelectorAll('button:not(:disabled),a[href]')], i = l.indexOf(document.activeElement), vote = zone.querySelector('.a02-votes');
    if (vote && { o: 1, n: 1, p: 1 }[ev.key]) { ev.preventDefault(); return voter({ o: 'oui', n: 'non', p: 'peut' }[ev.key]); }
    if (ev.key === 'Escape' && !depart) { ev.preventDefault(); return FAIRE.retour(); }
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key]; if (!d || !l.length) return; ev.preventDefault();
    const x = i < 0 ? (vote ? vote.querySelector('.oui') : zone.querySelector('.btn.main:not(:disabled)') || l[0]) : l[(i + d + l.length) % l.length]; x.focus(); x.scrollIntoView({ block: 'nearest' });
  }

  function monter(el) {
    zone = el; dernier = ''; const dit = document.createElement('p'); dit.className = 'a02-dit'; dit.setAttribute('aria-live', 'polite'); el.after(dit);
    el.addEventListener('click', clic); el.addEventListener('submit', envoi); el.addEventListener('pointerdown', bas); el.addEventListener('pointermove', bouge); el.addEventListener('pointerup', leve); el.addEventListener('pointercancel', leve); document.addEventListener('keydown', touche);
    if (pid !== api.pid() || !fiches) charger(); else dessiner();
  }
  function demonter() { stop(); depart = false; avis = ''; geste = null; document.removeEventListener('keydown', touche); document.querySelector('.a02-dit')?.remove(); zone = null; }
  // Le catalogue, les profils ou le profil actif ont changé.
  function suivre() { if (!zone && !portes.size) return; if (pid !== api.pid()) charger(); else if (zone && fiches) { souples.de = null; if (etat.match && !R.reprise(etat.match, c => !!api.groupe(c))) { etat.match = null; garder(); api.toast('Le catalogue a changé : le match est à refaire.'); } dessiner(); } }

  // ---------- Entrée dans l'accueil et dans Films ----------
  const portes = new Set();
  function porte(el) { const m = etat.match, v = m && pid === api.pid() ? R.vue(m) : null, t = !v ? 'À plusieurs ? Votez en secret, regardez ce qui plaît à tous.' : v.phase === 'accord' ? 'Vous avez un film pour ce soir.' : v.phase === 'bilan' ? 'Le match attend votre décision.' : `Match en cours${v.suivant ? ' : au tour de ' + v.gens.find(p => p.id === v.suivant).nom : ''}.`; const x = `<span class="a02-pic">${ic('gens', 22)}</span><span class="grow"><b>Le match du canapé</b><small>${h(t)}</small></span>${ic('aller')}`; if (el._a02 !== x) el.innerHTML = el._a02 = x; }
  function entree(el) { portes.add(el); porte(el); if (pid !== api.pid() || !fiches) charger(); }
  window.A02 = { brancher: x => { api = x; }, monter, demonter, suivre, entree, sortie: el => portes.delete(el), effacer };
})(window.A02Regles);
