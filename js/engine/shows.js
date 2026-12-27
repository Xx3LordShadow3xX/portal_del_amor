/* ========================================
   ENGINE / SHOWS
   Who plays what on which screen. The programmes: js/data/shows.js (channels)
   and js/data/films.js. What they are drawn with: js/engine/shows-art.js. The
   remote control: js/ui/remote.js.

   A THING WITH A SCREEN has this in js/data/items.js, in cm from its top left:
     screen: { x, y, w, h, kind: 'old' | 'flat' | 'portable' | 'console' | 'cinema' | 'sheet', r? }
                                    r: how round its corners are
   and `light` (what falls into the room; its colour follows the picture), `gives`
   'tv' or 'cinema', `use: 'lamp'`, `fps: 12`. Its drawing makes the case and then
     if (WOL.Shows) WOL.Shows.paint(c, it.screen, o)      also while it is off

   EVERY SCREEN KEEPS ITS OWN STATE, saved in GameState under 'house/room:key':
     { p: programme, on, vol: 0..1, play, t: seconds, ch: last channel, done, marks: { film: seconds } }

     Shows.list('channel' | 'film')     Shows.get(id)      Shows.long(id): seconds
     Shows.screens(S) -> [T]            Shows.main(S) -> the one people look at, or null
     Shows.at(T) -> its state           Shows.lit(S, T)
     Shows.power(S, T, on)              Shows.put(S, T, id, { t, by })      by: 'her' for what she chose
     Shows.step(S, T, +1 | -1)          Shows.surprise(S, T)
     Shows.play(S, T, true | false)     Shows.again(S, T)   from the beginning
     Shows.mark(T) -> { p, t } a film that waits half way, or null     Shows.resume(S, T)
     Shows.volume(T, v)                 Shows.hush(S) -> 'music' | 'mute' | '' why nothing is heard
     Shows.pick(S, T, who) -> id        what somebody would like at this hour
     Shows.picture(c, R, id, t)         only the picture: small ones in the remote
     Shows.poster(c, w, h, id)          the poster of a film

   Only the room she is in goes on. Everywhere else the film waits.
   Brightness changes slowly: nothing here flashes.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp, damp, Noise, glyph } = WOL, { Pen, ease, hash } = WOL.ShowsArt, A = WOL.Shows = {};
  const LEAD = 2.2, TITLE = 5.4, END = 8, CINE = k => k === 'cinema' || k === 'sheet', TUBE = k => k === 'old' || k === 'portable' || k === 'console';
  const FIRST = k => CINE(k) ? 'barquito' : 'chimenea';

  /* ---------- The programmes ---------- */

  let index = null;
  function build() {
    index = new Map(); for (const s of SHOWS) {
      const l = s.kind === 'film' ? [{ long: LEAD, draw: leader, out: 'cut', card: 1 }, { long: TITLE, draw: P => card(P, s, false), snd: s.intro, card: 1 }, ...s.scenes, { long: END, draw: P => card(P, s, true), end: 1, card: 1 }] : s.scenes;
      let at = 0; s.parts = l.map(p => { const q = Object.assign({ out: 'fade' }, p, { at }); at += p.long; return q; }); s.total = at; index.set(s.id, s);
    }
    return index;
  }
  A.get = id => (index || build()).get(id) || null;
  A.list = kind => { if (!index) build(); return SHOWS.filter(s => !kind || s.kind === kind); };
  A.long = id => { const s = A.get(id); return s ? s.total : 0; };
  const partAt = (s, t) => { const l = s.parts; if (s.kind !== 'film') t = ((t % s.total) + s.total) % s.total; let i = l.length - 1; while (i && t < l[i].at) i--; return { p: l[i], i, t: Math.min(t - l[i].at, l[i].long) }; };

  // The numbers before a film
  function leader(P) {
    P.sky('#e8dcc8', '#cdbfae'); const n = 3 - Math.floor(P.u * 2.999), a = (P.u * 3 % 1) * Math.PI * 2, c = P.c; c.fillStyle = 'rgba(80,60,80,.22)'; c.beginPath(); c.moveTo(0, 50); c.arc(0, 50, 120, -1.57, -1.57 + a); c.fill();
    c.strokeStyle = 'rgba(80,60,80,.6)'; c.lineWidth = 2.6; for (const r of [27, 34]) { c.beginPath(); c.arc(0, 50, r, 0, 7); c.stroke(); } P.text(String(n), 0, 52, 42, '#5a4256');
  }
  function card(P, s, end) {
    P.end = end; s.card(P, end); const k = Math.min(P.k(0.5, 1.5), end ? 1 : 1 - P.k(TITLE - 0.8, TITLE - 0.1)), y = end ? s.endAt || 50 : s.titleAt || 50, lines = end ? ['F I N'] : split(s.name, P);
    lines.forEach((l, i) => P.word(l.toUpperCase(), 0, y + (i - (lines.length - 1) / 2) * 11, '#fff6e0', { a: k, size: end ? 22 : 13, plate: 1, big: 1 })); if (end && s.bye) P.word(s.bye.toUpperCase(), 0, y + 17, '#ffd9a8', { a: P.k(2, 3), size: 7, plate: 1, small: 1 });
  }
  const split = (name, P) => { if (P.W > 150 && !P.narrow || name.length < 13) return [name]; const w = name.split(' '); let a = '', i = 0; while (i < w.length && (a + w[i]).length <= name.length / 2 + 1) a += (a ? ' ' : '') + w[i++]; return a ? [a, w.slice(i).join(' ')].filter(Boolean) : [name]; };

  /* ---------- Painting ---------- */

  const pen = new Pen();
  // c is in cm, R the rectangle. words: letters for the finished picture; without it they are drawn
  function draw(c, R, s, t, words) {
    const { p, i, t: u } = partAt(s, t), k = R.h / 100, P = pen, before = s.parts[(i + s.parts.length - 1) % s.parts.length]; c.save(); c.translate(R.x + R.w / 2, R.y); c.scale(k, k); P.set(c, R.w / k, words); P.real = !!words; P.narrow = R.w < 110; P.t = u; P.T = t; P.u = u / p.long; P.high = R.h; P.focus = null;
    const from = words ? words.length : 0; c.save(); p.draw(P); c.restore();
    let dark = 0; if (before.out === 'fade' && (i || s.kind !== 'film')) dark = Math.max(dark, 1 - P.k(0, 0.7)); if (p.out === 'fade') dark = Math.max(dark, P.k(p.long - 0.7, p.long)); else if (p.out === 'iris') { const f = P.focus || [0, 50], q = P.k(p.long - 1.5, p.long - 0.5); if (q > 0) P.iris(f[0], f[1], 120 * (1 - q) * (1 - q) + (q < 1 ? 3 : 0)); }
    if (before.out === 'iris') { const q = P.k(0, 0.9); if (q < 1) P.iris(0, 50, 130 * q); }
    P.shade(dark); if (words) for (let j = from; j < words.length; j++) words[j].a *= 1 - dark; c.restore();
  }
  A.picture = (c, R, id, t, words) => { const s = A.get(id); if (!s) return; c.save(); c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.rect(R.x, R.y, R.w, R.h); c.clip(); draw(c, R, s, t, words); c.restore(); };

  const snow = (c, R, t, k) => {
    const n = Math.floor(t * 12), q = Math.max(3.4, R.w / 26), h = Math.max(4.4, R.h / 14); c.fillStyle = '#5a5a68'; c.fillRect(R.x, R.y, R.w, R.h);
    for (let y = 0, r = 0; y < R.h; y += h, r++) for (let x = 0, i = 0; x < R.w; x += q, i++) { const v = 60 + 150 * hash(i + n * 13, r + n * 7) * (k === undefined ? 1 : k) | 0; c.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 12) + ')'; c.fillRect(R.x + x, R.y + y, q + 0.3, h + 0.3); }
  };
  A.snow = (P, t) => snow(P.c, { x: P.L, y: 0, w: P.W, h: 100 }, t, 0.8);

  function glass(c, R) {
    const g = c.createLinearGradient(R.x, R.y, R.x + R.w, R.y + R.h), old = TUBE(R.kind); g.addColorStop(0, old ? '#5d6478' : '#3a3f52'); g.addColorStop(0.5, old ? '#343548' : '#23263a'); g.addColorStop(1, old ? '#22202e' : '#151623'); c.fillStyle = g; c.fillRect(R.x, R.y, R.w, R.h);
    c.fillStyle = 'rgba(255,255,255,' + (old ? 0.15 : 0.08) + ')'; c.beginPath(); c.moveTo(R.x + R.w * 0.12, R.y); c.lineTo(R.x + R.w * 0.42, R.y); c.lineTo(R.x + R.w * 0.2, R.y + R.h * 0.6); c.lineTo(R.x, R.y + R.h * 0.6); c.lineTo(R.x, R.y + R.h * 0.25); c.fill();
  }
  // What the machine does to the picture
  function machine(c, R, t, q) {
    const { x, y, w, h, kind } = R; if (TUBE(kind)) {
      // Lines, one per row of characters, a band that wanders up, and dark corners
      const m = c.getTransform(), row = 3 / Math.abs(m.d || 1), y0 = Math.ceil((y * m.d + m.f) / 3) * 3; c.fillStyle = 'rgba(12,6,24,.17)'; if (row > 1 && row < 14) for (let Y = (y0 - m.f) / m.d; Y < y + h; Y += row) c.fillRect(x, Y, w, row * 0.36);
      const b = y + h * (1.2 - (t * 0.11) % 1.5), g = c.createLinearGradient(0, b, 0, b + h * 0.26); g.addColorStop(0, 'rgba(255,250,240,0)'); g.addColorStop(0.5, 'rgba(255,250,240,.10)'); g.addColorStop(1, 'rgba(255,250,240,0)'); c.fillStyle = g; c.fillRect(x, b, w, h * 0.26);
      const v = c.createRadialGradient(x + w / 2, y + h / 2, h * 0.34, x + w / 2, y + h / 2, Math.hypot(w, h) * 0.54); v.addColorStop(0, 'rgba(10,4,22,0)'); v.addColorStop(1, 'rgba(10,4,22,' + (kind === 'console' ? 0.42 : 0.56) + ')'); c.fillStyle = v; c.fillRect(x, y, w, h);
    } else if (CINE(kind)) {
      c.fillStyle = 'rgba(255,244,220,' + (0.045 + 0.025 * Math.sin(t * 7.3) * Math.sin(t * 2.1)).toFixed(3) + ')'; c.fillRect(x, y, w, h);
      if (kind === 'sheet') for (let i = 0; i < 5; i++) { const X = x + w * ((i + 0.5) / 5 + 0.03 * Math.sin(t * 0.7 + i * 1.7)), q = w * 0.07, g = c.createLinearGradient(X - q, 0, X + q, 0), a = 0.07 + 0.03 * Math.sin(t * 0.9 + i * 2.3); g.addColorStop(0, 'rgba(255,250,236,0)'); g.addColorStop(0.45, 'rgba(255,250,236,' + a + ')'); g.addColorStop(0.62, 'rgba(40,24,60,' + a * 1.5 + ')'); g.addColorStop(1, 'rgba(40,24,60,0)'); c.fillStyle = g; c.fillRect(X - q, y, q * 2, h); }
    }
  }
  const DEMO = { on: true, play: true, vol: 1, t: 0, marks: {} };
  A.paint = function (c, R, o) {
    const q = o.screen !== undefined ? A.of(home() + ':' + o.screen, R.kind) : Object.assign(DEMO, { p: FIRST(R.kind), t: (o.t || 0) + 14 }), on = o.on !== false, fx = q.fx, now = o.t || 0, words = o.words || null; c.save(); c.lineCap = c.lineJoin = 'round'; c.beginPath(); if (R.r || TUBE(R.kind)) c.roundRect(R.x, R.y, R.w, R.h, R.r || Math.min(R.w, R.h) * 0.16); else c.rect(R.x, R.y, R.w, R.h); c.clip();
    if (o.flip) { c.translate(R.x * 2 + R.w, 0); c.scale(-1, 1); }                 // the case is turned around, not the picture
    if (R.kind === 'sheet') { const a = 0.0045 * Math.sin(now * 0.8), b = 0.012 * Math.sin(now * 0.53 + 1); c.transform(1, a, b, 1.012, -b * R.y - R.x * 0.004, -a * (R.x + R.w / 2)); }
    const shut = fx && fx.kind === 'off', x = R.x, y = R.y, w = R.w, h = R.h, mid = y + h / 2;
    if (!on && !shut) { if (!CINE(R.kind)) glass(c, R); c.restore(); return; }
    if (!on && CINE(R.kind)) { c.globalAlpha = 1 - ease(clamp(fx.t / 0.5, 0, 1)); film(c, R, q, now, null); c.restore(); return; }
    if (shut) {
      // The picture falls together into a line, and the line into a dot
      const u = fx.t / 0.55, a = clamp(u / 0.4, 0, 1), b = clamp((u - 0.4) / 0.5, 0, 1); glass(c, R); if (TUBE(R.kind)) { const H = Math.max(3, h * (1 - ease(a))), W = Math.max(4, w * (1 - ease(b))); c.globalAlpha = 1 - clamp((u - 0.8) / 0.2, 0, 1); c.fillStyle = '#e8f0ff'; c.fillRect(x + (w - W) / 2, mid - H / 2, W, H); } else { c.globalAlpha = 1 - ease(clamp(u * 2, 0, 1)); film(c, R, q, now, null); }
      c.restore(); return;
    }
    if (fx && fx.kind === 'on') {
      const u = fx.t / (TUBE(R.kind) ? 0.9 : 0.6); if (TUBE(R.kind)) { glass(c, R); const a = clamp(u / 0.35, 0, 1), b = clamp((u - 0.35) / 0.5, 0, 1), W = w * ease(a), H = Math.max(3, h * ease(b)); c.beginPath(); c.rect(x + (w - W) / 2, mid - H / 2, W, H); c.clip(); film(c, R, q, now, b > 0.9 ? words : null); c.globalAlpha = 0.75 * (1 - b); c.fillStyle = '#e8f0ff'; c.fillRect(x, y, w, h); } else { if (!CINE(R.kind)) { c.fillStyle = '#0c0c16'; c.fillRect(x, y, w, h); } c.globalAlpha = ease(clamp(u, 0, 1)); film(c, R, q, now, u > 0.7 ? words : null); }
      c.restore(); return;
    }
    if (fx && fx.kind === 'zap' && TUBE(R.kind) && fx.t < 0.42) { snow(c, R, now, 0.8); machine(c, R, now, q); c.restore(); return; }
    film(c, R, q, now, words); if (fx && fx.kind === 'zap') { c.globalAlpha = 1 - ease(clamp((fx.t - (TUBE(R.kind) ? 0.42 : 0)) / 0.4, 0, 1)); if (words && c.globalAlpha > 0.4) words.length = 0; c.fillStyle = '#0c0a16'; c.fillRect(x, y, w, h); }
    c.restore();
  };
  function film(c, R, q, now, words) {
    const s = A.get(q.p) || A.get(FIRST(R.kind)), P = pen; if (q.done && s.kind === 'film') { interval(c, R, now, words); machine(c, R, now, q); return; }
    draw(c, R, s, q.t, words); if (!q.play) {
      const k = R.h / 100; if (words) for (const l of words) l.a *= 0.3; c.save(); c.translate(R.x + R.w / 2, R.y); c.scale(k, k); P.set(c, R.w / k, words); P.shade(0.42, '#1a1030'); P.oval(0, 44, 21, 21, 'rgba(30,14,44,.75)'); P.oval(0, 44, 18.5, 18.5, '#fff2dc'); P.flat(-8, 34, 6, 20, '#c8486a', 1.5); P.flat(2, 34, 6, 20, '#c8486a', 1.5); P.word('PAUSA', 0, 80, '#fff2dc', { size: 12, plate: 1 }); c.restore();
    }
    machine(c, R, now, q);
  }
  // Between two films: a box of popcorn that cannot stand still
  function interval(c, R, t, words) {
    const k = R.h / 100, P = pen; c.save(); c.translate(R.x + R.w / 2, R.y); c.scale(k, k); P.set(c, R.w / k, words); P.t = P.T = t; P.sky('#4a2350', '#a84a6a'); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + t * 0.1; P.beam(0, 50, a, 0.13, 150, '#ffd0a8', 0.1); }
    const h = Math.abs(P.sin(2.6)) * 5, l = P.sin(2.6, 0.07); for (let i = 0; i < 7; i++) { const u = (t * 0.55 + i / 7) % 1; P.oval((hash(i, 5) - 0.5) * 50 * u, 42 - h - Math.sin(u * 3.14) * 24, 3.4, 3, '#fff4cc'); }
    P.at(0, 74 - h, 1, () => { for (let i = 0; i < 7; i++) P.ball(-13.5 + i * 4.5, -31 - (i % 2) * 4 - 2 * Math.sin(i), 5, '#fff0c0'); P.shape('#5a2036', [-19, -30], [19, -30], [14, 2], [-14, 2]); P.shape('#fff4e8', [-17.5, -29], [17.5, -29], [13, 0.6], [-13, 0.6]); for (const x of [-11, 0, 11]) P.shape('#e0506a', [x * 1.05 - 3, -29], [x * 1.05 + 3, -29], [x * 0.8 + 2.4, 0.6], [x * 0.8 - 2.4, 0.6]); P.oval(0, -14, 10.5, 9, '#fff4e8'); P.face(0, -14, 10, { mood: 'happy' }); }, l);
    P.word('INTERMEDIO', 0, 89, '#fff2dc', { size: 11, plate: 1 }); c.restore();
  }

  /* ---------- After it has become characters ---------- */

  const DARK = [0.09, 0.05, 0.12], HEX = {}, rgb = h => HEX[h] || (HEX[h] = WOL.Color.hex(h));
  // Real letters in the finished picture. fb: where, words: positions in the painter's canvas (2 x 3 dots a cell)
  A.write = function (fb, words, box) {
    const X0 = box ? Math.ceil(box[0] + 0.3) : 0, X1 = box ? Math.floor(box[0] + box[2] - 0.3) : fb.cols;
    for (const o of words) {
      if (o.a < 0.05) continue; let text = o.text; const room = X1 - X0 - 2; if (o.big && text.length * 2 - 1 < room * 0.75) text = Array.from(text).join(' ').replace(/ {3}/g, '   '); if (o.run) { /* it runs through, and is cut at both sides */ } else if (text.length > room) { if (o.small) continue; while (text.length > room && text.includes(' ')) text = text.slice(0, text.lastIndexOf(' ')); text = text.slice(0, room); }
      const l = Array.from(text), r = Math.floor(o.y / 3), x0 = Math.round(o.run ? X1 - o.run * (o.fast || 1) : o.x / 2 - l.length / 2), c = rgb(o.c); if (r < 0 || r >= fb.rows) continue;
      for (let i = -1; i <= l.length; i++) { const x = x0 + i; if (x < X0 || x >= X1 || !fb.inside(x, r)) continue; const j = r * fb.cols + x, ch = l[i]; if (o.plate) { const k = o.a * (i < 0 || i === l.length ? 0.35 : 0.62); fb.halves(j, DARK[0], DARK[1], DARK[2], k, DARK[0], DARK[1], DARK[2], k); fb.ia[j] *= 1 - o.a; } if (ch && ch !== ' ') { if (o.a > 0.3 || !fb.gl[j]) fb.ink(j, glyph(ch), c[0], c[1], c[2], o.a, 0.25, WOL.BOLD || 0); } }
    }
  };
  // The average colour of the picture is what falls into the room. box: the screen, in cells of fb
  A.finish = function (key, fb, box, words) {
    const q = Q.get(home() + ':' + key); if (words && words.length) A.write(fb, words, box); if (!q) return; let r = 0, g = 0, b = 0, n = 0; const x0 = Math.max(0, Math.ceil(box[0])), x1 = Math.min(fb.cols, Math.floor(box[0] + box[2])), y0 = Math.max(0, Math.ceil(box[1])), y1 = Math.min(fb.rows, Math.floor(box[1] + box[3]));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x += 2) { const i = y * fb.cols + x; r += fb.br[i] + fb.lr[i]; g += fb.bg[i] + fb.lg[i]; b += fb.bb[i] + fb.lb[i]; n += 2; }
    if (n) { q.to[0] = r / n; q.to[1] = g / n; q.to[2] = b / n; }
  };

  /* ---------- What every screen shows ---------- */

  const Q = new Map(), home = () => WOL.RoomKit.room, G = () => typeof GameState !== 'undefined' && GameState.screen ? GameState : null, met = new WeakMap(), SAVED = ['p', 'on', 'vol', 'play', 't', 'ch', 'done', 'marks', 'hers'];
  // The clock on the wall, in seconds: what she chose is left alone for ten minutes, also when the page was closed in between
  const clock = () => Math.floor(Date.now() / 1000);
  A.of = function (key, kind) {
    let q = Q.get(key); if (q) return q; const was = G() && G().screen(key) || null; q = Object.assign({ p: FIRST(kind), on: CINE(kind), vol: 0.7, play: true, t: 0, ch: 'chimenea', done: false, marks: {} }, was); q.known = !!was; q.key = key; q.kind = kind; q.fx = null; q.c = [0.5, 0.5, 0.6]; q.to = [0.4, 0.42, 0.5]; q.amb = {}; q.age = 0; q.hers = Number.isFinite(q.hers) ? Math.min(q.hers, clock()) : 0;
    // A programme this page does not know (a newer save): something else plays, and her choice stays written down
    if (!A.get(q.p)) { q.lost = q.p; q.p = FIRST(kind); q.t = 0; } if (!was && A.get(q.p).kind === 'channel') q.t = Date.now() / 1000 % A.long(q.p); Q.set(key, q); return q;
  };
  A.at = T => A.of(home() + ':' + T.key, T.it.screen.kind);
  function keep(q) { if (!G()) return; const o = {}; for (const k of SAVED) o[k] = q[k]; if (q.lost) o.p = q.lost; o.t = Math.round(q.t * 10) / 10; G().setScreen(q.key, o); q.known = true; q.saved = q.t; }
  const keepAll = () => { for (const q of Q.values()) if (q.dirty) { q.dirty = false; keep(q); } };
  A.lit = (S, T) => !S.off[T.key];
  A.screens = S => (S.things || []).filter(T => T.it.screen);
  A.main = S => { const l = A.screens(S); return l.find(T => CINE(T.it.screen.kind)) || l.find(T => A.lit(S, T)) || l[0] || null; };

  // A room was entered, or a set was put down: on or off, as she left it. js/themes/cabin.js calls this before it paints
  A.meet = function (S) {
    let l = met.get(S.off); if (!l) met.set(S.off, l = new Set()); for (const T of A.screens(S)) { if (l.has(T.key)) continue; l.add(T.key); const q = A.at(T); if (q.known) { if (q.on) delete S.off[T.key]; else S.off[T.key] = 1; } else if (!CINE(q.kind)) { q.on = false; S.off[T.key] = 1; } else q.on = !S.off[T.key]; q.fx = null; if (q.c) { q.c[0] = q.to[0]; q.c[1] = q.to[1]; q.c[2] = q.to[2]; } }
  };
  A.power = function (S, T, on, o) {
    const q = A.at(T); if (on === A.lit(S, T)) return; q.on = on; q.fx = { kind: on ? 'on' : 'off', t: 0 }; if (on) { delete S.off[T.key]; if (q.done) A.again(S, T); q.play = true; } else S.off[T.key] = 1;
    S.sound('switch', { x: across(S, T) }); WOL.RoomKit.refresh(S); if (WOL.RoomKit.remember) WOL.RoomKit.remember(S); if (o && o.by === 'her') q.hers = clock(); keep(q); tell(T, on ? 'on' : 'off', o);
  };
  // Films that are left half way keep their place
  function leave(q) { const s = A.get(q.p); if (!s || s.kind !== 'film') return; if (!q.done && q.t > LEAD + TITLE + 6 && q.t < s.total - END - 2) q.marks[q.p] = Math.round(q.t); else if (q.done) delete q.marks[q.p]; }
  A.put = function (S, T, id, o) {
    const q = A.at(T), s = A.get(id); if (!s) return false; o = o || {}; const same = q.p === id && !q.lost; leave(q); q.lost = null; q.p = id; q.done = false; q.play = true; q.amb = {}; if (s.kind === 'channel') q.ch = id;
    q.t = o.t !== undefined ? o.t : s.kind === 'film' ? 0 : same ? q.t : S.rand() * s.total * 0.8; if (o.by === 'her') q.hers = clock(); if (!A.lit(S, T)) A.power(S, T, true, o); else { q.fx = { kind: 'zap', t: 0 }; if (TUBE(q.kind)) hear(S, q, T, 'static', 0.7); } keep(q); tell(T, 'put', o); return true;
  };
  A.step = function (S, T, d, o) { const l = A.list('channel'), q = A.at(T), i = l.findIndex(s => s.id === (A.get(q.p).kind === 'channel' ? q.p : q.ch)); return A.put(S, T, l[(i + d + l.length) % l.length].id, o); };
  A.surprise = function (S, T, o) { const q = A.at(T), l = A.list(CINE(q.kind) || S.rand() < 0.35 ? 'film' : 'channel').filter(s => s.id !== q.p && s.id !== 'nieve' && !(q.past || []).includes(s.id)), s = l[S.rand() * l.length | 0]; q.past = (q.past || []).concat(s.id).slice(-5); A.put(S, T, s.id, o); return s.id; };
  A.play = function (S, T, on, o) { const q = A.at(T); if (q.done && on) { A.again(S, T, o); return; } q.play = on; if (o && o.by === 'her') q.hers = clock(); keep(q); tell(T, on ? 'play' : 'pause', o); };
  A.again = function (S, T, o) { const q = A.at(T); q.t = 0; q.done = false; q.play = true; q.amb = {}; delete q.marks[q.p]; if (o && o.by === 'her') q.hers = clock(); keep(q); };
  A.seek = function (T, t) { const q = A.at(T); q.t = clamp(t, 0, A.long(q.p) - 0.05); q.done = false; q.amb = {}; keep(q); };
  // o.id: this film. Without it: the one that is on now
  A.mark = (T, id) => { const q = A.at(T), p = id || q.p, t = q.marks[p]; return t && A.get(p) ? { p, t } : null; };
  A.resume = function (S, T, id, o) { const m = A.mark(T, id); if (!m) return false; delete A.at(T).marks[m.p]; A.put(S, T, m.p, Object.assign({}, o, { t: Math.max(0, m.t - 1.5) })); delete A.at(T).marks[m.p]; keep(A.at(T)); return true; };
  A.volume = function (T, v) { const q = A.at(T); q.vol = clamp(Math.round(v * 20) / 20, 0, 1); keep(q); };

  // js/ui/remote.js and js/themes/moments.js want to know. fn(T, what, o)
  const ears = []; A.on = fn => ears.push(fn);
  const tell = (T, what, o) => { for (const fn of ears) try { fn(T, what, o || {}); } catch (e) { console.error(e); } };

  /* ---------- Every picture ---------- */

  const across = (S, T) => WOL.RoomKit.across(S, T.x, T.z);
  // One number per picture: while it stays the same nothing is painted again
  A.frame = function (S, T, t) {
    const q = A.at(T), on = A.lit(S, T); if (!on && !q.fx) return 'off'; const f = T.it.fps || 12; if (q.fx) return 'x' + Math.floor(t * 24); if (q.done) return 'i' + Math.floor(t * f); return (q.play ? 'p' : 's' + (q.kind === 'sheet' ? Math.floor(t * 4) : TUBE(q.kind) ? Math.floor(t * 3) : 0)) + q.p + Math.floor(q.t * f);
  };
  function tick(S, dt) {
    let dim = 1; for (const T of A.screens(S)) {
      const q = A.at(T), on = A.lit(S, T), s = A.get(q.p), film = s.kind === 'film'; if (q.fx && (q.fx.t += dt) > (q.fx.kind === 'zap' ? 0.85 : q.fx.kind === 'on' ? 0.95 : 0.6)) q.fx = null; if (!on) { q.quiet = 1; continue; }
      if (q.on !== on) q.on = on;                                           // somebody else has switched it on
      const from = q.t; if (q.play && !q.done && !(q.fx && q.fx.kind === 'on')) {
        q.t += dt; q.dirty = true; if (film && q.t >= s.total) { q.t = s.total; q.done = true; q.wait = 0; leave(q); keep(q); tell(T, 'end'); } else sounds(S, q, T, s, from, q.t);
        if ((q.age += dt) > 15) { q.age = 0; keep(q); q.dirty = false; }
      } else if (q.done && !CINE(q.kind) && (q.wait = (q.wait || 0) + dt) > 7) A.put(S, T, q.ch);           // the television goes back to its channel
      // What falls into the room follows the picture, slowly
      const L = Math.max(0.02, q.to[0] * 0.35 + q.to[1] * 0.5 + q.to[2] * 0.15), m = Math.max(q.to[0], q.to[1], q.to[2], 0.05), k = damp(1.7, dt), v = (CINE(q.kind) ? 0.6 : 0.42) + 1.1 * L; for (let i = 0; i < 3; i++) q.c[i] += (clamp(q.to[i] / m, 0.16, 1) * v - q.c[i]) * k;
      if (!S.still && !S.hush) dim = Math.min(dim, !film ? 1 : (q.done || q.t > s.total - END + 1.5) ? 1 : !q.play ? 0.62 : q.kind === 'cinema' ? 0.2 : q.kind === 'sheet' ? 0.36 : 0.72);
    }
    const N = S.now; N.dim = N.dim === undefined ? dim : N.dim + (dim - N.dim) * damp(dim > N.dim ? 0.9 : 0.75, dt);
  }

  /* ---------- Sound ----------
     Everything is made by js/ui/ambient-sound.js. In a scene:
       snd: [[second, name, power, more]]        amb: [[name, every, to, power, more]]
     and a film has music: { beat, root, chords, tune } of our own. */

  A.hush = S => { if (S.music && S.music.playing) return 'music'; const a = typeof AmbientSound !== 'undefined' && AmbientSound.state; return a && (a.muted || a.level === 0) ? 'mute' : ''; };
  function hear(S, q, T, name, power, more) { if (S.tiny || q.vol <= 0 || A.hush(S)) return; S.sound(name, Object.assign({ x: 0.5 + (across(S, T) - 0.5) * 0.7 }, more, { power: 1, gain: q.vol * (power === undefined ? 1 : power) })); }
  function sounds(S, q, T, s, a, b) {
    if (q.vol <= 0 || A.hush(S)) return; const { p, i, t } = partAt(s, b), was = t - (b - a); if (q.part !== i) { q.part = i; q.amb = {}; }
    if (p.snd) for (const [at, name, power, more] of p.snd) if (at > was && at <= t) hear(S, q, T, name, power, more);
    if (p.amb) p.amb.forEach(([name, every, to, power, more], n) => { if (q.amb[n] === undefined) q.amb[n] = 0.2 + S.rand() * 0.6; if ((q.amb[n] -= b - a) <= 0) { q.amb[n] = every + S.rand() * (to - every); hear(S, q, T, name, power, more); } });
    if (s.notes) for (const n of s.notes(a, b)) hear(S, q, T, n.on || 'piano', n.power, { n: n.n, wait: n.wait });
    const M = s.music; if (M && !p.silent) {
      const B = M.beat, i0 = Math.floor(a / B), i1 = Math.floor(b / B); if (i1 > i0) {
        const j = i1, bar = Math.floor(j / 4), ch = M.chords[bar % M.chords.length], at = j % 4, low = [0, 2, 1, 2][at], g = p.soft || 1; hear(S, q, T, M.voice || 'piano', (at ? 0.2 : 0.3) * g, { n: M.root - 12 + ch[low] });
        const m = M.tune[j % M.tune.length]; if (m !== null && m !== undefined) hear(S, q, T, M.lead || 'piano', 0.42 * g, { n: M.root + m });
      }
    }
  }

  /* ---------- Who would like what ---------- */

  const seen = [];
  A.pick = function (S, T, who, kind) {
    const h = S.hour ? S.hour() : 20, q = A.at(T), l = A.list(kind || (CINE(q.kind) ? 'film' : undefined)).filter(s => s.id !== 'nieve'), w = l.map(s => { let v = s.like === undefined ? 1 : s.like; if (s.kind === 'film') v *= CINE(q.kind) ? 1 : h >= 19 || h < 1 ? 0.8 : 0.12; for (const [a, b, k] of s.hours || []) if (a <= b ? h >= a && h < b : h >= a || h < b) v *= k; if (who && s.taste && s.taste[who]) v *= s.taste[who]; if (s.id === q.p || seen.includes(s.id)) v *= 0.02; return v; });
    let n = w.reduce((a, b) => a + b, 0) * S.rand(); for (let i = 0; i < l.length; i++) if ((n -= w[i]) <= 0) { seen.push(l[i].id); if (seen.length > 3) seen.shift(); return l[i].id; } return l[0].id;
  };
  // Is somebody allowed to change it? Not for ten minutes after she did
  A.free = (S, T) => clock() - A.at(T).hers > 600;

  /* ---------- Posters ---------- */

  A.poster = function (c, w, h, id) {
    const s = A.get(id), P = pen; if (!s) return; c.save(); c.lineCap = c.lineJoin = 'round'; if (s.posterItem && WOL.ItemArt.art(s.posterItem)) { c.scale(w / 58, h / 82); WOL.ItemArt.art(s.posterItem)(c, 58, 82, {}); c.restore(); return; }
    c.fillStyle = '#5a3a34'; c.fillRect(0, 0, w, h); c.beginPath(); c.rect(w * 0.05, h * 0.036, w * 0.9, h * 0.928); c.clip(); const k = h / 100; c.scale(k, k); c.translate(w / k / 2, 0); P.set(c, w / k, null); P.t = P.T = 3; P.u = 0.5; P.narrow = true; s.poster(P); c.restore();
  };

  /* ---------- On the clock of the stage ---------- */

  let was = null, room = '';
  function update(S) {
    const here = S.cabin && S.things && !S.tiny ? S : null, name = here ? home() : ''; if (was && (here !== was || name !== room)) { for (const q of Q.values()) leaveRoom(q); keepAll(); } was = here; room = name; if (!here || S.map || !A.screens(S).length && !(S.now && S.now.dim < 1)) return; tick(S, S.dt);
  }
  const leaveRoom = q => { q.fx = null; q.part = -1; };
  // The weather out there, for the channel that tells it
  A.weather = 'love-snow';
  if (root.Weather || typeof Weather !== 'undefined') {
    const W = Weather; W.overlays.push({ update }); const note = id => { if (id && id !== 'cabin') A.weather = id; }; if (W.onChange) W.onChange(o => note(typeof o === 'string' ? o : o && o.id)); if (W.scene && W.scene.S) note(W.scene.S.id);
  }
  if (typeof GameState !== 'undefined') GameState.on('screens', () => { Q.clear(); if (was && was.things) { met.delete(was.off); A.meet(was); WOL.RoomKit.refresh(was); } });
  const now = () => { keepAll(); if (typeof SaveFile !== 'undefined') SaveFile.flush(); };
  window.addEventListener('pagehide', now); document.addEventListener('visibilitychange', () => { if (document.hidden) now(); });
  A.Q = Q;
})(typeof window !== 'undefined' ? window : globalThis);
