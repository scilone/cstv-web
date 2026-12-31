/* CSTV Web · essai BXX « Match » : règles pures. Aucun écran, réseau, stockage ni horloge.
   Les écrans partagés ne reçoivent que vue(e) : des totaux publics, jamais un vote nominatif ni un nombre de refus. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.BXXRegles = f(); })(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const LOT = 4, CARTES = 12, MIN = 1, MAX = 6, VOTES = ['non', 'peut-etre', 'oui'], AGES = [0, 10, 12, 16, 18];
  const REGLAGES = { type: 'vod', minutes: 120, episode: 0, age: 18, vf: true };
  const hasard = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; return (h >>> 0) / 4294967296; };

  // ---------- Règles du groupe, appliquées avant tout classement ----------
  const PREFIXE = /^\s*[[(|┃│]*\s*(VOSTFR|VOST|VFF|VFQ|VFI|VF|VO|MULTI|FR|EN|US|UK|DE|ES|IT|PT|NL|AR|TR|PL|RU|RO)\s*(?:[\])|┃│:]|[-–]\s)/i;
  const langue = (l, categorie = '') => (l || (/\bvostfr\b/i.test(categorie) ? 'VOSTFR' : (PREFIXE.exec(categorie) || [])[1]) || '').toUpperCase();
  const francais = l => !l || /^(FR|VF|VFF|VFI|VFQ|MULTI)$/.test(l);
  const minutes = t => { const m = /^(\d+):(\d+)/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : /^\d+$/.test(t || '') ? +t : 0; };
  /** Temps et âge maximum. Le profil le plus limité l'emporte toujours. Pour une série, le temps est celui d'un épisode. */
  const regles = (gens, r, exclus = [], plafond = 18) => ({
    plafond: Math.min(plafond, r.age ?? 18, ...gens.map(p => p.plafond ?? 18)), minutes: r.type === 'series' ? r.episode : r.minutes, vf: r.vf, exclus: new Set(exclus),
  });
  const version = (f, R) => (R.vf ? f.versions.find(v => francais(v.langue)) : f.versions[0]) || null;
  /** Motif de refus d'après le catalogue seul, ou chaîne vide. */
  function exclu(f, R) {
    if (f.adulte) return 'adulte';
    if (R.exclus.has(f.cle)) return 'exclu';
    if (f.vu) return 'vu';
    return version(f, R) ? '' : 'langue';
  }
  /** Motif de refus d'après la fiche. Un âge ou une durée inconnus sont refusés dès qu'une limite s'applique. */
  function recale(f, R) {
    if (R.minutes) { if (!(f.mins > 0)) return 'duree inconnue'; if (f.mins > R.minutes) return 'duree'; }
    if (R.plafond < 18) { if (f.age == null) return 'age inconnu'; if (f.age > R.plafond) return 'age'; }
    return '';
  }
  // ---------- Classement : ce que le groupe a des chances d'aimer, avec un coup de cœur de chacun à son tour ----------
  /** Genres préférés d'après une liste de [genres, poids], ramenés à leur place dans le catalogue pour ne pas toujours sortir « Drame ». */
  function gouts(liste, parts = {}) {
    const n = {}, vus = {}; for (const [g, v] of liste) for (const x of g) { n[x] = (n[x] || 0) + v; vus[x] = (vus[x] || 0) + 1; }
    return Object.keys(n).filter(x => n[x] >= 2 && vus[x] >= 2).map(x => [n[x] / ((parts[x] || 0) + 0.08), x]).sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1)).slice(0, 3).map(x => x[1]);
  }
  /** Les réponses de la soirée complètent les goûts connus : c'est ce qui permet à un invité sans profil d'être écouté. */
  function appris(e) {
    return e.gens.map(p => {
      const n = {}; for (const [c, v] of Object.entries(e.votes)) if (v[p.id] && e.films[c]) for (const g of e.films[c].genres) n[g] = (n[g] || 0) + { oui: 1, 'peut-etre': 0.25, non: -0.5 }[v[p.id]];
      return { ...p, aime: [...new Set([...(p.aime || []).filter(g => !(n[g] <= -1)), ...Object.keys(n).filter(g => n[g] >= 0.75)])] };
    });
  }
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
  function creer({ gens, reglages, graine, plafond = 18 }) {
    const mode = gens.length > 1 ? 'passe' : 'seul';
    if (gens.length < MIN || gens.length > MAX) return null;
    return { v: 2, graine, mode, plafond, gens: copie(gens), reglages: { ...REGLAGES, ...reglages }, phase: 'vote', films: {}, paquet: [], votes: {}, votes2: {}, ecartes: [], trio: [], accords: {}, pile: [],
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
    ((t === 2 ? e.votes2 : e.votes)[c] ||= {})[e.actif] = v; e.pile.push([t, c]);
    if (e.mode === 'seul') { const n = e.paquet.findIndex(x => !vote(e, x, e.actif)); if (n >= 0) ranger(e, n + 1); } // la carte déjà visible derrière ne bouge pas
    return c;
  }
  /** Reclasse les cartes pas encore vues à partir du rang n, d'après les réponses déjà données. */
  function ranger(e, n) { const l = e.paquet.slice(n); if (l.length > 1) e.paquet = [...e.paquet.slice(0, n), ...classer(l.map(c => e.films[c]), appris(e), e.graine).map(f => f.cle)]; }
  /** Carte suivante de la même personne, celle qu'on devine derrière. */
  function apres(e) { const c = carte(e); return !c ? null : (e.phase === 'tour2' ? e.trio : e.mode === 'passe' ? lotCourant(e) : enLice(e)).find(x => x !== c && !vote(e, x, e.actif, e.phase === 'tour2' ? 2 : 1)) || null; }
  const peutAnnuler = e => !e.relais && e.pile.length > 0 && ['vote', 'tour2', 'depouillement'].includes(e.phase);
  function annuler(e) {
    if (!peutAnnuler(e)) return null;
    const [t, c] = e.pile.pop(), o = t === 2 ? e.votes2 : e.votes; delete o[c][e.actif]; if (!Object.keys(o[c]).length) delete o[c];
    e.phase = t === 2 ? 'tour2' : 'vote'; e.cible = null; e.stop = false; return c;
  }

  const unanime = (e, c, t) => ids(e).every(p => vote(e, c, p, t) === 'oui'), sansVeto = (e, c, t) => ids(e).every(p => vote(e, c, p, t) !== 'non');
  const nbOui = (e, c, t) => ids(e).filter(p => vote(e, c, p, t) === 'oui').length;
  const vise = (e, cible) => { e.cible = cible; e.phase = 'depouillement'; return true; };

  function evaluer(e) {
    if (e.mode !== 'seul') return false; // à plusieurs, rien n'est dépouillé avant la validation du dernier votant
    if (e.phase !== 'vote') return false;
    const c = enLice(e).find(x => unanime(e, x, 1)); return c ? vise(e, { type: 'accord', cle: c }) : !carte(e) && vise(e, { type: 'fin' });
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
    if (e.stop || e.lot * LOT >= e.paquet.length) vise(e, { type: 'fin' }); else { ranger(e, e.lot * LOT); e.phase = 'vote'; e.relais = e.actif = ids(e)[0]; }
  }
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
    else if (c.type === 'fin' && e.mode === 'seul') { const k = enLice(e).find(x => vote(e, x, e.actif) === 'peut-etre'); if (k) gagne(k, 'reserve', 1); else bloque('sans-accord'); } // seul : ses « Peut-être », un par un
    else if (c.type === 'fin') {
      e.trio = finalistes(e); if (!e.trio.length) { bloque('sans-accord'); return e; }
      Object.assign(e, { phase: 'tour2', accords: {}, votes2: {}, stop: false }); e.relais = e.actif = ids(e)[0];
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
      if (!e || e.v !== 2 || !['vote', 'tour2', 'depouillement', 'accord', 'compromis', 'impasse'].includes(e.phase)) return null;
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
  return { LOT, CARTES, MIN, MAX, AGES, REGLAGES, hasard, langue, francais, minutes, regles, version, exclu, recale, gouts, appris, classer, apres, creer, servir, montres, carte, voter, peutAnnuler, annuler, evaluer, valider, dernier, resteApres, reveler, consentir, confirmer, autre, reprise, vue, vote, unanime, sansVeto };
});

