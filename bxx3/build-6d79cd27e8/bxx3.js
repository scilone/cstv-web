/* Accueil intelligent, greffé dans le miroir de CSTV Web. Deux parties : le moteur (pur, testable) et les vues.
   Rien n'est écrit dans la base de l'app. Tout ce qui est propre à cette fonction vit dans « cstv-bxx3-web ». */
(function (racine) {
'use strict';
const JOUR = 864e5, MIN = 6e4;

/* ================= Moteur : aucune lecture de l'horloge, du réseau ni de la page ================= */
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], MOTS = {matin: 'matin', aprem: 'après-midi', soir: 'soir'};
/** La nuit appartient à la soirée de la veille : samedi 1 h du matin, c'est encore vendredi soir. */
function moment(t) {
  const h = new Date(t).getHours(), jour = new Date(t - 5 * 36e5).getDay(), tranche = h >= 5 && h < 12 ? 'matin' : h >= 12 && h < 18 ? 'aprem' : 'soir';
  return {jour, tranche, tard: h >= 23 || h < 5, type: typeJour(jour, tranche)};
}
// Le soir, c'est le lendemain qui compte : vendredi et samedi ensemble, dimanche à part.
const typeJour = (j, tr) => (tr === 'soir' ? (j === 5 || j === 6 ? 'weekend' : j === 0 ? 'dimanche' : 'semaine') : j === 0 || j === 6 ? 'weekend' : 'semaine');
/* Point de départ, tant que le profil n'a pas assez d'historique à ce moment. cible : de léger (-1) à intense (1). */
const DEPART = {
  'semaine-matin': [-.8, 20, 100], 'semaine-aprem': [-.2, 70, 125], 'semaine-soir': [.2, 75, 120],
  'weekend-matin': [-1, 60, 105], 'weekend-aprem': [-.4, 80, 145], 'weekend-soir': [.9, 95, 165], 'dimanche-soir': [0, 75, 120],
};
/* Ce qu'on vient faire, à défaut d'habitudes. */
const USAGES = {
  'semaine-matin': {tv: .5, reprise: .25, series: .15, films: .1}, 'semaine-aprem': {series: .4, reprise: .25, tv: .2, films: .15}, 'semaine-soir': {reprise: .4, series: .25, films: .2, tv: .15},
  'weekend-matin': {films: .45, series: .25, reprise: .2, tv: .1}, 'weekend-aprem': {films: .4, tv: .3, reprise: .15, series: .15}, 'weekend-soir': {films: .62, reprise: .15, series: .13, tv: .1}, 'dimanche-soir': {films: .36, reprise: .34, series: .15, tv: .15},
};
/** force : « vendredi-soir » pour voir un autre moment que maintenant. */
function contexte(t, force) {
  let m = moment(t); const f = /^(\w+)-(matin|aprem|soir)$/.exec(force || ''), j = f ? JOURS.indexOf(f[1]) : -1;
  if (j >= 0) m = {jour: j, tranche: f[2], tard: false, type: typeJour(j, f[2])};
  const [cible, bas, haut] = DEPART[`${m.type}-${m.tranche}`];
  return {t, ...m, apercu: j >= 0, cible, budget: [bas, m.tard ? Math.min(haut, 105) : haut], nom: `${JOURS[m.jour]} ${MOTS[m.tranche]}`, cadre: `${m.type}-${m.tranche}`};
}
const TON = {Comédie: -1, Animation: -1, Familial: -1.1, Musique: -.4, Romance: -.5, Documentaire: -.3, Téléréalité: -.6, Aventure: .1, Fantastique: .2, Histoire: .4, Western: .5, Action: .6, 'Science-fiction': .6, Drame: .6, Mystère: .9, Policier: .9, Guerre: 1, Thriller: 1.2, Horreur: 1.6};
const ton = o => { const l = o.genres.filter(g => g in TON).slice(0, 2); return l.length ? l.reduce((s, g) => s + TON[g], 0) / l.length : null; };

const hasard = a => () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- Habitudes : ce que ce profil regarde à ce moment de la semaine ----------
   Chaque lecture compte selon sa ressemblance avec maintenant, et s'efface avec le temps (moitié en 90 jours).
   On compare au profil lui-même : un genre regardé tout le temps n'est pas une habitude du vendredi. */
const pareil = (m, ctx) => (m.tranche === ctx.tranche ? 1 : .1) * (m.jour === ctx.jour ? 1 : m.type === ctx.type && m.tranche === ctx.tranche ? .6 : .2);
function habitudes(lectures, connus, ctx) {
  const K = 4, tout = {}, ici = {}; let n = 0, w = 0, tT = 0, tI = 0, sT = 0, sI = 0; const durees = [], deja = new Set();
  for (const l of lectures) {
    const o = connus.get(l.cle), cle = l.cle + Math.floor(l.at / JOUR); if (!o || l.at > ctx.t || deja.has(cle)) continue; deja.add(cle);
    const m = moment(l.at), a = .5 ** ((ctx.t - l.at) / (90 * JOUR)), p = a * pareil(m, ctx), memeType = m.type === ctx.type && m.tranche === ctx.tranche;
    n++; w += p; tT += a; tI += p; if (o.k === 'series') { sT += a; sI += p; }
    for (const g of [...o.genres.slice(0, 2), o.k]) { tout[g] = (tout[g] || 0) + a; ici[g] = (ici[g] || 0) + p; }
    if (memeType && o.k === 'vod' && l.fini && o.duree) durees.push(o.duree);
  }
  const pS = tT ? (sT + .35 * 2) / (tT + 2) : .35;
  durees.sort((a, b) => a - b); const med = durees.length >= 4 ? durees[durees.length >> 1] : null;
  return {n, sur: w / (w + K), serie: (sI + K * pS) / (tI + K), med,
    /** Combien de fois plus (ou moins) que d'habitude, en puissances de 2, prudent quand il y a peu de lectures. */
    gout: g => { if (!tT) return 0; const r = tI / tT, p = ((tout[g] || 0) + .3) / (tT + 3), q = ((ici[g] || 0) + .3 * r + K * p) / (tI + 3 * r + K); return Math.max(-1, Math.min(1, Math.log2(q / p))); }}; // jamais regardé : 0, ni attirance ni rejet
}

/* Proximité lexicale (TF-IDF des résumés et des genres). Ce n'est pas de l'IA : seulement des mots en commun. */
const VIDES = new Set('les une des que qui son ses ces cette elle ils elles pas plus pour par sur sous dans est sont avec sans mais leur leurs lui tout tous toute toutes trois deux quatre cinq premier premiere dernier derniere meme quand chaque jour jours personne fait faire ont dont comme jamais encore deja aussi tres apres avant alors entre vers chez etre avoir doit peut film histoire vie ans'.split(' '));
const coupe = m => m.replace(/(ements|ement|ations|ation|euses|euse|eurs|eur|iques|ique|ees|es|ee|s|x|e)$/, f => (m.length - f.length >= 4 ? '' : f));
const mots = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(m => m.length > 2 && !VIDES.has(m)).map(coupe);
function vecteurs(films) {
  const tf = new Map(), df = {}, out = new Map();
  for (const o of films) {
    const v = {}; for (const m of mots(o.resume || '')) v[m] = (v[m] || 0) + 1;
    o.genres.slice(0, 3).forEach((g, i) => { v['#' + g] = i ? 1 : 1.6; });
    for (const m in v) df[m] = (df[m] || 0) + 1; tf.set(o.cle, v);
  }
  for (const [c, v] of tf) {
    let n = 0; for (const m in v) { v[m] = (m[0] === '#' ? v[m] : 1 + Math.log(v[m])) * Math.log(1 + films.length / df[m]); n += v[m] ** 2; }
    n = Math.sqrt(n) || 1; for (const m in v) v[m] /= n; out.set(c, v);
  }
  return out;
}
const produit = (a, b) => { let s = 0; if (a && b) for (const m in a) if (b[m]) s += a[m] * b[m]; return s; };
const proximite = (a, b) => (!a || !b ? 0 : a.genres[0] && a.genres[0] === b.genres[0] ? .55 + (a.genres.slice(1).some(g => b.genres.includes(g)) ? .2 : 0) : a.genres.some(g => b.genres.includes(g)) ? .35 : 0);

/* Un abandon seul est un indice faible. Rapprochés de moins de 90 min, ils forment une série qui pèse. */
const FORCE = [0, .1, .6, 1];
function seriesAbandons(evts, t) {
  const pannes = evts.filter(e => e.type === 'erreur');
  const l = evts.filter(e => e.type === 'abandon' && e.prog < .25 && !pannes.some(p => p.cle === e.cle && Math.abs(p.at - e.at) < 10 * MIN)).sort((a, b) => a.at - b.at), out = [];
  for (const e of l) { const d = out.at(-1); if (d && e.at - d.at(-1).at <= 90 * MIN) d.push(e); else out.push([e]); }
  return out.map(s => ({cles: s.map(e => e.cle), n: s.length, poids: FORCE[Math.min(3, s.length)] * .5 ** (Math.max(0, t - s.at(-1).at) / (20 * 36e5))})).filter(s => s.poids > .02);
}

/** Ce que le profil vient faire à ce moment : direct, reprise, séries ou films. evts : [{k: 'tv' | 'series' | 'films', cle, at}] */
function usages(evts, ctx) {
  const K = 6, base = USAGES[ctx.cadre], u = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v * K])), deja = new Set(); let w = K;
  for (const e of evts) { const c = e.cle + Math.floor(e.at / JOUR); if (e.at > ctx.t || deja.has(c)) continue; deja.add(c); const p = .5 ** ((ctx.t - e.at) / (90 * JOUR)) * pareil(moment(e.at), ctx) ** 2; w += p; if (e.k === 'series') { u.reprise += .65 * p; u.series += .35 * p; } else u[e.k] += p; }
  for (const k in u) u[k] /= w; return u;
}
/* Rangées possibles : [nom, usage, poids]. Les listes créées par l'utilisateur restent toujours affichées. */
const RANGEES = [['reprise', 'reprise', 1], ['direct', 'tv', 1], ['favoris:live', 'tv', .9], ['listes:live', 'tv', .6], ['choix', 'films', 1], ['duree', 'films', .9], ['top:vod', 'films', .8], ['neuf:vod', 'films', .7], ['favoris:vod', 'films', .6], ['pick:vod', 'films', .6], ['listes:vod', 'films', .5], ['series', 'series', 1], ['neuf:series', 'series', .8], ['top:series', 'series', .75], ['favoris:series', 'series', .7], ['pick:series', 'series', .6], ['listes:series', 'series', .5], ['genre:0', 'gout', 1], ['genre:1', 'gout', .8], ['genre:2', 'gout', .6]], TOUJOURS = /^(favoris|listes):/;
/** dispo : nombre de titres par rangée. Rend la mise en page : bandeau, forme de la première rangée, ordre du reste. */
function plan(ctx, u, dispo, {famille = false, max = 9} = {}) {
  const ok = k => ({tv: dispo.direct >= 4, reprise: dispo.reprise > 0, series: dispo.series >= 5, films: dispo.choix >= 5})[k], tete = Object.keys(u).filter(ok).sort((a, b) => u[b] - u[a])[0] || 'films';
  const forme = tete === 'tv' ? 'direct' : tete === 'films' ? (famille ? 'famille' : ctx.type === 'semaine' ? 'seance' : 'cinema') : tete, premier = {direct: 'direct', reprise: 'reprise', series: 'series', cinema: 'choix', seance: 'choix', famille: 'choix'}[forme];
  const poids = {...u, gout: .34}, pris = {}, reste = RANGEES.filter(([n]) => dispo[n] > 0), ordre = [], prend = x => { reste.splice(reste.indexOf(x), 1); ordre.push(x[0]); pris[x[1]] = (pris[x[1]] || 0) + 1; };
  const debut = reste.find(x => x[0] === premier); if (debut) prend(debut);
  while (reste.length && ordre.length < max) prend(reste.map(x => ({x, v: poids[x[1]] * x[2] * .6 ** (pris[x[1]] || 0)})).sort((a, b) => b.v - a.v)[0].x);
  for (const x of reste) if (TOUJOURS.test(x[0])) ordre.push(x[0]);
  return {forme, bandeau: {direct: null, famille: null, seance: null, reprise: 'reprise', series: 'series', cinema: 'vod'}[forme], ordre,
    formes: {direct: forme === 'direct' ? 'liste' : 'rail', choix: forme === 'famille' || forme === 'seance' ? 'mosaique' : ctx.type === 'weekend' && ctx.tranche !== 'matin' ? 'grand' : 'rail', series: forme === 'series' ? 'grand' : 'rail'}};
}

