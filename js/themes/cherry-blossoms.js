/* ========================================
   THEME / CHERRY BLOSSOMS

   A Japanese garden on a still spring morning. A vermilion bridge over a koi
   pond, a torii in the mist, and an old sakura leaning in over the water.

   Everything above the waterline is painted into one buffer, S.world. The pond
   reads that same buffer upside down through its ripples, so whatever happens
   above (drifting mist, swaying branches) happens in the water too.

   The koi are simulated: a wave travels down the spine, its rate follows the
   swimming speed, and the body bends into every turn.

   Units are the engine's square units (1 = one cell width) unless a name
   says rows.
   ======================================== */

(function () {
  const { Noise, Color, Particles, SubBuffer, FrameBuffer, Field, smooth, clamp, lerp, damp, glyph } = WOL;
  const TAU = Math.PI * 2;

  /* ---------- Palette ---------- */

  const SKY = Color.ramp([[0, '#7fb3c0'], [0.28, '#a9d0d3'], [0.52, '#dfe0da'], [0.76, '#fcdcd6'], [1, '#ffecdc']]);
  const SAKURA = Color.ramp([[0, '#6d2f58'], [0.2, '#a9557f'], [0.4, '#dd86a8'], [0.6, '#f7adc4'], [0.8, '#ffd6de'], [1, '#fff8f2']]);
  const GREEN = Color.ramp([[0, '#12302f'], [0.28, '#2b5a48'], [0.52, '#558c5c'], [0.76, '#9ac178'], [1, '#e2ecb4']]);
  const STONE = Color.ramp([[0, '#27343b'], [0.3, '#53646a'], [0.58, '#8b9a96'], [0.8, '#c4cbbf'], [1, '#f3f3e6']]);
  const BARK = Color.ramp([[0, '#1f131c'], [0.3, '#402c36'], [0.58, '#6f5153'], [0.8, '#a88579'], [1, '#e6cab6']]);
  const VERMILION = Color.ramp([[0, '#3a0b18'], [0.25, '#7c1a20'], [0.5, '#c4341f'], [0.72, '#ee5c36'], [0.9, '#ff9468'], [1, '#ffd0a8']]);
  const MIST = [0.97, 0.89, 0.86], DEEP = [0.055, 0.25, 0.27];
  const css = c => `rgb(${clamp(c[0], 0, 1) * 255 | 0},${clamp(c[1], 0, 1) * 255 | 0},${clamp(c[2], 0, 1) * 255 | 0})`;
  const tone = (ramp, l, haze, k) => css(haze ? Color.mix(ramp.at(l), haze, k) : ramp.at(l));

  /* ---------- The light: day, dusk, night, morning ----------
     One slow loop of about seven minutes that begins in full daylight. The
     garden is painted once, for the day. The hour is laid over it as coloured
     light, one colour per plane, multiplied in while the slices of the world are
     put down. So the light moves a little in every frame, nothing is ever
     repainted at once, and a row of ones is exactly the picture of the day.

     peak, far     Mt. Fuji above, the hills below    sun     the disc and its glow
     shore         torii, trees across the water      cloud   clouds, under: their bellies
     bridge, near  the bridge; bank and sakura        water   glints, rings, koi
     deep, shallow the pond itself                    v       glow, stars, night, lamps
     body, dark, rim   light on the two people        who     how much colour, how strong the rim  */
  const KEYS = (() => {
    const day = { sky: SKY, peak: [1, 1, 1], far: [1, 1, 1], shore: [1, 1, 1], bridge: [1, 1, 1], near: [1, 1, 1], mist: MIST, deep: DEEP, shallow: [0.03, 0.12, 0.12], sun: [1, 0.9, 0.8], disc: [1, 0.96, 0.82], cloud: [1, 1, 1], under: [1, 1, 1], water: [1, 1, 1], v: [1, 0, 0, 0], body: '#5e4358', dark: '#3a2946', rim: '#fff4e0', who: [0.5, 0.85] };
    const gold = { sky: ['#7d9db8', '#c6bdb8', '#f3cfa6', '#ffbd8c', '#ffdba6'], peak: [1.03, 0.9, 0.8], far: [1.02, 0.86, 0.76], shore: [1.05, 0.88, 0.72], bridge: [1.05, 0.93, 0.78], near: [1.03, 0.9, 0.78], mist: [1, 0.81, 0.66], deep: [0.075, 0.215, 0.25], shallow: [0.06, 0.11, 0.1], sun: [1, 0.72, 0.42], disc: [1, 0.86, 0.56], cloud: [1, 0.93, 0.88], under: [1, 0.84, 0.7], water: [1.02, 0.9, 0.78], v: [1.5, 0, 0.08, 0.25], body: '#5c3a50', dark: '#38223c', rim: '#ffe0a4', who: [0.46, 1] };
    const pink = { sky: ['#565896', '#a072a8', '#e58ca6', '#ff9f88', '#ffcb94'], peak: [1.14, 0.8, 0.85], far: [0.9, 0.55, 0.68], shore: [0.96, 0.62, 0.6], bridge: [1, 0.72, 0.64], near: [0.95, 0.66, 0.72], mist: [0.99, 0.63, 0.6], deep: [0.085, 0.13, 0.24], shallow: [0.08, 0.06, 0.09], sun: [1, 0.5, 0.36], disc: [1, 0.6, 0.38], cloud: [0.86, 0.62, 0.76], under: [1.04, 0.62, 0.6], water: [1, 0.74, 0.74], v: [1.7, 0.12, 0.38, 0.35], body: '#4a2a4c', dark: '#2a1636', rim: '#ffc09a', who: [0.4, 1.05] };
    const violet = { sky: ['#262659', '#4d3d80', '#8b5596', '#cd7893', '#f0a392'], peak: [0.82, 0.47, 0.7], far: [0.56, 0.4, 0.66], shore: [0.55, 0.4, 0.54], bridge: [0.68, 0.45, 0.52], near: [0.62, 0.46, 0.64], mist: [0.66, 0.42, 0.6], deep: [0.05, 0.075, 0.2], shallow: [0.05, 0.04, 0.08], sun: [0.95, 0.42, 0.45], disc: [1, 0.5, 0.4], cloud: [0.46, 0.36, 0.6], under: [0.72, 0.42, 0.56], water: [0.72, 0.56, 0.78], v: [0.9, 0.6, 0.72, 0.68], body: '#40305e', dark: '#221a3e', rim: '#f2a4b8', who: [0.42, 0.9] };
    const night = { sky: ['#0d1136', '#17194a', '#2a2860', '#473873', '#6d4d80'], peak: [0.34, 0.33, 0.58], far: [0.25, 0.24, 0.44], shore: [0.26, 0.24, 0.4], bridge: [0.4, 0.27, 0.36], near: [0.42, 0.33, 0.54], mist: [0.31, 0.25, 0.45], deep: [0.022, 0.045, 0.14], shallow: [0.012, 0.02, 0.05], sun: [0.6, 0.35, 0.5], disc: [0.8, 0.4, 0.4], cloud: [0.2, 0.18, 0.36], under: [0.27, 0.21, 0.4], water: [0.38, 0.37, 0.62], v: [0, 1, 1, 1], body: '#3a3c6e', dark: '#1e1f48', rim: '#b4b9ff', who: [0.54, 0.7] };
    const dawn = { sky: ['#6d8fb4', '#a5b8cc', '#e0cfd8', '#f9cfc6', '#ffe0c6'], peak: [1.02, 0.88, 0.92], far: [0.86, 0.84, 0.94], shore: [0.84, 0.82, 0.86], bridge: [0.92, 0.85, 0.86], near: [0.88, 0.84, 0.92], mist: [0.96, 0.82, 0.82], deep: [0.05, 0.19, 0.245], shallow: [0.035, 0.09, 0.1], sun: [1, 0.8, 0.68], disc: [1, 0.9, 0.74], cloud: [0.96, 0.9, 0.95], under: [1, 0.88, 0.86], water: [0.92, 0.9, 0.95], v: [1, 0.04, 0.16, 0.3], body: '#5a4a66', dark: '#383050', rim: '#ffe8d4', who: [0.5, 0.8] };
    for (const k of [gold, pink, violet, night, dawn]) k.sky = Color.ramp(k.sky);
    for (const k of [day, gold, pink, violet, night, dawn]) for (const c of ['body', 'dark', 'rim']) k[c] = Color.hex(k[c]);
    return [[0, day], [0.14, day], [0.26, gold], [0.36, pink], [0.46, violet], [0.56, night], [0.79, night], [0.89, dawn], [1, day]];
  })();
  const GLOW = 0, STARS = 1, NIGHT = 2, LAMPS = 3;

  let clock = 0; WOL.cherryClock = p => { clock = p; };              // from one view of the pond to the other the hour stays
  function dayLight(S) {
    const held = parseFloat(S.options.phase), light = { sky: SKY.lut.slice() }, from = KEYS[0][1];
    for (const k in from) if (k !== 'sky') light[k] = Float32Array.from(from[k]);
    S.light = light;
    S.cycle = { p: held >= 0 ? held % 1 : clock, held: held >= 0, len: 420, last: -1 }; clock = 0;
    stepLight(S, 0);
  }

  function stepLight(S, dt) {
    const C = S.cycle, L = S.light, G = S.G;
    if (!C.held && (C.p += dt / C.len) >= 1) { C.p -= 1; C.len = 380 + 90 * S.rand(); }       // no two days are equally long
    if (Math.abs(C.p - C.last) < 0.00025) return;
    const p = C.last = C.p;
    let i = 0; while (p >= KEYS[i + 1][0]) i++;
    const A = KEYS[i][1], B = KEYS[i + 1][1], f = smooth(KEYS[i][0], KEYS[i + 1][0], p);
    L.plain = A === B && A === KEYS[0][1];
    for (const k in A) { const a = k === 'sky' ? A.sky.lut : A[k], b = k === 'sky' ? B.sky.lut : B[k], o = L[k]; for (let n = 0; n < o.length; n++) o[n] = a[n] + (b[n] - a[n]) * f; }
    // The sun goes down behind the shoulder of Mt. Fuji and comes back from the left
    const set = p < 0.6 ? smooth(0.12, 0.42, p) : 0, rise = p < 0.6 ? 0 : smooth(1, 0.82, p);
    L.x = G.sunX + G.w * (0.045 * set - 0.17 * rise); L.y = lerp(G.sunY, G.wl - 12 * G.u, set + rise);
    S.mood.night = L.v[NIGHT];
  }

  /* ---------- Small 3D kit ---------- */

  function mul(A, B, o) {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6];
    return o;
  }
  /* A thin plate in the air: its normal starts vertical, tips by th towards the
     compass direction az, and the plate turns in its own plane by roll. */
  const Ta = [0, 0, 0, 0, 1, 0, 0, 0, 0], Tb = [0, 0, 0, 0, 0, 0, 0, 0, 1], Tc = [0, 0, 0, 0, 0, 1, 0, 0, 0], T1 = new Array(9), T2 = new Array(9), T3 = new Array(9);
  const VIEW = (a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; })(0.62);   // we look down a little
  function plate(th, az, roll) {
    let c = Math.cos(az), s = Math.sin(az);
    Ta[0] = c; Ta[2] = -s; Ta[6] = s; Ta[8] = c;
    c = Math.cos(th); s = Math.sin(th);
    Tb[0] = c; Tb[1] = s; Tb[3] = -s; Tb[4] = c;
    c = Math.cos(roll); s = Math.sin(roll);
    Tc[0] = c; Tc[1] = -s; Tc[6] = -s; Tc[7] = -c;
    return mul(VIEW, mul(Ta, mul(Tb, Tc, T1), T2), T3);
  }

  // A grid of points; v holds the screen vertices [x y z r g b], nor their normals
  class Sheet {
    constructor(nu, nv) {
      this.nu = nu; this.nv = nv; this.n = (nu + 1) * (nv + 1);
      this.p = new Float32Array(this.n * 3); this.nor = new Float32Array(this.n * 3);
      this.v = Array.from({ length: this.n }, () => new Float32Array(6));
    }
    build(fn) {
      let k = 0;
      for (let j = 0; j <= this.nv; j++) for (let i = 0; i <= this.nu; i++, k += 3) this.p.set(fn(i / this.nu * 2 - 1, j / this.nv), k);
      return this;
    }
    project(M, x, y, z, s) {
      const { nu, nv, p, v, nor } = this, w = nu + 1;
      for (let i = 0, k = 0; i < this.n; i++, k += 3) {
        const a = p[k], b = p[k + 1], c = p[k + 2], o = v[i];
        o[0] = x + (M[0] * a + M[1] * b + M[2] * c) * s;
        o[1] = y - (M[3] * a + M[4] * b + M[5] * c) * s;
        o[2] = z + (M[6] * a + M[7] * b + M[8] * c) * s;
      }
      for (let j = 0, i = 0; j <= nv; j++) for (let e = 0; e <= nu; e++, i++) {
        const l = v[e ? i - 1 : i], r = v[e < nu ? i + 1 : i], d = v[j ? i - w : i], t = v[j < nv ? i + w : i];
        const ax = r[0] - l[0], ay = l[1] - r[1], az = r[2] - l[2], bx = t[0] - d[0], by = d[1] - t[1], bz = t[2] - d[2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, q = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nor[i * 3] = nx / q; nor[i * 3 + 1] = ny / q; nor[i * 3 + 2] = nz / q;
      }
    }
    fill(sub) {
      const { nu, nv, v } = this, w = nu + 1;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const k = j * w + i;
        sub.tri(v[k], v[k + 1], v[k + w], 1, 0);
        sub.tri(v[k + 1], v[k + w + 1], v[k + w], 1, 0);
      }
    }
  }

  /* ---------- Slow layers, a slice of rows per frame ---------- */

  class Sliced {
    constructor(S, r0, r1, slices, fb) {
      this.fb = fb || new FrameBuffer(S.cols, S.rows, S.atlas);
      this.r0 = Math.max(0, r0 | 0); this.r1 = Math.min(S.rows, Math.ceil(r1)); this.n = slices; this.k = -1;
    }
    // paint(r0, r1): rows to redraw. The first call paints everything.
    next(paint) {
      const { fb, r0, r1, n } = this, h = r1 - r0, all = this.k < 0;
      const a = all ? r0 : r0 + (h * this.k / n | 0), b = all ? r1 : r0 + (h * (this.k + 1) / n | 0), i = a * fb.cols, j = b * fb.cols;
      fb.gl.fill(0, i, j); fb.ia.fill(0, i, j); fb.glow.fill(0, i, j); fb.flags.fill(0, i, j); fb.cov.fill(0, i, j); fb.lov.fill(0, i, j);
      paint(a, b);
      this.k = (this.k + 1) % n;
      return fb;
    }
  }

  // Which parts of each sample row hold paint, so empty air costs nothing
  function spansOf(src) {
    const pad = 12;
    src.spans = Array.from({ length: src.h }, (_, y) => {
      const list = []; let from = -1, last = -99;
      for (let x = 0; x < src.w; x++) if (src.a[y * src.w + x] > 0.05) {
        if (x - last > pad * 2) { if (from >= 0) list.push(Math.max(0, from - pad), Math.min(src.w - 2, last + pad)); from = x; }
        last = x;
      }
      if (from >= 0) list.push(Math.max(0, from - pad), Math.min(src.w - 2, last + pad));
      return list;
    });
    return src;
  }

  /* Bend a painted layer in the wind. Every sample is fetched from a little to
     the side and above, in fractions of a sample, which keeps the sway smooth.
     amount(x, y, out) fills out[0], out[1] in units; looked up every 8 units. */
  const sx_ = new Float32Array(1024), sy_ = new Float32Array(1024), pair = [0, 0];
  function bend(dst, src, r0, r1, amount) {
    const w = src.w, h = src.h, last = Math.ceil(w / 16) + 1, ky = 3 / src.aspect, { r: R, g: G, b: B, a: A } = src;
    for (let y = r0 * 3; y < r1 * 3; y++) {
      if (amount && y % 3 === 0) for (let k = 0; k <= last; k++) { amount(k * 8, y / ky, pair); sx_[k] = pair[0] * 2; sy_[k] = pair[1] * ky; }
      const spans = src.spans[y];
      for (let n = 0; n < spans.length; n += 2) for (let x = spans[n], i = y * w + x; x <= spans[n + 1]; x++, i++) {
        let s, r, g, b;
        if (amount) {
          const k = x >> 4, f = (x & 15) / 16, X = x - (sx_[k] + (sx_[k + 1] - sx_[k]) * f), Y = y - (sy_[k] + (sy_[k + 1] - sy_[k]) * f);
          const ix = Math.floor(X), iy = Math.floor(Y);
          if (ix < 0 || iy < 0 || ix >= w - 1 || iy >= h - 1) continue;
          const u = X - ix, v = Y - iy, j = iy * w + ix;
          const p = A[j] * (1 - u) * (1 - v), q = A[j + 1] * u * (1 - v), e = A[j + w] * (1 - u) * v, o = A[j + w + 1] * u * v;
          s = p + q + e + o;
          if (s < 0.28) continue;
          r = (R[j] * p + R[j + 1] * q + R[j + w] * e + R[j + w + 1] * o) / s;
          g = (G[j] * p + G[j + 1] * q + G[j + w] * e + G[j + w + 1] * o) / s;
          b = (B[j] * p + B[j + 1] * q + B[j + w] * e + B[j + w + 1] * o) / s;
        } else { s = A[i]; if (s < 0.28) continue; r = R[i]; g = G[i]; b = B[i]; }
        const o = dst.a[i];
        if (o > 0 && s < 0.95) { dst.r[i] += (r - dst.r[i]) * s; dst.g[i] += (g - dst.g[i]) * s; dst.b[i] += (b - dst.b[i]) * s; }
        else { dst.r[i] = r; dst.g[i] = g; dst.b[i] = b; }
        if (s > o) dst.a[i] = s;
      }
    }
    dst.x0 = 0; dst.x1 = w - 1; dst.y0 = Math.min(dst.y0, r0 * 3); dst.y1 = Math.max(dst.y1, r1 * 3 - 1);
  }

  /* ---------- Composition ---------- */

  /* The same pond with her eyes: she stands on the bridge and looks out over the railing. No bridge to
     be seen but the beam under her hands, no banks; what swims below her is large */
  function fromBridge(S) {
    const a = S.aspect, W = S.W, H = S.H, u = Math.min(W / 280, H / 158), row = Math.round(H * 0.4 / a), wl = row * a, X = f => f * W;
    return { pov: true, x0: 0, x1: W, w: W, h: H, u, tall: false, X, row, wl, end: H * 0.9, near: 1.62, away: 0.42, peak: X(0.47), torii: X(0.72), bridge: X(0.5), half: 0, rail: H * 0.87,
      lantern: W + 90 * u, root: W + 25 * u, rootY: wl + 27 * u, sunX: X(0.31), sunY: 17 * u, bank: () => W + 60 * u };
  }

  function stage(S) {
    if (S.pov) return fromBridge(S);
    const L = S.layout, c = L.card, a = S.aspect, tall = S.cols < S.rows * a;
    const x0 = c && L.wide ? c.x1 : c || tall ? 0 : S.W * 0.3, x1 = S.W, w = x1 - x0;
    const h = L.wide && !tall ? S.H : (c ? c.y0 * a : S.H * 0.5);     // height that is free of the card
    const u = Math.min(w / 183 * (tall ? 1.2 : 1), h / 156), row = Math.round(h * (tall ? 0.63 : 0.6) / a), wl = row * a;
    const X = f => x0 + f * w;
    const G = { x0, x1, w, h, u, tall, X, row, wl, end: tall ? h : S.H,
      peak: X(tall ? 0.3 : 0.23), torii: X(tall ? 0.16 : 0.13), bridge: X(0.5), half: 46 * u, lantern: X(0.83), root: X(0.945), rootY: wl + 25 * u,
      sunX: X(tall ? 0.12 : 0.075), sunY: 21 * u };
    // The right bank: where water ends, for a given height on the screen
    /* On a phone the bridge is too small to show two people. There a grassy knoll
       rises before the pond, right above the card, and they sit on it. */
    if (tall && c) G.knoll = { x: x0 + 0.27 * w, y: (c.y0 - 4) * a, w: 0.36 * w, foot: (c.y0 + 4) * a };
    G.bank = y => X(0.785) + 27 * u * smooth(0, 1, (y - wl - 3 * u) / (62 * u)) + 2.6 * u * Noise.noise2(y * 0.07 / u, 3);
    return G;
  }

  /* ---------- Far scenery: mountain, hills, torii, bridge ---------- */

  function bakeFar(S) {
    const { W } = S, G = S.G, { u, wl } = G, P = S.painter(S.cols, S.rows);
    P.paint(() => {});
    const sub = P.sub, a = S.aspect;
    // The mountain and the hills are lit per sample
    const top = wl - 60 * u, base = wl - 2 * u, rock = Color.ramp(['#5f7f9f', '#86a1ba', '#aebfcc', '#dcd5d4']);
    const hill = [['#9fbfc6', 25, 0.013], ['#78aaa4', 17, 0.02], ['#4f8d78', 10, 0.034]].map(q => [Color.hex(q[0]), q[1], q[2]]);
    const crest = (x, k) => wl - hill[k][1] * u * (0.62 + 0.62 * Noise.fbm2(x * hill[k][2] / u + k * 7.7, 2 + k * 5, 4)) - [9, 5, 0][k] * u * smooth(30 * u, 95 * u, Math.abs(x - G.peak));
    for (let sx = 0; sx < sub.w; sx++) {
      const x = sx / 2, d = Math.abs(x - G.peak) / (84 * u), lines = [crest(x, 0), crest(x, 1), crest(x, 2)];
      const slope = top + (base - top) * Math.pow(clamp((d - 0.045) / 0.955, 0, 1), 0.62) + Noise.fbm2(x * 0.09 / u, 1, 3) * 1.6 * u * smooth(0.02, 0.3, d);
      for (let sy = 0; sy < sub.h; sy++) {
        const y = (sy + 0.5) / 3 * a;
        if (y > wl) break;
        let r, g, b, on = 0;
        if (d < 1 && y > slope) {
          // Gullies run down from the summit; snow lies longest in them
          const fall = (y - top) / (base - top), ray = (x - G.peak) / (y - top + 13 * u), gully = Noise.fbm2(ray * 4.6 + 3, fall * 1.6, 3);
          const side = clamp(0.5 - ray * 1.7 + gully * 0.8, 0, 1);
          const snow = smooth(0.09, -0.05, fall - 0.37 - 0.42 * gully - 0.05 * Noise.noise2(x * 0.4 / u, y * 0.3 / u));
          const q = rock.at(0.12 + 0.42 * side + 0.35 * fall), w = Color.mix([0.7, 0.78, 0.9], [1, 0.975, 0.95], side);
          r = lerp(q[0], w[0], snow); g = lerp(q[1], w[1], snow); b = lerp(q[2], w[2], snow);
          const m = smooth(0.4, 1, fall) * 0.82; r = lerp(r, MIST[0], m); g = lerp(g, MIST[1], m); b = lerp(b, MIST[2], m); on = 1;
        }
        for (let k = 0; k < 3; k++) if (y > lines[k]) {
          const e = (y - lines[k]) / u, l = 0.86 + 0.24 * Noise.fbm2(x * 0.14 / u, y * 0.22 / u + k * 9, 3) + 0.2 * smooth(2.2, 0, e);
          const m = smooth(1, [22, 16, 11][k], e) * [0.9, 0.85, 0.5][k] + [0.12, 0.04, 0][k];
          r = lerp(hill[k][0][0] * l, MIST[0], m); g = lerp(hill[k][0][1] * l, MIST[1], m); b = lerp(hill[k][0][2] * l, MIST[2], m); on = 1;
        }
        if (on) sub.plot(x + 0.1, y, 0, r, g, b, 1);
      }
    }
    const hills = new FrameBuffer(S.cols, S.rows, S.atlas);
    sub.resolve(hills, 0, 0, { ramp: 'soft', fill: 0.96, ink: 1.1, grain: 0.2 });

    P.paint(ctx => {
      const R = Noise.rng(3);
      // Blossoming trees along the far shore, pale with distance
      for (let i = 0; i < 26; i++) {
        const x = (i + R()) / 26 * W, near = R();
        if (Math.abs(x - G.torii) < 17 * u) continue;
        puff(ctx, R, x, wl - (4 + 3.5 * near) * u, (4.5 + 3.5 * near) * u, 60, u, -0.02, MIST, 0.42 - 0.2 * near);
      }
      // Shore: a low green line with clipped shrubs
      for (let i = 0; i < 330; i++) {
        const x = R() * W, h = 2.6 * u * (0.5 + 0.5 * Noise.noise2(x * 0.06 / u, 9)) + 1.2 * u, k = R();
        ctx.fillStyle = tone(GREEN, 0.34 + 0.34 * k + 0.1 * R(), MIST, 0.18);
        ctx.beginPath(); ctx.ellipse(x, wl - h * k, (1.6 + R()) * u, 0.9 * u, 0, 0, TAU); ctx.fill();
      }
      paintTorii(ctx, G.torii, wl + 1.5 * u, 33 * u, 0.24);
    });
    const shore = new FrameBuffer(S.cols, S.rows, S.atlas);
    P.sub.resolve(shore, 0, 0, { ramp: 'foliage', fill: 0.92, ink: 1.14, grain: 0.1 });

    // The bridge reaches below the waterline, so it has its own sheet
    P.paint(ctx => { if (!G.pov) paintBridge(ctx, G); });
    const bridge = new FrameBuffer(S.cols, S.rows, S.atlas);
    P.sub.resolve(bridge, 0, 0, { ramp: 'standard', fill: 0.88, ink: 1.2, grain: 0.05 });
    P.paint(ctx => { if (G.pov) paintBeam(ctx, S); else paintRail(ctx, G); });
    const rail = new FrameBuffer(S.cols, S.rows, S.atlas);
    P.sub.resolve(rail, 0, 0, { ramp: 'standard', fill: 0.88, ink: 1.2, grain: 0.05 });
    return { hills, shore, bridge, rail };
  }

  /* A cloud of blossoms: dark ones low, light ones high, thin at the rim so the
     sky shows through. */
  function puff(ctx, R, x, y, r, n, u, lift, haze, hazeK) {
    for (let i = 0; i < n; i++) {
      const k = i / n, a = R() * TAU, q = Math.pow(R(), 0.62), dx = Math.cos(a) * q, dy = Math.sin(a) * q * 0.74;
      if (q > 0.8 && R() < 0.35) continue;
      const up = lerp(0.32, -0.22, k), l = clamp(0.3 + 0.5 * k - dy * 0.34 - dx * 0.1 + (R() - 0.5) * 0.22 + lift, 0.04, 1), s = (0.62 + R() * 0.62) * u;
      ctx.fillStyle = tone(SAKURA, l, haze, hazeK);
      ctx.beginPath(); ctx.ellipse(x + dx * r, y + (dy + up * 0.4) * r, Math.max(0.55, s * 1.25), Math.max(0.55, s), 0, 0, TAU); ctx.fill();
    }
  }

  function paintTorii(ctx, x, y, h, haze) {
    const w = h * 0.4, c = l => tone(VERMILION, l, MIST, haze), post = h * 0.05;
    ctx.save(); ctx.translate(x, y);
    for (const s of [-1, 1]) {      // posts lean inwards
      const b = s * w, t = s * w * 0.86;
      const g = ctx.createLinearGradient(b - post, 0, b + post, 0);
      g.addColorStop(0, c(0.82)); g.addColorStop(0.45, c(0.6)); g.addColorStop(1, c(0.3));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(b - post, 0); ctx.lineTo(t - post * 0.85, -h * 0.86); ctx.lineTo(t + post * 0.85, -h * 0.86); ctx.lineTo(b + post, 0); ctx.fill();
      ctx.fillStyle = tone(STONE, 0.3, MIST, haze); ctx.fillRect(b - post * 1.35, -h * 0.05, post * 2.7, h * 0.05);
    }
    ctx.fillStyle = c(0.55); ctx.fillRect(-w * 1.12, -h * 0.66, w * 2.24, h * 0.062);       // tie beam
    ctx.fillStyle = c(0.8); ctx.fillRect(-w * 1.12, -h * 0.66, w * 2.24, h * 0.02);
    ctx.fillStyle = c(0.42); ctx.fillRect(-h * 0.035, -h * 0.84, h * 0.07, h * 0.19);        // centre strut
    const beam = (y0, t, k, col) => {        // curved lintels, tips swept up
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-w * k, y0 - h * 0.055);
      ctx.quadraticCurveTo(0, y0 + h * 0.03, w * k, y0 - h * 0.055); ctx.lineTo(w * k * 0.97, y0 - h * 0.055 + t);
      ctx.quadraticCurveTo(0, y0 + h * 0.03 + t, -w * k * 0.97, y0 - h * 0.055 + t); ctx.fill();
    };
    beam(-h * 0.87, h * 0.07, 1.3, c(0.62)); beam(-h * 0.94, h * 0.075, 1.46, tone(STONE, 0.2, MIST, haze)); beam(-h * 0.95, h * 0.028, 1.46, c(0.86));
    ctx.restore();
  }

  // An arched drum bridge. Deck, posts and rails all follow the same curve.
  const deck = (G, x) => { const k = (x - G.bridge) / G.half; return G.wl + 5 * G.u - 23 * G.u * (1 - k * k) * (1 - 0.12 * k * k); };
  function curveOf(ctx, G) {
    ctx.lineCap = 'butt';
    return (off, w, col, dx) => {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
      for (let i = 0; i <= 60; i++) { const x = lerp(G.bridge - G.half, G.bridge + G.half, i / 60); ctx[i ? 'lineTo' : 'moveTo'](x + dx, deck(G, x) + off); }
      ctx.stroke();
    };
  }
  function paintBridge(ctx, G) {
    const { u, half, bridge: bx, wl } = G, c = l => css(VERMILION.at(l)), curve = curveOf(ctx, G);
    // Far railing, seen across the deck
    for (let i = 0; i <= 10; i++) { const x = bx - half + half * 2 * i / 10; ctx.fillStyle = c(0.36); ctx.fillRect(x + 1.2 * u, deck(G, x) - 11.6 * u, 1.3 * u, 9 * u); }
    curve(-11 * u, 1.2 * u, c(0.44), 1.8 * u); curve(-7.4 * u, 0.9 * u, c(0.36), 1.8 * u);
    curve(-1.8 * u, 3.4 * u, css(Color.mix(VERMILION.at(0.86), [0.86, 0.72, 0.6], 0.55)), 0.8 * u);      // walkway in the light
    // Legs and cross beams in the water
    for (const k of [-0.56, 0.56]) {
      const x = bx + half * k, y = deck(G, x);
      for (const e of [3.4, -1.2]) {
        ctx.fillStyle = c(e > 0 ? 0.2 : 0.42); ctx.fillRect(x + e * u, y, 2.6 * u, wl + 7 * u - y);
        if (e < 0) { ctx.fillStyle = c(0.7); ctx.fillRect(x + e * u, y, 0.8 * u, wl + 7 * u - y); }
      }
      ctx.fillStyle = c(0.3); ctx.fillRect(x - 3.4 * u, y + 6 * u, 10 * u, 1.5 * u);
    }
    // Side beam: dark belly, bright top edge
    curve(2.2 * u, 4.6 * u, c(0.28), 0); curve(1.2 * u, 3 * u, c(0.54), 0); curve(-0.1 * u, 1.1 * u, c(0.86), 0);
    paintRail(ctx, G);
  }

  // The near railing, on its own too: whoever stands on the bridge stands behind it
  function paintRail(ctx, G) {
    const { u, half, bridge: bx } = G, c = l => css(VERMILION.at(l)), curve = curveOf(ctx, G);
    for (let i = 0; i <= 10; i++) {
      const x = bx - half + half * 2 * i / 10, y = deck(G, x), big = i % 5 === 0, w = (big ? 2.5 : 1.6) * u, h = (big ? 12.6 : 9.6) * u;
      ctx.fillStyle = c(0.46); ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = c(0.84); ctx.fillRect(x - w / 2, y - h, w * 0.4, h);
      if (big) { ctx.fillStyle = '#e9c46a'; ctx.beginPath(); ctx.ellipse(x, y - h - 1.1 * u, 1.7 * u, 1.6 * u, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#5a3a2a'; ctx.fillRect(x - w / 2, y - h, w, 1 * u); }
    }
    curve(-9.4 * u, 1.9 * u, c(0.5), 0); curve(-9.9 * u, 0.9 * u, c(0.92), 0);
    curve(-5.4 * u, 1.4 * u, c(0.42), 0); curve(-5.7 * u, 0.6 * u, c(0.74), 0);
  }

  // What she leans on when she looks from the bridge: the same railing, seen from behind and close by
  function paintBeam(ctx, S) {
    const { G, W, H } = S, { u, rail } = G, c = l => css(VERMILION.at(l)), y = x => rail + 5 * u * Math.pow((x - W / 2) / (W / 2), 2), R = Noise.rng(12);
    const curve = (off, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const x = W * (i / 40 * 1.04 - 0.02); ctx[i ? 'lineTo' : 'moveTo'](x, y(x) + off); } ctx.stroke(); };
    for (const k of [0.1, 0.42, 0.58, 0.9]) { const x = W * k; ctx.fillStyle = c(0.34); ctx.fillRect(x - 2 * u, y(x), 4 * u, H); ctx.fillStyle = c(0.62); ctx.fillRect(x - 2 * u, y(x), 1.4 * u, H); }
    curve(17 * u, 4 * u, c(0.3)); curve(15.7 * u, 1.6 * u, c(0.6)); curve(4.6 * u, 8 * u, c(0.26)); curve(3 * u, 6.4 * u, c(0.5)); curve(0.7 * u, 3 * u, c(0.7)); curve(-0.6 * u, 1.2 * u, c(0.92));
    for (let i = 0; i < 260; i++) { const x = W * R(), l = (3 + 9 * R()) * u; ctx.fillStyle = c(0.36 + 0.36 * R()); ctx.globalAlpha = 0.5; ctx.fillRect(x, y(x) + (1.6 + 4.6 * R()) * u, l, 0.6 * u); } ctx.globalAlpha = 1;
    for (const k of [0.27, 0.955]) { const x = W * k, t = y(x) - 9 * u, w = 5 * u; ctx.fillStyle = c(0.36); ctx.fillRect(x - w, t, w * 2, H); ctx.fillStyle = c(0.56); ctx.fillRect(x - w, t, w * 1.3, H); ctx.fillStyle = c(0.86); ctx.fillRect(x - w, t, w * 0.4, H); ctx.fillStyle = '#5a3a2a'; ctx.fillRect(x - w * 1.12, t, w * 2.24, 2 * u);
      for (const [dy, rx, ry] of [[-1, 5.4, 2], [-5.6, 4.8, 4.8], [-11, 1.7, 2.6]]) { const g = ctx.createRadialGradient(x - rx * 0.4 * u, t + (dy - ry * 0.4) * u, 0.2, x, t + dy * u, rx * 1.1 * u); g.addColorStop(0, '#fff2b8'); g.addColorStop(0.45, '#e9c46a'); g.addColorStop(1, '#9a6a2c'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, t + dy * u, rx * u, ry * u, 0, 0, TAU); ctx.fill(); } }
  }

  /* ---------- Near scenery: bank, lantern, the sakura ---------- */

  function limb(ctx, pts, w0, w1, R) {
    // Catmull-Rom through the points; bark is lit from the upper left
    const n = pts.length - 1, at = t => {
      const f = clamp(t, 0, 0.9999) * n, i = f | 0, k = f - i, p = j => pts[clamp(j, 0, n)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
      return [0, 1].map(e => 0.5 * (2 * b[e] + (c[e] - a[e]) * k + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * k * k + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * k * k * k));
    };
    let len = 0; for (let i = 0; i < n; i++) len += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    const steps = Math.ceil(len * 2.2);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, p = at(t), q = at(Math.min(1, t + 0.01)), o = at(Math.max(0, t - 0.01)), dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1;
      const w = lerp(w0, w1, Math.pow(t, 0.7)) * (1 + 0.1 * Noise.noise2(t * 9, w0)), nx = dy / l, ny = -dx / l;
      for (let c = -w; c <= w; c += 0.45) {
        const k = c / (w + 0.01), X = p[0] + nx * c, Y = p[1] + ny * c, light = -(nx * k * 0.5 + ny * k * 0.85);
        ctx.fillStyle = css(BARK.at(clamp(0.4 + light * 0.36 + 0.24 * Noise.noise2(t * len * 0.24 + 40, k * 2.2) + (R() - 0.5) * 0.1, 0, 1)));
        ctx.fillRect(X - 0.4, Y - 0.4, 0.95, 0.95);
      }
    }
    return at;
  }

  function bakeNear(S) {
    const { W, H } = S, G = S.G, { u, wl, X, root, rootY } = G, R = Noise.rng(19);
    const still = S.painter(S.cols, S.rows), moving = S.painter(S.cols, S.rows);
    const T = (x, y) => [root + x * u, rootY + y * u];          // the tree, in its own measure

    still.paint(ctx => {
      if (G.pov) return;
      // Bank
      const edge = []; for (let y = wl + 2.4 * u; y <= H + 2; y += 1) edge.push([G.bank(y), y]);
      ctx.fillStyle = css(GREEN.at(0.2)); ctx.beginPath(); ctx.moveTo(W + 2, wl - 1 * u); ctx.lineTo(X(0.8), wl + 0.5 * u);
      edge.forEach(p => ctx.lineTo(p[0], p[1])); ctx.lineTo(W + 2, H + 2); ctx.fill();
      for (let i = 0; i < 1500; i++) {
        const y = wl + (H - wl) * i / 1500, x0 = G.bank(Math.max(y, wl + 2.5 * u)), x = x0 + (W - x0) * R(), k = (y - wl) / (H - wl);
        const shade = Math.exp(-Math.pow((x - root - 8 * u) / (18 * u), 2) - Math.pow((y - rootY - 4 * u) / (9 * u), 2)) * 0.32;
        const l = 0.44 + 0.22 * Noise.noise2(x * 0.09 / u, y * 0.16 / u) + (R() - 0.5) * 0.2 - shade - 0.1 * k + 0.12 * smooth(6 * u, 0, x - x0);
        ctx.fillStyle = css(GREEN.at(clamp(l, 0.05, 1))); ctx.beginPath(); ctx.ellipse(x, y, (1.1 + k) * u, (0.6 + 0.4 * k) * u, 0, 0, TAU); ctx.fill();
        if (R() < 0.055) { ctx.fillStyle = css(SAKURA.at(0.62 + 0.3 * R())); ctx.beginPath(); ctx.ellipse(x, y, 0.9 * u, 0.6 * u, 0, 0, TAU); ctx.fill(); }   // fallen petals
      }
      // Stones along the water
      const stones = [[0, 5, 5], [1, 13, 3.4], [-1.5, 22, 6], [0.5, 33, 4], [-2, 43, 7], [2, 54, 5]];
      for (const [dx, dy, r] of stones) stone(ctx, G.bank(wl + dy * u) + dx * u, wl + dy * u, r * u, R);
      if (!G.tall) for (const [x, y, r] of [[4, 60, 9], [19, 63, 6], [33, 64, 4], [X(0.06) / u, 64, 5]]) stone(ctx, x * u, wl + y * u, r * u, R);
      paintLantern(ctx, G.lantern, wl + 17 * u, 38 * u);
      if (G.knoll) {
        const K = G.knoll, top = x => K.y + 7.5 * Math.pow(Math.abs(x - K.x) / K.w, 2.2) + 0.5 * Noise.noise2(x * 0.3, 5);
        // Below it the shore draws back in a small bay and comes out again near
        // the viewer. The card covers this; the photo mode shows it. It has its
        // own dice, so the tree stays the tree it was
        const tip = K.x + K.w * 1.15, y1 = top(tip), deep = H - y1, D = Noise.rng(31);
        const shore = K.shore = y => { const t = (y - y1) / deep; return tip * (1 - 0.74 * smooth(0, 0.42, t) + 0.3 * smooth(0.5, 1.05, t)) + 2.4 * smooth(0, 0.1, t) * Noise.noise2(y * 0.13, 8); };
        ctx.fillStyle = css(GREEN.at(0.16)); ctx.beginPath(); ctx.moveTo(-2, H + 2); ctx.lineTo(-2, top(-2));
        for (let x = -2; x <= tip; x++) ctx.lineTo(x, top(x));
        for (let y = y1; y <= H + 2; y++) ctx.lineTo(shore(y), y);
        ctx.fill();
        for (let i = 0; i < 1500; i++) {
          const y = y1 + 2 + (deep - 2) * i / 1500, x1 = shore(y), x = -2 + (x1 + 2) * D(), k = (y - y1) / deep;
          const l = 0.24 + 0.1 * smooth(0, 0.3, k) + 0.22 * Noise.noise2(x * 0.14, y * 0.24) + (D() - 0.5) * 0.18 + 0.16 * smooth(5, 0, x1 - x) * smooth(0.04, 0.2, k);
          ctx.fillStyle = css(GREEN.at(clamp(l, 0.05, 1))); ctx.beginPath(); ctx.ellipse(x, y, 1 + 0.5 * k, 0.7 + 0.3 * k, 0, 0, TAU); ctx.fill();
          if (D() < 0.04) { ctx.fillStyle = css(SAKURA.at(0.6 + 0.3 * D())); ctx.beginPath(); ctx.ellipse(x, y, 0.9, 0.6, 0, 0, TAU); ctx.fill(); }
        }
        for (const [t, dx, r] of [[0.17, -1, 2.6], [0.24, 0.5, 3.8], [0.47, 0, 3], [0.55, 1.2, 4.6], [0.83, 0.5, 5.4]]) stone(ctx, shore(y1 + t * deep) + dx, y1 + t * deep, r, D);
        for (let i = 0; i < 700; i++) {
          const x = -2 + R() * (K.x + K.w * 1.1 + 2), y0 = top(x), k = i / 700, y = y0 + 0.4 + k * (K.foot - y0), light = 0.4 * smooth(4.5, 0, y - y0);
          if (y0 > K.foot) continue;
          ctx.fillStyle = css(GREEN.at(clamp(0.2 + light + 0.16 * Noise.noise2(x * 0.2, y * 0.3) + (R() - 0.5) * 0.16, 0.04, 1))); ctx.beginPath(); ctx.ellipse(x, y, 1, 0.7, 0, 0, TAU); ctx.fill();
          if (R() < 0.05) { ctx.fillStyle = css(SAKURA.at(0.6 + 0.3 * R())); ctx.beginPath(); ctx.ellipse(x, y, 0.8, 0.5, 0, 0, TAU); ctx.fill(); }
        }
      }
      // Trunk and main limbs
      limb(ctx, [T(3, 3), T(0, -8), T(-7, -22), T(-6, -36), T(-14, -52)], 6.4 * u, 3.6 * u, R);
      limb(ctx, [T(-1, 2), T(-4, -4), T(-10, 2)], 3 * u, 1 * u, R); limb(ctx, [T(3, 1), T(8, -2), T(15, 3)], 3 * u, 1 * u, R);
    });

    moving.paint(ctx => {
      const puffs = [], add = (x, y, r, lift) => puffs.push([...T(x, y), r * u, lift || 0]);
      const far = G.tall ? 0.74 : 1;       // how far the branches reach in
      const limbs = [
        [[[-12, -48], [-28, -66], [-54, -81], [-80, -90], [-100, -95], [-118, -91]], 3.2, 0.7],      // held high: the two on the bridge have the sky to themselves
        [[[-13, -50], [-20, -72], [-38, -93], [-62, -106]], 2.6, 0.8],
        [[[-7, -34], [4, -52], [10, -76], [4, -98]], 2.8, 0.8],
        [[[-6, -36], [-20, -43], [-34, -46], [-47, -42]], 1.7, 0.5]
      ].map(q => [q[0].map(p => T(p[0] * far, p[1])), q[1] * u, q[2] * u]);
      // Behind the branches: soft, darker masses
      for (const [x, y, r] of [[-20, -84, 17], [-46, -97, 17], [2, -80, 18], [12, -62, 13], [-72, -102, 14], [-34, -72, 13], [-97, -97, 11], [6, -104, 16], [-26, -108, 16]]) add(x * far, y, r, -0.2);
      puffs.forEach(p => puff(ctx, R, p[0], p[1], p[2], 520, u, p[3], null, 0));
      const at = limbs.map(l => limb(ctx, l[0], l[1], l[2], R));
      // Twigs with blossoms, thicker towards the ends
      const twigs = [[0, 0.3, -9, -7], [0, 0.45, -8, 5], [0, 0.62, -10, -8], [0, 0.72, -8, 5], [0, 0.88, -9, 5], [1, 0.5, 8, -8], [1, 0.8, -10, 4], [2, 0.45, 9, -4], [2, 0.7, -11, -4], [3, 0.6, -7, 5]];
      const ends = twigs.map(([i, t, dx, dy]) => { const p = at[i](t), q = [p[0] + dx * u, p[1] + dy * u]; limb(ctx, [p, [(p[0] + q[0]) / 2 + u, (p[1] + q[1]) / 2 - u], q], 0.8 * u, 0.35 * u, R); return q; });
      // In front: the lit clouds, in flat tiers with gaps between them
      const front = [[-30, -69, 11], [-45, -79, 12], [-61, -86, 10], [-76, -93, 11], [-91, -91, 9.5], [-103, -96, 9], [-114, -90, 7.5], [-121, -92, 4.5], [-24, -91, 13], [-42, -101, 12], [-60, -109, 12], [-79, -108, 8],
        [2, -66, 11], [12, -80, 13], [-4, -94, 14], [10, -100, 13], [-18, -106, 13], [-36, -110, 12], [-34, -47, 7], [-46, -42, 6], [-20, -56, 7], [14, -50, 8], [-97, -87, 6]];
      front.forEach(([x, y, r], i) => { const p = T(x * far, y); puff(ctx, R, p[0], p[1], r * u, Math.round(r * r * 3.4), u, 0.05 + 0.04 * (i % 3), null, 0); });
      ends.forEach(q => puff(ctx, R, q[0], q[1], (3.4 + R() * 2) * u, 48, u, 0.1, null, 0));
      S.crown = front.map(([x, y, r]) => [...T(x * far, y), r * u]);          // where petals come loose
      // Grasses on the bank and in the near corner
      if (G.pov) return;
      const blades = (x, y, n, h, spread) => { for (let i = 0; i < n; i++) {
        const a = (R() - 0.5) * 1.5, l = h * (0.6 + 0.5 * R()), bx = x + (R() - 0.5) * spread;
        ctx.strokeStyle = css(GREEN.at(clamp(0.38 + 0.45 * R() - a * 0.12, 0, 1))); ctx.lineWidth = 0.85 * u;
        ctx.beginPath(); ctx.moveTo(bx, y); ctx.quadraticCurveTo(bx + a * l * 0.3, y - l * 0.7, bx + a * l * 0.9, y - l); ctx.stroke();
      } };
      for (const [dy, n, h] of [[30, 16, 11], [49, 20, 15], [60, 16, 14]]) blades(G.bank(wl + dy * u) + 5 * u, wl + dy * u, n, h * u, 10 * u);
      if (G.knoll) { const K = G.knoll; blades(K.x - K.w * 0.72, K.y + 6, 12, 8, 11); blades(K.x + K.w * 0.74, K.y + 6.5, 12, 7, 12);
        for (const [t, n, h] of [[0.4, 12, 8], [0.7, 14, 11], [0.98, 20, 16]]) { const y = K.foot + t * (H - K.foot); blades(K.shore(y) - 5, y, n, h, 11); } }
      if (!G.tall) { blades(9 * u, H, 24, 19 * u, 18 * u); blades(29 * u, H, 14, 13 * u, 12 * u); }
    });
    return { still: spansOf(still.sub), moving: spansOf(moving.sub) };
  }

  function stone(ctx, x, y, r, R) {
    ctx.fillStyle = 'rgba(8,40,44,.45)'; ctx.beginPath(); ctx.ellipse(x - r * 0.1, y + r * 0.42, r * 1.15, r * 0.34, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 150; i++) {
      const a = R() * TAU, q = Math.sqrt(R()), dx = Math.cos(a) * q, dy = Math.sin(a) * q;
      const l = 0.46 - dy * 0.34 - dx * 0.14 + 0.14 * Noise.noise2(x + dx * 3, y + dy * 4);
      ctx.fillStyle = dy < -0.35 && R() < 0.4 ? css(GREEN.at(0.5 + R() * 0.25)) : css(STONE.at(clamp(l, 0.05, 1)));
      ctx.beginPath(); ctx.ellipse(x + dx * r * 0.88, y + dy * r * 0.52, r * 0.2, r * 0.13, 0, 0, TAU); ctx.fill();
    }
  }

  // Kasuga lantern: base, shaft, fire box, sweeping roof, jewel
  function paintLantern(ctx, x, y, h) {
    const c = l => css(STONE.at(l));
    const slab = (y0, y1, w0, w1, l) => {
      const g = ctx.createLinearGradient(x - w1, 0, x + w1, 0); g.addColorStop(0, c(l + 0.22)); g.addColorStop(0.5, c(l)); g.addColorStop(1, c(l - 0.28));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w0 * h, y - y0 * h); ctx.lineTo(x + w0 * h, y - y0 * h); ctx.lineTo(x + w1 * h, y - y1 * h); ctx.lineTo(x - w1 * h, y - y1 * h); ctx.fill();
    };
    slab(0.07, 0, 0.2, 0.25, 0.5); slab(0.13, 0.07, 0.1, 0.19, 0.62); slab(0.42, 0.13, 0.065, 0.085, 0.56);
    slab(0.48, 0.42, 0.21, 0.09, 0.6); slab(0.51, 0.48, 0.21, 0.21, 0.72);
    slab(0.7, 0.51, 0.145, 0.145, 0.44);
    ctx.fillStyle = '#ffcf7a'; ctx.fillRect(x - 0.08 * h, y - 0.67 * h, 0.16 * h, 0.13 * h);
    ctx.fillStyle = c(0.3); ctx.fillRect(x - 0.012 * h, y - 0.67 * h, 0.024 * h, 0.13 * h);
    for (const [k, l] of [[0, 0.42], [0.035, 0.76]]) {
      ctx.fillStyle = c(l); ctx.beginPath(); ctx.moveTo(x - 0.31 * h, y - (0.72 + k) * h); ctx.quadraticCurveTo(x - 0.12 * h, y - (0.75 + k) * h, x - 0.05 * h, y - (0.88 + k * 0.4) * h);
      ctx.lineTo(x + 0.05 * h, y - (0.88 + k * 0.4) * h); ctx.quadraticCurveTo(x + 0.12 * h, y - (0.75 + k) * h, x + 0.31 * h, y - (0.72 + k) * h); ctx.lineTo(x + 0.27 * h, y - (0.68 + k * 2) * h); ctx.lineTo(x - 0.27 * h, y - (0.68 + k * 2) * h); ctx.fill();
    }
    ctx.fillStyle = c(0.66); ctx.beginPath(); ctx.ellipse(x, y - 0.93 * h, 0.05 * h, 0.06 * h, 0, 0, TAU); ctx.fill();
  }

  /* ---------- Koi ---------- */

  const ORANGE = [1, 0.36, 0.08], WHITE = [1, 0.965, 0.92], BLACK = [0.09, 0.08, 0.12], GOLD = [1, 0.72, 0.2], FORE = 0.62;   // FORE: the pond plane is seen at an angle
  const COATS = {
    kohaku: (s, v, q) => Noise.noise2(s * 3.4 + q, v * 0.8 + q) > 0.05 && s > 0.05 && s < 0.9 ? ORANGE : WHITE,
    sanke: (s, v, q) => Noise.noise2(s * 7 + q * 2, v * 1.6 + q) > 0.42 && s > 0.16 ? BLACK : Noise.noise2(s * 3 + q, v * 0.7 + q) > 0.06 ? ORANGE : WHITE,
    showa: (s, v, q) => Noise.noise2(s * 4.4 + q, v * 1.1 + q) > 0.2 ? BLACK : Noise.noise2(s * 3 + q + 9, v * 0.8) > -0.15 ? ORANGE : WHITE,
    ogon: () => GOLD,
    hi: (s, v, q) => Noise.noise2(s * 5 + q, v + q) > 0.55 ? BLACK : ORANGE,
    // Visitors, only while the two of them are fishing (js/game/fishing/)
    asagi: (s, v) => Math.abs(v) > 0.66 && s > 0.08 ? ORANGE : s < 0.16 ? WHITE : (Math.sin(s * 60) * Math.cos(v * 9) > 0.1 ? SLATE : BLUE),
    tancho: (s, v) => Math.hypot((s - 0.13) * 5.2, v * 0.62) < 0.42 ? RED : WHITE,
    corazon: (s, v) => { const x = v * 1.05, y = (0.36 - s) * 7.4; return Math.pow(x * x + y * y - 0.5, 3) - x * x * y * y * y * 1.6 < 0 ? ROSE : WHITE; }
  }, BLUE = [0.5, 0.66, 0.86], SLATE = [0.3, 0.44, 0.66], RED = [0.95, 0.1, 0.12], ROSE = [1, 0.22, 0.42];
  const girth = s => (s < 0.3 ? 0.42 + 0.58 * Math.sqrt(Math.max(0, 1 - Math.pow((0.3 - s) / 0.3, 2))) : lerp(1, 0.2, smooth(0.32, 0.96, s))) * (s < 0.03 ? 0.72 : 1);

  function makeKoi(S, i, coat, len) {
    const R = S.rand, G = S.G, sheet = new Sheet(6, 20), seed = 3 + i * 11.3, col = new Float32Array(sheet.n * 3);
    // Colour and roundness are fixed to the skin
    for (let j = 0, n = 0; j <= 20; j++) for (let e = 0; e <= 6; e++, n++) {
      const s = j / 20, v = e / 3 - 1, c = COATS[coat](s, v, seed), dome = Math.sqrt(1 - Math.min(1, v * v * 0.94));
      const l = 0.36 + 0.72 * dome + 0.1 * Math.sin(s * 74) * Math.cos(v * 8) - (Math.abs(v) < 0.01 && s > 0.3 && s < 0.7 ? 0.16 : 0) - 0.12 * smooth(0.6, 1, s);
      col[n * 3] = c[0] * l + 0.05 * dome; col[n * 3 + 1] = c[1] * l + 0.05 * dome; col[n * 3 + 2] = c[2] * l + 0.05 * dome;
    }
    const y = lerp(G.wl + 14 * G.u, G.end - 8 * G.u, R());
    return { coat, x: G.x0 + G.w * (0.05 + 0.65 * R()), y, dir: R() * TAU, speed: 8, want: 8, phase: R() * TAU, bend: 0, len, depth: 0.3 + 0.4 * R(), scare: 0, rise: 0, seed, sheet, col, turn: 0, kiss: 0, push: 0.5, notice: 1e9, away: 0, awayAt: 1e9, awayDir: 0, gulp: 0, eager: 0.85 + 0.35 * R(), crumb: null, seat: 0, lip: Color.mix(COATS[coat](0.06, 0.2, seed), [1, 0.8, 0.7], 0.45), ox: 0, oy: 0, sx: null, sy: null,
      fin: coat === 'ogon' ? GOLD : coat === 'showa' ? [0.5, 0.42, 0.42] : [1, 0.82, 0.74], tri: Array.from({ length: 5 }, () => new Float32Array(6)), px: new Float32Array(21), py: new Float32Array(21), pa: new Float32Array(21) };
  }

  const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

  function splash(S, x) { if (S.t - S.splashed > 7) { S.splashed = S.t; S.sound('koi', { x: clamp(x / S.cols, 0, 1) }); } }

  /* A koi is its head and the way the head has gone: every joint of the back
     follows the one before it, so the body flows through a turn and never slides
     sideways. How sharply it can turn depends on how fast it swims. */
  /* On the line, or on its way to the float: somebody else says where to (k.led: x, y, speed, depth,
     drag: how firmly it is pulled there) */
  function ledKoi(k, S, dt) {
    const G = S.G, q = k.led, dx = q.x - k.x, dy = (q.y - k.y) / FORE, d = Math.hypot(dx, dy), L = S.pond.size(k.y) * k.len;
    if (d > 0.6) k.dir = wrap(k.dir + clamp(wrap(Math.atan2(dy, dx) - k.dir), -1, 1) * damp(q.drag ? 7 : 3.4, dt));
    if (q.drag) { const e = damp(q.drag, dt); k.x += dx * e; k.y += dy * FORE * e; k.speed = 16; } else { k.speed += (Math.min(q.speed, d * 1.6) - k.speed) * damp(4, dt); k.x += Math.cos(k.dir) * k.speed * G.u * dt; k.y += Math.sin(k.dir) * k.speed * G.u * FORE * dt; }
    k.push = 0.9; k.phase += (2 + k.speed * 0.5) * dt; k.depth += (q.depth - k.depth) * damp(2, dt); k.scale = L; k.turn = 0; k.rise = k.scare = 0; follow(k, L / 20);
  }

  function stepKoi(k, S, dt) {
    if (k.led) return ledKoi(k, S, dt);
    const G = S.G, u = G.u, P = S.pointer, py = P.y * S.aspect, t = S.t, scale = S.pond.size(k.y), L = scale * k.len, F = S.food;
    const hx = Math.cos(k.dir), hy = Math.sin(k.dir), overWater = P.active && py > G.wl + 3 * u && P.x < G.bank(py), meal = F.on && t > k.notice;
    let goal = null, cruise = 7.5 + 4 * Noise.noise2(k.seed, t * 0.13), agile = 0.7, depth = 0.45 + 0.34 * Noise.noise2(k.seed + 50, t * 0.09), rush = 1.1, back = 0, bx = 0, by = 0;
    // Quick movements near them are frightening, unless there is food
    if (overWater && P.speed > 60 && !meal) {
      const dx = k.x - P.x, dy = (k.y - py) / FORE, d = Math.hypot(dx, dy);
      if (d < 46 * u && k.scare < 0.4) { k.scare = 1.3 + S.rand() * 0.6; k.flee = Math.atan2(dy, dx) + (S.rand() - 0.5) * 0.7; }
    }
    if (k.scare > 0) { k.scare -= dt; goal = k.flee; cruise = 52 * smooth(0, 1.1, k.scare) + 10; agile = 5; depth = 0.85; rush = 6; }
    else if (meal) {
      const c = crumbFor(k, S), sx = F.x + Math.cos(k.seat) * 14 * u, sy = F.y + Math.sin(k.seat) * 14 * u * FORE, tx = c ? c.x : sx, ty = c ? c.y : sy;
      const dx = tx - k.x, dy = (ty - k.y) / FORE, d = Math.hypot(dx, dy), off = Math.abs(wrap(Math.atan2(dy, dx) - k.dir));
      goal = c || d > 12 * u ? Math.atan2(dy, dx) : Math.atan2((F.y - k.y) / FORE, F.x - k.x);
      cruise = (c || d > 12 * u ? clamp(d / u, 4, 25) : 0.4) * k.eager * (off > 1 ? 0.55 : 1); agile = 2.6; depth = d < 20 * u ? 0.05 : 0.3; rush = 2.2;
      // In its place it holds still, and backs up with its side fins when it has gone too far in
      if (!c && d < 24 * u || c && off > 1.2 && d < 14 * u) { back = 1; bx = sx - k.x; by = sy - k.y; if (c) cruise = 0.4; }
      if (c && d < 3 * u + 1) eat(k, c, S);
    } else {
      // A cursor resting on the water, or a fresh ring, is worth a look
      const lure = S.lure.left > 0 ? S.lure : overWater && P.idle > 0.35 ? { x: P.x, y: py } : null;
      if (t > k.awayAt) { k.awayAt = 1e9; k.away = 3 + 2.5 * S.rand(); }
      if (k.away > 0) { k.away -= dt; goal = k.awayDir; cruise = 13 * k.eager; agile = 0.9; depth = 0.55; }      // fed, and off again
      else if (lure) {
        const a = k.seed * 2.4, tx = lure.x + Math.cos(a) * 11 * u, ty = lure.y + Math.sin(a) * 7 * u, dx = tx - k.x, dy = (ty - k.y) / FORE, d = Math.hypot(dx, dy);
        goal = d > 9 * u ? Math.atan2(dy, dx) : Math.atan2((lure.y - k.y) / FORE, lure.x - k.x);
        cruise = clamp(d / u * 0.75, 1.4, 19); agile = 1.8; depth = d < 16 * u ? 0.1 : 0.35;
        k.kiss -= dt;
        if (d < 12 * u && k.kiss < 0) { k.kiss = 2.5 + S.rand() * 4; ring(S, k.x + hx * 2, k.y + hy, 0.5); splash(S, k.x); }
      }
      // Now and then one comes up for a mouthful of air
      if (k.rise > 0) { const was = k.rise; k.rise -= dt; depth = 0; cruise = 5; if (was > 0.6 && k.rise <= 0.6) { k.gulp = 0.6; ring(S, k.x + hx * 2, k.y + hy, 0.7); splash(S, k.x); } }
      for (const o of S.koi) if (o !== k && goal === null) {      // and out of each other's way
        const dx = k.x - o.x, dy = (k.y - o.y) / FORE;
        if (dx * dx + dy * dy < 300 * u * u) { goal = Math.atan2(dy, dx); agile = 0.6; break; }
      }
    }
    // Stay in the pond: look one body length ahead
    if (!meal) {
      const ax = k.x + hx * L * 1.1, ay = k.y + hy * L * 1.1 * FORE;
      if (ax < G.x0 * 0.12 + 4 || ay < G.wl + 11 * u || ay > G.end - 5 * u || ax > G.bank(ay) - 7 * u) {
        goal = Math.atan2(((G.wl + G.end) / 2 + 6 * u - k.y) / FORE, G.x0 + G.w * 0.4 - k.x); agile = Math.max(agile, 1.5);
      }
    }
    const turn = goal === null ? Noise.noise2(k.seed + 20, t * 0.21) * 0.6 : clamp(wrap(goal - k.dir) * 1.7, -1, 1) * agile, sharp = 0.3 + k.speed * scale / (0.36 * L);
    k.turn += (clamp(turn, -sharp, sharp) - k.turn) * damp(3.5, dt);
    k.dir = wrap(k.dir + k.turn * dt);
    // Glide and push: the tail drives in bouts, as fish do
    const bout = smooth(-0.35, 0.45, Noise.noise2(k.seed + 80, t * 0.45));
    k.push += ((k.speed < cruise - 2 ? 1 : 0.25 + 0.75 * bout) - k.push) * damp(2.5, dt);
    k.speed += (cruise * (0.72 + 0.42 * k.push) - k.speed) * damp(rush, dt);
    k.phase += (1.3 + k.speed * 0.36) * (0.6 + 0.5 * k.push) * dt;
    k.gulp -= dt;
    let vx = 0, vy = 0;
    if (back) { const d = Math.hypot(bx, by) + 0.01, v = Math.min(3 * u, d * 0.5); vx += bx / d * v; vy += by / d * v; }
    // Shoulder to shoulder over the food; the banks give way softly too
    if (meal) for (const o of S.koi) if (o !== k) {
      const dx = k.x - o.x, dy = (k.y - o.y) / FORE, d = Math.hypot(dx, dy) + 0.01, near = 13 * u;
      if (d < near) { vx += dx / d * (near - d) * 0.9; vy += dy / d * (near - d) * 0.55; }
      if (k.sx && o.sx) {        // and flank to flank
        const mx = k.sx[9] - o.sx[9], my = k.sy[9] - o.sy[9], m = Math.hypot(mx, my) + 0.01;
        if (m < near) { vx += mx / m * (near - m) * 0.3; vy += my / m * (near - m) * 0.2; }
      }
    }
    const shove = Math.hypot(vx, vy / FORE), most = 4.5 * u;
    if (shove > most) { vx *= most / shove; vy *= most / shove; }
    vx += Math.cos(k.dir) * k.speed * scale; vy += Math.sin(k.dir) * k.speed * scale * FORE;
    vy += Math.max(0, G.wl + 9 * u - k.y) * 1.6 - Math.max(0, k.y - G.end - u) * 1.6; vx -= Math.max(0, k.x - G.bank(k.y) + 5 * u) * 1.6;
    k.x += vx * dt; k.y += vy * dt;
    k.depth += (depth - k.depth) * damp(meal ? 1.8 : 1.1, dt);
    k.scale = L;
    follow(k, L / 20);
  }
  function follow(k, seg) {
    if (!k.sx) { k.sx = new Float32Array(21); k.sy = new Float32Array(21); for (let j = 0; j <= 20; j++) { k.sx[j] = k.x - Math.cos(k.dir) * seg * j; k.sy[j] = k.y / FORE - Math.sin(k.dir) * seg * j; } }
    const { sx, sy } = k; let dir = k.dir;
    sx[0] = k.x; sy[0] = k.y / FORE;
    for (let j = 1; j <= 20; j++) {
      const stiff = j < 6 ? 0.035 : 0.09;          // a skull does not bend
      dir += clamp(wrap(Math.atan2(sy[j - 1] - sy[j], sx[j - 1] - sx[j]) - dir), -stiff, stiff);
      sx[j] = sx[j - 1] - Math.cos(dir) * seg; sy[j] = sy[j - 1] - Math.sin(dir) * seg;
    }
  }

  const put = (v, x, y, z, c, l) => { v[0] = x; v[1] = y; v[2] = z; v[3] = c[0] * l; v[4] = c[1] * l; v[5] = c[2] * l; return v; };

  function drawKoi(fb, k, S) {
    const sub = S.fishSub, L = k.scale, a = S.aspect, sheet = k.sheet, { px, py, pa, tri } = k;
    const { sx, sy } = k, ox = Math.floor(sx[10]) - (sub.cols >> 1), oy = Math.floor(sy[10] * FORE / a) - (sub.rows >> 1);
    // The way it has come, with the swimming stroke on top: a wave that runs back and grows towards the tail
    const vigour = clamp(0.3 + 0.55 * k.push + k.speed * 0.012, 0.3, 1.3), G = S.G, u = G.u, wet = 0.45 + 0.75 * k.depth;
    for (let j = 0; j <= 20; j++) {
      const s = j / 20, p = Math.max(0, j - 1), q = Math.min(20, j + 1), dx = sx[p] - sx[q], dy = sy[p] - sy[q], l = Math.hypot(dx, dy) || 1, w = (0.006 + 0.012 * Math.abs(s - 0.2) + 0.088 * s * s) * vigour * L * Math.sin(k.phase - s * 4.6);
      const x = sx[j] - dy / l * w, y = (sy[j] + dx / l * w) * FORE, d = (y - G.wl) / (S.H - G.wl);
      // Seen through moving water: the same ripples that shake the reflections bend the fish
      let bent = Noise.noise3(x * 0.03 / u, (y - G.wl) * 0.275 / (0.35 + d) / u, S.t * 0.42) * (0.7 + 3.4 * d) * u * 0.42 * wet;
      for (const o of S.rings) if (o.on && o.power > 0.8) bent += ripple(o, x, y) * 2.2;
      px[j] = x + bent - ox; py[j] = y + bent * 0.12 - oy * a;
    }
    for (let j = 0; j <= 20; j++) { const p = Math.max(0, j - 1), q = Math.min(20, j + 1); pa[j] = Math.atan2((py[p] - py[q]) / FORE, px[p] - px[q]); }
    k.ox = ox; k.oy = oy;
    const v = sheet.v, half = L * 0.142, [wr, wg, wb] = S.light.water, D = S.light.deep;
    for (let j = 0, n = 0; j <= 20; j++) {
      const w = girth(j / 20) * half, nx = -Math.sin(pa[j]) * w, ny = Math.cos(pa[j]) * w * (FORE + 0.12);
      for (let e = 0; e <= 6; e++, n++) {
        const c = e / 3 - 1, o = v[n];
        o[0] = px[j] + nx * c; o[1] = py[j] + ny * c; o[2] = 1 - c * c;
        o[3] = k.col[n * 3] * wr; o[4] = k.col[n * 3 + 1] * wg; o[5] = k.col[n * 3 + 2] * wb;
      }
    }
    const fin = S.finTint; fin[0] = k.fin[0] * wr; fin[1] = k.fin[1] * wg; fin[2] = k.fin[2] * wb;
    sub.clear();
    // Tail fin: two lobes that trail the last joint
    const ta = pa[20] + 0.35 * Math.sin(k.phase - 5.6) * vigour, tx = px[20], ty = py[20];
    put(tri[0], tx + Math.cos(ta) * L * 0.05, ty + Math.sin(ta) * L * 0.05 * FORE, -1, fin, 0.95);
    put(tri[1], tx - Math.cos(ta) * L * 0.1, ty - Math.sin(ta) * L * 0.1 * FORE, -1, fin, 0.55);
    for (const s of [-1, 1]) {
      put(tri[2], tx - Math.cos(ta + s * 0.5) * L * 0.31, ty - Math.sin(ta + s * 0.5) * L * 0.31 * FORE, -1, fin, 0.62);
      sub.tri(tri[0], tri[2], tri[1], 0.8, 0);
      // Side fins beat like oars, slower when gliding
      const r = 4, root = pa[r] + s * Math.PI / 2, beat = pa[r] + s * (2.15 + 0.32 * Math.sin(k.phase * 0.7 + s)), w = girth(0.2) * half * 0.85;
      const fx = px[r] + Math.cos(root) * w, fy = py[r] + Math.sin(root) * w * FORE;
      put(tri[3], fx + Math.cos(beat) * L * 0.21, fy + Math.sin(beat) * L * 0.21 * FORE, -1, fin, 0.8);
      put(tri[4], fx + Math.cos(beat + s * 0.6) * L * 0.16, fy + Math.sin(beat + s * 0.6) * L * 0.16 * FORE, -1, fin, 0.55);
      put(tri[2], fx, fy, -1, fin, 1);
      sub.tri(tri[2], tri[3], tri[4], 0.75, 0);
    }
    sheet.fill(sub);
    for (const s of [-1, 1]) {       // eyes
      const w = girth(0.1) * half * 0.8;
      sub.plot(px[2] - Math.sin(pa[2]) * w * s, py[2] + Math.cos(pa[2]) * w * s * FORE, 3, 0.04, 0.04, 0.06, 1);
    }
    const o = WET, E = S.light.shallow; o.fog[0] = D[0] + E[0] * 1.5; o.fog[1] = D[1] + E[1]; o.fog[2] = D[2] + E[2] * 0.92; o.fogAmount = 0.03 + 0.46 * k.depth; o.alpha = 1 - 0.24 * k.depth;
    sub.resolve(fb, ox, oy, o);
  }

  /* They are painted on a sheet of their own, which then goes under the surface:
     the water keeps its marks and part of its reflections on top of them, most
     where it mirrors the bright sky, least in the shade of the bridge. */
  function drawShoal(fb, S) {
    const F = S.fish, { G } = S, a = S.aspect, cols = fb.cols, i0 = G.row * cols, n = fb.n, depth = S.H - G.wl, soft = 0.2 * clamp(G.u * 1.5 - 0.5, 0.3, 1), { cov, lov, br, bg, bb, lr, lg, lb } = F;
    F.gl.fill(0, i0); F.ia.fill(0, i0); F.glow.fill(0, i0); cov.fill(0, i0); lov.fill(0, i0);
    for (const k of S.koi) if (k.sx) drawKoi(F, k, S);      // one that has just come has not swum yet
    for (let i = i0; i < n; i++) {
      // Soft at the rim: a little of what is left and right of it
      const l = i - 1, r = i + 1 < n ? i + 1 : i, a1 = cov[i] * (1 - 2 * soft) + (cov[l] + cov[r]) * soft, a2 = lov[i] * (1 - 2 * soft) + (lov[l] + lov[r]) * soft;
      if (a1 < 0.02 && a2 < 0.02) continue;
      const d = ((i / cols | 0) * a - G.wl) / depth, through = lerp(0.7, 0.92, Math.sqrt(clamp(d, 0, 1)));
      const m1 = fb.br[i] * 0.35 + fb.bg[i] * 0.5 + fb.bb[i] * 0.15, m2 = fb.lr[i] * 0.35 + fb.lg[i] * 0.5 + fb.lb[i] * 0.15, k1 = a1 * through * (1.06 - 0.3 * m1), k2 = a2 * through * (1.06 - 0.3 * m2);
      const mix = (p, q) => { const w0 = p[i] * (1 / soft - 2), w1 = p[l], w2 = p[r], s = w0 + w1 + w2; return s > 0.001 ? (q[i] * w0 + q[l] * w1 + q[r] * w2) / s : 0; };
      const R1 = mix(cov, br), G1 = mix(cov, bg), B1 = mix(cov, bb), R2 = mix(lov, lr), G2 = mix(lov, lg), B2 = mix(lov, lb);
      fb.br[i] += (R1 - fb.br[i]) * k1; fb.bg[i] += (G1 - fb.bg[i]) * k1; fb.bb[i] += (B1 - fb.bb[i]) * k1;
      fb.lr[i] += (R2 - fb.lr[i]) * k2; fb.lg[i] += (G2 - fb.lg[i]) * k2; fb.lb[i] += (B2 - fb.lb[i]) * k2;
      const k = (k1 + k2) * 0.5;
      if (fb.gl[i]) { const w = k * 0.72; fb.ir[i] += ((R1 + R2) * 0.56 - fb.ir[i]) * w; fb.ig[i] += ((G1 + G2) * 0.56 - fb.ig[i]) * w; fb.ib[i] += ((B1 + B2) * 0.56 - fb.ib[i]) * w; }
      else if (F.gl[i]) fb.ink(i, F.gl[i], F.ir[i], F.ig[i], F.ib[i], F.ia[i] * k * 0.55, 0);
    }
  }
  const WET = { ramp: 'petal', fill: 0.98, ink: 1.1, grain: 0.05, alpha: 1, fog: [0.1, 0.37, 0.38], fogAmount: 0, glow: 0.05 };

  /* ---------- Feeding them ----------
     A click on the two: they turn to the water, his arm around her, and throw
     crumbs. The koi hear the first ones fall, come one after the other, eat, and
     drift apart when nothing is left. S.show holds the scene; while it is there
     another click changes nothing. */

  function startMeal(S) {
    const { G, food: F, layout: { stage: st } } = S, u = G.u, R = S.rand, C = S.couple;
    S.show = { step: 0, wait: 0.35 + 0.4 * R(), left: 7 + (R() * 3 | 0), n: 0, who: R() < 0.5 ? 'he' : 'she', glances: 0, seen: 0, down: 0, since: 0 };
    F.eaten = 0; F.on = true; F.called = false; F.sound = 0;
    if (G.knoll) { F.x = G.x0 + 0.56 * G.w; F.y = lerp(G.wl, G.end, 0.5); }
    else { F.x = Math.min(C.at.x + 2 * u, st.x1 - 18 * u); F.y = G.wl + 33 * u; }
    for (const k of S.koi) { k.notice = 1e9; k.away = 0; k.awayAt = 1e9; }
    S.watching = false;
    C.look('each');
  }

  function stepMeal(S, dt) {
    const W = S.show, C = S.couple, F = S.food, R = S.rand, sit = !!S.G.knoll;
    if (W.down > 0 && (W.down -= dt) <= 0) C.look('down');           // back to the fish after a glance
    if ((W.wait -= dt) > 0) return;
    if (W.step === 0) {
      let seconds = 1.7 + 0.4 * R();
      if (!sit && C.facing !== 'front') { C.face('front'); seconds = 2.5; }
      S.toWater = !sit; C.pose('feeding', { sit, seconds, look: 'down' });
      W.step = 1; W.wait = seconds + 0.25 + 0.5 * R();
    } else if (W.step === 1) {
      // A laugh or a look at each other, once there is something to laugh about
      if (W.glances < 3 && W.n > 2 && F.eaten > W.seen + 2 && R() < 0.5) {
        W.glances++; W.seen = F.eaten + 2; W.down = 1.1 + 0.9 * R(); W.wait = W.down + 0.3 + 0.5 * R();
        C.look('each'); if (R() < 0.6) C.laugh(W.down + 0.3);
        return;
      }
      const who = W.who;
      C.toss(who, (x, y) => scatter(S, x, y));
      if (R() < 0.75) W.who = who === 'he' ? 'she' : 'he';
      W.n++; W.wait = 1.15 + 1.35 * R() * R() + (R() < 0.2 ? 0.9 : 0);
      if (W.n >= W.left) W.step = 2;
    } else if (W.step === 2) {
      // The hands are empty; they watch until the last crumb is gone
      W.since += dt;
      if (F.crumbs.some(c => c.on) && W.since < 11) return;
      W.step = 3; W.wait = 0.7 + 0.8 * R();
    } else if (W.step === 3) {
      let n = 0;
      for (const k of S.koi.slice().sort(() => R() - 0.5)) { k.awayAt = S.t + 0.2 + n++ * (0.5 + 0.7 * R()); k.awayDir = Math.atan2((k.y - F.y) / FORE, k.x - F.x) + (R() - 0.5) * 1.4; k.notice = 1e9; }
      F.on = false;
      C.look('each'); if (R() < 0.7) C.laugh(1.2 + R());
      W.step = 4; W.wait = 1.6 + R();
    } else if (W.step === 4) { C.look('down'); W.step = 5; W.wait = 1.6 + 1.4 * R(); }
    else if (W.step === 5) {
      if (sit) C.pose('sitting', { look: 'out' });
      else {
        const lamps = S.afloat.some(q => q.x > S.G.x0) || S.cycle.p > 0.4 && S.cycle.p < 0.74;
        if (!lamps) { C.face('away'); S.toWater = false; }
        C.pose('holding-hands', { look: 'out', seconds: 2.6 });
      }
      W.step = 6; W.wait = 0.4;
    } else if (!C.busy) { S.show = null; S.nextPose = 9 + 14 * R(); }
  }

  // One handful: from the hand in an arc to the water
  function scatter(S, x, y) {
    const { G, food: F, rand: R } = S, u = G.u, cx = F.x + (R() - 0.5) * 16 * u, cy = F.y + (R() - 0.5) * 8 * u;
    for (let n = 3 + (R() * 3 | 0); n > 0; n--) {
      const c = F.crumbs.find(q => !q.on);
      if (!c) return;
      const T = 0.95 + 0.4 * R(), y0 = y * S.aspect, ty = cy + (R() - 0.5) * 9 * u, tx = cx + (R() - 0.5) * 17 * u;
      c.on = 1; c.x = x + (R() - 0.5) * 1.5; c.y = y0; c.t = 0; c.T = T; c.g = (G.knoll ? 60 : 105) * u; c.vx = (tx - c.x) / T; c.vy = (ty - y0) / T - c.g * T / 2; c.ty = ty; c.by = null; c.seed = R() * 90; c.big = R() < 0.55; c.life = 9 + 5 * R();
    }
  }

  function stepCrumbs(S, dt) {
    const F = S.food, u = S.G.u;
    for (const c of F.crumbs) {
      if (!c.on) continue;
      c.t += dt;
      if (c.on === 1) {
        c.vy += c.g * dt; c.x += c.vx * dt; c.y += c.vy * dt;
        if (c.t >= c.T) {
          c.on = 2; c.t = 0; c.y = c.ty; c.vx *= 0.06; c.vy = 0; ring(S, c.x, c.y, 0.3 + 0.12 * S.rand());
          if (!F.called) {          // the nearest hears it first, the others see it move
            F.called = true;
            S.koi.slice().sort((p, q) => Math.hypot(p.x - F.x, (p.y - F.y) / FORE) - Math.hypot(q.x - F.x, (q.y - F.y) / FORE)).forEach((k, n) => { k.notice = S.t + 0.35 + n * 0.75 + S.rand() * 0.7; });
            // Everyone gets a place around the food, on the side it comes from
            const side = k => Math.atan2((k.y - F.y) / FORE, k.x - F.x), list = S.koi.slice().sort((p, q) => side(p) - side(q)), n = list.length;
            let sum = 0; list.forEach((k, i) => { sum += side(k) - i / n * TAU; });
            list.forEach((k, i) => { k.seat = sum / n + (i + 0.3 * (S.rand() - 0.5)) / n * TAU; });
          }
        }
      } else {
        c.vx += (Noise.noise2(c.seed, S.t * 0.3) * 1.6 * u + S.wind.x * 3 - c.vx) * damp(1.4, dt); c.vy += (Noise.noise2(c.seed + 30, S.t * 0.3) * 0.6 * u - c.vy) * damp(1.4, dt);
        c.x += c.vx * dt; c.y += c.vy * dt;
        if (c.t > c.life) c.on = 0;
      }
    }
  }
  // The nearest crumb that nobody else is about to take
  function crumbFor(k, S) {
    const F = S.food; let best = null, least = 1e9;
    for (const c of F.crumbs) {
      if (c.on !== 2) continue;
      const o = c.by, away = Math.hypot(c.x - F.x - Math.cos(k.seat) * 14 * S.G.u, (c.y - F.y) / FORE - Math.sin(k.seat) * 14 * S.G.u) * 0.7, d = away + Math.hypot(c.x - k.x, (c.y - k.y) / FORE) * (c === k.crumb ? 0.7 : 1) + (o && o !== k && o.crumb === c ? 16 * S.G.u : 0) + Math.abs(wrap(Math.atan2((c.y - k.y) / FORE, c.x - k.x) - k.dir)) * 5 * S.G.u;
      if (d < least) { least = d; best = c; }
    }
    k.crumb = best; if (best) best.by = k;
    return best;
  }
  function eat(k, c, S) {
    if (k.gulp > 0.12 || k.depth > 0.3) return;
    c.on = 0; k.crumb = null; k.gulp = 0.6; S.food.eaten++;
    ring(S, k.x, k.y, 0.55 + 0.2 * S.rand());
    if (S.t > S.food.sound) { S.food.sound = S.t + 1 + 2.2 * S.rand(); S.sound('koi', { x: clamp(k.x / S.cols, 0, 1) }); }
  }

  const BREAD = [1, 0.8, 0.5], PELLET = Array.from('•●').map(glyph);
  function crumb(fb, c, S, a) {
    const [r, g, b] = S.light.near, i = Math.floor(c.y / S.aspect) * fb.cols + Math.floor(c.x), low = (c.y / S.aspect) % 1 >= 0.5 ? 1 : 0;
    if (!fb.inside(Math.floor(c.x), Math.floor(c.y / S.aspect))) return;
    const R = BREAD[0] * lerp(r, 1, 0.45), Gr = BREAD[1] * lerp(g, 0.9, 0.45), B = BREAD[2] * lerp(b, 0.8, 0.45);
    fb.halves(i, R * 0.86, Gr * 0.78, B * 0.62, low ? 0 : a, R * 0.86, Gr * 0.78, B * 0.62, low ? a : 0);
    fb.ink(i, PELLET[c.big ? 1 : 0], R, Gr, B, a, 0.12);
  }
  const drawThrown = (fb, t, S) => { for (const c of S.food.crumbs) if (c.on === 1) crumb(fb, c, S, 1); };

  // What lies on the water, and the mouths that come up for it
  function drawMeal(fb, S) {
    for (const c of S.food.crumbs) if (c.on === 2) crumb(fb, c, S, 0.95 * smooth(c.life, c.life - 1.5, c.t));
    const sub = S.mini, a = S.aspect, [wr, wg, wb] = S.light.water;
    for (const k of S.koi) {
      if (k.gulp <= 0) continue;
      const e = Math.sin(clamp(k.gulp / 0.6, 0, 1) * Math.PI), w = k.scale * 0.062 * (0.6 + 0.4 * e), ux = Math.cos(k.dir), uy = Math.sin(k.dir) * FORE, x = k.px[0] + k.ox + ux * w * 0.4, y = k.py[0] + k.oy * a + uy * w * 0.4 - e * 0.5;
      const ox = Math.floor(x) - 8, oy = Math.floor(y / a) - 4, cx = x - ox, cy = y - oy * a;
      sub.clear();
      for (let sy = 0; sy < sub.h; sy++) for (let sx = 0; sx < sub.w; sx++) {
        const X = ((sx + 0.5) / 2 - cx) / w, Y = ((sy + 0.5) / 3 * a - cy) / (w * 0.8), d = X * X + Y * Y;
        if (d > 1.15) continue;
        const l = d < 0.3 * e ? 0.16 : 0.92 - 0.2 * Y;           // lips around the dark
        sub.plot((sx + 0.5) / 2, (sy + 0.5) / 3 * a, 0, k.lip[0] * l * wr, k.lip[1] * l * wg, k.lip[2] * l * wb, 1, 0);
      }
      MOUTH.alpha = smooth(0, 0.5, e); sub.resolve(fb, ox, oy, MOUTH);
    }
  }
  const MOUTH = { ramp: 'petal', fill: 0.98, ink: 1.06, grain: 0, alpha: 1 };

  /* ---------- Rings on the water ---------- */

  function ring(S, x, y, power) {
    const q = S.rings[S.ringAt = (S.ringAt + 1) % S.rings.length];
    q.x = x; q.y = y; q.age = 0; q.power = power; q.on = true;
    q.reach = power > 0.8 ? 17 : 8; q.k = 0;        // speed of the front, and its height (grows in from nothing)
  }
  // Height of the ring's wave train at a point: a few crests behind a moving front
  function ripple(q, x, y) {
    const dx = x - q.x, dy = (y - q.y) / 0.42, d = Math.sqrt(dx * dx + dy * dy), r = q.age * q.reach, e = d - r;
    if (e > 3 || e < -14) return 0;
    return Math.cos(e * 0.95) * Math.exp(-(e + 3) * (e + 3) * (e > -3 ? 0.12 : 0.022)) * q.k;
  }
  function drawRings(fb, S) {
    const a = S.aspect, G = S.G, [wr, wg, wb] = S.light.water;
    for (const q of S.rings) {
      if (!q.on) continue;
      const r = q.age * q.reach + 3, c0 = Math.max(0, Math.floor(q.x - r)), c1 = Math.min(fb.cols - 1, Math.ceil(q.x + r));
      const r0 = Math.max(G.row, Math.floor((q.y - r * 0.42) / a)), r1 = Math.min(fb.rows - 1, Math.ceil((q.y + r * 0.42) / a));
      for (let y = r0; y <= r1; y++) for (let c = c0; c <= c1; c++) {
        const h = ripple(q, c + 0.5, (y + 0.3) * a), h2 = ripple(q, c + 0.5, (y + 0.8) * a), m = (h + h2) / 2, i = y * fb.cols + c;
        if (h > 0.03 || h2 > 0.03) fb.halves(i, 0.86 * wr, 0.97 * wg, 0.94 * wb, clamp(h * 0.7, 0, 0.75), 0.86 * wr, 0.97 * wg, 0.94 * wb, clamp(h2 * 0.7, 0, 0.75));
        else if (m < -0.04) fb.back(i, 0.03 * wr, 0.2 * wg, 0.23 * wb, clamp(-m * 0.55, 0, 0.6));
        if (m > 0.2) {
          const dx = c + 0.5 - q.x, dy = (y + 0.5) * a - q.y;
          fb.ink(i, FrameBuffer.direction(-dy / 0.42, dx * 0.42), 0.97 * wr, wg, 0.98 * wb, clamp(m * 1.4, 0, 0.9), 0.15);
        }
      }
    }
  }

  /* ---------- Petals ---------- */

  // Sakura petals are small and heart-shaped at the tip
  const petalSheet = (n, cup) => new Sheet(n, n).build((u, v) => {
    const w = 0.44 * (0.22 + 0.98 * Math.sin(Math.PI * Math.min(1, 0.08 + 0.7 * v))), a = Math.abs(u);
    return [u * w, (v - 0.5) * (1 - 0.12 * a * a) - (v === 1 && a < 0.3 ? 0.17 : 0), cup * u * u * v + cup * (v - 0.4) * (v - 0.4)];
  });
  const AIR = { g: 19, across: 2.7, along: 0.5 };

  function spawnPetal(p, S) {
    const R = S.rand, G = S.G, water = G.end - G.wl;
    p.k = [0.5, 0.8, 1.15][p.depth] * (0.9 + 0.2 * R());
    p.th = (R() - 0.5) * 1.6; p.om = (R() - 0.5) * 2; p.az = R() * TAU; p.daz = (R() - 0.5) * 0.6; p.roll = R() * TAU; p.droll = (R() - 0.5) * 1.4;
    p.turn = 0.02 + R() * 0.02; p.still = 1.1 + R() * 0.6; p.lift = 0.12 + R() * 0.2;
    p.vx = 0; p.vy = 2; p.spin = 0; p.fade = 1; p.float = 0; p.rest = 0; p.tint = (R() - 0.5) * 0.2;
    p.dest = G.wl + water * [0.02 + 0.2 * R(), 0.16 + 0.5 * R(), 0.4 + 0.66 * R()][p.depth];
    if (R() < 0.6) {            // most come from the tree, the rest on the wind from elsewhere
      const q = S.crown[(R() * S.crown.length) | 0], a = R() * TAU;
      p.x = q[0] + Math.cos(a) * q[2] * R(); p.y = (q[1] + Math.sin(a) * q[2] * 0.6 * R()) / S.aspect;
      p.age = -0.0001;
    }
  }

  function stepPetal(p, S, dt) {
    const a = S.aspect, G = S.G;
    if (p.float > 0) return floatPetal(p, S, dt);
    if (p.rest > 0) {
      if (WOL.letter() < 0.5) { p.rest = 0; p.fade = 1; p.dest = G.end; p.vy = 1; return; }       // the card it lay on has gone: it falls on
      p.rest -= dt; p.vx = p.vy = 0; p.fade = Math.min(1, p.rest);
      p.th += (Math.round(p.th / Math.PI) * Math.PI - p.th) * damp(5, dt);
      const dx = p.x - S.pointer.x, dy = (p.y - S.pointer.y) * a;
      if (S.pointer.active && S.pointer.speed > 14 && dx * dx + dy * dy < 130) { p.rest = 0; p.fade = 1; p.dest = G.end; p.vy = -6; p.vx = S.pointer.vx * 0.2; p.om = 6; return; }
      return p.rest > 0;
    }
    const wind = S.wind.at(p.x, p.y) * 34, side = Math.cos(p.az), h = dt / 2;
    let vx = p.vx / p.k, vy = p.vy * a / p.k;
    for (let i = 0; i < 2; i++) {        // drag across the plate, slip along it, torque of the airflow
      const c = Math.cos(p.th), s = Math.sin(p.th), wx = vx - wind;
      const al = wx * c * side + vy * s, ac = -wx * s * side + vy * c, f = AIR.across * ac * (1 + 0.02 * Math.abs(ac));
      vx += (s * side * f - c * side * AIR.along * al + p.lift * p.om * vy * side - wx * 0.7) * h;
      vy += (AIR.g - c * f - s * AIR.along * al) * h;
      p.om += (-p.turn * al * ac * 1.4 - p.still * p.om) * h; p.th += p.om * h;
    }
    p.vx = vx * p.k; p.vy = clamp(vy * p.k, -50, 24) / a;
    p.az += p.daz * dt; p.roll += p.droll * dt;
    const hit = S.pointer.disturb(p, 22 * (0.6 + p.k * 0.5), 420, dt, a);
    if (hit) p.om += hit * dt * (p.seed > 0.5 ? 60 : -60);
    // Some come to rest on the top edge of the card
    const card = WOL.letter() > 0.5 && S.layout.card, y = p.y * a;
    if (card && p.depth && p.vy > 0 && p.seed < 0.7 && p.x > card.x0 + 3 && p.x < card.x1 - 3 && p.y < card.y0 && p.y + p.vy * dt + 0.5 >= card.y0) { p.rest = 5 + S.rand() * 9; p.y = card.y0 - 0.45; return; }
    if (y > p.dest && p.vy > 0) {
      if (y > G.wl && p.x < G.bank(y) - 1) { p.float = 9 + S.rand() * 9; p.th %= TAU; ring(S, p.x, y, 0.16 + 0.12 * p.depth); }
      else { p.fade -= dt * 1.5; p.vx *= 0.8; p.vy *= 0.5; if (p.fade <= 0) return false; }
    }
  }

  // On the pond: carried by a slow current, turned by its swirl, pushed by rings
  function floatPetal(p, S, dt) {
    const a = S.aspect, G = S.G, y = p.y * a, n = S.t * 0.04, P = S.pointer;
    const depth = (y - G.wl) / (G.end - G.wl), cur = Noise.noise3(p.x * 0.016, y * 0.035, n), cur2 = Noise.noise3(p.x * 0.016 + 40, y * 0.035, n);
    const k = damp(1.6, dt), slow = 0.4 + 0.8 * depth;
    p.vx += ((cur * 3.4 + 0.9 + S.wind.x * 5) * slow - p.vx) * k; p.vy += (cur2 * 0.55 * slow - p.vy) * k;
    p.th += (Math.round(p.th / Math.PI) * Math.PI - p.th) * damp(5, dt); p.om = 0;
    p.roll += (cur2 * 0.9 + p.droll * 0.12) * dt;
    if (P.active && P.speed > 5) { const h = P.disturb(p, 13, 90, dt, a); if (h) p.roll += h * dt * 3; }
    for (const q of S.rings) if (q.on && q.power > 0.8) {
      const dx = p.x - q.x, dy = (y - q.y) / 0.42, d = Math.sqrt(dx * dx + dy * dy) + 0.01, e = d - q.age * q.reach;
      if (e > -6 && e < 3) { p.vx += dx / d * 26 * q.k * dt; p.vy += dy / d * 6 * q.k * dt; }
    }
    for (const q of S.afloat) {
      const dx = p.x - q.x, dy = (p.y - q.y) * a / FORE, d = Math.sqrt(dx * dx + dy * dy) + 0.01, near = TALL * 0.66 * q.k;
      if (d < near) { p.vx += dx / d * (near - d) * 5 * dt; p.vy += dy / d * (near - d) * 1.6 * dt; }
    }
    if (p.x > G.bank(y) - 2) p.vx -= 9 * dt;
    if (y < G.wl + 3) p.vy += 2 * dt; if (y > S.H - 2) p.vy -= 2 * dt;
    p.float -= dt;
    p.fade = smooth(0, 2.6, p.float);         // waterlogged, it sinks out of sight
    if (p.float <= 0) return false;
  }

  const LIGHT = [-0.38, 0.82, 0.42];
  function drawPetal(fb, p, S) {
    const sub = S.mini, a = S.aspect, G = S.G, near = p.float > 0 ? lerp(0.5, 1.1, (p.y * a - G.wl) / (G.end - G.wl)) : 0;
    const size = (near ? 6 * near : [2.6, 4.6, 7.4][p.depth]) * p.size * S.pu;
    const ox = Math.floor(p.x) - (sub.cols >> 1), oy = Math.floor(p.y) - (sub.rows >> 1);
    if (ox > fb.cols || oy > fb.rows || ox + sub.cols < 0 || oy + sub.rows < 0) return;
    const sheet = near || p.depth < 2 ? S.small : S.shape;
    sub.clear();
    sheet.project(plate(p.th, p.az, p.roll), p.x - ox, (p.y - oy) * a, 0, size);
    const { nor, v, nu, nv } = sheet, lut = SAKURA.lut, [mr, mg, mb] = S.light.near;
    for (let j = 0, i = 0; j <= nv; j++) for (let e = 0; e <= nu; e++, i++) {
      let nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
      const inside = nz > 0;
      if (!inside) { nx = -nx; ny = -ny; nz = -nz; }
      const dif = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
      const l = (inside ? 0.3 : 0.2) + p.tint + 0.24 * j / nv + (inside ? 0.44 : 0.34) * dif;      // deeper pink at the base
      const q = SAKURA.index(l), w = v[i];
      w[3] = lut[q] * mr; w[4] = lut[q + 1] * mg; w[5] = lut[q + 2] * mb;
    }
    sheet.fill(sub);
    AIRY.alpha = p.alpha * p.fade * clamp(p.age * 2.5, 0, 1);
    sub.resolve(fb, ox, oy, AIRY);
  }
  const AIRY = { ramp: 'petal', fill: 1, ink: 1.03, density: 1.4, grain: 0, alpha: 1 };

  /* ---------- Paper lanterns ----------
     At dusk they come in on the current: from beyond the left edge of the
     picture or from below it, already burning, one at a time and never evenly.
     They cross the pond, meet the bank, follow it down and leave at the bottom.
     Before the morning the flames go out one after the other, and the paper
     drifts on until it is out of sight. Nothing appears or vanishes in view. */
  const PAPER = [[1, 0.55, 0.2], [1, 0.46, 0.26], [1, 0.66, 0.3], [1, 0.42, 0.38], [1, 0.6, 0.24]];
  const TALL = 12;                      // height of the paper on the nearest ones, in units
  const nearness = (S, y) => lerp(S.G.pov ? 0.4 : 0.56, S.G.pov ? 1.4 : 1.12, clamp((y - S.G.wl) / (S.G.end - S.G.wl), 0, 1.1)) * S.G.u;

  function makeLanterns(S) {
    S.lanterns = Array.from({ length: S.G.tall ? 6 : 12 }, () => ({ on: false }));
    S.afloat = []; S.lane = S.rand(); S.nextLantern = 1; S.lampSub = new SubBuffer(S.G.pov ? 36 : 26, S.G.pov ? 22 : 16, S.atlas);
    // Held or started in the middle of the evening: let them drift in first
    if (S.cycle.p > 0.3 && S.cycle.p < 0.86) { S.hushed = true; for (let i = 0; i < 700; i++) stepLanterns(S, 0.16); S.hushed = false; }
  }

  function launch(S) {
    const R = S.rand, G = S.G, a = S.aspect, q = S.lanterns.find(l => !l.on);
    if (!q) return;
    S.lane = (S.lane + 0.38 + 0.24 * R()) % 1;            // neighbours take different lanes
    q.on = true; q.size = 0.84 + 0.34 * R(); q.wide = 0.42 + 0.07 * R(); q.hue = PAPER[R() * PAPER.length | 0]; q.heart = R() < 0.45 && !S.lanterns.some(l => l.on && l !== q && l.heart);
    q.seed = R() * 100; q.yaw = R() * TAU; q.spin = (R() < 0.5 ? -1 : 1) * (0.05 + 0.07 * R()); q.pace = 2.7 + 1.3 * R(); q.out = 0.78 + 0.07 * R();
    q.lit = 1; q.tilt = 0; q.hush = 0; q.berth = 2 + 9 * R(); q.vy = 0;
    if (!G.tall && R() < 0.35) {                          // from the near side, below the picture
      q.x = G.x0 + G.w * (0.28 * R() - 0.1); q.y = (S.H + TALL * 1.25 * G.u + 3) / a; q.vx = 1; q.vy = -2 / a; q.rise = 10 + 16 * R();
    } else { q.y = lerp(G.wl + 9 * G.u, G.end - 9 * G.u, S.lane) / a; q.x = -9 * G.u - 4; q.vx = 3; q.rise = 0; }
  }

  function stepLanterns(S, dt) {
    const G = S.G, a = S.aspect, P = S.pointer, C = S.cycle, u = G.u, t = S.t;
    S.nextLantern -= dt;
    if (S.nextLantern <= 0) { if (C.p > 0.28 && C.p < 0.72) launch(S); S.nextLantern = 4 + 9 * S.rand(); }
    S.afloat.length = 0;
    for (const q of S.lanterns) {
      if (!q.on) continue;
      const y = q.y * a, k = nearness(S, y), edge = G.bank(y) - q.x, along = smooth(q.berth + 30 * u, q.berth + 6 * u, edge), n = Noise.noise2(q.seed, t * 0.06), m = Noise.noise2(q.seed + 40, t * 0.05);
      const pace = q.pace * (0.75 + 0.45 * n) * (0.7 + 0.45 * k / u) * u;
      // The current runs to the right, then turns with the bank and runs out
      let vx = lerp(pace, 0.42 * pace * (edge < q.berth * u ? -0.4 : 1), along) + S.wind.x * 5, vy = lerp(m * 0.9 * u, pace * 1.2, along);
      if (q.rise > 0) { q.rise -= dt; vy = -2.1 * u; vx *= 0.7; }
      if (y < G.wl + 8 * u) vy += 0.8 * u;
      q.vx += (vx - q.vx) * damp(0.7, dt); q.vy += (vy / a - q.vy) * damp(0.7, dt);
      if (P.active && P.speed > 5) P.disturb(q, 17, 34, dt, a);          // the wake of the cursor
      for (const o of S.rings) if (o.on && o.power > 0.8) {
        const dx = q.x - o.x, dy = (y - o.y) / 0.42, d = Math.sqrt(dx * dx + dy * dy) + 0.01, e = d - o.age * o.reach;
        if (e > -6 && e < 3) { q.vx += dx / d * 14 * o.k * dt; q.vy += dy / d * 3 * o.k * dt; }
      }
      for (const o of S.lanterns) if (o !== q && o.on) {                  // room for each other
        const dx = q.x - o.x, dy = (q.y - o.y) * a / FORE, d = Math.sqrt(dx * dx + dy * dy) + 0.01, near = 30 * k;
        if (d < near) { const f = (1 - d / near) * 9 * dt; q.vx += dx / d * f; q.vy += dy / d * f * 0.45 / a; }
      }
      if (S.food.on) {                                                    // the koi at their meal keep a place free
        const dx = q.x - S.food.x, dy = (y - S.food.y) / FORE, d = Math.hypot(dx, dy) + 0.01, near = 34 * u;
        if (d < near) { const f = (1 - d / near) * 11 * u * dt; q.vx += dx / d * f; q.vy += dy / d * f * 0.5 / a; }
      }
      const room = TALL * 0.5 * k * q.size;
      if (edge < room) {                                                  // it touches the bank
        if (q.hush <= 0 && q.vx > 0.3 && !S.hushed) { S.sound('lantern', { x: clamp(q.x / S.cols, 0, 1) }); ring(S, q.x + room, y, 0.4); }
        if (q.vx > 0) q.vx *= -0.35; q.hush = 30; q.x -= (room - edge) * damp(3, dt);
      }
      q.hush -= dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.yaw += (q.spin + n * 0.05) * dt;
      q.tilt += (0.05 * Math.sin(t * 1.3 + q.seed) + 0.035 * m + clamp(q.vx * 0.006, -0.06, 0.06) - q.tilt) * damp(2.5, dt);
      q.lit += ((C.p > 0.2 && C.p < q.out ? 1 : 0) - q.lit) * damp(0.8, dt);
      if (q.y * a > S.H + TALL * 1.3 * u + 2 || (q.x < -10 * u - 5 && q.vx < 0)) { q.on = false; continue; }
      q.k = k * q.size; q.flick = 0.9 + 0.12 * Noise.noise2(t * 2.6, q.seed) + 0.05 * Noise.noise2(t * 9, q.seed);
      q.lift = (0.35 * Math.sin(t * 1.7 + q.seed * 3) + 0.25 * Noise.noise2(t * 0.7, q.seed + 7)) * q.k;       // bobbing
      S.afloat.push(q);
    }
    S.afloat.sort((p, q) => p.y - q.y);
  }

  // What a flame does to the water: a pool of light, and an image broken by the ripples
  function lanternWater(fb, q, t, S) {
    const G = S.G, a = S.aspect, u = G.u, cols = fb.cols, H = TALL * q.k, by = q.y * a + q.lift, [cr, cg, cb] = q.hue, lit = q.lit * q.flick;
    if (lit < 0.02) return;
    const depth = S.H - G.wl, rx = H * 2.9, ry = H * 1.2, power = lit * (0.12 + 0.36 * S.light.v[NIGHT]);
    for (let r = Math.max(G.row, Math.floor((by - ry) / a)), r1 = Math.min(fb.rows - 1, Math.floor((by + ry) / a)); r <= r1; r++) {
      const y = (r + 0.5) * a, dy = (y - by) / ry, w = Math.sqrt(Math.max(0, 1 - dy * dy)) * rx, c1 = Math.min(cols - 1, Math.ceil(q.x + w));
      for (let c = Math.max(0, Math.floor(q.x - w)); c <= c1; c++) {
        const dx = (c + 0.5 - q.x) / rx, e = 1 - Math.sqrt(dx * dx + dy * dy);
        if (e > 0) fb.light(r * cols + c, cr, cg, cb, e * e * power);
      }
    }
    // Bands of light under it: they slide with the same ripples that shake the reflections
    const half = H * q.wide * 1.05, len = H * 1.7;
    for (let r = Math.max(G.row, Math.floor(by / a)), r1 = Math.min(fb.rows - 1, Math.floor((by + len) / a)); r <= r1; r++) {
      const d = ((r + 0.5) * a - G.wl) / depth, freq = 0.5 / (0.35 + d), sway = (0.7 + 3.4 * d) * u;
      for (let h = 0; h < 2; h++) {
        const y = (r + 0.25 + h * 0.5) * a, k = (y - by) / len;
        if (k < 0.02 || k > 1) continue;
        const w = Noise.noise3(q.x * 0.03 / u, (y - G.wl) * freq * 0.55 / u, t * 0.42), n = Noise.noise2(y * 0.62 / u + q.seed, t * 0.9), wide = half * (1 - 0.45 * k) * (0.82 + 0.8 * n) - 1.2 * k * u;
        if (wide < 0.4) continue;
        const x = q.x - w * sway * 0.55 * smooth(0, 0.25, k) + n * 2.2 * k * u, e = lit * Math.pow(1 - k, 1.15) * 0.9, c0 = Math.max(0, Math.floor(x - wide)), c1 = Math.min(cols - 1, Math.floor(x + wide));
        for (let c = c0; c <= c1; c++) {
          const s = Math.min(1, x + wide - c, c + 1 - x + wide) * e, i = r * cols + c, core = 0.35 * (1 - Math.abs(c + 0.5 - x) / (wide + 0.5)) * (1 - k);
          if (h) fb.halves(i, 0, 0, 0, 0, cr, cg + core, cb + core, s); else fb.halves(i, cr, cg + core, cb + core, s, 0, 0, 0, 0);
          if (h && s > 0.2) fb.ink(i, WAVE[(c * 7 + r * 3) & 3], 1, cg + 0.3 + core * 0.5, cb + 0.24 + core * 0.4, s, 0.55 * s);
        }
      }
    }
  }
  const WAVE = Array.from('~≈-=').map(glyph);

  /* The lantern itself: a square paper box on a board, turning slowly, seen from
     a little above. Worked out per sample, so it can drift by fractions of a cell. */
  function drawLantern(fb, q, S) {
    const sub = S.lampSub, a = S.aspect, k = q.k, H = TALL * k, d = H * q.wide, F = 0.36, by = q.y * a + q.lift, lit = q.lit * q.flick, [mr, mg, mb] = S.light.near;
    const ox = Math.floor(q.x) - (sub.cols >> 1), oy = Math.floor((by - H * 0.42) / a) - (sub.rows >> 1), cx = q.x - ox, cy = by - oy * a;
    if (ox > fb.cols || ox + sub.cols < 0 || oy > fb.rows) return;
    const g = ((q.yaw % (TAU / 4)) + TAU / 4) % (TAU / 4) + TAU / 8, s = Math.sin(g), c = Math.cos(g), co = Math.cos(q.tilt), si = Math.sin(q.tilt), [hr, hg, hb] = q.hue;
    // Depth of the front and back edges of a square, at x (corners at -s, c, s and -s, -c, s)
    const front = x => x < c ? lerp(c, s, (x + s) / (c + s)) : lerp(s, -c, (x - c) / (s - c)), back = x => x < -c ? lerp(c, -s, (x + s) / (s - c)) : lerp(-s, -c, (x + c) / (s + c));
    const board = 1.24, thick = Math.max(0.7, H * 0.085), fine = H > 8.5;
    sub.clear();
    const x0 = Math.max(0, Math.floor((cx - d * 1.5) * 2)), x1 = Math.min(sub.w - 1, Math.ceil((cx + d * 1.5) * 2)), y0 = Math.max(0, Math.floor((cy - H * 1.25) / a * 3)), y1 = Math.min(sub.h - 1, Math.ceil((cy + H * 0.4) / a * 3));
    for (let sy = y0; sy <= y1; sy++) for (let sx = x0; sx <= x1; sx++) {
      const X = (sx + 0.5) / 2 - cx, Y = (sy + 0.5) / 3 * a - cy, lx = (X * co + Y * si) / d, ly = Y * co - X * si;
      let r = -1, gg = 0, b = 0, e = 0;
      if (Math.abs(lx) < s) {
        const f = front(lx) * d * F, v = (f - ly) / H;                     // 0 at the foot of the paper, 1 at its rim
        if (v >= 0 && v <= 1) {
          const left = lx < c, low = v - 0.34, core = Math.exp(-(lx * lx * 1.5 + low * low * 5.5)), t2 = (left ? 0.86 : 1) * lit;
          const day = (left ? 0.8 : 0.96) * (1 - 0.45 * lit);
          r = mr * day + hr * (0.5 + 0.62 * core) * t2; gg = 0.93 * mg * day * (1 - 0.4 * lit) + (hg * (0.46 + 0.7 * core) + 0.36 * core * core) * t2; b = 0.8 * mb * day * (1 - 0.6 * lit) + (hb * (0.36 + 0.6 * core) + 0.3 * core * core) * t2;
          e = (0.18 + 0.5 * core) * lit;
          if (q.heart && fine && left === c > 0) {                          // a painted heart on the wider side
            const m = left ? (c - s) / 2 : (c + s) / 2, hw = (left ? c + s : s - c) * 0.5, X2 = (lx - m) / hw * 1.75, Y2 = (v - 0.5) * 3.7 + 0.12, z = X2 * X2 + Y2 * Y2 - 1;
            if (z * z * z - X2 * X2 * Y2 * Y2 * Y2 < 0) { const o = 1 - lit; r = 0.78 * mr * o + 0.94 * lit; gg = 0.2 * mg * o + 0.12 * lit; b = 0.26 * mb * o + 0.18 * lit; e *= 0.35; }
          }
          // Wooden frame: corners and rims
          if (Math.abs(lx - c) * d < (fine ? 0.42 : 0.3) || (s - Math.abs(lx)) * d < 0.4 || v > 0.94 || v < 0.05) { const w = fine ? 0.5 : 0.72; r *= w; gg *= w * 0.92; b *= w * 0.9; e *= 0.4; }
        } else if (v > 1 && (back(lx) * d * F - ly) / H <= 1) { const w = Math.exp(-lx * lx * 2.2); r = 0.4 * mr + (0.5 + 0.28 * w) * lit; gg = 0.36 * mg + (0.32 + 0.34 * w) * lit; b = 0.32 * mb + (0.1 + 0.26 * w) * lit; e = 0.7 * w * lit; }        // the flame, seen from above
      }
      if (r < 0) {                                                          // the board it floats on
        const bx = lx / board;
        if (Math.abs(bx) < s) {
          const f = front(bx) * board * d * F, top = back(bx) * board * d * F;
          if (ly >= top && ly <= f) { r = 0.42 * mr + hr * 0.42 * lit; gg = 0.27 * mg + hg * 0.36 * lit; b = 0.17 * mb + hb * 0.2 * lit; }
          else if (ly > f && ly < f + thick) { r = 0.24 * mr + 0.07 * lit; gg = 0.14 * mg + 0.03 * lit; b = 0.1 * mb; }
        }
      }
      if (r >= 0) sub.plot((sx + 0.5) / 2, (sy + 0.5) / 3 * a, 0, r, gg, b, 1, e);
    }
    sub.resolve(fb, ox, oy, GLOWING);
    // The air around it
    if (lit > 0.02) {
      const R = H * 1.25, y = by - H * 0.4, p = lit * (0.1 + 0.16 * S.light.v[NIGHT]);
      for (let r = Math.max(0, Math.floor((y - R) / a)); r <= Math.min(fb.rows - 1, (y + R) / a); r++) for (let c = Math.max(0, Math.floor(q.x - R)); c <= Math.min(fb.cols - 1, q.x + R); c++) {
        const dx = c + 0.5 - q.x, dy = (r + 0.5) * a - y, e = 1 - Math.sqrt(dx * dx + dy * dy) / R;
        if (e > 0) fb.light(r * fb.cols + c, hr, hg, hb, e * e * p);
      }
    }
  }
  const GLOWING = { ramp: 'petal', fill: 0.97, ink: 1.08, grain: 0.05, density: 1.15 };

  // Lanterns and floating petals share the water: what is nearer covers what is farther
  function drawAfloat(fb, t, S) {
    const list = S.afloat;
    for (const q of list) lanternWater(fb, q, t, S);
    let from = -1;
    for (let n = 0; n <= list.length; n++) {
      const to = n < list.length ? list[n].y : 1e9;
      for (const p of S.petals.pool) if (p.on && p.float > 0 && p.y >= from && p.y < to) drawPetal(fb, p, S);
      if (n < list.length) drawLantern(fb, list[n], S);
      from = to;
    }
  }

  /* ---------- Two cranes ---------- */

  /* Every now and then a pair crosses the sky, one a little behind the other.
     Each flight picks its own height, direction and pace. WOL.Crossing moves the
     middle of the pair and is told how wide the two are together with wings
     spread, so they come in from outside the picture and leave it completely.
     (They used to start and stop at the edge of the card, on top of it.) */
  const APART = 25, SPAN = 17;           // from one to the other; from the middle of a bird to its farthest feather
  const cranes = S => new WOL.Crossing({
    w: (APART + SPAN * 2) * S.G.u, margin: 3, gap: [24, 54], first: [6, 9], speed: [12 * S.G.u, 17 * S.G.u],
    y: [15 * S.G.u / S.H, 21 * S.G.u / S.H], climb: 3 * S.G.u / S.H, bob: 0
  }, S);
  function drawCranes(fb, t, S) {
    const F = S.birds, G = S.G, a = S.aspect, sub = S.birdSub, v = S.birdV, age = S.t - F.since;
    if (!F.on) return;
    for (let n = 0; n < 2; n++) {
      const s = F.dir, u = G.u * (n ? 1.35 : 1.6), lag = n * 2.1;
      const X = F.x + s * (0.5 - n) * APART * G.u, Y = F.y * a + n * 6 * G.u + Noise.noise2(F.seed + n * 9, age * 0.16) * 5 * G.u - Math.sin(age * 0.21 + F.seed) * 3 * G.u;
      const ox = Math.floor(X) - (sub.cols >> 1), oy = Math.floor(Y / a) - (sub.rows >> 1), x = X - ox, y = Y - oy * a;
      // A few beats, then a glide
      const beat = smooth(-0.35, 0.25, Math.sin(age * 0.55 + lag)), ph = age * 5.4 + lag;
      const up = lerp(0.16, Math.sin(ph) * 0.95 + 0.12, beat), tip = lerp(0.05, Math.sin(ph - 1.05) * 1.15 + 0.1, beat), bob = -Math.cos(ph) * 0.5 * beat * u;
      sub.clear();
      const quad = (x0, y0, x1, y1, c0, c1, z, A, B) => {        // wing panel: leading edge p0-p1, chords c0, c1 trailing behind
        put(v[0], x0, y0, z, A, 1); put(v[1], x1, y1, z, B, 1); put(v[2], x1 - s * c1, y1 + 0.35 * u, z, B, 0.86); put(v[3], x0 - s * c0, y0 + 0.4 * u, z, A, 0.86);
        sub.tri(v[0], v[1], v[2], 1, 0); sub.tri(v[0], v[2], v[3], 1, 0);
      };
      // Seen from a little above and in front: the far wing lifts away, the near one reaches towards us
      for (const far of [1, 0]) {
        const e = far ? -1 : 1, white = far ? FEATHER[1] : FEATHER[0], z = far ? 0 : 3, px = -s * 0.34 * e, py = 0.52 * e;
        const ex = x + s * 0.4 * u + px * Math.cos(up) * 5.2 * u, ey = y + bob + (py * Math.cos(up) - Math.sin(up)) * 5.2 * u;
        const wx = ex + (px * Math.cos(tip) - s * 0.22) * 6 * u, wy = ey + (py * Math.cos(tip) - Math.sin(tip)) * 6 * u;
        quad(x + s * 1.4 * u, y + bob - 0.2 * u, ex + s * 0.9 * u, ey, 3.6 * u, 3.7 * u, z, white, white);
        quad(ex + s * 0.9 * u, ey, wx, wy, 3.7 * u, 1.5 * u, z, white, FEATHER[2]);
      }
      for (let i = -9; i <= 9; i++) {          // body
        const f = i / 10, w = 1.05 * Math.sqrt(1 - f * f) * u;
        for (let c = -w; c <= w; c += 0.4) { const l = 1 - 0.28 * smooth(-0.2, 1, c / w); sub.plot(x + s * f * 2.8 * u, y + bob + c + f * -0.3 * u, 2, l, l, l * 1.02, 1); }
      }
      const nx = x + s * 2.6 * u, ny = y + bob - 0.5 * u;
      for (let w = 0; w < 2; w++) {
        sub.line(nx, ny + w * 0.4, 2, nx + s * 3.6 * u, ny - 0.9 * u + w * 0.4, 2, 0.2, 0.22, 0.27, 1);
        sub.line(x - s * 2.6 * u, y + bob + 0.4 * u + w * 0.3, 2, x - s * 6.6 * u, y + bob + 1.1 * u, 2, 0.3, 0.3, 0.33, 1);
      }
      sub.plot(nx + s * 3.7 * u, ny - 1.2 * u, 4, 0.9, 0.15, 0.13, 1); sub.plot(nx + s * 4.1 * u, ny - 1.1 * u, 4, 0.9, 0.15, 0.13, 1);
      sub.line(nx + s * 4.1 * u, ny - 0.8 * u, 3, nx + s * 5.4 * u, ny - 0.6 * u, 3, 0.5, 0.45, 0.35, 1);
      BIRD.fog = S.light.mist; BIRD.fogAmount = 0.1 + 0.5 * S.light.v[NIGHT];
      sub.resolve(fb, ox, oy, BIRD);
    }
  }
  const FEATHER = [[1, 0.99, 0.97], [0.74, 0.8, 0.88], [0.13, 0.15, 0.22]], BIRD = { ramp: 'petal', fill: 1, ink: 1.03, density: 1.3, grain: 0, fog: MIST, fogAmount: 0.1 };

  /* ---------- The two on the bridge ----------
     They stand near the top of the arch, under the blossoms, with the open sky
     behind them: the one place where the garden leaves a clear silhouette, and
     where they are mirrored in the pond. The bank would have shown them larger,
     but in front of the koi and in the way of the lanterns they came to see.
     By day and while the sun goes down they look at the mountain; when the first
     lanterns come they turn round to the water, and in the morning back again. */
  function placeThem(S) {
    if (S.G.pov) {                      // only he can be seen: he stands beside her
      const { u } = S.G; S.couple = WOL.placeCouple(S, { only: 'he', x: S.W * 0.13, y: (S.H * 0.505 + 122 * u) / S.aspect, scale: 122 * u, pose: 'standing', facing: 'front', context: WOL.Looks.context('cherry-blossoms', S.hour()), lighting: { rimSide: 1, warmReach: 2.4, warmColor: '#ffae5e' } });
      S.lampAt = { x: S.W, y: S.G.wl / S.aspect }; S.lampPower = 0; S.watching = false; S.nextPose = 9; S.pair = { src: null, x: 0, y: 0, blit() {} }; lightThem(S, 0); return;
    }
    const G = S.G, K = G.knoll, x = K ? K.x : Math.min(G.bridge - 9.2 * G.u, S.layout.stage.x1 - 11 * G.u);          // a post of the railing between them, neither of them behind one
    S.toWater = !K && S.afloat.length > 2;
    S.couple = WOL.placeCouple(S, { x, y: K ? K.y / S.aspect + 1.2 : (deck(G, x) - 1.5 * G.u) / S.aspect, scale: K ? 26 : 24.5 * G.u, pose: K ? 'sitting' : 'holding-hands', facing: S.toWater ? 'front' : 'away', outfit: 'summer', lighting: { rimSide: -1, warmReach: 2.4, warmColor: '#ffae5e' } });
    S.lampAt = { x: G.lantern, y: (G.wl - 6 * G.u) / S.aspect }; S.lampPower = 0; S.nextPose = 14 + 14 * S.rand(); S.watching = false;
    S.pair = { src: null, x: 0, y: 0, blit(src, x, y) { this.src = src; this.x = x; this.y = y; } };          // receives their sprite from draw()
    lightThem(S, 0);
  }

  // The hour, and whatever burns near them: the stone lantern, and the paper ones that pass below
  function lightThem(S, dt) {
    const L = S.light, G = S.G, a = S.aspect, at = S.couple.at, reach = 30 * G.u;
    let sum = 0.22, x = G.lantern * sum, y = (G.wl - 6 * G.u) / a * sum, best = 0.3;
    for (const q of S.afloat) {
      const dx = q.x - at.x, dy = (q.y - at.y) * a + 8 * G.u, w = q.lit * q.flick * Math.exp(-(dx * dx + dy * dy) / (reach * reach));
      sum += w; x += q.x * w; y += (q.y - TALL * 0.4 * q.k / a) * w; if (w > best) best = w;
    }
    // Far lamps count as if they stood closer: what matters is where the light comes from
    x /= sum; y /= sum;
    const d = Math.hypot(x - at.x, (y - at.y) * a) || 1, pull = Math.min(1, 25 * G.u / d), k = dt ? damp(1.5, dt) : 1;
    x = at.x + (x - at.x) * pull; y = at.y + (y - at.y) * pull;
    S.lampAt.x += (x - S.lampAt.x) * k; S.lampAt.y += (y - S.lampAt.y) * k; S.lampPower += (best * L.v[LAMPS] * L.v[NIGHT] - S.lampPower) * k;
    S.couple.light({ body: L.body, shade: L.dark, rim: L.rim, show: L.who[0], rimPower: L.who[1], warm: 0.9 * S.lampPower, warmAt: S.lampAt });
  }

  const LOOKS = ['out', 'down', 'down', 'each'];
  function stepThem(S, dt) {
    const C = S.couple, B = S.birds, R = S.rand;
    lightThem(S, dt);
    if (S.show) { stepMeal(S, dt); C.update(dt); return; }
    if (S.G.pov) { C.update(dt); return; }              // js/game/fishing/ says what he does
    // The cranes are worth a look
    const near = B.on && B.k > 0.16 && B.k < 0.8;
    if (near !== S.watching) { S.watching = near; C.look(near ? 'up' : 'out'); S.nextPose = Math.max(S.nextPose, 5); }
    // Is there something to see on the water?
    const lamps = S.afloat.filter(q => q.x > S.G.x0).length, water = S.toWater ? lamps > 0 || S.cycle.p < 0.74 && S.cycle.p > 0.4 : lamps > 1;
    if (water !== S.toWater && !C.busy && !S.G.knoll) { S.toWater = water; C.face(water ? 'front' : 'away', 2.6); S.nextPose = Math.max(S.nextPose, 6); }
    if (!C.busy && !near) S.nextPose -= dt;
    if (S.nextPose <= 0) {
      const sit = !!S.G.knoll, dusk = S.light.v[NIGHT] > 0.3, k = R(), look = LOOKS[R() * LOOKS.length | 0];
      if (k < (dusk ? 0.1 : 0.04)) C.pose('kiss', { sit, then: [1.8 + R(), ['arm-around', { look: 'each', sit }]] });
      else C.pose(k < 0.32 ? 'leaning-together' : k < 0.58 ? 'arm-around' : k < 0.84 ? 'holding-hands' : sit ? 'sitting' : 'standing', { look, sit });
      S.nextPose = 13 + 26 * R();
    }
    C.update(dt);
  }

  function drawThem(fb, t, S) {
    const { G, pair, couple, far, light: { bridge: [r, g, b], v } } = S, a = S.aspect, u = G.u, at = couple.at;
    if (G.knoll) {                      // on the grass: a shadow, and bent blades around them
      for (let row = Math.floor(at.y - 1); row <= at.y + 1; row++) for (let c = Math.floor(at.x - 12); c <= at.x + 13; c++) {
        const dx = (c + 0.5 - at.x - 1) / 12, dy = ((row + 0.5 - at.y) * a - 0.3) / 2.6, e = 1 - dx * dx - dy * dy;
        if (e > 0 && fb.inside(c, row)) fb.back(row * fb.cols + c, 0.02, 0.05, 0.07, Math.min(1, e * 1.5) * 0.6);
      }
      couple.draw(fb);
      return;
    }
    couple.draw(pair);
    // Their shadow on the planks
    for (let c = Math.floor(at.x - 10 * u); c <= at.x + 13 * u; c++) for (let row = Math.floor(at.y - 1); row <= at.y + 1; row++) {
      const dx = (c + 0.5 - at.x - 1.5 * u) / (10.5 * u), dy = ((row + 0.5 - at.y) * a - 0.4 * u) / (2.2 * u), e = 1 - dx * dx - dy * dy, i = row * fb.cols + c;
      if (e > 0 && fb.inside(c, row) && far.bridge.cov[i] > 0.6) fb.back(i, 0.24 * r, 0.05 * g, 0.09 * b, Math.min(1, e * 1.6) * (0.55 - 0.25 * v[NIGHT]));
    }
    fb.blit(pair.src, pair.x, pair.y);
    // and the railing in front of them, only where they are
    const s = pair.src;
    for (let q = 0, y = 0; y < s.rows; y++) for (let x = 0; x < s.cols; x++, q++) {
      const c = x + pair.x, row = y + pair.y;
      if ((s.gl[q] || s.cov[q] > 0.02 || s.lov[q] > 0.02 || row >= at.y - 1.2) && fb.inside(c, row)) over(fb, far.rail, row * fb.cols + c, r, g, b);
    }
  }

  /* Now and then: the cat sits on the railing of the bridge, or the dog comes to
     the near edge of the pond and watches the koi with us. On a phone he sits
     next to them on the knoll, and the cat looks over the edge of the letter. */
  function pets(S) {
    const G = S.G, u = G.u, a = S.aspect, K = G.knoll, c = S.layout.card, at = S.couple.at;
    if (G.pov) { const x = S.W * 0.36, y = (G.rail + 5 * u * Math.pow(0.28, 2)) / a; return [{ kind: 'cat', id: 'beam', layer: 'pets', there: true, at: () => ({ x, y, scale: 88 * u }), acts: ['sitting', 'loaf', 'sitting', 'grooming'], faces: ['away', 'right', 'away'], stay: [40, 80], watch: () => { const l = S.angler && S.angler.line; return l && l.st !== 'fly' ? { x: l.x, y: l.y / a } : null; } }]; }
    const fish = () => { let best = null, d = 1e9; for (const k of S.koi) { const e = Math.hypot(k.x - S.pets.pet.at.x, k.y - S.pets.pet.at.y * a); if (e < d) { d = e; best = k; } } return best && { x: best.x, y: best.y / a }; };
    if (K) return [
      { kind: 'dog', id: 'knoll', layer: 'pets', beside: [-0.9], pup: { acts: ['sitting', 'lying', 'loaf', 'begging'] }, there: true, at: () => ({ x: K.x + K.w * 0.66, y: (K.y + 3.3) / a + 0.9, scale: 24 }), shade: 0.4, acts: ['sitting', 'sitting', 'lying', 'loaf'], faces: ['right', 'right', 'left', 'front'] },
      c && { kind: 'cat', id: 'letter', layer: 'pets', peek: 9, clip: () => (S.layout.card || c).y0, at: () => ({ x: S.cols * 0.8, y: c.y0 + 0.2, scale: 32 }), acts: ['sitting', 'sitting', 'standing'], faces: ['left', 'front', 'left'], stay: [30, 60], watch: fish }
    ];
    const rail = x => (deck(G, x) - 10.2 * u) / a;
    return [
      { kind: 'cat', id: 'railing', layer: 'pets', beside: [40 * u / (at.scale * 1.06)], ground: rail, there: true, at: () => { const x = at.x - 19 * u; return { x, y: rail(x), scale: at.scale * 1.06 }; }, acts: ['sitting', 'sitting', 'loaf', 'loaf', 'grooming'], faces: ['left', 'front', 'right'] },
      { kind: 'dog', id: 'shore', layer: 'pets', beside: [0.95, 1.85], pup: { acts: ['sitting', 'sitting', 'begging'], at: () => ({ x: G.x0 + 26 * u, y: S.rows + 0.2, scale: 38 * u }) }, pair: 0.35, from: { x: G.x0 + 34 * u, y: 'below' }, at: () => ({ x: G.x0 + 26 * u, y: S.rows + 1.5, scale: 38 * u }), first: 'sitting', acts: ['sitting', 'sitting', 'standing'], faces: ['away', 'right', 'right', 'left'], stay: [30, 60], watch: fish }
    ];
  }

  // Click the torii and a love note opens
  const onTorii = (S, x, y) => { const G = S.G, d = Math.abs(x - G.torii), h = G.wl + 1.5 * G.u - y * S.aspect; return h > 0 && h < 34 * G.u && d < (h > 27 * G.u ? 20 : 15) * G.u; };

  /* ---------- Scene ---------- */

  function setup(S) {
    const G = S.G = stage(S), a = S.aspect, u = G.u;
    dayLight(S);
    S.far = bakeFar(S);
    const near = bakeNear(S);
    S.still = near.still; S.moving = near.moving;
    S.world = new FrameBuffer(S.cols, S.rows, S.atlas);
    S.airLayer = new Sliced(S, 0, G.row, 5, S.world);
    S.waterLayer = new Sliced(S, G.row, S.rows, 3, S.world);
    S.nearLayer = new Sliced(S, 0, S.rows, 5);
    S.mist = new Field(S.cols, G.row + 2, 5, 1);
    S.flame = 0.8; S.lamp = new Float32Array(S.cols * S.rows);
    S.gust = 0;

    const n = S.cols * S.rows;
    S.hash = new Float32Array(n);
    for (let r = 0, i = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++, i++) {
      S.hash[i] = Noise.hash2(c, r);
      const d = Math.hypot(c + 0.5 - G.lantern, (r + 0.5) * a - G.wl + 6 * u) / u;
      S.lamp[i] = 0.62 * Math.exp(-d / 17) + 0.5 * Math.exp(-d * d / 40);
    }

    S.pu = clamp(u, 0.66, 1.15);
    S.mini = new SubBuffer(16, 9, S.atlas);
    S.shape = petalSheet(4, 0.4); S.small = petalSheet(2, 0.35);
    S.rings = Array.from({ length: 26 }, () => ({ on: false })); S.ringAt = 0;
    S.lure = { x: 0, y: 0, left: 0 };
    S.birds = cranes(S); S.birds.since = 0; S.birdSub = new SubBuffer(Math.ceil(40 * u) + 8, Math.ceil(40 * u / a) + 5, S.atlas); S.birdV = Array.from({ length: 4 }, () => new Float32Array(6));

    const long = 44;
    S.fish = new FrameBuffer(S.cols, S.rows, S.atlas); S.food = { on: false, x: 0, y: 0, eaten: 0, crumbs: Array.from({ length: 60 }, () => ({ on: 0 })) }; S.show = null;
    S.finTint = [1, 1, 1]; S.splashed = -9; S.nextRise = 9 + 20 * S.rand();
    const near_ = (G.near || 1.12) / 1.12; S.fishSub = new SubBuffer(Math.ceil(long * 1.25 * 1.55 * u * near_) + 6, Math.ceil(long * 1.25 * 1.3 * u * near_ / a) + 5, S.atlas);
    S.pond = { ring: (x, y, power) => ring(S, x, y, power), koi: (coat, len) => makeKoi(S, 20 + S.rand() * 9, coat, len), fore: FORE };                     // js/game/fishing/
    S.pond.size = y => lerp(G.away || 0.62, G.near || 1.12, (y - G.wl) / (G.end - G.wl)) * u;
    S.koi = [['kohaku', 44], ['ogon', 36], ['sanke', 41], ['hi', 33], ['showa', 38], ['kohaku', 31]].slice(0, G.tall ? 4 : 6).map((q, i) => makeKoi(S, i, q[0], q[1]));

    makeLanterns(S);
    placeThem(S); S.pets = WOL.cameos(S, pets);

    const area = clamp(S.cols * S.rows / 23000, 0.4, 1.3);
    S.petals = new Particles({
      max: 360, rate: 6.6 * area,
      depth: {
        far: { weight: 0.4, size: [0.8, 1.15], alpha: [0.75, 0.95] },
        mid: { weight: 0.38, size: [0.85, 1.15], alpha: [1, 1] },
        close: { weight: 0.22, size: [0.85, 1.15], alpha: [1, 1] }
      },
      spawn: spawnPetal, step: stepPetal, draw: drawPetal
    }, S).fill(Math.round(70 * area));
    // Some already lie on the water
    let k = 0;
    for (const p of S.petals.pool) if (p.on && k < 26 * area && p.depth) {
      const y = lerp(G.wl + 6 * u, S.H, S.rand()), x = S.rand() * G.bank(y);
      p.x = x; p.y = y / a; p.float = 3 + S.rand() * 14; p.age = 3; p.vy = 0; k++;
    }
  }

  function update(S) {
    const { dt } = S;
    stepLight(S, dt);
    S.lure.left -= dt;
    S.gust *= 1 - damp(0.9, dt);
    for (const q of S.rings) {
      if (!q.on) continue;
      q.age += dt;
      q.k = q.power * Math.exp(-q.age * (q.power > 0.8 ? 0.85 : 1.5)) * smooth(0, 0.18, q.age);
      if (q.age > 0.3 && q.k < 0.02) q.on = false;
    }
    if ((S.nextRise -= dt) <= 0) { S.nextRise = 16 + 34 * S.rand(); S.koi[S.rand() * S.koi.length | 0].rise = 2.6; }
    stepCrumbs(S, dt);
    for (const k of S.koi) stepKoi(k, S, dt);
    S.koi.sort((p, q) => q.depth - p.depth + (q.seed - p.seed) * 0.005);      // side by side at one depth, the same one stays on top
    stepLanterns(S, dt);
    S.petals.update(dt);
    const trips = S.birds.trips;
    S.birds.update(dt, S.wind.x * 6);
    if (S.birds.trips !== trips) S.birds.since = S.t;
    stepThem(S, dt); S.pets.update(dt);
  }

  function click(S, x, y) {
    const G = S.G, Y = y * S.aspect, R = S.rand;
    if (S.pets.click(x, y)) return;
    if (onTorii(S, x, y)) { S.note(G.torii, (G.wl - 18 * G.u) / S.aspect); return; }
    if (S.couple.hit(x, y)) { if (!S.show) startMeal(S); return; }
    if (Y > G.wl && x < G.bank(Y)) {
      ring(S, x, Y, 1.1); S.lure = { x, y: Y, left: 5 };
      return;
    }
    // A breath of wind through the tree
    const dir = x < G.root - 40 * G.u ? 1 : -1;
    S.wind.gust(-0.55 * (R() < 0.7 ? 1 : dir), 1.8); S.gust = 1;
    for (let i = 0; i < 80; i++) {
      const q = S.crown[(R() * S.crown.length) | 0], p = S.petals.spawn({ x: q[0] + (R() - 0.5) * q[2] * 1.8, y: (q[1] + (R() - 0.3) * q[2]) / S.aspect });
      if (!p) break;
      p.vx = -6 - R() * 12; p.vy = -2 + R() * 5; p.om = (R() - 0.5) * 10; p.age = 0;
    }
  }

  /* ---------- Painting the world ---------- */

  // One cell of a painted sheet, in the light (R, G, B) of the hour
  function over(fb, src, i, R, G, B) {
    const c = src.cov[i], l = src.lov[i];
    if (c <= 0.004 && l <= 0.004) return;
    fb.halves(i, src.br[i] * R, src.bg[i] * G, src.bb[i] * B, c, src.lr[i] * R, src.lg[i] * G, src.lb[i] * B, l);
    if (src.gl[i]) fb.ink(i, src.gl[i], src.ir[i] * R, src.ig[i] * G, src.ib[i] * B, src.ia[i], src.glow[i]);
  }

  // Sky, mountain, mist, shore, torii, bridge: rows r0..r1
  function paintAir(fb, t, S, r0, r1) {
    const { G, mist, hash, light, far } = S, a = S.aspect, u = G.u, L = light.sky, marks = fb.ramp('soft'), wisps = fb.ramp('cloud'), swell = S.music.level * 0.2;
    const { sun, disc, cloud: lit, under, peak, far: low_, shore, bridge, mist: M } = light, glow = light.v[GLOW], stars = light.v[STARS];
    if (r0 === 0) mist.update((c, r) => Noise.fbm3((c - t * 0.9) * 0.013 / u, r * a * 0.045 / u, t * 0.035, 3));
    for (let r = r0; r < r1; r++) {
      const v = (r + 0.25) * a / G.wl, k1 = SKY.index(v), k2 = SKY.index(v + 0.5 * a / G.wl), y = (r + 0.5) * a;
      const high = smooth(0.95, 0.5, v), low = smooth(G.wl - 34 * u, G.wl - 12 * u, y) * smooth(G.wl + 6 * u, G.wl - 3 * u, y);
      const up = smooth(G.wl - 20 * u, G.wl - 50 * u, y), fr = lerp(low_[0], peak[0], up), fg = lerp(low_[1], peak[1], up), fb_ = lerp(low_[2], peak[2], up), dy = y - light.y;      // the summit keeps the last light
      for (let c = 0, i = r * fb.cols; c < fb.cols; c++, i++) {
        const n = mist.at(c, r), h = hash[i], dx = c + 0.5 - light.x, d = Math.sqrt(dx * dx + dy * dy) / u, g = (Math.exp(-d / 26) * (0.42 + swell) + Math.exp(-d / 110) * 0.16) * glow;
        const r1 = L[k1] + (sun[0] - L[k1]) * g, g1 = L[k1 + 1] + (sun[1] - L[k1 + 1]) * g, b1 = L[k1 + 2] + (sun[2] - L[k1 + 2]) * g;
        fb.halves(i, r1, g1, b1, 1, L[k2] + (sun[0] - L[k2]) * g, L[k2 + 1] + (sun[1] - L[k2 + 1]) * g, L[k2 + 2] + (sun[2] - L[k2 + 2]) * g, 1);
        // Marks a shade darker than the paper, like a wash drawing
        const q = marks[(((0.2 + 0.22 * v + 0.16 * n) * (0.7 + 0.6 * h) * 63) | 0) * 4 + ((h * 4) | 0)];
        if (q) fb.ink(i, q, r1 * 0.84, g1 * 0.88, b1 * 0.92, 0.55, 0);
        if (stars > 0.02 && h > 0.985) {
          const s = (h - 0.985) / 0.015, e = stars * smooth(0.86, 0.4, v) * (0.35 + 0.65 * s) * (0.72 + 0.28 * Math.sin(t * (0.7 + 2.3 * s) + c * 7));
          fb.ink(i, STAR[s > 0.93 ? 3 : s > 0.72 ? 2 : s > 0.4 ? 1 : 0], 1, 0.93 + 0.07 * s, 0.9 + 0.1 * Math.sin(c), e, 0.9 * s);
        }
        const cloud = smooth(0.05, 0.55, n) * high;
        if (cloud > 0.04) {
          const l = 0.9 + 0.12 * clamp((n - mist.at(c, Math.max(0, r - 1.5))) * -3 + 0.5, 0, 1);
          fb.halves(i, l * lit[0], l * 0.955 * lit[1], l * 0.93 * lit[2], cloud * 0.62, l * under[0], l * 0.945 * under[1], l * 0.92 * under[2], cloud * 0.62);
          fb.ink(i, wisps[((cloud * (0.3 + 0.5 * h) * 63) | 0) * 4 + ((h * 4) | 0)], under[0], 0.98 * under[1], 0.97 * under[2], 0.25 + cloud * 0.5, 0);
        }
        if (d < 8.5) { const e = smooth(8.4, 7.2, d); fb.halves(i, disc[0], disc[1], disc[2], e, disc[0], disc[1] * 0.97, disc[2] * 0.93, e); fb.ink(i, marks[34 * 4 + ((h * 4) | 0)], disc[0], disc[1] * 1.026, disc[2] * 1.1, e * 0.7, 0.12 + swell + 0.2 * (glow - 1)); }
        over(fb, far.hills, i, fr, fg, fb_);
        // Mist drifts between the hills and the shore
        const m = low * smooth(-0.35, 0.5, n) * 0.85;
        if (m > 0.03) {
          fb.back(i, M[0], M[1], M[2], m);
          if (h < 0.5) fb.ink(i, marks[((m * (0.2 + h) * 63) | 0) * 4], M[0] * 1.03, M[1] * 1.09, M[2] * 1.11, m * 0.7, 0);
        }
        over(fb, far.shore, i, shore[0], shore[1], shore[2]);
        if (m > 0.2) fb.back(i, M[0], M[1], M[2], (m - 0.2) * 0.5);     // and thinly in front of the torii
        over(fb, far.bridge, i, bridge[0], bridge[1], bridge[2]);
      }
    }
  }

  // Everybody the pond can see up there
  const mirrored = S => (S.pair.src ? [S.pair] : []).concat(S.pets ? S.pets.here().filter(v => v.spot && v.spot.id === 'railing').map(v => v.pet.image()) : []);

  /* The pond. Each half cell looks up the painted world, mirrored at the
     waterline and shaken by the ripples, and mixes it with the deep water. */
  function paintWater(fb, t, S, r0, r1) {
    const { G, hash, nearLayer } = S, a = S.aspect, u = G.u, near = nearLayer.fb, ramp = fb.ramp('water'), cols = fb.cols, depth = S.H - G.wl, waves = S.rings, { pair, far: { rail } } = S, live = mirrored(S), top = Math.min(...live.map(p => p.y)), low = Math.max(...live.map(p => p.y + p.src.rows)), [br, bg, bb] = S.light.bridge, { deep: D, shallow: E, near: N, water: glint } = S.light;
    for (let r = r0; r < r1; r++) {
      const d = ((r + 0.5) * a - G.wl) / depth, fres = lerp(0.82, 0.4, Math.pow(d, 0.7)), freq = 0.5 / (0.35 + d), sway = (0.7 + 3.4 * d) * u;
      for (let c = 0, i = r * cols; c < cols; c++, i++) {
        const y = (r + 0.5) * a, w = Noise.noise3(c * 0.03 / u, (y - G.wl) * freq * 0.55 / u, t * 0.42), h = hash[i];
        let push = w * sway, lift = 0;
        for (const q of waves) if (q.on && q.power > 0.8) { const e = ripple(q, c, y); push += e * 5; lift += e; }
        let cr = 0, cg = 0, cb = 0, first = 0, r1_ = 0, g1_ = 0, b1_ = 0;
        for (let half = 0; half < 2; half++) {
          const Y = (r + 0.25 + half * 0.5) * a, src = (G.wl - (Y - G.wl) * 1.42 + w * 1.6 * d * u) / a;
          const sr = clamp(src | 0, 0, G.row - 1), upper = src - sr < 0.5, sc = clamp(Math.round(c + push), 0, cols - 1), j = sr * cols + sc;
          let R = upper ? fb.br[j] : fb.lr[j], Gc = upper ? fb.bg[j] : fb.lg[j], B = upper ? fb.bb[j] : fb.lb[j];
          // Whoever is on the bridge is drawn live, so they are looked up on their own: the two
          // with the railing before them, the animals on top of it
          if (sr >= top && sr < low) for (let n = 0; n < live.length; n++) {
            const p = live[n], two = p.src; if (sr < p.y || sr >= p.y + two.rows || sc < p.x || sc >= p.x + two.cols) continue;
            const q = (sr - p.y) * two.cols + sc - p.x, e = upper ? two.cov[q] : two.lov[q];
            if (e > 0.05) {
              R += ((upper ? two.br[q] : two.lr[q]) - R) * e; Gc += ((upper ? two.bg[q] : two.lg[q]) - Gc) * e; B += ((upper ? two.bb[q] : two.lb[q]) - B) * e;
              const z = p !== pair ? 0 : upper ? rail.cov[j] : rail.lov[j];
              if (z > 0.05) { R += ((upper ? rail.br[j] : rail.lr[j]) * br - R) * z; Gc += ((upper ? rail.bg[j] : rail.lg[j]) * bg - Gc) * z; B += ((upper ? rail.bb[j] : rail.lb[j]) * bb - B) * z; }
            }
          }
          const k = upper ? near.cov[j] : near.lov[j];
          if (k > 0.05) { R += ((upper ? near.br[j] : near.lr[j]) - R) * k; Gc += ((upper ? near.bg[j] : near.lg[j]) - Gc) * k; B += ((upper ? near.bb[j] : near.lb[j]) - B) * k; }
          const pink = k > 0.05 && near.gl[j] && near.ir[j] * N[1] > near.ig[j] * N[0] * 1.12 ? 0.8 * k : 0, f = fres * (0.92 + 0.16 * w) + pink * 0.32;
          if (pink) { R += (1.12 * N[0] - R) * pink; Gc += (0.62 * N[1] - Gc) * pink; B += (0.76 * N[2] - B) * pink; }
          cr = lerp(D[0] + E[0] * (1 - d), R * 0.8, f); cg = lerp(D[1] + E[1] * (1 - d), Gc * 0.94, f); cb = lerp(D[2] + E[2] * (1 - d), B * 0.95, f);
          if (!half) { r1_ = cr; g1_ = cg; b1_ = cb; first = 1; }
        }
        fb.halves(i, r1_, g1_, b1_, 1, cr, cg, cb, 1);
        // Ripples catch the sky on their near side
        const crest = smooth(0.42, 0.8, w + (h - 0.5) * 0.12) * (0.35 + 0.65 * d);
        const l = clamp(0.2 + 0.3 * w + 0.16 * h + crest * 0.2 + lift * 0.3, 0, 0.74);
        const q = ramp[((l * 63) | 0) * 4 + ((h * 4) | 0)], e = 1.14 + 0.5 * crest;
        if (q) fb.ink(i, q, r1_ * e + 0.05 * crest * glint[0], g1_ * e + 0.12 * crest * glint[1], b1_ * e + 0.12 * crest * glint[2], 0.72, 0);
      }
    }
  }

  function drawWorld(fb, t, S) {
    S.airLayer.next((r0, r1) => paintAir(S.world, t, S, r0, r1));
    S.waterLayer.next((r0, r1) => paintWater(S.world, t, S, r0, r1));
    fb.copyFrom(S.world);
  }
  // The bridge's feet stand in the water, and the koi pass behind them
  function drawLegs(fb, S) {
    const { G } = S, b = S.far.bridge, B = S.light.bridge, last = Math.min(fb.rows, Math.ceil((G.wl + 8 * G.u) / S.aspect));
    for (let r = G.row; r < last; r++) for (let c = Math.max(0, Math.floor(G.bridge - G.half - 4)); c < Math.min(fb.cols, G.bridge + G.half + 5); c++) over(fb, b, r * fb.cols + c, B[0], B[1], B[2]);
  }

  function drawPond(fb, t, S) {
    drawShoal(fb, S);
    drawLegs(fb, S);
    drawRings(fb, S);
    drawMeal(fb, S);
    // The sun glitters where the water faces it
    const G = S.G, a = S.aspect, L = S.light, shine = clamp(L.v[GLOW], 0, 1), [sr, sg, sb] = L.sun;
    for (let n = 0; n < 34 && shine > 0.03; n++) {
      const cycle = t * (0.5 + 0.4 * Noise.hash1(n)) + Noise.hash1(n + 70) * 9, id = Math.floor(cycle), f = cycle - id, e = Math.sin(f * Math.PI);
      const y = G.wl + Math.pow(Noise.hash2(n, id), 1.3) * (G.end - G.wl), x = L.x + (Noise.hash2(n + 90, id) - 0.5) * (34 + (y - G.wl) * 2.2) * G.u;
      const c = Math.round(x), r = Math.floor(y / a);
      if (fb.inside(c, r) && r >= G.row) fb.ink(r * fb.cols + c, SPARK[e > 0.75 ? 2 : e > 0.4 ? 1 : 0], sr, Math.min(1, sg * 1.09), Math.min(1, sb * 1.12), e * shine, e * 0.9);
    }
    drawAfloat(fb, t, S);
  }
  const SPARK = Array.from('·+✦').map(glyph), STAR = Array.from('·•+✦').map(glyph);

  /* The hour on the bank and the tree. When it gets dark the stone lantern
     takes over: S.lamp says how much of its light reaches every cell. */
  function shine(S, fb, r0, r1) {
    const { near: [R, G, B], v, plain } = S.light, warm = v[LAMPS] * S.flame;
    if (plain) return;
    for (let i = r0 * fb.cols; i < r1 * fb.cols; i++) {
      if (!fb.gl[i] && fb.cov[i] <= 0 && fb.lov[i] <= 0) continue;
      const w = S.lamp[i] * warm, r = R + w * 1.05, g = G + w * 0.62, b = B + w * 0.26;
      fb.ir[i] *= r; fb.ig[i] *= g; fb.ib[i] *= b;
      fb.br[i] *= r; fb.bg[i] *= g; fb.bb[i] *= b;
      fb.lr[i] *= r; fb.lg[i] *= g; fb.lb[i] *= b;
    }
  }

  function drawNear(fb, t, S) {
    const { G } = S, u = G.u, wx = S.wind.x, shake = S.gust;
    fb.blit(S.nearLayer.next((r0, r1) => {
      const sub = S.sub.clear();
      bend(sub, S.still, r0, r1);
      bend(sub, S.moving, r0, r1, (x, y, out) => {
        const low = y > G.wl + 2 * u, reach = low ? clamp((G.end - y) / (30 * u), 0.2, 0.7) : clamp((G.root - x) / (120 * u), 0, 1) * 0.85 + clamp((G.rootY - 40 * u - y) / (70 * u), 0, 1) * 0.35;
        const n = Noise.noise3(x * 0.022 / u, y * 0.03 / u, t * 0.42), m = Noise.noise3(x * 0.05 / u + 9, y * 0.05 / u, t * (0.8 + shake * 1.6));
        out[0] = (wx * 5.5 + n * 1.5 + m * (0.5 + 1.8 * shake)) * reach * u;
        out[1] = low ? 0 : (Noise.noise2(x * 0.013 / u, t * 0.36) * 2.4 + m * (0.35 + 1.4 * shake) + Math.abs(wx) * 1.5) * reach * u;
      });
      sub.resolve(S.nearLayer.fb, 0, 0, SOLID);
      shine(S, S.nearLayer.fb, r0, r1);
    }), 0, 0);
    // The stone lantern burns by day too, faintly, and wakes up at dusk
    const lamps = S.light.v[LAMPS], fl = S.flame = 0.8 + 0.2 * Noise.noise2(t * 2.3, 8) + S.music.level * 0.4, x = G.lantern, y = (G.wl + 17 * u - 0.605 * 38 * u) / S.aspect;
    const R = (9 + 9 * lamps) * u;
    for (let r = Math.max(0, Math.floor(y - R / 1.86)); r <= Math.min(fb.rows - 1, y + R / 1.86); r++) for (let c = Math.max(0, Math.floor(x - R)); c <= Math.min(fb.cols - 1, x + R); c++) {
      const d = Math.hypot(c + 0.5 - x, (r + 0.5 - y) * 1.86) / R;
      if (d < 1) fb.light(r * fb.cols + c, 1, 0.62, 0.25, (1 - d) * (1 - d) * 0.42 * fl);
    }
  }
  const SOLID = { ramp: 'foliage', fill: 0.92, ink: 1.16, grain: 0.1 };

  // Deeper glass behind the card, so white text stays easy to read on a bright day
  function drawVeil(fb, t, S) {
    const c = S.layout.card, there = WOL.letter();
    if (!c || there < 0.01) return;
    // Wide rounded feather: without the glass blur (2D fallback) a short one reads as an inner frame
    const round = 7, dim = 1 - 0.62 * S.light.v[NIGHT];
    for (let y = Math.max(0, c.y0); y < Math.min(fb.rows, c.y1); y++) for (let x = Math.max(0, c.x0), i = y * fb.cols + x; x < Math.min(fb.cols, c.x1); x++, i++) {
      const e = Math.min(x + 0.5 - c.x0, c.x1 - 0.5 - x), f = Math.min(y + 0.5 - c.y0, c.y1 - 0.5 - y) * S.aspect;
      const d = e < round && f < round ? round - Math.sqrt((round - e) * (round - e) + (round - f) * (round - f)) : Math.min(e, f);
      if (d > 0) fb.back(i, 0.36 * dim, 0.17 * dim, 0.31 * dim, 0.52 * there * smooth(0, round, d));
    }
  }

  const drawFalling = list => (fb, t, S) => { for (const p of S.petals.pool) if (p.on && p.float <= 0 && list.includes(p.depth)) drawPetal(fb, p, S); };

  const theme = {
    accent: '#ff9dbb',
    wind: { strength: [0.05, 0.32], hold: [3, 7], pause: [2.5, 7], lerp: 0.018, first: 3 },
    grade: { bloom: 0.55, vignette: 0.12, gain: 1.03, smooth: 0.6, grain: 0.012, glassTint: [0.075, 0.045, 0.075] },
    trail: {
      glyphs: '✿❀•·', colors: ['#ffffff', '#ffd9e6', '#ff9dbb', '#f47fa6', '#ffeaf1'].map(Color.hex), life: [0.8, 1.7], rate: 0.3, gravity: 2.4, drift: 12, spread: 2.2, glow: 0.35
    },
    setup, update, click, hot: (S, x, y) => onTorii(S, x, y) || !S.show && S.couple.hit(x, y),
    layers: [
      { name: 'world', draw: drawWorld },
      { name: 'pond', draw: drawPond },
      { name: 'cranes', draw: drawCranes, when: S => S.birds.on },
      { name: 'far petals', draw: drawFalling([0]) },
      { name: 'near', draw: drawNear },
      { name: 'petals', draw: drawFalling([1, 2]) },            // behind the two: nothing covers them
      { name: 'couple', draw: drawThem, when: S => !S.G.knoll },
      { name: 'crumbs', draw: drawThrown, when: S => S.food.on },
      { name: 'couple in front', draw: drawThem, when: S => S.G.knoll },
      { name: 'pets', draw(fb, t, S) { S.pets.draw(fb, 'pets'); } },
      { name: 'veil', draw: drawVeil }
    ]
  };
  WOL.defineTheme('cherry-blossoms', theme);

  /* Fishing (js/game/fishing/): the pond as she sees it from the bridge. Not one of the weathers she can
     pick, only the way it looks from there; the hour goes on where it was. */
  WOL.defineTheme('cherry-bridge', Object.assign({}, theme, {
    fine: true,
    setup(S) { S.pov = true; S.bed = 'cherry-blossoms'; setup(S); }, click() {}, hot: () => false,
    layers: [
      { name: 'world', draw: drawWorld },
      { name: 'pond', draw: drawPond },
      { name: 'shadows', draw(fb, t, S) { S.angler.under(fb, S); }, when: S => S.angler },
      { name: 'cranes', draw: drawCranes, when: S => S.birds.on },
      { name: 'far petals', draw: drawFalling([0]) },
      { name: 'near', draw: drawNear },
      { name: 'petals', draw: drawFalling([1, 2]) },
      { name: 'rail', draw(fb, t, S) { const b = S.far.rail, [r, g, k] = S.light.bridge; for (let i = Math.floor((S.G.rail - 26 * S.G.u) / S.aspect) * fb.cols; i < fb.n; i++) over(fb, b, i, r, g, k); } },
      { name: 'him', draw(fb, t, S) { S.couple.draw(fb); } },               // he leans on it and looks at her
      { name: 'pets', draw(fb, t, S) { S.pets.draw(fb, 'pets'); } }
    ]
  }));
})();
