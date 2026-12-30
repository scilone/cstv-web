/* CSTV Web C09 — bloquer un titre précis : règles pures (aucun DOM, aucun stockage).
   Travaille sur les groupes de CSTV Web : { key, k, f (nom normalisé), main, all: [versions] }.
   Le catalogue n'est jamais modifié. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.C09Engine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const KINDS = ['vod', 'series'], MAX_IDS = 400;
  const uniq = (l) => [...new Set(l)];

  /** Identifiant TMDB d'un groupe, seulement si toutes ses versions sont d'accord. */
  function tmdb(g) {
    const l = uniq(g.all.map((e) => String(e.tmdb ?? '').trim()).filter((x) => x && x !== '0'));
    return l.length === 1 ? l[0] : '';
  }
  const yearOf = (g) => String(g.main.y || '');

  const indexes = new WeakMap();
  function index(full) {
    let x = indexes.get(full);
    if (x) return x;
    x = { key: new Map(), name: new Map(), tm: new Map(), id: new Map() };
    const push = (m, k, g) => { const l = m.get(k); if (l) l.push(g); else m.set(k, [g]); };
    for (const k of Object.keys(full)) for (const g of full[k]) {
      x.key.set(g.key, g);
      if (!KINDS.includes(k)) continue;
      push(x.name, k + ':' + g.f, g);
      const t = tmdb(g); if (t) push(x.tm, k + ':' + t, g);
      for (const e of g.all) x.id.set(k + ':' + e.id, g);
    }
    indexes.set(full, x);
    return x;
  }

  const describe = (g) => ({ k: g.k, t: g.main.t, y: yearOf(g), f: g.f, key: g.key, keys: [g.key], names: [g.f], tm: tmdb(g), ids: uniq(g.all.map((e) => String(e.id))).slice(0, MAX_IDS), no: [] });

  /**
   * Portée d'une règle dans le catalogue actuel.
   * sure  : même œuvre (fiche déjà connue ou même identifiant TMDB) ;
   * maybe : même nom sans année ou à un an près, ou version connue renommée : masquée tant qu'on n'a pas répondu ;
   * same  : même nom, autre œuvre : reste visible.
   */
  function scan(x, r) {
    const sure = new Set(), maybe = new Set(), same = new Set(), no = new Set(r.no);
    for (const k of r.keys) { const g = x.key.get(k); if (g) sure.add(g); }
    const tms = new Set(r.tm ? [r.tm] : []);
    for (const g of sure) { const t = tmdb(g); if (t && !r.tm) tms.add(t); }
    for (const t of tms) for (const g of x.tm.get(r.k + ':' + t) ?? []) if (!no.has(g.key)) sure.add(g);
    const names = new Set(r.names), years = new Set(r.y ? [r.y] : []);
    for (const g of sure) { names.add(g.f); if (yearOf(g)) years.add(yearOf(g)); }
    const other = (g) => { const t = tmdb(g); return !!t && tms.size > 0 && !tms.has(t); };
    for (const n of names) for (const g of x.name.get(r.k + ':' + n) ?? []) {
      if (sure.has(g)) continue;
      const y = yearOf(g), near = !y || !years.size || [...years].some((z) => Math.abs(z - y) <= 1);
      (near && !no.has(g.key) && !other(g) ? maybe : same).add(g);
    }
    for (const i of r.ids) { const g = x.id.get(r.k + ':' + i); if (g && !sure.has(g) && !no.has(g.key) && !other(g)) { maybe.add(g); same.delete(g); } }
    return { sure: [...sure], maybe: [...maybe], same: [...same] };
  }

  /** Clés à masquer pour ces règles : key → 'sure' | 'maybe'. */
  function hidden(x, rules) {
    const m = new Map();
    for (const r of rules) { const s = scan(x, r); for (const g of s.maybe) if (!m.has(g.key)) m.set(g.key, 'maybe'); for (const g of s.sure) m.set(g.key, 'sure'); }
    return m;
  }
  /** Rend le même objet si rien n'est à masquer : l'application se comporte alors exactement comme sans la fonction. */
  function filter(full, rules) {
    if (!rules.length) return full;
    const h = hidden(index(full), rules);
    if (!h.size) return full;
    const out = { ...full };
    for (const k of KINDS) out[k] = full[k].filter((g) => !h.has(g.key));
    return out;
  }

  /** answers : { key: true (même œuvre) | false (autre œuvre) }. Toute correspondance incertaine doit recevoir une réponse. */
  function block(x, rules, g, pid, by, at, answers = {}) {
    const r = { id: pid + '|' + g.key, pid, by, at, ...describe(g) };
    for (let again = true; again;) {
      again = false;
      for (const m of scan(x, r).maybe) if (m.key in answers) { apply(r, m, answers[m.key]); again = true; }
    }
    const left = scan(x, r).maybe;
    if (left.length) return { left, rules };
    return { left, rule: r, rules: [...rules.filter((o) => o.id !== r.id), r] };
  }
  function apply(r, g, yes) {
    if (!yes) { r.no = uniq([...r.no, g.key]); return; }
    r.keys = uniq([...r.keys, g.key]); r.names = uniq([...r.names, g.f]);
    r.ids = uniq([...r.ids, ...g.all.map((e) => String(e.id))]).slice(0, MAX_IDS);
    if (!r.tm) r.tm = tmdb(g);
  }
  const answer = (rules, id, g, yes) => rules.map((r) => { if (r.id !== id) return r; const n = { ...r }; apply(n, g, yes); return n; });
  const remove = (rules, id) => rules.filter((r) => r.id !== id);
  const about = (x, rules, g, pid) => rules.filter((r) => r.pid === pid && r.k === g.k).map((r) => { const s = scan(x, r); return { r, how: s.sure.includes(g) ? 'sure' : s.maybe.includes(g) ? 'maybe' : '' }; }).filter((o) => o.how);
  /** Débloque l'œuvre g pour un profil. Une simple correspondance incertaine devient « autre œuvre ». */
  function unblock(x, rules, g, pid) {
    let out = rules;
    for (const { r, how } of about(x, rules, g, pid)) out = how === 'sure' ? remove(out, r.id) : answer(out, r.id, g, false);
    return out;
  }

  /** Retient les versions arrivées depuis, pour reconnaître l'œuvre si le fournisseur la renomme plus tard. */
  function learn(x, rules) {
    let changed = false;
    const out = rules.map((r) => {
      const s = scan(x, r).sure; if (!s.length) return r;
      const n = { ...r, tm: r.tm || (s.map(tmdb).find(Boolean) ?? ''), keys: uniq([...r.keys, ...s.map((g) => g.key)]), names: uniq([...r.names, ...s.map((g) => g.f)]), ids: uniq([...r.ids, ...s.flatMap((g) => g.all.map((e) => String(e.id)))]).slice(0, MAX_IDS) };
      if (n.tm === r.tm && n.keys.length === r.keys.length && n.names.length === r.names.length && n.ids.length === r.ids.length) return r;
      changed = true; return n;
    });
    return changed ? out : rules;
  }
  /** Autre fournisseur : ses numéros ne désignent plus les mêmes titres. */
  const forgetIds = (rules) => rules.map((r) => ({ ...r, ids: [] }));

  /** Un profil visé par un autre ne gère rien : il n'a ni bouton, ni liste. */
  const guarded = (rules, pid, known) => rules.some((r) => r.pid === pid && r.by !== pid && (!known.length || known.includes(r.by)));

  const clean = (l) => (Array.isArray(l) ? l.filter((r) => r && typeof r.id === 'string' && typeof r.pid === 'string' && KINDS.includes(r.k) && ['keys', 'names', 'ids', 'no'].every((k) => Array.isArray(r[k]))) : []);
  return { KINDS, tmdb, yearOf, index, scan, hidden, filter, block, answer, remove, unblock, about, learn, forgetIds, guarded, clean };
});
/* CSTV Web C09 — branchement dans CSTV Web : stockage à part, boutons et page « Titres bloqués ».
   Rien n'est envoyé au compte. Seule la base « cstv-c09-web » est écrite ici. */
