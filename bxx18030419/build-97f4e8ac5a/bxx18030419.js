/* CSTV Découvrir : créer dans Favoris une liste, « Mes matchs », en triant le catalogue d'un geste. Greffé par greffe.mjs. Ne modifie jamais la base de l'app ni le compte. */
var DEC = (() => {
  const BASE = 'cstv-bxx18030419-web', VIDE = { liste: [], non: [], vu: [], gout: {}, log: [], f: { vod: { g: [], e: '' }, series: { g: [], e: '' } } }, NOM = 'Mes matchs', KS = ['vod', 'series'];
  let K = 'vod', venuDeLaListe = false, A, h, tous, file, plus, alea = Math.random() * 1e9 | 0, dernier = [], bassin = null, tour = 0;
  // ---- Base séparée, une fiche par profil
  const db = async (mode, f) => { const d = await new Promise((ok, ko) => { const o = indexedDB.open(BASE, 1); o.onupgradeneeded = () => o.result.createObjectStore('profils'); o.onsuccess = () => ok(o.result); o.onerror = () => ko(o.error) }); try { return await new Promise((ok, ko) => { const t = d.transaction('profils', mode), r = f(t.objectStore('profils')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => ko(t.error) }) } finally { d.close() } };
  const tab = x => Array.isArray(x) ? x.filter(k => typeof k === 'string') : [];
  // Les titres gardés dans la première version de Découverte sont repris.
  const propre = x => { x = x && typeof x === 'object' ? x : {}; const f = x.f ?? {}, env = y => ({ g: tab(y?.g), e: ['neuf', 'annees', 'culte'].includes(y?.e) ? y.e : '' }); return { liste: tab(x.liste ?? x.kept), non: tab(x.non ?? x.passed), vu: tab(x.vu), gout: { ...(x.gout ?? x.taste) }, log: x.liste && Array.isArray(x.log) ? x.log : [], f: { vod: env(f.vod ?? f), series: env(f.series ?? f) } } };
  const pid = () => A.profil() || 'local', S = () => tous.value[pid()] ?? VIDE;
  const met = x => { const s = { ...S(), ...x }, id = pid(); tous.value = { ...tous.value, [id]: s }; db('readwrite', o => o.put(JSON.parse(JSON.stringify(s)), id)).catch(() => A.toast('Stockage indisponible : votre liste durera jusqu’à la fermeture.')) };
  async function load() { try { const [k, v] = await Promise.race([Promise.all([db('readonly', o => o.getAllKeys()), db('readonly', o => o.getAll())]), new Promise((_, ko) => setTimeout(ko, 1500))]); tous.value = Object.fromEntries(k.map((x, i) => [x, propre(v[i])])) } catch { } }
  const wipe = async () => { tous.value = {}; file.value = []; await db('readwrite', o => o.clear()).catch(() => { }) };
  // ---- Ce qu'on sait d'un titre : l'app d'abord, sinon le même service que la fiche, gardé en mémoire seulement
  const memo = new Map(), note = (k, v) => { const r = memo.get(k) ?? A.shallowRef(null); r.value = v ? { ...r.value, ...v } : r.value; memo.set(k, r); return r };
  const info = g => { const a = A.fiche(g), m = (memo.get(g.key) ?? note(g.key)).value, t = A.tendance(g); return a || m || t ? { ...t, ...m, ...a } : null };
  const demande = new Set();
  async function renseigne() {
    const l = file.value.map(x => x.g), inconnu = g => !demande.has(g.key) && !A.fiche(g)?.plot, n = l.slice(0, 2).some(inconnu) ? l.filter(inconnu) : []; n.forEach(g => demande.add(g.key));
    if (n.length) try { (await A.rapproche(n)).forEach((x, i) => x && note(n[i].key, x)) } catch { n.forEach(g => demande.delete(g.key)) }
    const g = l[0], x = g && info(g); if (!x?.id || demande.has('+' + g.key)) return; demande.add('+' + g.key);
    const [v, c] = await Promise.all([x.videos ?? A.videos(x.id).catch(() => null), x.cast ?? A.cast(x.id).catch(() => null)]); note(g.key, { ...(v && { videos: v }), ...(c && { cast: c }) });
  }
  let att; const plusTard = () => { clearTimeout(att); att = setTimeout(renseigne, 250) };
  const affiche = g => A.affiche(g) || info(g)?.img || '', resume = g => info(g)?.plot || g.main.plot || '';
  // L'app ne connaît pas le manga : il est reconnu au nom des catégories du fournisseur, sans confondre avec les dessins animés.
  const MANGA = /\b(mangas?|japanim\w*|animes?)\b/, sansAccent = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), estManga = t => MANGA.test(sansAccent(t).replace(/dessins?[ -]+animee?s?|(films?|series?|courts?)[ -]+anime(es|s|e)\b/g, '')), catsManga = {}, vusManga = new WeakMap();
  const cats = k => { const l = A.categories(k); if (catsManga[k]?.l !== l) catsManga[k] = { l, s: new Set(l.filter(c => estManga(c.n)).map(c => c.id)) }; return catsManga[k].s };
  const manga = g => { const c = cats(g.k); let v = vusManga.get(g); if (v?.c !== c) vusManga.set(g, v = { c, o: g.all.some(x => c.has(x.c)) || !!g.main.genre && estManga(g.main.genre) }); return v.o };
  const genres = g => { let l = A.genres(g); if (!l.length) l = info(g)?.genres ?? []; return manga(g) ? ['Manga', ...l] : l };
  const comptes = {}, envies = k => { const l = A.tout(k); if (comptes[k]?.l !== l) { const m = new Map(); for (const g of l) for (const x of genres(g)) m.set(x, (m.get(x) || 0) + 1); comptes[k] = { l, o: [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]) } } return comptes[k].o };
  const an = g => +(g.main.y || info(g)?.y) || 0, nb = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
  const encours = g => { const t = A.reprise(g); return t?.dur && !t.done ? t : null }, voir = g => location.hash = A.lien(g), lire = g => encours(g) || g.k === 'vod' ? A.reprendre(g) : voir(g);
  // ---- Le tirage : ce que l'app recommande, puis tout le catalogue par échantillons
  const uniq = l => [...new Set(l.filter(Boolean))];
  const hash = s => { let n = alea; for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619); return (n >>> 0) / 4294967296 };
  const env = () => S().f[K], sorti = () => { const s = S(); return new Set([...s.liste, ...s.non, ...s.vu]) }, avis = () => { const s = S(); return [...s.liste, ...s.non, ...s.vu].filter(x => x.startsWith(K + ':')).length };
  const passe = g => { const f = env(), y = f.e ? an(g) : 0; return (!f.g.length || genres(g).some(x => f.g.includes(x))) && (!f.e || (f.e === 'neuf' ? y >= new Date().getFullYear() - 2 : f.e === 'annees' ? y >= 2000 : y > 0 && y < 2000)) };
  const reste = () => { const non = sorti(); let n = 0; for (const g of A.tout(K)) if (!non.has(g.key) && passe(g) && !A.connu(g)) n++; return n };
  const echantillon = (l, n) => { if (l.length <= n) return l; const o = [], pas = l.length / n; for (let i = hash('t' + tour) * pas; i < l.length; i += pas) o.push(l[Math.floor(i)]); return o };
  function puise() {
    const base = [...A.reco(K).slice(0, 80), ...A.top(K), ...(K === 'vod' ? A.notes() : []), ...A.recents(K).slice(0, 320)], non = sorti(), libre = g => !non.has(g.key) && passe(g) && !A.connu(g), f = env();
    const large = f.g.length || f.e ? A.tout(K).filter(libre) : echantillon(A.tout(K), 5000), l = uniq([...base, ...echantillon(large, 4000)]).filter(libre), a = l.filter(affiche); bassin = a.length ? a : l; tour++;
  }
  // Titres proches de ceux que vous aimez, demandés au même service que la fiche. Gardés en mémoire seulement.
  const voisins = new Map(), cherche = new Set();
  async function proches(g) {
    if (cherche.has(g.key)) return; cherche.add(g.key); const id = pid();
    try { const n = info(g)?.id ?? (await A.rapproche([g]))[0]?.id; if (!n) return; const l = await A.proches(n); if (id !== pid()) return; for (const x of uniq(l)) if (x.k === g.k && !voisins.has(x.key)) voisins.set(x.key, { g: x, de: g }); if (K === g.k && file.value.length) affine() } catch { cherche.delete(g.key) }
  }
  const voisin = g => { const v = voisins.get(g.key); return v && S().liste.includes(v.de.key) ? v : null };
  function tire() {
    const s = S(), pris = new Set([...file.value.map(x => x.g.key), ...sorti()]), libre = g => !pris.has(g.key); let l = bassin?.filter(libre) ?? [];
    if (l.length < 6) { puise(); l = bassin.filter(libre) } l = uniq([...[...voisins.values()].map(v => v.g).filter(g => g.k === K && libre(g) && voisin(g) && passe(g) && !A.connu(g) && affiche(g)), ...l]); if (!l.length) return null;
    const recents = [...dernier, ...file.value.map(x => genres(x.g)[0])].slice(-3), vus = avis() + file.value.length, surprise = avis() > 3 && vus % 5 === 4, varie = env().g.length !== 1; let mieux = null, n = -1e9;
    for (let i = 0; i < l.length; i++) { const g = l[i], t = genres(g).slice(0, 3), go = Math.max(-5, Math.min(6, t.reduce((a, x) => a + (s.gout[x] || 0), 0))); let v = (g.main.r || 5) / 3 + hash(g.key) * 2 - Math.min(2, i / 200) - (varie && recents.includes(t[0]) ? 2.5 : 0) + (surprise ? -Math.abs(go) : go * .8 + (voisins.size && voisin(g) ? 4 : 0)); if (v > n) { n = v; mieux = g } }
    return { g: mieux, pourquoi: surprise ? 'Pour changer un peu' : raison(mieux) };
  }
  function raison(g) {
    const v = voisin(g); if (v) return 'Proche de ' + v.de.main.t; const s = S(), t = genres(g).slice(0, 3).sort((a, b) => (s.gout[b] || 0) - (s.gout[a] || 0))[0]; if (s.gout[t] >= 2) return 'Vous aimez : ' + t;
    return A.reco(g.k).includes(g) ? 'Recommandé pour vous' : A.top(g.k).includes(g) ? 'Dans le top 10' : g.main.r >= 8 ? 'Très bien noté' : A.recents(g.k).slice(0, 60).includes(g) ? 'Ajout récent' : 'Au hasard du catalogue';
  }
  const remplir = () => { const l = [...file.value]; while (l.length < 9) { file.value = l; const x = tire(); if (!x) break; l.push(x) } file.value = l; plusTard() };
  // Les trois cartes visibles ne bougent pas ; la suite tient compte du dernier geste.
  const affine = () => { file.value = file.value.slice(0, 3); remplir() };
  const repart = () => { bassin = null; file.value = []; plus.value = false; remplir() };
  // ---- Gestes
  const POIDS = { oui: 2, non: -1, vu: .5 };
  function geste(k) { const x = file.value[0]; if (!x) return; const s = S(), g = x.g, t = { ...s.gout }; for (const y of genres(g).slice(0, 3)) t[y] = Math.max(-5, Math.min(10, (t[y] || 0) + POIDS[k])); const c = { oui: 'liste', non: 'non', vu: 'vu' }[k]; met({ gout: t, [c]: [g.key, ...s[c].filter(y => y !== g.key)].slice(0, k === 'oui' ? 500 : 4000), log: [...s.log, { key: g.key, k, p: x.pourquoi, avant: s.gout }].slice(-30) }); dernier = [...dernier, genres(g)[0]].slice(-2); plus.value = false; file.value = file.value.slice(1); if (k === 'oui') proches(g); affine() }
  function annule() { const s = S(), l = s.log.at(-1); if (!l) return; const ote = a => a.filter(k => k !== l.key), g = A.trouver(l.key); met({ gout: l.avant, log: s.log.slice(0, -1), liste: l.k === 'oui' ? ote(s.liste) : s.liste, non: l.k === 'non' ? ote(s.non) : s.non, vu: l.k === 'vu' ? ote(s.vu) : s.vu }); plus.value = false; if (g) file.value = [{ g, pourquoi: l.p, retour: l.k }, ...file.value.filter(x => x.g !== g)].slice(0, 9) }
  // ---- Briques
  const ic = (n, p = {}) => h(A.icones[n], { size: 24, ...p }), img = (src, t, w) => h(A.Poster, { src, title: t, width: w }), calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const trace = (d, p) => h('svg', { viewBox: '0 0 24 24', width: p.size ?? 24, height: p.size ?? 24, fill: p.fill ?? 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': true }, d.map(d => h('path', { d })));
  const COEUR = 'M12 20.5C5.5 16 2.5 12.6 2.5 8.9A5 5 0 0 1 12 6.6a5 5 0 0 1 9.5 2.3c0 3.7-3 7.1-9.5 11.6Z', coeur = p => trace([COEUR], p);
  const deK = k => KS.includes(k) ? S().liste.map(A.trouver).filter(g => g?.k === k) : [], mot = n => K === 'vod' ? nb(n, 'film') : `${n} série${n > 1 ? 's' : ''}`, EP = { neuf: 'Très récents', annees: 'Depuis 2000', culte: 'Avant 2000' };
  const bande = A_ => { const v = info(A_)?.videos?.[0]; return v ? h('button', { class: 'btn', 'data-f': 'ba', onClick: () => trailer.value = v }, [ic('film', { size: 19 }), 'Bande-annonce']) : null };
  let trailer;
  const actions = g => h('div', { class: 'dec-ac' }, [bande(g), h('a', { class: 'btn', 'data-f': 'fiche', href: A.lien(g) }, 'Voir la fiche')]);
  const distrib = g => (info(g)?.cast ?? []).filter(c => !/direct|creator|réal/i.test(c.role)).slice(0, 4).map(c => c.n).join(', ') || g.main.cast?.split(',').slice(0, 4).join(', ') || '';
  const detail = g => [resume(g) ? h('p', { class: 'dec-re' }, resume(g)) : null, distrib(g) ? h('p', { class: 'dec-di' }, 'Avec ' + distrib(g)) : null, actions(g)];
  const Retour = () => h('button', { class: 'icon dec-rt', 'aria-label': 'Retour', onClick: () => A.retour() }, [ic('retour')]);
  const versListe = () => venuDeLaListe ? A.retour() : A.remplace(A.vers('favorites', K, 'matchs'));
  // ---- Les envies : ce qui aiguille la pile. Rien de choisi = tout automatique.
  const titreEnvies = () => { const f = env(), l = [...f.g, ...(f.e ? [EP[f.e]] : [])]; return l.length ? l[0] + (l.length > 1 ? ' +' + (l.length - 1) : '') : 'Envies' };
  const Puces = { setup() {
    const pose = x => { met({ f: { ...S().f, [K]: { ...env(), ...x } } }); repart() }, puce = (on, t, f) => h('button', { key: t, class: ['chip', { on }], 'aria-pressed': on, onClick: f }, t);
    return () => { const f = env(), G = uniq([...envies(K), ...f.g]); return h('div', { class: 'dec-fi' }, [h('div', { class: 'dec-pu' }, [puce(!f.g.length, 'Surprenez-moi', () => pose({ g: [] })), ...G.map(x => puce(f.g.includes(x), x, () => pose({ g: f.g.includes(x) ? f.g.filter(y => y !== x) : [...f.g, x] })))]), h('h3', 'Époque'), h('div', { class: 'dec-pu' }, [puce(!f.e, 'Toutes', () => pose({ e: '' })), ...Object.entries(EP).map(([k, t]) => puce(f.e === k, t, () => pose({ e: k })))])]) } } };
  const Depart = { emits: ['go'], setup: (_, { emit }) => () => { const n = reste(); return h('main', { class: 'dec li dep' }, [h('div', { class: 'dec-ht' }, [Retour()]), h('h1', 'De quoi avez-vous envie ?'), h('p', { class: 'dim' }, `Choisissez un ou plusieurs genres, puis glissez les affiches. Celles que vous aimez forment la liste « ${NOM} ».`), h(Puces), h('div', { class: 'dec-go' }, [h('button', { class: 'btn main', 'data-f': 'go', disabled: !n, onClick: () => emit('go') }, n ? `Commencer · ${mot(n)}` : 'Aucun titre avec ces envies')])]) } };
  const Regle = { emits: ['close', 'vide'], setup(_, { emit }) { const sur = A.ref(false);
    const zero = () => { if (!sur.value) return sur.value = true; const s = S(), garde = a => a.filter(x => !x.startsWith(K + ':')), n = { liste: garde(s.liste), non: garde(s.non), vu: garde(s.vu) }, gout = {}; for (const c of ['vu', 'non', 'liste']) for (const x of n[c]) { const g = A.trouver(x); if (g) for (const y of genres(g).slice(0, 3)) gout[y] = Math.max(-5, Math.min(10, (gout[y] || 0) + POIDS[c === 'liste' ? 'oui' : c])) } met({ ...n, gout, log: [], f: { ...s.f, [K]: { g: [], e: '' } } }); repart(); emit('vide') };
    return () => { const n = reste(); return h(A.Feuille, { title: 'De quoi avez-vous envie ?', onClose: () => emit('close') }, { default: () => [h(Puces), h('div', { class: 'dec-go' }, [h('button', { class: 'btn main', onClick: () => emit('close') }, n ? `Continuer · ${mot(n)}` : 'Aucun titre avec ces envies')]), avis() ? h('button', { class: ['dec-ze', { sur: sur.value }], onClick: zero }, sur.value ? `Confirmer : vider « ${NOM} » et tout oublier` : 'Recommencer à zéro') : null] }) } } };
  // ---- La pile
  const Pile = { emits: ['vide'], setup(_, { emit }) {
    const dx = A.ref(0), dy = A.ref(0), pris = A.ref(false), part = A.ref(''), filtres = A.ref(false); if (S().log.at(-1) && !S().log.at(-1).key.startsWith(K + ':')) met({ log: [] }); { const non = sorti(); file.value = file.value.filter(x => x.g.k === K && !non.has(x.g.key)); plus.value = false; remplir() } deK(K).slice(0, 3).forEach(proches);
    A.watch(() => [A.profil(), A.tout(K).length], repart);
    const jette = k => { if (!file.value[0] || part.value) return; if (k === 'oui') navigator.vibrate?.(12); if (calme()) { dx.value = dy.value = 0; return geste(k) } part.value = k; setTimeout(() => { part.value = ''; dx.value = dy.value = 0; geste(k) }, 220) };
    let x0 = 0, y0 = 0, bouge = false; const intention = () => { const x = dx.value, y = dy.value; return y < -70 && -y > Math.abs(x) * 1.2 ? 'vu' : x > 70 ? 'oui' : x < -70 ? 'non' : '' };
    const tirer = { onPointerdown: e => { if (e.button || part.value || e.target.closest('button,a')) return; x0 = e.clientX; y0 = e.clientY; bouge = false; pris.value = true }, onPointermove: e => { if (!pris.value) return; const x = e.clientX - x0, y = e.clientY - y0; if (!bouge) { if (Math.hypot(x, y) < 8) return; if (plus.value && Math.abs(y) > Math.abs(x)) { pris.value = false; return } bouge = true; e.currentTarget.setPointerCapture(e.pointerId) } dx.value = x; dy.value = plus.value ? 0 : Math.min(0, y) }, onPointerup: () => { if (!pris.value) return; pris.value = false; const k = bouge && intention(); if (k) jette(k); else dx.value = dy.value = 0 }, onPointercancel: () => { pris.value = false; dx.value = dy.value = 0 }, onDragstart: e => e.preventDefault(), onClick: e => { if (bouge || e.target.closest('button,a')) { bouge = false; return } plus.value = !plus.value } };
    const touche = e => { if (e.ctrlKey || e.metaKey || e.altKey || A.lecture() || trailer.value || document.querySelector('dialog[open]') || e.target.closest?.('input,select,textarea')) return; const f = { ArrowRight: () => jette('oui'), ArrowLeft: () => jette('non'), ArrowUp: () => jette('vu'), Backspace: annule, i: () => plus.value = !plus.value }[e.key]; if (f && !(e.repeat && part.value)) { e.preventDefault(); f() } }; addEventListener('keydown', touche); A.onUnmounted(() => { removeEventListener('keydown', touche); trailer.value = ''; venuDeLaListe = false });
    const rond = (k, t, i, f, off) => h('button', { class: 'dec-b ' + k, 'data-f': k, disabled: off, onClick: f }, [h('i', i), h('span', t)]);
    return () => { const F = file.value.slice(0, 3), G = F[0]?.g, s = S(), f = env(), nf = !!f.e + f.g.length, L = deK(K), sens = pris.value ? intention() : part.value;
      return h('main', { class: 'dec tri' }, [
        G ? h('div', { class: 'dec-lu', key: 'l' + G.key, 'aria-hidden': true }, [img(affiche(G), G.main.t, 185)]) : null,
        h('div', { class: 'dec-ht' }, [Retour(), h('button', { class: ['btn dec-fb', { on: nf }], 'data-f': 'envies', 'aria-label': 'Changer d’envie : ' + (nf ? titreEnvies() : 'tout automatique'), onClick: () => filtres.value = true }, [trace(['M4 6h16', 'M7 12h10', 'M10 18h4'], { size: 18 }), h('span', { class: 'clip' }, titreEnvies())]), L.length ? h('button', { class: 'btn dec-vl', 'data-f': 'liste', onClick: versListe }, ['Voir la liste', h('span', { class: 'dec-nb', key: L.length }, L.length)]) : null]),
        h('div', { class: 'dec-sc' }, [
          h('div', { class: 'dec-pi' }, G ? F.map(({ g, pourquoi, retour }, i) => h('div', { key: g.key, class: ['dec-k k' + i, { pris: pris.value && !i, plus: plus.value && !i, ['va-' + part.value]: part.value && !i, ['re-' + retour]: retour && !i }], 'data-g': g.key, 'aria-hidden': !!i || undefined, style: i ? {} : { '--x': dx.value + 'px', '--y': dy.value + 'px', '--r': dx.value * .045 + 'deg' }, ...(i ? {} : tirer) }, [
            img(affiche(g), g.main.t, 780), i ? null : [h('em', { class: ['t-oui', { on: sens === 'oui' }] }, 'J’aime'), h('em', { class: ['t-non', { on: sens === 'non' }] }, 'Non'), h('em', { class: ['t-vu', { on: sens === 'vu' }] }, 'Déjà vu'),
              h('div', { class: 'dec-in' }, [h('p', { class: 'dec-po' }, !avis() ? 'Glissez à droite si ça vous tente' : pourquoi), h('h2', g.main.t), h(A.Meta, { item: g.main, extra: info(g), full: true }), plus.value ? h('div', { class: 'dec-pl' }, detail(g)) : resume(g) ? h('p', { class: 'dec-co' }, resume(g)) : null, h('button', { class: 'dec-pb', 'aria-expanded': plus.value, onClick: () => plus.value = !plus.value }, plus.value ? 'Réduire' : 'En savoir plus')])]])) : h('div', { class: 'dec-fin' }, [h('h2', nf ? 'Plus rien avec ces envies' : 'Vous avez tout trié'), h('p', nf ? 'Élargissez la recherche pour continuer.' : 'Les prochains ajouts du catalogue arriveront ici.'), nf ? h('button', { class: 'btn main', onClick: () => { met({ f: { ...S().f, [K]: { g: [], e: '' } } }); repart() } }, 'Toutes les envies') : null, s.non.length ? h('button', { class: 'btn', onClick: () => { met({ non: [] }); repart() } }, `Revoir ${nb(s.non.length, 'titre')} écarté${s.non.length > 1 ? 's' : ''}`) : null])),
          h('div', { class: 'dec-bs' }, [rond('annuler', 'Annuler', [ic('refaire', { size: 20 })], annule, !s.log.length), rond('non', 'Non', [ic('croix', { size: 30 })], () => jette('non'), !G), rond('oui', 'J’aime', [coeur({ size: 30, fill: 'currentColor' })], () => jette('oui'), !G), rond('vu', 'Déjà vu', [ic('oeil', { size: 20 })], () => jette('vu'), !G)])]),
        h('aside', { class: 'dec-as' }, [G ? h('div', { key: G.key, class: 'dec-as-t' }, [h('p', { class: 'dec-po' }, F[0].pourquoi), h('h2', { style: { '--fs': Math.round(1100 / Math.max(9, G.main.t.length)) + 'px' } }, G.main.t), h(A.Meta, { item: G.main, extra: info(G), full: true }), ...detail(G)]) : null,
          h('div', { class: 'dec-li' }, [h('h3', L.length ? NOM : 'Votre liste est vide'), L.length ? h('div', { class: 'dec-vi' }, L.slice(0, 6).map(g => h('a', { key: g.key, href: A.lien(g), 'aria-label': g.main.t }, [img(affiche(g), g.main.t, 185)]))) : h('p', { class: 'dim' }, 'Chaque « J’aime » s’ajoute ici.')]), h('p', { class: 'dec-cl' }, 'Clavier : ← non, → j’aime, ↑ déjà vu, Retour arrière pour annuler')]),
        h('p', { class: 'dec-sr', role: 'status' }, G ? G.main.t : ''), filtres.value ? h(Regle, { onClose: () => filtres.value = false, onVide: () => emit('vide') }) : null, trailer.value ? h(A.Trailer, { key: trailer.value, id: trailer.value, full: true, onClose: () => trailer.value = '' }) : null]) } } };
  // ---- « Mes matchs » : une liste de l'app comme les autres, affichée par ses propres écrans. N'existe que si elle contient un titre.
  const listes = k => { const l = deK(k); return l.length ? [{ id: 'matchs', matchs: true, k, name: NOM, label: NOM, emoji: '💜', list: l, items: [], std: false, sort: 'NEWEST', section: true, home: false }] : [] };
  const retire = g => met({ liste: S().liste.filter(k => k !== g.key) });
  const Actions = { props: ['k'], setup(p) { const choix = A.ref(null); let avant; const hasard = () => { const l = deK(p.k); let g; do g = l[Math.random() * l.length | 0]; while (l.length > 1 && g === avant); choix.value = avant = g };
    return () => { const c = choix.value; return h('div', { class: 'dec-do' }, [h('button', { class: 'btn main', 'data-f': 'ajuster', onClick: () => { venuDeLaListe = true; location.hash = A.vers('decouvrir', p.k) } }, 'Ajuster'), h('button', { class: 'btn', 'data-f': 'hasard', onClick: hasard }, 'Choisir pour moi'),
      c ? h(A.Feuille, { title: 'Ce sera…', onClose: () => choix.value = null }, { default: () => h('div', { class: 'dec-ch' }, [h('div', { class: 'dec-ci', key: c.key }, [img(affiche(c), c.main.t, 500)]), h('h2', c.main.t), h(A.Meta, { item: c.main, extra: info(c), full: true }), h('div', { class: 'dec-cb' }, [h('button', { class: 'btn main', onClick: () => { choix.value = null; A.tick().then(() => lire(c)) } }, [ic('lire', { size: 19, fill: 'currentColor' }), encours(c) ? 'Reprendre' : c.k === 'vod' ? 'Lire le film' : 'Voir les épisodes']), h('button', { class: 'btn', disabled: deK(p.k).length < 2, onClick: hasard }, 'Un autre')])]) }) : null]) } } };
  // ---- Entrée : une carte parmi les listes de Favoris, tant que « Mes matchs » n'existe pas.
  const apercu = k => { const non = sorti(); return uniq([...A.reco(k).slice(0, 9), ...(k === 'vod' ? A.notes().slice(0, 20) : []), ...A.recents(k).slice(0, 60)]).filter(g => affiche(g) && !non.has(g.key) && !A.connu(g)).slice(0, 3) };
  const Creer = { props: ['k'], setup: p => () => KS.includes(p.k) && A.tout(p.k).length && !deK(p.k).length ? h('a', { class: 'dec-cr', href: A.vers('decouvrir', p.k), onClick: () => file.value = [] }, [h('span', { class: 'dec-ev', 'aria-hidden': true }, apercu(p.k).map((g, i) => h('i', { key: g.key, class: 'e' + i }, [img(affiche(g), g.main.t, 185)]))), h('b', 'Créer une liste par match')]) : null };
  const Page = { props: ['k'], setup(p) { const bon = KS.includes(p.k); if (bon) { if (K !== p.k) { bassin = null; file.value = []; dernier = [] } K = p.k } else A.remplace(A.vers('favorites')); const pret = A.ref(bon && (deK(K).length > 0 || file.value.length > 0)); return () => !bon ? null : pret.value ? h(Pile, { onVide: () => pret.value = false }) : h(Depart, { onGo: () => pret.value = true }) } };
  function connect(x) { A = x; h = A.h; tous = A.shallowRef({}); file = A.shallowRef([]); plus = A.ref(false); trailer = A.ref(''); A.watch(A.profil, () => { bassin = null; file.value = []; dernier = []; voisins.clear(); cherche.clear() }) }
  return { connect, load, wipe, Page, Creer, Actions, listes, retire };
})();
