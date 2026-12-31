/* CSTV · B03 — rappels depuis le guide, greffés dans une copie de CSTV Web.
   Tout vit sur l'appareil (base « cstv-b03-web ») : rien n'est envoyé au compte.
   Première partie : règles pures, testables sans navigateur. Heures en secondes Unix. */
globalThis.B03 = (() => {
  'use strict';
  const LEADS = [[0, 'À l’heure'], [300, '5 min avant'], [900, '15 min avant']];
  const SNOOZE = 300, MIN_LEFT = 300;            // un report doit laisser au moins 5 min d'émission
  const NEAR = 1800, BEFORE = 10800, AFTER = 21600;  // glissement suivi seul ; au-delà, rediffusion possible à confirmer
  const HOLD = 20, OLD = 7 * 86400, KEPT = 30;
  const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const live = r => r.st !== 'end';
  const alertAt = r => r.snooze ?? r.from - r.lead;
  const end = (r, why, now) => Object.assign(r, { st: 'end', why, at: now, snooze: null, ask: null, seen: why !== 'missed' && why !== 'unanswered' });
  const find = (list, ch, from) => list.find(r => live(r) && r.ch === ch && r.from === from);
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // Un seul rappel par diffusion : un second réglage remplace le premier.
  function put(list, p, lead, now) {
    if (p.from - lead <= now) return null;
    let r = find(list, p.ch, p.from);
    if (!r) list.push(r = { id: newId() });
    return Object.assign(r, { ch: p.ch, key: p.key, name: p.name, logo: p.logo ?? '', t: p.t, plot: p.plot ?? '', from: p.from, to: p.to, lead, st: 'armed', snooze: null, ask: null, note: null, why: null, keep: false, fresh: 0 });
  }
  const clash = (list, p) => list.filter(r => live(r) && r.st !== 'ask' && !(r.ch === p.ch && r.from === p.from) && r.from < p.to && r.to > p.from);
  const canSnooze = (r, now) => now + SNOOZE <= r.to - MIN_LEFT;

  // Fait vivre la liste à l'heure « now ». Deux appels de suite ne sonnent pas deux fois.
  function step(list, now, watching = () => false, visible = () => true) {
    const ev = [];
    for (const r of list) {
      if (!live(r)) continue;
      if (r.st === 'ask') {
        const c = r.ask.next;
        if (now >= (c ? c.to : r.to)) { end(r, 'cancelled', now); ev.push(['cancelled', r]); continue; }
        const due = [r.from - r.lead, ...(c && c.from > r.from ? [c.from - r.lead] : [])];
        if (r.ask.n < due.length && now >= due[r.ask.n]) { while (now >= due[r.ask.n]) r.ask.n++; r.ask.open = true; ev.push(['ask', r]); }
        continue;
      }
      if (now >= r.to) { const w = r.st === 'ring' ? 'unanswered' : visible(r) ? 'missed' : 'cancelled'; end(r, w, now); ev.push([w, r]); continue; }
      if (now < alertAt(r)) { if (r.st === 'ring') r.st = 'armed'; continue; }
      if (r.st === 'ring' || !visible(r)) continue;  // chaîne masquée ou absente du catalogue : on se tait
      if (watching(r)) { end(r, 'already', now); ev.push(['already', r]); } else { r.st = 'ring'; ev.push(['ring', r]); }
    }
    return ev;
  }

  // Confronte un rappel au guide à jour de sa chaîne. Un guide vide ou qui ne couvre pas l'heure ne prouve rien.
  function reconcile(list, r, guide, now) {
    if (!live(r) || r.keep || r.to <= now) return null;
    const t = norm(r.t), back = r.st === 'ask';
    const same = guide.find(q => norm(q.t) === t && Math.abs(q.from - r.from) < 60);
    if (same) {
      const moved = same.from !== r.from || same.to !== r.to;
      if (!back && !moved) return null;
      Object.assign(r, { from: same.from, to: same.to });
      if (back) Object.assign(r, { st: 'armed', ask: null });
      return back ? 'back' : 'quiet';
    }
    if (!guide.some(q => q.from <= r.from && q.to > r.from)) return null;
    const near = guide.filter(q => norm(q.t) === t && q.to > now && q.from - r.from >= -BEFORE && q.from - r.from <= AFTER && !list.some(x => x !== r && live(x) && x.ch === r.ch && x.from === q.from))
      .sort((a, b) => Math.abs(a.from - r.from) - Math.abs(b.from - r.from))[0];
    if (near && Math.abs(near.from - r.from) <= NEAR && (!r.plot || !near.plot || norm(r.plot) === norm(near.plot))) {
      const old = r.from;
      Object.assign(r, { from: near.from, to: near.to, note: { from: old }, fresh: 0, st: r.st === 'ring' ? 'ring' : 'armed', ask: null });
      if (r.snooze != null && r.from - r.lead > r.snooze) r.snooze = null;
      if (r.st === 'ring' && now < alertAt(r)) r.st = 'armed';
      return 'moved';
    }
    if (back && (r.ask.next?.from ?? 0) === (near?.from ?? 0)) return null;  // question déjà posée
    Object.assign(r, { st: 'ask', snooze: null, note: null, ask: { next: near ? { from: near.from, to: near.to, plot: near.plot ?? '' } : null, open: false, n: 0 } });
    return 'ask';
  }
  function accept(r) {
    const c = r.ask?.next;
    if (c) Object.assign(r, { from: c.from, to: c.to, plot: c.plot, st: 'armed', ask: null });
    else Object.assign(r, { st: 'armed', ask: null, keep: true });
  }
  const prune = (list, now) => {
    const old = new Set(list.filter(r => !live(r)).sort((a, b) => b.at - a.at).filter((r, i) => i >= KEPT || now - r.at > OLD));
    return list.filter(r => !old.has(r));
  };
  const core = { LEADS, SNOOZE, norm, live, alertAt, put, find, clash, canSnooze, step, reconcile, accept, end, prune };
  const api = { core, tune: null };
  if (typeof document === 'undefined') return api;

  // ---- base séparée ---------------------------------------------------------
  let base = null;
  const open = () => base ??= new Promise((ok, no) => {
    const q = indexedDB.open('cstv-b03-web', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('rappels');
    q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); base = null; }; ok(q.result); };
    q.onerror = q.onblocked = () => { base = null; no(q.error); };
  });
  const ask = async (mode, f) => { const s = (await open()).transaction('rappels', mode).objectStore('rappels'); return new Promise((ok, no) => { const q = f(s); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); };
  const other = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('cstv-b03-web');

  let v, h, list, now, sheet, host, replays, left = {}, owner = null, ready = false, timer = 0, shownAt = 0, lastKey = 0, lastTap = 0, before = null, synced = 0;
  const sec = () => Date.now() / 1e3;
  const cap = s => s && s[0].toUpperCase() + s.slice(1);
  const when = t => cap(v.day(t, true)) + ' ' + v.hour(t);
  const low = t => when(t).replace(/^\S/, c => c.toLowerCase());   // au milieu d'une phrase
  const who = () => v.account.value ? v.account.value.account + '/' + v.account.value.id : '';
  const mine = () => list.value;
  const byAlert = (a, b) => alertAt(a) - alertAt(b);
  const rowOf = r => {
    const g = v.channels.value.get(r.ch) ?? v.group(r.key);
    return g && g.k === 'live' ? { g, item: g.all.find(x => x.id === r.ch) ?? g.main } : null;
  };
  const watching = r => { const p = v.player.value; return !!p && p.tracks[p.at]?.k === 'live' && !p.shift && (p.item.id === r.ch || p.g.key === r.key); };
  const rel = r => { const d = Math.round((r.from - now.value) / 60); return d > 59 ? 'Commence ' + low(r.from) : d > 0 ? `Commence dans ${d} min` : d > -1 ? 'Commence maintenant' : `Commencé il y a ${-d} min`; };

  function commit(keep = true) {
    list.value = [...list.value];
    arm();
    if (keep) save();
  }
  let writing = Promise.resolve();
  function save() {
    const k = owner, l = JSON.parse(JSON.stringify(prune(list.value, sec())));
    writing = writing.then(() => ask('readwrite', s => s.put(l, k))).then(() => other?.postMessage(k), () => v.toast('Stockage plein : ce rappel ne sera pas gardé après fermeture.'));
  }
  async function load() {
    const k = who();
    let l = [];
    try { l = await ask('readonly', s => s.get(k)) ?? []; } catch {}
    if (k !== who()) return;
    if (k !== owner) left = {};
    owner = k; list.value = l; ready = true; synced = 0; arm(); tick();
  }
  function arm() {
    const need = mine().some(live);
    if (need && !timer) timer = setInterval(tick, 1000);
    if (!need && timer) { clearInterval(timer); timer = 0; }
  }

  // ---- horloge --------------------------------------------------------------
  const ringing = () => mine().filter(r => r.st === 'ring' || (r.st === 'ask' && r.ask.open));
  function tick() {
    now.value = sec();
    if (!ready || v.choosing.value || ['lend', 'got', 'profiles'].includes(v.route.value[0])) return;
    const ev = step(mine(), now.value, watching, r => !!rowOf(r)), of = k => ev.filter(e => e[0] === k).map(e => e[1]);
    let dirty = ev.some(e => e[0] !== 'ring');
    if (ev.some(e => e[0] === 'ring' || e[0] === 'ask')) shownAt = Date.now();
    for (const r of ringing()) {
      left[r.id] ??= HOLD;
      if (document.hidden) continue;
      if (left[r.id]-- > 0) continue;
      delete left[r.id]; dirty = true;
      if (r.st === 'ask') r.ask.open = false; else end(r, 'unanswered', now.value);
    }
    const miss = of('missed'), on = of('already');
    if (miss.length) v.toast(miss.length > 1 ? `${miss.length} rappels manqués. Retrouvez-les dans Mon espace.` : `Rappel manqué : « ${miss[0].t} ». Retrouvez-le dans Mon espace.`);
    else if (on.length) v.toast(`« ${on[0].t} » : vous êtes déjà sur la bonne chaîne.`);
    if (ev.length || dirty) commit(dirty);
    if (now.value - synced > 600) sync();
    for (const r of mine()) if (r.st === 'armed' && !r.keep && !r.fresh && alertAt(r) - now.value < 120) { r.fresh = 1; sync(r.ch); }
  }
  // Relit le guide des chaînes attendues. L'app garde chaque guide une heure ; juste avant l'alerte, on le redemande.
  async function sync(only) {
    if (!only) synced = now.value;
    const k = owner, chans = new Set(mine().filter(r => live(r) && !r.keep && (!only || r.ch === only)).map(r => r.ch));
    for (const ch of chans) {
      if (only && (v.guides.get(ch)?.at ?? 0) < Date.now() + 3e6) v.guides.delete(ch);
      let g = [];
      try { g = await v.guide(ch); } catch {}
      if (k !== owner) return;
      const got = mine().filter(r => r.ch === ch).map(r => [reconcile(mine(), r, g, sec()), r]).filter(x => x[0]);
      if (!got.length) continue;
      commit();
      const m = got.find(x => x[0] === 'moved'), a = got.find(x => x[0] === 'ask');
      if (a) v.toast(`Le guide a changé pour « ${a[1].t} ». À vérifier dans Mon espace.`);
      else if (m) v.toast(`« ${m[1].t} » est décalé : ${low(m[1].from)}. Rappel ajusté.`);
    }
  }

  // ---- actions --------------------------------------------------------------
  const pick = (row, p) => ({ ch: row.item.id, key: row.g.key, name: row.g.main.t, logo: row.item.img || row.g.main.img || '', t: p.t, plot: p.plot, from: p.from, to: p.to });
  const ofRow = (row, p) => p && row && find(mine(), row.item.id, p.from);
  function choose(p, lead) {
    const r = put(mine(), p, lead, sec());
    sheet.value = null;
    if (!r) return v.toast('Trop tard pour ce délai.');
    commit(); v.toast(`Rappel réglé : ${low(alertAt(r))}, tant que CSTV est ouvert.`);
  }
  const drop = r => { list.value = list.value.filter(x => x !== r); delete left[r.id]; commit(); };
  function remove(r) { sheet.value = null; drop(r); v.toast('Rappel retiré.'); }
  function watch(r) {
    const row = rowOf(r), p = v.player.value;
    if (!row) return v.toast('Cette chaîne n’est plus dans votre catalogue.');
    if (live(r)) { end(r, 'watched', sec()); delete left[r.id]; } else r.seen = true;
    commit(); before = null;
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    if (p && api.tune) {
      const film = p.tracks[p.at]?.k !== 'live';
      api.tune(row, 'all');
      if (film) v.toast('Votre lecture est gardée dans « Continuer à regarder ».');
    } else v.play(row.g, row.item, [], { cat: 'all' });
  }
  const later = r => { Object.assign(r, { st: 'armed', snooze: sec() + SNOOZE }); delete left[r.id]; commit(); };
  const ignore = r => { end(r, 'ignored', sec()); delete left[r.id]; commit(); };
  const yes = r => { accept(r); delete left[r.id]; commit(); v.toast(r.keep ? 'Rappel gardé à l’heure prévue.' : `Rappel réglé : ${low(alertAt(r))}.`); tick(); };

  // Appui long sur un programme à venir : le choix du rappel, directement. Sinon l'app garde la main.
  // Le relâchement du doigt ne doit pas valider le bouton apparu dessous : les clics attendent un nouvel appui.
  const swallow = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  const rearm = () => { removeEventListener('click', swallow, true); removeEventListener('pointerdown', rearm, true); removeEventListener('keydown', rearm, true); };
  api.hold = (row, p) => { addEventListener('click', swallow, true); addEventListener('pointerdown', rearm, true); addEventListener('keydown', rearm, true); if (!ready || !(p.from > sec())) return false; sheet.value = pick(row, p); return true; };

  // ---- composants, avec les fonctions de rendu et la feuille de l'app -----------
  function define() {
    const Bell = v.icon('bell', [['path', { d: 'M10.268 21a2 2 0 0 0 3.464 0', key: 'b1' }], ['path', { d: 'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326', key: 'b2' }]]);
    const btn = (label, f, c = '') => h('button', { class: 'btn ' + c, onClick: f }, label);

    // Bouton posé près d'un programme à venir dans le guide.
    api.Add = { props: ['row', 'prog', 'full', 'cls'], setup: p => () => {
      if (!p.row || !p.prog || p.prog.from <= sec()) return null;
      const r = ofRow(p.row, p.prog), text = r ? 'Rappel ' + (r.st === 'ask' ? 'à confirmer' : v.hour(alertAt(r))) + ' · Modifier' : 'Me le rappeler';
      return h('button', { class: ['btn b03-add', p.cls, { on: r }], 'aria-label': `${text} : ${p.prog.t}`, onClick: () => { sheet.value = pick(p.row, p.prog); } },
        [h(Bell, { size: 18, fill: r ? 'currentColor' : 'none' }), p.full ? h('span', { class: 'grow' }, [h('b', { class: 'one' }, text), h('small', { class: 'one' }, `${p.prog.t} · ${when(p.prog.from)}`)]) : text]);
    } };

    // Ligne de « Mon espace ».
    api.Entry = { setup: () => () => {
      const l = mine().filter(live).sort(byAlert), a = l.filter(r => r.st === 'ask').length, m = mine().filter(r => !live(r) && !r.seen).length, next = l.find(r => r.st === 'armed');
      return h('a', { class: 'set', href: v.href('rappels') }, [h(Bell), h('span', { class: 'grow' }, [h('b', 'Mes rappels'), h('small', next ? `Prochain : ${next.t}, ${low(next.from)}` : 'Depuis le guide, touchez un programme à venir.')]),
        a || m || l.length ? h('em', a ? `${a} à vérifier` : m ? `${m} manqué${m > 1 ? 's' : ''}` : String(l.length)) : null, h(v.chevron, { size: 24 })]);
    } };

    const WHY = { missed: 'Manqué', unanswered: 'Sans réponse', ignored: 'Ignoré', watched: 'Regardé', already: 'Déjà sur la chaîne', cancelled: 'Annulé par le guide' };
    api.List = { setup() {
      v.mounted(() => {
        scrollTo(0, 0);
        for (const r of mine()) if (!live(r) && ['missed', 'unanswered'].includes(r.why) && r.to < sec()) {
          const row = rowOf(r); if (!row?.item.arch) continue;
          v.guide(r.ch).then(g => { const q = g.find(q => norm(q.t) === norm(r.t) && Math.abs(q.from - r.from) < 60); if (q && v.replay(row.item, q) != null) replays.value = { ...replays.value, [r.id]: q }; }, () => {});
        }
      });
      v.unmount(() => { if (mine().some(r => !live(r) && !r.seen)) { mine().forEach(r => { if (!live(r)) r.seen = true; }); commit(); } });
      const card = r => {
        const row = rowOf(r), soon = r.from - now.value < 900 && r.to > now.value, q = replays.value[r.id];
        const state = r.st === 'ask' ? (r.ask.next ? `Le guide l’annonce maintenant ${low(r.ask.next.from)}.` : 'Ce programme n’est plus dans le guide à cette heure.')
          : !live(r) ? WHY[r.why] + (q ? ' · replay disponible' : '') : !row ? 'Chaîne masquée ou absente du catalogue'
          : r.st === 'ring' ? 'C’est maintenant' : `Rappel ${low(alertAt(r))}` + (r.note ? ` · horaire décalé (avant : ${v.hour(r.note.from)})` : '');
        return h('div', { class: ['card b03-item', { old: !live(r) }], key: r.id }, [
          h('div', { class: 'row' }, [h(v.Poster, { class: 'b03-logo', src: r.logo, title: r.name, logo: '', width: 185 }), h('div', { class: 'grow' }, [h('b', { class: 'clip' }, r.t), h('p', { class: 'dim' }, `${r.name} · ${when(r.from)} – ${v.hour(r.to)}`), h('p', { class: r.st === 'ask' ? 'b03-warn' : 'dim' }, state)])]),
          h('div', { class: 'b03-acts' }, r.st === 'ask' ? [btn(r.ask.next ? 'Suivre ce nouvel horaire' : 'Garder à l’heure prévue', () => yes(r)), btn('Retirer', () => remove(r), 'ghost')]
            : live(r) ? [soon && row ? btn('Regarder', () => watch(r)) : null, r.from > now.value ? btn('Modifier', () => { sheet.value = r; }) : null, btn('Retirer', () => remove(r), 'ghost')]
            : [soon && row ? btn('Regarder', () => watch(r)) : q ? btn('Regarder le replay', () => v.again(row.g, row.item, v.replay(row.item, q), q, 'all')) : null, btn('Effacer', () => drop(r), 'ghost')]),
        ]);
      };
      const part = (title, l) => l.length ? h('section', { class: 'b03-part' }, [h('h2', title), ...l.map(card)]) : null;
      return () => {
        const l = [...mine()], on = l.filter(live).sort(byAlert);
        return h('main', { class: 'page sheet' }, [
          h('div', { class: 'bartitle' }, [h('button', { class: 'icon', 'aria-label': 'Retour', onClick: () => v.back() }, [h(v.arrow)]), h('h1', 'Mes rappels')]),
          h('p', { class: 'dim small b03-tip' }, 'Les rappels s’affichent dans CSTV Web, tant que la page reste ouverte. Ils restent sur cet appareil, pour ce profil.'),
          l.length ? null : h('div', { class: 'empty' }, [h(Bell, { size: 40 }), h('p', { class: 'dim' }, 'Aucun rappel. Dans le guide, touchez un programme à venir, puis « Me le rappeler ».'), h('a', { class: 'btn main', href: v.href('live', 'guide') }, 'Ouvrir le guide')]),
          part('À vérifier', on.filter(r => r.st === 'ask')), part('À venir', on.filter(r => r.st !== 'ask')), part('Passés', l.filter(r => !live(r)).sort((a, b) => b.at - a.at)),
        ]);
      };
    } };

    const Choice = { setup: () => () => {
      const p = sheet.value, r = find(mine(), p.ch, p.from), c = clash(mine(), p)[0], t = sec();
      return h(v.Sheet, { title: 'Me le rappeler', help: `${p.t} · ${p.name} · ${when(p.from)} – ${v.hour(p.to)}`, onClose: () => { sheet.value = null; } }, { default: () => [
        p.plot ? h('p', { class: 'small b03-plot' }, p.plot) : null,
        h('div', { class: 'radios', role: 'radiogroup', 'aria-label': 'Quand' }, LEADS.map(([lead, label]) => h('button', { type: 'button', class: 'radio', role: 'radio', 'aria-checked': !!r && r.lead === lead && r.snooze == null, disabled: p.from - lead <= t, onClick: () => choose(p, lead) },
          [h('i'), h('span', { class: 'grow' }, [h('b', label), h('small', p.from - lead <= t ? 'Trop tard' : when(p.from - lead))])]))),
        c ? h('p', { class: 'b03-warn small' }, `En même temps que « ${c.t} » (${c.name}, ${v.hour(c.from)}). Vous choisirez au moment venu.`) : null,
        h('p', { class: 'dim small' }, 'Le rappel s’affiche dans CSTV Web, sans jamais couper votre lecture.'),
        r ? btn('Retirer le rappel', () => remove(r), 'ghost red') : null,
      ] });
    } };

    const Banner = { setup() {
      const box = v.ref(), look = () => { const d = [...document.querySelectorAll('dialog[open]')].pop(), to = d ?? document.fullscreenElement ?? document.body; if (host.value !== to) host.value = to; };
      const seen = new MutationObserver(look);
      look(); shownAt = Date.now();
      v.mounted(() => {
        seen.observe(document.body, { childList: true }); document.addEventListener('fullscreenchange', look);
        if (lastKey > lastTap && Date.now() - lastKey < 36e5) { before = document.activeElement; box.value?.querySelector('[data-safe]')?.focus(); }
      });
      v.unmount(() => { seen.disconnect(); document.removeEventListener('fullscreenchange', look); if (before?.isConnected && !document.querySelector('dialog[open]')) before.focus?.(); before = null; });
      const early = () => Date.now() - shownAt < 600;  // un appui déjà parti ne doit rien choisir
      const guard = f => () => { if (!early()) f(); };
      const row = r => {
        const c = r.st === 'ask', late = c || !canSnooze(r, now.value);
        const kids = c ? [btn(r.ask.next ? `Me rappeler ${v.hour(r.ask.next.from)}` : 'Garder', guard(() => yes(r)), 'main'), h('button', { class: 'btn', 'data-safe': '', onClick: guard(() => drop(r)) }, 'Retirer')]
          : [btn('Regarder', guard(() => watch(r)), 'main'), late ? null : h('button', { class: 'btn', 'data-safe': '', onClick: guard(() => later(r)) }, 'Dans 5 min'), h('button', { class: 'btn', 'data-safe': late ? '' : null, onClick: guard(() => ignore(r)) }, 'Ignorer')];
        return h('div', { class: 'b03-row', key: r.id }, [h('b', { class: 'clip' }, r.t), h('p', { class: 'one' }, `${r.name} · ${c ? (r.ask.next ? 'horaire changé dans le guide' : 'n’est plus annoncé à ' + v.hour(r.from)) : rel(r)}`), h('div', { class: 'b03-acts' }, kids), h('i', { class: 'b03-left', style: { width: Math.max(0, left[r.id] ?? HOLD) / HOLD * 100 + '%' } })]);
      };
      const keys = e => {
        const all = [...box.value.querySelectorAll('button')], i = all.indexOf(document.activeElement), d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
        for (const r of ringing()) left[r.id] = HOLD;
        e.stopPropagation();
        if (d) { e.preventDefault(); all[(i + d + all.length) % all.length].focus(); }
        else if (e.key === 'Escape') { e.preventDefault(); const b = before; before = null; (b?.isConnected && b !== document.body ? b : document.activeElement)[b?.isConnected && b !== document.body ? 'focus' : 'blur'](); }
        else if (early() && /^(Enter| )$/.test(e.key)) e.preventDefault();
      };
      const stop = e => e.stopPropagation();
      return () => {
        const l = ringing(); now.value;   // redessiné chaque seconde : le délai restant
        return h(v.Teleport, { to: host.value }, [h('div', { ref: box, class: ['b03-ban', { play: !!v.player.value }], role: 'region', 'aria-label': 'Rappel', onKeydown: keys, onPointerup: stop, onPointermove: stop, onClick: stop },
          [h('p', { class: 'b03-head', role: 'status' }, [h(Bell, { size: 16, fill: 'currentColor' }), l.length > 1 ? `${l.length} rappels` : 'Rappel']), ...l.map(row)])]);
      };
    } };
    api.Layer = { setup: () => () => [sheet.value ? h(Choice, { key: 'c' }) : null, ringing().length ? h(Banner, { key: 'b' }) : null] };
  }

  // ---- points d'entrée appelés par l'app --------------------------------------
  api.has = (row, p) => !!ofRow(row, p);
  api.say = (row, p) => ofRow(row, p) ? ', rappel réglé' : '';
  api.start = async (deps) => {
    v = deps; h = v.h; list = v.shallow([]); now = v.ref(sec()); sheet = v.shallow(null); host = v.shallow(document.body); replays = v.shallow({});
    define();
    addEventListener('keydown', () => { lastKey = Date.now(); }, true); addEventListener('pointerdown', () => { lastTap = Date.now(); }, true);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && timer) tick(); });
    v.watch(who, () => { ready = false; list.value = []; sheet.value = null; arm(); load(); });
    if (other) other.onmessage = async e => { if (e.data === owner || e.data === '*') { const l = await ask('readonly', s => s.get(owner)).catch(() => null) ?? []; list.value = l; arm(); } };
    await Promise.race([load(), new Promise(ok => setTimeout(ok, 1500))]);
  };
  // Déconnexion : on oublie les profils du compte. Nouveau fournisseur : on oublie tout.
  api.wipe = async (keepLocal) => {
    try { await writing; if (keepLocal) for (const k of await ask('readonly', s => s.getAllKeys())) { if (k !== '') await ask('readwrite', s => s.delete(k)); } else await ask('readwrite', s => s.clear()); other?.postMessage('*'); } catch {}
    if (list && !(keepLocal && owner === '')) { left = {}; list.value = []; arm(); }
  };
  return api;
})();
