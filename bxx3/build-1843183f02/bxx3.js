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
const GROUPES = {'semaine-matin': 'Les matins de semaine', 'semaine-aprem': 'Les après-midi de semaine', 'semaine-soir': 'Les soirs de semaine', 'weekend-matin': 'Les matins de week-end', 'weekend-aprem': 'Les après-midi de week-end', 'weekend-soir': 'Le vendredi et le samedi soir', 'dimanche-soir': 'Le dimanche soir'};
/** force : « vendredi-soir » pour voir un autre moment que maintenant. */
function contexte(t, force) {
  let m = moment(t); const f = /^(\w+)-(matin|aprem|soir)$/.exec(force || ''), j = f ? JOURS.indexOf(f[1]) : -1;
  if (j >= 0) m = {jour: j, tranche: f[2], tard: false, type: typeJour(j, f[2])};
  const [cible, bas, haut] = DEPART[`${m.type}-${m.tranche}`];
  return {t, ...m, apercu: j >= 0, cible, budget: [bas, m.tard ? Math.min(haut, 105) : haut], nom: `${JOURS[m.jour]} ${MOTS[m.tranche]}`};
}
const TON = {Comédie: -1, Animation: -1, Familial: -1.1, Musique: -.4, Romance: -.5, Documentaire: -.3, Téléréalité: -.6, Aventure: .1, Fantastique: .2, Histoire: .4, Western: .5, Action: .6, 'Science-fiction': .6, Drame: .6, Mystère: .9, Policier: .9, Guerre: 1, Thriller: 1.2, Horreur: 1.6};
const ton = o => { const l = o.genres.filter(g => g in TON).slice(0, 2); return l.length ? l.reduce((s, g) => s + TON[g], 0) / l.length : null; };

const hasard = a => () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- Habitudes : ce que ce profil regarde à ce moment de la semaine ----------
   Chaque lecture compte selon sa ressemblance avec maintenant, et s'efface avec le temps (moitié en 90 jours).
   On compare au profil lui-même : un genre regardé tout le temps n'est pas une habitude du vendredi. */
