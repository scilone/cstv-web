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

  /** Clés dont la lecture est refusée par ces règles : key → 'sure' | 'maybe'. */
  function hidden(x, rules) {
    const m = new Map();
    for (const r of rules) { const s = scan(x, r); for (const g of s.maybe) if (!m.has(g.key)) m.set(g.key, 'maybe'); for (const g of s.sure) m.set(g.key, 'sure'); }
    return m;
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

  const clean = (l) => (Array.isArray(l) ? l.filter((r) => r && typeof r.id === 'string' && typeof r.pid === 'string' && KINDS.includes(r.k) && ['keys', 'names', 'ids', 'no'].every((k) => Array.isArray(r[k]))) : []);
  return { KINDS, tmdb, yearOf, index, scan, hidden, block, answer, remove, unblock, about, learn, forgetIds, clean };
});
/* CSTV Web C09 — branchement dans CSTV Web : stockage à part, boutons et page « Titres bloqués ».
   Rien n'est envoyé au compte. Seule la base « cstv-c09-web » est écrite ici. */
(function () {
  'use strict';
  const E = globalThis.C09Engine, BASE = 'cstv-c09-web', q = (s) => `«\u00a0${s}\u00a0»`;
  let v, app, st, masked, sheet, channel;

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
  /* Un seul enregistrement : blocages, profils marqués « enfant » pour l'essai, code de l'essai. */
  const EMPTY = { rules: [], kids: [], code: null };
  const rulesOf = () => st.value.rules;
  async function read() {
    const o = await db('readonly', (s) => s.get('rules')), rules = E.clean(o?.rules);
    // Première version de l'essai : les profils déjà visés deviennent des profils enfants.
    const kids = Array.isArray(o?.kids) ? o.kids.filter((k) => typeof k === 'string') : [...new Set(rules.map((r) => r.pid))];
    return { rules, kids, code: o?.code?.hash ? o.code : null };
  }
  async function save(change) {
    st.value = { ...st.value, ...change };
    try { await db('readwrite', (s) => s.put(JSON.parse(JSON.stringify({ v: 2, ...st.value })), 'rules')); channel?.postMessage(1); }
    catch { app.toast('Stockage refusé : ce réglage sera oublié à la fermeture.'); }
  }

  /* ---------- Code de l'essai ---------- */
  const TRIES = 5, WAIT = 60e3, hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  function digest(pin, salt) { const s = new TextEncoder().encode(salt); let k = new TextEncoder().encode(pin); for (let i = 0; i < 1000; i++) k = v.hash(k, s); return hex(k); }
  /** Rend '' si le code est bon, sinon le message à afficher. */
  async function check(pin) {
    const c = st.value.code, now = Date.now();
    if (c.until > now) return `Trop d’essais. Réessayez dans ${Math.ceil((c.until - now) / 1000)} s.`;
    if (digest(pin, c.salt) === c.hash) { if (c.bad) await save({ code: { ...c, bad: 0, until: 0 } }); return ''; }
    const bad = (c.bad || 0) + 1, stop = bad >= TRIES;
    await save({ code: { ...c, bad: stop ? 0 : bad, until: stop ? now + WAIT : 0 } });
    return stop ? 'Trop d’essais. Réessayez dans 60 s.' : 'Code incorrect.';
  }
  /** Demande le code, ou le fait créer la première fois, puis exécute l'action. */
  const guard = (help, run) => { sheet.value = { pin: { help, run, create: !st.value.code } }; };

  /* ---------- Profils ---------- */
  const profiles = () => {
    const l = app.profiles().map((p) => ({ ...p, open: p.state !== 'limits' && p.state !== 'plan' })), me = app.me();
    if (me && !l.some((p) => p.id === me.id)) l.push({ ...me, open: true });
    return l.length ? l : [{ id: '', name: 'Cet appareil', color: '#9c86ff', open: true }];
  };
  const pid = () => app.me()?.id ?? '';
  /** Enfant : profil avec limites dans le compte, ou marqué pour l'essai. */
  const isKid = (p) => p.child === true || st.value.kids.includes(p.id);
  const kids = () => profiles().filter(isKid);
  /** Compte relié mais aucun profil choisi : on refuse tout ce qui est bloqué pour l'un d'eux. */
  const nobody = () => !app.me() && app.profiles().length > 0;
  const here = () => !nobody() && kids().some((p) => p.id === pid());
  const mine = () => { if (!rulesOf().length) return rulesOf(); const ids = new Set(nobody() ? kids().map((p) => p.id) : here() ? [pid()] : []); return rulesOf().filter((r) => ids.has(r.pid)); };
  const ix = () => E.index(app.full());

  /* ---------- Appelé par CSTV Web ---------- */
  const C09 = {
    init(vue) { v = vue; st = v.ref(EMPTY); sheet = v.ref(null); },
    connect(a) {
      app = a;
      masked = v.computed(() => { const m = mine(); return m.length ? E.hidden(ix(), m) : new Map(); });
      define();
    },
    async load() {
      try { st.value = await read(); } catch { app.toast('Les titres bloqués n’ont pas pu être lus sur cet appareil.'); }
      if (typeof BroadcastChannel === 'function') { channel = new BroadcastChannel(BASE); channel.onmessage = () => read().then((l) => { st.value = l; }, () => {}); }
      const host = document.createElement('div'); document.body.append(host); v.mount(Host, host);
      v.watch(masked, stopPlaying);
      v.watch(() => app.full(), () => { if (!rulesOf().length || app.demo()) return; const next = E.learn(ix(), rulesOf()); if (next !== rulesOf()) save({ rules: next }); }, { immediate: true });
    },
    locked: (g) => masked.value.has(g?.key),
    /** Lecture ou téléchargement demandé : vrai si c'est refusé. */
    stop(g) { if (!C09.locked(g)) return false; sheet.value = { no: g }; return true; },
    moved: () => { if (rulesOf().length) return save({ rules: E.forgetIds(rulesOf()) }); },
    async wipe() { st.value = EMPTY; try { await db('readwrite', (s) => s.clear()); channel?.postMessage(1); } catch {} },
  };
  function stopPlaying() { const l = app.playing(); if (l && C09.locked(l.g)) { app.stopPlayer(); sheet.value = { no: l.g }; } }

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
    const G = { g: { type: Object, required: true } }, close = () => { sheet.value = null; };
    const forWhom = (g) => kids().filter((p) => E.about(ix(), rulesOf(), g, p.id).length);
    const names = (l) => l.map((x) => x.name).join(', ');
    C09.Icon = def((p) => () => h('svg', { class: 'lucide', width: p.size ?? 24, height: p.size ?? 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, [h('rect', { width: 18, height: 11, x: 3, y: 11, rx: 2 }), h('path', { d: 'M7 11V7a5 5 0 0 1 10 0v4' })]), { size: {}, fill: {} });

    /* Fiche, sur un profil enfant : quatrième bouton, à côté de Favoris et des avis. */
    C09.Button = def((p) => () => {
      if (!here()) return null;
      const on = C09.locked(p.g), who = names(forWhom(p.g));
      return h('button', { class: { on }, 'aria-label': who ? `Lecture bloquée pour ${who}. Modifier` : 'Bloquer la lecture de ce titre', onClick: () => { sheet.value = { g: p.g }; } }, [h(Shield, { size: 22 }), on ? 'Bloqué' : 'Bloquer']);
    }, G);
    /* Appui long sur une affiche, sur un profil enfant. */
    C09.Item = def((p) => () => (p.g.k === 'live' || !here() ? null : btn(C09.locked(p.g) ? 'Modifier le blocage' : 'Bloquer la lecture', () => p.close(() => { sheet.value = { g: p.g }; }))), { ...G, close: { type: Function, required: true } });
    /* Mon espace. */
    C09.Row = def(() => () => {
      const todo = rulesOf().length ? shown().reduce((n, x) => n + x.s.maybe.length, 0) : 0;
      return h('a', { class: 'set', href: '#/blocked' }, [h(Shield), h('span', { class: 'grow' }, [h('b', 'Titres bloqués'), h('small', 'Lecture refusée sur les profils enfants.')]), todo ? h('em', `${todo} à vérifier`) : null, h(v.Chevron(), { size: 24 })]);
    });
    const shown = () => { const ids = new Map(kids().map((p) => [p.id, p])); return rulesOf().filter((r) => ids.has(r.pid)).map((r) => ({ r, p: ids.get(r.pid), s: E.scan(ix(), r) })); };

    /* Question « même œuvre ? » : deux réponses, aucune par défaut. */
    const ask = (g, value, pick) => h('fieldset', { class: 'c09-ask', key: g.key }, [
      h('legend', `${q(g.main.t)}, ${year(g)}`), h('small', `${g.all.length} version${g.all.length > 1 ? 's' : ''} · ${app.category(g)}`),
      h('div', { class: 'radios', role: 'radiogroup', 'aria-label': `${g.main.t}, ${year(g)}` }, [[true, 'C’est la même œuvre'], [false, 'C’est une autre œuvre']].map(([y, t]) => h('button', { type: 'button', class: 'radio', role: 'radio', 'aria-checked': value === y, onClick: () => pick(y) }, [h('i'), h('span', { class: 'grow' }, t)]))),
    ]);
    const pickRow = (x, on, note, disabled, onClick) => h('button', { type: 'button', key: x.id, class: 'radio box c09-who', role: 'checkbox', 'aria-checked': on, disabled, onClick }, [av(x), h('span', { class: 'grow' }, [h('b', { class: 'one' }, x.name), note ? h('small', note) : null]), h('i')]);
    const ONLY_APP = 'Ce profil s’ouvre seulement dans l’app CSTV';

    const Block = def((p) => {
      const g = p.g, list = kids(), was = new Set(list.filter((x) => E.about(ix(), rulesOf(), g, x.id).length).map((x) => x.id));
      const now = v.ref(was.size ? new Set(was) : new Set([pid()])), answers = v.ref({});
      const adds = () => list.filter((x) => now.value.has(x.id) && !was.has(x.id)), drops = () => list.filter((x) => was.has(x.id) && !now.value.has(x.id));
      const trial = () => E.block(ix(), [], g, '?', '?', 0, answers.value);
      const asked = v.computed(() => { if (!adds().length) return []; const seen = new Map(); let a = {}; for (let i = 0; i < 30; i++) { const l = E.block(ix(), [], g, '?', '?', 0, a).left.filter((x) => !seen.has(x.key)); if (!l.length) break; for (const x of l) { seen.set(x.key, x); if (x.key in answers.value) a = { ...a, [x.key]: answers.value[x.key] }; } } return [...seen.values()]; });
      const same = v.computed(() => { const r = trial().rule; return r ? E.scan(ix(), r).same : (ix().name.get(g.k + ':' + g.f) ?? []).filter((x) => x !== g && !asked.value.includes(x)); });
      const ready = () => (adds().length || drops().length) && (!adds().length || !trial().left.length);
      function done() {
        const plus = adds(), minus = drops(), a = answers.value, by = pid();
        guard([plus.length ? `Bloquer ${q(g.main.t)} pour ${names(plus)}.` : '', minus.length ? `Débloquer ${q(g.main.t)} pour ${names(minus)}.` : ''].filter(Boolean).join(' '), async () => {
          let next = rulesOf();
          for (const x of minus) next = E.unblock(ix(), next, g, x.id);
          for (const x of plus) next = E.block(ix(), next, g, x.id, by, Date.now(), a).rules;
          await save({ rules: next });
          app.toast(plus.length ? `Lecture bloquée pour ${names(plus)}.` : `Débloqué pour ${names(minus)}.`);
        });
      }
      return () => h(v.Sheet(), { title: `Bloquer la lecture de ${q(g.main.t)}`, onClose: close }, {
        default: () => [
          h('p', { class: 'c09-help' }, `${kind(g.k)}, ${year(g)}. Le titre reste visible, mais ${g.k === 'series' ? 'aucun épisode ne se lance, même à venir' : 'aucune version ne se lance, même ajoutée plus tard'}.`),
          h('div', { class: 'radios' }, list.map((x) => pickRow(x, now.value.has(x.id), x.open ? (x.id === pid() ? 'Le profil ouvert en ce moment' : null) : ONLY_APP, !x.open, () => { const s = new Set(now.value); s.has(x.id) ? s.delete(x.id) : s.add(x.id); now.value = s; }))),
          asked.value.length ? h('div', { class: 'c09-asks' }, [h('b', asked.value.length > 1 ? 'Ces fiches portent presque le même nom' : 'Cette fiche porte presque le même nom'), ...asked.value.map((x) => ask(x, answers.value[x.key], (y) => { answers.value = { ...answers.value, [x.key]: y }; }))]) : null,
          adds().length && same.value.length ? h('p', { class: 'c09-help' }, `${same.value.slice(0, 4).map((x) => `${q(x.main.t)}, ${year(x)}`).join(' ; ')} : lecture toujours possible.`) : null,
        ],
        actions: () => [btn('Annuler', close), btn(adds().length && !ready() ? 'Répondez ci-dessus' : 'Continuer', done, 'main', { disabled: !ready() })],
      });
    }, G);

    /* Code : la feuille « Code PIN » de CSTV Web. */
    const Code = def((p) => {
      const bad = v.ref(''), busy = v.ref(false);
      async function pin(x) {
        if (busy.value) return; busy.value = true; bad.value = '';
        try {
          if (p.create) { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); await save({ code: { salt, hash: digest(x, salt), bad: 0, until: 0 } }); }
          else if ((bad.value = await check(x))) return;
          close(); await p.run();
        } finally { busy.value = false; }
      }
      return () => h(v.Pin(), { create: p.create, help: `${p.help} Saisissez le code de l’essai C09.`, bad: bad.value, busy: busy.value, onClose: close, onPin: pin });
    }, { create: { type: Boolean }, help: {}, run: { type: Function, required: true } });

    /* Lecture refusée. */
    const No = def((p) => () => {
      const me = here() ? kids().find((x) => x.id === pid()) : null;
      return h(v.Sheet(), { title: 'Lecture bloquée', center: true, onClose: close }, {
        default: () => [h('p', me ? `${q(p.g.main.t)} ne peut pas être lu sur le profil ${me.name}.` : `Choisissez un profil pour lire ${q(p.g.main.t)}.`)],
        actions: () => (me ? [btn('Débloquer', () => free(p.g, me)), btn('Fermer', close, 'main')] : [btn('Fermer', close), btn('Choisir un profil', () => { close(); app.choose(); }, 'main')]),
      });
    }, G);
    const free = (g, x) => guard(`Débloquer ${q(g.main.t)} pour ${x.name}.`, async () => { await save({ rules: E.unblock(ix(), rulesOf(), g, x.id) }); app.toast(`Débloqué pour ${x.name}.`); });

    const Reset = def(() => () => h(v.Sheet(), { title: 'Effacer les réglages de cet essai ?', center: true, onClose: close }, {
      default: () => [h('p', 'Le code, les profils enfants marqués ici et tous les titres bloqués sont effacés. Votre compte et votre catalogue ne changent pas.')],
      actions: () => [btn('Annuler', close), btn('Effacer', async () => { close(); await C09.wipe(); app.toast('Réglages de l’essai effacés.'); }, 'red')],
    }));

    Host = def(() => () => { const s = sheet.value; return !s ? null : s.g ? h(Block, { g: s.g, key: 'g' + s.g.key }) : s.pin ? h(Code, { ...s.pin, key: 'pin' }) : s.no ? h(No, { g: s.no, key: 'no' }) : h(Reset, { key: 'reset' }); });

    /** Marquer ou non un profil comme enfant, pour l'essai seulement. */
    function mark(p) {
      const on = !isKid(p), n = rulesOf().filter((r) => r.pid === p.id).length;
      guard(on ? `${p.name} devient un profil enfant.` : `${p.name} n’est plus un profil enfant.${n ? ` ${n > 1 ? `Ses ${n} titres sont débloqués` : 'Son titre est débloqué'}.` : ''}`, async () => {
        await save(on ? { kids: [...st.value.kids, p.id] } : { kids: st.value.kids.filter((k) => k !== p.id), rules: rulesOf().filter((r) => r.pid !== p.id) });
        app.toast(on ? `${p.name} est un profil enfant pour cet essai.` : `${p.name} n’est plus un profil enfant.`);
      });
    }

    C09.Page = def(() => {
      const head = () => h('div', { class: 'bartitle flat' }, [h('button', { class: 'icon', 'aria-label': 'Retour', onClick: app.back }, h(v.Back())), h('h1', 'Titres bloqués')]);
      const row = ({ r, p, s }) => {
        const g = s.sure[0];
        const text = [h(v.Poster(), { class: 'c09-pic', src: g?.main.img ?? '', title: r.t, width: 185 }), h('span', { class: 'grow' }, [h('b', { class: 'clip' }, g?.main.t ?? r.t), h('small', g ? `${kind(r.k)} · ${year(g)}` : `${kind(r.k)} · ${r.y || 'année inconnue'} · absent du catalogue`)])];
        return h('li', { key: r.id }, [
          h('div', { class: 'c09-row' }, [g ? h('a', { href: app.link(g) }, text) : h('span', { class: 'c09-a' }, text), btn('Débloquer', () => guard(`Débloquer ${q(r.t)} pour ${p.name}.`, async () => { await save({ rules: E.remove(rulesOf(), r.id) }); app.toast(`Débloqué pour ${p.name}.`); }), '', { 'aria-label': `Débloquer ${r.t} pour ${p.name}` })]),
          s.maybe.length ? h('div', { class: 'c09-asks' }, [h('b', `Lecture refusée à ${p.name} en attendant votre réponse`), ...s.maybe.map((x) => ask(x, undefined, (y) => guard(`${q(x.main.t)}, ${year(x)} : ${y ? 'même œuvre, à bloquer aussi' : 'autre œuvre, à autoriser'}.`, () => save({ rules: E.answer(rulesOf(), r.id, x, y) }))))]) : null,
        ]);
      };
      return () => {
        const l = shown(), all = profiles(), children = kids();
        return h('main', { class: 'page sheet' }, [head(), h('div', { class: 'cards' }, [
          h('section', { class: 'sec', key: 'kids' }, [h('h3', 'Profils enfants'), h('p', { class: 'c09-help' }, 'Le bouton « Bloquer » apparaît seulement sur ces profils.'),
            h('div', { class: 'radios' }, all.map((x) => pickRow(x, isKid(x), x.open ? null : ONLY_APP, !x.open || x.child === true, () => mark(x))))]),
          ...children.filter((p) => p.open || l.some((x) => x.r.pid === p.id)).map((p) => { const own = l.filter((x) => x.r.pid === p.id).sort((a, b) => b.r.at - a.r.at); return h('section', { class: 'sec', key: p.id }, [h('h3', { class: 'c09-h' }, [av(p), h('span', { class: 'grow one' }, p.name), h('small', `${own.length} titre${own.length > 1 ? 's' : ''}`)]), own.length ? h('ul', { class: 'c09-list' }, own.map(row)) : h('p', { class: 'c09-help' }, `Ouvrez le profil ${p.name}, puis la fiche d’un film ou d’une série, et touchez « Bloquer ».`)]); }),
        ]),
        h('p', { class: 'c09-help c09-foot' }, 'Test C09 : le choix des profils enfants, le code et les blocages restent dans ce navigateur, à cette adresse. Ce code n’est pas le PIN de votre compte, qui n’est ni modifié ni consulté. Les chaînes en direct ne sont pas concernées.'),
        st.value.code && !here() ? btn('Code oublié : effacer cet essai', () => { sheet.value = { reset: true }; }, 'c09-reset') : null]);
      };
    });
  }
  globalThis.C09 = C09;
})();
