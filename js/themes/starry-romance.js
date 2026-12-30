/* ========================================
   THEME / STARRY ROMANCE

   A clear night over still water. Two luminous jellyfish, one teal and one
   rose, dance in the sky: they swim by contracting their bells, lean towards
   each other, and now and then their tentacles meet and a heart of light
   forms between them. Down on the lake a small boat with two people and a
   lantern watches them. A click on the boat lets a lantern rise; clicks on
   stars tie them into constellations.

   Nearly everything that shines is drawn into a Light buffer: real additive
   light at 2x3 samples per character, spread over neighbouring samples so
   that slow movement is smooth instead of hopping from cell to cell.
   ======================================== */

(function () {
  const { Noise, Color, SubBuffer, FrameBuffer, Field, smooth, clamp, lerp, damp, glyph } = WOL;
  const TAU = Math.PI * 2;
  const G = s => Array.from(s).map(glyph);

  /* ---------- Additive light ---------- */

  class Light {
    constructor(S) {
      this.w = S.cols * 2; this.h = S.rows * 3; this.ky = 3 / S.aspect;
      const n = this.w * this.h;
      this.r = new Float32Array(n); this.g = new Float32Array(n); this.b = new Float32Array(n);
      this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1; this.y1 = -1;
    }
    clear() {
      for (let y = this.y0; y <= this.y1; y++) {
        const s = y * this.w + this.x0, e = y * this.w + this.x1 + 1;
        this.r.fill(0, s, e); this.g.fill(0, s, e); this.b.fill(0, s, e);
      }
      this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1; this.y1 = -1;
      return this;
    }
    // One point of light at (x, y) in square units, shared by four samples
    dot(x, y, r, g, b) {
      const fx = x * 2 - 0.5, fy = y * this.ky - 0.5, ix = Math.floor(fx), iy = Math.floor(fy);
      if (ix < 0 || iy < 0 || ix >= this.w - 1 || iy >= this.h - 1) return;
      const u = fx - ix, v = fy - iy, i = iy * this.w + ix, j = i + this.w;
      const a = (1 - u) * (1 - v), c = u * (1 - v), d = (1 - u) * v, e = u * v;
      const R = this.r, Gr = this.g, B = this.b;
      R[i] += r * a; R[i + 1] += r * c; R[j] += r * d; R[j + 1] += r * e;
      Gr[i] += g * a; Gr[i + 1] += g * c; Gr[j] += g * d; Gr[j + 1] += g * e;
      B[i] += b * a; B[i + 1] += b * c; B[j] += b * d; B[j + 1] += b * e;
      if (ix < this.x0) this.x0 = ix; if (ix + 1 > this.x1) this.x1 = ix + 1;
      if (iy < this.y0) this.y0 = iy; if (iy + 1 > this.y1) this.y1 = iy + 1;
    }
    // How much light is there already
    at(x, y) {
      const ix = Math.round(x * 2 - 0.5), iy = Math.round(y * this.ky - 0.5);
      if (ix < 1 || iy < 1 || ix >= this.w - 1 || iy >= this.h - 1) return 0;
      const i = iy * this.w + ix, G = this.g, B = this.b;
      return G[i] + B[i] + G[i - 1] + B[i - 1] + G[i + 1] + B[i + 1] + G[i - this.w] + B[i - this.w] + G[i + this.w] + B[i + this.w];
    }
    line(x0, y0, x1, y1, r, g, b, e0, e1) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0) * 2, Math.abs(y1 - y0) * this.ky)));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, e = e0 + (e1 - e0) * t;
        this.dot(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r * e, g * e, b * e);
      }
    }
    /* Light -> colour and opacity, straight into characters. Strong light saturates
       towards white, as in a photograph. Most cells in the box are dark: skip them first. */
    resolve(fb, o) {
      if (this.x1 < 0) return;
      const { r: R, g: Gr, b: B, w } = this, atlas = fb.atlas, ramp = atlas.ramps[o.ramp], { fill, ink, glow, bloom, grain } = o;
      const c0 = this.x0 >> 1, c1 = Math.min(fb.cols - 1, this.x1 >> 1), r1 = Math.min(fb.rows - 1, Math.floor(this.y1 / 3));
      for (let y = Math.floor(this.y0 / 3); y <= r1; y++) for (let x = c0, i = y * 3 * w + c0 * 2, d = y * fb.cols + c0; x <= c1; x++, i += 2, d++) {
        const j = i + w, k = j + w;
        if (Gr[i] + Gr[i + 1] + Gr[j] + Gr[j + 1] + Gr[k] + Gr[k + 1] + B[i] + B[i + 1] + B[j] + B[j + 1] + B[k] + B[k + 1] < 0.02) continue;
        let ua = 0, ur = 0, ug = 0, ub = 0, la = 0, lr = 0, lg = 0, lb = 0, mx = 0, mn = 1, eg = 0;
        for (let n = 0; n < 6; n++) {
          const p = (n < 2 ? i : n < 4 ? j : k) + (n & 1), r = R[p], g = Gr[p], b = B[p], m = r > g ? (r > b ? r : b) : (g > b ? g : b);
          let l = 0;
          if (m >= 0.012) {
            const v = m * 1.5, a = 1 - 1 / (1 + v + v * v * 0.5), white = m > 0.9 ? Math.min(0.75, (m - 0.9) * 0.34) : 0, q = (1 - white) / m;
            const sr = r * q + white, sg = g * q + white, sb = b * q + white, up = n < 2 ? a : n < 4 ? a * 0.5 : 0, lo = a - up;
            ua += up; ur += sr * up; ug += sg * up; ub += sb * up; la += lo; lr += sr * lo; lg += sg * lo; lb += sb * lo;
            l = Math.sqrt(sr * 0.35 + sg * 0.5 + sb * 0.15) * a;
            if (a > eg) eg = a;
          }
          SIX[n] = l; if (l > mx) mx = l; if (l < mn) mn = l;
        }
        const sa = ua + la;
        if (sa < 0.12) continue;
        const h = Noise.hash2(x, y), u = ua > 0.05 ? fill / ua : 0, v = la > 0.05 ? fill / la : 0;
        fb.halves(d, ur * u, ug * u, ub * u, Math.min(1, ua * 0.35), lr * v, lg * v, lb * v, Math.min(1, la * 0.35));
        let g;
        if (mx - mn < 0.13) g = ramp[((clamp((mx + mn) * 0.5 * (1 - grain + 2 * grain * h), 0, 1) * 63) | 0) * 4 + ((h * 4) & 3)];
        else { const e = 0.65 + 0.35 / Math.max(mx, 0.3); g = atlas.shape(SIX[0] * e, SIX[1] * e, SIX[2] * e, SIX[3] * e, SIX[4] * e, SIX[5] * e); }
        const e = ink / sa;
        fb.ink(d, g, Math.min(1.2, (ur + lr) * e + 0.02), Math.min(1.2, (ug + lg) * e + 0.02), Math.min(1.2, (ub + lb) * e + 0.02), Math.min(1, sa * 0.28), glow + bloom * eg * eg);
      }
    }
  }
  const SIX = new Float32Array(6);

  /* ---------- Sky: colour, Milky Way, stars ---------- */

  const NIGHT = Color.ramp([[0, '#04051a'], [0.34, '#090d2e'], [0.62, '#141544'], [0.82, '#2c2058'], [0.94, '#5a2f63'], [1, '#8d4a68']]);
  const TINTS = ['#9db8ff', '#c6d6ff', '#ffffff', '#ffffff', '#fff0d2', '#ffd9a8', '#ffc3cf'].map(Color.hex);

  /* The whole sky as a picture somewhat larger than the screen, so it can turn
     and shift behind everything. The band is fbm density with dust cut out. */
  function paintSky(S) {
    const pad = 30, w = Math.ceil(S.W + pad * 2), h = Math.ceil(S.hzY + pad * 2), px = new Float32Array(w * h * 3), den = new Float32Array(w * h);
    const ax = S.W * 0.36, ay = S.hzY, ang = S.layout.wide ? -0.78 : -1.05, ca = Math.cos(ang), sa = Math.sin(ang), wide = S.H * 0.15;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const X = x - pad, Y = y - pad;
      const along = (X - ax) * ca + (Y - ay) * sa;
      const warp = Noise.fbm2(X * 0.011 + 4, Y * 0.011, 3) * 15;
      const across = -(X - ax) * sa + (Y - ay) * ca + warp;
      const d = across / wide, band = Math.exp(-d * d * 1.25);
      const cloud = 0.5 + 0.5 * Noise.fbm2(X * 0.028, Y * 0.028 + 9, 5);
      const dust = smooth(0.34, 1.02, Noise.ridged2(along * 0.010 + 2.3, across * 0.030 + 1.7, 3)) * Math.exp(-d * d * 2.6);
      const core = Math.exp(-d * d * 5) * (0.5 + 0.5 * smooth(-0.35, 0.5, Noise.noise2(along * 0.012, 3)));
      const glow = band * (0.25 + 0.95 * cloud * cloud) * (1 - dust * 0.82);
      const k = NIGHT.index(clamp(Y / S.hzY, 0, 1)), L = NIGHT.lut;
      const rose = smooth(-0.1, 0.55, Noise.fbm2(X * 0.016 + 40, Y * 0.016, 3)) * band;
      const blue = smooth(0, 0.6, Noise.fbm2(X * 0.013 - 20, Y * 0.013 + 7, 3));
      px[i * 3] = L[k] * (1 - dust * 0.3) + glow * 0.20 + core * cloud * 0.17 * (1 - dust) + rose * 0.12;
      px[i * 3 + 1] = L[k + 1] * (1 - dust * 0.3) + glow * 0.18 + core * cloud * 0.12 * (1 - dust) + rose * 0.02 + blue * 0.02;
      px[i * 3 + 2] = L[k + 2] * (1 - dust * 0.25) + glow * 0.33 + core * cloud * 0.10 * (1 - dust) + rose * 0.11 + blue * 0.07;
      den[i] = glow * 1.1 + core * 0.5 * (1 - dust);
    }
    return { pad, w, h, px, den };
  }

  function makeStars(S) {
    const R = S.rand, sky = S.skyTex, place = () => [R() * (S.W + 40) - 20, R() * (S.hzY + 26) - 24];
    // Thousands of faint ones, crowded where the band is dense
    S.dust = [];
    const want = Math.round(S.W * S.hzY / 9);
    for (let tries = 0; S.dust.length < want && tries < want * 12; tries++) {
      const [x, y] = place(), i = Math.floor(y + sky.pad) * sky.w + Math.floor(x + sky.pad);
      if (R() > 0.07 + sky.den[i] * 1.15) continue;
      const c = TINTS[(R() * TINTS.length) | 0], b = 0.13 + 0.3 * Math.pow(R(), 3) + sky.den[i] * 0.16;
      S.dust.push({ x, y, b, r: c[0], g: c[1], c: c[2] });
    }
    // Real magnitudes: for every bright star there are many dim ones
    S.stars = [];
    const count = Math.round(S.W * S.hzY / 78);
    for (let i = 0; i < count; i++) {
      const [x, y] = place(), b = Math.min(1.6, 0.19 * Math.pow((i + 0.6) / count, -0.47));
      S.stars.push({ hx: x, hy: y, x, y, b, c: TINTS[(R() * TINTS.length) | 0], seed: R() * 900, rate: 0.5 + R() * 1.6, depth: 0.4 + Math.min(1, b) * 0.9, lit: 0, near: [], slot: -1, tw: 1, flash: 0, hold: 0, links: 0, born: 1 });
    }
    // Neighbours, for the constellation lines
    const pick = S.stars.filter(s => s.b > 0.27);
    pick.forEach((s, i) => {
      s.near = pick.map((q, j) => [Math.hypot(q.hx - s.hx, q.hy - s.hy), q, j]).filter(d => d[2] !== i && d[0] < 34)
        .sort((a, b) => a[0] - b[0]).slice(0, 2).map(d => d[1]);
    });
    S.pick = pick;
    S.edges = [];
    for (const s of pick) for (const q of s.near) if (!S.edges.some(e => e[0] === q && e[1] === s)) S.edges.push([s, q]);
  }

  // Sky coordinates -> screen: a slow turn about a pole, plus parallax
  function toScreen(S, x, y, depth, out) {
    const dx = x - S.poleX, dy = y - S.poleY;
    out[0] = S.poleX + dx * S.turnC - dy * S.turnS + S.parX * depth;
    out[1] = S.poleY + dx * S.turnS + dy * S.turnC + S.parY * depth;
    return out;
  }

  const FINE = [G("'`'"), G('·∙·'), G('.,.')];      // upper, middle, lower third of a cell

  /* The sky is opaque and slow, so it lives in its own buffer and one fifth of
     its rows is refreshed per frame. Copying it over is far cheaper than a blit. */
  function sky(fb, t, S) {
    const n = 5, from = S.band < 0 ? 0 : S.band, step = Math.ceil(S.hz / n);
    if (S.band < 0) { S.band = 0; drawSky(S.skyFb, t, S, 0, S.hz); } else drawSky(S.skyFb, t, S, from * step, Math.min(S.hz, (from + 1) * step));
    S.band = (S.band + 1) % n;
    fb.copyFrom(S.skyFb);
  }

  function drawSky(fb, t, S, r0, r1) {
    const T = S.skyTex, { px, w, pad } = T, A = S.aspect;
    const ca = S.turnC, sa = -S.turnS;
    for (let r = r0, i = r0 * fb.cols; r < r1; r++) {
      for (let c = 0; c < fb.cols; c++, i++) {
        const X = c + 0.5 - S.parX * 0.35 - S.poleX, Y1 = (r + 0.25) * A - S.parY * 0.35 - S.poleY;
        const x = S.poleX + X * ca - Y1 * sa + pad, y = S.poleY + X * sa + Y1 * ca + pad;
        const xi = clamp(x | 0, 0, w - 2), yi = clamp(y | 0, 0, T.h - 3), u = x - xi, v = y - yi, k = (yi * w + xi) * 3, q = k + w * 3;
        const a = (1 - u) * (1 - v), b = u * (1 - v), d = (1 - u) * v, e = u * v;
        const R = px[k] * a + px[k + 3] * b + px[q] * d + px[q + 3] * e;
        const Gr = px[k + 1] * a + px[k + 4] * b + px[q + 1] * d + px[q + 4] * e;
        const B = px[k + 2] * a + px[k + 5] * b + px[q + 2] * d + px[q + 5] * e;
        const k2 = ((yi + 1) * w + xi) * 3;
        fb.back(i, R, Gr, B);
        fb.lr[i] = (R + px[k2]) / 2; fb.lg[i] = (Gr + px[k2 + 1]) / 2; fb.lb[i] = (B + px[k2 + 2]) / 2;
      }
    }
    // Star dust. Its twinkle is cheap: a slow wave of clearer air across the sky.
    const p = [0, 0];
    for (const s of S.dust) {
      toScreen(S, s.x, s.y, 0.35, p);
      const c = Math.round(p[0] - 0.5), row = p[1] / A, r = Math.floor(row);
      if (c < 0 || r < r0 || c >= fb.cols || r >= r1 || r >= S.shoreTop[c]) continue;
      const i = r * fb.cols + c, k = s.b * (0.8 + 0.35 * Math.sin(s.x * 0.31 + s.y * 0.17 + t * 0.9 + s.b * 60));
      if (fb.gl[i] && fb.ia[i] > k) { fb.br[i] += k * 0.05; fb.bg[i] += k * 0.05; fb.bb[i] += k * 0.07; continue; }
      const third = ((row - r) * 3) | 0;
      fb.ink(i, FINE[third][(s.x * 7 & 1)], s.r, s.g, s.c, Math.min(1, k * 1.7), 0);
    }
    // The hills never move: lay their rows over the fresh sky
    const H = S.shore;
    for (let i = Math.max(r0, S.shoreRow) * fb.cols; i < r1 * fb.cols; i++) if (H.cov[i] > 0 || H.lov[i] > 0) {
      fb.halves(i, H.br[i], H.bg[i], H.bb[i], H.cov[i], H.lr[i], H.lg[i], H.lb[i], H.lov[i]);
      if (H.gl[i]) fb.ink(i, H.gl[i], H.ir[i], H.ig[i], H.ib[i], H.ia[i], 0);
    }
  }

  /* ---------- Shore ---------- */

  function bakeShore(S) {
    const fb = S.shore = new FrameBuffer(S.cols, S.rows, S.atlas);
    S.shoreTop = new Uint8Array(S.cols).fill(255); S.shoreRow = S.hz;
    const s = new SubBuffer(S.cols, S.rows, S.atlas), hz = S.hzY;
    const far = x => hz - 5 - 6 * smooth(-0.3, 0.7, Noise.fbm2(x * 0.017 + 3, 1, 4)) * (0.4 + 1.1 * smooth(0.25, 0, Math.abs(x / S.W - 0.44)) + smooth(0.75, 1.05, x / S.W));
    const near = x => {
      const edge = smooth(0.62, 1.04, x / S.W) * 9 + smooth(0.3, -0.05, x / S.W) * 11 - 2.5;
      const tree = Math.pow(Math.abs(Math.sin(x * 0.9 + 3 * Noise.noise2(x * 0.09, 8))), 0.55);
      return hz - Math.max(0, edge * (0.8 + 0.4 * Noise.noise2(x * 0.05, 5))) - Math.max(0, edge) * 0.34 * (1 - tree) - 0.2;
    };
    for (let sx = 0; sx < s.w; sx++) {
      const x = sx / 2, f = far(x), n = near(x);
      for (let sy = Math.floor((hz - 26) / S.aspect * 3); sy < S.hz * 3; sy++) {
        const y = (sy + 0.5) / 3 * S.aspect;
        if (y > n) { const k = smooth(0, 6, y - n); s.plot(x + 0.1, y, 1, 0.030 + 0.03 * k, 0.030 + 0.02 * k, 0.085 + 0.05 * k, 1); }
        else if (y > f) { const k = smooth(0, 10, y - f), g = Noise.noise2(x * 0.3, y * 0.4) * 0.015; s.plot(x + 0.1, y, 0, 0.13 + 0.13 * k + g, 0.09 + 0.07 * k + g, 0.24 + 0.07 * k + g, 1); }
      }
    }
    s.resolve(fb, 0, 0, { ramp: 'foliage', fill: 0.92, ink: 1.2 });
    for (let r = S.hz - 1; r >= 0; r--) for (let c = 0; c < S.cols; c++) if (fb.lov[r * S.cols + c] > 0.4) { S.shoreTop[c] = r; S.shoreRow = Math.min(S.shoreRow, r); }
  }

  /* ---------- The couple ---------- */

  const TEAL = { core: [0.80, 1, 0.96], mid: [0.13, 0.86, 0.84], deep: [0.05, 0.36, 0.88], halo: [0.06, 0.42, 0.52] };
  const ROSE = { core: [1, 0.88, 0.93], mid: [1, 0.27, 0.58], deep: [0.60, 0.13, 0.86], halo: [0.50, 0.10, 0.34] };
  const RINGS = 42, ARMS = 4, TENT = 18, NODES = 22, ANODES = 12;

  // Heart outline, about 2 wide, y down
  const heartX = a => Math.pow(Math.sin(a), 3);
  const heartY = a => -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16;

  // Evenly spaced angles along that outline (0..1 -> angle)
  const along = (() => {
    const len = [0];
    for (let i = 1; i <= 240; i++) { const a = i / 240 * TAU, b = a - TAU / 240; len.push(len[i - 1] + Math.hypot(heartX(a) - heartX(b), heartY(a) - heartY(b))); }
    return f => { const want = f * len[240]; let i = 1; while (i < 240 && len[i] < want) i++; return (i - 1 + (want - len[i - 1]) / (len[i] - len[i - 1])) / 240 * TAU; };
  })();

  // A small filled heart as points: x, y, strength. The rim is the brightest
  const HEART = (() => {
    const out = [];
    for (let k = 1; k > 0.1; k -= 0.11) for (let i = 0, n = Math.round(60 * k) + 4; i < n; i++) { const a = along(i / n); out.push(heartX(a) * k, heartY(a) * k, k > 0.95 ? 1.7 : 0.62); }
    return new Float32Array(out);
  })();

  // One beat: a quick squeeze, then a long release
  const squeeze = p => { p -= Math.floor(p); return p < 0.26 ? smooth(0, 0.26, p) : 1 - smooth(0.26, 0.96, p); };

  // The points of a bell, on rings from the crown (v = 0) to the rim (v = 1)
  function bellPoints() {
    const pts = [];
    for (let j = 0; j < RINGS; j++) {
      const v = (j + 0.5) / RINGS, n = Math.max(5, Math.round(Math.sin(v * 1.78) * 156));
      for (let i = 0; i < n; i++) {
        const u = (i + (j & 1) * 0.5) / n * TAU;
        const rib = Math.pow(Math.abs(Math.cos(u * 6)), 16) * smooth(0.12, 0.4, v) * (1 - 0.35 * v);
        const vein = Math.pow(Math.abs(Math.cos(u * 18 + Math.sin(v * 9) * 0.5)), 6) * smooth(0.55, 0.95, v);
        const rim = smooth(0.93, 0.99, v);
        // energy, scallop of the rim, and how much of the pale core colour it takes
        pts.push(Math.cos(u), Math.sin(u), j, 0.12 + 0.72 * rib + 0.22 * vein + 1.5 * rim + 0.16 * smooth(0.3, 0.02, v), Math.cos(u * 12), clamp(rib * 0.75 + rim * 0.6 + 0.35 * smooth(0.35, 0, v), 0, 1));
      }
    }
    return new Float32Array(pts);
  }

  function makeJelly(S, side, tint, rate) {
    const J = { side, tint, rate, phase: side > 0 ? 0.35 : 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, lean: 0, spin: side, c: 0, last: 0, chains: [], ring: new Float32Array(RINGS * 6), ax: 0, ay: 0, az: 0, p: 1, live: 0, answer: 0 };
    const chain = (n, u, r, len, arm) => {
      J.chains.push({ n, u, r, len, arm, p: new Float32Array(n * 3), q: new Float32Array(n * 3), seed: S.rand() * 50, reach: 0 });
    };
    for (let k = 0; k < ARMS; k++) chain(ANODES, (k + 0.5) / ARMS * TAU, 0.13, 1.55 + 0.25 * S.rand(), true);
    for (let k = 0; k < TENT; k++) chain(NODES, k / TENT * TAU, 0.97, 1.9 + 1.15 * S.rand(), false);
    return J;
  }

  /* The dance, a loop of 46 seconds. sep: distance, turn: position on the
     circle, meet: how much they reach for each other, heart: the light. */
  function choreography(t) {
    const L = 46, n = Math.floor(t / L), p = t - n * L;
    const close = smooth(1, 7.5, p) * (1 - smooth(17, 24, p));
    const meet = smooth(4, 8, p) * (1 - smooth(16.5, 20, p));
    const heart = smooth(6.6, 9.6, p) * (1 - smooth(15.5, 18.5, p));
    const turn = n * Math.PI + Math.PI * smooth(24, 42, p) + 0.16 * Math.sin(t * 0.21);
    return { close, meet, heart, turn, gone: smooth(15.5, 18.5, p), p };
  }

  function updateCouple(S) {
    const D = S.dance = choreography(S.t + S.danceFrom), dt = S.dt, R = S.R, f = S.pov || S.layout.focus;
    S.fx += (f.x - S.fx) * damp(2, dt);
    const FX = S.fx, FY = S.coupleY - S.lift * R * 0.34, half = R * lerp(2.02, 1.66, D.close);
    const [A, B] = S.pair;
    S.meetX = (A.x + B.x) / 2; S.meetY = (A.y + B.y) / 2 + R * 1.72; S.meetZ = (A.z + B.z) / 2;
    for (const J of S.pair) {
      const O = J === A ? B : A, a = D.turn + (J.side > 0 ? 0 : Math.PI);
      const tx = FX + Math.cos(a) * half, tz = Math.sin(a) * half, ty = FY + Math.sin(a) * R * 0.42 + Math.sin(S.t * 0.27 + J.side) * R * 0.1;
      // Hearts fall into step when the two are close
      J.phase += dt * lerp(J.rate, 0.31, D.close);
      if (D.close > 0.2) { const e = O.phase - J.phase, w = e - Math.round(e); J.phase += w * damp(0.5 * D.close, dt); }
      // A lantern passing close by makes them glow a little more
      const N = S.show && S.show.lamp, ld = N ? Math.hypot(J.x - N.x, (J.y - N.y) * 0.8) / (R * 1.9) : 9;
      J.answer += ((ld < 2.2 ? Math.exp(-ld * ld) * 0.5 * N.lit : 0) - J.answer) * damp(1.3, dt);
      const c = squeeze(J.phase), push = Math.max(0, c - J.c) / Math.max(dt, 1e-3); J.c = c;
      // Swimming: a kick along the body on every squeeze, then a glide with drag
      const dx = O.x - J.x, dz = O.z - J.z, dist = Math.hypot(dx, dz) || 1;
      const lean = lerp(0.12, 0.27, D.close) * dx / dist + clamp(J.vx * 0.012, -0.2, 0.2);
      J.lean += (lean - J.lean) * damp(1.4, dt);
      let ax = J.lean, ay = -1, az = -0.4 - 0.1 * dz / dist;
      const l = Math.hypot(ax, ay, az); ax /= l; ay /= l; az /= l;
      const kick = push * R * 0.50;
      J.vx += ((tx - J.x) * 0.75 - J.vx * 1.15 + ax * kick) * dt;
      J.vy += ((ty - J.y) * 0.75 - J.vy * 1.15 + ay * kick + R * 0.16) * dt;
      J.vz += ((tz - J.z) * 0.75 - J.vz * 1.15) * dt;
      J.x += J.vx * dt; J.y += J.vy * dt; J.z += J.vz * dt;
      J.ax = ax; J.ay = ay; J.az = az;
      J.spin += dt * 0.11 * J.side;
      J.p = 1 / (1 - J.z * 0.0032);
      // Body frame: X across, Z towards the viewer, D down the tentacles
      const m = 1 / Math.sqrt(1 - ax * ax);
      J.Xx = (1 - ax * ax) * m; J.Xy = -ay * ax * m; J.Xz = -az * ax * m;
      J.Zx = J.Xy * -az - J.Xz * -ay; J.Zy = J.Xz * -ax - J.Xx * -az; J.Zz = J.Xx * -ay - J.Xy * -ax;
      // The squeeze runs from the crown to the rim, so the rim follows late
      for (let j = 0; j < RINGS; j++) {
        const v = (j + 0.5) / RINGS, cv = squeeze(J.phase - 0.10 * v), an = v * 1.78, k = j * 6;
        J.ring[k] = Math.sin(an) * (1 - 0.30 * cv * v * v) * (1 + 0.05 * v);
        J.ring[k + 1] = -Math.cos(an) * (0.80 + 0.16 * cv) - 0.05 * cv + 0.10 * v * v * cv;
      }
      swing(S, J, D, dt);
    }
  }

  // Tentacles and arms: chains of points with their own weight in slow water
  function swing(S, J, D, dt) {
    const R = S.R, rim = (RINGS - 1) * 6, P = S.pointer, steps = Math.min(3, Math.ceil(dt * 60 - 0.2)) || 1, h = Math.min(dt, 0.05) / steps;
    const keep = Math.exp(-2.3 * h), other = J.side > 0 ? -1 : 1, t = S.t;
    const px = P.active ? P.x : -999, py = P.y * S.aspect, stir = P.active ? Math.min(1, P.speed / 60) : 0;
    // Tentacles part for a flying lantern and keep clear of the two in the boat
    const N = S.show && S.show.lamp, lx = N ? N.x : -999, ly = N ? N.y : -999, floor = S.lift > 0.02 ? S.headY : 1e9, bx = S.boat ? S.boat.x : 0;
    const toOther = (S.pair[0] === J ? S.pair[1] : S.pair[0]).x - J.x > 0 ? 1 : -1;
    for (const C of J.chains) {
      const u = C.u + J.spin, cu = Math.cos(u), su = Math.sin(u);
      const rr = (C.arm ? C.r : J.ring[rim] * C.r) * R, yy = (C.arm ? 0.06 : J.ring[rim + 1]) * R;
      const X = J.x + (J.Xx * cu + J.Zx * su) * rr - J.ax * yy, Y = J.y + (J.Xy * cu + J.Zy * su) * rr - J.ay * yy, Z = J.z + (J.Xz * cu + J.Zz * su) * rr - J.az * yy;
      const { p, q, n } = C, seg = C.len * R / (n - 1);
      if (!C.on) {
        C.on = true;
        for (let i = 0; i < n; i++) { p[i * 3] = q[i * 3] = X; p[i * 3 + 1] = q[i * 3 + 1] = Y + i * seg; p[i * 3 + 2] = q[i * 3 + 2] = Z; }
      }
      // Those on the side of the partner do the reaching
      const want = !C.arm && cu * toOther > 0.35 ? D.meet : 0;
      C.reach += (want - C.reach) * damp(1.1, dt);
      for (let s = 0; s < steps; s++) {
        for (let i = 1; i < n; i++) {
          const k = i * 3, f = i / (n - 1), x = p[k], y = p[k + 1], z = p[k + 2];
          const w1 = Math.sin(y * 0.10 - t * 0.85 + C.seed * 0.25 + J.side) + 0.6 * Math.sin(y * 0.045 + x * 0.04 - t * 0.37 + C.seed);
          let fx = w1 * R * (C.arm ? 0.16 : 0.34) * f + S.wind.x * R * 0.25, fy = R * (C.arm ? 0.85 : 0.50), fz = Math.cos(y * 0.05 + t * 0.43 + C.seed) * R * 0.26 * f;
          if (C.reach > 0.02) {
            const g = C.reach * f * f * 1.7, b = f * 7 + t * 0.8 + (toOther > 0 ? 0 : Math.PI);
            fx += (S.meetX + toOther * R * 0.16 + Math.sin(b) * 3 - x) * g; fy += (S.meetY + Math.cos(b * 0.5 + C.seed) * R * 0.22 - y) * g * 0.9 - R * 0.1 * C.reach; fz += (S.meetZ + Math.cos(b) * 3 - z) * g;
          }
          const dx = x - px, dy = y - py, d2 = dx * dx + dy * dy;
          if (d2 < 200) { const g = (1 - d2 / 200) * (18 + stir * 130) / (Math.sqrt(d2) + 1); fx += dx * g; fy += dy * g; }
          const ex = x - lx, ey = y - ly, e2 = ex * ex + ey * ey;
          if (e2 < 150) { const g = (1 - e2 / 150) * 46 / (Math.sqrt(e2) + 1); fx += ex * g; fy += ey * g; }
          if (y > floor && x > bx - 34 && x < bx + 34) { fy -= Math.min(60, (y - floor) * 8) * S.lift; fx += (x < bx ? -9 : 9) * S.lift; }
          p[k] = x + (x - q[k]) * keep + fx * h * h; p[k + 1] = y + (y - q[k + 1]) * keep + fy * h * h; p[k + 2] = z + (z - q[k + 2]) * keep + fz * h * h;
          q[k] = x; q[k + 1] = y; q[k + 2] = z;
        }
        p[0] = X; p[1] = Y; p[2] = Z;
        for (let it = 0; it < 3; it++) for (let i = 1; i < n; i++) {
          const k = i * 3, a = k - 3, dx = p[k] - p[a], dy = p[k + 1] - p[a + 1], dz = p[k + 2] - p[a + 2];
          const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, e = (l - seg) / l * (i === 1 ? 1 : 0.5);
          p[k] -= dx * e; p[k + 1] -= dy * e; p[k + 2] -= dz * e;
          if (i > 1) { p[a] += dx * e; p[a + 1] += dy * e; p[a + 2] += dz * e; }
        }
      }
    }
  }

  function drawJelly(L, S, J) {
    const R = S.R, { core, mid, deep } = J.tint, ring = J.ring, P = S.bell, cs = Math.cos(J.spin), sn = Math.sin(J.spin);
    const persp = 0.0032, fx = S.fx, fy = S.coupleY, near = clamp(0.92 + J.z * 0.005, 0.6, 1.2) * (1 + S.music.level * 0.35 + S.music.bass * 0.25 + J.answer);
    const E = near * Math.pow(R * J.p / 23, 1.4), phase = J.phase - Math.floor(J.phase), wave = phase * 3.4;
    // Colour and strength per ring; a wave of light runs down after each squeeze
    for (let j = 0; j < RINGS; j++) {
      const v = (j + 0.5) / RINGS, k = j * 6, w = Math.exp(-Math.pow((v - wave) * 4.5, 2)) * 0.9;
      const a = v < 0.35 ? v / 0.35 : 1, b = v > 0.55 ? (v - 0.55) / 0.45 : 0;
      for (let c = 0; c < 3; c++) ring[k + 2 + c] = lerp(lerp(core[c], mid[c], 0.4 + 0.6 * a), lerp(mid[c], deep[c], 0.7), b) * E;
      ring[k + 5] = 0.85 + w;
    }
    for (let i = 0; i < P.length; i += 6) {
      const k = P[i + 2] * 6, cu = P[i] * cs - P[i + 1] * sn, su = P[i] * sn + P[i + 1] * cs;
      const frill = P[i + 2] > RINGS - 5 ? (P[i + 2] - RINGS + 5) * 0.014 * P[i + 4] : 0;
      const r = ring[k] * R, y = (ring[k + 1] + frill) * R;
      const x3 = J.x + (J.Xx * cu + J.Zx * su) * r - J.ax * y, y3 = J.y + (J.Xy * cu + J.Zy * su) * r - J.ay * y, z3 = J.z + (J.Xz * cu + J.Zz * su) * r - J.az * y;
      // The near side is what we look at; the far side only shimmers through
      const q = 1 / (1 - z3 * persp), e = P[i + 3] * (0.70 + 0.48 * su) * ring[k + 5], m = P[i + 5], n = 1 - m, u = m * E;
      L.dot(fx + (x3 - fx) * q, fy + (y3 - fy) * q, (ring[k + 2] * n + core[0] * u) * e, (ring[k + 3] * n + core[1] * u) * e, (ring[k + 4] * n + core[2] * u) * e);
    }
    // Inside each bell a small heart beats, in the colour of the other one
    const other = J.tint === TEAL ? ROSE.mid : TEAL.mid, beat = 0.34 * (1 + 0.20 * squeeze(J.phase + 0.06)) * R, hy = -0.36 * R, hx = J.x - J.ax * hy, hyy = J.y - J.ay * hy;
    const px = fx + (hx - fx) * J.p, py = fy + (hyy - fy) * J.p, tilt = J.lean * 0.9, ct = Math.cos(tilt), st = Math.sin(tilt);
    const e = near * Math.min(1, R / 23), h0 = lerp(other[0], 1, 0.18) * e, h1 = lerp(other[1], 1, 0.18) * e, h2 = lerp(other[2], 1, 0.18) * e;
    for (let i = 0; i < HEART.length; i += 3) {
      const x = HEART[i] * beat, y = HEART[i + 1] * beat, q = HEART[i + 2];
      L.dot(px + (x * ct - y * st) * J.p, py + (x * st + y * ct) * J.p, h0 * q, h1 * q, h2 * q);
    }
    for (const C of J.chains) {
      const { p, n } = C;
      let ox = 0, oy = 0;
      for (let i = 0; i < n; i++) {
        const k = i * 3, f = i / (n - 1), q = 1 / (1 - p[k + 2] * persp), x = fx + (p[k] - fx) * q, y = fy + (p[k + 1] - fy) * q;
        if (i) {
          const w = Math.exp(-Math.pow((1 + f * 2 - wave) * 2.6, 2)) * 0.8, glow = (C.arm ? 0.62 : 0.50) * near * (1 - f * 0.62) + w * 0.6 + C.reach * f * 0.22;
          const r = lerp(mid[0], deep[0], f * 0.85), g = lerp(mid[1], deep[1], f * 0.85), b = lerp(mid[2], deep[2], f * 0.85);
          if (!C.arm) {
            L.line(ox, oy, x, y, r, g, b, glow, glow * 0.96);
            if (i % 3 === 0) L.dot(x, y, core[0] * glow * 0.8, core[1] * glow * 0.8, core[2] * glow * 0.8);
          } else {
            // Frilled ribbons: a soft body with a ruffled, brighter hem
            const dx = x - ox, dy = y - oy, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, m = Math.ceil(l * 1.7);
            for (let s = 0; s < m; s++) {
              const ff = (i - 1 + s / m) / (n - 1), wd = R * 0.17 * Math.pow(1 - ff, 0.6) * smooth(-0.05, 0.16, ff);
              const cx = ox + dx * s / m, cy = oy + dy * s / m;
              for (let e = -1; e <= 1; e += 0.5) {
                const ruffle = Math.sin(ff * 34 + C.seed + e * 1.7 - S.t * 1.3) * 0.28, o = (e + ruffle * Math.abs(e)) * wd, hem = Math.abs(e) > 0.9 ? 0.85 : 0.35;
                L.dot(cx + nx * o, cy + ny * o, r * glow * hem, g * glow * hem, b * glow * hem);
              }
            }
          }
        }
        ox = x; oy = y;
      }
    }
  }

  // The heart between them: motes rise from where the tentacles touch, find their place, then leave as stars
  function drawHeart(L, S) {
    const D = S.dance, h = D.heart;
    if (h < 0.01) return;
    const beat = 1 + 0.07 * squeeze(S.pair[0].phase * 2) + 0.12 * S.music.bass, size = S.R * 0.46 * beat, X = S.meetX, Y = S.meetY - S.R * 0.80;
    for (const m of S.motes) {
      const k = clamp(h * 1.7 - m.d * 0.7, 0, 1), e = k * k * (3 - 2 * k), out = D.gone;
      const sx = X + m.x * size, sy = Y + m.y * size;
      const swirl = m.s * TAU + S.t * 0.7, far = out > 0 ? 1 - e : (1 - e);
      const bx = out > 0 ? sx + Math.sin(swirl) * S.R * 0.7 : S.meetX + Math.sin(swirl) * S.R * 0.35, by = out > 0 ? sy - S.R * (0.5 + m.s) : S.meetY + Math.cos(swirl) * S.R * 0.2;
      const x = lerp(sx, bx, far), y = lerp(sy, by, far) , g = e * (m.rim ? 1.9 : 0.5) * (0.85 + 0.3 * Math.sin(S.t * 3 + m.s * 40));
      L.dot(x, y, m.c[0] * g, m.c[1] * g, m.c[2] * g);
    }
  }

  function couple(fb, t, S) {
    const A = S.aspect, L = S.light.clear();
    // Soft halos first, so the night around them takes their colour
    for (const J of S.pair) {
      const x = S.fx + (J.x - S.fx) * J.p, y = S.coupleY + (J.y - S.coupleY) * J.p, rad = S.R * 2.3, h = J.tint.halo, k = 0.62 + 0.25 * J.c + 0.3 * S.music.level + 0.5 * J.answer;
      const c0 = Math.max(0, Math.floor(x - rad)), c1 = Math.min(fb.cols - 1, Math.ceil(x + rad)), r1 = Math.min(S.hz - 1, Math.ceil((y + rad) / A));
      for (let r = Math.max(0, Math.floor((y - rad) / A)); r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const dx = (c + 0.5 - x) / rad, dy = ((r + 0.5) * A - y) / rad, d = dx * dx + dy * dy;
        if (d < 1) { const q = (1 - d) * (1 - d) * (1 - d) * k; fb.light(r * fb.cols + c, h[0], h[1], h[2], q); }
      }
    }
    if (S.dance.heart > 0.02) {
      const x = S.meetX, y = S.meetY - S.R * 0.85, rad = S.R * 1.15, k = S.dance.heart * (0.40 + 0.14 * squeeze(S.pair[0].phase * 2));
      for (let r = Math.max(0, Math.floor((y - rad) / A)); r <= Math.min(S.hz - 1, (y + rad) / A); r++) for (let c = Math.max(0, Math.floor(x - rad)); c <= Math.min(fb.cols - 1, x + rad); c++) {
        const dx = (c + 0.5 - x) / rad, dy = ((r + 0.5) * A - y) / rad, d = 1 - dx * dx - dy * dy;
        if (d > 0) fb.light(r * fb.cols + c, 1, 0.34, 0.56, d * d * k);
      }
    }
    const far = S.pair[0].z < S.pair[1].z ? 0 : 1;
    drawJelly(L, S, S.pair[far]); drawJelly(L, S, S.pair[1 - far]);
    for (const F of S.figures) for (const l of F.lines) thread(null, L, S, l.a, l.b, l.k, 1.5, l.seed, F.fade);
    drawHeart(L, S);
    L.resolve(fb, { ramp: 'standard', fill: 0.36, ink: 1.22, glow: 0.06, bloom: 0.46, grain: 0.06 });
  }

  /* ---------- Bright stars, constellations, shooting stars ---------- */

  function updateStars(S) {
    const P = S.pointer, dt = S.dt, t = S.t, k = damp(1.6, dt), p = S.tmp;
    const nx = P.active ? (P.x / S.cols - 0.5) : 0, ny = P.active ? (P.y / S.rows - 0.5) : 0;
    S.parX += (-nx * 7 - S.parX) * k; S.parY += (-ny * 4 - S.parY) * k;
    const turn = 0.085 * Math.sin(t * 0.021); S.turnC = Math.cos(turn); S.turnS = Math.sin(turn);
    const mx = P.x, my = P.y * S.aspect, on = P.active && P.idle < 40;
    // A resting cursor gathers the nearest stars into a heart
    const rest = on && P.idle > 1.1 && my < S.hzY - 8 && (S.gather || !(S.open || nearFigure(S, mx, my, 34)));
    if (rest && !S.gather) {
      S.gather = true; S.heartX = mx; S.heartY = my;
      const n = 16, size = 13, left = S.pick.filter(s => !s.links && s.hold < 0.1);
      S.pick.forEach(s => { s.slot = -1; });
      for (let i = 0; i < n; i++) {
        const a = along(i / n), x = mx + heartX(a) * size, y = my + heartY(a) * size;
        let best = -1, bd = 1e9;
        left.forEach((s, j) => { const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y); if (d < bd) { bd = d; best = j; } });
        if (best < 0) break;
        const s = left.splice(best, 1)[0]; s.slot = i; s.sx = x; s.sy = y;
      }
    } else if (!rest && S.gather) S.gather = false;
    S.form += ((S.gather ? 1 : 0) - S.form) * damp(S.gather ? 0.75 : 1.8, dt);
    const g = smooth(0.02, 0.98, S.form);
    for (const s of S.stars) {
      toScreen(S, s.hx, s.hy, s.depth, p);
      if (s.slot >= 0) {
        if (S.form < 0.01 && !S.gather) s.slot = -1;
        else { const w = Math.sin(g * Math.PI) * 3; p[0] = lerp(p[0], s.sx, g) + Math.sin(s.seed) * w; p[1] = lerp(p[1], s.sy, g) + Math.cos(s.seed) * w; }
      }
      s.x = p[0]; s.y = p[1];
      // Low stars shimmer more, through thicker air
      const air = 0.35 + 0.65 * clamp(s.y / S.hzY, 0, 1);
      s.tw = 1 + Noise.noise2(s.seed, t * s.rate) * air * 0.75 + s.flash; s.flash *= 1 - dt * 1.6;
      const d = on ? Math.hypot(s.x - mx, s.y - my) : 99;
      const want = s.slot >= 0 ? 1 : d < 36 ? 1 - d / 36 * 0.55 : 0;
      // Stars of a figure stay bright until its light has gone
      s.hold += ((s.links ? 1 : 0) - s.hold) * damp(s.links ? 5 : 0.8, dt); if (s.born < 1) s.born = Math.min(1, s.born + dt * 2.2);
      s.lit += (want - s.lit) * damp(want > s.lit ? 7 : 1.1, dt);
    }
  }

  /* ---------- Constellations she draws ----------
     Click a star, then another: a thread of light runs from one to the next.
     THE RULE, so that figures and shooting stars never fight:
       no figure open   a star in reach begins one; empty sky throws the
                        shooting star it always threw, except close to a figure
                        that still shines, where an empty click is writing too
       figure open      every click in the sky continues it. Where no star is in
                        reach a small new one is born, so any letter can be written
       it ends with a click on its last star, on the hills, the water or the
       boat, or by itself after a while without clicks */

  const REACH = 5, DEPTH = 0.8, PATIENCE = 5, MAX_FIGURES = 14;
  let learned = false;                      // she has drawn her first line: the caption never comes back

  const inSky = (S, x, y) => { const c = clamp(Math.floor(x), 0, S.cols - 1); return y / S.aspect < S.shoreTop[c] - 0.5; };

  function nearFigure(S, x, y, d) {
    for (const F of S.figures) if (F.fade > 0.5) for (const s of F.stars) if (Math.abs(s.x - x) < d && Math.abs(s.y - y) < d) return true;
    return false;
  }

  // The star a click means: bright ones reach far, faint ones only just around them
  function starAt(S, x, y) {
    const last = S.open ? S.open.stars[S.open.stars.length - 1] : null;
    let best = null, bs = 1;
    for (const s of S.stars) {
      const dx = s.x - x, dy = s.y - y;
      if (dx > REACH || dx < -REACH || dy > REACH || dy < -REACH || s.slot >= 0 || !inSky(S, s.x, s.y)) continue;
      const far = s === last ? 3 : s.links ? 4.4 : lerp(2, REACH, smooth(0.24, 0.55, s.b)), k = Math.hypot(dx, dy) / far;
      if (k < bs) { bs = k; best = s; }
    }
    return best;
  }

  // Tie a star to the figure's own depth without moving it, so a drawn letter keeps its shape when the sky shifts
  function anchorStar(S, s, x, y) {
    const qx = x - S.parX * DEPTH - S.poleX, qy = y - S.parY * DEPTH - S.poleY;
    s.depth = DEPTH; s.x = x; s.y = y;
    s.hx = S.poleX + qx * S.turnC + qy * S.turnS; s.hy = S.poleY - qx * S.turnS + qy * S.turnC;
  }

  function bornStar(S, x, y) {
    // A star that had only come to form the cursor's heart leaves its light behind
    for (const s of S.pick) if (s.slot >= 0 && Math.hypot(s.x - x, s.y - y) < 4) { x = s.x; y = s.y; break; }
    const s = { hx: 0, hy: 0, x, y, b: 0.34, c: TINTS[(S.rand() * TINTS.length) | 0], seed: S.rand() * 900, rate: 0.5 + S.rand() * 1.6, depth: DEPTH, lit: 1, near: [], slot: -1, tw: 1, flash: 1.6, hold: 0, links: 0, born: 0, mine: true };
    S.stars.push(s);
    return s;
  }

  // Returns true when the click belonged to a figure
  function tapSky(S, x, y) {
    let F = S.open, s = starAt(S, x, y);
    if (!F) {
      if (!s && !nearFigure(S, x, y, 26)) return false;
      while (S.figures.length >= MAX_FIGURES) { const old = S.figures.shift(); old.stars.forEach(q => { q.links--; }); }
      F = S.open = { stars: [], lines: [], idle: 0, open: true, life: 0, fade: 1, tapX: -99, tapY: 0 };
      S.figures.push(F);
    }
    const last = F.stars[F.stars.length - 1];
    if (last && (s === last || Math.hypot(x - F.tapX, y - F.tapY) < 1.6)) { endFigure(S); return true; }
    F.tapX = x; F.tapY = y; S.still = 0;
    if (!s) s = bornStar(S, x, y);
    anchorStar(S, s, s.x, s.y);
    s.links++; s.flash = Math.max(s.flash, 1.1); F.stars.push(s); F.idle = 0;
    if (last && !F.lines.some(l => (l.a === last && l.b === s) || (l.a === s && l.b === last)))
      F.lines.push({ a: last, b: s, k: 0, seed: S.rand() * 90 });
    S.sound('star', { x: clamp(s.x / S.W, 0, 1), step: F.stars.length });
    return true;
  }

  function endFigure(S) {
    const F = S.open;
    if (!F) return;
    S.open = null; F.open = false;
    // One star alone is no figure: it just goes back to sleep
    F.life = F.lines.length ? Infinity : 0.2;           // it stays for as long as she keeps drawing
    if (F.lines.length) for (const s of F.stars) s.flash = Math.max(s.flash, 0.9);
  }

  function updateFigures(S) {
    const dt = S.dt;
    S.drawing += ((S.open ? 1 : 0) - S.drawing) * damp(S.open ? 5 : 1.2, dt);
    if (S.open) S.open.idle += dt;
    // Nothing new for a while: all of them go out, one shortly after the other
    if (S.figures.length && (S.still += dt) > PATIENCE) { endFigure(S); S.figures.forEach((F, i) => { F.life = Math.min(F.life, i * 0.35); }); }
    for (const F of S.figures) {
      for (const l of F.lines) if (l.k < 1) {
        l.k = Math.min(1, l.k + dt / (0.32 + Math.hypot(l.a.x - l.b.x, l.a.y - l.b.y) / 85));
        if (l.k >= 1) { l.b.flash = Math.max(l.b.flash, 1.2); learned = true; }
      }
      if (!F.open && (F.life -= dt) < 0) F.fade -= dt / (F.lines.length ? 4.5 : 1);
    }
    if (S.figures.length && S.figures[0].fade <= 0 || S.figures.some(F => F.fade <= 0)) {
      S.figures = S.figures.filter(F => { if (F.fade > 0) return true; F.stars.forEach(s => { s.links--; }); return false; });
    }
    // Her own stars go out with the figure they were born for
    for (let i = S.stars.length - 1; i >= 0 && S.stars[i].mine; i--) if (!S.stars[i].links && S.stars[i].hold < 0.03) S.stars.splice(i, 1);
    const hint = learned || S.show || typeof Shell !== 'undefined' && Shell.holder() || S.t < 3.5 || S.drawing > 0.5 && S.open && S.open.lines.length ? 0 : 1;
    S.hint += (hint - S.hint) * damp(hint ? 0.7 : 1.6, dt);
  }

  /* A thread of light: brightest where it leaves a star, thinner in the middle,
     with slow glimmers wandering along it. Old ones go out in pieces. */
  const GLOW = new Float32Array(63); for (let v = 0; v < 7; v++) for (let z = 0; z < 9; z++) GLOW[v * 9 + z] = Math.exp(-((z - 4) * (z - 4) + (v - 3) * (v - 3) * 3.4) / 6.5);
  // fb = null: only what shines through a jellyfish that is passing in front
  function thread(fb, L, S, a, b, k, power, seed, fade) {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
    if (len < 1) return;
    const n = Math.ceil(len * 2), nx = -dy / len * 0.85, ny = dx / len * 0.85, t = S.t;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, s = f * len;
      if (f > k) break;
      const end = Math.min(s, len - s);
      if (end < 1.1) continue;
      const shimmer = 0.78 + 0.42 * Noise.noise2(s * 0.13 - t * 0.5, seed) + 0.2 * Noise.noise2(s * 0.7, t * 1.1 + seed);
      let e = power * shimmer * (0.62 + 0.75 * Math.exp(-end * 0.22));
      if (fade < 1) e *= clamp(fade * 2 - 0.5 - 0.5 * Noise.noise2(s * 0.2, seed + 7), 0, 1);
      if (k < 1) { const h = (k - f) * len; e += 1.7 * Math.exp(-h * h * 0.09); }
      if (e < 0.02) continue;
      // Warm as candlelight, with a little of the colour of the star it is closer to
      const x = a.x + dx * f, y = a.y + dy * f, r = lerp(a.c[0], b.c[0], f) * 0.25 + 0.78, g = lerp(a.c[1], b.c[1], f) * 0.3 + 0.58, u = lerp(a.c[2], b.c[2], f) * 0.35 + 0.42;
      if (!fb) { if (L.at(x, y) > 0.05) L.dot(x, y, r * e, g * e, u * e); continue; }
      L.dot(x, y, r * e, g * e, u * e);
      if (i & 1) {
        const q = e * 0.14;
        L.dot(x + nx, y + ny, r * q, g * q * 0.8, u * q * 0.8); L.dot(x - nx, y - ny, r * q, g * q * 0.8, u * q * 0.8);
      }
      if (i % 4 === 1) {
        // and the air around it glows
        const h = Math.min(0.08, e * 0.038), c = Math.floor(x) - 4, w = Math.floor(y / S.aspect) - 3;
        for (let v = 0; v < 7; v++) for (let z = 0; z < 9; z++) if (fb.inside(c + z, w + v)) fb.light((w + v) * fb.cols + c + z, 1, 0.60, 0.74, GLOW[v * 9 + z] * h);
      }
    }
  }

  function drawFigures(fb, L, S) {
    for (const F of S.figures) for (const l of F.lines) thread(fb, L, S, l.a, l.b, l.k * l.k * (3 - 2 * l.k), 1.7, l.seed, F.fade);
    const F = S.open, P = S.pointer;
    if (!F) return;
    // The chosen star waits inside a small ring of light, and a faint thread already looks for the next one
    const s = F.stars[F.stars.length - 1], grow = smooth(0, 0.35, F.idle), rad = 3.7 + 0.2 * Math.sin(S.t * 2.3) + 2.5 * (1 - grow), left = smooth(PATIENCE, PATIENCE - 2.5, F.idle);
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * TAU, e = 0.8 * grow * left * (0.8 + 0.3 * Math.sin(a * 2 + S.t * 1.7));
      L.dot(s.x + Math.cos(a) * rad, s.y + Math.sin(a) * rad, e, e * 0.84, e * 0.72);
    }
    if (P.active && P.idle < 6) {
      const dx = P.x - s.x, dy = P.y * S.aspect - s.y, d = Math.hypot(dx, dy), m = Math.min(d - 1.5, 46);
      for (let q = 4.2 + (S.t * 3) % 2.2; q < m; q += 2.2) { const e = 0.6 * left * (1 - q / 48) * smooth(1.5, 6, d - q + 3); L.dot(s.x + dx / d * q, s.y + dy / d * q, e, e * 0.84, e * 0.74); }
    }
  }

  // "Conecta las estrellas", written faintly in the open sky until she has drawn her first line
  const HINT = 'Conecta las estrellas';
  function caption(fb, S) {
    if (S.hint < 0.02) return;
    const st = S.layout.stage, wide = S.layout.wide, step = 2, w = HINT.length * step;
    const x0 = Math.round(wide ? (st.x0 + st.x1 - w) / 2 : 4), r = Math.round(S.rows * (wide ? 0.075 : 0.045));
    for (let i = 0; i < HINT.length; i++) if (HINT[i] !== ' ') {
      const a = S.hint * smooth(0, 0.5, S.hint * 1.5 - i / HINT.length) * (0.46 + 0.16 * Noise.noise2(i * 0.35 - S.t * 0.7, 4));
      fb.text(x0 + i * step, r, HINT[i], '#cdc6ff', a, a * 0.5);
    }
  }

  const DOTS = G('·•✦'), PIN = glyph('+'), FLAT = glyph('─'), TALL = glyph('│');
  const ray = (fb, c, r, g, col, a) => { if (a > 0.03 && fb.inside(c, r)) fb.ink(r * fb.cols + c, g, col[0], col[1], col[2], a, a * 0.6); };

  function stars(fb, t, S) {
    const L = S.light.clear(), A = S.aspect;
    for (const s of S.stars) {
      const own = (s.b + (Math.max(s.b, 0.80) - s.b) * s.hold) * s.born, b = Math.min(1.5, own * Math.max(0.12 + 0.6 * s.hold, s.tw) * (1 + s.lit * 0.5 * (1 - s.hold * 0.6))), r = Math.floor(s.y / A), c = Math.floor(s.x);
      if (r < 0 || c < 0 || c >= fb.cols || r >= S.shoreTop[c]) continue;
      if (own < 0.62) {
        fb.ink(r * fb.cols + c, s.lit > 0.5 ? DOTS[1] : b > 0.46 ? (b > 0.62 ? PIN : DOTS[1]) : DOTS[0], s.c[0], s.c[1], s.c[2], Math.min(1, b * 1.7), b * 0.7);
        continue;
      }
      // Bright ones: a soft core with fine rays that flare as the star twinkles
      const arm = 0.6 + 2.5 * b * b, up = arm / A;
      for (let k = 1; k <= arm + 0.7; k++) { const a = clamp(arm + 1 - k, 0, 1) * 0.75 * Math.pow(1 - k / (arm + 1.7), 1.3); ray(fb, c + k, r, FLAT, s.c, a); ray(fb, c - k, r, FLAT, s.c, a); }
      for (let k = 1; k <= up + 0.7; k++) { const a = clamp(up + 1 - k, 0, 1) * 0.75 * Math.pow(1 - k / (up + 1.7), 1.3); ray(fb, c, r + k, TALL, s.c, a); ray(fb, c, r - k, TALL, s.c, a); }
      const h = lerp(1, 0.25, clamp(b, 0, 1));
      fb.ink(r * fb.cols + c, b > 0.7 ? DOTS[2] : DOTS[1], lerp(1, s.c[0], h), lerp(1, s.c[1], h), lerp(1, s.c[2], h), Math.min(1, b * 1.5), Math.min(1.9, b * 1.5));
    }
    // Constellation lines between neighbours the cursor has woken up
    for (const [s, q] of S.edges) {
      const e = s.slot < 0 && q.slot < 0 ? Math.sqrt(s.lit * q.lit) * 0.62 * (1 - S.drawing) * (1 - S.lift) * (1 - Math.max(s.hold, q.hold)) : 0;
      if (e > 0.05) L.line(s.x, s.y, q.x, q.y, 0.66, 0.78, 1, e, e);
    }
    if (S.form > 0.05) {
      const ring = [];
      for (const s of S.pick) if (s.slot >= 0) ring[s.slot] = s;
      const e = smooth(0.35, 1, S.form) * 0.85;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        if (!a || !b) continue;
        L.line(a.x, a.y, b.x, b.y, 1, 0.55, 0.74, e, e);
        
      }
    }
    drawFigures(fb, L, S);
    shooting(L, S);
    L.resolve(fb, { ramp: 'spark', fill: 0.16, ink: 1.3, glow: 0.15, bloom: 0.9, grain: 0 });
    if (S.form > 0.1) for (const s of S.pick) if (s.slot >= 0) {
      const c = Math.floor(s.x), r = Math.floor(s.y / A), f = smooth(0.1, 0.9, S.form);
      if (r >= 0 && r < S.hz && c >= 0 && c < fb.cols) fb.ink(r * fb.cols + c, DOTS[2], 1, 0.90, 0.95, f, f * (1.3 + 0.5 * s.tw));
    }
    caption(fb, S);
    for (const m of S.embers) {
      if (m.k <= 0) continue;
      const c = Math.floor(m.x), r = Math.floor(m.y / A);
      if (c >= 0 && r >= 0 && c < fb.cols && r < S.hz) fb.ink(r * fb.cols + c, EMBER[Math.min(4, ((1 - m.k) * 5) | 0)], 1, 0.80 + 0.2 * m.k, 0.72 + 0.28 * m.k, Math.min(1, m.k * 1.5), m.k * 0.8);
    }
  }
  const EMBER = G('*+:·.');

  function ember(S, x, y, vx, vy, life) {
    const m = S.embers[S.ei = (S.ei + 1) % S.embers.length];
    m.x = x; m.y = y; m.vx = vx; m.vy = vy; m.life = life; m.k = 1;
  }

  // Start one from above; with a goal it lands there and scatters twinkles
  function shoot(S, x, y, goal) {
    const m = S.meteors.find(q => !q.on);
    if (!m) return;
    const a = goal ? Math.atan2(goal[1] - y, goal[0] - x) : (S.rand() < 0.5 ? 0.42 : Math.PI - 0.42) + (S.rand() - 0.5) * 0.4, v = goal ? 210 : 120 + S.rand() * 70;
    m.on = true; m.x = x; m.y = y; m.vx = Math.cos(a) * v; m.vy = Math.sin(a) * v; m.age = 0; m.goal = goal || null;
    m.life = goal ? Math.hypot(goal[0] - x, goal[1] - y) / v : 0.7 + S.rand() * 0.6; m.fade = 0; m.carry = 0;
  }

  function updateMeteors(S) {
    const dt = S.dt, R = S.rand;
    if ((S.nextMeteor -= dt) < 0) { S.nextMeteor = 5 + R() * 9; shoot(S, S.W * (0.2 + R() * 0.7), S.hzY * R() * 0.3); }
    for (const m of S.meteors) {
      if (!m.on) continue;
      m.age += dt;
      if (m.age < m.life) {
        m.x += m.vx * dt; m.y += m.vy * dt; m.carry += Math.hypot(m.vx, m.vy) * dt * 0.5;
        while (m.carry > 1) { m.carry--; const b = R(); ember(S, m.x - m.vx * dt * b, m.y - m.vy * dt * b, m.vx * 0.05 + (R() - 0.5) * 5, m.vy * 0.05 + (R() - 0.3) * 5, 0.5 + R() * 1.1); }
      } else {
        if (m.goal && !m.fade) {
          for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, v = 9 + R() * 16; ember(S, m.goal[0], m.goal[1], Math.cos(a) * v, Math.sin(a) * v, 0.7 + R() * 0.9); }
          S.ring = { x: m.goal[0], y: m.goal[1], t: 0 };
        }
        m.fade += dt * 2.6; if (m.fade > 1) m.on = false;
      }
    }
    for (const m of S.embers) if (m.k > 0) { m.k -= dt / m.life; m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= 1 - 1.4 * dt; m.vy = m.vy * (1 - 1.4 * dt) + 5 * dt; }
    // A click also sends a ring of twinkles through the stars around it
    if (S.ring) {
      const q = S.ring; q.t += dt;
      for (const s of S.stars) { const d = Math.hypot(s.x - q.x, s.y - q.y); if (Math.abs(d - q.t * 62) < 3) s.flash = Math.max(s.flash, 1.9 * (1 - q.t / 1.6)); }
      if (q.t > 1.6) S.ring = null;
    }
  }

  function shooting(L, S) {
    for (const m of S.meteors) {
      if (!m.on) continue;
      const v = Math.hypot(m.vx, m.vy), ux = m.vx / v, uy = m.vy / v, len = Math.min(38, m.age * v) * (1 - m.fade), e = (1 - m.fade) * smooth(0, 0.12, m.age);
      if (len < 1) continue;
      for (let i = 0, n = Math.ceil(len * 2.4); i < n; i++) {
        const f = i / n, q = Math.pow(1 - f, 2.2) * e * 2.3;
        L.dot(m.x - ux * len * f, m.y - uy * len * f, q, q * lerp(1, 0.72, f), q * lerp(1, 0.86, f));
      }
      if (!m.fade) { L.dot(m.x, m.y, 2.5, 2.5, 2.5); L.dot(m.x - ux, m.y - uy, 2, 2, 2); }
    }
  }

  /* ---------- Water: the sky again, squeezed and broken by ripples ---------- */

  // Rows of glyphs from calm to bright; the ripple picks inside a row, so no line repeats itself
  const WAVE = [G(' .·.'), G('.-·_'), G('-~_-'), G('~-=~'), G('≈=~∽'), G('≈≋=≈')];

  function water(fb, t, S) {
    const { cols } = fb, rows = S.pov ? S.pov.foot : fb.rows, hz = S.hz, n = rows - hz, cover = fb.atlas.coverage, reach = Math.min(4.4, (hz - 2) / n), F = S.ripple;
    if (t >= S.nextRipple) { S.nextRipple = t + 1 / 20; F.update((c, r) => { const d = 1.3 - r / n; return Noise.noise3(c * 0.030 * d, r * 0.42 * d + t * 0.10, t * 0.34) + 0.5 * Noise.noise3(c * 0.10 * d, r * 0.9, t * 0.6 + 9); }); }
    for (let r = hz; r < rows; r++) {
      const d = (r - hz + 0.5) / n;
      for (let c = 0, i = r * cols; c < cols; c++, i++) {
        const w = F.at(c, r - hz), row = clamp((hz - 1.5 - (r - hz) * reach + w * (0.6 + d * 5)) | 0, 0, hz - 1);
        const col = clamp((c + w * (0.8 + d * 3.4)) | 0, 0, cols - 1);
        let R = 0, Gr = 0, B = 0;
        for (let k = 0; k < 2; k++) {
          const j = Math.max(0, row - k * 2) * cols + col, m = fb.gl[j] ? Math.min(1, cover[fb.gl[j]] * 1.5) * fb.ia[j] : 0, e = 0.5 * (1 - m), g = fb.glow[j] * 0.35;
          R += (fb.br[j] + fb.lr[j]) * e + fb.ir[j] * (m + g); Gr += (fb.bg[j] + fb.lg[j]) * e + fb.ig[j] * (m + g); B += (fb.bb[j] + fb.lb[j]) * e + fb.ib[j] * (m + g);
        }
        const dim = 0.5 * lerp(0.92, 0.60, d);
        R = R * dim * 0.86 + 0.006; Gr = Gr * dim * 0.92 + 0.010; B = B * dim + 0.030;
        fb.back(i, R * 0.86, Gr * 0.86, B * 0.86);
        const lum = R * 0.4 + Gr * 0.45 + B * 0.25, crest = clamp(0.5 + w * 0.65, 0, 1), l = lum * 2.0 + crest * crest * 0.34;
        const v = Noise.hash2(c >> 1, r), gap = smooth(-0.35, 0.25, w + (v - 0.5) * 0.9 + lum);
        const g = WAVE[clamp((l * 6.6 + v * 0.9 - 0.45) | 0, 0, 5)][((w * 5 + 8) | 0) + (v * 3 | 0) & 3];
        if (g && gap > 0.04) fb.ink(i, g, R * 1.75 + 0.03, Gr * 1.75 + 0.035, B * 1.75 + 0.07, gap, lum > 0.30 ? (lum - 0.30) * 1.1 : 0);
      }
    }
  }

  /* ---------- The boat ----------
     Three pieces, from far to near: the inside with the lantern at the bow,
     the couple (js/engine/couple.js), and the near side of the hull, which
     hides their legs. Hull drawings use their own unit, S.boat.k long, with
     the middle of the boat at 0, 0 and the hull 24 units from end to end. */

  function makeBoat(S) {
    const st = S.layout.stage, k = S.bay ? clamp(S.W * 0.0184, 1.2, 1.8) : Math.min(clamp(S.W * 0.0089, 1.35, 2.7), (st.x1 - st.x0 - 6) / 25.6), A = S.aspect;
    S.boat = { k, inside: S.painter(Math.ceil(26 * k), Math.ceil(12.4 * k / A)), hull: S.painter(Math.ceil(26 * k), Math.ceil(8 * k / A)), x: 0, row: 0, bob: 0, tilt: 0, rock: 0, rockV: 0, dip: 0, dipV: 0, lamp: { x: 0, y: 0 }, pole: 1, mid: 0, next: 0, idle: 12 + S.rand() * 14, rings: [] };
    placeBoat(S);
    S.couple = WOL.placeCouple(S, { x: S.boat.x, y: S.boat.row, scale: 12.4 * k, seat: 1.9 * k, pose: 'sitting', look: 'up', facing: 'away', outfit: 'evening',
      lighting: { body: '#3b3b82', shade: '#15163c', rim: '#b7a8ff', rimSide: 1, rimPower: 0.8, show: 0.56, warm: 0.95, warmAt: S.boat.lamp, warmReach: 1.7 } });
  }

  // Under the dancers, but always between the card and the menu
  function placeBoat(S) {
    const B = S.boat, st = S.layout.stage, half = 12.8 * B.k + 1;
    B.x = clamp(S.fx + S.R * 0.2, st.x0 + half, st.x1 - half); B.row = S.bay ? S.hz + 7 - 3.2 * B.k / S.aspect : S.hz + (S.rows - S.hz) * 0.44;
  }

  function updateBoat(S) {
    const B = S.boat, t = S.t, C = S.couple, k = B.k, A = S.aspect;
    placeBoat(S);
    // Weight that moves in it makes it rock and settle again
    const h = Math.min(S.dt, 0.05);
    B.rockV += (-B.rock * 5.6 - B.rockV * 0.75) * h; B.rock += B.rockV * h; B.dipV += (-B.dip * 9 - B.dipV * 1.5) * h; B.dip += B.dipV * h;
    B.bob = Math.sin(t * 0.7) * 0.5 + Math.sin(t * 0.43 + 1) * 0.4 + B.dip; B.tilt = Math.sin(t * 0.52 + 0.6) * 0.012 + Math.sin(t * 0.31) * 0.009 + B.rock;
    // Their feet are on the floor of the boat, 1.3 units under its middle
    C.at.x = B.x - 1.3 * k * Math.sin(B.tilt); C.at.y = B.row + (B.bob + 1.3 * k) / A; C.tilt = B.tilt;
    B.lamp.x = B.x - 8.2 * k + 6.3 * k * B.tilt; B.lamp.y = B.row + (B.bob - 6.3 * k - 8.2 * k * B.tilt) / A;
    S.headY = C.at.y * A - C.at.scale * 1.44;
    updateShow(S);
    C.update(S.dt);
  }

  /* ---------- The lantern they let go ----------
     A click on the boat, on them or on the lamp starts it, once: S.show is the
     lock, and it only opens when the lantern has left through the top of the
     sky and they are sitting again. In this order: they stand up, hold a
     lantern together, look at it, kiss, let it go together, he puts his arm
     around her, they watch it rise, they sit down while it floats away. */

  function kick(S, turn, dip) {
    const B = S.boat;
    B.rockV += turn; B.dipV += dip;
    B.rings.push({ t: 0, side: turn < 0 ? -1 : 1, k: Math.min(1, Math.abs(turn) * 8) }); if (B.rings.length > 5) B.rings.shift();
    S.sound('oar', { x: clamp(B.x / S.cols, 0, 1), power: Math.min(1, Math.abs(turn) * 7) });
  }

  function startShow(S) {
    const C = S.couple, x = S.boat.x / S.cols, side = S.rand() < 0.5 ? 1 : -1;
    const W = S.show = { t: 0, lamp: null, left: false, seated: false, sitAt: 0, flown: 0, kicks: [[0.7, 0.085 * side, 0.9], [1.9, -0.11 * side, -1.6], [2.7, 0.05 * side, 0]] };
    C.pose('standing', { seconds: 3, look: 'each', then: [0.3,
      // It lies in the boat. He picks it up, and it is dark until both have their hands on it
      ['picking-up', { seconds: 1.6 }], () => C.hold('lantern', { size: 0.2, lit: 0, halo: 0.42 }), 0.35, ['holding-lantern', { seconds: 2.2, look: 'down' }], 0.35,
      () => { W.lighting = 0.001; S.sound('star', { x, step: 1 }); }, 2.6 + S.rand() * 0.6,
      () => C.look('each'), 1.1, ['kiss', { seconds: 2.3 }],
      () => S.sound('kiss', { x }), 2.7 + S.rand() * 0.5, ['holding-lantern', { seconds: 1.7, look: 'each' }], 0.3,
      ['release', { seconds: 2.3, look: 'up' }], 0.35,
      () => letGo(S, W), 1, ['arm-around', { seconds: 2.3, look: 'up' }]] });
  }

  function letGo(S, W) {
    const C = S.couple, p = C.anchor('lantern');
    W.lamp = { x: p.x, y: p.y * S.aspect, vx: 0, vy: 0, size: C.at.scale * 0.2, tilt: 0, lit: 1, h: 0, spark: 0, y0: p.y * S.aspect, seed: S.rand() * 60 };
    C.hold(null);
    S.sound('release', { x: clamp(p.x / S.cols, 0, 1) });
    W.kicks.push([W.t + 0.25, 0.022, -0.5]);
  }

  function updateShow(S) {
    const W = S.show, B = S.boat, C = S.couple, dt = S.dt, A = S.aspect, sc = C.at.scale, held = C.prop && C.prop.name === 'lantern';
    S.lift += ((W && !W.seated ? 1 : 0) - S.lift) * damp(W ? 0.9 : 0.4, dt);
    const N = W && W.lamp;
    // The lamp on the pole steps back while the other one has the stage
    const away = N ? smooth(1.6, 3.4, (N.y0 - N.y) / sc) : 0, pole = W && !(N && away > 0.02) ? 0.3 : W ? 0.3 + 0.7 * away : 1;
    B.pole += (pole - B.pole) * damp(1.1, dt); B.mid += ((held ? Math.min(1, C.prop.lit) : N ? 1 / (1 + Math.pow((N.y0 - N.y) / sc * 1.3, 2)) : 0) - B.mid) * damp(2.5, dt);
    // The wick catches: a small flame that nearly dies, then the paper fills with light
    if (held && W && W.lighting) { const q = W.lighting += dt; C.prop.lit = 1.05 * (0.34 * smooth(0, 0.25, q) * (1 - 0.6 * smooth(0.3, 0.55, q)) + 0.864 * smooth(0.55, 1.9, q)); }
    LAMP_AT.x = B.lamp.x; LAMP_AT.y = B.lamp.y; LIT.warm = 0.95 * B.pole; LIT.warmReach = 1.7;
    if (held && C.prop.lit > 0.3) LIT.warmReach = 0.95;
    else if (N) {
      // Its light on their faces fades as it climbs, until the pole lamp is the stronger one again
      const far = (N.y0 - N.y) / sc, w = 1.02 * N.lit / (1 + far * far * 1.1);
      if (w > LIT.warm) { LAMP_AT.x = N.x; LAMP_AT.y = N.y / A; LIT.warm = w; LIT.warmReach = 0.95 + far * 1.2; }
    }
    C.light(LIT);
    updateSparks(S);
    if (!W) { idle(S); return; }

    W.t += dt;
    for (const k of W.kicks) if (k[0] > 0 && W.t >= k[0]) { kick(S, k[1], k[2]); k[0] = 0; }
    if (!N) return;
    if (!W.left) {
      const g = N.t = (N.t || 0) + dt, st = S.layout.stage, up = clamp((N.y0 - N.y) / N.y0, 0, 1);
      // Hesitates in their hands, then warm air takes it. The wind leads it, the open sky keeps it
      const want = -(1.6 + 7 * smooth(0, 7, g)) * (1 + 0.16 * Noise.noise2(g * 0.35, N.seed));
      N.vy += (want - N.vy) * damp(1.1, dt);
      // It drifts out over the open water, where its light can lie on the lake, and climbs past the dancers through the quiet part of the sky
      // (on a phone there is no room beside them: straight up, between the two)
      const goal = lerp(st.x0, st.x1, S.bay ? 0.46 : 0.18 + 0.05 * up);
      const wx = clamp((goal - N.x) * 0.4, -7, 7) * smooth(0.6, 4, g) + S.wind.at(N.x, N.y / A) * 2 + 1.5 * Noise.noise2(g * 0.22, N.seed + 9) + 1.2 * Math.sin(g * 0.9 + N.seed) * smooth(0, 4, g);
      N.vx += (wx - N.vx) * damp(0.9, dt);
      N.x += N.vx * dt; N.y += N.vy * dt;
      const lean = N.vx * 0.035 + 0.09 * Math.sin(g * 1.45 + N.seed) * smooth(0, 3, g);
      N.tilt += (lean - N.tilt) * damp(2, dt);
      N.size = sc * 0.2 * lerp(1, 0.42, smooth(0.04, 0.95, up));
      N.lit = 0.96 + 0.13 * Noise.noise2(S.t * 2.6, 3) + 0.08 * Noise.noise2(S.t * 7, 8);
      // Sparks stay a little behind it and thin out
      if ((N.spark -= dt) < 0) {
        N.spark = 0.07 + S.rand() * 0.16;
        const p = S.sparks[S.si = (S.si + 1) % S.sparks.length];
        p.x = N.x + (S.rand() - 0.5) * N.size * 0.7; p.y = N.y + N.size * (0.4 + S.rand() * 0.3); p.vx = N.vx * 0.5 + (S.rand() - 0.5) * 1.6; p.vy = N.vy * (0.25 + S.rand() * 0.35); p.k = 1; p.life = 2.2 + S.rand() * 3; p.seed = S.rand() * 90;
      }
      // Stars it passes twinkle
      for (const s of S.stars) if (Math.abs(s.x - N.x) < 11 && Math.abs(s.y - N.y) < 11) s.flash = Math.max(s.flash, 0.35 + 0.4 * Noise.noise2(s.seed, S.t));
      if (N.y < -N.size * 3) W.left = true;
      if (!W.sitAt && up > 0.52 && !C.busy) {
        W.sitAt = W.t; C.pose('sitting', { seconds: 3.1, look: 'up' });
        W.kicks.push([W.t + 0.9, 0.08, 0.8], [W.t + 2.3, -0.075, 2]);
      }
    }
    if (W.sitAt && C.name === 'sitting' && !C.busy) W.seated = true;
    if (W.left && W.seated && (W.flown += dt) > 0.6) {
      S.show = null; B.idle = 14 + S.rand() * 16;
      const p = C.anchor('top');
      S.note(p.x, p.y - 2);           // as if it had carried the words up there
    }
  }
  const LAMP_AT = { x: 0, y: 0 }, LIT = { warm: 1, warmAt: LAMP_AT, warmReach: 1.7 };

  // Between two lanterns: small things, never on a beat
  function idle(S) {
    const B = S.boat, C = S.couple, R = S.rand;
    if ((B.idle -= S.dt) > 0 || C.busy) return;
    B.idle = 9 + R() * 26;
    const q = R();
    if (C.name !== 'sitting') C.pose('sitting', { look: 'up' });
    else if (q < 0.3) C.pose('arm-around', { sit: true, look: 'up' });
    else if (q < 0.55) C.pose('leaning-together', { sit: true, look: R() < 0.5 ? 'up' : 'out' });
    else { C.look(q < 0.75 ? 'each' : q < 0.88 ? 'out' : 'up'); B.idle = 3 + R() * 6; }
  }

  function updateSparks(S) {
    const dt = S.dt;
    for (const p of S.sparks) if (p.k > 0) {
      p.k -= dt / p.life; p.vy += (-2.2 - p.vy) * dt * 0.5; p.vx += (S.wind.x * 2 + 1.6 * Noise.noise2(S.t * 0.5, p.seed) - p.vx) * dt * 0.8;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }

  // In the air: in front of sky and jellyfish, behind the hands that let it go
  function flight(fb, t, S) {
    const A = S.aspect, N = S.show && S.show.lamp;
    for (const p of S.sparks) if (p.k > 0) {
      const c = Math.floor(p.x), r = Math.floor(p.y / A);
      if (!fb.inside(c, r)) continue;
      const a = Math.min(1, p.k * 1.4) * (0.55 + 0.45 * Noise.noise2(t * 2.6, p.seed));
      fb.ink(r * fb.cols + c, EMBER[p.k > 0.8 ? 1 : p.k > 0.5 ? 2 : p.k > 0.25 ? 3 : 4], 1, 0.62 + 0.2 * p.k, 0.30 + 0.25 * p.k, clamp(a, 0, 1), a * 0.7);
    }
    if (N && !S.show.left) WOL.drawLantern(fb, S, N.x, N.y / A, N.size, { tilt: N.tilt, lit: N.lit, halo: 0.32, reach: 3.6 });
  }

  /* Its light on the water: a path of broken glints from the far shore towards
     us, brightest where the lantern would be mirrored */
  function glints(fb, t, S) {
    const B = S.boat, W = S.show, A = S.aspect, hz = S.hz, n = fb.rows - hz;
    for (const q of B.rings) if ((q.t += S.dt) < 3.4) wake(fb, S, q);
    if (!W) return;
    const N = W.lamp, held = !N && S.couple.prop;
    if (W.left || !N && !held) return;
    const p = held ? S.couple.anchor('lantern') : null, x = N ? N.x : p.x, y = N ? N.y / A : p.y, up = N ? clamp((N.y0 - N.y) / N.y0, 0, 1) : 0;
    const power = (N ? N.lit * (1 - 0.45 * up) : S.couple.flick || 0) * (N ? smooth(-N.size * 2, N.size * 3, N.y) : 1), line = lerp(B.row, hz, smooth(0.02, 0.4, up)), at = clamp((hz - y) / hz, 0, 1);
    for (let r = Math.max(hz, Math.floor(line)); r < fb.rows; r++) {
      const d = (r - hz + 0.5) / n, e = (d - at) / 0.34, bright = power * (0.62 + 0.62 * Math.exp(-e * e)) * smooth(line - 1, line + 2, r), wide = (2.4 + 7 * d + 2 * Math.exp(-e * e)) * (0.9 + 0.5 * Noise.noise2(r * 0.9, t * 0.8 + 3) + 0.3 * Noise.hash2(r, 5));
      const mid = x + S.ripple.at(clamp(x, 0, fb.cols - 1), r - hz) * (2 + 6 * d);
      for (let c = Math.max(0, Math.floor(mid - wide)); c <= Math.min(fb.cols - 1, mid + wide); c++) {
        const u = (c + 0.5 - mid) / wide, w = S.ripple.at(c, r - hz), v = Noise.hash2(c >> 1, r);
        const gap = smooth(-0.12, 0.3, w + (v - 0.5) * 0.7 + 0.42 - Math.abs(u) * 0.4), bar = smooth(-0.85, 0.25, Math.sin(r * 2.3 - t * 1.2 + w * 4 + u)), q = bright * (1 - u * u) * gap * (0.22 + 0.78 * bar);
        if (q < 0.03) continue;
        const i = r * fb.cols + c;
        fb.light(i, 1, 0.52, 0.2, q * 0.55);
        if (q > 0.14) fb.ink(i, WAVE[clamp((q * 5 + 1) | 0, 2, 5)][(v * 4) | 0], 1, 0.62 + 0.25 * q, 0.30 + 0.3 * q, Math.min(1, q * 1.5), q * 0.9);
      }
    }
  }

  // A low wave that runs out from the hull when it rocks
  function wake(fb, S, q) {
    const B = S.boat, A = S.aspect, k = B.k, age = q.t / 3.4, rx = (11 + 17 * age) * k, ry = (2.6 + 5.5 * age) * k, cy = B.row * A + 2.4 * k, p = q.k * (1 - age) * smooth(0, 0.12, age);
    if (p < 0.03) return;
    for (let i = 0, m = Math.ceil(rx * 2.6); i < m; i++) {
      const a = i / m * TAU, c = Math.floor(B.x + Math.cos(a) * rx), r = Math.floor((cy + Math.sin(a) * ry) / A);
      if (r < S.hz + 1 || !fb.inside(c, r)) continue;
      const w = 0.5 + 0.7 * S.ripple.at(c, r - S.hz), e = p * clamp(w, 0, 1) * (0.7 + 0.3 * Math.cos(a) * q.side), j = r * fb.cols + c;
      if (e > 0.08) fb.ink(j, WAVE[2][(Noise.hash2(c, r) * 4) | 0], 0.62, 0.56, 0.95, Math.min(1, e * 1.3), e * 0.25);
    }
  }

  // Cheap: the hull with a margin, the pole with its lamp, and the two themselves
  function onBoat(S, x, y) {
    const B = S.boat;
    if (!B) return false;
    const u = (x - B.x) / B.k, v = (y - B.row) * S.aspect / B.k;
    return (Math.abs(u) < 12.6 && v > -3.2 && v < 3.6) || (u > -11 && u < -6 && v > -9.6 && v < 0) || S.couple.hit(x, y);
  }

  function hullAt(ctx, W, B, y) {
    ctx.translate(W * 0.5, y + B.bob); ctx.rotate(B.tilt); ctx.scale(B.k, B.k);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  const tone = (a, b, k) => '#' + Color.mix(a[0] === '#' ? Color.hex(a) : a, Color.hex(b), clamp(k, 0, 1)).map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
  function paintInside(ctx, W, H, B) {
    hullAt(ctx, W, B, 10 * B.k);
    ctx.fillStyle = '#1d1230'; ctx.beginPath(); ctx.moveTo(-12, -2.2); ctx.quadraticCurveTo(0, -1.5, 12, -2.6); ctx.quadraticCurveTo(0, 2.6, -12, -2.2); ctx.fill();
    ctx.strokeStyle = '#7d5063'; ctx.lineWidth = 0.32; ctx.beginPath(); ctx.moveTo(-11.6, -2.1); ctx.quadraticCurveTo(0, -1.5, 11.6, -2.5); ctx.stroke();
    ctx.strokeStyle = '#6a4038'; ctx.lineWidth = 0.42; ctx.beginPath(); ctx.moveTo(-10, -1.4); ctx.lineTo(-10, -8.5); ctx.quadraticCurveTo(-9.9, -9, -9, -9); ctx.lineTo(-8.2, -9); ctx.lineTo(-8.2, -7.9); ctx.stroke();
    ctx.fillStyle = '#8a4a2c'; ctx.fillRect(-8.75, -8.1, 1.1, 0.4); ctx.fillRect(-8.75, -5, 1.1, 0.35);
    ctx.fillStyle = tone('#6e3a2a', '#ffdc94', 0.12 + 0.88 * B.pole); ctx.beginPath(); ctx.ellipse(-8.2, -6.3, 1.05, 1.4, 0, 0, TAU); ctx.fill();
  }
  function paintHull(ctx, W, H, B) {
    hullAt(ctx, W, B, 3.6 * B.k);
    const wood = ctx.createLinearGradient(-11, 0, 9, 1);
    wood.addColorStop(0, '#3a1f30'); wood.addColorStop(0.35, '#1d1230'); wood.addColorStop(1, '#140d2a');
    ctx.fillStyle = wood; ctx.beginPath(); ctx.moveTo(-12, -2.2); ctx.quadraticCurveTo(0, 1.3, 12, -2.6); ctx.quadraticCurveTo(9.8, 3, 5, 3.2); ctx.lineTo(-6, 3.2); ctx.quadraticCurveTo(-10.4, 2.8, -12, -2.2); ctx.fill();
    // Planks, then the edge: warm by the lantern, cooler away from it
    ctx.strokeStyle = 'rgba(120,84,120,.38)'; ctx.lineWidth = 0.24;
    ctx.beginPath(); ctx.moveTo(-11.2, -0.5); ctx.quadraticCurveTo(0, 2.5, 11, -0.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9.9, 1.2); ctx.quadraticCurveTo(0, 3.2, 9.6, 0.9); ctx.stroke();
    const edge = ctx.createLinearGradient(-11, 0, 11, 0);
    edge.addColorStop(0, tone('#8a6496', '#ffb070', B.pole)); edge.addColorStop(0.45, tone(tone('#8a6496', '#c9805c', B.pole), '#ffbe80', B.mid)); edge.addColorStop(0.75, tone(tone('#8a6496', '#a2706f', B.pole), '#d68a68', B.mid)); edge.addColorStop(1, '#8a6496');
    ctx.strokeStyle = edge; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-11.6, -2); ctx.quadraticCurveTo(0, 1.5, 11.6, -2.4); ctx.stroke();
  }

  function boat(fb, t, S) {
    const B = S.boat, A = S.aspect, k = B.k, flick = (0.85 + 0.15 * Noise.noise2(t * 2.1, 3) + 0.2 * S.music.bass) * B.pole, lx = B.lamp.x, ly = B.lamp.y * A;
    // Lamp light on the water and on the air
    const wide = 11 * k, tall = 15 * k;
    for (let r = Math.max(0, Math.floor((ly - wide) / A)); r < Math.min(fb.rows, (ly + tall) / A); r++) for (let c = Math.max(0, Math.floor(lx - wide)); c < Math.min(fb.cols, lx + wide); c++) {
      const dx = c + 0.5 - lx, dy = (r + 0.5) * A - ly, below = dy > 4 * k, d = below ? Math.abs(dx) / (2.2 * k) + dy / tall + Math.abs(S.ripple.at(c, Math.max(0, r - S.hz))) * 0.5 : Math.hypot(dx, dy) / (8 * k);
      if (d < 1) { const q = (1 - d) * (1 - d) * flick * (below ? 0.62 : 0.5); fb.light(r * fb.cols + c, 1, 0.56, 0.24, q); }
    }
    if (t >= B.next) { B.next = t + 1 / (S.show ? 24 : 15); B.inside.paint((ctx, w, h) => paintInside(ctx, w, h, B), WOOD); B.hull.paint((ctx, w, h) => paintHull(ctx, w, h, B), WOOD); }
    const hull = B.hull.fb, x0 = Math.round(B.x - hull.cols / 2), r0 = Math.round(B.row), h0 = r0 - Math.round(3.6 * k / A);
    // Its own reflection, dark and a little shaken
    const base = r0 + Math.round((3.2 * k + B.bob) / A);
    for (let q = 0; q < 6; q++) for (let c = 0; c < hull.cols; c++) {
      const s = (base - h0 - 1 - q) * hull.cols + c, r = base + q, x = x0 + c + Math.round(S.ripple.at(Math.max(0, x0 + c), Math.max(0, r - S.hz)) * 1.6);
      if (s >= 0 && hull.cov[s] > 0.3 && fb.inside(x, r)) fb.back(r * fb.cols + x, hull.br[s] * 0.5, hull.bg[s] * 0.5, hull.bb[s] * 0.55, 0.66 - q * 0.1);
    }
    glints(fb, t, S);
    fb.blit(B.inside.fb, x0, r0 - Math.round(10 * k / A));
    S.couple.draw(fb); S.pets.draw(fb, 'boat');
    fb.blit(hull, x0, h0);
    const c = Math.floor(lx), r = Math.floor(ly / A);
    if (fb.inside(c, r)) fb.ink(r * fb.cols + c, LAMP, 1, 0.86, 0.55, B.pole, 1.5 * flick);
  }
  const WOOD = { ramp: 'bark', fill: 0.94, ink: 1.06 }, LAMP = glyph('●');

  /* Now and then: the cat sleeps in the stern of the boat, or the dog comes along
     the far shore and sits down under the stars. The water mirrors him by itself. */
  function pets(S) {
    const B = S.boat, k = B.k, A = S.aspect, st = S.layout.stage;
    return [
      { kind: 'cat', id: 'boat', layer: 'boat', pup: { first: 'sleeping', acts: ['sleeping', 'sleeping', 'lying', 'sitting', 'begging'] }, there: true, rides: true, at: () => ({ x: B.x + 7.4 * k, y: B.row + (B.bob - 1.5 * k + 7.4 * k * B.tilt) / A, scale: S.couple.at.scale, tilt: B.tilt }), first: 'sleeping', acts: ['sleeping', 'sleeping', 'loaf', 'loaf', 'sitting', 'grooming'], faces: ['right', 'left', 'left'] },
      { kind: 'dog', id: 'shore', layer: 'shore', beside: S.bay ? [-0.95, -1.9] : [0.95, 1.9, 2.8], often: 0.8, pair: 0.4, from: { x: S.bay ? 'right' : 'left', y: S.hz + 0.3 }, at: () => ({ x: S.bay ? S.cols - 9 : st.x0 + 13, y: S.hz + 0.3, scale: S.bay ? 11 : 15 }), gait: 'running', first: 'sitting', acts: ['sitting', 'sitting', 'standing', 'lying'], faces: ['right', 'left', 'away'], stay: [35, 70],
        light: { body: '#241f4c', shade: '#0f0c26', rim: '#a99cff', rimSide: 1, rimPower: 1, show: 0.4, warm: 0 } }
    ];
  }

  /* ---------- Theme ---------- */

  WOL.defineTheme('starry-romance', {
    accent: '#b9a2ff',
    wind: 'calm',
    grade: { bloom: 1.05, vignette: 0.5, gain: 1.04, smooth: 0.85, grain: 0.018, glassTint: [0.045, 0.04, 0.10] },
    trail: { glyphs: '✦✧+·.', colors: Color.palettes.stars, life: [0.7, 1.7], rate: 0.42, gravity: 1.6, drift: 4, spread: 2, glow: 0.9 },

    setup(S) {
      const wide = S.layout.wide, card = S.layout.card;
      // On a phone the lake begins just above the card, so that the boat has water to lie on. Too little room: no boat, the lake stays low
      S.bay = !wide && !!card && card.y0 > 42 && S.cols > 64;
      S.hz = S.pov ? S.pov.hz : S.bay ? card.y0 - 8 : Math.round(S.rows * (wide ? 0.835 : 0.86)); S.hzY = S.hz * S.aspect;
      // Size of the couple follows the open area
      const open = wide && card ? S.W - card.x1 : S.W, tall = wide || !card ? S.hzY : card.y0 * S.aspect;
      S.R = Math.min(open / (wide ? 7.6 : 6.7), tall / 5.1);
      S.fx = S.layout.focus.x; S.coupleY = tall * (wide ? 0.36 : 0.35);
      if (S.pov) { S.R = S.pov.R; S.fx = S.pov.x; S.coupleY = S.pov.y; }       // seen from the blanket on the shore: js/game/parques/lake.js
      S.poleX = S.W * 0.55; S.poleY = S.H * 1.3; S.parX = S.parY = 0; S.turnC = 1; S.turnS = 0;
      S.mood.night = 1;
      S.figures = []; S.open = null; S.still = 0; S.drawing = 0; S.hint = 0;
      S.tmp = [0, 0]; S.form = 0; S.gather = false; S.ring = null; S.danceFrom = 0;
      S.skyTex = paintSky(S); makeStars(S); bakeShore(S);
      S.skyFb = new FrameBuffer(S.cols, S.rows, S.atlas).clear(true); S.band = -1;
      S.light = new Light(S); S.bell = bellPoints();
      S.pair = [makeJelly(S, -1, TEAL, 0.29), makeJelly(S, 1, ROSE, 0.33)];
      S.pair.forEach(J => { J.x = S.fx + J.side * S.R * 2; J.y = S.coupleY; });
      S.motes = Array.from({ length: 260 }, (_, i) => {
        const rim = i < 170, a = rim ? along(i / 170) : S.rand() * TAU, k = rim ? 0.97 + S.rand() * 0.06 : Math.sqrt(S.rand()) * 0.88;
        return { x: heartX(a) * k, y: heartY(a) * k, rim, d: S.rand(), s: S.rand(), c: Color.mix(heartX(a) < 0 ? [0.45, 0.95, 1] : [1, 0.42, 0.66], [1, 0.86, 0.92], 0.25 + S.rand() * 0.4) };
      });
      S.meteors = Array.from({ length: 4 }, () => ({ on: false })); S.nextMeteor = 3.2;
      S.embers = Array.from({ length: 240 }, () => ({ k: 0 })); S.ei = 0;
      S.show = null; S.lift = 0; S.headY = 1e9; S.sparks = Array.from({ length: 48 }, () => ({ k: 0 })); S.si = 0;
      S.ripple = new Field(S.cols, (S.pov ? S.pov.foot : S.rows) - S.hz, 4, 1); S.nextRipple = 0;
      if (!S.pov && (wide || S.bay)) { makeBoat(S); S.pets = WOL.cameos(S, pets); }
      S.dance = choreography(0);
    },

    update(S) { updateFigures(S); updateStars(S); updateCouple(S); updateMeteors(S); if (S.boat) { updateBoat(S); S.pets.update(S.dt); } },

    click(S, x, y) {
      if (S.pets && S.pets.click(x, y)) return;
      // The boat first. While the lantern is on its way a click there does nothing at all
      if (onBoat(S, x, y)) { endFigure(S); if (!S.show) startShow(S); return; }
      const N = S.show && S.show.lamp;
      if (N && Math.hypot(x - N.x, y * S.aspect - N.y) < N.size + 2) return;
      if (inSky(S, x, y * S.aspect)) { if (tapSky(S, x, y * S.aspect)) return; } else if (S.open) { endFigure(S); return; }
      const Y = y * S.aspect, gx = x, gy = Math.min(Y, S.hzY - 3), from = x > S.W / 2 ? -1 : 1;
      shoot(S, gx + from * (55 + S.rand() * 30), Math.max(-6, gy - 60 - S.rand() * 25), [gx, gy]);
    },

    hot(S, x, y) {
      if (S.pets && S.pets.hot(x, y)) return true;
      if (onBoat(S, x, y)) return !S.show;
      const Y = y * S.aspect;
      if (!inSky(S, x, Y)) return false;
      const s = S.open ? S.open : starAt(S, x, Y);
      return !!s && (s === S.open || s.b > 0.36 || s.links > 0);
    },

    layers: [
      { name: 'sky', draw: sky },
      { name: 'stars', draw: stars },
      { name: 'couple', draw: couple },
      { name: 'far shore', draw(fb, t, S) { S.pets.draw(fb, 'shore'); }, when: S => !!S.pets },
      { name: 'water', draw: water },
      { name: 'flight', draw: flight, when: S => !!S.boat },      // after the water: its mirror image is painted by glints()
      { name: 'boat', draw: boat, when: S => !!S.boat }
    ]
  });
})();
