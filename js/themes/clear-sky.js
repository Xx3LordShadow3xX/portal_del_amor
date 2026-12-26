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

   That is the night. The sky follows her own clock: around it there is a
   sunrise, a day of slow sculpted clouds, a sunset and a dusk in which the
   lights come back. Two people watch it from a low hill. One star is warmer
   than the others (a love note; by day the sun has them), and every few
   minutes there is a secret.

   Click the two of them: they find shapes in the sky, drawn by the stars or
   built of cloud. Click the moon: it begins as the real moon of tonight and
   goes on to its next phase each time. When it is full, something is carved.

   Chapters: the veil, stars, ribbons (night) · the hours, clouds, day sky ·
   the secrets · her star and her sun · shapes in the sky · the moon · what
   the two of them do · the hill · theme
   ======================================== */

(function () {
  /* ============================================================================
     THE HIDDEN MESSAGE
     Every now and then the sky writes this: the northern lights at night, the
     clouds by day. To change it, change only the words between the two quotes.
     It is always written in capitals; accents, ñ, ¡! ¿? numbers and ♥ all work.
     One to four short words look best. Longer texts are split into two or three
     lines by themselves, or type \n where you want a new line, for example
     'TE AMO\nCATI'. This file is public, like the love notes.
     To see it right away, open the page with  ?scene=clear-sky&now=message
     (and &time=13 for the clouds, &time=23 for the lights).
     ============================================================================ */
  const SKY_MESSAGE = 'TE AMO CATI';

  const { Noise, Color, FrameBuffer, Field, Crossing, between, smooth, clamp, lerp, damp, glyph } = WOL;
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
    const N = S.now, n = 5, step = Math.ceil(fb.rows / n), r0 = S.band < 0 ? 0 : S.band * step, r1 = S.band < 0 ? fb.rows : Math.min(fb.rows, r0 + step);
    if (N.day) {
      if (S.band <= 0) castRays(S, t);
      paintDay(S.day, t, S, r0, r1);
    }
    if (N.aurora < 0.004) { S.band = (Math.max(0, S.band) + 1) % n; fb.copyFrom(S.day); return; }
    if (S.band <= 0) {
      // Both noises are stretched along the folds, so the cloth hangs in long sweeps
      const k = 1 / S.W;
      S.warp.update((c, r) => { const x = c * k, y = r * S.aspect * k, al = x * 0.90 - y * 0.43, ac = x * 0.43 + y * 0.90; return Noise.noise3(al * 1.15, ac * 2.5, t * 0.045) + 0.34 * Noise.noise3(al * 2.6 + 7, ac * 5.4, t * 0.07 + 3); });
      S.air.update((c, r) => { const x = c * k, y = r * S.aspect * k; return Noise.noise3(x * 1.2 + 20, y * 1.9, t * 0.032 + 9); });
    }
    paintVeil(S.veil, t, S, r0, r1);
    S.band = (Math.max(0, S.band) + 1) % n;
    fb.copyFrom(S.veil);
  }

  // Threads follow the folds: a character for every slope, plus loose dots
  const FALLING = [G('~-∽~=≈~+'), G('~\\~`-\\~\\'), G('\\╲\\,\\╲\\¦')], RISING = [G('~-∽~=≈~+'), G('~/~\'-/~/'), G('/╱/./╱/¦')], GRAIN = G('·.·∙:·.·');

  function paintVeil(fb, t, S, r0, r1) {
    const { cols, rows } = fb, A = S.aspect, lut = SILK.lut, breathe = (1 + 0.08 * Math.sin(t * 0.42) + S.music.level * 0.16 + S.music.bass * 0.08) * (1 - 0.28 * S.hush);
    const W = S.W, day = S.now.day ? S.day : null, K = S.now.aurora;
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
        let br, bg, bb, seen = 1;
        if (day) {
          // While there is still daylight the veil is only light, laid over that sky and behind its clouds
          seen = K * (1 - 0.85 * S.cover[r * 2 * cols + c]); const q = f * seen;
          fb.copyCell(i, day, i);
          fb.br[i] += (1 - fb.br[i]) * R * q; fb.bg[i] += (1 - fb.bg[i]) * Gr * q; fb.bb[i] += (1 - fb.bb[i]) * B * q;
          fb.lr[i] += (1 - fb.lr[i]) * R * q; fb.lg[i] += (1 - fb.lg[i]) * Gr * q; fb.lb[i] += (1 - fb.lb[i]) * B * q;
          br = (fb.br[i] + fb.lr[i]) / 2; bg = (fb.bg[i] + fb.lg[i]) / 2; bb = (fb.bb[i] + fb.lb[i]) / 2;
        } else {
          br = 1 - (1 - nr) * (1 - R * f); bg = 1 - (1 - ng) * (1 - Gr * f); bb = 1 - (1 - nb) * (1 - B * f);
          fb.back(i, br, bg, bb);
        }
        const h = Noise.hash2(c, r), fine = 0.5 + 0.5 * Math.sin(ph * 11 + h * 1.1), e = l * seen * (0.12 + 0.95 * fine) + (h - 0.5) * 0.16;
        if (e < 0.085 || seen < 0.1) continue;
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
    const A = S.aspect, k = damp(3, S.dt), ring = S.ring, pale = (1 - S.now.stars) * 1.15, day = S.now.day;
    for (const s of S.stars) {
      const d = Math.hypot(s.c - S.mx, (s.r - S.my) * A);
      let want = d < S.reach ? (1 - d / S.reach) * S.warm : 0;
      if (ring) want = Math.max(want, Math.exp(-Math.pow((Math.hypot(s.c - ring.x, s.r * A - ring.y) - ring.r) / 6, 2)) * ring.k * 1.3);
      s.lit += (want - s.lit) * k;
      // Slow, uneven twinkle: each star follows its own noise
      const tw = 0.62 + 0.62 * Noise.noise2(s.seed, t * s.rate), i = s.r * fb.cols + s.c;
      let b = s.b * Math.max(0.10, tw) + s.lit * 0.75;
      if (day) b = (b - pale * (0.35 + 0.65 * s.r / S.rows + 0.25 * s.b)) * (1 - S.cover[i + s.r * fb.cols]);      // the brightest stay longest, the low ones go first
      if (s.away) b *= 1 - s.away;                            // it has gone to stand in a picture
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
    const alpha = ends * depth * (0.40 + 0.42 * gather + 0.22 * shine + 0.2 * near) * (1 + S.music.level * 0.2) * S.now.aurora * (1 - 0.6 * S.hush);
    const k = SILK.index(wrap((sn > 0 ? q.hue : q.back) + u * 0.10 + t * 0.006)), pale = clamp(0.10 + shine * 0.40 + gather * 0.50 + near * 0.2, 0, 0.88);
    const cr = lut[k], cg = lut[k + 1], cb = lut[k + 2];
    const r0 = Math.max(0, Math.floor((y - hw) / S.aspect - 0.5)), r1 = Math.min(rows - 1, Math.floor((y + hw) / S.aspect + 0.5));
    const st = Math.abs(slope), set = (slope < 0 ? RISING : FALLING)[st < 0.42 ? 0 : st < 1.05 ? 1 : 2];
    for (let r = r0; r <= r1; r++) {
      const i = r * cols + c, yy = r * S.aspect;
      face(OUT, 0, yy + half * 0.5 - y, hw, soft, alpha, pale, sn, turn, cr, cg, cb);
      face(OUT, 4, yy + half * 1.5 - y, hw, soft, alpha, pale, sn, turn, cr, cg, cb);
      if (S.now.day) { const k = 1 - 0.85 * S.cover[(r * 2 + 1) * cols + c]; OUT[3] *= k; OUT[7] *= k; }      // clouds are nearer than the lights
      if (S.moon && Math.abs(c + 0.5 - S.moon.x) < S.moon.r + 3) { const k = 1 - 0.72 * moonShows(S) * smooth(S.moon.r + 3, S.moon.r - 1, Math.hypot(c + 0.5 - S.moon.x, yy + half - S.moon.y)); OUT[3] *= k; OUT[7] *= k; }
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

  /* ---------- The hours ----------
     The sky follows her own clock. Every row is one moment of the day; between
     two rows everything glides, so no two neighbouring minutes ever differ
     visibly. Night is the scene as it always was: from 20:20 to 4:40 nothing of
     this chapter is computed.

     sky     from the top of the picture down to the horizon
     cloud   from the shaded belly to the edge that looks into the sun
     dark    0 day .. 1 night (for the crickets)     stars, aurora   how much of them is there
     heap    how large the cumulus clouds are        silk, scales, strata   three kinds of high cloud
     glow    light around the sun     rays           lift  how far the warm band climbs above the sun
     sun, halo   colour of the disc and of the light around it     lit   light on the high clouds
     grass, earth   the hill they sit on, at its edge and further down */
  const at = (h, sky, cloud, sun, halo, lit, o) => Object.assign({ h, sky: Color.ramp(sky).lut, cloud: Color.ramp(cloud).lut, sun: Color.hex(sun), halo: Color.hex(halo), lit: Color.hex(lit) }, o);
  const DARK = [[0, '#080720'], [0.4, '#140d38'], [0.75, '#2c1650'], [1, '#3c1a50']];
  const HOURS = [
    at(4.65, DARK, ['#0d0a2c', '#1c1444', '#35205c', '#4a2a68'], '#ffb090', '#5a2a6a', '#5a3a80',
      { grass: Color.hex('#1d1240'), earth: Color.hex('#07061a'), dark: 1, stars: 1, aurora: 1, heap: 0, silk: 0, scales: 0, strata: 0, glow: 0, rays: 0, lift: 0 }),
    at(5.4, ['#0b0f36', '#1c2560', '#46488c', '#8c6c9c', '#d99492', '#ffc493'], ['#1f2354', '#3d3a74', '#7b5a8e', '#c98294', '#ffb795'], '#ffd0a0', '#ff9a8a', '#ffa08e',
      { grass: Color.hex('#3d2c5a'), earth: Color.hex('#130f30'), dark: 0.75, stars: 0.62, aurora: 0.28, heap: 0.25, silk: 0.2, scales: 0, strata: 0.8, glow: 0.5, rays: 0.2, lift: 0.30 }),
    at(6.3, ['#28519f', '#5a86cb', '#99a9da', '#d9b3cf', '#ffc3ac', '#ffe3ab'], ['#6b73b4', '#9d8fc4', '#dda6c0', '#ffc4ae', '#fff0cc'], '#fff2c4', '#ffb884', '#ffd9b8',
      { grass: Color.hex('#6c5f92'), earth: Color.hex('#2a2858'), dark: 0.3, stars: 0.2, aurora: 0, heap: 0.42, silk: 0.35, scales: 0, strata: 1, glow: 1, rays: 0.8, lift: 0.26 }),
    at(7.6, ['#3373c6', '#66a4e2', '#a3c9ee', '#d9dcee', '#ffe0d2', '#ffecc6'], ['#7f95cf', '#a9b1de', '#dcc8e2', '#ffe4dc', '#fffdf2'], '#fff8e4', '#ffdcb4', '#fff2e6',
      { grass: Color.hex('#6a8aa6'), earth: Color.hex('#2f4a7a'), dark: 0, stars: 0, aurora: 0, heap: 0.68, silk: 0.5, scales: 0, strata: 0.5, glow: 0.9, rays: 0.9, lift: 0.10 }),
    at(10, ['#2369cc', '#4f9cea', '#8cc4f7', '#c0dafb', '#e4d8f5', '#ffd9e2'], ['#7f9bdb', '#a9b7ea', '#d8cdee', '#fbe6ef', '#ffffff'], '#fffdf0', '#ffeed6', '#ffffff',
      { grass: Color.hex('#729ea2'), earth: Color.hex('#365e88'), dark: 0, stars: 0, aurora: 0, heap: 0.95, silk: 0.6, scales: 0, strata: 0, glow: 0.8, rays: 0.75, lift: 0 }),
    at(13, ['#1d62c8', '#4595e9', '#82bdf6', '#b9d5fb', '#dfd3f6', '#fdd0e2'], ['#7a95da', '#a5b1e8', '#d6c9ee', '#fbe3ee', '#ffffff'], '#fffdf2', '#fff0dc', '#ffffff',
      { grass: Color.hex('#729fa0'), earth: Color.hex('#345e88'), dark: 0, stars: 0, aurora: 0, heap: 1, silk: 0.55, scales: 0, strata: 0, glow: 0.8, rays: 0.7, lift: 0 }),
    at(16, ['#3270c6', '#699fe0', '#a7c2ec', '#dbd0e8', '#ffd6d2', '#ffe0b8'], ['#7b86cc', '#a79fd8', '#e0b8d8', '#ffdcd2', '#fffbea'], '#fff3d6', '#ffd29c', '#fff0e0',
      { grass: Color.hex('#8a9c8c'), earth: Color.hex('#39557a'), dark: 0, stars: 0, aurora: 0, heap: 0.95, silk: 0.5, scales: 0.2, strata: 0, glow: 0.95, rays: 0.95, lift: 0.08 }),
    at(17.6, ['#3c5cae', '#7f86c8', '#c497c4', '#f7a3a4', '#ffbe88', '#ffd98a'], ['#6a5ca6', '#a274b4', '#ec8fa8', '#ffba8e', '#fff0bc'], '#fff0b4', '#ffb464', '#ffd2a0',
      { grass: Color.hex('#8a6478'), earth: Color.hex('#36285a'), dark: 0.08, stars: 0, aurora: 0, heap: 0.62, silk: 0.45, scales: 0.7, strata: 0, glow: 1, rays: 1, lift: 0.22 }),
    at(18.6, ['#241f6c', '#54358f', '#a04497', '#ea5480', '#ff7f58', '#ffb95e'], ['#38235f', '#6d2f77', '#c0427a', '#ff7565', '#ffcb84'], '#ffdc8c', '#ff7a4a', '#ff8a6c',
      { grass: Color.hex('#5c2656'), earth: Color.hex('#1c0e38'), dark: 0.4, stars: 0.12, aurora: 0.10, heap: 0.28, silk: 0.25, scales: 1, strata: 0, glow: 1, rays: 0.6, lift: 0.34 }),
    at(19.4, ['#0e0c34', '#24185a', '#4c2474', '#86357e', '#c9546f', '#f58a62'], ['#1d1444', '#3b1f5c', '#6e2d70', '#b04a78', '#f07c70'], '#ff9a6a', '#e0527a', '#e0608a',
      { grass: Color.hex('#2e1648'), earth: Color.hex('#0c0826'), dark: 0.75, stars: 0.6, aurora: 0.45, heap: 0.12, silk: 0.1, scales: 0.6, strata: 0, glow: 0.5, rays: 0.15, lift: 0.34 }),
    at(20.33, DARK, ['#0d0a2c', '#1c1444', '#35205c', '#4a2a68'], '#ffb090', '#5a2a6a', '#5a3a80',
      { grass: Color.hex('#1d1240'), earth: Color.hex('#07061a'), dark: 1, stars: 1, aurora: 1, heap: 0, silk: 0, scales: 0, strata: 0, glow: 0, rays: 0, lift: 0 })
  ];

  // S.now is the row for this very minute
  function readHour(S, h) {
    const N = S.now;
    if (Math.abs(h - N.at) < 0.002) return;
    N.at = h;
    const last = HOURS.length - 1, x = h < HOURS[0].h || h >= HOURS[last].h ? HOURS[last].h : h;
    let i = 0; while (i < last - 1 && x >= HOURS[i + 1].h) i++;
    const a = HOURS[i], b = HOURS[i + 1], f = smooth(a.h, b.h, x);
    for (const k in a) {
      if (k === 'h') continue;
      if (typeof a[k] === 'number') N[k] = lerp(a[k], b[k], f);
      else for (let j = 0; j < a[k].length; j++) N[k][j] = lerp(a[k][j], b[k][j], f);
    }
    N.day = N.aurora < 0.999;                                // is anything but night in the sky?
    /* The sun climbs out of the haze next to the letter, stands over the open
       side of the picture at noon and sinks before the menu begins. */
    const p = (h - 5.92) / 13.08, up = Math.sin(clamp(p, 0, 1) * Math.PI), under = p < 0 ? -p : p > 1 ? p - 1 : 0, q = S.arc;
    N.x = lerp(q.x0, q.x1, clamp(p, -0.1, 1.1)); N.y = q.low + under * S.H * 1.6 - Math.pow(up, 0.85) * (q.low - q.top);
    N.r = lerp(11, 8.2, smooth(0, 0.6, up)) * S.size; N.disc = 1 - smooth(0.004, 0.03, under);
    for (let d = 0; d < 512; d++) {                          // light around the sun by distance: a tight shine and a wide warmth
      N.near[d] = Math.exp(-d / (17 * S.size)) * (0.35 + 0.5 * N.disc) * N.glow; N.wide[d] = Math.exp(-d / (62 * S.size)) * 0.42 * N.glow;
    }
  }

  /* ---------- Clouds ----------
     Each cloud is modelled for real: a heap of round puffs with a skin of finer
     billows gives a height map, and the sun is laid over that, with the
     shadow one tower throws on the next. That is far too much work for one
     frame, so it is done a few rows at a time: every cloud owns three maps, two
     of them are blended while the third one is sculpted for a slightly later
     moment. The clouds change shape all the time and cost next to nothing.
     One sample is one cell wide and half a cell high. */

  class Cloud {
    constructor(S, o) {
      Object.assign(this, { x: 0, y: 0, w: 80, h: 30, haze: 0, speed: 1, soft: 3.6, seed: 0, tau: 0, f: 0, keep: 1 }, o);
      this.S = S; this.half = S.aspect / 2;
      this.tw = Math.ceil(this.w * 1.24) + 6; this.th = Math.ceil((this.h * 1.30 + 9) / this.half);
      this.core = this.h * 0.42;
      const n = this.tw * this.th, map = () => ({ a: new Float32Array(n), l: new Float32Array(n) });
      this.one = map(); this.two = map(); this.next = map();
      this.z = new Float32Array(n); this.b = new Float32Array(n); this.reseed();
    }
    /* Three generations of puffs: a few great ones that climb into towers, on their
       sunny sides smaller ones, and on those the fine heads of a cauliflower. */
    reseed() {
      const R = this.S.rand, { w, h } = this, list = this.puffs = [], flat = clamp(w / h / 2.4, 1, 1.9);
      this.seed = R() * 500; this.tau = 0; this.f = 0; this.blank = true; this.ready = this.spare = false; this.work = null;
      this.cx = this.tw / 2; this.base = this.th * this.half - 6;
      const grow = (p, n, size, spread) => {
        for (let i = 0; i < n; i++) {
          const a = -Math.PI * (0.5 + (R() + R() - 1) * spread), r = p.r * size * (0.7 + R() * 0.6), d = p.r * (0.72 + R() * 0.3), q = { x: p.x + Math.cos(a) * d * p.e, y: p.y - Math.sin(a) * d, r, z: p.z + p.r * (0.15 + 0.55 * R()), e: 1, p: R() * 50 };
          if (Math.abs(q.x) < w * 0.56) { list.push(q); if (r > h * 0.11 && r > 2.6) grow(q, 3, 0.55, 0.5); }
        }
      };
      const m = Math.round(4 + w / h * 1.6), top = R() * 9;
      for (let i = 0; i < m; i++) {
        const f = ((i + 0.5 + (R() - 0.5) * 0.7) / m) * 2 - 1, crown = Math.pow(1 - f * f, 0.55) * (0.72 + 0.42 * Noise.noise2(f * 1.9 + top, this.seed));
        const r = h * clamp(0.40 * crown + 0.05, 0.12, 0.44), p = { x: f * w * 0.44, y: r * 0.55, r, z: (R() - 0.4) * h * 0.18, e: flat, p: R() * 50 };
        list.push(p); grow(p, 4, 0.55, 0.55);
        if (crown > 0.62) { const u = { x: p.x + (R() - 0.5) * r * 0.7, y: h * crown * 0.92 - r * 0.62, r: r * 0.78, z: p.z - h * 0.03, e: 1.1, p: R() * 50 }; list.push(u); grow(u, 5, 0.55, 0.6); }
      }
      return this;
    }
    // Finish the first map at once, when the scene starts
    form() { for (const _ of this.sculpt(this.one)); this.blank = false; return this; }

    step(dt) {
      if (!this.ready) return;
      this.f = Math.min(1, this.f + dt / 9);
      if (this.f < 1 || !this.spare) return;
      const m = this.one; this.one = this.two; this.two = this.next; this.next = m; this.f = 0; this.spare = false;
    }
    // A little more of the map to come. True when there was something to do
    toil() {
      if (this.spare) return false;
      if (!this.work) { this.tau += 0.11; this.work = this.sculpt(this.blank ? this.one : this.ready ? this.next : this.two); }
      if (this.work.next().done) {
        this.work = null;
        if (this.blank) this.blank = false; else if (this.ready) this.spare = true; else this.ready = true;
      }
      return true;
    }

    // Height of the cloud over every sample
    *model() {
      const { tw, th, half, z, b, seed, tau, puffs, cx, base } = this;
      for (let j = 0, i = 0; j < th; j++) {
        const Y = j * half;
        for (let c = 0; c < tw; c++, i++) { const X = c + seed; b[i] = 0.62 * Noise.noise3(X * 0.075, Y * 0.085, tau) + 0.38 * Noise.noise3(X * 0.19 + 9, Y * 0.21, tau * 1.6); }
        if (j % 14 === 13) yield;
      }
      z.fill(0);
      for (const p of puffs) {
        const r = p.r * (1 + 0.13 * Noise.noise2(p.p, tau * 0.8)), ex = 1 / p.e, px = cx + p.x + 1.4 * Noise.noise2(p.p + 7, tau * 0.6), py = base - p.y + 1.5 * Noise.noise2(p.p + 3, tau * 0.7), R = r * 1.24, X = R * p.e;
        const c0 = Math.max(1, Math.floor(px - X)), c1 = Math.min(tw - 2, Math.ceil(px + X)), j0 = Math.max(1, Math.floor((py - R) / half)), j1 = Math.min(th - 2, Math.ceil((py + R) / half));
        for (let j = j0; j <= j1; j++) for (let c = c0, i = j * tw + c0; c <= c1; c++, i++) {
          const e = r * (1 + 0.24 * b[i]), dx = (c - px) * ex, dy = j * half - py, d = e * e - dx * dx - dy * dy;
          if (d > 0) { const v = Math.sqrt(d) + p.z * Math.min(1, d / (e * e) * 2.2); if (v > z[i]) z[i] = v; }
        }
      }
      this.broad(); yield;
    }
    // The great forms alone, for the broad light
    broad() {
      const { tw, th, z } = this, big = this.big || (this.big = new Float32Array(z.length)), tmp = this.tmp || (this.tmp = new Float32Array(z.length)), k = Math.max(2, Math.round(this.h * 0.10));
      for (let j = 0; j < th; j++) { let s = 0; for (let c = -k; c < tw; c++) { if (c + k < tw) s += z[j * tw + c + k]; if (c - k - 1 >= 0) s -= z[j * tw + c - k - 1]; if (c >= 0) tmp[j * tw + c] = s / (2 * k + 1); } }
      for (let c = 0; c < tw; c++) { let s = 0; for (let j = -k; j < th; j++) { if (j + k < th) s += tmp[(j + k) * tw + c]; if (j - k - 1 >= 0) s -= tmp[(j - k - 1) * tw + c]; if (j >= 0) big[j * tw + c] = s / (2 * k + 1); } }
    }

    // Light and shadow on that height map -> opacity and brightness
    *sculpt(out) {
      yield* this.model();
      const { tw, th, half, z, b, S, h, soft, big } = this, N = S.now, base = this.floats ? th * half : this.base;
      let lx = N.x - this.x, ly = N.y - (this.y - h * 0.4); const far = Math.hypot(lx, ly) || 1; lx /= far; ly /= far;
      // High over us the sun also lights the side we look at; close behind a cloud it only burns its edges
      const front = 0.42 + 0.3 * smooth(30, 160, far), ln = 1 / Math.hypot(1, front), close = Math.exp(-far / 48), over = smooth(0.45, -0.35, ly);
      out.a.fill(0);
      for (let j = 1; j < th - 1; j++) {
        const Y = j * half;
        for (let c = 1, i = j * tw + 1; c < tw - 1; c++, i++) {
          const v = z[i];
          if (v <= 0) { out.l[i] = 0.5; continue; }
          const n = b[i], floor = this.floats ? 0 : smooth(base - 1.5, base + 2.2, Y + n * 5);
          const cover = smooth(0.1, soft + 2.2 * Math.max(0, n), v) * (1 - floor);
          out.a[i] = cover * (0.25 + 0.75 * Math.min(1, v / this.core));      // thick in the middle: a cloud that dissolves does so from its edges
          const lean = (H, soft) => { const gx = H[i + 1] - H[i - 1], gy = (H[i + tw] - H[i - tw]) / half; return Math.max(0, (-gx * lx - gy * ly + soft * front) * ln / Math.sqrt(gx * gx + gy * gy + soft * soft)); };
          const dif = 0.52 * lean(z, 2.2) + 0.60 * lean(big, 1.1);
          let shade = 0;
          for (let q = 1; q <= 7; q++) {
            const X = c + Math.round(lx * q * 2.4), J = j + Math.round(ly * q * 2.4 / half);
            if (X < 1 || J < 1 || X >= tw - 1 || J >= th - 1) break;
            const rise = z[J * tw + X] - v - q * 0.9;
            if (rise > 0) shade = Math.max(shade, Math.min(1, rise / 9));
          }
          const high = smooth(0, 0.8, (base - Y) / h) * over + (1 - smooth(0, 0.9, (base - Y) / h)) * (1 - over) * 0.7, thin = 1 - smooth(0, 6, v);
          const across = ((c - this.cx) / this.w * lx + (Y - base + h * 0.45) / h * ly);
          out.l[i] = this.floats ? clamp(0.12 + 0.10 * across + 0.92 * dif * (1 - 0.45 * shade) + 0.16 * high + 0.05 * n + thin * 0.10, 0, 1) : clamp(0.10 + 0.20 * across + 0.66 * dif * (1 - 0.50 * shade) + 0.34 * high + 0.05 * n + thin * (0.06 + 0.5 * close) - 0.12 * (1 - thin) * close, 0, 1);
        }
        if (j % 9 === 8) yield;
      }
      const L = out.l;                                       // one soft pass, so the light lies on it like on cloth
      for (let j = 1; j < th - 1; j++) { let old = L[j * tw]; for (let c = 1, i = j * tw + 1; c < tw - 1; c++, i++) { const v = L[i]; L[i] = (old + v * 2 + L[i + 1]) / 4; old = v; } }
      for (let c = 1; c < tw - 1; c++) { let old = L[c]; for (let j = 1, i = tw + c; j < th - 1; j++, i += tw) { const v = L[i]; L[i] = (old + v * 2 + L[i + tw]) / 4; old = v; } }
    }
  }

  // Words made of cloud, from the picture of the letters
  class WordCloud extends Cloud {
    *model() {
      const { tw, th, half, z, b, seed, tau, mask, fat } = this;      // small letters get thin strokes, or they would clot
      for (let j = 0, i = 0; j < th; j++) {
        for (let c = 0; c < tw; c++, i++) {
          const n = b[i] = 0.6 * Noise.noise3((c + seed) * 0.13, j * half * 0.15, tau) + 0.4 * Noise.noise3((c + seed) * 0.34, j * half * 0.37, tau * 1.6);
          const x = c - this.pad, y = j - this.pad; let s = 0, near = 0;
          for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const m = pick(mask, x + p, y + q); s += m; if (p * p + q * q <= 2) near += m; }
          const v = lerp(pick(mask, x, y) * 0.55 + near / 9 * 0.62 + 0.10 * n - 0.27, s / 25 * 0.55 + near / 9 * 0.65 + 0.17 * n - 0.20, fat);
          z[i] = v > 0 ? Math.sqrt(v) * 5.6 : 0;
        }
        if (j % 6 === 5) yield;
      }
      this.broad(); yield;
    }
  }
  // A shape made of cloud: as few and as large puffs as fill it, so it stays a heap of real ones
  class FigureCloud extends Cloud {
    reseed() {
      const n = this.tw * this.th;
      this.seed = this.S.rand() * 500; this.tau = 0; this.f = 0; this.blank = true; this.ready = this.spare = false; this.work = null;
      this.puffs = []; this.cx = 0; this.base = 0;
      this.z = new Float32Array(n); this.b = new Float32Array(n);
      return this;
    }
    fill(mask) {
      const { tw, th, half, pad, puffs } = this, R = this.S.rand, n = tw * th, d = new Float32Array(n), open = new Uint8Array(n);
      this.cx = tw / 2;
      for (let j = 0, i = 0; j < th; j++) for (let c = 0; c < tw; c++, i++) open[i] = pick(mask, c - pad, j - pad) > 0.5 ? 1 : 0;
      // How far is it to the edge from here? Two sweeps are exact enough
      const dg = Math.hypot(1, half), far = (i, a, b, c, e) => { if (open[i]) d[i] = Math.min(d[i], d[a] + 1, d[b] + half, d[c] + dg, d[e] + dg); };
      for (let i = 0; i < n; i++) d[i] = open[i] ? 1e3 : 0;
      for (let j = 1; j < th; j++) for (let c = 1; c < tw - 1; c++) { const i = j * tw + c; far(i, i - 1, i - tw, i - tw - 1, i - tw + 1); }
      for (let j = th - 2; j >= 0; j--) for (let c = tw - 2; c > 0; c--) { const i = j * tw + c; far(i, i + 1, i + tw, i + tw + 1, i + tw - 1); }
      for (let q = 0; q < 220; q++) {
        let at = -1, best = 0.7;
        for (let i = 0; i < n; i++) if (open[i] && d[i] > best) { best = d[i]; at = i; }
        if (at < 0) break;
        const x = at % tw, y = (at / tw | 0) * half, r = best, near = r * 0.72;
        puffs.push({ x: x + 0.5 - this.cx, y: -y, r: r * 1.03 + 0.5, z: (R() - 0.5) * r * 0.35, e: 1, p: R() * 50 });
        for (let j = Math.max(0, Math.floor((y - near) / half)); j <= Math.min(th - 1, (y + near) / half); j++) for (let c = Math.max(0, Math.floor(x - near)); c <= Math.min(tw - 1, x + near); c++) if (Math.hypot(c - x, j * half - y) <= near) open[j * tw + c] = 0;
      }
      // Heads of a cauliflower on top of them, or it would be a biscuit
      const great = puffs.slice();
      for (let q = 0; q < 900 && puffs.length < great.length + 70; q++) {
        const i = R() * n | 0, x = i % tw + 0.5 - this.cx, y = (i / tw | 0) * half, r = this.core * (0.75 + 0.95 * R()); if (d[i] < r * 0.7) continue;
        let top = 0; for (const p of great) { const e = p.r * p.r - (x - p.x) * (x - p.x) - (y + p.y) * (y + p.y); if (e > 0) top = Math.max(top, Math.sqrt(e) + p.z); }
        puffs.push({ x, y: -y, r, z: top - r * 0.22, e: 1, p: R() * 50 });
      }
      return this;
    }
  }
  const pick = (m, x, y) => x < 0 || y < 0 || x >= m.w || y >= m.h ? 0 : m.a[y * m.w + x];

  // Three distances: the higher a cloud stands in the picture, the nearer it is
  function makeClouds(S) {
    const k = S.size, H = S.hz, W = S.W, R = S.rand, list = [];
    const plane = (o, places) => {
      places.forEach(([x, y, s]) => {
        const c = new Cloud(S, { w: o.w * k * s, h: o.h * k * s, haze: o.haze, speed: o.speed, soft: o.soft });
        c.x = x * W + (R() - 0.5) * 6 * k; c.y = y * H; list.push(c);
      });
    };
    plane({ w: 92, h: 15, haze: 0.62, speed: 0.30, soft: 2.6 }, S.wide ? [[0.04, 0.985, 1], [0.36, 0.97, 1.1], [0.66, 0.99, 0.9], [0.95, 0.965, 1.15]] : [[0.2, 0.98, 1], [1.0, 0.96, 1.1]]);
    plane({ w: 88, h: 27, haze: 0.30, speed: 0.55, soft: 3.2 }, S.wide ? [[0.24, 0.83, 0.9], [0.55, 0.86, 1.05], [1.07, 0.80, 1.1]] : [[0.75, 0.84, 1]]);
    plane({ w: 136, h: 54, haze: 0, speed: 0.95, soft: 4.2 }, S.wide ? [[0.10, 0.52, 0.95], [0.86, 0.64, 1.1]] : [[0.62, 0.66, 1.05]]);
    return list;
  }

  function moveClouds(S) {
    const dt = S.dt;
    if (S.tiling) { if (S.tiling.next().done) S.tiling = null; } else S.veiled = Math.min(1, S.veiled + dt / 1.5);
    for (const c of S.clouds) {
      c.x += c.speed * (1 + 0.5 * S.wind.x) * dt * S.size;
      if (c.x > S.W + c.tw / 2 + 2) { c.x = -c.tw / 2 - 4 - S.rand() * 26; c.reseed(); }      // out of sight: a new one takes its place
      const top = (c.y - c.h) / S.aspect, z = S.words || S.figures.find(f => f.cloud);      // clouds in front of the writing make room for it
      c.keep = z && top < z.r1 ? 1 - 0.82 * S.hush : 1;
      c.step(dt);
    }
    // What is being written or shown comes first
    const now = [S.words, ...S.figures].map(f => f && f.cloud).filter(Boolean);
    for (const w of now) if (w.blank) { for (let i = 0; i < 6 && w.blank; i++) w.toil(); return; }
    let busy = false;
    for (const w of now) { busy = busy || w.toil(); w.step(dt); }
    if (busy) return;
    const fresh = S.clouds.find(c => c.blank);
    if (fresh) { fresh.toil(); return; }
    for (let i = 0; i < S.clouds.length; i++) { S.turn = (S.turn + 1) % S.clouds.length; if (S.clouds[S.turn].toil()) break; }
  }

  /* High clouds, far above the others: one tile that repeats without a seam,
     seen in perspective, so its rows close up towards the horizon.
     Three kinds: silk (cirrus), scales (a mackerel sky), strata (morning mist).
     The tile is always the same picture, so it is painted once per visit, a few
     rows per frame, and the high clouds fade in when it is done. */
  const TILE = 192;
  let paintedTile = null;
  function* makeTile(S) {
    const T = { silk: new Float32Array(TILE * TILE), scales: new Float32Array(TILE * TILE), strata: new Float32Array(TILE * TILE) }, m = TILE;
    const round = fn => (x, y) => {                          // blend over the last quarter, so the edges meet
      const u = smooth(m * 0.72, m, x), v = smooth(m * 0.72, m, y); let s = fn(x, y);
      if (u > 0) s = lerp(s, fn(x - m, y), u);
      if (v > 0) s = lerp(s, u > 0 ? lerp(fn(x, y - m), fn(x - m, y - m), u) : fn(x, y - m), v);
      return s;
    };
    const silk = round((x, y) => { const w = Noise.noise2(x * 0.012 + 40, y * 0.016) * 16; return Noise.fbm2(x * 0.011 + y * 0.004, (y + w) * 0.075, 4, 2.1, 0.58) + 0.30 * Noise.noise2(x * 0.02 + 3, y * 0.02); });
    const scales = round((x, y) => {                        // small rounded cells in rows, gathered into fields
      const w = Noise.noise2(x * 0.03 + 5, y * 0.03) * 6, X = x + w, Y = y + w * 0.5, field = Noise.noise2(x * 0.016 + 70, y * 0.02) + 0.35 * Noise.noise2(x * 0.045, y * 0.05 + 20);
      return smooth(-0.55, 0.65, field) * (0.78 - 0.85 * Math.abs(Noise.noise2(X * 0.055, Y * 0.105 + 60)) - 0.35 * Math.abs(Noise.noise2(X * 0.13 + 8, Y * 0.2)) + 0.12 * Noise.noise2(X * 0.3, Y * 0.4)) * 1.5;
    });
    const strata = round((x, y) => Noise.fbm2(x * 0.014 + 90, y * 0.055, 3) + 0.25 * Noise.noise2(x * 0.03, y * 0.16 + 30));
    for (let y = 0, i = 0; y < m; y++) {
      for (let x = 0; x < m; x++, i++) { T.silk[i] = smooth(0.02, 0.62, silk(x, y)); T.scales[i] = clamp(scales(x, y), 0, 1); T.strata[i] = smooth(0.0, 0.5, strata(x, y)); }
      if (y % 5 === 4) yield;
    }
    S.tile = paintedTile = T;
  }
  function tile(d, x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = ((i % TILE) + TILE) % TILE, b = a + 1 === TILE ? 0 : a + 1, r = (((j % TILE) + TILE) % TILE) * TILE, q = r + TILE === TILE * TILE ? 0 : r + TILE;
    const s = d[r + a] + (d[r + b] - d[r + a]) * u, e = d[q + a] + (d[q + b] - d[q + a]) * u;
    return s + (e - s) * v;
  }

  // What leaves the sun in every direction past the clouds that stand there now
  const RAYS = 160;
  function castRays(S, t) {
    const N = S.now, out = S.ray, raw = S.rayRaw, { cols, rows } = S;
    for (let i = 0; i < RAYS; i++) {
      const a = i / RAYS * TAU, dx = Math.cos(a), dy = Math.sin(a); let block = 0;
      for (let d = N.r * 1.3, e = 74 * S.size; d < e; d += 4) {
        const c = (N.x + dx * d) | 0, r = ((N.y + dy * d) / S.aspect * 2) | 0;
        if (c >= 0 && r >= 0 && c < cols && r < rows * 2) block += S.cover[r * cols + c];
      }
      raw[i] = Math.exp(-block * 0.20) * (0.55 + 0.45 * Noise.noise3(dx * 2.4, dy * 2.4, t * 0.04) + 0.40 * Noise.noise3(dx * 6.5, dy * 6.5, t * 0.06 + 5));
    }
    for (let i = 0; i < RAYS; i++) out[i] = Math.max(0, (raw[i] * 2 + raw[(i + 1) % RAYS] + raw[(i + RAYS - 1) % RAYS]) / 4);
    S.beams.update((c, r) => {
      const dx = c + 0.5 - N.x, dy = r * S.aspect - N.y, d = Math.sqrt(dx * dx + dy * dy), a = ((Math.atan2(dy, dx) / TAU + 1) % 1) * RAYS, i = a | 0, f = a - i;
      return (out[i % RAYS] * (1 - f) + out[(i + 1) % RAYS] * f) * smooth(N.r * 0.8, N.r * 3, d) * Math.exp(-d / (70 * S.size)) * N.rays;
    });
  }

  /* The day sky, row of half cells by row: air, sun, high clouds, near clouds */
  function paintDay(fb, t, S, r0, r1) {
    const { cols } = fb, N = S.now, half = S.aspect / 2, R = S.lineR, G_ = S.lineG, B = S.lineB, A = S.lineA, L = S.lineL, cut = N.cloud, sky = N.sky, [hr, hg, hb] = N.halo, [sr, sg, sb] = N.sun;
    const swell = 1 + S.music.level * 0.12, bright = 1 - N.dark, low = smooth(S.hz * 0.45, S.hz * 0.95, N.y);
    // By day the colours end at the horizon, by night at the bottom edge: the last of the dusk leads over
    const deep = lerp(S.hz, S.H, smooth(0.78, 1, N.dark));
    for (let hy = r0 * 2; hy < r1 * 2; hy++) {
      const y = (hy + 0.5) * half, vy = y / deep, dy = y - N.y, dy2 = dy * dy;
      for (let c = 0; c < cols; c++) {
        const dx = c + 0.5 - N.x, d = Math.sqrt(dx * dx + dy2), q = d > 510 ? 510 : d | 0, near = N.near[q] * swell, wide = N.wide[q], ray = S.beams.at(c, hy * 0.5);
        const v = vy + S.climb[c] * N.lift * vy - (1 - S.climb[c]) * N.lift * 0.30, k = (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0) * 3, f = v <= 0 || v >= 1 ? 0 : v * 255 - ((v * 255) | 0);
        let r = sky[k] + ((k < 765 ? sky[k + 3] : sky[k]) - sky[k]) * f, g = sky[k + 1] + ((k < 765 ? sky[k + 4] : sky[k + 1]) - sky[k + 1]) * f, b = sky[k + 2] + ((k < 765 ? sky[k + 5] : sky[k + 2]) - sky[k + 2]) * f;
        const w = Math.min(1, wide + ray * 0.46);              // laid over the blue like light, so it never turns green
        r += (1 - r) * hr * w; g += (1 - g) * hg * w; b += (1 - b) * hb * w;
        r += (sr - r) * Math.min(1, near); g += (sg - g) * Math.min(1, near); b += (sb - b) * Math.min(1, near);
        const disc = ((N.r + 0.9 - d) / 1.8) * N.disc;
        if (disc > 0) { const e = disc > 1 ? 1 : disc; r += (1 - r) * e; g += (sg * 0.975 - g) * e; b += (sb * 0.94 - b) * e; }
        R[c] = r; G_[c] = g; B[c] = b; A[c] = 0; L[c] = 0;
      }
      highClouds(y, t, S, N, low);
      if (N.heap > 0.01) for (const o of S.clouds) layCloud(o, y, N, cut, S);
      if (S.words && S.words.cloud) { clearing(S.words, hy, S, S.words.k || 0); layCloud(S.words.cloud, y, N, cut, S); }
      for (const f of S.figures) if (f.cloud && !f.cloud.blank) { clearing(f, hy, S, f.k * 0.8); layFigure(f, y, t, cut, S); }
      // The sun burns through whatever drifts in front of it, so it can always be found
      const reach = N.r * 1.7;
      if (N.disc > 0.02 && Math.abs(dy) < reach) for (let c = Math.max(0, Math.floor(N.x - reach)); c <= Math.min(cols - 1, N.x + reach); c++) {
        if (A[c] < 0.02) continue;
        const d = Math.hypot(c + 0.5 - N.x, dy) / N.r, e = A[c] * N.disc * (0.76 + 0.20 * S.sunny.lit) * (d < 0.9 ? 1 : Math.exp(-(d - 0.9) * 5));
        R[c] += (1 - R[c]) * e; G_[c] += (sg * 0.975 - G_[c]) * e; B[c] += (sb * 0.93 - B[c]) * e; A[c] *= 1 - 0.8 * e;
      }
      // Light that hangs in the air in front of the clouds
      const i0 = (hy >> 1) * cols, lower = hy & 1, vv = Math.pow(y / S.H - 0.5, 2), X = lower ? fb.lr : fb.br, Y = lower ? fb.lg : fb.bg, Z = lower ? fb.lb : fb.bb, o0 = hy * cols;
      for (let c = 0; c < cols; c++) {
        const ray = S.beams.at(c, hy * 0.5) * 0.30 * A[c], i = i0 + c;
        /* The lens darkens the corners of the picture. On a bright sky that would be
           grey, so the colour deepens towards violet there and gets some light back */
        const vx = (c + 0.5) / cols - 0.5, e = smooth(0.2, 1.05, (vx * vx + vv) * 2.2) * bright;
        let r = R[c] + (1 - R[c]) * hr * ray, g = G_[c] + (1 - G_[c]) * hg * ray, b = B[c] + (1 - B[c]) * hb * ray;
        if (e > 0) { r *= 1 - 0.20 * e; g *= 1 - 0.30 * e; const up = Math.min(1 + 0.6 * e, 1 / Math.max(r, g, b, 0.01)); r *= up; g *= up; b *= up; }
        X[i] = r; Y[i] = g; Z[i] = b;
        S.cover[o0 + c] = A[c]; S.tone[o0 + c] = L[c];
      }
    }
    texture(fb, t, S, r0, r1);
  }

  // Behind the writing the haze opens and the sky is deeper, so that white can be read on it
  function clearing(m, hy, S, k) {
    const j = hy - m.r0 * 2, R = S.lineR, G_ = S.lineG, B = S.lineB; if (j < 0 || j >= m.R * 2) return;
    const x = m.cloud.x - m.W / 2, x0 = Math.floor(x), f = x - x0, row = j * m.W;
    for (let c = Math.max(0, x0); c <= Math.min(S.cols - 1, x0 + m.W); c++) {
      const p = c - x0, a = ((p < m.W ? m.open[row + p] * (1 - f) : 0) + (p > 0 ? m.open[row + p - 1] * f : 0)) * k;
      if (a > 0.004) { R[c] *= 1 - 0.50 * a; G_[c] *= 1 - 0.31 * a; B[c] *= 1 - 0.10 * a; }
    }
  }

  function highClouds(y, t, S, N, low) {
    const e = (S.hz * 1.06 - y) / S.hz;                      // height over the horizon
    if (e <= 0.03 || !S.tile) return;
    const T = S.tile, R = S.lineR, G_ = S.lineG, B = S.lineB, A = S.lineA, L = S.lineL, k = 1 / S.size, [tr, tg, tb] = N.lit, cut = N.cloud, mid = S.arc.x0 * 0.5 + S.arc.x1 * 0.5;
    const far = 1 / (e + 0.10), show = smooth(0.05, 0.34, e), show2 = smooth(0.02, 0.2, e) * (1 - 0.6 * smooth(0.5, 1, e));
    const open = (1 - 0.75 * S.hush) * S.veiled, q1 = N.silk * show * 0.62 * open, q2 = N.scales * show * 0.95 * open, q3 = N.strata * show2 * 0.8 * open;
    const v = far * 40, dv = 1.3 + far * 0.5;
    const cr = cut[96], cg = cut[97], cb = cut[98];          // their shaded side
    for (let c = 0; c < S.cols; c++) {
      const x = (c - mid) * k; let a = 0, l = 0;
      if (q1 > 0.02) { const u = x * far * 0.42 + t * 0.32 + 30, s = tile(T.silk, u, v * 1.5 + x * 0.10) * (0.35 + 0.65 * tile(T.strata, u * 0.7 - t * 0.12, v)); a = s * q1; l = 0.9; }
      if (q2 > 0.02) {
        const u = x * far * 0.50 + t * 0.26, w = v * 1.7 + t * 0.05, s = tile(T.scales, u, w), z = tile(T.scales, u, w + dv), m = s * q2;
        if (m > 0.004) { const g = clamp(0.40 + (s - z) * (0.9 + 1.1 * low) + (1 - s) * 0.35, 0, 1), sum = a + m * (1 - a); l = sum ? (l * a + g * m * (1 - a)) / sum : 0; a = sum; }
      }
      if (q3 > 0.02) {
        const u = x * far * 0.20 + t * 0.10 + 80, w = v * 1.9, s = tile(T.strata, u, w), z = tile(T.strata, u, w + dv), m = s * q3;
        if (m > 0.004) { const g = clamp(0.45 + (s - z) * 1.8 + (1 - s) * 0.3, 0, 1), sum = a + m * (1 - a); l = sum ? (l * a + g * m * (1 - a)) / sum : 0; a = sum; }
      }
      if (a < 0.01) continue;
      R[c] += (cr + (tr - cr) * l - R[c]) * a; G_[c] += (cg + (tg - cg) * l - G_[c]) * a; B[c] += (cb + (tb - cb) * l - B[c]) * a;
      L[c] += (l - L[c]) * a; A[c] += (1 - A[c]) * a * 0.75;
    }
  }

  // Colours laid over a cloud like glazes, so that the light on it stays
  const INK = [0.58, 0.43, 0.62], PINK = [1.0, 0.56, 0.70], HONEY = [1.0, 0.74, 0.42];
  /* One row of a shape. While it is loose its parts lie scattered to both sides, as torn
     wisps; the looser, the further. That is how it gathers and how it comes apart. */
  function layFigure(f, y, t, cut, S) {
    const o = f.cloud, { tw, th, half } = o, L = f.loose * f.loose, far = 34 * S.size * L, J = (y - o.y) / half + th / 2, less = 1 - f.grown;
    if (f.grown < 0.01 || J < -far || J > th + far) return;
    const R = S.lineR, G_ = S.lineG, B = S.lineB, A = S.lineA, T = S.lineL, left = o.x - tw / 2, a1 = o.one.a, a2 = o.two.a, l1 = o.one.l, l2 = o.two.l, w = o.ready ? o.f : 0, open = 1 - smooth(0.02, 0.3, f.loose);
    for (let c = Math.max(0, Math.floor(left - far)), e = Math.min(S.cols - 1, left + tw + far); c <= e; c++) {
      let x = c - left, j = J;
      if (L > 0.001) { x += far * 1.7 * Noise.noise3(c * 0.022, y * 0.045, f.seed + t * 0.03); j += far * 0.4 * Noise.noise3(c * 0.03 + 40, y * 0.05, f.seed + t * 0.03); }
      const c0 = Math.floor(x), j0 = Math.floor(j); if (c0 < 0 || j0 < 0 || c0 >= tw - 1 || j0 >= th - 1) continue;
      const u = x - c0, v = j - j0, p = j0 * tw + c0, at = m => (m[p] * (1 - u) + m[p + 1] * u) * (1 - v) + (m[p + tw] * (1 - u) + m[p + tw + 1] * u) * v;
      let a = at(a1) * (1 - w) + (w ? at(a2) * w : 0); a = Math.min(1, (a - less) * 1.9);
      // A face appears last and goes first; before that it is only cloud
      const q = Math.round(x) - o.pad, k = Math.floor(j) - o.pad, mark = m => (pick(m, q, k) * (1 - v) + pick(m, q, k + 1) * v) * open;
      const thread = open > 0 && o.wisp ? mark(o.wisp) * (1 - Math.max(0, a)) : 0; a = Math.max(0, a) + thread;
      if (a <= 0.008) continue;
      const l = lerp(at(l1) * (1 - w) + (w ? at(l2) * w : 0), 0.78, 0.10), m = ((l * 255) | 0) * 3, white = 0.26 + 0.16 * f.beat;
      let r = lerp(cut[m], 1, white), g = lerp(cut[m + 1], 0.975 - 0.05 * f.beat, white), b = lerp(cut[m + 2], 0.985, white);
      if (open > 0) for (const [mask, [tr, tg, tb]] of o.tints) { const e = mark(mask); if (e > 0.01) { r *= 1 - (1 - tr) * e; g *= 1 - (1 - tg) * e; b *= 1 - (1 - tb) * e; } }
      R[c] += (r - R[c]) * a; G_[c] += (g - G_[c]) * a; B[c] += (b - B[c]) * a;
      T[c] += (l - T[c]) * a; A[c] += (1 - A[c]) * a;
    }
  }

  // One row of one cloud, slid by a fraction of a sample, between two of its shapes
  function layCloud(o, y, N, cut, S) {
    const j = Math.round((y - o.y + (o.mid === undefined ? o.base : o.mid)) / o.half);
    if (j < 1 || j >= o.th - 1 || o.blank) return;
    const R = S.lineR, G_ = S.lineG, B = S.lineB, A = S.lineA, L = S.lineL, { tw, f } = o, left = o.x - o.cx, i0 = Math.ceil(left), fr = i0 - left, row = j * tw;
    const a1 = o.one.a, a2 = o.two.a, l1 = o.one.l, l2 = o.two.l, ready = o.ready ? f : 0, less = 1 - (o.grown === undefined ? N.heap : o.grown), hz = o.haze, white = o.white || 0, edge = o.edge || 4;
    const v = Math.min(1, y / S.hz), k = ((Math.min(1, v * 0.5 + 0.42) * 255) | 0) * 3, fr1 = N.sky[k], fg1 = N.sky[k + 1], fb1 = N.sky[k + 2];
    for (let c = Math.max(0, i0), e = Math.min(S.cols - 1, i0 + tw - 2); c <= e; c++) {
      const p = row + c - i0, q = p + 1;
      let a = (a1[p] + (a1[q] - a1[p]) * fr) * (1 - ready) + (a2[p] + (a2[q] - a2[p]) * fr) * ready;
      a = (a - less) * edge;
      a = (a > 1 ? 1 : a) * o.keep;
      if (a <= 0.008) continue;
      const l = (l1[p] + (l1[q] - l1[p]) * fr) * (1 - ready) + (l2[p] + (l2[q] - l2[p]) * fr) * ready, m = ((l * 255) | 0) * 3;
      let r = cut[m], g = cut[m + 1], b = cut[m + 2];
      if (white) { r += (1 - r) * white; g += (0.975 - g) * white; b += (0.985 - b) * white; }
      if (hz) { r += (fr1 - r) * hz; g += (fg1 - g) * hz; b += (fb1 - b) * hz; }
      R[c] += (r - R[c]) * a; G_[c] += (g - G_[c]) * a; B[c] += (b - B[c]) * a;
      L[c] += (l - L[c]) * a; A[c] += (1 - A[c]) * a;
    }
  }

  /* The characters of the day follow the forms like the strokes of an engraving:
     round the puffs, along the high silk, loose dots in the open air. */
  function texture(fb, t, S, r0, r1) {
    const { cols, rows } = fb, T = S.tone, C = S.cover, N = S.now;
    for (let r = r0, i = r0 * cols; r < r1; r++) for (let c = 0; c < cols; c++, i++) {
      const u = r * 2 * cols + c, a = (C[u] + C[u + cols]) * 0.5, h = Noise.hash2(c, r), j = (h * 53 | 0) & 7;
      const br = (fb.br[i] + fb.lr[i]) * 0.5, bg = (fb.bg[i] + fb.lg[i]) * 0.5, bb = (fb.bb[i] + fb.lb[i]) * 0.5;
      const sx = c + 0.5 - N.x, sy = (r + 0.5) * S.aspect - N.y;
      if (a < 0.5 && sx * sx + sy * sy < N.r * N.r) { fb.ink(i, PUFF[3 + (j & 3)], N.sun[0], N.sun[1], N.sun[2], 0.55, 1.1 * N.disc * (1 - a)); continue; }
      if (a < 0.10) {
        const e = 0.10 + h * 0.16;
        if (h > 0.45) fb.ink(i, GRAIN[j], br + (1 - br) * 0.5, bg + (1 - bg) * 0.5, bb + (1 - bb) * 0.5, e, 0); else { fb.gl[i] = 0; fb.ia[i] = 0; fb.glow[i] = 0; }
        continue;
      }
      const c0 = c > 1 ? u - 2 : u, c1 = c < cols - 2 ? u + 2 : u, up = r > 0 ? u - cols : u, dn = r < rows - 1 ? u + cols * 2 : u + cols;
      const gx = (T[c1] * C[c1] - T[c0] * C[c0]) / 4, gy = (T[dn] * C[dn] - T[up] * C[up]) / (S.aspect * 1.5), steep = Math.hypot(gx, gy);
      const l = (T[u] + T[u + cols]) * 0.5;
      let g;
      if (steep < 0.012) g = PUFF[Math.min(PUFF.length - 1, (l * PUFF.length + h * 1.6) | 0)];
      else { const sl = Math.abs(gx) / (Math.abs(gy) + 1e-4), rising = gx * gy < 0 ? FALLING : RISING; g = rising[sl < 0.42 ? 0 : sl < 1.6 ? 1 : 2][j]; }
      // Lighter than the shade, a breath of rose on the light
      const k = l > 0.52 ? 0 : 0.40 * (1 - l) + 0.10, d = smooth(0.44, 0.9, l) * 0.62, ir = br + (1 - br) * k, ig = bg + (1 - bg) * k, ib = bb + (1 - bb) * k;
      fb.ink(i, g, ir * (1 - 0.08 * d), ig * (1 - 0.40 * d), ib * (1 - 0.20 * d), clamp(a * (0.34 + steep * 7) * (0.7 + 0.6 * h), 0, 0.9), 0);
    }
  }
  const PUFF = G('·:·°•oocO');

  /* ---------- The secrets ----------
     Every few minutes, never on the clock, the sky does something for her:
     it writes SKY_MESSAGE, or a comet with a tail of hearts crosses it. */

  /* Her message is drawn with these strokes, one line of light per letter, so it
     looks the same on every computer. Height 1 from top to baseline; the number is
     the width. Capitals only: in the sky they are read at once. */
  const HAND = {
    A: [0.76, 'M0 1C.16 .66 .28 .3 .38 0C.5 .32 .62 .68 .76 1M.13 .66C.3 .62 .48 .62 .64 .64'],
    B: [0.62, 'M.06 0C.05 .35 .05 .7 .07 1M.06 .02C.3 -.04 .56 .04 .54 .24C.52 .42 .3 .47 .08 .48C.36 .45 .64 .52 .62 .74C.6 .98 .3 1.02 .07 .99'],
    C: [0.68, 'M.66 .16C.54 -.04 .28 -.04 .14 .18C-.04 .46 0 .84 .24 .97C.42 1.05 .58 .96 .68 .82'],
    D: [0.71, 'M.07 .02C.06 .35 .06 .7 .07 .99M.02 .02C.4 -.04 .72 .16 .71 .5C.7 .86 .36 1.03 .05 .99'],
    E: [0.6, 'M.56 .03C.36 0 .2 .01 .07 .03C.05 .35 .05 .68 .07 .98C.24 1 .42 1 .6 .96M.07 .48C.2 .46 .34 .46 .48 .47'],
    F: [0.56, 'M.56 .03C.36 0 .2 .01 .07 .03C.05 .35 .05 .68 .06 1M.07 .48C.2 .46 .32 .46 .46 .47'],
    G: [0.72, 'M.66 .16C.54 -.04 .28 -.04 .14 .18C-.04 .46 0 .84 .24 .97C.46 1.05 .68 .9 .7 .58C.6 .57 .52 .57 .42 .58'],
    H: [0.67, 'M.06 0C.05 .35 .05 .7 .07 1M.66 0C.65 .35 .65 .7 .67 1M.07 .5C.26 .47 .46 .47 .65 .49'],
    I: [0.14, 'M.08 0C.07 .35 .07 .7 .09 1'],
    J: [0.46, 'M.42 0C.43 .4 .46 .74 .36 .9C.26 1.05 .06 1 .02 .8'],
    K: [0.64, 'M.06 0C.05 .35 .05 .7 .07 1M.6 .02C.42 .22 .24 .38 .08 .52C.26 .64 .44 .82 .64 1'],
    L: [0.56, 'M.07 0C.05 .35 .05 .68 .07 .98C.24 1 .4 1 .56 .96'],
    M: [0.9, 'M0 1C.05 .66 .09 .32 .13 .02C.24 .28 .34 .5 .45 .72C.56 .5 .66 .28 .77 .02C.82 .32 .86 .66 .9 1'],
    N: [0.67, 'M.05 1C.05 .66 .05 .34 .06 .02C.26 .34 .46 .66 .66 .98C.66 .66 .66 .34 .67 0'],
    O: [0.8, 'M.4 0C.14 -.02 0 .24 0 .52C0 .82 .16 1.01 .4 1C.66 .99 .8 .76 .8 .48C.8 .2 .64 .01 .38 0'],
    P: [0.6, 'M.06 0C.05 .35 .05 .7 .07 1M.06 .03C.34 -.05 .62 .05 .6 .28C.58 .5 .3 .56 .08 .55'],
    Q: [0.84, 'M.4 0C.14 -.02 0 .24 0 .52C0 .82 .16 1.01 .4 1C.66 .99 .8 .76 .8 .48C.8 .2 .64 .01 .38 0M.5 .74C.6 .86 .7 .96 .84 1.06'],
    R: [0.64, 'M.06 0C.05 .35 .05 .7 .07 1M.06 .03C.34 -.05 .62 .05 .6 .28C.58 .5 .3 .56 .08 .55M.28 .55C.4 .7 .5 .86 .64 1'],
    S: [0.58, 'M.56 .14C.46 -.03 .14 -.05 .08 .2C.03 .44 .54 .48 .57 .74C.59 1.02 .16 1.08 0 .84'],
    T: [0.72, 'M0 .04C.24 .01 .48 .01 .72 .03M.36 .03C.35 .36 .35 .68 .37 1'],
    U: [0.67, 'M.06 0C.04 .36 0 .72 .14 .9C.28 1.06 .5 1.02 .58 .84C.68 .62 .64 .3 .65 0'],
    V: [0.7, 'M0 0C.12 .34 .24 .68 .36 1C.46 .68 .58 .34 .7 0'],
    W: [0.98, 'M0 0C.07 .34 .16 .68 .25 1C.33 .74 .41 .48 .49 .24C.57 .48 .65 .74 .73 1C.82 .68 .9 .34 .98 0'],
    X: [0.64, 'M.02 0C.22 .34 .42 .68 .64 1M.62 0C.42 .34 .2 .68 0 1'],
    Y: [0.66, 'M0 0C.1 .2 .2 .36 .34 .5C.46 .36 .56 .2 .66 0M.34 .5C.33 .68 .33 .84 .34 1'],
    Z: [0.66, 'M.02 .03C.22 .01 .42 .01 .62 .03C.42 .34 .2 .66 0 .97C.22 1 .44 1 .66 .97'],
    0: [0.6, 'M.3 0C.08 0 0 .26 0 .52C0 .8 .1 1 .3 1C.5 1 .6 .76 .6 .48C.6 .22 .5 0 .28 0'],
    1: [0.3, 'M.02 .2C.12 .14 .2 .08 .26 0C.25 .36 .25 .7 .26 1'],
    2: [0.62, 'M.04 .22C.1 -.04 .54 -.08 .56 .24C.57 .52 .2 .76 0 .98C.2 .99 .4 .99 .62 .96'],
    3: [0.58, 'M.04 .1C.2 -.06 .54 -.04 .52 .22C.5 .42 .32 .46 .18 .47C.4 .46 .6 .54 .58 .76C.55 1.04 .18 1.06 0 .86'],
    4: [0.64, 'M.42 0C.3 .24 .16 .46 0 .66C.2 .68 .42 .68 .64 .66M.46 .4C.45 .6 .45 .8 .46 1'],
    5: [0.58, 'M.54 .03C.38 .01 .24 .01 .1 .03C.08 .18 .06 .32 .05 .44C.26 .32 .58 .4 .58 .68C.58 1.02 .2 1.08 0 .88'],
    6: [0.56, 'M.5 .02C.2 .14 0 .42 .02 .7C.04 1.06 .54 1.1 .56 .72C.56 .42 .16 .4 .04 .68'],
    7: [0.6, 'M0 .04C.2 .01 .4 .01 .6 .03C.42 .34 .28 .66 .2 1'],
    8: [0.6, 'M.3 .46C.06 .36 .04 .02 .3 0C.56 .02 .54 .36 .3 .46C-.04 .58 -.02 .98 .3 1C.62 .98 .64 .58 .3 .46'],
    9: [0.56, 'M.54 .32C.44 .6 .04 .58 .02 .28C.02 -.06 .5 -.1 .54 .28C.56 .56 .5 .82 .36 1'],
    '!': [0.16, 'M.08 0C.08 .24 .08 .46 .08 .68M.08 .95L.085 .97'], '¡': [0.16, 'M.08 .05L.085 .07M.08 .34C.08 .56 .08 .78 .08 1.02'],
    '?': [0.5, 'M.02 .2C.06 -.06 .5 -.08 .5 .2C.5 .42 .26 .44 .26 .7M.26 .95L.265 .97'], '¿': [0.5, 'M.26 .05L.265 .07M.26 .32C.26 .58 .02 .6 .02 .82C.04 1.08 .46 1.08 .5 .84'],
    '.': [0.12, 'M.06 .96L.065 .98'], ',': [0.14, 'M.1 .92C.12 1.02 .08 1.1 .02 1.16'], ':': [0.12, 'M.06 .4L.065 .42M.06 .9L.065 .92'], '-': [0.36, 'M.02 .52L.34 .5'], '+': [0.5, 'M.25 .28C.24 .44 .24 .6 .25 .76M.02 .53C.18 .51 .34 .51 .48 .52'],
    "'": [0.1, 'M.06 0L.04 .18'], '♥': [0.8, 'M.4 .98C-.22 .52 .04 -.1 .4 .26C.76 -.1 1.02 .52 .4 .98'], ' ': [0.34, '']
  };
  // Accents sit over the middle of their letter: ´ ` ˜ ¨ ˆ
  const MARKS = { '\u0301': 'M-.05 -.13L.09 -.29', '\u0300': 'M.05 -.13L-.09 -.29', '\u0303': 'M-.19 -.14C-.13 -.27 -.04 -.25 .01 -.2C.07 -.14 .14 -.15 .19 -.26', '\u0308': 'M-.13 -.2L-.125 -.19M.13 -.2L.135 -.19', '\u0302': 'M-.13 -.13L0 -.27L.13 -.13' };

  // A line of text -> the strokes and where they go; w in letter heights
  function handwrite(text) {
    const list = []; let x = 0, last = null;
    for (const ch of text.toLocaleUpperCase('es').normalize('NFD')) {
      if (MARKS[ch]) { if (last) list.push({ d: MARKS[ch], x: last.x + last.w / 2, i: list.length }); continue; }
      const g = HAND[ch] || [0.7, null, ch];
      last = { d: g[1], ch: g[2], x, w: g[0], i: list.length }; list.push(last); x += g[0] + 0.24;
    }
    return { list, w: Math.max(0.1, x - 0.24) };
  }

  function secrets(S) {
    const q = S.secret, dt = S.dt, now = S.options.now;
    if (S.words) writeOn(S);
    S.comet.update(dt);
    if (S.comet.on) cometFlies(S);
    tail(S);
    if (S.words || S.show || S.figures.length || S.comet.on || S.hearts.length) return;
    if ((q.wait -= dt) > 0) return;
    q.wait = now ? between(S.rand, [14, 26]) : between(S.rand, [180, 480]);
    let kind = now === 'message' || now === 'comet' ? now : S.rand() < 0.5 ? 'message' : 'comet';
    if (kind === q.last && q.twice && kind !== now) kind = kind === 'comet' ? 'message' : 'comet';      // never three times the same
    q.twice = kind === q.last; q.last = kind;
    if (kind === 'message') startWords(S); else startComet(S);
    if (S.couple) { S.couple.look('up'); S.mind = Math.max(S.mind, 22); }
  }

  /* The writing. It looks for the largest free piece of sky: above the menu next
     to the letter, or between the two. Nothing ever covers it. */
  function startWords(S) {
    const L = S.layout, g = L.stage, words = SKY_MESSAGE.trim();
    if (!words) return;
    const places = [];
    if (S.wide && L.menu) places.push({ x0: g.x0 + 3, x1: S.cols - 6, r0: 2, r1: Math.min(L.menu.y0 - 2, Math.round(S.rows * 0.36)) });
    const M = moonShows(S) > 0.02 ? S.moon : null, head = Math.floor(S.couple.at.y - S.couple.at.scale * 0.78 / S.aspect);
    places.push(S.wide ? { x0: g.x0 + 2, x1: M ? Math.floor(M.x - M.r - 3) : g.x1 - 2, r0: 3, r1: Math.round(S.rows * 0.52) } : { x0: g.x0 + 1, x1: g.x1 - 1, r0: M ? Math.ceil((M.y + M.r) / S.aspect) + 1 : g.y0 + 1, r1: head - 1 });
    // Every way to break the text into up to three lines
    const parts = words.split(/\s+/), splits = [];
    if (words.includes('\n')) splits.push(words.split('\n'));
    else for (let i = 1; i <= parts.length; i++) for (let j = i; j <= parts.length; j++) splits.push([parts.slice(0, i), parts.slice(i, j), parts.slice(j)].map(a => a.join(' ')).filter(Boolean));
    const night = S.now.aurora > 0.5, tall = /[^\x00-\x7f¡¿♥]/.test(words) ? 1.3 : 1; let best = null;
    places.forEach((z, n) => splits.forEach(text => {
      const lines = text.map(s => handwrite(s.trim())), W = z.x1 - z.x0, H = (z.r1 - z.r0) * S.aspect, high = lines.length * tall + (lines.length - 1) * 0.30;
      const size = Math.min(W * 0.93 / (Math.max(...lines.map(l => l.w)) + 0.15), (H - 7) / high, 26 * S.size);
      // The lights write over the heads of the two, the clouds high up beside the sun
      const score = size * ((n === 0) === night && places.length > 1 ? 1 : 1.2) * (!night && S.now.x > z.x0 && S.now.y - S.now.r * 0.4 < z.r1 * S.aspect ? 0.55 : 1);
      if (!best || score > best.score) best = { size, score, z, lines, high };
    }));
    const { z, lines, size, high } = best, W = z.x1 - z.x0, R = z.r1 - z.r0, p = S.painter(W, R);
    p.paint((ctx, w, h) => {
      ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = ctx.fillStyle = '#fff';
      lines.forEach((l, n) => {
        const y = (h - high * size) / 2 + (n * (tall + 0.30) + tall - 1) * size, x = (w - l.w * size) / 2;
        for (const g of l.list) {
          ctx.save();
          // No two letters of a hand stand exactly alike
          ctx.translate(x + g.x * size, y + (Noise.hash2(g.i, n) - 0.5) * 0.07 * size); ctx.scale(size, size); ctx.transform(1, 0, -0.07 + (Noise.hash2(g.i, n + 9) - 0.5) * 0.06, 1, 0.07, 0);
          ctx.lineWidth = clamp(size * 0.125, night ? 1.5 : 1.1, 3) / size;
          if (g.d === null) { ctx.font = '700 1.2px sans-serif'; ctx.fillText(g.ch, 0, 1); } else if (g.d) ctx.stroke(new Path2D(g.d));
          ctx.restore();
        }
      });
    });
    // From 2 x 3 samples per cell to one per half cell
    const mask = halfMask(p, W, R);
    S.words = { t: 0, night, mask, x0: z.x0, r0: z.r0, r1: z.r1, W, R, light: new Float32Array(W * R * 2), warpX: new Field(W, R * 2, 8, 6), warpY: new Field(W, R * 2, 8, 6), form: new Float32Array(W), cloud: null };
    if (!night) {
      const pad = 5, half = S.aspect / 2, o = S.words.cloud = new WordCloud(S, { w: W, h: R * S.aspect, soft: 1.5, grown: 0, white: 0.42, edge: 1.9, fat: smooth(10, 20, size) });
      S.words.open = blurred(mask, Math.max(2, Math.round(size * 0.16)));
      boxed(o, W, R, pad); o.mask = mask;
      o.cx = o.tw / 2; o.mid = o.th * half / 2; o.base = o.th * half + 8; o.core = 4.4; o.x = z.x0 + W / 2; o.y = (z.r0 + R / 2) * S.aspect;
    }
    S.sound('secret', { x: (z.x0 + W / 2) / S.cols });
  }

  function halfMask(p, W, R) {
    const mask = { w: W, h: R * 2, a: new Float32Array(W * R * 2) }, A = p.sub.a, sw = p.sub.w;
    for (let r = 0; r < R; r++) for (let c = 0; c < W; c++) {
      const s = j => (A[(r * 3 + j) * sw + c * 2] + A[(r * 3 + j) * sw + c * 2 + 1]) / 2;
      mask.a[r * 2 * W + c] = (s(0) + s(1) * 0.5) / 1.5; mask.a[(r * 2 + 1) * W + c] = (s(2) + s(1) * 0.5) / 1.5;
    }
    return mask;
  }

  // The mask, spread out softly; nothing is left of it at its edges
  function blurred(m, n) {
    const { w, h } = m; let a = Float32Array.from(m.a), b = new Float32Array(a.length), top = 0;
    const run = (len, lines, step, next, k) => {
      for (let l = 0; l < lines; l++) for (let i = 0, s = 0, o = l * next; i < len + k; i++) {
        if (i < len) s += a[o + i * step];
        if (i > 2 * k) s -= a[o + (i - 2 * k - 1) * step];
        if (i >= k) b[o + (i - k) * step] = s / (2 * k + 1);
      }
      [a, b] = [b, a];
    };
    for (let q = 0; q < 3; q++) { run(w, h, 1, w, n); run(h, w, w, 1, n); }
    for (const v of a) top = Math.max(top, v);
    for (let j = 0, i = 0; j < h; j++) for (let c = 0; c < w; c++, i++) a[i] = smooth(0, 0.7, a[i] / (top || 1)) * smooth(0, 5, Math.min(c, w - 1 - c, j, h - 1 - j));
    return a;
  }

  const GATHER = 5.5, HOLD = 8, PART = 5;
  function writeOn(S) {
    const m = S.words; m.t += S.dt;
    const end = m.t > GATHER + HOLD ? (m.t - GATHER - HOLD) / PART : 0;
    m.k = smooth(0, GATHER * 0.7, m.t) * (1 - smooth(0.25, 1, end));
    if (m.cloud) { m.cloud.grown = smooth(0.2, GATHER, m.t) * (1 - smooth(0, 0.95, end)) * 0.82; m.cloud.x += 0.35 * S.dt * S.size; }
    if (end >= 1) S.words = null;
  }

  /* Northern lights that turn into handwriting. The letters are there from the
     start, but pulled out into curtains of light and blown about by a slow wind.
     Then the curtains shorten, the wind lies down, from left to right, and one
     can read it. In the end the wind takes it away again. */
  const RAYSET = G('||│¦|:│!'), CORE = G('│|l│!|│1'), HEAD = G('%#&8@#%$');
  function writing(fb, t, S) {
    const m = S.words, { W, R, mask, light: L, form } = m, H = R * 2, { cols } = fb, end = m.t > GATHER + HOLD ? (m.t - GATHER - HOLD) / PART : 0;
    m.warpX.update((c, r) => Noise.noise3(c * 0.020, r * 0.022, t * 0.16) + 0.4 * Noise.noise3(c * 0.06 + 9, r * 0.05, t * 0.25));
    m.warpY.update((c, r) => Noise.noise3(c * 0.024 + 50, r * 0.02, t * 0.14));
    for (let c = 0; c < W; c++) {
      const k = form[c] = smooth(0, 0.62, m.t / GATHER * 1.5 - 0.10 - 0.72 * c / W) * (1 - smooth(0, 0.8, end * 1.35 - 0.30 * Noise.hash2(c >> 3, 5) - 0.12));
      const up = lerp(0.985, 0.925, k), hang = lerp(0.955, 0.40, k);
      for (let j = H - 1, v = 0; j >= 0; j--) { v = Math.max(mask.a[j * W + c], v * up); L[j * W + c] = v; }
      for (let j = 0, v = 0; j < H; j++) { v = Math.max(mask.a[j * W + c], v * hang); const i = j * W + c; if (v > L[i]) L[i] = v; }
    }
    const show = smooth(0, 1.6, m.t) * (1 - smooth(0.55, 1, end)), lut = SILK.lut, half = 0.5;
    for (let r = 0; r < R; r++) for (let c = 0; c < W; c++) {
      const i = (m.r0 + r) * cols + m.x0 + c; let core = 0, body = 0;
      for (let q = 0; q < 2; q++) {
        const j = r * 2 + q, k = form[c], loose = 1 - k, x = c + m.warpX.at(c, j) * (0.35 + 20 * loose * loose), y = j + m.warpY.at(c, j) * (0.5 + 12 * loose * loose) + (2.6 * Math.sin(c * 0.036 - t * 0.22 + 1) + 1.2 * Math.sin(c * 0.085 + t * 0.31)) * k;
        const x0 = Math.floor(x), y0 = Math.floor(y), u = x - x0, v = y - y0;
        if (x0 < 0 || y0 < 0 || x0 >= W - 1 || y0 >= H - 1) continue;
        const p = y0 * W + x0, a = (L[p] * (1 - u) + L[p + 1] * u) * (1 - v) + (L[p + W] * (1 - u) + L[p + W + 1] * u) * v, M = mask.a, b = (M[p] * (1 - u) + M[p + 1] * u) * (1 - v) + (M[p + W] * (1 - u) + M[p + W + 1] * u) * v;
        // Rays stand in the curtain and wander through it
        const ray = clamp(0.55 + 0.55 * Noise.noise2(x * 0.42, t * 0.45 + 3) + 0.25 * Noise.noise2(x * 0.09 - t * 0.35, 8), 0.12, 1.15);
        const veil = a * a * (0.50 + 0.26 * loose) * ray * show * smooth(0, 9, c) * smooth(0, 9, W - c) * smooth(0, 3 + 13 * loose, j) * smooth(0, 3 + 13 * loose, H - j), ink = b * smooth(0.35, 0.95, k) * show * (0.80 + 0.20 * ray);
        const s = SILK.index(wrap(0.86 + 0.42 * c / W + 0.10 * (1 - j / H) + t * 0.01)), e = Math.min(1, veil * 0.85), f = Math.min(1, ink * 0.92), white = 0.38 + 0.34 * ray, pr = lerp(lut[s], 1, white), pg = lerp(lut[s + 1], 0.94, white), pb = lerp(lut[s + 2], 1, white);
        const X = q ? fb.lr : fb.br, Y = q ? fb.lg : fb.bg, Z = q ? fb.lb : fb.bb;
        X[i] += (1 - X[i]) * lut[s] * e; Y[i] += (1 - Y[i]) * lut[s + 1] * e * 0.8; Z[i] += (1 - Z[i]) * lut[s + 2] * e;
        X[i] += (pr - X[i]) * f; Y[i] += (pg - Y[i]) * f; Z[i] += (pb - Z[i]) * f;
        core += ink * half; body += veil * half;
      }
      const h = Noise.hash2(c, r), n = (h * 53 | 0) & 7, s = SILK.index(wrap(0.86 + 0.42 * c / W + t * 0.01));
      if (core > 0.30) fb.ink(i, CORE[n], 1, 0.97, 1, clamp(core * 0.85, 0, 1), core * 0.62);
      else if (body > 0.05 + h * 0.10) fb.ink(i, RAYSET[n], lerp(lut[s], 1, 0.45), lerp(lut[s + 1], 0.92, 0.45), lerp(lut[s + 2], 1, 0.45), clamp(body * 1.9, 0, 0.85), body * 0.5);
    }
  }

  /* The comet. Its hearts stay behind in the sky for a moment and go out one by one. */
  function startComet(S) {
    const C = S.comet; C.start(); C.debt = 0;
    S.sound('comet', { x: C.dir > 0 ? 0 : 1, seconds: (S.cols + C.reach * 2) / C.speed });
  }
  function headOf(C) { return C.x + C.dir * C.o.w / 2; }
  // One long bow across the whole sky, in square units; the tail lies on it too
  function bow(S, x) { const u = x / S.cols - 0.5; return (S.comet.y0 + S.comet.rise * u * 1.6 + 0.36 * u * u) * S.H; }
  function cometFlies(S) {
    const C = S.comet, dt = S.dt, R = S.rand, k = S.size, x = headOf(C);
    if (x < -2 || x > S.cols + 2) return;
    for (C.debt += dt * 21; C.debt > 1; C.debt--) {
      const big = R(), at = x - C.dir * (4 + R() * 6) * k;
      S.hearts.push({ x: at, y: bow(S, at) + (R() - 0.5) * 4 * k, vx: C.dir * (4 + R() * 9) * k, vy: (R() - 0.42) * 4.6 * k, age: 0, life: 1.6 + R() * 2.8, kind: big < 0.09 ? 2 : big < 0.27 ? 1 : 0, tint: (R() * 3) | 0, p: R() * 6.3 });
    }
  }
  function tail(S) {
    const dt = S.dt, slow = Math.exp(-dt * 0.9);
    for (let i = S.hearts.length - 1; i >= 0; i--) {
      const p = S.hearts[i]; p.age += dt;
      if (p.age > p.life) { S.hearts[i] = S.hearts[S.hearts.length - 1]; S.hearts.pop(); continue; }
      p.vx *= slow; p.vx += S.wind.x * 2 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }

  const LOVE = ['#ff5f98', '#ff8fb8', '#ffb3a0'].map(h => Color.hex(h)), SMALL = G('♥♡·');
  const HEART = [null, ['.#.#.', '#####', '.###.', '..#..'], ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']].map(h => h && h.map(l => Array.from(l, c => c === '#')));
  const FULL = glyph('█'), UPPER = glyph('▀'), LOWER = glyph('▄');
  // x in cells, y in half cells: twice as fine as the characters, so even a tiny heart is a heart
  function pixelHeart(fb, x, y, shape, col, a, glow) {
    const h = shape.length, w = shape[0].length, on = (c, j) => j >= 0 && j < h && shape[j][c];
    x -= w >> 1; y -= h >> 1;
    for (let r = y >> 1; r <= (y + h) >> 1; r++) for (let c = 0; c < w; c++) {
      const u = on(c, r * 2 - y), l = on(c, r * 2 + 1 - y);
      if ((!u && !l) || !fb.inside(x + c, r)) continue;
      const shine = c === 1 && r * 2 - y < 2 ? 0.5 : 0;
      fb.ink(r * fb.cols + x + c, u && l ? FULL : u ? UPPER : LOWER, lerp(col[0], 1, shine), lerp(col[1], 1, shine), lerp(col[2], 1, shine), a, glow * a);
    }
  }

  function comet(fb, t, S) {
    const C = S.comet, A = S.aspect, { cols, rows } = fb, day = 1 - S.now.dark;
    if (C.on) {
      // The veil of its tail: narrow and white at the head, wide and rosy behind
      const hx = headOf(C), dir = C.dir, len = C.o.w * 0.92, k = S.size, sl = (bow(S, hx + 1) - bow(S, hx - 1)) / 2;
      const c0 = Math.max(0, Math.floor(Math.min(hx, hx - dir * len) - 12 * k)), c1 = Math.min(cols - 1, Math.ceil(Math.max(hx, hx - dir * len) + 12 * k));
      for (let c = c0; c <= c1; c++) {
        const d = (hx - c - 0.5) * dir, u = Math.max(0, d / len); if (u > 1) continue;
        const my = bow(S, c + 0.5) - 0.8 * k * Math.sin(u * 5 + t * 2.2) * Math.max(0, u), wide = d < 0 ? 2.2 * k : (1.6 + 7.5 * Math.pow(u, 0.8)) * k;
        const r0 = Math.max(0, Math.floor((my - 14 * k) / A)), r1 = Math.min(rows - 1, Math.ceil((my + 14 * k) / A));
        for (let r = r0; r <= r1; r++) {
          const i = r * cols + c;
          for (let q = 0; q < 2; q++) {
            const dy = (r + 0.25 + q * 0.5) * A - my, head = Math.exp(-(d * d + dy * dy) / (22 * k * k)), far = Math.sqrt(d * d + dy * dy) / k, halo = far < 12 ? Math.exp(-far / 6.5) * 0.66 * (1 - far * far / 144) : 0;
            const veil = d > 0 ? Math.exp(-dy * dy / (wide * wide)) * Math.pow(1 - u, 1.6) * (0.72 + 0.28 * Noise.noise2(c * 0.10 + dir * t * 9, dy * 0.5)) * 0.72 : 0, a = Math.min(1, head + halo + veil), w = Math.min(1, head * 1.4 + veil * (1 - u) * 0.8);
            const X = q ? fb.lr : fb.br, Y = q ? fb.lg : fb.bg, Z = q ? fb.lb : fb.bb, g = lerp(0.62, 0.96, w), b = lerp(0.80, 0.94, w);
            if (day > 0.5) { X[i] += (1 - X[i]) * a; Y[i] += (lerp(0.80, 0.99, w) - Y[i]) * a; Z[i] += (lerp(0.90, 0.95, w) - Z[i]) * a; }
            else { X[i] += (1 - X[i]) * a; Y[i] += (1 - Y[i]) * g * a; Z[i] += (1 - Z[i]) * b * a; }
            if (q && d > -1 && veil > 0.10) { const h = Noise.hash2(c - Math.round(hx), r); if (h < 0.5) fb.ink(i, h < 0.1 ? SMALL[2] : FrameBuffer.direction(1, sl), 1, 0.90, 0.95, clamp(veil * 1.3, 0, 0.9), veil * 0.8); }
            if (q && head > 0.4) fb.ink(i, HEAD[(r + c) & 7], 1, 0.98, 0.94, head, 1.6 * head);
          }
        }
      }
    }
    for (const p of S.hearts) {
      const f = p.age / p.life, a = smooth(0, 0.10, f) * (1 - smooth(0.55, 1, f)) * (0.82 + 0.18 * Math.sin(p.age * 5 + p.p)), r = p.y / A;
      const c = Math.round(p.x), q = Math.round(r), col = LOVE[p.tint];
      if (p.kind) pixelHeart(fb, c, Math.round(r * 2), HEART[S.size < 0.6 ? 1 : p.kind], col, a, 0.35 + 0.3 * S.now.dark);
      else if (fb.inside(c, q)) fb.ink(q * cols + c, SMALL[p.p > 2.2 ? 0 : 1], col[0], col[1], col[2], a, a * (0.5 + 0.5 * S.now.dark));
    }
  }

  /* ---------- One star for her ----------
     A little warmer and brighter than the rest. Clicking it opens a love note.
     By day the sun does the same, with notes of its own, from the moment it stands
     on the horizon until it is gone. */
  function wishStar(fb, t, S) {
    const w = S.wish, k = smooth(0.15, 0.55, S.now.stars) * (1 - 0.6 * S.hush) * (1 - 0.7 * S.dream), A = S.aspect, { cols, rows } = fb, c = w.c, r = w.r;
    const b = k * (0.86 + 0.14 * Noise.noise2(3.3, t * 0.4) + 0.5 * w.lit), far = 11 * S.size;
    for (let y = Math.max(0, Math.floor(r - far / A)); y <= Math.min(rows - 1, r + far / A); y++) for (let x = Math.max(0, Math.floor(c - far)); x <= Math.min(cols - 1, c + far); x++) {
      const d = Math.hypot(x - c, (y - r) * A) / far; if (d < 1) fb.light(y * cols + x, 1, 0.60, 0.42, Math.pow(1 - d, 3) * 0.34 * b);
    }
    const i = r * cols + c, n = Math.round(5 * S.size) + 1;
    for (let q = 1; q <= n; q++) {
      const f = Math.pow(1 - q / (n + 1), 1.5) * b;
      fb.ink(i - q, FLAT, 1, 0.84, 0.62, f, f); fb.ink(i + q, FLAT, 1, 0.84, 0.62, f, f);
      if (q * A < n * 1.1) { fb.ink(i - q * cols, TALL, 1, 0.84, 0.62, f * 0.9, f); fb.ink(i + q * cols, TALL, 1, 0.84, 0.62, f * 0.9, f); }
    }
    fb.ink(i, glyph('✦'), 1, 0.93, 0.78, b, 1.9 * b);
  }
  const DAY_NOTES = 'clear-sky-day';
  function onWish(S, x, y) {
    if (S.now.stars < 0.3 || S.dream > 0.6) return false;
    const q = S.wish; return Math.hypot(x - q.x, y * S.aspect - q.y) < 5.5 * Math.max(S.size, 0.7);
  }
  function onSun(S, x, y) {
    const N = S.now; if (N.disc < 0.5 || !S.hasNote(DAY_NOTES)) return false;
    const c = clamp(Math.floor(x), 0, S.cols - 1), Y = y * S.aspect; if (S.hill && Y > S.hill.top[c] + 1) return false;
    return Math.hypot(x - N.x, Y - N.y) < N.r + 2.5;
  }
  // Under the hand it grows warmer and stretches its rays; a click sends one soft ring of gold outward
  function sunny(fb, t, S) {
    const N = S.now, Q = S.sunny, { cols, rows } = fb, A = S.aspect, k = S.size, far = (30 + 52 * (Q.hit > 0 ? 1 - Q.hit : 0)) * k + N.r, ring = N.r + (1 - Q.hit) * 60 * k, [, hg, hb] = N.halo;
    for (let r = Math.max(0, Math.floor((N.y - far) / A)); r <= Math.min(rows - 1, (N.y + far) / A); r++) for (let c = Math.max(0, Math.floor(N.x - far)); c <= Math.min(cols - 1, N.x + far); c++) {
      const dx = c + 0.5 - N.x, dy = (r + 0.5) * A - N.y, d = Math.hypot(dx, dy) - N.r, i = r * cols + c, out = Math.max(0, d);
      const spoke = 0.5 + 0.5 * Math.sin(Math.atan2(dy, dx) * 14 + 0.7 * Math.sin(t * 0.5) + t * 0.25), e = Q.lit * (Math.exp(-out / (8 * k)) * 0.26 + spoke * spoke * Math.exp(-out / (15 * k)) * 0.26 * smooth(0, 3, d)) + (Q.hit > 0 ? Q.hit * 0.26 * Math.exp(-Math.pow((d + N.r - ring) / (4 * k), 2)) : 0);
      if (e < 0.004) continue;
      // Laid over like a glaze: light alone would only turn the bright sky white
      const g = 0.84 + 0.11 * hg, b = 0.62 + 0.28 * hb;
      fb.br[i] += (1 - fb.br[i]) * e; fb.bg[i] += (g - fb.bg[i]) * e; fb.bb[i] += (b - fb.bb[i]) * e; fb.lr[i] += (1 - fb.lr[i]) * e; fb.lg[i] += (g - fb.lg[i]) * e; fb.lb[i] += (b - fb.lb[i]) * e;
    }
  }

  /* ---------- Shapes in the sky ----------
     What the two of them find up there. One drawing serves both: by night its
     corners are stars and its edges thin lines, by day it is filled with cloud.
     About one unit to each side of the middle, y downwards.
       rim     closed outlines                 line    open ones
       eye     single stars, [x, y]
     Only for the cloud, as strokes [width, x, y, x, y ...]:
       day     its outline, where it should be rounder than the stars
       puff    more cloud            wisp    thin threads of it
       ink     eyes, mouths          fold    the same colour, only a hint
       rose    noses                 blush   the same, only a hint
       gold    a beak, a warm heart  glow   the same, only a hint
     They tint the cloud and never open it, or a face would turn into a skull. */
  const mirror = list => list.concat(list.slice().reverse().map(([x, y]) => [-x, y]).filter(p => p[0] !== 0));
  const petals = (n, x, y, out, dip) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / n - 0.5) * Math.PI, r = i % 2 ? dip : out; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
  const round = (n, x, y, r) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r]);
  const both = (...list) => list.flatMap(([w, ...p]) => [[w, ...p], [w, ...p.map((v, i) => i % 2 ? v : -v)]]);
  // Part of an oval in half turns: 1 to 2 is the eye of someone happy, 0 to 1 a smile
  const curve = (x, y, rx, ry, from = 1, to = 2) => Array.from({ length: 11 }, (_, i) => { const a = lerp(from, to, i / 10) * Math.PI; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; }).flat();
  const rays = (n, w, r0, r1, turn = 0) => Array.from({ length: n }, (_, i) => { const a = ((i + turn) / n - 0.25) * TAU, x = Math.cos(a), y = Math.sin(a); return [w, x * r0, y * r0 - 0.38, x * r1, y * r1 - 0.38]; });
  const spot = (w, x, y) => [w, x - 0.01, y, x + 0.01, y];
  const SHAPES = {
    heart: { rim: [mirror([[0, -0.44], [0.24, -0.74], [0.58, -0.80], [0.90, -0.52], [0.88, -0.10], [0.52, 0.40], [0, 0.90]])] },
    cat: { rim: [mirror([[0.26, -0.56], [0.74, -1.0], [0.86, -0.22], [0.82, 0.26], [0.46, 0.68], [0, 0.80]]), [[-0.11, 0.20], [0.11, 0.20], [0, 0.34]]],
      line: [[[0.40, 0.30], [1.12, 0.16]], [[0.40, 0.42], [1.10, 0.52]], [[-0.40, 0.30], [-1.12, 0.16]], [[-0.40, 0.42], [-1.10, 0.52]]], eye: [[-0.36, -0.08], [0.36, -0.08]],
      day: [mirror([[0, -0.54], [0.24, -0.58], [0.62, -1.0], [0.77, -0.94], [0.82, -0.38], [0.92, -0.04], [0.93, 0.26], [0.80, 0.54], [0.50, 0.76], [0, 0.84]])],
      ink: both([0.06, ...curve(0.42, 0.08, 0.15, 0.14)], [0.04, ...curve(0.095, 0.33, 0.095, 0.09, 0, 1)]), rose: [[0.06, -0.055, 0.22, 0.055, 0.22, 0, 0.285, -0.055, 0.22]], blush: both([0.13, 0.46, -0.62, 0.66, -0.80, 0.70, -0.52, 0.46, -0.62], spot(0.24, 0.58, 0.30)),
      fold: both([0.035, 0.70, 0.24, 0.98, 0.18], [0.035, 0.70, 0.36, 0.98, 0.39]),
      wisp: both([0.055, 0.90, 0.195, 1.08, 0.15, 1.25, 0.14], [0.055, 0.90, 0.38, 1.08, 0.41, 1.25, 0.47]) },
    sunflower: { rim: [petals(9, 0, -0.38, 0.70, 0.38), round(7, 0, -0.38, 0.24), [[0.02, 0.72], [0.30, 0.40], [0.66, 0.36], [0.40, 0.66]], [[0.0, 0.86], [-0.30, 0.52], [-0.66, 0.50], [-0.40, 0.80]]],
      line: [[[0, 0.06], [0.03, 0.55], [0, 1.08]]],
      day: [round(16, 0, -0.38, 0.42), [[0.02, 0.72], [0.30, 0.40], [0.66, 0.36], [0.40, 0.66]], [[0.0, 0.86], [-0.30, 0.52], [-0.66, 0.50], [-0.40, 0.80]]], puff: [[0.13, 0, 0, 0.03, 0.55, 0, 1.08]].concat(rays(10, 0.21, 0.38, 0.70)),
      gold: [spot(0.40, 0, -0.38)], glow: rays(10, 0.21, 0.42, 0.66), fold: [spot(0.26, 0, -0.38), ...rays(10, 0.03, 0.36, 0.52, 0.5), [0.035, 0.14, 0.62, 0.34, 0.50, 0.54, 0.42], [0.035, -0.12, 0.76, -0.32, 0.64, -0.54, 0.56]] },
    butterfly: { rim: [1, -1].flatMap(k => [[[0, -0.30], [0.34 * k, -0.74], [0.84 * k, -0.88], [1.02 * k, -0.46], [0.62 * k, 0.02], [0, 0.04]], [[0, 0.04], [0.62 * k, 0.02], [0.82 * k, 0.44], [0.54 * k, 0.82], [0.18 * k, 0.56]]]),
      line: [[[-0.16, -0.92], [0, -0.30], [0, 0.62]], [[0.16, -0.92], [0, -0.30]]],
      puff: [[0.12, 0, -0.32, 0, 0.56]], ink: [[0.045, 0, -0.30, 0, 0.52]], fold: both([0.03, 0.10, -0.16, 0.36, -0.40, 0.60, -0.54], [0.03, 0.10, 0.16, 0.30, 0.34, 0.44, 0.48], [0.03, 0.16, 0.05, 0.64, 0.02]), blush: both([0.20, 0.68, -0.60, 0.76, -0.50], [0.15, 0.50, 0.50, 0.55, 0.42]),
      wisp: both([0.055, 0.02, -0.34, 0.07, -0.62, 0.17, -0.84, 0.25, -0.88]) },
    rabbit: { rim: [mirror([[0.06, -0.20], [0.16, -0.86], [0.36, -1.08], [0.52, -0.86], [0.36, -0.14], [0.64, 0.24], [0.54, 0.68], [0.20, 0.92]])], line: [[[-0.09, 0.42], [0.09, 0.42], [0, 0.54], [0, 0.68]]], eye: [[-0.28, 0.24], [0.28, 0.24]],
      day: [mirror([[0.05, -0.22], [0.12, -0.84], [0.24, -1.06], [0.40, -1.06], [0.52, -0.84], [0.42, -0.16], [0.70, 0.12], [0.80, 0.46], [0.64, 0.80], [0.28, 0.96]])],
      ink: both([0.055, ...curve(0.32, 0.30, 0.12, 0.12)], [0.04, ...curve(0.08, 0.53, 0.08, 0.08, 0, 1)]), rose: [[0.055, -0.045, 0.44, 0.045, 0.44, 0, 0.49, -0.045, 0.44]], blush: both([0.13, 0.31, -0.84, 0.27, -0.36], spot(0.21, 0.52, 0.52)) },
    whale: { rim: [[[-1.02, 0.12], [-0.86, -0.24], [-0.42, -0.42], [0.10, -0.32], [0.50, -0.02], [0.76, -0.16], [0.62, -0.56], [0.90, -0.44], [1.14, -0.68], [1.06, -0.16], [0.82, 0.24], [0.36, 0.56], [-0.30, 0.66], [-0.86, 0.48]]],
      line: [[[-0.94, 0.34], [-0.62, 0.36], [-0.44, 0.22]], [[-0.44, -0.42], [-0.46, -0.70], [-0.72, -0.94]], [[-0.46, -0.70], [-0.20, -0.96]]], eye: [[-0.58, 0.02]],
      puff: [[0.09, -0.44, -0.40, -0.46, -0.66]], ink: [[0.055, ...curve(-0.60, 0.06, 0.10, 0.10)], [0.04, -0.92, 0.22, -0.82, 0.29, -0.70, 0.30, -0.60, 0.25]], blush: [spot(0.20, -0.42, 0.20)], fold: [[0.05, -0.02, 0.06, 0.10, 0.22, 0.30, 0.20]],
      wisp: [[0.085, -0.45, -0.60, -0.50, -0.80, -0.64, -0.92, -0.78, -0.86, -0.80, -0.76], [0.085, -0.45, -0.60, -0.40, -0.80, -0.26, -0.92, -0.12, -0.86, -0.10, -0.76]] },
    swan: { rim: [[[-0.92, -0.56], [-0.62, -0.88], [-0.34, -0.70], [-0.34, -0.36], [-0.44, 0.02], [-0.10, -0.06], [0.40, -0.34], [1.02, -0.40], [0.90, 0.22], [0.52, 0.60], [-0.16, 0.68], [-0.64, 0.42], [-0.70, 0.04], [-0.56, -0.40], [-0.62, -0.58]]],
      line: [[[-0.16, 0.30], [0.30, 0.24], [0.80, -0.08]]], eye: [[-0.56, -0.70]],
      day: [[[-0.94, -0.54], [-0.64, -0.90], [-0.36, -0.74], [-0.34, -0.40], [-0.40, 0.0], [-0.10, 0.04], [0.30, -0.14], [0.64, -0.20], [1.04, -0.50], [1.0, 0.04], [0.72, 0.46], [0.30, 0.66], [-0.20, 0.68], [-0.62, 0.44], [-0.70, 0.04], [-0.56, -0.40], [-0.64, -0.56]]],
      ink: [[0.045, ...curve(-0.58, -0.70, 0.07, 0.055, 0, 1)]], gold: [[0.10, -0.96, -0.54, -0.82, -0.62]], blush: [spot(0.12, -0.46, -0.60)], fold: [[0.045, -0.16, 0.26, 0.22, 0.30, 0.76, -0.02], [0.04, 0.10, 0.44, 0.44, 0.40, 0.78, 0.18]] },
    tulip: { rim: [[[0, 0.02], [0.32, -0.06], [0.48, -0.40], [0.44, -0.98], [0.20, -0.66], [0, -1.04], [-0.20, -0.66], [-0.44, -0.98], [-0.48, -0.40], [-0.32, -0.06]], [[0, 0.96], [0.42, 0.62], [0.54, 0.14], [0.20, 0.42]], [[0, 0.96], [-0.42, 0.62], [-0.54, 0.14], [-0.20, 0.42]]],
      line: [[[0, 0.02], [0, 1.06]]],
      puff: [[0.12, 0, 0, 0, 1.06]], blush: [[0.24, 0, -0.74, 0, -0.20], ...both([0.20, 0.34, -0.72, 0.26, -0.22])], fold: both([0.04, 0.19, -0.62, 0.17, -0.34, 0.08, -0.06], [0.035, 0.10, 0.80, 0.30, 0.54, 0.44, 0.32]) },
    bear: { rim: [mirror([[0, -0.60], [0.32, -0.56], [0.46, -0.88], [0.76, -0.86], [0.86, -0.56], [0.68, -0.28], [0.76, 0.16], [0.54, 0.62], [0, 0.82]]), [[-0.28, 0.38], [0, 0.16], [0.28, 0.38], [0, 0.60]]], eye: [[-0.30, -0.06], [0.30, -0.06]],
      day: [mirror([[0, -0.62], [0.34, -0.60], [0.42, -0.82], [0.58, -0.94], [0.78, -0.88], [0.88, -0.68], [0.80, -0.44], [0.86, -0.10], [0.88, 0.22], [0.74, 0.56], [0.42, 0.80], [0, 0.88]])],
      ink: both([0.055, ...curve(0.38, 0.02, 0.11, 0.09, 0, 1)], [0.04, ...curve(0.09, 0.40, 0.09, 0.08, 0, 1)]).concat([[0.10, -0.05, 0.24, 0.05, 0.24], [0.035, 0, 0.26, 0, 0.40]]), blush: both(spot(0.20, 0.62, -0.68), spot(0.22, 0.60, 0.28)) }
  };

  // Every shape comes once before one comes again, and the last one is often a heart
  function deal(S) {
    const wish = S.options.shapes; if (wish) return String(wish).split(',').filter(n => SHAPES[n]);
    const R = S.rand, n = R() < 0.55 ? 3 : 2, out = [];
    while (out.length < n) {
      if (!S.deck.length) S.deck = Object.keys(SHAPES).filter(k => !out.includes(k)).map(k => [R(), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
      out.push(S.deck.pop());
    }
    const h = out.indexOf('heart'); if (h >= 0) out.push(out.splice(h, 1)[0]);
    return out;
  }

  // Free sky for it: clear of the moon, the sun and the last shape, over the heads of the two
  function roomFor(S, s) {
    const g = S.layout.stage, A = S.aspect, R = S.rand, M = S.moon, N = S.now, last = S.figures[S.figures.length - 1], head = S.couple.at.y * A - S.couple.at.scale * 0.72;
    const x0 = g.x0 + s * 1.12 + 1, x1 = g.x1 - s * 1.12 - 1, y0 = g.y0 * A + s * 1.08 + 3, y1 = Math.max(y0 + 1, Math.min(head - s * 1.1 - 4, S.H * (S.wide ? 0.56 : 1)));
    let best = null;
    for (let i = 0; i < 160; i++) {
      const x = lerp(x0, x1, R()), y = lerp(y0, y1, S.wide ? R() * 0.9 : R()); let bad = R() * 6 + (S.wide ? (y - y0) * 0.10 : 0);
      const keep = (q, qy, room) => { const d = Math.hypot(x - q, y - qy); if (d < room) bad += (room - d) * 6; };
      if (moonShows(S) > 0.05) keep(M.x, M.y, M.r + s * 1.16);
      if (N.disc > 0.05) keep(N.x, N.y, N.r * 1.3 + s * 1.12);
      if (last) keep(last.x, last.y, s * 1.5);
      if (!best || bad < best.bad) best = { x, y, bad };
    }
    return best;
  }

  function raise(S, name) {
    const q = SHAPES[name], A = S.aspect, g = S.layout.stage, night = S.now.stars > 0.4, R = S.rand, LOOK = night ? 2.35 : 2.6;   // the picture is a little larger than the shape
    const s = S.wide ? Math.min((g.x1 - g.x0) * (night ? 0.22 : 0.26), S.H * 0.21, 34 * S.size) : Math.min((g.x1 - g.x0) * 0.25, (S.couple.at.y - g.y0) * A * 0.25), at = roomFor(S, s);
    const W = Math.ceil(s * LOOK + 4), rows = Math.ceil((s * LOOK + 4) / A), x0 = Math.round(at.x - W / 2), r0 = Math.max(0, Math.round(at.y / A - rows / 2)), cx = x0 + W / 2, cy = (r0 + rows / 2) * A;
    const f = { name, night, s, x: cx, y: cy, x0, r0, r1: r0 + rows, W, R: rows, t: 0, k: 0, form: 0, leave: 0, beat: 0, loose: 1, grown: 0, seed: R() * 99, at: { x: cx, y: cy / A }, cloud: null, open: null };
    const trace = (ctx, list) => list.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])), brush = draw => {
      const p = S.painter(W, rows);
      p.paint((ctx, w, h) => { ctx.translate(w / 2, h / 2); ctx.scale(s, s); ctx.lineJoin = ctx.lineCap = 'round'; ctx.fillStyle = ctx.strokeStyle = '#fff'; draw(ctx); });
      return halfMask(p, W, rows);
    };
    const stroke = (ctx, [w, ...p]) => { ctx.lineWidth = Math.max(w, 1.5 / s); ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); ctx.stroke(); };
    const body = brush(ctx => {
      const rims = night ? q.rim : q.day || q.rim;
      ctx.lineWidth = 0.05; for (const r of rims) { ctx.beginPath(); trace(ctx, r); ctx.closePath(); ctx.fill(); if (!night) ctx.stroke(); }
      if (!night) (q.puff || []).forEach(p => stroke(ctx, p));
    });
    f.open = blurred(body, Math.max(1, Math.round(s * (night ? 0.05 : 0.14))));
    if (night) stand(S, f, q);
    else {
      const dab = (full, hint) => full || hint ? brush(ctx => {
        const soft = (p, a) => [1.35, 1, 0.65].forEach(k => { ctx.globalAlpha = a; stroke(ctx, [p[0] * k, ...p.slice(1)]); });
        (hint || []).forEach(p => soft(p, 0.17)); (full || []).forEach(p => soft(p, 0.52));
      }) : null;
      const o = f.cloud = boxed(new FigureCloud(S, { w: W, h: rows * A, soft: 2.4, floats: true, x: cx, y: cy }), W, rows, 5); o.core = 0.14 * s; o.fill(body);
      o.tints = [[dab(q.ink, q.fold), INK], [dab(q.rose, q.blush), PINK], [dab(q.gold, q.glow), HONEY]].filter(t => t[0]); o.wisp = dab(q.wisp);
      f.time = 5.2;
    }
    S.figures.push(f);
    return f;
  }
  // A cloud with a map of a given size instead of its own
  function boxed(o, W, R, pad) {
    o.pad = pad; o.tw = W + pad * 2; o.th = R * 2 + pad * 2;
    const n = o.tw * o.th, map = () => ({ a: new Float32Array(n), l: new Float32Array(n) });
    o.one = map(); o.two = map(); o.next = map(); o.z = new Float32Array(n); o.b = new Float32Array(n);
    return o;
  }

  // The stars of a shape are real ones that leave their places for a while
  function stand(S, f, q) {
    const A = S.aspect, star = f.star = [], edge = f.edge = [], R = S.rand, free = S.stars.filter(s => !s.away && s.b > 0.16);
    const node = ([x, y], big) => {
      const X = f.x + x * f.s, Y = f.y + y * f.s; let n = star.findIndex(p => Math.hypot(p.x - X, p.y - Y) < 0.6);
      if (n >= 0) return n;
      let at = -1, best = 1e9; free.forEach((s, i) => { const d = Math.hypot(s.c - X, s.r * A - Y) * (0.7 + 0.6 * R()); if (d < best) { best = d; at = i; } });
      const from = at >= 0 ? free.splice(at, 1)[0] : null;
      star.push({ x: X, y: Y, hx: from ? from.c + 0.5 : X + (R() - 0.5) * 60, hy: from ? (from.r + 0.5) * A : Y - 20 * R(), from, wait: R() * 0.9, size: R(), big, p: R() * 50, bend: (R() - 0.5) * 0.5 });
      return star.length - 1;
    };
    const run = (list, closed) => { const n = list.map(p => node(p, 0)); for (let i = 0; i < n.length - (closed ? 0 : 1); i++) { const a = n[i], b = n[(i + 1) % n.length]; if (!edge.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))) edge.push({ a, b }); } };
    q.rim.forEach(r => run(r, true)); (q.line || []).forEach(l => run(l, false)); (q.eye || []).forEach(p => node(p, 1));
    // The lines are drawn one after the other, at an even pace
    let sum = 0; for (const e of edge) { e.len = Math.hypot(star[e.a].x - star[e.b].x, star[e.a].y - star[e.b].y); e.t0 = sum; sum += e.len; }
    f.sum = sum; f.gather = 2.3; f.draw = clamp(sum / (52 * S.size), 2.4, 4.4); f.time = f.gather + f.draw; f.chime = 0;
  }

  function moveFigures(S) {
    const dt = S.dt; S.dream = 0;
    for (let i = S.figures.length - 1; i >= 0; i--) {
      const f = S.figures[i];
      if (f.leave) f.leave += dt; if (!f.cloud || !f.cloud.blank) f.t += dt;
      const gone = clamp((f.leave - 0.01) / (f.night ? 3.4 : 5), 0, 1);
      f.form = smooth(0, 1, f.t / f.time); f.k = smooth(0, 2.2, f.t) * (1 - smooth(0.35, 1, gone)); S.dream = Math.max(S.dream, f.k);
      f.beat += ((f.warm ? 0.6 + 0.4 * Math.sin(S.t * 4.1) : 0) - f.beat) * damp(3, dt);
      if (f.cloud) {
        f.loose = Math.max(1 - smooth(0, 1, f.t / (f.time * 1.02)), 0.8 * smooth(0.1, 1.2, gone)); f.grown = (0.42 * smooth(0, 0.3, f.t / f.time) + 0.51 * smooth(0.35, 0.95, f.t / f.time)) * (1 - smooth(0.08, 0.95, gone));
        const v = (0.12 + S.wind.x * 0.2 + gone * 1.6) * dt * S.size; f.x += v; f.at.x += v; f.cloud.x += v;
      } else {
        const n = Math.floor(clamp((f.t - f.gather) / f.draw, 0, 1) * Math.min(9, f.edge.length));
        if (n > f.chime && !f.leave) { f.chime = n; S.sound('star', { x: f.x / S.cols, step: n }); }
        for (const p of f.star) { p.in = smooth(0, 1, (f.t - p.wait) / (f.gather - 0.9)) * (1 - smooth(0.45, 1, gone)); if (p.from) p.from.away = Math.min(1, p.in * 4); }
      }
      if (gone >= 1) { if (f.star) f.star.forEach(p => { if (p.from) p.from.away = 0; }); S.figures.splice(i, 1); }
    }
  }

  // A thread of light between two points, half a cell fine
  function thread(fb, S, x0, y0, x1, y1, a, r, g, b, glow) {
    const half = S.aspect / 2, { cols, rows } = fb, dx = x1 - x0, dy = (y1 - y0) / half, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), flat = Math.abs(dx) > Math.abs(dy), set = (dx * dy > 0 ? FALLING : RISING)[0], sl = Math.abs(dy * half) / (Math.abs(dx) + 1e-4);
    const g0 = sl < 0.35 ? FLAT : sl > 2.4 ? TALL : dx * dy > 0 ? DOWNHILL : UPHILL;
    for (let q = 0; q <= n; q++) {
      const x = x0 + dx * q / n, y = y0 / half + dy * q / n;
      for (let k = 0; k < 2; k++) {
        const u = flat ? y - 0.5 : x - 0.5, b0 = Math.floor(u), w = k ? u - b0 : 1 - u + b0, c = flat ? Math.floor(x) : b0 + k, j = flat ? b0 + k : Math.floor(y), rr = j >> 1, i = rr * cols + c, e = a * w;
        if (c < 0 || c >= cols || j < 0 || rr >= rows || e < 0.01) continue;
        const X = j & 1 ? fb.lr : fb.br, Y = j & 1 ? fb.lg : fb.bg, Z = j & 1 ? fb.lb : fb.bb;
        X[i] += (r - X[i]) * e; Y[i] += (g - Y[i]) * e; Z[i] += (b - Z[i]) * e;
        if (w > 0.5) fb.ink(i, g0, 1, lerp(g, 1, 0.5), 1, Math.min(1, a * 0.9), a * glow);
      }
    }
  }
  const DOWNHILL = glyph('╲'), UPHILL = glyph('╱'), SPARK = glyph('✦'), POINT = glyph('•');

  function figures(fb, t, S) {
    const { cols, rows } = fb, A = S.aspect;
    for (const f of S.figures) if (f.star) {
      const line = clamp((f.t - f.gather) / f.draw, 0, 1) * f.sum, gone = clamp((f.leave - 0.01) / 3.4, 0, 1), fade = 1 - smooth(0, 0.6, gone), full = smooth(f.time - 1.2, f.time + 1, f.t) * fade, m = f.open;
      // A breath of light inside, so that one sees what it is at once
      if (full > 0.01) for (let r = 0; r < f.R; r++) for (let c = 0; c < f.W; c++) {
        const i = (f.r0 + r) * cols + f.x0 + c; if (f.x0 + c < 0 || f.x0 + c >= cols || f.r0 + r >= rows) continue;
        const shim = (0.115 + 0.045 * Noise.noise3(c * 0.07, r * 0.13, t * 0.4) + 0.10 * f.beat) * full, u = m[r * 2 * f.W + c] * shim, v = m[(r * 2 + 1) * f.W + c] * shim;
        if (u + v < 0.004) continue;
        fb.br[i] += (1 - fb.br[i]) * u; fb.bg[i] += (1 - fb.bg[i]) * u * 0.52; fb.bb[i] += (1 - fb.bb[i]) * u * 0.90; fb.lr[i] += (1 - fb.lr[i]) * v; fb.lg[i] += (1 - fb.lg[i]) * v * 0.52; fb.lb[i] += (1 - fb.lb[i]) * v * 0.90;
      }
      for (const e of f.edge) {
        const u = clamp((line - e.t0) / e.len, 0, 1); if (u <= 0 || fade <= 0) continue;
        const a = f.star[e.a], b = f.star[e.b], tip = u < 1 ? 1 : 0, x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u);
        thread(fb, S, a.x, a.y, x, y, (0.36 + 0.08 * Noise.noise2(t * 0.8, e.t0) + 0.22 * f.beat) * fade, 0.93, 0.80, 1, 0.22);
        if (tip) { const c = Math.floor(x), r = Math.floor(y / A); if (fb.inside(c, r)) fb.ink(r * cols + c, SPARK, 1, 1, 1, 1, 1.6); }
      }
      for (const p of f.star) {
        const k = p.in; if (k < 0.01) continue;
        const bow = Math.sin(k * Math.PI) * p.bend, X = lerp(p.hx, p.x, k) - (p.y - p.hy) * bow, Y = lerp(p.hy, p.y, k) + (p.x - p.hx) * bow, c = Math.floor(X), r = Math.floor(Y / A); if (!fb.inside(c, r)) continue;
        const i = r * cols + c, tw = 0.86 + 0.18 * Noise.noise2(t * 1.3, p.p) + 0.2 * f.beat, b = smooth(0, 0.2, k) * tw, far = (p.big ? 4.6 : 2.2 + 1.8 * p.size) * S.size + 0.5;
        for (let y = Math.max(0, Math.floor(r - far / A)); y <= Math.min(rows - 1, r + far / A); y++) for (let x = Math.max(0, Math.floor(c - far)); x <= Math.min(cols - 1, c + far); x++) { const d = Math.hypot(x - c, (y - r) * A) / far; if (d < 1) fb.light(y * cols + x, 1, 0.80, 0.94, (1 - d) * (1 - d) * 0.36 * b); }
        fb.ink(i, SPARK, 1, 0.97, 0.98, Math.min(1, b), 1.5 * b);
        if (p.big || (S.size > 0.8 && p.size > 0.55)) { if (c > 0) fb.ink(i - 1, FLAT, 1, 0.86, 0.95, 0.45 * b, 0.4 * b); if (c < cols - 1) fb.ink(i + 1, FLAT, 1, 0.86, 0.95, 0.45 * b, 0.4 * b); }
      }
    }
  }

  /* ---------- The moon ----------
     It starts as the real moon of tonight. A click takes it to the next of its
     eight phases; the shadow glides over it. phase: 0 new, 0.5 full. */

  // How far the moon is ahead of the sun, after the main terms of Meeus: right to about an hour
  function moonTonight(ms) {
    const T = (ms / 864e5 + 2440587.5 - 2451545) / 36525, sin = d => Math.sin(d * Math.PI / 180);
    const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, m = 134.9633964 + 477198.8675055 * T;
    return wrap((D + 6.289 * sin(m) - 2.100 * sin(M) + 1.274 * sin(2 * D - m) + 0.658 * sin(2 * D) + 0.214 * sin(2 * m) + 0.110 * sin(D)) / 360);
  }

  // The dark seas where they really are: x to the right, y up, half widths, depth
  const SEAS = [[-0.30, 0.50, 0.30, 0.26, 1], [0.27, 0.42, 0.18, 0.17, 1], [0.42, 0.12, 0.25, 0.18, 1], [0.76, 0.28, 0.10, 0.14, 1], [0.68, -0.10, 0.12, 0.20, 0.8], [0.50, -0.27, 0.11, 0.11, 0.7], [-0.68, 0.20, 0.22, 0.46, 0.8], [-0.58, -0.40, 0.13, 0.13, 0.95], [-0.20, -0.36, 0.24, 0.17, 0.75], [-0.38, -0.14, 0.18, 0.12, 0.7], [0.04, 0.20, 0.11, 0.10, 0.6], [-0.05, 0.83, 0.42, 0.05, 0.5]];
  const CRATERS = [[-0.12, -0.70, 0.055, 1], [-0.33, 0.16, 0.06, 0.8], [-0.61, 0.13, 0.04, 0.6], [-0.70, 0.40, 0.04, 0.9], [0.62, 0.55, 0.035, 0.5], [0.32, -0.62, 0.05, 0.35], [0.12, -0.44, 0.05, 0.3]];
  function moonGround(x, y) {
    const wx = x + 0.055 * Noise.noise2(x * 5 + 3, y * 5), wy = y + 0.055 * Noise.noise2(x * 5, y * 5 + 17); let sea = 0, v = 0.93 + 0.05 * Noise.noise2(x * 7 + 40, y * 7) + 0.045 * Noise.noise2(x * 17, y * 17 + 5);
    for (const [a, b, p, q, k] of SEAS) { const d = Math.hypot((wx - a) / p, (wy - b) / q); sea = Math.max(sea, k * smooth(1.25, 0.72, d)); }
    v -= sea * (0.36 + 0.06 * Noise.noise2(x * 9, y * 9 + 60));
    for (const [a, b, r, k] of CRATERS) { const d = Math.hypot(x - a, y - b) / r; v += k * (0.30 * Math.exp(-Math.pow(d - 1, 2) * 3) - 0.10 * Math.exp(-d * d * 3) + 0.13 * Math.exp(-d * 0.32)); }
    // The long bright rays of Tycho
    const dx = x + 0.12, dy = y + 0.70, d = Math.hypot(dx, dy), ray = Math.pow(clamp(0.5 + 0.9 * Noise.noise2(Math.atan2(dy, dx) * 3.4, 4), 0, 1), 3);
    return clamp(v + 0.20 * ray * Math.exp(-d * 1.5) * smooth(0.05, 0.16, d), 0.3, 1.12);
  }

  // Everything about its face that never changes is worked out once
  function makeMoon(S, x, y, r) {
    const M = S.moon = Object.assign(S.moon || { lit: 0, hot: 0, carve: 0, heal: 0, beat: 0, done: false, dust: [], phase: null }, { x, y, r }), half = S.aspect / 2;
    if (M.phase === null) { const o = parseFloat(S.options.moon); M.phase = M.goal = M.shown = o >= 0 ? wrap(o) : moonTonight(Date.now()); }
    const c0 = M.c0 = Math.floor(x - r - 1), w = M.w = Math.ceil(x + r + 1) - c0, j0 = M.j0 = Math.floor((y - r - 1) / half), h = M.h = Math.ceil((y + r + 1) / half) - j0, n = w * h;
    M.cov = new Float32Array(n); M.ground = new Float32Array(n); M.nx = new Float32Array(n); M.ny = new Float32Array(n); M.nz = new Float32Array(n); M.way = new Float32Array(n); M.deep = new Float32Array(n);
    // The heart: a closed line, and for every point of the face how far it is from it and when the line gets there
    const pts = []; for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, k = 0.60 * r / 16; pts.push([16 * Math.pow(Math.sin(a), 3) * k, (-13 * Math.cos(a) + 5 * Math.cos(2 * a) + 2 * Math.cos(3 * a) + Math.cos(4 * a)) * k * 0.98 - 0.02 * r]); }
    M.line = pts;
    for (let j = 0, i = 0; j < h; j++) for (let c = 0; c < w; c++, i++) {
      const dx = c0 + c + 0.5 - x, dy = (j0 + j + 0.5) * half - y, d = Math.hypot(dx, dy), u = dx / r, v = dy / r, z = Math.sqrt(Math.max(0, 1 - u * u - v * v));
      M.cov[i] = clamp(r - d + 0.5, 0, 1); M.nx[i] = u; M.ny[i] = v; M.nz[i] = z;
      if (M.cov[i] > 0) { let g = 0; for (let q = 0; q < 4; q++) g += moonGround(u + ((q & 1) - 0.5) * 0.5 / r, -v - ((q >> 1) - 0.5) * 0.5 / r); M.ground[i] = g / 4; }
      let best = 1e9, at = 0, inside = false;
      for (let q = 0, p = 119; q < 120; p = q++) { const a = pts[q], b = pts[p], e = Math.hypot(dx - a[0], dy - a[1]); if (e < best) { best = e; at = q; } if ((a[1] > dy) !== (b[1] > dy) && dx < (b[0] - a[0]) * (dy - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; }
      M.way[i] = at / 120; M.deep[i] = inside ? best : -best;
    }
  }

  const moonShows = S => S.moon ? smooth(0.26, 0.62, S.now.stars) : 0;
  const isFull = M => Math.round(M.goal * 8) % 8 === 4;
  function onMoon(S, x, y) {
    const M = S.moon; if (S.show || moonShows(S) < 0.3) return false;
    return Math.hypot(x - M.x, y * S.aspect - M.y) < M.r + 1.5;
  }
  function touchMoon(S) {
    const M = S.moon;
    if (isFull(M) && !M.done && S.couple) { play(S, moonHeart(S)); return; }
    const was = Math.round(M.goal * 8); M.goal = (was + 1) / 8; M.done = false; M.beat = 1;
    S.sound('star', { x: M.x / S.cols, step: 1 + (was + 1) % 8 });
  }

  function moveMoon(S) {
    const M = S.moon, dt = S.dt, P = S.pointer; if (!M) return;
    // The shadow starts slowly, sweeps and settles; several clicks in a row simply carry it on
    M.speed = M.speed || 0; const d = M.goal - M.phase; M.speed += (d * 9 - M.speed * 5.4) * dt; M.phase += M.speed * dt;
    if (Math.abs(d) < 1e-4 && Math.abs(M.speed) < 1e-4) { const w = Math.floor(M.goal); M.goal -= w; M.phase = M.goal; M.speed = 0; }
    M.beat = Math.max(0, M.beat - dt / 1.4);
    M.hot += ((P.active && onMoon(S, P.x, P.y) ? 1 : 0) - M.hot) * damp(5, dt);
    M.glow = (M.glow || 0) + ((M.warm ? 0.7 + 0.3 * Math.sin(S.t * 4.3) : 0) - (M.glow || 0)) * damp(3, dt);
    for (let i = M.dust.length - 1; i >= 0; i--) { const p = M.dust[i]; p.k -= dt / p.life; p.vy += 3.2 * dt; p.vx *= 1 - 0.7 * dt; p.x += (p.vx + S.wind.x * 0.6) * dt; p.y += p.vy * dt; if (p.k <= 0) M.dust.splice(i, 1); }
  }
  function moonDust(S, x, y, n) {
    const M = S.moon, R = S.rand;
    for (let i = 0; i < n; i++) M.dust.push({ x: x + (R() - 0.5), y: y + (R() - 0.5), vx: (R() - 0.5) * 5, vy: -1.5 + R() * 3, k: 1, life: 1.1 + R() * 1.7, p: R() });
  }

  const PITS = G('·°.:·o∙°'), GRIT = G('·∙.\'');
  function moon(fb, t, S) {
    const M = S.moon, { cols, rows } = fb, show = moonShows(S), half = S.aspect / 2, A = S.aspect, r = M.r, ph = wrap(M.phase) * TAU, lx = Math.sin(ph), lz = -Math.cos(ph), part = (1 - Math.cos(ph)) / 2, sky = S.now.day ? 1 - S.now.dark : 0;
    // Its light in the air
    const glow = show * (0.05 + 0.20 * part + 0.10 * M.hot + 0.10 * M.beat * M.beat + 0.12 * M.glow) * (1 - 0.45 * S.hush), far = r * 3.3;
    for (let q = Math.max(0, Math.floor((M.y - far) / A)); q <= Math.min(rows - 1, (M.y + far) / A); q++) for (let c = Math.max(0, Math.floor(M.x - far)); c <= Math.min(cols - 1, M.x + far); c++) {
      const d = (Math.hypot(c + 0.5 - M.x, (q + 0.5) * A - M.y) - r) / (far - r); if (d > 1 || d < -0.3) continue;
      const e = Math.pow(1 - Math.max(0, d), 3) * glow; if (e > 0.003) fb.light(q * cols + c, 0.90, 0.80, 1, e);
    }
    const cut = M.carve, heal = M.heal, hollow = smooth(0.96, 1.25, cut), wide = Math.max(0.75, r * 0.062);
    for (let j = 0, i = 0; j < M.h; j++) for (let c = 0; c < M.w; c++, i++) {
      const cov = M.cov[i] * show, hy = M.j0 + j, C = M.c0 + c; if (cov <= 0 || hy < 0 || C < 0 || C >= cols || hy >> 1 >= rows) continue;
      const g = M.ground[i], rough = (g - 0.8) * 0.5, sun = M.nx[i] * lx + M.nz[i] * lz, lit = smooth(-0.05, 0.30, sun + rough * (1 - Math.abs(lz)) * 0.9) * (0.80 + 0.20 * Math.sqrt(Math.max(0, sun))) * (0.90 + 0.10 * M.nz[i]);
      // Ivory in the light, the seas a little violet; in the shadow only what the earth sends up there
      let R = lit * g * 1.0, Gg = lit * (g * 0.985 - 0.035), B = lit * (0.12 + g * 0.80);
      const ash = (1 - lit) * (0.50 + 0.5 * g) * (0.75 + 0.45 * (1 - M.nz[i]) + 0.35 * M.hot); R += ash * 0.135; Gg += ash * 0.125; B += ash * 0.26;
      // Even a new moon has a thin bright edge, or nobody would find it
      const rim = Math.pow(1 - M.nz[i], 2.5) * Math.pow(1 - part, 3) * (1 - lit) * (0.30 + 0.25 * M.hot); R += rim * 0.85; Gg += rim * 0.80; B += rim;
      let ember = 0;
      if (cut > 0) {
        const d = M.deep[i], keep = 1 - smooth(0, 0.35, heal * 1.35 - (0.5 + 0.5 * Noise.noise2(C * 0.34, hy * 0.34)) * 0.55 - 0.45 * (1 - clamp(d / (r * 0.4), 0, 1)));
        const age = cut - M.way[i], done = smooth(0, 0.02, age), line = Math.exp(-d * d / (wide * wide)) * done * keep, inner = clamp(d / wide, 0, 1) * hollow * keep;
        // Cut into the stone: a floor that lies deeper, a wall in the shade above and a lit one below
        const wall = Math.exp(-Math.pow(d - wide * 1.2, 2) / (wide * wide * 1.6)) * hollow * keep, side = clamp(-(M.nx[i] * 0.5 + M.ny[i]) * 2.2, -1, 1);
        const floor = 1 - 0.34 * inner - 0.34 * wall * Math.max(0, side) + 0.26 * wall * Math.max(0, -side); R *= floor * (1 + 0.10 * inner); Gg *= floor * (1 - 0.20 * inner); B *= floor * (1 - 0.06 * inner);
        const hot = Math.exp(-Math.max(0, age) * 9); ember = line * (0.62 + 0.38 * hot + 0.3 * M.glow) + inner * 0.20 * M.glow;
        R += (1 - R) * Math.min(1, ember); Gg += (lerp(0.42, 0.92, hot * 0.8) - Gg) * Math.min(1, ember); B += (lerp(0.58, 0.86, hot * 0.8) - B) * Math.min(1, ember);
      }
      const a = cov * lerp(1, lit, sky * 0.92), i2 = (hy >> 1) * cols + C, low = hy & 1, X = low ? fb.lr : fb.br, Y = low ? fb.lg : fb.bg, Z = low ? fb.lb : fb.bb;
      X[i2] += (R - X[i2]) * a; Y[i2] += (Gg - Y[i2]) * a; Z[i2] += (B - Z[i2]) * a;
      if (!low) { if (cov > 0.5 && a > 0.3) { fb.gl[i2] = 0; fb.ia[i2] = 0; fb.glow[i2] = 0; } continue; }
      if (cov < 0.9) continue;
      // Grain of the stone, and embers on the cut
      const h = Noise.hash2(C, hy);
      if (ember > 0.32) fb.ink(i2, HEAD[(h * 53 | 0) & 7], 1, 0.80, 0.84, Math.min(0.75, ember * 0.8), ember * (0.55 + 0.5 * M.glow));
      else if (h < 0.62) { const u = lit > 0.25 ? 0.80 : 1.5; fb.ink(i2, PITS[(h * 97 | 0) & 7], R * u, Gg * u, B * u, 0.42 * a, 0.10 * lit); }
    }
    for (const p of M.dust) { const c = Math.floor(p.x), q = Math.floor(p.y / A), a = Math.min(1, p.k * 1.6) * show; if (fb.inside(c, q)) fb.ink(q * cols + c, GRIT[(p.p * 4) | 0], 1, 0.66 + 0.2 * p.k, 0.66 + 0.1 * p.k, a, a * 0.9); }
  }

  /* ---------- What the two of them do ----------
     Written as one goes along: every number after "yield" is a pause in seconds.
     While it runs, clicks on the two and on the moon do nothing. */
  function play(S, beats) { S.show = { beats, wait: 0 }; S.mind = 30; }
  function direct(S) {
    const w = S.show; if (!w) return;
    for (w.wait -= S.dt; w.wait <= 0;) { const b = w.beats.next(); if (b.done) { S.show = null; S.mind = 16 + S.rand() * 24; return; } w.wait += Math.max(0.001, b.value); }
  }

  function* stargaze(S) {
    const C = S.couple, R = S.rand, some = (a, b) => a + R() * (b - a), names = deal(S);
    if (S.words) S.words.t = Math.max(S.words.t, GATHER + HOLD);
    C.look('each'); yield some(0.5, 0.9);
    while (S.words) yield 0.15;
    let who = R() < 0.5 ? 'he' : 'she', last = null;
    for (let i = 0; i < names.length; i++) {
      const f = raise(S, names[i]), end = i === names.length - 1;
      if (!i) { yield some(0.8, 1.3); C.look('up'); yield some(0.5, 0.9); } else yield some(0.7, 1.4);
      yield Math.max(0.1, f.time * some(0.42, 0.56) - 1.4);
      C.pose('pointing', { sit: true, at: f.at, who, look: 'at', seconds: some(1.0, 1.5) });
      while (f.t < f.time) yield 0.1;
      yield some(0.7, 1.5);
      if (!i || R() < 0.45) { C.look('each'); yield some(0.5, 0.8); C.laugh(some(1.5, 2.3)); yield some(1.8, 2.5); if (R() < 0.6) { C.look('at'); yield some(0.8, 1.3); } }
      else { C.look('each'); yield some(0.8, 1.3); C.look('at'); yield some(0.6, 1.2); }
      if (!end) {
        // A little closer, still looking, until it comes apart
        yield C.pose(R() < 0.5 ? 'leaning-together' : 'arm-around', { sit: true, look: 'at', at: f.at, seconds: some(1.4, 1.9) }) * 0.7;
        f.leave = 0.01; yield some(1.0, 1.8);
        who = who === 'he' ? 'she' : 'he'; C.look('up');
      }
      last = f;
    }
    yield C.pose('arm-around', { sit: true, look: 'at', at: last.at, seconds: some(1.5, 2) }) + some(0.4, 1);
    last.warm = true; C.look('each'); yield some(0.9, 1.4);
    yield* tender(S, some);
    last.warm = false;
    yield C.pose('leaning-together', { sit: true, look: 'at', at: last.at, seconds: some(1.8, 2.3) }) * 0.8;
    yield some(0.3, 1); last.leave = 0.01;
    while (S.figures.length) yield 0.2;
    C.look('up');
  }

  // Closer, a kiss, and a moment in which nothing happens
  function* tender(S, some) {
    const C = S.couple;
    yield C.pose('kiss', { sit: true, seconds: some(1.7, 2.3) }) * 0.85;
    S.sound('kiss', { x: clamp(C.at.x / S.cols, 0, 1) });
    yield some(2.1, 3.2);
  }

  function* moonHeart(S) {
    const C = S.couple, M = S.moon, R = S.rand, some = (a, b) => a + R() * (b - a), at = { x: M.x, y: M.y / S.aspect }, x = M.x / S.cols;
    if (S.words) S.words.t = Math.max(S.words.t, GATHER + HOLD);
    M.goal = Math.floor(M.goal) + 0.5; M.done = true; M.carve = M.heal = 0; M.beat = 1;
    yield some(0.4, 0.7); C.look(at); yield some(0.7, 1.1);
    C.pose('pointing', { sit: true, at, look: 'at', seconds: some(1.0, 1.4) }); yield some(1.5, 2.1);
    // The line runs once around, slower where it turns
    const time = some(6.2, 7.4); let chime = 0, held = false;
    while (M.carve < 1) {
      const dt = 1 / 30, u = M.carve; M.carve = Math.min(1, u + dt / time * (0.72 + 0.56 * Math.pow(Math.sin(u * Math.PI * 2), 2)) * (1 + 0.25 * Noise.noise2(S.t * 1.3, 5)));
      const p = M.line[Math.min(119, M.carve * 120 | 0)]; if (R() < 0.62) moonDust(S, M.x + p[0], M.y + p[1], 1);
      if (Math.floor(M.carve * 6) > chime) { chime++; S.sound('star', { x, step: chime }); }
      if (!held && M.carve > 0.55) { held = true; C.pose('arm-around', { sit: true, look: 'at', at, seconds: some(1.5, 2) }); }
      yield dt;
    }
    for (const p of M.line) if (R() < 0.3) moonDust(S, M.x + p[0], M.y + p[1], 1);
    M.warm = true;
    while (M.carve < 1.3) { M.carve += 0.3 / 1.5 / 30; yield 1 / 30; }
    yield some(0.9, 1.6); C.look('each'); yield some(1.0, 1.5);
    yield* tender(S, some);
    yield C.pose('leaning-together', { sit: true, look: 'at', at, seconds: some(1.8, 2.3) }) + some(1, 2);
    M.warm = false;
    while (M.heal < 1) { M.heal += 1 / 30 / 4.5; if (R() < 0.18) { const p = M.line[R() * 120 | 0]; moonDust(S, M.x + p[0], M.y + p[1], 1); } yield 1 / 30; }
    M.carve = M.heal = 0; C.look('up');
  }

  /* ---------- The hill, and the two of them ----------
     Only sky, except for one low dark line of grass along the bottom, and on it
     two small people who came to watch. On a phone it rises behind the letter
     and is lost in mist further down. */

  function makeHill(S) {
    const g = S.layout.stage, wide = S.wide, k = S.size, x = lerp(g.x0, g.x1, wide ? 0.46 : 0.30), h = S.hill = { x, top: new Float32Array(S.cols), blade: [] };
    for (let c = 0; c < S.cols; c++) {
      const d = (c + 0.5 - x) / k, rise = wide ? 9.5 * Math.exp(-d * d / 2600) + 3.5 * Math.exp(-Math.pow(d - 118, 2) / 1800) + 2.6 * Math.exp(-Math.pow(d + 112, 2) / 2400) : 8 * Math.exp(-d * d / 1500) + 3 * Math.exp(-Math.pow(d - 118, 2) / 1500);
      h.top[c] = (wide ? S.H : S.hz) - ((wide ? 5.2 : 3.4) + rise + 0.9 * Noise.noise2(c * 0.035, 7) + 0.35 * Noise.noise2(c * 0.16, 9)) * k;
    }
    h.top.forEach((y, c) => h.blade.push({ t: 0.8 + 2.4 * Math.pow(Noise.hash2(c, 11), 2.2) + 0.9 * Math.max(0, Noise.noise2(c * 0.09, 40)), p: Noise.hash2(c, 23) * 6.3 }));
    const at = clamp(Math.round(x), 0, S.cols - 1), y = (h.top[at] + 0.8) / S.aspect;
    if (S.couple) { S.couple.at.x = x; S.couple.at.y = y; return; }
    S.couple = WOL.placeCouple(S, { x, y, scale: wide ? 22 * k : clamp(S.W * 0.23, 15, 24), pose: 'sitting', facing: 'away', outfit: 'summer' });
    S.lightAge = 9; S.mind = 14 + S.rand() * 20;
  }

  function lightCouple(S) {
    const N = S.now, side = N.dark > 0.9 || N.x > S.couple.at.x ? 1 : -1, day = 1 - N.dark, noon = smooth(S.hz * 0.8, S.arc.top, N.y);
    // By night the lights in the sky draw their outline, by day the sun does
    const rim = Color.mix([1, 0.62, 0.88], N.halo, smooth(1, 0.7, N.dark));
    S.couple.light({ body: Color.mix(N.earth, N.grass, 0.35), shade: Color.mix(N.earth, [0, 0, 0], 0.25), rim, rimSide: side, rimPower: 0.95 - 0.35 * noon, show: 0.16 + 0.34 * day * smooth(0, 0.5, noon + 0.1) });
  }

  const onTwo = (S, x, y) => !S.show && S.couple.hit(x, y);

  function people(S) {
    const C = S.couple, dt = S.dt;
    if ((S.lightAge += dt) > 1.5) { S.lightAge = 0; lightCouple(S); }
    // Now and then one of them moves: a small thing, never on the clock
    if (!S.show && (S.mind -= dt) < 0 && !C.busy) {
      S.mind = 18 + S.rand() * 40;
      const r = S.rand();
      if (r < 0.30) C.pose('arm-around', { sit: true, look: 'up' });
      else if (r < 0.55) C.pose('leaning-together', { sit: true, look: 'out' });
      else if (r < 0.80) C.pose('sitting', { look: 'up' });
      else C.look('each');
    }
    C.update(dt);
  }

  // Now and then one of them comes up the hill, to watch the sky as well
  function pets(S) {
    const at = S.couple.at, ground = x => (S.hill.top[clamp(Math.round(x), 0, S.cols - 1)] + 0.8) / S.aspect, spot = d => () => ({ x: at.x + d * at.scale, y: ground(at.x + d * at.scale), scale: at.scale * 1.08 });
    return [
      { kind: 'cat', id: 'hill', layer: 'hill', beside: [0.95], there: true, at: spot(0.86), acts: ['sitting', 'sitting', 'loaf', 'grooming'], faces: ['left', 'right', 'left'] },
      { kind: 'dog', id: 'hill-dog', layer: 'hill', beside: S.wide ? [-0.95, -1.85] : [0.95], pup: true, pair: 0.4, ground, from: { x: S.wide ? 'left' : 'right' }, at: spot(S.wide ? -1.15 : 1.5), gait: 'trotting', first: 'sitting', acts: ['sitting', 'sitting', 'lying', 'standing', 'sniffing'], faces: ['right', 'left', 'right'], stay: [40, 80] }
    ];
  }

  const BLADE = { left: G('\\╲\\'), up: G('|\'|╷'), right: G('/╱/') }, TURF = G('/,\\|\'`,"');
  function hill(fb, t, S) {
    S.couple.draw(fb); S.pets.draw(fb, 'hill');            // first, so that turf and blades close over their seat
    const h = S.hill, { cols, rows } = fb, A = S.aspect, N = S.now, [r1, g1, b1] = N.grass, [r2, g2, b2] = N.earth;
    for (let c = 0; c < cols; c++) {
      const y = h.top[c], r0 = Math.max(0, Math.floor(y / A));
      for (let r = r0; r < rows; r++) {
        const i = r * cols + c, u = (r + 0.25) * A - y, v = (r + 0.75) * A - y, k = smooth(0, 9 * S.size, u), q = smooth(0, 9 * S.size, v), n = Noise.hash2(c, r);
        const p = 1 + (n - 0.5) * 0.12, a1 = clamp(u / A * 2 + 0.5, 0, 1), a2 = clamp(v / A * 2 + 0.5, 0, 1);
        const mist = S.wide ? 1 : 1 - 0.8 * smooth(9, 34, u) * WOL.letter();                // mist for the words; without them the hill goes on
        fb.halves(i, lerp(r1, r2, k) * p, lerp(g1, g2, k) * p, lerp(b1, b2, k) * p, a1 * mist, lerp(r1, r2, q) * p, lerp(g1, g2, q) * p, lerp(b1, b2, q) * p, a2 * mist);
        if (r > r0 && n > 0.25 + k * 0.45) { const s = 1.25 + 0.5 * n; fb.ink(i, TURF[(n * 97 | 0) & 7], lerp(r1, r2, k * 0.8) * s, lerp(g1, g2, k * 0.8) * s, lerp(b1, b2, k * 0.8) * s, (0.58 - 0.34 * k) * mist, 0); }
      }
      // Blades along the edge bend with the wind, wave after wave
      const b = h.blade[c], w = S.wind.x * 0.9 + 0.55 * Noise.noise2(c * 0.035 - t * 0.55, t * 0.16) + 0.12 * Math.sin(t * 1.7 + b.p), g = w > 0.22 ? BLADE.right : w < -0.22 ? BLADE.left : BLADE.up;
      for (let q = 0; q < 2; q++) {
        const yy = y - q * A - 0.6, r = Math.floor(yy / A), tall = b.t * S.size - q * A;
        if (tall < 0.5 || r < 0) continue;
        const cc = Math.round(c + w * q * 0.8); if (cc < 0 || cc >= cols) continue;
        fb.ink(r * cols + cc, g[(c * 7 + q) % g.length], r1 * 0.82, g1 * 0.82, b1 * 0.82, clamp(tall / A + 0.25, 0, 0.95) * (q ? 0.7 : 1), 0);
      }
    }
  }

  function setupDay(S) {
    const L = S.layout, g = L.stage, line = () => new Float32Array(S.cols);
    S.wide = L.wide; S.size = S.wide ? clamp(S.W / 275, 0.6, 1.2) : clamp(S.W / 160, 0.5, 0.8);
    S.figures = []; S.deck = []; S.show = null; S.dream = 0; S.sunny = { lit: 0, hit: 0 };
    compose(S); S.pets = WOL.cameos(S, pets);
    S.h = S.hour(); S.turn = 0; S.clouds = null;
    const N = { at: -1, sky: new Float32Array(768), cloud: new Float32Array(768), sun: [0, 0, 0], halo: [0, 0, 0], lit: [0, 0, 0], grass: [0, 0, 0], earth: [0, 0, 0], near: new Float32Array(512), wide: new Float32Array(512) };
    S.now = N;
    S.cover = new Float32Array(S.cols * S.rows * 2); S.tone = new Float32Array(S.cols * S.rows * 2);
    S.lineR = line(); S.lineG = line(); S.lineB = line(); S.lineA = line(); S.lineL = line(); S.climb = line();
    S.ray = new Float32Array(RAYS); S.rayRaw = new Float32Array(RAYS); S.beams = new Field(S.cols, S.rows, 4, 2);
    readHour(S, S.h); S.mood.night = S.now.dark;
    S.hush = 0; S.words = null; S.hearts = [];
    S.secret = { wait: S.options.now ? 1.6 : between(S.rand, [150, 360]), last: null, twice: false };
    S.comet = new Crossing({ w: 62 * S.size, margin: 12 * S.size + 2, gap: [1e9, 1e9], first: [1e9, 1e9], speed: [S.cols / 7.5, S.cols / 6], y: S.wide ? [0.08, 0.14] : [0.17, 0.24], climb: 0.07, bob: 0 }, S);
    S.comet.wait = 1e9;                                    // it only comes when the secret calls it; the margin holds its whole halo (12 * size)
    if (N.day) dawn(S);
  }
  /* Who stands where. On a phone everything hangs on the upper edge of the letter,
     which can still move while the page settles. */
  function compose(S) {
    const L = S.layout, g = L.stage, A = S.aspect, k = S.size;
    S.edge = L.card ? L.card.y0 : 0;
    S.hz = S.wide ? S.H * 0.93 : (L.card ? L.card.y0 : S.rows * 0.6) * A;       // the horizon; on a phone it lies on the letter
    makeHill(S);
    // The sun stands on the hill when it rises and sets, two thirds of it in sight
    const x0 = Math.max(lerp(g.x0, g.x1, 0.13), g.x0 + 12.5 * k), x1 = Math.min(lerp(g.x0, g.x1, 0.90), g.x1 - 12.5 * k), top = x => S.hill.top[clamp(Math.round(x), 0, S.cols - 1)];
    S.arc = { x0, x1, top: S.hz * 0.34, low: Math.min(S.hz * 0.97, Math.min(top(x0), top(x1)) - 4 * k) };
    const c = Math.round(S.wide ? lerp(g.x0, g.x1, 0.27) : S.cols * 0.30), r = Math.round(S.wide ? S.rows * 0.17 : lerp(g.y0, g.y1, 0.26));
    S.wish = { c, r, x: c + 0.5, y: (r + 0.5) * A, lit: 0 };
    const m = S.wide ? 14.5 * k : clamp(S.W * 0.115, 7, 13);
    makeMoon(S, S.wide ? g.x1 - m - 3 : g.x1 - m - 3, S.wide ? m + 7 * k : g.y0 * A + m + 5, m);
    if (S.now) S.now.at = -1;
  }

  // Everything the day needs is only made when a day begins
  function dawn(S) {
    S.day = new FrameBuffer(S.cols, S.rows, S.atlas).clear(true); S.tile = paintedTile; S.tiling = S.tile ? null : makeTile(S); S.veiled = S.tile ? 1 : 0;
    S.clouds = makeClouds(S); S.clouds.forEach(c => c.form());
    S.band = -1;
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
      setupDay(S);
    },

    update(S) {
      const P = S.pointer, dt = S.dt, on = P.active ? 1 : 0;
      if (on) {
        if (S.warm < 0.02) { S.mx = P.x; S.my = P.y; }
        const k = damp(4.5, dt); S.mx += (P.x - S.mx) * k; S.my += (P.y - S.my) * k;
      }
      S.warm += (on * (P.idle < 6 ? 1 : 0.55) - S.warm) * damp(on ? 2.2 : 1.1, dt);
      if (S.ring) { S.ring.r += 46 * S.scale * dt; S.ring.k -= dt / 3.4; if (S.ring.k <= 0) S.ring = null; }
      if (S.now.aurora > 0.004) S.curves.update(S.t);
      // If the page slept for hours, the time in between passes in a few seconds
      let gone = S.hour() - S.h; if (gone > 12) gone -= 24; if (gone < -12) gone += 24;
      S.h = (S.h + clamp(gone, -dt * 0.8, dt * 0.8) + 24) % 24;
      if (!S.wide && !S.show && S.layout.card && S.layout.card.y0 !== S.edge) compose(S);
      readHour(S, S.h); S.mood.night = S.now.dark;
      if (S.now.day) {
        if (!S.clouds) dawn(S);
        for (let c = 0; c < S.cols; c++) { const d = (c + 0.5 - S.now.x) / (105 * S.size); S.climb[c] = Math.exp(-d * d); }
        moveClouds(S);
      }
      const over = f => (P.active && f(S, P.x, P.y) ? 1 : 0);
      S.wish.lit += (over(onWish) - S.wish.lit) * damp(5, dt); S.sunny.lit += (over(onSun) - S.sunny.lit) * damp(5, dt); S.sunny.hit = Math.max(0, S.sunny.hit - dt / 2.2);
      moveMoon(S); direct(S); people(S); S.pets.update(dt); secrets(S);
      moveFigures(S);
      S.hush = Math.max(S.words ? S.words.k || 0 : 0, S.dream * 0.75);
    },

    hot: (S, x, y) => S.pets.hot(x, y) || onTwo(S, x, y) || onMoon(S, x, y) || onSun(S, x, y) || onWish(S, x, y),

    click(S, x, y) {
      if (S.pets.click(x, y)) return;
      if (S.show && S.couple.hit(x, y)) return;
      if (onTwo(S, x, y)) { play(S, stargaze(S)); return; }
      if (onMoon(S, x, y)) { touchMoon(S); return; }
      if (onSun(S, x, y)) { S.sunny.hit = 1; S.note(x, y, DAY_NOTES); return; }
      if (onWish(S, x, y)) { S.note(x, y); return; }
      S.ring = { x, y: y * S.aspect, r: 2, k: 1 };
    },

    layers: [
      { name: 'veil', draw: veil },
      { name: 'warmth', draw: warmth, when: S => S.warm > 0.01 || S.ring },
      { name: 'stars', draw: stars },
      { name: 'moon', draw: moon, when: S => moonShows(S) > 0.01 },
      { name: 'ribbons', draw: ribbons, when: S => S.now.aurora > 0.02 },
      { name: 'wish', draw: wishStar, when: S => S.now.stars > 0.16 },
      { name: 'writing', draw: writing, when: S => S.words && S.words.night },
      { name: 'figures', draw: figures, when: S => S.figures.length },
      { name: 'sunny', draw: sunny, when: S => S.now.disc > 0.02 && (S.sunny.lit > 0.01 || S.sunny.hit > 0) },
      { name: 'comet', draw: comet, when: S => S.comet.on || S.hearts.length },
      { name: 'hill', draw: hill, when: S => S.hill }
    ]
  });
})();
