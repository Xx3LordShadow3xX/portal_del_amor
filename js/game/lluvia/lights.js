/* ========================================
   THE RAIN SONG / LIGHTS (js/game/lluvia/lights.js)
   What she can light for the evening: little candles that float on the water, a string of small lamps, lanterns of
   paper. Painted dot by dot (half a letter high) onto the water and the sky, so the wet planks show them once more.

     const L = LluviaLights(S, u)
     L.draw(fb, id, G, t)            'velitas', 'guirnalda', 'faroles' all over the evening; G: where things are (view.js)
     L.candle(fb, x, y, s, t, n)     L.bulb(fb, x, y, s, c, k)     L.lantern(fb, x, y, r, c, t, n)      one of each
   Units: x in cells, y in cells times S.aspect.
   ======================================== */

window.LluviaLights = function (S, u) {
  const { Noise, clamp, lerp, smooth, glyph } = WOL, { sin, cos, exp, abs, floor, ceil, hypot, max, min, sqrt, PI } = Math, C = WOL.Color.hex, a = S.aspect, h = a / 2, QUIET = matchMedia('(prefers-reduced-motion: reduce)'), MARK = Array.from('·-=+').map(glyph), N = {};
  const NIGHT = [0.09, 0.02, 0.12], FIRE = [1, 0.78, 0.42], BULBS = ['#ffd98a', '#ff9ab4', '#fff0c8', '#ffb070'].map(C), PAPER = ['#ff8a7a', '#ffc46a', '#f79ac0', '#ffe0b0', '#ff9a6a'].map(C);
  function dot(fb, X, H, c, k, g) { const r = H >> 1; if (k <= 0.01 || H < 0 || !fb.inside(X, r)) return; if (k > 1) k = 1; const i = r * fb.cols + X, A = H & 1 ? fb.lr : fb.br, B = H & 1 ? fb.lg : fb.bg, D = H & 1 ? fb.lb : fb.bb, V = H & 1 ? fb.lov : fb.cov; A[i] += (c[0] - A[i]) * k; B[i] += (c[1] - B[i]) * k; D[i] += (c[2] - D[i]) * k; V[i] += (1 - V[i]) * k; fb.ia[i] *= 1 - 0.6 * k; if (g > fb.glow[i]) fb.glow[i] = g; }
  function disc(fb, x, y, rx, ry, c, k, g) { for (let H = floor((y - ry) / h); H <= (y + ry) / h; H++) for (let X = floor(x - rx); X <= x + rx; X++) { const d = hypot((X + 0.5 - x) / rx, ((H + 0.5) * h - y) / ry); dot(fb, X, H, c, k * clamp((1 - d) * min(rx, ry) + 0.5, 0, 1), g); } }
  // Light in the wet air around a flame: it only adds
  function halo(fb, x, y, r, c, k) { for (let R = max(0, floor((y - r) / a)); R <= min(fb.rows - 1, (y + r) / a); R++) for (let X = max(0, floor(x - r)); X <= min(fb.cols - 1, x + r); X++) { const d = hypot(X + 0.5 - x, (R + 0.5) * a - y) / r; if (d >= 1) continue; const q = k * (1 - d) * (1 - d), i = R * fb.cols + X; fb.br[i] += c[0] * q; fb.bg[i] += c[1] * q; fb.bb[i] += c[2] * q; fb.lr[i] += c[0] * q; fb.lg[i] += c[1] * q; fb.lb[i] += c[2] * q; } }
  const flick = (t, n) => QUIET.matches ? 1 : 0.9 + 0.1 * sin(t * 7.3 + n * 5) * sin(t * 4.1 + n * 9);

  // A candle in half a shell. x, y: where it floats; s: its size
  N.candle = (fb, x, y, s, t, n) => {
    const f = flick(t, n), lean = QUIET.matches ? 0 : sin(t * 2.3 + n * 4) * 0.35 * s; halo(fb, x, y - 6 * s, 13 * s, FIRE, 0.42 * f);
    // On the water under it: its light, in pieces
    for (let v = 1.4 * s; v < 12 * s; v += h) { const e = v / (12 * s), w = (1.9 + 1.2 * sin(v * 1.7 / s + t * 3 + n)) * s * (1 - 0.4 * e), H = floor((y + v) / h); for (let X = floor(x - w); X <= x + w; X++) dot(fb, X, H, FIRE, 0.7 * (1 - e) * (sin(v * 3.1 / s - t * 4 + n * 2) > -0.35 ? 1 : 0.2)); }
    disc(fb, x, y + 0.7 * s, 4.6 * s, 1.5 * s, NIGHT, 0.6); disc(fb, x, y, 4.2 * s, 1.5 * s, [0.78, 0.36, 0.42], 1, 0.05); disc(fb, x, y - 0.6 * s, 3.5 * s, 1 * s, [1, 0.72, 0.62], 1, 0.1);
    for (let H = floor((y - 5.4 * s) / h); H <= (y - 0.6 * s) / h; H++) for (let X = floor(x - 1.3 * s); X <= x + 1.3 * s; X++) { const p = (X + 0.5 - x) / (1.3 * s); if (abs(p) <= 1.1) { const e = clamp((y - (H + 0.5) * h) / (5.4 * s), 0, 1); dot(fb, X, H, [1, lerp(0.7, 0.93, e) - 0.12 * p, lerp(0.6, 0.76, e) - 0.14 * p], 1, 0.15); } }
    for (let v = 0; v < 4.6 * s * f; v += h * 0.8) { const e = v / (4.6 * s * f), w = 1.25 * s * sqrt(max(0, 1 - Math.pow(e * 1.35 - 0.35, 2))) * (1 - 0.35 * e), Y = y - 5.6 * s - v, xx = x + lean * e * e; for (let X = floor(xx - w); X <= xx + w; X++) dot(fb, X, floor(Y / h), e < 0.45 ? [1, 0.96, 0.74] : [1, 0.76, 0.34], 1, 0.7); }
  };
  N.bulb = (fb, x, y, s, c, k) => { halo(fb, x, y, 8 * s, c, 0.36 * k); disc(fb, x, y - 1.9 * s, 0.9 * s, 0.8 * s, NIGHT, 0.9); disc(fb, x, y, 2.3 * s, 2.5 * s, NIGHT, 0.45); disc(fb, x, y, 1.75 * s, 2 * s, [c[0], c[1], c[2]], 0.6 + 0.4 * k, 0.5 * k); disc(fb, x - 0.4 * s, y - 0.3 * s, 0.8 * s, 0.9 * s, [1, 0.98, 0.9], k, 0.7 * k); };
  // Small as it is, its two halves have to be cut deep
  const heartAt = (x, y) => { const p = abs(x); return hypot(p - 0.5, y - 0.42) < 0.58 || y < 0.5 && y > -1.05 && p < (y + 1.05) * 0.7; };
  // Paper on rings, with a heart cut out. x, y: its middle
  N.lantern = (fb, x, y, r, c, t, n) => {
    const f = flick(t * 0.6, n), R1 = r * 0.92; halo(fb, x, y, r * 2.7, c, 0.34 * f); for (const e of [-1, 1]) disc(fb, x, y + e * R1 * 0.98, r * 0.36, r * 0.12, [0.3, 0.09, 0.14], 1);
    for (let H = floor((y - R1 - 1) / h); H <= (y + R1 + 1) / h; H++) for (let X = floor(x - r - 1); X <= x + r + 1; X++) {
      const p = (X + 0.5 - x) / r, v = ((H + 0.5) * h - y) / R1, d = hypot(p, v), k = clamp((1 - d) * r + 0.5, 0, 1); if (d > 1 + 1 / r) continue; if (k < 1) dot(fb, X, H, NIGHT, 0.5 * (1 - k)); if (k <= 0) continue;
      const rib = abs(((v + 1) * 4.5) % 1 - 0.5) < 0.12 ? 0.8 : 1, in_ = exp(-(p * p * 1.5 + (v - 0.15) * (v - 0.15) * 1.6) * 1.6) * f, m = (0.66 + 0.46 * in_) * rib; let q = [lerp(c[0] * m, 1, in_ * 0.62), lerp(c[1] * m, 0.92, in_ * 0.56), lerp(c[2] * m, 0.66, in_ * 0.5)]; if (heartAt(p / 0.4, -(v - 0.02) / 0.4)) q = [0.82, 0.16, 0.3]; dot(fb, X, H, q, k, 0.3 * f);
      if (!(H & 1) && k === 1) fb.ink((H >> 1) * fb.cols + X, MARK[rib < 1 ? 1 : (X + H) & 3 ? 0 : 2], min(1.1, q[0] * 1.12), min(1.1, q[1] * 1.14), q[2] * 1.14, 0.4, 0.3 * f);
    }
    for (let v = 0; v < r * 0.85; v += h) { const H = floor((y + R1 + r * 0.1 + v) / h), sway = QUIET.matches ? 0 : sin(t * 1.7 + n * 3) * v * 0.12; dot(fb, floor(x + sway), H, [1, 0.62, 0.4], 0.95); if (v > r * 0.4) for (const e of [-1, 1]) dot(fb, floor(x + sway + e), H, [0.86, 0.36, 0.36], 0.85); }
  };
  const cord = (fb, x0, y0, x1, y1, sag, f) => { const n = ceil(hypot(x1 - x0, y1 - y0) / 0.7); for (let i = 0; i <= n; i++) { const e = i / n; dot(fb, floor(lerp(x0, x1, e)), floor((lerp(y0, y1, e) + sag * 4 * e * (1 - e)) / h), [0.2, 0.06, 0.13], 0.9); } if (f) for (const e of f) N.bulb(fb, lerp(x0, x1, e[0]), lerp(y0, y1, e[0]) + sag * 4 * e[0] * (1 - e[0]) + 2.4 * u, 1.05 * u, e[1], e[2]); };

  N.draw = (fb, id, G, t) => {
    const { W, H } = G, still = QUIET.matches;
    if (id === 'velitas') {
      // From the far ones to the near ones, on a net that is not quite even
      const n = 17; for (let i = 0; i < n; i++) { const d = i / (n - 1), y = lerp(G.hor + 5.5 * u, G.back - 5 * u, Math.pow(d, 1.25)), x = ((i * 0.381966 + 0.07) % 1) * W * 0.96 + W * 0.02, s = lerp(0.42, 0.98, d) * u; N.candle(fb, x + (still ? 0 : sin(t * 0.31 + i * 2.1) * 2.4 * s), y + (still ? 0 : sin(t * 1.1 + i * 1.7) * 0.6 * s), s, t, i); }
    } else if (id === 'guirnalda') {
      // Two on each side, hung from the roof one does not see; the big heart stays free between them
      for (const [side, x0, y0, x1, y1, sag, n] of [[0, 0.405, -5, -0.02, H - 152 * u, 24, 12], [1, 0.70, -5, 1.02, H - 146 * u, 26, 11], [0, 0.3, -5, -0.02, H - 186 * u, 13, 8], [1, 0.83, -5, 1.02, H - 184 * u, 11, 6]]) { const wind = still ? 0 : sin(t * 0.7 + side * 2 + n) * 1.6; cord(fb, x0 * W, y0, x1 * W, y1, (sag + wind) * u, Array.from({ length: n }, (_, i) => [(i + 0.5) / n, BULBS[(i + n) % 4], still ? 0.9 : 0.72 + 0.28 * sin(t * 1.3 + i * 2.4 + n)])); }
    } else if (id === 'faroles') {
      [[0.302, H - 158 * u, 11, 0], [0.372, H - 193 * u, 8, 1], [0.728, H - 186 * u, 9, 2], [0.80, H - 157 * u, 11.5, 3], [0.955, H - 172 * u, 10, 4], [0.06, H - 150 * u, 10, 4]].forEach(([x, y, r, c], i) => { const s = still ? 0 : sin(t * 0.8 + i * 1.9) * 0.022, X = x * W + s * (y + 20 * u); for (let v = -2; v < y - r * u * 0.9; v += h) dot(fb, floor(x * W + s * (v + 20 * u)), floor(v / h), [0.16, 0.05, 0.12], 0.9); N.lantern(fb, X, y, r * u, PAPER[c], t, i); });
    }
  };
  N.PAPER = PAPER; N.BULBS = BULBS; N.dot = dot; N.halo = halo; return N;
};
