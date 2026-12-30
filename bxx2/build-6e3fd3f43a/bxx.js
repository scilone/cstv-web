/* CSTV Web · essai BXX « Match » : règles pures. Aucun écran, réseau, stockage ni horloge.
   Les écrans partagés ne reçoivent que vue(e) : des totaux publics, jamais un vote nominatif ni un nombre de refus. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.BXXRegles = f(); })(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const LOT = 4, CARTES = 12, MIN = 2, MAX = 6, VOTES = ['non', 'peut-etre', 'oui'], AGES = [18, 16, 12, 10, 0];
  const REGLAGES = { minutes: 120, vf: true, vus: false, depuis: 0, envie: '' };
  const hasard = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; return (h >>> 0) / 4294967296; };

  // ---------- Règles du groupe, appliquées avant tout classement ----------
  const PREFIXE = /^\s*[[(|┃│]*\s*(VOSTFR|VOST|VFF|VFQ|VFI|VF|VO|MULTI|FR|EN|US|UK|DE|ES|IT|PT|NL|AR|TR|PL|RU|RO)\s*(?:[\])|┃│:]|[-–]\s)/i;
  const langue = (l, categorie = '') => (l || (/\bvostfr\b/i.test(categorie) ? 'VOSTFR' : (PREFIXE.exec(categorie) || [])[1]) || '').toUpperCase();
  const francais = l => !l || /^(FR|VF|VFF|VFI|VFQ|MULTI)$/.test(l);
  const minutes = t => { const m = /^(\d+):(\d+)/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : /^\d+$/.test(t || '') ? +t : 0; };
  /** L'union des contraintes : la plus stricte l'emporte toujours. */
  const regles = (gens, r, exclus = [], plafond = 18) => ({
    plafond: Math.min(plafond, ...gens.map(p => p.plafond ?? 18)), minutes: r.minutes, vf: r.vf, vus: r.vus,
    jamais: [...new Set(gens.flatMap(p => p.jamais || []))], exclus: new Set(exclus),
  });
  const version = (f, R) => (R.vf ? f.versions.find(v => francais(v.langue)) : f.versions[0]) || null;
  /** Motif de refus d'après le catalogue seul, ou chaîne vide. */
  function exclu(f, R) {
    if (f.adulte) return 'adulte';
    if (R.exclus.has(f.cle)) return 'exclu';
    if (!R.vus && f.vu) return 'vu';
    if (f.genres.some(g => R.jamais.includes(g))) return 'genre';
    return version(f, R) ? '' : 'langue';
  }
  /** Motif de refus d'après la fiche. Un âge ou une durée inconnus sont refusés dès qu'une limite s'applique. */
  function recale(f, R) {
    if (f.genres.some(g => R.jamais.includes(g))) return 'genre';
    if (R.minutes) { if (!(f.mins > 0)) return 'duree inconnue'; if (f.mins > R.minutes) return 'duree'; }
    if (R.plafond < 18) { if (f.age == null) return 'age inconnu'; if (f.age > R.plafond) return 'age'; }
    return '';
  }
  const souple = (f, r) => !(r.depuis && !(f.annee >= r.depuis)) && !(r.envie && !f.genres.includes(r.envie));

  // ---------- Classement : ce que le groupe a des chances d'aimer, avec un coup de cœur de chacun à son tour ----------
  const affinite = (p, f) => !(p.aime || []).length ? 0.5 : f.genres.some(g => p.aime.includes(g)) ? 1 : 0.1;
  function note(f, gens, graine) {
    const a = gens.map(p => affinite(p, f));
    return Math.min(...a) * 0.5 + a.reduce((x, y) => x + y, 0) / a.length * 0.4 + (f.note >= 9.6 ? 5 : f.note || 4.5) * 0.06 + (f.reco ? 0.25 : 0) + (f.top ? 0.25 : 0) + (f.favori ? 0.2 : 0) + (f.annee >= 2005 ? 0.1 : 0) - (f.image ? 0 : 0.7) + 0.5 * hasard(graine + f.cle);
  }
  function classer(films, gens, graine) {
    const tous = films.map(f => [note(f, gens, graine), f]).sort((a, b) => b[0] - a[0] || (a[1].cle < b[1].cle ? -1 : 1)).map(x => x[1]);
    const coeurs = gens.filter(p => (p.aime || []).length).map(p => tous.filter(f => affinite(p, f) === 1)).filter(l => l.length);
    if (!coeurs.length) return tous;
    const pris = new Set(), l = [], i = [0, ...coeurs.map(() => 0)];
    const suivant = (s, k) => { while (i[k] < s.length && pris.has(s[i[k]].cle)) i[k]++; return s[i[k]]; };
    for (let n = 0; l.length < tous.length; n++) {
      const k = n % 3 === 2 ? 1 + ((n / 3 | 0) % coeurs.length) : 0, f = (k && suivant(coeurs[k - 1], k)) || suivant(tous, 0);
      pris.add(f.cle); l.push(f);
    }
    return l;
  }

  // ---------- Déroulé ----------
  const copie = x => JSON.parse(JSON.stringify(x));
  function creer({ gens, reglages, mode = 'passe', graine, plafond = 18 }) {
    if (gens.length < MIN || gens.length > MAX) return null;
    return { v: 1, graine, mode, plafond, gens: copie(gens), reglages: { ...REGLAGES, ...reglages }, phase: 'vote', films: {}, paquet: [], votes: {}, votes2: {}, ecartes: [], trio: [], accords: {}, pile: [],
      lot: 0, actif: gens[0].id, relais: null, stop: false, cible: null, gagnant: null, impasse: null };
  }
  const ids = e => e.gens.map(p => p.id), film = (e, c) => e.films[c];
  const vote = (e, c, p, t = 1) => ((t === 2 ? e.votes2 : e.votes)[c] || {})[p];
  const enLice = e => e.paquet.filter(c => !e.ecartes.includes(c));
  const lotCourant = e => e.paquet.slice(e.lot * LOT, (e.lot + 1) * LOT).filter(c => !e.ecartes.includes(c));
  /** Titres déjà montrés : ils ne reviennent pas dans la sélection suivante. */
  const montres = e => [...new Set([...e.ecartes, ...Object.keys(e.votes), ...Object.keys(e.votes2)])];

  /** films : fiches déjà vérifiées contre toutes les règles, dans l'ordre de présentation. */
  function servir(e, films) {
    const deja = new Set(montres(e)), l = films.filter(f => !deja.has(f.cle)).slice(0, CARTES);
    for (const f of l) e.films[f.cle] = copie(f);
    Object.assign(e, { paquet: l.map(f => f.cle), lot: 0, stop: false, pile: [], cible: null, gagnant: null, impasse: null, trio: [], accords: {}, votes2: {}, relais: null });
    e.phase = l.length ? 'vote' : 'impasse';
    if (!l.length) e.impasse = 'vide'; else if (e.mode === 'passe') e.relais = e.actif = ids(e)[0];
    return e;
  }
  function carte(e, p = e.actif) {
    if (e.phase === 'tour2') return e.accords[p] ? e.trio.find(c => !vote(e, c, p, 2)) || null : null;
    if (e.phase !== 'vote' || e.stop) return null;
    return (e.mode === 'passe' ? lotCourant(e) : enLice(e)).find(c => !vote(e, c, p)) || null;
  }
  function voter(e, v) {
    const c = carte(e), t = e.phase === 'tour2' ? 2 : 1; if (!c || e.relais || !VOTES.includes(v)) return null;
    ((t === 2 ? e.votes2 : e.votes)[c] ||= {})[e.actif] = v; e.pile.push([t, c]); return c;
  }
  const peutAnnuler = e => !e.relais && e.pile.length > 0 && ['vote', 'tour2', 'depouillement'].includes(e.phase);
  function annuler(e) {
    if (!peutAnnuler(e)) return null;
    const [t, c] = e.pile.pop(), o = t === 2 ? e.votes2 : e.votes; delete o[c][e.actif]; if (!Object.keys(o[c]).length) delete o[c];
    e.phase = t === 2 ? 'tour2' : 'vote'; e.cible = null; e.stop = false; return c;
  }

  // Essai seul : les autres votent après la personne qui tient le téléphone, de façon reproductible.
  function voteSimule(p, f, graine, tour = 1) {
    const g = f.genres[0] || '', a = ((p.aime || []).length ? (affinite(p, f) === 1 ? 0.78 : 0.3) : 0.4 + 0.5 * hasard(graine + p.id + g)) + (hasard(graine + p.id + f.cle) - 0.5) * 0.5 + (tour === 2 ? 0.15 : 0);
    return a >= 0.55 ? 'oui' : a >= 0.3 ? 'peut-etre' : 'non';
  }
  function simuler(e) {
    if (e.mode !== 'seul') return;
    for (const p of e.gens) if (p.id !== e.actif) {
      if (e.phase === 'vote') for (const c of enLice(e)) if (vote(e, c, e.actif) && !vote(e, c, p.id)) e.votes[c][p.id] = voteSimule(p, film(e, c), e.graine);
      if (e.phase === 'tour2' && e.actif in e.accords) { e.accords[p.id] = true; for (const c of e.trio) if (vote(e, c, e.actif, 2) && !vote(e, c, p.id, 2)) e.votes2[c][p.id] = voteSimule(p, film(e, c), e.graine, 2); }
    }
  }
  const unanime = (e, c, t) => ids(e).every(p => vote(e, c, p, t) === 'oui'), sansVeto = (e, c, t) => ids(e).every(p => vote(e, c, p, t) !== 'non');
  const nbOui = (e, c, t) => ids(e).filter(p => vote(e, c, p, t) === 'oui').length;
  const vise = (e, cible) => { e.cible = cible; e.phase = 'depouillement'; return true; };

  function evaluer(e) {
    if (e.mode !== 'seul') return false; // à plusieurs, rien n'est dépouillé avant la validation du dernier votant
    simuler(e);
    if (e.phase === 'vote') { const c = enLice(e).find(x => unanime(e, x, 1)); return c ? vise(e, { type: 'accord', cle: c }) : !carte(e) && vise(e, { type: 'fin' }); }
    return e.phase === 'tour2' && e.actif in e.accords && !carte(e) && vise(e, { type: 'tour2' });
  }
  /** À plusieurs : valider verrouille ses votes, puis passe le téléphone ou lance le dépouillement. */
  function valider(e, conclut = false) {
    if (e.mode !== 'passe' || e.relais || carte(e)) return false;
    if (e.phase === 'tour2') {
      if (!(e.actif in e.accords)) return false;
      e.pile = []; const p = ids(e).find(q => !(q in e.accords) || (e.accords[q] && e.trio.some(c => !vote(e, c, q, 2))));
      if (p) e.relais = e.actif = p; else vise(e, { type: 'tour2' }); return true;
    }
    if (e.phase !== 'vote') return false;
    e.pile = []; const p = ids(e).find(q => lotCourant(e).some(c => !vote(e, c, q)));
    if (p) { e.relais = e.actif = p; return true; }
    const c = enLice(e).find(x => unanime(e, x, 1));
    if (c) return vise(e, { type: 'accord', cle: c });
    if (conclut) e.stop = true; lotSuivant(e); return true;
  }
  /** Vrai si la validation en cours est la dernière du tour. Ne dépend d'aucun vote. */
  const dernier = e => e.mode === 'passe' && e.phase === 'vote' && ids(e).every(q => q === e.actif || lotCourant(e).every(c => vote(e, c, q)));
  const resteApres = e => e.paquet.length > (e.lot + 1) * LOT;
  function lotSuivant(e) {
    do e.lot++; while (e.lot * LOT < e.paquet.length && !lotCourant(e).length);
    if (e.stop || e.lot * LOT >= e.paquet.length) vise(e, { type: 'fin' }); else { e.phase = 'vote'; e.relais = e.actif = ids(e)[0]; }
  }
  function conclure(e) { if (e.mode === 'seul' && e.phase === 'vote' && e.pile.length) { e.stop = true; evaluer(e); } return e.stop; }
  /** Trois titres au plus, sans aucun « Non ». Les titres que personne n'a vus peuvent compléter. */
  function finalistes(e) {
    const vus = enLice(e).filter(c => ids(e).every(p => vote(e, c, p)) && sansVeto(e, c, 1)).sort((a, b) => nbOui(e, b, 1) - nbOui(e, a, 1));
    return [...vus, ...enLice(e).filter(c => !e.votes[c])].slice(0, 3);
  }
  function reveler(e) {
    const c = e.cible; if (e.phase !== 'depouillement' || !c) return e;
    e.pile = []; e.cible = null;
    const gagne = (cle, type, tour) => { e.phase = type === 'unanime' ? 'accord' : 'compromis'; e.gagnant = { cle, type, tour }; }, bloque = r => { e.phase = 'impasse'; e.impasse = r; };
    if (c.type === 'accord') gagne(c.cle, 'unanime', 1);
    else if (c.type === 'fin') {
      e.trio = finalistes(e); if (!e.trio.length) { bloque('sans-accord'); return e; }
      Object.assign(e, { phase: 'tour2', accords: {}, votes2: {}, stop: false }); if (e.mode === 'passe') e.relais = e.actif = ids(e)[0];
    } else if (ids(e).some(p => !e.accords[p])) bloque('sans-second-tour');
    else {
      const l = e.trio.filter(x => !e.ecartes.includes(x)), u = l.find(x => unanime(e, x, 2)), k = l.filter(x => sansVeto(e, x, 2)).sort((a, b) => nbOui(e, b, 2) - nbOui(e, a, 2))[0];
      if (u) gagne(u, 'unanime', 2); else if (k) gagne(k, 'compromis', 2); else bloque('sans-accord');
    }
    return e;
  }
  const consentir = (e, ok) => { if (e.phase === 'tour2' && !e.relais && !(e.actif in e.accords)) e.accords[e.actif] = !!ok; };
  const confirmer = e => { e.relais = null; };
  /** « Autre proposition » : le titre sort de la soirée pour tout le monde. */
  function autre(e) {
    if (!e.gagnant) return e;
    const t = e.gagnant.tour; e.ecartes.push(e.gagnant.cle); e.gagnant = null;
    if (t === 2) { vise(e, { type: 'tour2' }); return reveler(e); }
    const c = enLice(e).find(x => unanime(e, x, 1)); e.phase = 'vote';
    if (c) vise(e, { type: 'accord', cle: c }); else if (e.mode === 'passe') lotSuivant(e); else evaluer(e);
    return e;
  }
  /** Au rechargement, personne ne retombe sur les cartes d'un autre et rien n'est plus annulable. */
  function reprise(e, existe) {
    try {
      if (!e || e.v !== 1 || !['vote', 'tour2', 'depouillement', 'accord', 'compromis', 'impasse'].includes(e.phase)) return null;
      e = copie(e); if (!e.paquet.concat(e.trio).every(existe)) return null;
      if (e.mode === 'passe' && ['vote', 'tour2'].includes(e.phase)) { e.relais = e.actif; e.pile = []; }
      return e;
    } catch { return null; }
  }
  /** Seule matière des écrans que tout le monde peut regarder. Décliner le second tour compte comme avoir fini, pour ne trahir personne. */
  function vue(e) {
    const t2 = e.phase === 'tour2' || e.cible?.type === 'tour2', n = e.gens.length, l = e.mode === 'passe' && !t2 ? lotCourant(e) : enLice(e);
    return { phase: e.phase, mode: e.mode, tour: t2 ? 2 : 1, lot: e.lot, relais: e.relais, impasse: e.impasse, gens: e.gens.map(p => ({ id: p.id, nom: p.nom, couleur: p.couleur })), trio: t2 ? [...e.trio] : [],
      deposes: t2 ? ids(e).reduce((s, p) => s + (!(p in e.accords) ? 0 : e.accords[p] ? 1 + e.trio.filter(c => vote(e, c, p, 2)).length : e.trio.length + 1), 0) : l.reduce((s, c) => s + Object.keys(e.votes[c] || {}).length, 0),
      attendus: t2 ? (e.trio.length + 1) * n : l.length * n, gagnant: ['accord', 'compromis'].includes(e.phase) ? { ...e.gagnant } : null };
  }
  return { LOT, CARTES, MIN, MAX, AGES, REGLAGES, hasard, langue, francais, minutes, regles, version, exclu, recale, souple, classer, creer, servir, montres, carte, voter, peutAnnuler, annuler, voteSimule, evaluer, valider, dernier, resteApres, conclure, reveler, consentir, confirmer, autre, reprise, vue, vote, unanime, sansVeto };
});

