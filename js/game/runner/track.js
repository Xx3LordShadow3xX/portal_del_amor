/* ========================================
   RUNNER / TRACK
   The world she runs through. The far background is the living weather
   itself; this file paints what lies in front of it, in the same light:

     far     silhouettes near the horizon, almost still
     mid     trees, lamps, flowers behind the path
     ground  the path
     front   the verge on this side of it
     near    a few big soft things that pass close to the eye

   Every plane is one long strip that joins its own end. It is painted once
   (a little per frame, so nothing stutters) and only shifted afterwards.

   MEASURES  Art is drawn in hundredths of his height: 100 is as tall as he
             is, whatever the screen. y = 0 is the ground, negative is up.

     const w = new WOL.RunnerTrack.World(S, 'love-snow', view);
     w.work(3)               paint for about 3 ms; w.ready when it is all there
     w.behind(fb, dist, dt)  far, mid, ground         dist: heights run so far
     w.before(fb, dist)      front, near
   ======================================== */

(function (root) {
  const WOL = root.WOL;
  const { FrameBuffer, SubBuffer, Noise, Color, clamp, smooth, damp } = WOL;
  const TAU = Math.PI * 2, mix = Color.mix, rgb = Color.hex;
  const css = (c, a) => { c = rgb(c); return 'rgba(' + (c[0] * 255 | 0) + ',' + (c[1] * 255 | 0) + ',' + (c[2] * 255 | 0) + ',' + (a === undefined ? 1 : a) + ')'; };

  /* ---------- A sheet to paint on ---------- */

  class Sheet {
    // wide, up, down in hundredths. round: the right end continues on the left
    constructor(view, wide, up, down, rand, round) {
      const k = (view.art || view.scale) / 100, a = view.aspect;
      this.R = rand; this.round = round; this.lights = [];
      this.cols = Math.max(2, Math.round(wide * k)); this.W = this.cols / k;
      this.top = Math.ceil(up * k / a); this.rows = this.top + Math.ceil(down * k / a);
      this.up = this.top * a / k; this.down = (this.rows - this.top) * a / k; this.k = k;
      const c = this.canvas = document.createElement('canvas');
      c.width = this.cols * 2; c.height = this.rows * 3;
      const x = this.ctx = c.getContext('2d', { willReadFrequently: true });
      x.setTransform(2 * k, 0, 0, 3 / a * k, round ? 0 : this.cols, this.top * 3);     // a single thing stands around x = 0
      x.lineCap = 'round'; x.lineJoin = 'round';
    }
    // Paint around x, and again at the other end if it hangs over the edge
    at(x, reach, fn) {
      fn(x);
      if (!this.round) return;
      if (x - reach < 0) fn(x + this.W);
      if (x + reach > this.W) fn(x - this.W);
    }
    // A lamp: the bulb glows by itself, the halo is added while playing
    light(x, y, r, color, power) { this.lights.push({ x, y, r, c: rgb(color), p: power === undefined ? 1 : power, seed: this.R() * 90 }); }

    /* From the canvas to characters, a few columns at a time. rough: how much
       the paint varies from place to place, as if put on with a brush. */
    *print(o, atlas) {
      const { cols, rows, ctx } = this, fb = new FrameBuffer(cols, rows, atlas), step = 32, sub = new SubBuffer(step, rows, atlas);
      const rough = o.rough === undefined ? 0.16 : o.rough, fine = (o.fine || 1) * 0.16, spin = cols * 2 * fine / TAU;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (let x = 0; x < cols; x += step) {
        const px = ctx.getImageData(x * 2, 0, step * 2, rows * 3).data;
        if (rough) for (let i = 0; i < step * 2; i++) {
          const a = (x * 2 + i) / (cols * 2) * TAU, u = Math.cos(a) * spin, v = Math.sin(a) * spin;
          for (let j = 0, q = i * 4; j < rows * 3; j++, q += step * 8) {
            if (!px[q + 3]) continue;
            const m = 1 + rough * (Noise.noise3(u, v, j * fine * (o.flat || 1.3)) + 0.5 * (Noise.hash2(x * 2 + i, j) - 0.5));
            px[q] *= m; px[q + 1] *= m; px[q + 2] *= m;
          }
        }
        sub.clear(); sub.load(px);
        sub.resolve(fb, x, 0, o);
        yield;
      }
      this.canvas.width = 1; this.canvas = this.ctx = null;
      const a = fb.aspect, k = this.k;
      for (const l of this.lights) {
        const c0 = l.x * k + (this.round ? 0 : cols / 2), r0 = l.y * k / a + this.top, n = Math.max(1, l.r * k * 0.16);
        for (let r = Math.floor(r0 - n); r <= r0 + n; r++) for (let c = Math.floor(c0 - n * 1.4); c <= c0 + n * 1.4; c++) {
          const q = this.round ? (c + cols) % cols : c;
          if (r >= 0 && r < rows && q >= 0 && q < cols && fb.gl[r * cols + q]) fb.glow[r * cols + q] = Math.max(fb.glow[r * cols + q], l.p);
        }
      }
      // Rows and columns with nothing in them are skipped later
      const used = this.used = new Uint8Array(rows);
      for (let r = 0; r < rows; r++) for (let c = 0, i = r * cols; c < cols; c++, i++) if (fb.gl[i] || fb.cov[i] > 0.004 || fb.lov[i] > 0.004) { used[r] = 1; break; }
      this.fb = fb;
      // From this row down nothing shows through
      let solid = rows;
      while (solid > 0) { let i = (solid - 1) * cols, all = true; for (let c = 0; c < cols && all; c++, i++) all = fb.cov[i] >= 0.99 && fb.lov[i] >= 0.99; if (!all) break; solid--; }
      this.solid = solid;
    }
  }

  /* Lay a round strip over the picture. Fully painted cells are copied
     straight, which is what makes five planes cheap. */
  function lay(fb, T, shift, row, tint, fog, f, until) {
    const s = T.fb, n = T.cols, cols = fb.cols, keep = 1 - f, tr = tint[0] * keep, tg = tint[1] * keep, tb = tint[2] * keep, fr = fog[0] * f, fg = fog[1] * f, fB = fog[2] * f;
    const a = 1, first = ((shift % n) + n) % n;
    for (let r = Math.max(0, -row), r1 = Math.min(T.rows, (until === undefined ? fb.rows : until) - row); r < r1; r++) {
      if (!T.used[r]) continue;
      let q = r * n + first, d = (r + row) * cols;
      const end = r * n + n;
      for (let c = 0; c < cols; c++, d++, q++) {
        if (q >= end) q -= n;
        const u = s.cov[q] * a, v = s.lov[q] * a, g = s.gl[q];
        if (u >= 0.99 && v >= 0.99) {
          fb.br[d] = s.br[q] * tr + fr; fb.bg[d] = s.bg[q] * tg + fg; fb.bb[d] = s.bb[q] * tb + fB;
          fb.lr[d] = s.lr[q] * tr + fr; fb.lg[d] = s.lg[q] * tg + fg; fb.lb[d] = s.lb[q] * tb + fB;
          fb.cov[d] = fb.lov[d] = 1; fb.gl[d] = g; fb.flags[d] = 0;
          fb.ir[d] = s.ir[q] * tr + fr; fb.ig[d] = s.ig[q] * tg + fg; fb.ib[d] = s.ib[q] * tb + fB; fb.ia[d] = g ? s.ia[q] : 0; fb.glow[d] = s.glow[q] * keep;
          continue;
        }
        if (u > 0.004 || v > 0.004) fb.halves(d, s.br[q] * tr + fr, s.bg[q] * tg + fg, s.bb[q] * tb + fB, u, s.lr[q] * tr + fr, s.lg[q] * tg + fg, s.lb[q] * tb + fB, v);
        if (g) { const ia = s.ia[q] * a; if (ia > 0.02) fb.ink(d, g, s.ir[q] * tr + fr, s.ig[q] * tg + fg, s.ib[q] * tb + fB, ia, s.glow[q] / Math.max(0.05, s.ia[q]) * keep, 0); }
      }
    }
  }

  function halo(fb, x, y, r, c, p) {
    const a = fb.aspect, r0 = Math.max(0, Math.floor(y - r / a)), r1 = Math.min(fb.rows - 1, y + r / a), c0 = Math.max(0, Math.floor(x - r)), c1 = Math.min(fb.cols - 1, x + r);
    for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) {
      const dx = (i + 0.5 - x) / r, dy = (j + 0.5 - y) * a / r, d = 1 - dx * dx - dy * dy;
      if (d > 0) fb.light(j * fb.cols + i, c[0], c[1], c[2], d * d * d * p);
    }
  }

  /* ---------- Brushes ---------- */

  const B = {};
  B.oval = (P, x, y, rx, ry, c, turn, a) => { const g = P.ctx; g.fillStyle = css(c, a); P.at(x, Math.max(rx, ry), X => { g.beginPath(); g.ellipse(X, y, rx, ry, turn || 0, 0, TAU); g.fill(); }); };
  B.fade = (P, y0, y1, c, a0, a1) => { const g = P.ctx, q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, css(c, a0)); q.addColorStop(1, css(c, a1)); g.fillStyle = q; g.fillRect(0, y0, P.W, y1 - y0); };
  B.band = (P, y0, y1, stops) => { const g = P.ctx, q = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1), css(c))); g.fillStyle = q; g.fillRect(0, y0, P.W, y1 - y0); };
  B.line = (P, pts, w, c, a) => {
    const g = P.ctx, xs = pts.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), mid = (x0 + x1) / 2;
    g.strokeStyle = css(c, a); g.lineWidth = w;
    P.at(mid, (x1 - x0) / 2 + w, X => { const d = X - mid; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] + d, p[1]) : g.moveTo(p[0] + d, p[1])); g.stroke(); });
  };
  B.shape = (P, x, y, pts, c, a) => { const g = P.ctx; g.fillStyle = css(c, a); const reach = Math.max(...pts.map(p => Math.abs(p[0]))); P.at(x, reach, X => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X + p[0], y + p[1]) : g.moveTo(X + p[0], y + p[1])); g.closePath(); g.fill(); }); };

  // A land line that joins its own end: noise walked around a circle
  B.ridge = (P, y, rise, wave, seed) => { const r = P.W / wave / TAU; return x => { const a = x / P.W * TAU, u = Math.cos(a) * r, v = Math.sin(a) * r; return y - rise * (0.5 + 0.5 * Noise.noise3(u, v, seed) + 0.22 * Noise.noise3(u * 3.1, v * 3.1, seed + 5)); }; };
  B.land = (P, line, stops, deep, edge) => {
    const g = P.ctx, s = 2.5, low = P.down + 2; let top = 1e9;
    g.beginPath(); g.moveTo(-4, low);
    for (let x = -4; x <= P.W + 4; x += s) { const y = line(x); top = Math.min(top, y); g.lineTo(x, y); }
    g.lineTo(P.W + 4, low); g.closePath();
    const q = g.createLinearGradient(0, top, 0, top + (deep || 60)); stops.forEach((c, i) => q.addColorStop(i / Math.max(1, stops.length - 1), css(c)));
    g.fillStyle = q; g.fill();
    if (edge) { g.strokeStyle = css(edge[0], edge[2]); g.lineWidth = edge[1]; g.beginPath(); for (let x = -4; x <= P.W + 4; x += s) { const y = line(x) + edge[1] * 0.4; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  };

  /* Leaves, blossoms, needles: a ball of small dabs, each as bright as its
     side of the ball. tones from dark to light. */
  B.leaves = (P, x, y, rx, ry, tones, o) => {
    o = o || {};
    const { ctx: g, R } = P, mess = o.mess === undefined ? 0.34 : o.mess, leaf = o.leaf || 4.2, n = Math.round((o.n || 1) * rx * ry / (leaf * leaf) * 1.9), lx = o.lx === undefined ? -0.5 : o.lx, ly = o.ly === undefined ? -0.8 : o.ly, dabs = [];
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, d = Math.sqrt(R()), u = Math.cos(a) * d, v = Math.sin(a) * d, z = Math.sqrt(Math.max(0, 1 - d * d));
      const l = (u * lx + v * ly) * 0.55 + z * 0.25 + 0.38 + (R() - 0.5) * mess;
      dabs.push([u * rx, v * ry, clamp(l, 0, 0.999) * tones.length | 0, leaf * (0.6 + 0.6 * R()), R() * 3]);
    }
    dabs.sort((a, b) => a[2] - b[2]);
    P.at(x, rx + leaf, X => {
      if (!o.airy) { g.fillStyle = css(tones[0]); g.beginPath(); g.ellipse(X, y, rx * 0.88, ry * 0.88, 0, 0, TAU); g.fill(); }
      let last = -1;
      for (const [u, v, t, s, turn] of dabs) { if (t !== last) { last = t; g.fillStyle = css(tones[t]); } g.beginPath(); g.ellipse(X + u, y + v, s, s * 0.66, turn, 0, TAU); g.fill(); }
    });
  };

  /* Heaped cloud: balls piled up, every ball made of dabs that catch the light
     on its upper side. c: five tones from shade to light. */
  B.cloud = (P, x, y, w, h, c, o) => {
    o = o || {};
    const { ctx: g, R } = P, balls = [], n = o.n || clamp(Math.round(w / h * 5), 5, 13), ramp = Color.ramp(c.map(rgb).map(v => '#' + v.map(q => Math.round(clamp(q, 0, 1) * 255).toString(16).padStart(2, '0')).join('')));
    c = Array.from({ length: 13 }, (_, i) => ramp.at(i / 12));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n * 2 - 1, r = h * (0.2 + 0.26 * (1 - u * u)) * (0.75 + 0.5 * R());
      balls.push([u * w * 0.45, -Math.max(0, (1 - u * u) * h * (0.5 + 0.5 * R()) - r * 0.6), r]);
      if (R() < 0.6) balls.push([u * w * 0.36 + (R() - 0.5) * r, -h * 0.12 * R(), r * 0.8]);
    }
    balls.sort((a, b) => a[1] - b[1]);
    for (const [u, v, r] of balls) B.leaves(P, x + u, y + v, r * 1.12, r, c, { leaf: Math.max(4, r * 0.34), n: 1.7, mess: o.mess === undefined ? 0.13 : o.mess, lx: o.lx === undefined ? 0.25 : o.lx, ly: -0.95 });
    if (o.low === 0) return;
    P.at(x, w * 0.6, X => {
      const q = g.createLinearGradient(0, y - h * 0.25, 0, y + h * 0.3); q.addColorStop(0, css(c[3], 0)); q.addColorStop(1, css(c[3], o.low || 0.9));
      g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = q; g.fillRect(X - w * 0.5, y - h * 0.25, w, h * 0.5); g.restore();
    });
  };

  // Blades of grass along a line (a number or a function of x)
  B.grass = (P, x0, x1, y, h, tones, gap, lean) => {
    const { ctx: g, R } = P;
    for (let x = x0; x < x1; x += (gap || 3.4) * (0.5 + R())) {
      const l = h * (0.45 + 0.75 * R()), b = (R() - 0.5) * l * 0.7 + (lean || 0) * l, Y = typeof y === 'function' ? y(x) : y, w = 1.6 + l * 0.05;
      g.fillStyle = css(tones[R() * tones.length | 0]);
      P.at(x, l, X => { g.beginPath(); g.moveTo(X - w, Y + 2); g.quadraticCurveTo(X - w * 0.3 + b * 0.3, Y - l * 0.6, X + b, Y - l); g.quadraticCurveTo(X + w + b * 0.3, Y - l * 0.5, X + w, Y + 2); g.fill(); });
    }
  };
  B.daisy = (P, x, y, r, petal, heart, n) => { n = n || 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.3; B.oval(P, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.5, r * 0.5, r * 0.36, petal, a); } B.oval(P, x, y, r * 0.38, r * 0.34, heart); };
  // Curled petals: circles inside circles, each a little to the side of the last
  B.rose = (P, x, y, r, c) => {
    const [dark, base, light] = c;
    B.oval(P, x, y, r, r * 0.92, dark); B.oval(P, x - r * 0.12, y - r * 0.1, r * 0.84, r * 0.74, base);
    B.oval(P, x - r * 0.3, y - r * 0.34, r * 0.44, r * 0.3, light, -0.5); B.oval(P, x + r * 0.3, y + r * 0.26, r * 0.42, r * 0.26, mix(rgb(base), rgb(light), 0.45), -0.5);
    if (r > 6) { B.oval(P, x + r * 0.03, y - r * 0.06, r * 0.34, r * 0.3, dark); B.oval(P, x + r * 0.03, y - r * 0.12, r * 0.18, r * 0.14, light); }
  };
  B.sunflower = (P, x, y, r, c) => {
    c = c || ['#a85c10', '#f0a81c', '#ffd84a', '#3a1c0c', '#7a4216'];
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 13; i++) { const a = (i + ring * 0.5) / 13 * TAU, q = ring ? 0.68 : 0.78; B.oval(P, x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, r * 0.34, r * 0.14, Math.sin(a) < 0.1 && ring ? c[2] : ring ? c[1] : c[0], a); }
    B.oval(P, x, y, r * 0.52, r * 0.5, c[3]); B.oval(P, x - r * 0.1, y - r * 0.12, r * 0.34, r * 0.3, c[4]); B.oval(P, x, y, r * 0.17, r * 0.16, c[3]);
  };
  // A trunk or bough: thick to thin, lit along one side
  B.bough = (P, pts, w0, w1, dark, light, side) => {
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) B.line(P, [pts[i], pts[i + 1]], w0 + (w1 - w0) * i / n, dark);
    if (light) for (let i = 0; i < n; i++) { const w = w0 + (w1 - w0) * i / n; if (w > 3) B.line(P, [[pts[i][0] + (side || -1) * w * 0.24, pts[i][1] - w * 0.12], [pts[i + 1][0] + (side || -1) * w * 0.24, pts[i + 1][1] - w * 0.12]], w * 0.34, light, 0.85); }
  };
  // Fir: tiers of drooping boughs, with snow on them if there is a colour for it
  B.fir = (P, x, y, h, green, snow) => {
    const { R } = P, tiers = Math.max(4, Math.round(h / 24)), w = h * 0.3;
    B.line(P, [[x, y], [x, y - h * 0.3]], h * 0.05, '#2a1c28');
    for (let i = 0; i < tiers; i++) {
      const u = i / tiers, ty = y - h * 0.1 - u * h * 0.84, tw = w * (1 - u * 0.86), th = h / tiers * 1.25, pts = [[0, -th]], m = 5;
      for (let j = 0; j <= m; j++) { const q = 1 - j / m * 2; pts.push([q * tw, (1 - Math.abs(q)) * th * 0.22 + (j % 2 ? -2.5 : 2) + (R() - 0.5) * 3]); }
      B.shape(P, x, ty, pts, mix(rgb(green[0]), rgb(green[1]), u));
      if (snow) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const q = (j + 0.5) / 3; B.oval(P, x + s * tw * q * 0.8, ty - th * (0.8 - q * 0.72), tw * 0.2 + 2, th * 0.12 + 1.2, s < 0 ? snow[1] : snow[0], s * 0.55); }
    }
  };
  B.crown = (P, x, y, rx, ry, tones, o) => { const { R } = P, n = (o && o.balls) || 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + R(), d = i ? 0.55 : 0; B.leaves(P, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, rx * (0.5 + 0.2 * R()), ry * (0.5 + 0.2 * R()), tones, o); } };
  B.bloom = (P, x, y, r, c, a) => { const g = P.ctx; P.at(x, r, X => { const q = g.createRadialGradient(X, y, 0, X, y, r); q.addColorStop(0, css(c, a)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(X - r, y - r, r * 2, r * 2); }); };
  // Dabs thrown over a stretch of ground: petals, pebbles, sparkles
  B.strew = (P, y0, y1, n, rx, ry, tones, a) => { const { R } = P; for (let i = 0; i < n; i++) { const v = R(), s = 0.6 + v * 0.7; B.oval(P, R() * P.W, y0 + (y1 - y0) * v, rx * s * (0.6 + 0.6 * R()), ry * s * (0.6 + 0.5 * R()), tones[R() * tones.length | 0], (R() - 0.5) * 0.7, a); } };
  const every = function* (P, gap, spread, fn) { const n = Math.max(1, Math.round(P.W / gap)); for (let i = 0; i < n; i++) { fn((i + 0.5 + (P.R() - 0.5) * spread) * P.W / n, i); yield; } };

  /* ---------- Seven worlds ----------
     A plane: { wide, up, down, speed, haze, paint* } plus how it is printed.
     down: null = to the lower edge of the screen. haze: share of the colour of
     the sky behind it, which is measured while playing, so sunset and night
     arrive here by themselves. */

  const WORLDS = {};

  // Walking on the clouds
  const CLOUD = ['#9a90d4', '#bda4e0', '#e0bce6', '#f8d9ec', '#fff6f8'], CLOUD2 = ['#9088cc', '#ab98da', '#caaae0', '#e6c4e8', '#fbdfee'];
  const deeper = k => CLOUD.map((c, i) => mix(rgb(c), rgb(['#5a5cac', '#6c6cbc', '#8482cc', '#a09adc', '#c4b6ec'][i]), k));
  WORLDS['clear-sky'] = {
    night: [0.5, 0.54, 0.74], body: { body: '#6a70a8', shade: '#4a4a86', rim: '#fff3e2', rimSide: 1, rimPower: 1.1, show: 0.88 }, dust: ['#ffffff', '#ffe2f2', '#d9d2ff'], air: 'star', follow: 0.5,
    planes: {
      far: { wide: 1300, up: 170, down: 30, speed: 0.12, haze: 0.4, ramp: 'cloud', rough: 0.07, *paint(P) {
        yield* every(P, 150, 0.9, x => B.cloud(P, x, -22, 170 + 110 * P.R(), 50 + 75 * P.R(), CLOUD2));
        B.fade(P, -34, 0, '#c2b0e8', 0, 1); B.fade(P, 0, 34, '#c2b0e8', 1, 1);
      } },
      mid: { wide: 1700, up: 230, down: 20, speed: 0.42, haze: 0.16, ramp: 'cloud', rough: 0.1, *paint(P) {
        yield* every(P, 400, 0.7, (x, i) => B.cloud(P, x, -8, 170 + 90 * P.R(), i % 3 ? 66 + 40 * P.R() : 130 + 34 * P.R(), CLOUD));
        yield* every(P, 125, 0.8, x => B.cloud(P, x, 0, 120 + 50 * P.R(), 28 + 22 * P.R(), CLOUD));
        // Paper stars on threads from somewhere far above
        yield* every(P, 420, 0.8, x => { const y = -120 - 70 * P.R(); B.line(P, [[x, -260], [x, y]], 1.4, '#ffffff', 0.5); B.shape(P, x, y, star(10), '#ffe9a0'); P.light(x, y, 34, '#ffd98a', 0.5); });
      } },
      ground: { wide: 1200, up: 26, down: null, speed: 1, haze: 0.05, ramp: 'cloud', rough: 0.09, *paint(P) {
        B.band(P, -12, P.down, ['#e6c6ea', '#efd2ec', '#d8bce6', '#a99ade', '#8482cc', '#7476c2']);
        yield* every(P, 72, 0.9, x => B.cloud(P, x, -8, 100 + 40 * P.R(), 15 + 10 * P.R(), CLOUD, { low: 0.5, n: 5 }));
        B.band(P, -7, 15, ['#fbe6f2', '#fff2f6', '#f0d4ec']); B.strew(P, -6, 14, 90, 15, 2.6, ['#ffffff', '#e6cbec', '#fbe0ee'], 0.6); yield;
        for (let y = 40; y < P.down + 30; y += 34) yield* every(P, 120, 0.9, x => B.cloud(P, x, y + 10 * P.R(), 170 + 60 * P.R(), 36 + 12 * P.R(), deeper(Math.min(1, y / 130)), { low: 0.7, n: 6, mess: 0 }));
      } },
      front: { wide: 1500, up: 0, down: null, speed: 1.3, haze: 0, ramp: 'cloud', rough: 0.09, *paint(P) {
        yield* every(P, 230, 1, x => B.cloud(P, x, 66 + 14 * P.R(), 190 + 70 * P.R(), 34 + 12 * P.R(), deeper(0.45), { low: 0.8, n: 6, mess: 0 }));
      } },
      near: { wide: 1900, up: 0, down: null, speed: 1.75, haze: 0, ramp: 'cloud', rough: 0.08, *paint(P) {
        yield* every(P, 300, 0.8, x => B.cloud(P, x, P.down - 2 + 10 * P.R(), 230 + 80 * P.R(), 40 + 20 * P.R(), deeper(1.05), { low: 0.8 }));
      } }
    }
  };

  // A path through golden fields
  const GOLD = ['#4a3a10', '#7c5e16', '#b98a22', '#e8b83c', '#ffdf7a'], LEAF = ['#1e2a0c', '#36481a', '#5a6e24', '#8f9a34'];
  WORLDS['sunny-bliss'] = {
    night: [0.7, 0.62, 0.8], body: { body: '#7a4a3a', shade: '#4a2a30', rim: '#ffdf9c', rimSide: 1, rimPower: 1.3, show: 0.84 }, dust: ['#ffe9b0', '#e8c07a', '#fff6da'], air: 'seed',
    planes: {
      far: { wide: 1300, up: 130, down: 30, speed: 0.12, haze: 0.4, ramp: 'foliage', *paint(P) {
        B.land(P, B.ridge(P, -50, 52, 260, 3), ['#c08a3a', '#a87830', '#8f6a2a'], 80, ['#ffd98a', 3, 0.7]); yield;
        const near = B.ridge(P, -26, 34, 190, 9);
        yield* every(P, 150, 0.9, x => { const y = near(x), n = 2 + P.R() * 3 | 0; for (let i = 0; i < n; i++) B.leaves(P, x + i * 15 - 14, y - 9 - 7 * P.R(), 13 + 6 * P.R(), 14 + 9 * P.R(), ['#4a4a1c', '#6e6a26', '#a8923a', '#e0b850']); });
        // One small farmhouse, always the same one, far away
        { const x = P.W * 0.62, y = near(x) + 4; B.shape(P, x, y, [[-17, 0], [-17, -20], [17, -20], [17, 0]], '#b8563a'); B.shape(P, x, y - 19, [[-22, 0], [-12, -17], [12, -17], [22, 0]], '#6a3428'); B.shape(P, x, y - 4, [[-4, 0], [-4, -9], [4, -9], [4, 0]], '#ffd88a'); P.light(x, y - 8, 20, '#ffc060', 0.4); }
        B.land(P, near, ['#d8a640', '#b98a30', '#96702a', '#7c6022'], 60, ['#ffe49a', 3, 0.8]);
        for (let i = 0; i < 40; i++) B.line(P, [[P.R() * P.W, -20 + 30 * P.R()], [0, 0]].map((p, j, l) => j ? [l[0][0] + 46, l[0][1] + 5] : p), 1.6, '#ffe49a', 0.3);
      } },
      mid: { wide: 1800, up: 215, down: 20, speed: 0.5, haze: 0.1, ramp: 'foliage', *paint(P) {
        B.fade(P, -44, 20, '#6a5c1c', 0, 1);
        B.grass(P, 0, P.W, -8, 62, ['#a8842c', '#c89c34', '#e8bc4a', '#7a6a22'], 3.2); yield;
        yield* every(P, 128, 0.9, (x, i) => {
          const h = 95 + 85 * P.R(), s = (P.R() - 0.5) * 24, r = 20 + 9 * P.R(), top = -h;
          B.line(P, [[x, 0], [x + s * 0.4, top * 0.5], [x + s, top]], 5.5, '#3c5218'); B.line(P, [[x - 1.5, 0], [x + s * 0.4 - 1.5, top * 0.5], [x + s - 1.5, top]], 2, '#7c9430');
          for (const q of [0.35, 0.58]) for (const d of [-1, 1]) B.oval(P, x + s * q + d * 14, top * q, 16, 6.5, d < 0 ? '#5f7a26' : '#42581c', d * 0.5);
          B.sunflower(P, x + s, top, r);
        });
        B.grass(P, 0, P.W, 4, 40, LEAF.concat('#a8982e'), 3); yield;
        B.strew(P, -24, 2, 60, 3.4, 2.6, ['#fff6da', '#ff9db0', '#ffd24a']);
      } },
      ground: { wide: 1200, up: 24, down: null, speed: 1, haze: 0.03, ramp: 'soft', rough: 0.2, fine: 0.7, flat: 3, *paint(P) {
        B.band(P, -20, P.down, ['#d9a85c', '#e0b068', '#c48e4c', '#8a6a30', '#4e4a1c', '#2c3212']);
        B.strew(P, -14, 30, 90, 8, 2.2, ['#f0c884', '#c08a48', '#a8743c', '#ffe0a0'], 0.55); yield;
        for (const y of [-6, 12]) B.line(P, [[0, y], [P.W, y]], 5, '#a87440', 0.3);
        B.strew(P, -10, 26, 20, 4, 2.6, ['#8a6238', '#e8d0a0']); yield;
        B.grass(P, 0, P.W, -13, 15, LEAF.concat('#c8a03a', '#e0b84a'), 3.2); yield;
      } },
      front: { wide: 1500, up: 0, down: null, speed: 1.28, haze: 0, ramp: 'foliage', *paint(P) {
        const line = B.ridge(P, 36, 8, 90, 4);
        B.land(P, line, ['#6e7426', '#46521a', '#283410', '#1a240c'], 60); yield;
        B.grass(P, 0, P.W, x => line(x) + 6, 24, ['#5a6e24', '#7c8a2c', '#a8a03a', '#36481a'], 2.8); yield;
        yield* every(P, 46, 1, x => { const y = 34 + 26 * P.R(), q = P.R(); if (q < 0.4) B.daisy(P, x, y, 7.5, '#fff8ea', '#ffc23c'); else if (q < 0.62) B.daisy(P, x, y, 6.5, '#ff8fa6', '#ffe08a', 5); else if (q < 0.75) { B.leaves(P, x, y - 5, 8, 8, ['#c8c0b0', '#f0ead8', '#ffffff'], { leaf: 2.4, airy: true }); } });
        B.grass(P, 0, P.W, 66, 30, ['#2c3a12', '#42521a', '#5a6a22'], 3); yield;
        B.grass(P, 0, P.W, 100, 30, ['#1e2a0c', '#2c3a12', '#42521a'], 3.4); if (P.down > 130) { yield; B.grass(P, 0, P.W, 140, 34, ['#1a240a', '#263410'], 3.6); }
      } },
      near: { wide: 2000, up: 10, down: null, speed: 1.8, haze: 0, ramp: 'foliage', *paint(P) {
        yield* every(P, 330, 0.8, x => { const y = P.down; B.grass(P, x - 90, x + 90, y + 4, 66, ['#141c08', '#1e2a0c', '#2c3812'], 4.5, 0.1); for (let i = 0; i < 7; i++) { const q = x - 60 + i * 20 + 8 * P.R(), h = 48 + 26 * P.R(); B.line(P, [[q, y], [q + 5, y - h]], 2.4, '#4a4212'); for (let j = 0; j < 4; j++) for (const d of [-1, 1]) B.oval(P, q + 5 + d * 2.6, y - h - j * 5, 2.4, 4, j % 2 ? '#8a6a1c' : '#a8842a', d * 0.5); } });
      } }
    }
  };

  // Along the pond, under the cherry trees
  const PINK = ['#b0647e', '#d98aa6', '#f4b4ca', '#ffd6e2', '#fff2f6'], MOSS = ['#1c3a30', '#2f5a42', '#4c7c50', '#7fa65e'];
  const cherry = (P, x, y, h, w) => {
    const s = (P.R() - 0.5) * 50, d0 = s < 0 ? 1 : -1, bark = ['#4a2c34', '#94625c'];
    B.bough(P, [[x, y], [x + s * 0.2 - 6, y - h * 0.22], [x + s * 0.5 + 6, y - h * 0.42], [x + s, y - h * 0.68], [x + s * 1.2, y - h * 0.86]], h * 0.1, h * 0.03, ...bark);
    const boughs = [[d0, 0.36, 0.5, 1], [-d0, 0.48, 0.68, 0.85], [d0, 0.62, 0.86, 0.55]];
    for (const [d, from, to, far] of boughs) B.bough(P, [[x + s * from, y - h * from], [x + s * 0.5 + d * w * far * 0.6, y - h * (to - 0.02)], [x + s * 0.6 + d * w * far, y - h * to]], h * 0.04, h * 0.016, ...bark);
    // Blossom lies in flat clouds on every bough, with sky between them
    const puff = (px, py, r) => { for (let i = 0; i < 3; i++) B.leaves(P, px + (i - 1) * r * 0.75, py + (P.R() - 0.5) * r * 0.3 + (i === 1 ? -r * 0.16 : 0), r * (0.62 + 0.2 * P.R()), r * (0.4 + 0.12 * P.R()), PINK, { leaf: 4.6 }); };
    for (const [d, , to, far] of boughs) { puff(x + s * 0.6 + d * w * far, y - h * to - 4, w * 0.46); puff(x + s * 0.55 + d * w * far * 0.42, y - h * (to + 0.05) - 4, w * 0.36); }
    puff(x + s * 1.2, y - h * 0.95, w * 0.5); puff(x + s, y - h * 0.8, w * 0.42);
  };
  const lantern = (P, x, y, h) => {
    const c = ['#5c6660', '#8c968a', '#bcc2ae'], b = (w, y0, y1, k) => { B.shape(P, x, y, [[-w, y0], [w, y0], [w, y1], [-w, y1]].map(p => [p[0] * h, p[1] * h]), c[k]); B.shape(P, x, y, [[-w, y0], [-w * 0.3, y0], [-w * 0.3, y1], [-w, y1]].map(p => [p[0] * h, p[1] * h]), c[Math.min(2, k + 1)]); };
    b(0.24, 0, -0.1, 0); b(0.1, -0.08, -0.5, 1); b(0.2, -0.48, -0.56, 0); b(0.15, -0.54, -0.76, 1);
    B.shape(P, x, y, [[-0.08, -0.57], [0.08, -0.57], [0.08, -0.73], [-0.08, -0.73]].map(p => [p[0] * h, p[1] * h]), '#ffdf9a');
    B.shape(P, x, y, [[-0.32, -0.74], [0.32, -0.74], [0.14, -0.9], [-0.14, -0.9]].map(p => [p[0] * h, p[1] * h]), c[0]); B.shape(P, x, y, [[-0.32, -0.76], [0, -0.78], [0, -0.9], [-0.14, -0.9]].map(p => [p[0] * h, p[1] * h]), c[1]);
    B.oval(P, x, y - h * 0.94, h * 0.05, h * 0.06, c[1]); P.light(x, y - h * 0.65, h * 0.5, '#ffc878', 0.55);
  };
  WORLDS['cherry-blossoms'] = {
    night: [0.42, 0.44, 0.72], body: { body: '#7a5a78', shade: '#4a3a5c', rim: '#fff0dc', rimSide: -1, rimPower: 1, show: 0.88 }, dust: ['#ffd6e2', '#fff2f6', '#e8d8b8'], air: 'petal',
    planes: {
      far: { wide: 1300, up: 130, down: 30, speed: 0.12, haze: 0.45, ramp: 'foliage', *paint(P) {
        B.land(P, B.ridge(P, -44, 46, 300, 21), ['#8fb0a4', '#7ba092', '#6a9484'], 70, ['#d8e0c8', 2.5, 0.5]); yield;
        yield* every(P, 74, 1, x => B.leaves(P, x, -26 - 9 * P.R(), 22 + 12 * P.R(), 15 + 8 * P.R(), P.R() < 0.6 ? ['#a8748a', '#cf94aa', '#eab6c8', '#ffdbe6'] : ['#3f6e58', '#5c8a68', '#86a878'], { leaf: 4.6 }));
        B.land(P, B.ridge(P, -12, 12, 150, 27), ['#5c8a64', '#4a7a5c', '#3c6a54'], 40, ['#a8c484', 2.5, 0.7]);
      } },
      mid: { wide: 1900, up: 285, down: 20, speed: 0.5, haze: 0.1, ramp: 'petal', *paint(P) {
        B.fade(P, -26, 20, '#3c6a50', 0, 1);
        // A low red fence joins the trees
        { const c = '#c8432e', d = '#8a2a26'; for (const y of [-36, -20]) { B.line(P, [[0, y + 2], [P.W, y + 2]], 4, d); B.line(P, [[0, y], [P.W, y]], 3, c); } const n = Math.round(P.W / 58); for (let i = 0; i < n; i++) { const x = (i + 0.5) * P.W / n; B.line(P, [[x, 0], [x, -42]], 6, d); B.line(P, [[x - 1, 0], [x - 1, -42]], 3, '#e8644a'); B.oval(P, x, -45, 4.4, 3.4, '#f0a040'); } } yield;
        yield* every(P, 380, 0.7, x => { cherry(P, x, 0, 200 + 60 * P.R(), 74 + 26 * P.R()); });
        yield* every(P, 620, 0.5, x => lantern(P, x + 150, 2, 74));
        yield* every(P, 120, 1, x => B.leaves(P, x, -4, 24 + 10 * P.R(), 14 + 6 * P.R(), MOSS));
        B.grass(P, 0, P.W, 5, 20, MOSS.concat('#a8c070'), 3); yield; B.strew(P, -18, 6, 80, 3.4, 2.2, ['#ffd6e2', '#fff2f6', '#f4b4ca']);
      } },
      ground: { wide: 1200, up: 24, down: null, speed: 1, haze: 0.03, ramp: 'soft', rough: 0.13, fine: 0.7, flat: 3, *paint(P) {
        B.band(P, -20, P.down, ['#e6cfae', '#eed9ba', '#d3b89a', '#7c8a68', '#2f5a48', '#1c4038']);
        B.strew(P, -14, 30, 70, 11, 2.6, ['#fbecd2', '#cdb092', '#d8bea0'], 0.5); yield;
        B.strew(P, -16, 34, 150, 3.6, 2.1, ['#ffc2d4', '#fff0f4', '#f09cb8', '#ffd6e2']); yield;
        B.grass(P, 0, P.W, -14, 13, MOSS.concat('#a8c070'), 3.2);
      } },
      front: { wide: 1500, up: 0, down: null, speed: 1.28, haze: 0, ramp: 'foliage', *paint(P) {
        const line = B.ridge(P, 38, 8, 100, 14);
        B.land(P, line, ['#6a9a5c', '#3c6e4c', '#22483c', '#163430'], 60); yield;
        B.grass(P, 0, P.W, x => line(x) + 6, 22, ['#4c7c50', '#7fa65e', '#a8c070', '#2f5a42'], 2.8); yield;
        B.strew(P, 40, Math.min(P.down, 120), 150, 4, 2.4, ['#ffc2d4', '#fff0f4', '#f09cb8']); yield;
        yield* every(P, 74, 1, x => { const y = 40 + 20 * P.R(); B.line(P, [[x, y + 16], [x + 3, y - 8]], 2.6, '#4c7c50'); B.oval(P, x - 2, y - 12, 4, 7, '#7a6ad0', -0.5); B.oval(P, x + 7, y - 12, 4, 7, '#9a8af0', 0.5); B.oval(P, x + 3, y - 8, 3.4, 5, '#c8b8ff'); });
        B.grass(P, 0, P.W, 74, 30, ['#1c4038', '#2f5a42', '#3f6e4a'], 3); yield; B.grass(P, 0, P.W, 112, 32, ['#14302c', '#22483a'], 3.4); if (P.down > 130) { yield; B.grass(P, 0, P.W, 150, 36, ['#12282a', '#1c3c34'], 3.6); }
      } },
      near: { wide: 2000, up: 10, down: null, speed: 1.8, haze: 0, ramp: 'foliage', *paint(P) {
        yield* every(P, 360, 0.8, x => { const y = P.down; B.grass(P, x - 80, x + 80, y + 4, 60, ['#0e2424', '#16342e', '#1e443a'], 4.5, 0.1); B.crown(P, x + 30, y + 4, 44, 26, ['#7a3e5a', '#a85e7c', '#cf86a2', '#eeb0c4'], { leaf: 6, balls: 4 }); });
      } }
    }
  };

  // The rose garden at sunset
  const ROSE = [['#6a0c22', '#d02840', '#ff7a84'], ['#8a2a4a', '#ec6a8c', '#ffb8c6'], ['#a86a70', '#f6d0cc', '#fff6f0'], ['#7a0a16', '#b81a2c', '#f04a50']], VINE = ['#0c1c14', '#16301e', '#285030', '#4a7038', '#8a8a44'];
  const hedge = (P, x, y, rx, ry, n, size) => { B.leaves(P, x, y, rx, ry, VINE, { leaf: 5, lx: 0.4 }); for (let i = 0; i < n; i++) { const a = P.R() * TAU, d = Math.sqrt(P.R()) * 0.85; B.rose(P, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, size * (0.7 + 0.5 * P.R()), ROSE[P.R() * 4 | 0]); } };
  WORLDS['rose-petals'] = {
    night: [0.5, 0.42, 0.72], body: { body: '#7c3f48', shade: '#4a2236', rim: '#ffd29a', rimSide: -1, rimPower: 1.3, show: 0.84 }, dust: ['#ff9aa8', '#ffd6d0', '#e8a880'], air: 'petal',
    planes: {
      far: { wide: 1300, up: 120, down: 30, speed: 0.12, haze: 0.4, ramp: 'petal', *paint(P) {
        B.land(P, B.ridge(P, -42, 44, 280, 31), ['#a85a48', '#94504a', '#7c4444'], 70, ['#ffbe84', 2.5, 0.6]); yield;
        const near = B.ridge(P, -22, 22, 210, 37);
        B.land(P, near, ['#8a4a40', '#6e3c3c', '#4e3032'], 50, ['#ffb27a', 2.5, 0.6]); yield;
        for (let row = 0; row < 5; row++) { B.strew(P, -26 + row * 9, -20 + row * 10, 150, 4 + row * 0.6, 2.6 + row * 0.4, ['#e05a64', '#ff9a94', '#f6c8b8', '#a82a3c', '#3a4a2c'], 0.9); yield; }
      } },
      mid: { wide: 1800, up: 245, down: 20, speed: 0.5, haze: 0.1, ramp: 'foliage', *paint(P) {
        // Arches with climbing roses, hedges between them
        yield* every(P, 600, 0.4, x => {
          const w = 62, h = 205, arc = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; arc.push([x - Math.cos(a) * w, -h + w - Math.sin(a) * w]); }
          for (const o of [0, 11]) B.line(P, [[x - w + o, 0], ...arc.map(p => [p[0] + (p[0] < x ? o : -o) * 1, p[1] + o]), [x + w - o, 0]], 4, o ? '#7a4a34' : '#b8784a');
          for (let i = 0; i < 24; i++) { const q = i / 23, p = q < 0.3 ? [x - w, -(h - w) * q / 0.3] : q > 0.7 ? [x + w, -(h - w) * (1 - q) / 0.3] : arc[Math.round((q - 0.3) / 0.4 * 14)]; B.leaves(P, p[0] + (P.R() - 0.5) * 8, p[1] + (P.R() - 0.5) * 8, 12 + 5 * P.R(), 11 + 4 * P.R(), VINE, { leaf: 4.4 }); if (P.R() < 0.62) B.rose(P, p[0] + (P.R() - 0.5) * 14, p[1] + (P.R() - 0.5) * 10, 7 + 4 * P.R(), ROSE[P.R() * 4 | 0]); }
        });
        B.fade(P, -18, 20, '#1c2c1c', 0, 1);
        yield* every(P, 74, 0.8, x => hedge(P, x, -14 - 9 * P.R(), 46 + 14 * P.R(), 30 + 12 * P.R(), 5, 8.5));
        B.strew(P, -8, 8, 70, 4.4, 2.8, ['#ff8a94', '#ffd0c8', '#c82a40', '#ffece4']);
      } },
      ground: { wide: 1200, up: 24, down: null, speed: 1, haze: 0.03, ramp: 'soft', rough: 0.15, fine: 0.7, flat: 3, *paint(P) {
        B.band(P, -20, P.down, ['#c98a68', '#d89a74', '#b0705a', '#6e4440', '#33292a', '#1c2018']);
        B.strew(P, -14, 32, 70, 11, 2.6, ['#e8b088', '#a86850', '#c07c60'], 0.5); yield;
        B.strew(P, -17, 36, 230, 4.4, 2.5, ['#ff7a88', '#ffc4be', '#c82a40', '#ffe6dc', '#e84a5c']); yield;
        B.grass(P, 0, P.W, -15, 9, VINE.slice(1), 3.4);
      } },
      front: { wide: 1500, up: 0, down: null, speed: 1.28, haze: 0, ramp: 'foliage', *paint(P) {
        B.land(P, B.ridge(P, 46, 9, 100, 44), ['#2c4a2a', '#1c3420', '#122218', '#0c1812'], 60); yield;
        yield* every(P, 58, 0.9, x => hedge(P, x, 60 + 6 * P.R(), 38 + 10 * P.R(), 19 + 5 * P.R(), 4, 9));
        for (let y = 86; y < P.down + 10; y += 24) yield* every(P, 66, 0.9, x => hedge(P, x, y + 8 * P.R(), 46, 22, 4, 10.5));
        B.strew(P, 40, 56, 70, 4.6, 2.8, ['#ff8a94', '#ffd0c8', '#e84a5c']);
      } },
      near: { wide: 2000, up: 10, down: null, speed: 1.8, haze: 0, ramp: 'foliage', *paint(P) {
        yield* every(P, 380, 0.8, x => { const y = P.down; B.leaves(P, x, y + 6, 70, 34, ['#08120c', '#10221a', '#1c3622'], { leaf: 7 }); for (let i = 0; i < 4; i++) B.rose(P, x - 42 + i * 28 + 8 * P.R(), y - 10 - 12 * P.R(), 14 + 4 * P.R(), [['#4a0818', '#94182c', '#cc4656'], ['#5c1c34', '#b04868', '#dc8a9c']][i % 2]); });
      } }
    }
  };

  // The promenade in the rain
  WORLDS['heart-rain'] = {
    night: null, body: { body: '#a05a90', shade: '#5a2a62', rim: '#ffc4cc', rimSide: 1, rimPower: 1.35, show: 0.86 }, dust: ['#ffb8d8', '#ff80b8', '#e0c0ff'], air: 'rain',
    planes: {
      far: { wide: 1300, up: 150, down: 30, speed: 0.12, haze: 0.34, ramp: 'rock', *paint(P) {
        B.land(P, B.ridge(P, -46, 44, 300, 51), ['#5c1c5a', '#4c1650', '#3a1244'], 70, ['#e05a94', 2.5, 0.5]); yield;
        // A small town, everybody at home
        yield* every(P, 34, 0.7, (x, i) => {
          const h = 22 + 44 * Math.pow(P.R(), 1.6), w = 11 + 7 * P.R(), c = mix(rgb('#3c1246'), rgb('#571c56'), P.R()), roof = P.R();
          B.shape(P, x, 4, [[-w, 0], [-w, -h], [w, -h], [w, 0]], c); B.shape(P, x, 4 - h + 1, roof < 0.6 ? [[-w - 2, 0], [0, -w * 0.9], [w + 2, 0]] : [[-w, 0], [-w, -3], [w, -3], [w, 0]], '#2c0c38');
          for (let y = -h + 9; y < -8; y += 11) for (const q of [-0.45, 0.45]) if (P.R() < 0.5) { B.shape(P, x + q * w, 4 + y, [[-2.4, 0], [-2.4, -5], [2.4, -5], [2.4, 0]], P.R() < 0.7 ? '#ffb070' : '#ff8ab0'); if (P.R() < 0.3) P.light(x + q * w, 2 + y, 14, '#ff9a60', 0.6); }
        });
        B.fade(P, -14, 32, '#33103e', 0, 1);
      } },
      mid: { wide: 1800, up: 235, down: 20, speed: 0.5, haze: 0.07, ramp: 'rock', *paint(P) {
        B.fade(P, -14, 20, '#2a0c36', 0, 1);
        yield* every(P, 300, 0.6, x => { B.bough(P, [[x, 0], [x + 4, -60], [x - 3, -110]], 12, 6, '#240a2e', '#7a2a5c', 1); B.crown(P, x, -140, 52, 42, ['#2c0c38', '#4c164e', '#7c2460', '#c0407c'], { leaf: 5.4, balls: 6, lx: 0.5 }); });
        { const c = '#1e0828', l = '#a83a74'; B.line(P, [[0, -40], [P.W, -40]], 5, c); B.line(P, [[0, -42], [P.W, -42]], 1.8, l); B.line(P, [[0, -12], [P.W, -12]], 3, c); const n = Math.round(P.W / 15); for (let i = 0; i < n; i++) { const x = (i + 0.5) * P.W / n, big = i % 8 === 0; B.line(P, [[x, 0], [x, -40]], big ? 6 : 2.2, c); if (big) { B.oval(P, x, -46, 5, 5, c); B.oval(P, x + 1.4, -48, 2, 2, l); } } } yield;
        yield* every(P, 450, 0.3, x => {
          B.line(P, [[x, 2], [x, -178]], 6, '#1e0828'); B.line(P, [[x + 1.8, 0], [x + 1.8, -176]], 1.8, '#d05a90'); B.line(P, [[x, -14], [x, 2]], 11, '#1e0828');
          B.line(P, [[x - 12, -166], [x, -174], [x + 12, -166]], 3, '#1e0828'); B.shape(P, x, -178, [[-9, 0], [-13, -24], [13, -24], [9, 0]], '#ffd0a0'); B.shape(P, x, -178, [[-5, -2], [-7, -22], [3, -22], [2, -2]], '#fff2d8'); B.shape(P, x, -202, [[-16, 0], [0, -13], [16, 0]], '#1e0828');
          P.light(x, -190, 92, '#ff9a78', 0.9);
        });
      } },
      ground: { wide: 1200, up: 24, down: null, speed: 1, haze: 0.05, ramp: 'water', rough: 0.2, fine: 0.8, flat: 3.4, *paint(P) {
        B.band(P, -18, P.down, ['#8a3a78', '#7a3070', '#5c2260', '#3c1448', '#260c34', '#1a0828']);
        for (const [y, gap, off] of [[-10, 40, 0], [4, 48, 24], [20, 58, 10]]) { B.line(P, [[0, y], [P.W, y]], 1.8, '#3a1248', 0.7); const n = Math.round(P.W / gap); for (let i = 0; i < n; i++) { const x = i * P.W / n + off; B.line(P, [[x, y], [x - 6, y + 13]], 1.8, '#3a1248', 0.6); } } yield;
        B.strew(P, -14, 30, 60, 17, 2.2, ['#ff8ab4', '#ffb08a', '#e85a9c', '#ffd0c8'], 0.45); yield;
        yield* every(P, 150, 0.9, x => { B.oval(P, x, 26 + 5 * P.R(), 42, 4, '#ff9ab8', 0, 0.28); B.oval(P, x + 6, 26, 20, 1.8, '#ffd8c8', 0, 0.5); });
        B.line(P, [[0, 38], [P.W, 38]], 5, '#7c3474'); B.line(P, [[0, 35], [P.W, 35]], 2, '#ff9ac0', 0.6);
      } },
      front: { wide: 1500, up: 0, down: null, speed: 1.28, haze: 0, ramp: 'water', rough: 0.25, flat: 3.4, *paint(P) {
        B.band(P, 44, P.down, ['#5a2062', '#481a56', '#361248', '#260c36', '#180722']); B.line(P, [[0, 45], [P.W, 45]], 3, '#2a0c36'); yield;
        for (let y = 54; y < P.down; y += 11) { B.strew(P, y, y + 9, 26, 26, 1.6, ['#ff7ab0', '#c84a94', '#ffa890', '#8a3a90'], 0.4); yield; }
        yield* every(P, 190, 0.9, x => { const y = 62 + 26 * P.R(); for (let i = 3; i > 0; i--) { P.ctx.strokeStyle = css('#ffb8d4', 0.55 - i * 0.1); P.ctx.lineWidth = 2; P.at(x, i * 15, X => { P.ctx.beginPath(); P.ctx.ellipse(X, y, i * 13, i * 3.6, 0, 0, TAU); P.ctx.stroke(); }); } });
      } },
      near: { wide: 2000, up: 10, down: null, speed: 1.8, haze: 0, ramp: 'foliage', *paint(P) {
        yield* every(P, 400, 0.8, x => { const y = P.down; B.grass(P, x - 70, x + 70, y + 4, 74, ['#140420', '#220830', '#3a1044'], 5, -0.1); for (let i = 0; i < 3; i++) B.oval(P, x - 30 + i * 30, y - 24 - 20 * P.R(), 5, 5, '#ff80b0', 0, 0.8); });
      } }
    }
  };

  // A shore where the plants glow
  const DEEP = ['#0a0c2c', '#141644', '#23246a', '#3c3a94'];
  WORLDS['starry-romance'] = {
    night: null, body: { body: '#4c4c98', shade: '#242458', rim: '#c8bcff', rimSide: 1, rimPower: 1.35, show: 0.86 }, dust: ['#a8fff0', '#d0b8ff', '#ffb8e8'], air: 'glow',
    planes: {
      far: { wide: 1300, up: 130, down: 30, speed: 0.12, haze: 0.3, ramp: 'rock', *paint(P) {
        B.land(P, B.ridge(P, -44, 46, 320, 61), ['#2a2468', '#1e1c54', '#161644'], 70, ['#8a6ad8', 2.5, 0.6]); yield;
        const near = B.ridge(P, -18, 20, 230, 67);
        yield* every(P, 40, 1, x => B.fir(P, x, near(x) + 4, 30 + 34 * P.R(), ['#0e1038', '#191a50']));
        B.land(P, near, ['#14143e', '#0e1036'], 40, ['#5c56b8', 2, 0.6]);
      } },
      mid: { wide: 1800, up: 220, down: 20, speed: 0.5, haze: 0.06, ramp: 'foliage', *paint(P) {
        B.fade(P, -22, 20, '#0c0e34', 0, 1);
        yield* every(P, 210, 0.8, x => { const n = 4 + P.R() * 3 | 0; for (let i = 0; i < n; i++) { const s = (P.R() - 0.5) * 60, h = 70 + 90 * P.R(), q = x + s; B.line(P, [[q, 0], [q + s * 0.1, -h * 0.6], [q + s * 0.3, -h]], 2.6, '#2a2c78'); B.line(P, [[q + s * 0.3, -h], [q + s * 0.34, -h - 17]], 6.5, '#4c3a8c'); } });
        // Bell flowers taller than her, each with a light inside
        yield* every(P, 300, 0.8, (x, i) => {
          const h = 112 + 66 * P.R(), d = P.R() < 0.5 ? -1 : 1, c = i % 2 ? ['#2a8a9c', '#5ce8e0', '#d8fff6'] : ['#8a3a9c', '#f07ad8', '#ffe0f8'];
          B.line(P, [[x, 0], [x + d * 4, -h * 0.6], [x + d * 16, -h], [x + d * 34, -h + 2], [x + d * 42, -h + 14]], 4, '#2c3488'); B.oval(P, x + d * 14, -h * 0.3, 20, 6, '#23307a', -d * 0.5);
          B.shape(P, x + d * 42, -h + 12, [[-6, 0], [-16, 30], [-8, 25], [0, 33], [8, 25], [16, 30], [6, 0]], c[0]); B.shape(P, x + d * 42, -h + 14, [[-4, 0], [-10, 24], [0, 26], [8, 22], [3, 0]], c[1]); B.oval(P, x + d * 42, -h + 32, 5, 7, c[2]);
          P.light(x + d * 42, -h + 32, 52, c[1], 0.8);
        });
        yield* every(P, 88, 1, x => B.leaves(P, x, -5, 28 + 12 * P.R(), 17 + 8 * P.R(), DEEP));
        B.grass(P, 0, P.W, 5, 26, DEEP.concat('#5a58c0'), 3.2); yield;
        for (let i = 0; i < 26; i++) { const x = P.R() * P.W, y = -8 - 22 * P.R(); B.oval(P, x, y, 2.6, 2.6, i % 3 ? '#9affec' : '#ffb0ec'); if (i % 3 === 0) P.light(x, y, 15, '#7af0e0', 0.5); }
      } },
      ground: { wide: 1200, up: 24, down: null, speed: 1, haze: 0.04, ramp: 'soft', rough: 0.2, fine: 0.7, flat: 3, *paint(P) {
        B.band(P, -20, P.down, ['#4a4298', '#544aa6', '#3a3484', '#22205c', '#12123c', '#0a0a28']);
        B.strew(P, -14, 32, 80, 12, 2.4, ['#6e60c4', '#302c74', '#4c5cb0'], 0.5); yield;
        B.strew(P, -15, 34, 70, 2.1, 1.7, ['#c8fff4', '#ffd0f4', '#fff6d0', '#a8b4ff']); yield;
        B.grass(P, 0, P.W, -14, 14, DEEP.concat('#5a58c0', '#3c78a8'), 3.2);
      } },
      front: { wide: 1500, up: 0, down: null, speed: 1.28, haze: 0, ramp: 'foliage', *paint(P) {
        const line = B.ridge(P, 40, 8, 100, 74);
        B.land(P, line, ['#2a2c7c', '#1a1a54', '#0e0f38', '#080926'], 60); yield;
        B.grass(P, 0, P.W, x => line(x) + 6, 24, ['#2c3488', '#3c4aa8', '#4c70b8', '#1c1e5c'], 2.8); yield;
        yield* every(P, 62, 1, (x, i) => { const y = 44 + 22 * P.R(), c = [['#5ce8e0', '#e8fffa'], ['#f07ad8', '#ffe8fa'], ['#a890ff', '#f0eaff']][i % 3]; B.line(P, [[x, y + 14], [x, y]], 2, '#3c4aa8'); B.daisy(P, x, y, 7, c[0], c[1], 5); if (i % 2) P.light(x, y, 24, c[0], 0.6); });
        B.grass(P, 0, P.W, 76, 30, ['#12143f', '#1c1e5c', '#2a2c7c'], 3); yield; B.grass(P, 0, P.W, 114, 32, ['#0a0b2c', '#14164a'], 3.4); if (P.down > 130) { yield; B.grass(P, 0, P.W, 150, 36, ['#080922', '#10123c'], 3.6); }
      } },
      near: { wide: 2000, up: 10, down: null, speed: 1.8, haze: 0, ramp: 'foliage', *paint(P) {
        yield* every(P, 370, 0.8, x => { const y = P.down; B.grass(P, x - 85, x + 85, y + 4, 70, ['#05061c', '#090a2a', '#12143e'], 4.6, 0.08); B.oval(P, x + 18, y - 44, 7, 7, '#7af0e0'); P.light(x + 18, y - 44, 48, '#5ce8e0', 0.5); });
      } }
    }
  };

  // The way home through the snow
  const SNOW = ['#4a64a8', '#8aa4dc', '#c6d8f8', '#f6faff'], FIR = ['#14264e', '#28447a'], ONFIR = ['#8aa6e0', '#e6f0ff'];
  WORLDS['love-snow'] = {
    night: null, body: { body: '#5a6cac', shade: '#34407c', rim: '#e8f2ff', rimSide: -1, rimPower: 1.1, show: 0.84 }, dust: ['#ffffff', '#d8e6ff', '#b8ccf4'], air: 'snow',
    planes: {
      far: { wide: 1300, up: 140, down: 30, speed: 0.12, haze: 0.32, ramp: 'snow', *paint(P) {
        B.land(P, B.ridge(P, -40, 40, 320, 81), ['#8098d4', '#6a84c4', '#5670b0'], 60, ['#d8e6ff', 3, 0.7]); yield;
        const near = B.ridge(P, -16, 18, 230, 87);
        yield* every(P, 32, 1, x => B.fir(P, x, near(x) + 4, 34 + 40 * P.R(), ['#1c3260', '#34508c'], ['#7c98d4', '#b8ccf4']));
        for (const q of [0.2, 0.68]) { const x = P.W * q, y = near(x) + 6; B.shape(P, x, y, [[-15, 0], [-15, -14], [15, -14], [15, 0]], '#3c2a3c'); B.shape(P, x, y - 13, [[-21, 0], [0, -17], [21, 0]], '#e6f0ff'); B.shape(P, x, y - 3, [[-4, 0], [-4, -8], [4, -8], [4, 0]], '#ffc860'); P.light(x, y - 7, 30, '#ffa840', 0.8); }
        B.land(P, near, ['#b0c6f0', '#8aa6dc', '#7490cc'], 40, ['#f0f6ff', 2.5, 0.8]);
      } },
      mid: { wide: 1800, up: 275, down: 20, speed: 0.5, haze: 0.07, ramp: 'snow', *paint(P) {
        B.fade(P, -14, 20, '#8aa6dc', 0, 1);
        yield* every(P, 170, 0.9, (x, i) => B.fir(P, x, 0, 130 + 125 * P.R(), FIR, ONFIR));
        { const n = Math.round(P.W / 62); for (let i = 0; i < n; i++) { const x = (i + 0.5) * P.W / n; if (i % 9 > 5) continue; B.line(P, [[x, 0], [x, -38]], 6, '#3c2c44'); B.oval(P, x, -40, 6, 3.6, '#f6faff'); if (i % 9 < 5) for (const y of [-28, -14]) { B.line(P, [[x, y], [x + P.W / n, y]], 4, '#4a3850'); B.line(P, [[x, y - 3], [x + P.W / n, y - 3]], 2.6, '#e6f0ff'); } } } yield;
        yield* every(P, 600, 0.3, x => {
          B.line(P, [[x, 2], [x, -150]], 5.5, '#141c40'); B.line(P, [[x - 1.6, 0], [x - 1.6, -148]], 1.6, '#8aa6dc'); B.shape(P, x, -150, [[-8, 0], [-11, -21], [11, -21], [8, 0]], '#ffc870'); B.oval(P, x, -160, 4, 7, '#fff2c8');
          B.shape(P, x, -171, [[-14, 0], [0, -10], [14, 0]], '#141c40'); B.oval(P, x, -177, 13, 4.6, '#f6faff'); P.light(x, -161, 88, '#ffae50', 0.9);
        });
        yield* every(P, 92, 1, x => { B.oval(P, x, 6, 58 + 20 * P.R(), 17 + 8 * P.R(), '#a8c0ee'); B.oval(P, x - 9, 2, 44, 12, '#dce8ff'); });
      } },
      ground: { wide: 1200, up: 24, down: null, speed: 1, haze: 0.04, ramp: 'snow', rough: 0.12, fine: 0.7, flat: 2.6, *paint(P) {
        B.band(P, -20, P.down, ['#e2ecff', '#d2e0fb', '#b0c6f0', '#86a0d8', '#6480c0', '#4a64a8']);
        B.strew(P, -12, 30, 60, 17, 2.8, ['#f8fbff', '#9ab4e6', '#eaf2ff'], 0.55); yield;
        for (let i = 0, n = Math.round(P.W / 34); i < n; i++) B.oval(P, (i + 0.5) * P.W / n, i % 2 ? -5 : 5, 5.6, 2, '#7f9ad4', 0.1, 0.75); yield;
        B.strew(P, -16, 32, 40, 1.8, 1.5, ['#ffffff']);
        yield* every(P, 58, 1, x => { B.oval(P, x, -15, 36 + 10 * P.R(), 7, '#c2d4f6'); B.oval(P, x - 5, -17, 27, 4.6, '#f4f8ff'); });
      } },
      front: { wide: 1500, up: 0, down: null, speed: 1.28, haze: 0, ramp: 'snow', rough: 0.12, *paint(P) {
        B.land(P, B.ridge(P, 42, 12, 130, 94), ['#e6eeff', '#a8bfec', '#7c98d6', '#5872b6', '#40589c'], 80, ['#ffffff', 3.4, 0.9]); yield;
        yield* every(P, 150, 1, x => { const y = 56 + 10 * P.R(); B.line(P, [[x, y], [x + 5, y - 24]], 2.4, '#4a3850'); B.line(P, [[x + 2, y - 10], [x - 8, y - 20]], 2, '#4a3850'); B.line(P, [[x + 3, y - 14], [x + 14, y - 21]], 2, '#4a3850'); for (const [u, v] of [[5, -26], [-9, -21], [15, -22]]) B.oval(P, x + u, y + v, 3.4, 3.4, '#e8384c'); });
        for (let y = 80; y < P.down + 14; y += 28) { B.land(P, B.ridge(P, y, 13, 150, 99 + y), [mix([0.86, 0.92, 1], [0.42, 0.54, 0.82], Math.min(1, y / 170)), mix([0.5, 0.62, 0.86], [0.22, 0.32, 0.6], Math.min(1, y / 170))], 40, ['#dce8ff', 2.6, 0.55]); yield; }
      } },
      near: { wide: 2000, up: 10, down: null, speed: 1.8, haze: 0, ramp: 'snow', rough: 0.12, *paint(P) {
        yield* every(P, 420, 0.7, x => { const y = P.down; B.oval(P, x, y + 6, 150, 36, '#3c5498'); B.oval(P, x - 18, y + 2, 118, 27, '#5a76bc'); B.oval(P, x - 34, y - 6, 74, 15, '#8aa4dc'); });
      } }
    }
  };

  function star(r, n) { const p = []; n = n || 5; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, d = i % 2 ? r * 0.48 : r; p.push([Math.cos(a) * d, Math.sin(a) * d]); } return p; }
  B.star = star;

  /* ---------- What is in the air, close to her ---------- */

  const G = s => Array.from(s).map(WOL.glyph);
  // glyphs, colours, [down, sideways] in heights a second, how much each one sways, how many
  const AIR = {
    star:  { g: G('·✦+·'), c: ['#ffffff', '#ffe9c0', '#e0d4ff'], v: [0.06, 0], sway: 0.1, n: 14, glow: 0.5 },
    seed:  { g: G('·*°·'), c: ['#fff6da', '#ffe49a', '#ffffff'], v: [0.05, -0.12], sway: 0.2, n: 18, glow: 0.35 },
    petal: { g: G('◆●♦°'), c: ['#ffc2d4', '#ff8fa6', '#fff0f4'], v: [0.34, -0.16], sway: 0.45, n: 20, glow: 0 },
    rain:  { g: G('|/|\''), c: ['#ffa8cc', '#d890e0', '#ffd0dc'], v: [4.6, -0.7], sway: 0, n: 46, glow: 0.1 },
    glow:  { g: G('·•°·'), c: ['#9affec', '#ffb0ec', '#d8ccff'], v: [-0.05, 0], sway: 0.35, n: 20, glow: 0.9 },
    snow:  { g: G('•°*·'), c: ['#ffffff', '#e0ecff', '#c6d8f8'], v: [0.5, -0.12], sway: 0.35, n: 44, glow: 0.15 }
  };

  /* ---------- A world ---------- */

  const ORDER = ['ground', 'mid', 'far', 'front', 'near'], WHITE = [1, 1, 1], BLACK = [0, 0, 0];

  class World {
    constructor(S, id, view) {
      this.S = S; this.id = id; this.view = view; this.def = WORLDS[id] || WORLDS['clear-sky'];
      this.T = {}; this.ready = false; this.t = 0;
      this.sky = null; this.tint = [1, 1, 1]; this.night = -1;
      const A = AIR[this.def.air], R = S.rand;
      this.air = Array.from({ length: Math.round(A.n * clamp(view.W / 270, 0.4, 1.2)) }, () => ({ x: R(), y: R(), p: R() * 9, k: 0.6 + 0.8 * R(), g: A.g[R() * A.g.length | 0], c: rgb(A.c[R() * A.c.length | 0]) }));
      this.job = this.bake();
    }
    *bake() {
      const { S, view, def } = this, low = (view.rows - view.ground) * view.aspect / view.scale * 100;
      for (const name of ORDER) {
        const p = def.planes[name], down = p.down === null ? low : p.down;
        const P = new Sheet(view, Math.max(p.wide, view.W / view.scale * 104), p.up, down, S.rand, true);
        // The canvas puts work off until somebody looks: look after every step, so it stays in small pieces
        for (const step of p.paint(P)) { P.ctx.getImageData(0, 0, 1, 1); yield step; }
        yield* P.print(Object.assign({ fill: 0.88, ink: 1.16, rough: 0.16 }, p), S.atlas);
        this.T[name] = P;
      }
      if (WOL.RunnerThings) yield* WOL.RunnerThings.bake(this);
    }
    // Paint for about ms milliseconds. True when everything is there
    work(ms) {
      if (this.ready) return true;
      const end = performance.now() + ms;
      do { if (this.job.next().done) { this.ready = true; this.job = null; break; } } while (performance.now() < end);
      return this.ready;
    }

    /* The colour of the real sky, right above the horizon. The planes take
       some of it, so they stand in the light of the weather behind them. */
    look(fb, dt) {
      const { view, S } = this, up = view.ground - 1.9 * view.scale / view.aspect;
      let r = 0, g = 0, b = 0, n = 0;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) {
        const y = Math.max(0, Math.round(up - j * 2.5)), k = y * fb.cols + Math.min(fb.cols - 1, Math.round((i + 0.5) / 16 * fb.cols));
        r += fb.br[k]; g += fb.bg[k]; b += fb.bb[k]; n++;
      }
      r = Math.min(1, r / n); g = Math.min(1, g / n); b = Math.min(1, b / n);
      if (!this.sky) this.sky = [r, g, b];
      const q = damp(1.6, dt);
      this.sky[0] += (r - this.sky[0]) * q; this.sky[1] += (g - this.sky[1]) * q; this.sky[2] += (b - this.sky[2]) * q;
      const N = this.def.night, k = N ? clamp(S.mood.night, 0, 1) : 0;
      if (this.night < 0) this.night = k;
      this.night += (k - this.night) * q;
      // Clouds are white: they wear whatever colour the sky has
      const F = this.def.follow || 0, top = Math.max(0.05, this.sky[0], this.sky[1], this.sky[2]);
      if (N) for (let i = 0; i < 3; i++) this.tint[i] = (1 + (N[i] - 1) * this.night) * (1 + (Math.min(1, this.sky[i] / top + 0.12) - 1) * F);
    }

    plane(fb, name, dist) {
      const T = this.T[name], v = this.view, p = this.def.planes[name];
      if (!T) return;
      const shift = Math.floor(dist * v.scale * p.speed);
      // What the next plane hides anyway is left out
      const next = { far: 'ground', mid: 'ground', ground: 'front' }[name], N = next && this.T[next];
      lay(fb, T, shift, v.ground - T.top, this.tint, this.sky || BLACK, p.haze || 0, N ? Math.min(fb.rows, v.ground - N.top + N.solid) : fb.rows);
      // Lamps shine more the darker it is
      const dim = this.def.night ? 0.25 + 0.75 * this.night : 1;
      for (const l of T.lights) {
        const r = l.r * T.k, y = v.ground + l.y * T.k / v.aspect, p = l.p * 0.42 * dim * (0.88 + 0.12 * Noise.noise2(this.t * 1.7, l.seed));
        for (let x = (((l.x * T.k - shift) % T.cols) + T.cols) % T.cols - T.cols; x < v.cols + r; x += T.cols) if (x > -r) halo(fb, x, y, r, l.c, p);
      }
    }
    /* A breath of haze between the weather and the road: what is far gets
       paler, so the road stays readable. More on a phone, where the scene is close. */
    veil(fb) {
      const v = this.view, C = this.sky, low = Math.min(fb.rows, v.ground), tall = 3 * v.scale / v.aspect, most = v.wide ? 0.16 : 0.46;
      for (let r = Math.max(0, Math.floor(low - tall)); r < low; r++) {
        const f = most * smooth(0, 0.55, 1 - (low - r) / tall), k = 1 - f, R = C[0] * f, G = C[1] * f, B = C[2] * f;
        for (let i = r * fb.cols, e = i + fb.cols; i < e; i++) {
          fb.br[i] = fb.br[i] * k + R; fb.bg[i] = fb.bg[i] * k + G; fb.bb[i] = fb.bb[i] * k + B; fb.lr[i] = fb.lr[i] * k + R; fb.lg[i] = fb.lg[i] * k + G; fb.lb[i] = fb.lb[i] * k + B;
          fb.ir[i] = fb.ir[i] * k + R; fb.ig[i] = fb.ig[i] * k + G; fb.ib[i] = fb.ib[i] * k + B; fb.glow[i] *= k;
        }
      }
    }
    behind(fb, dist, dt) {
      this.t += dt; this.look(fb, dt); this.veil(fb);
      this.plane(fb, 'far', dist); this.plane(fb, 'mid', dist); this.plane(fb, 'ground', dist);
    }
    // flow: heights a second at which the world passes, for what hangs in the air
    before(fb, dist, dt, flow) {
      this.plane(fb, 'front', dist);
      this.drift(fb, dt, flow || 0);
      this.plane(fb, 'near', dist);
    }
    drift(fb, dt, flow) {
      const A = AIR[this.def.air], v = this.view, w = v.W / v.scale, h = v.H / v.scale, wind = this.S.wind.x * 0.35;
      for (const p of this.air) {
        p.x += ((A.v[1] - flow * 0.9 + wind) * p.k + Math.sin(this.t * 1.3 + p.p) * A.sway * 0.4) * dt / w; p.y += (A.v[0] * p.k + Math.cos(this.t * 1.1 + p.p * 2) * A.sway * 0.2) * dt / h;
        if (p.x < -0.02 || p.x > 1.04) p.x -= Math.floor(p.x / 1.04) * 1.04; if (p.y < -0.02 || p.y > 1.02) { p.y -= Math.floor(p.y); p.x = this.S.rand(); }
        const c = Math.floor(p.x * v.cols), r = Math.floor(p.y * v.rows);
        if (fb.inside(c, r)) fb.ink(r * fb.cols + c, p.g, p.c[0] * this.tint[0], p.c[1] * this.tint[1], p.c[2] * this.tint[2], 0.45 + 0.4 * p.k * 0.7, A.glow);
      }
    }
  }

  WOL.RunnerTrack = { World, WORLDS, Sheet, B, css, lay, halo, WHITE };
})(window);
