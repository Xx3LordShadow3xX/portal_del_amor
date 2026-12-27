/* ========================================
   ENGINE / SHOWS ART
   What the programmes on the televisions and the films in the two cinemas are
   made of: skies, seas, animals, props, camera, timing. The programmes
   themselves: js/data/shows.js and js/data/films.js. Who plays them, on which
   screen: js/engine/shows.js.

   A scene is drawn with a pen P on a stage of its own, whatever the screen is
   like: 100 units high, P.W wide (120 on an old set, about 180 in the cinema),
   x = 0 in the middle, P.L the left edge, P.R the right one, y = 0 at the top.
   In the room a screen is only 20 to 90 characters wide. So: big shapes, a
   clear outline, few things at a time. A line needs 3 units, an eye 3.

     P.t, P.u    seconds since the scene began, and 0..1 through it. P.T: of the whole programme
     P.k(a, b)   0..1 between the seconds a and b, softly. P.lin(a, b): evenly
     P.key([[0, 10], [2, 30], ...])     a value that is led from one to the next
     P.hop(a, long, high)     up and down again, once. P.pop(a): from nothing to 1, with a bounce
     P.sin(speed, size, shift)          for everything that breathes
     P.cam(x, y, zoom, fn)    fn is seen from close by, with x, y in the middle
     P.at(x, y, size, fn, turn, flip)   fn draws around 0, 0
   Everything else is below, each with one line of its own.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp, Noise } = WOL, B = () => WOL.ItemArt.brush, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  const ease = u => u * u * (3 - 2 * u), far = 90, INK = '#2a1830', hash = (a, b) => Noise.hash2(a, b || 0);
  let tone, fade, grad, ball, oval, shape, line, bend, flat, box, heart, star, halo;
  const brushes = () => { if (!tone) ({ tone, fade, grad, ball, oval, shape, line, bend, flat, box, heart, star, halo } = B()); };

  class Pen {
    set(c, W, words) { brushes(); this.c = c; this.W = W; this.L = -W / 2; this.R = W / 2; this.t = this.T = this.u = 0; this.words = words || []; this.zoom = 1; return this; }

    /* ---------- Time ---------- */

    lin(a, b) { return clamp((this.t - a) / (b - a), 0, 1); }
    k(a, b) { return ease(this.lin(a, b)); }
    key(l) { const t = this.t; if (t <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (t < l[i][0]) return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * ease((t - l[i - 1][0]) / (l[i][0] - l[i - 1][0])); return l[l.length - 1][1]; }
    hop(a, long, high) { const u = (this.t - a) / long; return u <= 0 || u >= 1 ? 0 : 4 * u * (1 - u) * high; }
    pop(a, long) { const u = clamp((this.t - a) / (long || 0.7), 0, 1); return u <= 0 ? 0 : 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2); }
    sin(speed, size, shift) { return sin(this.T * speed + (shift || 0)) * (size === undefined ? 1 : size); }
    between(a, b) { return this.t >= a && this.t < b; }

    /* ---------- Where ---------- */

    cam(x, y, z, fn) { const c = this.c, was = this.zoom; c.save(); c.translate(0, 50); c.scale(z, z); c.translate(-x, -y); this.zoom = was * z; fn(this); this.zoom = was; c.restore(); }
    at(x, y, s, fn, turn, flip) { const c = this.c; c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(flip ? -s : s, s); fn(this); c.restore(); }
    alpha(a, fn) { const c = this.c, was = c.globalAlpha; if (a <= 0.01) return; c.globalAlpha = was * Math.min(1, a); fn(this); c.globalAlpha = was; }

    /* ---------- Simple shapes ---------- */

    oval(x, y, rx, ry, col, turn) { oval(this.c, x, y, rx, ry === undefined ? rx : ry, col, turn); }
    ball(x, y, r, col, ry, k) { ball(this.c, x, y, r, ry || r, col, k); }
    box(x, y, w, h, col, r, k) { box(this.c, x, y, w, h, r === undefined ? 2 : r, col, k); }
    flat(x, y, w, h, col, r) { flat(this.c, x, y, w, h, col, r); }
    shape(col, ...p) { shape(this.c, col, ...p); }
    line(w, col, ...p) { line(this.c, w, col, ...p); }
    bend(w, col, ...p) { bend(this.c, w, col, ...p); }
    heart(x, y, s, col, a) { this.alpha(a === undefined ? 1 : a, () => heart(this.c, x, y, s, col || '#ff6f98')); }
    star(x, y, r, col, turn) { star(this.c, x, y, r, col || '#ffe08a', 5, 0.48, turn); }
    glow(x, y, r, col, a) { if (a > 0.01) halo(this.c, x, y, r, col, a); }
    tone(col, k) { brushes(); return tone(col, k); }

    /* ---------- Sky ---------- */

    sky(...cols) { const c = this.c; c.fillStyle = grad(c, 0, 0, 0, 100, ...cols); c.fillRect(this.L - far, -far, this.W + far * 2, 100 + far * 2); }
    // o.y: down to where, o.a: how bright, o.drift: units per second
    stars(n, o) {
      o = o || {}; const c = this.c, w = this.W + 40, h = o.y || 70;
      for (let i = 0; i < n; i++) { const x = this.L - 20 + ((hash(i, 3) * w + (o.drift || 0) * this.T) % w + w) % w, y = hash(i, 7) * h, big = hash(i, 11) > 0.72, a = (0.5 + 0.4 * sin(this.T * (0.7 + hash(i, 5)) + i * 2.1)) * (o.a === undefined ? 1 : o.a), r = big ? 1.7 : 1.1; c.fillStyle = 'rgba(255,246,216,' + a.toFixed(3) + ')'; c.fillRect(x - r, y - r, r * 2, r * 2); }
    }
    // A star that falls: at second a of the scene
    falling(a, x, y, len, col) { const u = (this.t - a) / 1.3; if (u <= 0 || u >= 1) return; const X = x + u * len, Y = y + u * len * 0.42, k = sin(u * Math.PI); this.alpha(k, () => { this.line(2.2, fade(col || '#fff3c8', 0.6), [X - len * 0.28, Y - len * 0.118], [X, Y]); this.star(X, Y, 4.4, col || '#fff6d8', u * 4); }); }
    moon(x, y, r, o) {
      o = o || {}; if (o.glow !== 0) this.glow(x, y, r * 2.3, '#fff0c0', o.glow || 0.4); this.ball(x, y, r, o.col || '#fff0c2', r, 0.5);
      for (const [a, b, q] of [[-0.45, -0.4, 0.16], [0.5, -0.12, 0.2], [0.1, 0.62, 0.15], [-0.6, 0.3, 0.1]]) this.oval(x + a * r, y + b * r, q * r, q * r * 0.8, 'rgba(206,176,124,.45)');
      if (o.mood) this.face(x + (o.turn || 0) * r * 0.2, y + r * 0.08, r * 0.9, o);
    }
    sun(x, y, r, o) {
      o = o || {}; this.glow(x, y, r * 2.8, o.col || '#ffd46a', 0.5);
      if (o.rays !== 0) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + this.T * 0.12, q = r * (1.5 + 0.1 * sin(this.T * 1.6 + i * 2)); this.line(r * 0.17, o.col || '#ffc94e', [x + cos(a) * r * 1.2, y + sin(a) * r * 1.2], [x + cos(a) * q, y + sin(a) * q]); }
      this.ball(x, y, r, o.col || '#ffd45a', r, 0.5); if (o.mood) this.face(x, y + r * 0.06, r * 0.9, Object.assign({ cheek: '#ff9a5a' }, o));
    }
    // A cloud, with a face if it has a mood. s: how wide, about
    cloud(x, y, s, col, o) {
      o = o || {}; col = col || '#ffffff'; const c = this.c, dark = tone(col, -0.26), puffs = [[-0.34, 0.06, 0.17], [-0.16, -0.08, 0.22], [0.1, -0.13, 0.25], [0.32, 0.03, 0.18], [0, 0.08, 0.25]], q = 1 + 0.02 * sin(this.T * 1.4 + x); c.save(); c.translate(x, y); c.scale(q * (o.wide || 1), (2 - q) * (o.high || 1));
      if (o.edge !== 0) { for (const [a, b, r] of puffs) this.oval(a * s, b * s + 0.02 * s, r * s + 1.3, r * s * 0.86 + 1.3, o.edge || dark); this.flat(-0.42 * s, 0.08 * s, 0.84 * s, 0.17 * s, o.edge || dark, 0.085 * s); }
      this.flat(-0.42 * s, 0.05 * s, 0.84 * s, 0.17 * s, dark, 0.085 * s); for (const [a, b, r] of puffs) ball(c, a * s, b * s, r * s, r * s * 0.86, col, o.flat ? 0.2 : 0.45);
      if (o.mood) this.face(0.02 * s, 0.02 * s, s * 0.26, o); c.restore();
    }

    /* ---------- Land and sea ---------- */

    // A soft line of hills, filled downwards. o: seed, scroll, wide (of one hill)
    hills(y, high, col, o) {
      o = o || {}; const c = this.c, w = o.wide || 60; c.fillStyle = o.low ? grad(c, 0, y - high, 0, 100, col, o.low) : col; c.beginPath(); c.moveTo(this.L - far, 100 + far); for (let x = this.L - far; x <= this.R + far; x += 4) { const q = (x + (o.scroll || 0)) / w + (o.seed || 0) * 7.3; c.lineTo(x, y - high * (0.5 + 0.5 * sin(q * 2.1) * 0.6 + 0.2 * sin(q * 4.7 + 1))); } c.lineTo(this.R + far, 100 + far); c.fill();
    }
    peaks(y, high, col, o) {
      o = o || {}; const w = o.wide || 46, s = o.scroll || 0, i0 = Math.floor((this.L - far + s) / w), i1 = Math.ceil((this.R + far + s) / w); for (let i = i0; i <= i1; i++) { const x = i * w - s, h = high * (0.65 + 0.35 * hash(i & 255, o.seed || 1)), q = w * 0.72; this.shape(col, [x - q, y], [x, y - h], [x + q, y]); this.shape(tone(col, -0.2), [x, y - h], [x + q, y], [x + q * 0.2, y]); if (o.snow) this.shape(o.snow === 1 ? '#fbf4ff' : o.snow, [x - q * 0.3, y - h * 0.7], [x, y - h], [x + q * 0.3, y - h * 0.7], [x + q * 0.1, y - h * 0.62], [x - q * 0.08, y - h * 0.72]); } this.flat(this.L - far, y - 0.5, this.W + far * 2, 100, o.foot || col);
    }
    sea(y, top, low, o) {
      o = o || {}; const c = this.c; c.fillStyle = grad(c, 0, y, 0, 100, top, low); c.fillRect(this.L - far, y, this.W + far * 2, 100 + far); const g = o.glint === undefined ? 0.4 : o.glint, n = 6;
      if (g) for (let r = 0; r < n; r++) for (let i = 0; i < 8; i++) { const w = this.W + 40, x = this.L - 20 + ((i * w / 8 + r * 23 + (o.flow || 0) * this.T * (1 + r * 0.3) + 4 * sin(this.T * 0.8 + r * 1.3)) % w + w) % w, Y = y + 4 + (100 - y) * Math.pow(r / n, 1.2); this.line(1.5 + r * 0.25, fade(o.light || '#fff1d8', g * (1 - r * 0.1)), [x, Y], [x + 9 + r * 2, Y]); }
    }
    // One long wave with everything below it
    wave(y, col, o) { o = o || {}; const c = this.c, a = o.high || 3, w = o.wide || 34, s = this.T * (o.speed || 9); c.fillStyle = o.low ? grad(c, 0, y, 0, 100, col, o.low) : col; c.beginPath(); c.moveTo(this.L - far, 100 + far); for (let x = this.L - far; x <= this.R + far; x += 3) c.lineTo(x, y + a * sin((x + s) / w * TAU + (o.shift || 0)) + a * 0.3 * sin((x + s * 1.7) / w * 9)); c.lineTo(this.R + far, 100 + far); c.fill(); }
    ground(y, col, low) { const c = this.c; c.fillStyle = grad(c, 0, y, 0, 100, col, low || tone(col, -0.3)); c.fillRect(this.L - far, y, this.W + far * 2, 100 + far); }
    grass(y, col, n, o) { o = o || {}; for (let i = 0; i < n; i++) { const w = this.W + 30, x = this.L - 15 + (((hash(i, 21) * w - (o.scroll || 0)) % w) + w) % w, h = (o.high || 7) * (0.6 + 0.6 * hash(i, 23)), l = sin(this.T * 1.3 + x * 0.1) * 1.6; for (const d of [-2, 0, 2]) this.bend(1.9, tone(col, d * 0.09), x, y, x + d * 0.6, y - h * 0.6, x + d * 1.4 + l, y - h * (d ? 0.8 : 1.1)); } }
    pine(x, y, s, col, o) { o = o || {}; col = col || '#2f5f52'; this.flat(x - s * 0.05, y - s * 0.16, s * 0.1, s * 0.18, '#5a3a34'); for (let i = 0; i < 3; i++) { const w = s * (0.34 - i * 0.075), b = y - s * (0.12 + i * 0.25), l = sin(this.T * 0.9 + x) * i * 0.5; this.shape(tone(col, -0.22), [x - w, b], [x + l, b - s * 0.42], [x + w, b]); this.shape(tone(col, 0.05 + i * 0.05), [x - w, b], [x + l, b - s * 0.42], [x + w * 0.16, b]); if (o.snow) this.shape('#f4f7ff', [x - w * 0.62, b - s * 0.16], [x + l, b - s * 0.42], [x + w * 0.5, b - s * 0.18], [x + w * 0.1, b - s * 0.24], [x - w * 0.2, b - s * 0.15]); } }
    tree(x, y, s, col, o) { o = o || {}; col = col || '#6fa552'; const l = sin(this.T * 0.8 + x) * s * 0.012, bark = o.bark || '#7a4e38'; this.shape(bark, [x - s * 0.055, y], [x - s * 0.035, y - s * 0.5], [x + s * 0.035, y - s * 0.5], [x + s * 0.06, y]); this.bend(s * 0.04, bark, x, y - s * 0.36, x + s * 0.1, y - s * 0.44, x + s * 0.17, y - s * 0.56); if (o.bare) return; for (const [a, b, r] of [[-0.18, 0.55, 0.17], [0.18, 0.57, 0.17], [0, 0.72, 0.22], [0.02, 0.52, 0.18]]) ball(this.c, x + a * s + l, y - b * s, r * s, r * s * 0.9, tone(col, a * 0.5), 0.55); if (o.fruit) for (let i = 0; i < 6; i++) this.oval(x + (hash(i, 31) - 0.5) * 0.52 * s + l, y - (0.5 + hash(i, 37) * 0.32) * s, s * 0.032, s * 0.032, o.fruit); }
    // grow: 0..1 out of the ground
    flower(x, y, s, col, o) {
      o = o || {}; const g = o.grow === undefined ? 1 : o.grow; if (g <= 0) return; const l = sin(this.T * 1.1 + x * 0.3) * s * 0.05 * g + (o.lean || 0), h = s * 0.72 * g, X = x + l, Y = y - h, r = s * 0.27 * clamp((g - 0.45) / 0.55, 0, 1); this.bend(Math.max(1.6, s * 0.05), o.stem || '#5f9a4c', x, y, x - l * 0.4, y - h * 0.5, X, Y); if (g > 0.3) for (const d of [-1, 1]) this.oval(x + d * s * 0.11 * g, y - h * (d > 0 ? 0.34 : 0.46), s * 0.12 * g, s * 0.055 * g, d > 0 ? '#79b45a' : '#5f9a4c', -d * 0.6);
      if (r > 0.4) { const n = o.petals || 7; for (let i = 0; i < n; i++) { const a = i / n * TAU + (o.turn || 0); this.oval(X + cos(a) * r * 0.68, Y + sin(a) * r * 0.68, r * 0.5, r * 0.33, tone(col || '#ffb3c8', 0.16 * sin(a + 2.4)), a); } this.ball(X, Y, r * 0.46, o.eye || '#ffd45a'); if (o.mood) this.face(X, Y + r * 0.05, r * 0.62, o); }
    }
    bush(x, y, s, col) { for (const [a, b, r] of [[-0.3, 0.16, 0.22], [0.3, 0.16, 0.22], [0, 0.26, 0.3]]) ball(this.c, x + a * s, y - b * s, r * s, r * s * 0.85, col || '#5f9a55', 0.5); }

    /* ---------- What people build ---------- */

    house(x, y, s, o) {
      o = o || {}; const w = s * 0.5, wall = o.wall || '#f0d6b0', roof = o.roof || '#b8505a', lit = o.lit === undefined ? 1 : o.lit; if (o.smoke !== 0) { this.flat(x + w * 0.42, y - s * 0.98, s * 0.11, s * 0.28, tone(roof, -0.3)); if (o.smoke) this.smoke(x + w * 0.42 + s * 0.055, y - s, s * 0.36, o.smoke); }
      if (lit > 0.05) this.glow(x, y - s * 0.3, s * 0.72, '#ffca78', 0.24 * lit); this.box(x - w, y - s * 0.52, w * 2, s * 0.52, wall, 1); this.shape(roof, [x - w * 1.22, y - s * 0.48], [x - w * 0.72, y - s * 0.92], [x + w * 0.72, y - s * 0.92], [x + w * 1.22, y - s * 0.48]); this.flat(x - w * 1.22, y - s * 0.52, w * 2.44, s * 0.06, tone(roof, -0.35)); if (o.snow) this.shape('#f6f8ff', [x - w * 1.24, y - s * 0.55], [x - w * 0.74, y - s * 0.97], [x + w * 0.74, y - s * 0.97], [x + w * 1.24, y - s * 0.55], [x + w * 0.6, y - s * 0.66], [x, y - s * 0.6], [x - w * 0.6, y - s * 0.67]);
      this.flat(x - s * 0.08, y - s * 0.3, s * 0.17, s * 0.3, o.door || '#7a4a38', s * 0.05); for (const d of [-0.62, 0.66]) { const X = x + d * w; this.flat(X - s * 0.1, y - s * 0.38, s * 0.2, s * 0.17, tone(wall, -0.5), 1); this.flat(X - s * 0.08, y - s * 0.36, s * 0.16, s * 0.13, lit > 0.5 ? '#ffe08a' : lit > 0.05 ? '#d8a868' : '#4a4a6a', 0.5); }
    }
    // ang: where the light points (0 = to the right), lit 0..1
    lighthouse(x, y, s, o) {
      o = o || {}; const lit = o.lit === undefined ? 1 : o.lit, top = y - s * 0.86, w = s * 0.13; if (lit > 0.02 && o.ang !== undefined) for (const d of [0, Math.PI]) this.beam(x, top, o.ang + d, 0.16, 210, '#fff0b4', 0.42 * lit);
      this.shape('#f8ece0', [x - w, y], [x - w * 0.66, top + s * 0.08], [x + w * 0.66, top + s * 0.08], [x + w, y]); for (const [a, b] of [[0.12, 0.3], [0.5, 0.68]]) { const q = v => w * (1 - 0.34 * v / 0.78); this.shape('#d0505c', [x - q(a), y - s * a], [x - q(b), y - s * b], [x + q(b), y - s * b], [x + q(a), y - s * a]); } this.shape('rgba(60,20,60,.22)', [x + w * 0.3, y], [x + w * 0.2, top + s * 0.08], [x + w * 0.66, top + s * 0.08], [x + w, y]);
      this.flat(x - w * 1.05, top + s * 0.055, w * 2.1, s * 0.035, '#4a3450', 1); this.flat(x - w * 0.6, top - s * 0.06, w * 1.2, s * 0.12, lit > 0.3 ? '#fff2b0' : '#5a5a78'); this.shape('#c04452', [x - w * 0.85, top - s * 0.05], [x, top - s * 0.17], [x + w * 0.85, top - s * 0.05]); if (lit > 0.02) this.glow(x, top, s * 0.3, '#ffe69a', 0.75 * lit); if (o.window !== 0) this.flat(x - w * 0.24, y - s * 0.4, w * 0.48, s * 0.09, o.window || '#ffd88a', 1); this.flat(x - w * 0.36, y - s * 0.13, w * 0.72, s * 0.13, '#6a4038', w * 0.3);
    }
    beam(x, y, a, wide, len, col, k) { const c = this.c, g = c.createLinearGradient(x, y, x + cos(a) * len, y + sin(a) * len); g.addColorStop(0, fade(col, k)); g.addColorStop(1, fade(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a - wide) * len, y + sin(a - wide) * len); c.lineTo(x + cos(a + wide) * len, y + sin(a + wide) * len); c.closePath(); c.fill(); }
    boat(x, y, s, o) {
      o = o || {}; const h = o.hull || '#8a4438'; this.at(x, y, s / 40, () => { if (o.sail !== 0) { this.line(2.4, '#4a2c30', [0, -34], [0, 0]); this.shape(tone(o.sail || '#fff2e0', -0.12), [2, -33], [2, -7], [19, -7]); this.shape(o.sail || '#fff2e0', [2, -33], [2, -7], [15, -7]); this.shape(o.jib || '#ff9aae', [-2, -29], [-2, -7], [-14, -7]); } if (o.crew) o.crew(this); this.shape(tone(h, -0.45), [-21, -6], [21, -6], [14, 8], [-13, 8]); this.shape(h, [-19, -5], [19, -5], [12.5, 6], [-11.5, 6]); this.flat(-21, -7.5, 42, 3.4, tone(h, 0.4), 1.5); }, o.tilt || 0, o.flip);
    }
    rocket(x, y, s, o) {
      o = o || {}; this.at(x, y, s / 60, () => { const f = o.fire || 0, q = 0.85 + 0.15 * sin(this.T * 17); if (f > 0.02) { this.glow(0, 34, 26 * f, '#ffb050', 0.7); this.shape('#ff9a3c', [-9, 24], [0, 24 + 28 * f * q], [9, 24]); this.shape('#fff0b4', [-5, 24], [0, 24 + 16 * f * q], [5, 24]); }
        for (const d of [-1, 1]) this.shape(d < 0 ? '#e0566e' : '#a83650', [d * 9, 6], [d * 23, 27], [d * 9, 23]); const c = this.c; for (const [e, col] of [[1.6, INK], [0, 0]]) { c.fillStyle = col || grad(c, -12, 0, 12, 0, '#fffaf0', '#e8d8dc', '#a890b0'); c.beginPath(); c.moveTo(0, -34 - e * 1.4); c.bezierCurveTo(17 + e, -14, 15 + e, 10, 10 + e, 25 + e); c.lineTo(-10 - e, 25 + e); c.bezierCurveTo(-15 - e, 10, -17 - e, -14, 0, -34 - e * 1.4); c.fill(); }
        this.shape('#e0566e', [-8.6, -18], [0, -34], [8.6, -18], [0, -15]); this.oval(0, -3, 9.4, 9.4, '#6a4a60'); this.oval(0, -3, 7.6, 7.6, '#8fc8ee'); if (o.in) { c.save(); c.beginPath(); c.arc(0, -3, 7.6, 0, TAU); c.clip(); o.in(this); c.restore(); } this.oval(-3, -6, 2.4, 1.6, 'rgba(255,255,255,.7)', -0.6); if (o.patch !== 0) heart(c, 0, 14, 4, '#ff6f98'); }, o.turn || 0);
    }
    umbrella(x, y, s, col, o) { o = o || {}; this.at(x, y, s / 40, () => { const c = this.c; this.line(2.2, '#5a3a40', [0, -36], [0, -2]); this.bend(2.2, '#5a3a40', 0, -2, 0, 3, 5, 1); for (const [e, k] of [[1.4, INK], [0, col]]) { c.fillStyle = k; c.beginPath(); c.arc(0, -22, 21 + e, Math.PI, 0); for (let i = 0; i < 4; i++) c.quadraticCurveTo(21 - i * 10.5 - 5.25, -27, 21 - (i + 1) * 10.5, -22 + (e ? 1 : 0)); c.fill(); } this.shape(tone(col, 0.35), [0, -43], [-10.5, -23], [0, -24.5]); }, o.turn || 0); }
    balloon(x, y, s, col, o) { o = o || {}; this.bend(1.3, o.string || '#6a4a5a', x, y + s, x + 3 * sin(this.T + x), y + s * 1.5, x + (o.dx || 0), y + s * (o.long || 2.4)); this.oval(x, y, s * 0.8 + 1.1, s + 1.1, tone(col, -0.5)); this.ball(x, y, s * 0.8, col, s, 0.7); this.oval(x - s * 0.28, y - s * 0.4, s * 0.14, s * 0.22, 'rgba(255,255,255,.6)', 0.4); }
    lantern(x, y, s, lit, col) { col = col || '#ffca78'; if (lit > 0.02) this.glow(x, y, s * 1.5, col, 0.6 * lit); this.bend(1.6, '#4a3450', x - s * 0.2, y - s * 0.4, x, y - s * 0.78, x + s * 0.2, y - s * 0.4); this.flat(x - s * 0.26, y - s * 0.38, s * 0.52, s * 0.76, '#4a3450', s * 0.1); this.flat(x - s * 0.17, y - s * 0.26, s * 0.34, s * 0.5, lit > 0.3 ? tone(col, 0.45) : '#6a6a88', s * 0.06); }
    candle(x, y, s, lit) { this.flat(x - s * 0.13, y - s * 0.6, s * 0.26, s * 0.6, '#fff4e0', 1); this.flat(x - s * 0.28, y - s * 0.08, s * 0.56, s * 0.1, '#d9a94f', 1); if (lit !== 0) { const l = 0.06 * s * sin(this.T * 5), q = 1 + 0.08 * sin(this.T * 7.3); this.glow(x, y - s * 0.8, s * 1.1 * (lit || 1), '#ffb050', 0.6); this.oval(x + l * 0.4, y - s * 0.78, s * 0.11, s * 0.2 * q, '#ff9a3c'); this.oval(x + l * 0.3, y - s * 0.72, s * 0.06, s * 0.11, '#fff0b4'); } }
    cup(x, y, s, col, o) { o = o || {}; col = col || '#e8788c'; if (o.steam !== 0) this.steam(x, y - s * 0.62, s * 0.7, o.steam || 1); this.oval(x + s * 0.4, y - s * 0.3, s * 0.18, s * 0.18, tone(col, -0.3)); this.oval(x + s * 0.4, y - s * 0.3, s * 0.09, s * 0.09, o.hole || tone(col, -0.6)); this.flat(x - s * 0.4, y - s * 0.6, s * 0.8, s * 0.6, tone(col, -0.45), s * 0.14); this.box(x - s * 0.36, y - s * 0.58, s * 0.72, s * 0.55, col, s * 0.12); this.oval(x, y - s * 0.57, s * 0.36, s * 0.09, o.in || '#6a3a2c'); if (o.cream) this.oval(x, y - s * 0.6, s * 0.25, s * 0.12, '#fff6ea'); if (o.mood) this.face(x, y - s * 0.3, s * 0.3, o); }
    pot(x, y, s, col, o) { o = o || {}; col = col || '#d85a4e'; const c = this.c; for (const d of [-1, 1]) this.oval(x + d * s * 0.56, y - s * 0.34, s * 0.11, s * 0.06, tone(col, -0.45)); this.flat(x - s * 0.53, y - s * 0.55, s * 1.06, s * 0.57, tone(col, -0.5), s * 0.16); this.box(x - s * 0.49, y - s * 0.54, s * 0.98, s * 0.53, col, s * 0.14); this.oval(x, y - s * 0.53, s * 0.5, s * 0.09, tone(col, 0.35)); this.oval(x, y - s * 0.53, s * 0.43, s * 0.07, o.in || '#f0a848'); }
    letter(x, y, s, o) { o = o || {}; this.at(x, y, s / 30, () => { this.flat(-16, -11, 32, 22, tone('#fff4e0', -0.45), 2); this.flat(-15, -10, 30, 20, '#fff4e0', 1.5); this.line(1.6, '#d8b898', [-14, -9], [0, 3], [14, -9]); heart(this.c, 0, 1.6, 4.6, '#e8486e'); }, o.turn || 0); }
    telescope(x, y, s, up) { this.line(2.4, '#6a4a3a', [x, y - s * 0.5], [x - s * 0.22, y]); this.line(2.4, '#5a3a30', [x, y - s * 0.5], [x + s * 0.22, y]); this.line(2.4, '#7a5a44', [x, y - s * 0.5], [x, y]); this.at(x, y - s * 0.52, s / 40, () => { this.flat(-17, -4.6, 22, 9.2, INK, 2); this.flat(4, -6.2, 18, 12.4, INK, 2); this.flat(-16, -3.6, 21, 7.2, '#d9a94f', 1.5); this.flat(5, -5.2, 16, 10.4, '#c8586a', 1.5); this.flat(5, -4, 16, 2.6, '#f0a0a8', 1); this.flat(-20, -2.6, 5, 5.2, '#4a3450', 1); }, -(up === undefined ? 0.7 : up)); }
    castle(x, y, s, col, o) { o = o || {}; col = col || '#e8c27a'; const g = o.grow === undefined ? 1 : o.grow, T = (X, w, h) => { const q = h * clamp(g * 1.4, 0, 1), k = tone(col, -0.42); this.flat(X - w / 2 - 1, y - q - 1, w + 2, q + 1, k); this.box(X - w / 2, y - q, w, q, col, 0.5, 0.8); if (g > 0.7) for (let i = 0; i < 3; i++) this.flat(X - w / 2 + i * w * 0.375, y - q - s * 0.06, w * 0.25, s * 0.07, col); }; if (g <= 0) return; T(x - s * 0.34, s * 0.24, s * 0.5); T(x + s * 0.34, s * 0.24, s * 0.5); T(x, s * 0.52, s * 0.4); T(x, s * 0.2, s * 0.74); if (g > 0.9) { this.flat(x - s * 0.07, y - s * 0.2, s * 0.14, s * 0.2, '#8a5a3c', s * 0.07); if (o.flag) { this.line(1.5, '#7a4a38', [x, y - s * 0.78], [x, y - s * 1.06]); this.shape(o.flag, [x, y - s * 1.06], [x + s * 0.2, y - s * (0.99 + 0.02 * sin(this.T * 4))], [x, y - s * 0.91]); } } }

    /* ---------- Weather and small lights ---------- */

    rain(n, o) { o = o || {}; const w = this.W + 40, v = o.speed || 95, s = o.wind === undefined ? -0.18 : o.wind; for (let i = 0; i < n; i++) { const y = ((hash(i, 41) * 130 + this.T * v * (0.8 + 0.4 * hash(i, 43))) % 130) - 15, x = this.L - 20 + ((hash(i, 47) * w + y * s) % w + w) % w; this.line(1.5, o.col || 'rgba(196,220,255,.6)', [x, y], [x + s * 9, y + 9]); } }
    snow(n, o) { o = o || {}; const w = this.W + 30, v = o.speed || 9, c = this.c; c.fillStyle = o.col || 'rgba(255,255,255,.92)'; for (let i = 0; i < n; i++) { const d = hash(i, 53), y = ((hash(i, 59) * 116 + this.T * v * (0.6 + d)) % 116) - 8, x = this.L - 15 + ((hash(i, 61) * w + 6 * sin(this.T * 0.7 + i) + (o.wind || 0) * this.T) % w + w) % w, r = (0.8 + d * 1.1) * (o.size || 1); c.fillRect(x - r, y - r, r * 2, r * 2); } }
    // Lights that wander. o: x0, x1, y0, y1, col, size, k (how many of them shine), to: fn(i) -> [x, y] with `go` 0..1
    flies(n, o) {
      o = o || {}; const x0 = o.x0 === undefined ? this.L : o.x0, x1 = o.x1 === undefined ? this.R : o.x1, y0 = o.y0 === undefined ? 20 : o.y0, y1 = o.y1 === undefined ? 90 : o.y1, t = this.T;
      for (let i = 0; i < n; i++) { let x = x0 + hash(i, 71) * (x1 - x0) + 9 * sin(t * 0.5 + i * 2.3) + 4 * sin(t * 1.1 + i), y = y0 + hash(i, 73) * (y1 - y0) + 6 * cos(t * 0.6 + i * 1.7); if (o.to) { const p = o.to(i), g = ease(clamp(o.go * 1.5 - 0.5 * hash(i, 79), 0, 1)); x += (p[0] - x) * g; y += (p[1] - y) * g; } const a = (0.55 + 0.45 * sin(t * 1.5 + i * 2.7)) * (o.k === undefined ? 1 : o.k), s = o.size || 2.2; if (a < 0.05) continue; this.glow(x, y, s * 3.4, o.col || '#ffe27a', 0.5 * a); this.oval(x, y, s * 0.62, s * 0.62, fade(o.core || '#fffbd0', Math.min(1, 0.3 + a))); }
    }
    bubbles(n, o) { o = o || {}; for (let i = 0; i < n; i++) { const u = (hash(i, 83) + this.T * (0.06 + 0.05 * hash(i, 89))) % 1, x = (o.x === undefined ? this.L + hash(i, 97) * this.W : o.x + (hash(i, 97) - 0.5) * (o.wide || 10)) + 3 * sin(this.T * 1.4 + i), y = (o.y || 104) - u * (o.high || 110), r = 1 + hash(i, 101) * 1.7; this.oval(x, y, r + 0.5, r + 0.5, 'rgba(255,255,255,.55)'); this.oval(x, y, r * 0.55, r * 0.55, o.in || 'rgba(90,170,200,.6)'); } }
    steam(x, y, h, k) { for (let i = 0; i < 4; i++) { const u = (this.T * 0.32 + i / 4) % 1; this.oval(x + sin(u * 5 + this.T + i * 2) * h * 0.13, y - u * h, h * (0.06 + u * 0.09), h * (0.09 + u * 0.08), 'rgba(255,248,240,' + (0.42 * k * sin(u * Math.PI)).toFixed(3) + ')'); } }
    smoke(x, y, h, k) { for (let i = 0; i < 4; i++) { const u = (this.T * 0.17 + i / 4) % 1; this.oval(x + u * h * 0.4 + sin(u * 4 + i) * 1.5, y - u * h, h * (0.07 + u * 0.13), h * (0.07 + u * 0.1), 'rgba(236,230,240,' + (0.5 * k * sin(u * Math.PI)).toFixed(3) + ')'); } }
    fire(x, y, s) { this.glow(x, y - s * 0.4, s * 1.5, '#ff9a3c', 0.55); for (const [k, col, w] of [[1, '#f0702c', 0], [0.72, '#ffb03c', 2], [0.4, '#fff0a8', 4]]) for (let i = -1; i <= 1; i++) { const h = s * k * (i ? 0.62 : 1) * (0.86 + 0.18 * sin(this.T * 5.1 + i * 2.3 + w)), X = x + i * s * 0.24 * k, l = sin(this.T * 3.7 + i * 1.9 + w) * s * 0.07, r = s * 0.24 * k, c = this.c; c.fillStyle = col; c.beginPath(); c.moveTo(X - r, y); c.quadraticCurveTo(X - r * 1.1, y - h * 0.5, X + l, y - h); c.quadraticCurveTo(X + r * 1.2, y - h * 0.42, X + r, y); c.fill(); } }
    // Something bursts at second a: little stars, hearts or drops
    burst(a, x, y, n, col, o) { o = o || {}; const u = (this.t - a) / (o.long || 1.1); if (u <= 0 || u >= 1) return; const e = 1 - Math.pow(1 - u, 2); for (let i = 0; i < n; i++) { const q = i / n * TAU + hash(i, 103), r = (o.far || 20) * e * (0.6 + 0.5 * hash(i, 107)), X = x + cos(q) * r, Y = y + sin(q) * r * 0.8 + (o.fall || 0) * u * u; this.alpha((1 - u) * 1.6, () => { if (o.heart) heart(this.c, X, Y, o.size || 3, col); else if (o.drop) this.oval(X, Y, o.size || 1.6, o.size || 1.6, col); else star(this.c, X, Y, o.size || 3.2, col, 4, 0.36, u * 3); }); } }
    // Hearts (or notes) that rise from a place, one after the other
    rising(x, y, o) { o = o || {}; const n = o.n || 3; for (let i = 0; i < n; i++) { const u = (this.T * (o.speed || 0.24) + i / n) % 1, X = x + sin(u * 5 + i * 2.2) * (o.wide || 5), Y = y - u * (o.high || 34); this.alpha(sin(u * Math.PI) * (o.k === undefined ? 1 : o.k), () => o.note ? this.note(X, Y, o.size || 5, o.col) : heart(this.c, X, Y, (o.size || 4) * (0.7 + 0.5 * u), o.col || '#ff7f9f')); } }
    note(x, y, s, col) { col = col || '#fff0c0'; this.line(s * 0.2, col, [x + s * 0.3, y], [x + s * 0.3, y - s * 1.1], [x + s * 0.8, y - s * 0.8]); this.oval(x, y, s * 0.4, s * 0.3, col, -0.3); }
    petals(n, col, o) { o = o || {}; const w = this.W + 40; for (let i = 0; i < n; i++) { const y = ((hash(i, 109) * 120 + this.T * (6 + 5 * hash(i, 113))) % 120) - 10, x = this.L - 20 + ((hash(i, 127) * w + 9 * sin(this.T * 0.9 + i) + (o.wind || 5) * this.T) % w + w) % w; this.oval(x, y, 2.3, 1.4, i % 3 ? col : tone(col, 0.3), this.T * 1.2 + i); } }

    /* ---------- Faces ----------
       mood: smile happy sad oh wow sleep shut love laugh hmm calm. look: [-1..1, -1..1] */

    face(x, y, r, o) {
      o = o || {}; const m = o.mood || 'smile', ink = o.ink || INK, l = o.look || [0, 0], X = x + l[0] * r * 0.17, Y = y + l[1] * r * 0.13, d = r * (o.apart || 0.36), blink = (this.T * 0.27 + (o.seed || 0) * 0.37) % 1 < 0.035, w = Math.max(1.5, r * (this.narrow ? 0.2 : 0.13)), N = this.narrow ? 1.5 : 1;          // on a small set the eyes are larger
      const shut = m === 'sleep' || m === 'shut' || m === 'happy' || m === 'laugh' || blink;
      for (const s of [-1, 1]) { const ex = X + s * d, ey = Y - r * 0.08; if (m === 'love') heart(this.c, ex, ey, r * 0.2, '#e8386e'); else if (shut) { const up = m === 'happy' || m === 'laugh' ? -1 : 1; bend(this.c, w, ink, ex - r * 0.17, ey - up * r * -0.04, ex, ey + up * r * 0.18, ex + r * 0.17, ey - up * r * -0.04); } else { const q = m === 'oh' || m === 'wow' ? 1.25 : m === 'sad' ? 0.95 : 1; if (o.white) this.oval(ex, ey, r * 0.25 * q, r * 0.29 * q, '#fffaf4'); this.oval(ex + l[0] * r * 0.05, ey + l[1] * r * 0.05, Math.max(1.35, r * 0.135 * q) * N, Math.max(1.7, r * 0.185 * q) * N, ink); if (r > 9 && N === 1) this.oval(ex + l[0] * r * 0.05 - r * 0.04, ey - r * 0.07, r * 0.055, r * 0.06, '#ffffff'); if (m === 'sad') this.line(w * 0.8, ink, [ex - s * r * 0.18, ey - r * 0.27], [ex + s * r * 0.14, ey - r * 0.36 + r * 0.16]); } }
      if (o.cheek !== 0 && N === 1) for (const s of [-1, 1]) this.oval(X + s * r * 0.62, Y + r * 0.2, r * 0.15, r * 0.1, fade(o.cheek || '#ff7f9a', 0.6)); if (o.mouth === 0) return;
      const my = Y + r * (o.low || 0.3), q = r * 0.2; if (m === 'oh' || m === 'wow') this.oval(X, my + q * 0.3, q * (m === 'wow' ? 0.8 : 0.55), q * (m === 'wow' ? 1 : 0.7), ink); else if (m === 'laugh' || m === 'love') { const c = this.c; c.fillStyle = ink; c.beginPath(); c.arc(X, my - q * 0.3, q * 1.25, 0, Math.PI); c.fill(); this.oval(X, my + q * 0.45, q * 0.6, q * 0.34, '#f0647c'); } else if (m === 'sad') bend(this.c, w * 0.9, ink, X - q, my + q * 0.7, X, my - q * 0.5, X + q, my + q * 0.7); else if (m === 'hmm') line(this.c, w * 0.9, ink, [X - q * 0.8, my + q * 0.2], [X + q * 0.8, my - q * 0.1]); else if (m === 'sleep') this.oval(X, my + q * 0.2, q * 0.34, q * 0.3, ink); else bend(this.c, w * 0.9, ink, X - q * 1.1, my - q * 0.2, X, my + q * 1.1, X + q * 1.1, my - q * 0.2);
    }

    /* ---------- Animals who play everybody ----------
       critter(x, y, s, o)   x, y: where the feet stand. s: how tall
         kind   cat dog fox bear mouse rabbit hedgehog raccoon frog turtle
         col, belly            its colours
         mood, look            as in face()
         walk   a number that grows while it walks (its steps), 0 = stands
         arms   [left, right]  0 hangs down, 1 to the side, 2 up
         turn   -1..1          the face a little to one side. flip: the mirror image
         hat    chef cap straw party glass crown beanie bun star     scarf, dress, apron: a colour
         sit, lean (radians), squash (1 = as it is), hold: fn(P) in its right hand, left: fn(P) in the other */

    critter(x, y, s, o) {
      o = o || {}; const kind = o.kind || 'cat', col = o.col || '#d98a4a', belly = o.belly || tone(col, 0.55), T = this.T, w = o.walk || 0, step = w ? sin(w * TAU) : 0, bob = w ? Math.abs(cos(w * TAU)) * 1.4 : 0.35 * sin(T * 2 + (o.seed || 0)), sq = o.squash || 1, tn = (o.turn || 0), hx = tn * 1.6, hy = -25.5 - bob + (o.sit ? 3 : 0), parts = [], add = (...p) => parts.push(p);
      const ear = o.ear || tone(col, -0.2), inner = o.inner || '#f2a8a8', sit = o.sit;
      // Tail, first of all
      const wag = sin(T * (o.wag || 1.6) + (o.seed || 0)) * 3; if (kind === 'cat') add('l', 3.6, ear, [-6, -5], [-16, -4], [-15 + wag * 0.4, -18 + wag]); else if (kind === 'fox') { add('o', -13, -8 + wag * 0.4, 8, 4.4, col, -0.6); add('o', -18, -12 + wag * 0.5, 3.6, 3, '#fff4e6', -0.6); } else if (kind === 'dog') add('l', 4, ear, [-6, -7], [-12, -8], [-13, -15 + wag]); else if (kind === 'raccoon') { add('o', -13, -7 + wag * 0.4, 7.6, 4.2, '#8a8590', -0.5); add('o', -16, -9.5 + wag * 0.5, 2, 4, '#4a4452', -0.5); } else if (kind === 'mouse') add('l', 1.9, inner, [-6, -4], [-16, 0], [-17, -9 + wag]); else if (kind === 'rabbit') add('o', -9, -6, 3.4, 3.4, '#ffffff'); else if (kind === 'turtle') add('o', -4, -11, 12, 10, o.shell || '#6a8a4a');
      if (kind === 'hedgehog') for (let i = 0; i < 9; i++) { const a = Math.PI * (0.78 + i / 8 * 1.44), r = 15.5; add('p', o.spike || '#8a6248', [cos(a - 0.16) * 11 + hx * 0.4, hy + 3 + sin(a - 0.16) * 11], [cos(a) * r + hx * 0.4, hy + 3 + sin(a) * r], [cos(a + 0.16) * 11 + hx * 0.4, hy + 3 + sin(a + 0.16) * 11]); }
      // Ears behind the head
      const E = (d, fn) => fn(d); for (const d of [-1, 1]) { if (kind === 'cat' || kind === 'fox') add('p', ear, [hx + d * 4, hy - 7], [hx + d * 9.6, hy - 17 + (o.ears || 0) * 5], [hx + d * 11, hy - 4]); else if (kind === 'bear' || kind === 'raccoon') add('o', hx + d * 8.6, hy - 8.6, 4, 4, ear); else if (kind === 'mouse') add('o', hx + d * 10, hy - 8.4, 6.2, 6.2, ear); else if (kind === 'rabbit') add('o', hx + d * 4.4 + d * (o.ears || 0) * 3, hy - 16 + (o.ears || 0) * 4, 3, 9.6, ear, d * (0.12 + (o.ears || 0))); else if (kind === 'frog') add('o', hx + d * 6, hy - 8.6, 4.4, 4.4, col); }
      // Feet, body, arms
      const ft = o.feet || tone(col, -0.28); if (sit) { add('o', -6.4, -2.2, 4.6, 3, ft); add('o', 6.4, -2.2, 4.6, 3, ft); } else { add('o', -4.2 + step * 3.4, -1.8 - Math.max(0, step) * 2.4, 3.7, 2.5, ft); add('o', 4.2 - step * 3.4, -1.8 - Math.max(0, -step) * 2.4, 3.7, 2.5, ft); }
      const by = -9.4 - bob * 0.6 + (sit ? 1.4 : 0), cloth = o.dress; if (cloth) add('p', cloth, [-5.6, by - 7], [5.6, by - 7], [9.6, by + 7.4], [-9.6, by + 7.4]); add('o', 0, by, 8.2, 8.8, cloth || col); const am = o.arms || [0, 0], hand = (d, a) => { const g = -1.15 + a * 1.25 + (w ? -d * step * 0.25 : 0), l = 9.4; return [d * (6.4 + cos(g) * l * 0.95), by - 4.6 - sin(g) * l]; }, h1 = hand(-1, am[0]), h2 = hand(1, am[1]);
      add('l', 4.4, cloth || tone(col, -0.08), [-6, by - 4], [-9, by - 3 - am[0] * 1.5], h1); add('l', 4.4, cloth || tone(col, -0.08), [6, by - 4], [9, by - 3 - am[1] * 1.5], h2);
      add('o', hx, hy, 11.4, kind === 'frog' ? 9.4 : 10.4, col);
      const c = this.c, k = s / 42; c.save(); c.translate(x, y - (o.up || 0)); if (o.lean) c.rotate(o.lean); c.scale((o.flip ? -k : k) * (2 - sq), k * sq);
      if (o.shadow !== 0) this.oval(0, (o.up || 0) / k, 10, 2, 'rgba(24,8,34,.22)');
      const e = Math.min(1.7, Math.max(1.15, 1.1 / k)), dark = o.edge || tone(col, -0.72), draw = (g, over) => { for (const p of parts) { if (p[0] === 'o') { if (over) this.oval(p[1], p[2], p[3] + g, p[4] + g, dark, p[6]); else if (p[3] > 6) ball(c, p[1], p[2], p[3], p[4], p[5], 0.5); else this.oval(p[1], p[2], p[3], p[4], p[5], p[6]); } else if (p[0] === 'p') { if (over) { c.strokeStyle = dark; c.lineWidth = g * 2; c.beginPath(); p.slice(2).forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.stroke(); } else shape(c, p[1], ...p.slice(2)); } else { const q = p.slice(3); bend(c, p[1] + (over ? g * 2 : 0), over ? dark : p[2], q[0][0], q[0][1], q[1][0], q[1][1], q[2][0], q[2][1]); } } }; draw(e, true); draw(0, false);
      // On top: belly, the marks of the head, the face
      if (!cloth) this.oval(0, by + 1.4, 5, 6, belly); if (o.apron) { this.shape(o.apron, [-5.4, by - 5], [5.4, by - 5], [7.4, by + 7], [-7.4, by + 7]); this.line(1.6, o.apron, [-5, by - 5], [-3.4, by - 9]); this.line(1.6, o.apron, [5, by - 5], [3.4, by - 9]); }
      const fx = hx * 1.7; for (const d of [-1, 1]) { if (kind === 'cat' || kind === 'fox') this.shape(inner, [hx + d * 5.8, hy - 8], [hx + d * 9, hy - 13.4 + (o.ears || 0) * 5], [hx + d * 9.4, hy - 6.4]); else if (kind === 'mouse') this.oval(hx + d * 10, hy - 8.4, 3.8, 3.8, inner); else if (kind === 'rabbit') this.oval(hx + d * 4.4 + d * (o.ears || 0) * 3, hy - 16 + (o.ears || 0) * 4, 1.4, 6.6, inner, d * (0.12 + (o.ears || 0))); else if (kind === 'dog') this.oval(hx + d * 10.6, hy + 0.4 - (o.ears || 0) * 5, 3.7, 7, ear, d * (-0.2 - (o.ears || 0) * 0.7)); }
      if (kind === 'fox') { this.oval(fx - 5, hy + 4.4, 5.4, 4.4, '#fff4e6'); this.oval(fx + 5, hy + 4.4, 5.4, 4.4, '#fff4e6'); } else if (kind === 'raccoon') for (const d of [-1, 1]) this.oval(fx + d * 4.6, hy - 0.4, 4.6, 3.4, '#4a4452', d * 0.3); else if (kind === 'dog' || kind === 'bear') this.oval(fx, hy + 4, 5, 3.9, belly); else if (kind === 'cat' && o.stripe !== 0) for (const d of [-3, 0, 3]) this.line(1.5, o.stripe || ear, [hx + d, hy - 9.6], [hx + d * 0.8, hy - 6.8]); else if (kind === 'hedgehog') this.oval(fx, hy + 1.6, 8.6, 7.4, belly); if (o.mark) o.mark(this, fx, hy);
      this.face(fx, hy + 0.6, 10.6, Object.assign({ seed: 1 }, o, kind === 'raccoon' ? { ink: '#1c1420', white: 1 } : null)); if (kind !== 'frog' && kind !== 'turtle') this.oval(fx + (o.look ? o.look[0] * 1.6 : 0), hy + 2.6 + (o.look ? o.look[1] * 1.2 : 0), kind === 'dog' || kind === 'bear' ? 1.9 : 1.4, 1.2, kind === 'mouse' || kind === 'rabbit' || kind === 'cat' ? '#e87888' : INK);
      if (o.glasses) for (const d of [-1, 1]) { c.strokeStyle = o.glasses; c.lineWidth = 1.2; c.beginPath(); c.arc(fx + d * 4, hy - 0.4, 3.4, 0, TAU); c.stroke(); }
      if (o.scarf) { this.flat(-7.6 + hx * 0.4, hy + 8.4, 15.2, 4.6, tone(o.scarf, -0.4), 2.2); this.flat(-7 + hx * 0.4, hy + 8.6, 14, 3.6, o.scarf, 1.8); this.shape(o.scarf, [2, hy + 11], [6.4, hy + 11], [7.4 + sin(T * 2) * 0.8, hy + 19], [3, hy + 19]); }
      this.hat(o.hat, hx, hy, o); if (o.hold) { c.save(); c.translate(h2[0], h2[1]); o.hold(this); c.restore(); } if (o.left) { c.save(); c.translate(h1[0], h1[1]); o.left(this); c.restore(); } c.restore();
    }
    hat(h, x, y, o) {
      if (!h) return; const c = this.c, H = o.hatCol; if (h === 'chef') { this.oval(x - 5, y - 15, 5.6, 5, '#e6dfe8'); this.oval(x + 5, y - 15, 5.6, 5, '#e6dfe8'); this.oval(x, y - 17, 6.4, 5.6, '#ffffff'); this.flat(x - 7, y - 14, 14, 6, '#fbf6fa', 1); } else if (h === 'cap') { this.oval(x, y - 9, 9.6, 4.6, H || '#3f5f9a'); this.flat(x - 10, y - 8.6, 20, 3, tone(H || '#3f5f9a', -0.4), 1.4); this.oval(x, y - 10.4, 1.9, 1.7, '#ffd45a'); } else if (h === 'straw') { this.oval(x, y - 7.6, 15, 3.6, '#c99a48'); this.oval(x, y - 8.4, 14, 3, '#f0cc74'); this.oval(x, y - 11, 7.6, 4.8, '#f0cc74'); this.flat(x - 7.4, y - 10.4, 14.8, 2.4, H || '#e0566e'); } else if (h === 'party') { this.shape(H || '#e0566e', [x - 5, y - 8], [x + 1, y - 21], [x + 6, y - 8]); this.oval(x + 1, y - 21.5, 2.2, 2.2, '#ffe08a'); } else if (h === 'crown') { this.shape('#ffd45a', [x - 7, y - 8], [x - 8, y - 16], [x - 3.6, y - 11.6], [x, y - 17.6], [x + 3.6, y - 11.6], [x + 8, y - 16], [x + 7, y - 8]); } else if (h === 'beanie') { c.fillStyle = tone(H || '#4f8fb0', 0); c.beginPath(); c.arc(x, y - 5.6, 10.6, Math.PI, 0); c.fill(); this.flat(x - 11, y - 8, 22, 4, tone(H || '#4f8fb0', 0.4), 1.8); this.oval(x, y - 17, 3, 3, '#fff4e6'); } else if (h === 'bun') { this.oval(x, y - 12, 5, 4.6, H || '#d8d2dc'); this.oval(x, y - 8, 9.6, 3.6, H || '#d8d2dc'); } else if (h === 'star') this.star(x + 7, y - 9, 4.4, '#ffe08a'); else if (h === 'glass') { this.oval(x, y - 1, 14, 13.6, 'rgba(196,232,255,.26)'); c.strokeStyle = 'rgba(240,250,255,.9)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y - 1, 13.8, 0, TAU); c.stroke(); bend(c, 1.8, 'rgba(255,255,255,.9)', x - 9, y - 5, x - 7, y - 11, x - 1, y - 12); }
    }
    // A round bird from the side. fly: a number that grows with every beat of the wings
    bird(x, y, s, o) { o = o || {}; const col = o.col || '#5fa8d8', f = o.fly ? sin(o.fly * TAU) : 0; this.at(x, y, s / 20, () => { const d = tone(col, -0.65); this.shape(d, [-7, -10], [-17, -13], [-16, -6]); this.shape(tone(col, -0.2), [-7, -9.6], [-15.6, -11.6], [-15, -7]); if (!o.fly) for (const a of [-1.6, 2]) this.line(1.4, '#c87a3a', [a, -2], [a, 0]); this.oval(0, -9, 9.4, 8.8, d); this.ball(0, -9, 8.4, col, 7.8, 0.5); this.oval(1.5, -6, 5.4, 4.2, o.belly || '#fff2dc'); this.shape('#f0a040', [7, -12.4], [13, -10], [7, -8.2]); if (o.fly) { this.shape(d, [-4, -11], [-9, -11 - f * 12], [4, -11]); this.shape(tone(col, -0.1), [-3, -11], [-8, -11 - f * 10], [3, -11]); } else this.oval(-2.6, -8.4, 4.6, 3.4, tone(col, -0.22), 0.3); if (o.mood === 'happy' || o.mood === 'sleep') bend(this.c, 1.4, INK, 2, -12, 3.6, o.mood === 'sleep' ? -10 : -14, 5.2, -12); else { this.oval(3.8, -12, 1.5, 1.8, INK); this.oval(3.4, -12.6, 0.6, 0.6, '#fff'); } this.oval(3, -8.4, 1.6, 1, 'rgba(255,120,140,.6)'); if (o.on) o.on(this); }, o.turn || 0, o.flip); }
    fish(x, y, s, o) { o = o || {}; const col = o.col || '#ff9a5a', w = sin(this.T * (o.quick || 5) + x * 0.05 + (o.seed || 0)); this.at(x, y, s / 20, () => { const d = tone(col, -0.55); this.shape(d, [-7, 0], [-16.6, -7.6 + w * 2], [-14, 0], [-16.6, 7.6 + w * 2]); this.shape(tone(col, -0.12), [-7.6, 0], [-15.4, -5.8 + w * 2], [-13, 0], [-15.4, 5.8 + w * 2]); this.shape(tone(col, -0.2), [-4, -6], [2, -11], [5, -5]); this.oval(0, 0, 10.6, 7.4, d); this.ball(0, 0, 9.6, col, 6.4, 0.6); if (o.band) { this.flat(-3, -6, 3, 12, o.band, 1.4); } this.oval(5.2, -1.6, 2.4, 2.4, '#fff'); this.oval(5.8, -1.6, 1.4, 1.5, INK); this.oval(0, 2 + w * 0.6, 3.4, 2, tone(col, -0.24), 0.5); if (o.mood) bend(this.c, 1.1, INK, 6, 2.4, 7.4, 3.6, 8.8, 2); }, o.turn || 0, o.flip); }
    whale(x, y, s, o) { o = o || {}; const col = o.col || '#4a78b0', w = sin(this.T * 1.3) * 2; this.at(x, y, s / 60, () => { const c = this.c; for (const [e, k] of [[1.6, tone(col, -0.6)], [0, col]]) { this.shape(k, [-24, 4], [-37, -9 + w - e], [-41 - e, -4 + w], [-34, 3 + w * 0.5], [-41 - e, 9 + w], [-36, 13 + w + e], [-24, 10]); c.fillStyle = e ? k : grad(c, 0, -16, 0, 16, tone(col, 0.3), col, tone(col, -0.2)); c.beginPath(); c.moveTo(-30 - e, 5); c.bezierCurveTo(-18, -14 - e, 6, -20 - e, 22, -14 - e); c.bezierCurveTo(34 + e, -9, 34 + e, 10, 22, 15 + e); c.bezierCurveTo(4, 19 + e, -18, 15 + e, -30 - e, 5); c.fill(); } c.fillStyle = '#e8eefc'; c.beginPath(); c.moveTo(30, 4); c.bezierCurveTo(24, 17, 0, 18, -12, 12); c.bezierCurveTo(4, 12, 20, 8, 30, 4); c.fill(); this.oval(20, -2, 2, 2.4, INK); this.oval(19.4, -3, 0.8, 0.8, '#fff'); if (o.mood !== 0) bend(c, 1.6, INK, 24, 4, 27, 6, 30, 3); this.oval(16, 3, 2.4, 1.4, 'rgba(255,130,150,.6)'); this.shape(tone(col, -0.25), [4, 10], [-3, 21 + w], [10, 14]); if (o.spout) { for (const d of [-1, 0, 1]) bend(c, 2.4, 'rgba(226,244,255,.9)', 8, -17, 8 + d * 4, -28 * o.spout - 8, 8 + d * 11, -20 * o.spout - 6 + Math.abs(d) * 4); } }, o.turn || 0, o.flip); }
    snail(x, y, s, o) { o = o || {}; const p = (o.walk || 0) * TAU, g = 1 + 0.1 * sin(p), col = o.col || '#e8a868', sh = o.shell || '#c8586a'; this.at(x, y - (o.up || 0), s / 30, () => { const c = this.c, d = tone(col, -0.6), body = (e, k) => { c.fillStyle = k; c.beginPath(); c.moveTo(-17 * g - e, 0 + e * 0.4); c.quadraticCurveTo(-8, -6 - e, 4, -6 - e); c.quadraticCurveTo(8, -7, 8 - e, -14); c.arc(13, -15, 5.6 + e, Math.PI, 0.2); c.quadraticCurveTo(20 + e, -2, 15 * g + e, 0 + e * 0.4); c.closePath(); c.fill(); }; for (const q of [10, 15.4]) { const l = sin(this.T * 1.5 + q) * 1.2; this.line(3, d, [q, -18], [q + 1 + l, -26]); this.oval(q + 1 + l, -27, 2.7, 2.7, d); } body(1.4, d); body(0, col); for (const q of [10, 15.4]) { const l = sin(this.T * 1.5 + q) * 1.2; this.line(1.6, col, [q, -18], [q + 1 + l, -26]); if (o.mood === 'sleep' || o.mood === 'happy') bend(c, 1.3, INK, q - 0.8 + l, -27, q + 1 + l, o.mood === 'happy' ? -29 : -25.4, q + 2.8 + l, -27); else { this.oval(q + 1 + l, -27, 1.8, 1.9, '#fff'); this.oval(q + 1.5 + l, -27, 1.1, 1.3, INK); } }
      if (o.mood === 'sad') bend(c, 1.3, INK, 13, -10.6, 15.4, -12.6, 17.6, -10.6); else if (o.mood === 'oh') this.oval(16, -11.6, 1.5, 1.7, INK); else bend(c, 1.3, INK, 13, -12.4, 15.4, -10, 17.8, -12.6); this.oval(11.6, -12, 1.6, 1.1, 'rgba(255,110,130,.6)'); this.oval(-3, -14, 11.6, 11.4, tone(sh, -0.6)); this.ball(-3, -14, 10.4, sh, 10.2, 0.5); c.strokeStyle = tone(sh, 0.45); c.lineWidth = 1.9; c.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.42, r = 8 - i * 0.29; c.lineTo(-3 + cos(a) * r, -14 + sin(a) * r); } c.stroke(); if (o.number) { this.oval(-3, -14, 5, 5, '#fff8ec'); this.line(1.8, INK, [-3, -17], [-3, -11]); } if (o.on) o.on(this); }, o.turn || 0, o.flip); }
    crab(x, y, s, o) { o = o || {}; const col = o.col || '#e8604a', w = (o.walk || 0) * TAU, a = o.arms || [0.6, 0.6], d = tone(col, -0.6); this.at(x, y - (o.up || 0), s / 26, () => { for (let i = 0; i < 3; i++) for (const q of [-1, 1]) { const l = sin(w + i * 2.1 + (q > 0 ? 1 : 0)) * 2; this.bend(2.2, d, q * (6 + i * 2.6), -7, q * (12 + i * 3), -9, q * (12 + i * 3.4) + l, 0 - Math.max(0, l) * 0.6); } for (const q of [-1, 1]) { const k = a[q < 0 ? 0 : 1], hx = q * (15 + k * 1.5), hy = -9 - k * 10; this.bend(4.4, d, q * 9, -9, q * 16, -9 - k * 3, hx, hy); this.bend(2.4, col, q * 9, -9, q * 16, -9 - k * 3, hx, hy); const c = this.c, open = 0.35 + 0.2 * sin(this.T * 3 + q); for (const [e, z] of [[1.2, d], [0, tone(col, 0.1)]]) { c.fillStyle = z; c.beginPath(); c.moveTo(hx, hy + 1); c.arc(hx, hy - 3, 4.6 + e, -1.57 + open, -1.57 - open + TAU); c.closePath(); c.fill(); } } this.oval(0, -9, 13, 8.4, d); this.ball(0, -9, 11.8, col, 7.2, 0.6); for (const q of [-4, 4]) this.line(2, d, [q, -14], [q, -18]); this.face(0, -11.4, 10, Object.assign({ apart: 0.4 }, o)); if (o.hat) this.hat(o.hat, 0, -10, o); if (o.on) o.on(this); }, o.turn || 0, o.flip); }
    // melt 0..1. o.hat, o.scarf, o.nose (0: it has none)
    snowman(x, y, s, o) { o = o || {}; const m = o.melt || 0, q = 1 - 0.55 * m, W = '#f4f7ff', S = '#9fb0d8'; this.at(x, y, s / 50, () => { if (m > 0.02) this.oval(0, 0, 13 + 14 * m, 3 + 2 * m, '#b8d4f0'); const b = 14 * (1 - 0.15 * m), h = -22 * q - 9 * q; if (o.arms !== 0) for (const d of [-1, 1]) { const u = (o.arms ? o.arms[d < 0 ? 0 : 1] : 0.4) * 9 * q; this.line(2, '#6a4a3a', [d * 9, -20 * q], [d * 20, -21 * q - u]); this.line(1.5, '#6a4a3a', [d * 17, -20.7 * q - u * 0.7], [d * 21, -17 * q - u]); } this.oval(0, -11 * q, b + 1.4, 12.4 * q + 1.2, S); this.ball(0, -11 * q, b, W, 12 * q, 0.35); this.oval(0, h, 10.6, 9.8 * (0.7 + 0.3 * q) + 0.8, S); this.ball(0, h, 9.4, W, 9 * (0.7 + 0.3 * q), 0.3); for (const v of [-8, -14]) this.oval(0, v * q, 1.4, 1.4, '#4a3a58'); this.face(0, h, 9.6, Object.assign({ cheek: '#ffa8b8', low: 0.42 }, o)); if (o.nose !== 0) this.shape('#f08a3c', [0, h - 0.8], [9.5, h + 1.6], [0, h + 2.6]); if (o.scarf) { this.flat(-9, h + 6.6 * q, 18, 4.4, o.scarf, 2); this.shape(o.scarf, [3, h + 8 * q], [8, h + 8 * q], [9 + sin(this.T * 2), h + 18 * q], [4, h + 18 * q]); } if (o.hat === 'top') { this.flat(-10, h - 9.4, 20, 2.8, '#4a3450', 1.2); this.flat(-6.4, h - 19, 12.8, 10.6, '#4a3450', 1); this.flat(-6.4, h - 12.6, 12.8, 2.6, o.band || '#e0566e'); } else if (o.hat) this.hat(o.hat, 0, h + 1, o); if (o.on) o.on(this, h); }, o.turn || 0); }

    // One of the three pictures that were in the cinema from the beginning (js/engine/item-art-more.js), as large as this screen
    old(n) { const h = Math.max(148, this.high || 148), c = this.c; c.save(); c.translate(this.L, 0); c.scale(100 / h, 100 / h); WOL.ItemArt.FILMS[n](c, this.W * h / 100, h, this.T); c.restore(); }

    /* ---------- What they say, without words ----------
       what: 'heart' '!' '?' 'note' 'z' 'moon' 'star' 'sun' 'drop' '...' or fn(P) that draws around 0, 0 within 8 units */

    say(x, y, what, o) {
      o = o || {}; const s = (o.s || 1) * (o.pop === undefined ? 1 : o.pop); if (s <= 0.02) return; const d = o.side || 1; this.at(x + d * 11, y - 10, s, () => { const P = this; this.shape('#5a3a58', [-d * 3, 7], [-d * 12.6, 15], [d * 5, 8]); this.oval(0, 0, 13.4, 11.4, '#5a3a58'); this.oval(0, 0, 12, 10, '#fffaf2'); this.shape('#fffaf2', [-d * 3, 6], [-d * 10.4, 12.4], [d * 4, 7]);
        if (typeof what === 'function') what(P); else if (what === 'heart') heart(this.c, 0, 0, 5.4, '#f0507a'); else if (what === '!') { this.flat(-1.5, -6.4, 3, 8, '#e0506a', 1); this.oval(0, 4.8, 1.8, 1.8, '#e0506a'); } else if (what === '?') { bend(this.c, 2.6, '#5a6ab0', -3.4, -3.6, 0.6, -10, 3.4, -3.4); this.line(2.6, '#5a6ab0', [3.2, -3], [0, 0.4], [0, 1.8]); this.oval(0, 5.4, 1.6, 1.6, '#5a6ab0'); } else if (what === 'note') this.note(-1.5, 4, 8, '#8a5ab0'); else if (what === 'z') { this.line(2, '#6a7ab8', [-4, -4], [3, -4], [-4, 4], [3, 4]); } else if (what === 'moon') this.ball(0, 0, 6, '#ffe08a'); else if (what === 'star') this.star(0, 0.4, 7, '#ffc04a'); else if (what === 'sun') this.sun(0, 0, 4, {}); else if (what === 'drop') { this.oval(0, 2, 4, 4.4, '#5a9ad8'); this.shape('#5a9ad8', [-3.4, 0], [0, -7], [3.4, 0]); } else for (const q of [-5, 0, 5]) this.oval(q, 0, 1.7, 1.7, '#6a5a78'); });
    }

    /* ---------- Between the scenes ---------- */

    shade(a, col) { if (a > 0.005) this.alpha(a, () => this.flat(this.L - far, -far, this.W + far * 2, 100 + far * 2, col || '#0c0814')); }
    // Everything outside of a circle is dark, as at the end of an old cartoon
    iris(x, y, r, col) { const c = this.c; c.fillStyle = col || '#140a1e'; c.beginPath(); c.rect(this.L - far, -far, this.W + far * 2, 100 + far * 2); if (r > 0.5) c.arc(x, y, r, 0, TAU, true); c.fill('evenodd'); }
    // Real letters of the stage: they are written into the finished picture, whatever its size. a: 0..1
    word(text, x, y, col, o) { const m = this.c.getTransform(); this.words.push(Object.assign({ text, x: m.a * x + m.e, y: m.d * y + m.f, c: col || '#fff4e0', a: 1 }, o)); }
    text(text, x, y, size, col, o) { o = o || {}; const c = this.c; c.font = '800 ' + size + 'px ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace'; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; if (o.edge) { c.strokeStyle = o.edge; c.lineWidth = size * 0.24; c.lineJoin = 'round'; c.strokeText(text, x, y); } c.fillStyle = col || '#fff4e0'; c.fillText(text, x, y); }
  }

  WOL.ShowsArt = { Pen, ease, hash };
})(typeof window !== 'undefined' ? window : globalThis);
