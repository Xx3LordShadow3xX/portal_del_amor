/* ========================================
   CHESS / STYLES
   What stands in the "Vitrina": coats for the pieces and boards to put them on. Any coat
   goes with any board; a dark and a light side can always be told apart (the test
   private/tools/round9/ch/pairs.js measures it for every pair).

   A coat has a side for light and one for dark:
     paint(q)   q.c is the colour at q.x, q.y, q.z (in fields, y up from the foot), q.nx.. the way
                it faces. q.glow 0..1: how much it shines by itself
     gloss, sharp, coat   how it mirrors the window.  edge, edgeK: the line around it
     tint, halo           colour of what it mirrors, and of its rim.  fold(q): another way to face
   A board: square(q, u, v, dark) and frame(q, u, v, side) fill in q, see sets.js.

   What they cost, in crowns, and what is earned instead: ECONOMY.chess.
   ======================================== */

(function () {
  const Z = ChessSets, { noise, hex, hash, mix, soft, clamp } = Z, P = Z.PIECES, B = Z.BOARDS, set = (q, c, k) => { for (let i = 0; i < 3; i++) q.c[i] = c[i] * (k === undefined ? 1 : k); }, blend = (q, a, b, t) => { for (let i = 0; i < 3; i++) q.c[i] = mix(a[i], b[i], t); };

  /* ---------- Pieces ---------- */

  const stone = (ground, vein, o) => { const a = hex(ground), b = hex(vein); return Object.assign({ gloss: 0.6, sharp: 60, coat: 0.3, edgeK: 0.6, paint(q) {
    const { x, y, z } = q, w = noise(x * 4 + 3, y * 4, z * 4 + 9) * 2.4, l = Math.abs(Math.sin((x * 2.2 + y * 3.1 + z * 1.4 + w) * 2.3)), v = Math.pow(1 - l, 5) * 0.85 + (noise(x * 9, y * 9, z * 9) - 0.5) * 0.2; blend(q, a, b, clamp(v, 0, 1)); } }, o); };
  P.marble = { name: 'Mármol', light: stone('#f4f0ea', '#98979f', { edge: '#4a4650' }), dark: stone('#34413f', '#b9cbbf', { edge: '#d8eadd', lift: 0.12 }) };

  // Clear in the middle, and the colour gathers at the rim
  const glass = (thin, thick, o) => { const a = hex(thin), b = hex(thick); return Object.assign({ gloss: 1.25, sharp: 90, coat: 0.55, edgeK: 0.55, deep: 0.4, tint: [1, 1, 1], paint(q) {
    const k = Math.pow(1 - clamp(q.nz, 0, 1), 1.5), low = 0.5 + 0.5 * q.nx, wave = noise(q.x * 6, q.y * 5, 3) * 0.24; blend(q, a, b, clamp(k * 0.95 + low * 0.28 + wave - 0.12, 0, 1)); q.glow = 0.34; } }, o); };
  P.glass = { name: 'Cristal', light: glass('#f1fbff', '#8cc3dd', { edge: '#2f5f7c', halo: [0.9, 1, 1] }), dark: glass('#a02a5e', '#3c0a2c', { edge: '#ffb8d6', lift: 0.3, halo: [1, 0.6, 0.8] }) };

  // Polished metal mirrors the room in bands
  const metal = (deep, main, high, o) => { const a = hex(deep), b = hex(main), c = hex(high); return Object.assign({ gloss: 1.2, sharp: 38, coat: 0.34, edgeK: 0.55, paint(q) {
    const v = 2 * q.nz * q.ny, u = 2 * q.nz * q.nx, band = 0.5 + 0.5 * Math.sin(v * 5.2 + u * 2.4 + noise(q.y * 5, u * 2, 1) * 1.6); if (band < 0.5) blend(q, a, b, band * 2); else blend(q, b, c, band * 2 - 1); q.glow = 0.22; } }, o); };
  P.gold = { name: 'Plata y oro', light: metal('#8f9aa8', '#dfe6ee', '#ffffff', { edge: '#3a4454', tint: [1, 1, 1], halo: [0.9, 0.95, 1] }), dark: metal('#4a2404', '#a4600f', '#e9ac3c', { edge: '#ffdf92', edgeK: 0.4, tint: [1, 0.85, 0.5], halo: [1, 0.8, 0.4], lift: 0.12 }) };

  // Little flowers painted around it
  const china = (ground, brush, o) => { const a = hex(ground), b = hex(brush); return Object.assign({ gloss: 1, sharp: 70, coat: 0.5, edgeK: 0.55, tint: [1, 1, 1], paint(q) {
    const f = Math.atan2(q.x, q.z), r = Math.hypot(q.x, q.z), n = 5, u = ((f / Math.PI / 2 * n) % 1 + 1) % 1 - 0.5, s = 0.14; let k = 0;
    for (const y0 of [0.27, 0.62]) { const dx = u * Math.PI * 2 / n * r / s, dy = (q.y - y0) / s, e = Math.hypot(dx, dy), g = Math.atan2(dy, dx); if (e < 0.52 * (0.72 + 0.28 * Math.cos(g * 5)) && e > 0.12) k = 1; }
    for (const y of [0.045, 0.145, 0.43]) if (Math.abs(q.y - y) < 0.016) k = 1; blend(q, a, b, k * 0.9); } }, o); };
  P.china = { name: 'Porcelana', light: china('#fdfaf4', '#4a78c4', { edge: '#3c4f80' }), dark: china('#345cb4', '#eef4ff', { edge: '#d8e6ff', lift: 0.14, halo: [0.7, 0.85, 1] }) };

  // Folded from one sheet: flat faces, and light only by which way they look
  const paper = (sheet, back, o) => { const a = hex(sheet), b = hex(back); return Object.assign({ gloss: 0, sharp: 10, coat: 0, edgeK: 0.75, deep: 0.5, fold(q) {
    const f = Math.atan2(q.nx, q.nz), w = Math.PI / 4, g = (Math.round((f + 0.32) / w)) * w - 0.32, v = clamp(Math.round(q.ny * 2.2) / 2.2, -0.9, 0.9), h = Math.sqrt(1 - v * v); return [Math.sin(g) * h, v, Math.cos(g) * h]; },
  paint(q) { const f = Math.atan2(q.nx, q.nz) + 0.32, w = Math.PI / 4, d = Math.abs(f / w - Math.floor(f / w) - 0.5), grain = 0.95 + 0.1 * noise(q.x * 44, q.y * 44, q.z * 44); blend(q, a, b, q.y < 0.1 || Math.floor(q.y * 7 + Math.floor(f / w) * 0.5) % 5 === 4 ? 0.85 : 0); const k = (d < 0.05 ? 1.14 : 1) * grain; for (let i = 0; i < 3; i++) q.c[i] *= k; } }, o); };
  P.paper = { name: 'Papel', light: paper('#fbf1dd', '#f3a7b0', { edge: '#6a4a44' }), dark: paper('#42549a', '#f4bb66', { edge: '#e4ecff', edgeK: 0.55, lift: 0.08 }) };

  // Stripes that wind up around it
  const sweet = (one, two, o) => { const a = hex(one), b = hex(two); return Object.assign({ gloss: 1, sharp: 44, coat: 0.45, edgeK: 0.55, tint: [1, 1, 1], paint(q) {
    const v = Math.sin(Math.atan2(q.x, q.z) * 4 + q.y * 17); blend(q, a, b, soft(-0.12, 0.12, v + 0.25)); } }, o); };
  P.candy = { name: 'Dulce', light: sweet('#ff9ab8', '#fff6f4', { edge: '#8c2f52' }), dark: sweet('#8e1648', '#4b1033', { edge: '#ffb3cd', lift: 0.18, halo: [1, 0.6, 0.75] }) };

  // Knitted: small V next to small V, and a band of another wool
  const wool = (yarn, band, o) => { const a = hex(yarn), b = hex(band); return Object.assign({ gloss: 0, sharp: 10, coat: 0, edgeK: 0.7, deep: 0.55, paint(q) {
    const f = Math.atan2(q.x, q.z) / Math.PI / 2 * 13, u = Math.abs(f - Math.floor(f) - 0.5), v = (q.y - u * 0.07) / 0.052, i = Math.floor(v), w = v - i, n = ((i % 9) + 9) % 9, on = n === 3 || n === 5 || n === 4 && Math.floor(f) & 1; blend(q, on ? b : a, on ? a : b, 0.04); const k = (u < 0.05 ? 0.66 : 1.08) * (0.74 + 0.36 * Math.sin(w * Math.PI)); for (let j = 0; j < 3; j++) q.c[j] *= k; } }, o); };
  P.wool = { name: 'De lana', light: wool('#fff2de', '#e0566c', { edge: '#7c4a44' }), dark: wool('#2f6650', '#f6dfae', { edge: '#d6f0dc', lift: 0.08 }) };

  // Chocolate, with a thread of the other one over it
  const choc = (ground, thread, o) => { const a = hex(ground), b = hex(thread); return Object.assign({ gloss: 0.8, sharp: 26, coat: 0.35, edgeK: 0.55, tint: [1, 0.95, 0.88], paint(q) {
    const f = Math.atan2(q.x, q.z); let k = 0; for (const y of [0.24, 0.4, 0.56, 0.72]) if (Math.abs(q.y - y - 0.05 * Math.sin(f * 5 + y * 9)) < 0.017) k = 1; blend(q, a, b, k * 0.92); } }, o); };
  P.choco = { name: 'Chocolate', light: choc('#ffeccb', '#8a4a28', { edge: '#7a4a2c' }), dark: choc('#512614', '#ffdca8', { edge: '#ffce9c', lift: 0.14, halo: [1, 0.75, 0.5] }) };

  // Clay from the oven, painted with a thick brush
  const clay = (ground, brush, o) => { const a = hex(ground), b = hex(brush); return Object.assign({ gloss: 0.18, sharp: 14, coat: 0.05, edgeK: 0.65, paint(q) {
    const f = ((Math.atan2(q.x, q.z) / Math.PI / 2 * 9) % 1 + 1) % 1, z = Math.abs(f - 0.5) * 2; let k = 0; for (const y of [0.05, 0.165, 0.36, 0.52]) if (Math.abs(q.y - y) < 0.013) k = 1; if (q.y > 0.38 && q.y < 0.5 && Math.abs(q.y - 0.39 - z * 0.1) < 0.018) k = 1; if (q.y > 0.6 && Math.hypot((f - 0.5) * 0.9, (q.y - 0.66) * 5) < 0.17) k = 1; blend(q, a, b, k * 0.9); const n = 0.93 + 0.14 * noise(q.x * 22, q.y * 22, q.z * 22); for (let i = 0; i < 3; i++) q.c[i] *= n; } }, o); };
  P.clay = { name: 'Barro pintado', light: clay('#ffe0b6', '#b5482a', { edge: '#74402c' }), dark: clay('#3a2f34', '#f08a4a', { edge: '#ffc39a', lift: 0.14 }) };

  // Petals blown over it
  const petal = (ground, leaf, o) => { const a = hex(ground), b = hex(leaf); return Object.assign({ gloss: 0.5, sharp: 40, coat: 0.25, edgeK: 0.6, paint(q) {
    const n = 7, u = Math.atan2(q.x, q.z) / Math.PI / 2 * n, v = q.y * 9, i = Math.floor(u), j = Math.floor(v), h = hash((i + n) % n, j, 5), t = h * 30, x = u - i - 0.5, y = v - j - 0.5, X = x * Math.cos(t) + y * Math.sin(t), Y = -x * Math.sin(t) + y * Math.cos(t); blend(q, a, b, h > 0.42 && (X / 0.42) ** 2 + (Y / (0.24 + X * 0.3)) ** 2 < 1 ? 0.95 : 0); } }, o); };
  P.petal = { name: 'Pétalos', light: petal('#fff6f0', '#ff9fb8', { edge: '#8a4a5c' }), dark: petal('#5e2444', '#ffb7ca', { edge: '#ffd0de', lift: 0.12, halo: [1, 0.7, 0.8] }) };

  // The moon, and the night around it
  const moon = (ground, spot, o) => { const a = hex(ground), b = hex(spot); return Object.assign({ gloss: 0.35, sharp: 30, coat: 0.2, edgeK: 0.55, paint(q) {
    if (!o.night) { const c = noise(q.x * 7 + 2, q.y * 7, q.z * 7); blend(q, a, b, soft(0.58, 0.66, c) * 0.7); q.glow = 0.3; return; } const n = 11, u = Math.atan2(q.x, q.z) / Math.PI / 2 * n, v = q.y * 13, i = Math.floor(u), j = Math.floor(v), h = hash((i + n) % n, j, 8), r = Math.hypot(u - i - 0.5, v - j - 0.5), s = h > 0.62 && r < 0.12 + (h - 0.62) * 0.7 ? 1 : 0; blend(q, a, b, s || (Math.abs(q.y - 0.14) < 0.014 ? 0.85 : 0)); q.glow = s ? 1 : 0.14; } }, o); };
  P.moon = { name: 'Luna y noche', light: moon('#fbf6ff', '#b4b0de', { edge: '#4a4a86', halo: [0.9, 0.9, 1] }), dark: moon('#1e2660', '#ffe9a6', { night: 1, edge: '#b9c4ff', lift: 0.16, halo: [0.7, 0.75, 1] }) };

  P.amber = { name: 'Ámbar y jade', light: glass('#ffe6a4', '#dc8a26', { edge: '#7a4210', tint: [1, 0.95, 0.8], halo: [1, 0.85, 0.5] }), dark: glass('#1f7a5e', '#08302c', { edge: '#a4f0cc', lift: 0.24, halo: [0.6, 1, 0.8] }) };

  // Watermelon: what is inside, and what is outside
  const melon = (ground, mark, o) => { const a = hex(ground), b = hex(mark), rind = hex('#e9f6c8'); return Object.assign({ gloss: 0.7, sharp: 40, coat: 0.3, edgeK: 0.55, paint(q) {
    const f = Math.atan2(q.x, q.z); if (o.rind) { const v = Math.sin(f * 5 + noise(q.x * 5, q.y * 6, q.z * 5) * 3); blend(q, a, b, soft(0.1, 0.5, v)); return; } if (q.y < 0.1) { blend(q, rind, a, soft(0.06, 0.1, q.y)); return; } const n = 8, u = f / Math.PI / 2 * n, w = q.y * 8, j = Math.floor(w), i = Math.floor(u + (j & 1) * 0.5), x = u + (j & 1) * 0.5 - i - 0.5, y = w - j - 0.5; blend(q, a, b, hash((i + n) % n, j, 6) > 0.4 && (x / 0.13) ** 2 + (y / 0.24) ** 2 < 1 ? 1 : 0); } }, o); };
  P.melon = { name: 'Sandía', light: melon('#ff9c9c', '#4a1c24', { edge: '#8c2f3c', halo: [1, 0.8, 0.8] }), dark: melon('#1c5e34', '#0d3a22', { rind: 1, edge: '#b9f0a8', lift: 0.18 }) };

  // Tubes of light in the dark
  const neon = (body, light, o) => { const a = hex(body), b = hex(light); return Object.assign({ gloss: 0.4, sharp: 30, coat: 0.12, edge: light, edgeK: 1.5, lift: 0.5, halo: b, deep: 0.4, paint(q) {
    let k = Math.pow(1 - clamp(q.nz, 0, 1), 1.7); for (const y of [0.075, 0.2, 0.44]) k = Math.max(k, 1 - Math.abs(q.y - y) / 0.026); k = clamp(k * 1.15, 0, 1); blend(q, a, b, k); q.glow = Math.max(o.own || 0, k); } }, o); };
  P.neon = { name: 'Neón', light: neon('#ff8fc4', '#fff0fa', { own: 0.62 }), dark: neon('#1d1240', '#3fe6ff', { own: 0.1 }) };

  // Cut stones: every face throws its own light
  const gem = (deep, main, spark, o) => { const a = hex(deep), b = hex(main), c = hex(spark); return Object.assign({ gloss: 1.1, sharp: 60, coat: 0.4, edgeK: 0.55, deep: 0.4, fold(q) {
    const f = Math.atan2(q.nx, q.nz), w = Math.PI / 5, h0 = Math.floor(q.y * 8), g = (Math.round(f / w + (h0 & 1) * 0.5) - (h0 & 1) * 0.5) * w, v = clamp(Math.round(q.ny * 2) / 2 + ((h0 & 1) - 0.5) * 0.24, -0.9, 0.9), h = Math.sqrt(1 - v * v); return [Math.sin(g) * h, v, Math.cos(g) * h]; },
  paint(q) { const f = Math.atan2(q.nx, q.nz), w = Math.PI / 5, h0 = Math.floor(q.y * 8), k = hash(Math.round(f / w + (h0 & 1) * 0.5), h0, 7), line = Math.abs(q.y * 8 - h0 - 0.5) > 0.44; if (k < 0.55) blend(q, a, b, k / 0.55); else blend(q, b, c, (k - 0.55) / 0.45); if (line) for (let i = 0; i < 3; i++) q.c[i] = mix(q.c[i], c[i], 0.45); q.glow = 0.3; } }, o); };
  P.gem = { name: 'Rubí y diamante', light: gem('#9fc4e6', '#e4f3ff', '#ffffff', { edge: '#36506e', tint: [1, 1, 1], halo: [0.9, 0.97, 1] }), dark: gem('#4d0418', '#a30f35', '#f0506e', { edge: '#ffb0bf', lift: 0.16, tint: [1, 0.85, 0.88], halo: [1, 0.6, 0.7] }) };

  /* ---------- Their own set ----------
     He is the king and she is the queen, the way they walk about at home. The pawns carry a heart.
     id: what a point belongs to, see WEAR */

  const PI = Math.PI, SKIN = 1, HAIR = 2, TOP = 3, LOW = 4, SHOE = 5, GOLD = 6, HEART = 7, EYE = 8, LIP = 9, BLUSH = 10;
  function people(raw, kind, step, { spin, foot, LATHE }) {
    // The heads are a little big, so that the faces can be seen on a small square
    let neck = 0; const put = (x, y, z, a, b, c) => { raw.id = put.id; if (neck) raw(x * 1.17, neck + (y - neck) * 1.17, z * 1.17, a, b, c); else raw(x, y, z, a, b, c); };
    // A round thing: middle, half widths, and what of it is there
    const blob = (id, x, y, z, a, b, c, only) => { put.id = id; const m = Math.max(a, b, c), n = Math.ceil(PI * m / step) + 2; for (let i = 0; i <= n; i++) { const p = i / n * PI, sp = Math.sin(p), cp = Math.cos(p), k = Math.max(6, Math.ceil(2 * PI * m * sp / step)); for (let j = 0; j < k; j++) { const f = j / k * 2 * PI, u = sp * Math.sin(f), v = cp, w = sp * Math.cos(f); if (only && !only(u, v, w)) continue; const X = u / a, Y = v / b, Z0 = w / c, l = Math.hypot(X, Y, Z0); put(x + u * a, y + v * b, z + w * c, X / l, Y / l, Z0 / l); } } };
    // A limb from here to there, r thick at its ends
    const limb = (id, p, q, r0, r1) => { put.id = id; const d = [0, 1, 2].map(i => q[i] - p[i]), l = Math.hypot(...d), n = Math.ceil(l / step), t = d.map(v => v / l), e = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], sl = Math.hypot(...s), A = s.map(v => v / sl), C = [t[1] * A[2] - t[2] * A[1], t[2] * A[0] - t[0] * A[2], t[0] * A[1] - t[1] * A[0]]; for (let i = 0; i <= n; i++) { const k = i / n, r = mix(r0, r1, k), m = Math.max(6, Math.ceil(2 * PI * r / step)); for (let j = 0; j < m; j++) { const f = j / m * 2 * PI, c = Math.cos(f), g = Math.sin(f), N = A.map((v, o) => v * c + C[o] * g); put(p[0] + d[0] * k + N[0] * r, p[1] + d[1] * k + N[1] * r, p[2] + d[2] * k + N[2] * r, N[0], N[1], N[2]); } } blob(id, ...q, r1, r1, r1); };
    // The same, wider than deep, along a line of [half width, depth, height]
    const body = (id, l, back) => { put.id = id; for (let i = 0; i + 1 < l.length; i++) { const [a0, c0, y0] = l[i], [a1, c1, y1] = l[i + 1], n = Math.max(2, Math.ceil(Math.hypot(a1 - a0, y1 - y0) / step)); for (let j = 0; j <= n; j++) { const k = j / n, a = mix(a0, a1, k), c = mix(c0, c1, k), y = mix(y0, y1, k), m = Math.max(8, Math.ceil(2 * PI * Math.max(a, c) / step)), up = -(a1 - a0) / (Math.abs(y1 - y0) + 0.001); for (let o = 0; o < m; o++) { const f = o / m * 2 * PI, u = Math.sin(f), w = Math.cos(f), q = Math.hypot(u / a, w / c, up / a) || 1; put(u * a, y, w * c - (back || 0), u / a / q, up / a / q, w / c / q); } } } };
    const stand = r => { raw.id = 0; spin([...foot(r), [r - 0.08, 0.165], [0, 0.17]]); }; if (kind < 5 && kind !== 1) return false;
    if (kind === 1) { raw.id = 0; spin(LATHE[1].slice(0, 20)); put.id = HEART; for (let y = -1; y <= 1.02; y += step / 0.17) for (let x = -1.1; x <= 1.1; x += step / 0.17) { const h = (X, Y) => { const X1 = X * 1.05, Y1 = Y * 1.02 + 0.12 - Math.abs(X) * 0.62; return 1 - X1 * X1 - Y1 * Y1; }, e = h(x, y); if (e <= 0) continue; const z = Math.sqrt(e) * 0.62, d = 0.02, gx = (h(x + d, y) - h(x - d, y)) / (2 * d), gy = (h(x, y + d) - h(x, y - d)) / (2 * d), l = Math.hypot(gx, gy, 2 * z / 0.38); for (const s of [1, -1]) put(x * 0.17, 0.63 + y * 0.17, s * z * 0.17, -gx / l, -gy / l, s * 2 * z / 0.38 / l); } return true; }
    const he = kind === 6, H = he ? 0.985 : 0.92, R = 0.185; stand(he ? 0.32 : 0.31);
    if (he) {
      for (const s of [-1, 1]) { limb(LOW, [s * 0.068, 0.52, 0], [s * 0.076, 0.23, 0.01], 0.075, 0.062); blob(SHOE, s * 0.08, 0.2, 0.035, 0.058, 0.04, 0.085); limb(TOP, [s * 0.155, 0.74, 0], [s * 0.2, 0.64, 0.02], 0.056, 0.054); limb(SKIN, [s * 0.2, 0.63, 0.02], [s * 0.19, 0.5, 0.055], 0.04, 0.036); }
      body(TOP, [[0.135, 0.095, 0.47], [0.14, 0.1, 0.55], [0.155, 0.1, 0.68], [0.15, 0.09, 0.76], [0.07, 0.06, 0.81]]);
    } else {
      for (const s of [-1, 1]) { limb(SKIN, [s * 0.05, 0.36, 0.01], [s * 0.052, 0.22, 0.015], 0.036, 0.03); blob(SHOE, s * 0.056, 0.195, 0.035, 0.045, 0.032, 0.068); limb(TOP, [s * 0.115, 0.7, 0], [s * 0.15, 0.62, 0.02], 0.045, 0.042); limb(SKIN, [s * 0.15, 0.62, 0.02], [s * 0.085, 0.505, 0.12], 0.032, 0.029); }
      body(LOW, [[0.235, 0.2, 0.31], [0.2, 0.17, 0.39], [0.13, 0.11, 0.51], [0.098, 0.08, 0.56]]); body(TOP, [[0.098, 0.08, 0.55], [0.118, 0.092, 0.65], [0.112, 0.076, 0.72], [0.05, 0.045, 0.77]]);
    }
    limb(SKIN, [0, H - 0.23, 0], [0, H - 0.14, 0], 0.045, 0.045); neck = H - 0.2; blob(SKIN, 0, H, 0.012, R * 0.93, R, R * 0.92);
    for (const s of [-1, 1]) { blob(EYE, s * 0.068, H - 0.012, 0.164, 0.025, 0.039, 0.024); blob(BLUSH, s * 0.105, H - 0.066, 0.138, 0.028, 0.017, 0.016); } blob(LIP, 0, H - 0.083, 0.163, 0.03, 0.011, 0.012, (u, v) => v < 0.25);
    // Hair: his falls to both sides from the middle, hers down to the waist
    blob(HAIR, 0, H + 0.024, -0.014, R * 1.1, R * 1.06, R * 1.1, (u, v, w) => he ? w < 0.18 || v > 0.42 + 0.5 * Math.abs(u) * (w > 0.5 ? 0.35 : 1) - (Math.abs(u) > 0.62 ? 0.75 : 0) : w < 0.12 || v > 0.5 - (Math.abs(u) > 0.58 ? 0.95 : 0) + (Math.abs(u) < 0.1 ? 0.08 : 0));
    for (const s of [-1, 1]) if (he) { limb(HAIR, [s * 0.045, H + 0.185, 0.1], [s * 0.15, H + 0.06, 0.13], 0.036, 0.034); limb(HAIR, [s * 0.15, H + 0.06, 0.13], [s * 0.182, H - 0.055, 0.075], 0.034, 0.022); } else { limb(HAIR, [s * 0.03, H + 0.19, 0.095], [s * 0.155, H + 0.05, 0.115], 0.034, 0.036); limb(HAIR, [s * 0.158, H + 0.05, 0.11], [s * 0.176, H - 0.27, 0.03], 0.034, 0.022); }
    if (!he) body(HAIR, [[0.12, 0.04, H - 0.44], [0.17, 0.07, H - 0.34], [0.185, 0.1, H - 0.12], [0.19, 0.14, H + 0.04]], 0.1), limb(HAIR, [0, H - 0.05, -0.12], [0, H - 0.42, -0.1], 0.13, 0.1);
    // A small crown, so that everybody knows
    const y = H + R + 0.012, r = he ? 0.098 : 0.088; put.id = GOLD; for (let f = 0; f < 2 * PI; f += step / r) { const n = 5, t = Math.abs(((f / 2 / PI * n) % 1) - 0.5) * 2, top = 0.034 + 0.056 * t; for (let h = -0.02; h < top; h += step) for (const o of [1, -1]) put(Math.sin(f) * (r + h * 0.16), y + h, Math.cos(f) * (r + h * 0.16), Math.sin(f) * o, 0.1, Math.cos(f) * o); }
    for (let i = 0; i < 5; i++) { const f = i / 5 * 2 * PI; blob(GOLD, Math.sin(f) * (r + 0.015), y + 0.094, Math.cos(f) * (r + 0.015), 0.018, 0.018, 0.018); } if (he) { limb(GOLD, [0, y + 0.06, 0], [0, y + 0.16, 0], 0.013, 0.013); limb(GOLD, [-0.036, y + 0.122, 0], [0.036, y + 0.122, 0], 0.013, 0.013); }
    return true;
  }
  const wear = (ground, line, king, queen, o) => { const g = hex(ground), l = hex(line), all = [king, queen].map(w => w.map(hex)), fixed = { 1: hex('#ffcfb0'), 6: hex('#f2bc4a'), 7: hex('#ff5f86'), 8: hex('#2b1610'), 9: hex('#c4505c'), 10: hex('#ff9c98') }, hair = [hex('#5a392c'), hex('#262030')];
    return Object.assign({ gloss: 0.5, sharp: 34, coat: 0.12, fine: { 5: 1, 6: 1 }, edgeK: 0.5, deep: 0.5, paint(q) { const k = q.id, w = q.kind === 5 ? 1 : 0; q.glow = k === SKIN || k === BLUSH ? 0.44 : k ? 0.16 : 0.05; if (k === HAIR) { const s = 0.9 + 0.3 * noise(Math.atan2(q.x, q.z) * 9, q.y * 2, 4); set(q, hair[w], s * 1.15); } else if (k === TOP || k === LOW || k === SHOE) set(q, all[w][k - TOP]); else if (k) set(q, fixed[k]); else blend(q, g, l, Math.abs(q.y - 0.045) < 0.017 || Math.abs(q.y - 0.145) < 0.012 ? 0.9 : 0.12 * noise(q.x * 7, q.y * 7, q.z * 7)); } }, o); };
  P.us = { name: 'Nosotros', form: people, light: wear('#fdeedd', '#f0a35e', ['#7fb6dc', '#d9bb8c', '#f6f2ea'], ['#ffd06a', '#ffd06a', '#e8785c'], { edge: '#6b3f36' }), dark: wear('#5a2745', '#ff9dbb', ['#1f6b47', '#33405e', '#e9e4da'], ['#a92d4e', '#4c2a5c', '#2f1c2c'], { edge: '#ffc3d2', edgeK: 0.42, lift: 0.1 }) };

  /* ---------- Boards ---------- */

  const T = Z.timber, flat = (name, light, dark, rim, o) => { const l = hex(light), d = hex(dark), r = hex(rim), dust = o.dust || 0.06, soften = (q, c, u, v, s) => { const k = 1 + (noise(u * 9 + s, v * 9, s) - 0.5) * dust * 2; for (let i = 0; i < 3; i++) q[i] = c[i] * k; };
    return Object.assign({ name, gloss: 0.07, line: '#ffffff', words: '#ffffff', square(q, u, v, k) { soften(q, k ? d : l, u, v, 3); if (o.draw) o.draw(q, u, v, k); }, frame(q, u, v, side) { soften(q, r, u * 0.5, v * 0.5, 7 + side); if (o.rim) o.rim(q, u, v, side); } }, o); };
  const add = (q, c, k) => { for (let i = 0; i < 3; i++) q[i] = mix(q[i], c[i], k); };

  B.green = T('Verde y crema', '#efe9cf', '#6f9a5b', '#4a3020');
  B.pink = T('Rosa', '#fde6e8', '#dd8ba2', '#94405a', { line: '#ffd0da', words: '#ffe6ea' });
  B.slate = flat('Pizarra', '#d3d5d4', '#75818c', '#363d48', { dust: 0.1, line: '#aab4bd', words: '#e8edf0' });
  const LACE = hex('#ffffff'), PLUM = hex('#7d62a8'); B.lavender = flat('Lavanda', '#f1e9f8', '#a48bca', '#5c4585', { line: '#d9c8f0', words: '#f3eaff', draw(q, u, v, k) { if (!k) return; const x = u % 1 - 0.5, y = v % 1 - 0.5, e = Math.abs(x) + Math.abs(y); if (e > 0.4 && e < 0.44) add(q, LACE, 0.25); if (e < 0.05) add(q, PLUM, 0.3); } });
  const CLOTH = hex('#fff7f0'); B.gingham = flat('Mantel de cuadros', '#fff6ee', '#e27a80', '#c4454f', { dust: 0.03, line: '#ffe3dc', words: '#fff4ee', gloss: 0.02,
    draw(q, u, v, k) { const w = Math.sin(u * 150) * Math.sin(v * 150); if (k) add(q, CLOTH, (Math.floor((u + v) * 12) & 1) * 0.2); for (let i = 0; i < 3; i++) q[i] *= 1 + w * 0.03; }, rim(q, u, v) { add(q, CLOTH, (Math.floor((u + v + 40) * 12) & 1) * 0.16); } });
  const FOAM = hex('#f4ffff'); B.sea = flat('Mar', '#dcf2ee', '#58a7b8', '#1f5870', { line: '#a8e2e6', words: '#e2fbfb', draw(q, u, v, k) { const w = v * 7 + Math.sin(u * 5.2 + v) * 0.5 + noise(u * 2, v * 2, 5) * 1.4, l = Math.abs(w - Math.round(w)); if (l < 0.07) add(q, k ? FOAM : B_SEA, k ? 0.3 : 0.24); } }); const B_SEA = hex('#7fc4cd');
  const ICE = hex('#ffffff'); B.snow = flat('Nieve', '#f6fafe', '#9ebbd8', '#54749a', { dust: 0.09, line: '#e4f0fb', words: '#ffffff', draw(q, u, v, k) { const i = Math.floor(u * 11), j = Math.floor(v * 11), h = hash(i, j, 4), x = u * 11 - i - 0.5, y = v * 11 - j - 0.5; if (h > 0.86 && Math.hypot(x, y) < 0.26) add(q, ICE, k ? 0.6 : 0.9); } });
  const PETAL = [hex('#f7a8bd'), hex('#ffd3dd')]; B.blossom = T('Flor de cerezo', '#fbeee6', '#b98484', '#5a3034', { line: '#f3b8c4', words: '#ffdfe6' }); { const wood = B.blossom.square; B.blossom.square = (q, u, v, k) => { wood(q, u, v, k); const n = 2.2, i = Math.floor(u * n), j = Math.floor(v * n), h = hash(i, j, 21); if (h < 0.5) return; const a = h * 40, x = u * n - i - 0.5 - (hash(i, j, 22) - 0.5) * 0.4, y = v * n - j - 0.5 - (hash(i, j, 23) - 0.5) * 0.4, X = x * Math.cos(a) + y * Math.sin(a), Y = -x * Math.sin(a) + y * Math.cos(a); if ((X / 0.2) ** 2 + (Y / (0.11 + X * 0.2)) ** 2 < 1) add(q, PETAL[k ? 1 : 0], k ? 0.62 : 0.8); }; }
  B.coffee = T('Café con leche', '#f6e6ca', '#8a5a38', '#432818', { line: '#e8c89c', words: '#ffeccc' });
  const PAD = hex('#fff2e2'); B.paws = flat('Huellitas', '#fbf1e4', '#8a5040', '#4e2a20', { line: '#eec4a8', words: '#ffeadb', draw(q, u, v, k) { if (!k) return; const x = u % 1 - 0.5, y = v % 1 - 0.5; if ((x / 0.15) ** 2 + ((y - 0.1) / 0.12) ** 2 < 1 || [[-0.19, -0.06], [-0.07, -0.17], [0.07, -0.17], [0.19, -0.06]].some(([a, b]) => ((x - a) / 0.058) ** 2 + ((y - b) / 0.075) ** 2 < 1)) add(q, PAD, 0.34); } });
  const LOVE = hex('#fff0f2'), ROSE = hex('#f3a3b2'); B.hearts = flat('Corazones', '#fff3f1', '#cf6f86', '#7c2a44', { line: '#ffc2ce', words: '#ffe4e8', draw(q, u, v, k) { const x = (u % 1 - 0.5) * 3.1, y = -(v % 1 - 0.5) * 3.1 + 0.25, h = (x * x + y * y - 0.62) ** 3 - x * x * y * y * y * 1.4; if (k ? h < 0 : h < 0.02 && h > -0.05 && Math.hypot(x, y) < 1.2) add(q, k ? LOVE : ROSE, k ? 0.3 : 0.5); } });
  const FALL = ['#e8a23c', '#d8642c', '#a83a24'].map(hex); B.autumn = T('Otoño', '#fbecd0', '#965a30', '#4a2616', { line: '#f0bc78', words: '#ffe6c2' }); { const wood = B.autumn.square; B.autumn.square = (q, u, v, k) => { wood(q, u, v, k); const n = 1.9, i = Math.floor(u * n), j = Math.floor(v * n), h = hash(i, j, 41); if (h < 0.45) return; const a = h * 50, x = u * n - i - 0.5 - (hash(i, j, 42) - 0.5) * 0.4, y = v * n - j - 0.5 - (hash(i, j, 43) - 0.5) * 0.4, X = x * Math.cos(a) + y * Math.sin(a), Y = -x * Math.sin(a) + y * Math.cos(a), w = 0.15 * (1 - (X / 0.27) ** 2); if (Math.abs(X) < 0.27 && Math.abs(Y) < w) add(q, FALL[Math.floor(h * 97) % 3], Math.abs(Y) < 0.018 ? 0.25 : 0.62); else if (X > 0 && X < 0.38 && Math.abs(Y) < 0.018) add(q, FALL[2], 0.6); }; }
  const RAGS = [['#fff1df', '#fde4e4', '#eaf1e0', '#e6eef8', '#fbf0cc'].map(hex), ['#b5687a', '#6f8f72', '#6a86ac', '#b5814c', '#8a6ea4'].map(hex)], SEAM = hex('#fffaf0'); B.quilt = flat('Colcha de retazos', '#fff1df', '#b5687a', '#6a3a4c', { dust: 0.08, line: '#f2c9cf', words: '#ffeae6', gloss: 0.02, draw(q, u, v, k) {
    const i = Math.floor(u), j = Math.floor(v), h = hash(i, j, 51), c = RAGS[k ? 1 : 0][Math.floor(h * 5) % 5], x = u - i, y = v - j, m = Math.min(x, y, 1 - x, 1 - y), kind = Math.floor(h * 31) % 3; for (let n = 0; n < 3; n++) q[n] = c[n] * (0.97 + 0.06 * Math.sin(u * 90) * Math.sin(v * 90)); if (m > 0.05 && m < 0.085 && (Math.floor((x + y) * 13) & 1)) add(q, k ? SEAM : RAGS[1][Math.floor(h * 5) % 5], 0.5); if (m < 0.12) return; if (kind === 0 ? Math.hypot(x * 4 % 1 - 0.5, y * 4 % 1 - 0.5) < 0.17 : kind === 1 ? (x * 5 % 1) < 0.22 : ((x + y) * 4 % 1) < 0.2) add(q, k ? SEAM : RAGS[1][Math.floor(h * 5) % 5], k ? 0.24 : 0.16); } });
  const SUN = hex('#ffd34a'), SEED = hex('#6b3a1c'); B.sunflower = flat('Girasoles', '#fff6d8', '#64844a', '#34492a', { line: '#e9dc8c', words: '#fff4c4', draw(q, u, v, k) { if (!k) return; const x = u % 1 - 0.5, y = v % 1 - 0.5, r = Math.hypot(x, y), p = 0.21 + 0.07 * Math.cos(Math.atan2(y, x) * 9); if (r < 0.11) add(q, SEED, 0.5); else if (r < p) add(q, SUN, 0.5); } });
  const STAR = hex('#fff6d8'); B.night = flat('Noche estrellada', '#a9aee0', '#3d4084', '#20224f', { line: '#8f96e6', words: '#dfe2ff', draw(q, u, v, k) { const n = 5, i = Math.floor(u * n), j = Math.floor(v * n), h = hash(i, j, 31), x = Math.abs(u * n - i - 0.5), y = Math.abs(v * n - j - 0.5), m = 1 - Math.exp(-((u + v * 0.8 - 7) ** 2) / 1.6) * 0.3; if (k) add(q, STAR, (1 - m) * 0.4); if (h > (k ? 0.8 : 0.88) && Math.hypot(x, y) < 0.1 + 0.4 * (h - 0.8)) add(q, STAR, k ? 0.85 : 0.7); } });
  // Written instead of painted. Small letters of five by three
  const TYPE = { T: '111010010010010', E: '111100110100111', A: '010101111101101', M: '101111111101101', O: '111101101101111' }, INK = hex('#5a3550'), CHALK = hex('#ffe9d8'); B.letters = flat('Letras', '#fbf0de', '#8a6382', '#3d2239', { dust: 0.04, line: '#e8b9c8', words: '#ffeadf', draw(q, u, v, k) {
    const n = 3, i = Math.floor(u * n), j = Math.floor(v * n), x = Math.floor((u * n - i) * 5) - 1, y = Math.floor((v * n - j) * 7) - 1; if (x < 0 || x > 2 || y < 0 || y > 4) return; if (TYPE['TEAMO'[((i + j * 2) % 5 + 5) % 5]][y * 3 + x] === '1') add(q, k ? CHALK : INK, k ? 0.32 : 0.2); } });
})();
