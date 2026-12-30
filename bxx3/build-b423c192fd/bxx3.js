/* CSTV Intelligence, greffée dans le miroir bxx/. Deux parties : le moteur (pur, testable) et les vues.
   Rien n'est écrit dans la base de l'app. Tout ce qui est propre à cette fonction vit dans « cstv-bxx3-web ». */
(function (racine) {
'use strict';
const JOUR = 864e5, MIN = 6e4;

/* ================= Moteur : aucune lecture de l'horloge, du réseau ni de la page ================= */
const MODES = {
  court: {nom: 'J’ai 25 min', budget: [3, 26], titre: 'Dans vos 25 minutes', change: 'Vous avez 25 minutes : les formats courts passent devant'},
  longue: {nom: 'Longue soirée', budget: [125, 230], cible: 0.8, titre: 'Pour une longue soirée', change: 'Une longue soirée : les grands formats remontent'},
  famille: {nom: 'Dimanche en famille', budget: [65, 125], cible: -1, ageMax: 10, titre: 'À regarder ensemble', change: 'En famille : seulement des films classés 10 ans ou moins'},
};
const tranche = h => (h < 5 ? 'nuit' : h < 12 ? 'matin' : h < 18 ? 'aprem' : h < 23 ? 'soir' : 'nuit');
const TRANCHES = {
  matin: {cible: -1, budget: [3, 95], titre: 'Pour commencer la journée', change: 'Ce matin : du court et du léger d’abord'},
  aprem: {cible: 0, budget: [70, 130], titre: 'Pour cet après-midi', change: 'Cet après-midi : l’ordre tient compte de l’heure'},
  soir: {cible: 0.8, budget: [80, 140], titre: 'Pour ce soir', change: 'Ce soir : des films plus prenants, à la bonne durée'},
  nuit: {cible: 0.5, budget: [60, 110], titre: 'Avant de dormir', change: 'Il est tard : les films trop longs reculent'},
};
const heure = t => { const d = new Date(t); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };
/** Moment réel ou aperçu (matin, soir, abandons), puis mode choisi par-dessus. */
function contexte(t, mode, apercu) {
  const d = new Date(t);
  if (apercu === 'matin') d.setHours(7, 40, 0, 0); else if (apercu) d.setHours(21, 10, 0, 0);
  const tr = tranche(d.getHours()), m = MODES[mode];
  return {t, heure: heure(+d), tranche: tr, mode: m ? mode : null, ageMax: null, ...TRANCHES[tr], ...(m || {})};
}
const TON = {Comédie: -1, Animation: -1, Familial: -1.1, Musique: -.4, Romance: -.5, Documentaire: -.3, Téléréalité: -.6, Aventure: .1, Fantastique: .2, Histoire: .4, Western: .5, Action: .6, 'Science-fiction': .6, Drame: .6, Mystère: .9, Policier: .9, Guerre: 1, Thriller: 1.2, Horreur: 1.6};
const ton = o => { const l = o.genres.filter(g => g in TON).slice(0, 2); return l.length ? l.reduce((s, g) => s + TON[g], 0) / l.length : null; };
const hasard = a => () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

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

/** films : candidats déjà autorisés par l'app. connus : tous les films cités par l'historique. Mêmes entrées, même ordre. */
function classer({films, connus, evts, sources, ctx, strat, graine = 1, vus = {}}) {
  const ecarte = new Set(evts.filter(e => e.type === 'moins' || e.type === 'vu').map(e => e.cle));
  // Contraintes strictes, avant tout calcul.
  const liste = films.filter(o => !ecarte.has(o.cle) && (ctx.ageMax == null || (o.age != null && o.age <= ctx.ageMax)));
  const froid = !sources.length || !liste.some(o => o.base > 0);
  const ordre = (a, b) => b.score - a.score || b.o.note - a.o.note || a.o.ajout - b.o.ajout || (a.o.cle < b.o.cle ? -1 : 1);
  const depart = o => (froid ? {k: 'populaire', v: 30 * o.pop} : {k: 'gouts', v: 30 * o.base, gout: o.gout});
  if (strat === 'A') return {ctx, strat, froid, series: [], dominants: [], liste: liste.map(o => { const c = [depart(o)]; return {o, contrib: c, score: c[0].v}; }).sort(ordre).map((x, i) => ({...x, rang: i + 1}))};

  const V = vecteurs([...new Map([...connus.values(), ...liste].map(o => [o.cle, o])).values()]), series = seriesAbandons(evts, ctx.t);
  const finis = evts.filter(e => e.type === 'fini' && connus.has(e.cle)), semaine = finis.filter(e => ctx.t - e.at < 7 * JOUR);
  const habitude = {}; let nh = 0;
  for (const e of finis) if (tranche(new Date(e.at).getHours()) === ctx.tranche) { nh++; connus.get(e.cle).genres.forEach((g, i) => { habitude[g] = (habitude[g] || 0) + (i ? .6 : 1); }); }
  const moins = evts.filter(e => e.type === 'moins' && connus.has(e.cle)), refus = evts.filter(e => e.type === 'refus' && connus.has(e.cle));
  const src = strat === 'C' ? sources.filter(s => V.has(s.cle)) : [], gouts = {};
  for (const s of src) { const v = V.get(s.cle); for (const m in v) gouts[m] = (gouts[m] || 0) + s.p * v[m]; }
  const maxS = src.length ? Math.max(1e-9, ...liste.map(o => produit(gouts, V.get(o.cle)))) : 0, [bas, haut] = ctx.budget;

  const items = liste.map(o => {
    const c = [], plus = (k, v, x) => { if (Math.abs(v) > .005) c.push({k, v, ...x}); }, d = o.duree, t = ton(o);
    const b = depart(o); plus(b.k, b.v, {gout: b.gout});
    if (o.note) plus('note', Math.max(-10, Math.min(11, (o.note - 6.5) * 4)));
    const hab = nh ? 6 * Math.min(1, o.genres.reduce((s, g) => s + (habitude[g] || 0), 0) / (nh + 2)) : 0;
    plus('creneau', (t == null ? 0 : 13 * (1 - Math.abs(t - ctx.cible) / 1.6)) + hab, {habitude: o.genres.find(g => (habitude[g] || 0) >= 3)});
    if (d) plus('temps', d > haut ? -Math.min(34, 8 + (d - haut) * .5) : d < bas ? -Math.min(24, 6 + (bas - d) * .3) : 15, {ecart: d > haut ? d - haut : d < bas ? d - bas : 0});
    else plus('inconnu', ctx.mode === 'court' || ctx.mode === 'longue' ? -14 : -2);
    const n = vus[o.cle] || 0; plus('recence', (o.ajout < 60 ? 5 * (1 - o.ajout / 60) : 0) - Math.min(12, 3 * n), {vus: n, ajout: o.ajout});
    plus('repetition', -Math.min(9, semaine.reduce((s, e) => s + (o.genres[0] && connus.get(e.cle).genres[0] === o.genres[0] ? 5 * Math.max(.15, 1 - (ctx.t - e.at) / (7 * JOUR)) : 0), 0)));
    const pa = series.map(s => ({s, v: s.poids * s.cles.reduce((x, k) => x + proximite(o, connus.get(k)), 0) / s.n})).sort((x, y) => y.v - x.v);
    if (pa.length) plus('abandons', -Math.min(50, 74 * pa.reduce((x, y) => x + y.v, 0)), {n: pa[0].s.n});
    const pm = moins.map(m => ({m, v: proximite(o, connus.get(m.cle))})).sort((x, y) => y.v - x.v);
    if (pm.length) plus('moins', -Math.min(30, 20 * pm.reduce((x, y) => x + y.v, 0)), {titre: connus.get(pm[0].m.cle).titre});
    if (refus.length) plus('refus', -5 * Math.max(...refus.map(m => proximite(o, connus.get(m.cle)))));
    if (maxS > 1e-9) {
      const v = V.get(o.cle), p = src.map(s => ({s, v: produit(V.get(s.cle), v) * Math.sqrt(s.p)})).sort((x, y) => y.v - x.v)[0];
      plus('proche', 16 * produit(gouts, v) / maxS, {titre: connus.get(p.s.cle)?.titre, aime: p.s.p === 3});
    }
    return {o, contrib: c, score: c.reduce((s, x) => s + x.v, 0)};
  }).sort(ordre);

  // Chaque titre posé freine les suivants du même genre. En C, deux places sur dix vont à la découverte.
  const reste = items.slice(), tete = [], nG = {}, nR = {}, un = o => o.genres[0] || '?';
  const frein = x => 3.2 * Math.min(4, nG[un(x.o)] || 0) + (x.o.real ? 1.5 * Math.min(3, nR[x.o.real] || 0) : 0) + (strat === 'C' ? 1.2 * Math.min(4, x.o.genres.slice(1).reduce((s, g) => s + (nG[g] || 0), 0)) : 0);
  const poids = {}; for (const s of sources) for (const g of connus.get(s.cle)?.genres.slice(0, 2) || []) poids[g] = (poids[g] || 0) + s.p;
  const dominants = Object.keys(poids).sort((a, b) => poids[b] - poids[a] || (a < b ? -1 : 1)).slice(0, 3);
  const poser = (x, score, f) => { if (f) x.contrib.push({k: 'variete', v: -f}); x.score = score; reste.splice(reste.indexOf(x), 1); tete.push(x); nG[un(x.o)] = (nG[un(x.o)] || 0) + 1; nR[x.o.real] = (nR[x.o.real] || 0) + 1; };
  while (reste.length && tete.length < 30) {
    const r = tete.length;
    if (strat === 'C' && !froid && (r === 3 || r === 7) && reste.length > 4) {
      const deja = new Set(tete.map(x => un(x.o)));
      const cand = reste.filter(x => x.o.genres.length && !x.o.genres.some(g => dominants.includes(g)) && !deja.has(un(x.o)) && !vus[x.o.cle] && x.o.note >= 7 && !x.contrib.some(c => (c.k === 'temps' && c.v < 0) || (c.k === 'inconnu' && c.v < -5) || ((c.k === 'abandons' || c.k === 'moins') && c.v < -9))).slice(0, 6);
      if (cand.length) { const x = cand[Math.floor(hasard(graine * 31 + r)() * cand.length)], f = frein(x), but = tete[r - 1].score - .01, v = but - (x.score - f); if (v > 0) { x.contrib.push({k: 'decouverte', v}); poser(x, but, f); continue; } }
    }
    let best = null, bs = -Infinity; for (const x of reste) { const s = x.score - frein(x); if (s > bs + 1e-9) { bs = s; best = x; } }
    poser(best, bs, frein(best));
  }
  for (const x of reste) { const f = frein(x); if (f) { x.contrib.push({k: 'variete', v: -f}); x.score -= f; } }
  reste.sort(ordre);
  return {ctx, strat, froid, series, dominants, vecteurs: V, liste: [...tete, ...reste].map((x, i) => ({...x, rang: i + 1}))};
}
function mesures(res, vus = {}) {
  const top = res.liste.slice(0, 10), [a, b] = res.ctx.budget; let p = 0, d = 0;
  top.forEach((x, i) => top.slice(i + 1).forEach(y => { p++; if (!x.o.genres.some(g => y.o.genres.includes(g))) d++; }));
  return {n: top.length, variete: p ? Math.round(100 * d / p) : 0, inedits: top.filter(x => !vus[x.o.cle]).length, budget: top.filter(x => x.o.duree >= a && x.o.duree <= b).length, connues: top.filter(x => x.o.duree).length};
}

/* Mots : aucune phrase sans signal réellement calculé. */
const duree = m => (m < 60 ? `${m}\u00a0min` : `${Math.floor(m / 60)}\u00a0h${m % 60 ? '\u00a0' + String(m % 60).padStart(2, '0') : ''}`);
const nieme = n => (n === 1 ? '1er' : n + 'e');
const de = n => (/^[aeiouyh]/i.test(n.normalize('NFD')) ? 'd’' : 'de ') + n;
const LE = {Action: 'l’action', Aventure: 'l’aventure', Animation: 'l’animation', Comédie: 'les comédies', Policier: 'le policier', Documentaire: 'les documentaires', Drame: 'les drames', Familial: 'les films familiaux', Fantastique: 'le fantastique', Histoire: 'les films historiques', Horreur: 'l’horreur', Musique: 'les films musicaux', Mystère: 'les mystères', Romance: 'la romance', 'Science-fiction': 'la science-fiction', Thriller: 'les thrillers', Guerre: 'les films de guerre', Western: 'les westerns', Téléréalité: 'la téléréalité'};
const le = g => LE[g] || g;
function phrase(c, o, ctx) {
  const d = o.duree && duree(o.duree), oui = c.v > 0, serie = o.k === 'series';
  switch (c.k) {
    case 'gouts': { const g = c.gout; return !g ? 'Recommandé par CSTV d’après vos films' : g.f === 'director' ? `Vous avez apprécié plusieurs films ${de(g.n)}` : g.f === 'actor' ? `Avec ${g.n}, très présent dans vos films` : g.f === 'genre' ? `Vous regardez souvent ${le(g.n)}` : 'D’une catégorie que vous regardez souvent'; }
    case 'populaire': return 'Bien placé dans votre catalogue';
    case 'note': return `${oui ? 'Bien noté' : 'Note modeste'} : ${o.note.toFixed(1).replace('.', ',')} sur 10`;
    case 'creneau': return !oui ? (ctx.cible < 0 ? 'Plutôt intense pour ce moment' : 'Plutôt léger pour ce moment') : ctx.mode === 'famille' ? 'Un ton qui convient à toute la famille' : c.habitude ? `À cette heure, vous allez souvent vers ${le(c.habitude)}` : ctx.tranche === 'matin' ? 'Un ton léger pour le matin' : ctx.cible > .4 ? 'Assez prenant pour ce moment' : 'Un ton qui va bien à ce moment';
    case 'temps': return serie && oui ? `Épisodes de ${d} : ça tient dans le temps prévu` : oui ? (ctx.mode === 'court' ? `${d} : tient dans vos 25 minutes` : ctx.mode === 'longue' ? `${d} : de quoi remplir la soirée` : `${d} : la bonne durée pour ce moment`) : c.ecart > 0 ? `${d} : ${duree(c.ecart)} de plus que le temps prévu` : `${d} : un peu court pour ce moment`;
    case 'inconnu': return 'Durée inconnue';
    case 'recence': return c.vus && !oui ? `Déjà proposé ${c.vus} jour${c.vus > 1 ? 's' : ''} cette semaine` : c.ajout < 1 ? 'Ajouté aujourd’hui' : `Ajouté il y a ${Math.floor(c.ajout)} jour${c.ajout >= 2 ? 's' : ''}`;
    case 'repetition': return 'Vous avez vu ce genre ces derniers jours';
    case 'abandons': return c.n > 2 ? `Vous venez d’arrêter ${c.n} films proches de celui-ci` : c.n === 2 ? 'Vous avez arrêté deux films proches de suite' : 'Vous avez arrêté un film proche : simple indice';
    case 'moins': return `Proche de « ${c.titre} », que vous avez écarté`;
    case 'refus': return 'Ressemble à un film que vous n’avez pas aimé';
    case 'proche': return c.titre ? `${c.aime ? 'Dans l’esprit de' : 'Proche de'} « ${c.titre} »${c.aime ? ', que vous avez aimé' : ''}` : 'Résumé proche de vos films';
    case 'variete': return 'D’autres films du même genre sont déjà plus haut';
    case 'decouverte': return 'Un pas de côté, hors de vos habitudes';
  }
  return '';
}
const NOMS = {gouts: 'Recommandations CSTV', populaire: 'Popularité', note: 'Note', creneau: 'Moment', temps: 'Temps disponible', inconnu: 'Durée inconnue', recence: 'Nouveauté', repetition: 'Genre déjà vu', abandons: 'Films arrêtés', moins: 'Moins de ça', refus: 'Je n’aime pas', proche: 'Résumé proche', variete: 'Variété', decouverte: 'Découverte'};
const PARLE = {decouverte: 3, temps: 1.1, proche: 1.25, gouts: .75, creneau: .85, note: .45, recence: 1.4, populaire: .5};
function raisons(x, ctx) {
  const deja = new Set(), l = x.contrib.map(c => ({...c, w: Math.abs(c.v) * (PARLE[c.k] || 1), texte: phrase(c, x.o, ctx)})).filter(c => Math.abs(c.v) > 1.2 && !(c.k === 'variete' && c.v > -3)).sort((a, b) => b.w - a.w).filter(c => !deja.has(c.texte) && deja.add(c.texte));
  return {pour: l.filter(c => c.v > 0), contre: l.filter(c => c.v < 0)};
}
function mouvements(avant, apres) {
  const ra = new Map(avant.liste.map(x => [x.o.cle, x])), out = [], val = (y, k) => y.contrib.reduce((s, c) => s + (c.k === k ? c.v : 0), 0);
  for (const x of apres.liste) {
    const p = ra.get(x.o.cle); if (!p || p.rang === x.rang) continue;
    const haut = x.rang < p.rang; let best = null;
    for (const c of x.contrib) if (c.k !== 'variete' && c.k !== 'gouts' && c.k !== 'populaire') { const d = val(x, c.k) - val(p, c.k); if ((d > 0) === haut && Math.sign(c.v) === Math.sign(d) && Math.abs(d) > 1.5 && (!best || Math.abs(d) > Math.abs(best.d))) best = {c, d}; }
    out.push({o: x.o, de: p.rang, a: x.rang, texte: best ? phrase(best.c, x.o, apres.ctx) : haut ? 'Remonte parce que d’autres titres reculent' : 'D’autres titres passent devant'});
  }
  return out;
}
const moteur = {MODES, TRANCHES, contexte, tranche, seriesAbandons, proximite, classer, mesures, raisons, mouvements, phrase, duree, vecteurs, produit};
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
const NEUF = () => ({mode: null, strat: 'C', graine: 1, evts: [], pannes: [], vus: {}, votes: []});
let A, V, h, P, apercu, res, change, pose, fiche, etat, G = {}, charge = 0, avant = null, passage = 0, tour, lab, duel;
const app = {}, actif = () => !!P.value.mode, autorise = () => A.ready.value && A.groups().vod.length > 0;
const jourDe = t => Math.floor(t / JOUR);
const sauve = () => garde('p:' + A.pid.value, P.value);
const copie = o => JSON.parse(JSON.stringify(o));

function init(vue, a) {
  V = vue; h = V.h; A = a; const {ref, shallowRef, watch} = V;
  P = shallowRef(NEUF()); apercu = ref(null); res = shallowRef(null); change = shallowRef(null); pose = shallowRef(null); fiche = shallowRef(null); etat = ref({fait: 0, total: 0}); tour = ref(0); lab = ref(''); duel = shallowRef(null);
  watch(A.pid, () => { if (A.ready.value) void recharge(); }); watch(A.ready, () => { if (actif()) calcule(); });
  watch(A.route, n => { fiche.value = null; if (actif() && ['', 'home', undefined, 'intelligence'].includes(n[0])) entree(); });
  // Le catalogue et les recommandations arrivent juste après l'ouverture. Plus tard, on attend le prochain passage.
  watch(() => [A.version(), A.compte()], () => { if (actif() && (!res.value || Date.now() - ouvert < 15e3)) doucement(true); });
  for (const t of ['pointerdown', 'pointermove', 'touchmove', 'wheel', 'keydown']) addEventListener(t, () => { geste = Date.now(); }, {passive: true, capture: true});
  for (const [n, setup] of Object.entries(VUES)) app[n] = V.define({name: 'Bxx' + n, props: n === 'Accueil' || n === 'Page' || n === 'Global' ? {} : {g: {}, fermer: {}, plein: {type: Boolean}}, setup});
}
let ouvert = 0, geste = 0, attente = 0, dernierId = null, promesse = null;
function recharge(force) {
  const id = A.pid.value; if (!force && id === dernierId) return promesse; dernierId = id; const n = ++charge; ouvert = Date.now(); clearTimeout(attente);
  P.value = NEUF(); res.value = change.value = pose.value = fiche.value = duel.value = null; apercu.value = null; avant = null;
  return promesse = Promise.all([lire('p:' + id), lire('fiches')]).then(([p, f]) => { if (n !== charge) return; if (f) G = f; if (p) P.value = {...NEUF(), ...p}; if (actif()) calcule(); });
}
/** Recalcule quand personne ne touche l'écran : rien ne bouge sous le doigt. */
function doucement(fiches) { clearTimeout(attente); attente = setTimeout(() => { if (!actif()) return; if (Date.now() - geste < 1200 || fiche.value || pose.value) return doucement(fiches); calcule(true); if (fiches) void enrichit(); }, res.value ? 350 : 0); }
/** Nouveau passage à l'accueil : c'est là que l'ordre peut changer, jamais pendant un geste. */
function entree() {
  passage++; pose.value = null; const sig = signature();
  if (res.value && res.value.sig === sig) return;
  avant = res.value; calcule();
}
const cfg = () => ({mode: P.value.mode, apercu: apercu.value, strat: P.value.strat, graine: P.value.graine, evts: P.value.evts});
const signature = () => JSON.stringify([cfg(), A.pid.value, A.version(), contexte(Date.now(), P.value.mode, apercu.value).tranche, historique().map(e => [e.type, e.cle, Math.round(e.prog * 20)])]);

/* Signaux déjà connus de l'app, lus sans rien y écrire. */
function historique() {
  const out = [], joue = A.playing.value?.g?.key;
  for (const r of A.lus()) {
    if (!r.key.startsWith('vod:') || r.key === joue || r.pos === undefined || !r.dur) continue;
    const p = r.pos <= 0 ? 1 : r.pos / r.dur; if (p >= .8) out.push({type: 'fini', cle: r.key, at: r.at, prog: 1}); else if (p < .25) out.push({type: 'abandon', cle: r.key, at: r.at, prog: p});
  }
  return out;
}
function sources() {
  const m = new Map(), met = (g, p) => { if (g && g.k !== 'live' && A.avis(g) >= 0 && !m.has(g.key)) m.set(g.key, {cle: g.key, g, p}); };
  const cat = A.groups(); for (const k of ['vod', 'series']) for (const g of cat[k]) if (A.avis(g) === 1) met(g, 3);
  for (const g of A.favoris()) met(g, 2); for (const r of A.lus()) if (r.dur && (r.pos <= 0 || r.pos / r.dur >= .8)) met(A.groupe(r.key), 1);
  return [...m.values()].slice(0, 120);
}
const hms = t => { const m = /^(\d+):(\d+)/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : 0; };
function film(g, x = {}) {
  const f = G[g.key] || {}, e = A.fiche(g) || {}, m = g.main, gen = [...new Set([...A.genres((f.g || e.genres || []).join(' , ')), ...A.traits(g).genres])];
  const spot = A.lus().find(r => r.key === g.key && !r.eid && r.dur);
  return {cle: g.key, g, k: g.k, titre: m.t, genres: gen, note: f.r || e.r || (m.r < 9.9 ? m.r : 0) || 0, ajout: m.d ? Math.max(0, (Date.now() / 1e3 - m.d) / 86400) : 999, duree: f.m || e.mins || hms(m.dur) || (spot ? Math.round(spot.dur / MIN) : 0) || null, age: f.a ?? e.age ?? null, resume: f.p || e.plot || m.plot || '', real: (m.dir || '').split(/[,;|/]/)[0].trim(), pop: 0, base: 0, gout: null, ...x};
}

/* Candidats : un vivier borné, même sur un très gros catalogue. */
let vivierMemo = null;
function vivier(kind, famille) {
  const cat = A.groups()[kind], sig = [A.version(), A.pid.value, kind, famille, cat.length, A.recos()[kind].length].join(); if (vivierMemo?.[kind]?.sig === sig && vivierMemo[kind].cat === cat) return vivierMemo[kind].l;
  const s = new Set(), met = l => { for (const g of l) if (s.size < 520) s.add(g); }, bien = (a, b) => b.main.r - a.main.r || b.main.d - a.main.d || (a.key < b.key ? -1 : 1);
  if (famille) { const l = []; for (const g of cat) { const t = A.traits(g).genres; if (t.includes('Familial') || t.includes('Animation')) l.push(g); } met(l.filter(g => g.main.r < 9.6).sort(bien).slice(0, 260)); }
  met(A.recos()[kind]); met(A.tops()[kind]); for (const r of A.rails()[kind]) met(r.all.slice(0, 40));
  met(cat.filter(g => G[g.key]?.m && G[g.key].m <= 30).slice(0, 80));
  const recents = A.recents()[kind].slice(0, 4000), par = {};
  for (const g of [...recents].filter(g => g.main.r >= 6 && g.main.r < 9.6).sort(bien)) { const k = A.traits(g).genres[0] || '?'; if ((par[k] = (par[k] || 0) + 1) <= 14) s.size < 520 && s.add(g); }
  met(recents.slice(0, 160)); const l = [...s]; (vivierMemo ||= {})[kind] = {sig, cat, l}; return l;
}
/** Recommandations actuelles de CSTV, puis son propre calcul d'affinités sur le reste du vivier. */
function reference(films, src, kind) {
  const nom = new Map(), utiles = src.filter(s => s.g.k === kind).map(s => ({id: s.cle, w: s.p, keys: A.cles(s.g, nom)})), aff = A.affinites(utiles), cles = new Map(films.map(o => [o.cle, A.cles(o.g)]));
  const calc = aff.size ? A.classe(utiles, films.map(o => ({id: o.cle, keys: cles.get(o.cle), from: new Set(), r: o.note, d: o.g.main.d}))).general : [];
  const ordre = [...new Set([...A.recos()[kind].map(g => g.key), ...calc])], place = new Map(ordre.map((k, i) => [k, i])), top = A.tops()[kind];
  for (const o of films) {
    const i = place.get(o.cle); o.base = i === undefined ? 0 : 1 - .85 * i / Math.max(20, ordre.length);
    const t = top.indexOf(o.g); o.pop = t >= 0 ? 1 - t * .04 : Math.min(.55, Math.max(0, (o.note || 5) - 4) / 9);
    const forte = cles.get(o.cle).filter(k => aff.has(k)).map(k => ({k, f: k.slice(0, k.indexOf('|')), s: aff.get(k).strength})).sort((a, b) => ({director: 3, actor: 2, genre: 1, category: 0})[b.f] - ({director: 3, actor: 2, genre: 1, category: 0})[a.f] || b.s - a.s)[0];
    o.gout = forte ? {f: forte.f, n: nom.get(forte.k) || forte.k.split('|')[1]} : null;
  }
}
function prepare(mode) {
  const max = A.limite(), src = sources(), films = [], kinds = mode === 'court' ? ['vod', 'series'] : ['vod'];
  for (const k of kinds) { const l = vivier(k, mode === 'famille').map(g => film(g)).filter(o => max == null || (o.age != null && o.age <= max)); reference(l, src, k); films.push(...(k === 'series' ? l.filter(o => o.duree) : l)); }
  const connus = new Map(films.map(o => [o.cle, o])), ajoute = k => { if (!connus.has(k)) { const g = A.groupe(k); if (g) connus.set(k, film(g)); } };
  src.forEach(s => ajoute(s.cle)); historique().forEach(e => ajoute(e.cle)); P.value.evts.forEach(e => ajoute(e.cle));
  const refus = []; for (const g of A.groups().vod) if (A.avis(g) < 0) { ajoute(g.key); refus.push({type: 'refus', cle: g.key, at: 0}); }
  return {films, connus, sources: src, refus};
}
const dejaVus = () => { const j = jourDe(Date.now()), out = {}; for (const [k, l] of Object.entries(P.value.vus)) { const n = l.filter(x => x < j && x > j - 7).length; if (n) out[k] = n; } return out; };
/** Aperçu « après 3 abandons » : comme si l'on venait d'arrêter trois films du genre le mieux placé. Rien n'est enregistré. */
function simules(d, c) {
  const t = Date.now(), l = classer({...d, evts: [...historique(), ...d.refus, ...c.evts], ctx: contexte(t, null, 'soir'), strat: 'C', graine: c.graine, vus: dejaVus()}).liste, g = l[0]?.o.genres[0];
  return l.filter(x => x.o.genres[0] === g).slice(1, 4).map((x, i) => ({type: 'abandon', cle: x.o.cle, at: t - (40 - i * 15) * MIN, prog: .05, simule: true}));
}
function range(d, c) {
  const s = c.apercu === 'abandons' ? simules(d, c) : [], ctx = contexte(Date.now(), c.mode, c.apercu), evts = [...historique().filter(e => !s.length || e.type !== 'abandon'), ...P.value.pannes.map(p => ({...p, type: 'erreur'})), ...d.refus, ...c.evts, ...s], arretes = new Set(s.map(e => e.cle));
  const r = classer({...d, films: d.films.filter(o => !arretes.has(o.cle)), evts, ctx, strat: c.strat, graine: c.graine, vus: dejaVus()}); r.simules = s.map(e => d.connus.get(e.cle).titre); return r;
}
function calcule(affine) {
  if (!actif() || !A.ready.value) return; if ((document.querySelector('.hero .strip')?.scrollLeft ?? 9) < 9) haut(); const d = prepare(P.value.mode), c = cfg(), r = range(d, c), p = avant || range(d, {...c, strat: 'A', mode: 'auto', apercu: null});
  r.cfg = c; r.sig = signature(); r.d = d; res.value = r; duel.value = null; const mv = mouvements(p, r);
  const visible = mv.filter(m => m.a <= 8 && m.a < m.de).sort((a, b) => a.a - b.a).slice(0, 2), bas = mv.filter(m => m.de <= 8 && m.a > m.de).sort((a, b) => a.de - b.de)[0];
  change.value = {titre: titreChange(r, avant ? avant.cfg.evts : c.evts), base: avant ? 'Par rapport à votre accueil d’avant' : 'Par rapport aux recommandations actuelles de CSTV', items: [...visible, ...(bas ? [bas] : [])]};
  if (!affine) void enrichit(); marque();
}
function titreChange(r, ev) {
  const c = r.cfg, der = c.evts.at(-1); if (c.evts.length > ev.length && der) return `« ${der.titre} » ${der.type === 'moins' ? 'écarté : les films proches reculent' : 'déjà vu : la suite avance'}`;
  if (c.evts.length < ev.length) return 'Annulé : l’ordre d’avant est revenu';
  const s = r.series.find(x => x.n > 2) || r.series.find(x => x.n > 1); if (s && !r.ctx.mode) { const g = r.d.connus.get(s.cles[0])?.genres[0]; return `${s.n} films arrêtés de suite : ${g ? le(g) + (/^les /.test(le(g)) ? ' reculent' : ' recule') : 'les films proches reculent'}`; }
  return r.ctx.change;
}
/** Retient ce qui a été montré, un jour à la fois, pour ne pas reproposer sans fin les mêmes films. */
function marque() { if (apercu.value) return; const j = jourDe(Date.now()), v = {}; for (const [k, l] of Object.entries(P.value.vus)) { const x = l.filter(n => n > j - 7); if (x.length) v[k] = x; } for (const x of res.value.liste.slice(0, 5)) v[x.o.cle] = [...new Set([...(v[x.o.cle] || []), j])]; P.value = {...P.value, vus: v}; void sauve(); }

/* Durées, classifications et résumés : le même service de fiches que l'app, gardés à part. */
let enCours = null;
async function enrichit() {
  if (enCours) { enCours.encore = true; return; } const moi = enCours = {}, id = A.pid.value;
  try {
    const t = Date.now(), vieux = g => { const f = G[g.key]; return !f || t - f.at > (f.id ? 30 : 3) * JOUR; }, m = P.value.mode;
    const l = [...new Set([...res.value.liste.map(x => x.o.g), ...vivier('vod', m === 'famille'), ...res.value.d.sources.slice(0, 40).map(s => s.g)])].slice(0, m === 'court' ? 120 : 160);
    if (m === 'court') l.push(...vivier('series').slice(0, 40)); const q = l.filter(vieux); if (!q.length) return;
    etat.value = {fait: 0, total: q.length}; let n = 0;
    if (A.compte()) {
      for (let i = 0; i < q.length; i += 20) { const b = q.slice(i, i + 20), r = await A.lot(b).catch(() => null); if (!r || !actif() || id !== A.pid.value) break; b.forEach((g, j) => { if (r[j]) { G[g.key] = {...r[j], at: t}; n++; } }); etat.value = {fait: Math.min(q.length, i + 20), total: q.length}; }
    } else if (A.fournisseur()) {
      for (const g of q.filter(g => g.k === 'vod').slice(0, 30)) { const x = await A.info(g).catch(() => null); if (!x) break; G[g.key] = {...x, at: t}; n++; etat.value = {fait: etat.value.fait + 1, total: 30}; }
    }
    if (!n) return; const e = Object.entries(G); if (e.length > 2500) G = Object.fromEntries(e.sort((a, b) => b[1].at - a[1].at).slice(0, 2000));
    await garde('fiches', G); vivierMemo = null; if (id === A.pid.value && actif()) doucement();
  } finally { etat.value = {fait: 0, total: 0}; const e = moi.encore; enCours = null; if (e && actif()) void enrichit(); }
}

/* ================= Gestes ================= */
/* Le navigateur suit le film affiché quand l'ordre change : on revient au premier une fois la page à jour. */
const haut = () => { setTimeout(() => document.querySelector('.hero .strip')?.scrollTo({left: 0, behavior: 'instant'}), 60); };
function change_(f, garder) { avant = actif() ? res.value : null; clearTimeout(attente); f(); if (!garder) pose.value = null; void sauve(); if (actif()) calcule(); else { res.value = change.value = null; } }
const choisir = m => { change_(() => { const n = P.value.mode === m ? null : m; if (!n) apercu.value = null; P.value = {...P.value, mode: n}; }); haut(); };
const apercevoir = a => { change_(() => { apercu.value = apercu.value === a ? null : a; if (P.value.mode !== 'auto') P.value = {...P.value, mode: 'auto'}; }); haut(); };
function signaler(type, g) {
  const x = res.value?.liste.find(y => y.o.cle === g.key); if (P.value.evts.some(e => e.cle === g.key)) return;
  change_(() => { P.value = {...P.value, evts: [...P.value.evts, {type, cle: g.key, titre: g.main.t, at: Date.now()}]}; if (x) pose.value = {x, i: affichee().findIndex(y => y.o.cle === g.key), mot: type === 'moins' ? 'Écarté' : 'Déjà vu'}; }, true);
  fiche.value = null; A.dire(type === 'moins' ? 'C’est noté. Les films proches reculent.' : 'Déjà vu : ce film ne vous sera plus proposé ici.');
}
const annuler = cle => { change_(() => { P.value = {...P.value, evts: cle ? P.value.evts.filter(e => e.cle !== cle) : P.value.evts.slice(0, -1)}; }); A.dire('Annulé.'); };
/** Le film touché garde sa place jusqu'au prochain passage. */
function affichee() { const l = (res.value?.liste || []).slice(), p = pose.value; if (p && p.i >= 0 && !l.some(x => x.o.cle === p.x.o.cle)) l.splice(p.i, 0, p.x); return l; }
const trouve = g => g && res.value?.liste.find(x => x.o.cle === g.key);
function panne(g) { if (!g || g.k !== 'vod') return; P.value = {...P.value, pannes: [...P.value.pannes, {cle: g.key, at: Date.now()}].slice(-20)}; if (actif()) void sauve(); }
function une() {
  if (!actif() || !res.value) return null; const l = affichee().slice(0, 5); if (l.length < 2) return null;
  // « videos » reste défini : le bandeau n'ira pas chercher, ni donc enregistrer, une fiche dans la base de l'app.
  return l.map(({o}) => { const e = A.fiche(o.g), f = G[o.cle]; return {g: o.g, x: e ? {...e, videos: e.videos?.length ? e.videos : ['']} : f?.id ? {genres: f.g || [], r: f.r, age: f.a, img: f.i, bg: f.b, videos: ['']} : null}; });
}

/* ================= Vues, avec les composants et les couleurs de l'app ================= */
const bouton = (t, on, x = {}) => h('button', {class: 'btn', onClick: on, ...x}, t);
const puce = (t, on, actifs) => h('button', {class: ['chip', {on: actifs}], 'aria-pressed': actifs, onClick: on}, t);
const quand = r => { const c = r.ctx, a = r.cfg.apercu; return (a ? `Aperçu, comme ${a === 'matin' ? 'un matin' : 'un soir'} à ${c.heure}` : `Maintenant, ${c.heure}`) + (c.mode ? ` · ${c.nom}` : ''); };
const VUES = {
  Accueil: () => () => {
    if (!autorise()) return null; const p = P.value, r = res.value, on = actif(), ch = change.value, L = affichee(), base = une() && A.reglages.hero ? 5 : 0;
    const barre = h('section', {class: 'bxx-barre', 'aria-label': 'Que regarder maintenant ?'}, [
      h('div', {class: 'head'}, [h('h2', 'Que regarder maintenant ?'), h('a', {class: 'more', href: '#/intelligence'}, 'Régler')]),
      h('div', {class: 'scroll bxx-puces'}, [puce('Selon l’heure', () => choisir('auto'), p.mode === 'auto'), ...Object.entries(MODES).map(([k, m]) => puce(m.nom, () => choisir(k), p.mode === k))]),
      on && h('div', {class: 'scroll bxx-puces bxx-petit', role: 'group', 'aria-label': 'Comparer le même accueil'}, [h('span', {class: 'dim'}, 'Comparer :'), ...[['matin', 'Un matin'], ['soir', 'Un soir'], ['abandons', 'Après 3 abandons']].map(([k, t]) => puce(t, () => apercevoir(k), apercu.value === k))]),
    ]);
    if (!on || !r) return h('div', {class: 'bxx'}, [barre]);
    const info = [quand(r), etat.value.total ? `lecture des durées, ${etat.value.fait} sur ${etat.value.total}` : ''].filter(Boolean).join(' · '), der = p.evts.at(-1), dans = L.filter(x => x.o.duree && x.o.duree >= r.ctx.budget[0] && x.o.duree <= r.ctx.budget[1]).length, connues = L.filter(x => x.o.duree).length;
    const note = !L.length ? (r.ctx.ageMax != null ? 'Aucun film dont la classification est connue et convient à tous. Rien n’est proposé au hasard.' : 'Aucun film à proposer dans ce catalogue.')
      : !connues && !etat.value.total ? 'Les durées de vos films ne sont pas connues ici : reliez votre compte CSTV pour en tenir compte.'
        : p.mode === 'court' && !dans && !etat.value.total ? `Aucun titre de 25 min parmi les ${connues} dont la durée est connue : les plus courts passent devant.` : r.froid ? 'CSTV n’a pas encore de recommandations pour ce profil : on part des films les mieux placés.' : '';
    const suite = [], pris = new Set(L.slice(0, base + 20).map(x => x.o.cle)), rang = (t, l) => l.length && suite.push(h(A.Rail, {key: t, title: t, list: l}));
    if (p.mode === 'court') { const fin = A.encours().filter(g => { const s = A.reste(g); return s && s.dur && !s.done && s.pos > 0 && (s.dur - s.pos) / MIN <= 25; }); if (fin.length) suite.push(h(A.Rail, {key: 'fin', title: 'À finir en 25 minutes', list: fin, resume: true})); }
    rang(r.series.some(s => s.n > 2) && !r.ctx.mode ? 'Pour changer de registre' : r.ctx.titre, L.slice(base, base + 20).map(x => x.o.g));
    if (r.strat === 'C' && !r.froid) { const l = L.filter(x => !pris.has(x.o.cle) && x.o.genres.length && !x.o.genres.some(g => r.dominants.includes(g)) && x.o.note >= 7 && !(x.o.duree && (x.o.duree > r.ctx.budget[1] || x.o.duree < r.ctx.budget[0]))).slice(0, 12); if (l.length >= 5) rang('Un pas de côté', l.map(x => x.o.g)); }
    return h('div', {class: 'bxx'}, [barre,
      h('section', {class: 'bxx-change', 'aria-live': 'polite'}, [h('h3', ch?.titre), h('p', {class: 'dim'}, [info, h('br'), ch?.items.length ? ch.base : 'L’ordre du haut de liste ne change pas']), r.simules.length ? h('p', {class: 'dim'}, `Simulation : comme si vous veniez d’arrêter ${r.simules.map(t => `« ${t} »`).join(', ')}. Rien n’est enregistré.`) : null,
        ...(ch?.items || []).map(m => h('button', {class: 'bxx-mv', key: m.o.cle, onClick: () => { fiche.value = m.o.g; }}, [h(A.Poster, {src: A.image(m.o.g), spare: m.o.g.main.img, title: m.o.titre}), h('span', [h('b', m.o.titre), h('small', m.texte)]), h('em', {class: m.a < m.de ? 'haut' : 'bas'}, `${nieme(m.de)} → ${nieme(m.a)}`)])),
        note && h('p', {class: 'bxx-note'}, note), der && h('div', {class: 'row'}, [bouton(`Annuler « ${der.titre} »`, () => annuler())])]),
      pose.value && h('style', `.bxx a[href$="/${CSS.escape(pose.value.x.o.g.main.id)}"]{opacity:.32}`), ...suite]);
  },
  /* Une raison sous le titre, dans le bandeau de l'accueil et dans la fiche. */
  Raison: q => () => {
    if (!actif() || !res.value || !q.g) return null; const p = pose.value, x = trouve(q.g), la = p && p.x.o.cle === q.g.key; if (!x && !la) return null;
    const t = la ? `${p.mot}. Partira au prochain passage.` : (q.plein ? `${nieme(x.rang)} dans votre sélection. ` : '') + raisons(x, res.value.ctx).pour.slice(0, 2).map(c => c.texte + '.').join(' ');
    return q.plein ? h('div', {class: 'bxx-fiche'}, [h('p', {class: 'bxx-raison'}, t), h(app.Pourquoi, {g: q.g, plein: true})]) : h('p', {class: 'bxx-raison'}, t);
  },
  Pourquoi: q => () => { if (!actif() || !q.g) return null; const la = pose.value?.x.o.cle === q.g.key; return la ? h('button', {class: 'btn', onClick: () => { q.fermer?.(); annuler(q.g.key); }}, 'Annuler') : trouve(q.g) ? h('button', {class: ['btn', {b: q.plein}], onClick: () => { q.fermer?.(); fiche.value = q.g; }}, q.fermer || q.plein ? 'Pourquoi ce titre ?' : 'Pourquoi ?') : null; },
  Global: () => () => {
    const g = fiche.value, x = actif() && trouve(g); if (!x) return null; const r = raisons(x, res.value.ctx), ligne = (c, s) => h('li', {class: s}, [h('i', {'aria-hidden': true}, s === 'haut' ? '↑' : '↓'), h('span', c.texte), h('small', Math.abs(c.v) > 11 ? 'pèse beaucoup' : Math.abs(c.v) > 4.5 ? 'pèse' : 'un peu')]);
    return h(A.Sheet, {key: 'bxx' + g.key, title: 'Pourquoi ce titre ?', over: g.main.t, onClose: () => { if (fiche.value === g) fiche.value = null; }}, {default: () => [
      h('p', {class: 'dim'}, `${nieme(x.rang)} sur ${res.value.liste.length}. ${quand(res.value)}`), h('ul', {class: 'bxx-raisons'}, [...r.pour.slice(0, 5).map(c => ligne(c, 'haut')), ...r.contre.slice(0, 3).map(c => ligne(c, 'bas'))]),
      h('div', {class: 'bxx-actes'}, [bouton('Moins de ça', () => signaler('moins', g)), bouton('Déjà vu', () => signaler('vu', g)), A.route.value[0] !== 'title' && h('a', {class: 'btn main', href: A.lien(g), onClick: () => { fiche.value = null; }}, 'Voir la fiche')]),
      h('p', {class: 'dim'}, 'Ces choix restent dans ce navigateur. Ni votre compte ni vos autres appareils ne changent.')]});
  },
  Page: () => () => {
    const p = P.value, r = res.value, on = actif(), retour = h('div', {class: 'bartitle'}, [h('button', {class: 'icon', 'aria-label': 'Retour', onClick: A.retour}, [h(A.Fleche)]), h('h1', 'Que regarder maintenant ?')]);
    const mot = {moins: 'Moins de ça', vu: 'Déjà vu'}, H = historique(), ser = on && r ? r.series : [];
    const regle = h('section', {class: 'sec'}, [h('h3', 'Sur l’accueil'), h('p', on ? 'Le bandeau et une rangée s’adaptent à votre moment. Le reste de l’accueil ne bouge pas.' : 'Désactivé : l’accueil est exactement celui de CSTV Web.'),
      h('div', {class: 'bxx-grille'}, [h('button', {class: 'opt', 'aria-pressed': !on, onClick: () => { if (on) choisir(p.mode); }}, 'Désactivé'), h('button', {class: 'opt', 'aria-pressed': p.mode === 'auto', onClick: () => { if (p.mode !== 'auto') choisir('auto'); }}, 'Selon l’heure'), ...Object.entries(MODES).map(([k, m]) => h('button', {class: 'opt', 'aria-pressed': p.mode === k, onClick: () => { if (p.mode !== k) choisir(k); }}, m.nom))]), h('a', {class: 'btn main', href: '#/home'}, 'Voir l’accueil')]);
    const signaux = h('section', {class: 'sec'}, [h('h3', 'Vos choix'), p.evts.length ? h('ul', {class: 'bxx-liste'}, p.evts.map(e => h('li', {key: e.cle}, [h('span', [h('b', e.titre), h('small', mot[e.type])]), bouton('Annuler', () => annuler(e.cle), {'aria-label': `Annuler ${e.titre}`})]))) : h('p', 'Aucun pour l’instant. « Moins de ça » et « Déjà vu » se trouvent dans « Pourquoi ce titre ? ».'),
      h('h3', 'Films arrêtés tôt'), h('p', H.some(e => e.type === 'abandon') ? H.filter(e => e.type === 'abandon').slice(0, 6).map(e => A.groupe(e.cle)?.main.t).filter(Boolean).join(', ') + (ser.some(s => s.n > 1) ? '. Plusieurs à la suite : ils pèsent.' : '. Un arrêt isolé pèse très peu, une erreur de lecture ne compte pas.') : 'Aucun. Un arrêt isolé pèsera très peu, une erreur de lecture ne compte pas.'),
      h('button', {class: 'btn', onClick: async () => { await efface(); clearTimeout(attente); G = {}; vivierMemo = null; P.value = NEUF(); res.value = change.value = pose.value = null; apercu.value = null; avant = null; A.dire('Réglages de cet essai effacés.'); }}, 'Effacer les réglages de cet essai'), h('p', 'Vos favoris, vos notes et vos reprises CSTV ne sont jamais touchés.')]);
    return h('main', {class: 'page sheet bxx-page'}, [retour, h('div', {class: 'cards'}, [regle, signaux, on && r ? h('details', {class: 'sec bxx-labo', open: !!lab.value, onToggle: e => { lab.value = e.target.open ? lab.value || 'oui' : ''; }}, [h('summary', 'Laboratoire'), ...(lab.value ? labo(r) : [])]) : null])]);
  },
};
const METHODES = {A: ['CSTV aujourd’hui', 'Les recommandations actuelles de l’app, sans contexte.'], B: ['Avec le contexte', 'Plus l’heure, la durée, la nouveauté et les films arrêtés.'], C: ['Contexte et affinités', 'Plus les résumés proches et une part de découverte.']};
const memo = new WeakMap();
function labo(r) {
  tour.value; const c = r.cfg, tous = memo.get(r) || Object.fromEntries('ABC'.split('').map(s => [s, s === c.strat ? r : range(r.d, {...c, strat: s})])), rang = Object.fromEntries('ABC'.split('').map(s => [s, new Map(tous[s].liste.map(x => [x.o.cle, x.rang]))])), v = dejaVus(), m = Object.fromEntries('ABC'.split('').map(s => [s, mesures(tous[s], v)])), ouvert = lab.value; memo.set(r, tous);
  const pc = (t, f) => h('tr', [h('th', t), ...'ABC'.split('').map(s => h('td', f(m[s])))]);
  if (!duel.value) { const P2 = [['A', 'C'], ['B', 'C'], ['A', 'B']].map(p => { const L = p.map(s => tous[s].liste.slice(0, 6)); return {p, L, n: L[0].filter(x => L[1].some(y => y.o.cle === x.o.cle)).length}; }).sort((a, b) => a.n - b.n)[0], inv = hasard(c.graine * 7 + P.value.votes.length * 101)() > .5; duel.value = {p: inv ? P2.p.slice().reverse() : P2.p, L: inv ? P2.L.slice().reverse() : P2.L, n: P2.n, choix: null}; }
  const d = duel.value, commun = x => d.L.every(l => l.some(y => y.o.cle === x.o.cle));
  return [h('p', `${quand(r)}. Les trois méthodes classent les mêmes ${r.liste.length} titres.`),
    h('div', {class: 'radios', role: 'radiogroup'}, Object.entries(METHODES).map(([k, [t, s]]) => h('button', {class: 'radio', role: 'radio', 'aria-checked': c.strat === k, onClick: () => { if (c.strat !== k) change_(() => { P.value = {...P.value, strat: k}; }); }}, [h('i'), h('span', [h('b', `${k} · ${t}`), h('small', s)])]))),
    h('h3', 'Les dix premiers'), h('table', {class: 'bxx-table'}, [h('thead', h('tr', [h('th', 'Titre'), ...'ABC'.split('').map(s => h('th', s))])), h('tbody', r.liste.slice(0, 10).flatMap(x => [h('tr', {key: x.o.cle}, [h('th', h('button', {'aria-expanded': ouvert === x.o.cle, onClick: () => { lab.value = ouvert === x.o.cle ? 'oui' : x.o.cle; }}, x.o.titre)), ...'ABC'.split('').map(s => h('td', {class: s === c.strat ? 'on' : ''}, rang[s].get(x.o.cle) ?? '–'))]), ouvert === x.o.cle ? h('tr', {key: x.o.cle + '+'}, h('td', {colspan: 4, class: 'bxx-parts'}, [...x.contrib.slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).map(y => h('span', [NOMS[y.k], h('b', (y.v > 0 ? '+' : '−') + Math.abs(y.v).toFixed(1).replace('.', ','))])), h('span', ['Total', h('b', x.score.toFixed(1).replace('.', ',').replace('-', '−'))])])) : null]))]),
    h('table', {class: 'bxx-table'}, [h('thead', h('tr', [h('th', 'Sur ces dix titres'), ...'ABC'.split('').map(s => h('th', s))])), h('tbody', [pc('Dans le temps prévu', x => x.budget), pc('Durée connue', x => x.connues), pc('Jamais proposés', x => x.inedits), pc('Variété des genres', x => x.variete + ' %')])]),
    h('p', 'B et C tiennent compte de la durée : leur avance sur le temps prévu est donc attendue. Ces chiffres ne disent pas si vous lancerez plus de films.'),
    bouton('Tirer d’autres découvertes', () => change_(() => { P.value = {...P.value, graine: P.value.graine + 1}; })),
    h('h3', 'Choisir à l’aveugle'), d.n >= 5 ? h('p', 'Les méthodes proposent presque les mêmes titres ici : le choix n’aurait pas de sens. Changez de moment.') : h('div', {class: 'bxx-duel'}, [h('p', d.n ? `${d.n === 1 ? 'Un titre est commun' : d.n + ' titres sont communs'} aux deux, placé${d.n > 1 ? 's' : ''} à la fin.` : 'Aucun titre en commun.'), ...d.L.map((l, i) => h('div', {class: {oui: d.choix === i}}, [h('b', d.choix === null ? `Sélection ${i + 1}` : `${d.p[i]} · ${METHODES[d.p[i]][0]}`), h('div', {class: 'bxx-pose'}, [...l.filter(x => !commun(x)), ...l.filter(commun)].map(x => h(A.Poster, {key: x.o.cle, src: A.image(x.o.g), spare: x.o.g.main.img, title: x.o.titre}))), d.choix === null ? bouton('Celle-ci me donne envie', () => { P.value = {...P.value, votes: [...P.value.votes, d.p[i]].slice(-50)}; duel.value = {...d, choix: i}; void sauve(); }) : null])), d.choix !== null && h('p', `Vous avez préféré ${d.p[d.choix]}. ${P.value.votes.length} choix jusqu’ici : ${'ABC'.split('').map(s => `${s} ${P.value.votes.filter(x => x === s).length}`).join(', ')}.`), d.choix !== null && bouton('Recommencer', () => { duel.value = null; tour.value++; })])];
}
racine.BXX = Object.assign(app, {init, charge: () => recharge(), une, panne, efface: async () => { await efface(); P.value = NEUF(); res.value = change.value = null; G = {}; }, moteur});
})(typeof window === 'object' ? window : globalThis);
