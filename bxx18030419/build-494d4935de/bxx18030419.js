/* CSTV Découvrir : trier le catalogue d'un geste, remplir « Ma liste ». Greffé par greffe.mjs. Ne modifie jamais la base de l'app ni le compte. */
var DEC = (() => {
  const BASE = 'cstv-bxx18030419-web', VIDE = { liste: [], non: [], vu: [], gout: {}, log: [], f: { k: 'tout', g: [], e: '' } };
  let A, h, tous, file, plus, alea = Math.random() * 1e9 | 0, dernier = [], bassin = null, tour = 0;
  // ---- Base séparée, une fiche par profil
  const db = async (mode, f) => { const d = await new Promise((ok, ko) => { const o = indexedDB.open(BASE, 1); o.onupgradeneeded = () => o.result.createObjectStore('profils'); o.onsuccess = () => ok(o.result); o.onerror = () => ko(o.error) }); try { return await new Promise((ok, ko) => { const t = d.transaction('profils', mode), r = f(t.objectStore('profils')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => ko(t.error) }) } finally { d.close() } };
  const tab = x => Array.isArray(x) ? x.filter(k => typeof k === 'string') : [];
  // Les titres gardés dans la première version de Découverte sont repris.
  const propre = x => { x = x && typeof x === 'object' ? x : {}; const f = x.f ?? {}; return { liste: tab(x.liste ?? x.kept), non: tab(x.non ?? x.passed), vu: tab(x.vu), gout: { ...(x.gout ?? x.taste) }, log: x.liste && Array.isArray(x.log) ? x.log : [], f: { k: ['vod', 'series'].includes(f.k) ? f.k : 'tout', g: tab(f.g), e: ['neuf', 'annees', 'culte'].includes(f.e) ? f.e : '' } } };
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
  const genres = g => { const l = A.genres(g); if (l.length) return l; return info(g)?.genres ?? [] };
  const an = g => +(g.main.y || info(g)?.y) || 0, nb = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
  const encours = g => { const t = A.reprise(g); return t?.dur && !t.done ? t : null }, voir = g => location.hash = A.lien(g), lire = g => encours(g) || g.k === 'vod' ? A.reprendre(g) : voir(g);
  // ---- Le tirage : ce que l'app recommande, puis tout le catalogue par échantillons
  const uniq = l => [...new Set(l.filter(Boolean))], croise = (a, b, n) => { const o = []; for (let i = 0; o.length < n && (i < a.length || i < b.length); i++) o.push(a[i], b[i]); return uniq(o).slice(0, n) };
  const hash = s => { let n = alea; for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619); return (n >>> 0) / 4294967296 };
  const passe = g => { const f = S().f, y = an(g); return (f.k === 'tout' || g.k === f.k) && (!f.g.length || genres(g).some(x => f.g.includes(x))) && (!f.e || (f.e === 'neuf' ? y >= new Date().getFullYear() - 2 : f.e === 'annees' ? y >= 2000 : y > 0 && y < 2000)) };
  const echantillon = n => { const v = A.tout('vod'), s = A.tout('series'), l = v.length + s.length, o = [], pas = Math.max(1, Math.floor(l / n)), d = Math.floor(hash('t' + tour) * pas); for (let i = d; i < l; i += pas) o.push(i < v.length ? v[i] : s[i - v.length]); return o };
  function puise() {
    const base = [...croise(A.reco('vod'), A.reco('series'), 80), ...croise(A.top('vod'), A.top('series'), 20), ...A.notes(), ...croise(A.recents('vod').slice(0, 200), A.recents('series').slice(0, 120), 320)];
    const s = S(), non = new Set([...s.liste, ...s.non, ...s.vu]), f = s.f, filtre = f.k !== 'tout' || f.g.length || f.e, libre = g => !non.has(g.key) && passe(g) && !A.connu(g);
    let l = []; for (const n of [1500, filtre ? 1e6 : 6000, 1e6]) { l = uniq([...base, ...echantillon(n)]).filter(libre); const a = l.filter(affiche); if (a.length >= 12 || n === 1e6) { bassin = a.length ? a : l; break } } tour++;
  }
  function tire() {
    const s = S(), pris = new Set([...file.value.map(x => x.g.key), ...s.liste, ...s.non, ...s.vu]); let l = bassin?.filter(g => !pris.has(g.key)) ?? [];
    if (l.length < 6) { puise(); l = bassin.filter(g => !pris.has(g.key)) } if (!l.length) return null;
    const recents = [...dernier, ...file.value.map(x => genres(x.g)[0])].slice(-3), appris = s.log.length > 3, surprise = appris && (s.log.length + file.value.length) % 5 === 4; let mieux = null, n = -1e9;
    for (let i = 0; i < l.length; i++) { const g = l[i], t = genres(g).slice(0, 3), go = Math.max(-5, Math.min(6, t.reduce((a, x) => a + (s.gout[x] || 0), 0))); let v = (g.main.r || 5) / 3 + hash(g.key) * 2 - Math.min(2, i / 200) - (recents.includes(t[0]) ? 2.5 : 0) + (surprise ? -Math.abs(go) : go * .8); if (v > n) { n = v; mieux = g } }
    return { g: mieux, pourquoi: surprise ? 'Pour changer un peu' : raison(mieux) };
  }
  function raison(g) {
    const s = S(), t = genres(g).slice(0, 3); if (t.reduce((a, x) => a + (s.gout[x] || 0), 0) > 0) { let b = null, n = 0; for (const k of s.liste.slice(0, 25)) { const x = A.trouver(k); if (!x) continue; const c = genres(x).slice(0, 3).filter(y => t.includes(y)).length; if (c > n) { n = c; b = x } } if (b) return 'Proche de ' + b.main.t }
    return A.reco(g.k).includes(g) ? 'Recommandé pour vous' : A.top(g.k).includes(g) ? 'Dans le top 10' : g.main.r >= 8 ? 'Très bien noté' : A.recents(g.k).slice(0, 60).includes(g) ? 'Ajout récent' : 'Au hasard du catalogue';
  }
  const remplir = () => { const l = [...file.value]; while (l.length < 9) { file.value = l; const x = tire(); if (!x) break; l.push(x) } file.value = l; plusTard() };
  const repart = () => { bassin = null; file.value = []; plus.value = false; remplir() };
  // ---- Gestes
  const POIDS = { oui: 2, non: -1, vu: .5 };
  function geste(k) { const x = file.value[0]; if (!x) return; const s = S(), g = x.g, t = { ...s.gout }; for (const y of genres(g).slice(0, 3)) t[y] = Math.max(-5, Math.min(10, (t[y] || 0) + POIDS[k])); const c = { oui: 'liste', non: 'non', vu: 'vu' }[k]; met({ gout: t, [c]: [g.key, ...s[c].filter(y => y !== g.key)].slice(0, k === 'oui' ? 500 : 4000), log: [...s.log, { key: g.key, k, p: x.pourquoi, avant: s.gout }].slice(-30) }); dernier = [...dernier, genres(g)[0]].slice(-2); plus.value = false; file.value = file.value.slice(1); remplir() }
  function annule() { const s = S(), l = s.log.at(-1); if (!l) return; const ote = a => a.filter(k => k !== l.key), g = A.trouver(l.key); met({ gout: l.avant, log: s.log.slice(0, -1), liste: l.k === 'oui' ? ote(s.liste) : s.liste, non: l.k === 'non' ? ote(s.non) : s.non, vu: l.k === 'vu' ? ote(s.vu) : s.vu }); plus.value = false; if (g) file.value = [{ g, pourquoi: l.p, retour: l.k }, ...file.value.filter(x => x.g !== g)].slice(0, 9) }
  // ---- Briques
  const ic = (n, p = {}) => h(A.icones[n], { size: 24, ...p }), img = (src, t, w) => h(A.Poster, { src, title: t, width: w }), calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const trace = (d, p) => h('svg', { viewBox: '0 0 24 24', width: p.size ?? 24, height: p.size ?? 24, fill: p.fill ?? 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': true }, d.map(d => h('path', { d })));
  const COEUR = 'M12 20.5C5.5 16 2.5 12.6 2.5 8.9A5 5 0 0 1 12 6.6a5 5 0 0 1 9.5 2.3c0 3.7-3 7.1-9.5 11.6Z', coeur = p => trace([COEUR], p);
  const liste = () => S().liste.map(A.trouver).filter(Boolean), EP = { neuf: 'Très récents', annees: 'Depuis 2000', culte: 'Avant 2000' };
  const bande = A_ => { const v = info(A_)?.videos?.[0]; return v ? h('button', { class: 'btn', 'data-f': 'ba', onClick: () => trailer.value = v }, [ic('film', { size: 19 }), 'Bande-annonce']) : null };
  let trailer;
  const actions = g => h('div', { class: 'dec-ac' }, [bande(g), h('a', { class: 'btn', 'data-f': 'fiche', href: A.lien(g) }, 'Voir la fiche')]);
  const distrib = g => (info(g)?.cast ?? []).filter(c => !/direct|creator|réal/i.test(c.role)).slice(0, 4).map(c => c.n).join(', ') || g.main.cast?.split(',').slice(0, 4).join(', ') || '';
  const detail = g => [resume(g) ? h('p', { class: 'dec-re' }, resume(g)) : null, distrib(g) ? h('p', { class: 'dec-di' }, 'Avec ' + distrib(g)) : null, actions(g)];
  const Retour = () => h('button', { class: 'icon dec-rt', 'aria-label': 'Retour', onClick: () => A.retour() }, [ic('retour')]);
  const Onglets = { props: ['sur'], setup: p => () => h('div', { class: 'dec-on', role: 'group', 'aria-label': 'Découvrir' }, [h('button', { 'aria-pressed': p.sur === 'tri', onClick: () => A.remplace(A.vers('decouvrir')) }, 'À trier'), h('button', { 'aria-pressed': p.sur === 'liste', 'data-f': 'liste', onClick: () => A.remplace(A.vers('decouvrir', 'liste')) }, ['Ma liste', S().liste.length ? h('span', { class: 'dec-nb', key: S().liste.length }, liste().length) : null])]) };
  // ---- Filtres
  const Filtres = { emits: ['close'], setup(_, { emit }) {
    const G = uniq([...S().f.g, ...A.genresTous().slice(0, 20)]);
    const pose = x => { met({ f: { ...S().f, ...x } }); repart() }, puce = (on, t, f) => h('button', { key: t, class: ['chip', { on }], 'aria-pressed': on, onClick: f }, t);
    return () => { const f = S().f; return h(A.Feuille, { title: 'Que voulez-vous trier ?', onClose: () => emit('close') }, { default: () => h('div', { class: 'dec-fi' }, [h('div', { class: 'dec-pu' }, [['tout', 'Films et séries'], ['vod', 'Films'], ['series', 'Séries']].map(([k, t]) => puce(f.k === k, t, () => pose({ k })))), h('h3', 'Époque'), h('div', { class: 'dec-pu' }, Object.entries(EP).map(([k, t]) => puce(f.e === k, t, () => pose({ e: f.e === k ? '' : k })))), G.length ? [h('h3', 'Genres'), h('div', { class: 'dec-pu' }, G.map(x => puce(f.g.includes(x), x, () => pose({ g: f.g.includes(x) ? f.g.filter(y => y !== x) : [...f.g, x] }))))] : null, h('button', { class: 'btn main wide', onClick: () => emit('close') }, file.value.length ? 'Trier' : 'Aucun titre avec ces filtres')]) }) } } };
  // ---- La pile
  const Pile = { setup() {
    const dx = A.ref(0), dy = A.ref(0), pris = A.ref(false), part = A.ref(''), filtres = A.ref(false); remplir();
    A.watch(() => [A.profil(), A.tout('vod').length + A.tout('series').length], repart);
    const jette = k => { if (!file.value[0] || part.value) return; if (k === 'oui') navigator.vibrate?.(12); if (calme()) { dx.value = dy.value = 0; return geste(k) } part.value = k; setTimeout(() => { part.value = ''; dx.value = dy.value = 0; geste(k) }, 220) };
    let x0 = 0, y0 = 0, bouge = false; const intention = () => { const x = dx.value, y = dy.value; return y < -70 && -y > Math.abs(x) * 1.2 ? 'vu' : x > 70 ? 'oui' : x < -70 ? 'non' : '' };
    const tirer = { onPointerdown: e => { if (e.button || part.value || e.target.closest('button,a')) return; x0 = e.clientX; y0 = e.clientY; bouge = false; pris.value = true }, onPointermove: e => { if (!pris.value) return; const x = e.clientX - x0, y = e.clientY - y0; if (!bouge) { if (Math.hypot(x, y) < 8) return; if (plus.value && Math.abs(y) > Math.abs(x)) { pris.value = false; return } bouge = true; e.currentTarget.setPointerCapture(e.pointerId) } dx.value = x; dy.value = plus.value ? 0 : Math.min(0, y) }, onPointerup: () => { if (!pris.value) return; pris.value = false; const k = bouge && intention(); if (k) jette(k); else dx.value = dy.value = 0 }, onPointercancel: () => { pris.value = false; dx.value = dy.value = 0 }, onDragstart: e => e.preventDefault(), onClick: e => { if (bouge || e.target.closest('button,a')) { bouge = false; return } plus.value = !plus.value } };
    const touche = e => { if (e.ctrlKey || e.metaKey || e.altKey || A.lecture() || trailer.value || document.querySelector('dialog[open]') || e.target.closest?.('input,select,textarea')) return; const f = { ArrowRight: () => jette('oui'), ArrowLeft: () => jette('non'), ArrowUp: () => jette('vu'), Backspace: annule, i: () => plus.value = !plus.value }[e.key]; if (f && !(e.repeat && part.value)) { e.preventDefault(); f() } }; addEventListener('keydown', touche); A.onUnmounted(() => { removeEventListener('keydown', touche); trailer.value = '' });
    const rond = (k, t, i, f, off) => h('button', { class: 'dec-b ' + k, 'data-f': k, disabled: off, onClick: f }, [h('i', i), h('span', t)]);
    return () => { const F = file.value.slice(0, 3), G = F[0]?.g, s = S(), f = s.f, nf = (f.k !== 'tout') + !!f.e + f.g.length, L = liste(), sens = pris.value ? intention() : part.value;
      return h('main', { class: 'dec tri' }, [
        G ? h('div', { class: 'dec-lu', key: 'l' + G.key, 'aria-hidden': true }, [img(affiche(G), G.main.t, 185)]) : null,
        h('div', { class: 'dec-ht' }, [Retour(), h(Onglets, { sur: 'tri' }), h('button', { class: ['btn dec-fb', { on: nf }], 'data-f': 'filtres', 'aria-label': nf ? `Filtres, ${nb(nf, 'actif')}` : 'Filtres', onClick: () => filtres.value = true }, [trace(['M4 6h16', 'M7 12h10', 'M10 18h4'], { size: 20 }), nf ? h('b', nf) : null])]),
        h('div', { class: 'dec-sc' }, [
          h('div', { class: 'dec-pi' }, G ? F.map(({ g, pourquoi, retour }, i) => h('div', { key: g.key, class: ['dec-k k' + i, { pris: pris.value && !i, plus: plus.value && !i, ['va-' + part.value]: part.value && !i, ['re-' + retour]: retour && !i }], 'data-g': g.key, 'aria-hidden': !!i || undefined, style: i ? {} : { '--x': dx.value + 'px', '--y': dy.value + 'px', '--r': dx.value * .045 + 'deg' }, ...(i ? {} : tirer) }, [
            img(affiche(g), g.main.t, 780), i ? null : [h('em', { class: ['t-oui', { on: sens === 'oui' }] }, 'J’aime'), h('em', { class: ['t-non', { on: sens === 'non' }] }, 'Non'), h('em', { class: ['t-vu', { on: sens === 'vu' }] }, 'Déjà vu'),
              h('div', { class: 'dec-in' }, [h('p', { class: 'dec-po' }, !s.log.length && !s.liste.length ? 'Glissez à droite si ça vous tente' : pourquoi), h('h2', g.main.t), h(A.Meta, { item: g.main, extra: info(g), full: true }), plus.value ? h('div', { class: 'dec-pl' }, detail(g)) : resume(g) ? h('p', { class: 'dec-co' }, resume(g)) : null, h('button', { class: 'dec-pb', 'aria-expanded': plus.value, onClick: () => plus.value = !plus.value }, plus.value ? 'Réduire' : 'En savoir plus')])]])) : h('div', { class: 'dec-fin' }, [h('h2', nf ? 'Plus rien avec ces filtres' : 'Vous avez tout trié'), h('p', nf ? 'Élargissez la recherche pour continuer.' : 'Les prochains ajouts du catalogue arriveront ici.'), nf ? h('button', { class: 'btn main', onClick: () => { met({ f: VIDE.f }); repart() } }, 'Enlever les filtres') : null, s.non.length ? h('button', { class: 'btn', onClick: () => { met({ non: [] }); repart() } }, `Revoir ${nb(s.non.length, 'titre')} écarté${s.non.length > 1 ? 's' : ''}`) : null])),
          h('div', { class: 'dec-bs' }, [rond('annuler', 'Annuler', [ic('refaire', { size: 20 })], annule, !s.log.length), rond('non', 'Non', [ic('croix', { size: 30 })], () => jette('non'), !G), rond('oui', 'J’aime', [coeur({ size: 30, fill: 'currentColor' })], () => jette('oui'), !G), rond('vu', 'Déjà vu', [ic('oeil', { size: 20 })], () => jette('vu'), !G)])]),
        h('aside', { class: 'dec-as' }, [G ? h('div', { key: G.key, class: 'dec-as-t' }, [h('p', { class: 'dec-po' }, F[0].pourquoi), h('h2', { style: { '--fs': Math.round(1100 / Math.max(9, G.main.t.length)) + 'px' } }, G.main.t), h(A.Meta, { item: G.main, extra: info(G), full: true }), ...detail(G)]) : null,
          h('div', { class: 'dec-li' }, [h('h3', L.length ? 'Ajoutés à votre liste' : 'Votre liste est vide'), L.length ? h('div', { class: 'dec-vi' }, L.slice(0, 6).map(g => h('a', { key: g.key, href: A.lien(g), 'aria-label': g.main.t }, [img(affiche(g), g.main.t, 185)]))) : h('p', { class: 'dim' }, 'Chaque « J’aime » s’ajoute ici.')]), h('p', { class: 'dec-cl' }, 'Clavier : ← non, → j’aime, ↑ déjà vu, Retour arrière pour annuler')]),
        h('p', { class: 'dec-sr', role: 'status' }, G ? G.main.t : ''), filtres.value ? h(Filtres, { onClose: () => filtres.value = false }) : null, trailer.value ? h(A.Trailer, { key: trailer.value, id: trailer.value, full: true, onClose: () => trailer.value = '' }) : null]) } } };
  // ---- Ma liste
  const Liste = { props: ['k'], setup(p) {
    const sorte = A.ref(p.k || 'tout'), ote = A.ref(null), choix = A.ref(null); let avant;
    const hasard = l => { let g; do g = l[Math.random() * l.length | 0]; while (l.length > 1 && g === avant); choix.value = avant = g };
    const retire = g => { const l = S().liste; ote.value = { g, i: l.indexOf(g.key) }; met({ liste: l.filter(k => k !== g.key) }) }, remet = () => { const { g, i } = ote.value, l = S().liste.filter(k => k !== g.key); l.splice(i, 0, g.key); met({ liste: l }); ote.value = null };
    return () => { const T = liste(), deux = new Set(T.map(g => g.k)).size > 1, L = !deux || sorte.value === 'tout' ? T : T.filter(g => g.k === sorte.value), c = choix.value;
      return h('main', { class: 'dec li' }, [h('div', { class: 'dec-ht' }, [Retour(), h(Onglets, { sur: 'liste' })]),
        ote.value ? h('p', { class: 'dec-ot', role: 'status' }, [h('span', { class: 'clip' }, ote.value.g.main.t + ' retiré'), h('button', { onClick: remet }, 'Annuler')]) : null,
        T.length ? [h('div', { class: 'dec-lt' }, [h('button', { class: 'btn main', 'data-f': 'hasard', onClick: () => hasard(L.length ? L : T) }, 'Choisir pour moi'), deux ? h('div', { class: 'dec-pu' }, [['tout', 'Tout'], ['vod', 'Films'], ['series', 'Séries']].map(([k, t]) => h('button', { key: k, class: ['chip', { on: sorte.value === k }], 'aria-pressed': sorte.value === k, onClick: () => sorte.value = k }, t))) : null]),
          h('div', { class: 'dec-gr' }, L.map(g => { const t = encours(g); return h('div', { key: g.key }, [A.avec(h('a', { href: A.lien(g), 'data-g': g.key }, [img(affiche(g), g.main.t, 300), t ? h('span', { class: 'dec-pr' }, [h('i', { style: { width: t.pos / t.dur * 100 + '%' } })]) : null, h('b', { class: 'clip' }, g.main.t), h('small', { class: 'clip' }, [an(g) || '', genres(g)[0]].filter(Boolean).join(' · '))]), [[A.tenir, () => A.menu({ g })]]), h('button', { class: 'dec-x', 'aria-label': `Retirer ${g.main.t} de la liste`, onClick: () => retire(g) }, [h('i', [ic('croix', { size: 16 })])])]) }))]
          : h('div', { class: 'dec-fin' }, [coeur({ size: 44 }), h('h2', 'Votre liste est vide'), h('p', 'Triez quelques titres : chaque « J’aime » s’ajoute ici.'), h('button', { class: 'btn main', onClick: () => A.remplace(A.vers('decouvrir')) }, 'Commencer à trier')]),
        c ? h(A.Feuille, { title: 'Ce sera…', onClose: () => choix.value = null }, { default: () => h('div', { class: 'dec-ch' }, [h('div', { class: 'dec-ci', key: c.key }, [img(affiche(c), c.main.t, 500)]), h('h2', c.main.t), h(A.Meta, { item: c.main, extra: info(c), full: true }), h('div', { class: 'dec-cb' }, [h('button', { class: 'btn main', onClick: () => { choix.value = null; A.tick().then(() => lire(c)) } }, [ic('lire', { size: 19, fill: 'currentColor' }), encours(c) ? 'Reprendre' : c.k === 'vod' ? 'Lire le film' : 'Voir les épisodes']), h('button', { class: 'btn', disabled: (L.length || T.length) < 2, onClick: () => hasard(L.length ? L : T) }, 'Un autre')])]) }) : null]) } } };
  const Page = { props: ['vue', 'k'], setup: p => () => p.vue === 'liste' ? h(Liste, { key: 'liste' + p.k, k: p.k }) : h(Pile, { key: 'tri' }) };
  // ---- Entrée, dans l'écran Favoris : une ligne qui ouvre la pile, et « Ma liste » rangée parmi les listes de films et de séries.
  const deK = k => k === 'live' ? [] : liste().filter(g => g.k === k), plusUne = k => +!!deK(k).length;
  const apercu = () => { const f = file.value.slice(0, 3).map(x => x.g); if (f.length === 3) return f; const s = S(), non = new Set([...s.liste, ...s.non, ...s.vu]); return uniq([...A.reco('vod').slice(0, 9), ...A.reco('series').slice(0, 9), ...A.notes().slice(0, 20), ...A.recents('vod').slice(0, 60), ...A.recents('series').slice(0, 60)]).filter(g => affiche(g) && !non.has(g.key) && !A.connu(g)).slice(0, 3) };
  const Entree = { setup: () => () => { if (!A.tout('vod').length && !A.tout('series').length) return null; const n = liste().length;
    return h('a', { class: 'dec-inv', href: A.vers('decouvrir') }, [h('span', { class: 'dec-ev', 'aria-hidden': true }, apercu().map((g, i) => h('i', { key: g.key, class: 'e' + i }, [img(affiche(g), g.main.t, 185)]))),
      h('span', { class: 'dec-it' }, [h('b', n ? 'Continuer à trier' : 'Quoi regarder ce soir ?'), h('small', n ? `${nb(n, 'titre')} dans Ma liste` : 'Glissez les affiches, gardez celles qui vous tentent.')]), trace(['m9 18 6-6-6-6'], { size: 20 })]) } };
  const Carte = { props: ['k'], setup: p => () => { const l = deK(p.k); return l.length ? h('a', { class: 'dec-lc', href: A.vers('decouvrir', 'liste', p.k) }, [h('span', { class: 'dec-mx' }, l.slice(0, 3).map(g => h('i', { key: g.key }, [img(affiche(g), g.main.t, 185)]))), h('span', { class: 'dec-pd' }, [coeur({ size: 16, fill: 'currentColor' }), h('b', { class: 'clip' }, 'Ma liste'), h('small', l.length)])]) : null } };
  function connect(x) { A = x; h = A.h; tous = A.shallowRef({}); file = A.shallowRef([]); plus = A.ref(false); trailer = A.ref(''); A.watch(A.profil, () => { bassin = null; file.value = []; dernier = [] }) }
  return { connect, load, wipe, Page, Entree, Carte, plusUne };
})();
