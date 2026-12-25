/* ========================================
   THEME / SUNNY BLISS

   Golden hour over a meadow. The sun hangs low and everything obeys it:
   cumulus with lit rims and mauve bellies, rays that open and close as the
   clouds drift past, hills in haze, grass that glows when it is lit from
   behind. In front of the sun two sunflowers lean towards each other.

   Wind crosses the meadow in waves. The cursor parts the grass, butterflies
   follow it shyly, a click sets dandelion seeds free.
   ======================================== */

(function () {
  const { Noise, Color, SubBuffer, FrameBuffer, Particles, smooth, clamp, lerp, damp, glyph } = WOL;
  const TAU = Math.PI * 2;
  const G = s => Array.from(s).map(glyph);

  const SKY = Color.ramp([[0, '#4d6aa6'], [0.22, '#7f7db2'], [0.42, '#bd819f'], [0.62, '#e8927e'], [0.82, '#f9b066'], [1, '#ffcf7e']]);
  const CLOUD = Color.ramp([[0, '#7d6794'], [0.24, '#a2789c'], [0.46, '#d8909a'], [0.66, '#f8ab84'], [0.84, '#ffd08c'], [1, '#fff0c8']]);

  /* ---------- Clouds: painted once, puff by puff, lit from the sun ---------- */

  function paintClouds(S) {
    const pad = 34, w = Math.ceil((S.W + pad * 2) * 2), h = S.hz * 3, n = w * h, ky = 3 / S.aspect;
    const T = { pad, w, h, r: new Float32Array(n), g: new Float32Array(n), b: new Float32Array(n), a: new Float32Array(n) };
    const R = S.rand, sun = S.sun;
    const puff = (cx, cy, rad, base, thick, dense) => {
      let lx = sun.x - cx, ly = sun.y - cy; const l = Math.hypot(lx, ly) || 1; lx /= l; ly /= l;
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
        T.r[i] += (CLOUD.lut[k] - T.r[i]) * m; T.g[i] += (CLOUD.lut[k + 1] - T.g[i]) * m; T.b[i] += (CLOUD.lut[k + 2] - T.b[i]) * m; T.a[i] = sum;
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
      T.r[i] += (0.98 - T.r[i]) * f; T.g[i] += (0.74 - T.g[i]) * f; T.b[i] += (0.70 - T.b[i]) * f; T.a[i] = sum;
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
    if (S.band >= 0 && S.turn & 1) { fb.copyFrom(S.skyFb); return; }
    if (S.band <= 0) { S.drift = 20 * Math.sin(t * 0.021); castRays(S); }
    if (S.band < 0) paintSky(S.skyFb, t, S, 0, S.hz);
    else paintSky(S.skyFb, t, S, S.band * step, Math.min(S.hz, (S.band + 1) * step));
    S.band = (Math.max(0, S.band) + 1) % n;
    fb.copyFrom(S.skyFb);
  }

  function paintSky(fb, t, S, r0, r1) {
    if (r1 <= r0) return;
    const { cols } = fb, A = S.aspect, sun = S.sun, lut = SKY.lut, swell = 1 + S.music.level * 0.10, T = S.clouds, sub = S.skySub, W = S.W;
    const tone = S.tone;
    for (let r = r0, i = r0 * cols; r < r1; r++) for (let c = 0; c < cols; c++, i++) {
      for (let h = 0; h < 2; h++) {
        const y = (r + 0.25 + h * 0.5) * A, dx = c + 0.5 - sun.x, dy = y - sun.y, d = Math.sqrt(dx * dx + dy * dy);
        const k = SKY.index(y / S.hzY), g1 = Math.exp(-d / 27) * 0.78 * swell, g2 = Math.exp(-d / 85) * 0.26;
        // Away from the sun the evening is already deeper
        const q = 1 - tone * smooth(40, 210, d);
        let R = lut[k] * q, Gr = lut[k + 1] * q * (0.98 + 0.02 * q), B = lut[k + 2] * (0.25 + 0.75 * q);
        R += (1 - R) * (g1 + g2); Gr += (0.66 - Gr) * (g1 + g2 * 0.5); B += (0.28 - B) * (g1 + g2 * 0.25);
        const disc = smooth(sun.r + 0.9, sun.r - 0.9, d);
        if (disc > 0) { const e = 1 - d * d / (sun.r * sun.r) * 0.24; R += (1.0 - R) * disc; Gr += (0.22 + 0.72 * e - Gr) * disc; B += (-0.62 + 1.32 * e - B) * disc; }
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
    for (let sy = r0 * 3; sy < r1 * 3; sy++) for (let sx = 0, i = sy * sub.w, j = sy * T.w + o0; sx < sub.w; sx++, i++, j++) {
      const a = T.a[j] * (1 - f) + T.a[j + 1] * f;
      if (a < 0.02) continue;
      const u = T.a[j] * (1 - f) / a, v = 1 - u, q = 1 - tone * 0.75 * smooth(40, 210, Math.abs(sx / 2 - sun.x));
      sub.r[i] = (T.r[j] * u + T.r[j + 1] * v) * q; sub.g[i] = (T.g[j] * u + T.g[j + 1] * v) * q; sub.b[i] = (T.b[j] * u + T.b[j + 1] * v) * (0.3 + 0.7 * q); sub.a[i] = a;
    }
    sub.x0 = 0; sub.x1 = sub.w - 1; sub.y0 = r0 * 3; sub.y1 = r1 * 3 - 1;
    sub.resolve(fb, 0, 0, { ramp: 'cloud', fill: 0.94, ink: 1.09, grain: 0.26, density: 0.90 });
    // Rays, over sky and clouds alike
    for (let r = r0, i = r0 * cols; r < r1; r++) for (let c = 0; c < cols; c++, i++) {
      const dx = c + 0.5 - sun.x, dy = (r + 0.5) * A - sun.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < sun.r) continue;
      const p = (Math.atan2(dy, dx) / TAU + 1) * RAYS, k = p | 0, u = p - k, v = S.ray[k % RAYS] * (1 - u) + S.ray[(k + 1) % RAYS] * u;
      const e = (v - 0.42) * Math.exp(-d / 100) * smooth(sun.r - 2, sun.r + 5, d) * 0.60 * swell;
      if (e > 0) { fb.light(i, 1, 0.50, 0.22, e); }
      else { const q = 1 + e * 0.8; fb.br[i] *= q; fb.bg[i] *= q; fb.bb[i] *= q; fb.lr[i] *= q; fb.lg[i] *= q; fb.lb[i] *= q; }
    }
    // Hills in haze never move: lay their rows over the fresh sky
    const H = S.land;
    for (let i = Math.max(r0, S.landRow) * cols; i < r1 * cols; i++) if (H.cov[i] > 0 || H.lov[i] > 0) {
      fb.halves(i, H.br[i], H.bg[i], H.bb[i], H.cov[i], H.lr[i], H.lg[i], H.lb[i], H.lov[i]);
      if (H.gl[i]) fb.ink(i, H.gl[i], H.ir[i], H.ig[i], H.ib[i], H.ia[i], 0);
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
    const rows = S.rows - S.hz, n = rows * S.cols, M = S.mead = { rows, c: new Float32Array(n * 6), v: new Float32Array(n), dot: new Uint8Array(n), dc: new Float32Array(n * 3) }, sun = S.sun;
    const far = [0.93, 0.70, 0.36], mid = [0.50, 0.52, 0.20], near = [0.22, 0.34, 0.13], petals = [[1, 0.86, 0.30], [1, 0.96, 0.88], [1, 0.52, 0.60], [1, 0.70, 0.30]];
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < S.cols; c++, i++) {
      for (let h = 0; h < 2; h++) {
        const d = (r + 0.25 + h * 0.5) / rows, z = 1 / (0.10 + d), X = (c - sun.x) * z * 0.12;
        const tuft = Noise.fbm2(X * 1.1 + 3, z * 2.4, 3), patch = Noise.fbm2(X * 0.28 + 9, z * 0.8, 2);
        const a = smooth(0, 0.26, d), b = smooth(0.18, 0.95, d), path = Math.exp(-Math.pow((c - sun.x) / (16 + 46 * d), 2)) * (1 - 0.72 * d);
        const l = (0.82 + 0.42 * tuft + 0.22 * patch) * (1 - S.tone * 0.75 * smooth(30, 190, Math.abs(c - sun.x)));
        for (let k = 0; k < 3; k++) M.c[i * 6 + h * 3 + k] = clamp((lerp(lerp(far[k], mid[k], a), near[k], b) + path * [0.46, 0.25, 0.05][k]) * l, 0, 1);
      }
      const d = (r + 0.5) / rows, z = 1 / (0.10 + d), field = Noise.fbm2((c - sun.x) * z * 0.035 + 40, z * 0.9, 2), h = Noise.hash2(c * 3 + 1, r * 7 + 5);
      M.v[i] = Noise.hash2(c, r);
      if (h < (0.05 + 0.26 * smooth(-0.1, 0.5, field)) * (1 - d * 0.55) && d > 0.04) {
        const p = petals[(Noise.hash2(c, r + 99) * 4) | 0], q = 1 - S.tone * 0.8 * smooth(40, 200, Math.abs(c - sun.x));
        M.dot[i] = d < 0.25 ? 1 : d < 0.55 ? 2 : 3; for (let k = 0; k < 3; k++) M.dc[i * 3 + k] = p[k] * q;
      }
    }
  }

  // Wind over the meadow: travelling waves whose strength follows the gusts, about -0.2..1.4
  function gust(S, x, y) {
    const w = S.wind.x, a = 0.5 + 0.5 * Math.sin(x * 0.052 - y * 0.03 - S.t * 1.55 + S.bendNoise), b = 0.5 + 0.5 * Math.sin(x * 0.021 + y * 0.05 - S.t * 0.83);
    return a * a * b * (0.55 + Math.abs(w) * 1.3) + w * 0.45 + 0.05;
  }

  const LEAN = [G('|;!l'), G('|/;,'), G('//|,'), G('/╱/,')], BACK = G('\\╲\\.'), FLOWER = G('·∙•*');

  function meadow(fb, t, S) {
    const M = S.mead, { cols } = fb, C = M.c, stir = S.stir;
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
        const k = i * 6, l = 0.80 + 0.42 * w, v = M.v[i];
        fb.back(o, C[k] * l, C[k + 1] * l, C[k + 2] * l);
        fb.lr[o] = C[k + 3] * l; fb.lg[o] = C[k + 4] * l; fb.lb[o] = C[k + 5] * l;
        const q = M.dot[i];
        if (q) { const p = i * 3; fb.ink(o, FLOWER[q - (w > 0.8 && q > 1 ? 1 : 0)], M.dc[p] * 1.05, M.dc[p + 1] * 1.05, M.dc[p + 2] * 1.05, 1, 0.22); continue; }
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
    const sx = S.sun.x;
    S.pair = [
      { type: 'sun', x: sx - 45 * k, y0: H * 1.01, h: 77 * k, z: 5, lean: 0.10, r: 19 * k, face: 0.32, side: 1, seed: 2, flex: 0.07, v: 0, b: 0, tip: 0 },
      { type: 'sun', x: sx + 42 * k, y0: H * 1.01, h: 64 * k, z: 5, lean: -0.13, r: 16 * k, face: -0.36, side: -1, seed: 6, flex: 0.08, v: 0, b: 0, tip: 0 }
    ];
    const small = S.wide ? [[-76, 40, 8], [70, 36, 7.5], [84, 47, 9], [-91, 31, 6.5], [6, 27, 5.5]] : [[-44, 32, 6], [46, 34, 6]];
    small.forEach(([dx, h, r], i) => { const x = sx + dx * k; if (x < S.W + 4 && !hidden(x)) S.pair.push({ type: 'sun', x, y0: H * 0.97, h: h * k, z: 2.5, lean: (i & 1 ? -0.1 : 0.12), r: r * k, face: dx < 0 ? 0.4 : -0.4, side: dx < 0 ? 1 : -1, seed: i * 3 + 1, flex: 0.10, v: 0, b: 0, tip: 0 }); });
    out.push(...S.pair);
    return out.sort((a, b) => a.z - b.z);
  }

  /* Plants are drawn back to front, so they need no depth test: this writes a
     sample straight into their buffer, several times faster than sub.plot().
     Only the highest row is remembered; everything below it is in use anyway. */
  function makePut(S) {
    const { r: R, g: Gr, b: B, a: A, w, h } = S.plantSub, ky = 3 / S.aspect;
    let top = h;
    S.put = (x, y, r, g, b, a) => {
      const sx = Math.floor(x * 2), sy = Math.floor(y * ky);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;
      const i = sy * w + sx, had = A[i];
      if (a >= 1 || had <= 0) { R[i] = r; Gr[i] = g; B[i] = b; A[i] = a; }
      else { R[i] += (r - R[i]) * a; Gr[i] += (g - Gr[i]) * a; B[i] += (b - B[i]) * a; A[i] = had + (1 - had) * a; }
      if (sy < top) top = sy;
    };
    S.wipe = () => { A.fill(0, top * w); top = h; };
    S.topRow = () => clamp(Math.floor(top / 3), 0, S.rows - 1);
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
    if (S.turn & 1 || S.turn < 2) drawPlants(t, S);
    if (!(S.turn & 1)) settle(S);
    // Lay them over the scene. Most of these cells are solid, which is a plain copy
    const p = S.plantFb;
    for (let i = S.plantRow * fb.cols; i < p.n; i++) {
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
  function settle(S) {
    const { r: R, g: Gr, b: B, a: A, w, atlas } = S.plantSub, fb = S.plantFb, { cols, rows } = fb, ramp = atlas.ramps.foliage, hash = S.hash, top = S.topRow();
    fb.cov.fill(0); fb.lov.fill(0);
    S.plantRow = top;
    for (let y = top, d = top * cols; y < rows; y++) for (let x = 0, i = y * 3 * w; x < cols; x++, d++, i += 2) {
      // Six samples: two for the upper half, two shared, two for the lower half
      const j = i + w, k = j + w, a0 = A[i], a1 = A[i + 1], a2 = A[j], a3 = A[j + 1], a4 = A[k], a5 = A[k + 1], am = (a2 + a3) * 0.5, ua = a0 + a1 + am, la = a4 + a5 + am, sa = ua + la;
      if (sa < 0.12) continue;
      const r0 = R[i] * a0, r1 = R[i + 1] * a1, r2 = R[j] * a2, r3 = R[j + 1] * a3, r4 = R[k] * a4, r5 = R[k + 1] * a5;
      const g0 = Gr[i] * a0, g1 = Gr[i + 1] * a1, g2 = Gr[j] * a2, g3 = Gr[j + 1] * a3, g4 = Gr[k] * a4, g5 = Gr[k + 1] * a5;
      const b0 = B[i] * a0, b1 = B[i + 1] * a1, b2 = B[j] * a2, b3 = B[j + 1] * a3, b4 = B[k] * a4, b5 = B[k + 1] * a5;
      const rm = (r2 + r3) * 0.5, gm = (g2 + g3) * 0.5, bm = (b2 + b3) * 0.5, ur = r0 + r1 + rm, ug = g0 + g1 + gm, ub = b0 + b1 + bm, lr = r4 + r5 + rm, lg = g4 + g5 + gm, lb = b4 + b5 + bm;
      const r = (ur + lr) / sa, g = (ug + lg) / sa, b = (ub + lb) / sa;
      if (ua > 0.05) { const u = 0.90 / ua; fb.br[d] = ur * u; fb.bg[d] = ug * u; fb.bb[d] = ub * u; fb.cov[d] = Math.min(1, ua * 0.35); }
      if (la > 0.05) { const u = 0.90 / la; fb.lr[d] = lr * u; fb.lg[d] = lg * u; fb.lb[d] = lb * u; fb.lov[d] = Math.min(1, la * 0.35); }
      const l0 = Math.sqrt((r0 * 0.35 + g0 * 0.5 + b0 * 0.15) * a0), l1 = Math.sqrt((r1 * 0.35 + g1 * 0.5 + b1 * 0.15) * a1), l2 = Math.sqrt((r2 * 0.35 + g2 * 0.5 + b2 * 0.15) * a2);
      const l3 = Math.sqrt((r3 * 0.35 + g3 * 0.5 + b3 * 0.15) * a3), l4 = Math.sqrt((r4 * 0.35 + g4 * 0.5 + b4 * 0.15) * a4), l5 = Math.sqrt((r5 * 0.35 + g5 * 0.5 + b5 * 0.15) * a5);
      const mx = Math.max(l0, l1, l2, l3, l4, l5), mn = Math.min(l0, l1, l2, l3, l4, l5), h = hash[d];
      if (mx - mn < 0.13) fb.gl[d] = ramp[((clamp((mx + mn) * 0.5 * (0.92 + 0.16 * h), 0, 1) * 63) | 0) * 4 + ((h * 4) & 3)];
      else { const s = 0.65 + 0.35 / Math.max(mx, 0.3); fb.gl[d] = atlas.shape(l0 * s, l1 * s, l2 * s, l3 * s, l4 * s, l5 * s); }
      fb.ir[d] = Math.min(1.2, r * 1.16 + 0.02); fb.ig[d] = Math.min(1.2, g * 1.16 + 0.02); fb.ib[d] = Math.min(1.2, b * 1.16 + 0.02); fb.ia[d] = Math.min(1, sa * 0.28);
    }
  }

  function drawPlants(t, S) {
    S.wipe();
    const put = S.put, sun = S.sun, mx = S.mx, my = S.my, stir = S.stir, P = [0, 0];
    for (const q of S.plants) {
      const near = Math.exp(-Math.pow((q.x - sun.x) / 66, 2)), h = q.h;
      let b;
      if (q.type === 'sun') b = q.b;
      else {
        const w = gust(S, q.x + q.seed, q.z * 9) + 0.12 * Math.sin(t * 2.3 + q.seed * 9);
        b = h * (q.lean + w * q.flex * 1.5);
        // Part around the cursor: strongest where it brushes the stem
        if (stir > 0.02) { const dx = q.x + b - mx, dy = Math.max(0, q.y0 - h * 1.15 - my) , e = Math.exp(-dx * dx / 340 - dy * dy / 90) * stir; if (e > 0.01) b = lerp(b, dx / (Math.abs(dx) + 2.5) * h * 0.95, Math.min(1, e * 1.25)); }
        b = clamp(b, -h * 0.95, h * 0.95);
      }
      const drop = 0.32 * b * b / h, at = s => { P[0] = q.x + b * s * s; P[1] = q.y0 - (h - drop * s) * s; };
      if (q.type === 'blade') {
        // Dark at the root, honey at the tip where the light comes through
        const n = Math.ceil(h * 1.5), glow = (0.35 + 0.95 * near) * lerp(0.16, 1, Math.min(1, q.dark * 2)), tone = 1 - S.tone * 0.7 * smooth(50, 190, Math.abs(q.x - sun.x));
        for (let i = 0; i <= n; i++) {
          const s = i / n, wd = q.w * (1 - s * 0.85), e = s * s * glow, a = S.wide ? 1 : smooth(0, 0.45, s); at(s);   // on phones the roots melt into the field below
          const r = (lerp(0.035, 0.40, q.dark) * (0.55 + s * 0.6) + e * 0.60) * tone, g = (lerp(0.095, 0.46, q.dark) * (0.55 + s * 0.6) + e * 0.45) * tone, c = (lerp(0.085, 0.17, q.dark) * (0.6 + s * 0.4) + e * 0.08) * tone;
          put(P[0], P[1], r, g, c, a);
          if (wd > 0.4) put(P[0] + 0.5, P[1], r * 0.82, g * 0.82, c * 0.9, a);
          if (wd > 0.8) put(P[0] - 0.5, P[1], r * 1.12, g * 1.1, c, a);
        }
      } else if (q.type === 'daisy') {
        const n = Math.ceil(h * 1.5), sh = q.dark * 0.5;
        for (let i = 0; i <= n; i++) { const s = i / n; at(s); put(P[0], P[1], 0.18 * sh + 0.10 + near * s * 0.3, 0.30 * sh + 0.16 + near * s * 0.24, 0.11, 1); }
        at(1);
        const r = q.r, ky = 3 / S.aspect, X = P[0], Y = P[1], pet = q.c ? [1, 0.50, 0.62] : [1, 0.95, 0.88], l = 0.80 + 0.30 * near;
        for (let j = Math.floor((Y - r) * ky); j <= (Y + r) * ky; j++) for (let i = Math.floor((X - r) * 2); i <= (X + r) * 2; i++) {
          const u = ((i + 0.5) / 2 - X) / r, v = ((j + 0.5) / ky - Y) / r * 1.18, d = Math.sqrt(u * u + v * v);
          if (d > 1) continue;
          if (d < 0.36) put((i + 0.5) / 2, (j + 0.5) / ky, 1, 0.72 - d * 0.5, 0.12, 1);
          else if (r < 2.4 * S.k || Math.cos(Math.atan2(v, u) * 9 + q.seed) > d * 1.5 - 1.25) { const e = l * (0.80 + 0.28 * d - 0.16 * v); put((i + 0.5) / 2, (j + 0.5) / ky, pet[0] * e, pet[1] * e, pet[2] * e, 1); }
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

  /* ---------- Things that fly ---------- */

  function flock(fb, t, S) {
    const F = S.flock;
    if (!F.on) return;
    const sub = S.sub.clear(), k = S.k;
    for (const b of F.birds) {
      // A real beat: fast down, slower up, the hand of the wing trailing the arm
      const p = t * b.rate + b.phase, arm = Math.sin(p) * 0.85 + 0.12, hand = Math.sin(p - 0.9) * 1.05 - 0.10, sz = b.size * k;
      const x = F.x + b.dx * k + Math.sin(t * 0.7 + b.phase) * 0.8, y = F.y + b.dy * k + Math.sin(t * 0.9 + b.phase * 2) * 0.7 - arm * 0.35;
      const r = 0.29, g = 0.17, c = 0.30, a = 0.92;
      for (const s of [-1, 1]) {
        const ex = x + s * Math.cos(arm) * sz * 0.52, ey = y - Math.sin(arm) * sz * 0.52, hx = ex + s * Math.cos(hand) * sz * 0.62, hy = ey - Math.sin(hand) * sz * 0.62;
        sub.line(x, y, 0, ex, ey, 0, r, g, c, a); sub.line(x, y + 0.5, 0, ex, ey + 0.4, 0, r, g, c, a * 0.8); sub.line(ex, ey, 0, hx, hy, 0, r, g, c, a * 0.85);
      }
      sub.line(x - F.dir * sz * 0.34, y + 0.2, 1, x + F.dir * sz * 0.36, y, 1, r, g, c, 1);
    }
    sub.resolve(fb, 0, 0, { fill: 0.80, ink: 0.95, ramp: 'standard' });
  }

  function updateFlock(S) {
    const F = S.flock, R = S.rand;
    if (!F.on) {
      if ((F.wait -= S.dt) > 0) return;
      F.on = true; F.dir = R() < 0.5 ? 1 : -1; F.x = F.dir > 0 ? -30 : S.W + 30; F.y = S.hzY * (0.16 + R() * 0.24); F.rise = (R() - 0.6) * 1.2;
      F.birds = Array.from({ length: 9 }, (_, i) => { const n = Math.ceil(i / 2), s = i % 2 ? 1 : -1; return { dx: -F.dir * n * (9.5 + R() * 2), dy: s * n * (4.4 + R() * 1.2), size: 4.6 + R() * 0.8, rate: 6.6 + R() * 0.7, phase: -n * 0.75 + R() * 0.4 }; });
    }
    F.x += F.dir * 11.5 * S.k * S.dt; F.y += F.rise * S.dt;
    if (F.x < -80 || F.x > S.W + 80) { F.on = false; F.wait = 14 + R() * 16; }
  }

  // Butterflies wander between the flowers and are curious about a calm cursor
  function updateButterflies(S) {
    const P = S.pointer, dt = S.dt, t = S.t, k = S.k;
    S.flies.forEach((b, i) => {
      const home = S.pair[i % 2], hx = (home.hx || home.x) + Math.sin(t * 0.31 + b.seed) * 26 * k, hy = (home.hy || home.y0 - home.h) - 6 + Math.sin(t * 0.47 + b.seed * 2) * 15 * k;
      let tx = hx, ty = hy;
      if (P.active && P.idle < 12) { const a = t * 0.6 + i * Math.PI, d = 13 * k; tx = P.x + Math.cos(a) * d; ty = P.y * S.aspect + Math.sin(a) * d * 0.7 - 3; }
      const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1, pull = Math.min(d * 0.9, 26 * k);
      b.vx += (dx / d * pull - b.vx * 1.1) * dt * 1.6; b.vy += (dy / d * pull - b.vy * 1.1) * dt * 1.6;
      // A quick hand scares them
      if (P.active && P.speed > 70) { const ex = b.x - P.x, ey = b.y - P.y * S.aspect, e = Math.hypot(ex, ey) || 1; if (e < 22) { b.vx += ex / e * 150 * dt; b.vy += ey / e * 150 * dt; } }
      b.vx += Noise.noise2(t * 1.3, b.seed) * 60 * dt * k; b.vy += Noise.noise2(t * 1.5, b.seed + 20) * 75 * dt * k;
      b.beat += dt * (11 + Math.min(9, Math.hypot(b.vx, b.vy) * 0.35));
      b.x = clamp(b.x + b.vx * dt, 3, S.W - 3); b.y = clamp(b.y + (b.vy - Math.cos(b.beat) * 5) * dt, 6, S.H - 8);
      b.tilt += (clamp(b.vx * 0.02, -0.5, 0.5) - b.tilt) * damp(4, dt);
    });
  }

  /* A wing outline in polar form: a long fore wing swept up, a rounder hind wing
     below, and a notch between them. a is the angle above the horizontal. */
  const wing = a => Math.max(1.34 * Math.pow(Math.max(0, Math.cos(1.9 * (a - 0.66))), 0.55), 0.94 * Math.pow(Math.max(0, Math.cos(1.9 * (a + 0.76))), 0.55));

  function butterflies(fb, t, S) {
    const sub = S.sub.clear(), ky = 3 / S.aspect;
    for (const b of S.flies) {
      const open = 0.34 + 0.66 * Math.abs(Math.sin(b.beat * 0.5)), ca = Math.cos(b.tilt), sa = Math.sin(b.tilt), k = 6.2 * Math.max(0.68, S.k), c = b.c, rad = k * 1.5;
      for (let j = Math.floor((b.y - rad) * ky); j <= (b.y + rad) * ky; j++) for (let i = Math.floor((b.x - rad) * 2); i <= (b.x + rad) * 2; i++) {
        const px = (i + 0.5) / 2, py = (j + 0.5) / ky, dx = (px - b.x) / k, dy = (py - b.y) / k;
        // Wings close upward, so a beat turns the open shape into a narrow V
        const u = Math.abs(dx * ca + dy * sa) / open, v = -(dy * ca - dx * sa) - (1 - open) * u * 0.55, d = Math.hypot(u, v), r = wing(Math.atan2(v, u));
        if (d > r || r < 0.1) continue;
        const f = d / r, rim = smooth(0.74, 0.90, f), spot = v > 0 && f > 0.52 && f < 0.70 ? 0.45 : 0, l = (v > 0 ? 1.08 : 0.86) * (0.72 + 0.30 * f) * (0.78 + 0.28 * open);
        sub.plot(px, py, 1, lerp(lerp(c[0] * l, 1, spot), c[0] * 0.24, rim), lerp(lerp(c[1] * l, 0.96, spot), c[1] * 0.16, rim), lerp(lerp(c[2] * l, 0.88, spot), c[2] * 0.26, rim), 1, 0.10 * (1 - rim));
      }
      sub.line(b.x + sa * k * 0.62, b.y - ca * k * 0.62, 2, b.x - sa * k * 0.55, b.y + ca * k * 0.55, 2, 0.16, 0.08, 0.12, 1);
      for (const s of [-1, 1]) sub.line(b.x + sa * k * 0.6, b.y - ca * k * 0.6, 2, b.x + (s * 0.34 * ca + sa * 1.15) * k, b.y + (s * 0.34 * sa - ca * 1.15) * k, 2, 0.20, 0.10, 0.14, 0.8);
    }
    sub.resolve(fb, 0, 0, { fill: 0.92, ink: 1.12, ramp: 'petal' });
  }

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
        const fade = smooth(0, 1.4, p.age) * smooth(p.life, p.life - 2.2, p.age), c = p.color, x = p.x, y = p.y;
        if (p.depth === 0) {
          // Bokeh: flat disc, slightly brighter rim
          const r = p.size * S.k, r1 = Math.min(fb.rows - 1, Math.ceil(y + r / S.aspect));
          for (let q = Math.max(0, Math.floor(y - r / S.aspect)); q <= r1; q++) for (let k = Math.max(0, Math.floor(x - r)); k <= Math.min(fb.cols - 1, x + r); k++) {
            const d = Math.hypot(k + 0.5 - x, (q + 0.5 - y) * S.aspect) / r;
            if (d < 1) fb.light(q * fb.cols + k, c[0], c[1], c[2], p.alpha * fade * (0.62 + 0.5 * d * d) * smooth(1, 0.80, d) * (1 + p.b));
          }
          return;
        }
        const q = Math.floor(x), r = Math.floor(y);
        if (!fb.inside(q, r)) return;
        const tw = 0.75 + 0.35 * Math.sin(p.age * 2.1 + p.phase * 3), i = r * fb.cols + q;
        if (p.depth === 1) { fb.ink(i, MOTE[p.b > 0.3 || p.seed > 0.8 ? 2 : p.seed > 0.4 ? 1 : 0], c[0], c[1], c[2], p.alpha * fade * tw, 0.7 + p.b * 1.2); return; }
        fb.ink(i, SEED[p.seed > 0.35 ? 0 : 1], c[0], c[1], c[2], p.alpha * fade, 0.22 + Math.max(0, p.b) * 0.22);
        if (r + 1 < fb.rows) fb.ink(i + fb.cols, STALK, c[0] * 0.85, c[1] * 0.75, c[2] * 0.6, p.alpha * fade * 0.8, 0.1);
      }
    }, S);
  }
  const STALK = glyph("'");

  /* ---------- Lens flare: one thin line of light and three faint ghosts ---------- */

  function flare(fb, t, S) {
    const sun = S.sun, A = S.aspect, k = (0.85 + 0.15 * Math.sin(t * 0.5) + S.music.level * 0.3) * S.open, r = Math.floor(sun.y / A), len = 105 * S.k;
    for (let q = -1; q <= 1; q++) { const w = q ? 0.05 : 0.20; if (r + q >= 0) for (let c = Math.max(0, Math.floor(sun.x - len)); c < Math.min(fb.cols, sun.x + len); c++) { const d = 1 - Math.abs(c - sun.x) / len; fb.light((r + q) * fb.cols + c, 1, 0.74, 0.46, d * d * w * k); } }
    const gx = S.W * (S.wide ? 0.62 : 0.5) - sun.x, gy = S.H * 0.62 - sun.y;
    for (const [f, rad, a, cr, cg, cb] of [[0.75, 4.5, 0.13, 1, 0.62, 0.40], [1.25, 8, 0.07, 1, 0.50, 0.55], [1.9, 3, 0.15, 0.75, 0.85, 0.55]]) {
      const x = sun.x + gx * f, y = sun.y + gy * f, R = rad * S.k;
      for (let q = Math.max(0, Math.floor((y - R) / A)); q <= Math.min(fb.rows - 1, (y + R) / A); q++) for (let c = Math.max(0, Math.floor(x - R)); c <= Math.min(fb.cols - 1, x + R); c++) {
        const d = Math.hypot(c + 0.5 - x, (q + 0.5) * A - y) / R; if (d < 1) fb.light(q * fb.cols + c, cr, cg, cb, a * k * (0.45 + 0.7 * d * d) * smooth(1, 0.88, d));
      }
    }
  }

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
      S.clouds = paintClouds(S); bakeLand(S); bakeMeadow(S);
      S.skyFb = new FrameBuffer(S.cols, S.rows, S.atlas).clear(true); S.skySub = new SubBuffer(S.cols, S.rows, S.atlas); S.band = -1; S.turn = -1;
      S.plantFb = new FrameBuffer(S.cols, S.rows, S.atlas); S.plantSub = new SubBuffer(S.cols, S.rows, S.atlas); S.plantRow = 0;
      S.hash = new Float32Array(S.cols * S.rows).map((_, i) => Noise.hash2(i % S.cols, (i / S.cols) | 0));
      S.head = bakeHead(); makePut(S); S.plants = makePlants(S);
      S.motes = makeMotes(S).fill(60);
      S.motes.pool.forEach(p => { if (p.on) { p.y = S.rows * (0.25 + S.rand() * 0.7); p.age = S.rand() * 7; } });
      S.flock = { on: false, wait: 3 };
      S.flies = [{ c: [1, 0.46, 0.30], seed: 1 }, { c: [0.52, 0.66, 1], seed: 7 }].map((b, i) => Object.assign(b, { x: S.sun.x + (i ? 24 : -22) * S.k, y: S.hzY * 0.8, vx: 0, vy: 0, beat: i * 2, tilt: 0 }));
      S.mx = -99; S.my = -99; S.stir = 0;
    },

    update(S) {
      const P = S.pointer, dt = S.dt, t = S.t;
      S.bendNoise = 1.2 * Noise.noise2(t * 0.12, 4);
      if (P.active) { if (S.stir < 0.02) { S.mx = P.x; S.my = P.y * S.aspect; } const k = damp(9, dt); S.mx += (P.x - S.mx) * k; S.my += (P.y * S.aspect - S.my) * k; }
      S.stir += ((P.active ? 0.62 + Math.min(0.5, P.speed / 160) : 0) - S.stir) * damp(P.active ? 5 : 1.6, dt);
      // Big flowers have weight: a damped spring instead of following the wind at once
      for (const q of S.pair) {
        let want = q.h * (q.lean + gust(S, q.x, 20) * q.flex * 1.2);
        const dx = q.x + q.b - S.mx, dy = Math.max(0, q.y0 - q.h - q.r - S.my), e = Math.exp(-dx * dx / 420 - dy * dy / 120) * S.stir;
        want += dx / (Math.abs(dx) + 4) * e * q.h * 0.24;
        q.v += ((want - q.b) * 11 - q.v * 3.2) * dt; q.b += q.v * dt;
      }
      updateFlock(S); updateButterflies(S); S.motes.update(dt);
    },

    // A breath on a dandelion: a puff of seeds that slows down and drifts off
    click(S, x, y) {
      for (let i = 0; i < 32; i++) {
        const a = i / 32 * TAU + S.rand() * 0.3, v = 9 + S.rand() * 20;
        S.motes.spawn({ layer: 'close', depth: 2, wind: 1.4, alpha: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v / S.aspect - 3, a: -0.5 - S.rand() * 1.4, age: 1, life: 7 + S.rand() * 5, color: [1, 0.93, 0.78], b: 0 });   // many seeds close together: their glow adds up
      }
      S.wind.gust((S.rand() < 0.5 ? -1 : 1) * 0.55, 1.6);
    },

    layers: [
      { name: 'sky', draw: sky },
      { name: 'flare', draw: flare },
      { name: 'flock', draw: flock },
      { name: 'bokeh', draw(fb, t, S) { S.motes.draw(fb, ['far']); } },
      { name: 'plants', draw: plants },
      { name: 'butterflies', draw: butterflies },
      { name: 'motes', draw(fb, t, S) { S.motes.draw(fb, ['mid', 'close']); } }
    ]
  });
})();