(function () {
  'use strict';
  const E = globalThis.C09Engine, BASE = 'cstv-c09-web', q = (s) => `«\u00a0${s}\u00a0»`;
  let v, app, rules, masked, sheet, channel;

  /* ---------- Stockage ---------- */
  function db(mode, run) {
    return new Promise((ok, ko) => {
      const o = indexedDB.open(BASE, 1);
      o.onupgradeneeded = () => o.result.createObjectStore('data');
      o.onerror = () => ko(o.error);
      o.onsuccess = () => {
        const d = o.result, t = d.transaction('data', mode), r = run(t.objectStore('data'));
        t.oncomplete = () => { d.close(); ok(r.result); };
        t.onabort = t.onerror = () => { d.close(); ko(t.error); };
      };
    });
  }
  const read = async () => E.clean((await db('readonly', (s) => s.get('rules')))?.rules);
  async function save(next) {
    if (next === rules.value) return;
    rules.value = next;
    try { await db('readwrite', (s) => s.put({ v: 1, rules: JSON.parse(JSON.stringify(next)) }, 'rules')); channel?.postMessage(1); }
    catch { app.toast('Stockage refusé : ce blocage sera oublié à la fermeture.'); }
  }

  /* ---------- Profils ---------- */
  const profiles = () => {
    const l = app.profiles().map((p) => ({ ...p, open: p.state !== 'limits' && p.state !== 'plan' })), me = app.me();
    if (me && !l.some((p) => p.id === me.id)) l.push({ ...me, open: true });
    return l.length ? l : [{ id: '', name: 'Cet appareil', color: '#9c86ff', open: true }];
  };
  const pid = () => app.me()?.id ?? '';
  /** Compte relié mais aucun profil choisi : on masque tout ce qui est bloqué pour l'un d'eux. */
  const nobody = () => !app.me() && app.profiles().length > 0;
  const mine = () => (!rules.value.length || nobody() ? rules.value : rules.value.filter((r) => r.pid === pid()));
  const can = () => !nobody() && !E.guarded(rules.value, pid(), app.profiles().map((p) => p.id));
  const ix = () => E.index(app.full());

  /* ---------- Appelé par CSTV Web ---------- */
  const C09 = {
    init(vue) { v = vue; rules = v.ref([]); sheet = v.ref(null); },
    connect(a) {
      app = a;
      masked = v.computed(() => E.hidden(mine().length ? ix() : { key: new Map(), name: new Map(), tm: new Map(), id: new Map() }, mine()));
      define();
    },
    async load() {
      try { rules.value = await read(); } catch { app.toast('Les titres bloqués n’ont pas pu être lus sur cet appareil.'); }
      if (typeof BroadcastChannel === 'function') { channel = new BroadcastChannel(BASE); channel.onmessage = () => read().then((l) => { rules.value = l; }, () => {}); }
      const host = document.createElement('div'); document.body.append(host); v.mount(Host, host);
      v.watch(masked, stopPlaying);
      v.watch(() => app.full(), () => { if (rules.value.length && !app.demo()) save(E.learn(ix(), rules.value)); }, { immediate: true });
    },
    filter: (full) => E.filter(full, mine()),
    /** Toutes les fiches, bloquées comprises : sert à l'import, qui ne doit perdre aucun favori. */
    get: (key) => ix().key.get(key),
    stop(g) { if (!hides(g)) return false; app.toast('Ce titre n’est pas disponible.'); return true; },
    downloads(l) { const m = mine(); if (!m.length) return l; const o = l.filter((d) => !masked.value.has(d.key) && !m.some((r) => r.k === d.k && (r.keys.includes(d.key) || r.ids.includes(String(d.of))))); return o.length === l.length ? l : o; },
/** Lien direct vers une fiche bloquée : par numéro de version ou par clé. */
    absent() { const m = mine(), [r, k, id] = app.route(); return r === 'title' && m.length > 0 && !!k && hides(ix().id.get(k + ':' + id) ?? ix().key.get(k)); },
    cache(prod) {
      const apart = (k) => /^(cards:|picks:|ended$)/.test(k) && mine().length > 0;
      return { ...prod,
        get: async (k) => (apart(k) ? await db('readonly', (s) => s.get('cache:' + k)).catch(() => undefined) : undefined) ?? prod.get(k),
        set: (k, x) => (apart(k) ? db('readwrite', (s) => s.put(x, 'cache:' + k)).catch(() => {}) : prod.set(k, x)) };
    },
    moved: () => { if (rules.value.length) return save(E.forgetIds(rules.value)); },
    async wipe() { rules.value = []; try { await db('readwrite', (s) => s.clear()); channel?.postMessage(1); } catch {} },
  };
  const hides = (g) => masked.value.has(g?.key);
  function stopPlaying() { const l = app.playing(); if (l && hides(l.g)) { app.stopPlayer(); app.toast('Ce titre n’est pas disponible.'); } }

  /* ---------- Écrans, avec les composants et les styles de CSTV Web ---------- */
  let Host, h;
  function define() {
    h = v.h;
    const def = (setup, props) => v.define({ props: props ?? {}, setup });
    const Shield = (p) => h('svg', { class: 'lucide', width: p.size ?? 24, height: p.size ?? 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.75, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' },
      ['M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z', 'm4.243 5.21 14.39 12.472'].map((d) => h('path', { d })));
    Shield.props = ['size'];
    const av = (p) => h('i', { class: 'c09-av', style: { background: p.color }, 'aria-hidden': 'true' }, (p.name || '?')[0].toUpperCase());
    const year = (g) => E.yearOf(g) || 'année inconnue';
    const kind = (k) => (k === 'series' ? 'Série' : 'Film');
    const btn = (label, onClick, cls = '', more = {}) => h('button', { type: 'button', class: ('btn ' + cls).trim(), onClick, ...more }, label);
    const pages = { g: { type: Object, required: true } };
    const forWhom = (g) => profiles().filter((p) => E.about(ix(), rules.value, g, p.id).length);

    /* Fiche : quatrième bouton, à côté de Favoris et des avis. */
    C09.Button = def((p) => () => {
      if (!can()) return null;
      const on = forWhom(p.g).length > 0;
      return h('button', { class: { on }, 'aria-label': on ? `Bloqué pour ${forWhom(p.g).map((x) => x.name).join(', ')}. Modifier` : 'Bloquer ce titre pour un profil', onClick: () => { sheet.value = { g: p.g }; } }, [h(Shield, { size: 22 }), on ? 'Bloqué' : 'Bloquer']);
    }, pages);
    /* Appui long sur une affiche. */
    C09.Item = def((p) => () => (p.g.k === 'live' || !can() ? null : btn(forWhom(p.g).length ? 'Modifier le blocage' : 'Bloquer pour un profil', () => p.close(() => { sheet.value = { g: p.g }; }))), { ...pages, close: { type: Function, required: true } });
    /* Mon espace. */
    C09.Row = def(() => () => {
      const todo = can() ? review().length : 0;
      return h('a', { class: 'set', href: '#/blocked' }, [h(Shield), h('span', { class: 'grow' }, [h('b', 'Titres bloqués'), h('small', can() ? 'Films et séries masqués pour un profil.' : 'Se gèrent depuis un autre profil.')]), todo ? h('em', `${todo} à vérifier`) : null, h(v.Chevron(), { size: 24 })]);
    });

    const review = () => shown().flatMap((x) => x.s.maybe.map((g) => ({ ...x, g })));
    const shown = () => { const ids = new Map(profiles().map((p) => [p.id, p])); return rules.value.filter((r) => ids.has(r.pid)).map((r) => ({ r, p: ids.get(r.pid), s: E.scan(ix(), r) })); };

    /* Question « même œuvre ? » : deux réponses, aucune par défaut. */
    const ask = (g, value, pick) => h('fieldset', { class: 'c09-ask', key: g.key }, [
      h('legend', `${q(g.main.t)}, ${year(g)}`), h('small', `${g.all.length} version${g.all.length > 1 ? 's' : ''} · ${app.category(g)}`),
      h('div', { class: 'radios', role: 'radiogroup', 'aria-label': `${g.main.t}, ${year(g)}` }, [[true, 'C’est la même œuvre'], [false, 'C’est une autre œuvre']].map(([y, t]) => h('button', { type: 'button', class: 'radio', role: 'radio', 'aria-checked': value === y, onClick: () => pick(y) }, [h('i'), h('span', { class: 'grow' }, t)]))),
    ]);

    const Block = def((p) => {
      const g = p.g, others = profiles().filter((x) => x.id !== pid()), list = others.some((x) => x.open) ? others : [...others, ...profiles().filter((x) => x.id === pid())];
      const was = new Set(list.filter((x) => E.about(ix(), rules.value, g, x.id).length).map((x) => x.id)), now = v.ref(new Set(was)), answers = v.ref({});
      const adds = () => list.filter((x) => now.value.has(x.id) && !was.has(x.id));
      const trial = () => E.block(ix(), [], g, '?', '?', 0, answers.value);
      const asked = v.computed(() => { if (!adds().length) return []; const seen = new Map(); let a = {}; for (let i = 0; i < 30; i++) { const l = E.block(ix(), [], g, '?', '?', 0, a).left.filter((x) => !seen.has(x.key)); if (!l.length) break; for (const x of l) { seen.set(x.key, x); if (x.key in answers.value) a = { ...a, [x.key]: answers.value[x.key] }; } } return [...seen.values()]; });
      const same = v.computed(() => { const t = trial(); const r = t.rule; return r ? E.scan(ix(), r).same : ix().name.get(g.k + ':' + g.f).filter((x) => x !== g && !asked.value.includes(x)); });
      const dirty = () => list.some((x) => now.value.has(x.id) !== was.has(x.id));
      const ready = () => dirty() && (!adds().length || !trial().left.length);
      const close = () => { sheet.value = null; };
      async function done() {
        let next = rules.value; const plus = adds(), minus = list.filter((x) => was.has(x.id) && !now.value.has(x.id));
        for (const x of minus) next = E.unblock(ix(), next, g, x.id);
        for (const x of plus) next = E.block(ix(), next, g, x.id, pid(), Date.now(), answers.value).rules;
        close(); await save(next);
        app.toast(plus.length ? `Bloqué pour ${plus.map((x) => x.name).join(', ')}.` : `Débloqué pour ${minus.map((x) => x.name).join(', ')}.`);
        if (plus.some((x) => x.id === pid()) && app.route()[0] === 'title') app.home();
      }
      return () => h(v.Sheet(), { title: `Bloquer ${q(g.main.t)}`, onClose: close }, {
        default: () => [
          h('p', { class: 'c09-help' }, `${kind(g.k)}, ${year(g)}. ${g.k === 'series' ? 'Toute la série est masquée, avec ses versions, saisons et épisodes à venir.' : 'Toutes ses versions sont masquées, même celles ajoutées plus tard.'}`),
          h('div', { class: 'radios' }, list.map((x) => h('button', { type: 'button', key: x.id, class: 'radio box c09-who', role: 'checkbox', 'aria-checked': now.value.has(x.id), disabled: !x.open, onClick: () => { const s = new Set(now.value); s.has(x.id) ? s.delete(x.id) : s.add(x.id); now.value = s; } }, [av(x), h('span', { class: 'grow' }, [h('b', { class: 'one' }, x.name), x.open ? (x.id === pid() ? h('small', 'Le profil ouvert en ce moment') : null) : h('small', 'Ce profil s’ouvre seulement dans l’app CSTV')]), h('i')]))),
          asked.value.length ? h('div', { class: 'c09-asks' }, [h('b', asked.value.length > 1 ? 'Ces fiches portent presque le même nom' : 'Cette fiche porte presque le même nom'), ...asked.value.map((x) => ask(x, answers.value[x.key], (y) => { answers.value = { ...answers.value, [x.key]: y }; }))]) : null,
          adds().length && same.value.length ? h('p', { class: 'c09-help' }, `${same.value.slice(0, 4).map((x) => `${q(x.main.t)}, ${year(x)}`).join(' ; ')} : ${same.value.length > 1 ? 'restent visibles' : 'reste visible'}.`) : null,
          h('p', { class: 'c09-help' }, 'Test C09 : le code PIN parental n’est pas demandé.'),
        ],
        actions: () => [btn('Annuler', close), btn(adds().length && !ready() ? 'Répondez ci-dessus' : 'Enregistrer', done, 'main', { disabled: !ready() })],
      });
    }, pages);

    const Free = def((p) => {
      const close = () => { sheet.value = null; };
      return () => h(v.Sheet(), { title: `Débloquer ${q(p.r.t)} ?`, center: true, onClose: close }, {
        default: () => [h('p', `Le titre réapparaît pour ${p.p.name}, avec ses favoris et sa reprise. Ses autres limites ne changent pas.`)],
        actions: () => [btn('Annuler', close), btn('Débloquer', async () => { close(); await save(E.remove(rules.value, p.r.id)); app.toast(`Débloqué pour ${p.p.name}.`); }, 'main')],
      });
    }, { r: { type: Object, required: true }, p: { type: Object, required: true } });

    Host = def(() => () => (sheet.value?.g ? h(Block, { g: sheet.value.g, key: sheet.value.g.key }) : sheet.value?.r ? h(Free, sheet.value) : null));

    C09.Gone = def(() => () => h('div', { class: 'empty page' }, [h('h2', 'Ce titre n’est pas disponible'), h('a', { class: 'btn main', href: '#/home' }, 'Retour à l’accueil')]));

    C09.Page = def(() => {
      const head = () => h('div', { class: 'bartitle flat' }, [h('button', { class: 'icon', 'aria-label': 'Retour', onClick: app.back }, h(v.Back())), h('h1', 'Titres bloqués')]);
      const row = ({ r, p, s }) => {
        const g = s.sure[0], see = g && !hides(g);
        const text = [h(v.Poster(), { class: 'c09-pic', src: g?.main.img ?? '', title: r.t, width: 185 }), h('span', { class: 'grow' }, [h('b', { class: 'clip' }, g?.main.t ?? r.t), h('small', g ? `${kind(r.k)} · ${year(g)}` : `${kind(r.k)} · ${r.y || 'année inconnue'} · absent du catalogue`)])];
        return h('li', { key: r.id }, [
          h('div', { class: 'c09-row' }, [see ? h('a', { href: app.link(g) }, text) : h('span', { class: 'c09-a' }, text), btn('Débloquer', () => { sheet.value = { r, p }; }, '', { 'aria-label': `Débloquer ${r.t} pour ${p.name}` })]),
          s.maybe.length ? h('div', { class: 'c09-asks' }, [h('b', `Masqué à ${p.name} en attendant votre réponse`), ...s.maybe.map((x) => ask(x, undefined, (y) => save(E.answer(rules.value, r.id, x, y))))]) : null,
        ]);
      };
      return () => {
        if (!can()) return h('main', { class: 'page sheet' }, [head(), h('div', { class: 'empty' }, [h('h2', 'À gérer depuis un autre profil'), app.profiles().length > 1 ? btn('Changer de profil', app.choose, 'main') : null])]);
        const l = shown(), who = profiles().filter((p) => l.some((x) => x.r.pid === p.id));
        return h('main', { class: 'page sheet' }, [head(),
          who.length ? h('div', { class: 'cards' }, who.map((p) => { const mineList = l.filter((x) => x.r.pid === p.id).sort((a, b) => b.r.at - a.r.at); return h('section', { class: 'sec', key: p.id }, [h('h3', { class: 'c09-h' }, [av(p), h('span', { class: 'grow one' }, p.name), h('small', `${mineList.length} titre${mineList.length > 1 ? 's' : ''}`)]), h('ul', { class: 'c09-list' }, mineList.map(row))]); }))
            : h('div', { class: 'empty' }, [h('h2', 'Aucun titre bloqué'), h('p', { class: 'dim' }, 'Ouvrez la fiche d’un film ou d’une série, puis touchez « Bloquer ».'), h('a', { class: 'btn main', href: '#/search' }, 'Chercher un titre')]),
          h('p', { class: 'c09-help c09-foot' }, 'Test C09 : ces blocages restent dans ce navigateur, à cette adresse. Votre compte et l’app CSTV ne les reçoivent pas. Les chaînes en direct ne sont pas concernées.')]);
      };
    });
  }
  globalThis.C09 = C09;
})();
