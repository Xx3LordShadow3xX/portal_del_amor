/* ========================================
   THEME / CLEAR SKY

   The calm state and the first thing a visitor sees. The old rainbow
   gradient, grown up: one huge, slow veil of rose, violet, blue and peach
   that breathes like satin, a few ribbons of silk drifting through it, and
   fine stars above. Few elements, light on the CPU, and the card stays the
   star.

   The cursor carries a little warmth: the veil swells and warms around it,
   stars near it brighten, ribbons bend around it. A click sends one soft
   ring of light outward.
   ======================================== */

(function () {
  const { Noise, Color, FrameBuffer, Field, smooth, clamp, lerp, damp, glyph } = WOL;
  const TAU = Math.PI * 2;
  const G = s => Array.from(s).map(glyph);

  // One closed loop of colour, so the gradient can travel for ever without a seam
  const SILK = Color.ramp(['#f4628f', '#cc5fb8', '#8a62e2', '#5580ee', '#6a6ee8', '#b062c8', '#f2688f', '#ff9c7c', '#ffb78e', '#ff8a86', '#f4628f']);
  const NIGHT = Color.ramp([[0, '#080720'], [0.4, '#140d38'], [0.75, '#2c1650'], [1, '#3c1a50']]);

  const wrap = v => v - Math.floor(v);

  /* ---------- The veil ---------- */

  /* Opaque and slow: a fifth of the rows is repainted per frame into a
     buffer of its own, which is then copied under everything else. */
  function veil(fb, t, S) {
    if (S.band <= 0) {
      // Both noises are stretched along the folds, so the cloth hangs in long sweeps
      const k = 1 / S.W;
      S.warp.update((c, r) => { const x = c * k, y = r * S.aspect * k, al = x * 0.90 - y * 0.43, ac = x * 0.43 + y * 0.90; return Noise.noise3(al * 1.15, ac * 2.5, t * 0.045) + 0.34 * Noise.noise3(al * 2.6 + 7, ac * 5.4, t * 0.07 + 3); });
      S.air.update((c, r) => { const x = c * k, y = r * S.aspect * k; return Noise.noise3(x * 1.2 + 20, y * 1.9, t * 0.032 + 9); });
    }
    const n = 5, step = Math.ceil(fb.rows / n);
    if (S.band < 0) paintVeil(S.veil, t, S, 0, fb.rows);
    else paintVeil(S.veil, t, S, S.band * step, Math.min(fb.rows, (S.band + 1) * step));
    S.band = (Math.max(0, S.band) + 1) % n;
    fb.copyFrom(S.veil);
  }

  // Threads follow the folds: a character for every slope, plus loose dots
  const FALLING = [G('~-∽~=≈~+'), G('~\\~`-\\~\\'), G('\\╲\\,\\╲\\¦')], RISING = [G('~-∽~=≈~+'), G('~/~\'-/~/'), G('/╱/./╱/¦')], GRAIN = G('·.·∙:·.·');

  function paintVeil(fb, t, S, r0, r1) {
    const { cols, rows } = fb, A = S.aspect, lut = SILK.lut, breathe = 1 + 0.08 * Math.sin(t * 0.42) + S.music.level * 0.16 + S.music.bass * 0.08;
    const W = S.W;
    for (let r = r0, i = r0 * cols; r < r1; r++) {
      const v = (r + 0.5) / rows, kn = NIGHT.index(v), nr = NIGHT.lut[kn], ng = NIGHT.lut[kn + 1], nb = NIGHT.lut[kn + 2], y = (r + 0.5) * A;
      for (let c = 0; c < cols; c++, i++) {
        const x = c / cols, w = S.warp.at(c, r), a = S.air.at(c, r);
        // Where the light hangs: a long arc across the sky, denser below than above
        const q = v - (0.70 + 0.09 * Math.sin(x * 3.2 + t * 0.055 + 0.4) - 0.16 * x + 0.15 * w);
        const glow = q < 0 ? Math.exp(-q * q * 8.2) : Math.exp(-q * q * 2.6);
        // Folds of satin: broad light, a narrow shine near each crest, and fine threads
        const ph = x * 5.2 + y / W * 10.5 + w * 2.5 + t * 0.11, s = 0.5 + 0.5 * Math.sin(ph), sheen = s * s, s4 = sheen * sheen, shine = s4 * s4 * s4;
        const l = glow * (0.34 + 0.44 * sheen + 0.26 * shine + 0.10 * a) * breathe;
        const k = SILK.index(wrap(x * 0.40 + v * 0.34 + w * 0.13 + a * 0.10 + 0.10 + t * 0.011));
        // Thin light is violet; only where it gathers does it show its true colour (no browns)
        const m = smooth(0.16, 0.74, l);
        const R = 0.44 + (lut[k] - 0.44) * m, Gr = 0.20 + (lut[k + 1] - 0.20) * m * (0.40 + 0.60 * m), B = 0.82 + (lut[k + 2] - 0.82) * m;
        const f = Math.min(0.92, l * 0.86);
        const br = 1 - (1 - nr) * (1 - R * f), bg = 1 - (1 - ng) * (1 - Gr * f), bb = 1 - (1 - nb) * (1 - B * f);
        fb.back(i, br, bg, bb);
        const h = Noise.hash2(c, r), fine = 0.5 + 0.5 * Math.sin(ph * 11 + h * 1.1), e = l * (0.12 + 0.95 * fine) + (h - 0.5) * 0.16;
        if (e < 0.085) continue;
        const j = (h * 53 | 0) & 7;
        let g = GRAIN[j];
        if (e > 0.24) {
          // Slope of the fold here, measured over one step of the noise grid so it turns smoothly
          const gx = 5.2 / W + (S.warp.at(c + 6, r) - S.warp.at(Math.max(0, c - 6), r)) * 0.21, gy = 10.5 / W + (S.warp.at(c, r + 3) - S.warp.at(c, Math.max(0, r - 3))) * 0.42 / A, sl = -gx / (gy || 1e-4), n = Math.abs(sl);
          g = (sl < 0 ? RISING : FALLING)[n < 0.42 ? 0 : n < 1.05 ? 1 : 2][j];
        }
        const pale = 0.14 + 0.34 * shine * glow + 0.34 * fine * l;
        fb.ink(i, g, br + (1 - br) * pale, bg + (0.90 - bg) * pale, bb + (1 - bb) * pale, clamp(e * 1.5, 0, 1), shine * glow * 0.30);
      }
    }
  }

  /* The warmth of the cursor and the ring of a click. They move faster than the
     veil, so they are laid over it fresh in every frame: the colour lifts
     towards rose and the characters swell. */
  const SWELL = G('·∙•+*✦');
  function warmth(fb, t, S) {
    const { cols, rows } = fb, A = S.aspect, rad = S.reach, my = S.my * A, ring = S.ring;
    const lift = (i, c, r, near) => {
      const R = near * 0.46, Gr = near * 0.20, B = near * 0.27;
      fb.br[i] += (1 - fb.br[i]) * R; fb.bg[i] += (1 - fb.bg[i]) * Gr; fb.bb[i] += (1 - fb.bb[i]) * B;
      fb.lr[i] += (1 - fb.lr[i]) * R; fb.lg[i] += (1 - fb.lg[i]) * Gr; fb.lb[i] += (1 - fb.lb[i]) * B;
      const h = Noise.hash2(c, r), k = near * 0.75;
      if (fb.gl[i] && fb.ia[i] > 0.34) {
        fb.ir[i] += (1 - fb.ir[i]) * k; fb.ig[i] += (0.94 - fb.ig[i]) * k; fb.ib[i] += (0.97 - fb.ib[i]) * k;
        fb.ia[i] = Math.min(1, fb.ia[i] + near * 0.7); fb.glow[i] += near * 0.28;
      } else if (h < near * 0.9) fb.ink(i, SWELL[Math.min(4, (near * 4 + h * 2) | 0)], 1, 0.86, 0.90, Math.min(1, near * 1.5), near * 0.5);
    };
    if (S.warm > 0.01) {
      const c1 = Math.min(cols - 1, Math.ceil(S.mx + rad)), r1 = Math.min(rows - 1, Math.ceil((my + rad) / A));
      for (let r = Math.max(0, Math.floor((my - rad) / A)); r <= r1; r++) for (let c = Math.max(0, Math.floor(S.mx - rad)); c <= c1; c++) {
        const dx = c + 0.5 - S.mx, dy = (r + 0.5) * A - my, d = 1 - (dx * dx + dy * dy) / (rad * rad);
        if (d > 0.05) lift(r * cols + c, c, r, d * d * d * S.warm * 0.62);
      }
    }
    if (ring) {
      const out = ring.r + 16, r1 = Math.min(rows - 1, Math.ceil((ring.y + out) / A));
      for (let r = Math.max(0, Math.floor((ring.y - out) / A)); r <= r1; r++) for (let c = Math.max(0, Math.floor(ring.x - out)), c1 = Math.min(cols - 1, Math.ceil(ring.x + out)); c <= c1; c++) {
        const d = Math.hypot(c + 0.5 - ring.x, (r + 0.5) * A - ring.y) - ring.r;
        // Sharp in front, a long soft wake behind
        const e = (d > 0 ? 1 - d / 7 : 1 + d / 26) * ring.k;
        if (e > 0.03 && d < 7) lift(r * cols + c, c, r, e * e * 0.62);
      }
    }
  }

  /* ---------- Stars ---------- */

  function makeStars(S) {
    const R = S.rand, out = [], tint = Color.palettes.stars, n = Math.round(S.cols * S.rows / 74);
    for (let i = 0; i < n; i++) {
      const v = Math.pow(R(), 1.75) * 0.82, b = Math.min(1.25, 0.24 * Math.pow((i + 0.6) / n, -0.36));
      out.push({ c: (R() * S.cols) | 0, r: (v * S.rows) | 0, b: b * (1 - 0.6 * v), col: tint[(R() * tint.length) | 0], seed: R() * 800, rate: 0.12 + R() * 0.34, lit: 0 });
    }
    return out;
  }

  const DOT = G('··∙•✦'), FLAT = glyph('─'), TALL = glyph('│');

  function stars(fb, t, S) {
    const A = S.aspect, k = damp(3, S.dt), ring = S.ring;
    for (const s of S.stars) {
      const d = Math.hypot(s.c - S.mx, (s.r - S.my) * A);
      let want = d < S.reach ? (1 - d / S.reach) * S.warm : 0;
      if (ring) want = Math.max(want, Math.exp(-Math.pow((Math.hypot(s.c - ring.x, s.r * A - ring.y) - ring.r) / 6, 2)) * ring.k * 1.3);
      s.lit += (want - s.lit) * k;
      // Slow, uneven twinkle: each star follows its own noise
      const tw = 0.62 + 0.62 * Noise.noise2(s.seed, t * s.rate), b = s.b * Math.max(0.10, tw) + s.lit * 0.75, i = s.r * fb.cols + s.c;
      if (b < 0.06) continue;
      const c = s.col, g = DOT[Math.min(4, (b * 5.2) | 0)];
      fb.ink(i, g, c[0], c[1], c[2], Math.min(1, b * 1.9), Math.min(1.8, b * b * 1.7));
      if (b > 0.74) {
        // The brightest open into a small cross of light
        const a = Math.min(0.8, (b - 0.74) * 1.7);
        for (let q = 1; q <= 3; q++) {
          const f = a * (1 - q / 4);
          if (s.c - q >= 0) fb.ink(i - q, FLAT, c[0], c[1], c[2], f, f * 0.5);
          if (s.c + q < fb.cols) fb.ink(i + q, FLAT, c[0], c[1], c[2], f, f * 0.5);
        }
        if (s.r > 0) fb.ink(i - fb.cols, TALL, c[0], c[1], c[2], a * 0.7, a * 0.4);
        fb.ink(i + fb.cols, TALL, c[0], c[1], c[2], a * 0.7, a * 0.4);
      }
    }
  }

  /* ---------- Two ribbons of silk ---------- */

  /* A rose one and a blue one, braided loosely around the same path: they
     drift apart, cross, change places. Each is a strip that also turns about
     its own length, so it is wide and sheer where we see its face and a bright
     narrow fold where we see its edge.
     Painted straight into the two halves of every cell with soft ends, which
     the renderer blends, so the cloth has no steps. */
  const ROSE = { hue: 0.985, back: 0.86, seed: 3, side: 1, tw: 2.1, w: 11 };
  const BLUE = { hue: 0.33, back: 0.16, seed: 11, side: -1, tw: 1.8, w: 10 };

  function ribbons(fb, t, S) {
    const { cols, rows } = fb, H = S.H, half = S.aspect / 2, C = S.curves;
    for (let c = 0; c < cols; c++) {
      const u = (c + 0.5) / S.W * S.span, braid = u * TAU * 1.15 - t * 0.13 + C.at(2, u) * 1.1;
      const mid = H * (0.50 + 0.15 * Math.sin(u * 4.4 + t * 0.085 + 0.5) + 0.10 * C.at(0, u) - 0.05 * u);
      const gap = H * (0.085 + 0.03 * C.at(1, u)), front = Math.cos(braid) > 0 ? 1 : -1;
      strip(fb, t, S, front > 0 ? BLUE : ROSE, c, u, mid, gap, braid, half);
      strip(fb, t, S, front > 0 ? ROSE : BLUE, c, u, mid, gap, braid, half);
    }
  }

  function strip(fb, t, S, q, c, u, mid, gap, braid, half) {
    const { cols, rows } = fb, lut = SILK.lut, mx = S.mx, my = S.my * S.aspect, scale = S.scale;
    let y = mid + q.side * gap * Math.sin(braid), near = 0;
    if (S.warm > 0.01) {
      // Bend around the cursor, like cloth over a hand
      const dx = c - mx, dy = y - my, e = Math.exp(-(dx * dx) / (S.reach * S.reach * 0.30) - (dy * dy) / (S.reach * S.reach * 0.42)) * S.warm;
      y += dy / (Math.abs(dy) + 7) * e * 15 * scale; near = e;
    }
    const slope = c ? (y - q.y) : 0; q.y = y;
    const turn = u * TAU * q.tw * 0.5 + S.curves.at(q.side > 0 ? 3 : 4, u) * 1.6 + t * 0.12 * q.side + q.seed, sn = Math.sin(turn), wide = Math.abs(sn), depth = 0.82 + 0.18 * q.side * Math.cos(braid);
    const hw = (0.9 + q.w * scale * wide * (1 + near * 0.35)) * depth * (1 + 0.25 * Math.min(1, Math.abs(slope)));
    // Folding cloth gathers light; a slow shine slides along its face
    const gather = 1 / (1 + wide * 3.2), shine = Math.pow(0.5 + 0.5 * Math.cos(turn - 0.8 + S.curves.at(1, u) * 0.8), 6);
    const x = c / cols, ends = smooth(-0.03, 0.12, x) * (1 - 0.35 * smooth(0.86, 1.02, x)), soft = half * (1 + Math.min(2, Math.abs(slope)));
    const alpha = ends * depth * (0.40 + 0.42 * gather + 0.22 * shine + 0.2 * near) * (1 + S.music.level * 0.2);
    const k = SILK.index(wrap((sn > 0 ? q.hue : q.back) + u * 0.10 + t * 0.006)), pale = clamp(0.10 + shine * 0.40 + gather * 0.50 + near * 0.2, 0, 0.88);
    const cr = lut[k], cg = lut[k + 1], cb = lut[k + 2];
    const r0 = Math.max(0, Math.floor((y - hw) / S.aspect - 0.5)), r1 = Math.min(rows - 1, Math.floor((y + hw) / S.aspect + 0.5));
    const st = Math.abs(slope), set = (slope < 0 ? RISING : FALLING)[st < 0.42 ? 0 : st < 1.05 ? 1 : 2];
    for (let r = r0; r <= r1; r++) {
      const i = r * cols + c, yy = r * S.aspect;
      face(OUT, 0, yy + half * 0.5 - y, hw, soft, alpha, pale, sn, turn, cr, cg, cb);
      face(OUT, 4, yy + half * 1.5 - y, hw, soft, alpha, pale, sn, turn, cr, cg, cb);
      const a = OUT[3], b = OUT[7], m = (a + b) * 0.5;
      if (m < 0.012) continue;
      fb.halves(i, OUT[0], OUT[1], OUT[2], a, OUT[4], OUT[5], OUT[6], b);
      // Threads run along the cloth
      const s = (yy + half - y) / hw, h = Noise.hash2(c, r), th = 0.5 + 0.5 * Math.cos(s * 12 + turn * 2 + h * 0.8), e = m * (0.16 + 0.84 * th) + (h - 0.5) * 0.14;
      if (e > 0.13) { const p = Math.min(1, 0.30 + pale * 0.7); fb.ink(i, e < 0.24 ? GRAIN[(h * 53 | 0) & 7] : set[(h * 53 | 0) & 7], lerp((OUT[0] + OUT[4]) / 2, 1, p), lerp((OUT[1] + OUT[5]) / 2, 0.95, p), lerp((OUT[2] + OUT[6]) / 2, 1, p), Math.min(1, e * 1.7), (gather * 0.55 + shine * 0.35 + near * 0.3) * m * 1.3); }
    }
  }

  // Colour and opacity of the cloth at distance d from its middle line
  const OUT = new Float32Array(8);
  function face(o, k, d, hw, half, alpha, pale, sn, turn, cr, cg, cb) {
    const edge = hw - Math.abs(d), cover = edge > half * 0.5 ? 1 : edge < -half * 0.5 ? 0 : edge / half + 0.5;
    if (cover <= 0) { o[k + 3] = 0; return; }
    const s = clamp(d / hw, -1, 1) * (sn > 0 ? 1 : -1), he = 1 / (1 + edge * edge * 0.22), hem = he * he, ro = (s - 0.35) * 0.98, round = Math.max(0, 1 - ro * ro);
    const a = cover * alpha * (0.46 + 0.34 * round + 0.30 * hem), p = clamp(pale * (0.55 + 0.6 * round) + hem * 0.22, 0, 0.92);
    o[k] = lerp(cr, 1, p) * (0.72 + 0.28 * round); o[k + 1] = lerp(cg, 0.94, p) * (0.72 + 0.28 * round); o[k + 2] = lerp(cb, 1, p) * (0.76 + 0.24 * round); o[k + 3] = Math.min(0.97, a);
  }

  /* Smooth random curves along the ribbons, sampled coarsely and interpolated
     (Catmull-Rom), because noise in every column would cost more than drawing. */
  class Curves {
    constructor(count) { this.n = 28; this.d = Array.from({ length: count }, () => new Float32Array(this.n + 3)); }
    update(t) { this.d.forEach((d, j) => { for (let i = 0; i < d.length; i++) d[i] = Noise.noise2(i / this.n * 1.7 + j * 31, t * 0.05 + j * 7); }); }
    at(j, u) {
      const d = this.d[j], p = clamp(u, 0, 1.03) * this.n, i = p | 0, f = p - i, a = d[Math.max(0, i - 1)], b = d[i], c = d[i + 1], e = d[Math.min(d.length - 1, i + 2)];
      return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a)));
    }
  }

  /* ---------- Theme ---------- */

  WOL.defineTheme('clear-sky', {
    accent: '#ff9ec4',
    wind: 'calm',
    grade: { bloom: 0.95, vignette: 0.42, gain: 1.02, smooth: 1, grain: 0.016, glassTint: [0.05, 0.035, 0.09] },
    trail: { glyphs: '✦∙··', colors: [[1, 0.93, 0.96], [1, 0.80, 0.86], [0.86, 0.84, 1], [1, 0.88, 0.76]], life: [0.6, 1.5], rate: 0.28, gravity: 0.6, drift: 3, spread: 1.6, glow: 0.7 },

    setup(S) {
      S.scale = clamp(S.W / 275, 0.55, 1.2); S.reach = 44 * S.scale; S.span = clamp(S.W / 170, 0.55, 1);
      S.veil = new FrameBuffer(S.cols, S.rows, S.atlas).clear(true); S.band = -1;
      S.warp = new Field(S.cols, S.rows, 6, 3); S.air = new Field(S.cols, S.rows, 8, 4);
      S.stars = makeStars(S); S.curves = new Curves(5);
      S.mx = S.cols * 0.6; S.my = S.rows * 0.4; S.warm = 0; S.ring = null;
    },

    update(S) {
      const P = S.pointer, dt = S.dt, on = P.active ? 1 : 0;
      if (on) {
        if (S.warm < 0.02) { S.mx = P.x; S.my = P.y; }
        const k = damp(4.5, dt); S.mx += (P.x - S.mx) * k; S.my += (P.y - S.my) * k;
      }
      S.warm += (on * (P.idle < 6 ? 1 : 0.55) - S.warm) * damp(on ? 2.2 : 1.1, dt);
      if (S.ring) { S.ring.r += 46 * S.scale * dt; S.ring.k -= dt / 3.4; if (S.ring.k <= 0) S.ring = null; }
      S.curves.update(S.t);
    },

    click(S, x, y) { S.ring = { x, y: y * S.aspect, r: 2, k: 1 }; },

    layers: [
      { name: 'veil', draw: veil },
      { name: 'warmth', draw: warmth, when: S => S.warm > 0.01 || S.ring },
      { name: 'stars', draw: stars },
      { name: 'ribbons', draw: ribbons }
    ]
  });
})();
