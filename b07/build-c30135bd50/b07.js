/* CSTV Web B07 — règles métier pures (aucun DOM, aucun stockage, aucune date).
   Le catalogue du fournisseur est gelé ; tout ce que la personne règle vit dans `prefs`, par profil. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.B07Engine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ALIAS_MAX = 40;
  const HISTORY_MAX = 60;
  const SURE_SAME_ID = 0.5; // même identifiant : la moitié des chaînes en commun suffit
  const SURE_NEW_ID = 0.8;  // identifiant changé : même nom ET 80 % des chaînes en commun
  const MAYBE = 0.4;        // en dessous, sans nom ni identifiant commun, on ne propose rien

  // ---------- Textes ----------
  const normed = new Map();
  function norm(s) {
    const k = String(s); let n = normed.get(k);
    if (n === undefined) {
      n = k.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      if (normed.size > 5000) normed.clear();
      normed.set(k, n);
    }
    return n;
  }

  const BLANKS = /[\u0000-\u001f\u007f-\u009f\u00ad\u115f\u1160\u200b\u200c\u200e\u200f\u2028-\u202e\u2060-\u2064\u2800\u3164\ufeff\uffa0]/g;
  function cleanAlias(input) {
    const text = String(input == null ? '' : input).replace(/[\t\n\r]/g, ' ').replace(BLANKS, '')
      .replace(/\s+/gu, ' ').trim();
    if (!/[\p{L}\p{N}\p{P}\p{S}]/u.test(text)) return '';
    return [...text].slice(0, ALIAS_MAX).join('').trim();
  }

  const NOISE = new Set(('vip uhd fhd hd sd 4k 8k hevc h265 h264 raw multi audio backup test 50fps 60fps 2024 2025 2026 2027').split(' '));
  const LAND = new Set('fr be uk eu ch qc ca us pt it de es nl ar'.split(' '));
  const WORD = /[\p{L}\p{N}&+'’]+(?:-[\p{L}\p{N}&+'’]+)*/gu;
  /** Découpe un intitulé : mots utiles, pays en tête, mots techniques retirés. */
  function dissect(name) {
    const text = String(name).normalize('NFKC'), clean = text.replace(/\*\*.*?\*\*|\(.*?\)|\[.*?\]/g, m => ' '.repeat(m.length))
      .replace(/hd\+|24\s*\/\s*7/gi, m => ' '.repeat(m.length));
    const found = [...clean.matchAll(WORD)].filter(m => /[\p{L}\p{N}&]/u.test(m[0]));
    let land = '';
    if (found.length > 1 && LAND.has(found[0][0].toLowerCase())) { // un pays seulement en tête et suivi d'un séparateur : « de » reste dans « Films de Noël »
      const next = clean.slice(found[0].index + found[0][0].length, found[1].index);
      if (/[^\s]/.test(next) || (/^(fr|uk|qc)$/i.test(found[0][0]) && found[0][0] === found[0][0].toUpperCase())) land = found.shift()[0].toUpperCase();
    }
    const words = found.map(m => m[0]).filter(w => !NOISE.has(w.toLowerCase()));
    while (words[0] === '&') words.shift();
    while (words[words.length - 1] === '&') words.pop();
    return { words, land, all: (text.match(WORD) || []).filter(w => /[\p{L}\p{N}]/u.test(w)) };
  }
  function tidyCase(words) {
    const text = words.join(' ');
    if (/\p{Ll}/u.test(text)) return cleanAlias(text.charAt(0).toUpperCase() + text.slice(1)); // casse déjà soignée : « Radio France »
    const out = words.map(w => (/\d/.test(w) || (w.length > 1 && w.length < 5 && !/[AEIOUYÀ-Ý&]/.test(w)) ? w : w.toLowerCase())).join(' '); // TF1, RMC
    return cleanAlias(out.charAt(0).toUpperCase() + out.slice(1));
  }
  /** Propose un nom court à partir d'un intitulé encombrant. Simple aide, jamais appliquée seule. */
  const suggest = name => tidyCase(dissect(name).words);

  /** Suggestions pour toutes les catégories sans nom choisi. Jamais deux noms identiques à l'écran :
      on remet ce qui distingue (« France FHD », « France HD »), sinon l'intitulé du fournisseur reste. */
  function suggestAll(cat, prefs) {
    const names = {}; let stay = [], p = prefs;
    for (let more = true; more;) { // un nom raccourci peut en libérer un autre : on va jusqu'au bout en une fois
      const s = suggestOnce(cat, p); more = Object.keys(s.names).length > 0; stay = s.stay;
      if (more) { Object.assign(names, s.names); p = clone(p); for (const id in s.names) p.items[id] = { ...p.items[id], alias: s.names[id] }; }
    }
    return { names, stay };
  }
  function suggestOnce(cat, prefs) {
    const parts = new Map(cat.entries.map(e => [e.id, dissect(e.name)])), lands = {};
    parts.forEach(p => { if (p.land) lands[p.land] = (lands[p.land] || 0) + 1; });
    const home = Object.keys(lands).sort((a, b) => lands[b] - lands[a])[0];
    const names = {}, stay = [], pool = [];
    for (const e of cat.entries) {
      const p = parts.get(e.id), short = tidyCase(p.words);
      if ((prefs.items[e.id] || {}).alias || !short) continue;
      pool.push({ id: e.id, name: e.name, short, land: p.land, text: cleanAlias(p.land && p.land !== home ? short + ' ' + p.land : short), all: p.all });
    }
    const groups = list => { const g = new Map(); list.forEach(x => { const k = norm(x.text); g.set(k, (g.get(k) || []).concat(x)); }); return [...g.values()]; };
    for (const g of groups(pool)) if (g.length > 1) for (const x of g) {
      const has = new Set(norm(x.text).split(' '));
      const extra = x.all.filter(w => !has.has(norm(w)) && !g.every(y => y.all.some(v => norm(v) === norm(w))));
      x.text = cleanAlias([x.text, ...new Set(extra)].join(' '));
    }
    let live = pool;
    for (let again = true; again;) { // un nom écarté reprend son intitulé, qui peut à son tour en gêner un autre
      const kept = new Set(live.map(x => x.id)), taken = new Set(cat.entries.filter(e => !kept.has(e.id)).map(e => norm(labelOf(e, prefs))));
      const bad = new Set(groups(live).filter(g => g.length > 1).flat().concat(live.filter(x => taken.has(norm(x.text)))));
      again = bad.size > 0;
      for (const x of bad) {
        const has = new Set(norm(x.text).split(' ')), extra = x.all.filter(w => !has.has(norm(w)) && w.toUpperCase() !== home);
        if (!x.tried && extra.length && x.text !== x.name) { x.tried = true; x.text = cleanAlias([x.text, ...new Set(extra)].join(' ')); bad.delete(x); } // déjà pris : on précise
        else if (x.name !== x.text) stay.push(x.id);
      }
      live = live.filter(x => !bad.has(x));
    }
    live.forEach(x => { if (x.text !== x.name) names[x.id] = x.text; });
    return { names, stay };
  }
  /** Applique les suggestions retenues en une fois ; un nom devenu en double est laissé de côté. */
  function renameAll(cat, prefs, names) {
    const p = clone(prefs), taken = new Map(), add = (k, n) => taken.set(k, (taken.get(k) || 0) + n);
    cat.entries.forEach(e => add(norm(names[e.id] || labelOf(e, prefs)), 1));
    let done = 0;
    for (const e of cat.entries) {
      const alias = names[e.id] && cleanAlias(names[e.id]); if (!alias || alias === e.name || taken.get(norm(alias)) > 1) continue;
      p.items[e.id] = { ...p.items[e.id], alias }; done++;
    }
    return { prefs: p, done };
  }
  /** Suggestion pour une seule catégorie, avec la même garantie. */
  const suggestFor = (cat, prefs, id) => suggestAll(cat, clearAlias(prefs, id)).names[id] || '';
  function clearAliases(prefs) { const p = clone(prefs); for (const id of Object.keys(p.items)) { delete p.items[id].alias; if (!p.items[id].hidden) delete p.items[id]; } return p; }

  // ---------- Catalogue ----------
  function deepFreeze(o) {
    if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); }
    return o;
  }
  /* Les catalogues sont gelés : index et comparaisons se calculent une seule fois. */
  const memo = fn => { const m = new WeakMap(); return o => { if (!m.has(o)) m.set(o, fn(o)); return m.get(o); }; };
  const indexOf = memo(cat => new Map(cat.entries.map(e => [e.id, e])));
  const namesOf = memo(cat => { const m = new Map(); cat.entries.forEach(e => m.set(norm(e.name), (m.get(norm(e.name)) || 0) + 1)); return m; });
  const entry = (cat, id) => indexOf(cat).get(id);
  const ids = cat => cat.entries.map(e => e.id);
  const chanIds = memo(e => e.channels.map(c => (typeof c === 'string' ? c : c.id)));
  const setOf = memo(list => new Set(list));
  function common(a, b) { const s = setOf(b); let n = 0; for (const x of a) if (s.has(x)) n++; return n; }
  function overlap(a, b) { return common(a, b) / Math.max(1, a.length, b.length); }
  const homonyms = (cat, name) => namesOf(cat).get(norm(name)) || 0;

  /** Garde les seules paires sûres dans les deux sens : un ancien ↔ un nouveau, sans concurrent. */
  function uniquePairs(pairs) {
    const n = {}, up = k => { n[k] = (n[k] || 0) + 1; };
    pairs.forEach(p => { up('<' + p.from); up('>' + p.to); });
    return pairs.filter(p => n['<' + p.from] === 1 && n['>' + p.to] === 1);
  }

  /** Rapproche deux versions du catalogue sans regarder aucun réglage. */
  const matches = new WeakMap();
  function matchCatalogs(before, after) {
    if (!matches.has(before)) matches.set(before, new WeakMap());
    const m = matches.get(before);
    if (!m.has(after)) m.set(after, deepFreeze(compareCatalogs(before, after)));
    return m.get(after);
  }
  function compareCatalogs(before, after) {
    const map = {};
    const lost = [], born = [];
    for (const o of before.entries) {
      const n = entry(after, o.id);
      const sure = n && (overlap(chanIds(o), chanIds(n)) >= SURE_SAME_ID ||
        (norm(o.name) === norm(n.name) && homonyms(before, o.name) === 1 && homonyms(after, n.name) === 1));
      if (sure) map[o.id] = n.id; else lost.push(o);
    }
    const kept = new Set(Object.values(map));
    for (const n of after.entries) if (!kept.has(n.id)) born.push(n);

    const strong = [];
    for (const o of lost) for (const n of born)
      if (norm(o.name) === norm(n.name) && overlap(chanIds(o), chanIds(n)) >= SURE_NEW_ID) strong.push({ from: o.id, to: n.id });
    const sure = uniquePairs(strong);
    sure.forEach(p => { map[p.from] = p.to; });
    const taken = new Set(sure.map(p => p.to));

    const known = new Set(Object.values(map));
    return {
      map,
      lost: lost.filter(o => !map[o.id]).map(o => o.id),
      born: born.filter(n => !taken.has(n.id)).map(n => n.id),
      renumbered: sure.filter(p => p.from !== p.to).map(p => ({ ...p, name: entry(before, p.from).name })),
      renamed: Object.keys(map).filter(id => entry(before, id).name !== entry(after, map[id]).name)
        .map(id => ({ id: map[id], from: entry(before, id).name, to: entry(after, map[id]).name })),
      reordered: String(ids(after).filter(id => known.has(id))) !==
        String(ids(before).map(id => map[id]).filter(Boolean)),
    };
  }

  // ---------- Préférences d'un profil ----------
  /* order    : null = suit l'ordre du fournisseur, sinon permutation complète des identifiants présents
     items    : { id: { alias?, hidden? } } — uniquement des catégories présentes
     orphans  : réglages mis de côté { key, id, name, chans, alias?, hidden?, rank? }
     pending  : questions ouvertes { key, cands: [id] }
     refused  : rapprochements refusés « key>id »
     links    : rapprochements faits lors de la dernière actualisation
     fresh    : nouveautés de la dernière actualisation */
  const emptyPrefs = () => ({ order: null, items: {}, orphans: [], pending: [], refused: [], links: [], fresh: [] });
  const clone = o => JSON.parse(JSON.stringify(o));
  const sequence = (cat, prefs) => prefs.order ? prefs.order.slice() : ids(cat);

  function put(prefs, id, patch) {
    const p = clone(prefs), it = { ...p.items[id], ...patch };
    for (const k of Object.keys(it)) if (!it[k]) delete it[k];
    if (Object.keys(it).length) p.items[id] = it; else delete p.items[id];
    return p;
  }

  /** Nom vide refusé ; nom identique à l'original = pas d'alias. */
  function rename(cat, prefs, id, input) {
    const e = entry(cat, id);
    if (!e) return { ok: false, error: 'absente', prefs };
    const alias = cleanAlias(input);
    if (!alias) return { ok: false, error: 'vide', prefs };
    return { ok: true, alias, prefs: put(prefs, id, { alias: alias === e.name ? '' : alias }) };
  }
  const clearAlias = (prefs, id) => put(prefs, id, { alias: '' });
  const setHidden = (prefs, id, hidden) => put(prefs, id, { hidden: !!hidden });

  /** Autres catégories du profil qui portent déjà ce nom à l'écran. */
  function sameLabel(cat, prefs, id, input) {
    const n = norm(cleanAlias(input));
    return cat.entries.filter(e => e.id !== id && norm(labelOf(e, prefs)) === n);
  }
  const labelOf = (e, prefs) => (prefs.items[e.id] && prefs.items[e.id].alias) || e.name;

  function setOrder(cat, prefs, order) {
    const p = clone(prefs);
    p.order = String(order) === String(ids(cat)) ? null : order;
    return p;
  }
  function move(cat, prefs, id, to) {
    const s = sequence(cat, prefs), from = s.indexOf(id);
    const target = Math.max(0, Math.min(s.length - 1, to));
    if (from < 0 || from === target) return prefs;
    s.splice(from, 1); s.splice(target, 0, id);
    return setOrder(cat, prefs, s);
  }

  /** Revient à l'ordre actuel du fournisseur ; noms et masquages restent. */
  function providerOrder(prefs) {
    const p = clone(prefs);
    p.order = null;
    p.orphans.forEach(o => { delete o.rank; });
    return tidy({ ...p, orphans: p.orphans.filter(o => o.alias || o.hidden) });
  }
  /** Efface tous les réglages de ce profil, et rien d'autre. */
  const resetPrefs = () => emptyPrefs();

  function tidy(p) {
    const keys = new Set(p.orphans.map(o => o.key));
    p.pending = p.pending.filter(q => keys.has(q.key) && q.cands.length);
    p.refused = p.refused.filter(r => keys.has(r.split('>')[0]));
    return p;
  }

  // ---------- Rapprochements ----------
  function attach(p, o, id) {
    const now = p.items[id] || {}, it = {};
    if (now.alias || o.alias) it.alias = now.alias || o.alias; // un nom donné depuis l'emporte
    if (now.hidden || o.hidden) it.hidden = true;             // le plus restrictif l'emporte
    if (Object.keys(it).length) p.items[id] = it;
    if (p.order && o.rank != null) {
      p.order = p.order.filter(x => x !== id);
      p.order.splice(Math.min(o.rank, p.order.length), 0, id);
    }
    p.orphans = p.orphans.filter(x => x.key !== o.key);
    p.pending.forEach(q => { q.cands = q.cands.filter(c => c !== id); });
    p.fresh = p.fresh.filter(x => x !== id);
    return tidy(p);
  }

  function reconcile(prefs, before, after) {
    const m = matchCatalogs(before, after), p = clone(prefs);
    const seqBefore = sequence(before, prefs), custom = !!prefs.order;
    p.items = {}; p.links = []; p.pending = [];
    for (const o of before.entries) {
      const it = prefs.items[o.id], to = m.map[o.id];
      if (to) {
        if (it) p.items[to] = { ...it };
        if (to !== o.id && (it || custom))
          p.links.push({ from: o.id, to, name: o.name, chans: chanIds(o), how: 'renumerotee' });
      } else if (it || custom) {
        p.orphans.push({ key: o.id + '@' + before.rev, id: o.id, name: o.name, chans: chanIds(o), ...it,
          ...(custom ? { rank: seqBefore.indexOf(o.id) } : {}) });
      }
    }
    const born = m.born.map(id => entry(after, id));
    if (custom) p.order = seqBefore.map(id => m.map[id]).filter(Boolean).concat(m.born);
    p.fresh = m.born.slice();

    // Réglages mis de côté (anciens et nouveaux) face aux catégories sans réglage apparues.
    const strong = [], maybe = {};
    const wasOpen = key => (prefs.pending.find(q => q.key === key) || { cands: [] }).cands;
    for (const o of p.orphans) {
      const pool = born.concat(wasOpen(o.key).map(id => m.map[id]).filter(id => id && !m.born.includes(id)).map(id => entry(after, id)));
      for (const n of pool) {
        if (p.refused.includes(o.key + '>' + n.id)) continue;
        const ov = overlap(o.chans, chanIds(n)), sameName = norm(o.name) === norm(n.name), sameId = o.id === n.id;
        const sure = (sameName && ov >= SURE_NEW_ID) || (sameId && ov >= SURE_SAME_ID) ||
          (sameId && sameName && homonyms(after, n.name) === 1);
        if (sure) strong.push({ from: o.key, to: n.id });
        if (sure || sameId || sameName || ov >= MAYBE) (maybe[o.key] = maybe[o.key] || []).push(n.id);
      }
    }
    for (const pair of uniquePairs(strong)) {
      const o = p.orphans.find(x => x.key === pair.from);
      p.links.push({ from: o.id, to: pair.to, name: o.name, chans: o.chans, how: 'revenue' });
      attach(p, o, pair.to);
      Object.keys(maybe).forEach(k => { maybe[k] = k === o.key ? [] : maybe[k].filter(c => c !== pair.to); });
    }
    p.pending = p.orphans.filter(o => (maybe[o.key] || []).length).map(o => ({ key: o.key, cands: maybe[o.key] }));
    return tidy(p);
  }

  function evidence(cat, orphan, id) {
    const n = entry(cat, id);
    return {
      sameId: orphan.id === id, sameName: norm(orphan.name) === norm(n.name),
      shared: common(orphan.chans, chanIds(n)), before: orphan.chans.length, after: n.channels.length,
      twins: homonyms(cat, n.name) - 1,
    };
  }
  function accept(prefs, key, id) {
    const p = clone(prefs), o = p.orphans.find(x => x.key === key);
    if (!o || !p.pending.some(q => q.key === key && q.cands.includes(id))) return prefs;
    p.links.push({ from: o.id, to: id, name: o.name, chans: o.chans, how: 'confirmee' });
    return attach(p, o, id);
  }
  function refuse(prefs, key, id) {
    const p = clone(prefs), q = p.pending.find(x => x.key === key);
    if (!q || !q.cands.includes(id)) return prefs;
    q.cands = q.cands.filter(c => c !== id);
    p.refused.push(key + '>' + id);
    return tidy(p);
  }
  /** Défait un rapprochement déjà fait : les réglages repartent de côté, la catégorie redevient une nouveauté. */
  function unlink(cat, prefs, to) {
    const p = clone(prefs), l = p.links.find(x => x.to === to);
    if (!l) return prefs;
    const it = p.items[to] || {}, key = l.from + '@d' + cat.rev + '-' + to;
    p.orphans.push({ key, id: l.from, name: l.name, chans: l.chans, ...it, ...(p.order ? { rank: p.order.indexOf(to) } : {}) });
    delete p.items[to];
    if (p.order) p.order = p.order.filter(x => x !== to).concat(to);
    p.links = p.links.filter(x => x !== l);
    p.refused.push(key + '>' + to);
    if (!p.fresh.includes(to)) p.fresh.push(to);
    p.orphans = p.orphans.filter(o => o.alias || o.hidden || o.rank != null);
    return tidy(p);
  }
  function reopen(cat, prefs, key) {
    const p = clone(prefs);
    const back = p.refused.filter(r => r.startsWith(key + '>')).map(r => r.slice(key.length + 1)).filter(id => entry(cat, id));
    if (!back.length) return prefs;
    p.refused = p.refused.filter(r => !r.startsWith(key + '>'));
    p.pending = p.pending.filter(q => q.key !== key).concat({ key, cands: back });
    return p;
  }
  function forget(prefs, key) {
    const p = clone(prefs);
    p.orphans = p.orphans.filter(o => o.key !== key);
    return tidy(p);
  }

  // ---------- Vue commune au guide et au sélecteur ----------
  /** Décidé sur la source et le profil seulement. Classification inconnue = restreinte (comme F67). */
  const isRestricted = (e, profile) => profile.maxAge < 18 && (e.minAge == null || e.minAge > profile.maxAge);

  function tellApart(rows, field) {
    const groups = {};
    rows.forEach(r => (groups[norm(r.label)] = groups[norm(r.label)] || []).push(r));
    for (const g of Object.values(groups)) {
      if (g.length < 2) continue;
      const parts = [r => (r.label === r.source ? '' : r.source), r => r.count + ' chaînes', r => 'n° ' + r.id];
      for (let n = 1; n <= parts.length; n++) {
        const texts = g.map(r => parts.slice(0, n).map(f => f(r)).filter(Boolean).join(' · '));
        if (texts.every(Boolean) && new Set(texts).size === g.length || n === parts.length) { g.forEach((r, i) => { r[field] = texts[i]; }); break; }
      }
    }
  }

  function view(cat, prefs, profile) {
    const held = new Set();
    for (const q of prefs.pending) {
      const o = prefs.orphans.find(x => x.key === q.key);
      if (o && o.hidden) q.cands.forEach(c => held.add(c)); // masquée avant : reste cachée tant qu'on ne sait pas
    }
    const asked = new Set(prefs.pending.flatMap(q => q.cands));
    const rows = sequence(cat, prefs).map((id, index) => {
      const e = entry(cat, id), it = prefs.items[id] || {};
      const restricted = isRestricted(e, profile), hidden = !!it.hidden;
      return {
        id, index, source: e.name, alias: it.alias || '', label: it.alias || e.name, count: e.channels.length,
        theme: e.theme, channels: e.channels, minAge: e.minAge, restricted, hidden, held: held.has(id),
        asked: asked.has(id), fresh: prefs.fresh.includes(id), visible: !restricted && !hidden && !held.has(id),
        twin: '', tvSub: '',
      };
    });
    tellApart(rows, 'twin');
    const tv = rows.filter(r => r.visible);
    tellApart(tv, 'tvSub');
    return { rows, tv };
  }

  // ---------- Contrôles ----------
  function audit(cat, prefs) {
    const all = ids(cat), s = sequence(cat, prefs), set = new Set(s);
    const res = {
      source: all.length, placed: s.length,
      lost: all.filter(id => !set.has(id)),
      dup: s.filter((id, i) => s.indexOf(id) !== i),
      alien: s.concat(Object.keys(prefs.items)).filter(id => !entry(cat, id)),
    };
    res.ok = !res.lost.length && !res.dup.length && !res.alien.length;
    return res;
  }

  function longestIncreasing(a) {
    const tails = [];
    for (const x of a) { let i = 0, j = tails.length; while (i < j) { const k = (i + j) >> 1; if (tails[k] >= x) j = k; else i = k + 1; } tails[i] = x; }
    return tails.length;
  }
  /** Écart entre deux réglages sur le même catalogue ; `moved` = nombre minimal de déplacements. */
  function diff(cat, a, b, profile) {
    const va = view(cat, a, profile), vb = view(cat, b, profile);
    const pos = Object.fromEntries(va.rows.map(r => [r.id, r]));
    const renamed = vb.rows.filter(r => r.label !== pos[r.id].label).map(r => r.id);
    const shown = vb.rows.filter(r => r.visible !== pos[r.id].visible).map(r => r.id);
    const moved = vb.rows.length - longestIncreasing(vb.rows.map(r => pos[r.id].index));
    const core = p => JSON.stringify([p.order, Object.keys(p.items).sort().map(k => [k, p.items[k].alias, p.items[k].hidden]), p.orphans, p.pending, p.refused]);
    const same = core(a) === core(b);
    const total = renamed.length + shown.length + moved;
    return { renamed, shown, moved, same, total: same ? 0 : Math.max(1, total) };
  }

  // ---------- Session : deux profils, brouillon, version appliquée, historique ----------
  function createSession(data) {
    const s = { v: 1, rev: 0, active: data.profiles[0].id, profiles: {} };
    for (const pr of data.profiles) {
      const start = { ...emptyPrefs(), ...clone(data.start[pr.id] || {}) };
      s.profiles[pr.id] = { first: start, applied: clone(start), draft: clone(start), past: [], future: [] };
    }
    return s;
  }
  const catalogOf = (data, s) => data.catalogs[s.rev];
  const profileOf = (data, s) => data.profiles.find(p => p.id === s.active);
  const cur = s => s.profiles[s.active];
  const patch = (s, part) => ({ ...s, profiles: { ...s.profiles, [s.active]: { ...cur(s), ...part } } });

  function edit(s, next) {
    const c = cur(s);
    if (next === c.draft || JSON.stringify(next) === JSON.stringify(c.draft)) return s;
    return patch(s, { draft: next, past: c.past.concat(c.draft).slice(-HISTORY_MAX), future: [] });
  }
  function undo(s) {
    const c = cur(s);
    return c.past.length ? patch(s, { draft: c.past[c.past.length - 1], past: c.past.slice(0, -1), future: [c.draft].concat(c.future) }) : s;
  }
  function redo(s) {
    const c = cur(s);
    return c.future.length ? patch(s, { draft: c.future[0], past: c.past.concat(c.draft), future: c.future.slice(1) }) : s;
  }
  const apply = s => patch(s, { applied: clone(cur(s).draft) });
  const switchTo = (s, id) => (s.profiles[id] ? { ...s, active: id } : s);

  /** Le fournisseur change pour tout le monde : chaque version gardée est rapprochée, donc « Annuler » reste juste. */
  function refresh(data, s) {
    if (s.rev >= data.catalogs.length - 1) return s;
    const before = data.catalogs[s.rev], after = data.catalogs[s.rev + 1], profiles = {};
    const go = p => reconcile(p, before, after);
    for (const [id, c] of Object.entries(s.profiles))
      profiles[id] = { first: go(c.first), applied: go(c.applied), draft: go(c.draft), past: c.past.map(go), future: c.future.map(go) };
    return { ...s, rev: s.rev + 1, profiles };
  }

  /** Relit un état enregistré ; tout état douteux est ignoré plutôt que réparé en silence. */
  function restore(data, text) {
    try {
      const s = JSON.parse(text);
      if (s.v !== 1 || !data.catalogs[s.rev] || !data.profiles.some(p => p.id === s.active)) return null;
      for (const pr of data.profiles) {
        const c = s.profiles[pr.id];
        for (const p of [c.first, c.applied, c.draft, ...c.past, ...c.future]) {
          if (!audit(data.catalogs[s.rev], p).ok) return null;
          view(data.catalogs[s.rev], p, pr);
        }
      }
      return s;
    } catch (e) { return null; }
  }

  return {
    ALIAS_MAX, norm, cleanAlias, suggest, suggestAll, suggestFor, renameAll, clearAliases, deepFreeze, entry, overlap, matchCatalogs, emptyPrefs, sequence,
    rename, clearAlias, setHidden, sameLabel, move, providerOrder, resetPrefs, reconcile, evidence, accept, refuse, unlink,
    reopen, forget, isRestricted, view, audit, diff, createSession, catalogOf, profileOf, cur, edit, undo, redo, apply,
    switchTo, refresh, restore,
  };
});

