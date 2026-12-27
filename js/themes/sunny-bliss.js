/* ========================================
   THEME / SUNNY BLISS

   Golden hour over a meadow. The sun hangs low and everything obeys it:
   cumulus with lit rims and mauve bellies, rays that open and close as the
   clouds drift past, hills in haze, grass that glows when it is lit from
   behind. In front of the sun two sunflowers lean towards each other.

   Between them two people have their picnic in the grass. Bees go about their
   work, and over seven minutes the light sinks to the deepest gold and returns.

   Wind crosses the meadow in waves. The cursor parts the grass. A click on a
   dandelion blows its seeds away, a click on the giant sunflower opens a note,
   and a click on the two of them gets them on their feet to fly their kite.
   ======================================== */

(function () {
  const { Noise, Color, SubBuffer, FrameBuffer, Particles, Crossing, smooth, clamp, lerp, damp, glyph } = WOL;
  const TAU = Math.PI * 2;
  const G = s => Array.from(s).map(glyph);

  const SKY = Color.ramp([[0, '#4d6aa6'], [0.22, '#7f7db2'], [0.42, '#bd819f'], [0.62, '#e8927e'], [0.82, '#f9b066'], [1, '#ffcf7e']]);
  const CLOUD = Color.ramp([[0, '#7d6794'], [0.24, '#a2789c'], [0.46, '#d8909a'], [0.66, '#f8ab84'], [0.84, '#ffd08c'], [1, '#fff0c8']]);

  // The same sky and clouds an hour later, when the sun rests on the hills
  const SKY_GOLD = Color.ramp([[0, '#3d4a90'], [0.22, '#6f5aa4'], [0.42, '#ba6090'], [0.62, '#ec7762'], [0.82, '#fc9640'], [1, '#ffb64c']]);
  const CLOUD_GOLD = Color.ramp([[0, '#5a4484'], [0.24, '#93548c'], [0.46, '#dc6876'], [0.66, '#ff8c56'], [0.84, '#ffba5e'], [1, '#ffe6a8']]);

  /* ---------- Golden hour ----------

     In seven minutes the sun sinks to the hills and climbs back, and everything
     follows: S.gold runs 0 .. 1 .. 0, smooth at both ends, so there is no seam.
     It drifts sideways too, one way going down and the other way coming up, which
     is what turns the shadows. It never gets dark here.

     Nothing is baked again. Clouds and meadow are kept in two versions and a slow
     brush walks over the picture, a few rows per frame, mixing them for the light
     of the moment. Everything else is a tint. ?phase=0..1 holds one moment of the
     round: 0 as it begins, 0.5 the deepest gold. */
  const ROUND = 420;

  function daylight(S, all) {
    const fixed = parseFloat(S.options && S.options.phase), p = fixed >= 0 ? Math.min(1, fixed) : (S.t / ROUND) % 1;
    const c = 0.5 - 0.5 * Math.cos(p * TAU), g = S.gold = lerp(c, smooth(0, 1, c), 0.5), o = S.noon, sun = S.sun;
    sun.x = o.x + Math.sin(p * TAU) * 8.5 * S.k; sun.y = o.y + (S.hzY - o.y - sun.r * 1.42) * g;
    S.tone = o.tone + 0.13 * g; S.mood.night = 0.35 * smooth(0.45, 1, g);
    const T = S.tint; T[0] = 1 + 0.03 * g; T[1] = 1 - 0.17 * g; T[2] = 1 - 0.16 * g;
    if (all || Math.abs(g - S.skyAt) > 0.002) { S.skyAt = g; for (let i = 0; i < S.skyLut.length; i++) S.skyLut[i] = lerp(SKY.lut[i], SKY_GOLD.lut[i], g); }
    brushClouds(S, all ? S.clouds.h : 2); brushMeadow(S, all ? S.mead.rows : 1);
    if (S.pic && ((S.relight -= S.dt) <= 0 || all)) {
      S.relight = 0.7;
      S.couple.light({ body: [lerp(0.35, 0.30, g), lerp(0.17, 0.11, g), lerp(0.20, 0.17, g)], shade: [lerp(0.18, 0.14, g), lerp(0.09, 0.06, g), lerp(0.13, 0.12, g)], rim: [lerp(1.1, 1.5, g), lerp(0.96, 1.10, g), lerp(0.66, 0.52, g)], rimPower: 1.4, glow: 0.05 * g, rimSide: sun.x < S.couple.at.x ? -1 : 1 });
    }
  }

  function brushClouds(S, n) {
    const T = S.clouds, g = S.gold;
    for (; n > 0; n--) {
      const y = T.brush = (T.brush + 1) % T.h;
      for (let i = y * T.w, e = i + T.w; i < e; i++) if (T.a[i] > 0) { T.r[i] = T.r0[i] + (T.r1[i] - T.r0[i]) * g; T.g[i] = T.g0[i] + (T.g1[i] - T.g0[i]) * g; T.b[i] = T.b0[i] + (T.b1[i] - T.b0[i]) * g; }
    }
  }

  /* ---------- Clouds: painted once, puff by puff, lit from the sun ---------- */

  function paintClouds(S) {
    const pad = 34, w = Math.ceil((S.W + pad * 2) * 2), h = S.hz * 3, n = w * h, ky = 3 / S.aspect;
    const T = { pad, w, h, a: new Float32Array(n), brush: 0 };
    for (const c of 'rgb') for (const v of ['', 0, 1]) T[c + v] = new Float32Array(n);        // r is what the sky reads, r0 and r1 its two ends
    const R = S.rand, sun = S.sun, low = S.hzY - sun.r;
    const puff = (cx, cy, rad, base, thick, dense) => {
      let lx = sun.x - cx, ly = sun.y - cy; const l = Math.hypot(lx, ly) || 1; lx /= l; ly /= l;
      let gx = sun.x - cx, gy = low - cy; const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
      const close = Math.exp(-l / 60);
      const x0 = Math.max(0, Math.floor((cx - rad * 1.25 + pad) * 2)), x1 = Math.min(w - 1, Math.ceil((cx + rad * 1.25 + pad) * 2));
      const y0 = Math.max(0, Math.floor((cy - rad * 1.25) * ky)), y1 = Math.min(h - 1, Math.ceil((cy + rad * 1.25) * ky));
      for (let sy = y0; sy <= y1; sy++) for (let sx = x0; sx <= x1; sx++) {
        const X = sx / 2 - pad, Y = (sy + 0.5) / ky, u = (X - cx) / rad, v = (Y - cy) / rad;
        const lump = Noise.fbm2(X * 0.075, Y * 0.10, 3), fine = Noise.noise2(X * 0.26, Y * 0.32);
        const d = Math.sqrt(u * u + v * v) / (1 + 0.24 * lump + 0.08 * fine);
        if (d >= 1) continue;
        const under = smooth(base - 2.5, base + 2.5, Y + lump * 4);        // flat, ragged base
        const cover = smooth(1, 0.66 + 0.16 * fine, d) * (1 - under) * dense;
        if (cover < 0.01) continue;
        const nz = Math.sqrt(1 - d * d), dif = u * lx + v * ly;
        const belly = smooth(base - thick * 0.75, base, Y);
        const lum = clamp(0.44 + 0.44 * dif + 0.18 * nz * -v + 0.18 * lump + 0.10 * fine - 0.34 * belly + close * (0.34 - 0.28 * nz), 0, 1);
        const i = sy * w + sx, k = CLOUD.index(lum), A = T.a[i], sum = cover + A * (1 - cover), m = cover / sum;
        T.r0[i] += (CLOUD.lut[k] - T.r0[i]) * m; T.g0[i] += (CLOUD.lut[k + 1] - T.g0[i]) * m; T.b0[i] += (CLOUD.lut[k + 2] - T.b0[i]) * m; T.a[i] = sum;
        // The low sun reaches under them: now the bellies burn and the tops are cool
        const j = CLOUD_GOLD.index(clamp(0.36 + 0.42 * (u * gx + v * gy) - 0.06 * nz + 0.18 * lump + 0.10 * fine + 0.16 * belly + Math.exp(-gl / 60) * (0.32 - 0.26 * nz), 0, 1));
        T.r1[i] += (CLOUD_GOLD.lut[j] - T.r1[i]) * m; T.g1[i] += (CLOUD_GOLD.lut[j + 1] - T.g1[i]) * m; T.b1[i] += (CLOUD_GOLD.lut[j + 2] - T.b1[i]) * m;
      }
    };
    // A heap: wide low puffs, smaller ones climbing towards the middle
    const heap = (cx, base, wide, tall, dense) => {
      const list = [];
      for (let i = 0, m = Math.round(12 + wide * 0.62); i < m; i++) {
        const f = (R() + R() + R()) / 1.5 - 1, crown = (1 - f * f) * (0.55 + 0.45 * Noise.noise2(cx + f * 3, base)), up = Math.pow(R(), 0.8) * crown;
        list.push([cx + f * wide * 0.5, base - up * tall - 1.5, (0.30 - 0.14 * up) * tall * (0.65 + R() * 0.6), up]);
      }
      list.sort((a, b) => b[3] - a[3]).forEach(p => puff(p[0], p[1], p[2], base, tall, dense));
    };
    const W = S.W, H = S.hzY, k = S.wide ? 1 : 0.62, sx = sun.x;
    heap(sx - 62 * k, H * 0.97, 74 * k, 15 * k, 0.75); heap(sx + 66 * k, H * 0.95, 84 * k, 18 * k, 0.75);   // far bank on the horizon
    heap(sx - 108 * k, H * 0.70, 128 * k, 58 * k, 0.97);
    heap(sx + 84 * k, H * 0.62, 104 * k, 60 * k, 0.97);
    heap(sx - 40 * k, H * 0.27, 60 * k, 16 * k, 0.88);
    heap(sx + 20 * k, H * 0.74, 46 * k, 9 * k, 0.86);
    heap(sx - 176 * k, H * 0.30, 80 * k, 24 * k, 0.85);
    // High thin streaks
    for (let sy = 0; sy < h * 0.6; sy++) for (let q = 0; q < w; q++) {
      const X = q / 2, Y = sy / ky, v = Noise.fbm2(X * 0.012 + Y * 0.02, Y * 0.09 + 5, 4), a = smooth(0.12, 0.62, v) * 0.42 * (1 - Y / (H * 0.6));
      const i = sy * w + q;
      if (a < 0.02 || T.a[i] > 0.9) continue;
      const m = a * (1 - T.a[i]), sum = T.a[i] + m, f = m / sum;
      T.r0[i] += (0.98 - T.r0[i]) * f; T.g0[i] += (0.74 - T.g0[i]) * f; T.b0[i] += (0.70 - T.b0[i]) * f; T.a[i] = sum;
      T.r1[i] += (1 - T.r1[i]) * f; T.g1[i] += (0.56 - T.g1[i]) * f; T.b1[i] += (0.50 - T.b1[i]) * f;
    }
    return T;
  }

  /* How much sunlight leaves the sun in every direction, given the clouds that
     are in the way right now. This is what makes the rays real. */
  const RAYS = 220;
  function castRays(S) {
    const T = S.clouds, out = S.rayRaw, ky = 3 / S.aspect, sun = S.sun;
    for (let i = 0; i < RAYS; i++) {
      const a = i / RAYS * TAU, dx = Math.cos(a), dy = Math.sin(a);
      let block = 0;
      for (let r = sun.r * 1.05; r < 62; r += 3.2) {
        const sx = ((sun.x + dx * r + T.pad - S.drift) * 2) | 0, sy = ((sun.y + dy * r) * ky) | 0;
        if (sx >= 0 && sy >= 0 && sx < T.w && sy < T.h) block += T.a[sy * T.w + sx];
      }
      // Haze in the air is uneven too, so no two shafts are alike
      const haze = 0.60 + 0.34 * Noise.noise3(dx * 2.2, dy * 2.2, S.t * 0.05) + 0.30 * Noise.noise3(dx * 7, dy * 7, S.t * 0.09 + 5);
      out[i] = Math.exp(-block * 0.30) * haze * (0.82 + 0.18 * dy);
    }
    for (let i = 0; i < RAYS; i++) S.ray[i] = (out[i] * 2 + out[(i + 1) % RAYS] + out[(i + RAYS - 1) % RAYS]) / 4;
  }

  /* ---------- Sky: refreshed a band of rows per frame, copied every frame ---------- */

  function sky(fb, t, S) {
    const n = 7, step = Math.ceil(S.hz / n);
    S.turn++;
    if (S.turn & 1 || S.turn < 2) meadow(S.skyFb, t, S);
    // The bands follow the sun closely; after a jump in time all of them are due at once
    const jump = Math.abs(S.sun.x - S.sunAt[0]) + Math.abs(S.sun.y - S.sunAt[1]) > 0.8;
    if (S.band >= 0 && S.turn & 1 && !jump) { fb.copyFrom(S.skyFb); return; }
    if (jump) S.band = -1;
    if (S.band <= 0) { S.sunAt[0] = S.sun.x; S.sunAt[1] = S.sun.y; S.drift = 20 * Math.sin(t * 0.021); castRays(S); }
    if (S.band < 0) paintSky(S.skyFb, t, S, 0, S.hz);
    else paintSky(S.skyFb, t, S, S.band * step, Math.min(S.hz, (S.band + 1) * step));
    S.band = (Math.max(0, S.band) + 1) % n;
    fb.copyFrom(S.skyFb);
  }

  function paintSky(fb, t, S, r0, r1) {
    if (r1 <= r0) return;
    const { cols } = fb, A = S.aspect, sun = S.sun, lut = S.skyLut, gold = S.gold, swell = 1 + S.music.level * 0.10, T = S.clouds, sub = S.skySub, W = S.W;
    const tone = S.tone, near = 27 + 6 * gold, wide = 0.26 + 0.08 * gold, sg = 0.66 - 0.10 * gold, sb = 0.28 - 0.12 * gold, ember = 0.13 * gold;
    for (let r = r0, i = r0 * cols; r < r1; r++) for (let c = 0; c < cols; c++, i++) {
      for (let h = 0; h < 2; h++) {
        const y = (r + 0.25 + h * 0.5) * A, dx = c + 0.5 - sun.x, dy = y - sun.y, d = Math.sqrt(dx * dx + dy * dy);
        const k = SKY.index(y / S.hzY), g1 = Math.exp(-d / near) * 0.78 * swell, g2 = Math.exp(-d / 85) * wide;
        // Away from the sun the evening is already deeper
        const q = 1 - tone * smooth(40, 210, d);
        let R = lut[k] * q, Gr = lut[k + 1] * q * (0.98 + 0.02 * q), B = lut[k + 2] * (0.25 + 0.75 * q);
        R += (1 - R) * (g1 + g2); Gr += (sg - Gr) * (g1 + g2 * 0.5); B += (sb - B) * (g1 + g2 * 0.25);
        const disc = smooth(sun.r + 0.9, sun.r - 0.9, d);
        if (disc > 0) { const e = 1 - d * d / (sun.r * sun.r) * 0.24 - ember; R += (1.0 - R) * disc; Gr += (0.22 + 0.72 * e - Gr) * disc; B += (-0.62 + 1.32 * e - B) * disc; }
        if (h) { fb.lr[i] = R; fb.lg[i] = Gr; fb.lb[i] = B; } else { fb.back(i, R, Gr, B); }
      }
      const dx = c + 0.5 - sun.x, dy = (r + 0.5) * A - sun.y, d = Math.sqrt(dx * dx + dy * dy), h = Noise.hash2(c, r);
      if (d < sun.r) fb.ink(i, SUN[(h * 6) | 0], 1, 0.74, 0.32, 0.36, 1.5 * swell);
      else {
        // Fine grain of light, denser near the sun
        const e = 0.10 + 0.42 * Math.exp(-d / 34) + (h - 0.5) * 0.34;
        fb.ink(i, AIR[Math.min(5, (e * 9) | 0)], Math.min(1, fb.br[i] * 1.14 + 0.03), Math.min(1, fb.bg[i] * 1.14 + 0.03), Math.min(1, fb.bb[i] * 1.12 + 0.03), 0.6, 0);
      }
    }
    // Clouds, slid sideways by a fraction of a sample
    const off = (T.pad - S.drift) * 2, o0 = Math.floor(off), f = off - o0;
    sub.clear();
    for (let sy = r0 * 3; sy < r1 * 3; sy++) for (let sx = 0, i = sy * sub.w, j = sy * T.w + o0, dy = (sy + 0.5) / 3 * A - sun.y, veil = Math.abs(dy) < sun.r + 7; sx < sub.w; sx++, i++, j++) {
      const a = T.a[j] * (1 - f) + T.a[j + 1] * f;
      if (a < 0.02) continue;
      const u = T.a[j] * (1 - f) / a, v = 1 - u, q = 1 - tone * 0.75 * smooth(40, 210, Math.abs(sx / 2 - sun.x));
      sub.r[i] = (T.r[j] * u + T.r[j + 1] * v) * q; sub.g[i] = (T.g[j] * u + T.g[j + 1] * v) * q; sub.b[i] = (T.b[j] * u + T.b[j + 1] * v) * (0.3 + 0.7 * q); sub.a[i] = a;
      if (veil) {
        // Wisps in front of the sun are shone through
        const dx = sx / 2 - sun.x, k = smooth(sun.r + 7, sun.r - 3, Math.sqrt(dx * dx + dy * dy));
        if (k > 0) { sub.r[i] += (1 - sub.r[i]) * k; sub.g[i] += (0.70 - 0.08 * gold - sub.g[i]) * k * 0.9; sub.b[i] += (0.40 - 0.10 * gold - sub.b[i]) * k * 0.9; sub.a[i] = a * (1 - 0.5 * k); }
      }
    }
    sub.x0 = 0; sub.x1 = sub.w - 1; sub.y0 = r0 * 3; sub.y1 = r1 * 3 - 1;
    sub.resolve(fb, 0, 0, { ramp: 'cloud', fill: 0.94, ink: 1.09, grain: 0.26, density: 0.90 });
    // Rays, over sky and clouds alike. Low light reaches farther and is stronger
    const far = 100 + 40 * gold, force = (0.60 + 0.34 * gold) * swell;
    for (let r = r0, i = r0 * cols; r < r1; r++) for (let c = 0; c < cols; c++, i++) {
      const dx = c + 0.5 - sun.x, dy = (r + 0.5) * A - sun.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < sun.r) continue;
      const p = (Math.atan2(dy, dx) / TAU + 1) * RAYS, k = p | 0, u = p - k, v = S.ray[k % RAYS] * (1 - u) + S.ray[(k + 1) % RAYS] * u;
      const e = (v - 0.42) * Math.exp(-d / far) * smooth(sun.r - 2, sun.r + 5, d) * force;
      if (e > 0) { fb.light(i, 1, 0.50 - 0.05 * gold, 0.22 - 0.07 * gold, e); }
      else { const q = 1 + e * 0.8; fb.br[i] *= q; fb.bg[i] *= q; fb.bb[i] *= q; fb.lr[i] *= q; fb.lg[i] *= q; fb.lb[i] *= q; }
    }
    // Hills in haze never move: lay their rows over the fresh sky
    const H = S.land, hr = 1 - 0.06 * gold, hg = 1 - 0.27 * gold, hb = 1 - 0.12 * gold;
    for (let i = Math.max(r0, S.landRow) * cols; i < r1 * cols; i++) if (H.cov[i] > 0 || H.lov[i] > 0) {
      fb.halves(i, H.br[i] * hr, H.bg[i] * hg, H.bb[i] * hb, H.cov[i], H.lr[i] * hr, H.lg[i] * hg, H.lb[i] * hb, H.lov[i]);
      if (H.gl[i]) fb.ink(i, H.gl[i], H.ir[i] * hr, H.ig[i] * hg, H.ib[i] * hb, H.ia[i], 0);
    }
  }
  const SUN = G('*+oO0@'), AIR = G(' ·.:-~');

  /* ---------- Hills ---------- */

  function bakeLand(S) {
    const fb = S.land = new FrameBuffer(S.cols, S.rows, S.atlas), s = new SubBuffer(S.cols, S.rows, S.atlas), hz = S.hzY, sun = S.sun, k = S.wide ? 1 : 0.6;
    const ridge = [
      { y: x => hz - (6 + 7 * Noise.fbm2(x * 0.011 + 1, 4, 3)) * k, c: [0.84, 0.54, 0.42], d: [0.99, 0.72, 0.42] },
      { y: x => hz - (3.5 + 7 * Noise.fbm2(x * 0.016 + 9, 8, 3)) * k, c: [0.58, 0.44, 0.40], d: [0.80, 0.58, 0.40] },
      { y: x => { const g = Noise.noise2(x * 0.02, 30), w = smooth(0.0, 0.5, g); return hz + 1 - 4 * k * Noise.fbm2(x * 0.02 + 20, 2, 2) - w * (3 + 2.2 * Math.abs(Math.sin(x * 0.55 + 2 * Noise.noise2(x * 0.1, 3))) + 1.4 * Noise.noise2(x * 0.7, 9)) * k; }, c: [0.30, 0.31, 0.22], d: [0.52, 0.45, 0.24] }
    ];
    ridge.forEach((q, z) => {
      for (let sx = 0; sx < s.w; sx++) {
        const x = sx / 2, top = q.y(x), near = Math.exp(-Math.pow((x - sun.x) / 62, 2)), dark = 1 - S.tone * 0.8 * smooth(40, 210, Math.abs(x - sun.x));
        for (let sy = Math.max(0, Math.floor(top / S.aspect * 3)); sy < S.hz * 3; sy++) {
          const y = (sy + 0.5) / 3 * S.aspect, d = y - top;
          if (d < 0) continue;
          // Lit crest, then haze gathering towards the foot
          const rim = Math.exp(-d * 1.1) * (0.10 + 0.55 * near), haze = smooth(0, 11, d), g = Noise.noise2(x * 0.4, y * 0.6) * 0.03;
          s.plot(x + 0.1, y, z, (lerp(q.c[0], q.d[0], haze) + rim + near * 0.10 + g) * dark, (lerp(q.c[1], q.d[1], haze) + rim * 0.75 + near * 0.06 + g) * dark, (lerp(q.c[2], q.d[2], haze) + rim * 0.35 + g) * (0.3 + 0.7 * dark), 1);
        }
      }
    });
    s.resolve(fb, 0, 0, { ramp: 'foliage', fill: 0.93, ink: 1.10 });
    S.landRow = Math.max(0, Math.floor((hz - 26 * k) / S.aspect));
  }

  /* ---------- Meadow: a painted field, brushed by waves of wind ---------- */

  function bakeMeadow(S) {
    const rows = S.rows - S.hz, n = rows * S.cols, M = S.mead = { rows, c: new Float32Array(n * 6), base: new Float32Array(n * 6), lit: new Float32Array(n * 2), brush: rows - 1, smear: new Float32Array(S.cols), work: new Float32Array(S.cols), trees: new Float32Array(S.cols), shade: new Float32Array(S.cols), v: new Float32Array(n), dot: new Uint8Array(n), dc: new Float32Array(n * 3) }, sun = S.sun;
    const far = [0.93, 0.70, 0.36], mid = [0.50, 0.52, 0.20], near = [0.22, 0.34, 0.13], petals = [[1, 0.86, 0.30], [1, 0.96, 0.88], [1, 0.52, 0.60], [1, 0.70, 0.30]];
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < S.cols; c++, i++) {
      for (let h = 0; h < 2; h++) {
        const d = (r + 0.25 + h * 0.5) / rows, z = 1 / (0.10 + d), X = (c - sun.x) * z * 0.12;
        const tuft = Noise.fbm2(X * 1.1 + 3, z * 2.4, 3), patch = Noise.fbm2(X * 0.28 + 9, z * 0.8, 2);
        const a = smooth(0, 0.26, d), b = smooth(0.18, 0.95, d);
        const l = (0.82 + 0.42 * tuft + 0.22 * patch) * (1 - S.tone * 0.75 * smooth(30, 190, Math.abs(c - sun.x)));
        M.lit[i * 2 + h] = l;
        for (let k = 0; k < 3; k++) M.base[i * 6 + h * 3 + k] = lerp(lerp(far[k], mid[k], a), near[k], b) * l;
      }
      const d = (r + 0.5) / rows, z = 1 / (0.10 + d), field = Noise.fbm2((c - sun.x) * z * 0.035 + 40, z * 0.9, 2), h = Noise.hash2(c * 3 + 1, r * 7 + 5);
      M.v[i] = Noise.hash2(c, r);
      if (h < (0.05 + 0.26 * smooth(-0.1, 0.5, field)) * (1 - d * 0.55) && d > 0.04) {
        const p = petals[(Noise.hash2(c, r + 99) * 4) | 0], q = 1 - S.tone * 0.8 * smooth(40, 200, Math.abs(c - sun.x));
        M.dot[i] = d < 0.25 ? 1 : d < 0.55 ? 2 : 3; for (let k = 0; k < 3; k++) M.dc[i * 3 + k] = p[k] * q;
      }
    }
  }

  /* One row of the field in the light of the moment: the lane of light below the
     sun, wherever it stands by now, and the shadows, which all run away from the
     point on the horizon under it. */
  function brushMeadow(S, n) {
    const M = S.mead, { cols } = S, { base: B, lit: L, c: C, smear, work, shade } = M, g = S.gold, sx = S.sun.x, hz = S.hzY, up = hz - S.sun.y, A = S.aspect;
    const kr = lerp(0.46, 0.60, g), kg = 0.25, kb = lerp(0.05, 0.02, g), tr = 1 - 0.03 * g, tg = 1 - 0.20 * g, tb = 1 - 0.12 * g, keep = lerp(0.40, 0.80, g), reach = 5 + 34 * g, deep = 0.10 + 0.34 * g;
    for (; n > 0; n--) {
      const r = M.brush = (M.brush + 1) % M.rows;
      if (!r) smear.fill(0);
      for (let h = 0; h < 2; h++) {
        const y = (r + 0.25 + h * 0.5) * A, d = (r + 0.25 + h * 0.5) / M.rows, w = 1 / (16 + 46 * d), lane = 1 - 0.72 * d, back = y / (y + 0.5 * A), fan = 5 / (5 + y), dusk = deep * smooth(reach, reach * 0.15, y);
        // Shadows of the small flowers: the row above, pulled along and fading
        for (let c = 0; c < cols; c++) { const x = sx + (c + 0.5 - sx) * back - 0.5, q = Math.floor(x), f = x - q; work[c] = q >= 0 && q < cols - 1 ? (smear[q] * (1 - f) + smear[q + 1] * f) * keep : 0; }
        smear.set(work); shade.set(work);
        castAll(S, shade, y, up);
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c, k = i * 6 + h * 3, l = L[i * 2 + h], u = (c + 0.5 - sx) * w, path = Math.exp(-u * u) * lane * l;
          // Long bands between the trees on the horizon
          const t = clamp(sx + (c + 0.5 - sx) * fan * 2.2, 0, cols - 1) | 0, s = 1 - (1 - 0.62 * Math.min(1, shade[c])) * (1 - dusk * M.trees[t]);
          C[k] = clamp((B[k] * tr + path * kr) * (1 - s), 0, 1); C[k + 1] = clamp((B[k + 1] * tg + path * kg) * (1 - 0.94 * s), 0, 1); C[k + 2] = clamp((B[k + 2] * tb + path * kb) * (1 - 0.70 * s), 0, 1);
        }
        if (h) for (let c = 0, i = r * cols; c < cols; c++, i++) if (M.dot[i]) smear[c] = Math.max(smear[c], 0.62);
      }
    }
  }

  /* The shadow of everything that stands in the field, for one line of it. A point
     at height v over the foot falls on the line that is a = up / (up - v) times as
     far from the horizon, so the outline of the thing itself gives the width. */
  function castAll(S, shade, y, up) {
    const { cols } = S, sx = S.sun.x, hz = S.hzY;
    for (const q of S.casts) {
      const a = y / (q.y - hz);
      if (a < 1) continue;
      const v = up * (1 - 1 / a), top = q.h + q.r;
      if (v > top) continue;
      const head = Math.abs(v - q.h) / q.r, w = (head < 1 ? Math.max(q.w, q.r * Math.sqrt(1 - head * head)) : q.w) * a, c = sx + (q.x - sx) * a, soft = 0.6 + 0.35 * a;
      const c0 = Math.max(0, Math.floor(c - w - soft)), c1 = Math.min(cols - 1, Math.ceil(c + w + soft)), force = q.force * smooth(15, 1, a);
      for (let i = c0; i <= c1; i++) { const e = force * smooth(w + soft, w - soft, Math.abs(i + 0.5 - c)); if (e > shade[i]) shade[i] = e; }
    }
  }

  // Wind over the meadow: travelling waves whose strength follows the gusts, about -0.2..1.4
  function gust(S, x, y) {
    const w = S.wind.x, a = 0.5 + 0.5 * Math.sin(x * 0.052 - y * 0.03 - S.t * 1.55 + S.bendNoise), b = 0.5 + 0.5 * Math.sin(x * 0.021 + y * 0.05 - S.t * 0.83);
    return a * a * b * (0.55 + Math.abs(w) * 1.3) + w * 0.45 + 0.05;
  }

  const LEAN = [G('|;!l'), G('|/;,'), G('//|,'), G('/╱/,')], BACK = G('\\╲\\.'), FLOWER = G('·∙•*');

  function meadow(fb, t, S) {
    const M = S.mead, { cols } = fb, C = M.c, stir = S.stir, trod = S.trod > 0 ? S.tread : null, fg = 1.05 - 0.20 * S.gold, fc = 1.05 - 0.24 * S.gold, fl = 0.22 + 0.16 * S.gold;
    for (let r = 0, i = 0, o = S.hz * cols; r < M.rows; r++) {
      const d = (r + 0.5) / M.rows, near = 0.45 + 0.55 * d;
      let w0 = 0, w1 = gust(S, r * 0.9, 21);
      for (let c = 0; c < cols; c++, i++, o++) {
        // The wind is smooth, so every fifth column is enough
        if (c % 5 === 0) { w0 = w1; w1 = gust(S, (c + 5) / near + r * 0.9, 21); }
        // Bent grass turns its bright side to the light
        let w = w0 + (w1 - w0) * (c % 5) * 0.2, part = 0;
        if (stir > 0.02 && Math.abs(c - S.mx) < 30) {
          // The cursor presses a small clearing into the field
          const dx = c + 0.5 - S.mx, dy = ((S.hz + r + 0.5) * S.aspect - S.my) * 1.7, e = Math.exp(-(dx * dx + dy * dy) / 130) * stir;
          if (e > 0.03) { part = dx > 0 ? 1 : -1; w = lerp(w, 0.95, Math.min(1, e * 1.4)); if (e < 0.25) part = 0; }
        }
        if (trod && trod[i]) { const e = Math.abs(trod[i]); w = lerp(w, 0.95, Math.min(1, e * 1.3)); if (e > 0.22) part = trod[i] > 0 ? 1 : -1; }
        const k = i * 6, l = 0.80 + 0.42 * w, v = M.v[i];
        fb.back(o, C[k] * l, C[k + 1] * l, C[k + 2] * l);
        fb.lr[o] = C[k + 3] * l; fb.lg[o] = C[k + 4] * l; fb.lb[o] = C[k + 5] * l;
        const q = M.dot[i];
        if (q) { const p = i * 3; fb.ink(o, FLOWER[q - (w > 0.8 && q > 1 ? 1 : 0)], M.dc[p] * 1.05, M.dc[p + 1] * fg, M.dc[p + 2] * fc, 1, fl); continue; }
        const g = part < 0 ? BACK[(v * 4) | 0] : LEAN[clamp((w * 3.2) | 0, 0, 3)][(v * 4) | 0], e = 1.18 + 0.55 * w * (0.4 + v);
        fb.ink(o, g, Math.min(1, C[k] * l * e + 0.03), Math.min(1, C[k + 1] * l * e + 0.03), Math.min(1, C[k + 2] * l * e + 0.01), 0.9, 0);
      }
    }
  }

  /* ---------- Plants ---------- */

  function makePlants(S) {
    const R = S.rand, k = S.k, H = S.wide ? S.H : S.top + 4, card = S.layout.card, out = [];
    const hidden = x => S.wide && card && x > card.x0 + 4 && x < card.x1 - 4;
    const add = (type, x, y0, h, z, o) => out.push(Object.assign({ type, x, y0, h, z, lean: (R() - 0.5) * 0.35, seed: R() * 10, flex: 0.26 + R() * 0.16, tip: 0 }, o));
    const many = (n, fn) => { for (let i = 0; i < n * S.W / 275; i++) fn((i + R()) / (n * S.W / 275) * (S.W + 12) - 6); };
    // Middle distance
    many(200, x => { if (!hidden(x) || R() < 0.3) add('blade', x, H * (0.86 + R() * 0.05), (7 + R() * 9) * k, 1, { w: 0.45, dark: 0.62 }); });
    many(30, x => { if (!hidden(x)) add('daisy', x, H * 0.90, (10 + R() * 11) * k, 1.5, { r: (1.7 + R() * 0.8) * k, c: R() < 0.62 ? 0 : 1, dark: 0.85 }); });
    // Close by
    many(150, x => { if (!hidden(x) || R() < 0.4) add('blade', x, H * (0.97 + R() * 0.05), (12 + R() * 17) * k, 3, { w: 0.75, dark: 0.30 }); });
    many(17, x => { if (!hidden(x)) add('daisy', x, H, (17 + R() * 15) * k, 3.5, { r: (3.0 + R() * 1.1) * k, c: R() < 0.7 ? 0 : 1, dark: 1 }); });
    // Silhouettes at the very front
    many(120, x => { const edge = Math.abs(x / S.W - 0.62) * 1.5, tall = 0.5 + 0.5 * Noise.noise2(x * 0.045, 7); add('blade', x, H * 1.03, (10 + 9 * R() + 20 * tall * (0.35 + edge)) * k, 6, { w: 1.3, dark: 0 }); });
    // The two that matter
    // On a narrow screen the two on the blanket sit further left, clear of the menu. The flowers on that side make room for them
    const sx = S.sun.x, room = S.pic && S.wide ? Math.max(0, sx - 6 * k - S.pic.x) : 0;
    S.pair = [
      { type: 'sun', x: sx - 45 * k - room, y0: H * 1.01, h: 77 * k, z: 5, lean: 0.10, r: 19 * k, face: 0.32, side: 1, seed: 2, flex: 0.07, v: 0, b: 0, tip: 0 },
      { type: 'sun', x: sx + 42 * k, y0: H * 1.01, h: 64 * k, z: 5, lean: -0.13, r: 16 * k, face: -0.36, side: -1, seed: 6, flex: 0.08, v: 0, b: 0, tip: 0 }
    ];
    const small = S.wide ? [[-76, 40, 8], [70, 36, 7.5], [84, 47, 9], [-91, 31, 6.5], [6, 27, 5.5]] : [[-44, 32, 6], [46, 34, 6]];
    // The little one under the sun has moved aside for the two on the blanket
    if (S.pic && S.wide) small[4][0] = 18;
    small.forEach(([dx, h, r], i) => { const x = sx + dx * k - (dx < 0 ? room : 0); if (x < S.W + 4 && !hidden(x)) S.pair.push({ type: 'sun', x, y0: H * 0.97, h: h * k, z: 2.5, lean: (i & 1 ? -0.1 : 0.12), r: r * k, face: dx < 0 ? 0.4 : -0.4, side: dx < 0 ? 1 : -1, seed: i * 3 + 1, flex: 0.10, v: 0, b: 0, tip: 0 }); });
    clearing(S, out, R, add);
    // A few more out in the open, where the low sun lays their shadows on the grass
    for (let i = 0, n = S.wide ? 17 : 6; i < n; i++) {
      const x = (i + 0.15 + 0.7 * R()) / n * S.W, y = S.hzY + (8 + 13 * R()) * (S.wide ? k : 0.6);
      if (!hidden(x) && !(S.pic && Math.abs(x - S.pic.x) < 27 * S.pic.p)) add('daisy', x, y, (0.30 + 0.10 * R()) * (y - S.hzY) + 2.2 * k, 0.5, { r: (0.9 + 0.045 * (y - S.hzY)) * Math.max(0.8, k), c: R() < 0.55 ? 0 : 1, dark: 0.8 });
    }
    makePuffs(S, out);
    out.push(...S.pair);
    return out.sort((a, b) => a.z - b.z);
  }

  /* ---------- The picnic ----------

     Why a picnic, and why here: the balloon belongs to Rose Petals, a bench or a
     swing would be one more upright thing next to two giant stems. Sitting in the
     grass they are low, quiet and wide, exactly what the gap between the two
     sunflowers asks for: the flowers become a frame, the lane of light in the
     meadow leads to the blanket, and the sun stands right behind their heads, so
     the strongest light of the picture draws the outline of the two of them. */

  function placePicnic(S) {
    const st = S.layout.stage, p = S.wide ? S.k : 0.62, wide = 21 * p, hz = S.hzY;
    const x = clamp(S.sun.x + (S.wide ? -6 : 1) * p, st.x0 + wide + 1, st.x1 - wide - 0.5), front = hz + 25 * p;
    // No room for them on this screen: better no picnic than a cut one
    if (st.x1 - st.x0 < wide * 2 + 2 || front / S.aspect > st.y1 - 0.5) return null;
    const c0 = Math.floor(x - 30 * p), r0 = Math.floor((hz + 2 * p) / S.aspect), cols = Math.ceil(60 * p) + 2, rows = Math.ceil((front + 4 * p) / S.aspect) - r0 + 1;
    const P = { x, p, back: hz + 11.4 * p, front, seat: hz + 18 * p, two: x - 2.6 * p, c0, r0, cols, rows, sub: new SubBuffer(cols, rows, S.atlas), fb: new FrameBuffer(cols, rows, S.atlas), keep: new FrameBuffer(cols, rows, S.atlas), seen: -9, own: null };
    // What the two of them throw their shadow with, and where they are at the moment
    P.own = { x: P.two, y: P.seat, h: 9 * p, r: 8 * p, w: 7.5 * p, force: 1 };
    S.foot = { x: P.two, y: P.seat, h: 17 * p, w: 8.6 * p, up: 0 };
    // The cloth, a little askew: back left, back right, front right, front left
    P.inv = unproject([x - 16.5 * p, P.back + 0.7 * p, x + 15 * p, P.back - 0.5 * p, x + 20.5 * p, front - 1.2 * p, x - 21 * p, front + 0.9 * p]);
    return P;
  }

  // From a point on the screen back to the square (u, v) that q shows in perspective
  function unproject(q) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = q, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / d, h = (dx1 * sy - sx * dy1) / d, a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, c = x0, e = y1 - y0 + g * y1, f = y3 - y0 + h * y3, i = y0;
    return [f - i * h, c * h - b, b * i - c * f, i * g - e, a - c * g, c * e - a * i, e * h - f * g, b * g - a * h, a * f - b * e];
  }

  // Grass and flowers near the blanket: lower in front of it, and a fringe that overlaps its edge
  function clearing(S, out, R, add) {
    const P = S.pic;
    if (!P) return;
    const p = P.p;
    for (const q of out) {
      const d = Math.abs(q.x - P.x) / p;
      if (d > 27) continue;
      const over = q.type === 'daisy' ? -(2 + 7 * R()) * p - q.r : lerp(2.4, -1, R()) * p, most = q.y0 - P.front + over;
      if (q.h > most) q.h = Math.max(2.5 * p, lerp(most, q.h, smooth(20, 27, d)));
    }
    // One flower at a time in front of the blanket, no bunches
    const kept = [];
    for (let i = out.length - 1; i >= 0; i--) {
      const q = out[i];
      if (q.type !== 'daisy' || Math.abs(q.x - P.x) > 24 * p) continue;
      if (kept.some(x => Math.abs(x - q.x) < 9 * p)) out.splice(i, 1); else kept.push(q.x);
    }
    // In tufts, so the cloth shows between them
    for (let i = 0, n = S.wide ? 15 : 8; i < n; i++) {
      const f = (i + 0.2 + 0.6 * R()) / n * 2 - 1, side = smooth(0.72, 1, Math.abs(f)), x = P.x + f * 23.5 * p, y = P.front + (1.6 + R() * 1.6 - side * 8 * R()) * p, big = 0.7 + R() * 0.6;
      for (let j = 0, m = 3 + (R() * 4 | 0); j < m; j++) { const s = j / (m - 1) * 2 - 1; add('blade', x + s * 1.1 * p, y, (6.6 - 2.6 * s * s + R() * 2) * big * p, 0.8, { w: 0.7, dark: 0.34 + 0.2 * R(), lean: s * 0.42 + (R() - 0.5) * 0.2 }); }
    }
  }

  const CLOTH = [[1.0, 0.90, 0.78], [0.90, 0.50, 0.47], [0.74, 0.17, 0.23]], WICKER = [0.64, 0.40, 0.17];

  /* Cloth, basket and glasses in one small sprite. It is repainted now and then,
     when the light has moved on far enough to matter. */
  function paintPicnic(S) {
    const P = S.pic, { p, sub } = P, A = S.aspect, sun = S.sun, hz = S.hzY, M = P.inv, X0 = P.c0, Y0 = P.r0 * A, gold = S.gold;
    const put = (x, y, z, r, g, b, a) => sub.plot(x - X0 + 1e-3, y - Y0 + 1e-3, z, r, g, b, a === undefined ? 1 : a);
    sub.clear();
    // Low sun, long shadow: from the seat towards us, away from the foot of the sun
    const run = shadowRun(S, 16 * p, P.seat);
    for (let j = 0; j < sub.h; j++) for (let i = 0; i < sub.w; i++) {
      const x = X0 + (i + 0.5) / 2, y = Y0 + (j + 0.5) / 3 * A;
      const X = x + 0.55 * p * Noise.noise2(x * 0.24, y * 0.3), Y = y + 0.7 * p * Noise.noise2(x * 0.17 + 9, y * 0.22);
      const w = M[6] * X + M[7] * Y + M[8], u = (M[0] * X + M[1] * Y + M[2]) / w, v = (M[3] * X + M[4] * Y + M[5]) / w;
      if (u < 0 || v < 0 || u > 1 || v > 1) continue;
      const c = CLOTH[(Math.floor(u * 11) & 1) + (Math.floor(v * 7) & 1)];
      const fold = 0.13 * Noise.noise2(u * 4.5 + 2, v * 2.6) + 0.07 * Noise.noise2(u * 11, v * 7 + 4);
      let l = 0.80 + fold + 0.24 * Math.pow(1 - v, 2) + 0.30 * smooth(0.055, 0, v) - 0.16 * smooth(0.95, 1, v);
      const s = castShade(S, x, y, P.two, P.seat - 0.5 * p, 8.6 * p, run) * P.own.force;
      l *= 1 - 0.62 * s;
      put(x, y, 0, c[0] * l * (1 - 0.10 * s), c[1] * l * lerp(0.92, 0.76, gold), c[2] * l * (lerp(0.84, 0.66, gold) + 0.18 * s));
    }
    basket(S, put, P.x + 14.2 * p, P.front - 6.6 * p, p);
    for (const [dx, dy] of [[-15.4, -3.4], [-12.6, -2.5]]) glass(put, P.x + dx * p, P.front + dy * p, p, S);
    P.fb.clear(); sub.resolve(P.fb, 0, 0, { ramp: 'standard', fill: 0.94, ink: 1.10, grain: 0.2 });
    P.seen = gold; P.at = sun.x; P.lap = P.own.force;
  }

  /* Shadows on the meadow. The sun stands in front of us, so on the picture every
     shadow runs away from the point on the horizon below it, and it ends where the
     line from the sun over the top of the thing meets the ground. Returns how many
     times farther from the horizon than the foot that is. */
  function shadowRun(S, h, foot) {
    const up = S.hzY - S.sun.y;
    return h >= up * 0.94 ? 16 : Math.min(16, 1 / (1 - h / up));
  }
  // How deep in the shadow (x, y) is, for something 2 * w wide standing at (fx, fy)
  function castShade(S, x, y, fx, fy, w, run) {
    const a = (y - S.hzY) / (fy - S.hzY);
    if (a < 0.9 || a > run) return 0;
    const f = (a - 1) / (run - 1), c = S.sun.x + (fx - S.sun.x) * a, d = Math.abs(x - c) / (w * a * (1 - 0.35 * f));
    return smooth(1.1, 0.72, d) * smooth(1, 0.55, f) * smooth(0.9, 1.0, a);
  }

  function basket(S, put, x, y, p) {
    const w = 5.0 * p, h = 5.8 * p, W = WICKER, step = 0.3, big = Math.max(0.75, p);
    // Its own shadow on the cloth
    for (let i = 0; i < 500; i++) { const a = i * 2.4, d = Math.sqrt(i / 500); put(x + Math.cos(a) * d * w * 1.25, y + 0.5 * p + Math.sin(a) * d * 1.7 * p, 1, 0.22, 0.07, 0.10); }
    // Handle first, the body covers its feet. The sun behind it draws its upper edge
    for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI, X = x + Math.cos(a) * w * 0.88, Y = y - h - Math.sin(a) * 4.8 * p; for (let o = 0; o < 1.3; o += 0.3) { const l = o < 0.35 ? 2.3 : 0.62; put(X * 1 - Math.cos(a) * o, Y + Math.sin(a) * o, 2, W[0] * l, W[1] * l, W[2] * l); } }
    for (let Y = -h; Y <= 0; Y += step) for (let X = -w; X <= w; X += step) {
      const f = -Y / h, half = w * (0.80 + 0.20 * f), u = X / half;
      if (Math.abs(u) > 1) continue;
      const row = Math.floor((Y + h) / (1.24 * big)), weave = ((Math.floor((X + w) / (1.5 * big)) + row) & 1) ? 1.18 : 0.60;
      const l = f > 0.86 ? 1.9 : weave * (0.95 - 0.38 * Math.abs(u) - 0.25 * (1 - f)) + 1.1 * smooth(0.84, 1, Math.abs(u)) * f;
      put(x + X, y + Y + (1 - u * u) * 0.6 * p, 3, W[0] * l, W[1] * l, W[2] * l);
    }
    // A white napkin over the edge, bright where the sun comes through
    for (let Y = 0; Y <= 3.6 * p; Y += step) for (let X = -2.7 * p; X <= 2.7 * p; X += step) {
      if (Y > (3.6 - Math.abs(X / p) * 1.05) * p) continue;
      const l = 1.12 - 0.13 * Y / p + 0.10 * Math.sin(X * 2.2 / p);
      put(x - 0.8 * p + X, y - h - 0.6 * p + Y, 4, l, l * 0.90, l * 0.74);
    }
  }

  // Lemonade in the evening light: a cup of amber on a thin stem
  function glass(put, x, y, p, S) {
    for (let Y = 0; Y <= 4.4 * p; Y += 0.3) {
      const s = Y / (4.4 * p), w = (s < 0.58 ? 0.98 - 0.22 * Math.pow(s / 0.58, 3) : s > 0.93 ? 0.75 : 0.24) * p;
      for (let X = -w; X <= w; X += 0.24) { const lit = X / w > 0.25 ? 1.25 : 0.9, full = s > 0.14 && s < 0.58; put(x + X, y - 4.4 * p + Y, 3, (full ? 1.0 : 0.96) * lit, (full ? 0.62 : 0.88) * lit, (full ? 0.20 : 0.72) * lit, full ? 1 : 0.8); }
    }
    put(x + 0.4 * p, y - 3.6 * p, 4, 1.5, 1.4, 1.1);
  }

  /* Small things between the two of them, never on a rhythm: they lean together, an
     arm goes around a shoulder, they look after the birds, once in a while a kiss. */
  function together(S) {
    const C = S.couple, F = S.flock, R = S.rand;
    if (F.on && !F.watched && F.k > 0.42 && !C.busy) { F.watched = 1; C.look('up'); S.gap = Math.max(S.gap, 7 + 4 * R()); return; }
    if (watchBow(S)) return;
    if ((S.gap -= S.dt) > 0 || C.busy) return;
    S.gap = 14 + 24 * R();
    const list = ['sitting', 'leaning-together', 'arm-around', 'holding-hands'].filter(n => n !== C.name), next = list[(R() * list.length) | 0];
    if (R() < 0.13) C.pose('kiss', { sit: true, seconds: 2.4, then: [1.8 + 1.4 * R(), ['arm-around', { sit: true, seconds: 2.6 }]] });
    else C.pose(next, { sit: true, seconds: 2.4 + R(), look: R() < 0.25 ? 'each' : 'out' });
  }

  // Drops out of a clear sky: they look up. Then one of them has seen it, and points after it while it grows
  function watchBow(S) {
    const B = S.bow, C = S.couple, R = S.rand;
    if (!B || !B.on || C.busy) return false;
    if (B.seen < 1 && B.wet > 0.6) { B.seen = 1; C.look('up'); S.gap = Math.max(S.gap, 6); return true; }
    if (B.seen > 1 || B.k < 0.24 || B.shown < 0.7) return false;
    B.seen = 2; S.gap = 20 + 12 * R();
    C.pose('pointing', { sit: true, at: B.tip, seconds: 1.3, then: [4.4 + R(), [R() < 0.5 ? 'leaning-together' : 'arm-around', { sit: true, seconds: 2.4, look: 'up' }], 3 + 2 * R(), () => C.look('each'), 1.8 + R(), () => C.look('up')] });
    return true;
  }

  /* Back to front: the field behind them, the cloth and its basket, the two, the
     kite. While they are behind the blanket the basket stands in front of them. */
  function picnic(fb, t, S) {
    const P = S.pic, W = S.show, F = S.foot;
    if (!P) return;
    if (Math.abs(P.seen - S.gold) > 0.02 || Math.abs(P.at - S.sun.x) > 0.8 || Math.abs(P.lap - P.own.force) > 0.15 || P.lap !== P.own.force && P.own.force % 1 === 0) paintPicnic(S);
    if (W) { grow(t, S); lay(fb, S.backFb, S.backRow); }
    fb.blit(P.fb, P.c0, P.r0);
    const behind = W && F.y < P.back + 3 * P.p;
    if (F.up > 0) standShade(fb, S);
    if (W) kiteShade(fb, S, W.kite);
    S.pets.draw(fb, 'field');
    const bx = P.x + 14.2 * P.p, c0 = Math.floor(bx - 6 * P.p), c1 = Math.ceil(bx + 6 * P.p), r1 = Math.floor((P.front - 6 * P.p) / S.aspect), r0 = Math.max(P.r0, r1 - Math.ceil(12.5 * P.p / S.aspect));
    if (behind) for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (fb.inside(c, r)) P.keep.copyCell((r - P.r0) * P.cols + c - P.c0, fb, r * fb.cols + c);
    // Bright haze behind them, so the two dark figures stand clear against the field
    const A = S.aspect, cx = F.x + 2 * P.p, cy = F.y - 13 * P.p, w = 23 * P.p, h = 14 * P.p, e = 0.10 + 0.20 * S.gold;
    for (let r = Math.floor((cy - h) / A), r1 = Math.min(fb.rows - 1, (cy + h) / A); r <= r1; r++) for (let c = Math.max(0, Math.floor(cx - w)); c <= Math.min(fb.cols - 1, cx + w); c++) {
      const u = (c + 0.5 - cx) / w, v = ((r + 0.5) * A - cy) / h, d = 1 - u * u - v * v;
      if (d > 0) fb.light(r * fb.cols + c, 1, 0.60, 0.20, d * d * e);
    }
    if (W && W.kite.mode === 'lie') drawKite(fb, S, W.kite, W);
    S.couple.draw(fb);
    if (!W) return;
    // They stand in the grass, not on it
    const onCloth = Math.abs(F.x - P.x) < 21 * P.p && F.y > P.back && F.y < P.front;
    if (F.up > 0.5 && !onCloth) for (let r = Math.floor(F.y / A) - 1, n = 0; n < 2; r++, n++) for (let c = Math.floor(S.couple.at.x - S.couple.at.scale * 0.5), i = r * fb.cols + c; c < S.couple.at.x + S.couple.at.scale * 0.5; c++, i++) {
      if (!fb.inside(c, r) || r < S.hz || Noise.hash2(c, r + 40) > (n ? 0.75 : 0.40)) continue;
      const q = S.skyFb; fb.ink(i, q.gl[i], q.ir[i], q.ig[i], q.ib[i], 0.95, 0);
      if (n) fb.halves(i, 0, 0, 0, 0, q.lr[i], q.lg[i], q.lb[i], 0.8);
    }
    if (behind) for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const j = (r - P.r0) * P.cols + c - P.c0; if (fb.inside(c, r) && (P.fb.cov[j] > 0.5 || P.fb.lov[j] > 0.5)) fb.copyCell(r * fb.cols + c, P.keep, j); }
    if (W.kite.mode !== 'lie') drawKite(fb, S, W.kite, W);
  }

  /* Now and then: the cat sits by the blanket and watches the bees and the kite,
     or the dog runs through the flowers, near to us or out in the field. */
  function pets(S) {
    const P = S.pic, p = P.p, A = S.aspect, st = S.layout.stage, y = Math.min(S.rows - 7, (P.front + 12 * p) / A), size = 32 * p;
    const see = () => { const K = S.show && S.show.kite; if (K) return { x: K.x, y: K.y / A }; const b = S.bees && S.bees[0]; return b ? { x: b.x, y: b.y / A } : null; };
    const light = { show: 0.8, body: '#7a4a48', shade: '#40242c' };
    return [
      { kind: 'cat', id: 'blanket', layer: 'near', beside: [-0.9], there: true, at: () => ({ x: Math.min(P.x + 23 * p, st.x1 - 1), y: (P.front - 3 * p) / A, scale: size * 1.1 }), wade: 0.8, light, acts: ['sitting', 'sitting', 'sitting', 'loaf', 'grooming'], faces: ['right', 'left', 'front'], watch: see },
      S.wide && { kind: 'dog', id: 'flowers', layer: 'near', beside: [0.95, 1.9], pup: true, pair: 0.35, from: { x: 'left', y }, at: () => ({ x: st.x0 + 24, y, scale: size * 1.16 }), gait: 'running', bound: true, wade: 2.3, light, roam: [st.x0 + 14, P.x - 26 * p], acts: ['playing', 'sitting', 'sniffing', 'standing', 'tumbled'], stay: [25, 50] },
      { kind: 'dog', id: 'field', layer: 'field', pup: true, pair: 0.4, cross: true, when: S => !S.show, from: { x: 'left', y: (S.hzY + 9 * p) / A }, out: { x: 'right', y: (S.hzY + 9 * p) / A }, at: () => ({ x: 0, y: (S.hzY + 9 * p) / A, scale: size * farSize(9) }), gait: 'running', bound: true, shade: 0.3, wade: 1.2, light }
    ];
  }

  /* ---------- The kite ----------

     A click on the two of them, and they get up and fly a kite. S.show is the lock:
     while it is there nothing starts them again, and it ends with both of them back
     on the blanket.

     Where they run: behind the blanket, on the open strip between the picnic and the
     hills. Everything big in this picture grows right in front of us, so out there it
     may pass in front of them, never through them. They start to the left, behind the
     stem of the giant sunflower, while the kite tumbles and climbs in the free sky at
     the right; then they come back below it and stop where nothing covers them. On a
     phone the strip is too far away to see them, so there they run in front.

     Depth is counted like on the blanket: 18 is where they sit. The field rises towards
     the hills, that is why people out there shrink less than on a flat floor. */

  const farSize = d => 0.42 + 0.58 * d / 18;

  function placeRun(S) {
    const P = S.pic, p = P.p, st = S.layout.stage, room = (st.y1 * S.aspect - S.hzY - 1.2) / p;
    const run = S.wide ? 9 : Math.min(27.5, room), hug = S.wide ? 11.2 : run - 0.6, sc = 32 * p * farSize(run), left = st.x0 + 0.56 * sc + 1, right = st.x1 - 0.6 * sc;
    const H = (S.wide ? 15.5 : 9.6 / 0.52) * S.k;                             // half the span of the kite
    const sky = { x0: st.x0 + H + 3, x1: st.x1 - H - 2, y0: st.y0 * S.aspect + H * 0.75 + 3, y1: S.noon.y - 4 * S.k };
    return { run, hug, sc, left, right, stop: clamp(P.two - (S.wide ? 2 : 5) * p, left, right), H, sky };
  }

  function startShow(S) {
    const R = S.rand, C = S.couple, T = placeRun(S), K = makeKite(S, T), P = S.pic;
    const W = S.show = { T, kite: K, i: -1, left: 0, leg: null, hx: 0, hy: 0, jx: 0, jy: 0, up: 0, over: 0 }, list = [];
    const beat = (seconds, go) => list.push([seconds, go]), at = K.at, wind = (v, s) => S.wind.gust(v, s);
    // An idea: a breath of wind, a look at the sky, a look at each other
    beat(1.0 + 0.5 * R(), () => { wind(0.5 + 0.2 * R(), 5); C.pose('holding-hands', { sit: true, seconds: 1.1, look: 'up' }); });
    beat(1.0 + 0.5 * R(), () => C.look('each'));
    beat(2.35, () => { W.up = 1; C.pose('standing', { seconds: 2.2, look: 'each' }); });
    beat(1.35, () => C.pose('picking-up', { seconds: 1.25 }));
    beat(0.35, () => { K.mode = 'hand'; K.grip = 'his-hand'; K.fresh = 1; });
    beat(0.8, () => { C.pose('holding-lantern', { seconds: 1.3, look: 'down' }); });
    beat(1.0 + 0.4 * R(), () => { K.grip = 'both'; K.unfold = 1; });
    beat(0.7 + 0.4 * R(), () => C.look('each'));
    // Off they go
    beat(0, () => { C.face('left', 0.8); C.pose('running', { at, seconds: 0.8 }); W.leg = way(S, T.left, T.run, 1.28 + 0.12 * R(), 1); K.mode = 'tumble'; K.age = 0; wind(0.45, 2); S.sound('puff', { x: K.at.x / S.cols, power: 0.6 }); });
    beat(0.7, () => { C.pose('laughing', { seconds: 0.9 }); });
    beat(0.9 + 0.5 * R(), () => C.look(at));
    const back = (x, d, last) => beat(0, () => { C.face('right', 0.7); C.pose('running', { at, seconds: 0.7 }); W.leg = way(S, x, d, 1.24 + 0.14 * R(), last ? 0 : 1); });
    if (R() < 0.35) {
      // Some days once is not enough
      back(lerp(T.stop, T.right, 0.5), T.run, false);
      beat(0, () => { C.face('left', 0.7); C.pose('running', { at, seconds: 0.7 }); W.leg = way(S, lerp(T.left, T.stop, 0.25 + 0.2 * R()), T.run, 1.2, 1); });
    }
    back(T.stop, T.hug, true);
    // One line, four hands
    const hold = s => C.pose('flying-kite', { at, seconds: s });
    beat(2.4 + 0.8 * R(), () => { hold(1.6); K.free = 1; });
    const sign = R() < 0.5 ? 1 : -1, acts = [
      () => { beat(2.6 + R(), () => { figure(K, 'loop', sign); }); },
      () => { beat(0.7, () => { figure(K, 'dive', -sign); K.wave = 1; }); beat(2.6 + 0.6 * R(), () => { C.laugh(1.9); }); },
      () => { beat(1.6 + R(), () => { figure(K, 'tug', sign); }); }
    ];
    if (R() < 0.5) acts.push(acts.shift());
    acts.forEach(f => f());
    if (R() < 0.65) {
      beat(2.0, () => C.pose('kiss', { seconds: 1.9 }));
      beat(1.9 + 0.8 * R(), () => S.sound('kiss', { x: C.at.x / S.cols }));
      beat(1.8, () => hold(1.7));
      beat(2.4 + R(), () => figure(K, 'loop', -sign));
    } else beat(1.6 + R(), () => C.look('each')), beat(2.2, () => { C.look(at); figure(K, 'loop', -sign); });
    // Reel it in, fold it, walk home
    beat(3.1, () => { K.mode = 'home'; K.age = 0; });
    beat(1.3, () => { C.pose('holding-lantern', { seconds: 1.2, look: 'down' }); });
    beat(1.0, () => { K.mode = 'hand'; K.grip = 'both'; K.age = 0; });
    beat(0.9, () => { K.unfold = 0; });
    beat(0.5 + 0.3 * R(), () => C.look('each'));
    beat(0, () => { C.face(S.wide ? 'front' : 'away', 0.8); C.pose('walking', { seconds: 0.9 }); K.grip = 'hands'; W.leg = way(S, P.two, 18, 0.62, 0); });
    beat(1.5, () => { C.face('away', 1.3); C.pose('picking-up', { seconds: 1.4 }); K.grip = 'his-hand'; });
    beat(0.35, () => { K.mode = 'lie'; });
    beat(2.7, () => { W.up = 0; C.pose('sitting', { sit: true, seconds: 2.6, look: 'each' }); K.over = 1; });
    beat(0.8, () => C.look('out'));
    W.list = list;
  }

  // A stretch of the way: from where they are to column x at depth d. In heights per second; hop = 1 keeps some speed at the end
  function way(S, x, d, v, hop) {
    const C = S.couple, p = S.pic.p, d0 = (C.at.y * S.aspect - S.hzY) / p, s = 32 * p * farSize((d + d0) / 2);
    return { x0: C.at.x, d0, x1: x, d1: d, u: 0, v: 0, max: v, hop, long: Math.max(0.1, Math.hypot((x - C.at.x) / s, (d - d0) * p / (0.17 * s))), jig: 1 };
  }

  function walk(S, W) {
    const g = W.leg, C = S.couple, p = S.pic.p, dt = S.dt, run = C.name === 'running', rest = (1 - g.u) * g.long, before = C.at.x;
    g.v = Math.min(g.v + (run ? 1.7 : 0.9) * dt, g.max, Math.sqrt(2 * 1.9 * rest) + 0.16 + 0.3 * g.hop);
    g.u = Math.min(1, g.u + g.v * dt / g.long);
    // Out into the field first, then along it
    const e = Math.abs(g.d1 - g.d0) > 4 ? 1 - (1 - g.u) * (1 - g.u) : smooth(0, 1, g.u), d = lerp(g.d0, g.d1, e), sc = 32 * p * farSize(d);
    C.at.x = lerp(g.x0, g.x1, g.u); C.at.y = (S.hzY + d * p) / S.aspect; C.at.scale = sc;
    // A foot on the ground stays where it is: the steps count the whole way, also the part that leads into the depth
    if (Math.abs(C.at.x - before) < 0.002) C.at.x += 0.002 * (g.jig = -g.jig);
    C.travel(Math.max(0, g.v * dt * (run ? 1.25 : 1.04) - Math.abs(C.at.x - before) / sc));
    if (g.u >= 1) W.leg = null;
  }

  function updateShow(S) {
    const W = S.show, F = S.foot, P = S.pic, C = S.couple, dt = S.dt, p = P.p;
    if (W) {
      W.left -= dt;
      if (W.leg) walk(S, W);
      while (W.left <= 0 && !W.leg) {
        if (++W.i >= W.list.length) { S.show = null; S.gap = 9 + 14 * S.rand(); break; }
        W.left += W.list[W.i][0]; W.list[W.i][1]();
      }
      // The birds leave the sky to it
      if (!S.flock.on) S.flock.wait = Math.max(S.flock.wait, 4);
    }
    // Where they stand, for their shadow and for everything that is in front of them or behind
    const up = W ? W.up : 0;
    F.up += clamp(up - F.up, -dt / 2, dt / 2);
    const e = smooth(0, 1, F.up);
    F.x = lerp(P.two, C.at.x, e); F.y = W ? C.at.y * S.aspect : P.seat; F.h = lerp(17 * p, C.at.scale * 0.95, e); F.w = lerp(8.6 * p, C.at.scale * 0.24, e);
    P.own.force = 1 - e;
    // Grass they have run through lies flat and gets up slowly
    if (F.up > 0 || S.trod > 0) {
      const T = S.tread, M = S.mead, k = Math.exp(-dt / 1.5);
      S.trod = F.up > 0 ? 3.5 : S.trod - dt;
      for (let i = 0; i < T.length; i++) if (T[i]) T[i] = Math.abs(T[i]) < 0.02 ? 0 : T[i] * k;
      if (W && (W.leg || F.up > 0.9)) press(S, C.at.x, F.y - 0.6, C.at.scale * 0.34, 1);
      if (W && W.leg && C.name === 'running' && S.rand() < dt * 9) S.motes.spawn({ layer: 'mid', depth: 1, x: C.at.x + (S.rand() - 0.5) * C.at.scale * 0.7, y: C.at.y - S.rand(), vx: (S.rand() - 0.5) * 6, vy: -2 - 3 * S.rand(), a: -0.8, age: 1, life: 4 + 3 * S.rand(), b: 0.4 });
    }
    if (W) updateKite(S, W);
  }

  function press(S, x, y, w, force) {
    const T = S.tread, { cols } = S, A = S.aspect, r0 = Math.round(y / A - 0.5) - S.hz;
    for (let r = r0 - 1; r <= r0 + 1; r++) {
      if (r < 0 || r >= S.mead.rows) continue;
      for (let c = Math.max(0, Math.floor(x - w)); c <= Math.min(cols - 1, x + w); c++) {
        const u = (c + 0.5 - x) / w, e = force * (1 - u * u) * (r === r0 ? 1 : 0.55), i = r * cols + c;
        if (e > Math.abs(T[i])) T[i] = u < 0 ? -e : e;
      }
    }
  }

  /* The kite itself: a swallow. Blue, because the whole sky is orange; a cream breast
     with a heart on it, which only somebody who looks closely will find; and two long
     ribbons from its tail. x, y in units, a = how far its nose is turned from upright. */
  const LINKS = 14;

  function makeKite(S, T) {
    const R = S.rand, C = S.couple;
    const K = { mode: 'none', x: C.at.x, y: C.at.y * S.aspect, vx: 0, vy: 0, a: 0, va: 0, open: 0.2, unfold: 0, H: T.H * 0.62, full: T.H, sky: T.sky, at: { x: C.at.x, y: C.at.y - 20 }, grip: 'both', age: 0, ph: R() * 9, seed: R() * 40, free: 0, cx: T.sky.x1 - 3, cy: lerp(T.sky.y0, T.sky.y1, 0.30), slack: 0.2, vs: 0, wave: 0, fig: null, bend: 0.15, over: 0, alpha: 1, fresh: 0, glide: 0 };
    K.tails = [-1, 1].map(s => { const q = { s, x: new Float32Array(LINKS), y: new Float32Array(LINKS), u: new Float32Array(LINKS), v: new Float32Array(LINKS) }; return q; });
    return K;
  }
  function figure(K, kind, sign) { K.fig = { kind, sign, u: 0, x: K.x, y: K.y, a: K.a }; }

  // From the kite to the picture: u along the wings, v towards the nose, both in half spans
  function onKite(K, u, v, out) {
    const c = Math.cos(K.a), s = Math.sin(K.a), U = u * K.H * K.open, V = v * K.H;
    out[0] = K.x + U * c + V * s; out[1] = K.y + U * s - V * c;
  }
  const SPOT = [0, 0];

  function updateKite(S, W) {
    const K = W.kite, C = S.couple, A = S.aspect, dt = S.dt, k = S.k, t = S.t, B = K.sky, sc = C.at.scale, wind = S.wind.x;
    // The hand on the line. When it goes from one of them to the other it glides across
    const h = C.anchor('line'), jump = Math.hypot(h.x + W.jx - W.hx, h.y + W.jy - W.hy);
    if (W.hx && jump > 2.2) { W.jx = W.hx - h.x; W.jy = W.hy - h.y; }
    W.jx *= Math.exp(-dt * 5); W.jy *= Math.exp(-dt * 5);
    W.hx = h.x + W.jx; W.hy = h.y + W.jy;
    if (K.mode === 'none') return;
    K.age += dt;
    K.open += (Math.max(0.2, K.unfold) - K.open) * damp(3.6, dt);
    // Up there it is nearer to us than in their hands
    K.H += (K.full * (K.mode === 'fly' ? 1 : K.mode === 'tumble' ? 0.74 : 0.62) - K.H) * damp(K.mode === 'fly' ? 0.9 : 1.8, dt);
    const ground = C.at.y * A - 1.5 * k;
    let slack = 0.06, turn = 0, stiff = 40, soft = 9;
    if (K.mode === 'hand' || K.mode === 'lie') {
      let gx, gy;
      if (K.mode === 'lie') { gx = C.at.x; gy = ground - 1; turn = 1.45; if (K.over) K.alpha = Math.max(0, K.alpha - dt / 1.6); }
      else if (K.grip === 'both') { const a = C.anchor('his-hand'), x = a.x, y = a.y, b = C.anchor('her-hand'); gx = (x + b.x) / 2; gy = (y + b.y) / 2 * A - 0.16 * K.H * K.unfold; }
      else { const a = C.anchor(K.grip); gx = a.x; gy = a.y * A; turn = K.grip === 'hands' ? 1.35 : 0.5; }
      if (K.fresh) { K.x = gx; K.y = gy; K.a = turn; K.fresh = 0; for (const q of K.tails) for (let i = 0; i < LINKS; i++) { q.x[i] = q.u[i] = gx; q.y[i] = q.v[i] = gy + i * 0.1; } }
      const e = damp(K.age < 0.6 && K.grip === 'both' ? 6 : 13, dt); K.vx = (gx - K.x) * e / Math.max(dt, 1e-3); K.vy = (gy - K.y) * e / Math.max(dt, 1e-3); K.x += (gx - K.x) * e; K.y += (gy - K.y) * e;
      K.glide = 0;
    } else {
      let tx, ty, w = 2.6;
      const g = K.age, far = clamp(K.glide += dt / (K.mode === 'tumble' ? 1 : 2.4), 0, 1);
      if (K.mode === 'tumble') {
        // On a short line behind them: hops, turns over, scrapes through the grass
        const lift = smooth(0, 0.5, g);
        tx = Math.max(C.at.x + 0.75 * sc, S.pic.two + 5 * k) + 5 * k * Math.sin(g * 2.1); tx = Math.min(tx, B.x1 + 2); ty = ground - K.H * 0.45 - lift * (3 + 15 * Math.abs(Math.sin(g * 2.15 + 0.5))) * k;
        turn = (1.35 * Math.sin(g * 3.1) + 0.8 * Math.sin(g * 5.3 + 1)) * lift; slack = 0.2; w = 5.5; stiff = 46; soft = 7;
        if (K.y > ground - K.H * 0.75) press(S, K.x, ground, K.H * 0.6, 0.9);
        if (g > 1.75 + 0.3 * Math.sin(K.seed)) { K.mode = 'fly'; K.glide = 0; K.wave = 1; S.wind.gust(0.85, 3.5); S.sound('release', { x: K.x / S.cols }); }
      } else if (K.mode === 'home') {
        // Hand over hand
        const e = smooth(0, 2.7, g); tx = lerp(K.x0 === undefined ? K.x0 = K.x : K.x0, C.at.x + 0.66 * sc, e) + 3 * k * Math.sin(g * 3) * (1 - e); ty = lerp(K.y0 === undefined ? K.y0 = K.y : K.y0, C.at.y * A - 0.60 * sc, e); slack = 0.05 + 0.07 * e; w = 4.5; turn = 0.25 * Math.sin(g * 3.4) * (1 - e);
      } else {
        const F = K.fig, calm = smooth(0, 1, far);
        K.ph += dt * (0.62 + 0.35 * Math.abs(wind));
        // Once they stand still it takes more of the sky
        const mid = (B.x0 + 2.2 * B.x1) / 3.2, reach = K.free ? Math.min(26 * k, (B.x1 - B.x0) * 0.42) : 5 * k;
        K.cx += ((K.free ? mid : B.x1 - 5 * k) - K.cx) * damp(0.55, dt); K.reach = (K.reach || 0) + (reach - (K.reach || 0)) * damp(0.5, dt);
        tx = K.cx + K.reach * Math.sin(K.ph * 1.05 + K.seed) + (wind - 0.4) * 8 * k; ty = K.cy + (8 * Math.sin(K.ph * 1.75 + 1) + 4 * Noise.noise2(t * 0.6, K.seed)) * k * (0.4 + 0.6 * calm) - Math.abs(wind) * 4 * k;
        w = lerp(1.5, 2.5, calm); slack = 0.075 + 0.045 * Noise.noise2(t * 0.8, 3);
        const hx = K.x - W.hx, hy = W.hy * A - K.y;
        turn = Math.atan2(hx, Math.max(10, hy)) * 0.45 + clamp(K.vx * 0.022, -0.7, 0.7) + 0.10 * Math.sin(t * 2.7 + K.seed);
        if (F) {
          F.u += dt / (F.kind === 'loop' ? 2.0 : F.kind === 'dive' ? 1.9 : 1.1);
          const u = F.u, o = F.sign;
          if (F.kind === 'loop') {
            // Over the top and round: the nose leads, so it has turned once when it is back
            const r = 9.5 * k, f = smooth(0, 1, u) * TAU, cx = clamp(F.x - o * r, B.x0 + r * 0.5, B.x1 - r * 0.5), cy = Math.max(F.y, B.y0 + r * 0.8);
            tx = cx + o * r * Math.cos(f); ty = cy - r * Math.sin(f); turn = -o * f; w = 9; stiff = 190; soft = 25; slack = 0.03 + 0.07 * Math.sin(u * Math.PI);
          } else if (F.kind === 'dive') { tx += o * 12 * k * Math.sin(u * TAU); ty += 20 * k * Math.pow(Math.sin(u * Math.PI), 2); w = 5.5; turn += o * 1.5 * Math.sin(u * Math.PI) * Math.cos(u * 2.2); slack = 0.13 * Math.sin(u * Math.PI); }
          else { ty -= 7 * k * Math.sin(u * Math.PI * 3) * (1 - u); w = 7; slack = 0.004; if (!F.done) { F.done = 1; K.wave = 1; } }
          if (u >= 1) { if (F.kind === 'loop') K.a += o * TAU; K.fig = null; turn = clamp(turn + (F.kind === 'loop' ? o * TAU : 0), -1, 1); }
        }
        tx = clamp(tx, B.x0, B.x1); ty = clamp(ty, B.y0, B.y1);
      }
      K.vx += ((tx - K.x) * w * w - K.vx * 1.7 * w) * dt; K.vy += ((ty - K.y) * w * w - K.vy * 1.7 * w) * dt;
      K.x += K.vx * dt; K.y += K.vy * dt;
      K.x = clamp(K.x, B.x0 - 2, B.x1 + 2); K.y = Math.max(K.y, B.y0 - 2);
    }
    K.va += ((turn - K.a) * stiff - K.va * soft) * dt; K.a += K.va * dt;
    // Cloth gives way to the air: the faster it goes the more its wings bend
    const air = Math.hypot(K.vx - wind * 20, K.vy) / 60;
    K.bend += (0.10 + 0.16 * Math.min(1.3, air) + 0.07 * Math.sin(t * 3.1 + K.seed) + 0.05 * Math.sin(t * 7.7) - K.bend) * damp(8, dt);
    K.vs += ((slack - K.slack) * 60 - K.vs * 7) * dt; K.slack = Math.max(0, K.slack + K.vs * dt); K.wave *= Math.exp(-dt * 0.9);
    onKite(K, 0, 0.05, SPOT); K.at.x = SPOT[0]; K.at.y = SPOT[1] / A;
    pullTails(S, K, ground, dt);
  }

  /* Two ribbons as real ropes: every link remembers where it was, falls, is blown
     about, and is then pulled back to its length, from the kite outwards. */
  function pullTails(S, K, ground, dt) {
    const n = 2, d = dt / n, k = S.k, long = K.H * 0.235 * (0.22 + 0.78 * K.open), t = S.t, blow = S.wind.x;
    for (const q of K.tails) {
      onKite(K, q.s * 0.36, -0.92, SPOT);
      for (let s = 0; s < n; s++) {
        for (let i = 1; i < LINKS; i++) {
          const x = q.x[i], y = q.y[i], drag = Math.exp(-2.1 * d), f = i / LINKS, flap = Noise.noise3(x * 0.05 - t * 1.6, y * 0.05, K.seed + q.s * 3 + t * 0.7);
          q.x[i] += (x - q.u[i]) * drag + (blow * 30 + flap * 75 * (0.4 + f)) * k * d * d; q.y[i] += (y - q.v[i]) * drag + (40 + flap * 34) * k * d * d;
          q.u[i] = x; q.v[i] = y;
          if (q.y[i] > ground + 1) { q.y[i] = ground + 1; q.u[i] = lerp(q.u[i], q.x[i], 0.5); }
        }
        q.x[0] = SPOT[0]; q.y[0] = SPOT[1];
        for (let j = 0; j < 5; j++) for (let i = 1; i < LINKS; i++) {
          const dx = q.x[i] - q.x[i - 1], dy = q.y[i] - q.y[i - 1], l = Math.hypot(dx, dy) || 1e-3, e = (l - long) / l, a = i === 1 ? 0 : 0.42;
          q.x[i] -= dx * e * (1 - a); q.y[i] -= dy * e * (1 - a); q.x[i - 1] += dx * e * a; q.y[i - 1] += dy * e * a;
        }
      }
    }
  }

  // The pattern on the cloth at (u, v). Leaves its colour in DYE and returns false outside
  const DYE = [0, 0, 0];
  const dye = (r, g, b) => { DYE[0] = r; DYE[1] = g; DYE[2] = b; return true; };
  function swallow(u, v) {
    const a = Math.abs(u);
    // Beak and head
    if (v > 0.30) {
      const d = Math.hypot(u / 0.165, (v - 0.44) / 0.18);
      if (v > 0.58 && a < (0.74 - v) * 0.42) return dye(1.05, 0.72, 0.20);
      if (d < 1) return v < 0.40 && a < 0.12 ? dye(0.92, 0.26, 0.16) : dye(0.09, 0.17, 0.44);
    }
    const body = (u * u) / 0.030 + (v + 0.02) * (v + 0.02) / 0.175;
    if (body < 1) {
      if (v > 0.17) return dye(0.92, 0.26, 0.16);
      // The heart
      const X = a / 0.115, Y = (v + 0.075) / 0.125;
      if (Y < 0.85 && Y > -1 && X < (Y > 0 ? Math.sqrt(Math.max(0, 1 - Math.pow(Y / 0.85, 2))) * 0.55 + 0.42 : 0.97 * (1 + Y))) return dye(0.95, 0.12, 0.22);
      return dye(1.02, 0.90, 0.72);
    }
    if (a < 1) {
      // Long wings, swept back to a point: dark at the edge that cuts the air, a band of light at the other
      const top = 0.25 + 0.78 * a * (1 - a) - 0.60 * a * a, low = -0.25 + 0.98 * a * (1 - a) - 0.10 * a;
      if (v < top && v > low) {
        if (top - v < 0.06 + 0.10 * a) return dye(0.06, 0.11, 0.36);
        if (a > 0.30 && v - low < 0.055 + 0.02 * a) return dye(1.0, 0.78, 0.34);
        const f = 1 - a; return dye(0.05 + 0.09 * f, 0.22 + 0.28 * f, 0.62 + 0.20 * f);
      }
    }
    // The fork
    if (v < -0.26 && v > -0.95) {
      const s = (-0.26 - v) / 0.69, m = 0.07 + 0.29 * Math.pow(s, 1.25);
      if (Math.abs(a - m) < 0.105 * (1 - s) + 0.025) return dye(0.07, 0.18 + 0.08 * s, 0.52 + 0.12 * s);
    }
    return false;
  }

  // Its shadow, soft and wide when it is high up, runs over the grass in front of them
  function kiteShade(fb, S, K) {
    if (K.mode === 'none' || K.mode === 'lie') return;
    const A = S.aspect, k = S.k, up = clamp((S.couple.at.y * A - K.y) / (70 * k), 0, 1), x = K.x + (K.x - S.sun.x) * 0.22 * up, y = S.couple.at.y * A + (1 + 9 * up) * k, w = K.H * (0.55 + 0.75 * up) * Math.max(0.25, K.open), h = (2.2 + 1.6 * up) * k, force = lerp(0.50, 0.34, up) * smooth(0.1, 0.4, K.open);
    for (let r = Math.max(S.hz, Math.floor((y - h * 1.3) / A)); r <= Math.min(fb.rows - 1, (y + h * 1.3) / A); r++) for (let c = Math.max(0, Math.floor(x - w * 1.3)); c <= Math.min(fb.cols - 1, x + w * 1.3); c++) {
      const u = (c + 0.5 - x) / w, v = ((r + 0.5) * A - y) / h;
      dusk(fb, r * fb.cols + c, force * smooth(1.6, 0.35, u * u + v * v * (1 + 1.4 * Math.abs(u))));
    }
  }
  // One cell in the shade: the warm part of the light goes first
  function dusk(fb, i, s) {
    if (s < 0.01) return;
    const r = 1 - s, g = 1 - 0.92 * s, b = 1 - 0.68 * s;
    fb.br[i] *= r; fb.bg[i] *= g; fb.bb[i] *= b; fb.lr[i] *= r; fb.lg[i] *= g; fb.lb[i] *= b; fb.ir[i] *= r; fb.ig[i] *= g; fb.ib[i] *= b;
  }
  // The long shadow of the two while they are up and about
  function standShade(fb, S) {
    const F = S.foot, A = S.aspect, run = shadowRun(S, F.h, F.y), far = F.y - S.hzY, force = 0.62 * smooth(0, 1, F.up);
    for (let r = Math.floor(F.y / A); r < Math.min(fb.rows, (S.hzY + far * run) / A); r++) {
      const y = (r + 0.5) * A, a = (y - S.hzY) / far, c = S.sun.x + (F.x - S.sun.x) * a, w = F.w * a * 1.2 + 1;
      for (let i = Math.max(0, Math.floor(c - w)); i <= Math.min(fb.cols - 1, c + w); i++) dusk(fb, r * fb.cols + i, force * castShade(S, i + 0.5, y, F.x, F.y - 0.4 * A, F.w, run));
    }
  }

  function drawKite(fb, S, K, W) {
    if (K.mode === 'none' || K.alpha <= 0.01) return;
    const A = S.aspect, H = K.H, g = S.gold, sun = S.sun, t = S.t, sub = S.sub.clear();
    if (K.mode !== 'hand' && K.mode !== 'lie') {
      // The line: a hanging curve from the hand to the breast, and a wave runs down it after a pull
      onKite(K, 0, 0.08, SPOT);
      const x0 = W.hx, y0 = W.hy * A, x1 = SPOT[0], y1 = SPOT[1], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, sag = K.slack * l, n = Math.ceil(l * 2.6), px = -dy / l, py = dx / l;
      // It hangs through, and the wind blows it into a bow
      const mx = (x0 + x1) / 2 + sag * (0.7 + 1.5 * S.wind.x) * Math.abs(dy) / l, my = (y0 + y1) / 2 + sag * 2 * (0.25 + 0.75 * Math.abs(dx) / l);
      for (let i = 0; i <= n; i++) {
        const s = i / n, q = 1 - s, w = K.wave * 1.6 * S.k * Math.sin(s * 15 + t * 11) * Math.sin(s * Math.PI), x = q * q * x0 + 2 * q * s * mx + s * s * x1 + px * w, y = q * q * y0 + 2 * q * s * my + s * s * y1 + py * w;
        // Against the sun it glints, elsewhere it is a dark thread
        const b = Math.exp(-((x - sun.x) * (x - sun.x) + (y - sun.y) * (y - sun.y)) / 420);
        sub.plot(x, y, 0, lerp(0.30, 0.55, b), lerp(0.15, 0.24, b), lerp(0.22, 0.10, b), 0.85);
      }
      sub.resolve(fb, 0, 0, { fill: 0.42, ink: 1.05, ramp: 'standard', grain: 0 });
      sub.clear();
    }
    // The ribbons twist, so they show their full width only here and there
    for (const q of K.tails) for (let i = 1; i < LINKS; i++) {
      const c = q.s < 0 ? [0.95, 0.24, 0.26] : [0.16, 0.42, 0.88], n = 6;
      for (let j = 0; j < n; j++) {
        const s = i - 1 + j / n, e = j / n, x = lerp(q.x[i - 1], q.x[i], e), y = lerp(q.y[i - 1], q.y[i], e), twist = Math.cos(s * 0.95 - t * 4.2 + q.s), w = (0.25 + 0.75 * Math.abs(twist)) * 0.62 * Math.max(0.7, S.k) * (1 - 0.45 * s / LINKS), v = (twist > 0 ? 1 : 0.70) * (1 - 0.42 * smooth(sun.r + 2, sun.r - 3, Math.hypot(x - sun.x, y - sun.y)));
        for (let o = -w; o <= w; o += 0.4) { const dx = q.x[i] - q.x[i - 1], dy = q.y[i] - q.y[i - 1], l = Math.hypot(dx, dy) || 1; sub.plot(x - dy / l * o, y + dx / l * o, 0, c[0] * v, c[1] * v * (1 - 0.12 * g), c[2] * v, 1); }
      }
    }
    // The bird. Every sample looks up its place on the cloth, two by two for soft edges
    const c = Math.cos(K.a), s = Math.sin(K.a), wide = K.open * (0.95 + 0.05 * Math.sin(t * 1.9 + K.seed)), R = H * 1.12, ky = 3 / A, lx = sun.x - K.x, ly = sun.y - K.y, near = Math.exp(-(lx * lx + ly * ly) / (2600 * S.k * S.k));
    const flat = K.unfold < 0.5 ? smooth(0.6, 0.24, K.open) : 0;                         // folded up it is a small roll of cloth
    for (let j = Math.floor((K.y - R) * ky); j <= (K.y + R) * ky; j++) for (let i = Math.floor((K.x - R) * 2); i <= (K.x + R) * 2; i++) {
      let r = 0, gr = 0, b = 0, m = 0;
      for (let q = 0; q < 4; q++) {
        const X = (i + (q & 1 ? 0.75 : 0.25)) / 2 - K.x, Y = (j + (q & 2 ? 0.75 : 0.25)) / ky - K.y, u = (X * c + Y * s) / (H * wide), a = Math.abs(u);
        if (a > 1.02) continue;
        const ripple = 0.022 * Math.sin(a * 9 - t * 10 + K.seed) * a, v = (X * s - Y * c) / (H * (1 - 0.35 * flat)) + K.bend * a * a * (1 - flat) + ripple - 0.03;
        if (!swallow(u, v)) continue;
        // Folds that wander, and sunlight that comes through the thin cloth but not through the ribs
        const rib = Math.abs(v - 0.16 + 0.30 * a * a) < 0.022 || a < 0.018 ? 0.72 : 1, l = (0.86 + 0.16 * Math.sin(a * 6.5 - t * 3.4 + v * 5) * (0.35 + a) + 0.10 * (u * lx - v * ly) / (Math.hypot(lx, ly) || 1)) * (rib < 1 ? rib : 1 + 0.42 * near), warm = rib < 1 ? 0 : (0.05 + 0.24 * near) * (1 + 0.3 * g);
        r += DYE[0] * l + warm * 0.9; gr += DYE[1] * l * (1 - 0.08 * g) + warm * 0.55; b += DYE[2] * l * (1 - 0.12 * g) + warm * 0.12; m++;
      }
      if (m) sub.plot((i + 0.5) / 2, (j + 0.5) / ky, 1, r / m, gr / m, b / m, m / 4);
    }
    // Cloth in front of the sun does not glow like the sun
    if (sub.x1 >= 0) for (let r = Math.floor(sub.y0 / 3); r <= sub.y1 / 3; r++) for (let q = sub.x0 >> 1; q <= sub.x1 >> 1; q++) { const j = (r * 3 + 1) * sub.w + q * 2; if (fb.inside(q, r) && sub.a[j] + sub.a[j + 1] + sub.a[j - sub.w] + sub.a[j + sub.w + 1] > 1) fb.glow[r * fb.cols + q] *= 0.1; }
    sub.resolve(fb, 0, 0, { fill: 0.92, ink: 1.10, ramp: 'standard', grain: 0.06, alpha: K.alpha });
  }

  // What throws a shadow on the open field: the two of them, their basket, the flowers out there
  function makeCasts(S) {
    const P = S.pic, out = [];
    for (const q of S.plants) if (q.type === 'daisy' && q.y0 < S.hzY + (S.H - S.hzY) * 0.8) out.push({ x: q.x, y: q.y0, h: q.h, r: q.r * 1.1, w: 0.45, force: 0.9 });
    if (P) out.push(P.own, { x: P.x + 14.2 * P.p, y: P.front - 6.6 * P.p, h: 5 * P.p, r: 5 * P.p, w: 4.4 * P.p, force: 1 });
    S.casts = out;
    for (let c = 0; c < S.cols; c++) S.mead.trees[c] = smooth(-0.15, 0.45, Noise.noise2(c * 0.075, 30) + 0.4 * Noise.noise2(c * 0.21, 8));
  }

  /* Plants are drawn back to front, so they need no depth test: this writes a
     sample straight into their buffer, several times faster than sub.plot().
     Only the highest row is remembered; everything below it is in use anyway. */
  function makePut(S, sub) {
    const { r: R, g: Gr, b: B, a: A, w, h } = sub, ky = 3 / S.aspect;
    let top = h;
    const put = (x, y, r, g, b, a) => {
      const sx = Math.floor(x * 2), sy = Math.floor(y * ky);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;
      const i = sy * w + sx, had = A[i];
      if (a >= 1 || had <= 0) { R[i] = r; Gr[i] = g; B[i] = b; A[i] = a; }
      else { R[i] += (r - R[i]) * a; Gr[i] += (g - Gr[i]) * a; B[i] += (b - B[i]) * a; A[i] = had + (1 - had) * a; }
      if (sy < top) top = sy;
    };
    put.wipe = () => { A.fill(0, top * w); top = h; };
    put.topRow = () => clamp(Math.floor(top / 3), 0, S.rows - 1);
    return put;
  }

  /* A sunflower head as a polar picture: two rings of petals and a seed disc.
     Looked up per sample, so a head can be drawn at any size, tilt and turn. */
  const PA = 256, PR = 64;
  function bakeHead() {
    const T = new Float32Array(PA * PR * 4);
    for (let j = 0; j < PR; j++) for (let i = 0; i < PA; i++) {
      const p = (j + 0.5) / PR, a = i / PA * TAU, o = (j * PA + i) * 4;
      let r = 0, g = 0, b = 0, al = 0;
      const ring = (n, turn, len, lit) => {
        const q = a * n / TAU + turn, id = Math.floor(q), u = Math.abs(q - id - 0.5) * 2, L = len * (0.90 + 0.10 * Noise.hash2(id + n * 7, 3));
        const s = clamp((p - 0.32) / (L - 0.32), 0, 1.2), half = Math.pow(Math.max(0, 1 - Math.pow(s, 3.2)), 0.7) * (0.72 + 0.34 * s);
        if (half < 0.03 || u > half + 0.12) return;
        const vein = 0.88 + 0.12 * Math.cos(u * 9), edge = smooth(half, half * 0.50, u), v = lit * vein * (0.58 + 0.42 * edge), soft = smooth(half + 0.12, half - 0.06, u) * smooth(1.0, 0.93, s);
        // soft edges, so petals do not break into steps
        const m = soft / Math.max(1e-3, soft + al * (1 - soft)); if (soft <= 0) return;
        r = lerp(r, lerp(0.98, 1.10, s) * v, m); g = lerp(g, lerp(0.36, 0.76, Math.pow(s, 0.7)) * v, m); b = lerp(b, lerp(0.02, 0.15, s) * v, m); al = soft + al * (1 - soft);
      };
      ring(15, 0.5, 1.0, 0.80); ring(16, 0.12, 0.90, 1.04);
      if (p < 0.40) {
        const d = p / 0.40, seed = 0.5 + 0.5 * Math.cos(a * 21 + d * 26) * Math.cos(a * 13 - d * 21), rim = smooth(0.72, 0.98, d) * smooth(1.05, 0.9, d);
        r = lerp(0.20, 0.42, seed) + rim * 0.42; g = lerp(0.10, 0.22, seed) + rim * 0.22; b = 0.05 + 0.05 * seed; al = 1;
        if (d < 0.34) { r *= 0.85; g = g * 0.95 + 0.05; }
      }
      T[o] = r; T[o + 1] = g; T[o + 2] = b; T[o + 3] = al;
    }
    return T;
  }

  function drawHead(put, S, x, y, rad, face, roll, z, light) {
    const T = S.head, ky = 3 / S.aspect, squash = Math.cos(face * 1.5), x0 = Math.floor((x - rad) * 2), x1 = Math.ceil((x + rad) * 2), y0 = Math.floor((y - rad) * ky), y1 = Math.ceil((y + rad) * ky);
    const sx = S.sun.x - x, sy = S.sun.y - y, sl = Math.hypot(sx, sy) || 1, lx = sx / sl, ly = sy / sl;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const X = (i + 0.5) / 2, Y = (j + 0.5) / ky, u = (X - x) / squash, v = Y - y, d = Math.sqrt(u * u + v * v) / rad;
      if (d >= 1) continue;
      const a = Math.atan2(v, u) + roll, o = (((d * PR) | 0) * PA + ((((a / TAU + 2) * PA) | 0) & (PA - 1))) * 4;
      if (T[o + 3] <= 0.03) continue;
      // Petals let the sun through on the side that is turned to it
      const thru = d > 0.4 ? 0.80 + 0.36 * ((u * lx + v * ly) / rad) : 0.92 + 0.3 * ((u * lx + v * ly) / rad), l = light * thru, bowl = 1 + 0.10 * (face > 0 ? u : -u) / rad;
      put(X - 0.01, Y, T[o] * l * bowl, T[o + 1] * l * bowl, T[o + 2] * l * bowl, T[o + 3]);
    }
  }

  // Heart-shaped leaf along direction (dx, dy)
  function leaf(put, x, y, dx, dy, len, z, c) {
    const ox = -dy, oy = dx, n = Math.ceil(len * 2.2);
    for (let i = 0; i <= n; i++) {
      const s = i / n, w = Math.pow(Math.sin(Math.PI * Math.pow(s, 0.62)), 0.85) * len * 0.40, m = Math.max(1, Math.ceil(w * 2.2)), sag = s * s * len * 0.22;
      for (let j = -m; j <= m; j++) {
        const f = j / m, l = (f > 0 ? 0.74 : 1.12) * (0.75 + 0.35 * s) + (Math.abs(f) < 0.08 ? 0.35 : 0) + (((Math.abs(f) * 1.6 + 9 - s * 3.4) * 1.05) % 1 < 0.5 ? 0.10 : -0.08);
        put(x + dx * len * s + ox * w * f, y + dy * len * s + oy * w * f + sag, c[0] * l, c[1] * l, c[2] * l, 1);
      }
    }
  }

  /* Everything that stands in the meadow is redrawn 30 times a second, on the
     frames when the sky rests, and laid over the picture on every frame. */
  /* Drawn in one frame, turned into characters in the next (while the sky and
     the field rest or work), so no single frame carries all of it. */
  function plants(fb, t, S) {
    grow(t, S);
    lay(fb, S.plantFb, S.plantRow);
  }

  // While they fly their kite, the plants behind them live on a sheet of their own
  function grow(t, S) {
    if (S.grown === S.turn) return;
    S.grown = S.turn;
    if (S.turn & 1 || S.turn < 2) drawPlants(t, S);
    if (!(S.turn & 1)) { S.plantRow = settle(S, S.plantSub, S.plantFb, S.put.topRow()); if (S.show) S.backRow = settle(S, S.backSub, S.backFb, S.putBack.topRow()); }
  }

  // Lay them over the scene. Most of these cells are solid, which is a plain copy
  function lay(fb, p, from) {
    for (let i = from * fb.cols; i < p.n; i++) {
      const a = p.cov[i], b = p.lov[i];
      if (a >= 0.996 && b >= 0.996) {
        fb.br[i] = p.br[i]; fb.bg[i] = p.bg[i]; fb.bb[i] = p.bb[i]; fb.lr[i] = p.lr[i]; fb.lg[i] = p.lg[i]; fb.lb[i] = p.lb[i];
        fb.gl[i] = p.gl[i]; fb.ir[i] = p.ir[i]; fb.ig[i] = p.ig[i]; fb.ib[i] = p.ib[i]; fb.ia[i] = p.ia[i]; fb.glow[i] = 0;
      } else if (a > 0 || b > 0) {
        fb.halves(i, p.br[i], p.bg[i], p.bb[i], a, p.lr[i], p.lg[i], p.lb[i], b);
        fb.ink(i, p.gl[i], p.ir[i], p.ig[i], p.ib[i], p.ia[i], 0);
      }
    }
  }

  /* Samples to characters, the same picture as sub.resolve() but for this one
     case: a fresh buffer, no fog, no glow, so it costs far less. */
  function settle(S, sub, fb, top) {
    const { r: R, g: Gr, b: B, a: A, w, atlas } = sub, { cols, rows } = fb, ramp = atlas.ramps.foliage, hash = S.hash, [tr, tg, tb] = S.tint;
    fb.cov.fill(0); fb.lov.fill(0);
    for (let y = top, d = top * cols; y < rows; y++) for (let x = 0, i = y * 3 * w; x < cols; x++, d++, i += 2) {
      // Six samples: two for the upper half, two shared, two for the lower half
      const j = i + w, k = j + w, a0 = A[i], a1 = A[i + 1], a2 = A[j], a3 = A[j + 1], a4 = A[k], a5 = A[k + 1], am = (a2 + a3) * 0.5, ua = a0 + a1 + am, la = a4 + a5 + am, sa = ua + la;
      if (sa < 0.12) continue;
      const r0 = R[i] * a0, r1 = R[i + 1] * a1, r2 = R[j] * a2, r3 = R[j + 1] * a3, r4 = R[k] * a4, r5 = R[k + 1] * a5;
      const g0 = Gr[i] * a0, g1 = Gr[i + 1] * a1, g2 = Gr[j] * a2, g3 = Gr[j + 1] * a3, g4 = Gr[k] * a4, g5 = Gr[k + 1] * a5;
      const b0 = B[i] * a0, b1 = B[i + 1] * a1, b2 = B[j] * a2, b3 = B[j + 1] * a3, b4 = B[k] * a4, b5 = B[k + 1] * a5;
      const rm = (r2 + r3) * 0.5, gm = (g2 + g3) * 0.5, bm = (b2 + b3) * 0.5, ur = r0 + r1 + rm, ug = g0 + g1 + gm, ub = b0 + b1 + bm, lr = r4 + r5 + rm, lg = g4 + g5 + gm, lb = b4 + b5 + bm;
      const r = (ur + lr) / sa, g = (ug + lg) / sa, b = (ub + lb) / sa;
      if (ua > 0.05) { const u = 0.90 / ua; fb.br[d] = ur * u * tr; fb.bg[d] = ug * u * tg; fb.bb[d] = ub * u * tb; fb.cov[d] = Math.min(1, ua * 0.35); }
      if (la > 0.05) { const u = 0.90 / la; fb.lr[d] = lr * u * tr; fb.lg[d] = lg * u * tg; fb.lb[d] = lb * u * tb; fb.lov[d] = Math.min(1, la * 0.35); }
      const l0 = Math.sqrt((r0 * 0.35 + g0 * 0.5 + b0 * 0.15) * a0), l1 = Math.sqrt((r1 * 0.35 + g1 * 0.5 + b1 * 0.15) * a1), l2 = Math.sqrt((r2 * 0.35 + g2 * 0.5 + b2 * 0.15) * a2);
      const l3 = Math.sqrt((r3 * 0.35 + g3 * 0.5 + b3 * 0.15) * a3), l4 = Math.sqrt((r4 * 0.35 + g4 * 0.5 + b4 * 0.15) * a4), l5 = Math.sqrt((r5 * 0.35 + g5 * 0.5 + b5 * 0.15) * a5);
      const mx = Math.max(l0, l1, l2, l3, l4, l5), mn = Math.min(l0, l1, l2, l3, l4, l5), h = hash[d];
      if (mx - mn < 0.13) fb.gl[d] = ramp[((clamp((mx + mn) * 0.5 * (0.92 + 0.16 * h), 0, 1) * 63) | 0) * 4 + ((h * 4) & 3)];
      else { const s = 0.65 + 0.35 / Math.max(mx, 0.3); fb.gl[d] = atlas.shape(l0 * s, l1 * s, l2 * s, l3 * s, l4 * s, l5 * s); }
      fb.ir[d] = Math.min(1.2, r * 1.16 * tr + 0.02); fb.ig[d] = Math.min(1.2, g * 1.16 * tg + 0.02); fb.ib[d] = Math.min(1.2, b * 1.16 * tb + 0.02); fb.ia[d] = Math.min(1, sa * 0.28);
    }
    return top;
  }

  function drawPlants(t, S) {
    S.put.wipe(); S.putBack.wipe();
    const edge = 1 + 0.30 * S.gold;          // the light behind them grows stronger
    const pic = S.pic, foot = S.foot, away = pic ? foot.y - S.hzY : 1, run = pic ? shadowRun(S, foot.h, foot.y) : 0, line = S.show ? foot.y - 1.2 : -1;
    const sun = S.sun, mx = S.mx, my = S.my, stir = S.stir, P = [0, 0];
    for (const q of S.plants) {
      const near = Math.exp(-Math.pow((q.x - sun.x) / 66, 2)) * edge, h = q.h, put = q.y0 < line ? S.putBack : S.put;
      // The long shadow of the two of them, across the grass and the flowers in front
      let dim = 0;
      if (pic && q.z < 5) {
        const a = (q.y0 - S.hzY) / away;
        if (a > 1.35 && a < run) { const f = (a - 1) / (run - 1); dim = smooth(1.25, 0.6, Math.abs(q.x - sun.x - (foot.x - sun.x) * a) / (foot.w * a * (1 - 0.35 * f))) * smooth(1, 0.4, f) * (0.55 + 0.25 * S.gold); }
      }
      let b;
      if (q.type === 'sun') b = q.b;
      else {
        const w = gust(S, q.x + q.seed, q.z * 9) + 0.12 * Math.sin(t * 2.3 + q.seed * 9);
        b = h * (q.lean + w * q.flex * 1.5);
        // Part around the cursor: strongest where it brushes the stem. A dandelion holds still for a breath
        if (q.type === 'stalk') { if (q.push > 0.01) { b += q.bx * q.push * q.r * 0.8; q.push *= 0.93; } }
        else if (stir > 0.02) { const dx = q.x + b - mx, dy = Math.max(0, q.y0 - h * 1.15 - my) , e = Math.exp(-dx * dx / 340 - dy * dy / 90) * stir; if (e > 0.01) b = lerp(b, dx / (Math.abs(dx) + 2.5) * h * 0.95, Math.min(1, e * 1.25)); }
        b = clamp(b, -h * 0.95, h * 0.95);
      }
      const drop = 0.32 * b * b / h, at = s => { P[0] = q.x + b * s * s; P[1] = q.y0 - (h - drop * s) * s; };
      if (q.type === 'blade') {
        // Dark at the root, honey at the tip where the light comes through
        const n = Math.ceil(h * 1.5), glow = (0.35 + 0.95 * near) * lerp(0.16, 1, Math.min(1, q.dark * 2)) * (1 - dim), tone = (1 - S.tone * 0.7 * smooth(50, 190, Math.abs(q.x - sun.x))) * (1 - 0.55 * dim);
        for (let i = 0; i <= n; i++) {
          const s = i / n, wd = q.w * (1 - s * 0.85), e = s * s * glow, a = S.wide ? 1 : smooth(0, 0.45, s); at(s);   // on phones the roots melt into the field below
          const r = (lerp(0.035, 0.40, q.dark) * (0.55 + s * 0.6) + e * 0.60) * tone, g = (lerp(0.095, 0.46, q.dark) * (0.55 + s * 0.6) + e * 0.45) * tone, c = (lerp(0.085, 0.17, q.dark) * (0.6 + s * 0.4) + e * 0.08) * tone;
          put(P[0], P[1], r, g, c, a);
          if (wd > 0.4) put(P[0] + 0.5, P[1], r * 0.82, g * 0.82, c * 0.9, a);
          if (wd > 0.8) put(P[0] - 0.5, P[1], r * 1.12, g * 1.1, c, a);
        }
      } else if (q.type === 'stalk') {
        for (let i = 0, n = Math.ceil(h * 1.7); i <= n; i++) {
          const s = i / n, l = 0.55 + 0.45 * s + 0.25 * near * s; at(s);
          put(P[0], P[1], 0.46 * l, 0.50 * l, 0.20 * l, 1); put(P[0] + 0.5, P[1], 0.62 * l, 0.58 * l, 0.27 * l, 1);
        }
        at(1); q.hx = P[0]; q.hy = P[1];
      } else if (q.type === 'daisy') {
        const n = Math.ceil(h * 1.5), sh = q.dark * 0.5;
        for (let i = 0; i <= n; i++) { const s = i / n; at(s); put(P[0], P[1], 0.18 * sh + 0.10 + near * s * 0.3, 0.30 * sh + 0.16 + near * s * 0.24, 0.11, 1); }
        at(1); q.hx = P[0]; q.hy = P[1];
        const r = q.r, ky = 3 / S.aspect, X = P[0], Y = P[1], pet = q.c ? [1, 0.50, 0.62] : [1, 0.95, 0.88], l = (0.80 + 0.30 * near) * (1 - 0.45 * dim) * (1 - 0.16 * S.gold), warm = 1 - 0.18 * S.gold;
        for (let j = Math.floor((Y - r) * ky); j <= (Y + r) * ky; j++) for (let i = Math.floor((X - r) * 2); i <= (X + r) * 2; i++) {
          const u = ((i + 0.5) / 2 - X) / r, v = ((j + 0.5) / ky - Y) / r * 1.18, d = Math.sqrt(u * u + v * v);
          if (d > 1) continue;
          if (d < 0.36) put((i + 0.5) / 2, (j + 0.5) / ky, 1, 0.72 - d * 0.5, 0.12, 1);
          else if (r < 2.4 * S.k || Math.cos(Math.atan2(v, u) * 9 + q.seed) > d * 1.5 - 1.25) { const e = l * (0.80 + 0.28 * d - 0.16 * v); put((i + 0.5) / 2, (j + 0.5) / ky, pet[0] * e, pet[1] * e * (0.4 + 0.6 * warm), pet[2] * e * warm, 1); }
        }
      } else {
        const n = Math.ceil(h * 1.8), thick = q.r * 0.085, stem = [0.27, 0.37, 0.12], m = Math.max(1, Math.round(thick * 2)), hero = q.z > 4;
        for (const [s, side, len] of [[0.34, -1, 1.35], [0.48, 1, 1.25], [0.64, -1, 0.95], [0.76, 1, 0.75]]) {
          at(s); const flap = Math.sin(t * 1.3 + q.seed + s * 9) * 0.10 + S.wind.x * 0.2, a = -0.42 + flap * side, c = [0.24 + 0.30 * near, 0.38 + 0.16 * near, 0.11];
          leaf(put, P[0], P[1], Math.cos(a) * side, Math.sin(a), q.r * len, q.z - 0.1 + (s > 0.6 ? 0.05 : 0), c);
        }
        for (let i = 0; i <= n; i++) {
          const s = i / n; at(s);
          for (let j = -m; j <= m; j++) { const f = j / m, toSun = f * Math.sign(sun.x - q.x), l = 0.75 + 0.35 * toSun + (toSun > 0.6 ? 0.9 * near : 0); put(P[0] + f * thick, P[1], stem[0] * l + (toSun > 0.6 ? 0.2 * near : 0), stem[1] * l, stem[2] * l, 1); }
        }
        at(1);
        drawHead(put, S, P[0] + q.side * q.r * 0.10, P[1] + q.r * 0.12, q.r * (1 + S.music.bass * 0.03), q.face, q.b * 0.012 + q.seed, q.z + 0.2, hero ? 1.06 : 0.92);
        q.hx = P[0]; q.hy = P[1];
      }
    }
  }

  /* ---------- Dandelions ----------

     A head is a ball of seeds, each with its own place on the ball, so a breath
     can take them one after the other from the side it comes from. What leaves the
     head is the same seed that was on it. */

  function makePuffs(S, out) {
    const R = S.rand, k = S.k, st = S.layout.stage, floor = S.wide ? S.H : S.top + 4;
    // Where the heads float: share of the stage, height over the horizon, size
    const spots = S.wide ? [[0.165, 29, 6.2], [0.315, 41, 4.8], [0.605, 32, 5.6], [0.735, 43.5, 4.6], [0.925, 36, 5.8]] : [[0.075, 17.5, 6], [0.29, 21, 4.7], [0.79, 21, 4.7], [0.92, 16.5, 6]];
    S.puffs = [];
    for (const [f, y, rad] of spots) {
      const r = rad * Math.max(0.72, k), x = lerp(st.x0, st.x1, f), hy = S.hzY + y * (S.wide ? k : 0.72);
      if (x - r < st.x0 + 1 || x + r > st.x1 - 1 || hy + r > st.y1 * S.aspect) continue;
      const n = 46, q = { type: 'stalk', x, y0: floor * 1.01, h: floor * 1.01 - hy, z: 5.5, lean: (R() - 0.5) * 0.10, seed: R() * 10, flex: 0.10 + R() * 0.04, r, n, ux: new Float32Array(n), uy: new Float32Array(n), uz: new Float32Array(n), on: new Uint8Array(n).fill(1), go: new Float32Array(n), left: n, leaving: 0, grow: 1, wait: 0, speed: 0.1, hx: x, hy };
      for (let i = 0; i < n; i++) {
        // Spread evenly over the front of the ball, a few more along its edge
        const z = Math.pow((i + 0.5) / n, 1.25), a = i * 2.39996 + q.seed, e = Math.sqrt(1 - z * z);
        q.ux[i] = Math.cos(a) * e; q.uy[i] = Math.sin(a) * e; q.uz[i] = z;
      }
      // Daisies make room, so every head stands on its own
      for (const d of out) if (d.type === 'daisy') { const u = d.x - x, need = r + d.r + 1.5; if (Math.abs(d.y0 - d.h - hy) < need && Math.abs(u) < need) d.x = x + (u < 0 ? -need : need); }
      S.puffs.push(q); out.push(q);
    }
  }

  // A seed on its head is grown when its turn has come; the first ones sit at the edge
  const ripe = (q, i) => q.grow >= 1 ? 1 : smooth(0, 1, q.grow * 1.7 - i / q.n * 0.7);

  function puffs(fb, t, S) {
    const sun = S.sun, g = S.gold, A = S.aspect, cols = fb.cols;
    for (const q of S.puffs) {
      const x = q.hx, y = q.hy, r = q.r, dx = sun.x - x, dy = sun.y - y, l = Math.hypot(dx, dy) || 1, lx = dx / l, ly = dy / l, full = q.left / q.n * Math.min(1, q.grow * 1.4);
      const c0 = Math.max(0, Math.floor(x - r)), c1 = Math.min(cols - 1, Math.floor(x + r)), r0 = Math.max(0, Math.floor((y - r) / A)), r1 = Math.min(fb.rows - 1, Math.floor((y + r) / A));
      // Light caught inside the ball: hardly there in the middle, brighter at the skin and towards the sun
      const cg = lerp(0.90, 0.80, g), cb = lerp(0.72, 0.52, g), air = full * (1 + 0.35 * g);
      const veil = (u, v) => { const d = Math.sqrt(u * u + v * v) / r; return d < 1 ? (0.20 + 0.42 * d * d * (1 + 0.8 * (u * lx + v * ly) / r)) * smooth(1, 0.80, d) * air : 0; };
      if (full > 0.02) for (let j = r0; j <= r1; j++) for (let c = c0; c <= c1; c++) {
        const u = c + 0.5 - x, a = veil(u, (j + 0.25) * A - y), b = veil(u, (j + 0.75) * A - y);
        if (a + b > 0.01) fb.halves(j * cols + c, 1, cg, cb, a, 1, cg, cb, b);
      }
      // Two passes: first the hairs that hold the parachutes, then the parachutes
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i < q.n; i++) {
        if (!q.on[i]) continue;
        const s = ripe(q, i);
        if (s < 0.05) continue;
        const ux = q.ux[i], uy = q.uy[i], uz = q.uz[i], lit = 0.74 + 0.28 * (ux * lx + uy * ly) + 0.14 * (1 - uz), R = r * 0.95 * s;
        if (!pass) {
          if (uz > 0.72) continue;
          const hair = HAIRS[((Math.atan2(uy, ux) / Math.PI * 4 + 8.5) | 0) & 3];
          for (let e = 0.36; e < 0.80; e += 1.2 / r) { const c = Math.floor(x + ux * R * e), j = Math.floor((y + uy * R * e) / A); if (fb.inside(c, j)) fb.ink(j * cols + c, hair, lit * 0.95, lit * 0.84, lit * 0.56, 0.62, 0); }
        } else {
          const c = Math.floor(x + ux * R), j = Math.floor((y + uy * R) / A);
          if (fb.inside(c, j)) fb.ink(j * cols + c, s < 0.6 ? TUFT[3] : uz < 0.55 ? TUFT[i & 1] : uz < 0.85 ? TUFT[2] : TUFT[3], lit * 1.16, lit * lerp(1.08, 0.92, g), lit * lerp(0.94, 0.70, g), 0.96 * s, 0.10 + 0.22 * Math.max(0, lit - 0.8));
        }
      }
      // The button they stand on
      const c = Math.floor(x), j = Math.floor(y / A);
      if (fb.inside(c, j)) { fb.halves(j * cols + c, 0.42, 0.36, 0.17, 0.75, 0.30, 0.30, 0.12, 0.75); fb.ink(j * cols + c, KNOB, 0.86, 0.72, 0.38, 1, 0); }
      if (full < 0.5) for (const o of [-1, 1]) if (fb.inside(c + o, j)) fb.ink(j * cols + c + o, o < 0 ? HAIRS[1] : HAIRS[3], 0.52, 0.56, 0.24, 1 - full, 0);
    }
  }
  const TUFT = G('✻✼*·'), HAIRS = G('-╲|╱'), KNOB = glyph('●');

  // The head under the cursor, with a little margin. Only when there is something to blow
  function puffAt(S, x, y) {
    for (const q of S.puffs) { const u = x - q.hx, v = y * S.aspect - q.hy, r = q.r + 2; if (u * u + v * v < r * r) return q; }
    return null;
  }

  // A breath from the side of the click runs through the head in a third of a second
  function blow(S, q, x, y) {
    const R = S.rand;
    let bx = q.hx - x, by = q.hy - y * S.aspect;
    const l = Math.hypot(bx, by);
    if (l < q.r * 0.25) { bx = S.wind.x < 0 ? -1 : 1; by = -0.25; } else { bx /= l; by /= l; }
    q.bx = bx; q.by = by; q.leaving = 1; q.power = 0.8 + R() * 0.4;
    for (let i = 0; i < q.n; i++) if (q.on[i]) q.go[i] = S.t + 0.02 + 0.34 * (0.5 + 0.5 * (q.ux[i] * bx + q.uy[i] * by)) / q.power + R() * R() * 0.5;
    q.push = 1;
    S.sound('puff', { x: q.hx / S.cols, power: q.power });
  }

  function updatePuffs(S) {
    const R = S.rand, dt = S.dt, A = S.aspect;
    for (const q of S.puffs) {
      if (q.leaving) {
        for (let i = 0; i < q.n; i++) if (q.on[i] && S.t >= q.go[i]) {
          const s = ripe(q, i), v = (9 + 17 * R()) * q.power, side = (R() - 0.5) * 9;
          q.on[i] = 0; q.left--;
          // Unripe seeds are too small to fly
          if (s > 0.5) S.seeds.spawn({ x: q.hx + q.ux[i] * q.r, y: (q.hy + q.uy[i] * q.r) / A, vx: q.bx * v + q.ux[i] * 6 - q.by * side, vy: (q.by * v + q.uy[i] * 6 + q.bx * side - 3) / A });
        }
        if (q.left <= 0) { q.leaving = 0; q.wait = 20 + 20 * R(); q.grow = 0; q.speed = 1 / (10 + 6 * R()); }
      } else if (q.left <= 0) {
        if ((q.wait -= dt) <= 0) { q.on.fill(1); q.left = q.n; q.grow = 0; }
      } else if (q.grow < 1) q.grow = Math.min(1, q.grow + dt * q.speed);
    }
  }

  /* Seeds in the air. Air carries them more than they fly: a quick start, strong
     drag, then wind and warm air. a = lift in rows per second, b = how far away
     they are by now (0 near .. 1 far), c = seconds on the ground, d = the row
     where the ones that land come down. */
  function makeSeeds(S) {
    return new Particles({
      max: 330,
      spawn(p) {
        const R = S.rand, up = R();
        p.layer = 'close'; p.depth = 2; p.b = 0; p.c = 0; p.soft = 0; p.life = 60; p.wind = 0.8 + R() * 0.7;
        if (up < 0.62) { p.a = -(1.3 + 2.6 * R()); p.d = 0; } else { p.a = -(0.8 + 1.4 * R()); p.d = S.hz + 1 + R() * R() * (S.rows - S.hz) * 0.45; }
        p.size = 1.5 + 3 * R();       // seconds of climbing for those that come down again
      },
      step(p, S, dt) {
        if (p.c > 0) { p.vx = p.vy = 0; p.c += dt; return p.c < 4.5; }
        const e = damp(1.25, dt), w = S.wind.at(p.x, p.y), t = p.age, far = 1 - 0.55 * p.b;
        const swirl = Noise.noise3(p.x * 0.035, p.y * 0.06, S.t * 0.25 + p.seed), eddy = Noise.noise3(p.x * 0.05 + 40, p.y * 0.08, S.t * 0.3 + p.seed);
        const sink = p.d ? smooth(p.size, p.size + 3, t) : 0, lift = lerp(p.a * smooth(0.2, 1.6, t), 1.5 + 0.8 * p.seed, sink);
        p.vx += ((w * 15 * p.wind + 2.2 + swirl * 6) * far - p.vx) * e;
        p.vy += (lift * far + eddy * 2.2 + 0.35 * Math.sin(t * 2.3 + p.phase) - p.vy) * e;
        S.pointer.disturb(p, 12 * S.k, 130, dt, S.aspect);
        p.b = Math.min(p.d ? 1 : 0.8, p.b + dt * (p.d ? 0.07 + 0.09 * sink : 0.026));
        if (p.d && sink > 0.5 && p.y > p.d) p.c = 0.01;
        return p.y > -3 && p.x > -6 && p.x < S.cols + 6;
      },
      draw(fb, p, S) {
        const c = Math.floor(p.x), r = Math.floor(p.y);
        if (!fb.inside(c, r)) return;
        // Turning slowly, it flashes when the light comes through; strongest in front of the sun
        const sun = S.sun, dx = p.x - sun.x, dy = p.y * S.aspect - sun.y, back = Math.exp(-(dx * dx + dy * dy) / 3600), i = r * fb.cols + c;
        const spin = 0.5 + 0.5 * Math.sin(p.age * (1.5 + p.seed * 1.6) + p.phase), tw = spin * spin * spin * spin, fade = (p.c > 0 ? 1 - p.c / 4.5 : 1) * (p.soft ? smooth(0, 2, p.age) : 1) * smooth(p.life, p.life - 4, p.age);
        // Fresh from the head they are so close together that their light would add up to a lamp
        const free = smooth(0.8, 5.5, p.age), g = S.gold, l = 0.88 + 0.35 * tw, a = fade * lerp(1, 0.62, p.b) * (0.82 + 0.18 * tw);
        const cr = 1.05 * l, cg = lerp(0.97, 0.84, g) * l, cb = lerp(0.84, 0.60, g) * l, glow = (0.22 + 0.6 * tw + 0.5 * back) * fade * (1 - 0.4 * p.b) * (0.25 + 0.75 * free);
        // A breath of light around it
        const near = 1 - p.b, h = (0.05 + 0.13 * back + 0.16 * tw) * fade * near * free;
        if (h > 0.03) for (let q = -1; q <= 1; q++) for (let u = -2; u <= 2; u++) if (fb.inside(c + u, r + q)) fb.light(i + q * fb.cols + u, 1, 0.82, 0.52, h * (1 - Math.abs(u) * 0.3) * (q ? 0.45 : 1));
        if (p.b < 0.36 && !p.c) {
          // Near enough to see the parachute: a fan of hairs, a thread, the seed
          const lean = p.vx > 7 ? -1 : p.vx < -7 ? 1 : 0;
          fb.ink(i, FAN[1], cr, cg, cb, a, glow);
          if (c > 0) fb.ink(i - 1, FAN[0], cr, cg, cb, a * 0.9, glow);
          if (c + 1 < fb.cols) fb.ink(i + 1, FAN[2], cr, cg, cb, a * 0.9, glow);
          if (r + 1 < fb.rows && c + lean >= 0 && c + lean < fb.cols) fb.ink(i + fb.cols + (p.b < 0.2 ? 0 : lean), HANG[lean + 1], cr * 0.9, cg * 0.76, cb * 0.55, a, 0);
          return;
        }
        fb.ink(i, p.b < 0.62 ? PARA[(p.seed * 3) | 0] : p.b < 0.82 ? PARA[3] : PARA[4], cr, cg, cb, a, glow);
      }
    }, S);
  }

  /* Now and then the meadow lets a seed go near the two of them, without anybody
     blowing. It comes out of the grass shows its parachute for a while, and becomes a star further out. */
  function loose(S, early) {
    const P = S.pic, R = S.rand;
    if (!P) return;
    const side = R() < 0.62 ? -1 : 1, x = P.two + side * (11 + 17 * R()) * P.p, y = early ? P.front - (4 + 34 * R()) * P.p : lerp(P.back, P.front + 5 * P.p, R());
    S.seeds.spawn({ x, y: y / S.aspect, b: 0.10 + 0.16 * R(), a: -(0.6 + 1.0 * R()), soft: 1, age: early ? 2 + 5 * R() : 0, life: 26 + 16 * R(), wind: 0.5 + 0.4 * R() });
  }
  const PARA = G('✻✼✽*·'), FAN = G('\\|/'), HANG = G("`',");

  /* ---------- Things that fly ---------- */

  /* Nine birds in an open V. Crossing keeps the whole formation outside the
     picture before and after; w is its full width, wing tips included. */
  function makeFlock(S) {
    return Object.assign(new Crossing({ w: 64 * S.k, margin: 3, gap: [14, 30], first: [3, 5], speed: [10.5 * S.k, 12.5 * S.k], y: [0.15, 0.27], climb: 0.03, bob: 0 }, S), { birds: [], seen: 0 });
  }

  function updateFlock(S) {
    const F = S.flock, R = S.rand;
    F.update(S.dt);
    if (!F.on || F.seen === F.trips) return;
    F.seen = F.trips; F.watched = R() < 0.55 ? 0 : 1;
    F.birds = Array.from({ length: 9 }, (_, i) => { const n = Math.ceil(i / 2), s = i % 2 ? 1 : -1; return { dx: F.dir * (22 - n * (9.5 + R() * 2)), dy: s * n * (4.0 + R() * 1.2), size: 4.6 + R() * 0.8, rate: 6.6 + R() * 0.7, phase: -n * 0.75 + R() * 0.4 }; });
  }

  function flock(fb, t, S) {
    const F = S.flock;
    if (!F.on) return;
    const sub = S.sub.clear(), k = S.k, g = S.gold, Y = F.y * S.aspect;
    for (const b of F.birds) {
      // A real beat: fast down, slower up, the hand of the wing trailing the arm
      const p = t * b.rate + b.phase, arm = Math.sin(p) * 0.85 + 0.12, hand = Math.sin(p - 0.9) * 1.05 - 0.10, sz = b.size * k;
      const x = F.x + b.dx * k + Math.sin(t * 0.7 + b.phase) * 0.8, y = Y + b.dy * k + Math.sin(t * 0.9 + b.phase * 2) * 0.7 - arm * 0.35;
      const r = lerp(0.29, 0.24, g), gr = lerp(0.17, 0.10, g), c = lerp(0.30, 0.22, g), a = 0.92;
      for (const s of [-1, 1]) {
        const ex = x + s * Math.cos(arm) * sz * 0.52, ey = y - Math.sin(arm) * sz * 0.52, hx = ex + s * Math.cos(hand) * sz * 0.62, hy = ey - Math.sin(hand) * sz * 0.62;
        sub.line(x, y, 0, ex, ey, 0, r, gr, c, a); sub.line(x, y + 0.5, 0, ex, ey + 0.4, 0, r, gr, c, a * 0.8); sub.line(ex, ey, 0, hx, hy, 0, r, gr, c, a * 0.85);
      }
      sub.line(x - F.dir * sz * 0.34, y + 0.2, 1, x + F.dir * sz * 0.36, y, 1, r, gr, c, 1);
    }
    sub.resolve(fb, 0, 0, { fill: 0.80, ink: 0.95, ramp: 'standard' });
  }

  /* ---------- Bees ----------

     Four of them live here and never leave the picture. They know nothing about
     the cursor. Each one flies to a flower, hangs in front of it for a moment and
     often sits down on it for a while, then picks another flower. */

  function makeBees(S) {
    const R = S.rand, st = S.layout.stage;
    S.blooms = S.plants.filter(q => (q.type === 'sun' || q.type === 'daisy' && q.r > 2.4 * S.k) && q.x > st.x0 + 2 && q.x < S.W - 6 && q.y0 - q.h < S.top - 8 * S.k);
    const suns = S.blooms.filter(q => q.type === 'sun');
    return !suns.length ? [] : Array.from({ length: S.wide ? 4 : 3 }, (_, i) => {
      const at = suns[i % suns.length], b = { near: [1, 0.55, 0.8, 0.35][i], seed: R() * 50, dir: i & 1 ? 1 : -1, tilt: 0, vx: 0, vy: 0, to: at, mode: i % 3 ? 'fly' : 'sit', left: 3 + R() * 5, sx: 0, sy: 0, wing: 0 };
      b.size = lerp(2.7, 3.6, b.near) * Math.max(0.72, S.k);
      seatOn(S, b);
      b.x = at.x + (b.mode === 'sit' ? b.sx : 20 * (R() - 0.5)); b.y = at.y0 - at.h + (b.mode === 'sit' ? b.sy : -16 * R());
      return b;
    });
  }

  // A place on the flower: around the seeds of a sunflower, on top of a daisy
  function seatOn(S, b) {
    const R = S.rand, q = b.to, a = R() * TAU, d = q.type === 'sun' ? q.r * (0.18 + 0.36 * R()) : 0;
    b.sx = Math.cos(a) * d * 0.9; b.sy = Math.sin(a) * d - (q.type === 'sun' ? 0 : q.r * 0.5 + b.size * 0.5);
  }

  function updateBees(S) {
    const R = S.rand, dt = S.dt, t = S.t, k = Math.max(0.6, S.k);
    let loud = 0, who = null;
    for (const b of S.bees) {
      const q = b.to, fx = (q.hx === undefined ? q.x : q.hx) + b.sx, fy = (q.hy === undefined ? q.y0 - q.h : q.hy) + b.sy, dx = fx - b.x, dy = fy - b.y, d = Math.hypot(dx, dy) || 1;
      b.left -= dt;
      if (b.mode === 'sit') {
        // Busy with the pollen: it creeps about, and rides along when the flower sways
        b.sx += Math.cos(b.seed + t * 0.35) * 0.35 * dt * k; b.sy += Math.sin(b.seed * 2 + t * 0.4) * 0.3 * dt * k;
        b.x = fx; b.y = fy; b.vx = b.vy = 0; b.tilt += (0.25 * Math.sin(t * 0.8 + b.seed) - b.tilt) * damp(3, dt);
        if (b.left <= 0) { leave(S, b); b.vy = -16 * k; }
      } else {
        const hover = b.mode === 'hover';
        // Hanging in the air a little above the flower, else on the way, quick far off and slow near
        const tx = dx + (hover ? 3.2 * k * Math.sin(t * 0.9 + b.seed) : 0), ty = dy - (hover ? 4.5 * k : Math.min(9 * k, d * 0.22)), l = Math.hypot(tx, ty) || 1, want = Math.min(l * (hover ? 2.6 : 1.7), 34 * k);
        const e = damp(hover ? 5 : 2.6, dt), wild = hover ? 5 : 26 * Math.min(1, d / (25 * k));
        b.vx += (tx / l * want + Noise.noise2(t * 1.15, b.seed) * wild * k + S.wind.x * 4 - b.vx) * e;
        b.vy += (ty / l * want + Noise.noise2(t * 1.35, b.seed + 20) * wild * k - b.vy) * e;
        b.x += b.vx * dt; b.y = clamp(b.y + b.vy * dt, 6, S.H - 6);
        if (Math.abs(b.vx) > 3 * k) b.dir = b.vx > 0 ? 1 : -1;
        b.tilt += (clamp(b.vx * b.dir * -0.012 + b.vy * 0.012, -0.5, 0.5) - b.tilt) * damp(6, dt);
        if (!hover && d < 9 * k) { b.mode = 'hover'; b.left = 0.8 + 2.4 * R(); }
        else if (hover && b.left <= 0) {
          if (b.landing || R() < 0.7) { b.landing = 1; if (d < 1.2 * k) { b.mode = 'sit'; b.landing = 0; b.left = 3.5 + 8 * R(); } else { b.vx += dx * 7 * dt; b.vy += (dy * 7 + 34 * k) * dt; if (b.left < -2.5) { b.x += dx * damp(4, dt); b.y += dy * damp(4, dt); } } }
          else leave(S, b);
        }
        // How well one hears it, from a place in the grass in front of the picnic
        const near = (0.35 + 0.65 * b.near) * Math.exp(-Math.abs(b.x - S.sun.x + 15) / (120 * k)) * (0.85 + 0.15 * Math.sin(t * 0.7 + b.seed));
        if (near > loud) { loud = near; who = b; }
      }
      b.wing += dt;
    }
    if ((S.buzz -= dt) <= 0 && loud > 0.18) { S.buzz = 0.52; S.sound('bee', { x: clamp(who.x / S.cols, 0, 1), near: loud }); }
  }

  // Off to another flower, not too far away, and not one that is taken
  function leave(S, b) {
    let best = null, score = 1e9;
    for (const q of S.blooms) {
      if (q === b.to || S.bees.some(o => o.to === q)) continue;
      const s = Math.abs(q.x - b.x) * 0.5 + S.rand() * 90 * S.k + (q.type === 'sun' ? 0 : 16 * S.k);
      if (s < score) { score = s; best = q; }
    }
    if (best) b.to = best;
    b.mode = 'fly'; b.landing = 0; b.left = 0; seatOn(S, b);
  }

  /* Seen from the side: a dark head, a furry golden chest, a striped tail. In
     the air the wings are only a shimmer over the back, at rest they lie on it.
     A stripe is exactly one column wide and the body sits on whole columns, or
     black and yellow would run into brown. Up and down it moves freely. */
  function bees(fb, t, S) {
    const A = S.aspect, g = S.gold, cols = fb.cols;
    S.bees.forEach((b, n) => {
      const L = b.size, H = L * 0.58, still = b.mode === 'sit', d = b.dir, reach = Math.ceil(L), tilt = Math.sin(b.tilt) * d;
      const X = Math.round(b.x + (still ? 0 : 0.3 * Math.sin(t * 13 + n))), y = b.y + (still ? 0 : 0.35 * Math.sin(t * 9.5 + b.seed) + 0.18 * Math.sin(t * 27 + n * 2));
      const flick = 0.5 + 0.5 * Math.sin(b.wing * 43 + n), beat = Math.sin(b.wing * 29 + n * 2) * 0.35;
      // Wings first, the body covers their roots
      const wing = (wx, wy, rx, ry, a) => {
        for (let r = Math.floor((wy - ry) / A); r <= (wy + ry) / A; r++) for (let c = Math.floor(wx - rx); c <= wx + rx; c++) {
          if (!fb.inside(c, r)) continue;
          const u = (c + 0.5 - wx) / rx, v = ((r + 0.25) * A - wy) / ry, w = ((r + 0.75) * A - wy) / ry, k1 = a * smooth(1.15, 0.3, u * u + v * v), k2 = a * smooth(1.15, 0.3, u * u + w * w), i = r * cols + c;
          if (k1 + k2 < 0.04) continue;
          fb.halves(i, 1, lerp(0.95, 0.84, g), lerp(0.86, 0.66, g), k1, 1, lerp(0.95, 0.84, g), lerp(0.86, 0.66, g), k2);
          if (k1 + k2 > 0.4) fb.ink(i, still ? WING[2] : WING[flick > 0.5 ? 0 : 1], 1.05, lerp(1, 0.88, g), lerp(0.92, 0.72, g), 0.55, 0.10);
        }
      };
      if (still) wing(X + 0.5 - d * L * 0.30, y - H * 1.02, L * 0.62, H * 0.34, 0.66);
      else { wing(X + 0.5 - d * L * 0.42, y - H * (1.44 + beat), L * 0.50, H * 0.95, 0.36 + 0.26 * flick); wing(X + 0.5 + d * L * 0.20, y - H * (1.62 - beat), L * 0.42, H * 1.0, 0.38 + 0.26 * (1 - flick)); }
      for (let q = -reach; q <= reach; q++) {
        const c = X + q, k = q * d, u = k / (L + 0.35);                       // k counts columns from the middle towards the head
        if (Math.abs(u) >= 1 || c < 0 || c >= cols) continue;
        const half = H * Math.sqrt(1 - Math.pow(Math.abs(u), 2.1)) * (k >= reach - 1 ? 0.82 : 1), mid = y + tilt * q * 0.8 + (k >= reach - 1 ? 0.25 : 0);
        const kind = k >= reach - 1 ? 0 : k === reach - 2 ? 2 : (reach - 3 - k) & 1 ? 1 : 0;                // 0 black, 1 yellow, 2 fur
        for (let r = Math.floor((mid - half) / A); r <= (mid + half) / A; r++) {
          if (r < 0 || r >= fb.rows) continue;
          const cover = h => { const y0 = (r + h) * A, y1 = y0 + A * 0.5; return clamp((Math.min(y1, mid + half) - Math.max(y0, mid - half)) / (A * 0.5), 0, 1); };
          const tone = h => 1.02 - 0.30 * ((r + h + 0.25) * A - mid) / H + 0.25 * smooth(-0.3, -0.9, ((r + h + 0.25) * A - mid) / half), p = tone(0), w = tone(0.5), C = FURS[kind], i = r * cols + c, cg = C[1] * (1 - 0.10 * g);
          const a1 = cover(0), a2 = cover(0.5);
          if (a1 + a2 < 0.08) continue;
          fb.halves(i, C[0] * p, cg * p, C[2] * p, a1, C[0] * w, cg * w, C[2] * w, a2);
          if (a1 + a2 > 1) fb.ink(i, kind === 2 ? WING[3] : kind ? WING[4] : WING[5], C[0] * 1.25 + 0.05, cg * 1.25 + 0.04, C[2] * 1.2 + 0.03, 0.7, 0);
        }
      }
      // A feeler
      const c = X + d * Math.ceil(L + 0.35), r = Math.floor((y + tilt * d * reach * 0.8 - H * 0.55) / A);
      if (fb.inside(c, r)) fb.ink(r * cols + c, d > 0 ? HAIRS[3] : HAIRS[1], 0.16, 0.08, 0.06, 0.9, 0);
    });
  }
  const FURS = [[0.13, 0.065, 0.05], [1.12, 0.80, 0.13], [0.86, 0.54, 0.18]], WING = G("':=*:.");

  /* Motes of light. Far ones are out of focus: soft discs of light. Middle ones
     are sparks. Close ones are dandelion seeds with their little parachutes. */
  const SEED = G('✻*'), MOTE = G('·∙•');

  function makeMotes(S) {
    const gold = [[1, 0.80, 0.42], [1, 0.66, 0.40], [1, 0.90, 0.62], [1, 0.62, 0.56]];
    return new Particles({
      max: 130, rate: 5,
      depth: { far: { weight: 0.22, speed: [-1.2, 0.5], size: [2.4, 6.2], alpha: [0.12, 0.26], wind: 0.3 }, mid: { weight: 0.55, speed: [-1.2, 0.9], size: [1, 1], alpha: [0.5, 0.95], wind: 0.8 }, close: { weight: 0.23, speed: [-0.9, 0.9], size: [1, 1], alpha: [0.8, 1], wind: 1.4 } },
      spawn(p) {
        p.x = (S.rand() * 1.1 - 0.05) * S.cols; p.y = S.rows * (0.25 + S.rand() * 0.72); p.a = p.vy; p.b = 0; p.life = 9 + S.rand() * 9; p.color = gold[(S.rand() * 4) | 0];
        if (p.layer === 'close') p.color = [1, 0.95, 0.82];
      },
      step(p, S, dt) {
        const e = damp(1.3, dt), wx = S.wind.at(p.x, p.y) * 15 * p.wind + 1.6 * p.wind + Math.sin(p.age * 0.7 + p.phase) * 1.6, wy = p.a + Math.sin(p.age * 0.9 + p.phase * 2) * 0.8;
        p.vx += (wx - p.vx) * e; p.vy += (wy - p.vy) * e;
        const n = S.pointer.disturb(p, 20 * S.k, 260, dt, S.aspect);
        p.b += (n - p.b) * damp(n > p.b ? 9 : 1.4, dt);
      },
      draw(fb, p, S) {
        const g = S.gold, fade = smooth(0, 1.4, p.age) * smooth(p.life, p.life - 2.2, p.age), c = p.color, x = p.x, y = p.y;
        if (p.depth === 0) {
          // Bokeh: flat disc, slightly brighter rim
          const sun = S.sun, r = p.size * S.k, clear = smooth(sun.r + 1, sun.r + 14, Math.hypot(x - sun.x, y * S.aspect - sun.y)), r1 = Math.min(fb.rows - 1, Math.ceil(y + r / S.aspect));
          for (let q = Math.max(0, Math.floor(y - r / S.aspect)); q <= r1; q++) for (let k = Math.max(0, Math.floor(x - r)); k <= Math.min(fb.cols - 1, x + r); k++) {
            const d = Math.hypot(k + 0.5 - x, (q + 0.5 - y) * S.aspect) / r;
            if (d < 1) fb.light(q * fb.cols + k, c[0], c[1], c[2], p.alpha * fade * clear * (1 + 0.5 * g) * (0.62 + 0.5 * d * d) * smooth(1, 0.80, d) * (1 + p.b));
          }
          return;
        }
        const q = Math.floor(x), r = Math.floor(y);
        if (!fb.inside(q, r)) return;
        const tw = 0.75 + 0.35 * Math.sin(p.age * 2.1 + p.phase * 3), i = r * fb.cols + q;
        if (p.depth === 1) { fb.ink(i, MOTE[p.b > 0.3 || p.seed > 0.8 - 0.35 * g ? 2 : p.seed > 0.4 - 0.3 * g ? 1 : 0], c[0], c[1] * (1 - 0.10 * g), c[2] * (1 - 0.25 * g), Math.min(1, p.alpha * fade * tw * (1 + 0.4 * g)), 0.7 + 0.7 * g + p.b * 1.2); return; }
        fb.ink(i, SEED[p.seed > 0.35 ? 0 : 1], c[0], c[1], c[2], p.alpha * fade, 0.22 + Math.max(0, p.b) * 0.22);
        if (r + 1 < fb.rows) fb.ink(i + fb.cols, STALK, c[0] * 0.85, c[1] * 0.75, c[2] * 0.6, p.alpha * fade * 0.8, 0.1);
      }
    }, S);
  }
  const STALK = glyph("'");

  /* ---------- Lens flare: one thin line of light and three faint ghosts ---------- */

  function flare(fb, t, S) {
    const sun = S.sun, A = S.aspect, k = (0.85 + 0.15 * Math.sin(t * 0.5) + S.music.level * 0.3) * S.open * (1 + 0.3 * S.gold), r = Math.floor(sun.y / A), len = 105 * S.k;
    for (let q = -1; q <= 1; q++) { const w = Math.max(0.05, 0.20 * (1 - Math.abs(sun.y / A - r - q - 0.5))); if (r + q >= 0) for (let c = Math.max(0, Math.floor(sun.x - len)); c < Math.min(fb.cols, sun.x + len); c++) { const d = 1 - Math.abs(c - sun.x) / len; fb.light((r + q) * fb.cols + c, 1, 0.74, 0.46, d * d * w * k); } }
    const gx = S.W * (S.wide ? 0.62 : 0.5) - sun.x, gy = S.H * 0.62 - sun.y;
    for (const [f, rad, a, cr, cg, cb] of [[0.75, 4.5, 0.13, 1, 0.62, 0.40], [1.25, 8, 0.07, 1, 0.50, 0.55], [1.9, 3, 0.15, 0.75, 0.85, 0.55]]) {
      const x = sun.x + gx * f, y = sun.y + gy * f, R = rad * S.k;
      for (let q = Math.max(0, Math.floor((y - R) / A)); q <= Math.min(fb.rows - 1, (y + R) / A); q++) for (let c = Math.max(0, Math.floor(x - R)); c <= Math.min(fb.cols - 1, x + R); c++) {
        const d = Math.hypot(c + 0.5 - x, (q + 0.5) * A - y) / R; if (d < 1) fb.light(q * fb.cols + c, cr, cg, cb, a * k * (0.45 + 0.7 * d * d) * smooth(1, 0.88, d));
      }
    }
  }

  /* ---------- Rainbow ----------

     Rare: js/engine/rainbow.js decides when. A real one stands opposite the sun; this
     one stands around it, because a rainbow with a sun in it is what everybody draws.
     Its crown runs through the violet of the upper sky, where its colours are strongest,
     and its feet come down on the hills. */
  function makeBow(S) {
    if (!WOL.Rainbow) return null;                       // that file may arrive after this one
    const k = S.k, o = S.noon, sky = S.hzY;
    const at = S.wide ? { x: o.x - 11 * k, y: sky + 3, r: Math.min(86 * k, sky * 0.80) } : { x: S.W * 0.66, y: sky + 2, r: Math.min(S.W * 0.62, sky * 0.76) };
    return new WOL.Rainbow(S, Object.assign(at, { floor: S.hz, light: () => S.sun, tone: () => S.gold }));
  }

  const overHero = (S, x, y) => { const q = S.pair[0], u = x - q.hx, v = y * S.aspect - q.hy; return q.hx !== undefined && u * u + v * v < q.r * q.r * 0.92; };

  const atVilla = (S, x, y) => !!WOL.Villa && !S.show && WOL.Villa.hit(S, x, y);

  /* ---------- Theme ---------- */

  WOL.defineTheme('sunny-bliss', {
    accent: '#ffb84d',
    wind: { strength: [0.15, 0.7], hold: [2.5, 5], pause: [2, 5], lerp: 0.03, first: 2.5 },
    grade: { bloom: 0.9, vignette: 0.40, gain: 1.05, smooth: 0.8, grain: 0.018, glassTint: [-0.04, -0.07, -0.03] },
    trail: { glyphs: '✻*•∙·', colors: Color.palettes.gold, life: [0.7, 1.6], rate: 0.32, gravity: -1.2, drift: 8, spread: 2, glow: 0.9 },

    setup(S) {
      const L = S.layout;
      S.wide = L.wide;
      const top = S.wide || !L.card ? S.H : L.card.y0 * S.aspect;                  // on phones the card covers the lower half
      S.k = S.wide ? clamp(S.W / 275, 0.5, 1.3) : 0.52;
      S.hz = Math.round((S.wide ? S.rows * 0.665 : S.rows * 0.40)); S.hzY = S.hz * S.aspect;
      S.sun = { x: L.focus.x + (S.wide ? 6 * S.k : 0), y: S.hzY * (S.wide ? 0.60 : 0.62), r: 13.5 * (S.wide ? S.k : 0.7) };
      S.tone = S.wide ? 0.42 : 0.2; S.top = top;
      S.drift = 0; S.ray = new Float32Array(RAYS); S.rayRaw = new Float32Array(RAYS); S.open = 1; S.bendNoise = 0;
      S.noon = { x: S.sun.x, y: S.sun.y, tone: S.tone }; S.tint = [1, 1, 1]; S.skyLut = new Float32Array(SKY.lut.length); S.skyAt = -1; S.relight = 0; S.sunAt = [S.sun.x, S.sun.y];
      S.clouds = paintClouds(S); bakeLand(S); bakeMeadow(S);
      S.skyFb = new FrameBuffer(S.cols, S.rows, S.atlas).clear(true); S.skySub = new SubBuffer(S.cols, S.rows, S.atlas); S.band = -1; S.turn = -1;
      S.plantFb = new FrameBuffer(S.cols, S.rows, S.atlas); S.plantSub = new SubBuffer(S.cols, S.rows, S.atlas); S.plantRow = 0;
      S.backFb = new FrameBuffer(S.cols, S.rows, S.atlas); S.backSub = new SubBuffer(S.cols, S.rows, S.atlas); S.backRow = S.rows; S.grown = -1;
      S.tread = new Float32Array(S.cols * (S.rows - S.hz)); S.trod = 0; S.show = null;
      S.hash = new Float32Array(S.cols * S.rows).map((_, i) => Noise.hash2(i % S.cols, (i / S.cols) | 0));
      S.gold = 0; S.pic = placePicnic(S);
      if (S.pic) S.couple = WOL.placeCouple(S, { x: S.pic.two, y: S.pic.seat / S.aspect, scale: 32 * S.pic.p, pose: 'sitting', facing: 'away', outfit: 'summer', lighting: { body: '#5a2a34', shade: '#2e1622', rim: '#ffdf9c', rimSide: 1, rimPower: 1.4, show: 0.35 } });
      S.head = bakeHead(); S.put = makePut(S, S.plantSub); S.putBack = makePut(S, S.backSub); S.plants = makePlants(S); makeCasts(S);
      S.motes = makeMotes(S).fill(60); S.seeds = makeSeeds(S); S.let = 3 + 3 * S.rand(); for (let i = 0; i < 4; i++) loose(S, true);
      S.motes.pool.forEach(p => { if (p.on) { p.y = S.rows * (0.25 + S.rand() * 0.7); p.age = S.rand() * 7; } });
      S.flock = makeFlock(S); S.bees = makeBees(S); S.buzz = 1;
      S.gap = 9 + 14 * S.rand();
      S.mx = -99; S.my = -99; S.stir = 0;
      if (S.pic) { S.land = 'sol'; S.pets = WOL.cameos(S, pets); }
      daylight(S, true);
    },

    update(S) {
      const P = S.pointer, dt = S.dt, t = S.t;
      S.bendNoise = 1.2 * Noise.noise2(t * 0.12, 4);
      daylight(S);
      S.motes.rate = 5 + 4 * S.gold;
      if (P.active) { if (S.stir < 0.02) { S.mx = P.x; S.my = P.y * S.aspect; } const k = damp(9, dt); S.mx += (P.x - S.mx) * k; S.my += (P.y * S.aspect - S.my) * k; }
      S.stir += ((P.active ? 0.62 + Math.min(0.5, P.speed / 160) : 0) - S.stir) * damp(P.active ? 5 : 1.6, dt);
      // Big flowers have weight: a damped spring instead of following the wind at once
      for (const q of S.pair) {
        let want = q.h * (q.lean + gust(S, q.x, 20) * q.flex * 1.2);
        const dx = q.x + q.b - S.mx, dy = Math.max(0, q.y0 - q.h - q.r - S.my), e = Math.exp(-dx * dx / 420 - dy * dy / 120) * S.stir;
        want += dx / (Math.abs(dx) + 4) * e * q.h * 0.24;
        q.v += ((want - q.b) * 11 - q.v * 3.2) * dt; q.b += q.v * dt;
      }
      if (S.pic) { if (!S.show) together(S); updateShow(S); S.couple.update(dt); S.pets.update(dt); }
      if (WOL.Villa) WOL.Villa.update(S);
      updatePuffs(S); S.seeds.update(dt);
      if ((S.let -= dt) <= 0) { S.let = 3 + 4.5 * S.rand(); loose(S); }
      updateFlock(S); updateBees(S); S.motes.update(dt);
      if (S.bow || (S.bow = makeBow(S))) S.bow.update(dt);
    },

    hot(S, x, y) { if (S.pets && S.pets.hot(x, y)) return true; const q = puffAt(S, x, y); if (S.pic && !S.show && S.couple.hit(x, y)) return true; return q ? q.left > 0 && !q.leaving && q.grow > 0.5 : overHero(S, x, y) || atVilla(S, x, y); },

    click(S, x, y) {
      if (S.pets && S.pets.click(x, y)) return;
      const q = puffAt(S, x, y);
      // The two of them: once they are up, they finish what they have begun. What they run behind can still be clicked
      if (S.pic && S.couple.hit(x, y)) { if (!S.show) { startShow(S); return; } if (!q && !overHero(S, x, y)) return; }
      // A bare head, or one that is just being blown, has nothing left to give
      if (q) { if (q.left > 0 && !q.leaving && q.grow > 0.5) blow(S, q, x, y); return; }
      // The giant sunflower keeps the secret of this meadow
      if (overHero(S, x, y)) { S.note(x, y); return; }
      // Somebody is at home over there
      if (atVilla(S, x, y)) { if (typeof Cabin !== 'undefined') Cabin.enter('sol'); return; }
      // A breath over the meadow: a puff of seeds that slows down and drifts off
      for (let i = 0; i < 32; i++) {
        const a = i / 32 * TAU + S.rand() * 0.3, v = 9 + S.rand() * 20;
        S.motes.spawn({ layer: 'close', depth: 2, wind: 1.4, alpha: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v / S.aspect - 3, a: -0.5 - S.rand() * 1.4, age: 1, life: 7 + S.rand() * 5, color: [1, 0.93, 0.78], b: 0 });   // many seeds close together: their glow adds up
      }
      S.wind.gust((S.rand() < 0.5 ? -1 : 1) * 0.55, 1.6);
    },

    layers: [
      { name: 'sky', draw: sky },
      { name: 'rainbow', draw(fb, t, S) { S.bow.draw(fb); }, when: S => S.bow && S.bow.on },
      { name: 'villa', draw(fb, t, S) { WOL.Villa.draw(fb, t, S); }, when: S => !!S.villa },
      { name: 'flare', draw: flare },
      { name: 'flock', draw: flock },
      { name: 'bokeh', draw(fb, t, S) { S.motes.draw(fb, ['far']); } },
      { name: 'picnic', draw: picnic },
      { name: 'plants', draw: plants },
      { name: 'dandelions', draw: puffs },
      { name: 'pets', draw(fb, t, S) { S.pets.draw(fb, 'near'); }, when: S => !!S.pets },
      { name: 'seeds', draw(fb, t, S) { S.seeds.draw(fb); } },
      { name: 'bees', draw: bees },
      { name: 'motes', draw(fb, t, S) { S.motes.draw(fb, ['mid', 'close']); } },
      { name: 'shower', draw(fb, t, S) { S.bow.drops(fb); }, when: S => S.bow && S.bow.wet > 0 }
    ]
  });
})();
