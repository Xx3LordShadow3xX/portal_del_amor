/* ========================================
   THEME / LOVE SNOW

   A moonlit night in an alpine canyon. The land is painted once, sample by
   sample, from height fields that are really lit by the moon: snow lies where
   the rock is flat because the slope says so, not because it was placed there.
   Everything that moves (water, smoke, trees, snow, Santa) is laid over it.

   Units: square units (1 = one cell width). Rows appear only when drawing.
   Depth, back to front:
     sky, aurora, moon, stars -> meteor, Santa -> land (peaks, cliffs, valley)
     -> waterfall, smoke, window -> pines -> lake, skate tracks -> far snow
     -> storm haze -> near bank, big tree -> the two, their bench and a young
     bare tree -> piles -> near snow -> frost on the card
   ======================================== */

(function () {
  const { Noise, Color, Particles, Accumulation, SubBuffer, FrameBuffer, Field, smooth, clamp, lerp, damp, glyph, FRONT } = WOL;
  const { noise2, noise3, fbm2, ridged2, hash1, hash2 } = Noise;

  /* ---------- Palette: one cool family, one warm accent ---------- */

  const SKY = Color.ramp([[0, '#060b22'], [0.28, '#0d1a44'], [0.55, '#1c346f'], [0.8, '#3c5b9f'], [1, '#7690c9']]);
  const HAZE = [0.37, 0.48, 0.77];
  const MOON = [0.93, 0.96, 1];
  const SNOW_LIT = [0.68, 0.795, 0.975], SNOW_MID = [0.46, 0.57, 0.89], SNOW_DARK = [0.215, 0.27, 0.57];
  const ROCK_LIT = [0.56, 0.56, 0.78], ROCK_WARM = [0.60, 0.50, 0.66], ROCK_DARK = [0.115, 0.095, 0.245];
  const AURORA = Color.ramp([[0, '#8dffc9'], [0.10, '#3df0aa'], [0.28, '#1fc4b4'], [0.48, '#4a7ff0'], [0.72, '#a45cf0'], [1, '#c04ad0']]);

  /* ---------- Small helpers ---------- */

  const sstep = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

  // A smooth curve through [[u, v], ...]
  function curve(pts) {
    return u => {
      if (u <= pts[0][0]) return pts[0][1];
      for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) {
        const a = pts[i - 1], b = pts[i];
        return a[1] + (b[1] - a[1]) * sstep((u - a[0]) / (b[0] - a[0]));
      }
      return pts[pts.length - 1][1];
    };
  }

  // Blend one sample into a SubBuffer (straight alpha)
  function put(B, i, r, g, b, a) {
    if (a <= 0.004) return;
    const k = B.a[i];
    if (a >= 0.996 || k <= 0) { B.r[i] = r; B.g[i] = g; B.b[i] = b; B.a[i] = a > 1 ? 1 : a; return; }
    const t = a / (a + k * (1 - a));
    B.r[i] += (r - B.r[i]) * t; B.g[i] += (g - B.g[i]) * t; B.b[i] += (b - B.b[i]) * t;
    B.a[i] = k + (1 - k) * a;
  }

  // Tell a sample buffer that all of it was painted (resolve only visits the painted box)
  function whole(B) { B.x0 = 0; B.y0 = 0; B.x1 = B.w - 1; B.y1 = B.h - 1; return B; }

  // Lay sample picture src over dst, its corner at (x, y) units
  function stamp(dst, src, x, y) {
    const ox = Math.round(x * 2), oy = Math.round(y / dst.aspect * 3);
    for (let sy = 0; sy < src.h; sy++) {
      const Y = sy + oy; if (Y < 0 || Y >= dst.h) continue;
      for (let sx = 0; sx < src.w; sx++) {
        const X = sx + ox; if (X < 0 || X >= dst.w) continue;
        const j = sy * src.w + sx;
        if (src.a[j] > 0) put(dst, Y * dst.w + X, src.r[j], src.g[j], src.b[j], src.a[j]);
      }
    }
  }

  // Snow colour for a light amount 0..1: violet shadow, blue, moonlit white
  function snowTone(l, out) {
    const a = l < 0.5 ? SNOW_DARK : SNOW_MID, b = l < 0.5 ? SNOW_MID : SNOW_LIT, t = clamp(l < 0.5 ? l * 2 : l * 2 - 1, 0, 1);
    out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t;
    return out;
  }

  /* Characters of the same weight are interchangeable, so each cell always
     uses its own member of a family. A snowfield reads as brushwork, not as
     "QQQQ", and a tree that barely moves does not shimmer. */
  const KIN = ['@&8%B#$MWN', 'Q0OGDCU', 'XKAYVZ', 'oaecszxu', '+=*'].map(k => Array.from(k).map(glyph));
  const KIN_OF = []; KIN.forEach(k => k.forEach(g => { KIN_OF[g] = k; }));
  function loosen(fb) {
    const { gl, n } = fb;
    for (let i = 0; i < n; i++) { const k = KIN_OF[gl[i]]; if (k) gl[i] = k[(hash1(i * 13 + 5) * k.length) | 0]; }
    return fb;
  }

  /* A painted picture that is laid down every frame. Most of its cells hide
     what is behind them completely, so whole stretches are copied at once
     (the views are made here, nothing is allocated later); only the cells
     along its edges are blended. */
  const PLANES = ['gl', 'flags', 'ir', 'ig', 'ib', 'ia', 'br', 'bg', 'bb', 'cov', 'lr', 'lg', 'lb', 'lov', 'glow'];
  class Slab {
    constructor(src, row, solid) {
      this.src = src; this.at = (row || 0) * src.cols; this.runs = []; this.edge = [];
      let from = -1;
      for (let i = 0; i <= src.n; i++) {
        const full = i < src.n && (solid ? solid(i) : src.cov[i] > 0.99 && src.lov[i] > 0.99);
        if (full && from < 0) from = i;
        if (!full && from >= 0) { this.runs.push({ to: from + this.at, v: PLANES.map(k => src[k].subarray(from, i)) }); from = -1; }
        if (!full && i < src.n && (src.cov[i] > 0.004 || src.lov[i] > 0.004 || src.gl[i])) this.edge.push(i);
      }
    }
    draw(fb) {
      const s = this.src;
      for (const r of this.runs) if (r.to + r.v[0].length <= fb.n) for (let k = 0; k < 15; k++) fb[PLANES[k]].set(r.v[k], r.to);
      for (const i of this.edge) {
        const d = i + this.at; if (d >= fb.n) continue;
        fb.halves(d, s.br[i], s.bg[i], s.bb[i], s.cov[i], s.lr[i], s.lg[i], s.lb[i], s.lov[i]);
        if (s.gl[i]) fb.ink(d, s.gl[i], s.ir[i], s.ig[i], s.ib[i], s.ia[i], s.glow[i] / Math.max(0.05, s.ia[i]), s.flags[i]);
      }
    }
  }

  /* Slow pictures (water, trees, lake) are renewed a set number of times per
     second, and at most one of them per frame, so their costs never add up. */
  function turn(S, q, fps) {
    if (S.t < q.next || (S.busy === S.t && S.t - q.next < 0.07 && q.next)) return false;
    q.next = Math.max(S.t, (q.next || 0) + 1 / fps); S.busy = S.t;
    return true;
  }

  // Distance blur: far characters sink into the colour behind them
  function recede(fb, B) {
    for (let r = 0, i = 0; r < fb.rows; r++) for (let c = 0; c < fb.cols; c++, i++) {
      const z = B.z[(r * 3 + 1) * B.w + c * 2];
      if (z <= 0 || !fb.gl[i]) continue;
      const q = z * 0.85;
      fb.ir[i] += ((fb.br[i] + fb.lr[i]) * 0.55 - fb.ir[i]) * q; fb.ig[i] += ((fb.bg[i] + fb.lg[i]) * 0.55 - fb.ig[i]) * q; fb.ib[i] += ((fb.bb[i] + fb.lb[i]) * 0.55 - fb.ib[i]) * q;
    }
  }

  /* ---------- Composition ---------- */

  /* The lake from the ice (js/game/fishing/): four places on it, and what one sees from each. u: what lies at
     x of the window; w, h: how large the land is; the shore is always at the same height, the ice before us */
  const SHORE = 0.41, VIEWS = {
    medio: { u: 0.42, x: 0.6, w: 0.62, h: 0.66, moon: [0.42, 0.1] }, cabana: { u: 0.36, x: 0.66, w: 0.94, h: 0.8, moon: [0.47, 0.1] },
    cascada: { u: 0.6, x: 0.68, w: 0.9, h: 0.76, moon: [0.31, 0.1] }, pinos: { u: 0.19, x: 0.6, w: 1.1, h: 0.7, moon: [0.52, 0.1] }
  };

  /* Everything is placed in the open part of the screen: u runs across it,
     v runs down it. The card only ever covers cliff, water and plain snow. */
  function plan(S) {
    const V = S.pov, c = V ? null : S.layout.card, wide = V || (c ? S.layout.wide : S.cols > S.rows * 1.7);
    const left = c && wide ? c.x0 > S.cols - c.x1 : false;           // card on the right side?
    const w = V ? S.cols * V.w : !wide ? S.cols : left ? c.x0 : S.cols - (c ? c.x1 : S.cols * 0.33);
    const x0 = V ? S.cols * V.x - V.u * w : !wide ? 0 : left ? 0 : c ? c.x1 : S.cols * 0.33;
    // On a tall narrow view the mountains keep their proportions and the sky gets the rest
    const h = V ? S.H * V.h : wide ? Math.min(S.H, w * 1.9) : c ? c.y0 * S.aspect + 6 : S.H * 0.55;
    const sky = V ? S.H * SHORE - h * 0.705 : wide ? S.H - h : 0;
    const P = { x0, w, h, wide, H: S.H, W: S.W, aspect: S.aspect };
    P.k = clamp(Math.min(w / 184, h / 156), 0.5, 2.2);                // size of things
    P.X = u => x0 + u * w; P.Y = v => sky + v * h; P.U = x => (x - x0) / w;
    const k = P.k;

    P.moon = V ? { x: S.cols * V.moon[0], y: S.H * V.moon[1], r: 8.4 * S.H / 162 } : { x: P.X(wide ? 0.185 : 0.2), y: P.Y(wide ? 0.185 : 0.14), r: 9.2 * Math.max(k, 0.62) };
    P.shore = P.Y(0.705);
    P.shoreRow = Math.round(P.shore / S.aspect);
    P.shore = P.shoreRow * S.aspect;
    P.fall = { x: P.X(0.6), w: 0.125 * w, top: P.Y(0.325), foot: P.shore + 1 };
    P.cabin = { x: P.X(wide ? 0.33 : 0.3), y: P.shore - 3 * k, s: k * (wide ? 1.12 : 1.2) };
    P.tree = { x: P.X(wide ? 0.855 : 0.9), y: P.Y(0.865), h: 70 * k };
    /* The two on their bench: foreground, right third of the strip that no
       pane ever covers (S.layout.stage), on a small point of snow that reaches
       into the lake. Clear of the cabin to the left, of the heart in the snow
       and of the open menu to the right. */
    const G = S.layout.stage, sx0 = G ? Math.max(G.x0, x0) : x0, sx1 = G ? Math.min(G.x1, x0 + w * 0.61) : x0 + w * 0.61;
    const tall = wide ? clamp(33 * k, 24, 40) : clamp(20 * Math.min(w / 87, h / 90), 0, 24), half = tall * 0.47;
    if (V) { P.bench = { x: -99, y: 0, s: 0, half: 0, on: false }; }
    else P.bench = { x: Math.round((wide ? Math.min(lerp(sx0, sx1, 0.755), sx1 - half - 1) : P.X(0.66)) * 2) / 2, y: 0, s: tall, half, on: tall >= 15 && sx1 - sx0 > half * 3 };

    const rimR = curve([[0.40, 0.72], [0.425, 0.6], [0.45, 0.47], [0.475, 0.40], [0.51, 0.345], [0.535, 0.318], [0.555, 0.325],
      [0.645, 0.325], [0.665, 0.30], [0.71, 0.262], [0.75, 0.205], [0.80, 0.18], [0.86, 0.105], [0.93, 0.065], [1.02, 0.0], [1.3, -0.1]]);
    const rimL = curve([[-0.6, -0.1], [-0.36, 0.02], [-0.22, 0.09], [-0.12, 0.22], [-0.05, 0.36], [0.015, 0.47], [0.05, 0.6], [0.08, 0.72]]);
    // The crest of the walls: broken into blocks, never a smooth curve
    P.rim = x => {
      const u = P.U(x), n = noise2(Math.floor(x / (5 * k) + noise2(x * 0.09, 3) * 0.6) * 0.73, 7.7);
      const v = u > 0.24 ? rimR(u) : rimL(u);
      return P.Y(v) + (n * 3.4 + noise2(x * 0.35, 1.5) * 0.9) * k * (Math.abs(u - 0.6) < 0.05 ? 0.15 : 1);
    };
    const ground = curve([[-0.5, 0.66], [0, 0.655], [0.2, 0.664], [0.33, 0.668], [0.42, 0.655], [0.5, 0.672], [0.54, 0.70],
      [0.66, 0.70], [0.7, 0.676], [0.8, 0.655], [1, 0.635], [1.2, 0.63]]);
    P.ground = x => P.Y(ground(P.U(x))) + (fbm2(x * 0.045, 4.2, 3) * 2.6) * k;
    const bank = wide
      ? curve([[-0.5, 0.80], [-0.05, 0.845], [0.12, 0.895], [0.34, 0.935], [0.52, 0.918], [0.68, 0.865], [0.84, 0.812], [1, 0.785], [1.2, 0.77]])
      : curve([[-0.2, 0.90], [0.15, 0.93], [0.4, 0.955], [0.62, 0.93], [0.8, 0.87], [1, 0.835], [1.2, 0.82]]);
    const shoreline = x => P.Y(bank(P.U(x))) + fbm2(x * 0.03, 9.1, 3) * 2.4 * k, Q = P.bench;
    // The point under the bench: level where they sit, soft shoulders
    const seatRow = Math.min(Math.round(P.Y(0.945) / S.aspect), wide || !G ? S.rows : G.y1); Q.y = seatRow * S.aspect;
    const lip = Q.y - Q.s * 0.27;
    const point = x => { const y = shoreline(x), q = Math.exp(-Math.pow((x - Q.x - Q.s * 0.1) / (Q.half * 1.5), 4)); return Q.on && y > lip ? lerp(y, lip + noise2(x * 0.11, 3) * 0.7 * k, q) : y; };
    P.bank = V ? () => S.H + 90 : point;
    P.heart = V ? null : placeHeart(S, P);
    // On a phone the card hides all the snow in front, so a tongue of it reaches into the lake for the heart
    const E = P.heart;
    if (E && !wide) P.bank = x => { const y = point(x), q = Math.exp(-Math.pow((x - E.x) / (E.w * 0.66), 4)), up = E.y - E.h / 2 - 1.5 + noise2(x * 0.13, 7) * 0.6; return y > up ? lerp(y, up, q) : y; };
    return P;
  }

  /* The heart in the snow with their letters in it: as large as fits into the
     snow that stays in sight, below the card or, on a phone, above it. */
  function placeHeart(S, P) {
    const c = S.layout.card, G = S.layout.stage, a = S.aspect;
    if (!P.wide) {
      const y1 = (G ? G.y1 : S.rows) * a - 0.4, h = Math.min(14, (y1 - P.shore) * 0.52), w = h * 2.5;
      return P.bench.on && h > 9 ? { x: 5 + w / 2, y: y1 - h / 2, w, h } : null;
    }
    const x = c ? (c.x0 + c.x1) / 2 : P.X(-0.2), room = c ? Math.min(x - 2, c.x1 - x + 2) * 2 : 60;
    let y0 = c ? (c.y1 + 0.7) * a : 0;
    for (let e = -0.4; e <= 0.4; e += 0.1) y0 = Math.max(y0, P.bank(x + e * Math.min(room, 50)) + 1.2);
    const y1 = (S.rows - 2.3) * a, h = Math.min(y1 - y0, 25 * Math.max(P.k, 0.9)), w = Math.min(room, h * 1.6 + 13);
    return h > 9 ? { x, y: y0 + h / 2 + (y1 - y0 - h) * 0.4, w, h } : null;
  }

  /* ========================================
     THE LAND (painted once)
     ======================================== */

  /* Far peaks: a real terrain seen from the valley, drawn front to back in
     columns. Lit by slope; steep faces shed their snow and show rock. */
  function paintPeaks(B, P) {
    const { w, h } = B, N = 112, k = P.k, base = P.Y(0.672), rise = P.Y(0.075), deep = 130 * k;
    const peaks = [[0.355, 0.46, 0.165, 0.30], [0.12, 0.62, 0.36, 0.22], [0.235, 0.36, 0.41, 0.15], [0.495, 0.74, 0.255, 0.24],
      [-0.12, 0.7, 0.30, 0.28], [0.015, 0.9, 0.40, 0.22], [0.74, 0.8, 0.2, 0.3], [0.44, 0.24, 0.50, 0.12], [0.30, 0.9, 0.33, 0.2]]
      .map((p, i) => ({ x: P.X(p[0]), z: p[1] * deep, h: base - rise * p[1] - P.Y(p[2]), r: p[3] * (P.wide ? P.w : P.w * 1.25), s: i * 7.3 }));
    const F = new Float32Array((w + 1) * (N + 1));
    const last = Math.min(w, Math.ceil(P.X(0.8) * 2));
    for (let j = 0; j <= N; j++) {
      const z = j / N * deep;
      for (let sx = 0; sx <= last; sx++) {
        const x = sx / 2, X = x / k, Z = z / k;
        let near = false; for (const p of peaks) if (Math.abs(x - p.x) < p.r * 1.35 && Math.abs(z - p.z) < p.r * 1.25) { near = true; break; }
        if (!near) continue;                                             // open valley: nothing rises here
        const wx = noise2(X * 0.045, Z * 0.045) * 6 * k + noise2(X * 0.14, Z * 0.14) * 1.6 * k, wz = noise2(X * 0.045 + 40, Z * 0.045) * 6 * k;
        const rg = ridged2(X * 0.034 + 3, Z * 0.034, 4);
        let top = 0;
        for (const p of peaks) {
          let dx = x - p.x, dz = (z - p.z) * 1.1, d = Math.sqrt(dx * dx + dz * dz);
          if (d > p.r * 1.35) continue;
          // Little distortion near a summit, so it stays a point
          const e = Math.min(1, d / (p.r * 0.35)); dx += wx * e; dz += wz * e; d = Math.sqrt(dx * dx + dz * dz);
          // Arêtes: sharp ribs run down from the summit with gullies between
          const a = Math.atan2(dz, dx), rib = Math.abs(Math.sin(a * 2.5 + p.s + noise2(d * 0.03 / k, p.s) * 1.1));
          const q = 1 - d / (p.r * (0.82 + 0.4 * rib));
          if (q > 0) top = Math.max(top, p.h * Math.pow(q, 1.28) * (1 - 0.26 * (1 - rib) * Math.min(1, (1 - q) * 2.4)) * (1 + 0.22 * (rg - 0.5) * (1 - q)));
        }
        F[j * (w + 1) + sx] = top + rg * 4 * k * Math.min(1, 14 * k / (top + 1));
      }
    }
    const c = [0, 0, 0], ky = 3 / P.aspect;
    for (let sx = 0; sx < last; sx++) {
      let low = Math.min(h - 1, Math.ceil((base + 4 * k) * ky));
      for (let j = 1; j < N; j++) {
        const q = j * (w + 1) + sx, z = j / N, H = F[q], ys = (base - rise * z - H) * ky, yi = Math.max(0, Math.ceil(ys - 0.5));
        if (yi > low) continue;
        const hx = (F[q + 1] - F[Math.max(q - 1, j * (w + 1))]) / (sx ? 1 : 0.5), hz = (F[q + w + 1] - F[q - w - 1]) / (2 * deep / N);
        const len = Math.sqrt(1 + hx * hx + hz * hz);
        const lit = clamp((0.74 * hx + 0.42 + 0.46 * hz) / (len * 0.97), 0, 1), flat = 1 / len;
        const x = sx / 2, n = noise2(x * 0.16 / k, z * 60), bare = smooth(0.5, 0.36, flat + n * 0.09);
        let l = 0.04 + 1.02 * smooth(0.12, 0.86, lit);
        l = lerp(l, Math.round(l * 5) / 5, 0.4);
        snowTone(l, c);
        const rl = 0.25 + 0.8 * lit;
        const r = lerp(c[0], ROCK_LIT[0] * rl * 0.8, bare * 0.75), g = lerp(c[1], ROCK_LIT[1] * rl * 0.8, bare * 0.75), b = lerp(c[2], ROCK_LIT[2] * rl * 0.95, bare * 0.75);
        const low01 = clamp((ys / ky - P.Y(0.2)) / P.Y(0.47), 0, 1);
        const f = clamp(0.33 + 0.27 * z + 0.42 * low01 * low01, 0, 0.94);
        for (let y = yi; y <= low; y++) {
          // Keep the crest smooth: the first sample is partly sky
          const a = y === yi ? clamp(y + 0.5 - ys + 0.5, 0.25, 1) : 1;
          B.z[y * w + sx] = 0.72;
          put(B, y * w + sx, lerp(r, HAZE[0], f), lerp(g, HAZE[1], f), lerp(b, HAZE[2], f), a);
        }
        low = yi - 1;
        if (low < 0) break;
      }
    }
  }

  /* Bands of tiny firs on the foothills, each one closer and darker */
  function paintFoothills(B, P) {
    const { w, h } = B, k = P.k, ky = 3 / P.aspect;
    const bands = [[0.60, 5.5, 0.72, 11], [0.632, 8, 0.52, 23], [0.655, 11, 0.32, 37]];
    for (const [v, tall, fog, seed] of bands) {
      const gap = tall * 0.36 * k;
      for (let sx = 0; sx < w; sx++) {
        const x = sx / 2;
        if (x > P.X(0.62)) break;
        const g0 = P.Y(v) + fbm2(x * 0.02 / k, seed, 3) * 7 * k;
        // Height of the forest edge here: the tallest fir that reaches x
        let top = g0, side = 0;
        const i0 = Math.floor(x / gap);
        for (let i = i0 - 2; i <= i0 + 2; i++) {
          const tx = (i + hash2(i, seed)) * gap, th = tall * k * (0.45 + 0.75 * hash2(i, seed + 1)) * (0.4 + 0.9 * smooth(-0.35, 0.3, noise2(tx * 0.05 / k, seed + 3)));
          const d = Math.abs(x - tx) / (th * 0.26 + 0.1);
          if (d < 1) { const y = g0 - th * (1 - d) - (hash2(sx, i) - 0.5) * 0.7 * k; if (y < top) { top = y; side = (x - tx) / (th * 0.26); } }
        }
        const s0 = Math.max(0, Math.floor(top * ky)), s1 = Math.min(h - 1, Math.ceil((P.shore + 3) * ky));
        for (let sy = s0; sy <= s1; sy++) {
          const y = (sy + 0.5) / ky, a = clamp((y - top) * ky + 0.5, 0, 1), dep = clamp((y - top) / (tall * k), 0, 1);
          const sn = smooth(0.1, 0.55, noise2(x * 0.7, y * 0.9 + seed) + 0.35 - side * 0.4 - dep * 0.2) * (y < g0 ? 0.55 : 1);
          if (a > 0.5) B.z[sy * w + sx] = 0.6 * fog;
          let r = 0.075 + 0.42 * sn, g = 0.125 + 0.5 * sn, b = 0.24 + 0.62 * sn;
          const f = clamp(fog + 0.3 * smooth(P.Y(0.6), P.Y(0.68), y), 0, 0.9);
          put(B, sy * w + sx, lerp(r, HAZE[0], f), lerp(g, HAZE[1], f), lerp(b, HAZE[2], f), a);
        }
      }
    }
  }

  // How far the rock sticks out towards us at (x, y): buttresses, blocks, strata
  function relief(x, y, P) {
    const k = P.k, X = x / k, Y = y / k;
    const wx = X + 4.5 * noise2(X * 0.021, Y * 0.026) + 1.1 * noise2(X * 0.12, Y * 0.09);
    const wy = Y + 5 * noise2(X * 0.017 + 9, Y * 0.02) + 0.9 * noise2(X * 0.13, Y * 0.1 + 4) + X * 0.07;
    // Buttresses: columns of uneven width, each cut into three flat planes
    const u = wx / 17, cell = q => q + 0.62 * (hash1(q * 31 + 5) - 0.5);
    let i = Math.floor(u); if (u < cell(i)) i--; else if (u >= cell(i + 1)) i++;
    const b0 = cell(i), b1 = cell(i + 1), f = (u - b0) / (b1 - b0), wide = (b1 - b0) * 17;
    const h1 = hash1(i * 17 + 3), h2 = hash1(i * 23 + 11), a = 0.14 + 0.24 * h1, b = 0.62 + 0.22 * h2;
    const prof = f < a ? f / a : f < b ? 1 - 0.16 * (f - a) / (b - a) : 0.84 * (1 - f) / (1 - b);
    let D = h2 * 6 + prof * (3.4 + wide * 0.17);
    // Blocks: every lower one stands further out, which leaves a ledge
    const v = wy / 25 + h1 * 3, row = q => q + 0.7 * (hash1(q * 13 + i * 71) - 0.5);
    let j = Math.floor(v); if (v < row(j)) j--; else if (v >= row(j + 1)) j++;
    const into = (v - row(j)) * 25;
    D += j * 3 + 3 * smooth(0, 1.3, into) + (hash1(j * 37 + i * 7) - 0.5) * 3.2;
    // Shorter shelves inside a block
    const s = wy / 7.5 + noise2(X * 0.03, i) * 1.2, sj = Math.floor(s), sf = (s - sj) * 7.5;
    if (hash2(sj, i * 3 + Math.floor(wx / 9)) > 0.6) D += 1.3 * smooth(0, 0.9, sf) * smooth(7.5, 3, sf);
    // Weathering
    D += 1.15 * fbm2(X * 0.07, Y * 0.1, 2) + 0.34 * noise2(X * 0.05, Y * 0.5);
    // The alcove that the water has cut
    const q = (x - P.fall.x) / (P.fall.w * 0.78);
    return D - 15 * Math.exp(-q * q * q * q);
  }

  /* Canyon walls. Depth first, then light: slope normals, cast shadows,
     and snow wherever the surface steps outwards (it can only lie on rock). */
  function paintCliffs(B, P) {
    const { w, h } = B, ky = 3 / P.aspect, k = P.k, D = new Float32Array(w * h).fill(-40), rims = new Float32Array(w);
    const end = Math.min(h - 1, Math.ceil((P.shore + 2) * ky));
    for (let sx = 0; sx < w; sx++) {
      const x = sx / 2, rim = rims[sx] = P.rim(x);
      if (rim > P.shore) continue;
      for (let sy = Math.max(0, Math.floor(rim * ky)); sy <= end; sy++) D[sy * w + sx] = relief(x, (sy + 0.5) / ky, P);
    }
    const at = (sx, sy) => D[clamp(sy, 0, h - 1) * w + clamp(sx, 0, w - 1)];
    const c = [0, 0, 0];
    for (let sx = 0; sx < w; sx++) {
      const x = sx / 2, rim = rims[sx], u = P.U(x);
      if (rim > P.shore) continue;
      const right = u > 0.24, side = right ? 1 : -1, key = right ? 1 : 0.42;     // the left wall is in shadow
      const lx = -0.66 * side, ly = -0.5, lz = 0.56;
      for (let sy = Math.max(0, Math.floor(rim * ky)); sy <= end; sy++) {
        const y = (sy + 0.5) / ky, d = D[sy * w + sx];
        const l1 = Math.max(at(sx - 1, sy), -8), r1 = Math.max(at(sx + 1, sy), -8), u1 = Math.max(at(sx, sy - 1), d - 6), d1 = at(sx, sy + 1);
        const l2 = Math.max(at(sx - 3, sy), d - 9), r2 = Math.max(at(sx + 3, sy), d - 9);
        const dx = ((r1 - l1) * 0.45 + (r2 - l2) / 3 * 0.55) / k, dy = clamp(d1 - u1, -4, 4) * ky / 2 / k;
        const len = Math.sqrt(1 + dx * dx + dy * dy);
        let lit = Math.max(0, (-dx * lx - dy * ly + lz) / len);
        // Cast shadow: does anything between here and the moon stand out more?
        let sh = 0;
        for (let q = 1; q <= 6; q++) {
          const e = at(sx + Math.round(lx * q * 3.6 * k), sy + Math.round(ly * q * 2.6 * k)) - d - q * 1.55 * k;
          if (e > sh) sh = e;
        }
        sh = smooth(0, 1.6 * k, sh);
        // Darker in cracks and under overhangs
        const over = Math.max(0, at(sx, sy - Math.round(3 * k)) - d) + Math.max(0, Math.min(at(sx - 4, sy), at(sx + 4, sy)) - d) * 0.8;
        const ao = 1 / (1 + over * 0.32 / k);
        lit *= (1 - 0.82 * sh);
        lit = lerp(lit, Math.round(lit * 4.5) / 4.5, 0.6);                          // flat strokes, like a brush
        const grainy = noise2(x * 0.09 / k, y * 0.62 / k) * 0.5 + noise2(x * 0.3 / k + 9, y * 0.9 / k) * 0.3;
        const t = clamp((lit * 1.02 * key + grainy * 0.11) * ao, 0, 1);
        const warm = smooth(-0.3, 0.6, noise2(x * 0.018 / k, y * 0.022 / k + 7));
        let r = lerp(ROCK_DARK[0], lerp(ROCK_LIT[0], ROCK_WARM[0], warm), t) * (0.55 + 0.45 * ao),
          g = lerp(ROCK_DARK[1], lerp(ROCK_LIT[1], ROCK_WARM[1], warm), t) * (0.55 + 0.45 * ao),
          b = lerp(ROCK_DARK[2], lerp(ROCK_LIT[2], ROCK_WARM[2], warm), t) * (0.6 + 0.4 * ao);
        // Snow: this spot stands out from what is just above it
        const thick = (1.5 + 1.3 * noise2(x * 0.16 / k, 2.2) + 0.7 * noise2(x * 0.6, y * 0.3)) * k;
        const ledge = d - at(sx, sy - Math.max(1, Math.round(thick * ky)));
        const crest = smooth(4.4 * k + noise2(x * 0.22 / k, 5) * 2.6 * k, 1.6 * k, y - rim);
        const sn = Math.max(smooth(0.95, 1.7, ledge / k) * smooth(-0.75, -0.2, noise2(x * 0.07 / k, y * 0.05 / k)), crest);
        if (sn > 0) {
          snowTone(clamp((0.34 + 0.72 * lit * (1 - sh * 0.4)) * (0.45 + 0.55 * key) + grainy * 0.08, 0, 1), c);
          r = lerp(r, c[0], sn); g = lerp(g, c[1], sn); b = lerp(b, c[2], sn);
        }
        // Air: cooler and paler towards the valley floor
        const far = right ? 0.2 + 0.1 * smooth(0.85, 0.45, u) : 0.2;
        B.z[sy * w + sx] = right ? 0.12 : 0;
        const f = clamp(far + 0.5 * smooth(P.Y(0.44), P.Y(0.70), y + noise2(x * 0.03, y * 0.05) * 6), 0, 0.85) * (right ? 1 : 0.7);
        put(B, sy * w + sx, lerp(r, HAZE[0], f), lerp(g, HAZE[1], f), lerp(b, HAZE[2], f), clamp((y - rim) * ky + 0.5, 0, 1));
      }
    }
  }

  // The snowy valley floor between the cliffs and the lake, then dark ice
  function paintValley(B, P) {
    const { w, h } = B, ky = 3 / P.aspect, k = P.k, c = [0, 0, 0];
    const bump = (x, y) => fbm2(x * 0.045 / k, y * 0.13 / k, 4) * 5;
    for (let sx = 0; sx < w; sx++) {
      const x = sx / 2, top = P.ground(x);
      for (let sy = Math.max(0, Math.floor(top * ky)); sy < h; sy++) {
        const y = (sy + 0.5) / ky, i = sy * w + sx;
        if (y >= P.shore) { put(B, i, 0.10, 0.16, 0.36, 1); continue; }
        B.z[i] = 0;
        const n = bump(x, y), dx = bump(x + 0.8, y) - n, dy = bump(x, y + 0.8) - n;
        const l = clamp(0.62 + dx * 0.62 - dy * 0.3 + noise2(x * 0.5, y * 1.2) * 0.05, 0, 1);
        snowTone(l * 0.88, c);
        const f = 0.24 * smooth(P.shore, top, y) + 0.06, lip = smooth(1.5, 0.2, P.shore - y) * 0.4;
        put(B, i, lerp(c[0], HAZE[0], f) * (1 - lip), lerp(c[1], HAZE[1], f) * (1 - lip), lerp(c[2], HAZE[2], f) * (1 - lip * 0.7), clamp((y - top) * ky + 0.5, 0, 1));
      }
    }
  }

  // Ice that has frozen onto the rock on both sides of the falling water
  function paintIce(B, P) {
    const F = P.fall, k = P.k, ky = 3 / P.aspect;
    const spike = (x, y, len, wid, bright) => {
      for (let sy = Math.floor(y * ky); sy <= (y + len) * ky; sy++) for (let sx = Math.floor((x - wid) * 2); sx <= (x + wid) * 2; sx++) {
        if (sx < 0 || sy < 0 || sx >= B.w || sy >= B.h) continue;
        const X = sx / 2 + 0.25, Y = (sy + 0.5) / ky, q = (Y - y) / len, half = wid * Math.pow(1 - clamp(q, 0, 1), 0.8);
        const d = (X - x) / Math.max(0.2, half);
        if (q < 0 || q > 1 || Math.abs(d) > 1.15) continue;
        const l = clamp(bright * (0.98 - Math.abs(d + 0.25) * 0.72) + 0.16 * noise2(X * 1.3, Y * 0.2) - 0.1 * q, 0, 1);
        put(B, sy * B.w + sx, 0.17 + 0.62 * l, 0.25 + 0.63 * l, 0.52 + 0.46 * l, clamp((1.15 - Math.abs(d)) * 3, 0, 1) * 0.95);
      }
    };
    for (const s of [-1, 1]) {
      // Frozen curtains, longest next to the water, uneven, rock between them
      let off = -1.2;
      for (let i = 0; i < 7; i++) {
        const n = hash2(i, s + 5), m = hash2(i, s + 8), wid = (0.9 + 1.5 * m) * (1 - i * 0.07) * k;
        const x = F.x + s * (F.w * 0.5 + off * k + wid);
        off += wid * 2 / k + 0.2 + 2.4 * n * n;
        spike(x, Math.max(F.top - 1, P.rim(x) + 1.5 * k), (40 - i * 4) * k * (0.35 + 0.8 * hash2(i, s + 31)), wid, 0.94 - i * 0.05);
      }
      for (let i = 0; i < 6; i++) {
        const n = hash2(i, s + 15), x = F.x + s * (F.w * 0.54 + i * 2.3 * k + n);
        spike(x, F.top + (27 + n * 12) * k, (5 + 12 * hash2(i, s + 19)) * k, (0.7 + 0.5 * n) * k, 0.78);
      }
    }
  }

  /* ---------- The cabin ---------- */

  /* The house grows with the rooms that are open (js/data/rooms.js). Each part:
       box      left, top, right, bottom, in the units of the cabin
       window   the same. frosted: light and mist, never a shape behind it
       pipe     where its smoke or its steam comes out, `steam`: white and short
       paint    'back': before the walls and the roof of the cabin, 'front': after them */
  const WINGS = [
    { room: 'dormitorio', box: [6, -22, 17, -8.6], window: [8.7, -15.3, 13.1, -11.5] },
    { room: 'cocina', box: [-22, -12, -11, 1], window: [-18.6, -6.7, -13, -2.5], pipe: [-18.4, -13.6] },
    { room: 'bano', box: [15, -9.4, 24, 1], window: [17.4, -5.3, 20.4, -2.5], frosted: true, pipe: [21.6, -10.4], steam: true }
  ];
  const opened = name => { if (typeof GameState === 'undefined' || !GameState.lock) return false; const L = GameState.lock('nieve/' + name); return L.open && L.built; };

  function paintWings(c, poly, wings) {
    const has = r => wings.some(w => w.room === r), logs = (x0, x1, y0, y1, dark) => {
      for (let y = y1 - 0.9; y > y0; y -= 1.55) for (const [d, tone] of dark ? [[0, '#150f22']] : [[0, '#2a2036'], [-0.6, '#6d5866']]) { c.strokeStyle = tone; c.lineWidth = 0.42; c.beginPath(); c.moveTo(x0, y + d); c.lineTo(x1, y + d); c.stroke(); }
    };
    const snow = (tone, w, pts) => { c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = tone; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); };
    const frame = (w, sill) => { const [x0, y0, x1, y1] = w; poly([[x0 - 0.5, y0 - 0.5], [x1 + 0.5, y0 - 0.5], [x1 + 0.5, y1 + 0.4], [x0 - 0.5, y1 + 0.4]], '#241624'); if (sill) poly([[x0 - 0.9, y1 + 0.4], [x1 + 0.9, y1 + 0.4], [x1 + 0.9, y1 + 1.1], [x0 - 0.9, y1 + 1.1]], '#dfe9ff'); };
    // Upstairs: a gable of its own that looks out of the long roof
    if (has('dormitorio')) {
      poly([[14.8, -16.4], [16.8, -15.4], [16.8, -8.6], [14.8, -8.6]], '#1d152b');
      poly([[7, -16.2], [14.9, -16.2], [14.9, -8.4], [7, -8.4]], '#4a3a4c'); logs(7, 14.9, -16.2, -8.4);
      poly([[6.4, -15.9], [10.95, -20.8], [15.5, -15.9]], '#443548');
      poly([[10.95, -21.6], [13, -21.2], [18, -15.4], [15.6, -15.6]], '#4a5a9c');
      snow('#d9e6ff', 1.9, [[6.2, -15.9], [10.95, -21]]); snow('#8fa4de', 1.8, [[10.95, -21], [15.8, -15.8]]); snow('#f4f8ff', 0.8, [[5.9, -16.4], [10.9, -21.8], [13, -21.4]]);
      frame(WINGS[0].window, true);
      // Snow of the big roof lies against its foot
      snow('#7f93d2', 1.5, [[6.6, -8.7], [15.6, -8.5]]);
    }
    // The kitchen leans against the side with a roof of one slope
    if (has('cocina')) {
      poly([[-19.3, -13.6], [-17.5, -13.6], [-17.5, -8], [-19.3, -8]], '#3c3a5e'); poly([[-19.3, -13.6], [-18.7, -13.6], [-18.7, -8], [-19.3, -8]], '#6b6c98'); snow('#e4eeff', 1, [[-19.5, -13.7], [-17.3, -13.7]]);
      poly([[-20.8, -7.9], [-10.9, -10.6], [-10.9, 1], [-20.8, 1]], '#43354a'); logs(-20.8, -10.9, -8.2, 1);
      poly([[-11.5, -9.6], [-10.7, -9.6], [-10.7, 1], [-11.5, 1]], '#1c1429');
      poly([[-22, -8], [-11, -11.6], [-11, -9.4], [-21.8, -6.9]], '#8fa4de'); snow('#d9e6ff', 1.7, [[-21.6, -8.2], [-11.4, -11.4]]); snow('#f4f8ff', 0.8, [[-21.8, -8.9], [-11.6, -12.2]]);
      frame(WINGS[1].window, true);
    }
    // The bathroom, small and low, on the far side
    if (has('bano')) {
      poly([[21, -10.4], [22.2, -10.4], [22.2, -7], [21, -7]], '#6b6c98');
      poly([[14.9, -8.6], [22.8, -6.9], [22.8, 0.8], [14.9, 0.6]], '#3b2f45'); logs(14.9, 22.8, -7, 0.8);
      poly([[14.6, -9.6], [23.8, -7.6], [23.6, -6.3], [14.6, -8]], '#7488c8'); snow('#c3d3f8', 1.5, [[14.9, -9.3], [23.4, -7.4]]); snow('#e6eeff', 0.7, [[15, -9.9], [23.3, -8]]);
      frame(WINGS[2].window, false);
    }
    // A drift against the new walls
    if (has('cocina')) { c.fillStyle = '#8b9fdc'; c.beginPath(); c.moveTo(-25, 2); c.quadraticCurveTo(-21, -1.4, -16, 0.5); c.quadraticCurveTo(-13, 1.2, -11, 2); c.closePath(); c.fill(); }
    if (has('bano')) { c.fillStyle = '#7f93d2'; c.beginPath(); c.moveTo(13, 2); c.quadraticCurveTo(17, -0.6, 21, 0.2); c.quadraticCurveTo(24, -1.6, 27, 2); c.closePath(); c.fill(); }
  }

  // Drawn with real paths at sample resolution, then stamped into the land
  function paintCabin(S, B, P) {
    const s = P.cabin.s, cols = Math.ceil(56 * s), rows = Math.ceil(34 * s / S.aspect), T = S.painter(cols, rows), wings = WINGS.filter(w => opened(w.room));
    const ox = 28 * s, oy = 31 * s;                                    // ground, middle of the front wall
    T.paint((c) => {
      c.translate(ox, oy); c.scale(s, s);
      const poly = (pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
      // Chimney
      poly([[5.2, -21], [8.4, -21], [8.4, -10], [5.2, -10]], '#3c3a5e');
      poly([[5.2, -21], [6.2, -21], [6.2, -10], [5.2, -10]], '#6b6c98');
      poly([[4.6, -22.4], [9, -22.4], [8.8, -20.6], [4.8, -20.6]], '#e4eeff');
      // Side wall (turned from the moon) and front wall
      poly([[5, -9.5], [15, -9], [15, 0.4], [5, 1]], '#231a33');
      poly([[-11, -9.5], [5, -9.5], [5, 1], [-11, 1]], '#4a3a4c');
      poly([[-11, -9.4], [-3, -17.5], [5, -9.4]], '#443548');
      c.lineWidth = 0.42;
      for (let y = -8.2; y < 1; y += 1.55) {
        c.strokeStyle = '#2a2036'; c.beginPath(); c.moveTo(-11, y); c.lineTo(5, y); c.stroke();
        c.strokeStyle = '#6d5866'; c.beginPath(); c.moveTo(-11, y - 0.6); c.lineTo(5, y - 0.6); c.stroke();
        c.strokeStyle = '#150f22'; c.beginPath(); c.moveTo(5, y); c.lineTo(15, y + 0.1); c.stroke();
      }
      poly([[4.4, -9.5], [5.5, -9.5], [5.5, 1], [4.4, 1]], '#1c1429');
      // Door
      poly([[-10.3, -7.6], [-5, -7.6], [-5, 1], [-10.3, 1]], '#1f1526');
      poly([[-9.7, -7], [-5.6, -7], [-5.6, 1], [-9.7, 1]], '#4a2c34');
      for (const x of [-8.35, -6.95]) poly([[x - 0.15, -7], [x + 0.15, -7], [x + 0.15, 1], [x - 0.15, 1]], '#2a1822');
      // Roof: far slope in shadow, near slope, thick snow with a rounded edge
      poly([[-3, -19.4], [8.5, -18.6], [16.8, -8.2], [6.6, -8.4]], '#3f4d8c');
      poly([[-3, -19.4], [8.5, -18.6], [13, -13], [2.1, -13.6]], '#5b6db0');
      c.lineJoin = 'round'; c.lineCap = 'round';
      c.strokeStyle = '#d9e6ff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-12.4, -8.6); c.lineTo(-3, -18.4); c.stroke();
      c.strokeStyle = '#8fa4de'; c.lineWidth = 2.3; c.beginPath(); c.moveTo(-3, -18.4); c.lineTo(6.4, -8.7); c.stroke();
      c.strokeStyle = '#f4f8ff'; c.lineWidth = 1; c.beginPath(); c.moveTo(-12.6, -9.2); c.lineTo(-3.2, -19.2); c.lineTo(8, -18.9); c.stroke();
      c.strokeStyle = '#a9bcec'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(6.8, -8.3); c.lineTo(16.6, -8); c.stroke();
      // Icicles
      c.fillStyle = '#b9cdf5';
      for (let i = 0; i < 9; i++) { const x = 7 + i * 1.1, l = 0.8 + 1.5 * hash1(i * 7 + 1); poly([[x - 0.35, -7.8], [x + 0.35, -7.8], [x, -7.8 + l]], '#b9cdf5'); }
      paintWings(c, poly, wings);
      // Window frames; the light inside is painted live
      poly([[-4, -7.7], [3.2, -7.7], [3.2, -1.9], [-4, -1.9]], '#241624');
      poly([[8, -6.6], [11.6, -6.5], [11.6, -2.7], [8, -2.6]], '#150d1c');
      poly([[-4.4, -1.9], [3.6, -1.9], [3.6, -1.1], [-4.4, -1.1]], '#dfe9ff');
      poly([[-1.6, -14.6], [-3, -16], [-4.4, -14.6], [-3, -13.2]], '#241624');
      // Snow against the walls, woodpile
      c.fillStyle = '#8b9fdc'; c.beginPath(); c.moveTo(-14, 2); c.quadraticCurveTo(-10, -1.2, -4, 0.7); c.quadraticCurveTo(4, 1.6, 9, -0.6); c.quadraticCurveTo(14, -1.8, 18, 2); c.closePath(); c.fill();
      c.fillStyle = '#c9d8fb'; c.beginPath(); c.moveTo(-14, 2); c.quadraticCurveTo(-11, -0.4, -7, 1.1); c.quadraticCurveTo(-10, 1.6, -14, 2); c.fill();
    }, { fill: 0.9 });
    stamp(B, T.sub, P.cabin.x - ox, P.cabin.y - oy);
    const at = (x, y) => [P.cabin.x + x * s, P.cabin.y + y * s];
    P.door = { a: at(-9.7, -7), b: at(-5.6, 1), x: P.cabin.x - 7.65 * s, y: P.cabin.y + 1.2 * s };
    P.window = { a: at(-3.5, -7.2), b: at(2.7, -2.3), c: at(8.4, -6.2), d: at(11.2, -3), v: at(-3, -14.6) };
    P.chimney = at(6.8, -22.4);
    // What moves there: a light, somebody in it, smoke
    P.wings = wings.map(w => ({ room: 'nieve/' + w.room, frosted: w.frosted, steam: w.steam, box: w.box, a: at(w.window[0], w.window[1]), b: at(w.window[2], w.window[3]), pipe: w.pipe && at(...w.pipe), on: 0, show: 0, who: [] }));
  }

  /* ---------- Trees (sample pictures that can lean) ---------- */

  // A fir under snow. The moon stands to the upper left.
  function makePine(S, hT, seed, dark) {
    const half = hT * 0.29, cols = Math.ceil(half * 2 + 3), rows = Math.ceil((hT + 2) / S.aspect), B = new SubBuffer(cols, rows, S.atlas);
    const ky = 3 / S.aspect, cx = cols / 2, tiers = clamp(Math.round(hT / 4.4), 4, 13), base = rows * S.aspect - 0.4, top = base - hT;
    const c = [0, 0, 0];
    for (let sy = 0; sy < B.h; sy++) for (let sx = 0; sx < B.w; sx++) {
      const x = sx / 2 + 0.25 - cx, y = (sy + 0.5) / ky - top, ax = Math.abs(x);
      const i = sy * B.w + sx;
      if (y > hT * 0.9 && ax < hT * 0.024 + 0.35) { put(B, i, 0.09, 0.07, 0.13, 1); }
      if (y < 0 || y > hT) continue;
      // Boughs droop, so the tier lines bend down away from the trunk
      const lump = noise2(x * 0.5 + seed, y * 0.5) * 0.7 + noise2(x * 0.13 + seed, y * 0.11) * hT * 0.028, yy = y - ax * 0.55 + lump;
      const v = Math.pow(clamp(yy / (hT * 0.97), 0, 1), 0.86) * tiers, tier = Math.floor(v), q = v - tier;
      const rough = 1 + 0.16 * noise2(tier * 3.1 + (x > 0 ? 9 : 0) + seed, 1) + 0.12 * noise2(x * 0.9, y * 1.4 + seed);
      const reach = half * Math.pow(clamp(y / hT, 0, 1), 0.82) * (0.52 + 0.55 * q) * rough + 0.35;
      const edge = clamp((reach - ax) * 1.7 + 0.3, 0, 1);
      if (edge <= 0 || yy < 0) { if (ax < 0.45 && y > 0 && y < hT * 0.2) put(B, i, 0.45, 0.55, 0.85, 0.9); continue; }
      const lean = -x / Math.max(1, reach);                              // 1 = faces the moon
      const sn = smooth(0.70, 0.36, q + noise2(x * 0.75, y * 0.95 + seed * 3) * 0.26);
      const l = clamp(0.44 + lean * 0.42 + (0.4 - q) * 0.35 + noise2(x * 0.6 + 7, y * 0.7) * 0.12, 0, 1);
      snowTone(l * (1 - dark * 0.45), c);
      const n = 0.55 + 0.45 * noise2(x * 1.4, y * 1.1 + seed), deep = 0.6 + 0.5 * clamp(lean, 0, 1);
      const r = lerp(0.045 + 0.05 * n, c[0], sn), g = lerp(0.085 + 0.09 * n * deep, c[1], sn), b = lerp(0.16 + 0.12 * n * deep, c[2], sn);
      put(B, i, r, g, b, edge);
    }
    B.ax = cx; B.ay = base; B.tall = hT;
    return whole(B);
  }

  /* The big tree on the near bank: a dark trunk and branches, then clouds of
     snow-covered twigs, each a rough ball lit from the upper left. */
  function makeBigTree(S, hT, seed) {
    const R = Noise.rng(seed), cols = Math.ceil(hT * 1.06), rows = Math.ceil(hT * 1.05 / S.aspect), B = new SubBuffer(cols, rows, S.atlas);
    const ky = 3 / S.aspect, cx = cols * 0.5, base = rows * S.aspect - 0.6, c = [0, 0, 0];
    const limb = (x0, y0, x1, y1, w0, w1, bend) => {
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2.4);
      for (let q = 0; q <= n; q++) {
        const t = q / n, x = lerp(x0, x1, t) + Math.sin(t * Math.PI) * bend, y = lerp(y0, y1, t), w = lerp(w0, w1, t);
        for (let sy = Math.floor((y - w) * ky); sy <= (y + w) * ky; sy++) for (let sx = Math.floor((x - w) * 2); sx <= (x + w) * 2; sx++) {
          if (sx < 0 || sy < 0 || sx >= B.w || sy >= B.h) continue;
          const dx = (sx / 2 + 0.25 - x) / w, dy = ((sy + 0.5) / ky - y) / w, d = dx * dx + dy * dy;
          if (d > 1.1) continue;
          const l = clamp(0.35 - dx * 0.5 - dy * 0.15 + noise2(sx * 0.45, sy * 0.16) * 0.28, 0, 1);
          put(B, sy * B.w + sx, 0.085 + 0.30 * l, 0.06 + 0.26 * l, 0.12 + 0.34 * l, clamp((1.1 - d) * 3, 0, 1));
        }
      }
    };
    const T = hT / 70, at = (x, y) => [cx + x * T, base - y * T];
    const L = (a, b, w0, w1, bend) => limb(...at(...a), ...at(...b), w0 * T, w1 * T, (bend || 0) * T);
    L([-1, 0], [0, 24], 3.1, 2.1, -1.2); L([-4.5, 0], [-1, 6], 1.2, 1.6); L([4.6, 0], [0.6, 7], 1.1, 1.5);
    L([0, 23], [-13, 38], 1.6, 0.7, -2); L([0, 22], [12, 35], 1.5, 0.7, 2); L([0, 24], [1, 48], 1.8, 0.6, 1);
    L([-8, 32], [-24, 33], 0.8, 0.4, 0); L([8, 30], [25, 30], 0.8, 0.4, 0); L([-5, 26], [-20, 24], 0.7, 0.3, 0); L([5, 26], [18, 24], 0.7, 0.3, 0);
    // Clumps from the top down: each covers the shaded underside of the last
    const lobes = [[1, 59, 10.5], [14, 53, 9], [-13, 52, 10], [2, 48, 11], [-25, 42, 8.5], [24, 44, 9.5], [-12, 39, 10.5], [13, 38.5, 11],
      [32, 34, 7], [-30, 31, 7.5], [-1, 33, 8.5], [23, 29.5, 8.5], [-18, 28, 8]];
    for (const [lx, ly, lr] of lobes) {
      const [px, py] = at(lx + (R() - 0.5) * 2, ly + (R() - 0.5) * 2), pr = lr * T;
      for (let sy = Math.max(0, Math.floor((py - pr * 1.4) * ky)); sy <= Math.min(B.h - 1, (py + pr * 1.6) * ky); sy++)
        for (let sx = Math.max(0, Math.floor((px - pr * 1.7) * 2)); sx <= Math.min(B.w - 1, (px + pr * 1.7) * 2); sx++) {
          const X = sx / 2 + 0.25, Y = (sy + 0.5) / ky, dx = (X - px) / (pr * 1.22), dy = (Y - py) / (pr * 0.82), i = sy * B.w + sx;
          const n1 = noise2(X * 0.2 / T + lx, Y * 0.26 / T), n2 = noise2(X * 0.62 / T, Y * 0.8 / T + ly), n3 = noise2(X * 1.3, Y * 1.5 + lx);
          const d = Math.hypot(dx, dy) + n1 * 0.2 + n2 * 0.17 + n3 * 0.07;
          if (d > 1) {
            // Its shadow falls on whatever is behind and below
            const e = 1.4 - Math.hypot(dx * 1.05, dy - 0.22) - n2 * 0.15;
            if (e > 0 && B.a[i] > 0.3) { const q = 1 - 0.34 * Math.min(1, e * 2.6); B.r[i] *= q; B.g[i] *= q; B.b[i] *= 0.4 + 0.6 * q; }
            continue;
          }
          const nz = Math.sqrt(1 - Math.min(1, d * d) * 0.96), nx = dx + n1 * 0.35, ny = dy + n2 * 0.38;
          let l = clamp(0.36 - nx * 0.30 - ny * 0.74 + nz * 0.10 + n2 * 0.10 + n3 * 0.09, 0, 1);
          l = lerp(l, Math.round(l * 5) / 5, 0.45);
          // Gaps where a twig or the night shows through, mostly low down
          const gap = smooth(0.46, 0.62, noise2(X * 0.42 / T + 31, Y * 0.5 / T + lx) + dy * 0.26);
          snowTone(l, c);
          put(B, i, lerp(c[0], 0.10, gap * 0.8), lerp(c[1], 0.10, gap * 0.8), lerp(c[2], 0.24, gap * 0.8), clamp((1 - d) * 7, 0, 1) * (1 - gap * 0.3));
        }
    }
    // A few bare twigs on top
    for (let i = 0; i < 9; i++) {
      const x = -24 + R() * 48, y = 27 + R() * 22;
      L([x, y], [x + (R() - 0.5) * 9, y + 3 + R() * 3], 0.42, 0.26);
    }
    B.ax = cx; B.ay = base; B.tall = hT;
    return whole(B);
  }

  /* Draw a tree into a SubBuffer, bent by the wind: the trunk stands still,
     the crown moves most, and every row trembles a little on its own.
     (x, y) is the foot of the trunk, relative to the buffer's corner. */
  function plant(dst, T, x, y, lean, t, dim) {
    const { w, h } = T, oy = Math.round((y - T.ay) * 3 / dst.aspect), bx = (x - T.ax) * 2;
    dim = dim === undefined ? 1 : dim;
    for (let sy = 0; sy < h; sy++) {
      const Y = sy + oy;
      if (Y < 0 || Y >= dst.h) continue;
      const up = clamp((T.ay - sy * dst.aspect / 3) / T.tall, 0, 1);
      const off = bx + (lean * up * Math.sqrt(up) + Math.sin(t * 2.3 + up * 9 + x) * lean * 0.10 * up) * 2;
      const o = Math.floor(off), f = off - o, g = 1 - f;
      for (let sx = -1; sx < w; sx++) {
        const X = sx + o + 1;
        if (X < 0 || X >= dst.w) continue;
        // Between two samples, so slow movement does not step
        const p = sy * w + sx, a1 = sx >= 0 ? T.a[p] * f : 0, a2 = sx + 1 < w ? T.a[p + 1] * g : 0, a = a1 + a2;
        if (a < 0.02) continue;
        const k1 = a1 / a * dim, k2 = a2 / a * dim, q = p + 1;
        put(dst, Y * dst.w + X, (a1 ? T.r[p] * k1 : 0) + (a2 ? T.r[q] * k2 : 0), (a1 ? T.g[p] * k1 : 0) + (a2 ? T.g[q] * k2 : 0), (a1 ? T.b[p] * k1 : 0) + (a2 ? T.b[q] * k2 : 0), a);
        if (X < dst.x0) dst.x0 = X; if (X > dst.x1) dst.x1 = X;
      }
      if (Y < dst.y0) dst.y0 = Y; if (Y > dst.y1) dst.y1 = Y;
    }
  }

  /* ---------- Piles ---------- */

  // Snow never fills up to a ruler: every surface has its own uneven limit
  class Drifts extends Accumulation {
    cap(s, i) {
      if (!s.form) s.form = Float32Array.from({ length: s.n }, (_, c) => clamp(0.74 + 0.42 * noise2((s.x0 + c) * 0.043, s.y + 0.3) + 0.14 * noise2((s.x0 + c) * 0.13, s.y + 4.1), 0.36, 1));
      return super.cap(s, i) * s.form[i];
    }
  }

  /* The accumulated snow in the light of the scene: a bright crest, blue
     depth, slopes that face the moon lighter than those that turn away. */
  function drawPiles(fb, t, S) {
    const A = S.acc, c3 = [0, 0, 0], ramp = fb.ramp('snow');
    for (const s of A.surfaces) {
      const up = s.card ? 1.2 : 1;                                     // the card casts a shadow around itself
      for (let i = 0; i < s.n; i++) {
        const h = s.h[i]; if (h < 0.05) continue;
        const c = s.x0 + i, top = s.y - h, l = Math.max(0, i - 6), r = Math.min(s.n - 1, i + 6), slope = (s.h[r] - s.h[l]) / (r - l + 1e-6);
        const lit = clamp(0.80 + slope * 1.1 + noise2(c * 0.09, 3) * 0.10, 0.35, 1);
        for (let q = Math.max(0, Math.floor(top)); q < Math.min(fb.rows, s.y); q++) {
          const cover = clamp(q + 1 - top, 0, 1), d = q + 0.5 - top, k = q * fb.cols + c, n = hash2(c, q);
          snowTone(clamp(lit - 0.13 * Math.max(0, d) + (n - 0.5) * 0.07 + noise2(c * 0.12, q * 0.7) * 0.05, 0.1, 1), c3);
          const R = c3[0] * up, Gr = c3[1] * up, B = c3[2] * up;
          if (cover < 0.95) { const e = Math.round(cover * 8); if (e > 0) fb.ink(k, CREST[e - 1], R, Gr, B, 1, 0.05); continue; }
          fb.back(k, R * 0.92, Gr * 0.92, B * 0.94);
          fb.ink(k, ramp[((clamp(0.95 - d * 0.10, 0.4, 1) * 63) | 0) * 4 + ((n * 4) | 0)], R * 1.1, Gr * 1.1, B * 1.08, 0.8, 0);
          if (n < 0.02 && d < 4) { const tw = noise2(n * 9000, t * 0.8); if (tw > 0.35) fb.ink(k, G['*'], 1, 1, 1, 1, tw); }
        }
      }
    }
    for (const q of A.grains) {
      if (q.m <= 0) continue;
      const c = Math.round(q.x), r = Math.round(q.y);
      if (fb.inside(c, r)) fb.ink(r * fb.cols + c, q.s > 0.86 ? G['*'] : q.s > 0.62 ? G['•'] : q.s > 0.3 ? G['·'] : G['.'], 0.86, 0.94, 1, 0.55 + 0.45 * q.s, 0.3 * q.s, FRONT);
    }
  }

  /* ---------- The near bank ---------- */

  function paintBank(S, P) {
    let top = 1e9;
    for (let x = 0; x < S.cols; x += 2) top = Math.min(top, P.bank(x));
    const row0 = Math.max(0, Math.floor(top / S.aspect) - 6), rows = S.rows - row0, B = new SubBuffer(S.cols, rows, S.atlas);
    const ky = 3 / S.aspect, k = P.k, y0 = row0 * S.aspect, c = [0, 0, 0], H = P.heart;
    const bump = (x, y) => fbm2(x * 0.016 / k, y * 0.034 / k + 20, 3) * 13 + noise2(x * 0.07 / k + 3, y * 0.17 / k) * 0.7;
    for (let sx = 0; sx < B.w; sx++) {
      const x = sx / 2, edge = P.bank(x);
      for (let sy = Math.max(0, Math.floor((edge - y0) * ky)); sy < B.h; sy++) {
        const y = (sy + 0.5) / ky + y0, n = bump(x, y), dx = bump(x + 1, y) - n, dy = bump(x, y + 1) - n, d = (y - edge) / (22 * k);
        // The tree throws a long soft shadow to the right
        const tx = (x - P.tree.x - (y - P.tree.y) * 1.2) / (17 * k), ty = (y - P.tree.y - 3 * k) / (6 * k);
        const shade = 0.42 * smooth(1.25, 0.3, Math.hypot(tx, ty) + noise2(x * 0.18 / k, y * 0.3 / k) * 0.3);
        let l = 0.66 + dx * 0.52 - dy * 0.24 + 0.26 * smooth(0.2, 0, d) - 0.20 * clamp(d, 0, 1.4) - shade + noise2(x * 0.5, y * 1.1) * 0.05;
        if (!P.wide) l -= 0.3 * smooth(P.h, P.h + 14, y);                                   // behind the card on a phone: calm for the text
        if (H) { const e = smooth(1.25, 0.7, Math.hypot((x - H.x) / (H.w * 0.5), (y - H.y) / (H.h * 0.5))); if (e > 0) l = lerp(l, 0.86, 0.85 * e); }       // smoothed by hand first
        l = clamp(lerp(l, Math.round(l * 7) / 7, 0.3), 0.12, 1);
        snowTone(l, c);
        put(B, sy * B.w + sx, c[0], c[1], c[2], clamp((y - edge) * ky + 0.5, 0, 1));
      }
    }
    // Boulders along the water, each with its cap of snow
    const stones = [[0.10, 4.2], [0.165, 2.6], [0.47, 3.4], [0.505, 2.2], [0.585, 2.8], [0.955, 4.6], [-0.3, 5]];
    for (const [u, size] of stones) {
      if (P.bench.on && Math.abs(P.X(u) - P.bench.x) < P.bench.half * 1.5 + size * k * 2) continue;       // the two sit here
      if (H && Math.abs(P.X(u) - H.x) < H.w * 0.5 + size * k * 2 && P.bank(P.X(u)) + size * k * 1.7 > H.y - H.h * 0.5) continue;
      const px = P.X(u), r = size * k * 1.25, py = P.bank(px) + 0.5 * k;
      for (let sy = Math.floor((py - r * 1.3 - y0) * ky); sy <= (py + r - y0) * ky; sy++) for (let sx = Math.floor((px - r * 1.7) * 2); sx <= (px + r * 1.7) * 2; sx++) {
        if (sx < 0 || sy < 0 || sx >= B.w || sy >= B.h) continue;
        const X = sx / 2 + 0.25, Y = (sy + 0.5) / ky + y0, dx = (X - px) / (r * 1.15), dy = (Y - py) / r;
        const d = Math.hypot(dx, dy) + noise2(X * 0.3 / k + u * 40, Y * 0.4 / k) * 0.14;
        const foot = 0.42 + noise2(X * 0.22 / k, u * 7) * 0.2 - dx * dx * 0.3 - dy;
        if (d > 1 || foot < 0) continue;
        const l = Math.round(clamp(0.42 - dx * 0.6 - dy * 0.25 + noise2(X * 0.35, Y * 0.5) * 0.3, 0, 1) * 4) / 4;
        const sn = smooth(-0.12, -0.36, dy + noise2(X * 0.4 / k, u * 9) * 0.22);
        snowTone(clamp(0.72 - dx * 0.35, 0, 1), c);
        put(B, sy * B.w + sx, lerp(0.09 + 0.36 * l, c[0], sn), lerp(0.08 + 0.36 * l, c[1], sn), lerp(0.2 + 0.46 * l, c[2], sn), clamp(Math.min((1 - d) * 6, foot * r * 2), 0, 1));
      }
    }
    if (H) S.beat = { t: -1, cells: heartCells(S, writeHeart(B, H, y0, ky), H) };
    const fb = new FrameBuffer(S.cols, rows, S.atlas);
    whole(B).resolve(fb, 0, 0, { ramp: 'snow', fill: 0.9, ink: 1.1, grain: 0.16 });
    // Fewer characters where something is to be read
    if (H) for (let r = Math.max(0, Math.floor((H.y - H.h * 0.6) / S.aspect) - row0); r < Math.min(rows, (H.y + H.h * 0.6) / S.aspect - row0); r++) for (let q = Math.max(0, Math.floor(H.x - H.w * 0.6)); q < Math.min(S.cols, H.x + H.w * 0.6); q++) {
      fb.ia[r * S.cols + q] *= 1 - 0.55 * smooth(1.2, 0.85, Math.hypot((q + 0.5 - H.x) / (H.w * 0.5), ((r + row0 + 0.5) * S.aspect - H.y) / (H.h * 0.5)));
    }
    return new Slab(loosen(fb), row0);
  }

  /* J + C in a heart, written with a stick. The heart is one stroke that starts
     in the dip and runs a little past its own beginning. Furrows are cut into
     the snow: dark on the side that turns from the moon, with a bright edge
     thrown up on the other. */
  function writeHeart(B, H, y0, ky) {
    const ux = H.w / 33, uy = H.h / 28, X = x => H.x + x * ux, Y = y => H.y - (y + 2.4) * uy, lines = [];
    const line = (w, pts) => lines.push({ w, p: pts.map(p => [X(p[0]) + noise2(p[0] * 0.5, p[1] * 0.5 + 60) * 0.35, Y(p[1]) + noise2(p[0] * 0.5 + 40, p[1] * 0.5) * 0.3]) });
    const outer = Math.max(0.74, 0.044 * H.h), inner = Math.max(0.68, 0.044 * H.h), heart = [], C = [];
    for (let e = 0.05; e < Math.PI * 2 + 0.16; e += 0.09) { const s = Math.sin(e); heart.push([16 * Math.sign(s) * Math.pow(Math.abs(s), 2.4), 13 * Math.cos(e) - 4.1 * Math.cos(2 * e) - 1.7 * Math.cos(3 * e) - 0.8 * Math.cos(4 * e) + (e > 6.1 ? (e - 6.1) * 5 : 0)]); }
    line(outer, heart);
    line(inner, [[-10, 5.7], [-5, 6]]);
    line(inner, [[-6.4, 5.8], [-6.3, 1.4], [-6.4, -2.2], [-7.1, -3.9], [-8.5, -4.5], [-9.9, -3.7], [-10.5, -1.9]]);
    line(inner * 0.9, [[-2.1, -0.9], [2.1, -0.7]]); line(inner * 0.9, [[0.1, 1.9], [0, -3.5]]);
    for (let e = 0.78; e < 5.6; e += 0.3) C.push([8.2 + 3.2 * Math.cos(e), 0.6 + 5.2 * Math.sin(e)]);
    line(inner, C);
    // How far from the nearest stroke, in widths of that stroke
    const away = (x, y) => {
      let best = 99;
      for (const l of lines) for (let i = 1; i < l.p.length; i++) {
        const [ax, ay] = l.p[i - 1], bx = l.p[i][0] - ax, by = l.p[i][1] - ay, t = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by), 0, 1), d = Math.hypot(x - ax - bx * t, y - ay - by * t) / l.w;
        if (d < best) best = d;
      }
      return best;
    }, depth = (x, y) => smooth(1.25, 0.55, away(x, y));
    const o = 0.95 * inner;
    for (let sy = Math.max(0, Math.floor((H.y - H.h * 0.56 - y0) * ky)); sy < Math.min(B.h, (H.y + H.h * 0.6 - y0) * ky); sy++) for (let sx = Math.max(0, Math.floor((H.x - H.w * 0.55) * 2)); sx < Math.min(B.w, (H.x + H.w * 0.56) * 2); sx++) {
      const x = sx / 2 + 0.25, y = (sy + 0.5) / ky + y0, i = sy * B.w + sx;
      if (B.a[i] < 0.9) continue;
      const d = depth(x, y), lit = Math.max(0, depth(x - o, y - o) - d);
      if (lit > 0.02) put(B, i, 0.86, 0.94, 1, 0.85 * lit);
      if (d > 0.02) put(B, i, 0.10, 0.13, 0.41, 0.96 * d);
    }
    return away;
  }

  /* Touched, it beats: the furrows fill with rosy light, lub-dub, and the snow
     around them takes some of it. Worked out once: how much of the stroke and of
     its shine each half of a cell gets. */
  function heartCells(S, away, H) {
    const a = S.aspect, list = [], reach = 0.3 * H.h;
    for (let r = Math.max(0, Math.floor((H.y - H.h * 0.5 - reach) / a)); r < Math.min(S.rows, (H.y + H.h * 0.5 + reach) / a); r++) for (let c = Math.max(0, Math.floor(H.x - H.w * 0.5 - reach)); c < Math.min(S.cols, H.x + H.w * 0.5 + reach); c++) {
      const x = c + 0.5, u = away(x, (r + 0.25) * a), l = away(x, (r + 0.75) * a), line = d => smooth(1.5, 0.5, d), w = 0.044 * H.h, d = Math.min(u, l) * Math.max(0.7, w);
      const shine = Math.exp(-d * d / (0.012 * H.h * H.h + 2)), v = Math.hypot((x - H.x) / H.w, ((r + 0.5) * a - H.y) / H.h) * 2;
      if (shine > 0.02 || v < 1.1) list.push({ i: r * S.cols + c, u: line(u), l: line(l), shine, v });
    }
    return list;
  }
  const BEAT = 0.98, BEATS = 5;
  // Two knocks, the second one softer, each quick to come and slow to go
  const knock = (t, k) => t < 0 ? 0 : t < 0.07 ? smooth(0, 0.07, t) : Math.exp(-(t - 0.07) * k);
  function drawBeat(fb, S) {
    const Q = S.beat, t = Q ? Q.t : -1; if (t < 0) return;
    const p = t % BEAT, on = t < BEAT * BEATS, last = on ? 0 : t - BEAT * BEATS;
    const lub = on ? Math.max(knock(p, 6.5), 0.72 * knock(p - 0.27, 5)) : 0, warm = 0.42 * smooth(0, 0.25, t) * (1 - smooth(0, 1.6, last)), k = Math.max(warm, lub), ring = on ? p * 2.6 : 9;
    for (const q of Q.cells) {
      const near = Math.max(q.u, q.l), wave = Math.exp(-Math.pow((q.v - ring) * 4, 2)) * Math.exp(-p * 3) * 0.3, glow = q.shine * (0.16 * warm + 0.3 * lub) + (q.v < 1.1 ? 0.1 * lub * (1.1 - q.v) : 0) + wave;
      if (glow > 0.01) fb.light(q.i, 1, 0.3, 0.42, glow);
      if (near < 0.03 || k < 0.02) continue;
      const g = 0.2 + 0.2 * lub, b = 0.36 + 0.16 * lub, e = Math.min(1, k * 1.25);
      fb.halves(q.i, 1, g, b, q.u * e, 1, g, b, q.l * e);
      if (fb.gl[q.i]) fb.ia[q.i] *= 1 - 0.8 * near * e;
      fb.glow[q.i] = Math.max(fb.glow[q.i], near * (0.2 * warm + 0.55 * lub));
    }
  }

  /* The bench, seen from behind like the two on it, a little from above. It
     comes in two parts, because they sit between them: seat and front legs
     are farther away than their backs, the backrest is nearer.
     Units: his height = 28, the ground at y = 0. */
  function makeBench(S, P) {
    const Q = P.bench, s = Q.s / 28, w = 12.8, cols = Math.ceil((w * 2 + 5) * s), rows = Math.ceil(14 * s / S.aspect) + 2, down = 2;
    const rail = Math.round(9.2 * s / S.aspect), top = -rail * S.aspect / s;                  // the top rail lies on a row: real snow settles on it (S.acc)
    const part = draw => loosen(S.paint(cols, rows, c => { c.translate(cols / 2, (rows - down) * S.aspect); c.scale(s, s); c.lineCap = 'butt'; draw(c); }, { ramp: 'bark', fill: 0.95, ink: 1.03, grain: 0.1 }));
    const box = (c, x0, y0, x1, y1, col) => { c.fillStyle = col; c.fillRect(x0, y0, x1 - x0, y1 - y0); };
    const seat = part(c => {
      for (const x of [-w + 2.2, w - 2.2]) box(c, x - 0.5, -6, x + 0.5, -1.2, '#1a1226');
      box(c, -w + 0.4, -6.6, w - 0.4, -4.6, '#3a2a44');
      // Snow that nobody sits on
      c.fillStyle = '#a9bdf0';
      for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * w, -6.2); c.quadraticCurveTo(d * (w - 0.3), -7.6, d * (w - 2.4), -7.4); c.quadraticCurveTo(d * (w - 4.6), -7.3, d * (w - 5.6), -6.2); c.fill(); }
    });
    for (let i = 0; i < seat.n; i++) seat.ia[i] *= 0.5;
    const back = part(c => {
      for (const x of [-w + 1.4, w - 1.4]) { box(c, x - 0.75, top, x + 0.75, 0.4, '#241828'); box(c, x - 0.75, top, x - 0.2, 0.4, '#75648a'); }      // posts, moonlit on the left
      // Two rails with a gap: coats and lake show through
      for (const y of [top, top + 3.15]) { box(c, -w, y, w, y + 1.6, '#4b3650'); box(c, -w, y, w, y + 0.55, '#84719a'); box(c, -w, y + 1.15, w, y + 1.6, '#291c34'); }
      for (const x of [-w + 1.4, w - 1.4]) { c.fillStyle = '#8ba0de'; c.beginPath(); c.ellipse(x, 0.7, 2.6, 0.8, 0, 0, 7); c.fill(); }        // drifts at its feet
    });
    return { seat, back, col: Math.round(Q.x - cols / 2), row: Math.round(Q.y / S.aspect) - (rows - down), rail: Math.round(Q.y / S.aspect) - rail, x0: Math.round(Q.x - w * s), x1: Math.round(Q.x + w * s) };
  }

  /* A young bare tree beside the bench. Its branches lean over the two and
     carry a line of snow along the top. Painted once, then bent by the wind
     like the others. */
  function makeSapling(S, tall, seed) {
    const R = Noise.rng(seed), T = S.painter(Math.ceil(tall * 1.15), Math.ceil(tall * 1.06 / S.aspect)), limbs = [];
    const cx = T.cols * 0.6, base = T.rows * S.aspect - 0.6;
    const grow = (x, y, a, len, w, n) => {
      const pts = [[x, y]], steps = 7;
      for (let i = 0; i < steps; i++) { a += (R() - 0.5) * 0.24 + (n ? -Math.sin(a) * 0.055 : -0.02); x += Math.sin(a) * len / steps; y -= Math.cos(a) * len / steps; pts.push([x, y]); }
      limbs.push({ pts, w });
      if (n > 2) return;
      const kids = [5, 3, 1][n];
      for (let i = 0; i < kids; i++) {
        const q = pts[Math.min(steps, Math.round((n ? 0.3 : 0.47) * steps + (i + R() * 0.6) / kids * steps * (n ? 0.7 : 0.53)))], side = (i & 1 ? 1 : -1) * (n ? 1 : -1);
        // More of it on the side of the bench
        const l = len * (n ? 0.42 + 0.2 * R() : side < 0 ? 0.40 + 0.12 * R() : 0.30 + 0.10 * R()) * (1 - i * 0.045);
        grow(q[0], q[1], a * 0.3 + side * (0.72 + 0.4 * R()), l, w * 0.52, n + 1);
      }
    };
    grow(cx, base, -0.1, tall * 0.9, tall * 0.03, 0);
    T.paint(c => {
      c.lineCap = c.lineJoin = 'round';
      const run = (l, dx, dy, w, col) => { c.strokeStyle = col; for (let i = 1; i < l.pts.length; i++) { const p = l.pts[i - 1], q = l.pts[i]; c.lineWidth = Math.max(0.42, w * (1 - 0.62 * i / l.pts.length)); c.beginPath(); c.moveTo(p[0] + dx, p[1] + dy); c.lineTo(q[0] + dx, q[1] + dy); c.stroke(); } };
      for (const l of limbs) run(l, 0, 0, l.w * 1.9, '#1c1530');
      for (const l of limbs) if (l.w > tall * 0.012) run(l, -l.w * 0.45, 0, l.w * 0.6, '#5f5a86');      // moonlit bark
      for (const l of limbs) for (let i = 1; i < l.pts.length; i++) {
        const p = l.pts[i - 1], q = l.pts[i], flat = Math.abs(q[0] - p[0]) / (Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.01);
        if (flat < 0.5) continue;
        c.strokeStyle = '#dbe7ff'; c.lineWidth = 0.45 + 0.5 * (flat - 0.5) * 2 * (1 - i / 12); c.beginPath(); c.moveTo(p[0], p[1] - 0.45 - l.w * 0.6); c.lineTo(q[0], q[1] - 0.4 - l.w * 0.4); c.stroke();
      }
    });
    const B = T.sub; B.ax = cx; B.ay = base; B.tall = tall;
    return whole(B);
  }

  /* ========================================
     SETUP
     ======================================== */

  const CREST = Array.from('▁▂▃▄▅▆▇█').map(glyph);
  const FLAKE = Array.from('❄✻❅✼❆*').map(glyph), DUST = Array.from('·•∙').map(glyph), BITS = Array.from('*✻•°').map(glyph);
  const G = {}; for (const ch of "'·.•°*|!:;~-=_❄❅✻✦█▀▄─╱╲│▁░") G[ch] = glyph(ch);

  function setup(S) {
    const P = S.P = plan(S), k = P.k, R = S.rand;

    /* --- Land --- */
    const B = new SubBuffer(S.cols, S.rows, S.atlas);
    paintPeaks(B, P);
    paintFoothills(B, P);
    paintCliffs(B, P);
    paintValley(B, P);
    paintIce(B, P);
    setupPines(S, P);
    for (const p of S.pines) if (p.still) plant(B, p.T, p.x, p.y, 0, 0, p.dim);
    S.pines = S.pines.filter(p => !p.still);
    paintCabin(S, B, P);
    const land = new FrameBuffer(S.cols, S.rows, S.atlas);
    whole(B).resolve(land, 0, 0, { ramp: 'rock', fill: 0.88, ink: 1.16, grain: 0.12 });
    recede(land, B); loosen(land);
    S.land = new Slab(land);
    // The sky is only painted where the land leaves it open
    S.open = new Uint8Array(land.n); for (let i = 0; i < land.n; i++) S.open[i] = land.cov[i] > 0.99 && land.lov[i] > 0.99 ? 0 : 1;
    S.bank = paintBank(S, P);
    if (P.bench.on) { setupPair(S, P); S.yard = 'nieve'; S.pets = WOL.cameos(S, pets); }
    setupSky(S, P);
    setupWater(S, P);
    setupWoods(S, P);
    setupLake(S, P);

    /* --- Falling snow --- */
    S.snow = makeSnow(S).fill(Math.round(250 * S.cols * S.rows / 23100));
    S.bits = makeBits(S);

    /* --- Piles --- */
    S.acc = new Drifts(S, { repose: 0.26, soften: 0.16, radius: 10 });
    S.floor = S.acc.surface({ y: S.rows, max: Math.round(clamp(S.rows * 0.072, 4, 8)) });
    for (let i = 0; i < S.floor.n; i++) {
      S.floor.h[i] = 1.9 + 1.9 * fbm2(i * 0.022, 5.5, 3);
    }
    S.ledge = null;
    if (S.couple) {
      const A = S.benchArt, q = S.acc.surface({ x0: A.x0, x1: A.x1, y: A.rail, max: 1.05, taper: 2 });
      for (let i = 0; i < q.n; i++) q.h[i] = S.acc.cap(q, i) * (0.72 + 0.2 * noise2(i * 0.21, 6.6));
    }

    /* --- Things that come and go --- */
    S.santa = { on: false, next: 2.2, dir: 1, runs: 0, gifts: [], arts: null };
    S.giftArt = new Map();
    S.meteor = { on: false, next: 9 + R() * 14 };
    S.storm = { level: 0, want: 0, left: 0, next: 130 + R() * 120, dir: 1 };
    S.frost = { card: null };
    S.mood.night = 1;
    setupHearth(S); setStone(S);
    S.haze = new Field(S.cols, S.rows, 6, 3);
  }

  /* ---------- Sky ---------- */

  function setupSky(S, P) {
    const rows = S.skyRows = Math.min(S.rows, Math.ceil(P.Y(0.66) / S.aspect)), n = S.cols * rows, M = P.moon;
    const A = S.skyBase = new Float32Array(n * 6), full = P.Y(0.62);
    for (let r = 0, k = 0; r < rows; r++) for (let c = 0; c < S.cols; c++) for (let q = 0; q < 2; q++, k += 3) {
      const y = (r + 0.25 + q * 0.5) * S.aspect, j = SKY.index(Math.pow(y / full, 0.92));
      const d = Math.hypot(c + 0.5 - M.x, y - M.y) / M.r;
      const halo = 0.40 * Math.exp(-(d - 1) * 0.62) + 0.20 * Math.exp(-d * 0.17);
      const veil = Math.max(0, fbm2(c * 0.012, y * 0.045 + 3, 4)) * 0.17 * (0.4 + 1.6 * Math.exp(-d * 0.16));   // thin high cloud
      A[k] = SKY.lut[j] + (halo + veil) * 0.50; A[k + 1] = SKY.lut[j + 1] + (halo + veil) * 0.66; A[k + 2] = SKY.lut[j + 2] + (halo + veil) * 0.88;
    }
    // The moon: a lit sphere with soft grey seas
    const cols = Math.ceil(M.r * 2 + 4), rs = Math.ceil((M.r * 2 + 4) / S.aspect), B = new SubBuffer(cols, rs, S.atlas), ky = 3 / S.aspect;
    S.moonAt = [Math.round(M.x - cols / 2), Math.round(M.y / S.aspect - rs / 2)];
    const cx = M.x - S.moonAt[0], cy = M.y - S.moonAt[1] * S.aspect;
    for (let sy = 0; sy < B.h; sy++) for (let sx = 0; sx < B.w; sx++) {
      const x = (sx / 2 + 0.25 - cx) / M.r, y = ((sy + 0.5) / ky - cy) / M.r, d = Math.hypot(x, y);
      if (d > 1.08) continue;
      const z = Math.sqrt(Math.max(0, 1 - d * d));
      const sea = smooth(0.02, 0.42, fbm2(x * 1.5 + 4.2, y * 1.5 + 1.3, 3)) * 0.24 + Math.max(0, noise2(x * 4.5, y * 4.5)) * 0.07;
      const l = clamp((0.80 + 0.26 * z - 0.10 * x - 0.06 * y) - sea, 0, 1.06);
      put(B, sy * B.w + sx, MOON[0] * l * 0.99, MOON[1] * l, Math.min(1, MOON[2] * (l * 0.92 + 0.10)), clamp((1.04 - d) * M.r * 1.4, 0, 1));
    }
    S.moonFb = new FrameBuffer(cols, rs, S.atlas);
    whole(B).resolve(S.moonFb, 0, 0, { ramp: 'cloud', fill: 0.96, ink: 1.04, glow: 0.42, grain: 0.3 }); loosen(S.moonFb);

    // Stars: few, calm, slower than the ones in the star themes
    S.stars = [];
    for (let i = 0, want = Math.round(n / 52); i < want; i++) {
      const c = (S.rand() * S.cols) | 0, r = Math.floor(Math.pow(S.rand(), 1.35) * rows * 0.8), d = Math.hypot(c - M.x, r * S.aspect - M.y);
      if (d < M.r * 2.2) continue;
      const big = S.rand();
      S.stars.push({ i: r * S.cols + c, m: big > 0.965 ? 1 : big > 0.8 ? 0.62 : 0.22 + 0.25 * S.rand(), g: big > 0.965 ? glyph('✦') : big > 0.8 ? glyph('+') : big > 0.45 ? glyph('·') : glyph('.'),
        s: S.rand() * 100, v: 0.16 + 0.3 * S.rand(), c: Color.palettes.stars[(S.rand() * 6) | 0], y: r / rows });
    }
    S.skyFb = new FrameBuffer(S.cols, S.rows, S.atlas); S.skyClock = { next: 0 };
    S.sky = new Slab(S.skyFb, 0, i => i < n && S.open[i] === 1);
    S.curtain = Array.from({ length: 3 }, () => ({ y: new Float32Array(S.cols), a: new Float32Array(S.cols), len: new Float32Array(S.cols) }));
    S.fall0 = new Float32Array(257); for (let i = 0; i <= 256; i++) S.fall0[i] = Math.exp(-i / 256 * 3.6) * (1 - i / 256);
  }

  /* Northern lights: folded curtains. Every column has a foot, a height and a
     strength; fast noise along x makes the vertical rays. */
  function drawSky(fb, t, S) {
    if (turn(S, S.skyClock, 13)) { S.skyFb.gl.fill(0); S.skyFb.ia.fill(0); S.skyFb.glow.fill(0); paintSky(S.skyFb, t, S); }
    S.sky.draw(fb);
  }

  function paintSky(fb, t, S) {
    const P = S.P, { cols, aspect, skyRows: rows, skyBase: A } = S, calm = 1 - 0.85 * S.storm.level;
    const swell = (1 + 0.35 * S.music.level) * (S.pov ? S.veil : 1);
    S.curtain.forEach((q, n) => {
      const drift = t * (0.016 + n * 0.007) * (n === 1 ? -1 : 1), foot = P.Y([0.255, 0.19, 0.115][n]);
      for (let c = 0; c < cols; c++) {
        const x = c / P.k, fold = noise2(x * 0.011 + n * 9 + drift, t * 0.021 + n * 4);
        q.y[c] = foot + (fold * 14 + noise2(x * 0.03 - drift * 2, n * 7 + t * 0.03) * 3.4) * P.k;
        const ray = 0.55 + 0.45 * noise2(x * 0.22 + fold * 5 + drift * 4, t * 0.13 + n * 5) , fine = 0.8 + 0.2 * noise2(x * 0.62 + fold * 9, t * 0.2 + n);
        const band = smooth(-0.42, 0.55, noise2(x * 0.0075 - drift * 1.3 + n * 21, t * 0.017 + n * 2));
        q.a[c] = band * ray * fine * [0.74, 0.58, 0.46][n] * calm * swell;
        q.len[c] = (28 + 30 * ray + 10 * fold) * P.k;
      }
    });
    const E = S.fall0, C = AURORA.lut;
    for (let r = 0, i = 0, k = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++, k += 6) {
      if (!S.open[i]) continue;
      let r1 = 0, g1 = 0, b1 = 0, r2 = 0, g2 = 0, b2 = 0, sum = 0;
      for (let n = 0; n < 3; n++) {
        const q = S.curtain[n], a = q.a[c];
        if (a < 0.02) continue;
        for (let e = 0; e < 2; e++) {
          const d = q.y[c] - (r + 0.25 + e * 0.5) * aspect;
          // Sharp lower edge, long fade upwards
          let v, h;
          if (d < 0) { if (d < -27) break; const f = 1 + d / 27; v = a * f * f * f * f * (f * f * 0.75 + 0.25); h = 0; }
          else { h = d / q.len[c]; if (h >= 1) continue; v = a * E[(h * 256) | 0]; }
          const m = AURORA.index(h * 1.2); v *= 1 + h * 1.6;
          if (e) { r2 += C[m] * v; g2 += C[m + 1] * v; b2 += C[m + 2] * v; }
          else {
            r1 += C[m] * v; g1 += C[m + 1] * v; b1 += C[m + 2] * v;
            // High up it changes so slowly that both halves can share a value
            if (h > 0.16) { r2 += C[m] * v; g2 += C[m + 1] * v; b2 += C[m + 2] * v; sum += v * 2; break; }
          }
          sum += v;
        }
      }
      fb.br[i] = A[k] + r1; fb.bg[i] = A[k + 1] + g1; fb.bb[i] = A[k + 2] + b1; fb.cov[i] = 1;
      fb.lr[i] = A[k + 3] + r2; fb.lg[i] = A[k + 4] + g2; fb.lb[i] = A[k + 5] + b2; fb.lov[i] = 1;
      const h = hash2(c, r);
      if (sum > 0.07) {
        // Upright strokes, denser where the light is stronger
        const g = sum < 0.16 ? G['·'] : sum < 0.30 ? (h < 0.5 ? G['.'] : G["'"]) : sum < 0.5 ? (h < 0.5 ? G[':'] : G['!']) : G['|'], s = 0.5 + 0.75 * sum;
        fb.ink(i, g, A[k] + (r1 + r2) * s + 0.03, A[k + 1] + (g1 + g2) * s + 0.05, A[k + 2] + (b1 + b2) * s + 0.05, clamp(sum * 1.9, 0, 0.8), 0.16 * sum);
      }
    }
    for (const s of S.stars) {
      const tw = 0.62 + 0.38 * noise2(s.s, t * s.v), a = s.m * tw * tw * 1.5 * calm * calm;
      if (a > 0.05 && S.open[s.i]) fb.ink(s.i, s.g, s.c[0], s.c[1], s.c[2], Math.min(1, a), s.m > 0.5 ? a * 0.55 : 0.1);
    }
    fb.blit(S.moonFb, S.moonAt[0], S.moonAt[1], { alpha: 0.4 + 0.6 * calm, glow: calm });
  }

  /* ---------- Water, mist ---------- */

  function setupWater(S, P) {
    const F = P.fall, col0 = Math.floor(F.x - F.w / 2 - 3), row0 = Math.floor(F.top / S.aspect) - 1;
    const cols = Math.ceil(F.w + 6), rows = Math.ceil(F.foot / S.aspect) - row0 + 1;
    S.water = { col0, row0, cols, rows, sub: new SubBuffer(cols, rows, S.atlas), fb: new FrameBuffer(cols, rows, S.atlas), next: 0 };
    // Travel time from the lip to each row: water speeds up as it falls
    const W = S.water; W.time = new Float32Array(W.sub.h); W.speed = new Float32Array(W.sub.h);
    for (let sy = 0; sy < W.sub.h; sy++) {
      const y = Math.max(0, row0 * S.aspect + (sy + 0.5) * S.aspect / 3 - F.top) / P.k, v = Math.sqrt(64 + 2 * 26 * y);
      W.time[sy] = (v - 8) / 26; W.speed[sy] = v;
    }
    W.strand = new Float32Array(W.sub.w * W.sub.h);
    for (let sy = 0, i = 0; sy < W.sub.h; sy++) for (let sx = 0; sx < W.sub.w; sx++, i++)
      W.strand[i] = noise2((col0 + sx / 2 - F.x) / P.k * 0.85, clamp((row0 + sy / 3) * S.aspect - F.top, 0, 999) / (F.foot - F.top) * 0.8 + 3);
    S.mist = new Field(Math.ceil(F.w * 4.4), 24, 4, 2);
    S.spray = Array.from({ length: 22 }, (_, i) => ({ k: 0, wait: i * 0.09 }));
  }

  function drawWater(fb, t, S) {
    const W = S.water, P = S.P, F = P.fall, B = W.sub;
    if (turn(S, W, 22)) {
      B.clear(); W.fb.clear();
      const x0 = W.col0, y0 = W.row0 * S.aspect, k = P.k;
      for (let sy = 0; sy < B.h; sy++) {
        const y = y0 + (sy + 0.5) * S.aspect / 3, q = clamp((y - F.top) / (F.foot - F.top), 0, 1);
        if (y < F.top - 0.6) continue;
        const e = t - W.time[sy], half = F.w * (0.40 + 0.055 * q);
        let b0 = 0, b1 = noise2((x0 - F.x) / k * 0.3, e * 0.7 + 5);
        for (let sx = 0; sx < B.w; sx++) {
          const x = x0 + sx / 2 + 0.25, d = (x - F.x) / k;
          if ((sx & 7) === 0) { b0 = b1; b1 = noise2((x + 4 - F.x) / k * 0.3, e * 0.7 + 5); }     // broad folds need few samples
          let edge = (half - Math.abs(x - F.x)) / k;
          if (edge < 1.8) edge += noise2(d * 0.5, e * 1.7) * 0.9 + noise2(d * 1.3, e * 3.1) * 0.4;
          if (edge <= -0.2) continue;
          // Strands follow the rock behind and stay; threads fall with the water
          const strand = W.strand[sy * B.w + sx], thread = noise2(d * 1.25, e * 1.7), broad = b0 + (b1 - b0) * (sx & 7) / 8, spark = noise2(d * 2.1 + 9, e * 3.6);
          let l = 0.43 + 0.15 * strand + 0.17 * thread + 0.12 * broad + 0.26 * smooth(0.4, 0.85, spark) - 0.12 * d / (F.w / k);
          l += 0.34 * smooth(0.03, 0, q) + 0.12 * smooth(0.6, 1, q) - 0.2 * smooth(1.6, 0, edge);
          l = clamp(l, 0, 1);
          const i = sy * B.w + sx;
          B.r[i] = 0.18 + 0.36 * l + 0.42 * l * l; B.g[i] = 0.29 + 0.52 * l + 0.17 * l * l; B.b[i] = 0.60 + 0.42 * l;
          B.a[i] = clamp(edge * 0.9 + 0.2, 0, 1) * clamp((y - F.top) * 1.2 + 0.6, 0, 1);
        }
      }
      whole(B).resolve(W.fb, 0, 0, { ramp: 'bark', fill: 0.9, ink: 1.16, grain: 0.3 });
    }
    fb.blit(W.fb, W.col0, W.row0);
  }

  // Cold smoke where the water lands: a slow bloom, brightest at its heart
  function drawMist(fb, t, S) {
    const P = S.P, F = P.fall, k = P.k, a = S.aspect, w = F.w * 1.9, cols = Math.ceil(w * 2), c0 = Math.round(F.x - w), r1 = P.shoreRow + 2, tall = 27 * k, r0 = Math.floor((F.foot - tall) / a);
    if (t >= (S.mistNext || 0)) { S.mistNext = t + 1 / 14; const wx = S.wind.x; S.mist.update((c, r) => noise3(c * 0.055 / k - wx * 0.4 - t * 0.02, r * 0.14 + t * 0.34, t * 0.16) * 0.65 + noise3(c * 0.15 / k, r * 0.3 + t * 0.6, t * 0.3) * 0.35); }
    const ramp = fb.ramp('cloud');
    for (let r = Math.max(0, r0); r < Math.min(fb.rows, r1); r++) for (let c = Math.max(0, c0); c < Math.min(fb.cols, c0 + cols); c++) {
      const dx = (c + 0.5 - F.x - S.wind.x * 5 * (r1 - r) / 10) / (w * 0.72), n = S.mist.at(c - c0, r - r0), n2 = S.mist.at(c - c0, r - r0 + 0.5);
      const dy = Math.max(0, F.foot - (r + 0.25) * a) / (tall * 0.62), dy2 = Math.max(0, F.foot - (r + 0.75) * a) / (tall * 0.62), gx = Math.exp(-dx * dx * 1.5);
      const round = 1.2 + 1.8 * dx * dx, v = clamp(gx * Math.exp(-dy * dy * round) * (0.9 + 0.8 * n), 0, 0.92), v2 = clamp(gx * Math.exp(-dy2 * dy2 * round) * (0.9 + 0.8 * n2), 0, 0.92);
      if (v + v2 < 0.03) continue;
      const i = r * fb.cols + c, l = clamp(0.34 + 0.55 * v + n * 0.35, 0, 1);
      const R = 0.34 + 0.40 * l, Gr = 0.46 + 0.36 * l, B = 0.76 + 0.20 * l;
      fb.halves(i, R, Gr, B, v, R, Gr, B, v2);
      if (v > 0.12) fb.ink(i, ramp[((clamp(0.25 + l * 0.7, 0, 1) * 63) | 0) * 4 + ((hash2(c, r) * 4) | 0)], R * 1.12, Gr * 1.12, B * 1.1, v * 0.8, 0);
    }
    // Drops thrown out of the bloom
    for (const p of S.spray) {
      if (p.k <= 0) {
        if ((p.wait -= S.dt) > 0) continue;
        p.wait = S.rand() * 0.5; p.x = F.x + (S.rand() - 0.5) * F.w * 0.9; p.y = F.foot / a - S.rand() * 1.5; p.vx = (S.rand() - 0.5) * 15 * k; p.vy = -(5 + S.rand() * 9) * k;
        p.k = 1; p.life = 0.6 + S.rand() * 0.8;
      }
      p.k -= S.dt / p.life; p.vy += 15 * k * S.dt; p.x += (p.vx + S.wind.x * 6) * S.dt; p.y += p.vy * S.dt;
      const c = Math.round(p.x), r = Math.round(p.y);
      if (p.k > 0 && fb.inside(c, r) && r < P.shoreRow + 1) fb.ink(r * fb.cols + c, p.k > 0.5 ? G['•'] : G['·'], 0.92, 0.97, 1, p.k * 0.85, 0.15);
    }
  }

  /* ---------- Woods ---------- */

  function setupPines(S, P) {
    const k = P.k, R = S.rand, kinds = [];
    const kind = (h, dark) => { const T = makePine(S, h, Math.floor(R() * 900), dark); kinds.push(T); return T; };
    const small = [0, 1, 2].map(() => kind((11 + R() * 3) * k, 0.4)), mid = [0, 1, 2, 3].map(() => kind((17 + R() * 5) * k, 0.22)), big = [0, 1, 2].map(() => kind((25 + R() * 5) * k, 0.05));
    S.pines = [];
    const add = (list, u, dv, dim) => S.pines.push({ T: list[(R() * list.length) | 0], x: P.X(u), y: P.shore - dv * k, dim, s: R() * 90 });
    // Behind the cabin, thick; then a few by the water; clear in front of the fall
    for (let i = 0; i < 15; i++) add(small, -0.02 + i * 0.034 + R() * 0.02, 7.5 + R() * 2.5, 0.62);
    for (let i = 0; i < 10; i++) add(mid, 0.0 + i * 0.05 + R() * 0.03, 4.8 + R() * 2.6, 0.8);
    [0.175, 0.225, 0.455, 0.485].forEach(u => add(big, u + R() * 0.01, 2.6 + R(), 1));
    [0.70, 0.735, 0.775].forEach(u => add(mid, u, 4 + R() * 2, 0.86));
    [0.72, 0.79].forEach(u => add(big, u, 2.4, 0.95));
    // Those behind the cabin are part of the land; none stand in front of it
    const cx = P.cabin.x, cs = P.cabin.s;
    for (const p of S.pines) { const r = p.T.cols / 2; p.near = p.x + r > cx - (opened('cocina') ? 24 : 14) * cs && p.x - r < cx + (opened('bano') ? 25 : 18) * cs; p.still = p.near && p.y < P.shore - 5.5 * k; }
    S.pines = S.pines.filter(p => p.still || !p.near).sort((a, b) => a.y - b.y);
  }

  function setupWoods(S, P) {
    const k = P.k;
    const row0 = Math.floor((P.shore - 44 * k) / S.aspect), col0 = Math.floor(P.X(-0.05)), col1 = Math.min(S.cols, Math.ceil(P.X(0.86)));
    const rows = P.shoreRow - row0 + 1;
    S.woods = { row0, col0: Math.max(0, col0), rows, cols: col1 - Math.max(0, col0) };
    S.woods.sub = new SubBuffer(S.woods.cols, rows, S.atlas); S.woods.fb = new FrameBuffer(S.woods.cols, rows, S.atlas); S.woods.next = 0;

    // The near tree has its own buffer and stands in front of the lake
    const T = makeBigTree(S, P.tree.h, 41), Q = S.near = { T, next: 0 };
    Q.col0 = Math.floor(P.tree.x - T.cols / 2 - 6); Q.cols = T.cols + 12; Q.row0 = Math.floor((P.tree.y - T.tall * 1.05) / S.aspect); Q.rows = T.rows + 2;
    Q.sub = new SubBuffer(Q.cols, Q.rows, S.atlas); Q.fb = new FrameBuffer(Q.cols, Q.rows, S.atlas);
    // And a tall fir closes the picture on the other side
    const V = makePine(S, 62 * k, 77, 0.3), q = S.side = { T: V, x: P.X(P.wide ? 0.055 : 0.03), y: P.Y(P.wide ? 0.90 : 0.945), next: 0 };
    q.col0 = Math.floor(q.x - V.cols / 2 - 5); q.cols = V.cols + 10; q.row0 = Math.floor((q.y - V.tall - 2) / S.aspect); q.rows = V.rows + 2;
    q.sub = new SubBuffer(q.cols, q.rows, S.atlas); q.fb = new FrameBuffer(q.cols, q.rows, S.atlas);
  }

  // How far a treetop is pushed: gust plus its own slow noise
  const sway = (S, x, seed, t, size) => (S.wind.x * 1.5 + noise2(x * 0.012 - t * 0.32, t * 0.21) * 0.55 + noise2(seed, t * 0.55) * 0.35) * size;

  function drawWoods(fb, t, S) {
    const W = S.woods, y0 = W.row0 * S.aspect;
    if (turn(S, W, 18)) {
      W.sub.clear(); W.fb.clear();
      for (const p of S.pines) plant(W.sub, p.T, p.x - W.col0, p.y - y0, sway(S, p.x, p.s, t, p.T.tall * 0.075), t + p.s, p.dim);
      W.sub.resolve(W.fb, 0, 0, { ramp: 'foliage', fill: 0.86, ink: 1.2, grain: 0.14, fog: HAZE, fogAmount: 0.12 }); loosen(W.fb);
    }
    fb.blit(W.fb, W.col0, W.row0);
  }

  function drawNear(fb, t, S) {
    const P = S.P, N = S.near, V = S.side;
    if (turn(S, N, 15)) {
      N.sub.clear(); N.fb.clear();
      plant(N.sub, N.T, P.tree.x - N.col0, P.tree.y - N.row0 * S.aspect, sway(S, P.tree.x, 3, t, 2.4 * P.k), t, 1);
      N.sub.resolve(N.fb, 0, 0, { ramp: 'foliage', fill: 0.9, ink: 1.14, grain: 0.12 }); loosen(N.fb);
    }
    if (turn(S, V, 15)) {
      V.sub.clear(); V.fb.clear();
      plant(V.sub, V.T, V.x - V.col0, V.y - V.row0 * S.aspect, sway(S, V.x, 8, t, 3.4 * P.k), t, 0.8);
      V.sub.resolve(V.fb, 0, 0, { ramp: 'foliage', fill: 0.88, ink: 1.2, grain: 0.12 }); loosen(V.fb);
    }
    fb.blit(V.fb, V.col0, V.row0);
    S.bank.draw(fb); drawBeat(fb, S);
    fb.blit(N.fb, N.col0, N.row0);
  }

  /* ---------- Cabin light and smoke ---------- */

  /* The hearth. Logs sink and catch again over many seconds, flames lick about
     once a second, their tips tremble fast, and only as much as the flames
     allow. Nothing here ever switches: it is always a sum of smooth curves. */
  function setupHearth(S) {
    // Nobody has lit it before the story gets there (js/data/story.js, `casa`). lit: 0 dark, 1 somebody is at home
    const T = WOL.Story; S.home = []; S.lit = !T || T.has('casa') && (T.was('casa') || T.data('luz')) ? 1 : 0; S.match = 0;
    S.fire = 0.85 * S.lit;
    S.hearth = { flare: 0, next: S.options.now ? 2.5 : 5 + S.rand() * 9, sparks: Array.from({ length: 9 }, () => ({ k: 0 })) };
    // What the wind did in the last seconds, 16 notes a second: smoke that is
    // high up left the chimney earlier and still carries the wind of that time
    S.draft = { n: 128, i: 0, at: 0, way: 0, far: new Float32Array(128), thick: new Float32Array(128), gust: 0 };
  }

  /* The light he leaves on for her. A match, a small flame that nearly goes out, then the whole
     room, and the first smoke out of the chimney. Once; from then on somebody is always at home */
  function lightUp(S) {
    const T = WOL.Story; if (S.lit >= 1 || !T || !T.has('casa') || S.pov || typeof Shell !== 'undefined' && Shell.holder()) return;
    const was = S.match; S.match += S.dt; const m = S.match - 1.6, at = s => was - 1.6 < s && m >= s, x = clamp(S.P.cabin.x / S.cols, 0, 1); if (m < 0) return;
    if (at(0)) S.sound('crackle', { x }); if (at(2.3)) { S.hearth.flare = 0.6; S.hearth.next = 0.9; S.sound('crackle', { x }); }
    const spark = 0.34 * smooth(0, 0.12, m) * (1 - 0.72 * smooth(0.5, 1.5, m)) * (0.8 + 0.2 * noise2(S.t * 9, 5)), full = smooth(2.1, 4.6, m);
    S.lit = Math.min(1, spark * (1 - full) + full); if (m > 4.7) { S.lit = 1; T.data('luz', 1); }
  }

  function updateHearth(S) {
    const q = S.hearth, D = S.draft, t = S.t, dt = S.dt, wind = S.wind.x, storm = S.storm.level;
    q.flare *= Math.exp(-dt * 2.4);
    const slow = noise2(t * 0.21, 3.1), lick = noise2(t * 1.25, 8.2), tips = noise2(t * 5.7, 1.7) * (0.6 + 0.6 * lick);
    S.fire = clamp(0.86 + 0.15 * slow + 0.14 * lick + 0.08 * tips + 0.2 * q.flare + 0.12 * S.music.bass, 0.52, 1.22) * S.lit; lightUp(S);

    D.gust += (smooth(0.16, 0.85, Math.abs(wind)) - D.gust) * damp(2.2, dt);
    D.way += wind * dt;
    for (; D.at <= t; D.at += 1 / 16) { D.i = (D.i + 1) % D.n; D.far[D.i] = D.way; D.thick[D.i] = D.gust; }

    // Now and then a log cracks: the room lights up and sparks leave the chimney
    q.next -= dt;
    if (q.next <= 0 && storm < 0.5 && S.lit > 0.9) {
      q.next = 6 + S.rand() * S.rand() * 26; q.flare = 0.7 + 0.5 * S.rand();
      const [x, y] = S.P.chimney, k = S.P.cabin.s;
      let n = 2 + (S.rand() * 4 | 0);
      for (const p of q.sparks) if (p.k <= 0 && n-- > 0) { p.k = 1; p.life = 0.8 + S.rand() * 1.3; p.x = x + (S.rand() - 0.5) * 2 * k; p.y = y - 0.4; p.vx = (S.rand() - 0.5) * 5 * k; p.vy = -(10 + S.rand() * 11) * k; p.s = S.rand() * 90; p.wait = S.rand() * 0.25; }
      S.sound('crackle', { x: clamp(x / S.cols, 0, 1) });
    }
    for (const p of q.sparks) {
      if (p.k <= 0 || (p.wait -= dt) > 0) continue;
      p.k -= dt / p.life;
      p.vx += (wind * 16 + noise2(t * 1.9, p.s) * 13 - p.vx) * damp(2, dt); p.vy += (-5.5 - p.vy) * damp(1.3, dt);
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }

  // Firelight on snow: the blue goes out of it, amber comes in
  function warmth(fb, i, k) {
    const cool = 1 - 0.42 * k, r = 0.40 * k, g = 0.12 * k;
    fb.br[i] = fb.br[i] * (1 - 0.1 * k) + r; fb.bg[i] = fb.bg[i] * (1 - 0.16 * k) + g; fb.bb[i] *= cool;
    fb.lr[i] = fb.lr[i] * (1 - 0.1 * k) + r; fb.lg[i] = fb.lg[i] * (1 - 0.16 * k) + g; fb.lb[i] *= cool;
    fb.ir[i] = fb.ir[i] * (1 - 0.1 * k) + r * 1.15; fb.ig[i] = fb.ig[i] * (1 - 0.14 * k) + g * 1.2; fb.ib[i] *= cool;
  }

  /* Who is at home: the household goes on while she is out here, room by room.
     Whoever sits on the bench or runs through the snow is not in the house. */
  function updateHouse(S) {
    const H = WOL.Household, q = S.pair, dt = S.dt; if (!H) return;
    H.tick(dt, null);
    const out = u => PETS.includes(u) ? !!S.pets && S.pets.out(u) : !!S.couple; for (const k of PETS) if (out(k)) H.outdoors(k, 'nieve');
    S.home = S.lit < 1 ? [] : H.inside('nieve/sala').filter(u => !out(u));
    // Two cups of cocoa: when it storms for a while, one of them is in the kitchen for a moment
    if (q) { const go = q.mode === 'home' && q.clock > 6.5 && q.clock < 15 && S.storm.want > 0 && S.P.wings.some(w => w.room === 'nieve/cocina'); q.fetch = (q.fetch || 0) + ((go ? 1 : 0) - (q.fetch || 0)) * damp(go ? 1.6 : 4, dt); }
    for (const w of S.P.wings) {
      const who = S.lit < 1 ? [] : H.inside(w.room).filter(u => !out(u)); if (q && q.fetch > 0.3 && w.room === 'nieve/cocina') who.unshift('she');
      if (who.length) w.who = who;
      w.on += ((who.length ? 1 : 0) - w.on) * damp(who.length ? 3.5 : 1.8, dt); w.show += ((who.length && w.on > 0.6 ? 1 : 0) - w.show) * damp(3, dt);
    }
  }

  /* Somebody behind a window of a few cells, half cell by half cell. Animals sit
     on the sill: ears, a head, sometimes a turn to the other side. */
  const SIT = ['.#..', '.###', '.##.', '###.'], SHAPES = { cat: ['#.#', '###', '###'], luna: ['#.#', '###', '###'], dog: SIT, saga: SIT, pup: ['.#.', '###', '##.'], person: ['.##.', '.##.', '####', '####'] };
  function behindPane(fb, t, S, a, b, who, k) {
    const A = S.aspect, c0 = Math.round(a[0]), c1 = Math.round(b[0]), r0 = Math.floor(a[1] / A), r1 = Math.floor(b[1] / A - 0.01), w = c1 - c0, rows = (r1 - r0 + 1) * 2, [R, Gr, B] = INDOORS;
    if (k < 0.03) return;
    // Where there is room for one, they take turns
    const many = w > 8 ? 2 : 1, from = many < who.length ? Math.floor(t / 17) % who.length : 0, list = who.slice(from).concat(who.slice(0, from)).slice(0, many);
    list.forEach((u, n) => {
      const pet = PETS.includes(u), art = SHAPES[pet ? u : 'person'], sd = u.charCodeAt(0) + n * 7, wide = art[0].length, room = Math.max(0, w / list.length - wide);
      // It stays a while, then it is one step further
      const x = c0 + Math.round(n * w / list.length + room * clamp(0.5 + 0.9 * noise2(Math.floor(t / 3.1) * 0.7 + sd, 3), 0, 1)), flip = noise2(Math.floor(t / 4.3) + sd, 8) > 0, y = rows - art.length + (pet && noise2(t * 0.5, sd) > 0.42 ? 1 : 0);
      for (let r = r0; r <= r1; r++) for (let c = Math.max(c0, x); c < Math.min(c1, x + wide); c++) {
        const col = flip ? wide - 1 - (c - x) : c - x, is = v => { const l = art[v - y]; return !!l && l[col] === '#'; }, up = is((r - r0) * 2), low = is((r - r0) * 2 + 1);
        if (!up && !low || !fb.inside(c, r)) continue;
        const i = r * fb.cols + c; fb.halves(i, R, Gr, B, up ? k : 0, R, Gr, B, low ? k : 0); fb.ink(i, G[up && low ? '█' : up ? '▀' : '▄'], R, Gr, B, k, 0); fb.glow[i] *= 1 - 0.5 * k;
      }
    });
  }

  function drawWings(fb, t, S) {
    const P = S.P, s = P.cabin.s, A = S.aspect;
    for (const w of P.wings) {
      const { a, b, on } = w, lamp = on * (0.93 + 0.05 * noise2(t * 0.6, a[0]));
      for (let r = Math.floor(a[1] / A); r <= Math.floor(b[1] / A - 0.01); r++) for (let c = Math.round(a[0]); c < Math.round(b[0]); c++) {
        if (!fb.inside(c, r)) continue;
        const i = r * fb.cols + c, u = (c + 0.5 - a[0]) / (b[0] - a[0]), v = ((r + 0.5) * A - a[1]) / (b[1] - a[1]), bar = !w.frosted && Math.abs(u - 0.5) < 0.5 / (b[0] - a[0]) + 0.01;
        // Dark: the night in the glass, with a glint of the moon. Lit: a lamp, or mist with a light behind it
        const glint = 0.05 * smooth(0.5, 0, Math.abs(u + v * 0.6 - 0.6)), l = lamp * (w.frosted ? 0.74 + 0.14 * noise2(u * 1.3 + t * 0.12, v - t * 0.2) : 0.98 - 0.16 * Math.abs(u * 2 - 1) - 0.1 * v);
        const cr = w.frosted ? 0.86 : 1, cg = w.frosted ? 0.8 : 0.71, cb = w.frosted ? 0.62 : 0.33;
        fb.back(i, 0.055 + glint + l * cr, 0.07 + glint * 1.4 + l * cg, 0.17 + glint * 2 + l * cb);
        fb.ink(i, bar ? G['|'] : w.frosted ? G['░'] : hash2(c, r) < 0.5 ? G['='] : G['-'], lerp(0.13, bar ? 0.42 : l, on), lerp(0.15, bar ? 0.22 : l * 0.86, on), lerp(0.3, bar ? 0.12 : l * (w.frosted ? 0.8 : 0.52), on), 0.8, (w.frosted ? 0.7 : 1.1) * lamp);
      }
      if (!w.frosted) behindPane(fb, t, S, a, b, w.who, w.show);
      // Its light on the snow below
      if (on < 0.03) continue; const x = (a[0] + b[0]) / 2, y0 = b[1] + 0.8 * s, half = (b[0] - a[0]) * 0.75, low = w.box[3] > 0;
      for (let r = Math.floor(y0 / A); r < Math.min(P.shoreRow, (y0 + (low ? 9 : 3.4) * s) / A); r++) for (let c = Math.floor(x - half * 2.4); c <= x + half * 2.4; c++) if (fb.inside(c, r)) { const d = (c + 0.5 - x) / half, e = lamp * (low ? 0.62 : 0.34) * Math.exp(-d * d * 1.2 - ((r + 0.5) * A - y0) / (4.5 * s)); if (e > 0.02) warmth(fb, r * fb.cols + c, e); }
    }
    // The animals at the two windows of the living room, as long as nobody stands in front of them
    if (S.home && S.home.length) { const W = P.window, k = 1 - (S.pair ? clamp(S.pair.inside * 1.5, 0, 1) : 0); behindPane(fb, t, S, W.a, W.b, S.home, k); if (S.home.length > 2) behindPane(fb, t, S, W.c, W.d, S.home.slice(2), 1); }
  }

  function drawCabin(fb, t, S) {
    const P = S.P, W = P.window, s = P.cabin.s, a = S.aspect, f = S.fire;
    const pane = (p, q, m, seed) => {
      for (let r = Math.floor(p[1] / a); r <= Math.floor(q[1] / a - 0.01); r++) for (let c = Math.round(p[0]); c < Math.round(q[0]); c++) {
        if (!fb.inside(c, r)) continue;
        const i = r * fb.cols + c, u = (c + 0.5 - p[0]) / (q[0] - p[0]), v = ((r + 0.5) * a - p[1]) / (q[1] - p[1]);
        // Shadows of the flames wander over the wall inside
        const l = m * f * (0.8 + 0.3 * (1 - Math.abs(u * 2 - 1)) - 0.12 * v + 0.17 * noise2(u * 1.7 + t * 0.8 + seed, v * 1.6 - t * 1.3)), red = 0.70 + 0.10 * (f - 0.86);
        // Dark: the night in the glass, with a glint of the moon, like the other windows
        const n = 1 - S.lit, g = n * 0.06 * smooth(0.5, 0, Math.abs(u + v * 0.6 - 0.6));
        fb.back(i, l + n * 0.055 + g, l * red + n * 0.07 + g * 1.4, l * (red - 0.40) + n * 0.17 + g * 2);
        const bar = Math.abs(u - 0.5) < 0.5 / (q[0] - p[0]) + 0.01;
        fb.ink(i, bar ? G['|'] : hash2(c, r) < 0.5 ? G['='] : G['-'], lerp(0.13, bar ? 0.42 : l, S.lit), lerp(0.15, bar ? 0.22 : l * 0.86, S.lit), lerp(0.3, bar ? 0.12 : l * 0.52, S.lit), 0.9, 1.25 * f * m);
      }
    };
    pane(W.a, W.b, 1, 0); pane(W.c, W.d, 0.8, 20);
    drawWings(fb, t, S);
    if (S.pair) { drawInside(fb, t, S); drawDoor(fb, S); }
    const vc = Math.floor(W.v[0]), vr = Math.floor(W.v[1] / a);
    if (fb.inside(vc, vr)) fb.ink(vr * fb.cols + vc, G['•'], f, f * 0.72, f * 0.35, 1, 0.9 * f);
    // Light on the snow in front: a warm pool that breathes with the fire and
    // reaches farther when it flares. On the ice it goes on in paintLake.
    const lx = (W.a[0] + W.b[0]) / 2, ly = P.cabin.y + 0.5 * s, wide = 13.5 * s * (0.82 + 0.2 * f);
    for (let r = Math.floor((ly - 7 * s) / a); r < P.shoreRow; r++) for (let c = Math.floor(lx - 24 * s); c < lx + 28 * s; c++) {
      if (!fb.inside(c, r)) continue;
      const y = (r + 0.5) * a, dx = (c + 0.5 - lx - 2 * s) / wide, below = y > ly - 1.4 * s, dy = below ? (y - ly) / (6.5 * s) : (ly - y) / (4.2 * s), d = dx * dx + dy * dy;
      if (d < 2) warmth(fb, r * fb.cols + c, Math.min(1, f * (below ? 0.86 : 0.45) * Math.exp(-d * 1.9)));
    }
  }

  // The door stands open: a bright gap that widens from the latch, light on the snow before it
  function drawDoor(fb, S) {
    const D = S.P.door, k = S.pair.door, a = S.aspect, s = S.P.cabin.s, f = S.fire;
    if (k < 0.01) return;
    const x1 = D.b[0], x0 = lerp(x1, D.a[0], k), y0 = D.a[1], y1 = D.b[1];
    for (let r = Math.floor(y0 / a); r <= Math.floor(y1 / a); r++) for (let c = Math.floor(x0); c < x1; c++) {
      if (!fb.inside(c, r)) continue;
      const i = r * fb.cols + c, u = clamp(Math.min(c + 1, x1) - Math.max(c, x0), 0, 1), v = clamp(((r + 0.5) * a - y0) / (y1 - y0), 0, 1), l = f * (1.02 - 0.2 * Math.abs(v - 0.45));
      const up = (r + 0.25) * a > y0 ? u : 0, low = (r + 0.75) * a < y1 ? u : 0;
      fb.halves(i, l, l * 0.7, l * 0.31, up, l, l * 0.7, l * 0.31, low);
      if (up + low > 1) fb.ink(i, G['-'], l, l * 0.78, l * 0.42, 0.9, 0.9 * f);
    }
    const lx = (x0 + x1) / 2;
    for (let r = Math.floor(y1 / a); r < S.P.shoreRow; r++) for (let c = Math.floor(lx - 12 * s); c < lx + 12 * s; c++) {
      if (!fb.inside(c, r)) continue;
      const y = Math.max(0, (r + 0.7) * a - y1), d = (c + 0.5 - lx) / ((2.6 + 0.9 * y) * s), e = k * f * Math.exp(-d * d - y / (9 * s));
      if (e > 0.02) warmth(fb, r * fb.cols + c, Math.min(1, e));
    }
  }

  /* Out of the cold: the two behind the lit window, head and shoulders. The
     window is only a few cells wide, so they are set half cell by half cell and
     move by whole columns: a step closer, a step apart, heads together. */
  function drawInside(fb, t, S) {
    const q = S.pair, W = S.P.window, a = S.aspect, c0 = Math.round(W.a[0]), c1 = Math.round(W.b[0]), r0 = Math.floor(W.a[1] / a), r1 = Math.floor(W.b[1] / a - 0.01), w = c1 - c0, h = (r1 - r0 + 1) * 2;
    if (q.inside < 0.02) return;
    const hw = Math.max(1, Math.round(w * 0.28)), hh = Math.max(1, Math.round(h * 0.25)), wide = w > 5 ? 1 : 0, mid = c0 + (w - 1) / 2 + noise2(t * 0.13, 4) * 0.3, gap = hw * (q.nestled > 0.5 ? 0.5 : 0.85) + 0.2;
    const [R, Gr, B] = INDOORS, k = clamp(q.inside, 0, 1), man = Math.round(mid - gap - (hw - 1) / 2), she = Math.round(mid + gap - (hw - 1) / 2), top = r0 * 2 + Math.max(1, Math.round(h * 0.3)) + Math.round((1 - k) * 2);
    // Is there somebody in this half cell? Shoulders begin half a cell lower than the neck
    const body = (c, v, x, y) => v >= y && (c >= x && c < x + hw || wide && c >= x - 1 && c <= x + hw && v > y + hh);
    for (let r = r0; r <= r1; r++) for (let c = c0; c < c1; c++) {
      const her = !(q.fetch > 0.5), up = body(c, r * 2, man, top) || her && body(c, r * 2, she, top + 1), low = body(c, r * 2 + 1, man, top) || her && body(c, r * 2 + 1, she, top + 1);
      if (!up && !low || !fb.inside(c, r)) continue;
      const i = r * fb.cols + c;
      fb.halves(i, R, Gr, B, up ? k : 0, R, Gr, B, low ? k : 0);
      fb.ink(i, G[up && low ? '█' : up ? '▀' : '▄'], R, Gr, B, k, 0); fb.glow[i] *= 1 - 0.5 * k;
    }
  }

  function drawSmoke(fb, t, S) {
    const s = S.P.cabin.s; if (S.lit > 0.5) plume(fb, t, S, S.P.chimney, s, (S.lit - 0.5) * 2, false);
    for (const w of S.P.wings) if (w.pipe && w.on > 0.04) plume(fb, t + w.a[0], S, w.pipe, s * (w.steam ? 0.42 : 0.55), w.on * (w.steam ? 0.95 : 0.8), w.steam);
    drawSparks(fb, S);
  }
  // Smoke from a pipe at [x0, y0]. k: how big. power 0..1. steam: white, no fire below it
  function plume(fb, t, S, [x0, y0], k, power, steam) {
    const a = S.aspect, D = S.draft, gust = D.gust, tall = (40 - 9 * gust) * k, ramp = fb.ramp('cloud');
    const r1 = Math.floor(y0 / a), now = D.far[D.i], most = 34;
    let was = null;
    for (let r = r1; r >= Math.max(0, (y0 - tall) / a); r--) {
      const s = clamp((y0 - (r + 0.5) * a) / tall, 0, 1);
      // Rises straight out of the chimney, then the wind of its own moment takes it
      const back = Math.min(D.n - 2, 78 * Math.pow(s, 0.85)), i0 = back | 0, e = back - i0, p0 = (D.i - i0 + D.n) % D.n, p1 = (p0 - 1 + D.n) % D.n;
      const push = (now - lerp(D.far[p0], D.far[p1], e)) * 13 * (0.45 + 0.75 * s), full = lerp(D.thick[p0], D.thick[p1], e);
      const x = x0 + (most * Math.tanh(push / most) + noise2(s * 2.4 - t * 0.33, 4) * 9 * s + noise2(s * 6 - t * 0.7, 8) * 3 * s) * k + 9 * s * s * k;
      // Where it leans, a row has to cover the way to the next one, or it would break into steps
      const slant = was === null ? 0 : Math.min(9 * k, Math.abs(x - was) * 0.6); was = x;
      const puff = 0.93 + 0.24 * noise2(t * 0.8 - s * 4.2, 17), half = (1.7 + 7.5 * Math.pow(s, 0.7)) * k * (1 + 0.32 * full) * (0.9 + 0.14 * puff) + 0.4 + slant;
      const fade = Math.pow(1 - s, 1.1) * (0.55 + 0.45 * smooth(0, 0.12, s)) * puff * (1 + 0.75 * full) * (1.12 - 0.5 * slant / (half + 1));
      for (let c = Math.floor(x - half * 1.4); c <= x + half * 1.4; c++) {
        if (!fb.inside(c, r)) continue;
        const d = (c + 0.5 - x) / half, n = noise3(c * 0.2 / k - now * 1.6, r * 0.2 / k + t * 0.7, t * 0.25), w = steam ? 0 : Math.max(0, 0.4 - s * 3.4) * (0.6 + 0.5 * S.fire);
        const v = clamp(Math.exp(-d * d * 1.9) * fade * (0.86 + 0.42 * n), 0, 0.9) * power, i = r * fb.cols + c, l = clamp(0.76 - d * 0.18 + n * 0.26, 0.6, 1);
        if (v < 0.03) continue;
        const R = (0.60 + w * 0.6) * l + 0.13, Gr = (0.66 + w * 0.2) * l + 0.15, B = (0.82 - w * 0.4) * l + 0.18;
        fb.back(i, R, Gr, B, v);
        fb.ink(i, ramp[((clamp(0.2 + l * 0.75, 0, 1) * 63) | 0) * 4 + ((hash2(c, r) * 4) | 0)], R * 1.12, Gr * 1.12, B * 1.1, v * 0.8, 0);
      }
    }
  }
  // Sparks: white hot, then orange, then a red speck that goes out
  function drawSparks(fb, S) {
    const a = S.aspect;
    for (const p of S.hearth.sparks) {
      if (p.k <= 0 || p.wait > 0) continue;
      const c = Math.round(p.x), r = Math.floor(p.y / a), h = p.k;
      if (fb.inside(c, r)) fb.ink(r * fb.cols + c, h > 0.7 ? G['*'] : h > 0.35 ? G['•'] : G['·'], 1, 0.36 + 0.5 * h, 0.10 + 0.45 * h * h, Math.min(1, h * 2.4), 0.5 + 1.1 * h);
    }
  }

  /* ---------- Lake ---------- */

  /* Every cell of the ice knows which cell it mirrors. Snow blown over the
     ice and a few cracks are fixed; the picture in it trembles slightly. */
  function setupLake(S, P) {
    const L = S.lake = { i: [], c: [], r: [], q: [], snow: [], crack: [] }, k = P.k;
    for (let r = P.shoreRow; r < S.rows; r++) for (let c = 0; c < S.cols; c++) {
      const y = (r + 0.5) * S.aspect;
      if (y > P.bank(c + 0.5) + S.aspect * 1.2 || y > P.bank(c) + 4) continue;
      const q = clamp((y - P.shore) / (P.Y(0.93) - P.shore), 0, 1), near = P.bank(c) - y;
      if (S.pov) { nearIce(S, L, c, r, y); continue; }
      const drift = fbm2(c * 0.022 / k, y * 0.10 / k + 6, 4), edge = Math.max(smooth(4 * k, 0, near + drift * 6), smooth(4.4 * k, 0.6, y - P.shore + fbm2(c * 0.035 / k, 3.3, 3) * 13 * k + 5 * k * Math.exp(-Math.pow((c - P.cabin.x) / (17 * k), 2))) * 0.86);
      L.i.push(r * S.cols + c); L.c.push(c); L.r.push(r); L.q.push(q);
      L.snow.push(clamp(Math.max(edge, smooth(0.16, 0.5, drift) * 0.55), 0, 0.92));
      const cr = Math.abs(noise2(c * 0.035 / k + noise2(c * 0.1, y * 0.2) * 0.4, y * 0.11 / k + 13));
      L.crack.push(smooth(0.05, 0.0, cr) * 0.55 * (0.3 + 0.7 * q));
    }
    L.n = L.i.length; L.next = 0;
    L.fb = new FrameBuffer(S.cols, S.rows, S.atlas);
    const wet = new Uint8Array(S.cols * S.rows); for (const i of L.i) wet[i] = 1;
    L.slab = new Slab(L.fb, 0, i => wet[i] === 1);
  }

  /* The ice as one sees it when standing on it: patches of snow, cracks and bubbles lie flat and grow towards us */
  function nearIce(S, L, c, r, y) {
    const P = S.P, H = S.H, d = (y - P.shore) / (H - P.shore), z = 1 / (d + 0.09), X = (c - S.cols * 0.6) * z * 0.1 + 40, Z = z * 9, q = clamp(d, 0, 1);
    const drift = fbm2(X * 0.1, Z * 0.24 + 6, 3) + 0.1 * noise2(X * 0.8, Z * 1.6), edge = smooth(4.4 * P.k, 0.6, y - P.shore + fbm2(c * 0.035, 3.3, 3) * 9);
    // Long cracks that run a way and break off, finer ones between them, and bubbles that froze on their way up
    const bend = noise2(X * 0.35, Z * 0.5) * 0.55, v1 = Math.abs(noise2(X * 0.1 + bend * 0.5, Z * 0.2 + 13)), v2 = Math.abs(noise2(X * 0.24 + 31, Z * 0.44 + bend)), w = (0.008 + 0.007 * q) * (0.7 + 0.6 * noise2(X, 4)), sn = clamp(Math.max(edge * 0.9, smooth(0.12, 0.26, drift + 0.1 * (1 - q)) * 0.9), 0, 0.92);
    L.i.push(r * S.cols + c); L.c.push(c); L.r.push(r); L.q.push(q); L.snow.push(sn);
    L.crack.push(Math.max(smooth(w * 2.2, w * 0.6, v1) * 1.5, smooth(w * 1.6, w * 0.5, v2) * 0.8) * (0.4 + 0.6 * q));
  }

  function drawLake(out, t, S) {
    if (turn(S, S.lake, 20)) paintLake(S.lake.fb, out, t, S);
    S.lake.slab.draw(out);
  }

  // Reads the finished frame above the shore (from), writes the mirror image into fb
  function paintLake(fb, from, t, S) {
    const L = S.lake, P = S.P, { cols } = S, M = P.moon, s0 = P.shoreRow, a = S.aspect, k = P.k, calm = 1 - 0.8 * S.storm.level, c3 = [0, 0, 0];
    const wx = P.window.a[0] * 0.5 + P.window.b[0] * 0.5, cu = S.curtain, gate = S.pair ? S.pair.door : 0;
    for (let n = 0; n < L.n; n++) {
      const i = L.i[n], c = L.c[n], r = L.r[n], q = L.q[n];
      const rip = noise2(c * 0.05, r * 0.7 + t * 0.35) * (S.pov ? 0.35 : 1);
      const src = s0 - 1 - Math.round((r - s0) * (S.pov ? 0.68 : 1.25 + 0.35 * q)), sc = clamp(c + Math.round(rip * (0.4 + 2.4 * q)), 0, cols - 1);
      const j = Math.max(0, src) * cols + sc;
      fb.copyCell(i, from, j, true);
      // Dark ice: less mirror the steeper we look down
      const m = S.pov ? 0.62 - 0.36 * q : 0.66 - 0.26 * q, ice = 0.05 + 0.02 * rip + (S.pov ? 0.035 * q : 0);
      fb.br[i] = fb.br[i] * m + 0.035 + ice * 0.3; fb.bg[i] = fb.bg[i] * m + 0.065 + ice; fb.bb[i] = fb.bb[i] * m + 0.15 + ice * 1.6;
      fb.lr[i] = fb.lr[i] * m + 0.035 + ice * 0.3; fb.lg[i] = fb.lg[i] * m + 0.065 + ice; fb.lb[i] = fb.lb[i] * m + 0.15 + ice * 1.6;
      fb.ir[i] = fb.ir[i] * m + 0.06; fb.ig[i] = fb.ig[i] * m + 0.10; fb.ib[i] = fb.ib[i] * m + 0.21; fb.ia[i] *= 0.7; fb.glow[i] *= 0.45; fb.flags[i] = 0;
      // The northern lights stand on the ice as long soft streaks
      const au = (cu[0].a[c] + cu[1].a[c] * 0.6) * (0.3 + 0.7 * q) * 0.34;
      if (au > 0.01) fb.light(i, 0.10, 0.85, 0.62, au);
      // The moon's road: bright broken dashes, wider towards us
      const y = (r + 0.5) * a, dx = (c + 0.5 - M.x) / (M.r * (0.55 + 0.85 * q));
      if (dx > -2.4 && dx < 2.4) {
        const e = Math.exp(-dx * dx * 1.3), g = noise2(c * 0.09 + 5, r * 1.9 - t * 0.5) * 0.5 + 0.5, v = e * calm;
        fb.light(i, 0.55, 0.70, 0.98, v * 0.30);
        if (g * e > 0.42) fb.ink(i, g > 0.75 ? G['='] : g > 0.6 ? G['~'] : G['-'], 0.93, 0.97, 1, Math.min(1, (g * e - 0.3) * 1.9) * calm, 0.45 * v);
      }
      // And the window's, short and warm
      const wd = (c + 0.5 - wx) / (3.6 * k * (1 + q)), wy = (y - P.shore) / (20 * k);
      if (wd > -2 && wd < 2 && wy < 1) {
        const v = Math.exp(-wd * wd * 1.5) * (1 - wy) * S.fire, g = noise2(c * 0.12, r * 1.7 - t * 0.7 + 30) * 0.5 + 0.5;
        fb.light(i, 1, 0.55, 0.18, v * (0.16 + 0.30 * g));
        if (g * v > 0.4) fb.ink(i, G['~'], 1, 0.78, 0.42, (g * v - 0.2) * 1.4, 0.4);
      }
      // Cracks, then blown snow over all of it
      const cr = L.crack[n]; if (cr > 0.06) fb.back(i, 0.62, 0.74, 0.98, cr * 0.5);
      const sn = L.snow[n];
      if (sn > 0.04) { snowTone(0.56 + rip * 0.03 + (hash2(c, r) - 0.5) * 0.1 - 0.12 * q, c3); fb.back(i, c3[0], c3[1], c3[2], sn); if (sn > 0.5) fb.ink(i, hash2(c, r) < 0.5 ? G['·'] : G['~'], c3[0] * 1.12, c3[1] * 1.12, c3[2] * 1.1, 0.7, 0); }
      // The pool of firelight before the cabin runs out over the frozen edge
      if (y - P.shore < 13 * k) {
        const u = (c + 0.5 - wx - 2 * k) / (14 * k * (0.82 + 0.2 * S.fire)), w = S.fire * Math.exp(-u * u * 1.7 - (y - P.shore) / (5.2 * k)) * (0.25 + 0.5 * sn);
        if (w > 0.02) warmth(fb, i, Math.min(1, w));
        if (gate > 0.02) { const g = (c + 0.5 - P.door.x) / ((5.5 + (y - P.shore) * 0.5) * k), e = gate * S.fire * Math.exp(-g * g - (y - P.shore) / (6 * k)) * 0.8; if (e > 0.02) warmth(fb, i, Math.min(1, e)); }
      }
    }
  }

  /* ========================================
     THE TWO
     ======================================== */

  // Moonlight: it comes from the upper left, from behind the mountain, so they
  // stand against it, blue, with a cold bright edge on that side
  const MOONLIT = { body: '#2c3a70', shade: '#161c44', rim: '#dcebff', rimSide: -1, rimPower: 1, show: 0.5, warm: 0, glow: 0 };

  /* One perspective for all of it: whoever stands at height y (units) is
     size(y) tall. It fits the bench in front and the cabin door on the far
     shore. Distances on the ice are counted in body heights, so they move at
     an even pace and look slower and smaller the farther out they are. */
  function setupPair(S, P) {
    const Q = P.bench, R = S.rand;
    S.benchArt = makeBench(S, P);
    const T = makeSapling(S, Q.s * 1.24, 23), x = Q.x + Q.half + Q.s * 0.24, y = Q.y + 0.4;
    const N = S.sapling = { T, x, y, next: 0, col0: Math.floor(x - T.ax - 5), row0: Math.floor((y - T.ay) / S.aspect) - 1 };
    N.sub = new SubBuffer(T.cols + 10, T.rows + 3, S.atlas); N.fb = new FrameBuffer(T.cols + 10, T.rows + 3, S.atlas);
    S.couple = WOL.placeCouple(S, { x: Q.x, y: Q.y / S.aspect, scale: Q.s, pose: 'sitting', facing: 'away', outfit: 'winter', seat: Q.s * 0.2, lighting: MOONLIT, skates: true });
    const alone = who => WOL.placeCouple(S, { x: Q.x, y: Q.y / S.aspect, scale: Q.s, pose: 'gliding', only: who, facing: who === 'he' ? 'right' : 'left', outfit: 'winter', lighting: MOONLIT, skates: true });
    const far = 7.4 * P.cabin.s, eye = Q.y - Q.s * (Q.y - P.shore) / (Q.s - far);
    S.pair = {
      mode: 'bench', show: null, eye, slope: Q.s / (Q.y - eye), home: [Q.x, Q.y - 0.055 * Q.s], way: null, at: 0, v: 0, clock: 0, todo: [], still: false, sway: 0,
      next: S.options.now ? 3 + R() * 2 : 150 + R() * 150, mood: 9 + R() * 14, sound: 0, up: false, down: false, upAt: 0, stay: 15,
      ice: 0, seen: 1, door: 0, gate: 0, inside: 0, nestled: 0, near: 0, lamp: { warm: 0, warmAt: { x: P.door.x, y: (P.door.y - 5 * P.cabin.s) / S.aspect }, warmReach: 1.5 },
      trail: Array.from({ length: 640 }, () => ({ born: -99 })), ti: 0, last: 0,
      duo: skater(S.couple, 0), he: skater(alone('he'), 0), she: skater(alone('she'), Math.PI), apart: false, act: '', actClock: 0, cue: null, om: 0, omTo: 0, square: false
    };
    // On the ice: how big they are at the far and at the near end of it, and where it is wide enough
    const q = S.pair;
    q.deep = 4 * Q.s; q.far = sizeAt(S, P.shore + (P.wide ? 5.5 : 3.4) * P.k); q.near = Q.s * 0.74;                  // set here once, everything on the ice is measured by them
    q.cx = S.layout.stage ? (S.layout.stage.x0 + S.layout.stage.x1) / 2 : Q.x;
    q.order = [q.he, q.she];
  }
  // X, Z: place on the ice in body heights (Z = distance); h: where they skate, w: where they face; base: where the figure faces by itself
  const skater = (c, base) => ({ c, base, X: 0, Z: 1, h: 0, w: 0, v: 0, leg: null, plan: [], step: null, ready: false, sway: 0, last: 0, ice: 1, eye: { x: 0, y: 0 } });
  /* Now and then: the cat has claimed the free end of the bench, or the dog comes
     bounding through the snow, with the little one or without her, and sometimes she
     comes alone. On a phone they look over the edge of the letter. */
  function pets(S) {
    const Q = S.P.bench, k = Q.s / 28, A = S.aspect, L = S.layout, c = L.card, snow = [0.86, 0.93, 1], y = Math.min(S.rows - 1.6, S.P.bank(112) / A + 4.5);
    return [
      { kind: 'cat', id: 'bench', layer: 'bench', there: true, at: () => ({ x: Q.x + 9.4 * k, y: (Q.y - 6.9 * k) / A, scale: Q.s }), acts: ['loaf', 'loaf', 'sitting', 'sitting', 'grooming', 'sleeping'], faces: ['left', 'right', 'front', 'left'] },
      S.P.wide ? { kind: 'dog', id: 'snow', layer: 'front', beside: [-0.9, 0.72], pup: true, pair: 0.35, from: { x: 97, y: 'below' }, at: () => ({ x: L.stage.x0 + 36, y }), size: v => clamp(sizeAt(S, v * A), 12, 60), gait: 'running', bound: true, shade: 0.4,
        roam: [L.stage.x0 + 14, Q.x - Q.half - 12], acts: ['sitting', 'playing', 'sniffing', 'tumbled', 'standing', 'lying'], stay: [30, 60], arrive: p => p.shakeOff(snow), step: (u, v, p) => p.spray(2, snow, 0.5), land: (u, v, p) => p.spray(12, snow), prints: { color: [0.2, 0.26, 0.55], life: 26 } }
        : c && { kind: 'dog', id: 'letter', layer: 'front', beside: [0.95], pup: { acts: ['sitting', 'begging', 'sitting'] }, pair: 0.3, peek: 11, clip: () => (S.layout.card || c).y0, at: () => ({ x: 33, y: c.y0 + 0.4, scale: 25 }), acts: ['sitting', 'standing', 'sitting'], faces: ['front', 'right', 'left'], stay: [20, 45] }
    ];
  }

  const sizeAt = (S, y) => S.pair.slope * (y - S.pair.eye);

  // On a phone a tongue of snow reaches into the lake: they skate round it
  const offSnow = (S, x, y) => S.P.wide || Math.abs(x - S.P.bench.x) < S.P.bench.half * 1.3 ? y : Math.min(y, S.P.bank(x) - 0.5);

  // Length along the way in body heights, sideways and into the distance, and which part of it is ice
  function measure(S, pts, open) {
    const P = S.P, deep = 4 * P.bench.s, ice = p => p.y < P.bank(p.x) - 0.2 && p.y > P.shore + 0.4;
    for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], n = pts[i]; n.d = p.d + Math.hypot((n.x - p.x) * 2 / (n.s + p.s), deep / n.s - deep / p.s); }
    let i0 = 0, i1 = pts.length - 1; while (i0 < i1 && !ice(pts[i0])) i0++; while (i1 > i0 && !ice(pts[i1])) i1--;
    S.pair.way = { pts, i: 0, long: pts[pts.length - 1].d, ice0: pts[i0].d, ice1: open ? 1e9 : pts[i1].d, deep };
    S.pair.at = 0; S.pair.last = 0;
  }

  // One long bend from where they are to (x, y); (ax, ay) and (bx, by) pull at its ends
  function planTo(S, x, y, ax, ay, bx, by, open) {
    const C = S.couple, X = C.at.x, Y = C.at.y * S.aspect, pts = [], n = 90;
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t, b0 = u * u * u, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t, px = X * b0 + ax * b1 + bx * b2 + x * b3, py = offSnow(S, px, Y * b0 + ay * b1 + by * b2 + y * b3);
      pts.push({ x: px, y: py, s: sizeAt(S, py), d: 0 });
    }
    measure(S, pts, open);
  }

  const SPOT = { x: 0, y: 0, s: 1 };
  function along(W, d) {
    const p = W.pts; let i = W.i;
    while (i < p.length - 2 && p[i + 1].d < d) i++; while (i > 0 && p[i].d > d) i--;
    W.i = i;
    const e = clamp((d - p[i].d) / (p[i + 1].d - p[i].d + 1e-6), 0, 1);
    SPOT.x = lerp(p[i].x, p[i + 1].x, e); SPOT.y = lerp(p[i].y, p[i + 1].y, e); SPOT.s = lerp(p[i].s, p[i + 1].s, e);
    return SPOT;
  }

  /* What they do, one thing at a time (S.pair.mode):
       bench, rise, way, show, back, sit                  an outing on the ice
       bench, brace, flee, enter, home, leave, back, sit  a blizzard. From an
                                                          outing it goes on with brace
     S.pair.show is the lock: 'skate' or 'storm' from the first move until they
     sit on their bench again. A click on them does nothing before that; only a
     blizzard can take over from an outing. */
  /* One stone that never gets cold (js/data/story.js, `sauna`). The snow has melted around it, and a
     little steam goes up. It lies between the heart and the ice once she has found the spa. */
  function setStone(S) {
    const T = WOL.Story, H = S.P.heart; S.stone = null; if (!T || !H || S.pov || !T.has('spa') || T.has('sauna')) return;
    const k = Math.max(S.P.k, 0.7), a = S.aspect, w = 7.4 * k, h = 4.3 * k, x = Math.round(H.x + H.w / 2 + (S.P.wide ? 11 : 9) * k), y = Math.max(S.P.bank(x) + 5.4 * k, H.y + H.h * 0.12), W = Math.ceil(w * 2 + 6), R = Math.ceil((h * 2.4 + 6) / a);
    const B = new SubBuffer(W, R, S.atlas), ox = W / 2, oy = R * a * 0.62, c = [0, 0, 0];
    for (let sy = 0; sy < B.h; sy++) for (let sx = 0; sx < B.w; sx++) {
      const X = (sx + 0.5) / 2 - ox, Y = (sy + 0.5) / 3 * a - oy, i = sy * B.w + sx, n = noise2(X * 0.55 + 4, Y * 0.7 + 9) - 0.5;
      // The hollow: wet earth, and the snow that stands around it with a lit edge
      const d = Math.hypot(X / (w * 1.12), (Y - h * 0.34) / (h * 0.86)) + n * 0.2; if (d < 1.16) { const rim = smooth(0.88, 1, d); if (rim > 0.5) { snowTone(Y < h * 0.3 ? 0.34 : 0.95, c); put(B, i, c[0], c[1], c[2], 1 - smooth(1.04, 1.16, d)); } else { const g = 0.8 + n * 0.7; put(B, i, 0.2 * g, 0.16 * g, 0.2 * g, 1); } }
      const u = (X + Y * 0.16) / (w * 0.7), v = (Y + h * 0.42) / (h * 0.92), r = Math.hypot(u, v) + n * 0.14; if (r > 1) continue;
      // Round, moonlight from above, and warm from inside where it lies on the ground
      const l = clamp(0.5 - v * 0.5 - u * 0.22 + n * 0.5, 0, 1), e = smooth(0.5, 1.05, v + n * 0.3), s = Math.abs(noise2(X * 0.5 + 20, Y * 0.9) - 0.5) < 0.035 ? 0.7 : 1;
      put(B, i, (lerp(0.2, 0.72, l) + e * 0.24) * s, (lerp(0.17, 0.62, l) + e * 0.07) * s, (lerp(0.22, 0.64, l) - e * 0.05) * s, smooth(1, 0.94, r));
    }
    const fb = new FrameBuffer(W, R, S.atlas); whole(B).resolve(fb, 0, 0, { ramp: 'rock', fill: 0.9, ink: 1.16, grain: 0.1 }); loosen(fb);
    S.stone = { fb, x, y, w, h, c0: Math.round(x - ox), r0: Math.round((y - oy) / a), hot: 0, next: 0.4, open: 0 };
  }
  function warmStone(S) {
    const q = S.stone; if (!q) return; const dt = S.dt; q.hot = Math.max(0, q.hot - dt * 0.5);
    if ((q.next -= dt) <= 0) { q.next = (q.hot > 0 ? 0.05 : 0.3) * (0.7 + S.rand() * 0.6); q.puffs = (q.puffs || []).filter(p => p.t < p.life); if (q.puffs.length < 40) q.puffs.push({ x: (S.rand() - 0.5) * q.w * 0.9, t: 0, life: 1.8 + S.rand() * 1.6, s: S.rand() * 9, v: 3.4 + S.rand() * 2.4 + q.hot * 5 }); }
    for (const p of q.puffs || []) p.t += dt; if (q.open > 0 && (q.open -= dt) <= 0) WOL.Story.open('sauna');
  }
  const PUFFS = '·°∘○~'.split('').map(glyph);
  function drawStone(fb, t, S) {
    const q = S.stone, a = S.aspect; fb.blit(q.fb, q.c0, q.r0); const glow = 0.055 + 0.025 * Math.sin(t * 1.4) + q.hot * 0.35, R = q.w * 1.6;
    for (let r = Math.floor((q.y - q.h * 2) / a); r <= (q.y + q.h * 1.6) / a; r++) for (let c = Math.floor(q.x - R); c <= q.x + R; c++) { if (r < 0 || c < 0 || r >= fb.rows || c >= fb.cols) continue; const d = Math.hypot((c + 0.5 - q.x) / R, ((r + 0.5) * a - q.y - q.h * 0.3) / (q.h * 1.7)); if (d < 1) fb.light(r * fb.cols + c, 1, 0.52, 0.26, glow * (1 - d) * (1 - d) * 2); }
    for (const p of q.puffs || []) { const u = p.t / p.life, x = Math.round(q.x + p.x + Math.sin(p.t * 1.7 + p.s) * (0.6 + u * 2.4)), r = Math.floor((q.y - q.h * 0.6 - p.t * p.v) / a); if (p.t < p.life && x >= 0 && x < fb.cols && r >= 0 && r < fb.rows) fb.ink(r * fb.cols + x, PUFFS[Math.min(4, u * 5 | 0)], 0.86, 0.9, 1, 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.08)), 0.3); }
  }
  const atStone = (S, x, y) => { const q = S.stone; return !!q && !q.open && Math.abs(x - q.x) < q.w * 1.15 && Math.abs(y * S.aspect - q.y) < q.h * 1.3; };
  function touchStone(S) { const q = S.stone; q.hot = 1; q.open = 1.7; q.next = 0; S.sound('steam', { x: clamp(q.x / S.cols, 0, 1) }); S.sound('hiss', { x: clamp(q.x / S.cols, 0, 1), power: 0.6 }); }

  // A dark house: she knocks, and only the snow answers
  const NOBODY = ['Toc, toc. No hay nadie. Todavía.', 'La ventana está oscura. Qué raro.', 'Toc, toc. Solo contesta la nieve.'];
  function toc(S) {
    if (S.t < (S.knocked || 0)) return; S.knocked = S.t + 2.4; const D = S.P.door, k = S.P.cabin.s; S.sound('knock', { x: clamp(D.x / S.cols, 0, 1) });
    for (let i = 0; i < 26; i++) S.bits.spawn({ x: D.x + (S.rand() - 0.5) * 9 * k, y: (D.a[1] - 2.5 * k) / S.aspect, vx: (S.rand() - 0.5) * 5, vy: 2 + S.rand() * 5, life: 0.7 + S.rand() * 0.8 });
    if (typeof Dock !== 'undefined') { const n = S.asked = (S.asked || 0) + 1; Dock.say(NOBODY[(n - 1) % NOBODY.length]); }
  }

  function begin(q, mode, todo) { q.mode = mode; q.clock = 0; q.todo = todo || []; }

  function startSkate(S) {
    const q = S.pair;
    q.show = 'skate'; q.up = false; q.act = ''; begin(q, 'rise');
    S.couple.pose('standing', { seconds: 2.1, look: 'each' });
  }

  // He notices the wind, pulls her in and turns his back to it, then they get up and go
  function brace(S, seated, at) {
    const q = S.pair, C = S.couple, R = S.rand, a = 0.7 + R() * 0.7, b = a + 1.7 + R() * 0.6, c = b + 2.6 + R() * 0.9, e = at === undefined ? 0.15 + R() * 0.2 : at;
    q.show = 'storm'; q.act = ''; q.sway = 0; q.upAt = 0; q.up = false; q.still = false; q.v = 0; q.stay = 15 + R() * 6;
    if (at === 0) C.pose('sheltering', { seconds: 1.5 });                                 // at once: they come together out of two halves
    begin(q, 'brace', seated
      ? [[a, () => C.pose('arm-around', { sit: true, look: 'up', seconds: 1.5 })], [b, () => C.pose('sheltering', { sit: true, seconds: 1.5 })],
        [c, () => { q.upAt = q.clock; C.pose('sheltering', { seconds: 2.2 }); }], [c + 2.7 + R() * 0.9, () => flee(S)]]
      : [[e, () => { if (at !== 0) C.pose('sheltering', { seconds: 1.5 }); }], [e + 3.5 + R() * 1.1, () => flee(S)]]);
  }
  function flee(S) {
    const D = S.P.door, q = S.pair, C = S.couple, R = S.rand, x = C.at.x, y = C.at.y * S.aspect, down = y - D.y, bow = (R() - 0.35) * 0.4 * S.P.bench.s;
    planTo(S, D.x, D.y, x + (D.x - x) * 0.1 + bow, y - down * 0.4, D.x + bow * 0.4 + 2, D.y + down * 0.3);
    q.step = ''; q.sound = 1; q.v = 0; begin(q, 'flee');
  }
  const door = (S, open) => { S.pair.gate = open; S.sound(open ? 'oar' : 'puff', { x: clamp(S.P.door.x / S.cols, 0, 1), power: 0.3 }); };

  // Along the planned way. pace: how fast on the ice; slow: 0..1, a brake. Returns what is left of it
  function glide(S, ice, snow, pace, slow) {
    const C = S.couple, q = S.pair, W = q.way, dt = S.dt, a = S.aspect, R = S.rand;
    const on = q.at > W.ice0 + 0.1 && q.at < W.ice1 - 0.25, left = W.long - q.at;
    const want = slow * (on ? pace * (ice === 'skating' ? smooth(-0.2, 2.2, W.ice1 - q.at) : 1) + 0.34 : ice === 'skating' ? 0.62 : 0.9) * Math.min(1, left * 1.3 + 0.12);
    q.v += (want - q.v) * damp(slow < 0.1 ? 1.5 : 1.15, dt);
    q.ice += ((on ? 1 : 0) - q.ice) * damp(5, dt);
    const step = on ? ice : snow;
    if (!q.still && q.step !== step) { q.step = step; C.pose(step, { look: step === 'skating-close' ? 'down' : 'out' }); }
    q.at = Math.min(W.long, q.at + q.v * dt);
    const x0 = C.at.x, s0 = C.at.scale, p = along(W, q.at), px = p.x, ps = p.s;
    C.at.x = px; C.at.y = p.y / a; C.at.scale = ps;
    // Feet follow the whole way travelled; the figures only know about x. On snow the steps are short
    const side = Math.abs(px - x0) / ps, all = Math.hypot(side, W.deep / ps - W.deep / s0);
    if (!q.still && side > 1e-5) C.travel(Math.min(0.2, (all - side) * (on || snow === 'walking' ? 1 : 2)));
    // They turn into the bend a moment before it comes
    const n = along(W, Math.min(W.long, q.at + 0.55)), hx = (n.x - px) / ps, hz = W.deep / n.s - W.deep / ps, l = Math.hypot(hx, hz);
    if (l > 0.05 && !q.still) {
      const c = hx / l, d = hz / l, f = C.facing, hold = { right: c, left: -c, away: d, front: -d };
      let best = f; for (const k in hold) if (hold[k] > hold[best] + (best === f ? 0.16 : 0)) best = k;
      if (best !== f && (q.turned || 0) < S.t) { C.face(best, 1.5); q.turned = S.t + 1; }
    }
    if (on && !q.still) {
      if (q.at - q.last > 0.09) {
        q.last = q.at;
        // Side by side they leave two lines, one behind the other nearly one
        for (const k of [-1, 1]) { const e = q.trail[q.ti = (q.ti + 1) % q.trail.length]; e.x = px + k * (ice === 'skating' ? 0.21 : 0.1) * ps; e.y = P2Y(C, a); e.born = S.t; e.k = k > 0 ? 1 : 0; e.s = ps; e.h = R(); }
      }
      if ((q.sound -= dt) <= 0 && q.v > 0.45) { q.sound = 2.4 + R() * 3.6; S.sound('skate', { x: clamp(px / S.cols, 0, 1) }); }
    }
    return left;
  }

  function updatePair(S) {
    const C = S.couple, q = S.pair, P = S.P, Q = P.bench, dt = S.dt, a = S.aspect, R = S.rand, blow = S.storm.want > 0;
    if (!C) return;
    q.clock += dt;
    while (q.todo.length && q.clock >= q.todo[0][0]) q.todo.shift()[1]();
    if (blow) {
      if (q.show !== 'storm') {
        if (q.mode === 'bench') brace(S, true);
        else if (q.mode === 'rise' && q.clock > 2.1 || q.mode === 'sit' && !q.down) brace(S, false);
        else if (q.mode === 'way') { q.sway = 0; if (q.v < 0.22) brace(S, false); }                   // first they come to a stop
        else if (q.mode === 'show' && !q.apart && q.duo.v < 0.25 && !C.spin) { q.square = true; brace(S, false); }
      }
      // It does not end before they have been inside for a while
      if (q.mode !== 'home') S.storm.left = Math.max(S.storm.left, q.stay);
    }
    const lift = e => { C.at.y = lerp(Q.y, q.home[1], e) / a; C.at.scale = lerp(Q.s, sizeAt(S, q.home[1]), e); };
    if (q.mode === 'bench') {
      q.next -= dt; q.mood -= dt;
      // Something flies by: they follow it with their eyes
      const see = S.santa.on && S.santa.x > S.cols * 0.12 && S.santa.x < S.cols * 0.95 || S.meteor.on;
      if (see !== q.up) { q.up = see; C.look(see ? 'up' : 'out'); }
      if (q.next <= 0 && !C.busy && !see && S.storm.level < 0.03) startSkate(S);
      else if (q.mood <= 0 && !C.busy && !see && q.next > 6) {
        const r = R();
        q.mood = 11 + R() * 26;
        if (r < 0.34) C.pose('sitting'); else if (r < 0.62) C.pose('arm-around', { sit: true }); else if (r < 0.86) C.pose('leaning-together', { sit: true });
        else C.pose('kiss', { sit: true, then: [1.6 + R() * 1.6, 'sitting'] });
      }
    } else if (q.mode === 'rise') {
      // Up, and half a step away from the seat
      lift(sstep(q.clock / 2));
      if (q.clock > 2.5) wayOut(S);
    } else if (q.mode === 'way') {
      const left = glide(S, 'skating', 'walking', 0.9, blow ? 0 : 1);
      if (!blow && left < 1.5 && !q.loose) { q.loose = true; C.pose('gliding', { seconds: 0.8, look: 'each' }); q.step = 'skating'; }       // their hands let go
      if (!blow && left < 0.35) partWays(S);
    } else if (q.mode === 'show') {
      stepShow(S, blow);
    } else if (q.mode === 'brace') {
      if (q.upAt) lift(sstep((q.clock - q.upAt) / 2));
    } else if (q.mode === 'flee') {
      q.sway = S.storm.level * (0.03 + 0.055 * noise2(S.t * 0.9, 21));
      const left = glide(S, 'skating-close', 'skating-close', 1.2, 1);
      if (left < 2.2 && !q.gate) door(S, 1);
      if (left < 0.03) { q.sway = 0; begin(q, 'enter', [[1.5 + R() * 0.3, () => door(S, 0)], [2.6, () => begin(q, 'home')]]); }
    } else if (q.mode === 'enter' || q.mode === 'leave') {
      // Over the threshold: a step deeper into the room is a step into the light
      const e = q.mode === 'enter' ? sstep(q.clock / 1.3) : 1 - sstep((q.clock - 2) / 1.2), y = P.door.y - 0.9 * P.cabin.s * e;
      C.at.y = y / a; C.at.scale = sizeAt(S, P.door.y) * (1 - 0.07 * e);
      q.seen = q.mode === 'enter' ? smooth(1.25, 0.6, q.clock) : smooth(1.4, 2.1, q.clock);
      q.ice += (0 - q.ice) * damp(5, dt);
    } else if (q.mode === 'home') {
      const over = !blow && S.storm.level < 0.2;
      q.inside += ((q.clock > 1.2 && !over ? 1 : 0) - q.inside) * damp(1.6, dt);
      q.nestled += (smooth(0.05, 0.3, noise2(S.t * 0.16, 31)) - q.nestled) * damp(1.2, dt);
      if (over && q.inside < 0.04) {
        q.inside = 0; C.face('front'); C.pose('arm-around', { seconds: 0, look: 'up' });
        const b = 3.6 + R() * 0.8;
        begin(q, 'leave', [[0.7, () => door(S, 1)], [b, () => { C.look('each'); if (R() < 0.6) C.laugh(1.3); }], [b + 1.5 + R() * 0.8, () => {
          const x = P.door.x, y = P.door.y, [hx, hy] = q.home, down = hy - y, bow = R() * 0.5 * Q.s;
          planTo(S, hx, hy, x - bow * 0.3, y + down * 0.35, hx - Q.s * 1.15 - bow, hy - Q.s * 0.3);
          q.step = ''; q.v = 0; q.sound = 2; begin(q, 'back', [[1.3 + R() * 0.5, () => door(S, 0)]]);
        }]]);
      }
    } else if (q.mode === 'back') {
      if (glide(S, 'skating', 'walking', 1.15, 1) < 0.02) settle(S);
    } else if (q.mode === 'sit') {
      if (q.clock > 1.9 && !q.down) { q.down = true; C.pose('sitting', { seconds: 2.2 }); }
      lift(1 - sstep((q.clock - 1.9) / 2));
      if (q.clock > 4.2) { q.down = q.up = false; q.show = null; q.next = S.options.now ? 14 + R() * 8 : 170 + R() * 190; q.mood = 8 + R() * 10; begin(q, 'bench'); }
    }
    q.door += (q.gate - q.door) * damp(4.5, dt);
    if (!q.apart) C.tilt += (q.sway - C.tilt) * damp(13, dt);
    if (q.square) {
      // Out of the last turn he comes to stand on his side again
      const to = Math.round(C.whirl / TAU) * TAU, d = to - C.whirl;
      q.om += (d * 7 - q.om * 5.2) * dt; C.whirl += q.om * dt; if (Math.abs(d) < 0.01 && Math.abs(q.om) < 0.05) { C.whirl = q.om = 0; q.square = false; }
    }
    if (q.show) {
      // The lamp in the hall reaches them near the door
      const glow = c => { const d = Math.hypot(c.at.x - P.door.x, c.at.y * a - P.door.y) / P.cabin.s; q.lamp.warm = smooth(16, 3, d) * (0.35 + 0.65 * q.door) * S.fire; q.lamp.show = 0.5 + 0.38 * smooth(Q.s, Q.s * 0.75, c.at.scale); c.light(q.lamp); };       // small and far away the colours of their coats have to carry them
      if (q.apart) for (const K of q.order) { glow(K.c); K.c.update(dt); } else glow(C);
    }
    if (!q.apart) C.update(dt);
  }
  // Back at the bench: they turn round, then sit down
  function settle(S) { const C = S.couple; begin(S.pair, 'sit'); S.pair.sway = 0; S.pair.down = false; C.pose('standing', { seconds: 1 }); C.face('away', 1.7); }
  const P2Y = (C, a) => C.at.y * a - 0.3;                                                 // the blades, just above the ground line

  /* A hairline from (x0, y0) to (x1, y1) in cells. Flat parts lie on one of two
     heights inside a cell, steeper ones take the stroke that leans their way:
     a thin clean line, never a row of letters. */
  function scratch(fb, x0, y0, x1, y1, a, glow) {
    const dx = x1 - x0, dy = (y1 - y0) * fb.aspect, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(y1 - y0)) * 1.5)), lean = Math.abs(dy) / (Math.abs(dx) + 1e-4);
    for (let i = 0; i <= n; i++) {
      const c = Math.floor(lerp(x0, x1, i / n)), y = lerp(y0, y1, i / n), h = Math.round(y * 2);
      const r = lean > 0.55 ? Math.floor(y) : h & 1 ? (h - 1) / 2 : h / 2 - 1, g = lean > 2.6 ? '│' : lean > 0.55 ? (dx * dy > 0 ? '╲' : '╱') : h & 1 ? '─' : '▁';
      if (!fb.inside(c, r)) continue;
      // It fades by taking on the colour of the ice, so no other character shows through
      const d = r * fb.cols + c;
      fb.ink(d, G[g], lerp((fb.br[d] + fb.lr[d]) / 2, 0.86, a), lerp((fb.bg[d] + fb.lg[d]) / 2, 0.96, a), lerp((fb.bb[d] + fb.lb[d]) / 2, 1, a), 1, glow);
    }
  }

  // Two fine cuts in the ice that glitter and heal
  function drawIce(fb, t, S) {
    const q = S.pair, a = S.aspect, last = [null, null, null, null];
    for (let n = 1; n <= q.trail.length; n++) {
      const e = q.trail[(q.ti + n) % q.trail.length], age = t - e.born, j = e.k, o = last[j];
      if (age > 20) continue;
      last[j] = e;
      if (!o || e.born - o.born > 0.8 || Math.abs(e.x - o.x) > 4) continue;
      const v = Math.pow(1 - age / 20, 1.5) * (0.45 + 0.55 * smooth(8, 24, e.s));
      if (v > 0.04) scratch(fb, o.x, o.y / a, e.x, e.y / a, v * 0.72, 0.25 * v);
    }
    for (const e of q.trail) {
      const age = t - e.born;
      if (age > 12 || e.h > 0.3) continue;
      const tw = noise2(e.h * 900, t * 1.6) * 1.5 + (age < 0.5 ? 0.5 : 0) - 0.25, c = Math.round(e.x), r = Math.floor(e.y / a);
      if (tw > 0.05 && fb.inside(c, r)) fb.ink(r * fb.cols + c, tw > 0.55 && e.s > 15 ? G['✦'] : tw > 0.3 ? G['*'] : G['·'], 0.95, 0.99, 1, Math.min(1, tw * 1.6) * (1 - age / 12), 1.1 * tw);
    }
    if (q.show && q.ice > 0.02) for (const C of q.apart ? [q.order[0].c, q.order[1].c] : [S.couple]) C.reflect(fb, { alpha: 0.46 * q.ice * (1 - 0.6 * S.storm.level), tint: [0.50, 0.60, 0.82], squash: 0.9, fade: 0.75, shift: (c, r) => noise2(c * 0.05, r * 0.7 + t * 0.35) * 1.3 });
  }

  // The moon throws their shadow and that of the bench towards us
  function drawShade(fb, S) {
    const Q = S.P.bench, a = S.aspect, y0 = Q.y - 1.2, len = Q.s * 0.36;
    for (let r = Math.floor(y0 / a); r < Math.min(fb.rows, (y0 + len) / a); r++) {
      const v = clamp(((r + 0.5) * a - y0) / len, 0, 1), x = Q.x + v * Q.s * 0.2, half = Q.half * (1 - 0.1 * v);
      for (let c = Math.max(0, Math.floor(x - half - 2)); c < Math.min(fb.cols, x + half + 3); c++) {
        const e = smooth(half + 1.5, half - 3, Math.abs(c + 0.5 - x)) * (1 - v * v) * 0.52, i = r * fb.cols + c;
        if (e < 0.02) continue;
        const k = 1 - e, m = 1 - e * 0.62;
        fb.br[i] *= k; fb.bg[i] *= k; fb.bb[i] *= m; fb.lr[i] *= k; fb.lg[i] *= k; fb.lb[i] *= m; fb.ir[i] *= k; fb.ig[i] *= k; fb.ib[i] *= m;
      }
    }
  }

  /* ---------- Their dance on the ice ----------
     Hand in hand they skate out, then let go. One of them goes far down the
     lake, the other stays near; she does her spins, he watches or tries one
     himself. They look for each other across the ice, race towards each other,
     he catches her and they whirl, a long hug, a waltz in wide bends, a kiss
     that still drifts, and home hand in hand. What, where, who and how long is
     drawn anew every time.
     Everybody moves in one plane seen in perspective, measured in body
     heights: X to the side, Z away from us. A way is a list of bends that join
     without a corner, speed always grows and fades, bends lean inwards. */

  const TAU = Math.PI * 2, wrap = a => a - Math.round(a / TAU) * TAU;

  // A place on the ice: u 0..1 from left to right, d 0 = far .. 1 = near
  function spot(S, u, d) {
    const q = S.pair, P = S.P, Q = P.bench, G = S.layout.stage, z = lerp(q.far, q.near, d);
    let y = q.eye + z / q.slope;
    const lo = Math.max(G ? G.x0 : 0, S.side.x + S.side.T.cols * 0.36) + z * 0.55, hi = Math.min(G ? G.x1 : S.cols, Q.x + Q.half * lerp(0.35, 0.05, d)) - z * 0.5, x = lerp(lo, hi, u);
    y = offSnow(S, x, y); const s = sizeAt(S, y);
    return { X: (x - q.cx) / s, Z: q.deep / s };
  }
  // A bend from where K is, the way it glides now, to p, arriving in direction h
  function leg(K, p, h, v, stop) {
    const dx = p.X - K.X, dz = p.Z - K.Z, l = Math.hypot(dx, dz) + 1e-4, pts = [], n = 44;
    if (K.v < 0.12) K.h = Math.atan2(dz, dx) + wrap(K.h - Math.atan2(dz, dx)) * 0.35;
    if (h === null) h = Math.atan2(dz, dx) + wrap(Math.atan2(dz, dx) - K.h) * 0.4;
    for (let i = 0, d = 0; i <= n; i++) {
      const t = i / n, a = t * (1 - t) * (1 - t) * l * 1.15, b = -t * t * (1 - t) * l * 1.15, m = t * t * (3 - 2 * t), X = K.X + dx * m + Math.cos(K.h) * a + Math.cos(h) * b, Z = K.Z + dz * m + Math.sin(K.h) * a + Math.sin(h) * b;
      if (i) d += Math.hypot(X - pts[i - 1].X, Z - pts[i - 1].Z);
      pts.push({ X, Z, d });
    }
    K.leg = { pts, i: 0, at: 0, long: pts[n].d, v, stop };
    return K.leg;
  }
  function advance(S, K, turnRate) {
    const dt = S.dt, L = K.leg, X = K.X, Z = K.Z;
    if (L) {
      const left = L.long - L.at;
      if (L.pace) { L.t += dt; const u = Math.min(1, L.t / L.pace), e = u * u * (3 - L.end + (L.end - 2) * u), at = L.long * e; K.v = dt > 0 ? (at - L.at) / dt : K.v; L.at = at; }                        // the race: both arrive together
      else { K.v += (L.v * (L.stop ? Math.min(1, left * 0.95 + 0.07) : 1) - K.v) * damp(1.25, dt); L.at = Math.min(L.long, L.at + K.v * dt); }
      while (L.i < L.pts.length - 2 && L.pts[L.i + 1].d < L.at) L.i++;
      const p = L.pts[L.i], n = L.pts[L.i + 1], e = clamp((L.at - p.d) / (n.d - p.d + 1e-6), 0, 1);
      K.X = lerp(p.X, n.X, e); K.Z = lerp(p.Z, n.Z, e); K.h = Math.atan2(n.Z - p.Z, n.X - p.X);
      if (L.long - L.at < 0.03) K.leg = null;
    } else { K.v *= Math.exp(-dt * 1.5); K.X += Math.cos(K.h) * K.v * dt; K.Z += Math.sin(K.h) * K.v * dt; }
    const w = K.w; K.w += wrap((K.face === undefined ? K.h : K.face) - K.w) * damp(turnRate || 4.5, dt);
    // Into the bend with their whole weight
    const rate = dt > 0 ? wrap(K.w - w) / dt : 0;
    K.lean = clamp(rate * K.v * Math.sin(K.w) * -0.1, -0.15, 0.15);
    put3(S, K, K.X - X, K.Z - Z);
  }
  // A bend that swings out too far, towards the fir or out of sight, gives way softly
  function hemmed(S, x, s) {
    const G = S.layout.stage, lo = Math.max(G ? G.x0 : 0, S.side.x + S.side.T.cols * 0.36) + s * 0.4, hi = (G ? G.x1 : S.cols) - s * 0.6, a = lo - x, b = x - hi;
    return a > 0 ? lo - a / (1 + a / 3) : b > 0 ? hi + b / (1 + b / 3) : x;
  }
  // From the ice to the screen. The figure gets the step in its own direction, so feet and hair follow it
  function put3(S, K, dX, dZ) {
    const q = S.pair, c = K.c, s = q.deep / K.Z, x = hemmed(S, q.cx + K.X * s, s), y = offSnow(S, x, q.eye + s / q.slope), z = sizeAt(S, y);
    c.at.x = x; c.at.y = y / S.aspect; c.at.scale = z;
    const w = c.whirl, along = dX * Math.cos(w) + dZ * Math.sin(w), all = Math.hypot(dX, dZ);
    c.lastX = x - along * z; c.travel(Math.max(0, all - Math.abs(along)));
    K.eye.x = x; K.eye.y = c.at.y - 0.8 * z / S.aspect;
    if (all > 0 && (K.last += all) > 0.09) {
      K.last = 0;
      const mark = (k, ox) => { const e = q.trail[q.ti = (q.ti + 1) % q.trail.length]; e.x = x + ox * z; e.y = P2Y(c, S.aspect); e.born = S.t; e.k = k; e.s = z; e.h = S.rand(); };
      if (K === q.duo) { const g = c.P.gap * Math.cos(w); mark(0, -g); mark(1, g); } else mark(K === q.he ? 2 : 3, 0);
    }
    if (K.v > 0.5 && (q.sound -= S.dt) <= 0) { q.sound = 1.8 + S.rand() * 3; S.sound('skate', { x: clamp(x / S.cols, 0, 1) }); }
  }
  // Blades across the ice: a little cloud of shavings flies ahead
  function shavings(S, K, n) {
    const c = K.c, z = c.at.scale, d = Math.cos(K.h), y = c.at.y - 0.3;
    for (let i = 0; i < n; i++) S.bits.spawn({ x: c.at.x + d * z * 0.1, y, vx: (d * (0.5 + S.rand()) + (S.rand() - 0.5) * 0.9) * z * 0.9, vy: -(0.25 + 0.6 * S.rand()) * z * 0.42, life: 0.4 + S.rand() * 0.5 });
    S.sound('skate', { x: clamp(c.at.x / S.cols, 0, 1) });
  }

  /* One person passes from one figure to another in the middle of a movement:
     joints, hair, steps and gaze are taken along, only the frame they are
     measured in changes. from, to: figures, i: 0 he, 1 she; (ox, oz): the new
     origin seen from the old one, in heights. */
  function pass(from, to, i, ox, oz) {
    const a = from.two[i], b = to.two[i], c0 = Math.cos(from.whirl), n0 = Math.sin(from.whirl), c1 = Math.cos(to.whirl), n1 = Math.sin(to.whirl), r = from.whirl - to.whirl;
    const move = (A, x, z) => { const X = A[x] * c0 + A[z] * n0 - ox, Z = A[z] * c0 - A[x] * n0 - oz; A[x] = X * c1 - Z * n1; A[z] = Z * c1 + X * n1; };
    const h0 = a.J[12];
    b.c.set(a.c); b.J.set(a.J);
    for (let k = 0; k < b.J.length; k += 3) move(b.J, k, k + 2);
    move(b.c, 0, 1); move(b.c, 11, 13); move(b.c, 15, 17);                                  // hips and feet
    b.c[3] += r; b.c[4] += r; b.c[7] += r; b.yaw = a.yaw + r;
    b.pitch = a.pitch; b.roll = a.roll; b.lookP = a.lookP; b.lookE = a.lookE; b.hem = a.hem; b.hemV = a.hemV; b.wet = true; b.spin = 0; b.late[0] = b.late[1] = 0;
    for (let k = 0; k < 5; k++) { b.hx[k] = a.hx[k] - h0 + b.J[12]; b.hy[k] = a.hy[k]; b.hu[k] = a.hu[k]; b.hv[k] = a.hv[k]; }
    to.phase = from.phase; to.t = from.t; to.fit = from.fit; to.mirth = from.mirth; to.calm = from.calm; to.gust = from.gust; to.spin = null; to.tilt = from.tilt; to.speed = 0;
    to.repaint();
  }

  // Everything one of them still has to do: [start, how long] with seconds or a question. No two at once
  function follow(S, K) {
    if (!K.step) { if (!K.plan.length) { K.ready = true; return; } K.step = K.plan.shift(); K.t = 0; if (K.step[0]) K.step[0](); }
    K.t += S.dt;
    const d = K.step[1];
    if (typeof d === 'number' ? K.t >= d : d(K.t)) K.step = null;
  }
  const act = (q, name) => { q.act = name; q.actClock = 0; q.cue = null; };

  function wayOut(S) {
    const q = S.pair, C = S.couple, R = S.rand, a = S.aspect, p = spot(S, 0.3 + 0.35 * R(), 0.55 + 0.3 * R()), s = q.deep / p.Z, x = q.cx + p.X * s, y = q.eye + s / q.slope, X = C.at.x, Y = C.at.y * a, up = Y - y;
    const side = R() < 0.6 ? 1 : -1;                                                     // a wide start round one side or the other
    planTo(S, x, y, X + side * 0.25 * q.near, Y - up * 1.5 - 4, side > 0 ? x + 0.9 * s : x - 0.5 * s, side > 0 ? y - 0.12 * s : y - 0.28 * s, true);
    q.at = 0; q.v = 0; q.step = ''; q.still = false; q.last = 0; q.sound = 1; q.loose = false; begin(q, 'way');
  }

  // Hands let go and each skates off alone
  function partWays(S) {
    const q = S.pair, C = S.couple, R = S.rand, D = q.duo, W = q.way, p = along(W, W.long - 0.1), x0 = p.x, s0 = p.s, e = along(W, W.long);
    const Z = K => q.deep / K, h = Math.atan2(Z(e.s) - Z(s0), (e.x - q.cx) / e.s - (x0 - q.cx) / s0);
    D.X = (C.at.x - q.cx) / C.at.scale; D.Z = Z(C.at.scale);
    for (const [i, K] of [[0, q.he], [1, q.she]]) {
      const c = C.two[i].c, ox = c[0] * Math.cos(C.whirl) + c[1] * Math.sin(C.whirl), oz = c[1] * Math.cos(C.whirl) - c[0] * Math.sin(C.whirl);
      K.X = D.X + ox; K.Z = D.Z - oz; K.h = K.w = h; K.v = q.v; K.leg = null; K.step = null; K.ready = false; K.sway = 0; K.face = undefined; K.last = 0;
      K.c.whirl = h - K.base; pass(C, K.c, i, ox, oz); put3(S, K, 0, 0); K.c.pose('gliding', { seconds: 0.9 });
    }
    q.apart = true; q.duo.v = 0; begin(q, 'show'); act(q, 'apart');
    choreograph(S, h);
  }

  /* Who goes far, who stays, and what they do there. Her moves: a long glide on
     one leg, a fast upright spin, a low one, a turn in passing. */
  function choreograph(S) {
    const q = S.pair, R = S.rand, far = R() < 0.5 ? q.he : q.she, left = (q.he.X < q.she.X) === (R() < 0.75), side = u => left ? u : 1 - u, he = q.he, she = q.she;
    const gone = K => () => !K.leg, turnTo = K => { K.face = undefined; };
    const go = (K, u, d, v, stop) => () => {
      turnTo(K); if (K.c.name !== 'gliding') K.c.pose('gliding', { seconds: 0.9 });
      // Never a way of two steps: then rather to the other side
      let p = spot(S, clamp(side(u), 0, 1), d); if (Math.hypot(p.X - K.X, p.Z - K.Z) < 1.9) p = spot(S, clamp(side(1 - u), 0, 1), d);
      leg(K, p, null, v, stop);
    };
    const halt = K => () => { if (K.v > 0.3) shavings(S, K, 5 + R() * 4 | 0); K.c.pose('standing', { seconds: 0.9 }); };
    const spin = (K, how) => how === 'low'
      ? [[() => K.c.pose('sit-spin', { seconds: 1 }), 0.8], [() => { K.c.twirl(2.4 + R() * 0.7, 3 + (R() * 2 | 0)); S.sound('skate', { x: clamp(K.c.at.x / S.cols, 0, 1) }); }, () => !K.c.spin], [() => K.c.pose('standing', { seconds: 1 }), 0.8],
        ...(R() < 0.5 ? [[() => K.c.twirl(1.5, 2), () => !K.c.spin]] : [])]
      : [[() => K.c.pose('standing', { seconds: 0.8 }), 0.7], [() => { K.c.twirl(2.1 + R() * 0.9, 4 + (R() * 2 | 0)); S.sound('skate', { x: clamp(K.c.at.x / S.cols, 0, 1) }); }, () => !K.c.spin], [null, 0.4 + R() * 0.5]];
    const depth = far === she ? [0.5, 0.22, 0.02] : [0.72, 0.5, 0.78], u = [0.95, 0.12, 0.72 - 0.4 * R()];
    // Two or three of hers, in any order
    const all = ['spiral', 'spin', 'low', 'pass'].sort(() => R() - 0.5), n = R() < 0.55 ? 3 : 2, H = [];
    if (!all.slice(0, n).some(m => m === 'spin' || m === 'low')) all[0] = R() < 0.6 ? 'spin' : 'low';
    for (let i = 0; i < n; i++) {
      const m = all[i], d = clamp(depth[i + 3 - n] + (R() - 0.5) * 0.12, 0, 1), at = clamp(u[i] + (R() - 0.5) * 0.16, 0, 1), v = 1.05 + 0.3 * R(), last = i === n - 1;
      if (m === 'spiral') { const long = 3 + R() * 0.8; H.push([() => { const x = (she.c.at.x - q.cx) / q.near; turnTo(she); she.c.pose('gliding', { seconds: 0.9 }); leg(she, spot(S, x < 0 ? 0.86 + 0.14 * R() : 0.14 * R(), d), null, v + 0.25, last); }, 0.7 + R() * 0.3], [() => she.c.pose('spiral', { seconds: 1.2 }), t => t > long || t > 1.5 && (!she.leg || she.leg.long - she.leg.at < 0.75)], [() => she.c.pose('gliding', { seconds: 1 }), t => t > 0.8 && (!she.leg || !last && she.leg.long - she.leg.at < 0.5)]); }
      else if (m === 'pass') H.push([go(she, at, d, v, last), 0.8 + R() * 0.5], [() => she.c.twirl(1.5 + R() * 0.3, 2), () => !she.c.spin], [null, gone(she)]);
      else H.push([go(she, at, d, v, true), () => !she.leg || she.v < 0.3 && she.leg.long - she.leg.at < 0.4], ...spin(she, m));
    }
    H.push([halt(she), 0.5]);
    // Meanwhile he: a bend the other way, a stop with flying ice, and eyes only for her
    const M = [[go(he, 0.1 + 0.15 * R(), far === he ? 0.45 : 0.8, 1.1 + 0.2 * R(), false), gone(he)]], watch = () => { he.face = Math.atan2(she.Z - he.Z, she.X - he.X); }, eyes = () => { he.c.look(she.eye); };
    M.push([go(he, 0.5 + 0.35 * R(), far === he ? 0.03 : 0.62 + 0.2 * R(), 1.2, true), () => !he.leg || he.v < 0.35 && he.leg.long - he.leg.at < 0.4], [halt(he), 0.6], [() => { watch(); eyes(); }, 1.2 + R()]);
    /* As long as she has not finished he finds something to do: he drifts along
       with her, laughs, and once he tries it too. It does not go quite as well */
    let last = R() < 0.6 ? '' : 'laugh', tried = false;
    he.more = () => {
      const r = R(), what = !tried && last !== 'drift' && r < 0.6 ? 'try' : last === 'drift' ? 'laugh' : 'drift'; last = what;
      if (what === 'try') { tried = true; return [[() => { he.c.look('out'); he.c.twirl(1.5, 1); }, () => !he.c.spin], [() => { he.slip = S.t; S.sound('skate', { x: clamp(he.c.at.x / S.cols, 0, 1) }); }, 1.3], [() => { eyes(); he.c.laugh(1.8); if (!she.c.spin && she.c.name !== 'spiral') she.c.laugh(1.5); }, 1.8 + R() * 0.6]]; }
      if (what === 'laugh') return [[() => { watch(); eyes(); he.c.laugh(1 + R()); }, 1.8 + R() * 1.4]];
      return [[() => { he.face = undefined; const p = spot(S, R(), clamp((far === he ? 0.08 : 0.72) + (R() - 0.5) * 0.3, 0, 1)); he.c.pose('gliding', { seconds: 0.9 }); eyes(); leg(he, p, null, 0.8 + 0.2 * R(), true); }, () => !he.leg || he.v < 0.3 && he.leg.long - he.leg.at < 0.3], [() => { he.c.pose('standing', { seconds: 0.9 }); watch(); }, 0.8 + R()]];
    };
    if (R() < 0.7) M.push(...he.more());
    he.plan = M; she.plan = H;
  }

  // The race: both ways end in one place at one time, he on his side of it, she on hers
  function race(S, hurry) {
    const q = S.pair, A = q.he, B = q.she, R = S.rand, dx = B.X - A.X, dz = B.Z - A.Z, D = Math.hypot(dx, dz), far = A.Z > B.Z ? A : B, k = D < 2.5 ? 0.5 : far === A ? 0.7 + R() * 0.12 : 0.3 - R() * 0.12;
    const M = { X: A.X + dx * k, Z: A.Z + dz * k }, h = Math.atan2(dz, dx), e = 0.2, pace = clamp(D * 0.76 / (hurry ? 1.75 : 1.3), 2.2, 5), bow = hurry ? 0.1 : (R() - 0.5) * 0.9;
    for (const [K, dir, sgn] of [[A, h, -1], [B, h + Math.PI, 1]]) {
      K.plan = []; K.step = null; K.face = undefined; K.slip = 0; K.v = 0.13; K.h = dir + bow;
      const L = leg(K, { X: M.X + sgn * Math.cos(h) * e, Z: M.Z + sgn * Math.sin(h) * e }, dir, 1, false);
      L.pace = pace; L.t = 0; L.end = hurry ? 0.5 : 1.5; K.v = 0; K.c.look((K === A ? B : A).eye); K.c.pose('gliding', { seconds: 0.8, look: (K === A ? B : A).eye });
    }
    q.meet = M; q.open = pace - 1.5; act(q, hurry ? 'rush' : 'race');
  }

  // Two figures become one again
  function join(S) {
    const q = S.pair, C = S.couple, D = q.duo, A = q.he, B = q.she, h = Math.atan2(B.Z - A.Z, B.X - A.X);
    D.X = (A.X + B.X) / 2; D.Z = (A.Z + B.Z) / 2; D.h = A.Z > B.Z ? A.h : B.h; D.v = 0.25; D.leg = null; D.last = 0; D.lean = 0;
    C.face('front'); C.whirl = h;
    pass(A.c, C, 0, D.X - A.X, -(D.Z - A.Z)); pass(B.c, C, 1, D.X - B.X, -(D.Z - B.Z));
    q.apart = false; q.om = q.omTo = 0; put3(S, D, 0, 0);
  }

  function stepShow(S, blow) {
    const q = S.pair, C = S.couple, R = S.rand, dt = S.dt, D = q.duo, x = clamp(C.at.x / S.cols, 0, 1);
    q.actClock += dt; q.ice += (1 - q.ice) * damp(5, dt);
    let at = q.actClock; const cue = (n, t, fn) => { if ((q.cue || 0) === n && at >= t) { q.cue = n + 1; fn(); } };
    if (q.apart) {
      const [A, B] = [q.he, q.she];
      if (blow && q.act !== 'rush') { if (q.act !== 'alarm') { act(q, 'alarm'); at = 0; for (const K of [A, B]) { K.plan = []; K.step = null; K.leg = null; K.slip = 0; } } }
      if (q.act === 'apart') {
        follow(S, A); follow(S, B);
        if (A.ready && !B.ready && (B.plan.length > 1 || B.leg)) { A.ready = false; A.plan = A.more(); }
        // Whoever is ready first waits and watches the other
        for (const [K, O] of [[A, B], [B, A]]) if (K.ready && !K.leg) { K.face = Math.atan2(O.Z - K.Z, O.X - K.X); if (K.c.gaze !== 'at') K.c.look(O.eye); }
        if (A.ready && B.ready && !A.c.spin && !B.c.spin) { act(q, 'gaze'); q.pause = 1.2 + R() * 1.1; }
      } else if (q.act === 'gaze' || q.act === 'alarm') {
        // Across the whole ice they look at each other
        const face = q.act === 'gaze' || !A.c.spin && !B.c.spin;
        if (face) for (const [K, O] of [[A, B], [B, A]]) { K.face = Math.atan2(O.Z - K.Z, O.X - K.X); if (K.c.gaze !== 'at') K.c.look(O.eye); if (K.c.name !== 'standing') K.c.pose('standing', { seconds: 0.8 }); }
        if (q.act === 'gaze' ? at > q.pause : face && at > 0.7) race(S, blow);
      } else {
        for (const K of [A, B]) if (at > q.open && K.c.name === 'gliding') K.c.pose('reaching', { seconds: 0.8, look: (K === A ? B : A).eye });
        if (!A.leg && !B.leg || Math.hypot(A.X - B.X, A.Z - B.Z) < 0.46) {
          shavings(S, A.Z > B.Z ? B : A, 5);
          for (const K of [A, B]) advance(S, K, 7);
          join(S);
          if (blow) { q.square = true; D.v = 0.1; brace(S, false, 0); return; }
          act(q, 'meet'); q.high = R() < 0.72; q.turn = R() < 0.5 ? 1 : -1; q.hold = 2.6 + R() * 1.2;
          C.pose(q.high ? 'lifting' : 'hugging', { seconds: q.high ? 0.8 : 0.7 });
          return;
        }
      }
      for (const K of [A, B]) {
        // A slip: arms, knees, everything sways, then he stands
        const t = K.slip ? S.t - K.slip : 9; K.sway = t < 1.8 ? 0.2 * Math.sin(t * 8.2) * smooth(0, 0.25, t) * Math.exp(-1.5 * t) : 0;
        advance(S, K, q.act === 'race' || q.act === 'rush' ? 7 : 4.5);
        K.c.whirl += wrap(K.w - K.base - K.c.whirl);
        K.c.tilt += (K.lean + K.sway - K.c.tilt) * damp(K.sway ? 14 : 5, dt);
      }
      q.order.sort((a, b) => b.Z - a.Z);
      return;
    }
    // Together
    q.sway = D.lean * 0.6;
    if (blow) { D.leg = null; D.v *= Math.exp(-dt * 1.2); q.omTo = 0; q.sway = 0; }
    else if (q.act === 'meet') {
      // Caught: the speed they came with goes into the turn
      const up = q.high ? 3 : 1.5;
      q.omTo = q.turn * (at < up ? q.high ? 3.3 : 1.7 : 0.22);
      cue(0, q.high ? 1.2 : 0.8, () => C.laugh(q.high ? 1.9 : 1.2));
      cue(1, up, () => { if (q.high) C.pose('hugging', { seconds: 1.1 }); });
      cue(2, up + 1.1 + q.hold, () => { act(q, 'waltz'); waltz(S); });
    } else if (q.act === 'waltz') {
      const L = D.leg, n = q.route.length;
      q.omTo = C.spin ? q.turn * 0.12 : q.turn * (0.62 + 0.4 * noise2(S.t * 0.35, 50));
      if (!L || !n && L.long - L.at < 0.4) { if (!n) { act(q, 'kiss'); q.hold = 2.4 + R() * 1.4; C.look('each'); } }
      if (L && n && L.long - L.at < 0.06 || !L && n) next(S);
      if (q.twirls.length && at > q.twirls[0] && !C.busy) { q.twirls.shift(); C.twirl(1.8 + R() * 0.3, R() < 0.25 ? 2 : 1); }
    } else if (q.act === 'kiss') {
      // It still glides and still turns, slower and slower, until they face home
      if (!q.cue) { q.cue = 0; const w = C.whirl + q.turn * 0.6, to = q.turn > 0 ? Math.ceil(w / TAU) * TAU : Math.floor(w / TAU) * TAU; q.from = C.whirl; q.to = Math.abs(to - C.whirl) > 4.6 ? Math.round(C.whirl / TAU) * TAU : to; q.spanT = 2.2 + q.hold + 0.9; }
      cue(0, 0.35, () => { if (!C.spin) C.pose('kiss', { seconds: 1.9 }); else q.cue = 0; });
      cue(1, 1.9, () => S.sound('kiss', { x }));
      cue(2, 2.2 + q.hold, () => { C.pose('hugging', { seconds: 1.1 }); });
      q.om = q.omTo = 0; C.whirl = lerp(q.from, q.to, sstep(at / q.spanT));
      cue(3, q.spanT + 0.35, () => { C.whirl = 0; homeward(S); });
      if (q.mode !== 'show') return;
    }
    q.om += (q.omTo - q.om) * damp(q.act === 'meet' && at < 1 ? 2.6 : 1.5, dt); C.whirl += q.om * dt;
    const keep = D.w; advance(S, D); D.lean = clamp(wrap(D.w - keep) / Math.max(dt, 1e-3) * D.v * -Math.sin(D.w) * 0.09, -0.09, 0.09);
  }

  // Wide drifting bends: places round an oval, the sense of it and the way round differ
  function waltz(S) {
    const q = S.pair, R = S.rand, C = S.couple, dir = R() < 0.5 ? 1 : -1, th = R() * TAU, n = (S.P.wide ? 5 : 4) + (R() * 2 | 0);
    q.route = Array.from({ length: n }, (_, i) => { const a = th + dir * i * (1.25 + 0.3 * R()), k = 0.75 + 0.25 * R(); return spot(S, 0.5 + 0.5 * k * Math.cos(a), clamp(0.62 + 0.38 * k * Math.sin(a), 0, 1)); });
    q.route.push(spot(S, 0.45 + 0.35 * R(), 0.72 + 0.2 * R()));
    q.twirls = [2 + R() * 2]; if (R() < 0.8) q.twirls.push(q.twirls[0] + 4.2 + R() * 3);
    q.duo.h = Math.atan2(q.route[0].Z - q.duo.Z, q.route[0].X - q.duo.X);
    C.pose('dancing', { seconds: 1.5 }); next(S);
  }
  function next(S) {
    const q = S.pair, D = q.duo, p = q.route.shift(), n = q.route[0];
    leg(D, p, n ? Math.atan2(n.Z - D.Z, n.X - D.X) : null, 0.92 + 0.25 * S.rand(), false);
    if (!n) D.leg.v = 0.6;
  }
  function homeward(S) {
    const q = S.pair, C = S.couple, Q = S.P.bench, R = S.rand, x = C.at.x, y = C.at.y * S.aspect, [hx, hy] = q.home, s = C.at.scale, away = Math.min(1, (hy - y) / Q.s);
    planTo(S, hx, hy, x + (0.3 - R() * 1.2) * s, y - 0.35 * s * R(), hx - Q.s * (0.9 + 0.5 * R()), hy - Q.s * (0.3 + 0.15 * away));
    q.act = ''; q.step = ''; q.v = q.duo.v; q.sound = 1.5; q.sway = 0; begin(q, 'back');
  }

  const HUSH = { fog: HAZE, fogAmount: 0, alpha: 1 };
  function drawContact(fb, S, C, k, wide) {
    const a = S.aspect, half = C.at.scale * wide, x = C.at.x + C.at.scale * 0.05, y = C.at.y * a + 0.3, tall = Math.max(1, C.at.scale * 0.055);
    for (let r = Math.floor((y - tall) / a); r <= (y + tall) / a; r++) for (let c = Math.floor(x - half); c <= x + half; c++) {
      if (!fb.inside(c, r)) continue;
      const i = r * fb.cols + c, u = (c + 0.5 - x) / half;
      for (let h = 0; h < 2; h++) {
        const v = ((r + 0.25 + h * 0.5) * a - y) / tall, e = 0.5 * k * smooth(1, 0.2, u * u + v * v); if (e < 0.02) continue;
        if (h) { fb.lr[i] *= 1 - e; fb.lg[i] *= 1 - e; fb.lb[i] *= 1 - 0.7 * e; } else { fb.br[i] *= 1 - e; fb.bg[i] *= 1 - e; fb.bb[i] *= 1 - 0.7 * e; }
      }
    }
  }

  function drawPair(fb, t, S) {
    const A = S.benchArt, C = S.couple, q = S.pair, Q = S.P.bench;
    drawShade(fb, S);
    // On the lake they are beyond the bench, on it they sit between seat and back
    const beyond = q.apart || C.at.y * S.aspect < q.home[1] - 0.6;
    if (!beyond) fb.blit(A.seat, A.col, A.row);
    HUSH.alpha = q.seen;
    if (q.seen > 0.02) for (const K of q.apart ? q.order : [q.duo]) {
      const c = K.c;
      if (q.mode !== 'bench') drawContact(fb, S, c, (0.6 + 0.3 * q.ice) * q.seen * (1 - 0.6 * S.storm.level), q.apart ? 0.2 : 0.36);
      // Distance and driving snow take some of their colour
      HUSH.fogAmount = clamp(0.2 * (1 - c.at.scale / Q.s) + 0.26 * S.storm.level, 0, 0.42);
      c.draw(fb, HUSH);
    }
    if (beyond) fb.blit(A.seat, A.col, A.row);
    S.pets.draw(fb, 'bench');
    fb.blit(A.back, A.col, A.row);
    const N = S.sapling;
    if (turn(S, N, 15)) {
      N.sub.clear(); N.fb.clear();
      plant(N.sub, N.T, N.x - N.col0, N.y - N.row0 * S.aspect, sway(S, N.x, 5, t, 0.045 * S.P.bench.s), t, 1);
      N.sub.resolve(N.fb, 0, 0, { ramp: 'soft', fill: 0.97, ink: 1, grain: 0.05 });
      for (let i = 0; i < N.fb.n; i++) N.fb.ia[i] *= 0.6;                                   // twigs are brush strokes, not letters
    }
    fb.blit(N.fb, N.col0, N.row0);
  }

  /* ========================================
     SNOW
     ======================================== */

  function makeSnow(S) {
    const area = clamp(S.cols * S.rows / 23100, 0.35, 1.6), tints = Color.palettes.snow;
    return new Particles({
      max: Math.round(900 * area), rate: 0,
      depth: {
        far: { weight: 0.46, speed: [3.2, 5.2], alpha: [0.3, 0.55], wind: 0.5 },
        mid: { weight: 0.36, speed: [5.2, 8], alpha: [0.55, 0.85], wind: 0.85 },
        close: { weight: 0.18, speed: [7.5, 11.5], alpha: [0.85, 1], wind: 1.25 }
      },
      spawn(p, S) {
        p.a = p.vy; p.color = tints[(S.rand() * tints.length) | 0];
        p.b = p.depth === 2 && S.rand() < 0.24 ? (S.rand() < 0.6 ? 0 : 1) : -1;        // a crystal, or a single character
        p.c = [1.4, 2.6, 4][p.depth];                                                    // width of its swaying
        p.d = 0.55 + S.rand() * 0.7; p.spin = (S.rand() - 0.5) * 1.6;
        p.g = p.depth === 0 ? 0 : p.depth === 1 ? DUST[(S.rand() * 3) | 0] : FLAKE[(S.rand() * FLAKE.length) | 0];
      },
      step(p, S, dt) {
        // Two sines of different length, so no flake ever repeats itself
        const st = S.storm.level, sw = Math.sin(p.age * p.d * 1.7 + p.phase) * p.c + Math.cos(p.age * p.d * 2.9 + p.phase * 2) * p.c * 0.45;
        const tx = S.wind.at(p.x, p.y) * 15 * p.wind + sw, ty = p.a * (1 + st * 1.1) * (1 + 0.16 * Math.sin(p.age * p.d + p.phase));
        S.pointer.disturb(p, 17, 330, dt, S.aspect);
        p.vx += (tx - p.vx) * damp(2.4, dt); p.vy += (ty - p.vy) * damp(2.1, dt);
        if (p.x < -12) p.x += S.cols + 22; else if (p.x > S.cols + 12) p.x -= S.cols + 22;
        if (p.depth && p.vy > 0 && S.acc.land(p.x, p.y, p.vy * dt, p.depth === 2 ? 1 : 0.55, 0.76, 0.85, 1)) return false;
      },
      draw(fb, p) {
        const c = Math.floor(p.x), r = Math.floor(p.y);
        // Faint flakes pass behind Santa: on a solid block they would only grey it
        if (fb.inside(c, r) && (p.depth === 0 || p.alpha < 0.45) && BLOCKS.has(fb.gl[r * fb.cols + c])) return;
        if (p.b >= 0) {
          // A near crystal catches the light as it turns
          const o = Math.abs(Math.cos(p.rot));
          if (!fb.inside(c, r)) return;
          fb.ink(r * fb.cols + c, o > 0.72 ? G['❄'] : o > 0.4 ? G['❅'] : o > 0.16 ? G['✻'] : G['✦'], 1, 1, 1, p.alpha, 0.55 + 0.9 * o);
          return;
        }
        if (!fb.inside(c, r)) return;
        const i = r * fb.cols + c, q = p.y - r, k = p.color;
        // Fine flakes use the height of the mark inside the cell: smoother fall
        if (p.depth === 0) fb.ink(i, q < 0.34 ? G["'"] : q < 0.67 ? G['·'] : G['.'], k[0] * 0.9, k[1] * 0.95, k[2], p.alpha, 0);
        else if (p.depth === 1) fb.ink(i, q < 0.3 ? G['°'] : p.g, k[0], k[1], k[2], p.alpha, 0.12);
        else fb.ink(i, p.g, k[0], k[1], k[2], p.alpha, 0.42);
      }
    }, S);
  }

  // Loose bits for clicks: a puff that blows apart
  function makeBits(S) {
    return new Particles({
      max: 160, rate: 0,
      spawn(p, S) { p.g = BITS[(S.rand() * BITS.length) | 0]; },
      step(p, S, dt) { p.vx += (S.wind.x * 12 - p.vx) * damp(2.6, dt); p.vy += (7 - p.vy) * damp(1.7, dt); if (p.vy > 0 && S.acc.land(p.x, p.y, p.vy * dt, 0.4, 0.8, 0.88, 1)) return false; },
      draw(fb, p) {
        const c = Math.round(p.x), r = Math.round(p.y), k = clamp((p.life - p.age) / p.life, 0, 1);
        if (fb.inside(c, r)) fb.ink(r * fb.cols + c, k > 0.35 ? p.g : G['·'], 0.92, 0.96, 1, Math.min(1, k * 1.6), 0.6 * k);
      }
    }, S);
  }

  /* ========================================
     VISITORS: Santa, a shooting star, the storm
     ======================================== */

  /* The flight: even speed across, height from three noises of unrelated
     length. No two passes share an arc, and none of them is a sine wave. */
  function flightY(q, x) {
    const n = noise2(x * 0.0065 + q.seed, 1.7) * 12 + noise2(x * 0.0145 + q.seed * 3, 5.1) * 5 + noise2(x * 0.034, q.seed) * 1.1;
    return q.y + n * q.wild - q.lift * Math.exp(-Math.pow((x - q.mx) / 62, 2));
  }

  const TEAM = [7, 22, 37], SLED = 55.5;                                                // places behind the leader's nose

  function updateSanta(S) {
    const q = S.santa, P = S.P, dt = S.dt;
    if (!q.on) {
      q.next -= dt;
      if (q.next <= 0 && S.storm.level < 0.15) {
        q.on = true; q.dir = q.runs % 2 ? -1 : 1; q.runs++;
        const way = Math.max(0.8, Math.min(1.3, P.k * 1.14));                                // scale of the path
        /* Size: half of what it was (1.28), so he reads as far away. Tried at 1,
           0.7, 0.58 and 0.5 before the moon, the aurora and the plain sky. At
           half size the old drawing lost its antler tines and the curl of the
           runner, because strokes got thinner than one cut. With strokes that
           never fall below a cut (thin), plain antlers and a lower sack, team,
           sleigh and Santa's cap read at once, so half it is. 0.72 is the floor:
           below it legs are single dots, and phones stop there. */
        q.k = Math.max(0.72, way * 0.64); q.len = 66 * q.k;
        q.x = q.dir > 0 ? -8 : S.W + 8; q.speed = (S.W + 116 * way) / (P.wide ? 29 : 21);
        q.y = P.Y(0.13 + S.rand() * 0.05); q.wild = way * (P.wide ? 1 : 0.42); q.mx = P.moon.x; q.phase = 0; q.drops = 0;
        // Bend this pass so that the team crosses the face of the moon. Of a few
        // random paths take the one that best clears the summit and the screen's edge.
        const aim = P.wide ? 1.5 * q.k + (S.rand() - 0.5) * 6 * way : -1.6, high = 10.5 * q.k + 1, low = P.Y(0.17) - 5 * q.k;
        const card = P.wide && S.layout.card, over = card && { x0: card.x0, x1: card.x1 + 4, y: card.y0 * S.aspect - 5.5 * q.k };      // above the card, not behind it
        let best = 1e9, seed = 0, lift = 0;
        for (let n = 0; n < 20; n++) {
          q.seed = S.rand() * 500; q.lift = 0; q.lift = flightY(q, P.moon.x) - P.moon.y - aim;
          let e = Math.max(0, flightY(q, P.X(0.355)) - low) * 6;
          for (let u = -0.15; u < 0.75; u += 0.06) e += Math.max(0, high - flightY(q, P.X(u)));
          if (over) for (let x = over.x0; x < over.x1; x += 8) e += Math.max(0, flightY(q, x) - over.y) * 1.5;
          if (e < best) { best = e; seed = q.seed; lift = q.lift; }
        }
        q.seed = seed; q.lift = lift;
        q.drop = S.W * 0.16; q.bell = 0.3;
      }
    } else {
      q.x += q.dir * q.speed * dt; q.phase += dt * 9.5; q.drop -= q.speed * dt;
      const back = q.x - q.dir * SLED * q.k, u = P.U(back), mid = (q.x - q.dir * q.len * 0.5) / S.W;
      // Bells, nearly in time with the gallop, loudest while he is overhead
      if ((q.bell -= dt) <= 0 && mid > -0.06 && mid < 1.06) { q.bell = 0.85 + 0.35 * S.rand(); S.sound('bells', { x: clamp(mid, 0, 1), power: 0.18 + 0.82 * Math.exp(-Math.pow((mid - 0.5) / 0.27, 2)) }); }
      if (q.drop <= 0 && q.drops < (P.wide ? 6 : 4) && u > -0.4 && u < 0.62) {
        q.drops++; q.drop = S.W * (0.07 + 0.07 * S.rand());
        const g = q.gifts.find(e => !e.on) || (q.gifts.push({}), q.gifts[q.gifts.length - 1]);
        Object.assign(g, { on: true, x: back - q.dir * 9 * q.k, y: flightY(q, back) + q.k,   // over the back of the sleigh
          vx: q.dir * q.speed * 0.35, vy: 1, age: 0, seed: S.rand() * 90, k: Math.max(0.6, q.k / 1.28) });
      }
      if (q.dir > 0 ? q.x - q.len > S.W + 4 : q.x + q.len < -4) { q.on = false; q.next = 25 + S.rand() * 20; }
    }
    for (const g of q.gifts) {
      if (!g.on) continue;
      g.age += dt;
      // Light parcels: they swing from side to side on the way down
      g.vx += (S.wind.x * 9 + Math.sin(g.age * 1.9 + g.seed) * 5 - g.vx) * damp(1.5, dt); g.vy += (9.5 * g.k - g.vy) * damp(1.1, dt);
      g.x += g.vx * dt; g.y += g.vy * dt;
      if (g.y > P.Y(0.64)) g.on = false;
    }
  }

  /* Drawn facing right, feet down, in simple shapes with clear gaps: at this
     size a limb is one or two steps wide, so anything finer would be noise.
     thin(w) keeps every stroke at least as wide as one cut. */
  function reindeer(c, ph, thin) {
    c.beginPath(); c.moveTo(-3.4, -0.9); c.quadraticCurveTo(-0.8, -1.7, 1.5, -1.6);      // back
    c.lineTo(3.5, -4.6); c.lineTo(5.3, -3.6); c.quadraticCurveTo(4.5, -0.7, 3.4, 0.9);   // neck and chest
    c.quadraticCurveTo(2.3, 1.9, 0.8, 1.1); c.quadraticCurveTo(-0.8, 0.6, -2.2, 1.1);    // belly
    c.quadraticCurveTo(-4.2, 1.2, -3.4, -0.9); c.fill();
    c.beginPath(); c.moveTo(3.6, -4.9); c.lineTo(5.2, -5.4); c.lineTo(7.5, -4.1); c.lineTo(7.2, -3.2); c.lineTo(4.8, -3.2); c.fill();   // head
    c.beginPath(); c.moveTo(-3.1, -1.1); c.lineTo(-4.5, -1.9); c.lineTo(-3.5, 0.1); c.fill();   // tail
    c.lineWidth = thin(0.54); c.beginPath();                                             // antlers: one sweeps back, one stands up
    c.moveTo(4.4, -4.9); c.lineTo(2.6, -6.5); c.lineTo(1.9, -8.7);
    c.moveTo(5, -5); c.lineTo(5.9, -6.8); c.lineTo(5.5, -9.1); c.stroke();
    // Gallop: both pairs reach out, then gather under the body; never crossing
    const leg = (x, a, b) => {
      const kx = x + Math.sin(a) * 2.2, ky = 0.6 + Math.cos(a) * 2.2;
      c.lineWidth = thin(1.05); c.beginPath(); c.moveTo(x, 0.5); c.lineTo(kx, ky); c.stroke();
      c.lineWidth = thin(0.8); c.beginPath(); c.moveTo(kx, ky); c.lineTo(kx + Math.sin(b) * 2.3, ky + Math.cos(b) * 2.3); c.stroke();
    };
    const f = Math.sin(ph) * 0.5, g = Math.sin(ph - 0.5) * 0.5;
    leg(2.6, 0.85 + f * 0.7, 0.45 + f * 1.4); leg(1.7, 0.25 + g * 0.8, -0.4 + g * 1.4);
    leg(-2.7, -0.7 - f * 0.7, -0.95 - f * 0.8); leg(-1.9, 0.02 - g * 0.7, -0.45 - g * 0.8);
  }

  function sleigh(c, t, thin) {
    // Runner with its curl, struts, then the body: high back, open top, raised front
    c.lineWidth = thin(0.85); c.beginPath(); c.moveTo(-7.8, 5); c.lineTo(5.6, 5); c.quadraticCurveTo(9.8, 4.9, 9.7, 1.6); c.quadraticCurveTo(9.4, -0.7, 7.7, 0.1); c.stroke();
    c.beginPath(); c.moveTo(-4.4, 4.8); c.lineTo(-4, 2.8); c.moveTo(3.4, 4.8); c.lineTo(3, 2.8); c.stroke();
    c.beginPath(); c.moveTo(-9, -4.4); c.lineTo(-7.3, -4.7); c.quadraticCurveTo(-6.4, -0.4, -4.4, -0.2); c.lineTo(3.4, -0.2);
    c.quadraticCurveTo(5.4, -0.3, 6, -2); c.lineTo(7, -1.6); c.quadraticCurveTo(6.9, 3, 3.4, 3.2); c.lineTo(-4, 3.2); c.quadraticCurveTo(-7.8, 2.6, -9, -4.4); c.fill();
    c.beginPath(); c.ellipse(-4.3, -1.8, 2.1, 2.4, -0.12, 0, 7); c.fill();                 // sack with its tied neck
    c.beginPath(); c.moveTo(-4.8, -3.8); c.lineTo(-5.7, -5.2); c.lineTo(-3.9, -5.2); c.lineTo(-4.2, -3.8); c.fill();
    c.beginPath(); c.ellipse(0.9, -1.8, 2.7, 2.9, 0, 0, 7); c.fill();                      // Santa: round body, head, beard
    c.beginPath(); c.arc(1.5, -6, 1.5, 0, 7); c.fill(); c.beginPath(); c.moveTo(1.4, -5.6); c.lineTo(3.5, -6); c.lineTo(3.9, -4.6); c.lineTo(2.7, -3.4); c.lineTo(1, -4); c.fill();
    const flap = Math.sin(t * 5) * 0.35;                                                   // his cap, and its ball that swings behind
    c.lineWidth = 0.95; c.beginPath(); c.moveTo(-0.2, -7); c.lineTo(3.3, -7.4); c.stroke();
    c.beginPath(); c.moveTo(3, -7.4); c.quadraticCurveTo(2.3, -10.3, -0.1, -10); c.lineTo(-2.1, -8.7 + flap); c.lineTo(-1.6, -8 + flap); c.quadraticCurveTo(-0.3, -8.9, 0, -7); c.fill();
    c.beginPath(); c.arc(-2.3, -7.9 + flap, 0.95, 0, 7); c.fill();
    c.lineWidth = 1.25; c.beginPath(); c.moveTo(2.2, -3.2); c.lineTo(5.9, -3.8); c.stroke();   // the arm with the reins
  }

  /* A dark shape on a bright sky has to be cut, not written. Inside it is
     solid paint. Each cell of the edge takes the block character, together
     with the two background halves of the cell, that comes closest to the real
     outline: two steps across and eight down. Some cuts are made the other
     way round, a dark cell with a block of sky laid over it. */
  const CUTS = [];
  {
    const add = (g, on, up, low, sky, cost) => CUTS.push({ g: glyph(g), up, low, sky, cost, on: Float32Array.from({ length: 16 }, (_, i) => on(i & 1, i >> 1) ? 1 : 0) });
    const LOW = Array.from('▁▂▃▄▅▆▇');
    add('█', () => true, 1, 1, 0, 0); add('▀', (c, r) => r < 4, 0, 0, 0, 0);
    for (let h = 1; h < 8; h++) add(LOW[h - 1], (c, r) => r >= 8 - h, 0, 0, 0, 0);
    for (const h of [2, 3, 5, 6]) add(LOW[7 - h], (c, r) => r < h, 1, h > 4 ? 1 : 0, 2, 0.8);
    for (const side of [0, 1]) {
      const same = side ? '▐' : '▌', other = side ? '▌' : '▐';
      for (const [up, low] of [[0, 0], [1, 0], [0, 1]]) add(same, (c, r) => c === side || (r < 4 ? up : low), up, low, 0, up || low ? 0.5 : 0);
      for (const up of [1, 0]) add(other, (c, r) => c === side && (r < 4) === !!up, up, 1 - up, 1, 0.8);
    }
  }
  // A drawing surface with 4 x 8 points per cell, and the list of cuts made from it
  function cutter(S, cols, rows) {
    return { cols, rows, art: S.painter(cols * 2, Math.ceil(rows * 8 / 3)), n: 0, cell: new Uint16Array(cols * rows), cut: new Uint8Array(cols * rows) };
  }
  const BLOCKS = new Set(CUTS.map(k => k.g));
  const L16 = new Float32Array(16);
  function carve(T, aspect, draw) {
    const c = T.art.ctx, W = T.cols * 4, H = T.rows * 8;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, T.art.canvas.width, T.art.canvas.height); c.setTransform(4, 0, 0, 8 / aspect, 0, 0);
    c.save(); c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = c.lineJoin = 'round'; draw(c); c.restore();
    const px = c.getImageData(0, 0, W, H).data;
    T.n = 0;
    for (let r = 0; r < T.rows; r++) for (let q = 0; q < T.cols; q++) {
      let sum = 0;
      for (let y = 0, i = (r * 8 * W + q * 4) * 4 + 3; y < 8; y++, i += W * 4) {
        const a = (px[i] + px[i + 4]) / 510, b = (px[i + 8] + px[i + 12]) / 510;
        L16[y * 2] = a; L16[y * 2 + 1] = b; sum += a + b;
      }
      if (sum < 1.2) continue;
      let best = sum * 0.92, pick = -1;                                                    // leaving the cell alone counts too
      if (sum > 15.2) pick = 0;
      else for (let k = 0; k < CUTS.length; k++) {
        const on = CUTS[k].on; let e = CUTS[k].cost;
        for (let i = 0; i < 16 && e < best; i++) e += Math.abs(on[i] - L16[i]);
        if (e < best) { best = e; pick = k; }
      }
      if (pick >= 0) { T.cell[T.n] = r * T.cols + q; T.cut[T.n++] = pick; }
    }
  }
  // Lay the cuts over the scene, dusky in open sky and darkest before the moon
  function shadow(fb, S, T, x0, y0, tone, alpha) {
    const M = S.P.moon, cover = S.atlas.coverage;
    for (let q = 0; q < T.n; q++) {
      const c = T.cell[q] % T.cols + x0, r = ((T.cell[q] / T.cols) | 0) + y0;
      if (!fb.inside(c, r)) continue;
      const d = r * fb.cols + c, K = CUTS[T.cut[q]], m = smooth(M.r * 1.5, M.r, Math.hypot(c + 0.5 - M.x, (r + 0.5) * S.aspect - M.y));
      const R = lerp(tone[0], SHADE[0], m), Gr = lerp(tone[1], SHADE[1], m), B = lerp(tone[2], SHADE[2], m);
      let sr = R, sg = Gr, sb = B;
      if (K.sky) {
        const k = Math.min(1, cover[fb.gl[d]] * 1.35) * fb.ia[d];
        const e = K.sky > 1 ? 1 : 0.5, f = 1 - e;                                          // under a dark top: the colour of the lower half
        sr = lerp(fb.br[d] * f + fb.lr[d] * e, fb.ir[d], k); sg = lerp(fb.bg[d] * f + fb.lg[d] * e, fb.ig[d], k); sb = lerp(fb.bb[d] * f + fb.lb[d] * e, fb.ib[d], k);
      }
      if (K.up || K.low) fb.halves(d, R, Gr, B, K.up * alpha, R, Gr, B, K.low * alpha);
      fb.ink(d, K.g, sr, sg, sb, K.sky ? 1 : alpha, 0);
    }
  }
  // Light spills over a thing in front of it; hold it back where the shape is
  function shield(fb, T, x0, y0, k) {
    for (let r = Math.max(0, y0); r < Math.min(fb.rows, y0 + T.rows); r++) for (let c = Math.max(0, x0), d = r * fb.cols + c; c < Math.min(fb.cols, x0 + T.cols); c++, d++) fb.glow[d] *= k;
  }

  const INDOORS = [0.26, 0.10, 0.05], SHADE = [0.012, 0.018, 0.06], DUSK = [0.05, 0.075, 0.19], PARCEL = [0.10, 0.14, 0.31];

  function drawSanta(fb, t, S) {
    const q = S.santa, a = S.aspect;
    if (!q.on) return;
    const k = q.k, d = q.dir, thin = w => Math.max(w, 0.8 / k);
    if (!q.arts) {
      const box = (w, h) => cutter(S, Math.ceil(w * k) + 2, Math.ceil(h * k / a) + 2);
      q.arts = [box(18, 20), box(18, 20), box(18, 20), box(24, 25)];
    }
    // Redrawn 32 times a second, at most two of the four in one frame
    if (q.drawn !== q.runs) { q.drawn = q.runs; q.pose = null; }
    const all = !q.pose, late = all ? [0, 1, 2, 3] : [0, 1, 2, 3].filter(i => t >= q.pose[i].next).sort((i, j) => q.pose[i].next - q.pose[j].next).slice(0, 2);
    if (all) q.pose = [];
    for (const i of late) {
      // Each one sits on the path at its own place, so the team bends with it.
      // Positions follow the steps of the cuts: the outline moves, it does not boil.
      const x = q.x - d * (i < 3 ? TEAM[i] : SLED) * k, y = flightY(q, x), slope = (flightY(q, x + d * 4) - flightY(q, x - d * 4)) / 8, T = q.arts[i];
      const p = q.pose[i] = { x: Math.round(x * 2) / 2, y: Math.round(y / a * 8) / 8 * a, turn: Math.round(clamp(Math.atan(slope), -0.3, 0.3) * 24) / 24, next: t + (all ? (i + 1) / 128 : 1 / 32) };
      p.x0 = Math.floor(p.x - T.cols / 2); p.y0 = Math.floor(p.y / a - T.rows * (i < 3 ? 0.56 : 0.6));
      carve(T, a, c => { c.translate(p.x - p.x0, p.y - p.y0 * a); c.scale(d * k, k); c.rotate(p.turn); if (i < 3) reindeer(c, Math.round((q.phase - i * 1.3) * 2.6) / 2.6, thin); else sleigh(c, t, thin); });
    }
    // A point of a figure, in the scene
    const at = (p, x, y) => { const u = Math.cos(p.turn), v = Math.sin(p.turn); return [p.x + d * (x * u - y * v) * k, p.y + (x * v + y * u) * k]; };
    q.pose.forEach((p, i) => shield(fb, q.arts[i], p.x0, p.y0, 0.5));
    // The reins: one thin line from his hand to the shoulders of all three. It
    // runs along the floor of the cells and changes row by a diagonal: unbroken.
    const pts = [at(q.pose[3], 6, -3.7), at(q.pose[2], 2.2, -1.5), at(q.pose[1], 2.2, -1.5), at(q.pose[0], 2.2, -1.5)];
    for (let i = 0; i < 3; i++) {
      const A = pts[i][0] < pts[i + 1][0] ? pts[i] : pts[i + 1], Z = A === pts[i] ? pts[i + 1] : pts[i], c0 = Math.floor(A[0]), n = Math.max(1, Math.floor(Z[0]) - c0);
      for (let e = 0, was = null; e <= n; e++) {
        const u = e / n, to = Math.round((lerp(A[1], Z[1], u) + 0.9 * k * Math.sin(u * Math.PI)) / a) - 1, c = c0 + e;
        if (was === null) was = to;
        const step = Math.sign(to - was), r = step > 0 ? was + 1 : was;
        if (fb.inside(c, r)) fb.ink(r * fb.cols + c, step > 0 ? G['╲'] : step < 0 ? G['╱'] : CREST[0], SHADE[0], SHADE[1], SHADE[2], 0.9, 0, step ? WOL.BOLD : 0);
        was += step;
      }
    }
    q.pose.forEach((p, i) => shadow(fb, S, q.arts[i], p.x0, p.y0, DUSK, 1));
  }

  function drawGifts(fb, t, S) {
    const q = S.santa, a = S.aspect;
    for (const g of q.gifts) {
      if (!g.on) continue;
      const k = g.k * (S.P.wide ? 1.2 : 0.95), x = Math.round(g.x * 2) / 2, y = Math.round(g.y / a * 4) / 4, x0 = Math.floor(x) - 4, y0 = Math.floor(y) - 3;
      // Prepared once per angle and per step inside the cell, then reused
      const an = Math.round(Math.sin(g.age * 1.9 + g.seed) * 2), fx = (x - Math.floor(x)) * 2, fy = (y - Math.floor(y)) * 4, key = an * 100 + fx * 10 + fy;
      let T = S.giftArt.get(key);
      if (!T) {
        S.giftArt.set(key, T = cutter(S, 9, 6));
        carve(T, a, c => {
          c.translate(4 + fx * 0.5, (3 + fy / 4) * a); c.rotate(an * 0.16); c.scale(k, k);
          c.fillRect(-1.7, -1.1, 3.4, 3); c.fillRect(-2.1, -1.9, 4.2, 1.1);
          c.beginPath(); c.ellipse(-1, -2.7, 0.85, 0.55, 0.5, 0, 7); c.ellipse(1, -2.7, 0.85, 0.55, -0.5, 0, 7); c.fill();
        });
      }
      shadow(fb, S, T, x0, y0, PARCEL, 0.85 * smooth(0, 0.5, g.age) * smooth(S.P.Y(0.64), S.P.Y(0.52), g.y));
    }
  }

  function updateMeteor(S) {
    const m = S.meteor, P = S.P;
    if (!m.on) {
      m.next -= S.dt;
      if (m.next <= 0) { m.on = true; m.age = 0; m.life = 0.9 + S.rand() * 0.5; m.x = P.X(0.3 + S.rand() * 0.45); m.y = P.Y(0.03 + S.rand() * 0.06); const s = 62 + S.rand() * 25; m.vx = -s; m.vy = s * (0.28 + S.rand() * 0.18); }
    } else if ((m.age += S.dt) > m.life + 0.5) { m.on = false; m.next = 16 + S.rand() * 26; }
  }
  function drawMeteor(fb, t, S) {
    const m = S.meteor;
    if (!m.on) return;
    const head = Math.min(m.age, m.life), out = (m.age > m.life ? 1 - (m.age - m.life) / 0.5 : 1) * smooth(0, 0.12, m.age);
    for (let q = 32; q > 0; q--) {
      const e = head + q / m.vx, k = 1 - q / 33; if (e < 0) continue;                      // one step per column behind the head
      const h = Math.round((m.y + m.vy * e) / S.aspect * 2), c = Math.round(m.x + m.vx * e), r = h % 2 ? (h - 1) / 2 : h / 2 - 1;
      if (fb.inside(c, r)) fb.ink(r * fb.cols + c, h % 2 ? G['─'] : CREST[0], 0.8 + 0.2 * k, 0.9 + 0.1 * k, 1, k * k * out, k * k * 1.2);
    }
    const c = Math.round(m.x + m.vx * head), r = Math.floor((m.y + m.vy * head) / S.aspect);
    if (fb.inside(c, r) && m.age < m.life) fb.ink(r * fb.cols + c, G['✦'], 1, 1, 1, out, 1.6);
  }

  function startStorm(S, seconds) {
    const q = S.storm;
    // With the two in the scene it lasts until they have been indoors for a while (updatePair), and
    // blows from his side: his back shields her
    q.want = 1; q.left = S.couple ? 20 : seconds || 26 + S.rand() * 12; q.dir = !S.couple && S.rand() < 0.5 ? -1 : 1;
  }
  function updateStorm(S) {
    const q = S.storm, dt = S.dt;
    if (q.want) { q.left -= dt; if (q.left <= 0) { q.want = 0; q.next = 200 + S.rand() * 170; S.wind.gust(0.1 * q.dir, 1); } else S.wind.gust(q.dir * (1.75 + 0.45 * noise2(S.t * 0.4, 6)), 1.5); }
    // Without a warm house to run to there is no storm
    else if (S.lit === 1 && (q.next -= dt) <= 0 && !(S.pair && S.pair.show)) startStorm(S);
    // Builds over about four seconds, dies away more slowly
    q.level += (q.want - q.level) * damp(q.want ? 0.75 : 0.45, dt);
    if (q.level < 0.004 && !q.want) q.level = 0;
    const e = q.level * q.level, h = 3 * e * (0.55 + 0.45 * noise2(S.t * 0.8, 40));
    S.shake[0] = h * noise2(S.t * 7.5, 11); S.shake[1] = h * 0.6 * noise2(S.t * 8.3, 23);
  }

  // Blown snow between us and the mountains: long torn streaks, thicker far away
  function drawStorm(fb, t, S) {
    const v = S.storm.level, d = S.storm.dir, run = S.run;
    if (t >= (S.hazeNext || 0)) { S.hazeNext = t + 1 / 15; S.haze.update((c, r) => noise3(c * 0.013 - run * 0.011, r * 0.05 - c * 0.006 * d, t * 0.3) * 0.6 + noise3(c * 0.034 - run * 0.03, r * 0.16 - c * 0.014 * d, t * 0.5) * 0.4); }
    const { br, bg, bb, lr, lg, lb, ia, glow } = fb;
    for (let r = 0, i = 0; r < fb.rows; r++) {
      const deep = 0.66 - 0.18 * r / fb.rows;
      for (let c = 0; c < fb.cols; c++, i++) {
        const n = S.haze.at(c, r), a = v * clamp(deep + n * 0.42, 0, 0.9), l = (0.86 + n * 0.3) * a, k = 1 - a, R = 0.40 * l, Gr = 0.50 * l, B = 0.75 * l;
        br[i] = br[i] * k + R; bg[i] = bg[i] * k + Gr; bb[i] = bb[i] * k + B; lr[i] = lr[i] * k + R; lg[i] = lg[i] * k + Gr; lb[i] = lb[i] * k + B;
        ia[i] *= k; glow[i] *= k;
      }
    }
  }
  // Snow torn sideways by the storm
  function drawStreaks(fb, t, S) {
    const v = S.storm.level, n = Math.round(820 * v * S.cols * S.rows / 23100), d = S.storm.dir, w = S.cols + 40, hgt = S.rows + 6;
    for (let i = 0; i < n; i++) {
      // Near ones are fast, long and bright; most are far, short and faint
      const h = hash1(i * 91 + 7), g = hash1(i * 57 + 3), near = h * h * h, s = 0.55 + near * 1.7, len = 1 + ((near * 4.5) | 0);
      const x = (((g * 9173 + S.run * s) % w) + w) % w - 20, y = (h * 7919 + t * (6 + 15 * s)) % hgt - 3 + Math.sin(t * 1.7 + i) * 0.7;
      const c = Math.round(x), r = Math.floor(y), f = y - r, a = v * (0.34 + 0.66 * near);
      for (let q = 0; q < len; q++) if (fb.inside(c - q * d, r)) {
        const m = q ? (f > 0.66 ? G['_'] : f > 0.33 ? G['-'] : G['~']) : near > 0.5 ? G['✻'] : near > 0.16 ? G['*'] : f > 0.5 ? G['.'] : G['·'];
        fb.ink(r * fb.cols + c - q * d, m, 0.90, 0.95, 1, a * (1 - q / (len + 0.6)), near > 0.3 ? 0.3 : 0.05);
      }
    }
  }

  /* ========================================
     FROST ON THE CARD
     ======================================== */

  /* Ice grows along six directions. A cell is about as tall as a hexagon wants
     it, so the strokes ─ ╱ ╲ meet at the angles of a real snow crystal. Arms
     start in the corners and send out side arms at sixty degrees. Every mark
     has a birth time; growing is only a threshold that moves. */
  const HEX = [[1, 0, '─'], [1, 1, '╲'], [-1, 1, '╱'], [-1, 0, '─'], [-1, -1, '╲'], [1, -1, '╱']].map(h => [h[0], h[1], glyph(h[2])]);
  const TIP = Array.from('·*❄✻∘').map(glyph);

  function growFrost(S) {
    const c = S.layout.card, F = S.frost, w = c.x1 - c.x0, h = c.y1 - c.y0, R = Noise.rng(812);
    F.card = { x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 }; F.cols = w; F.rows = h; F.marks = [];
    // On a phone the text and the buttons fill the card, so the ice keeps to its corners
    const wide = S.layout.wide, tight = wide ? 1 : 0.62, taken = new Uint8Array(w * h), reach = Math.min(20, w * 0.25) * tight;
    // The upper left, where the text begins, stays clear
    const put1 = (x, y, g, t, a) => { if (x < 0 || y < 0 || x >= w || y >= h || taken[y * w + x] || (x > 4 && y > 2 && x < w * 0.6 && y < h * 0.5)) return false; taken[y * w + x] = 1; if (!wide && x > 3 && x < w - 3 && y > 2 && y < 8) a *= 0.6; F.marks.push({ x, y, g, t, a, m: 0 }); return true; };
    const arm = (x, y, d, len, t, depth) => {
      const [dx, dy, g] = HEX[d];
      for (let i = 0; i < len; i++) {
        if (!put1(x, y, g, t + i * 0.021, 0.78 - depth * 0.15) && i > 1) return;
        if (depth < 3 && i > 0 && i % (depth ? 2 : 3) === 0) {
          const l = Math.round((len - i) * (depth ? 0.5 : 0.62) * (0.7 + R() * 0.5));
          if (l > 0) for (const s of [1, 5]) { const e = HEX[(d + s) % 6]; arm(x + e[0], y + e[1], (d + s) % 6, l, t + i * 0.021 + 0.05, depth + 1); }
        }
        x += dx; y += dy;
      }
      if (depth < 2) put1(x, y, TIP[(R() * TIP.length) | 0], t + len * 0.021 + 0.04, 0.9);
    };
    // Along both edges and into the pane from every corner
    const X = w - 1, Y = h - 1, n = q => Math.round(reach * q * (0.85 + R() * 0.3));
    arm(1, 1, 1, Math.min(n(0.26), h >> 3), 0, 0); arm(X - 1, 1, 2, Math.min(n(0.42), h >> 2), 0.03, 0);
    arm(1, Y - 1, 5, Math.min(n(0.46), h >> 2), 0.05, 0); arm(X - 1, Y - 1, 4, Math.min(n(0.42), h >> 2), 0.02, 0);
    arm(2, 0, 0, n(1), 0.02, 1); arm(X - 2, 0, 3, n(1), 0, 1); arm(2, Y, 0, n(1), 0.04, 1); arm(X - 2, Y, 3, n(0.9), 0.02, 1);
    for (const x of [0, X]) for (const y of [0, Y]) for (let r = 0; r < 9; r++) for (let q = 0; q < 17; q++) {
      const d = Math.hypot(q, r * S.aspect) / (17 * tight) + noise2(q * 0.3 + x, r * 0.5 + y) * 0.22;
      if (d < 0.8 && hash2(q + x, r + y) > d * 0.9) put1(x ? X - q : q, y ? Y - r : r, d < 0.42 ? G['░'] : TIP[0], 0.08 + d * 0.9, 0.5 * (1 - d) + 0.12);
    }
    for (const x of [0, X]) for (const y of [0, Y]) for (let i = 0; i < 16; i++) {
      // Loose rime down the sides and dusted around the corners
      put1(x ? X - Math.floor(R() * R() * 5) : Math.floor(R() * R() * 5), y ? Y - Math.floor(R() * h * 0.3 * tight) : Math.floor(R() * h * 0.3 * tight), R() < 0.3 ? TIP[1] : TIP[0], 0.15 + R() * 0.75, 0.55);
    }
  }

  function drawFrost(fb, t, S) {
    const c = S.layout.card, F = S.frost, p = S.pointer, there = WOL.letter();
    if (!c || there < 0.01 || c.x1 - c.x0 < 12 || c.y1 - c.y0 < 8) return;
    if (!F.card || F.card.x0 !== c.x0 || F.card.y0 !== c.y0 || F.card.x1 !== c.x1 || F.card.y1 !== c.y1) growFrost(S);
    const grown = 0.10 + 0.95 * Math.pow(clamp(t / 60, 0, 1), 0.75), dt = S.dt;
    for (const q of F.marks) {
      // The warmth of a hand: melts quickly, freezes again in about ten seconds
      if (p.active) { const dx = q.x + c.x0 - p.x, dy = (q.y + c.y0 - p.y) * S.aspect, e = 1 - (dx * dx + dy * dy) / 110; if (e > 0) q.m = Math.min(1.1, q.m + e * dt * 4); }
      q.m = Math.max(0, q.m - dt * 0.1);
      const k = clamp((grown - q.t - q.m) * 12, 0, 1);
      if (k <= 0) continue;
      const g = 0.86 + 0.14 * noise2(q.x * 0.3 + t * 0.5, q.y * 0.4);                 // a slow glint
      const i = (q.y + c.y0) * fb.cols + q.x + c.x0;
      fb.ink(i, q.g, 0.80 * g, 0.92 * g, g, q.a * k * 0.8 * there, 0.12, FRONT);
    }
  }

  /* ========================================
     THE THEME
     ======================================== */

  const FAR = ['far'], NEAR = ['mid', 'close'];

  const atMoon = (S, x, y) => { const M = S.P.moon; return Math.hypot(x - M.x, y * S.aspect - M.y) < M.r * 1.25; };
  // Both windows and the wall between them, with a little room for the finger
  const atWindow = (S, x, y) => { const W = S.P.window, m = 1.6; return x > W.a[0] - m && x < W.d[0] + m && y * S.aspect > W.a[1] - m * 1.4 && y * S.aspect < W.b[1] + m * 1.4; };
  // Its door: like the windows, the way into the cabin (js/ui/cabin.js). And the rest of the house, walls and roof
  const atDoor = (S, x, y) => { const D = S.P.door, m = 1.2, Y = y * S.aspect; return x > D.a[0] - m && x < D.b[0] + m && Y > D.a[1] - m && Y < D.b[1] + m; };
  // The heart with J + C that somebody wrote in the snow keeps the love note
  const atHeart = (S, x, y) => { const H = S.P.heart, u = H && (x - H.x) / H.w, v = H && (y * S.aspect - H.y) / H.h; return !!H && Math.abs(u) < 0.54 && Math.abs(v) < 0.58; };
  const atHouse = (S, x, y) => { const C = S.P.cabin, u = (x - C.x) / C.s, v = (y * S.aspect - C.y) / C.s; return u > -12 && u < 16 && v < 1 && v > -19 + Math.max(0, -3 - u) * 1.04 + Math.max(0, u - 8) * 1.18 || S.P.wings.some(w => u > w.box[0] && v > w.box[1] && u < w.box[2] && v < w.box[3]); };

  const onPair = (S, x, y) => {
    const C = S.couple, q = S.pair, Q = S.P.bench, Y = y * S.aspect;
    if (!C || q.seen < 0.5) return false;
    return q.mode === 'bench' ? Math.abs(x - Q.x) < Q.s * 0.42 && Y > Q.y - Q.s * 0.86 && Y < Q.y + 1 : q.apart ? q.he.c.hit(x, y) || q.she.c.hit(x, y) : C.hit(x, y);
  };
  // Nothing blows and nobody is on the way home from the last blizzard
  const calm = S => !S.storm.want && !(S.pair && S.pair.show === 'storm');

  WOL.defineTheme('love-snow', {
    accent: '#bfe0ff',
    wind: 'snow',
    grade: { bloom: 0.95, vignette: 0.42, gain: 1.04, smooth: 0.72, grain: 0.02, glassTint: [0.05, 0.07, 0.13] },
    trail: { glyphs: '❄✻*•··', colors: Color.palettes.snow, life: [0.8, 1.7], rate: 0.5, gravity: 4.5, drift: 9, spread: 2.2, glow: 0.7 },

    setup,

    update(S) {
      const dt = S.dt, st = S.storm;
      // The card can arrive after the scene (loader), so the ledge waits for it
      if (!S.ledge && S.layout.card) { S.ledge = S.acc.cardLedge({ max: 3.8, taper: 12 }); if (S.ledge) for (let i = 0; i < S.ledge.n; i++) S.ledge.h[i] = (0.75 + 0.55 * noise2(i * 0.07, 2)) * S.acc.cap(S.ledge, i) / 3.8; }
      // The drift at the lower edge stays shallow below the heart
      const H = S.P.heart, F = S.floor;
      if (H && S.P.wide) for (let i = Math.max(0, Math.ceil(H.x - H.w * 0.5)); i < Math.min(F.n, H.x + H.w * 0.5); i++) { const u = (i - H.x) / (H.w * 0.5); F.h[i] = Math.min(F.h[i], 1.7 + 7 * u * u); }
      if (H && !S.P.wide && S.ledge) for (let i = 0; i < S.ledge.n; i++) { const u = (S.ledge.x0 + i - H.x) / (H.w * 0.5); if (u > -1 && u < 1) S.ledge.h[i] = Math.min(S.ledge.h[i], 0.7 + 3 * u * u); }
      updateStorm(S);
      updateHearth(S); updateHouse(S); warmStone(S);
      S.run = (S.run || 0) + st.dir * (20 + 95 * st.level) * dt;                  // distance travelled by the storm
      S.snow.rate = (46 + 170 * st.level) * S.cols * S.rows / 23100;
      S.snow.update(dt); S.bits.update(dt);
      if (S.beat && S.beat.t >= 0 && (S.beat.t += dt) > BEAT * BEATS + 1.6) S.beat.t = -1;
      updateSanta(S); updateMeteor(S); updatePair(S);
      if (S.pets) S.pets.update(dt);
    },

    hot: (S, x, y) => S.pets && S.pets.hot(x, y) || atStone(S, x, y) || atWindow(S, x, y) || atDoor(S, x, y) || atHeart(S, x, y) || atMoon(S, x, y) && calm(S) || onPair(S, x, y) && !S.pair.show && calm(S),

    click(S, x, y) {
      if (S.pets && S.pets.click(x, y)) return;
      // Someone is home: door, windows, walls and roof all lead inside
      if (atHouse(S, x, y) || atWindow(S, x, y) || atDoor(S, x, y)) { S.hearth.flare = Math.max(S.hearth.flare, 0.8); if (typeof Cabin !== 'undefined') S.lit > 0.5 ? Cabin.enter() : toc(S); return; }
      if (atStone(S, x, y)) { touchStone(S); return; }
      // The love note lies in the heart in the snow, far from the door
      if (atHeart(S, x, y)) { const H = S.P.heart; if (S.beat) S.beat.t = 0; S.note(H.x, H.y / S.aspect, null, { x0: H.x - H.w * 0.56, x1: H.x + H.w * 0.56, y0: (H.y - H.h * 0.6) / S.aspect, y1: (H.y + H.h * 0.6) / S.aspect }); return; }
      // Secret: touch the moon and the mountain answers
      if (atMoon(S, x, y)) { if (S.lit < 1) { S.meteor.next = Math.min(S.meteor.next, 0.2); S.wind.gust(0.7, 2); } else if (calm(S)) startStorm(S, 34); return; }
      // The two on their bench: they get up and skate, and until they sit again a click on them does nothing
      if (onPair(S, x, y)) { if (!S.pair.show && calm(S)) startSkate(S); return; }
      for (let i = 0; i < 46; i++) {
        const a = S.rand() * Math.PI * 2, v = 12 + S.rand() * 74;
        S.bits.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v / S.aspect - 5, life: 0.9 + S.rand() * 1.5 });
      }
      S.wind.gust((x < S.cols / 2 ? 1 : -1) * 0.75, 1.6);
      for (const p of S.snow.pool) {
        if (!p.on) continue;
        const dx = p.x - x, dy = (p.y - y) * S.aspect, d = Math.hypot(dx, dy) + 1;
        if (d < 42) { const f = (1 - d / 42) * 46; p.vx += dx / d * f; p.vy += dy / d * f / S.aspect; }
      }
    },

    layers: [
      { name: 'sky', draw: drawSky },
      { name: 'visitors', draw(fb, t, S) { drawMeteor(fb, t, S); drawSanta(fb, t, S); } },
      { name: 'land', draw(fb, t, S) { S.land.draw(fb); } },
      { name: 'smoke', draw(fb, t, S) { drawSmoke(fb, t, S); } },
      { name: 'water', draw(fb, t, S) { drawWater(fb, t, S); } },
      { name: 'cabin', draw(fb, t, S) { drawCabin(fb, t, S); } },
      { name: 'woods', draw(fb, t, S) { drawWoods(fb, t, S); } },
      { name: 'mist', draw(fb, t, S) { drawMist(fb, t, S); } },
      { name: 'gifts', draw(fb, t, S) { drawGifts(fb, t, S); } },
      { name: 'lake', draw(fb, t, S) { drawLake(fb, t, S); } },
      { name: 'ice', draw: drawIce, when: S => S.couple && (S.pair.show || S.t - S.pair.trail[S.pair.ti].born < 20) },
      { name: 'snow far', draw(fb, t, S) { S.snow.draw(fb, FAR); } },
      { name: 'storm', draw(fb, t, S) { drawStorm(fb, t, S); }, when: S => S.storm.level > 0.01 },
      { name: 'near', draw(fb, t, S) { drawNear(fb, t, S); } },
      { name: 'stone', draw: drawStone, when: S => !!S.stone },
      { name: 'pair', draw: drawPair, when: S => !!S.couple },
      { name: 'pets', draw(fb, t, S) { S.pets.draw(fb, 'front'); }, when: S => !!S.pets },
      { name: 'piles', draw(fb, t, S) { drawPiles(fb, t, S); } },
      { name: 'snow', draw(fb, t, S) { S.snow.draw(fb, NEAR); S.bits.draw(fb); if (S.storm.level > 0.02) drawStreaks(fb, t, S); } },
      { name: 'frost', draw(fb, t, S) { drawFrost(fb, t, S); } }
    ]
  });

  /* ========================================
     THE LAKE FROM THE ICE
     Fishing in winter (js/game/fishing/ice.js): the same canyon with other eyes. Not one of the weathers she can
     pick. What the sky does takes turns there: a clear moon, the northern lights, falling snow.
     ======================================== */

  WOL.lake = { view: 'cabana', views: Object.keys(VIEWS) };
  const SKIES = ['luna', 'aurora', 'nieve'], TURN = 105;
  function setupIce(S) {
    S.pov = VIEWS[WOL.lake.view] || VIEWS.cabana; S.bed = 'love-snow'; S.veil = 0.5; S.flurry = 0.4;
    const P = S.P = plan(S), B = new SubBuffer(S.cols, S.rows, S.atlas); paintPeaks(B, P); paintFoothills(B, P); paintCliffs(B, P); paintValley(B, P); paintIce(B, P);
    setupPines(S, P); for (const p of S.pines) if (p.still) plant(B, p.T, p.x, p.y, 0, 0, p.dim); S.pines = S.pines.filter(p => !p.still); paintCabin(S, B, P);
    const land = new FrameBuffer(S.cols, S.rows, S.atlas); whole(B).resolve(land, 0, 0, { ramp: 'rock', fill: 0.88, ink: 1.16, grain: 0.12 }); recede(land, B); loosen(land); S.land = new Slab(land);
    S.open = new Uint8Array(land.n); for (let i = 0; i < land.n; i++) S.open[i] = land.cov[i] > 0.99 && land.lov[i] > 0.99 ? 0 : 1;
    setupSky(S, P); setupWater(S, P); setupWoods(S, P); setupLake(S, P); S.acc = new Drifts(S, { repose: 0.26, soften: 0.16, radius: 10 });
    S.snow = makeSnow(S).fill(Math.round(110 * S.cols * S.rows / 23100)); S.bits = makeBits(S);
    S.santa = { on: false, next: 40 + S.rand() * 60, dir: 1, runs: 0, gifts: [], arts: null }; S.giftArt = new Map(); S.meteor = { on: false, next: 9 + S.rand() * 14 }; S.storm = { level: 0, want: 0, left: 0, next: 1e9, dir: 1 };
    S.mood.night = 1; setupHearth(S); S.haze = new Field(S.cols, S.rows, 6, 3); S.light = { v: [0.55, 0, 0.45, 0], bridge: [0.8, 0.86, 1] };       // for her hands and what she holds: js/game/fishing/pond.js
    const q = parseFloat(S.options.phase); S.heaven = { at: q >= 0 ? q * TURN * 3 : (WOL.lake.at || 0), get now() { return SKIES[Math.floor(this.at / TURN) % 3]; } };
    // Only he can be seen: he stands beside her
    const u = Math.min(S.W / 280, S.H / 158); S.couple = WOL.placeCouple(S, { only: 'he', x: S.W * 0.13, y: (S.H * 0.505 + 122 * u) / S.aspect, scale: 122 * u, pose: 'standing', facing: 'front', outfit: 'winter', lighting: { body: '#46548c', shade: '#1c2350', rim: '#dcebff', rimSide: 1, rimPower: 0.8, show: 0.86, warm: 0.3, warmReach: 2.4, warmColor: '#ffae5e', glow: 0 } });
    S.yard = 'nieve'; const x = S.W * 0.335, y = S.H * 0.9 / S.aspect; S.pets = WOL.cameos(S, () => [{ kind: 'dog', id: 'ice', layer: 'pets', there: true, at: () => ({ x, y, scale: 84 * u }), acts: ['sitting', 'lying', 'sitting', 'sniffing'], faces: ['right', 'front', 'right'], stay: [40, 80] }]);
  }
  function updateIce(S) {
    const dt = S.dt, H = S.heaven, now = H.now; H.at += dt; WOL.lake.at = H.at; S.veil += ((now === 'aurora' ? 1.5 : now === 'luna' ? 0.42 : 0.24) - S.veil) * damp(0.5, dt); S.flurry += ((now === 'nieve' ? 1 : 0.12) - S.flurry) * damp(0.5, dt);
    updateHearth(S); updateHouse(S); S.snow.rate = 150 * S.flurry * S.cols * S.rows / 23100; S.snow.update(dt); S.bits.update(dt); updateSanta(S); updateMeteor(S); S.couple.update(dt); S.pets.update(dt);
  }
  // Under the ice nothing of the world above is to be seen: it is not drawn then
  const above = draw => ({ draw, when: S => !(S.angler && S.angler.sunk) });
  WOL.defineTheme('snow-lake', {
    fine: true,
    accent: '#bfe0ff', wind: 'snow', grade: { bloom: 0.8, vignette: 0.3, gain: 1.04, smooth: 0.68, grain: 0.018, glassTint: [0.05, 0.07, 0.13] },
    trail: { glyphs: '❄✻*•··', colors: Color.palettes.snow, life: [0.8, 1.7], rate: 0.5, gravity: 4.5, drift: 9, spread: 2.2, glow: 0.7 },
    setup: setupIce, update: updateIce, click() {}, hot: () => false,
    layers: [
      ['sky', drawSky], ['visitors', (fb, t, S) => { drawMeteor(fb, t, S); drawSanta(fb, t, S); }], ['land', (fb, t, S) => S.land.draw(fb)], ['smoke', drawSmoke], ['water', drawWater], ['cabin', drawCabin], ['woods', drawWoods], ['mist', drawMist], ['gifts', drawGifts], ['lake', drawLake],
      ['hole', (fb, t, S) => { if (S.angler) S.angler.under(fb, S); }], ['snow far', (fb, t, S) => S.snow.draw(fb, FAR)], ['him', (fb, t, S) => S.couple.draw(fb)], ['pets', (fb, t, S) => S.pets.draw(fb, 'pets')], ['snow', (fb, t, S) => { S.snow.draw(fb, NEAR); S.bits.draw(fb); }]
    ].map(([name, draw]) => Object.assign({ name }, above(draw))).concat([{ name: 'below', draw(fb, t, S) { S.angler.below(fb); }, when: S => S.angler && S.angler.down > 0 }])
  });
})();
