/* ========================================
   UI / PIANO
   The piano of the house, for her own hands: seventeen keys, from C to the E
   above the next one. Fingers, the mouse, or the keyboard (A W S E D F ...).

   It teaches three tunes from js/data/tunes.js: the key that comes next is lit,
   and nothing else happens until it is pressed. No clock, no mistakes: any other
   key simply sounds. The left hand of the tune comes along by itself.

   Piano.open(T)   T: the thing in the room (js/themes/cabin.js, useThing)
   What the room does meanwhile: M.recital in js/themes/moments.js
   ======================================== */

const Piano = (function () {
  const P = { open: false }, FIRST = 60, LAST = 76, BLACK = [1, 3, 6, 8, 10];
  // Where they are on her keyboard, whatever is printed on it
  const CODES = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'KeyP', 'Semicolon'];
  const NAMES = ['Do', 'Do sostenido', 'Re', 'Re sostenido', 'Mi', 'Fa', 'Fa sostenido', 'Sol', 'Sol sostenido', 'La', 'La sostenido', 'Si'];
  const LETTERS = CODES.map(c => c === 'Semicolon' ? 'Ñ' : c.slice(3));
  const FREE = 'Toca lo que quieras, con el ratón o con las letras';
  const held = new Map();                     // what holds a key down: a pointer or a letter -> the note
  let el = null, seen = -1, T = null, tune = null, list = [], at = 0, show = null, thanks = 0, room = null;

  const make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; if (parent) parent.append(n); return n; };
  const here = () => Weather.scene && Weather.scene.S.cabin || null;

  function build() {
    el = { keys: [] };
    const p = el.panel = make('section', 'piano', document.body); p.dataset.ui = ''; p.inert = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Piano');
    const top = make('div', 'piano-top', p); el.tunes = make('div', 'piano-tunes', top);
    const chip = (text, fn) => { const b = make('button', 'chip', el.tunes, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
    el.free = chip('Libre', () => learn(null)); el.learn = new Map(Tunes.on('piano').filter(t => t.learn).map(t => [t.id, chip(t.name, () => learn(t))]));
    el.hear = make('button', 'pill piano-hear', top, 'Escuchar'); el.hear.type = 'button'; el.hear.addEventListener('click', () => show ? quiet() : demo());
    el.shut = make('button', 'piano-shut', top); el.shut.type = 'button'; el.shut.setAttribute('aria-label', 'Cerrar el piano'); el.shut.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>'; el.shut.addEventListener('click', () => P.close());
    el.line = make('p', 'piano-line', p); el.line.setAttribute('aria-live', 'polite');
    const way = make('div', 'piano-way', p); el.way = make('i', '', way);
    const board = el.board = make('div', 'piano-keys', p); let white = 0;
    for (let n = FIRST; n <= LAST; n++) {
      const dark = BLACK.includes(n % 12), b = make('button', dark ? 'dark' : '', board); b.type = 'button'; b.dataset.n = n; b.setAttribute('aria-label', NAMES[n % 12]);
      if (dark) b.style.setProperty('--at', white); else white++;
      make('span', '', b, LETTERS[n - FIRST]); el.keys[n] = b;
    }
    board.style.setProperty('--n', white);
    // A finger may slide from one key to the next
    const under = e => { const b = document.elementFromPoint(e.clientX, e.clientY); return b && b.closest('.piano-keys button'); };
    board.addEventListener('pointerdown', e => { const b = under(e); if (!b) return; e.preventDefault(); if (board.setPointerCapture) try { board.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ } press('p' + e.pointerId, +b.dataset.n); });
    board.addEventListener('pointermove', e => { const id = 'p' + e.pointerId; if (!held.has(id)) return; const b = under(e), n = b ? +b.dataset.n : 0; if (n && n !== held.get(id)) press(id, n); });
    for (const t of ['pointerup', 'pointercancel']) board.addEventListener(t, e => release('p' + e.pointerId));
    Shell.pane({ el: p, name: 'piano', radius: 26, alpha: () => Shell.value('piano') }, [-0.08, -0.1, -0.05], 0.2);
  }

  /* ---------- Keys ---------- */

  const down = n => Array.from(held.values()).includes(n);
  function press(id, n) {
    release(id); held.set(id, n); el.keys[n].classList.add('down'); if (show) quiet(); sound(n, 1); step(n);
  }
  function release(id) { const n = held.get(id); if (n === undefined) return; held.delete(id); if (!down(n)) el.keys[n].classList.remove('down'); }
  const sound = (n, power, wait) => { const R = here(); if (R) R.recital('note', { n, power, wait }); };

  /* ---------- Learning ---------- */

  const mine = () => list.filter(q => q.h === 'right');
  function light() {
    for (const b of el.keys) if (b) b.classList.remove('next', 'after'); if (!tune || show) return;
    const r = mine(), a = r[at], b = r[at + 1]; if (b && a && b.n !== a.n) el.keys[b.n].classList.add('after'); if (a) el.keys[a.n].classList.add('next');
  }
  function say(text) { if (el.line.textContent !== text) el.line.textContent = text; }
  const hint = () => say(!tune ? FREE : show ? 'Así suena ' + tune.name + ', ' + tune.by : at ? tune.name + ', ' + tune.by : 'Sigue las teclas encendidas, a tu ritmo');
  const far = f => { el.way.style.transform = 'scaleX(' + Math.max(0, Math.min(1, f)) + ')'; };
  function learn(t) {
    tune = t; list = t ? Tunes.notes(t) : []; at = 0; thanks = 0; show = null; far(0); el.hear.hidden = !t; el.hear.textContent = 'Escuchar';
    el.free.setAttribute('aria-pressed', !t); for (const [id, b] of el.learn) b.setAttribute('aria-pressed', !!t && t.id === id); light(); hint();
  }
  function step(n) {
    if (!tune || thanks) return; const r = mine(), a = r[at]; if (!a || n !== a.n) return;
    // The left hand plays what belongs to this moment
    const b = r[at + 1], till = b ? b.b : 1e9; for (const q of list) if (q.h !== 'right' && q.b >= a.b - 0.01 && q.b < till - 0.01) sound(q.n, 0.5, (q.b - a.b) * tune.beat);
    at++; far(at / r.length); hint(); light();
    if (at === r.length) { thanks = 5; say('¡Bravo! Tocaste ' + tune.name); const R = here(); if (R) setTimeout(() => { if (P.open) R.recital('bravo'); }, 900); }
  }
  // The whole tune once, with the keys going down by themselves
  function demo() { if (!tune) return; at = 0; thanks = 0; show = { beat: -0.6, i: 0, off: [] }; el.hear.textContent = 'Parar'; light(); hint(); }
  function quiet() { if (!show) return; for (const o of show.off) el.keys[o.n].classList.remove('down'); show = null; at = 0; far(0); el.hear.textContent = 'Escuchar'; light(); hint(); }
  function play(dt) {
    show.beat += dt / tune.beat; show.off = show.off.filter(o => { if (o.b > show.beat) return true; if (!down(o.n)) el.keys[o.n].classList.remove('down'); return false; });
    while (show.i < list.length && list[show.i].b <= show.beat) { const q = list[show.i++]; sound(q.n, q.h === 'right' ? 1 : 0.5); if (q.h === 'right' && el.keys[q.n]) { const k = el.keys[q.n]; k.classList.remove('down'); void k.offsetWidth; k.classList.add('down'); show.off.push({ n: q.n, b: q.b + q.len * 0.8 }); } }
    far(show.beat / list.beats); if (show.beat > list.beats + 0.5) quiet();
  }

  /* ---------- Open and shut ---------- */

  P.show = function (thing) {
    const R = here(); if (!R || P.open || Panels.current) return; if (!el) build(); if (typeof Family !== 'undefined') { Family.toggle(false); if (R.chosen) Family.choose(null); }
    T = thing; room = R.room; P.open = true; el.panel.inert = false; el.panel.style.visibility = 'visible'; document.body.classList.add('at-piano'); Shell.busy.add('piano'); Shell.fade('piano', 1, 240); learn(null); R.recital('open', { key: T.key });
    el.free.focus({ preventScroll: true });
  };
  P.close = function () {
    if (!P.open) return; quiet(); for (const id of Array.from(held.keys())) release(id); const R = here(); if (R) R.recital('shut');
    P.open = false; el.panel.inert = true; document.body.classList.remove('at-piano'); Shell.busy.delete('piano'); Shell.fade('piano', 0, 170); if (document.activeElement && el.panel.contains(document.activeElement)) document.activeElement.blur();
  };

  function keys(e) {
    if (!P.open || Panels.current || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown') P.close(); return; }
    let i = CODES.indexOf(e.code); const f = document.activeElement, on = f && f.closest && f.closest('.piano-keys button'); let n = i >= 0 ? FIRST + i : 0; if (!n && on && (e.key === ' ' || e.key === 'Enter')) n = +on.dataset.n; if (!n) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keyup') release(e.code); else if (!e.repeat) press(e.code, n);
  }

  function init() {
    window.addEventListener('keydown', keys, true); window.addEventListener('keyup', keys, true); window.addEventListener('blur', () => { for (const id of Array.from(held.keys())) release(id); });
    Weather.overlays.push({ update(S) {
      if (!el) return; const v = Shell.value('piano'); if (v !== seen) { seen = v; el.panel.style.opacity = v; if (!P.open && v < 0.01) el.panel.style.visibility = ''; } if (!P.open) return;
      const R = here(); if (!R || R.room !== room || R.map || R.playing || Panels.current || document.body.classList.contains('decorating') || !R.thing(T.key)) { P.close(); return; }
      if (show) play(S.dt); if (thanks && (thanks -= S.dt) <= 0) { thanks = 0; at = 0; far(0); hint(); light(); }
    } });
  }
  try { if (Weather.renderer) init(); } catch (e) { console.warn('The piano stays shut.', e); }
  return P;
})();