/* CSTV Web · essai B07 — couche ajoutée à la copie de l'app.
   L'app lui demande l'ordre, les noms et les catégories masquées. Tant qu'un profil n'a rien réglé ici, elle rend
   exactement ce que l'app savait déjà. Ses réglages restent dans sa propre base, jamais envoyés au compte. */
(function (E) {
  'use strict';
  const KINDS = ['live', 'vod', 'series'], DB = 'cstv-b07-web';
  const UNIT = { live: 'chaîne', vod: 'film', series: 'série' };
  let api, rev, state = { v: 1, prefs: {}, report: {} }, snaps = {}, view = null, writing = Promise.resolve();
  const built = {}, seen = {};

  // ---------- Base propre à l'essai ----------
  function db(mode, fn) {
    return new Promise((ok, no) => {
      const q = indexedDB.open(DB, 1);
      q.onupgradeneeded = () => q.result.createObjectStore('b07');
      q.onerror = () => no(q.error);
      q.onsuccess = () => {
        const d = q.result, tx = d.transaction('b07', mode), r = fn(tx.objectStore('b07'));
        tx.oncomplete = () => { d.close(); ok(r && r.result); };
        tx.onabort = tx.onerror = () => { d.close(); no(tx.error); };
      };
    });
  }
  function save(kinds = []) {
    const text = JSON.stringify(state), packs = kinds.map(k => [k, snaps[k]]);
    writing = writing.then(() => db('readwrite', s => { s.put(text, 'state'); packs.forEach(([k, c]) => s.put(c, 'snap:' + k)); }))
      .catch(() => api.toast('Stockage plein : vos catégories ne sont pas enregistrées.'));
  }

  // ---------- Catalogue de l'app, vu par le moteur ----------
  function catalogue(kind) {
    const cats = api.cats()[kind] || [], items = api.items()[kind] || [], old = built[kind];
    if (old && old.cats === cats && old.items === items) return old.cat;
    const by = new Map();
    for (const c of cats) if (!by.has(c.id)) by.set(c.id, { id: c.id, name: c.n, channels: [] });
    for (const x of items) { const e = by.get(x.c); if (e) e.channels.push(x.id); }
    for (const e of by.values()) e.channels = [...new Set(e.channels)];
    const cat = E.deepFreeze({ rev: ((snaps[kind] || {}).rev || 0) + 1, entries: [...by.values()] });
    built[kind] = { cats, items, cat };
    return cat;
  }
  const same = (a, b) => JSON.stringify(a.entries) === JSON.stringify(b.entries);
  /** Catalogue sur lequel portent les réglages, après rapprochement si le fournisseur a changé quelque chose. */
  function settle(kind) {
    const now = catalogue(kind), old = snaps[kind];
    if (!old || !now.entries.length || seen[kind] === now) return old || now;
    seen[kind] = now;
    if (same(old, now)) return old;
    const m = E.matchCatalogs(old, now), go = p => E.reconcile(p, old, now);
    for (const mine of Object.values(state.prefs)) if (mine[kind]) mine[kind] = go(mine[kind]);
    state.report[kind] = { renamed: m.renamed, reordered: m.reordered, lost: m.lost.map(id => E.entry(old, id).name), open: true };
    snaps[kind] = now; save([kind]);
    return now;
  }
  const label = (kind, id, n) => { const p = prefs(kind); return (p && p.items[id] && p.items[id].alias) || n; };
  const prefs = kind => (state.prefs[api.pid()] || {})[kind];

  /** Point de départ : l'ordre et les catégories masquées que l'app connaît déjà pour ce profil. */
  function base(kind) {
    const cat = settle(kind), order = api.order(), hidden = new Set(api.hidden()), p = E.emptyPrefs();
    const at = cat.entries.map((e, i) => ({ id: e.id, i, o: order[kind + ':' + e.id] ?? i })).sort((a, b) => a.o - b.o || a.i - b.i);
    if (at.some((x, i) => x.i !== i)) p.order = at.map(x => x.id);
    cat.entries.forEach(e => { if (hidden.has(kind + ':' + e.id)) p.items[e.id] = { hidden: true }; });
    return p;
  }
  const current = kind => { settle(kind); return prefs(kind) || base(kind); };
  function put(kind, next) {
    const pid = api.pid(), first = !snaps[kind];
    if (first) { snaps[kind] = catalogue(kind); seen[kind] = snaps[kind]; }
    (state.prefs[pid] = state.prefs[pid] || {})[kind] = next;
    save(first ? [kind] : []); rev.value++;
  }
  function edit(kind, next, said) {
    const now = current(kind); if (next === now || JSON.stringify(next) === JSON.stringify(now)) return false;
    put(kind, next); draw(); if (said) api.toast(said);
    return true;
  }
  let lastTips = {};
  /** Ne dépend que du catalogue et des noms choisis : ranger ou masquer ne recalcule rien. */
  function suggestions(kind) {
    const cat = settle(kind), p = current(kind), key = JSON.stringify(Object.entries(p.items).map(([id, x]) => [id, x.alias]).filter(x => x[1]));
    if (lastTips.cat !== cat || lastTips.key !== key) lastTips = { cat, key, value: E.suggestAll(cat, p) };
    return lastTips.value;
  }
  const rowsOf = kind => E.view(settle(kind), current(kind), { maxAge: 99 }).rows;

  // ---------- Ce que l'app demande ----------
  function order(all) {
    rev.value; const mine = state.prefs[api.pid()]; if (!mine) return all;
    const o = { ...all };
    for (const k of KINDS) if (mine[k]) {
      for (const key of Object.keys(o)) if (key.startsWith(k + ':')) delete o[key];
      (mine[k].order || []).forEach((id, i) => { o[k + ':' + id] = i; });
    }
    return o;
  }
  function hidden(all) {
    rev.value; const mine = state.prefs[api.pid()]; if (!mine) return all;
    let list = all;
    for (const k of KINDS) if (mine[k] && snaps[k]) {
      list = list.filter(key => !key.startsWith(k + ':'))
        .concat(E.view(snaps[k], mine[k], { maxAge: 99 }).rows.filter(r => !r.visible).map(r => k + ':' + r.id));
    }
    return list;
  }
  const name = (kind, id, n) => { rev.value; return label(kind, id, n); };
  /** Le catalogue vient de changer dans l'app. */
  function sync() { KINDS.forEach(k => { if (snaps[k]) settle(k); }); rev.value++; draw(); }
  async function load() {
    try {
      const [text, ...cats] = await Promise.all([db('readonly', s => s.get('state')), ...KINDS.map(k => db('readonly', s => s.get('snap:' + k)))]);
      KINDS.forEach((k, i) => { if (cats[i]) snaps[k] = E.deepFreeze(cats[i]); });
      const s = text && JSON.parse(text);
      if (s && s.v === 1) {
        for (const mine of Object.values(s.prefs)) for (const k of KINDS) if (mine[k]) { // un réglage illisible est ignoré, jamais réparé
          try { if (!E.audit(snaps[k], mine[k]).ok) delete mine[k]; else E.view(snaps[k], mine[k], { maxAge: 99 }); } catch (e) { delete mine[k]; }
        }
        state = { v: 1, prefs: s.prefs, report: s.report || {} };
      }
      sync();
    } catch (e) { /* navigation privée : l'app reste comme avant */ }
  }
  function wipe() { state = { v: 1, prefs: {}, report: {} }; snaps = {}; rev.value++; writing = writing.then(() => db('readwrite', s => s.clear())).catch(() => {}); return writing; }

  // ---------- Écran « Gestion des catégories » ----------
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const many = (n, w) => `${n.toLocaleString('fr-FR')} ${w}${n > 1 ? 's' : ''}`;
  const I = (d, s = 22) => `<svg class="lucide" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    back: '<path d="m12 19-7-7 7-7M19 12H5"/>', grip: '<path d="M4 9h16M4 15h16"/>', dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7"/><circle cx="12" cy="12" r="3"/>', off: '<path d="M10.7 5.1A11 11 0 0 1 12 5c6.4 0 10 7 10 7a13 13 0 0 1-1.7 2.4M6.6 6.6A13.500 13.500 0 0 0 2 12s3.600 7 10 7a9.700 9.700 0 0 0 5.400-1.600M2 2l20 20"/>',
    top: '<path d="M5 3h14M18 13l-6-6-6 6M12 7v14"/>', up: '<path d="m18 15-6-6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', end: '<path d="M12 17V3M6 11l6 6 6-6M19 21H5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', wand: '<path d="m3 21 12-12M14 6l4 4M15 4V2M20 9h2M19 5l1.500-1.500M10 4H8M20 16v-2"/>',
  };
  const $ = s => view.el.querySelector(s);
  const paint = (el, html) => { if (el._html !== html) { el.innerHTML = html; el._html = html; } };

  function mount(el, kind) {
    if (!el) return;
    kind = KINDS.includes(kind) ? kind : 'live';
    if (view && view.el === el) { closeSheet(); view.kind = kind; view.find = ''; $('.b7-find').value = ''; return draw(); }
    view = { el, kind, find: '' };
    el.innerHTML = `<div class="bartitle"><button class="icon" data-do="back" aria-label="Retour">${I(IC.back, 24)}</button><h1>Gestion des catégories</h1><button class="icon" data-do="menu" data-f="menu" aria-label="Plus d’actions">${I(IC.dots, 24)}</button></div>
      <p class="b7-p">Glissez une poignée pour ranger, touchez un nom pour le changer. Toute l’app suit aussitôt, pour le profil actif.</p>
      <div class="b7-tabs"></div><div class="b7-tools"></div><div class="b7-news"></div>
      <input class="b7-find" type="search" placeholder="Trouver une catégorie" aria-label="Trouver une catégorie" autocomplete="off" enterkeyhint="search">
      <ol class="b7-rows"></ol><dialog class="b7-sheet" aria-labelledby="b7-t"></dialog><p class="b7-sr" role="status"></p>`;
    el.addEventListener('click', click); el.addEventListener('submit', submit); el.addEventListener('input', input); el.addEventListener('keydown', keys);
    $('.b7-rows').addEventListener('pointerdown', dragStart);
    $('.b7-rows').addEventListener('contextmenu', ev => { if (ev.target.closest('.b7-grip')) ev.preventDefault(); });
    $('dialog').addEventListener('cancel', ev => { ev.preventDefault(); closeSheet(); });
    $('dialog').addEventListener('click', ev => { if (ev.target === ev.currentTarget) closeSheet(); });
    draw();
  }
  function unmount() { if (drag) dragEnd(null, true); view = null; }

  function draw() {
    if (!view || drag) return;
    const k = view.kind, a = document.activeElement, f = a && view.el.contains(a) && a.dataset.f, all = rowsOf(k), tips = Object.keys(suggestions(k).names).length;
    paint($('.b7-tabs'), [['live', 'TV en direct'], ['vod', 'Films'], ['series', 'Séries']].map(([id, t]) => `<button class="opt" data-do="tab" data-id="${id}" data-f="tab-${id}" aria-pressed="${id === k}">${t}</button>`).join(''));
    paint($('.b7-tools'), tips ? `<button class="btn wide" data-do="tips" data-f="tips">${I(IC.wand, 20)}Simplifier les noms · ${tips}</button>` : '');
    news(k);
    $('.b7-find').hidden = all.length <= 20;
    const q = E.norm(view.find), rows = q ? all.filter(r => E.norm(r.label + ' ' + r.source).includes(q)) : all;
    paint($('.b7-rows'), rows.map(r => {
      const adult = api.adult(r.source), notes = [r.alias && esc(r.source), many(r.count, UNIT[k]), r.twin && !r.alias && / · n° /.test(r.twin) && esc('n° ' + r.id), r.held && 'cachée en attendant votre réponse', adult && 'contenu adulte désactivé'].filter(Boolean);
      return `<li class="b7-row${r.hidden || r.held ? ' off' : ''}" data-id="${esc(r.id)}"><button class="b7-grip" data-f="grip:${esc(r.id)}" aria-label="Déplacer ${esc(r.label)}, place ${r.index + 1} sur ${all.length}. Flèches haut et bas."${q ? ' disabled' : ''}>${I(IC.grip, 20)}<i>${r.index + 1}</i></button>
        <button class="b7-name" data-do="open" data-id="${esc(r.id)}" data-f="open:${esc(r.id)}"><b>${esc(r.label)}${r.fresh ? ' <em>Nouvelle</em>' : ''}</b><small>${notes.join(' · ')}</small></button>
        <button class="icon" role="switch" data-do="eye" data-id="${esc(r.id)}" data-f="eye:${esc(r.id)}" aria-checked="${!r.hidden}" aria-label="Afficher ${esc(r.label)}">${I(r.hidden ? IC.off : IC.eye)}</button></li>`;
    }).join('') || '<li class="b7-p">Aucune catégorie.</li>');
    if (f && document.activeElement !== a) focus(f);
  }
  function focus(f) { const e = view && f && view.el.querySelector(`[data-f="${CSS.escape(f)}"]`); if (e && !e.disabled) { e.focus({ preventScroll: true }); const r = e.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 110) e.scrollIntoView({ block: 'center' }); } }
  const say = t => { if (view) $('.b7-sr').textContent = t; };

  /** Ce que la dernière mise à jour du catalogue a changé pour ce profil. */
  function news(kind) {
    const p = prefs(kind), r = state.report[kind], cat = snaps[kind], box = $('.b7-news');
    if (!p || !cat || (!p.pending.length && !(r && r.open))) return paint(box, '');
    const nm = id => `« ${esc(label(kind, id, E.entry(cat, id).name))} »`, out = [];
    for (const q of p.pending) {
      const o = p.orphans.find(x => x.key === q.key);
      out.push(`<div class="b7-ask"><p><b>« ${esc(o.alias || o.name)} » a disparu${q.cands.length > 1 ? '. Laquelle la remplace ?' : '.'}</b>${o.alias ? `<small>Chez le fournisseur : ${esc(o.name)}</small>` : ''}</p>${q.cands.slice(0, 4).map(id => {
        const v = E.evidence(cat, o, id);
        return `<div class="b7-cand"><span><b>${nm(id)}</b><small>${v.sameName ? 'Même nom' : 'Nom différent'} · ${v.shared} sur ${many(v.before, UNIT[kind])} en commun</small></span><div><button class="btn main" data-do="yes" data-key="${esc(q.key)}" data-id="${esc(id)}">C’est elle</button><button class="btn" data-do="no" data-key="${esc(q.key)}" data-id="${esc(id)}">Non</button></div></div>`;
      }).join('')}</div>`);
    }
    const line = (t, d) => out.push(`<p><b>${t}</b><small>${d}</small></p>`), some = l => l.slice(0, 6).join(', ') + (l.length > 6 ? ` et ${l.length - 6} autres` : '');
    if (r && r.open) {
      if (p.order && r.reordered) line('Ordre changé chez le fournisseur', 'Le vôtre est gardé.');
      const kept = p.links.filter(l => l.how !== 'confirmee' && E.entry(cat, l.to));
      if (kept.length) out.push(`<p><b>Numéro changé, réglages gardés</b></p>` + kept.slice(0, 6).map(l => `<div class="b7-cand"><span><small>${nm(l.to)}</small></span><button class="btn" data-do="unlink" data-id="${esc(l.to)}">Ce n’est pas elle</button></div>`).join('') + (kept.length > 6 ? `<p><small>et ${kept.length - 6} autres</small></p>` : ''));
      const ren = r.renamed.filter(x => E.entry(cat, x.id));
      if (ren.length) line('Renommées par le fournisseur', some(ren.map(x => `${esc(x.from)} → ${esc(x.to)}`)) + (ren.some(x => p.items[x.id] && p.items[x.id].alias) ? '. Vos noms sont gardés.' : ''));
      const fresh = p.fresh.filter(id => E.entry(cat, id)); if (fresh.length) line('Nouvelles' + (p.order ? ', placées à la fin' : ''), some(fresh.map(nm)));
      const asked = p.pending.map(q => p.orphans.find(o => o.key === q.key).name), gone = r.lost.filter(n => !asked.includes(n));
      if (gone.length) line('Retirées', some(gone.map(esc)) + '. Vos réglages les attendent si elles reviennent.');
      if (!out.length) return paint(box, '');
    }
    paint(box, `<div class="sec"><div class="b7-head"><h3>${p.pending.length ? 'À confirmer après la mise à jour' : 'Votre catalogue a changé'}</h3>${p.pending.length ? '' : `<button class="icon" data-do="read" aria-label="Fermer ce résumé">${I(IC.x, 20)}</button>`}</div>${out.join('')}</div>`);
  }

  // ---------- Feuilles ----------
  function sheet(title, html, from) {
    const d = $('dialog'); view.from = from;
    d.innerHTML = `<div class="b7-in"><i class="b7-bar"></i><div class="b7-head"><h2 id="b7-t">${title}</h2><button class="icon" data-do="close" aria-label="Fermer">${I(IC.x)}</button></div>${html}</div>`;
    if (!d.open) d.showModal();
  }
  function closeSheet() { const d = view && $('dialog'); if (!d || !d.open) return; d.close(); focus(view.from); }
  function openRow(id) {
    const k = view.kind, r = rowsOf(k).find(x => x.id === id), n = settle(k).entries.length; if (!r) return;
    const tip = E.suggestFor(settle(k), current(k), id), b = (act, ic, t, dis) => `<button class="btn" data-do="${act}" data-id="${esc(id)}"${dis ? ' disabled' : ''}>${I(ic, 20)}${t}</button>`;
    sheet(esc(r.label), `<p class="b7-p">Chez le fournisseur : <b>${esc(r.source)}</b> · ${many(r.count, UNIT[k])}</p>
      <form data-id="${esc(id)}" novalidate><label class="field">Nom affiché<input name="alias" type="text" maxlength="80" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" spellcheck="false" value="${esc(r.label)}"></label><p class="b7-msg" role="status"></p>
        ${tip && tip !== r.label ? `<button type="button" class="chip" data-do="tip" data-v="${esc(tip)}">Suggestion : ${esc(tip)}</button>` : ''}
        <button class="btn main wide">Enregistrer le nom</button>${r.alias ? `<button type="button" class="btn wide" data-do="source" data-id="${esc(id)}">Reprendre le nom du fournisseur</button>` : ''}</form>
      <h3>Place ${r.index + 1} sur ${n}</h3><div class="b7-moves">${b('first', IC.top, 'En tête', !r.index)}${b('up', IC.up, 'Monter', !r.index)}${b('down', IC.down, 'Descendre', r.index === n - 1)}${b('last', IC.end, 'À la fin', r.index === n - 1)}</div>`, 'open:' + id);
    check();
  }
  function check() {
    const i = $('form input'); if (!i) return; const id = i.form.dataset.id, k = view.kind, cat = settle(k);
    const twins = E.cleanAlias(i.value) ? E.sameLabel(cat, current(k), id, i.value) : [];
    $('.b7-msg').textContent = !E.cleanAlias(i.value) ? 'Écrivez un nom.' : [...E.cleanAlias(i.value)].length >= E.ALIAS_MAX && i.value.trim().length > E.ALIAS_MAX ? `${E.ALIAS_MAX} caractères au maximum.` : twins.length ? 'Une autre catégorie porte déjà ce nom. C’est permis.' : '';
  }
  /** Toutes les suggestions d'un coup, avec l'avant et l'après sous les yeux. */
  function openTips() {
    const k = view.kind, cat = settle(k), t = suggestions(k), ids = rowsOf(k).map(r => r.id).filter(id => t.names[id]); if (!ids.length) return;
    view.tips = t.names;
    sheet('Simplifier les noms', `<p class="b7-p">Décochez ceux que vous préférez garder.${t.stay.length ? ` ${many(t.stay.length, 'nom')} sans suggestion, pour éviter un doublon.` : ''}</p>
      <div class="b7-tips">${ids.map(id => `<label><input type="checkbox" checked value="${esc(id)}"><span><b>${esc(t.names[id])}</b><small>${esc(E.entry(cat, id).name)}</small></span></label>`).join('')}</div>
      <div class="b7-ok"><button class="btn main wide" data-do="tipsok"></button></div>`, 'tips');
    countTips(); $('.b7-sheet').scrollTop = 0; $('[data-do=tipsok]').focus({ preventScroll: true });
  }
  const picked = () => [...view.el.querySelectorAll('.b7-tips input:checked')].map(i => i.value);
  function countTips() { const n = picked().length, b = $('[data-do=tipsok]'); b.disabled = !n; b.textContent = n ? `Valider ${n > 1 ? `les ${n} noms` : 'ce nom'}` : 'Aucun nom choisi'; }
  function applyTips() {
    const k = view.kind, r = E.renameAll(settle(k), current(k), Object.fromEntries(picked().map(id => [id, view.tips[id]])));
    edit(k, r.prefs, `${many(r.done, 'nom')} ${r.done > 1 ? 'simplifiés' : 'simplifié'}`); closeSheet();
  }
  function openMenu() {
    const k = view.kind, cat = settle(k), p = current(k), a = E.audit(cat, p), rows = rowsOf(k), d = E.diff(cat, E.emptyPrefs(), p, { maxAge: 99 }), mine = !!prefs(k);
    const it = (act, t, s, dis) => `<button class="set" data-do="${act}"${dis ? ' disabled' : ''}><span class="grow"><b>${t}</b><small>${s}</small></span></button>`;
    sheet('Mes réglages', `<p class="b7-p">${many(a.source, 'catégorie')} chez le fournisseur, ${a.placed} ici : ${a.ok ? 'aucune perdue, aucune en double.' : 'écart à vérifier.'}<br>${many(d.moved, 'déplacée')}, ${many(d.renamed.length, 'renommée')}, ${many(rows.filter(r => r.hidden).length, 'masquée')}.</p>
      ${it('names', 'Noms du fournisseur', 'Efface les noms choisis ici, garde l’ordre et les masquages', !rows.some(r => r.alias))}${it('provider', 'Ordre du fournisseur', 'Garde vos noms et vos catégories masquées', !p.order)}${it('reset', 'Oublier cet essai', 'Reprend l’ordre et les masquages de CSTV Web pour cet onglet', !mine)}
      <p class="b7-p">Version de test B07. Ces réglages restent dans ce navigateur : ni CSTV Web, ni votre compte, ni votre TV ne changent.</p>`, 'menu');
  }

  // ---------- Actions ----------
  const seq = k => E.sequence(settle(k), current(k));
  function moveTo(id, to, back) {
    const k = view.kind, n = seq(k).length; to = Math.max(0, Math.min(n - 1, to));
    if (edit(k, E.move(settle(k), current(k), id, to))) say(`Place ${to + 1} sur ${n}`);
    if (back) openRow(id);
  }
  const nameNow = (k, id) => label(k, id, (E.entry(settle(k), id) || {}).name);
  const DO = {
    back: () => api.back(), menu: openMenu, close: closeSheet, tab: b => api.go('categories', b.dataset.id),
    tips: openTips, tipsok: applyTips, names: () => { const k = view.kind; edit(k, E.clearAliases(current(k)), 'Noms du fournisseur repris'); closeSheet(); }, open: b => openRow(b.dataset.id),
    eye: b => { const k = view.kind, id = b.dataset.id, off = b.getAttribute('aria-checked') === 'true'; edit(k, E.setHidden(current(k), id, off), `${nameNow(k, id)} : ${off ? 'masquée' : 'affichée'}`); },
    tip: b => { $('form input').value = b.dataset.v; check(); $('form input').focus(); },
    source: b => { const k = view.kind; edit(k, E.clearAlias(current(k), b.dataset.id), 'Nom du fournisseur repris'); closeSheet(); },
    first: b => moveTo(b.dataset.id, 0, true), last: b => moveTo(b.dataset.id, Infinity, true),
    up: b => moveTo(b.dataset.id, seq(view.kind).indexOf(b.dataset.id) - 1, true), down: b => moveTo(b.dataset.id, seq(view.kind).indexOf(b.dataset.id) + 1, true),
    provider: () => { const k = view.kind; edit(k, E.providerOrder(current(k)), 'Ordre du fournisseur repris'); closeSheet(); },
    reset: () => { const k = view.kind, mine = state.prefs[api.pid()]; if (mine) delete mine[k]; save(); rev.value++; closeSheet(); draw(); api.toast('Catégories comme dans CSTV Web'); },
    read: () => { state.report[view.kind].open = false; save(); draw(); },
    yes: b => { const k = view.kind; edit(k, E.accept(current(k), b.dataset.key, b.dataset.id), 'Vos réglages sont repris'); },
    no: b => { const k = view.kind; edit(k, E.refuse(current(k), b.dataset.key, b.dataset.id), 'Réglage gardé de côté'); },
    unlink: b => { const k = view.kind; edit(k, E.unlink(settle(k), current(k), b.dataset.id), 'Réglages retirés de cette catégorie'); },
  };
  function click(ev) { const b = ev.target.closest('[data-do]'); if (b && !b.disabled && !drag) DO[b.dataset.do](b); }
  function submit(ev) {
    ev.preventDefault(); const k = view.kind, r = E.rename(settle(k), current(k), ev.target.dataset.id, ev.target.alias.value);
    if (!r.ok) { check(); return ev.target.alias.focus(); }
    edit(k, r.prefs, `Renommée en « ${r.alias} »`); closeSheet();
  }
  function input(ev) { if (ev.target.name === 'alias') check(); else if (ev.target.type === 'checkbox') countTips(); else if (ev.target.classList.contains('b7-find')) { view.find = ev.target.value; draw(); } }
  function keys(ev) {
    const g = ev.target.closest('.b7-grip'); if (!g || drag) return;
    const id = g.closest('li').dataset.id, i = seq(view.kind).indexOf(id), to = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: Infinity }[ev.key];
    if (to != null) { ev.preventDefault(); moveTo(id, to); focus('grip:' + id); }
  }

  // ---------- Glisser ----------
  let drag = null;
  function dragStart(ev) {
    const g = ev.target.closest('.b7-grip'); if (!g || g.disabled || ev.button || drag) return;
    const li = g.closest('li'); let on = false; const y0 = ev.clientY, pid = ev.pointerId;
    try { g.setPointerCapture(pid); } catch (e) { /* pointeur déjà relâché */ }
    const move = e => {
      if (e.pointerId !== pid) return;
      if (!on) { if (Math.abs(e.clientY - y0) < 5) return; on = true; lift(li, y0); }
      if (drag) { drag.y = e.clientY; place(); }
    };
    const stop = e => { if (e.pointerId !== pid) return; off(); if (on) dragEnd(e, e.type === 'pointercancel'); };
    const esc = e => { if (e.key === 'Escape' && on) { e.preventDefault(); off(); dragEnd(null, true); } };
    const off = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); removeEventListener('keydown', esc, true); };
    addEventListener('pointermove', move); addEventListener('pointerup', stop); addEventListener('pointercancel', stop); addEventListener('keydown', esc, true);
    view.off = off;
  }
  function lift(li, y0) {
    const rows = [...$('.b7-rows').children];
    drag = { k: view.kind, id: li.dataset.id, rows, from: rows.indexOf(li), y0, y: y0, s0: scrollY, tops: rows.map(r => r.offsetTop), hs: rows.map(r => r.offsetHeight) };
    drag.to = drag.from; drag.gap = rows.length > 1 ? drag.tops[1] - drag.tops[0] - drag.hs[0] : 0; drag.prefs = current(drag.k);
    $('.b7-rows').classList.add('moving'); li.classList.add('fly');
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* refusé */ }
    drag.raf = requestAnimationFrame(roll);
  }
  function place() {
    const d = drag, last = d.rows.length - 1;
    let dy = d.y - d.y0 + scrollY - d.s0; dy = Math.max(-d.tops[d.from] + d.tops[0] - 8, Math.min(d.tops[last] + d.hs[last] - d.tops[d.from] - d.hs[d.from] + 8, dy));
    const mid = d.tops[d.from] + d.hs[d.from] / 2 + dy, far = i => Math.abs(d.tops[i] + d.hs[i] / 2 - mid);
    let to = 0; for (let i = 1; i <= last; i++) if (far(i) < far(to)) to = i;
    const gap = d.hs[d.from] + d.gap;
    d.rows.forEach((r, i) => { const t = i === d.from ? `translateY(${dy}px)` : i > d.from && i <= to ? `translateY(${-gap}px)` : i < d.from && i >= to ? `translateY(${gap}px)` : ''; if (r._t !== t) { r._t = t; r.style.transform = t; } });
    if (to === d.to) return;
    d.to = to; d.prefs = E.move(settle(d.k), current(d.k), d.id, to);
    d.rows.forEach((r, i) => { const n = r.querySelector('.b7-grip i'); if (n) n.textContent = 1 + (i === d.from ? to : i > d.from && i <= to ? i - 1 : i < d.from && i >= to ? i + 1 : i); });
  }
  function roll() {
    if (!drag) return;
    const top = 90, bottom = innerHeight - (innerWidth < 900 ? 170 : 90), up = top - drag.y, down = drag.y - bottom;
    const v = up > 0 && drag.y < drag.y0 - 5 ? -Math.min(16, up / 5) : down > 0 && drag.y > drag.y0 + 5 ? Math.min(16, down / 5) : 0;
    if (v) { const was = scrollY; scrollBy({ top: v, behavior: 'instant' }); if (scrollY !== was) place(); }
    drag.raf = requestAnimationFrame(roll);
  }
  function dragEnd(ev, cancel) {
    const d = drag; if (!d) return; cancelAnimationFrame(d.raf); drag = null; if (view && view.off) view.off();
    if (!view) return;
    d.rows.forEach(r => { r._t = null; r.style.transform = ''; r.classList.remove('fly'); });
    const l = $('.b7-rows'); l.classList.remove('moving'); l._html = null;
    if (cancel || !edit(d.k, d.prefs)) draw(); else say(`Place ${d.to + 1}`);
  }

  window.B07 = { init: ref => { rev = ref(0); }, connect: a => { api = a; }, order, hidden, name, sync, load, wipe, mount, unmount };
})(window.B07Engine);