/* CSTV Web · essai BXX « Match » : « Ce soir », trouver un film ou une série, seul ou à plusieurs. Écrans ajoutés à la copie de l'app.
   Lit le catalogue, les fiches et les profils que l'app a déjà. N'écrit que dans la base « cstv-bxx2-web », jamais dans le compte. */
(function (R) {
  'use strict';
  const BASE = 'cstv-bxx2-web', PAQUET = 20, ESSAIS = 200, LOIN = 600, SEULS = 36, FICHES = 800, QUINZAINE = 12096e5;
  const COULEURS = ['#ff9f6e', '#7bdcb5', '#8ab6ff', '#f7b6d8', '#ffd76a', '#c7a6ff'];
  let api, zone = null, pid = null, A = neuf(), fiches = null, tache = null, avis = null, fiche2 = false, gouts = {}, geste = null, vuHtml = '', minuterie = 0, leve = false, ecrit = Promise.resolve();
  const portes = new Set();
  function neuf() { return { v: 2, reglages: null, choisis: null, invites: [], glisse: false, soiree: null }; }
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
    const p = api.pid(); arreter(); pid = p; A = neuf(); avis = null; fiche2 = false; vuHtml = ''; leve = false; dessiner();
    let x = null; try { await ecrit; if (!fiches) { const f = await base('readonly', s => s.get('fiches')) || {}; fiches = Object.fromEntries(Object.entries(f).filter(([, y]) => Date.now() - y.at < QUINZAINE)); gouts = await base('readonly', s => s.get('gouts')) || {}; } x = await base('readonly', s => s.get(cle(p))); } catch { fiches ??= {}; }
    if (p !== api.pid() || p !== pid) return;
    if (x && x.v === 2) { A = { ...neuf(), ...x }; A.soiree = R.reprise(A.soiree, c => !!api.groupe(c)); }
    noterGouts(); dessiner(); suite();
  }
  function effacer() { arreter(); A = neuf(); fiches = {}; pid = null; avis = null; fiche2 = false; gouts = {}; return ecrit.then(() => base('readwrite', s => s.clear())).catch(() => {}); }

  // ---------- Films du vrai catalogue ----------
  const GENS = /direct|creat|r[ée]al/i, noms = t => String(t || '').split(/[,;|]/).map(x => x.trim()).filter(x => x.length > 2);
  function fiche(g) { // ce que l'app sait déjà, complété par ce que l'essai a appris
    const x = api.fiche(g) || {}, y = fiches[g.key] || {}, m = g.main, c = x.cast || [], serie = g.k === 'series';
    return { mins: (serie ? 0 : x.mins) || y.mins || 0, age: x.age ?? y.age ?? null, genres: [...new Set([...api.traits(g).genres, ...api.genres((x.genres || y.genres || []).join(' , '))])], image: api.image(g) || y.image || '', fond: x.bg || y.fond || m.bg || '', texte: x.plot || y.texte || m.plot || '', note: x.r || y.note || m.r || 0, annee: +(m.y || x.y || y.annee) || 0, saisons: x.seasons || y.saisons || 0,
      de: (c.length ? c.filter(p => GENS.test(p.role)).map(p => p.n) : y.de || noms(m.dir)).slice(0, 2), avec: (c.length ? c.filter(p => !GENS.test(p.role)).map(p => p.n) : y.avec || noms(m.cast)).slice(0, 5), lu: !!y.lu || (!serie && !!x.id) };
  }
  function apprendre(g, x) { fiches[g.key] = { ...fiches[g.key], ...Object.fromEntries(Object.entries(x).filter(([, v]) => v != null && v !== '')), at: Date.now() }; }
  const langueDe = i => R.langue(i.l, api.categorie(i.c));
  const film = g => ({ cle: g.key, titre: g.main.t, adulte: api.adulte(g), vu: api.vu(g), versions: g.all.map(i => ({ id: i.id, langue: langueDe(i), q: i.q })), ...fiche(g) });
  const plafondMoi = () => { const m = profils().find(p => p.id === moi()); return m ? m.max : 18; };
  function possibles(gens, r, sauf = []) {
    const t = r.type, K = R.regles(gens, r, sauf, plafondMoi()), reco = new Set(api.recos(t)), top = new Set(api.tops(t)), fav = new Set(api.favoris()), l = [];
    for (const g of api.titres(t)) { const f = film(g); if (R.exclu(f, K)) continue; f.reco = reco.has(g); f.top = top.has(g); f.favori = fav.has(g); l.push(f); }
    return l;
  }
  /** Genres préférés du profil ouvert, d'après ses favoris et ses « J'aime ». Retenus ici pour les soirées lancées depuis un autre profil. */
  function noterGouts() {
    const m = api.moi(), p = m && api.profils().find(x => x.id === m.profile); if (!m || (p && p.state && p.state !== 'open')) return;
    const l = api.aimes().map(([g, v]) => [api.traits(g).genres, v]), n = {}, t = api.titres('vod').slice(0, 3000); for (const g of t) for (const x of api.traits(g).genres) n[x] = (n[x] || 0) + 1 / t.length;
    const x = R.gouts(l, n); if (JSON.stringify(gouts[m.profile] || []) === JSON.stringify(x)) return; gouts[m.profile] = x; const y = { ...gouts }; ecrit = ecrit.then(() => base('readwrite', o => o.put(y, 'gouts'))).catch(() => {});
  }
  /** Vérifie la vraie durée et le vrai âge des mieux classés, paquet par paquet. */
  async function chercher(gens, r, sauf, graine, T) {
    const K = R.regles(gens, r, [], plafondMoi()), pris = []; let tous = R.classer(possibles(gens, r, sauf), gens, graine);
    let essais = 0, seuls = 0, inconnus = 0, pannes = 0;
    for (let i = 0; i < tous.length && essais < (pris.length < R.LOT ? LOIN : ESSAIS) && pris.length < R.CARTES; i += PAQUET) {
      if (i === ESSAIS) tous = tous.slice(0, i).concat(tous.slice(i).map(f => [R.hasard(graine + f.cle), f]).sort((a, b) => a[0] - b[0]).map(x => x[1])); // les mieux notés sont souvent longs : on pioche ensuite partout
      const lot = tous.slice(i, i + PAQUET).map(f => api.groupe(f.cle)).filter(Boolean); essais += lot.length;
      const aLire = lot.filter(g => !fiche(g).lu);
      if (aLire.length && api.compte()) {
        try { (await api.lot(aLire)).forEach((x, j) => { if (x) apprendre(aLire[j], { lu: true, mins: x.mins, age: x.age, genres: x.genres, texte: x.plot, fond: x.bg, image: x.img, note: x.r, annee: x.y, saisons: x.seasons, ...(x.cast ? { de: x.cast.filter(p => GENS.test(p.role)).map(p => p.n).slice(0, 2), avec: x.cast.filter(p => !GENS.test(p.role)).map(p => p.n).slice(0, 5) } : {}) }); else if (x === null) apprendre(aLire[j], { lu: true }); }); } catch { pannes++; }
        if (T.fin) return null;
      }
      if (K.minutes && !api.demo() && r.type === 'vod') { // sans durée connue de CSTV : la fiche du fournisseur, trois à la fois
        const sans = lot.filter(g => { const f = fiche(g); return !f.mins && !fiches[g.key]?.vide && !R.recale({ ...f, mins: 1 }, K); }).slice(0, SEULS - seuls); seuls += sans.length; let k = 0;
        await Promise.all([0, 1, 2].map(async () => { while (k < sans.length && !T.fin) { const g = sans[k++]; try { const x = await api.info(R.version(film(g), K).id), m = R.minutes(x.dur); apprendre(g, m ? { mins: m, genres: (x.genre || '').split(/[,/]/), texte: x.plot, fond: x.bg, annee: x.y } : { vide: true }); } catch { pannes++; } } }));
        if (T.fin) return null;
      }
      for (const g of lot) { const f = film(g), m = R.recale(f, K); if (/inconnu/.test(m)) inconnus++; else if (!m) pris.push({ cle: f.cle, titre: f.titre, annee: f.annee, genres: f.genres, note: f.note, mins: f.mins, age: f.age, id: R.version(f, K).id }); }
      T.n = Math.min(R.CARTES, pris.length); T.vus = essais; avancer();
    }
    garderFiches(); return { films: pris.slice(0, R.CARTES), total: tous.length, essais, inconnus, pannes };
  }
  const arreter = () => { if (tache) tache.fin = true; tache = null; clearTimeout(minuterie); minuterie = 0; };
  async function lancer(change) {
    if (tache) return;
    const e = A.soiree, gens = e ? R.appris(e) : groupe(), r = { ...(e ? e.reglages : reglages()), ...change }, T = tache = { n: 0, vus: 0, fin: false }, graine = e ? e.graine : Date.now().toString(36);
    avis = null; dessiner(); await new Promise(f => setTimeout(f, 40)); let x;
    try { x = await chercher(gens, r, e ? R.montres(e) : [], graine, T); } catch { x = { films: [], pannes: 1, inconnus: 0, essais: 0 }; }
    if (T.fin || tache !== T) return; tache = null; if (!x) return dessiner();
    if (!x.films.length) avis = { type: x.essais && x.inconnus >= x.essais * 0.6 || x.pannes ? 'inconnu' : 'vide', r, gens, reste: x.total > x.essais ? x.essais : 0 };
    else { const n = e || R.creer({ gens, reglages: r, graine, plafond: plafondMoi() }); n.reglages = r; A.soiree = R.servir(n, x.films); leve = false; }
    garder(); dessiner(true);
  }

  // ---------- Le groupe ----------
  const moi = () => (api.moi() ? 'p:' + api.moi().profile : 'moi');
  function profils() {
    const l = api.profils().map((p, i) => ({ id: 'p:' + p.id, nom: p.name, couleur: p.color || COULEURS[i % 6], max: p.age != null ? p.age : p.child ? 0 : 18, aime: gouts[p.id] || [] }));
    if (!l.length) l.push({ id: moi(), nom: (api.moi() && api.moi().name) || 'Vous', couleur: (api.moi() && api.moi().color) || COULEURS[0], max: 18, aime: (api.moi() && gouts[api.moi().profile]) || [] }); return l;
  }
  const tous = () => [...profils(), ...A.invites.map(p => ({ ...p, max: 18, aime: [], invite: true }))];
  function choisis() { const l = tous().map(p => p.id), m = l.includes(moi()) ? moi() : l[0]; return (A.choisis || [m]).filter(x => l.includes(x)).slice(0, R.MAX); }
  const groupe = () => { const l = tous(); return choisis().map(id => l.find(p => p.id === id)).map(p => ({ id: p.id, nom: p.nom, couleur: p.couleur, plafond: p.max, aime: p.aime })); };
  const reglages = () => ({ ...R.REGLAGES, ...A.reglages, vf: api.vf() });

  // ---------- Dessin ----------
  const T = { retour: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', fermer: '<path d="M18 6 6 18M6 6l12 12"/>', non: '<path d="M18 6 6 18M6 6l12 12"/>', peut: '<path d="M4 12c2.7-4 5.3-4 8 0s5.3 4 8 0"/>', oui: '<path d="M12 20.5S4 15.6 4 9.7A4.3 4.3 0 0 1 12 7.5a4.3 4.3 0 0 1 8 2.2c0 5.9-8 10.8-8 10.8z"/>', annuler: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', lire: '<path d="M6 4.5v15l13-7.5z" fill="currentColor"/>', aller: '<path d="m9 18 6-6-6-6"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', lune: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>', plus: '<path d="M5 12h14M12 5v14"/>' };
  const ic = (n, t = 20) => `<svg class="lucide" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${T[n]}</svg>`;
  const b = (a, t, c = '', i = '') => `<button type="button" class="btn ${c}" data-a="${h(a)}">${i ? ic(i) : ''}<span>${t}</span></button>`;
  const av = (p, t = 40) => `<span class="bxx-av" style="width:${t}px;height:${t}px;font-size:${Math.round(t * 0.42)}px;background:${h(/^#[0-9a-f]{3,8}$/i.test(p.couleur) ? p.couleur : COULEURS[0])}">${h(([...(p.nom || '?')][0] || '?').toUpperCase())}</span>`;
  const duree = m => (m < 60 ? m + ' min' : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`), nomAge = a => (a >= 18 ? 'Adultes' : a ? `Jusqu’à ${a} ans` : 'Tous publics');
  const finVers = m => { const d = new Date(Date.now() + m * 6e4); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };
  const ampoules = (part, tourne) => { let s = ''; for (let i = 0; i < 44; i++) { const [x, y] = i < 9 ? [i * 100 / 9, 0] : i < 22 ? [100, (i - 9) * 100 / 13] : i < 31 ? [100 - (i - 22) * 100 / 9, 100] : [0, 100 - (i - 31) * 100 / 13]; s += `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--i:${i % 4}"${i < part * 44 ? ' class="on"' : ''}></i>`; } return `<div class="bxx-amp${tourne ? ' tourne' : ''}" aria-hidden="true">${s}</div>`; };
  function carte(c) {
    const e = A.soiree, s = e.films[c], g = api.groupe(c), f = fiche(g), i = g.all.find(x => x.id === s.id) || g.main, l = langueDe(i), serie = g.k === 'series';
    return { g, i, f, s, serie, titre: i.t || s.titre, ligne: [f.annee || '', s.mins ? duree(s.mins) + (serie ? ' par épisode' : '') : '', serie && f.saisons ? pl(f.saisons, 'saison') : '', s.age == null ? '' : s.age ? 'Dès ' + s.age + ' ans' : 'Tous publics'].filter(Boolean).join(' · '), genres: s.genres.slice(0, 3).join(', '), tags: [l, i.q].filter(Boolean) };
  }
  const affiche = (c, w = 500) => { const u = api.url(c.f.image, w); return `<div class="bxx-aff"><b>${h(c.titre)}</b>${u ? `<img src="${h(u)}" alt="" decoding="async" draggable="false">` : ''}</div>`; };
  const meta = c => `<p class="bxx-meta">${c.f.note ? `<b>★ ${c.f.note.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</b>` : ''}<span>${h(c.ligne)}</span>${c.tags.length ? `<span class="bxx-tags">${c.tags.map(x => `<i class="tag">${h(x)}</i>`).join('')}</span>` : ''}</p>`;
  const barre = (t = '', d = '') => `<div class="bxx-barre"><button type="button" class="icon" data-a="quitter" aria-label="Quitter, la soirée reste enregistrée">${ic('fermer', 24)}</button><h1>${t}</h1>${d}</div>`;
  const scene = (o, haut, bas) => `${barre(o.t, o.d)}<section class="bxx-scene ${o.c || ''}">${o.amp || ''}<div class="bxx-mil">${haut}</div><div class="bxx-bas">${bas}</div></section>`;
  const un = (t, x, y) => (t === 'series' ? y : x), leType = () => (A.soiree ? A.soiree.reglages : reglages()).type;
  function salon() {
    const r = reglages(), l = tous(), sel = choisis(), n = sel.length, plafond = Math.min(plafondMoi(), ...groupe().map(p => p.plafond)), limite = groupe().find(p => p.plafond === plafond), k = r.type === 'series' ? 'episode' : 'minutes';
    const rang = (t, k, o, v, non = () => false, aide = '') => `<div class="bxx-rang" role="group" aria-label="${t}"><b>${t}</b><div>${o.map(([x, y]) => `<button type="button" class="opt" data-a="regle:${k}:${x}" aria-pressed="${v === x}"${non(x) ? ' disabled' : ''}>${y}</button>`).join('')}</div>${aide ? `<p>${aide}</p>` : ''}</div>`;
    const age = Math.min(r.age, plafond), cran = R.AGES.filter(a => a <= age).pop() ?? 0;
    return `<div class="bartitle"><button type="button" class="icon" data-a="retour" aria-label="Retour">${ic('retour', 24)}</button><h1>Ce soir</h1></div>
      <div class="bxx-une"><h2>On regarde quoi ce soir ?</h2></div>
      <div class="bxx-rang type" role="group" aria-label="Film ou série"><div>${[['vod', 'Un film'], ['series', 'Une série']].map(([x, y]) => `<button type="button" class="opt" data-a="regle:type:${x}" aria-pressed="${r.type === x}"${api.titres(x).length ? '' : ' disabled'}>${y}</button>`).join('')}</div></div>
      <section class="sec"><h3>Qui regarde ?</h3><div class="bxx-choix">${l.map(p => `<button type="button" class="chip${sel.includes(p.id) ? ' on' : ''}" data-a="gens:${h(p.id)}" aria-pressed="${sel.includes(p.id)}"${p.invite ? ` aria-label="Retirer ${h(p.nom)}"` : ''}>${av(p, 28)}<span class="one">${h(p.nom)}</span>${p.invite ? ic('fermer', 16) : ''}</button>`).join('')}</div>
        <form class="bxx-ajout"><input name="nom" maxlength="20" autocomplete="off" enterkeyhint="done" placeholder="Ajouter un prénom" aria-label="Ajouter un prénom"><button class="btn" type="submit" aria-label="Ajouter cette personne">${ic('plus')}</button></form></section>
      <section class="sec">${rang(un(r.type, 'Temps maximum', 'Temps maximum par épisode'), k, r.type === 'series' ? [[30, '30 min'], [45, '45 min'], [60, '1 h'], [0, 'Libre']] : [[90, '1 h 30'], [120, '2 h'], [150, '2 h 30'], [0, 'Libre']], r[k])}
        ${rang('Âge maximum', 'age', [[0, 'Tout public'], [10, '10 ans'], [12, '12 ans'], [16, '16 ans'], [18, 'Libre']], cran, x => x > plafond, plafond < 18 && limite ? `Le profil ${h(limite.nom)} est limité à ${plafond ? plafond + ' ans' : 'tout public'}.` : '')}</section>
      <div class="bxx-go"><button type="button" class="btn main wide" data-a="lancer"${n ? '' : ' disabled'}><span>${n ? un(r.type, 'Trouver un film', 'Trouver une série') : 'Choisissez au moins une personne'}</span></button></div>`;
  }
  const ecranCherche = () => scene({ amp: ampoules(1, true) }, `<h2>${un(leType(), 'On prépare vos films', 'On prépare vos séries')}</h2><p class="bxx-etat" role="status"></p>`, b('stop', 'Annuler', 'wide'));
  function avancer() { const z = zone && zone.querySelector('.bxx-etat'); if (z && tache) z.textContent = !tache.vus ? 'Lecture de votre catalogue…' : `${pl(tache.n, 'titre')} sur ${R.CARTES}, ${pl(tache.vus, 'fiche')} vérifiée${tache.vus > 1 ? 's' : ''}`; }
  function ecranAvis() {
    const { r, gens } = avis, k = R.regles(gens, r, [], plafondMoi()), retour = b('avis', A.soiree ? 'Revenir à la soirée' : 'Changer les critères', 'wide');
    if (avis.type === 'inconnu') return scene({}, `<h2>${k.plafond < 18 && k.minutes ? 'Âges et durées introuvables' : k.plafond < 18 ? 'Âges introuvables' : 'Durées introuvables'}</h2><p>${un(r.type, 'Impossible de vérifier ces films pour le moment.', k.minutes ? 'Peu de séries indiquent la durée de leurs épisodes.' : 'Impossible de vérifier ces séries pour le moment.')} Rien n’est proposé au hasard.</p>`, b('reessayer', 'Réessayer', 'main wide') + (k.plafond === 18 && !A.soiree ? b('libre', 'Continuer sans limite de temps', 'wide') : '') + retour);
    return scene({}, `<h2>${avis.reste ? 'Rien trouvé avec ces critères' : 'Rien ne remplit tous vos critères'}</h2><p>${stricte(gens, r)}${avis.reste ? ` ${pl(avis.reste, 'titre')} vérifiés dans tout le catalogue.` : ''}</p>`, elargir(gens, r, A.soiree ? R.montres(A.soiree) : []) + retour);
  }
  const stricte = (gens, r) => { const k = R.regles(gens, r, [], plafondMoi()), l = [k.plafond < 18 ? nomAge(k.plafond).toLowerCase() : '', k.minutes ? duree(k.minutes) + ' max' : ''].filter(Boolean); return l.length ? `Vos critères : ${h(l.join(' · '))}.` : ''; };
  let compte = { k: '' };
  function elargir(gens, r, sauf) { // seule la langue peut s'ouvrir d'ici
    const k = JSON.stringify([gens, r, sauf.length, api.titres(r.type).length]);
    if (compte.k !== k) { const base0 = possibles(gens, r, sauf).length; compte = { k, base0, n: r.vf ? possibles(gens, { ...r, vf: false }, sauf).length - base0 : 0 }; }
    return compte.n > 0 ? `<button type="button" class="set" data-a="elargir"><span class="grow"><b>Accepter toutes les langues</b><small>Jusqu’à ${pl(compte.n, 'titre')} de plus</small></span>${ic('aller')}</button>` : '';
  }
  const nom = id => (A.soiree.gens.find(p => p.id === id) || {}).nom || '';
  const pastilles = v => `<ul class="bxx-gens">${v.gens.map(p => `<li${p.id === v.relais ? ' class="la"' : ''}>${av(p, 38)}<span class="one">${h(p.nom)}</span></li>`).join('')}</ul>`;

  function jeu() {
    const e = A.soiree, v = R.vue(e), amp = ampoules(v.attendus ? v.deposes / v.attendus : 0);
    if (v.phase === 'depouillement') return v.mode === 'passe'
      ? scene({ amp: ampoules(1, true), c: 'rideau' }, `<h2>Les votes sont complets</h2><p>Posez le téléphone au milieu, que tout le monde voie.</p>${pastilles(v)}`, b('reveler', 'Lever le rideau', 'main wide'))
      : scene({ amp: ampoules(1, true), c: 'rideau' }, '<h2>Et ce soir, ce sera…</h2>', R.peutAnnuler(e) ? b('annuler', 'Reprendre mon dernier vote', 'ghost', 'annuler') : '');
    if (v.phase === 'accord' || v.phase === 'compromis') return verdict(e, v);
    if (v.phase === 'impasse') return impasse(e);
    if (v.relais) { const p = v.gens.find(x => x.id === v.relais), debut = !v.deposes && v.gens[0].id === p.id;
      return scene({ amp, c: 'relais' }, `${av(p, 104)}<h2>${v.tour === 2 ? 'Second tour, ' : 'À toi, '}${h(p.nom)}</h2><p>${v.tour === 2 && debut ? 'Pas encore d’accord. Voici ce que personne n’a refusé.' : debut && v.lot ? 'Pas encore d’accord. On continue avec d’autres titres.' : 'Prends le téléphone. Personne ne verra tes réponses.'}</p>${pastilles(v)}`, b('confirmer', 'C’est moi', 'main wide') + b('arreter', 'Arrêter la soirée', 'ghost')); }
    if (v.phase === 'tour2' && !(e.actif in e.accords)) return scene({ t: h(nom(e.actif)) }, `<h2>Un second tour ?</h2><p>${v.trio.length > 1 ? `Personne n’a refusé ces ${v.trio.length} titres.` : 'Personne n’a refusé ce titre.'} Il se fait seulement si tout le monde est d’accord, et ta réponse reste privée.</p><div class="bxx-trio">${v.trio.map(c => affiche(carte(c), 342)).join('')}</div>`, b('consent:1', 'Oui, on revote', 'main wide') + b('consent:0', 'Non merci', 'wide'));
    const c = R.carte(e), rang = e.pile.length;
    if (!c) { const fin = v.phase === 'vote' && R.dernier(e); return scene({ t: h(nom(e.actif)) }, `<h2>${v.phase === 'tour2' && !e.accords[e.actif] ? 'C’est noté' : 'Tes votes sont prêts'}</h2><p>${fin || v.phase === 'tour2' ? 'Après validation, ils sont verrouillés.' : 'Valide, puis passe le téléphone. Tes votes ne s’afficheront plus.'}</p>`,
      b('valider', 'Valider', 'main wide') + (R.peutAnnuler(e) ? b('annuler', 'Reprendre mon dernier vote', 'wide', 'annuler') : '') + (fin && R.resteApres(e) ? b('valider:1', 'Valider et arrêter là s’il n’y a pas d’accord', 'ghost') : '')); }
    const x = carte(c), total = v.phase === 'tour2' ? v.trio.length : v.mode === 'passe' ? v.attendus / v.gens.length : e.paquet.length, fait = v.phase === 'tour2' || v.mode === 'passe' ? Math.min(rang, total - 1) : e.paquet.filter(k => e.votes[k]).length;
    const suite = R.apres(e), y = suite && carte(suite), qui = [x.f.de.length ? `De ${x.f.de.join(', ')}` : '', x.f.avec.length ? `Avec ${x.f.avec.slice(0, 2).join(', ')}` : ''].filter(Boolean).join(' · ');
    return `${barre(`${h(nom(e.actif))}<small>${v.tour === 2 ? 'Second tour, ' : ''}${fait + 1} sur ${total}</small>`, `<button type="button" class="icon" data-a="annuler" aria-label="Annuler le dernier vote"${R.peutAnnuler(e) ? '' : ' disabled'}>${ic('annuler', 24)}</button>`)}
      <div class="bxx-pile">${y ? `<div class="bxx-carte dessous" aria-hidden="true">${affiche(y, 780)}</div>` : ''}<article class="bxx-carte dessus${A.glisse ? '' : ' essaie'}" data-c="${h(c)}">${affiche(x, 780)}<button type="button" class="bxx-i" data-a="fiche" aria-label="Voir la fiche de ${h(x.titre)}">${ic('info', 24)}</button><div class="bxx-txt"><h2 class="clip">${h(x.titre)}</h2>${meta(x)}${x.genres ? `<p class="dim one">${h(x.genres)}</p>` : ''}${qui ? `<p class="one bxx-qui">${h(qui)}</p>` : ''}${x.f.texte ? `<p class="bxx-res">${h(x.f.texte)}</p>` : ''}</div>${['non', 'oui', 'peut-etre'].map(k => `<span class="bxx-tampon ${k}" aria-hidden="true">${NOMS[k]}</span>`).join('')}</article></div>
      ${A.glisse ? '' : '<p class="bxx-aide">Glissez la carte : à gauche Non, à droite Oui</p>'}
      <div class="bxx-votes">${[['non', 'Non'], ['peut-etre', 'Peut-être'], ['oui', 'Oui']].map(([k, t]) => `<button type="button" class="${k}" data-a="vote:${k}"><i>${ic(k === 'peut-etre' ? 'peut' : k, 30)}</i><span>${t}</span></button>`).join('')}</div>`;
  }
  function ecranFiche() {
    const c = A.soiree && R.carte(A.soiree); if (!c || A.soiree.relais) { fiche2 = false; return ''; } const x = carte(c), l = (t, v) => (v.length ? `<p><b>${t}</b> ${h(v.join(', '))}</p>` : '');
    return `<dialog class="bxx-feuille" aria-label="Fiche de ${h(x.titre)}"><div><div class="bxx-haut">${affiche(x, 342)}<div><h2>${h(x.titre)}</h2>${meta(x)}${x.genres ? `<p class="dim">${h(x.genres)}</p>` : ''}</div></div><p class="bxx-long">${h(x.f.texte || 'Aucun résumé disponible.')}</p><div class="bxx-equipe">${l('De', x.f.de)}${l('Avec', x.f.avec)}</div>${b('fermer', 'Revenir au vote', 'main wide')}</div></dialog>`;
  }
  /** Uniquement des faits vrais pour tout le groupe, indépendants des votes. */
  function raison(e, x) {
    const m = R.regles(e.gens, e.reglages, [], e.plafond), l = [x.s.mins && m.minutes ? `tient dans vos ${duree(m.minutes)}` : '', m.plafond < 18 ? 'convient à l’âge choisi' : ''].filter(Boolean).join(', ');
    return l ? h(l[0].toUpperCase() + l.slice(1)) + '.' : '';
  }
  function verdict(e, v) {
    const x = carte(v.gagnant.cle), ok = v.phase === 'accord', u = api.url(x.f.fond || x.f.image, 1280);
    return `<div class="bxx-fond">${u ? `<img src="${h(u)}" alt="">` : ''}</div>` + scene({ amp: ok ? ampoules(1, true) : '', c: 'verdict' + (leve ? ' leve' : '') }, `${affiche(x)}<div><p class="over">${v.mode === 'seul' ? (ok ? 'Vous avez dit oui' : 'Dans vos « Peut-être »') : ok ? `Accord unanime, ${v.gens.length} oui sur ${v.gens.length}` : 'Compromis, sans aucun refus'}</p><h2>${h(x.titre)}</h2>${meta(x)}<p>${raison(e, x)}${x.s.mins && !x.serie ? ` Fini vers ${finVers(x.s.mins)}.` : ''}</p></div>`,
      (x.serie ? `<a class="btn main wide" href="${h(api.lien(x.g, x.i.id))}">Voir les épisodes</a>${b('autre', 'Autre proposition', 'wide')}` : b('lire', 'Lancer', 'main wide', 'lire') + `<div class="bxx-deux">${b('autre', 'Autre proposition')}<a class="btn" href="${h(api.lien(x.g, x.i.id))}">Voir la fiche</a></div>`) + b('arreter', 'Terminer', 'ghost')) + (leve ? '<div class="bxx-rideau" aria-hidden="true"><i></i><i></i></div>' : '');
  }
  function impasse(e) {
    const l = elargir(e.gens, e.reglages, R.montres(e)), n = compte.base0;
    return scene({}, `<h2>${e.impasse === 'sans-second-tour' ? 'Pas de second tour' : e.mode === 'seul' ? 'Rien de tentant ?' : 'Pas d’accord cette fois'}</h2><p>${e.impasse === 'sans-second-tour' ? 'Le second tour demande l’accord de tout le monde.' : e.mode === 'seul' ? 'La suite tient compte de vos réponses.' : 'Rien n’a convenu à tout le monde. La suite tient compte de vos réponses.'} ${n || l ? stricte(e.gens, e.reglages) : 'Vous avez fait le tour des titres possibles.'}</p>`, (n ? b('suite', un(e.reglages.type, 'Voir d’autres films', 'Voir d’autres séries'), 'main wide') : '') + l + b('arreter', 'Terminer', 'ghost'));
  }
  // ---------- Affichage ----------
  function dessiner(neufEcran) {
    for (const p of portes) porte(p);
    if (!zone) return;
    const e = A.soiree, s = !!(tache || avis || e), html = (fiches ? tache ? ecranCherche() : avis ? ecranAvis() : e ? jeu() : salon() : '') + (fiche2 ? ecranFiche() : '');
    zone.classList.toggle('scene', s); document.documentElement.classList.toggle('bxx-plein', s);
    if (html !== vuHtml) {
      vuHtml = html; const champ = zone.querySelector('.bxx-ajout input'), texte = champ ? champ.value : '', act = document.activeElement, a = act && zone.contains(act) ? (act === champ ? '@' : act.dataset.a || '') : null, haut = zone.querySelector('dialog>div')?.scrollTop || 0;
      zone.innerHTML = html;
      for (const i of zone.querySelectorAll('img')) i.onerror = () => i.remove();
      const c2 = zone.querySelector('.bxx-ajout input'), d = zone.querySelector('dialog'); if (c2) c2.value = texte;
      if (d) { d.showModal(); d.oncancel = ev => { ev.preventDefault(); FAIRE.fermer(); }; d.onclick = ev => { if (ev.target === d) FAIRE.fermer(); }; d.firstElementChild.scrollTop = haut; }
      if (a !== null || neufEcran) { const z = d || zone, x = a === '@' ? c2 : a && !neufEcran && [...z.querySelectorAll('[data-a]')].find(y => y.dataset.a === a && !y.disabled); (x || (s && z.querySelector('.btn.main')) || z.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true }); }
      if (s && dit) { const t = zone.querySelector('h2'); if (t && dit.textContent !== t.textContent) dit.textContent = t.textContent; }
    }
    avancer();
  }
  let dit = null;
  /** Seul, le rideau se lève de lui-même après un court suspense. */
  function suite() {
    clearTimeout(minuterie); minuterie = 0; const e = A.soiree;
    if (zone && e && e.phase === 'depouillement' && e.mode === 'seul') minuterie = setTimeout(() => { minuterie = 0; if (A.soiree === e && zone) reveler(); }, calme() ? 400 : 1300);
  }
  function reveler() { R.reveler(A.soiree); leve = ['accord', 'compromis'].includes(A.soiree.phase) && !calme(); garder(); dessiner(true); leve = false; }
  function fait(neufEcran = true) { if (A.soiree) R.evaluer(A.soiree); garder(); dessiner(neufEcran); suite(); }
  function voter(v, depart) {
    const e = A.soiree, el = zone.querySelector('.bxx-carte.dessus'); if (!el || !e) return; fiche2 = false; clearTimeout(attente);
    const f = calme() ? null : el.cloneNode(true), r = f && el.getBoundingClientRect(); if (!R.voter(e, v)) return;
    if (depart) A.glisse = true; vuHtml = ''; fait(); if (!f || !zone) return;
    f.className = 'bxx-carte part'; f.querySelector('.bxx-tampon.' + v).style.opacity = 1; f.removeAttribute('data-c'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; document.body.append(f);
    const n = { non: -1, oui: 1 }[v] || 0, w = f.animate([{ transform: depart || 'none', opacity: 1 }, { transform: n ? `translateX(${n * 110}vw) rotate(${n * 14}deg)` : 'translateY(-90vh)', opacity: 0.3 }], { duration: depart ? 220 : 340, easing: depart ? 'ease-out' : 'ease-in' }); w.onfinish = w.oncancel = () => f.remove();
  }
  const NOMS = { oui: 'Oui', non: 'Non', 'peut-etre': 'Peut-être' };
  const FAIRE = {
    retour: () => api.retour(), quitter() { if (tache) { arreter(); dessiner(true); } else api.aller('search'); },
    gens(...x) {
      const id = x.join(':'), c = choisis(), i = c.indexOf(id);
      if (id.startsWith('i:')) { A.invites = A.invites.filter(p => p.id !== id); if (i >= 0) c.splice(i, 1); } else if (i >= 0) c.splice(i, 1); else if (c.length >= R.MAX) return api.toast('Six personnes au maximum.'); else c.push(id);
      A.choisis = c; garder(); dessiner();
    },
    regle(k, v) { A.reglages = { ...A.reglages, [k]: k === 'type' ? v : +v }; garder(); dessiner(); }, fiche() { fiche2 = true; dessiner(true); }, fermer() { fiche2 = false; dessiner(); zone.querySelector('.bxx-i')?.focus({ preventScroll: true }); },
    lancer: () => lancer(), stop() { arreter(); dessiner(true); }, reessayer: () => lancer(avis.r), libre() { A.reglages = { ...A.reglages, [reglages().type === 'series' ? 'episode' : 'minutes']: 0 }; lancer(); }, avis() { avis = null; dessiner(true); },
    elargir: () => lancer({ ...(avis ? avis.r : {}), vf: false }), suite: () => lancer(),
    confirmer() { R.confirmer(A.soiree); fait(); }, vote: v => voter(v), annuler() { if (R.annuler(A.soiree)) fait(); }, valider(x) { R.valider(A.soiree, x === '1'); fait(); },
    consent(x) { R.consentir(A.soiree, x === '1'); fait(); }, reveler, autre() { R.autre(A.soiree); leve = false; fait(); },
    lire() { const x = carte(A.soiree.gagnant.cle); api.lire(x.g, x.i); }, arreter() { A.soiree = null; avis = null; arreter(); garder(); dessiner(true); scrollTo(0, 0); },
  };
  let tire = false, attente = 0; // la fiche s'ouvre au « click », sinon il la refermerait aussitôt ; certains navigateurs ne l'envoient pas, d'où l'attente
  function toucher() { clearTimeout(attente); attente = 0; if (zone && !fiche2 && !geste && zone.querySelector('.bxx-carte.dessus')) FAIRE.fiche(); }
  function clic(ev) { const x = ev.target.closest('[data-a]'); if (!x && !tire && ev.target.closest('.bxx-carte.dessus')) return toucher(); if (!x || x.disabled || !zone || !zone.contains(x)) return; const [a, ...r] = x.dataset.a.split(':'); FAIRE[a](...r); }
  function envoi(ev) {
    ev.preventDefault(); const c = ev.target.elements.nom, n = c.value.replace(/\s+/g, ' ').trim(), l = choisis(); if (!n) return c.focus(); if (l.length >= R.MAX) return api.toast('Six personnes au maximum.');
    const p = { id: 'i:' + Date.now().toString(36), nom: n, couleur: COULEURS.find(k => !tous().some(p => p.couleur === k)) || COULEURS[tous().length % 6] }; A.invites.push(p); A.choisis = [...l, p.id]; c.value = ''; garder(); dessiner();
  }
  // Glisser : à droite Oui, à gauche Non, vers le haut Peut-être. Un geste court mais rapide compte aussi. Toucher ouvre la fiche.
  function sens(g) { const x = Math.abs(g.dx), y = -g.dy, vif = g.vx * Math.sign(g.dx) > 0.45 && x > 28; return (x > 90 || vif) && x > y ? (g.dx > 0 ? 'oui' : 'non') : y > 100 && y > x ? 'peut-etre' : ''; }
  function marque(g) {
    const f = { oui: g.dx / 90, non: -g.dx / 90, 'peut-etre': Math.abs(g.dx) < -g.dy ? -g.dy / 100 : 0 }; if (f['peut-etre'] > 0.3) f.oui = f.non = 0; let m = 0;
    for (const k in f) { const o = Math.max(0, Math.min(1, f[k])); m = Math.max(m, o); g.c.querySelector('.bxx-tampon.' + k).style.opacity = o; zone.querySelector('.bxx-votes .' + k)?.classList.toggle('vise', o >= 1); }
    g.c.parentElement.style.setProperty('--tire', m);
  }
  function bas(ev) { const c = ev.target.closest('.bxx-carte.dessus'); if (!c || ev.button || geste || ev.target.closest('.bxx-i')) return; geste = { c, id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0, vx: 0, t: ev.timeStamp, bas: ev.clientY > c.getBoundingClientRect().top + c.offsetHeight / 2 ? -1 : 1 }; c.classList.remove('essaie'); c.classList.add('tenue'); try { c.setPointerCapture(ev.pointerId); } catch { /* pointeur déjà relâché */ } }
  function bouge(ev) { const g = geste; if (!g || ev.pointerId !== g.id) return; const x = ev.clientX - g.x, dt = ev.timeStamp - g.t; if (dt > 0) { g.vx = 0.6 * (x - g.dx) / dt + 0.4 * g.vx; g.t = ev.timeStamp; } g.dx = x; g.dy = Math.min(0, ev.clientY - g.y); g.c.style.transform = g.f = `translate(${g.dx}px,${g.dy}px) rotate(${g.bas * g.dx / 18}deg)`; marque(g); }
  function lache(ev) {
    const g = geste; if (!g || ev.pointerId !== g.id) return; geste = null; if (!g.c.isConnected) return; if (ev.timeStamp - g.t > 120) g.vx = 0;
    const v = ev.type === 'pointerup' ? sens(g) : ''; g.c.classList.remove('tenue'); if (v) return voter(v, g.f);
    g.dx = g.dy = 0; g.c.style.transform = ''; marque(g); tire = ev.type !== 'pointerup' || Math.hypot(ev.clientX - g.x, ev.clientY - g.y) >= 8; if (!tire) attente = setTimeout(toucher, 320);
  }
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
    if (pid !== api.pid() || !fiches) charger(); else { noterGouts(); if (A.soiree) A.soiree = R.reprise(A.soiree, c => !!api.groupe(c)); dessiner(); suite(); }
  }
  function demonter() { arreter(); document.removeEventListener('keydown', touche); if (dit) dit.remove(); dit = zone = geste = null; fiche2 = false; avis = null; document.documentElement.classList.remove('bxx-plein'); }
  function suivre() { if (api.pid() !== pid) return charger(); if (A.soiree && !R.reprise(A.soiree, c => !!api.groupe(c))) { A.soiree = null; api.toast('Le catalogue a changé : la soirée est terminée.'); garder(); } dessiner(); }

  function porte(el) { const e = A.soiree, t = e ? 'Reprendre la soirée' : 'Aucune idée ?', s = !e ? 'Trouvez un film ou une série pour ce soir' : e.gens.length > 1 ? `Avec ${e.gens.map(p => p.nom).join(', ')}` : 'Là où vous en étiez'; const x = `<span class="bxx-pic">${ic('lune', 24)}</span><span class="grow"><b class="one">${t}</b><small class="one">${h(s)}</small></span>${ic('aller')}`; if (el.dataset.x !== x) { el.dataset.x = x; el.innerHTML = x; } }
  function entree(el) { portes.add(el); porte(el); if (pid === null || pid !== api.pid()) charger(); }
  globalThis.BXX = { brancher: x => { api = x; }, monter, demonter, suivre, entree, sortie: el => portes.delete(el), effacer };
})(globalThis.BXXRegles);
