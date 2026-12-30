/* ========================================
   THE RAIN SONG / THE PIER (js/game/lluvia/pier.js)
   In Lluvia de Corazones a small wooden pier comes in from the lower left and goes out into the water. On it stand
   the five bowls and catch the rain, and his guitar leans on a post. It belongs to that evening: its light, its
   letters, its water. js/themes/heart-rain.js draws it between the water and the couple.

     WOL.LluviaPier.on(S)         is it there?          WOL.LluviaPier.draw(fb, S, near)
     WOL.LluviaPier.falls         [{ k, t }]: a drop on its way to bowl k (t < 0) or just fallen
     WOL.LluviaPier.near          0 .. 1: she points at it
     WOL.LluviaPier.box(S)        where the bowls are: { x, y, w, h } in cells
   What she has taken home (js/game/lluvia/store.js) stands on it too: her bowls, her guitar, her lights, her cushion.
   Units: dots. One is a letter wide and half a letter high, so it is nearly square.
   ======================================== */

(function () {
  const { Noise, clamp, lerp, smooth, glyph } = WOL, { sin, cos, abs, floor, ceil, round, hypot, max, min, sqrt, PI, exp } = Math;
  const P = WOL.LluviaPier = { falls: [], near: 0, FALL: 0.62 }, C = WOL.Color.hex, FAR = 0.42, WATER = 8.5, POSTS = [1.13, 0.9, 0.7, 0.54, FAR + 0.015];
  // Where they stand: across the planks (0 .. 1), how near (1 = the lower edge of the window)
  const AT = [[0.24, 0.9], [0.62, 0.79], [0.2, 0.7], [0.62, 0.61], [0.27, 0.54]], TONE = ['#ff9a5e', '#7fe3ff', '#ffd257', '#f4f0ff', '#ff86bd'].map(C);
  const SKIN = [['#7a3a34', '#c0664c', '#f0a888'], ['#3c5a8c', '#7aa8cc', '#e2ecff'], ['#7c4030', '#c4804c', '#ffcf9a'], ['#8a78a8', '#d8cce0', '#fff2f6'], ['#9a4a74', '#e088a8', '#ffd0dc']].map(l => l.map(C)), SETS = { negro: ['#2a1c26', '#5e4a56', '#d8c0c4'], carmen: ['#8f7c96', '#e6dad8', '#fffaf2'], noche: ['#1c205c', '#4a5cb8', '#ffe0a0'] }, GARDEN = ['#d8405c', '#3f69c4', '#f0a030', '#a04aa8', '#e0567e'].map(C), WOODS = { cedro: [[0.46, 0.2, 0.15], [0.84, 0.45, 0.26]], noche: [[0.12, 0.1, 0.32], [0.32, 0.36, 0.76]], tiple: [[0.56, 0.3, 0.18], [0.98, 0.72, 0.42]] }, PAD = { mochila: ['#8a2436', '#e0702e', '#ffe2a0'], nube: ['#a898cc', '#ece6fa', '#ffffff'] }, BULB = ['#ffd98a', '#ff9ab4', '#fff0c8', '#ffb070'].map(C), PAPER = ['#ff8a7a', '#ffc46a', '#f79ac0'].map(C), WOOD =[0.44, 0.205, 0.27], RIM = [1, 0.5, 0.56], MARK = Array.from('=-~+:').map(glyph), GRAIN = Array.from('--=~_').map(glyph), [OPEN, SHUT, WAVE] = Array.from('()~').map(glyph);

  P.on = S => !S.pov && innerWidth >= 900 && typeof Lluvia !== 'undefined' && Lluvia.allowed();
  function plan(S) {
    const key = S.cols + ' ' + S.rows + ' ' + S.hor; if (S.pier && S.pier.key === key) return S.pier; const q = S.rows / 83, G = S.pier = { key, q, vx: S.cols * 0.45, hor: S.hor * 2, low: S.rows * 2 + 2 * q, x0: S.cols * 0.02, x1: S.cols * 0.235 };
    G.x = (s, t) => G.vx + (lerp(G.x0, G.x1, s) - G.vx) * t; G.y = (t, up) => G.hor + (G.low - G.hor) * t - (up || 0) * t * q; G.bowls = AT.map(([s, t], k) => ({ k, t, x: G.x(s, t), y: G.y(t), r: [8.2, 7.6, 7.6, 7.4, 6.4][k] * t * q })); return G;
  }
  P.box = S => { const G = plan(S), b = G.bowls, x = min(...b.map(b => b.x - b.r)) - 2, y = min(...b.map(b => b.y - b.r * 1.3)) - 2; return { x, y: y / 2, w: max(...b.map(b => b.x + b.r)) + 3 - x, h: S.rows - y / 2 }; };

  // near: only what stands so close to us that whoever trots along the planks goes behind it
  P.draw = (fb, S, near) => {
    const G = plan(S), { q } = G, t0 = S.t, cols = fb.cols, set = LluviaBag.with('bowls'), lamp = LluviaBag.with('lights'), wood = WOODS[LluviaBag.with('guitars')], pad = PAD[LluviaBag.with('cushions')], still = matchMedia('(prefers-reduced-motion: reduce)').matches, light = 0.8 + 0.16 * S.glow + 0.14 * P.near;
    const dot = (X, H, c, k, g) => { const r = H >> 1; if (k <= 0.01 || H < 0 || !fb.inside(X, r)) return; const i = r * cols + X, A = H & 1 ? fb.lr : fb.br, B = H & 1 ? fb.lg : fb.bg, D = H & 1 ? fb.lb : fb.bb; if (k > 1) k = 1; A[i] += (c[0] - A[i]) * k; B[i] += (c[1] - B[i]) * k; D[i] += (c[2] - D[i]) * k; if (g === undefined) return; if (H & 1 || k < 0.6) { fb.ia[i] *= 1 - k * 0.5; return; } fb.ink(i, g, min(1, c[0] * 1.45 + 0.03), min(1, c[1] * 1.4 + 0.02), min(1, c[2] * 1.4 + 0.03), 0.5 * k, 0.01); };
    const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
    // What stands in the sky over a place, for everything that is wet
    const sky = (X, H, far) => { const r = clamp(round((G.hor - (H - G.hor) * far) / 2), 0, S.hor - 1), j = r * cols + clamp(round(X), 0, cols - 1); return [fb.lr[j], fb.lg[j], fb.lb[j]]; };
    const edge = x => (x - G.vx) / (G.x1 - G.vx), low = min(fb.rows * 2, ceil(G.low + 2));

    if (!near) { /* ----- Its side: the beam, the dark under it, and once more in the water ----- */
    for (let X = max(0, floor(G.x(1, 1.12))); X <= G.x(1, FAR) + 1; X++) {
      const t = max(FAR, edge(X + 0.5)), y = G.y(t), a = t * q; for (let H = floor(y); H < min(low, y + 21 * a); H++) {
        const v = (H + 0.5 - y) / a; if (v < 2.4) { const n = 0.8 + 0.3 * Noise.hash2(X >> 2, 7), m = v < 0.8 ? 1.7 : 0.72; dot(X, H, [WOOD[0] * n * m * light + (v < 0.8 ? 0.2 : 0), WOOD[1] * n * m * light + (v < 0.8 ? 0.04 : 0), WOOD[2] * n * m * light + (v < 0.8 ? 0.07 : 0)], 1, MARK[0]); }
        else if (v < WATER) dot(X, H, [0.055, 0.015, 0.075], 0.9 - 0.25 * smooth(4, WATER, v), MARK[4]);
        else { const e = (v - WATER) / 12, torn = Noise.noise2(X * 0.16 + t0 * 0.35, H * 0.55 - t0 * 0.8), k = (1 - e) * smooth(-0.35, 0.3, torn + 0.18 - e * 0.5); dot(X, H, v < WATER + 6 ? [0.07, 0.02, 0.09] : [0.17, 0.065, 0.13], 0.62 * k); }
      }
    }

    /* ----- The planks. They lie across, so they are lines that get closer and closer ----- */
    for (let H = floor(G.y(FAR)); H < low; H++) {
      const t = (H + 0.5 - G.hor) / (G.low - G.hor); if (t < FAR) continue; const z = 9 / t, n = floor(z), gap = z - n, wide = 9 / t - 9 / (t + 1 / (G.low - G.hor)), seam = gap < max(0.14, wide * 0.8) ? 1 : 0, xa = G.x(0, t), xb = G.x(1, t), tone = 0.8 + 0.34 * Noise.hash2(n, 3);
      const a0 = xa + (Noise.hash2(n, 11) - 0.5) * 3 * t, b0 = xb + (Noise.hash2(n, 12) - 0.3) * 1.6 * t; for (let X = max(0, floor(a0)); X <= b0; X++) {
        const s = (X + 0.5 - xa) / (xb - xa), grain = 0.9 + 0.2 * Noise.noise2(X * 0.13 / t, n * 5.3), wet = smooth(-0.1, 0.55, Noise.noise2(s * 3 + n * 0.3, n * 0.9)), r = sky(X + Noise.noise2(X * 0.3, H + t0 * 0.6) * 2.5, H, 1.5 + 0.8 * s), k = seam ? 0.42 : 1, side = 0.8 + 0.4 * s, shine = (0.12 + 0.34 * wet) * (seam ? 0.3 : 1);
        dot(X, H, [WOOD[0] * tone * grain * side * k * light + r[0] * shine, WOOD[1] * tone * grain * side * k * light + r[1] * shine * 0.85, WOOD[2] * tone * grain * side * k * light + r[2] * shine], 1, GRAIN[Noise.hash2(X, H >> 1) * GRAIN.length | 0]);
      }
    }
    if (lamp === 'velitas') for (const [x, d, s] of [[0.265, 0.60, 0.5], [0.33, 0.7, 0.62], [0.29, 0.86, 0.86], [0.385, 0.82, 0.8], [0.345, 0.96, 0.98]]) candle(S.cols * x, G.hor + (G.low - G.hor) * d, s * q * 1.25, x * 40);
    // The rain on them: a small bright dot, and it is gone
    for (let i = 0; i < 9; i++) { const p = t0 * 1.7 + i * 0.37, n = floor(p), e = p - n, s = Noise.hash2(n, i + 50), t = lerp(FAR + 0.03, 1, sqrt(Noise.hash2(n, i + 90))), x = round(G.x(s, t)), y = round(G.y(t)); if (e < 0.16) dot(x, y - 1, [0.9, 0.62, 0.74], 0.55); else if (e < 0.42) for (const d of [-1, 1]) dot(x + round(d * (1 + e * 3 * t)), y, [0.85, 0.55, 0.7], 0.42 * (1 - e)); }

    }
    /* ----- What stands on it, from far to near ----- */
    const things = G.bowls.map(b => [b.t, () => bowl(b)]); POSTS.forEach((t, i) => { things.push([t - 0.004, () => post(t, 1, i)]); if (i) things.push([t, () => post(t, 0, i)]); }); if (pad) things.push([0.775, () => cushion(0.775)]); if (lamp === 'faroles') for (const i of [1, 2, 3]) things.push([POSTS[i] + 0.001, () => lantern(POSTS[i], i)]); if (lamp === 'guirnalda') for (const i of [1, 2, 3]) things.push([POSTS[i] - 0.003, () => string(i)]); things.push([0.93, () => guitar(0.93)]); things.filter(l => l[0] > 0.88 === !!near).sort((a, b) => a[0] - b[0]).forEach(l => l[1]());

    // Light around a flame, only added
    function halo(x, y, r, c, k) { for (let R = max(0, floor((y - r) / 2)); R <= min(fb.rows - 1, (y + r) / 2); R++) for (let X = max(0, floor(x - r)); X <= min(cols - 1, x + r); X++) { const d = hypot(X + 0.5 - x, R * 2 + 1 - y) / r; if (d >= 1) continue; const m = k * (1 - d) * (1 - d), i = R * cols + X; fb.br[i] += c[0] * m; fb.bg[i] += c[1] * m; fb.bb[i] += c[2] * m; fb.lr[i] += c[0] * m; fb.lg[i] += c[1] * m; fb.lb[i] += c[2] * m; } }
    function candle(x, y, s, n) {
      if (!still) { x += sin(t0 * 0.4 + n) * 1.2 * s; y += sin(t0 * 1.1 + n * 2) * 0.5 * s; } const f = still ? 1 : 0.88 + 0.12 * sin(t0 * 7 + n) * sin(t0 * 4.3 + n * 3); halo(x, y - 4 * s, 9 * s, [1, 0.7, 0.38], 0.4 * f);
      for (let v = 1; v < 9 * s; v++) { const e = v / (9 * s), w = (1.4 + sin(v * 1.6 + t0 * 3 + n)) * s * (1 - 0.4 * e); for (let X = floor(x - w); X <= x + w; X++) dot(X, floor(y + v), [1, 0.72, 0.42], 0.6 * (1 - e) * (sin(v * 2.1 - t0 * 4 + n) > -0.3 ? 1 : 0.2)); }
      for (let X = floor(x - 2.6 * s); X <= x + 2.6 * s; X++) dot(X, floor(y), [0.84, 0.42, 0.46], 1, MARK[1]); for (let v = 1; v <= 3.4 * s; v++) for (let X = floor(x - 0.9 * s); X <= x + 0.9 * s; X++) dot(X, floor(y - v), [1, 0.86, 0.7], 1, MARK[4]); for (let v = 0; v < 2.6 * s * f; v++) dot(floor(x), floor(y - 3.4 * s - 1 - v), v ? [1, 0.76, 0.36] : [1, 0.97, 0.78], 1);
    }
    function head(i) { const t = POSTS[i], a = t * q; return [G.x(1, t) + 0.6 * a, G.y(t) - (i === 1 ? 13 : 4.4 + Noise.hash2(i, 5) * 1.6) * a, a]; }
    // Small lamps from post to post, over the water side
    function string(i) {
      const [x0, y0, a] = head(i), [x1, y1] = i < 3 ? head(i + 1) : head(i).map((v, j) => v + [2, 3, 0][j] * a), n = ceil(hypot(x1 - x0, y1 - y0) * 1.3), sag = (3.2 + (still ? 0 : 0.4 * sin(t0 * 0.9 + i))) * a; for (let j = 0; j <= n; j++) { const e = j / n; dot(floor(lerp(x0, x1, e)), floor(lerp(y0, y1, e) + sag * 4 * e * (1 - e)), [0.2, 0.06, 0.13], 0.9); }
      if (i < 3) for (let j = 0; j < 4; j++) { const e = (j + 0.5) / 4, x = lerp(x0, x1, e), y = lerp(y0, y1, e) + sag * 4 * e * (1 - e) + 1.4 * a, c = BULB[(i + j) & 3], k = still ? 0.9 : 0.75 + 0.25 * sin(t0 * 1.3 + j * 2.4 + i); halo(x, y, 6 * a, c, 0.4 * k); for (let H = floor(y - 0.8 * a); H <= y + 0.8 * a; H++) for (let X = floor(x - 0.7 * a); X <= x + 0.7 * a; X++) dot(X, H, c.map(v => lerp(v, 1, 0.35 * k)), 1, MARK[4]); }
    }
    function lantern(t, i) {
      const [px, py, a] = head(i), r = 3.1 * a, sway = still ? 0 : sin(t0 * 0.9 + i * 2) * 0.5 * a, x = px + 3.4 * a + sway, y = py + 4.6 * a, c = PAPER[i - 1]; for (let v = 0; v <= 3.4 * a; v++) dot(floor(px + v), floor(py + 0.4 * a), mul(WOOD, 1.2 * light), 1, MARK[0]); for (let v = 0; v < 1.6 * a; v++) dot(floor(px + 3.4 * a), floor(py + 0.4 * a + v), [0.2, 0.06, 0.13], 0.9); halo(x, y, r * 3, c, 0.36);
      for (let H = floor(y - r); H <= y + r; H++) for (let X = floor(x - r); X <= x + r; X++) { const p = (X + 0.5 - x) / r, v = (H + 0.5 - y) / r, d = p * p + v * v; if (d > 1) continue; const e = exp(-d * 1.8), rib = floor((v + 1) * 3.5) % 2 ? 1 : 0.86; dot(X, H, [lerp(c[0] * rib, 1, e * 0.34), lerp(c[1] * rib, 0.94, e * 0.34), lerp(c[2] * rib, 0.72, e * 0.26)], 1, MARK[rib < 1 ? 1 : 4]); } for (let v = 0; v < 2 * a; v++) dot(floor(x), floor(y + r + v), [1, 0.56, 0.4], 0.95);
      const b = G.x(1, t) + 8 * a, w = G.y(t) + WATER * a; for (let v = 0; v < 7 * a; v++) { const k = 0.4 * (1 - v / (7 * a)), W = (1.6 + sin(v * 1.4 + t0 * 2.6 + i)) * a; for (let X = floor(b - 4 * a - W); X <= b - 4 * a + W; X++) if (w + v < low) dot(X, floor(w + v), c, k); }
    }
    function cushion(t) {
      const a = t * q, x = G.x(0.74, t), y = G.y(t), rx = 7.4 * a, ry = 2.5 * a, [dark, mid, pale] = pad.map(C); for (let H = floor(y - ry - 2 * a); H <= y + ry + 1; H++) for (let X = floor(x - rx - 1); X <= x + rx + 1; X++) { const p = (X + 0.5 - x) / rx, v = (H + 0.5 - (y - 1.7 * a)) / ry, w = (H + 0.5 - y) / ry, d = p * p + v * v; if (d <= 1) { const r = sqrt(d), zig = pad === PAD.mochila ? r > 0.55 && r < 0.86 ? (floor(Math.atan2(v, p) * 4) & 1 ? pale : dark) : mid : r < 0.4 ? pale : mid; dot(X, H, mul(zig, (1.02 - 0.22 * p * -1 - 0.2 * max(0, -p)) * light), 1, MARK[(X + H) % 5]); } else if (p * p + w * w <= 1) dot(X, H, mul(dark, (0.8 + 0.3 * max(0, p)) * light), 1, MARK[1]); else if (p * p + (w - 0.35) * (w - 0.35) <= 1.05 && w > 0) dot(X, H, [0.06, 0.015, 0.06], 0.5); }
    }
    function post(t, s, i) {
      const a = t * q, x = G.x(s, t) + (s ? 0.6 : -0.4) * a, y = G.y(t), r = max(0.9, 1.7 * a), tall = (i === 1 && s ? 13 : 4.4 + Noise.hash2(i, s + 4) * 1.6) * a, foot = s ? y + WATER * a : y + 1 * a;
      for (let H = floor(y - tall); H < min(low, foot); H++) for (let X = floor(x - r); X <= x + r; X++) { const p = (X + 0.5 - x) / r; if (abs(p) > 1.05) continue; const v = (H + 0.5 - y) / a, top = H < y - tall + 1.2 * a, m = (top ? 1.5 : 0.62 + 0.3 * p) * (v > 2 ? lerp(0.9, 0.55, min(1, (v - 2) / 6)) : 1), rim = p > 0.25 ? (v > 0 ? 0.2 : 0.33) * light : top ? 0.12 : 0; dot(X, H, [WOOD[0] * m * light + RIM[0] * rim, WOOD[1] * m * light + RIM[1] * rim * 0.6, WOOD[2] * m * light + RIM[2] * rim * 0.7], 1, MARK[4]); }
      if (!s) return;
      // In the water: itself, torn, and the rings that go out from it
      for (let H = floor(foot); H < min(low, foot + 10 * a); H++) { const e = (H - foot) / (10 * a), sway = round(Noise.noise2(H * 0.7, t0 * 1.3 + i * 5) * 2.2 * a), k = 0.75 * (1 - e) * (Noise.noise2(H * 0.9 - t0 * 1.6, i * 7) > -0.25 ? 1 : 0.25); for (let X = floor(x - r); X <= x + r; X++) dot(X + sway, H, [0.13, 0.045, 0.12], k); }
      for (let n = 0; n < 2; n++) { const e = (t0 * 0.3 + i * 0.37 + n * 0.5) % 1, rx = r + 1 + e * 9 * a, ry = rx * 0.3, k = (1 - e) * smooth(0, 0.12, e) * 0.62, m = ceil(rx * 2.2); for (let j = 0; j <= m; j++) { const g = j / m * PI * 2, X = floor(x + cos(g) * rx), H = floor(foot + sin(g) * ry); if (H > low || X < G.x(1, clamp(edge(X), FAR, 1.2)) - 0 && H < foot - 1) continue; const c = sky(X, H, 1.4); dot(X, H, [c[0] * 0.7 + 0.28, c[1] * 0.6 + 0.14, c[2] * 0.7 + 0.24], k * (0.55 + 0.45 * cos(g * 0.5 + 0.4))); } const Y = floor(foot) >> 1, L = floor(x - rx), R = floor(x + rx); for (const [X, g] of [[L, OPEN], [R, SHUT]]) if (fb.inside(X, Y) && X > G.x(1, t)) fb.ink(Y * cols + X, g, 1, 0.7, 0.82, k * 0.8, 0.02); }
    }
    function bowl(b) {
      const { x, y, r, k } = b, ry = r * 0.32, deep = r * (k === 4 ? 1.02 : 0.88), top = y - deep, own = SETS[set], skin = own ? own.map(C) : SKIN[k], f = P.falls.find(f => f.k === k && f.t >= 0), e = f ? max(0, 1 - f.t / 1.1) : 0, wall = v => k === 0 ? (v < 0.4 ? 1 + 0.05 * sin(v * 4) : lerp(1.05, 0.55, Math.pow((v - 0.4) / 0.6, 1.8))) : k === 3 ? lerp(1, 0.4, Math.pow(v, 1.5)) : k === 4 ? (v < 0.5 ? 1 : lerp(1, 0.5, Math.pow((v - 0.5) * 2, 2))) : sqrt(max(0.12, 1 - Math.pow(v * 0.92, 2.3)));
      // It darkens the wood and stands in it once more
      for (let H = floor(y - ry * 0.7); H <= y + r * 0.55; H++) for (let X = floor(x - r * 1.25); X <= x + r * 1.1; X++) { const u = (X + 0.5 - x + r * 0.1) / (r * 1.1), v = (H + 0.5 - y) / (r * 0.4), d = 1 - u * u - v * v; if (d > 0) dot(X, H, H > y + 0.5 && abs(u) < 0.6 ? mul(skin[0], 0.5) : [0.06, 0.015, 0.06], min(0.62, d) * 0.9); }
      if (k === 4) for (let i = 0; i < 14; i++) { const g = -1.5 + i / 13 * 3, X = floor(x + r * 0.92 + cos(g) * r * 0.4), H = floor(top + deep * 0.42 + sin(g) * r * 0.36); dot(X, H, mul(skin[1], 0.95 * light), 1); }
      for (let H = floor(top - ry); H <= y + 0.4; H++) for (let X = floor(x - r * 1.08); X <= x + r * 1.08; X++) {
        const px = (X + 0.5 - x) / r, py = (H + 0.5 - top) / ry, in_ = px * px + py * py; let c = null, v = (H + 0.5 - top - ry * 0.75 * sqrt(max(0, 1 - px * px))) / max(1, deep - ry * 0.75);
        if (in_ <= 1.02) { const ix = px * r / max(0.6, r - 1.15), iy = py * ry / max(0.4, ry - 0.9); if (ix * ix + iy * iy > 1) c = mul(skin[2], (0.72 + 0.2 * px + (py > 0 ? 0.08 : -0.12)) * light); else { const w = sky(X + sin(t0 * 1.3 + H) * 0.8, G.hor + 26 - py * 6, 1.6), wave = f ? e * max(0, 1 - abs(sqrt(in_) - (f.t * 2.4 % 1)) * 4) : 0, T = TONE[k]; c = [w[0] * 0.55 + 0.08 + T[0] * (wave * 0.7 + e * 0.2), w[1] * 0.45 + 0.03 + T[1] * (wave * 0.7 + e * 0.2), w[2] * 0.55 + 0.1 + T[2] * (wave * 0.7 + e * 0.2)]; } }
        else if (py > 0 && v <= 1.02 && abs(px) < wall(clamp(v, 0, 1))) {
          const w = wall(clamp(v, 0, 1)), p = px / w, m = smooth(-0.9, 0.55, p); c = [0, 1, 2].map(i => lerp(skin[0][i], skin[1][i], m)); if (p > 0.72) c = c.map((q, i) => lerp(q, RIM[i], 0.42)); if (p > 0.05 && p < 0.42 && v < 0.55) c = c.map((q, i) => lerp(q, skin[2][i], 0.4)); const j = floor((p + 2) * r * 0.55);
          if (own) { const s = j + (H & 1); if (set === 'negro' && v > 0.2 && v < 0.42 && s % 2) c = mul(C('#e0a890'), 0.7 + 0.2 * p); if (set === 'carmen' && v > 0.2 && v < 0.66) { const z = (j + 40) % 5; if (z < 3) c = z === 1 && v > 0.35 && v < 0.5 ? C('#ffe27a') : mul(GARDEN[(k + floor((j + 40) / 5)) % 5], 0.85 + 0.2 * p); } if (set === 'noche') { if (v < 0.14) c = C('#ffd88c'); else if (Noise.hash2(j + k * 9, H) > 0.86) c = C('#ffe9b4'); if (hypot(px + 0.05, (v - 0.45) * 0.9) < 0.26 && hypot(px - 0.09, (v - 0.4) * 0.9) > 0.22) c = C('#ffe6a4'); } }
          else if (k === 0 && v > 0.3 && v < 0.55 && j % 2) c = mul(C('#f4d6bc'), 0.75 + 0.2 * p); else if (k === 3 && v > 0.22 && v < 0.6 && (j + (H & 1)) % 2) c = mul(C('#4c68b8'), 0.8 + 0.25 * p); else if (k === 4 && abs(px + 0.08) < 0.24 && abs(v - 0.45) < 0.2) c = C('#c8305c'); c = mul(c, (1.02 - 0.32 * v) * light * (0.86 + 0.22 * e));
        }
        if (c) dot(X, H, c, k === 1 && !own && in_ > 1 ? 0.78 : 1, MARK[(X + H) % 5]);
      }
      // The drop, and what it throws up
      for (const f of P.falls) if (f.k === k) { const T = TONE[k]; if (f.t < 0) { const h = Math.pow(-f.t / P.FALL, 0.8), X = round(x - h * 5 * q), H = round(top - h * 52 * q * (0.6 + b.t * 0.4)); dot(X, H, T, 0.95); dot(X, H - 1, [1, 0.9, 0.95], 0.75); dot(X, H - 2, T, 0.35); } else if (f.t < 0.46) for (let i = 0; i < 5; i++) { const s = (i - 2) * 0.5, y = top - (17 + 5 * (i % 3)) * b.t * q * f.t + 52 * b.t * q * f.t * f.t; if (y < top + 1) dot(round(x + s * r * (0.3 + f.t * 2.4)), round(y), i & 1 ? T : [1, 0.88, 0.94], 0.85); } }
    }
    // It stands on its round end and leans on the tall post
    function guitar(t) {
      const a = t * q * 1.42, foot = G.y(t) + 0.5 * a, x0 = G.x(0.84, t), lean = 0.2, L = 17.4 * a, ux = sin(lean), uy = -cos(lean); for (let X = floor(x0 - 3.6 * a); X <= x0 + 4 * a; X++) for (let H = floor(foot - a); H <= foot + 1.6 * a; H++) { const u = (X + 0.5 - x0) / (3.6 * a), v = (H + 0.5 - foot) / (1.4 * a), d = 1 - u * u - v * v; if (d > 0) dot(X, H, [0.06, 0.015, 0.06], 0.6 * min(1, d * 1.5)); }
      for (let H = floor(foot - L); H <= foot; H++) for (let X = floor(x0 - 5 * a); X <= x0 + 8 * a; X++) {
        const dx = X + 0.5 - x0, dy = H + 0.5 - foot, s = (dx * ux + dy * uy) / a, p = (dx * -uy + dy * ux) / a; if (s < 0 || s > 17.4) continue; const w = s < 4.9 ? 3.2 * sqrt(max(0, 1 - Math.pow((s - 2.7) / 2.75, 2))) : 0, w2 = s < 8.3 && s > 3.6 ? 2.45 * sqrt(max(0, 1 - Math.pow((s - 6) / 2.4, 2))) : 0, body = max(w, w2, s > 3.4 && s < 6 ? 2.05 : 0), neck = s > 7 && s < 14.6 ? 0.55 : s >= 14.6 ? 0.95 : 0; let c = null;
        if (abs(p) < body) { const m = smooth(-3, 2.2, p); c = hypot(p, s - 5.5) < 0.95 ? [0.12, 0.035, 0.06] : abs(s - 2.3) < 0.36 && abs(p) < 1.25 ? [0.24, 0.08, 0.09] : wood[0].map((v, i) => lerp(v, wood[1][i], m)); if (p > body - 0.75) c = [1, 0.6, 0.5]; else if (p < -body + 0.6) c = [0.26, 0.09, 0.12]; } else if (abs(p) < neck) c = s > 14.6 ? [0.4, 0.17, 0.15] : p > -0.1 ? [0.66, 0.38, 0.34] : [0.3, 0.12, 0.13]; if (c) dot(X, H, mul(c, 0.92 * light), 1, MARK[(X * 3 + H) % 5]);
      }
    }
  };
})();
