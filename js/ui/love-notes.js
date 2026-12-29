/* ========================================
   UI / LOVE NOTES
   Every weather hides one thing to click. It answers with a small pane of
   glass near it, on which a note writes itself by hand.

   The texts live in js/data/love-notes.js and nowhere else. A scene calls
   S.note(x, y); this file picks the text, finds a free place and writes.
   Typing runs on the clock of the stage, so there is no timer to clean up.
   ======================================== */

const LoveNotes = (function () {
  const { clamp, glyph, Color } = WOL;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  const EDGE = 16, GAP = 26, STEP = 14;              // px: from the screen, from the clicked thing, search grid
  const SHORT = 0.034;                               // seconds per letter; the pen rests after a comma or a stop
  const REST = { ',': 0.16, ';': 0.2, ':': 0.2, '.': 0.34, '!': 0.3, '?': 0.3, '…': 0.4, '\n': 0.34 };
  const READ = 0.9;                                  // seconds the finished note stands before a click may close it
  const SIZES = [1, 0.9, 0.8, 0.7];                  // long notes get smaller letters
  const SPARKS = Array.from('♥✦♡·').map(glyph);

  const L = { open: false };
  const turn = {};                                   // theme id -> which note comes next
  let el = {}, glass = null, letters = [], at = 0, debt = 0, full = 0, waiting = false, motes = [];

  const texts = id => {
    const all = typeof LOVE_NOTES === 'undefined' ? {} : LOVE_NOTES;     // a slip in the data file must not break the page
    // 'letter:nieve/cocina' is a note of the house, js/data/letters.js
    if (/^letter:/.test(id)) return [typeof LETTERS === 'undefined' ? '' : LETTERS[id.slice(7)]].filter(t => typeof t === 'string' && t.trim());
    return (all && Array.isArray(all[id]) ? all[id] : []).filter(t => typeof t === 'string' && t.trim());
  };

  /* ---------- Where ---------- */

  const box = node => { const q = node.getBoundingClientRect(); return q.width ? { x0: q.left - 12, y0: q.top - 12, x1: q.right + 12, y1: q.bottom + 12 } : null; };
  const shared = (a, x, y, w, h) => Math.max(0, Math.min(a.x1, x + w) - Math.max(a.x0, x)) * Math.max(0, Math.min(a.y1, y + h) - Math.max(a.y0, y));

  /* The nearest free place to (px, py): whole on the screen, off the letter
     and the buttons, and if possible not on what she clicked or on the couple.
     from: nothing to the left of this */
  function search(px, py, w, h, walls, people, from) {
    const x1 = window.innerWidth - EDGE - w, y1 = window.innerHeight - EDGE - h;
    let best = null;
    for (let y = EDGE; ; y = Math.min(y1, y + STEP)) {
      for (let x = from || EDGE; ; x = Math.min(x1, x + STEP)) {
        const dx = Math.max(x - px, 0, px - x - w), dy = Math.max(y - py, 0, py - y - h);
        const inside = dx < GAP * 0.6 && dy < GAP * 0.6, below = y > py;
        let cost = Math.abs(Math.hypot(dx, dy) - GAP) + Math.abs(x + w / 2 - px) * 0.25 + (below ? 30 : 0) + (inside ? 500 : 0);
        if (people) cost += shared(people, x, y, w, h) / (w * h) * 400;
        for (const a of walls) cost += shared(a, x, y, w, h) * 10;
        if (!best || cost < best.cost) best = { x, y, cost };
        if (x >= x1) break;
      }
      if (y >= y1) break;
    }
    return best;
  }

  // clear: { x0, y0, x1, y1 } in cells, something the note must not cover. It opens to the right of it if there is room
  function settle(S, cx, cy, clear) {
    const R = Weather.renderer, unit = R.cw / R.dpr, row = R.ch / R.dpr;
    let px = clamp(cx * unit, 0, window.innerWidth), py = clamp(cy * row, 0, window.innerHeight);
    const walls = ['card', 'weatherBtn', 'soundPill'].map(id => document.getElementById(id)).filter(Boolean).map(box).filter(Boolean);
    const p = S.couple && S.couple.at, people = p && p.scale > 0 ?
      { x0: (p.x - p.scale * 0.45) * unit, x1: (p.x + p.scale * 0.45) * unit, y0: p.y * row - p.scale * unit, y1: p.y * row } : null;
    const free = clear && { x0: clear.x0 * unit - 6, y0: clear.y0 * row - 6, x1: clear.x1 * unit + 6, y1: clear.y1 * row + 6 }, mid = px;
    if (free) walls.push(free);
    let spot = null;
    for (const size of SIZES) {
      el.note.style.left = el.note.style.top = '0';           // measure at full width
      el.note.style.setProperty('--size', size);
      el.note.style.width = '';
      // Lines are balanced; close the paper around the longest one
      const lines = document.createRange(); lines.selectNodeContents(el.text);
      const wide = Array.from(lines.getClientRects()), edge = parseFloat(getComputedStyle(el.note).paddingLeft);
      if (wide.length) el.note.style.width = Math.ceil(Math.max(...wide.map(q => q.right)) - Math.min(...wide.map(q => q.left)) + edge * 2 + 2) + 'px';
      const w = el.note.offsetWidth, h = el.note.offsetHeight;
      const beside = free && free.x1 + 8 + w <= window.innerWidth - EDGE;
      px = beside ? free.x1 : mid;
      spot = search(px, py, w, h, walls, people, beside ? free.x1 + 8 : 0);
      if (!walls.some(a => shared(a, spot.x, spot.y, w, h) > 0) && EDGE * 2 + h <= window.innerHeight) break;
    }
    el.note.style.left = Math.round(spot.x) + 'px';
    el.note.style.top = Math.round(spot.y) + 'px';
    const pane = R.glass[Weather.glass.indexOf(glass)];
    if (pane) pane.w = 0;                                     // measured again on the next frame
  }

  /* ---------- Writing ---------- */

  // The whole note is on the page from the start, still invisible, so no word ever jumps to the next line
  function write(n) {
    at = Math.min(letters.length, n);
    const wet = Math.max(0, at < letters.length ? at - 2 : at);
    el.done.textContent = letters.slice(0, wet).join('');
    el.wet.textContent = letters.slice(wet, at).join('');
    el.rest.textContent = letters.slice(at).join('');
    el.heart.classList.toggle('on', at === letters.length);
  }

  function type(dt) {
    if (at >= letters.length) return;
    let n = at;
    debt += dt;
    while (n < letters.length) {
      const last = letters[n - 1], need = SHORT + (REST[last] && (last === '\n' || /\s/.test(letters[n])) ? REST[last] : 0);
      if (debt < need) break;
      debt -= need; n++;
    }
    if (n > at) write(n);
  }

  /* ---------- Open and close ---------- */

  const read = () => at >= letters.length && full > READ;      // written to the end, and a moment to see it
  // A letter of the house stays until it has been read, whatever she touches meanwhile
  let keeps = false, ground = null;

  // key: a list of its own inside a weather, such as 'clear-sky-day'
  L.show = function (x, y, S, key, clear) {
    const id = key || Weather.current, list = texts(id);
    if (!list.length || !el.note) return false;
    // Nobody is named who has not arrived yet: such a note waits, and the next one is read
    let i = (turn[id] || 0) % list.length; for (let n = 0; n < list.length && !WOL.Pack.tell(list[i]); n++) i = (i + 1) % list.length;
    turn[id] = i + 1;
    // {cat}, {dog}, {pup}, {luna} and {saga} stand for their names in js/data/characters.js
    const text = list[i].trim().replace(/\{(\w+)\}/g, (all, who) => typeof CHARACTERS !== 'undefined' && CHARACTERS[who] ? CHARACTERS[who].name : all);
    letters = Array.from(text); L.last = { id, i };
    keeps = id.startsWith('letter:'); ground = keeps ? S : null; L.wasRead = false;
    L.open = true; L.text = text; full = 0; debt = -0.45;    // a breath before the first letter
    el.note.style.visibility = 'visible';
    el.note.classList.toggle('long', letters.length > 170);
    write(calm.matches ? letters.length : 0);
    settle(S, x, y, clear);
    el.voice.textContent = L.text;                            // read out once, whole
    if (Shell.menuOpen) WeatherMenu.toggle(false);
    waiting = true;                                           // the menu gives its glass to the note first
    if (!calm.matches) spark(S, x, y);
    if (Weather.sound) Weather.sound('note', { x: x / S.cols }, S);
    return true;
  };

  // All of it at once. false: it was there already
  L.hurry = function () { if (!L.open || keeps || at >= letters.length) return false; write(letters.length); return true; };

  // gone: whatever it is about is no longer there, so it goes in any case. L.wasRead says how it ended
  L.close = function (fast, gone) {
    if (!L.open || keeps && !gone && !read()) return;
    L.wasRead = read(); L.open = false; waiting = keeps = false; ground = null;
    el.voice.textContent = '';
    Shell.fade('note', 0, fast ? 130 : 220);
  };

  // A few sparks rise from the thing she found
  function spark(S, x, y) {
    motes = Array.from({ length: 16 }, () => ({
      x: x + (S.rand() - 0.5) * 5, y: y + (S.rand() - 0.5) * 2, vx: (S.rand() - 0.5) * 16, vy: -2 - S.rand() * 7,
      k: 1, life: 0.9 + S.rand() * 0.9, g: SPARKS[S.rand() * SPARKS.length | 0], c: Color.palettes.hearts[S.rand() * 12 | 0] || [1, 0.7, 0.8]
    }));
  }

  L.init = function () {
    const make = (tag, cls, parent) => { const n = document.createElement(tag); n.className = cls; parent.append(n); return n; };
    el.note = make('div', 'note', document.body); el.note.id = 'loveNote';
    const p = el.text = make('p', 'note-text', el.note); p.setAttribute('aria-hidden', 'true');
    el.done = make('span', '', p); el.wet = make('span', 'note-wet', p); el.rest = make('span', 'note-rest', p);
    el.heart = make('span', 'note-heart', el.note); el.heart.textContent = '♥\uFE0E'; el.heart.setAttribute('aria-hidden', 'true');
    el.voice = make('p', 'note-voice', document.body); el.voice.setAttribute('role', 'status'); el.voice.setAttribute('aria-live', 'polite');

    glass = { el: el.note, name: 'note', radius: 22, alpha: () => Shell.value('note') };
    Shell.pane(glass, null, 0.31);

    Weather.note = (x, y, S, key, clear) => L.show(x, y, S, key, clear);
    Weather.hasNote = key => texts(key).length > 0;
    Weather.onChange(id => L.close(true, id !== 'cabin'));
    window.addEventListener('resize', () => L.close(true));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') L.close(); });
    // A button always does its work. It closes a finished note; an unfinished one only if something is about to open over it
    window.addEventListener('pointerdown', e => {
      const on = L.open && e.target.closest && e.target.closest('button, a, [data-ui]');
      if (on && (read() || on.closest('.dock, .weather-button, .weather-menu, .music-button'))) L.close(true);
    }, true);

    Weather.overlays.push({
      /* A click closes the note once it is written to the end, and not a moment
         sooner: whoever is petting the cat keeps clicking. Until then clicks go nowhere */
      click() {
        if (!L.open) return false;
        if (read()) L.close();
        return true;
      },
      update(S) {
        const a = Shell.value('note');
        if (L.open && keeps && ground !== S) { ground = S; settle(S, S.cols / 2, S.rows * 0.4); }      // the window changed its size: it finds its place again
        if (L.open) {
          if (waiting && Shell.value('menu') < 0.01) { waiting = false; Shell.fade('note', 1, 420); }
          if (!waiting) { type(S.dt); if (at >= letters.length) full += S.dt; }
        }
        if (a !== L.shown) {
          L.shown = a;
          el.note.style.opacity = a;
          if (a < 0.004 && !L.open) el.note.style.visibility = '';
        }
        if (motes.length) motes = motes.filter(m => {
          m.k -= S.dt / m.life; m.vx *= 1 - 1.6 * S.dt; m.vy -= 2.5 * S.dt;
          m.x += (m.vx + S.wind.x * 3) * S.dt; m.y += m.vy * S.dt;
          return m.k > 0;
        });
      },
      draw(fb) {
        for (const m of motes) {
          const c = Math.round(m.x), r = Math.round(m.y);
          if (fb.inside(c, r)) fb.ink(r * fb.cols + c, m.g, m.c[0], m.c[1] + 0.2, m.c[2] + 0.15, Math.min(1, m.k * 1.8), m.k * 1.2, 0);
        }
      }
    });
  };

  return L;
})();