/* CSTV Web · essai BXX « Match » : écrans ajoutés à la copie de l'app.
   Lit le catalogue, les fiches et les profils que l'app a déjà. N'écrit que dans la base « cstv-bxx2-web », jamais dans le compte. */
(function (R) {
  'use strict';
  const BASE = 'cstv-bxx2-web', PAQUET = 20, ESSAIS = 120, SEULS = 36, FICHES = 800, QUINZAINE = 12096e5;
  const COULEURS = ['#ff9f6e', '#7bdcb5', '#8ab6ff', '#f7b6d8', '#ffd76a', '#c7a6ff'], ROLES = [['Karim'], ['Maud', 'Comédie', 'Romance'], ['Sacha', 'Science-fiction', 'Action'], ['Lou', 'Policier', 'Thriller'], ['Théo']];
  let api, zone = null, pid = null, A = neuf(), fiches = null, tache = null, avis = null, feuille = null, geste = null, vuHtml = '', minuterie = 0, leve = false, ecrit = Promise.resolve();
  const portes = new Set();
  function neuf() { return { v: 1, reglages: null, choisis: null, invites: [], gens: {}, exclus: [], mode: 'passe', soiree: null }; }
  const h = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), pl = (n, m) => `${n.toLocaleString('fr-FR')} ${m}${n > 1 ? 's' : ''}`;
  const calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  // ---------- Base propre à l'essai ----------
  function base(mode, f) {
    return new Promise((ok, no) => {
      const q = indexedDB.open(BASE, 1); q.onupgradeneeded = () => q.result.createObjectStore('bxx'); q.onerror = () => no(q.error);
      q.onsuccess = () => { const d = q.result, t = d.transaction('bxx', mode), r = f(t.objectStore('bxx')); t.oncomplete = () => { d.close(); ok(r && r.result); }; t.onabort = t.onerror = () => { d.close(); no(t.error); }; };
    });
  }
  const cle = p => 'profil:' + (p || 'appareil');
  function garder() { const x = JSON.parse(JSON.stringify(A)), k = cle(pid); ecrit = ecrit.then(() => base('readwrite', s => s.put(x, k))).catch(() => api.toast('Stockage plein : la soirée n’est pas enregistrée.')); }
  function garderFiches() { fiches = Object.fromEntries(Object.entries(fiches).sort((a, b) => b[1].at - a[1].at).slice(0, FICHES)); const x = { ...fiches }; ecrit = ecrit.then(() => base('readwrite', s => s.put(x, 'fiches'))).catch(() => {}); }
  async function charger() {
    const p = api.pid(); arreter(); pid = p; A = neuf(); avis = feuille = null; vuHtml = ''; leve = false; dessiner();
    let x = null; try { await ecrit; if (!fiches) { const f = await base('readonly', s => s.get('fiches')) || {}; fiches = Object.fromEntries(Object.entries(f).filter(([, y]) => Date.now() - y.at < QUINZAINE)); } x = await base('readonly', s => s.get(cle(p))); } catch { fiches ??= {}; }
    if (p !== api.pid() || p !== pid) return;
    if (x && x.v === 1) { A = { ...neuf(), ...x }; A.soiree = R.reprise(A.soiree, c => !!api.groupe(c)); }
    dessiner(); suite();
  }
  function effacer() { arreter(); A = neuf(); fiches = {}; pid = null; avis = feuille = null; return ecrit.then(() => base('readwrite', s => s.clear())).catch(() => {}); }

  // ---------- Films du vrai catalogue ----------
  function fiche(g) { // ce que l'app sait déjà, complété par ce que l'essai a appris
    const x = api.fiche(g) || {}, y = fiches[g.key] || {}, m = g.main;
    return { mins: x.mins || y.mins || 0, age: x.age ?? y.age ?? null, genres: [...new Set([...api.traits(g).genres, ...api.genres((x.genres || y.genres || []).join(' , '))])], image: api.image(g) || y.image || '', fond: x.bg || y.fond || m.bg || '', texte: x.plot || y.texte || m.plot || '', note: x.r || y.note || m.r || 0, annee: +(m.y || x.y || y.annee) || 0, lu: !!x.id || !!y.lu };
  }
  function apprendre(g, x) { fiches[g.key] = { ...fiches[g.key], ...Object.fromEntries(Object.entries(x).filter(([, v]) => v != null && v !== '')), at: Date.now() }; }
  const langueDe = i => R.langue(i.l, api.categorie(i.c));
  const film = g => ({ cle: g.key, titre: g.main.t, adulte: api.adulte(g), vu: api.vu(g), versions: g.all.map(i => ({ id: i.id, langue: langueDe(i), q: i.q })), ...fiche(g) });
  const plafondMoi = () => { const m = profils().find(p => p.id === moi()); return m ? m.max : 18; };
  function possibles(gens, r, sauf = []) {
    const K = R.regles(gens, r, [...A.exclus, ...sauf], plafondMoi()), reco = new Set(api.recos()), top = new Set(api.tops()), fav = new Set(api.favoris()), l = [];
    for (const g of api.films()) { const f = film(g); if (R.exclu(f, K) || !R.souple(f, r)) continue; f.reco = reco.has(g); f.top = top.has(g); f.favori = fav.has(g); l.push(f); }
    return l;
  }
  /** Vérifie la vraie durée et le vrai âge des mieux classés, paquet par paquet. */
  async function chercher(gens, r, sauf, graine, T) {
    const K = R.regles(gens, r, [], plafondMoi()), strict = K.minutes || K.plafond < 18, tous = R.classer(possibles(gens, r, sauf), gens, graine), pris = [];
    let essais = 0, seuls = 0, inconnus = 0, pannes = 0;
    for (let i = 0; i < tous.length && essais < ESSAIS && pris.length < R.CARTES; i += PAQUET) {
      const lot = tous.slice(i, i + PAQUET).map(f => api.groupe(f.cle)).filter(Boolean); essais += lot.length;
      const aLire = lot.filter(g => !fiche(g).lu);
      if (aLire.length && api.compte()) {
        try { (await api.lot(aLire)).forEach((x, j) => { if (x) apprendre(aLire[j], { lu: true, mins: x.mins, age: x.age, genres: x.genres, texte: x.plot, fond: x.bg, image: x.img, note: x.r, annee: x.y }); else if (x === null) apprendre(aLire[j], { lu: true }); }); } catch { pannes++; }
        if (T.fin) return null;
      }
      if (K.minutes && !api.demo()) { // sans durée connue de CSTV : la fiche du fournisseur, trois à la fois
        const sans = lot.filter(g => { const f = fiche(g); return !f.mins && !fiches[g.key]?.vide && !R.recale({ ...f, mins: 1 }, K); }).slice(0, SEULS - seuls); seuls += sans.length; let k = 0;
        await Promise.all([0, 1, 2].map(async () => { while (k < sans.length && !T.fin) { const g = sans[k++]; try { const x = await api.info(R.version(film(g), K).id), m = R.minutes(x.dur); apprendre(g, m ? { mins: m, genres: (x.genre || '').split(/[,/]/), texte: x.plot, fond: x.bg, annee: x.y } : { vide: true }); } catch { pannes++; } } }));
        if (T.fin) return null;
      }
      for (const g of lot) { const f = film(g), m = strict || f.genres.length ? R.recale(f, K) : ''; if (/inconnu/.test(m)) inconnus++; else if (!m && R.souple(f, r)) pris.push({ cle: f.cle, titre: f.titre, annee: f.annee, genres: f.genres, note: f.note, mins: f.mins, age: f.age, id: R.version(f, K).id }); }
      T.n = Math.min(R.CARTES, pris.length); T.vus = essais; avancer();
    }
    garderFiches(); return { films: pris.slice(0, R.CARTES), total: tous.length, essais, inconnus, pannes };
  }
  const arreter = () => { if (tache) tache.fin = true; tache = null; clearTimeout(minuterie); minuterie = 0; };
  async function lancer(change) {
    if (tache) return;
    const e = A.soiree, gens = e ? e.gens : groupe(), r = { ...(e ? e.reglages : reglages()), ...change }, T = tache = { n: 0, vus: 0, fin: false }, graine = e ? e.graine : Date.now().toString(36);
    avis = null; dessiner(); await new Promise(f => setTimeout(f, 40)); let x;
    try { x = await chercher(gens, r, e ? R.montres(e) : [], graine, T); } catch { x = { films: [], pannes: 1, inconnus: 0, essais: 0 }; }
    if (T.fin || tache !== T) return; tache = null; if (!x) return dessiner();
    if (!x.films.length) avis = { type: x.essais && x.inconnus >= x.essais * 0.6 || x.pannes ? 'inconnu' : 'vide', r, gens };
    else { const n = e || R.creer({ gens, reglages: r, mode: A.mode, graine }); n.reglages = r; A.soiree = R.servir(n, x.films); leve = false; }
    garder(); dessiner(true);
  }

  // ---------- Le groupe ----------
  const moi = () => (api.moi() ? 'p:' + api.moi().profile : 'moi');
  function profils() {
    const l = api.profils().map((p, i) => ({ id: 'p:' + p.id, nom: p.name, couleur: p.color || COULEURS[i % 6], max: p.age != null ? p.age : p.child ? 0 : 18, su: p.age != null || !p.child }));
    if (!l.length) l.push({ id: moi(), nom: (api.moi() && api.moi().name) || 'Vous', couleur: (api.moi() && api.moi().color) || COULEURS[0], max: 18, su: true }); return l;
  }
  const tous = () => [...profils(), ...A.invites.map(p => ({ ...p, max: 18, su: true })), ...(A.mode === 'seul' ? ROLES.map(([nom, ...aime], i) => ({ id: 's:' + i, nom, couleur: COULEURS[(i + 1) % 6], max: 18, su: true, simule: true, aime })) : [])];
  function choisis() {
    const l = tous().map(p => p.id), m = l.includes(moi()) ? moi() : l[0]; let c = (A.choisis || [m]).filter(x => l.includes(x));
    if (A.mode === 'seul') { c = [m, ...c.filter(x => x.startsWith('s:'))]; if (c.length < 2) c.push('s:0', 's:1'); } return c.slice(0, R.MAX);
  }
  /** Un profil limité garde au moins sa limite. Un âge inconnu ici se règle à la main, sauf sur un profil actif limité. */
  const bride = p => (p.su || plafondMoi() < 18 ? p.max : 18);
  const reglee = p => { const g = A.gens[p.id] || {}; return { id: p.id, nom: p.nom, couleur: p.couleur, plafond: Math.min(g.plafond ?? p.max, bride(p)), aime: g.aime || p.aime || [], jamais: g.jamais || [], ...(p.simule ? { simule: true } : {}) }; };
  const groupe = () => { const l = tous(); return choisis().map(id => reglee(l.find(p => p.id === id))); };
  const reglages = () => ({ ...R.REGLAGES, vf: api.vf(), ...A.reglages });

  // ---------- Dessin ----------
  const T = { retour: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', fermer: '<path d="M18 6 6 18M6 6l12 12"/>', non: '<path d="M18 6 6 18M6 6l12 12"/>', peut: '<path d="M4 12c2.7-4 5.3-4 8 0s5.3 4 8 0"/>', oui: '<path d="M12 20.5S4 15.6 4 9.7A4.3 4.3 0 0 1 12 7.5a4.3 4.3 0 0 1 8 2.2c0 5.9-8 10.8-8 10.8z"/>', annuler: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', lire: '<path d="M6 4.5v15l13-7.5z" fill="currentColor"/>', aller: '<path d="m9 18 6-6-6-6"/>', plus: '<path d="M5 12h14M12 5v14"/>', match: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M2.5 5.5 4 4M21.5 5.5 20 4"/>' };
  const ic = (n, t = 20) => `<svg class="lucide" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${T[n]}</svg>`;
  const b = (a, t, c = '', i = '') => `<button type="button" class="btn ${c}" data-a="${h(a)}">${i ? ic(i) : ''}<span>${t}</span></button>`;
  const av = (p, t = 40) => `<span class="bxx-av" style="width:${t}px;height:${t}px;font-size:${Math.round(t * 0.42)}px;background:${h(/^#[0-9a-f]{3,8}$/i.test(p.couleur) ? p.couleur : COULEURS[0])}">${h(([...(p.nom || '?')][0] || '?').toUpperCase())}</span>`;
  const duree = m => (m < 60 ? m + ' min' : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`), nomAge = a => (a >= 18 ? 'Adultes' : a ? `Jusqu’à ${a} ans` : 'Tous publics');
  const finVers = m => { const d = new Date(Date.now() + m * 6e4); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };
  const ampoules = (part, tourne) => { let s = ''; for (let i = 0; i < 44; i++) { const [x, y] = i < 9 ? [i * 100 / 9, 0] : i < 22 ? [100, (i - 9) * 100 / 13] : i < 31 ? [100 - (i - 22) * 100 / 9, 100] : [0, 100 - (i - 31) * 100 / 13]; s += `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--i:${i % 4}"${i < part * 44 ? ' class="on"' : ''}></i>`; } return `<div class="bxx-amp${tourne ? ' tourne' : ''}" aria-hidden="true">${s}</div>`; };
  function carte(c) {
    const e = A.soiree, s = e.films[c], g = api.groupe(c), f = fiche(g), i = g.all.find(x => x.id === s.id) || g.main, l = langueDe(i);
    return { g, i, f, s, titre: i.t || s.titre, ligne: [f.annee || '', s.mins ? duree(s.mins) : '', s.age == null ? '' : s.age ? 'Dès ' + s.age + ' ans' : 'Tous publics'].filter(Boolean).join(' · '), genres: s.genres.slice(0, 3).join(', '), tags: [l, i.q].filter(Boolean) };
  }
  const affiche = (c, w = 500) => { const u = api.url(c.f.image, w); return `<div class="bxx-aff"><b>${h(c.titre)}</b>${u ? `<img src="${h(u)}" alt="" decoding="async" draggable="false">` : ''}</div>`; };
  const meta = c => `<p class="bxx-meta">${c.f.note ? `<b>★ ${c.f.note.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</b>` : ''}<span>${h(c.ligne)}</span>${c.tags.length ? `<span class="bxx-tags">${c.tags.map(x => `<i class="tag">${h(x)}</i>`).join('')}</span>` : ''}</p>`;
  const barre = (t = '', d = '') => `<div class="bxx-barre"><button type="button" class="icon" data-a="quitter" aria-label="Quitter le match, la soirée reste enregistrée">${ic('fermer', 24)}</button><h1>${t}</h1>${d}</div>`;
  const scene = (o, haut, bas) => `${barre(o.t, o.d)}<section class="bxx-scene ${o.c || ''}">${o.amp || ''}<div class="bxx-mil">${haut}</div><div class="bxx-bas">${bas}</div></section>`;
  const resume = p => [p.plafond < 18 ? nomAge(p.plafond) : '', p.aime.length ? 'Envie : ' + p.aime.join(', ') : '', p.jamais.length ? 'Jamais : ' + p.jamais.join(', ') : ''].filter(Boolean).join(' · ') || (p.simule ? 'Goûts au hasard' : 'Aucune règle');

  function salon() {
    const r = reglages(), g = groupe(), l = tous(), sel = choisis(), seul = A.mode === 'seul', n = sel.length;
    const rang = (t, k, o, aide = '') => `<div class="bxx-rang" role="group" aria-label="${t}"><b>${t}</b><div>${o.map(([x, y]) => `<button type="button" class="opt" data-a="regle:${k}:${x}" aria-pressed="${String(r[k]) === String(x)}">${y}</button>`).join('')}</div>${aide ? `<p>${aide}</p>` : ''}</div>`;
    const chips = l.filter(p => (seul ? p.simule || p.id === sel[0] : !p.simule));
    return `<div class="bartitle"><button type="button" class="icon" data-a="retour" aria-label="Retour">${ic('retour', 24)}</button><h1>Match</h1></div>
      <div class="bxx-une"><h2>On regarde quoi ce soir ?</h2><p>Chacun vote en secret sur votre catalogue. Seul l’accord s’affiche.</p></div>
      <div class="bxx-rang modes" role="group" aria-label="Façon de jouer"><div>${[['passe', 'On se passe le téléphone'], ['seul', 'J’essaie seul']].map(([x, y]) => `<button type="button" class="opt" data-a="mode:${x}" aria-pressed="${A.mode === x}">${y}</button>`).join('')}</div></div>
      <section class="sec"><h3>${seul ? 'Avec qui ? Ces personnes sont simulées' : 'Qui regarde ?'}</h3><div class="bxx-choix">${chips.map(p => `<button type="button" class="chip${sel.includes(p.id) ? ' on' : ''}" data-a="gens:${h(p.id)}" aria-pressed="${sel.includes(p.id)}"${seul && !p.simule ? ' disabled' : ''}>${av(p, 26)}<span class="one">${h(p.nom)}</span></button>`).join('')}</div>
        ${seul ? '' : `<form class="bxx-ajout"><input name="nom" maxlength="20" autocomplete="off" enterkeyhint="done" placeholder="Prénom d’un invité" aria-label="Prénom d’un invité"><button class="btn" type="submit">${ic('plus')}<span>Ajouter</span></button></form>`}
        <div class="bxx-liste">${g.map(p => `<button type="button" class="set" data-a="regler:${h(p.id)}" aria-label="Régler ${h(p.nom)} : ${h(resume(p))}">${av(p, 34)}<span class="grow"><b class="one">${h(p.nom)}</b><small>${h(resume(p))}</small></span>${ic('aller')}</button>`).join('')}</div></section>
      <section class="sec"><h3>Ce soir</h3>
        ${rang('Temps disponible', 'minutes', [[90, '1 h 30'], [120, '2 h'], [150, '2 h 30'], [0, 'Libre']])}
        ${rang('Langue', 'vf', [[true, 'En français'], [false, 'Toutes']])}
        ${rang('Époque', 'depuis', [[0, 'Toutes'], [2000, 'Depuis 2000'], [2015, 'Depuis 2015']])}
        ${rang('Films déjà vus', 'vus', [[false, 'Sans'], [true, 'Avec']], 'D’après l’historique du profil actif.')}
        ${A.exclus.length ? `<div class="bxx-ligne"><span>${pl(A.exclus.length, 'film')} à ne plus proposer</span>${b('oublier', 'Tout réautoriser', 'txt')}</div>` : ''}</section>
      <div class="bxx-go">${n < R.MIN ? '<p>Ajoutez au moins une deuxième personne.</p>' : ''}<button type="button" class="btn main wide" data-a="lancer"${n < R.MIN ? ' disabled' : ''}><span>Commencer${n >= R.MIN ? ' à ' + n : ''}</span></button></div>`;
  }
  const ecranCherche = () => scene({ amp: ampoules(1, true) }, `<h2>On prépare vos films</h2><p class="bxx-etat" role="status"></p>`, b('stop', 'Annuler', 'wide'));
  function avancer() { const z = zone && zone.querySelector('.bxx-etat'); if (z && tache) z.textContent = !tache.vus ? 'Lecture de votre catalogue…' : `${pl(tache.n, 'film')} sur ${R.CARTES}, ${pl(tache.vus, 'fiche')} vérifiée${tache.vus > 1 ? 's' : ''}`; }
  function ecranAvis() {
    const { r, gens } = avis, k = R.regles(gens, r, [], plafondMoi()), retour = b('avis', A.soiree ? 'Revenir à la soirée' : 'Changer les règles', 'wide');
    if (avis.type === 'inconnu') return scene({}, `<h2>${k.plafond < 18 && k.minutes ? 'Âges et durées introuvables' : k.plafond < 18 ? 'Âges introuvables' : 'Durées introuvables'}</h2><p>Impossible de vérifier ces films pour le moment. Aucun n’est proposé au hasard.</p>`, b('reessayer', 'Réessayer', 'main wide') + (k.plafond === 18 && !A.soiree ? b('libre', 'Continuer sans limite de temps', 'wide') : '') + retour);
    return scene({}, `<h2>Aucun film ne remplit tous vos critères</h2><p>${stricte(gens, r)}</p>`, elargir(gens, r, A.soiree ? R.montres(A.soiree) : []) + retour);
  }
  const stricte = (gens, r) => { const k = R.regles(gens, r, [], plafondMoi()), l = [k.plafond < 18 ? nomAge(k.plafond).toLowerCase() : '', k.minutes ? duree(k.minutes) + ' max' : '', k.jamais.length ? 'sans ' + k.jamais.join(', ').toLowerCase() : ''].filter(Boolean); return l.length ? `Vos règles ne bougent pas : ${h(l.join(' · '))}.` : 'Vous pouvez élargir un critère.'; };
  let compte = { k: '' };
  function elargir(gens, r, sauf) { // seuls la langue et l'époque peuvent s'ouvrir, une à la fois
    const k = JSON.stringify([gens, r, sauf.length, A.exclus.length, api.films().length]);
    if (compte.k !== k) { const n = x => possibles(gens, x, sauf).length, base0 = n(r), l = []; if (r.depuis) l.push(['depuis', 'Accepter toutes les époques', n({ ...r, depuis: 0 }) - base0]); if (r.vf) l.push(['vf', 'Accepter toutes les langues', n({ ...r, vf: false }) - base0]); compte = { k, base0, l: l.filter(x => x[2] > 0) }; }
    return compte.l.map(([c, t, n]) => `<button type="button" class="set" data-a="elargir:${c}"><span class="grow"><b>${t}</b><small>Jusqu’à ${pl(n, 'film')} de plus</small></span>${ic('aller')}</button>`).join('');
  }
  const nom = id => (A.soiree.gens.find(p => p.id === id) || {}).nom || '';
  const pastilles = v => `<ul class="bxx-gens">${v.gens.map(p => `<li${p.id === v.relais ? ' class="la"' : ''}>${av(p, 38)}<span class="one">${h(p.nom)}</span></li>`).join('')}</ul>`;

  function jeu() {
    const e = A.soiree, v = R.vue(e), amp = ampoules(v.attendus ? v.deposes / v.attendus : 0);
    if (v.phase === 'depouillement') return v.mode === 'passe'
      ? scene({ amp: ampoules(1, true), c: 'rideau' }, `<h2>Les votes sont complets</h2><p>Posez le téléphone au milieu, que tout le monde voie.</p>${pastilles(v)}`, b('reveler', 'Lever le rideau', 'main wide'))
      : scene({ amp: ampoules(1, true), c: 'rideau' }, '<h2>Et ce soir, on regarde…</h2>', R.peutAnnuler(e) ? b('annuler', 'Reprendre mon dernier vote', 'ghost', 'annuler') : '');
    if (v.phase === 'accord' || v.phase === 'compromis') return verdict(e, v);
    if (v.phase === 'impasse') return impasse(e);
    if (v.relais) { const p = v.gens.find(x => x.id === v.relais), debut = !v.deposes && v.gens[0].id === p.id;
      return scene({ amp, c: 'relais' }, `${av(p, 104)}<h2>${v.tour === 2 ? 'Second tour, ' : 'À toi, '}${h(p.nom)}</h2><p>${v.tour === 2 && debut ? 'Pas encore d’accord. Trois films au plus n’ont été refusés par personne.' : debut && v.lot ? 'Pas encore d’accord. On continue avec d’autres films.' : 'Prends le téléphone. Personne ne verra tes réponses.'}</p>${pastilles(v)}`, b('confirmer', 'C’est moi', 'main wide') + b('arreter', 'Arrêter la soirée', 'ghost')); }
    if (v.phase === 'tour2' && !(e.actif in e.accords)) return scene({ t: h(nom(e.actif)) }, `<h2>Un second tour ?</h2><p>${v.trio.length > 1 ? `Ces ${v.trio.length} films n’ont été refusés par personne.` : 'Ce film n’a été refusé par personne.'} Il se fait seulement si tout le monde est d’accord, et ta réponse reste privée.</p><div class="bxx-trio">${v.trio.map(c => affiche(carte(c), 342)).join('')}</div>`, b('consent:1', 'Oui, on revote', 'main wide') + b('consent:0', 'Non merci', 'wide') + (v.mode === 'seul' ? b('arreter', 'Arrêter la soirée', 'ghost') : ''));
    const c = R.carte(e), rang = e.pile.length;
    if (!c) { const fin = v.phase === 'vote' && R.dernier(e); return scene({ t: h(nom(e.actif)) }, `<h2>${v.phase === 'tour2' && !e.accords[e.actif] ? 'C’est noté' : 'Tes votes sont prêts'}</h2><p>${fin || v.phase === 'tour2' ? 'Après validation, ils sont verrouillés.' : 'Valide, puis passe le téléphone. Tes votes ne s’afficheront plus.'}</p>`,
      b('valider', 'Valider', 'main wide') + (R.peutAnnuler(e) ? b('annuler', 'Reprendre mon dernier vote', 'wide', 'annuler') : '') + (fin && R.resteApres(e) ? b('valider:1', 'Valider et arrêter là s’il n’y a pas d’accord', 'ghost') : '')); }
    const x = carte(c), total = v.phase === 'tour2' ? v.trio.length : v.mode === 'passe' ? v.attendus / v.gens.length : e.paquet.length, fait = v.phase === 'tour2' || v.mode === 'passe' ? Math.min(rang, total - 1) : e.paquet.filter(k => e.votes[k]).length;
    return `${barre(`${h(nom(e.actif))}<small>${v.tour === 2 ? 'Second tour, ' : ''}film ${fait + 1} sur ${total}</small>`, `<button type="button" class="icon" data-a="annuler" aria-label="Annuler le dernier vote"${R.peutAnnuler(e) ? '' : ' disabled'}>${ic('annuler', 24)}</button>`)}
      <article class="bxx-carte" data-c="${h(c)}">${affiche(x, 780)}<div class="bxx-txt"><h2 class="clip">${h(x.titre)}</h2>${meta(x)}${x.genres ? `<p class="dim one">${h(x.genres)}</p>` : ''}${x.f.texte ? `<p class="bxx-res">${h(x.f.texte)}</p>` : ''}</div><span class="bxx-tampon" aria-hidden="true"></span></article>
      <div class="bxx-votes">${[['non', 'Non'], ['peut-etre', 'Peut-être'], ['oui', 'Oui']].map(([k, t]) => `<button type="button" class="${k}" data-a="vote:${k}">${ic(k === 'peut-etre' ? 'peut' : k, 26)}<span>${t}</span></button>`).join('')}</div>${v.mode === 'seul' && rang && v.phase === 'vote' ? b('conclure', 'Arrêter là et voir s’il y a un compromis', 'ghost') : ''}`;
  }
  /** Uniquement des faits vrais pour tout le groupe, indépendants des votes. */
  function raison(e, x) {
    const g = x.s.genres.find(k => e.gens.every(p => (p.aime || []).includes(k))), l = [g ? `Vous aviez tous envie de ${g.toLowerCase()}` : '', x.s.mins && e.reglages.minutes ? `tient dans vos ${duree(e.reglages.minutes)}` : '', Math.min(e.plafond, ...e.gens.map(p => p.plafond)) < 18 ? 'convient à tous les âges présents' : ''].filter(Boolean).join(', ');
    return l ? h(l[0].toUpperCase() + l.slice(1)) + '.' : '';
  }
  function verdict(e, v) {
    const x = carte(v.gagnant.cle), ok = v.phase === 'accord', u = api.url(x.f.fond || x.f.image, 1280);
    return `<div class="bxx-fond">${u ? `<img src="${h(u)}" alt="">` : ''}</div>` + scene({ amp: ok ? ampoules(1, true) : '', c: 'verdict' + (leve ? ' leve' : '') }, `${affiche(x)}<div><p class="over">${ok ? `Accord unanime, ${v.gens.length} oui sur ${v.gens.length}` : 'Compromis, sans aucun refus'}</p><h2>${h(x.titre)}</h2>${meta(x)}<p>${raison(e, x)}${x.s.mins ? ` Fini vers ${finVers(x.s.mins)}.` : ''}</p>${v.mode === 'seul' ? '<p class="dim">Les autres votes étaient simulés.</p>' : ''}</div>`,
      b('lire', 'Lancer', 'main wide', 'lire') + `<div class="bxx-deux">${b('autre', 'Autre proposition')}<a class="btn" href="${h(api.lien(x.g, x.i.id))}">Voir la fiche</a></div><div class="bxx-deux">${b('bannir', 'Ne plus proposer', 'ghost')}${b('arreter', 'Terminer', 'ghost')}</div>`) + (leve ? '<div class="bxx-rideau" aria-hidden="true"><i></i><i></i></div>' : '');
  }
  function impasse(e) {
    const l = elargir(e.gens, e.reglages, R.montres(e)), n = compte.base0;
    return scene({}, `<h2>${e.impasse === 'sans-second-tour' ? 'Pas de second tour' : 'Pas d’accord cette fois'}</h2><p>${e.impasse === 'sans-second-tour' ? 'Le second tour demande l’accord de tout le monde.' : 'Aucun film n’a convenu à tout le monde.'} ${n || l ? stricte(e.gens, e.reglages) : 'Vous avez fait le tour des films possibles.'}</p>`, (n ? b('suite', 'Voir d’autres films', 'main wide') : '') + l + b('arreter', 'Terminer', 'ghost'));
  }
  function ecranFeuille() {
    const p = tous().find(x => x.id === feuille); if (!p) { feuille = null; return ''; }
    const g = reglee(p), max = bride(p), l = api.listeGenres(), puces = (k, a) => `<div class="bxx-choix">${l.map(x => `<button type="button" class="chip${g[k].includes(x) ? ' on' : ''}" data-a="${a}:${h(x)}" aria-pressed="${g[k].includes(x)}">${h(x)}</button>`).join('')}</div>`;
    return `<dialog class="bxx-feuille" aria-label="Règles de ${h(p.nom)}"><div><div class="bxx-ligne">${av(p, 38)}<h2 class="grow one">${h(p.nom)}</h2><button type="button" class="icon" data-a="fermer" aria-label="Fermer">${ic('fermer', 24)}</button></div>
      ${p.simule ? '' : `<div class="bxx-rang" role="group" aria-label="Limite d’âge"><b>Limite d’âge</b><div>${R.AGES.map(a => `<button type="button" class="opt" data-a="age:${a}" aria-pressed="${g.plafond === a || (a === 0 && g.plafond < 10)}"${a > max ? ' disabled' : ''}>${a === 18 ? 'Aucune' : a ? a + ' ans' : 'Tous publics'}</button>`).join('')}</div>${!p.su ? '<p>Ce profil est limité, mais son âge n’est pas connu ici.</p>' : max < 18 ? '<p>Fixée par le profil CSTV.</p>' : ''}</div>`}
      <h3>Envie de</h3>${puces('aime', 'aime')}${p.simule ? '' : `<h3>Jamais ce soir</h3>${puces('jamais', 'jamais')}`}
      ${p.id.startsWith('i:') ? b('retirer', 'Retirer cet invité', 'ghost') : ''}${b('fermer', 'Terminé', 'main wide')}</div></dialog>`;
  }

  // ---------- Affichage ----------
  function dessiner(neufEcran) {
    for (const p of portes) porte(p);
    if (!zone) return;
    const e = A.soiree, s = !!(tache || avis || e), html = (fiches ? tache ? ecranCherche() : avis ? ecranAvis() : e ? jeu() : salon() : '') + (feuille ? ecranFeuille() : '');
    zone.classList.toggle('scene', s); document.documentElement.classList.toggle('bxx-plein', s);
    if (html !== vuHtml) {
      vuHtml = html; const champ = zone.querySelector('.bxx-ajout input'), texte = champ ? champ.value : '', act = document.activeElement, a = act && zone.contains(act) ? (act === champ ? '@' : act.dataset.a || '') : null, haut = zone.querySelector('dialog>div')?.scrollTop || 0;
      zone.innerHTML = html;
      for (const i of zone.querySelectorAll('img')) i.onerror = () => i.remove();
      const c2 = zone.querySelector('.bxx-ajout input'), d = zone.querySelector('dialog'); if (c2) c2.value = texte;
      if (d) { d.showModal(); d.oncancel = ev => { ev.preventDefault(); FAIRE.fermer(); }; d.onclick = ev => { if (ev.target === d) FAIRE.fermer(); }; d.firstElementChild.scrollTop = haut; }
      if (a !== null || neufEcran) { const z = d || zone, x = a === '@' ? c2 : a && !neufEcran && [...z.querySelectorAll('[data-a]')].find(y => y.dataset.a === a && !y.disabled); (x || z.querySelector('.bxx-votes .peut-etre') || (s && z.querySelector('.btn.main')) || z.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true }); }
      if (s && dit) { const t = zone.querySelector('h2'); if (t && dit.textContent !== t.textContent) dit.textContent = t.textContent; }
    }
    avancer();
  }
  let dit = null;
  /** Seul, le rideau se lève de lui-même après un court suspense. */
  function suite() {
    clearTimeout(minuterie); minuterie = 0; const e = A.soiree;
    if (zone && e && e.phase === 'depouillement' && e.mode === 'seul') minuterie = setTimeout(() => { minuterie = 0; if (A.soiree === e && zone) reveler(); }, calme() ? 500 : 1700);
  }
  function reveler() { R.reveler(A.soiree); leve = ['accord', 'compromis'].includes(A.soiree.phase) && !calme(); garder(); dessiner(true); leve = false; }
  function fait(neufEcran = true) { if (A.soiree) R.evaluer(A.soiree); garder(); dessiner(neufEcran); suite(); }
  function voter(v, depart) {
    const e = A.soiree, el = zone.querySelector('.bxx-carte'); if (!el || !e) return;
    const f = calme() ? null : el.cloneNode(true), r = f && el.getBoundingClientRect(); if (!R.voter(e, v)) return;
    vuHtml = ''; fait(); if (!f || !zone) return;
    f.className = 'bxx-carte part ' + v; f.removeAttribute('data-c'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; f.querySelector('.bxx-tampon').textContent = NOMS[v]; document.body.append(f);
    const n = { non: -1, oui: 1 }[v] || 0, w = f.animate([{ transform: depart || 'none', opacity: 1 }, { transform: n ? `translateX(${n * 110}vw) rotate(${n * 14}deg)` : 'translateY(-90vh)', opacity: 0.3 }], { duration: 260, easing: 'ease-in' }); w.onfinish = w.oncancel = () => f.remove();
  }
  const NOMS = { oui: 'Oui', non: 'Non', 'peut-etre': 'Peut-être' };
  const regler = (id, x) => { A.gens[id] = { ...A.gens[id], ...x }; garder(); dessiner(); };
  function bascule(k, autre, x) { const p = reglee(tous().find(y => y.id === feuille)), l = p[k].includes(x) ? p[k].filter(y => y !== x) : [...p[k], x]; regler(feuille, { [k]: l, [autre]: p[autre].filter(y => y !== x) }); }
  const FAIRE = {
    retour: () => api.retour(), quitter() { if (tache) { arreter(); dessiner(true); } else api.aller('home'); },
    mode(m) { A.mode = m; garder(); dessiner(); },
    gens(...x) { const id = x.join(':'), c = choisis(), i = c.indexOf(id); if (i >= 0) c.splice(i, 1); else if (c.length >= R.MAX) return api.toast('Six personnes au maximum.'); else c.push(id); if (A.mode === 'seul' && c.length < 2) return api.toast('Gardez au moins une personne avec vous.'); A.choisis = c; garder(); dessiner(); },
    regler(...x) { feuille = x.join(':'); dessiner(true); }, fermer() { const id = feuille; feuille = null; dessiner(); [...zone.querySelectorAll('[data-a]')].find(x => x.dataset.a === 'regler:' + id)?.focus({ preventScroll: true }); },
    age: a => regler(feuille, { plafond: +a }), aime: x => bascule('aime', 'jamais', x), jamais: x => bascule('jamais', 'aime', x),
    retirer() { A.invites = A.invites.filter(p => p.id !== feuille); delete A.gens[feuille]; A.choisis = choisis(); feuille = null; garder(); dessiner(true); },
    regle(k, v) { A.reglages = { ...A.reglages, [k]: v === 'true' ? true : v === 'false' ? false : +v }; garder(); dessiner(); }, oublier() { A.exclus = []; garder(); dessiner(); },
    lancer: () => lancer(), stop() { arreter(); dessiner(true); }, reessayer: () => lancer(avis.r), libre() { A.reglages = { ...A.reglages, minutes: 0 }; lancer(); }, avis() { avis = null; dessiner(true); },
    elargir(k) { const r = { [k]: k === 'vf' ? false : 0 }; if (!A.soiree) A.reglages = { ...A.reglages, ...r }; lancer(avis ? { ...avis.r, ...r } : r); }, suite: () => lancer(),
    confirmer() { R.confirmer(A.soiree); fait(); }, vote: v => voter(v), annuler() { if (R.annuler(A.soiree)) fait(); }, valider(x) { R.valider(A.soiree, x === '1'); fait(); }, conclure() { R.conclure(A.soiree); fait(); },
    consent(x) { R.consentir(A.soiree, x === '1'); fait(); }, reveler, autre() { R.autre(A.soiree); leve = false; fait(); },
    bannir() { const c = A.soiree.gagnant.cle; if (!A.exclus.includes(c)) A.exclus.push(c); api.toast('Ce film ne sera plus proposé au Match.'); FAIRE.autre(); },
    lire() { const x = carte(A.soiree.gagnant.cle); api.lire(x.g, x.i); }, arreter() { A.soiree = null; avis = null; arreter(); garder(); dessiner(true); scrollTo(0, 0); },
  };
  function clic(ev) { const x = ev.target.closest('[data-a]'); if (!x || x.disabled || !zone || !zone.contains(x)) return; const [a, ...r] = x.dataset.a.split(':'); FAIRE[a](...r); }
  function envoi(ev) {
    ev.preventDefault(); const c = ev.target.elements.nom, n = c.value.replace(/\s+/g, ' ').trim(), l = choisis(); if (!n) return c.focus(); if (l.length >= R.MAX) return api.toast('Six personnes au maximum.');
    const p = { id: 'i:' + Date.now().toString(36), nom: n, couleur: COULEURS[tous().length % 6] }; A.invites.push(p); A.choisis = [...l, p.id]; c.value = ''; garder(); dessiner();
  }
  // Glisser : à droite Oui, à gauche Non, vers le haut Peut-être.
  const sens = g => { const x = Math.abs(g.dx), y = -g.dy; return x > 80 && x > y ? (g.dx > 0 ? 'oui' : 'non') : y > 90 && y > x ? 'peut-etre' : ''; };
  const marque = (c, v) => { c.classList.remove('oui', 'non', 'peut-etre'); if (v) c.classList.add(v); c.querySelector('.bxx-tampon').textContent = v ? NOMS[v] : ''; };
  function bas(ev) { const c = ev.target.closest('.bxx-carte'); if (!c || ev.button || geste) return; geste = { c, id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0, t: '' }; try { c.setPointerCapture(ev.pointerId); } catch { /* pointeur déjà relâché */ } }
  function bouge(ev) { const g = geste; if (!g || ev.pointerId !== g.id) return; g.dx = ev.clientX - g.x; g.dy = Math.min(0, ev.clientY - g.y); g.c.style.transform = g.t = `translate(${g.dx}px,${g.dy}px) rotate(${g.dx / 26}deg)`; marque(g.c, sens(g)); }
  function lache(ev) { const g = geste; if (!g || ev.pointerId !== g.id) return; geste = null; const v = ev.type === 'pointerup' && g.c.isConnected ? sens(g) : ''; g.c.style.transform = ''; marque(g.c, ''); if (v) voter(v, g.t); }
  function touche(ev) {
    if (!zone || ev.ctrlKey || ev.metaKey || ev.altKey || api.occupe() || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
    const d = zone.querySelector('dialog'), votes = !d && zone.querySelector('.bxx-votes'), k = ev.key.toLowerCase(), v = { o: 'oui', n: 'non', p: 'peut-etre' }[k];
    if (votes && v) { ev.preventDefault(); return voter(v); }
    if (!d && A.soiree && (k === 'z' || k === 'backspace') && R.peutAnnuler(A.soiree)) { ev.preventDefault(); return FAIRE.annuler(); }
    if (k === 'escape' && !d) { ev.preventDefault(); return A.soiree || tache ? FAIRE.quitter() : avis ? FAIRE.avis() : FAIRE.retour(); }
    const s = { arrowright: [1, 0], arrowleft: [-1, 0], arrowdown: [0, 1], arrowup: [0, -1] }[k]; if (!s) return;
    const l = [...(d || zone).querySelectorAll('button:not(:disabled),a[href],input')].filter(x => x.getClientRects().length), act = l.includes(document.activeElement) ? document.activeElement : null; ev.preventDefault(); if (!l.length) return;
    if (!act) return l[0].focus();
    const c = x => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x0, y0] = c(act); let best = null, m = 1e9;
    for (const x of l) if (x !== act) { const [x1, y1] = c(x), long = (x1 - x0) * s[0] + (y1 - y0) * s[1], large = Math.abs((x1 - x0) * s[1]) + Math.abs((y1 - y0) * s[0]); if (long > 4 && (s[1] || large < 30) && long + large * 0.6 < m) { m = long + large * 0.6; best = x; } }
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest' }); }
  }

  const ECOUTES = [['click', clic], ['submit', envoi], ['pointerdown', bas], ['pointermove', bouge], ['pointerup', lache], ['pointercancel', lache]];
  function monter(el) {
    zone = el; vuHtml = ''; dit = document.createElement('p'); dit.className = 'bxx-dit'; dit.setAttribute('aria-live', 'polite'); document.body.append(dit);
    for (const [k, f] of ECOUTES) el.addEventListener(k, f); document.addEventListener('keydown', touche);
    if (pid !== api.pid() || !fiches) charger(); else { if (A.soiree) A.soiree = R.reprise(A.soiree, c => !!api.groupe(c)); dessiner(); suite(); }
  }
  function demonter() { arreter(); document.removeEventListener('keydown', touche); if (dit) dit.remove(); dit = zone = geste = null; feuille = avis = null; document.documentElement.classList.remove('bxx-plein'); }
  function suivre() { if (api.pid() !== pid) return charger(); if (A.soiree && !R.reprise(A.soiree, c => !!api.groupe(c))) { A.soiree = null; api.toast('Le catalogue a changé : la soirée est terminée.'); garder(); } dessiner(); }

  function porte(el) { const e = A.soiree, t = e ? 'Reprendre la soirée' : 'On regarde quoi ce soir ?', s = e ? `Avec ${e.gens.map(p => p.nom).join(', ')}` : 'Votez en secret, tombez d’accord'; const x = `<span class="bxx-pic">${ic('match', 24)}</span><span class="grow"><b class="one">${t}</b><small class="one">${h(s)}</small></span>${ic('aller')}`; if (el.innerHTML !== x && el.dataset.x !== x) { el.dataset.x = x; el.innerHTML = x; } }
  function entree(el) { portes.add(el); porte(el); if (pid === null || pid !== api.pid()) charger(); }
  globalThis.BXX = { brancher: x => { api = x; }, monter, demonter, suivre, entree, sortie: el => portes.delete(el), effacer };
})(globalThis.BXXRegles);
