/* ========================================
   PARQUÉS / LAKE
   The evening by the lake, seen from her place on the blanket: the living scene 'starry-blanket'. Sky, stars,
   the two jellyfish and the water are those of the Noche Estrellada (js/themes/starry-romance.js); here come the
   bank, the blanket, whoever sits round the board, and the light of the lantern. The board itself lies
   on top, on a canvas of its own (board.js), and both are seen the same way:

     const V = ParquesView.of(width, height, n)
     V.at(nx, nz)      a place on the blanket in pixels of the page, { x, y, k }: k how much smaller it is there.
                       The board goes from -1 to 1 both ways, nz = 1 is her side
     V.from(x, y)      and back: { x, z }       V.lamp   where the lantern stands
     V.card            { left, width } of the card, or null on a narrow window

     Weather.scene.S.table      { V, him, her, seats: [{ who, j, nx, nz, it }], lit(x, y) -> [r, g, b] }
     ParquesView.n, .who        how many play and who they are, to be set before the scene starts
   ======================================== */

const ParquesView = (function () {
  const N = { n: 4, who: [] }, LEAN = 0.23;
  N.of = function (w, h, n) {
    const wide = w >= 900, card = wide ? { left: Math.max(18, Math.min(66, w * 0.034)), width: Math.max(292, Math.min(350, w * 0.235)) } : null, from = card ? card.left + card.width : 0, HH = Math.min(h * 0.54, (w - from) * 0.44), HW = HH / 1.36, X = from + (w - from) * 0.505, Y = h * (wide ? 0.955 : 0.62), x0 = Math.floor(from ? from + 6 : 0), V = { n, wide, card, X, Y, HH, HW, half: HW, x0, w: w - x0, h, dpr: Math.min(2, window.devicePixelRatio || 1), lamp: n === 6 ? { x: -1.08, z: -1.06 } : { x: -1.32, z: -0.86 }, glow: n === 6 ? { x: 1.2, z: -1.02 } : { x: 1.5, z: -0.95 } };
    V.at = (nx, nz) => { const f = (1 - nz) / 2, k = 1 / (1 + LEAN * f); return { x: X + nx * HW * k, y: Y - HH * f * (1 + LEAN) * k, k }; };
    V.from = (x, y) => { const q = (Y - y) / HH, f = q / (1 + LEAN - LEAN * q); return { x: (x - X) / HW * (1 + LEAN * f), z: 1 - 2 * f }; };
    return V;
  };
  // Who sits where, by colour: she is always on the far right, he on the far left; the others fill the sides
  N.places = n => n === 6 ? [[1.5, 0.62], [1.56, -0.4], [0.52, -1.2], [-0.52, -1.2], [-1.6, -0.4], [-1.52, 0.62]] : [[1.45, 0.16], [0.52, -1.2], [-0.52, -1.2], [-1.5, 0.16]];
  N.hers = n => n === 6 ? 2 : 1; N.his = n => n === 6 ? 3 : 2;
  return N;
})();