/** films : candidats déjà autorisés par l'app. connus : tous les titres cités par l'historique. Mêmes entrées, même ordre. */
function classer({films, connus, evts, lectures = [], sources, ctx, graine = 1, vus = {}}) {
  const ecarte = new Set(evts.filter(e => e.type === 'refus').map(e => e.cle)), liste = films.filter(o => !ecarte.has(o.cle));
  const froid = !sources.length || !liste.some(o => o.base > 0), ordre = (a, b) => b.score - a.score || b.o.note - a.o.note || a.o.ajout - b.o.ajout || (a.o.cle < b.o.cle ? -1 : 1);
  const V = vecteurs([...new Map([...connus.values(), ...liste].map(o => [o.cle, o])).values()]), series = seriesAbandons(evts, ctx.t), H = habitudes(lectures, connus, ctx);
  const [bas, haut] = H.med ? [Math.max(20, H.med - 30), ctx.tard ? Math.min(105, H.med + 25) : H.med + 25] : ctx.budget;
  const semaine = evts.filter(e => e.type === 'fini' && connus.has(e.cle) && ctx.t - e.at < 7 * JOUR), refus = evts.filter(e => e.type === 'refus' && connus.has(e.cle));
  const src = sources.filter(s => V.has(s.cle)), gouts = {}; for (const s of src) { const v = V.get(s.cle); for (const m in v) gouts[m] = (gouts[m] || 0) + s.p * v[m]; }
  const maxS = src.length ? Math.max(1e-9, ...liste.map(o => produit(gouts, V.get(o.cle)))) : 0;

  const items = liste.map(o => {
    const c = [], plus = (k, v) => { if (Math.abs(v) > .005) c.push({k, v}); }, d = o.duree, t = ton(o), serie = o.k === 'series';
    // Les goûts du profil
    if (froid || !(o.base > 0)) plus('populaire', (froid ? 26 : 8) * o.pop); else plus('gouts', 26 * o.base);
    if (o.note) plus('note', Math.max(-10, Math.min(10, (o.note - 6.5) * 4)));
    if (maxS > 1e-9) { const v = V.get(o.cle), p = src.map(s => ({s, v: produit(V.get(s.cle), v) * Math.sqrt(s.p)})).sort((x, y) => y.v - x.v)[0]; plus('proche', 14 * produit(gouts, v) / maxS); }
    // Le moment : d'abord les habitudes, le ton par défaut s'efface à mesure qu'elles se précisent
    const g = o.genres.slice(0, 2).map(x => ({x, v: H.gout(x)})).sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
    if (g) plus('habitude', 20 * g.v);
    plus('format', (serie ? 1 : -1) * 20 * (H.serie - .5) + (serie ? 6 : 0));
    if (t != null) plus('creneau', 11 * (1 - Math.abs(t - ctx.cible) / 1.6) * (1 - .7 * H.sur));
    if (d && !serie) plus('temps', d > haut ? -Math.min(30, 6 + (d - haut) * .45) : d < bas ? -Math.min(20, 4 + (bas - d) * .25) : 11); else if (!serie) plus('inconnu', -2);
    // Ce qui vient de se passer
    const n = vus[o.cle] || 0; plus('recence', (o.ajout < 60 ? 5 * (1 - o.ajout / 60) : 0) - Math.min(12, 3 * n));
    plus('repetition', -Math.min(8, semaine.reduce((s, e) => s + (o.genres[0] && connus.get(e.cle).genres[0] === o.genres[0] ? 4 * Math.max(.15, 1 - (ctx.t - e.at) / (7 * JOUR)) : 0), 0)));
    const pa = series.map(s => ({s, v: s.poids * s.cles.reduce((x, k) => x + proximite(o, connus.get(k)), 0) / s.n})).sort((x, y) => y.v - x.v); if (pa.length) plus('abandons', -Math.min(50, 74 * pa.reduce((x, y) => x + y.v, 0)));
    if (refus.length) plus('refus', -Math.min(30, 16 * refus.map(m => proximite(o, connus.get(m.cle))).sort((x, y) => y - x).slice(0, 3).reduce((x, y) => x + y, 0)));
    return {o, contrib: c, score: c.reduce((s, x) => s + x.v, 0)};
  }).sort(ordre);

  // Chaque titre posé freine les suivants du même genre. Deux places sur dix vont à la découverte.
  const reste = items.slice(), tete = [], nG = {}, nR = {}, un = o => o.genres[0] || '?';
  const frein = x => 7 * Math.min(3, nG[un(x.o)] || 0) + (x.o.real ? 1.5 * Math.min(3, nR[x.o.real] || 0) : 0) + 1.2 * Math.min(4, x.o.genres.slice(1).reduce((s, g) => s + (nG[g] || 0), 0));
  const poids = {}; for (const s of sources) for (const g of connus.get(s.cle)?.genres.slice(0, 2) || []) poids[g] = (poids[g] || 0) + s.p; const dominants = Object.keys(poids).sort((a, b) => poids[b] - poids[a] || (a < b ? -1 : 1)).slice(0, 3);
  const poser = (x, score, f) => { if (f) x.contrib.push({k: 'variete', v: -f}); x.score = score; reste.splice(reste.indexOf(x), 1); tete.push(x); nG[un(x.o)] = (nG[un(x.o)] || 0) + 1; nR[x.o.real] = (nR[x.o.real] || 0) + 1; };
  while (reste.length && tete.length < 30) {
    const r = tete.length;
    if (!froid && (r === 3 || r === 7) && reste.length > 4) {
      const deja = new Set(tete.map(x => un(x.o))), cand = reste.filter(x => x.o.genres.length && !x.o.genres.some(g => dominants.includes(g)) && !deja.has(un(x.o)) && !vus[x.o.cle] && x.o.note >= 7 && !x.contrib.some(c => (c.k === 'temps' && c.v < 0) || (c.k === 'habitude' && c.v < -8) || ((c.k === 'abandons' || c.k === 'refus') && c.v < -9))).slice(0, 6);
      if (cand.length) { const x = cand[Math.floor(hasard(graine * 31 + r)() * cand.length)], f = frein(x), but = tete[r - 1].score - .01, v = but - (x.score - f); if (v > 0) { x.contrib.push({k: 'decouverte', v}); poser(x, but, f); continue; } }
    }
    let best = null, bs = -Infinity; const plein = r < 5 && reste.some(x => (nG[un(x.o)] || 0) < 3); // bandeau : trois titres du même genre au plus
    for (const x of reste) { if (plein && nG[un(x.o)] >= 3) continue; const s = x.score - frein(x); if (s > bs + 1e-9) { bs = s; best = x; } } poser(best, bs, frein(best));
  }
  return {ctx, froid, series, dominants, habitudes: H, budget: [bas, haut], liste: [...tete, ...reste].map((x, i) => ({...x, rang: i + 1}))};
}