const pareil = (m, ctx) => (m.tranche === ctx.tranche ? 1 : .1) * (m.jour === ctx.jour ? 1 : m.type === ctx.type && m.tranche === ctx.tranche ? .6 : .2);
function habitudes(lectures, connus, ctx) {
  const K = 4, tout = {}, ici = {}, jour = {}, type = {}; let n = 0, w = 0, tT = 0, tI = 0, sT = 0, sI = 0; const durees = [], deja = new Set();
  for (const l of lectures) {
    const o = connus.get(l.cle), cle = l.cle + Math.floor(l.at / JOUR); if (!o || l.at > ctx.t || deja.has(cle)) continue; deja.add(cle);
    const m = moment(l.at), a = .5 ** ((ctx.t - l.at) / (90 * JOUR)), p = a * pareil(m, ctx), memeJour = m.jour === ctx.jour && m.tranche === ctx.tranche, memeType = m.type === ctx.type && m.tranche === ctx.tranche;
    n++; w += p; tT += a; tI += p; if (o.k === 'series') { sT += a; sI += p; }
    for (const g of [...o.genres.slice(0, 2), o.k]) { tout[g] = (tout[g] || 0) + a; ici[g] = (ici[g] || 0) + p; if (memeJour) jour[g] = (jour[g] || 0) + 1; if (memeType) type[g] = (type[g] || 0) + 1; }
    if (memeType && o.k === 'vod' && l.fini && o.duree) durees.push(o.duree);
  }
  const pS = tT ? (sT + .35 * 2) / (tT + 2) : .35;
  const quand = (g, mini = 3) => (jour[g] >= mini ? 'Le ' + ctx.nom : type[g] >= mini ? GROUPES[`${ctx.type}-${ctx.tranche}`] : null);
  durees.sort((a, b) => a - b); const med = durees.length >= 4 ? durees[durees.length >> 1] : null;
  return {n, sur: w / (w + K), serie: (sI + K * pS) / (tI + K), med, quand,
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

/** films : candidats déjà autorisés par l'app. connus : tous les titres cités par l'historique. Mêmes entrées, même ordre. */
function classer({films, connus, evts, lectures = [], sources, ctx, graine = 1, vus = {}}) {
  const ecarte = new Set(evts.filter(e => e.type === 'moins' || e.type === 'vu').map(e => e.cle)), liste = films.filter(o => !ecarte.has(o.cle));
  const froid = !sources.length || !liste.some(o => o.base > 0), ordre = (a, b) => b.score - a.score || b.o.note - a.o.note || a.o.ajout - b.o.ajout || (a.o.cle < b.o.cle ? -1 : 1);
  const V = vecteurs([...new Map([...connus.values(), ...liste].map(o => [o.cle, o])).values()]), series = seriesAbandons(evts, ctx.t), H = habitudes(lectures, connus, ctx);
  const [bas, haut] = H.med ? [Math.max(20, H.med - 30), ctx.tard ? Math.min(105, H.med + 25) : H.med + 25] : ctx.budget;
  const semaine = evts.filter(e => e.type === 'fini' && connus.has(e.cle) && ctx.t - e.at < 7 * JOUR), moins = evts.filter(e => e.type === 'moins' && connus.has(e.cle)), refus = evts.filter(e => e.type === 'refus' && connus.has(e.cle));
  const src = sources.filter(s => V.has(s.cle)), gouts = {}; for (const s of src) { const v = V.get(s.cle); for (const m in v) gouts[m] = (gouts[m] || 0) + s.p * v[m]; }
  const maxS = src.length ? Math.max(1e-9, ...liste.map(o => produit(gouts, V.get(o.cle)))) : 0;

  const items = liste.map(o => {
    const c = [], plus = (k, v, x) => { if (Math.abs(v) > .005) c.push({k, v, ...x}); }, d = o.duree, t = ton(o), serie = o.k === 'series';
    // Les goûts du profil
    if (froid || !(o.base > 0)) plus('populaire', (froid ? 26 : 8) * o.pop); else plus('gouts', 26 * o.base, {gout: o.gout});
    if (o.note) plus('note', Math.max(-10, Math.min(10, (o.note - 6.5) * 4)));
    if (maxS > 1e-9) { const v = V.get(o.cle), p = src.map(s => ({s, v: produit(V.get(s.cle), v) * Math.sqrt(s.p)})).sort((x, y) => y.v - x.v)[0]; plus('proche', 14 * produit(gouts, v) / maxS, {titre: connus.get(p.s.cle)?.titre, aime: p.s.p === 3}); }
    // Le moment : d'abord les habitudes, le ton par défaut s'efface à mesure qu'elles se précisent
    const g = o.genres.slice(0, 2).map(x => ({x, v: H.gout(x)})).sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
    if (g) plus('habitude', 20 * g.v, {genre: g.x, quand: H.quand(g.x)});
    plus('format', (serie ? 1 : -1) * 20 * (H.serie - .5) + (serie ? 6 : 0), {serie, quand: H.quand(o.k, 4)});
    if (t != null) plus('creneau', 11 * (1 - Math.abs(t - ctx.cible) / 1.6) * (1 - .7 * H.sur));
    if (d && !serie) plus('temps', d > haut ? -Math.min(30, 6 + (d - haut) * .45) : d < bas ? -Math.min(20, 4 + (bas - d) * .25) : 11, {ecart: d > haut ? d - haut : 0}); else if (!serie) plus('inconnu', -2);
    // Ce qui vient de se passer
    const n = vus[o.cle] || 0; plus('recence', (o.ajout < 60 ? 5 * (1 - o.ajout / 60) : 0) - Math.min(12, 3 * n), {vus: n, ajout: o.ajout});
    plus('repetition', -Math.min(8, semaine.reduce((s, e) => s + (o.genres[0] && connus.get(e.cle).genres[0] === o.genres[0] ? 4 * Math.max(.15, 1 - (ctx.t - e.at) / (7 * JOUR)) : 0), 0)));
    const pa = series.map(s => ({s, v: s.poids * s.cles.reduce((x, k) => x + proximite(o, connus.get(k)), 0) / s.n})).sort((x, y) => y.v - x.v); if (pa.length) plus('abandons', -Math.min(50, 74 * pa.reduce((x, y) => x + y.v, 0)), {n: pa[0].s.n});
    const pm = moins.map(m => ({m, v: proximite(o, connus.get(m.cle))})).sort((x, y) => y.v - x.v); if (pm.length) plus('moins', -Math.min(30, 20 * pm.reduce((x, y) => x + y.v, 0)), {titre: connus.get(pm[0].m.cle).titre});
    if (refus.length) plus('refus', -5 * Math.max(...refus.map(m => proximite(o, connus.get(m.cle)))));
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
      const deja = new Set(tete.map(x => un(x.o))), cand = reste.filter(x => x.o.genres.length && !x.o.genres.some(g => dominants.includes(g)) && !deja.has(un(x.o)) && !vus[x.o.cle] && x.o.note >= 7 && !x.contrib.some(c => (c.k === 'temps' && c.v < 0) || (c.k === 'habitude' && c.v < -8) || ((c.k === 'abandons' || c.k === 'moins') && c.v < -9))).slice(0, 6);
      if (cand.length) { const x = cand[Math.floor(hasard(graine * 31 + r)() * cand.length)], f = frein(x), but = tete[r - 1].score - .01, v = but - (x.score - f); if (v > 0) { x.contrib.push({k: 'decouverte', v}); poser(x, but, f); continue; } }
    }
    let best = null, bs = -Infinity; const plein = r < 5 && reste.some(x => (nG[un(x.o)] || 0) < 3); // bandeau : trois titres du même genre au plus
    for (const x of reste) { if (plein && nG[un(x.o)] >= 3) continue; const s = x.score - frein(x); if (s > bs + 1e-9) { bs = s; best = x; } } poser(best, bs, frein(best));
  }
  return {ctx, froid, series, dominants, habitudes: H, budget: [bas, haut], liste: [...tete, ...reste].map((x, i) => ({...x, rang: i + 1}))};
}

/* Mots : aucune phrase sans signal réellement calculé. */
const duree = m => (m < 60 ? `${m}\u00a0min` : `${Math.floor(m / 60)}\u00a0h${m % 60 ? '\u00a0' + String(m % 60).padStart(2, '0') : ''}`);
const nieme = n => (n === 1 ? '1er' : n + 'e');
const de = n => (/^[aeiouyh]/i.test(n.normalize('NFD')) ? 'd’' : 'de ') + n;
const LE = {Action: 'l’action', Aventure: 'l’aventure', Animation: 'l’animation', Comédie: 'les comédies', Policier: 'le policier', Documentaire: 'les documentaires', Drame: 'les drames', Familial: 'les films familiaux', Fantastique: 'le fantastique', Histoire: 'les films historiques', Horreur: 'l’horreur', Musique: 'les films musicaux', Mystère: 'les mystères', Romance: 'la romance', 'Science-fiction': 'la science-fiction', Thriller: 'les thrillers', Guerre: 'les films de guerre', Western: 'les westerns', Téléréalité: 'la téléréalité'};
const le = g => LE[g] || g;
const courtDe = d => d.replace(/^Le /, 'le ').replace(/^Les /, 'les ');
function phrase(c, o, ctx) {
  const oui = c.v > 0, un = 'un ' + ctx.nom;
  switch (c.k) {
    case 'gouts': { const g = c.gout; return !g ? 'Recommandé par CSTV d’après ce que vous aimez' : g.f === 'director' ? `Vous avez apprécié plusieurs titres ${de(g.n)}` : g.f === 'actor' ? `Avec ${g.n}, très présent dans ce que vous regardez` : g.f === 'genre' ? `Vous regardez souvent ${le(g.n)}` : 'D’une catégorie que vous regardez souvent'; }
    case 'populaire': return oui && c.v > 12 ? 'Bien placé dans votre catalogue' : '';
    case 'note': return `${oui ? 'Bien noté' : 'Note modeste'} : ${o.note.toFixed(1).replace('.', ',')} sur 10`;
    case 'habitude': return oui ? (c.quand ? `${c.quand}, vous allez souvent vers ${le(c.genre)}` : '') : `Ce n’est pas ce que vous regardez ${/^(Le|Les) /.test(c.quand || '') ? courtDe(c.quand) : 'le ' + ctx.nom}`;
    case 'format': return oui && c.quand ? `${c.quand}, vous regardez souvent des ${c.serie ? 'séries' : 'films'}` : '';
    case 'creneau': return !oui ? '' : ctx.cible < -.3 ? `Un ton léger pour ${un}` : ctx.cible > .4 ? `Assez prenant pour ${un}` : `Un ton qui va bien à ${un}`;
    case 'temps': return oui ? `${duree(o.duree)} : la bonne durée pour ${un}` : c.ecart ? `${duree(o.duree)} : un peu long pour ${un}` : `${duree(o.duree)} : un peu court pour ${un}`;
    case 'recence': return c.vus && !oui ? `Déjà proposé ${c.vus} jour${c.vus > 1 ? 's' : ''} cette semaine` : c.ajout < 1 ? 'Ajouté aujourd’hui' : `Ajouté il y a ${Math.floor(c.ajout)} jour${c.ajout >= 2 ? 's' : ''}`;
    case 'repetition': return 'Vous avez vu ce genre ces derniers jours';
    case 'abandons': return c.n > 2 ? `Vous venez d’arrêter ${c.n} films proches de celui-ci` : c.n === 2 ? 'Vous avez arrêté deux films proches de suite' : 'Vous avez arrêté un film proche : simple indice';
    case 'moins': return `Proche de « ${c.titre} », que vous avez écarté`;
    case 'refus': return 'Ressemble à un titre que vous n’avez pas aimé';
    case 'proche': return c.titre ? `${c.aime ? 'Dans l’esprit de' : 'Proche de'} « ${c.titre} »${c.aime ? ', que vous avez aimé' : ''}` : '';
    case 'variete': return 'D’autres titres du même genre sont déjà plus haut';
    case 'decouverte': return 'Un pas de côté, hors de vos habitudes';
  }
  return '';
}
const PARLE = {habitude: 2.2, format: 1, decouverte: 3, temps: 1, proche: 1.1, gouts: .75, creneau: .8, note: .45, recence: 1.4, populaire: .5};
function raisons(x, ctx) {
  const deja = new Set(), hab = x.contrib.find(c => c.k === 'habitude' && c.v > 1.2 && c.quand)?.genre, l = x.contrib.filter(c => !(c.k === 'gouts' && hab && c.gout?.f === 'genre' && c.gout.n === hab)).map(c => ({...c, w: Math.abs(c.v) * (PARLE[c.k] || 1), texte: phrase(c, x.o, ctx)})).filter(c => c.texte && Math.abs(c.v) > 1.2 && !(c.k === 'variete' && c.v > -3)).sort((a, b) => b.w - a.w).filter(c => !deja.has(c.texte) && deja.add(c.texte));
  return {pour: l.filter(c => c.v > 0), contre: l.filter(c => c.v < 0)};
}
const moteur = {moment, contexte, habitudes, seriesAbandons, proximite, classer, raisons, phrase, duree, JOURS};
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
const NEUF = () => ({on: false, evts: [], pannes: [], vus: {}});
let A, V, h, P, res, pose, fiche, G = {}, charge = 0, ouvert = 0, geste = 0, attente = 0, dernierId = null, promesse = null, enCours = null, vivierMemo = {};
// Pour l'essai seulement : ?moment=vendredi-soir montre un autre moment. Aucun bouton n'y mène dans l'app.
const AILLEURS = new URLSearchParams(location.search).get('moment'), app = {}, actif = () => P.value.on, sauve = () => garde('p:' + A.pid.value, P.value), jourDe = t => Math.floor(t / JOUR);

function init(vue, a) {
  V = vue; h = V.h; A = a; const {shallowRef, watch} = V; P = shallowRef(NEUF()); res = shallowRef(null); pose = shallowRef(null); fiche = shallowRef(null);
  watch(A.pid, () => { if (A.ready.value) void recharge(); }); watch(A.ready, () => calcule());
  watch(A.route, n => { fiche.value = null; if (actif() && ['', 'home', undefined].includes(n[0])) entree(); });
  // Le catalogue et les recommandations arrivent juste après l'ouverture. Plus tard, on attend le prochain passage.
  watch(() => [A.version(), A.compte()], () => { if (actif() && (!res.value || Date.now() - ouvert < 15e3)) doucement(true); });
  for (const t of ['pointerdown', 'pointermove', 'touchmove', 'wheel', 'keydown']) addEventListener(t, () => { geste = Date.now(); }, {passive: true, capture: true});
  document.addEventListener('visibilitychange', () => { if (!document.hidden && actif() && ['', 'home', undefined].includes(A.route.value[0]) && !fiche.value && !A.playing.value) entree(); });
  for (const [n, setup] of Object.entries(VUES)) app[n] = V.define({name: 'Bxx' + n, props: n === 'Raison' || n === 'Pourquoi' ? {g: {}, fermer: {}, plein: {type: Boolean}} : {}, setup});
}
function recharge() {
  const id = A.pid.value; if (id === dernierId) return promesse; dernierId = id; const n = ++charge; ouvert = Date.now(); clearTimeout(attente); P.value = NEUF(); res.value = pose.value = fiche.value = null;
  return promesse = Promise.all([lire('p:' + id), lire('fiches')]).then(([p, f]) => { if (n !== charge) return; if (f) G = f; if (p) P.value = {on: p.on ?? !!p.mode, evts: p.evts || [], pannes: p.pannes || [], vus: p.vus || {}}; calcule(); });
}
/** Recalcule quand personne ne touche l'écran : rien ne bouge sous le doigt. */
function doucement(fiches) { clearTimeout(attente); attente = setTimeout(() => { if (!actif()) return; if (Date.now() - geste < 1200 || fiche.value || pose.value) return doucement(fiches); calcule(true); if (fiches) void enrichit(); }, res.value ? 350 : 0); }
/** Nouveau passage à l'accueil : c'est là que l'ordre peut changer, jamais pendant un geste. */
function entree() { pose.value = null; if (res.value?.sig !== signature()) calcule(); }
const signature = () => { const c = contexte(Date.now(), AILLEURS); return JSON.stringify([P.value.evts.length, A.pid.value, A.version(), c.nom, c.tard, historique().map(e => [e.type, e.cle])]); };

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
  const max = A.limite(), src = sources(), lec = lectures(), vu = new Set([...lec.map(l => l.cle), ...A.lus().map(r => r.key)]), films = [];
  for (const k of ['vod', 'series']) { const l = vivier(k).filter(g => !vu.has(g.key) && !A.vu(g) && !A.avis(g)).map(film).filter(o => max == null || (o.age != null && o.age <= max)); reference(l, src, k); films.push(...l); }
  const connus = new Map(films.map(o => [o.cle, o])), ajoute = k => { if (!connus.has(k)) { const g = A.groupe(k); if (g) connus.set(k, film(g)); } }, H = historique(), refus = [];
  src.forEach(s => ajoute(s.cle)); lec.forEach(l => ajoute(l.cle)); H.forEach(e => ajoute(e.cle)); P.value.evts.forEach(e => ajoute(e.cle)); for (const g of A.groups().vod) if (A.avis(g) < 0) { ajoute(g.key); refus.push({type: 'refus', cle: g.key, at: 0}); }
  const j = jourDe(Date.now()), vus = {}; for (const [k, l] of Object.entries(P.value.vus)) { const n = l.filter(x => x < j && x > j - 7).length; if (n) vus[k] = n; }
  const ctx = contexte(Date.now(), AILLEURS), r = classer({films, connus, sources: src, lectures: lec, ctx, graine: j, vus, evts: [...H, ...P.value.pannes.map(p => ({...p, type: 'erreur'})), ...refus, ...P.value.evts]}); r.sig = signature(); r.sources = src; res.value = r;
  if (!AILLEURS) { const v = {}; for (const [k, l] of Object.entries(P.value.vus)) { const x = l.filter(n => n > j - 7); if (x.length) v[k] = x; } for (const x of r.liste.slice(0, 5)) v[x.o.cle] = [...new Set([...(v[x.o.cle] || []), j])]; P.value = {...P.value, vus: v}; void sauve(); }
  if (!affine) void enrichit();
}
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
function bascule(on) { clearTimeout(attente); pose.value = null; P.value = {...P.value, on}; void sauve(); if (on) calcule(); else res.value = null; }
const affichee = () => { const l = (res.value?.liste || []).slice(), p = pose.value; if (p && p.i >= 0 && !l.some(x => x.o.cle === p.x.o.cle)) l.splice(p.i, 0, p.x); return l; };
const trouve = g => g && res.value?.liste.find(x => x.o.cle === g.key), signal = g => g && P.value.evts.find(e => e.cle === g.key);
function signaler(type, g) {
  const x = trouve(g); if (!x || signal(g)) return; const i = affichee().findIndex(y => y.o.cle === g.key); P.value = {...P.value, evts: [...P.value.evts, {type, cle: g.key, titre: g.main.t, at: Date.now()}].slice(-300)}; void sauve(); pose.value = {x, i}; fiche.value = null; calcule();
  A.dire(type === 'moins' ? 'C’est noté. Les titres proches reculent.' : 'Déjà vu : il ne vous sera plus proposé ici.');
}
function annuler(g) { P.value = {...P.value, evts: P.value.evts.filter(e => e.cle !== g.key)}; pose.value = null; void sauve(); calcule(); A.dire('Annulé.'); }
function panne(g) { if (!g || g.k !== 'vod') return; P.value = {...P.value, pannes: [...P.value.pannes, {cle: g.key, at: Date.now()}].slice(-20)}; if (actif()) void sauve(); }
/** Le bandeau de l'accueil. null : celui de CSTV Web, inchangé. */
function une() {
  if (!actif() || !res.value) return null; const l = affichee().slice(0, 5); if (l.length < 2) return null;
  // « videos » reste défini : le bandeau n'ira pas chercher, ni donc enregistrer, une fiche dans la base de l'app.
  return l.map(({o}) => { const e = A.fiche(o.g), f = G[o.cle]; return {g: o.g, x: e ? {...e, videos: e.videos?.length ? e.videos : ['']} : f?.id ? {genres: f.g || [], r: f.r, age: f.a, img: f.i, bg: f.b, videos: ['']} : null}; });
}

/* ================= Vues, avec les composants et les couleurs de l'app ================= */
const bouton = (t, on, x = {}) => h('button', {class: 'btn', onClick: on, ...x}, t), DIT = {moins: 'Écarté', vu: 'Déjà vu'};
const VUES = {
  /* Paramètres › Affichage & contenu : un seul interrupteur. */
  Interrupteur: () => () => h('section', {class: 'sec'}, [h('h3', ['Accueil intelligent ', h('span', {class: 'tag'}, 'Premium')]), h('p', 'L’accueil s’adapte au moment de la journée, au jour et à ce que ce profil aime regarder.'), h(A.Interrupteur, {modelValue: actif(), 'onUpdate:modelValue': bascule, title: actif() ? 'Activé' : 'Désactivé', 'aria-label': 'Accueil intelligent'})]),
  Rangee: () => () => { const r = actif() && res.value; if (!r) return null; const l = affichee().slice(A.reglages.hero && une() ? 5 : 0).slice(0, 20).map(x => x.o.g); return l.length ? h(A.Rail, {title: `Pour votre ${r.ctx.nom}${r.ctx.apercu ? ' (aperçu)' : ''}`, list: l}) : null; },
  /* Une raison sous le titre, dans le bandeau et dans la fiche. */
  Raison: q => () => {
    if (!actif() || !res.value || !q.g) return null; const s = signal(q.g), x = trouve(q.g); if (!x && !(s && (q.plein || pose.value?.x.o.cle === q.g.key))) return null;
    const t = s ? `${DIT[s.type]}. ${q.plein ? 'N’est plus proposé sur votre accueil.' : 'Partira au prochain passage.'}` : raisons(x, res.value.ctx).pour.slice(0, 2).map(c => c.texte + '.').join(' ');
    return q.plein ? h('div', {class: 'bxx-fiche'}, [h('p', {class: 'bxx-raison'}, t), h(app.Pourquoi, {g: q.g, plein: true})]) : h('p', {class: 'bxx-raison'}, t);
  },
  Pourquoi: q => () => { if (!actif() || !q.g) return null; return signal(q.g) ? h('button', {class: ['btn', {b: q.plein}], onClick: () => { q.fermer?.(); annuler(q.g); }}, 'Annuler') : trouve(q.g) ? h('button', {class: ['btn', {b: q.plein}], onClick: () => { q.fermer?.(); fiche.value = q.g; }}, q.fermer || q.plein ? 'Pourquoi ce titre ?' : 'Pourquoi ?') : null; },
  Global: () => () => {
    const g = fiche.value, x = actif() && trouve(g); if (!x) return null; const r = raisons(x, res.value.ctx), ligne = (c, s) => h('li', {class: s}, [h('i', {'aria-hidden': true}, s === 'haut' ? '↑' : '↓'), h('span', c.texte)]);
    return h(A.Sheet, {key: 'bxx' + g.key, title: 'Pourquoi ce titre ?', over: g.main.t, onClose: () => { if (fiche.value === g) fiche.value = null; }}, {default: () => [h('ul', {class: 'bxx-raisons'}, [...r.pour.slice(0, 4).map(c => ligne(c, 'haut')), ...r.contre.slice(0, 2).map(c => ligne(c, 'bas'))]),
      h('div', {class: 'bxx-actes'}, [bouton('Moins de ça', () => signaler('moins', g)), bouton('Déjà vu', () => signaler('vu', g)), A.route.value[0] !== 'title' && h('a', {class: 'btn main', href: A.lien(g), onClick: () => { fiche.value = null; }}, 'Voir la fiche')])]});
  },
};
racine.BXX = Object.assign(app, {init, charge: () => recharge(), une, panne, efface: async () => { await efface(); P.value = NEUF(); res.value = null; G = {}; }, moteur});
})(typeof window === 'object' ? window : globalThis);