(function () {
  const { Noise, Color, SubBuffer, FrameBuffer, smooth, clamp, lerp, glyph } = WOL, night = WOL.themes['starry-romance'], TAU = Math.PI * 2, layer = name => night.layers.find(l => l.name === name), hash = Noise.hash2, H = Color.hex;
  const css = (c, k) => 'rgb(' + c.map((v, i) => Math.round(clamp(v * k[i], 0, 1) * 255)).join() + ')';

  /* ---------- Light: the blue of the night, a lantern on the left and a candle on the right ---------- */

  function lights(S, V) {
    const u = S.cols / innerWidth, of = p => { const q = V.at(p.x, p.z); return { x: q.x * u, y: q.y * u }; }, a = of(V.lamp), b = of(V.glow), R = V.HW * u; a.y -= R * 0.26; b.y -= R * 0.1;
    const lit = (x, y, o) => { const d = Math.hypot(x - a.x, (y - a.y) * 1.25) / R, e = Math.hypot(x - b.x, (y - b.y) * 1.25) / R, w = 1.12 / (1 + d * d * 1.25) + 0.74 / (1 + e * e * 1.9); o = o || [0, 0, 0]; o[0] = 0.4 + w * 0.92; o[1] = 0.42 + w * 0.68; o[2] = 0.6 + w * 0.3; return o; };
    return { a, b, R, lit };
  }

  /* ---------- The bank and the blanket: painted once ---------- */

  const EDGE = { x: 2.12, far: -1.46 };
  function bake(S, T) {
    const { V, L } = T, A = S.aspect, u = S.cols / innerWidth, { cols, rows } = S, fb = new FrameBuffer(cols, rows, S.atlas), wool = ParquesBag.with('cloths'), hem = ParquesStyles.hem(wool), W = { a: 0, b: 0 }, bank = S.pov.foot, k = [0, 0, 0], bankY = x => (bank - 1.2 + 1.5 * Noise.noise2(x * 0.03, 4) + 0.5 * Noise.noise2(x * 0.14, 9)) * A;
    // Grass, from far to near: short and blue by the water, longer and warmer by the lantern
    const over = (x, y) => { const q = V.from(x / u, y / u); return Math.abs(q.x) < EDGE.x + 0.02 && q.z > EDGE.far - 0.02; }, blade = (c, x, y, h, lean, tone, w) => { L.lit(x, y - h * 0.5, k); const e = tone; c.strokeStyle = css([0.09 + 0.17 * e, 0.17 + 0.25 * e, 0.19 + 0.1 * e], k); c.lineWidth = w || 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * 0.3, y - h * 0.6, x + lean, y - h); c.stroke(); };
    const grass = S.paint(cols, rows, c => {
      c.lineCap = 'round'; for (let x = 0; x < cols; x += 1) { const y0 = bankY(x); for (let y = y0; y < S.H; y += 3) { L.lit(x, y, k); const n = 0.5 + 0.5 * Noise.fbm2(x * 0.05, y * 0.09, 3); c.fillStyle = css([0.045 + 0.05 * n, 0.085 + 0.08 * n, 0.11 + 0.05 * n], k); c.fillRect(x, y, 1.6, 3.6); } }
      for (let y = bank * A - 1; y < S.H + 8; y += 1.7) { const d = clamp((y - bank * A) / (S.H - bank * A), 0, 1), step = lerp(1.5, 3.2, d); for (let x = -2; x < cols + 2; x += step) { const h1 = hash(x * 7 | 0, y * 5 | 0), h2 = hash(y * 9 | 0, x * 3 | 0), X = x + h1 * step, Y = y + h2 * 1.8; if (Y < bankY(X) - 0.6) continue; blade(c, X, Y, (2 + 3.2 * h2) * (0.7 + d * 1.3), (h1 - 0.5) * 3.4 * (0.6 + d), h2 * h1 + 0.12 * (Noise.noise2(X * 0.07, Y * 0.1) + 0.6), 0.55 + 0.4 * d); } }
    }, { ramp: 'foliage', fill: 0.9, ink: 1.25, grain: 0.05 }); fb.blit(grass, 0, 0);
    // Wool, checked in red and cream, a little uneven where it lies on the grass
    const s = new SubBuffer(cols, rows, S.atlas), y0 = Math.floor(V.at(0, EDGE.far).y * u / A * 3) - 6; for (let sy = y0; sy < rows * 3; sy++) for (let sx = 0; sx < cols * 2; sx++) {
      const x = (sx + 0.5) / 2, y = (sy + 0.5) / 3 * A, q = V.from(x / u, y / u), wx = 0.022 * Noise.noise2(q.z * 3.1, 7), wz = 0.03 * Noise.noise2(q.x * 2.6, 3), X = q.x + wx, Z = q.z + wz, ex = EDGE.x - Math.abs(X), ez = Z - EDGE.far, e = Math.min(ex, ez); if (e < 0) { if (e > -0.05) { L.lit(x, y, k); s.plot(x, y, 0, 0.03, 0.03, 0.05, 1); } continue; }
      const c = ParquesStyles.wool(wool, X, Z, W), a = W.a, b = W.b, fold = Noise.fbm2(X * 1.7 + 3, Z * 1.5, 3), ridge = Math.pow(1 - Math.abs(Noise.noise2(X * 1.1 + Z * 0.9 + 8, Z * 0.5 - X * 0.4)), 9), weave = (hash(sx, sy) - 0.5) * 0.07 + 0.05 * Math.sin(X * 210) * (a ? 1 : 0.4) + 0.05 * Math.sin(Z * 190) * (b ? 1 : 0.4);
      L.lit(x, y, k); let l = 0.78 + fold * 0.3 + ridge * 0.17 + weave, [r, g, p] = c; if (e < 0.075) { [r, g, p] = hem; l *= 0.92 + 0.12 * Math.sin((ex < ez ? Z : X) * 60); if (e > 0.052) l *= 0.62; } l *= smooth(-0.02, 0.03, e) * 0.35 + 0.65;
      for (const m of T.dark) { const dx = (X - m[0]) / m[2], dz = (Z - m[1]) / m[3], d = dx * dx + dz * dz; if (d < 1) l *= 1 - m[4] * (1 - d) * (1 - d * 0.4); }
      s.plot(x, y, 0, r * l * k[0] * 0.8, g * l * k[1] * 0.8, p * l * k[2] * 0.8, 1);
    } s.resolve(fb, 0, 0, { ramp: 'standard', fill: 0.86, ink: 1.16, grain: 0.05 });
    // What grows over its edge, with small flowers that shine by night
    const tufts = S.paint(cols, rows, c => { c.lineCap = 'round'; const spots = []; for (let i = 0; i < 74; i++) { const t = i / 74 * 2 - 1, p = V.at(t * EDGE.x * 1.02, EDGE.far + 0.02 * Math.sin(i * 7)); spots.push([p.x * u, p.y * u + 0.8, 0.62]); } for (const d of [-1, 1]) for (let i = 0; i < 26; i++) { const p = V.at(d * (EDGE.x + 0.01), EDGE.far + i / 26 * 2.7); spots.push([p.x * u, p.y * u + 1, 0.7 + i * 0.03]); }
      spots.forEach(([x, y, m], i) => { for (let j = 0; j < 4; j++) { const h1 = hash(i, j), h2 = hash(j + 9, i); blade(c, x + (h1 - 0.5) * 5, y + h2, (2.6 + h1 * 4) * m, (h2 - 0.5) * 5 * m, 0.3 + h2 * 0.5, 0.7 * m + 0.2); } });
      for (let i = 0; i < 64; i++) { const x = hash(i, 71) * cols, y = lerp(bank * A + 3, S.H - 2, Math.pow(hash(i, 72), 1.2)); if (over(x, y) || y < bankY(x) + 2) continue; const m = 1 + (y / S.H) * 1.15, h = (3 + hash(i, 73) * 3) * m, w = hash(i, 74), col = w < 0.4 ? H('#ffe9f2') : w < 0.7 ? H('#ff9fc0') : H('#b9b0ff'); blade(c, x, y, h, 0.4, 0.4, 0.6); L.lit(x, y - h, k); c.fillStyle = css(col, k.map(v => Math.max(0.62, v))); for (let a = 0; a < 5; a++) { c.beginPath(); c.arc(x + 0.4 + Math.cos(a * TAU / 5) * 0.95 * m, y - h + Math.sin(a * TAU / 5) * 0.8 * m, 0.62 * m, 0, TAU); c.fill(); } c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(x + 0.4, y - h, 0.5 * m, 0, TAU); c.fill(); }
      // Reeds stand in the water, to the right
      for (let i = 0; i < 17; i++) { const x = cols * (0.915 + 0.095 * hash(i, 81)), y = (bank + 1.5) * A, h = 14 + 18 * hash(i, 82), lean = (hash(i, 83) - 0.62) * 9; blade(c, x, y, h, lean, 0.12 + 0.3 * hash(i, 84), 0.8); if (i % 3 === 0) { c.strokeStyle = '#6b3f35'; c.lineWidth = 1.9; c.beginPath(); c.moveTo(x + lean * 0.82, y - h * 0.86); c.lineTo(x + lean, y - h - 3.4); c.stroke(); } }
    }, { ramp: 'foliage', fill: 0.94, ink: 1.25, grain: 0.03 }); fb.blit(tufts, 0, 0); T.ground = fb;
  }
  function ground(fb, t, S) { const T = S.table, g = T.ground; for (let i = (S.pov.foot - 5) * fb.cols; i < fb.n; i++) if (g.cov[i] > 0.02 || g.lov[i] > 0.02) { fb.halves(i, g.br[i], g.bg[i], g.bb[i], g.cov[i], g.lr[i], g.lg[i], g.lb[i], g.lov[i]); if (g.gl[i]) fb.ink(i, g.gl[i], g.ir[i], g.ig[i], g.ib[i], g.ia[i], 0); } }

  /* ---------- Who is there ---------- */

  function seat(S) {
    const V = ParquesView.of(innerWidth, innerHeight, ParquesView.n), u = S.cols / innerWidth, A = S.aspect, L = lights(S, V), n = V.n, scale = V.HW * u * 1.42, T = S.table = { V, L, u, n, scale, lit: L.lit, dark: [], seats: [] }, lampAt = { x: L.a.x, y: L.a.y / A }, glowAt = { x: L.b.x, y: L.b.y / A };
    // Each of them is lit by whichever flame is nearer
    const light = (x, his) => { const near = x < V.X * u + 4; return { body: '#56518e', shade: '#282650', rim: near ? '#ffcf8f' : '#b7b4ff', rimSide: near ? -1 : 1, rimPower: 0.62, show: 0.86, warm: near ? 0.6 : 0.52, warmAt: near ? lampAt : glowAt, warmReach: near ? 1.55 : 1.45, warmColor: '#ffb66a', glow: 0 }; };
    ParquesView.places(n).forEach(([nx, nz], j) => {
      const p = V.at(nx, nz), x = p.x * u, y = p.y * u / A, who = ParquesView.who[j]; let it = null; if (who === 'he' || who === 'she') { it = WOL.placeCouple(S, { only: who, x, y: (V.at(0, -1.06).y * u + scale * (who === 'he' ? 0.5 : 0.45)) / A, scale, pose: 'standing', facing: 'front', context: 'night', lighting: light(x) }); T[who === 'he' ? 'him' : 'her'] = it; T.dark.push([nx, -1.08, 0.66, 0.3, 0.7]); }
      else if (WOL.Pack.order.includes(who)) { it = WOL.placePet(S, { kind: who, x, y: y + 1, scale: scale * 1.06, pose: 'sitting', facing: nx < 0 ? 'right' : 'left', shy: true, context: 'night', lighting: light(x) }); it.look(L0(V, u, A)); T.dark.push([nx, nz + 0.03, 0.46, 0.2, 0.66]); }
      else if (who) { it = ParquesGuests.place(S, who, x, y * A, scale, nx < 0 ? 1 : -1, L.lit); T.dark.push([nx, nz + 0.02, 0.44, 0.2, 0.66]); }
      if (it) T.seats.push({ who, j, nx, nz, it });
    });
    T.eyes = who => { const o = T[who === 'him' ? 'her' : 'him'], a = o && o.anchor(who === 'him' ? 'her-head' : 'his-head'); return a ? { x: a.x, y: a.y } : 'out'; }; const near = T.dark.slice(); T.renew = () => { T.dark = near.slice(); T.food = ParquesPicnic.lay(S, T); bake(S, T); T.order = T.seats.map(s => ({ z: s.nz, draw: fb => s.it.draw(fb) })).concat(T.food.map(f => ({ z: f.nz, draw: fb => f.draw(fb) }))).sort((a, b) => a.z - b.z); }; T.renew();
  }
  const L0 = (V, u, A) => { const p = V.at(0, -0.1); return { x: p.x * u, y: p.y * u / A }; };

  // The flames breathe: a little more and a little less light on everything near them
  function flames(fb, t, S) {
    const { L } = S.table, A = S.aspect, calm = matchMedia('(prefers-reduced-motion: reduce)').matches; for (const [p, R, k, seed] of [[L.a, L.R * 0.92, 0.2, 3], [L.b, L.R * 0.5, 0.17, 8]]) { const f = k * (calm ? 1 : 1 + 0.26 * Noise.noise2(t * 2.3, seed) + 0.12 * Noise.noise2(t * 7, seed + 2)); for (let r = Math.max(0, Math.floor((p.y - R) / A)); r <= Math.min(fb.rows - 1, (p.y + R) / A); r++) for (let c = Math.max(0, Math.floor(p.x - R)); c <= Math.min(fb.cols - 1, p.x + R); c++) { const d = Math.hypot(c + 0.5 - p.x, (r + 0.5) * A - p.y) / R; if (d < 1) fb.light(r * fb.cols + c, 1, 0.62, 0.28, (1 - d) * (1 - d) * f); } }
    // Fireflies over the grass
    for (let i = 0; i < 15; i++) { const a = t * 0.13 + i * 2.4, x = S.cols * (0.27 + 0.72 * hash(i, 5)) + Math.sin(a * 2.1 + i) * 9, y = (S.pov.hz + 3) * A + (S.H * 0.3) * hash(i, 6) + Math.cos(a * 2.9) * 5, on = Math.pow(Math.max(0, Math.sin(t * 0.8 + i * 1.7)), 3); if (on < 0.05) continue; const c = Math.floor(x), r = Math.floor(y / A); if (!fb.inside(c, r)) continue; fb.ink(r * fb.cols + c, DOT, 0.92, 1, 0.55, on, on * 1.3); for (let v = -2; v <= 2; v++) for (let h = -4; h <= 4; h++) if (fb.inside(c + h, r + v)) { const d = 1 - (h * h / 18 + v * v / 6); if (d > 0) fb.light((r + v) * fb.cols + c + h, 0.7, 0.85, 0.3, d * d * on * 0.3); } }
  }
  const DOT = glyph('•');

  WOL.defineTheme('starry-blanket', Object.assign({}, night, {
    fine: true,
    setup(S) {
      const V = ParquesView.of(innerWidth, innerHeight, ParquesView.n), u = S.cols / innerWidth, far = V.at(0, EDGE.far).y * u / S.aspect; S.bed = 'starry-romance';
      const foot = Math.round(far - 3), hz = Math.round(foot - Math.max(8, S.rows * 0.085)); S.pov = { hz, foot, x: V.X * u, y: hz * S.aspect * 0.36, R: Math.min(hz * S.aspect / 4.1, V.HW * u * 0.16) }; night.setup(S); seat(S);
    },
    update(S) {
      night.update(S); const T = S.table; for (const s of T.seats) s.it.update(S.dt);
      // The two of them look at the board, at the sky, at each other. Never both at once
      for (const [who, first] of [['him', 2.5], ['her', 5]]) { const C = T[who]; if (!C) continue; T[who + 'Wait'] = (T[who + 'Wait'] === undefined ? first : T[who + 'Wait']) - S.dt; if (T[who + 'Wait'] < 0) { const q = S.rand(); T[who + 'Wait'] = 3 + S.rand() * 6; C.look(q < 0.5 ? 'down' : q < 0.72 ? T.eyes(who) : q < 0.86 ? 'up' : 'out'); } }
    },
    click() {}, hot: () => false,
    layers: ['sky', 'stars', 'couple', 'water'].map(layer).concat([{ name: 'ground', draw: ground }, { name: 'round the board', draw(fb, t, S) { for (const o of S.table.order) o.draw(fb); } }, { name: 'flames', draw: flames }])
  }));
})();