/** Genres à mettre en avant : les goûts du profil, ses habitudes à ce moment, et le ton du moment quand on le connaît peu. */
function genres(res, sources, connus, sauf = []) {
  const H = res.habitudes, n = {}, part = {}; let tot = 1; for (const x of res.liste) for (const g of x.o.genres.slice(0, 2)) n[g] = (n[g] || 0) + 1;
  for (const s of sources) for (const g of connus.get(s.cle)?.genres.slice(0, 2) || []) { part[g] = (part[g] || 0) + s.p; tot += s.p; }
  return Object.keys(n).filter(g => n[g] >= 6 && !sauf.includes(g)).map(g => ({g, v: 1.4 * H.gout(g) + 1.5 * (part[g] || 0) / tot + (g in TON ? .7 * (1 - Math.abs(TON[g] - res.ctx.cible) / 1.6) * (1 - .7 * H.sur) : 0)})).sort((a, b) => b.v - a.v || (a.g < b.g ? -1 : 1)).slice(0, 3).map(x => x.g);
}
const moteur = {moment, contexte, habitudes, usages, plan, genres, seriesAbandons, proximite, classer, JOURS};
if (typeof module === 'object' && module.exports) { module.exports = moteur; return; }

/* ================= Stockage : base séparée, créée au premier réglage seulement ================= */
const BASE = 'cstv-bxx3-web'; let base = null, file = Promise.resolve();
const existe = async () => { try { return !!base || (await indexedDB.databases()).some(d => d.name === BASE); } catch { return true; } };
const ouvre = () => base ??= new Promise((ok, non) => { const q = indexedDB.open(BASE, 1); q.onupgradeneeded = () => q.result.createObjectStore('data'); q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); base = null; }; ok(q.result); }; q.onerror = () => { base = null; non(q.error); }; });
const table = async (mode, f) => { const db = await ouvre(); return new Promise((ok, non) => { const t = db.transaction('data', mode), r = f(t.objectStore('data')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => non(t.error); }); };
const lire = async k => { try { return (await existe()) ? await table('readonly', s => s.get(k)) : undefined; } catch { return undefined; } };
const garde = (k, v) => { const x = JSON.parse(JSON.stringify(v)); return file = file.then(() => table('readwrite', s => s.put(x, k))).catch(() => {}); };
const efface = async () => { await file; try { if (await existe()) await table('readwrite', s => s.clear()); } catch { /* rien à effacer */ } };

/* ================= Branchement sur l'application ================= */
const NEUF = () => ({on: false, pannes: [], vus: {}});
let A, V, h, P, res, G = {}, charge = 0, ouvert = 0, geste = 0, attente = 0, dernierId = null, promesse = null, enCours = null, vivierMemo = {};
// Pour l'essai seulement : ?moment=vendredi-soir montre un autre moment. Aucun bouton n'y mène dans l'app.
const AILLEURS = new URLSearchParams(location.search).get('moment'), app = {}, actif = () => P.value.on, sauve = () => garde('p:' + A.pid.value, P.value), jourDe = t => Math.floor(t / JOUR);

function init(vue, a) {
  V = vue; h = V.h; A = a; const {shallowRef, watch} = V; P = shallowRef(NEUF()); res = shallowRef(null);
  watch(A.pid, () => { if (A.ready.value) void recharge(); }); watch(A.ready, () => calcule());
  watch(A.route, () => { if (actif() && chezSoi()) entree(); }); watch(A.playing, (n, a) => { if (a && !n && actif() && chezSoi()) entree(); });
  // Le catalogue et les recommandations arrivent juste après l'ouverture. Plus tard, on attend le prochain passage.
  watch(() => [A.version(), A.compte()], () => { if (actif() && (!res.value || Date.now() - ouvert < 15e3)) doucement(true); });
  for (const t of ['pointerdown', 'pointermove', 'touchmove', 'wheel', 'keydown']) addEventListener(t, () => { geste = Date.now(); }, {passive: true, capture: true});
  document.addEventListener('visibilitychange', () => { if (!document.hidden && actif() && chezSoi() && !A.options.value && !A.playing.value) entree(); });
  for (const [n, setup] of Object.entries(VUES)) app[n] = V.define({name: 'Bxx' + n, props: n === 'Reprendre' ? {g: {}} : n === 'Accueil' ? {seul: {type: Boolean}} : {}, setup});
  app.Accueil.__scopeId = A.portee; // mêmes styles que l'accueil de CSTV Web
}
function recharge() {
  const id = A.pid.value; if (id === dernierId) return promesse; dernierId = id; const n = ++charge; ouvert = Date.now(); clearTimeout(attente); P.value = NEUF(); res.value = null;
  return promesse = Promise.all([lire('p:' + id), lire('fiches')]).then(([p, f]) => { if (n !== charge) return; if (f) G = f; if (p) P.value = {on: p.on ?? !!p.mode, pannes: p.pannes || [], vus: p.vus || {}}; calcule(); });
}
/** Recalcule quand personne ne touche l'écran : rien ne bouge sous le doigt. */
function doucement(fiches) { clearTimeout(attente); attente = setTimeout(() => { if (!actif()) return; if (Date.now() - geste < 1200 || A.options.value) return doucement(fiches); calcule(true); if (fiches) void enrichit(); }, res.value ? 350 : 0); }
/** Nouveau passage à l'accueil : c'est là que l'ordre peut changer, jamais pendant un geste. */
const chezSoi = () => ['', 'home', undefined].includes(A.route.value[0]);
function entree() { if (res.value?.sig !== signature() || res.value.liste.some(({o}) => A.vu(o.g) || A.avis(o.g))) calcule(); } // un titre voté ou vu depuis : on refait
const signature = () => { const c = contexte(Date.now(), AILLEURS); return JSON.stringify([A.encours().map(g => g.key), A.favoris().length, A.pid.value, A.version(), c.nom, c.tard, historique().map(e => [e.type, e.cle])]); };

/* Signaux déjà connus de l'app, lus sans rien y écrire. */
const part = r => (r.pos <= 0 ? 1 : r.pos / r.dur);
function historique() {
  const out = [], joue = A.playing.value?.g?.key;
  for (const r of A.lus()) if (r.key.startsWith('vod:') && r.key !== joue && r.pos !== undefined && r.dur) { const p = part(r); if (p >= .8) out.push({type: 'fini', cle: r.key, at: r.at, prog: 1}); else if (p < .25) out.push({type: 'abandon', cle: r.key, at: r.at, prog: p}); }
  return out;
}
/** Habitudes : toutes les lectures datées du profil, sauf celles arrêtées presque aussitôt. */
const lectures = () => A.lectures().filter(r => r.key && r.at && r.dur && part(r) >= .15).sort((a, b) => b.at - a.at).slice(0, 800).map(r => ({cle: r.key, at: r.at, fini: part(r) >= .8}));
function sources() {
  const m = new Map(), met = (g, p) => { if (g && g.k !== 'live' && A.avis(g) >= 0 && !m.has(g.key)) m.set(g.key, {cle: g.key, g, p}); }, cat = A.groups();
  for (const k of ['vod', 'series']) for (const g of cat[k]) if (A.avis(g) === 1) met(g, 3);
  for (const g of A.favoris()) met(g, 2); for (const r of A.lus()) if (r.dur && part(r) >= .8) met(A.groupe(r.key), 1); return [...m.values()].slice(0, 120);
}
const hms = t => { const m = /^(\d+):(\d+)/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : 0; };
function film(g) {
  const f = G[g.key] || {}, e = A.fiche(g) || {}, m = g.main, gen = [...new Set([...A.genres((f.g || e.genres || []).join(' , ')), ...A.traits(g).genres])];
  return {cle: g.key, g, k: g.k, titre: m.t, genres: gen, note: f.r || e.r || (m.r < 9.9 ? m.r : 0) || 0, ajout: m.d ? Math.max(0, (Date.now() / 1e3 - m.d) / 86400) : 999, duree: g.k === 'vod' ? f.m || e.mins || hms(m.dur) || null : null, age: f.a ?? e.age ?? null, resume: f.p || e.plot || m.plot || '', real: (m.dir || '').split(/[,;|/]/)[0].trim(), pop: 0, base: 0, gout: null};
}
/* Candidats : un vivier borné, même sur un très gros catalogue. */
function vivier(kind) {
  const cat = A.groups()[kind], sig = [A.version(), A.pid.value, A.recos()[kind].length].join(), memo = vivierMemo[kind]; if (memo?.sig === sig && memo.cat === cat) return memo.l;
  const s = new Set(), met = l => { for (const g of l) if (s.size < 380) s.add(g); }, bien = (a, b) => b.main.r - a.main.r || b.main.d - a.main.d || (a.key < b.key ? -1 : 1);
  met(A.recos()[kind]); met(A.tops()[kind]); for (const r of A.rails()[kind]) met(r.all.slice(0, 30));
  const recents = A.recents()[kind].slice(0, 4000), par = {}; for (const g of recents.filter(g => g.main.r >= 6 && g.main.r < 9.6).sort(bien)) { const k = A.traits(g).genres[0] || '?'; if ((par[k] = (par[k] || 0) + 1) <= 14) met([g]); }
  met(recents.slice(0, 120)); const l = [...s]; vivierMemo[kind] = {sig, cat, l}; return l;
}
/** Recommandations actuelles de CSTV, puis son propre calcul d'affinités sur le reste du vivier. */
function reference(films, src, kind) {
  const nom = new Map(), utiles = src.filter(s => s.g.k === kind).map(s => ({id: s.cle, w: s.p, keys: A.cles(s.g, nom)})), aff = A.affinites(utiles), cles = new Map(films.map(o => [o.cle, A.cles(o.g)])), R = {director: 3, actor: 2, genre: 1, category: 0};
  const calc = aff.size ? A.classe(utiles, films.map(o => ({id: o.cle, keys: cles.get(o.cle), from: new Set(), r: o.note, d: o.g.main.d}))).general : [], ordre = [...new Set([...A.recos()[kind].map(g => g.key), ...calc])], place = new Map(ordre.map((k, i) => [k, i])), top = A.tops()[kind];
  for (const o of films) {
    const i = place.get(o.cle), t = top.indexOf(o.g); o.base = i === undefined ? 0 : 1 - .85 * i / Math.max(20, ordre.length); o.pop = t >= 0 ? 1 - t * .04 : Math.min(.55, Math.max(0, (o.note || 5) - 4) / 9);
    const k = cles.get(o.cle).filter(k => aff.has(k)).map(k => ({k, f: k.slice(0, k.indexOf('|')), s: aff.get(k).strength})).sort((a, b) => R[b.f] - R[a.f] || b.s - a.s)[0]; o.gout = k ? {f: k.f, n: nom.get(k.k) || k.k.split('|')[1]} : null;
  }
}
function calcule(affine) {
  if (!actif() || !A.ready.value) return; if ((document.querySelector('.hero .strip')?.scrollLeft ?? 9) < 9) debut();
  const moi = A.encours(), max = A.limite(), src = sources(), lec = lectures(), vu = new Set([...lec.map(l => l.cle), ...A.lus().map(r => r.key)]), films = [];
  for (const k of ['vod', 'series']) { const l = vivier(k).filter(g => !vu.has(g.key) && !A.vu(g) && !A.avis(g)).map(film).filter(o => max == null || (o.age != null && o.age <= max)); reference(l, src, k); films.push(...l); }
  const connus = new Map(films.map(o => [o.cle, o])), ajoute = k => { if (!connus.has(k)) { const g = A.groupe(k); if (g) connus.set(k, film(g)); } }, H = historique(), refus = [];
  src.forEach(s => ajoute(s.cle)); lec.forEach(l => ajoute(l.cle)); H.forEach(e => ajoute(e.cle)); for (const g of A.groups().vod) if (A.avis(g) < 0) { ajoute(g.key); refus.push({type: 'refus', cle: g.key, at: 0}); }
  const j = jourDe(Date.now()), vus = {}; for (const [k, l] of Object.entries(P.value.vus)) { const n = l.filter(x => x < j && x > j - 7).length; if (n) vus[k] = n; }
  const ctx = contexte(Date.now(), AILLEURS), r = classer({films, connus, sources: src, lectures: lec, ctx, graine: j, vus, evts: [...H, ...P.value.pannes.map(p => ({...p, type: 'erreur'})), ...refus]}); r.sig = signature(); r.sources = src; compose(r, src, connus, lec, moi); res.value = r;
  if (!AILLEURS) { const v = {}; for (const [k, l] of Object.entries(P.value.vus)) { const x = l.filter(n => n > j - 7); if (x.length) v[k] = x; } for (const k of r.une) v[k] = [...new Set([...(v[k] || []), j])]; P.value = {...P.value, vus: v}; void sauve(); }
  if (!affine) void enrichit();
}
/** Mise en page du moment : chaque titre n'apparaît qu'une fois parmi les rangées calculées. */
const FAMILLE = ['Animation', 'Familial'], QUAND = {matin: 'À voir ce matin', aprem: 'À voir cet après-midi', soir: 'À voir ce soir'};
function compose(r, src, connus, lec, encours) {
  const {ctx, habitudes: H} = r, u = usages([...lec.map(l => ({...l, k: l.cle.startsWith('series:') || l.cle.startsWith('ep:') ? 'series' : 'films'})), ...A.directs().map(e => ({k: 'tv', cle: e.key, at: e.at}))], ctx), pris = new Set();
  const tri = (f, n, parGenre = 99) => { const g = {}, l = []; for (const {o} of r.liste) { if (l.length >= n) break; const k = o.genres[0] || '?'; if (pris.has(o.cle) || !f(o) || (g[k] || 0) >= parGenre) continue; g[k] = (g[k] || 0) + 1; l.push(o); } return l; }, prend = l => { l.forEach(o => pris.add(o.cle)); return l.map(o => o.g); };
  const enfant = o => o.k === 'vod' && o.genres.some(g => FAMILLE.includes(g)) && !(o.age > 10), famille = ctx.cadre === 'weekend-matin' && (H.sur < .4 || FAMILLE.some(g => H.gout(g) > .1)) && tri(enfant, 6).length === 6, film = o => o.k === 'vod', serie = o => o.k === 'series';
  const court = ctx.cadre !== 'weekend-soir' && ctx.cadre !== 'weekend-aprem', taille = o => film(o) && (court ? o.duree && o.duree <= 105 : o.duree >= 120), gs = genres(r, src, connus, famille ? FAMILLE : []), cat = A.groups(), mien = k => A.standard(k).home && A.favorisDe(k).length, listes = k => A.listes(k).filter(l => l.list.length).length;
  const picks = r.picks = {}, dispo = {reprise: A.reglages.resume ? encours.length : 0, direct: cat.live.length, choix: tri(film, 5).length, duree: tri(taille, 25).length >= 12 ? 1 : 0, series: tri(serie, 5).length};
  for (const k of ['live', 'vod', 'series']) { dispo['favoris:' + k] = mien(k) ? 1 : 0; dispo['listes:' + k] = listes(k); if (k !== 'live') { dispo['neuf:' + k] = A.recents()[k].length; dispo['top:' + k] = A.tops()[k].length; dispo['pick:' + k] = (picks[k] = A.rails()[k].find(x => x.home && !gs.some(g => x.t.includes(g)))) ? 1 : 0; } } gs.forEach((g, i) => { dispo['genre:' + i] = 1; });
  const p = r.plan = plan(ctx, u, dispo, {famille}); r.usages = u; r.rails = {};
  const tete = p.bandeau === 'reprise' ? [encours[0], ...prend(tri(H.serie > .4 ? serie : () => true, 4, 2))] : p.bandeau ? prend(tri(p.bandeau === 'vod' ? film : serie, 5, 2)) : []; r.une = tete.map(g => g.key); r.repris = p.bandeau === 'reprise' ? encours[0].key : null;
  for (const n of p.ordre) { // dans l'ordre affiché : les premières rangées se servent d'abord
    const met = (titre, l) => { if (l.length > 3) r.rails[n] = {titre, list: prend(l)}; };
    if (n === 'choix') met(famille ? 'En famille' : p.forme === 'cinema' && ctx.cadre === 'weekend-soir' ? 'Soirée ciné' : QUAND[ctx.tranche], famille ? tri(enfant, 12) : tri(film, p.formes.choix === 'mosaique' ? 12 : 16, 4));
    else if (n === 'duree') met(court ? 'Moins de 1\u00a0h\u00a045' : 'Plus de 2\u00a0h', tri(taille, 16, 4)); else if (n === 'series') met('Séries à découvrir', tri(serie, 16, 4)); else if (n.startsWith('genre:')) met(PLURIEL[gs[n.slice(6)]] || gs[n.slice(6)], tri(o => o.genres.slice(0, 2).includes(gs[n.slice(6)]), 16));
  }
  const w = {}; for (const e of A.directs()) w[e.key] = (w[e.key] || 0) + .5 ** ((ctx.t - e.at) / (90 * JOUR)) * pareil(moment(e.at), ctx); r.chaines = w;
}
const PLURIEL = {Comédie: 'Comédies', Policier: 'Policiers', Documentaire: 'Documentaires', Drame: 'Drames', Mystère: 'Mystères', Romance: 'Romances', Thriller: 'Thrillers', Western: 'Westerns'};

/* Durées et résumés : le même service de fiches que l'app, gardés à part. */
async function enrichit() {
  if (enCours) { enCours.encore = true; return; } const moi = enCours = {}, id = A.pid.value;
  try {
    const t = Date.now(), vieux = g => { const f = G[g.key]; return !f || t - f.at > (f.id ? 30 : 3) * JOUR; }, q = [...new Set([...res.value.liste.slice(0, 90).map(x => x.o.g), ...res.value.sources.slice(0, 40).map(s => s.g), ...vivier('vod'), ...vivier('series')])].slice(0, 180).filter(vieux); if (!q.length) return; let n = 0;
    if (A.compte()) for (let i = 0; i < q.length; i += 20) { const b = q.slice(i, i + 20), r = await A.lot(b).catch(() => null); if (!r || !actif() || id !== A.pid.value) break; b.forEach((g, k) => { if (r[k]) { G[g.key] = {...r[k], at: t}; n++; } }); }
    else if (A.fournisseur()) for (const g of q.filter(g => g.k === 'vod').slice(0, 30)) { const x = await A.info(g).catch(() => null); if (!x || !actif()) break; G[g.key] = {...x, at: t}; n++; }
    if (!n) return; const e = Object.entries(G); if (e.length > 2500) G = Object.fromEntries(e.sort((a, b) => b[1].at - a[1].at).slice(0, 2000)); await garde('fiches', G); if (id === A.pid.value && actif()) doucement();
  } finally { enCours = null; if (moi.encore && actif()) void enrichit(); }
}

/* ================= Gestes ================= */
/* Le navigateur suit le titre affiché quand l'ordre change : on revient au premier une fois la page à jour. */
const debut = () => { setTimeout(() => document.querySelector('.hero .strip')?.scrollTo({left: 0, behavior: 'instant'}), 60); };
function bascule(on) { clearTimeout(attente); P.value = {...P.value, on}; void sauve(); if (on) calcule(); else res.value = null; }
function panne(g) { if (!g || g.k !== 'vod') return; P.value = {...P.value, pannes: [...P.value.pannes, {cle: g.key, at: Date.now()}].slice(-20)}; if (actif()) void sauve(); }
/** Le bandeau de l'accueil. null : celui de CSTV Web, inchangé. Liste vide : pas de bandeau à ce moment. */
function une() {
  const r = actif() && res.value; if (!r) return null; const suite = new Set(A.encours().map(g => g.key));
  // « videos » reste défini : le bandeau n'ira pas chercher, ni donc enregistrer, une fiche dans la base de l'app.
  return r.une.filter(k => k !== r.repris || suite.has(k)).map(k => A.groupe(k)).filter(Boolean).map(g => { const e = A.fiche(g), f = G[g.key]; return {g, x: e ? {...e, videos: e.videos?.length ? e.videos : ['']} : f?.id ? {genres: f.g || [], r: f.r, age: f.a, img: f.i, bg: f.b, videos: ['']} : null}; });
}
const suite = g => { const s = A.reste(g); return !!s && (!s.done || !!s.card?.next); }, reprend = g => !!(actif() && res.value && res.value.repris === g.key && suite(g));

/* ================= Vues, avec les composants de l'app. Aucune explication à l'écran. ================= */
const menu = (g, x = {}) => () => { A.options.value = {g, ...x}; }, appui = (v, g, x) => V.withDirectives(v, [[A.appui, menu(g, x)]]);
const bloc = (n, titre, corps, more) => h('section', {key: n}, [h('div', {class: 'head'}, [h('h2', titre), more && h('a', {class: 'more', href: more, 'aria-label': 'Voir tout : ' + titre}, 'Voir tout')]), corps]);
const image = g => G[g.key]?.b || A.fiche(g)?.bg || g.main.bg || A.image(g);
const FORMES = {
  grand: (n, t, l) => bloc(n, t, h('div', {class: 'scroll'}, l.map(g => appui(h('a', {key: g.key, class: 'bxx-grand', href: A.lien(g), 'aria-label': g.main.t}, [h(A.Poster, {src: image(g), spare: g.main.img, title: g.main.t, width: 500}), h('b', {class: 'one'}, g.main.t)]), g)))),
  mosaique: (n, t, l) => bloc(n, t, h('div', {class: 'bxx-mosaique'}, l.slice(0, innerWidth < 700 ? 6 : 12).map(g => h(A.Carte, {key: g.key, g})))),
  rail: (n, t, l, more) => h(A.Rail, {key: n, title: t, list: l, more}),
};
const KINDS = {vod: 'Films', series: 'Séries'};
function rangee(n, r) {
  const [a, k] = n.split(':'), x = r.rails[n], L = A.vers;
  if (x) return (FORMES[r.plan.formes[n]] || FORMES.rail)(n, x.titre, x.list);
  if (n === 'reprise') { const l = A.encours().filter(g => !(r.plan.bandeau === 'reprise' && A.reglages.hero && g.key === r.repris)); return l.length ? bloc(n, 'Continuer à regarder', h('div', {class: 'scroll'}, l.map(g => appui(h(A.Reprise, {key: g.key, g}), g, {resume: true}))), L('resume')) : null; }
  if (n === 'direct') { // les chaînes regardées à ce moment d'abord
    const vu = new Set(), l = [...A.chaines(), ...A.chainesFavorites()].filter(c => !vu.has(c.g.key) && vu.add(c.g.key)).sort((p, q) => (r.chaines[q.g.key] || 0) - (r.chaines[p.g.key] || 0)); for (const g of A.recents().live.slice(0, 24)) if (l.length < 12 && !vu.has(g.key)) l.push({g, item: g.main});
    return r.plan.formes.direct === 'liste' ? bloc(n, 'En direct', h('div', {class: 'bxx-chaines'}, l.slice(0, 6).map(c => appui(h(A.Chaine, {key: c.g.key, class: 'live', g: c.g, item: c.item}), c.g, {item: c.item}))), L('live')) : h(A.Rail, {key: n, title: 'TV en direct', rows: l, more: L('live')});
  }
  if (a === 'favoris') return k === 'live' ? h(A.Rail, {key: n, title: 'Favoris TV', rows: A.chainesFavorites(), more: L('favorites', 'live')}) : h(A.Rail, {key: n, title: k === 'vod' ? 'Films favoris' : 'Séries favorites', list: A.favorisDe(k), more: L('favorites', k)});
  if (a === 'listes') return A.listes(k).map(e => h(A.Rail, {key: e.id, title: e.name, ...(k === 'live' ? {rows: A.lignes('list:' + e.id)} : {list: e.list}), more: L('favorites', k, e.id)}));
  if (a === 'top') return h(A.Rail, {key: n, title: 'Top 10 ' + KINDS[k], list: A.tops()[k], ranks: true});
  if (a === 'neuf') return h(A.Rail, {key: n, title: k === 'vod' ? 'Nouveaux films' : 'Nouvelles séries', list: A.recents()[k].slice(0, 24), more: L(k, 'new')});
  if (a === 'pick') { const e = r.picks[k]; return e ? h(A.Rail, {key: n, title: e.t, list: e.list, more: e.all.length > e.list.length ? L(k, 'pick:' + e.key) : undefined}) : null; }
  return null;
}
const VUES = {
  /* Paramètres › Affichage & contenu : un seul interrupteur. */
  Interrupteur: () => () => h('section', {class: 'sec'}, [h('h3', ['Accueil intelligent ', h('span', {class: 'tag'}, 'Premium')]), h('p', 'L’accueil s’adapte au moment et à vos goûts.'), h(A.Interrupteur, {modelValue: actif(), 'onUpdate:modelValue': bascule, title: actif() ? 'Activé' : 'Désactivé', 'aria-label': 'Accueil intelligent'})]),
  /* Remplace toutes les rangées de l'accueil. */
  Accueil: q => () => { const r = res.value; return h('div', {class: ['page rails', 'bxx-' + (r?.plan.forme || ''), {alone: q.seul}]}, r ? r.plan.ordre.flatMap(n => rangee(n, r)) : []); },
  Reprendre: q => () => h('button', {class: 'btn main', onClick: () => A.joue(q.g)}, 'Reprendre'),
};
const montre = () => !!(actif() && res.value);
racine.BXX = Object.assign(app, {init, charge: () => recharge(), une, reprend, montre, panne, efface: async () => { await efface(); P.value = NEUF(); res.value = null; G = {}; }, moteur});
})(typeof window === 'object' ? window : globalThis);
