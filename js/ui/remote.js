/* ========================================
   UI / REMOTE
   "¿Qué ponemos?": the remote control of every television, and the programme
   of the two cinemas. It opens with a click on a screen, with the button
   "Tele" or "Cine" in the row at the bottom, or with T, and stands on the side
   where it does not hide the screen.

     Remote.show(T)    T: a thing with `screen` (js/engine/shows.js)
     Remote.close()    Remote.open: true while it is there

   Keys while it is open: up and down change the channel (in a cinema: the film),
   left and right walk along the pictures, Enter puts one on, + and - are the
   volume, space is pause, O is on and off, S surprises, Escape puts it away.
   The little pictures are alive, two of them are painted per frame. No timers:
   everything here goes with the clock of the stage.
   ======================================== */

const Remote = (function () {
  const P = { open: false }, X = WOL.Shows, HERS = { by: 'her' };
  let el = null, seen = -1, T = null, room = '', tab = '', tiles = [], turn = 0, last = '', said = 0;
  const make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; if (parent) parent.append(n); return n; };
  const stage = () => Weather.scene && Weather.scene.S || null, here = () => { const S = stage(); return S && S.cabin && S.things ? S : null; };
  const CINE = () => /cinema|sheet/.test(T.it.screen.kind), clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const ICON = {
    power: '<path d="M12 4v8M7.4 7a7 7 0 1 0 9.2 0"/>', up: '<path d="M6.5 14.5 12 9l5.5 5.5"/>', down: '<path d="M6.5 9.5 12 15l5.5-5.5"/>', play: '<path d="M8.5 5.8v12.4l9.6-6.2Z"/>', pause: '<path d="M8.6 6v12M15.4 6v12"/>', again: '<path d="M6 5.5v4.6h4.6M6.4 10a6.6 6.6 0 1 1-.7 4.4"/>',
    luck: '<path d="M4.8 9.6h14.4v9.6H4.8ZM3.6 6.6h16.8v3H3.6ZM12 6.6v12.6M12 6.4C10.6 3 6.6 3.4 7.4 5.6c.3.8 2 1 4.6.8 2.6.2 4.3 0 4.6-.8.8-2.2-3.2-2.6-4.6.8"/>', shut: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', low: '<path d="M4.6 10v4h3.2l5 3.6V6.4L7.8 10ZM16 10.4a2.6 2.6 0 0 1 0 3.2"/>', tele: '<path d="M4.4 8h15.2v10.4H4.4ZM8.6 3.8 12 8l3.4-4.2M16.4 11v.2M16.4 14v.2M7.4 11h5.8v4.4H7.4Z"/>', cine: '<path d="M4.4 5h15.2v9.6H4.4ZM12 14.6v3M8 20l4-2.4L16 20M10.4 7.6v4.4l3.6-2.2Z"/>'
  };
  const icon = (b, name) => { if (b.dataset.icon === name) return; b.dataset.icon = name; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[name] + '</svg>'; };
  const press = (parent, cls, name, label, fn) => { const b = make('button', cls, parent); b.type = 'button'; icon(b, name); b.setAttribute('aria-label', label); b.title = label; b.addEventListener('click', fn); return b; };
  const words = (n, text) => { if (n.textContent !== text) n.textContent = text; };

  function build() {
    el = {}; const p = el.panel = make('section', 'remote', document.body); p.dataset.ui = ''; p.inert = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', '¿Qué ponemos?');
    const top = make('div', 'remote-top', p); make('h2', '', top, '¿Qué ponemos?'); press(top, 'round', 'shut', 'Guardar el control', () => P.close());
    const now = make('div', 'remote-now', p); el.now = make('p', 'remote-name', now); el.about = make('p', 'remote-about', now); now.setAttribute('aria-live', 'polite');
    el.way = make('div', 'remote-way', p); el.got = make('i', '', el.way); el.time = make('span', '', el.way);
    const pad = make('div', 'remote-pad', p);
    el.power = press(pad, 'key power', 'power', 'Encender', power); const ch = make('div', 'rocker', pad); el.up = press(ch, 'key', 'up', 'Siguiente', () => step(1)); el.kind = make('span', '', ch, 'Canal'); el.down = press(ch, 'key', 'down', 'Anterior', () => step(-1));
    el.play = press(pad, 'key', 'pause', 'Pausa', pause); el.again = press(pad, 'key', 'again', 'Desde el principio', () => { if (on()) X.again(stage(), T, HERS); else power(); }); el.luck = press(pad, 'key luck', 'luck', 'Sorpresa', luck); make('span', '', el.luck, 'Sorpresa');
    const vol = make('label', 'remote-vol', p); vol.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON.low + '</svg>'; el.vol = make('input', 'sound-level', vol); Object.assign(el.vol, { type: 'range', min: 0, max: 100, step: 5 }); el.vol.setAttribute('aria-label', 'Volumen de la pantalla'); el.vol.addEventListener('input', () => { X.volume(T, el.vol.value / 100); sync(); }); el.note = make('span', 'remote-note', vol);
    el.on = make('button', 'pill main remote-on', p); el.on.type = 'button'; el.on.addEventListener('click', () => { X.resume(stage(), T, null, HERS); el.power.focus({ preventScroll: true }); });
    const tabs = make('div', 'remote-tabs', p); tabs.setAttribute('role', 'tablist'); el.tabs = {}; for (const [id, name] of [['channel', 'Canales'], ['film', 'Películas']]) { const b = el.tabs[id] = make('button', 'chip', tabs, name); b.type = 'button'; b.setAttribute('role', 'tab'); b.addEventListener('click', () => show(id)); }
    el.wall = make('div', 'remote-wall', p); el.wall.setAttribute('role', 'listbox'); el.wall.setAttribute('aria-label', 'Programas');
    Shell.pane({ el: p, name: 'remote', radius: 26, alpha: () => Shell.value('remote') }, [-0.08, -0.1, -0.05], 0.24);
  }

  /* ---------- What the keys do ---------- */

  const on = () => X.lit(stage(), T);
  function power() { X.power(stage(), T, !on(), HERS); sync(); }
  function step(d) { const S = stage(), q = X.at(T); if (CINE() || X.get(q.p).kind === 'film') { const l = X.list('film'), i = l.findIndex(s => s.id === q.p); X.put(S, T, l[(i + d + l.length) % l.length].id, HERS); } else X.step(S, T, d, HERS); sync(); reveal(); }
  function pause() { const q = X.at(T); if (!on()) { power(); return; } X.play(stage(), T, q.done || !q.play, HERS); sync(); }
  function luck() { X.surprise(stage(), T, HERS); const k = X.get(X.at(T).p).kind; if (k !== tab) show(k); sync(); reveal(); stage().sound('twinkle', { x: 0.5 }); }
  function louder(d) { X.volume(T, X.at(T).vol + d); sync(); }
  const choose = id => { const q = X.at(T); if (q.p === id && on() && !q.done) { if (!q.play) X.play(stage(), T, true, HERS); } else X.put(stage(), T, id, HERS); sync(); };

  /* ---------- The wall of little pictures ---------- */

  function show(kind) {
    tab = kind; for (const k in el.tabs) el.tabs[k].setAttribute('aria-selected', k === kind); el.wall.textContent = ''; el.wall.className = 'remote-wall ' + kind; el.wall.scrollTop = 0; tiles = []; turn = 0; words(el.tabs.film, CINE() ? 'Cartelera' : 'Películas');
    X.list(kind).forEach((s, i) => {
      const b = make('button', 'tile', el.wall); b.type = 'button'; b.setAttribute('role', 'option'); b.title = s.about; const cv = make('canvas', '', b); cv.setAttribute('aria-hidden', 'true'); const name = make('span', 'tile-name', b, kind === 'channel' ? s.name.replace(/^Canal (del )?/, '') : s.name), mark = make('i', 'tile-mark', b);
      const film = kind === 'film', m = new WOL.Mini(cv, film ? { cols: 18, rows: Math.round(18 * 82 / 58 / (Weather.renderer.atlas.ch / Weather.renderer.atlas.cw)) } : { cols: 29, rows: 9 }); cv.style.width = '100%'; cv.style.height = 'auto'; b.setAttribute('aria-label', s.name + '. ' + s.about); b.addEventListener('click', () => choose(s.id)); tiles.push({ s, b, m, mark, name, i, film, t: i * 7.3 + 5, next: 0 });
    }); sync();
  }
  function paint(o) {
    const m = o.m, A = m.S.aspect, W = m.cols, H = m.rows * A, p = o.painter || (o.painter = m.S.painter(m.cols, m.rows)), list = [];
    const fb = p.paint(c => { c.lineCap = c.lineJoin = 'round'; if (o.film) X.poster(c, W, H, o.s.id); else { const k = W / 120; c.scale(k, k); X.picture(c, { x: 0, y: 0, w: 120, h: H / k, kind: 'old' }, o.s.id, o.t, []); } }, { fill: 0.9, ink: 1.2 }); m.clear(); m.fb.blit(fb, 0, 0); if (list.length) X.write(m.fb, list); m.show();
  }
  const reveal = () => { const o = tiles.find(o => o.s.id === X.at(T).p); if (o) o.b.scrollIntoView({ block: 'nearest' }); };

  // Everything that can change is written down here, and nowhere else
  function sync() {
    const S = stage(); if (!S || !T) return; const q = X.at(T), s = X.get(q.p), lit = on(), film = s.kind === 'film', cine = CINE(), n = X.list('channel').indexOf(s) + 1, hush = X.hush(S), m = X.mark(T);
    words(el.now, !lit ? cine ? 'Pantalla apagada' : 'Tele apagada' : film ? s.name : n + ' · ' + s.name); words(el.about, !lit ? 'Pícale a algo y se enciende solita' : q.done ? 'Se terminó. ¿Vemos otra?' : !q.play ? 'En pausa, aquí te espera' : s.about); el.panel.classList.toggle('off', !lit);
    el.power.setAttribute('aria-pressed', lit); el.power.setAttribute('aria-label', lit ? 'Apagar' : 'Encender'); el.power.title = lit ? 'Apagar' : 'Encender'; icon(el.play, lit && q.play && !q.done ? 'pause' : 'play'); const say = lit && q.play && !q.done ? 'Pausa' : 'Seguir viendo'; el.play.setAttribute('aria-label', say); el.play.title = say; words(el.kind, cine || film ? 'Peli' : 'Canal');
    el.way.hidden = !film || !lit; el.again.disabled = !film || !lit; if (film) { el.got.style.transform = 'scaleX(' + Math.min(1, q.t / s.total).toFixed(4) + ')'; words(el.time, clock(q.t) + ' / ' + clock(s.total)); }
    el.on.hidden = !(lit && film && m && m.t > q.t + 3); if (!el.on.hidden) words(el.on, 'Seguir donde íbamos · ' + clock(m.t));
    const v = Math.round(q.vol * 100); if (+el.vol.value !== v) el.vol.value = v; el.vol.style.setProperty('--at', q.vol); words(el.note, hush === 'music' ? 'la música tiene prioridad' : hush === 'mute' ? 'el sonido está apagado' : v ? v + '%' : 'calladita');
    for (const o of tiles) { const now = o.s.id === q.p; o.b.setAttribute('aria-selected', now && lit); const w = q.marks[o.s.id]; words(o.mark, o.film ? w ? clock(w) : '' : String(o.i + 1)); o.mark.hidden = !o.mark.textContent; }
  }

  /* ---------- Open and shut ---------- */

  function place() {
    const S = stage(), B = T.box, r = Weather.renderer, W = window.innerWidth, x = B ? (B.left + B.wide / 2 - S.cam) * r.cw / r.dpr : W / 2; el.panel.classList.toggle('left', x > W * 0.55);
  }
  P.show = function (thing) {
    const S = here(); if (!S || Panels.current || S.still) return; if (P.open) { if (T && thing.key === T.key) { P.close(); return; } P.close(); } if (!el) build(); if (typeof Family !== 'undefined') { Family.toggle(false); if (S.cabin.chosen) Family.choose(null); } if (typeof Piano !== 'undefined') Piano.close();
    T = thing; room = S.cabin.room; P.open = true; place(); el.panel.inert = false; el.panel.style.visibility = 'visible'; document.body.classList.add('at-remote'); Shell.busy.add('remote'); Shell.fade('remote', 1, 240); S.sound('switch', { x: 0.5 }); const q = X.at(T); show(CINE() || X.get(q.p).kind === 'film' && X.lit(S, T) ? 'film' : 'channel'); reveal(); el.power.focus({ preventScroll: true, focusVisible: false }); mark();
  };
  P.close = function () {
    if (!P.open) return; P.open = false; el.panel.inert = true; document.body.classList.remove('at-remote'); Shell.busy.delete('remote'); Shell.fade('remote', 0, 170); if (document.activeElement && el.panel.contains(document.activeElement)) document.activeElement.blur(); mark();
  };

  function keys(e) {
    if (typeof Cabin === 'undefined' || !Cabin.inside || Panels.current || e.ctrlKey || e.metaKey || e.altKey) return; const letter = e.key.length === 1 ? e.key.toLowerCase() : '', field = e.target.matches && e.target.matches('input:not([type=range]), textarea');
    if (!P.open) { if (letter !== 't' || field || e.repeat || Cabin.decorating || typeof Piano !== 'undefined' && Piano.open) return; const S = here(), t = S && !S.map && !S.cabin.playing && X.main(S); if (!t) return; e.preventDefault(); e.stopImmediatePropagation(); P.show(t); return; }
    const at = document.activeElement, i = tiles.findIndex(o => o.b === at), range = at === el.vol, act = { Escape: () => P.close(), ArrowUp: () => step(1), ArrowDown: () => step(-1), ArrowLeft: () => range ? louder(-0.05) : walk(i, -1), ArrowRight: () => range ? louder(0.05) : walk(i, 1), '+': () => louder(0.1), '-': () => louder(-0.1), t: () => P.close(), o: power, s: luck, ' ': pause }[letter && letter !== ' ' ? letter : e.key];
    if (e.key === ' ' && at && at.tagName === 'BUTTON' && at !== el.power && el.panel.contains(at)) return; if (!act) return; e.preventDefault(); e.stopImmediatePropagation(); act();
  }
  function walk(i, d) { const n = i < 0 ? Math.max(0, tiles.findIndex(o => o.s.id === X.at(T).p)) : (i + d + tiles.length) % tiles.length; if (tiles[n]) tiles[n].b.focus(); }

  /* ---------- The button in the row at the bottom ---------- */

  let key = null;
  function mark() {
    const S = here(), t = S && !S.map && !S.still && X.main(S); if (!key) { if (typeof Cabin === 'undefined' || !Cabin.callKey) return; key = make('button', 'cabin-key'); key.type = 'button'; key.append(make('i')); make('span', '', key); key.addEventListener('click', () => { const S = here(), t = S && X.main(S); if (P.open) P.close(); else if (t) P.show(t); }); Cabin.callKey.after(key); }
    key.hidden = !t; if (!t) return; const cine = /cinema|sheet/.test(t.it.screen.kind); if (key.dataset.kind !== '' + cine) { key.dataset.kind = '' + cine; key.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[cine ? 'cine' : 'tele'] + '</svg><span>' + (cine ? 'Cine' : 'Tele') + '</span>'; } key.setAttribute('aria-expanded', P.open);
  }

  function update(S) {
    if ((said -= S.dt) <= 0) { said = 0.25; mark(); }
    if (!el) return; const v = Shell.value('remote'); if (v !== seen) { seen = v; el.panel.style.opacity = v; if (!P.open && v < 0.01) el.panel.style.visibility = ''; } if (!P.open) return;
    const h = here(), t = h && h.byKey.get(T.key); if (!t || h.cabin.room !== room || h.map || h.cabin.playing || Panels.current || h.still) { P.close(); return; } T = t;
    const q = X.at(T), now = [q.p, q.play, q.done, X.lit(h, T), Math.floor(q.t), X.hush(h)].join(); if (now !== last) { last = now; sync(); }
    // Two of the little pictures at a time, and only those one can see
    for (const o of tiles) if (!o.film) o.t += S.dt; const box = el.wall.getBoundingClientRect(); for (let n = 0, i = 0; i < tiles.length && n < 2; i++) { const o = tiles[turn++ % tiles.length]; if (o.next > S.t) continue; const r = o.b.getBoundingClientRect(); if (r.bottom < box.top || r.top > box.bottom) continue; paint(o); o.next = S.t + (o.film ? 1e9 : 0.16); n++; }
  }

  try { window.addEventListener('keydown', keys, true); Weather.overlays.push({ update }); X.on(() => { last = ''; }); } catch (e) { console.warn('The remote control has no batteries.', e); }
  return P;
})();
