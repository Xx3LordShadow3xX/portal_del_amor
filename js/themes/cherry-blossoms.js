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

  function stage(S) {
    const L = S.layout, c = L.card, a = S.aspect, tall = S.cols < S.rows * a;
    const x0 = c && L.wide ? c.x1 : c || tall ? 0 : S.W * 0.3, x1 = S.W, w = x1 - x0;
    const h = L.wide && !tall ? S.H : (c ? c.y0 * a : S.H * 0.5);     // height that is free of the card
    const u = Math.min(w / 183 * (tall ? 1.2 : 1), h / 156), row = Math.round(h * (tall ? 0.63 : 0.6) / a), wl = row * a;
    const X = f => x0 + f * w;
    const G = { x0, x1, w, h, u, tall, X, row, wl, end: tall ? h : S.H,
      peak: X(tall ? 0.3 : 0.23), torii: X(tall ? 0.16 : 0.13), bridge: X(0.5), half: 46 * u, lantern: X(0.83), root: X(0.945), rootY: wl + 25 * u,
      sunX: X(tall ? 0.12 : 0.075), sunY: 21 * u };
    // The right bank: where water ends, for a given height on the screen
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
    P.paint(ctx => paintBridge(ctx, G));
    const bridge = new FrameBuffer(S.cols, S.rows, S.atlas);
    P.sub.resolve(bridge, 0, 0, { ramp: 'standard', fill: 0.88, ink: 1.2, grain: 0.05 });
    return { hills, shore, bridge };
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
  function paintBridge(ctx, G) {
    const { u, half, bridge: bx, wl } = G, c = l => css(VERMILION.at(l));
    const curve = (off, w, col, dx, x0, x1) => {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
      for (let i = 0; i <= 60; i++) { const x = lerp(x0 === undefined ? bx - half : x0, x1 === undefined ? bx + half : x1, i / 60); ctx[i ? 'lineTo' : 'moveTo'](x + dx, deck(G, x) + off); }
      ctx.stroke();
    };
    ctx.lineCap = 'butt';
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
    // Near railing
    for (let i = 0; i <= 10; i++) {
      const x = bx - half + half * 2 * i / 10, y = deck(G, x), big = i % 5 === 0, w = (big ? 2.5 : 1.6) * u, h = (big ? 12.6 : 9.6) * u;
      ctx.fillStyle = c(0.46); ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = c(0.84); ctx.fillRect(x - w / 2, y - h, w * 0.4, h);
      if (big) { ctx.fillStyle = '#e9c46a'; ctx.beginPath(); ctx.ellipse(x, y - h - 1.1 * u, 1.7 * u, 1.6 * u, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#5a3a2a'; ctx.fillRect(x - w / 2, y - h, w, 1 * u); }
    }
    curve(-9.4 * u, 1.9 * u, c(0.5), 0); curve(-9.9 * u, 0.9 * u, c(0.92), 0);
    curve(-5.4 * u, 1.4 * u, c(0.42), 0); curve(-5.7 * u, 0.6 * u, c(0.74), 0);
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
      // Trunk and main limbs
      limb(ctx, [T(3, 3), T(0, -8), T(-7, -22), T(-6, -36), T(-14, -52)], 6.4 * u, 3.6 * u, R);
      limb(ctx, [T(-1, 2), T(-4, -4), T(-10, 2)], 3 * u, 1 * u, R); limb(ctx, [T(3, 1), T(8, -2), T(15, 3)], 3 * u, 1 * u, R);
    });

    moving.paint(ctx => {
      const puffs = [], add = (x, y, r, lift) => puffs.push([...T(x, y), r * u, lift || 0]);
      const far = G.tall ? 0.74 : 1;       // how far the branches reach in
      const limbs = [
        [[[-12, -48], [-30, -62], [-56, -70], [-84, -74], [-112, -70], [-136, -60]], 3.2, 0.7],
        [[[-13, -50], [-20, -70], [-38, -88], [-62, -98]], 2.6, 0.8],
        [[[-7, -34], [4, -52], [10, -76], [4, -98]], 2.8, 0.8],
        [[[-6, -36], [-20, -43], [-34, -46], [-47, -42]], 1.7, 0.5]
      ].map(q => [q[0].map(p => T(p[0] * far, p[1])), q[1] * u, q[2] * u]);
      // Behind the branches: soft, darker masses
      for (const [x, y, r] of [[-20, -84, 17], [-46, -92, 17], [2, -80, 18], [12, -62, 13], [-70, -96, 15], [-34, -70, 13], [-94, -88, 13], [6, -104, 16], [-26, -108, 16]]) add(x * far, y, r, -0.2);
      puffs.forEach(p => puff(ctx, R, p[0], p[1], p[2], 520, u, p[3], null, 0));
      const at = limbs.map(l => limb(ctx, l[0], l[1], l[2], R));
      // Twigs with blossoms, thicker towards the ends
      const twigs = [[0, 0.3, -9, -7], [0, 0.45, -8, 8], [0, 0.62, -10, -8], [0, 0.72, -8, 9], [0, 0.88, -9, 7], [1, 0.5, 8, -8], [1, 0.8, -10, 4], [2, 0.45, 9, -4], [2, 0.7, -11, -4], [3, 0.6, -7, 5]];
      const ends = twigs.map(([i, t, dx, dy]) => { const p = at[i](t), q = [p[0] + dx * u, p[1] + dy * u]; limb(ctx, [p, [(p[0] + q[0]) / 2 + u, (p[1] + q[1]) / 2 - u], q], 0.8 * u, 0.35 * u, R); return q; });
      // In front: the lit clouds, in flat tiers with gaps between them
      const front = [[-30, -68, 11], [-46, -76, 13], [-62, -74, 10], [-76, -80, 12], [-92, -77, 10], [-106, -76, 10], [-120, -68, 8.5], [-133, -60, 6.5], [-24, -90, 13], [-42, -96, 12], [-60, -101, 12], [-78, -99, 9],
        [2, -66, 11], [12, -80, 13], [-4, -94, 14], [10, -100, 13], [-18, -106, 13], [-36, -110, 12], [-34, -47, 7], [-46, -42, 6], [-20, -56, 7], [14, -50, 8], [-140, -52, 4.5]];
      front.forEach(([x, y, r], i) => { const p = T(x * far, y); puff(ctx, R, p[0], p[1], r * u, Math.round(r * r * 3.4), u, 0.05 + 0.04 * (i % 3), null, 0); });
      ends.forEach(q => puff(ctx, R, q[0], q[1], (3.4 + R() * 2) * u, 48, u, 0.1, null, 0));
      S.crown = front.map(([x, y, r]) => [...T(x * far, y), r * u]);          // where petals come loose
      // Grasses on the bank and in the near corner
      const blades = (x, y, n, h, spread) => { for (let i = 0; i < n; i++) {
        const a = (R() - 0.5) * 1.5, l = h * (0.6 + 0.5 * R()), bx = x + (R() - 0.5) * spread;
        ctx.strokeStyle = css(GREEN.at(clamp(0.38 + 0.45 * R() - a * 0.12, 0, 1))); ctx.lineWidth = 0.85 * u;
        ctx.beginPath(); ctx.moveTo(bx, y); ctx.quadraticCurveTo(bx + a * l * 0.3, y - l * 0.7, bx + a * l * 0.9, y - l); ctx.stroke();
      } };
      for (const [dy, n, h] of [[30, 16, 11], [49, 20, 15], [60, 16, 14]]) blades(G.bank(wl + dy * u) + 5 * u, wl + dy * u, n, h * u, 10 * u);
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
    hi: (s, v, q) => Noise.noise2(s * 5 + q, v + q) > 0.55 ? BLACK : ORANGE
  };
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
    return { x: G.x0 + G.w * (0.05 + 0.65 * R()), y, dir: R() * TAU, speed: 8, want: 8, phase: R() * TAU, bend: 0, len, depth: 0.3 + 0.4 * R(), scare: 0, seed, sheet, col, turn: 0, kiss: 0,
      fin: coat === 'ogon' ? GOLD : coat === 'showa' ? [0.5, 0.42, 0.42] : [1, 0.82, 0.74], tri: Array.from({ length: 5 }, () => new Float32Array(6)), px: new Float32Array(21), py: new Float32Array(21), pa: new Float32Array(21) };
  }

  const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

  function stepKoi(k, S, dt) {
    const G = S.G, u = G.u, P = S.pointer, py = P.y * S.aspect, t = S.t, scale = lerp(0.62, 1.12, (k.y - G.wl) / (G.end - G.wl)) * u;
    const hx = Math.cos(k.dir), hy = Math.sin(k.dir), overWater = P.active && py > G.wl + 3 * u && P.x < G.bank(py);
    let goal = null, cruise = 7.5 + 4 * Noise.noise2(k.seed, t * 0.13), agile = 0.7, depth = 0.42 + 0.3 * Noise.noise2(k.seed + 50, t * 0.09);
    // Quick movements near them are frightening
    if (overWater && P.speed > 60) {
      const dx = k.x - P.x, dy = (k.y - py) / FORE, d = Math.hypot(dx, dy);
      if (d < 46 * u && k.scare < 0.4) { k.scare = 1.3 + S.rand() * 0.6; k.flee = Math.atan2(dy, dx) + (S.rand() - 0.5) * 0.7; }
    }
    if (k.scare > 0) { k.scare -= dt; goal = k.flee; cruise = 52 * smooth(0, 1.1, k.scare) + 10; agile = 5; depth = 0.85; }
    else {
      // A cursor resting on the water, or a fresh ring, is worth a look
      const lure = S.lure.left > 0 ? S.lure : overWater && P.idle > 0.35 ? { x: P.x, y: py } : null;
      if (lure) {
        const a = k.seed * 2.4, tx = lure.x + Math.cos(a) * 11 * u, ty = lure.y + Math.sin(a) * 7 * u, dx = tx - k.x, dy = (ty - k.y) / FORE, d = Math.hypot(dx, dy);
        goal = d > 9 * u ? Math.atan2(dy, dx) : Math.atan2((lure.y - k.y) / FORE, lure.x - k.x);
        cruise = clamp(d / u * 0.75, 1.4, 19); agile = 1.8; depth = d < 16 * u ? 0.08 : 0.3;
        k.kiss -= dt;
        if (d < 12 * u && k.kiss < 0) { k.kiss = 2.5 + S.rand() * 4; ring(S, k.x + hx * 2, k.y + hy, 0.5); }
      }
      // Stay in the pond: look one body length ahead
      const ax = k.x + hx * k.len * scale * 1.1, ay = k.y + hy * k.len * scale * 1.1 * FORE;
      if (ax < G.x0 * 0.12 + 4 || ay < G.wl + 9 * u || ay > G.end - 5 * u || ax > G.bank(ay) - 7 * u) {
        goal = Math.atan2(((G.wl + G.end) / 2 + 6 * u - k.y) / FORE, G.x0 + G.w * 0.4 - k.x); agile = 1.5;
      }
      for (const o of S.koi) if (o !== k && goal === null) {      // and out of each other's way
        const dx = k.x - o.x, dy = (k.y - o.y) / FORE;
        if (dx * dx + dy * dy < 300 * u * u) { goal = Math.atan2(dy, dx); agile = 0.6; break; }
      }
    }
    const turn = goal === null ? Noise.noise2(k.seed + 20, t * 0.21) * 0.6 : clamp(wrap(goal - k.dir) * 1.7, -1, 1) * agile;
    k.turn += (turn - k.turn) * damp(3.5, dt);
    k.dir = wrap(k.dir + k.turn * dt);
    k.bend += (clamp(k.turn, -1.6, 1.6) * 0.62 - k.bend) * damp(4, dt);
    k.speed += (cruise - k.speed) * damp(k.scare > 0 ? 6 : 1.1, dt);
    // Glide and push: the tail drives in bouts, as fish do
    const bout = 0.75 + 0.35 * Math.sin(t * 0.8 + k.seed);
    k.phase += (2.6 + k.speed * 0.42) * dt * (k.scare > 0 ? 1.1 : bout);
    k.x += Math.cos(k.dir) * k.speed * scale * dt; k.y += Math.sin(k.dir) * k.speed * scale * FORE * dt;
    k.y = clamp(k.y, G.wl + 5 * u, G.end + 4 * u); k.x = Math.min(k.x, G.bank(k.y) - 2 * u);
    k.depth += (depth - k.depth) * damp(1.3, dt);
    k.scale = scale * k.len;
  }

  const put = (v, x, y, z, c, l) => { v[0] = x; v[1] = y; v[2] = z; v[3] = c[0] * l; v[4] = c[1] * l; v[5] = c[2] * l; return v; };

  function drawKoi(fb, k, S) {
    const sub = S.fishSub, L = k.scale, a = S.aspect, sheet = k.sheet, { px, py, pa, tri } = k;
    const ox = Math.floor(k.x - Math.cos(k.dir) * L * 0.5) - (sub.cols >> 1), oy = Math.floor((k.y - Math.sin(k.dir) * L * 0.5 * FORE) / a) - (sub.rows >> 1);
    // Spine, from the nose back. The wave grows towards the tail.
    const vigour = clamp(0.35 + k.speed * 0.035, 0.35, 1.25);
    let x = k.x - ox, y = k.y - oy * a;
    for (let j = 0; j <= 20; j++) {
      const s = j / 20, th = k.dir - k.bend * s * 1.7 + (0.07 + 0.66 * s * s) * vigour * Math.sin(k.phase - s * 4.6);
      px[j] = x; py[j] = y; pa[j] = th;
      x -= Math.cos(th) * L / 20; y -= Math.sin(th) * L / 20 * FORE;
    }
    const v = sheet.v, half = L * 0.142;
    for (let j = 0, n = 0; j <= 20; j++) {
      const w = girth(j / 20) * half, nx = -Math.sin(pa[j]) * w, ny = Math.cos(pa[j]) * w * (FORE + 0.12);
      for (let e = 0; e <= 6; e++, n++) {
        const c = e / 3 - 1, o = v[n];
        o[0] = px[j] + nx * c; o[1] = py[j] + ny * c; o[2] = 1 - c * c;
        o[3] = k.col[n * 3]; o[4] = k.col[n * 3 + 1]; o[5] = k.col[n * 3 + 2];
      }
    }
    sub.clear();
    // Tail fin: two lobes that trail the last joint
    const ta = pa[20] + 0.35 * Math.sin(k.phase - 5.6) * vigour, tx = px[20], ty = py[20];
    put(tri[0], tx + Math.cos(ta) * L * 0.05, ty + Math.sin(ta) * L * 0.05 * FORE, -1, k.fin, 0.95);
    put(tri[1], tx - Math.cos(ta) * L * 0.1, ty - Math.sin(ta) * L * 0.1 * FORE, -1, k.fin, 0.55);
    for (const s of [-1, 1]) {
      put(tri[2], tx - Math.cos(ta + s * 0.5) * L * 0.31, ty - Math.sin(ta + s * 0.5) * L * 0.31 * FORE, -1, k.fin, 0.62);
      sub.tri(tri[0], tri[2], tri[1], 0.8, 0);
      // Side fins beat like oars, slower when gliding
      const r = 4, root = pa[r] + s * Math.PI / 2, beat = pa[r] + s * (2.15 + 0.32 * Math.sin(k.phase * 0.7 + s)), w = girth(0.2) * half * 0.85;
      const fx = px[r] + Math.cos(root) * w, fy = py[r] + Math.sin(root) * w * FORE;
      put(tri[3], fx + Math.cos(beat) * L * 0.21, fy + Math.sin(beat) * L * 0.21 * FORE, -1, k.fin, 0.8);
      put(tri[4], fx + Math.cos(beat + s * 0.6) * L * 0.16, fy + Math.sin(beat + s * 0.6) * L * 0.16 * FORE, -1, k.fin, 0.55);
      put(tri[2], fx, fy, -1, k.fin, 1);
      sub.tri(tri[2], tri[3], tri[4], 0.75, 0);
    }
    sheet.fill(sub);
    for (const s of [-1, 1]) {       // eyes
      const w = girth(0.1) * half * 0.8;
      sub.plot(px[2] - Math.sin(pa[2]) * w * s, py[2] + Math.cos(pa[2]) * w * s * FORE, 3, 0.04, 0.04, 0.06, 1);
    }
    const o = WET; o.fogAmount = 0.02 + 0.42 * k.depth; o.alpha = 1 - 0.25 * k.depth;
    sub.resolve(fb, ox, oy, o);
  }
  const WET = { ramp: 'petal', fill: 0.98, ink: 1.1, grain: 0.05, alpha: 1, fog: [0.1, 0.37, 0.38], fogAmount: 0, glow: 0.05 };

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
    const a = S.aspect, G = S.G;
    for (const q of S.rings) {
      if (!q.on) continue;
      const r = q.age * q.reach + 3, c0 = Math.max(0, Math.floor(q.x - r)), c1 = Math.min(fb.cols - 1, Math.ceil(q.x + r));
      const r0 = Math.max(G.row, Math.floor((q.y - r * 0.42) / a)), r1 = Math.min(fb.rows - 1, Math.ceil((q.y + r * 0.42) / a));
      for (let y = r0; y <= r1; y++) for (let c = c0; c <= c1; c++) {
        const h = ripple(q, c + 0.5, (y + 0.3) * a), h2 = ripple(q, c + 0.5, (y + 0.8) * a), m = (h + h2) / 2, i = y * fb.cols + c;
        if (h > 0.03 || h2 > 0.03) fb.halves(i, 0.86, 0.97, 0.94, clamp(h * 0.7, 0, 0.75), 0.86, 0.97, 0.94, clamp(h2 * 0.7, 0, 0.75));
        else if (m < -0.04) fb.back(i, 0.03, 0.2, 0.23, clamp(-m * 0.55, 0, 0.6));
        if (m > 0.2) {
          const dx = c + 0.5 - q.x, dy = (y + 0.5) * a - q.y;
          fb.ink(i, FrameBuffer.direction(-dy / 0.42, dx * 0.42), 0.97, 1, 0.98, clamp(m * 1.4, 0, 0.9), 0.15);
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
    const card = S.layout.card, y = p.y * a;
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
    const { nor, v, nu, nv } = sheet, lut = SAKURA.lut;
    for (let j = 0, i = 0; j <= nv; j++) for (let e = 0; e <= nu; e++, i++) {
      let nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
      const inside = nz > 0;
      if (!inside) { nx = -nx; ny = -ny; nz = -nz; }
      const dif = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
      const l = (inside ? 0.3 : 0.2) + p.tint + 0.24 * j / nv + (inside ? 0.44 : 0.34) * dif;      // deeper pink at the base
      const q = SAKURA.index(l), w = v[i];
      w[3] = lut[q]; w[4] = lut[q + 1]; w[5] = lut[q + 2];
    }
    sheet.fill(sub);
    AIRY.alpha = p.alpha * p.fade * clamp(p.age * 2.5, 0, 1);
    sub.resolve(fb, ox, oy, AIRY);
  }
  const AIRY = { ramp: 'petal', fill: 1, ink: 1.03, density: 1.4, grain: 0, alpha: 1 };

  /* ---------- Two cranes ---------- */

  /* Every now and then a pair crosses the morning sky, one a little behind the
     other. Each flight picks its own height, direction and pace. */
  function stepCranes(S, dt) {
    const F = S.flight, G = S.G, R = S.rand;
    if (!F.on) {
      F.wait -= dt;
      if (F.wait > 0) return;
      F.on = true; F.dir = R() < 0.7 ? 1 : -1; F.speed = (12 + R() * 5) * G.u; F.seed = R() * 90; F.age = 0;
      F.x = F.dir > 0 ? G.x0 - 30 * G.u : S.W + 14 * G.u; F.y = (12 + R() * 7) * G.u;
    }
    F.age += dt;
    F.x += (F.dir * F.speed + S.wind.x * 6) * dt;
    if (F.x > S.W + 40 * G.u || F.x < G.x0 - 46 * G.u) { F.on = false; F.wait = 24 + R() * 30; }
  }
  function drawCranes(fb, t, S) {
    const F = S.flight, G = S.G, a = S.aspect, sub = S.birdSub, v = S.birdV;
    if (!F.on) return;
    for (let n = 0; n < 2; n++) {
      const s = F.dir, u = G.u * (n ? 1.35 : 1.6), lag = n * 2.1;
      const X = F.x - s * n * 25 * G.u, Y = F.y + n * 6 * G.u + Noise.noise2(F.seed + n * 9, F.age * 0.16) * 5 * G.u - Math.sin(F.age * 0.21 + F.seed) * 3 * G.u;
      const ox = Math.floor(X) - (sub.cols >> 1), oy = Math.floor(Y / a) - (sub.rows >> 1), x = X - ox, y = Y - oy * a;
      // A few beats, then a glide
      const beat = smooth(-0.35, 0.25, Math.sin(F.age * 0.55 + lag)), ph = F.age * 5.4 + lag;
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
      sub.resolve(fb, ox, oy, BIRD);
    }
  }
  const FEATHER = [[1, 0.99, 0.97], [0.74, 0.8, 0.88], [0.13, 0.15, 0.22]], BIRD = { ramp: 'petal', fill: 1, ink: 1.03, density: 1.3, grain: 0, fog: MIST, fogAmount: 0.1 };

  /* ---------- Scene ---------- */

  function setup(S) {
    const G = S.G = stage(S), a = S.aspect, u = G.u;
    S.far = bakeFar(S);
    const near = bakeNear(S);
    S.still = near.still; S.moving = near.moving;
    S.world = new FrameBuffer(S.cols, S.rows, S.atlas);
    S.airLayer = new Sliced(S, 0, G.row, 5, S.world);
    S.waterLayer = new Sliced(S, G.row, S.rows, 3, S.world);
    S.nearLayer = new Sliced(S, 0, S.rows, 5);
    S.mist = new Field(S.cols, G.row + 2, 5, 1);
    S.gust = 0;

    const n = S.cols * S.rows;
    S.hash = new Float32Array(n); S.sun = new Float32Array(n);
    for (let r = 0, i = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++, i++) {
      S.hash[i] = Noise.hash2(c, r); S.sun[i] = Math.hypot(c + 0.5 - G.sunX, (r + 0.5) * a - G.sunY) / u;
    }

    S.pu = clamp(u, 0.66, 1.15);
    S.mini = new SubBuffer(16, 9, S.atlas);
    S.shape = petalSheet(4, 0.4); S.small = petalSheet(2, 0.35);
    S.rings = Array.from({ length: 26 }, () => ({ on: false })); S.ringAt = 0;
    S.lure = { x: 0, y: 0, left: 0 };
    S.flight = { on: false, wait: 7 }; S.birdSub = new SubBuffer(Math.ceil(40 * u) + 8, Math.ceil(40 * u / a) + 5, S.atlas); S.birdV = Array.from({ length: 4 }, () => new Float32Array(6));

    const long = 44;
    S.fishSub = new SubBuffer(Math.ceil(long * 1.25 * 1.55 * u) + 6, Math.ceil(long * 1.25 * 1.3 * u / a) + 5, S.atlas);
    S.koi = [['kohaku', 44], ['ogon', 36], ['sanke', 41], ['hi', 33], ['showa', 38], ['kohaku', 31]].slice(0, G.tall ? 4 : 6).map((q, i) => makeKoi(S, i, q[0], q[1]));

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
    S.lure.left -= dt;
    S.gust *= 1 - damp(0.9, dt);
    for (const q of S.rings) {
      if (!q.on) continue;
      q.age += dt;
      q.k = q.power * Math.exp(-q.age * (q.power > 0.8 ? 0.85 : 1.5)) * smooth(0, 0.18, q.age);
      if (q.age > 0.3 && q.k < 0.02) q.on = false;
    }
    for (const k of S.koi) stepKoi(k, S, dt);
    S.koi.sort((p, q) => q.depth - p.depth);
    S.petals.update(dt);
    stepCranes(S, dt);
  }

  function click(S, x, y) {
    const G = S.G, Y = y * S.aspect, R = S.rand;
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

  function over(fb, src, i) {
    const c = src.cov[i], l = src.lov[i];
    if (c <= 0.004 && l <= 0.004) return;
    fb.halves(i, src.br[i], src.bg[i], src.bb[i], c, src.lr[i], src.lg[i], src.lb[i], l);
    if (src.gl[i]) fb.ink(i, src.gl[i], src.ir[i], src.ig[i], src.ib[i], src.ia[i], src.glow[i]);
  }

  // Sky, mountain, mist, shore, torii, bridge: rows r0..r1
  function paintAir(fb, t, S, r0, r1) {
    const { G, mist, hash, sun, far } = S, a = S.aspect, u = G.u, L = SKY.lut, marks = fb.ramp('soft'), wisps = fb.ramp('cloud'), swell = S.music.level * 0.2;
    if (r0 === 0) mist.update((c, r) => Noise.fbm3((c - t * 0.9) * 0.013 / u, r * a * 0.045 / u, t * 0.035, 3));
    for (let r = r0; r < r1; r++) {
      const v = (r + 0.25) * a / G.wl, k1 = SKY.index(v), k2 = SKY.index(v + 0.5 * a / G.wl), y = (r + 0.5) * a;
      const high = smooth(0.95, 0.5, v), low = smooth(G.wl - 34 * u, G.wl - 12 * u, y) * smooth(G.wl + 6 * u, G.wl - 3 * u, y);
      for (let c = 0, i = r * fb.cols; c < fb.cols; c++, i++) {
        const n = mist.at(c, r), h = hash[i], d = sun[i], g = Math.exp(-d / 26) * (0.42 + swell) + Math.exp(-d / 110) * 0.16;
        const r1 = L[k1] + (1 - L[k1]) * g, g1 = L[k1 + 1] + (0.9 - L[k1 + 1]) * g, b1 = L[k1 + 2] + (0.8 - L[k1 + 2]) * g;
        fb.halves(i, r1, g1, b1, 1, L[k2] + (1 - L[k2]) * g, L[k2 + 1] + (0.9 - L[k2 + 1]) * g, L[k2 + 2] + (0.8 - L[k2 + 2]) * g, 1);
        // Marks a shade darker than the paper, like a wash drawing
        const q = marks[(((0.2 + 0.22 * v + 0.16 * n) * (0.7 + 0.6 * h) * 63) | 0) * 4 + ((h * 4) | 0)];
        if (q) fb.ink(i, q, r1 * 0.84, g1 * 0.88, b1 * 0.92, 0.55, 0);
        const cloud = smooth(0.05, 0.55, n) * high;
        if (cloud > 0.04) {
          const l = 0.9 + 0.12 * clamp((n - mist.at(c, Math.max(0, r - 1.5))) * -3 + 0.5, 0, 1);
          fb.halves(i, l, l * 0.955, l * 0.93, cloud * 0.62, l, l * 0.945, l * 0.92, cloud * 0.62);
          fb.ink(i, wisps[((cloud * (0.3 + 0.5 * h) * 63) | 0) * 4 + ((h * 4) | 0)], 1, 0.98, 0.97, 0.25 + cloud * 0.5, 0);
        }
        if (d < 8.5) { const e = smooth(8.4, 7.2, d); fb.halves(i, 1, 0.96, 0.82, e, 1, 0.93, 0.76, e); fb.ink(i, marks[34 * 4 + ((h * 4) | 0)], 1, 0.985, 0.9, e * 0.7, 0.12 + swell); }
        over(fb, far.hills, i);
        // Mist drifts between the hills and the shore
        const m = low * smooth(-0.35, 0.5, n) * 0.85;
        if (m > 0.03) {
          fb.back(i, MIST[0], MIST[1], MIST[2], m);
          if (h < 0.5) fb.ink(i, marks[((m * (0.2 + h) * 63) | 0) * 4], 1, 0.97, 0.96, m * 0.7, 0);
        }
        over(fb, far.shore, i);
        if (m > 0.2) fb.back(i, MIST[0], MIST[1], MIST[2], (m - 0.2) * 0.5);     // and thinly in front of the torii
        over(fb, far.bridge, i);
      }
    }
  }

  /* The pond. Each half cell looks up the painted world, mirrored at the
     waterline and shaken by the ripples, and mixes it with the deep water. */
  function paintWater(fb, t, S, r0, r1) {
    const { G, hash, nearLayer } = S, a = S.aspect, u = G.u, near = nearLayer.fb, ramp = fb.ramp('water'), cols = fb.cols, depth = S.H - G.wl, waves = S.rings;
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
          const k = upper ? near.cov[j] : near.lov[j];
          if (k > 0.05) { R += ((upper ? near.br[j] : near.lr[j]) - R) * k; Gc += ((upper ? near.bg[j] : near.lg[j]) - Gc) * k; B += ((upper ? near.bb[j] : near.lb[j]) - B) * k; }
          const pink = k > 0.05 && near.gl[j] && near.ir[j] > near.ig[j] * 1.12 ? 0.8 * k : 0, f = fres * (0.92 + 0.16 * w) + pink * 0.32;
          if (pink) { R += (1.12 - R) * pink; Gc += (0.62 - Gc) * pink; B += (0.76 - B) * pink; }
          cr = lerp(DEEP[0] + 0.03 * (1 - d), R * 0.8, f); cg = lerp(DEEP[1] + 0.12 * (1 - d), Gc * 0.94, f); cb = lerp(DEEP[2] + 0.12 * (1 - d), B * 0.95, f);
          if (!half) { r1_ = cr; g1_ = cg; b1_ = cb; first = 1; }
        }
        fb.halves(i, r1_, g1_, b1_, 1, cr, cg, cb, 1);
        // Ripples catch the sky on their near side
        const crest = smooth(0.42, 0.8, w + (h - 0.5) * 0.12) * (0.35 + 0.65 * d);
        const l = clamp(0.2 + 0.3 * w + 0.16 * h + crest * 0.2 + lift * 0.3, 0, 0.74);
        const q = ramp[((l * 63) | 0) * 4 + ((h * 4) | 0)], e = 1.14 + 0.5 * crest;
        if (q) fb.ink(i, q, r1_ * e + 0.05 * crest, g1_ * e + 0.12 * crest, b1_ * e + 0.12 * crest, 0.72, 0);
      }
    }
  }

  function drawWorld(fb, t, S) {
    S.airLayer.next((r0, r1) => paintAir(S.world, t, S, r0, r1));
    S.waterLayer.next((r0, r1) => paintWater(S.world, t, S, r0, r1));
    fb.copyFrom(S.world);
    // The bridge's feet stand in the water
    const { G } = S, b = S.far.bridge, last = Math.min(fb.rows, Math.ceil((G.wl + 8 * G.u) / S.aspect));
    for (let r = G.row; r < last; r++) for (let c = Math.max(0, Math.floor(G.bridge - G.half - 4)); c < Math.min(fb.cols, G.bridge + G.half + 5); c++) over(fb, b, r * fb.cols + c);
  }

  function drawPond(fb, t, S) {
    for (const k of S.koi) drawKoi(fb, k, S);
    drawRings(fb, S);
    // The sun glitters where the water faces it
    const G = S.G, a = S.aspect;
    for (let n = 0; n < 34; n++) {
      const cycle = t * (0.5 + 0.4 * Noise.hash1(n)) + Noise.hash1(n + 70) * 9, id = Math.floor(cycle), f = cycle - id, e = Math.sin(f * Math.PI);
      const y = G.wl + Math.pow(Noise.hash2(n, id), 1.3) * (G.end - G.wl), x = G.sunX + (Noise.hash2(n + 90, id) - 0.5) * (34 + (y - G.wl) * 2.2) * G.u;
      const c = Math.round(x), r = Math.floor(y / a);
      if (fb.inside(c, r) && r >= G.row) fb.ink(r * fb.cols + c, SPARK[e > 0.75 ? 2 : e > 0.4 ? 1 : 0], 1, 0.98, 0.9, e, e * 0.9);
    }
    for (const p of S.petals.pool) if (p.on && p.float > 0) drawPetal(fb, p, S);
  }
  const SPARK = Array.from('·+✦').map(glyph);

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
    }), 0, 0);
    // The lantern still burns from the night
    const fl = 0.8 + 0.2 * Noise.noise2(t * 2.3, 8) + S.music.level * 0.4, x = G.lantern, y = (G.wl + 17 * u - 0.605 * 38 * u) / S.aspect;
    const R = 9 * u;
    for (let r = Math.max(0, Math.floor(y - R / 1.86)); r <= Math.min(fb.rows - 1, y + R / 1.86); r++) for (let c = Math.max(0, Math.floor(x - R)); c <= Math.min(fb.cols - 1, x + R); c++) {
      const d = Math.hypot(c + 0.5 - x, (r + 0.5 - y) * 1.86) / R;
      if (d < 1) fb.light(r * fb.cols + c, 1, 0.62, 0.25, (1 - d) * (1 - d) * 0.42 * fl);
    }
  }
  const SOLID = { ramp: 'foliage', fill: 0.92, ink: 1.16, grain: 0.1 };

  // Deeper glass behind the card, so white text stays easy to read on a bright day
  function drawVeil(fb, t, S) {
    const c = S.layout.card;
    if (!c) return;
    // Wide rounded feather: without the glass blur (2D fallback) a short one reads as an inner frame
    const round = 7;
    for (let y = Math.max(0, c.y0); y < Math.min(fb.rows, c.y1); y++) for (let x = Math.max(0, c.x0), i = y * fb.cols + x; x < Math.min(fb.cols, c.x1); x++, i++) {
      const e = Math.min(x + 0.5 - c.x0, c.x1 - 0.5 - x), f = Math.min(y + 0.5 - c.y0, c.y1 - 0.5 - y) * S.aspect;
      const d = e < round && f < round ? round - Math.sqrt((round - e) * (round - e) + (round - f) * (round - f)) : Math.min(e, f);
      if (d > 0) fb.back(i, 0.36, 0.17, 0.31, 0.52 * smooth(0, round, d));
    }
  }

  const drawFalling = list => (fb, t, S) => { for (const p of S.petals.pool) if (p.on && p.float <= 0 && list.includes(p.depth)) drawPetal(fb, p, S); };

  WOL.defineTheme('cherry-blossoms', {
    accent: '#ff9dbb',
    wind: { strength: [0.05, 0.32], hold: [3, 7], pause: [2.5, 7], lerp: 0.018, first: 3 },
    grade: { bloom: 0.55, vignette: 0.12, gain: 1.03, smooth: 0.6, grain: 0.012, glassTint: [0.075, 0.045, 0.075] },
    trail: {
      glyphs: '✿❀•·', colors: ['#ffffff', '#ffd9e6', '#ff9dbb', '#f47fa6', '#ffeaf1'].map(Color.hex), life: [0.8, 1.7], rate: 0.3, gravity: 2.4, drift: 12, spread: 2.2, glow: 0.35
    },
    setup, update, click,
    layers: [
      { name: 'world', draw: drawWorld },
      { name: 'pond', draw: drawPond },
      { name: 'cranes', draw: drawCranes, when: S => S.flight.on },
      { name: 'far petals', draw: drawFalling([0]) },
      { name: 'near', draw: drawNear },
      { name: 'petals', draw: drawFalling([1, 2]) },
      { name: 'veil', draw: drawVeil }
    ]
  });
})();
