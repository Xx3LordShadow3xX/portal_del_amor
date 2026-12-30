/* ========================================
   KITCHEN / WHAT LIES ON THE BOARD, AND WHAT IS INSIDE
   Everything that is cut is a solid here: a tomato, an onion, a block of salmon. It lies on the board turned the
   way a cook turns it, so that the blade (KitchenArt.SLANT) goes straight across it, and what the knife leaves
   behind is a piece with its inside to be seen, which can fall over and lie flat.

   Measured on the table: u goes along the food, to the right and away from her; v along the blade, towards her;
   z up. The blade stands in the plane u = where it cuts.

     KitchenCut.make(name, look)  -> a solid { L how long, R how thick, H the height of its middle, body }
          .piece(a, b, tilt, k)   its picture from u = a to u = b, written in letters: { img, x, y, w, h }, the corner from
                                  where u = v = z = 0 lies. tilt: 0 as it was cut, 1 lying on its back with the cut
                                  up, -1 the other way round. k: real pixels for one of the table
          .shade(a, b)            [[x, y], ...] where its shadow falls
          .spot(u, v, z, tilt)    where a point of it is seen
     KitchenCut.at(u, v, z)       where a point is seen, from the middle of the board
     KitchenCut.top(B, name, x, y, rx, ry, look)     its inside, lying flat: slices
   BODY: r(u) how thick it is there (round things), or poly(u) its outline there [[v, z], ...]; tones the three
   colours of its skin, the dark one, its own and the light one; marks what is on the skin; top what is on a flat upper
   side; open there is something to see at its end before it is cut; cuts in how many quick ones it is cut.
   look: bare, a colour: without its peel; pale: the white onion instead of the red one.
   INSIDE: painted in a circle of radius 1 (slab: a square from -1 to 1).
   ======================================== */

const KitchenCut = (function () {
  const A = KitchenArt, D = A.define, mix = A.mix, TAU = Math.PI * 2, SL = A.SLANT, LOW = 0.77, UP = 0.66, LONG = Math.hypot(SL, 1 / LOW), VX = SL / LONG, VY = 1 / LONG, UX = 1 / LOW / LONG, UY = -SL / LONG * LOW, N = {};
  // From where one looks, and from where the light comes: upper left
  const EYE = [-SL / LONG * 0.64, UX * 0.64, LOW], SUN = (l => l.map(v => v / Math.hypot(...l)))([-0.42, -0.1, 0.9]);

  /* ---------- The insides ---------- */

  const ring = (B, r, col) => B.oval(0, 0, r, r, col), spots = (B, n, seed, r, k, cols) => B.dots(n, seed, (i, a, b, d) => { const f = a * TAU, q = Math.sqrt(b) * r; B.oval(Math.cos(f) * q, Math.sin(f) * q, k * (0.7 + d * 0.7), k * (0.6 + d * 0.5), cols[i % cols.length], d * 3); });
  const FISH = { salmon: ['#f0703c', '#ff9a68', '#fff0e4', '#ffc4a0'], tuna: ['#a01c34', '#cf3a50', '#f29aa4', '#e2606e'], avocado: ['#7fae3e', '#b9dc6a', '#eef6b4', '#d6ea94'], shrimp: ['#e88a6c', '#ffe0d2', '#ffffff', '#ffb8a0'] };
  const INSIDE = {
    tomato(B) {
      ring(B, 1, '#8f1420'); ring(B, 0.95, '#d62f28'); ring(B, 0.87, '#ff7a5c'); for (let i = 0; i < 5; i++) { const f = i / 5 * TAU - 0.5, x = Math.cos(f), y = Math.sin(f); B.oval(x * 0.51, y * 0.51, 0.27, 0.235, '#a81a18', f).oval(x * 0.53, y * 0.53, 0.225, 0.19, '#e0401f', f); for (const [r, d] of [[0.4, 0], [0.6, 0.24], [0.6, -0.24]]) B.oval(Math.cos(f + d) * r, Math.sin(f + d) * r, 0.085, 0.06, '#ffe9a8', f); }
      ring(B, 0.19, '#ffb097'); ring(B, 0.09, '#ffdccb');
    },
    onion(B, o) { (o && o.pale ? [[1, '#c9a05c'], [0.95, '#fdfcf0'], [0.78, '#cfd2a4'], [0.7, '#fffff6'], [0.54, '#d4d8ac'], [0.46, '#fffff8'], [0.31, '#d8dcb0'], [0.22, '#eef2c8']] : [[1, '#6e2450'], [0.93, '#fff4fb'], [0.78, '#a04c88'], [0.69, '#fff8fd'], [0.54, '#ac5c96'], [0.45, '#fffafe'], [0.31, '#b872a4'], [0.22, '#f4f6cc']]).forEach(([r, k]) => ring(B, r, k)); },
    potato(B) { ring(B, 1, '#8a5a2c'); ring(B, 0.92, '#eccf88'); ring(B, 0.84, '#fdf0c0'); spots(B, 9, 4, 0.7, 0.05, ['#f0dc9c']); },
    criolla(B) { ring(B, 1, '#a8701c'); ring(B, 0.92, '#f0b030'); ring(B, 0.84, '#ffdc5c'); spots(B, 8, 4, 0.7, 0.06, ['#ffeb98']); },
    camote(B) { ring(B, 1, '#6a2450'); ring(B, 0.91, '#e8762c'); ring(B, 0.84, '#ffa04e'); ring(B, 0.5, '#ffb468'); spots(B, 12, 6, 0.75, 0.05, ['#ffd09a', '#f08c3c']); },
    yuca(B) { ring(B, 1, '#dcb8a4'); ring(B, 0.92, '#fffbf2'); for (let i = 0; i < 10; i++) { const f = i / 10 * TAU; B.oval(Math.cos(f) * 0.48, Math.sin(f) * 0.48, 0.2, 0.018, '#e6dcc4', f); } ring(B, 0.1, '#c9b98e'); },
    cucumber(B) { ring(B, 1, '#1c4a24'); ring(B, 0.9, '#6fae52'); ring(B, 0.8, '#d6efa8'); ring(B, 0.6, '#eefbd4'); for (let i = 0; i < 6; i++) { const f = i / 6 * TAU + 0.3, x = Math.cos(f), y = Math.sin(f); B.oval(x * 0.38, y * 0.38, 0.2, 0.1, '#9ccc70', f).oval(x * 0.38, y * 0.38, 0.14, 0.06, '#fffce0', f); } },
    sausage(B) { ring(B, 1, '#8a2a1c'); ring(B, 0.88, '#e88464'); ring(B, 0.76, '#f59c7c'); spots(B, 14, 8, 0.66, 0.07, ['#ffc8ae', '#d86c50']); },
    chorizo(B) { ring(B, 1, '#4a120e'); ring(B, 0.88, '#a8321e'); spots(B, 20, 5, 0.74, 0.13, ['#ffd9b4', '#c8482c', '#7a1c12', '#ffe8cc']); },
    plantain(B) { ring(B, 1, '#d8b060'); ring(B, 0.92, '#fff0bc'); ring(B, 0.36, '#f3cc78'); for (let i = 0; i < 3; i++) { const f = i / 3 * TAU + 0.5; B.oval(Math.cos(f) * 0.18, Math.sin(f) * 0.18, 0.12, 0.05, '#5a3c1c', f); } },
    corn(B) { ring(B, 0.94, '#c8811c'); for (let i = 0; i < 12; i++) { const f = i / 12 * TAU, x = Math.cos(f), y = Math.sin(f); B.oval(x * 0.75, y * 0.75, 0.25, 0.19, '#f0a828', f).oval(x * 0.78, y * 0.78, 0.19, 0.14, '#ffe066', f); } ring(B, 0.54, '#c9a868'); ring(B, 0.49, '#fff0cc'); ring(B, 0.24, '#e0c894'); },
    scallion(B) { for (const [k, col] of [[1, '#3f8a3c'], [0.84, '#d4f0b0'], [0.62, '#fbfff0'], [0.36, '#8fc070']]) ring(B, k, col); },
    jalapeno(B) { ring(B, 1, '#1f5a28'); ring(B, 0.88, '#7cc04c'); ring(B, 0.7, '#e4f4b8'); for (let i = 0; i < 3; i++) { const f = i / 3 * TAU + 0.4; B.oval(Math.cos(f) * 0.36, Math.sin(f) * 0.36, 0.26, 0.2, '#a8cc70', f); } spots(B, 9, 3, 0.5, 0.07, ['#fff6cc']); },
    // The lines of fat go up in arcs from the middle, the silver skin is below
    salmon(B) { const c = B.c; c.fillStyle = '#ff6a34'; c.fillRect(-1, -1, 2, 2); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) c.beginPath(), c.lineWidth = 0.13, c.strokeStyle = '#ffe6d4', c.moveTo(s * (i * 0.38 + 0.02), 0.62), c.quadraticCurveTo(s * (i * 0.38 + 0.3), -0.1, s * (i * 0.38 + 0.12), -1.1), c.stroke(); c.fillStyle = '#c9501f'; c.fillRect(-1, 0.62, 2, 0.14); c.fillStyle = '#c4ced8'; c.fillRect(-1, 0.74, 2, 0.14); c.fillStyle = '#4c5866'; c.fillRect(-1, 0.88, 2, 0.12); },
    tuna(B) { const c = B.c; c.fillStyle = '#c21f3c'; c.fillRect(-1, -1, 2, 2); c.fillStyle = '#8e142c'; c.fillRect(-1, 0.7, 2, 0.3); for (let i = -2; i < 4; i++) { c.beginPath(); c.lineWidth = 0.07; c.strokeStyle = '#ee7c8c'; c.moveTo(i * 0.4 - 0.2, 0.8); c.quadraticCurveTo(i * 0.4 + 0.12, 0, i * 0.4 - 0.05, -1); c.stroke(); } },
    fillet(B, o) { const c = B.c, q = FISH[o.of || 'salmon']; c.fillStyle = q[1]; c.fillRect(-1, -1, 2, 2); c.fillStyle = q[0]; c.fillRect(-1, 0.6, 2, 0.4); if (o.of === 'avocado') { c.fillStyle = q[2]; c.fillRect(-1, -1, 2, 0.7); return; } for (let i = -3; i < 4; i++) { c.beginPath(); c.lineWidth = 0.1; c.strokeStyle = i & 1 ? q[2] : q[3]; c.moveTo(i * 0.32 - 0.1, 1); c.quadraticCurveTo(i * 0.32 + 0.22, 0, i * 0.32 + 0.02, -1); c.stroke(); } },
    slab(B) { const c = B.c; c.fillStyle = '#4a2214'; c.fillRect(-1, -1, 2, 2); B.dots(34, 7, (i, a, b, d) => B.oval(-1 + a * 2, -0.7 + b * 1.6, 0.05 + d * 0.06, 0.09 + d * 0.1, ['#6a3420', '#2c120c', '#7c4228'][i % 3])); c.fillStyle = '#8a5436'; c.fillRect(-1, -1, 2, 0.24); },
    roll(B, o) {
      const fill = o.fill || ['#ff9a7c', '#a8dc62'], rice = r => { ring(B, r, '#fffdf8'); spots(B, 26, 3, r * 0.92, 0.055, ['#ded2c2', '#ffffff', '#efe6da']); }; let k = 0.86;
      if (o.crisp !== undefined && o.crisp !== 0) { ring(B, 1, '#a8641c'); ring(B, 0.94, '#f0b850'); spots(B, 22, 8, 0.96, 0.07, ['#ffe2a0', '#c98430']); ring(B, 0.82, '#10201a'); rice(0.74); k = 0.74; }
      else if (o.out) { ring(B, 1, '#d8cabb'); rice(0.96); if (o.skin) for (let i = 0; i < 30; i++) { const f = i / 30 * TAU; B.oval(Math.cos(f) * 0.93, Math.sin(f) * 0.93, 0.07, 0.05, o.skin === 'masago' ? i & 1 ? '#ff8a2c' : '#ffb45c' : i % 3 ? '#d8b878' : '#33241e', f); } ring(B, 0.64, '#10201a'); rice(0.55); k = 0.56; }
      else { ring(B, 1, '#0c1814'); ring(B, 0.94, '#1f3a2e'); rice(0.86); }
      const n = fill.length, u = n > 1 ? 0.4 : 0; fill.forEach((f, i) => { const a = i / n * TAU - 0.3, x = Math.cos(a) * k * u, y = Math.sin(a) * k * u, r = k * (n > 2 ? 0.34 : n > 1 ? 0.38 : 0.5); B.oval(x, y, r, r, mix(f, '#401018', 0.4)).oval(x - 0.02, y - 0.03, r * 0.82, r * 0.82, f).oval(x - 0.07, y - 0.09, r * 0.36, r * 0.3, mix(f, '#ffffff', 0.5)); });
    }
  };
  N.top = (B, name, x, y, rx, ry, o) => { const c = B.c; c.save(); c.translate(x, y); c.scale(rx, ry); INSIDE[name](B, o || {}); c.restore(); return B; };
  N.at = (u, v, z) => [u * UX + v * VX, u * UY + v * VY - z * UP];
  // How far to the side the blade goes, at the middle of the board, for one step along the food
  N.STEP = UX - SL * UY;

  /* ---------- The solids ---------- */

  const { clamp } = WOL, round = (L, R, p) => u => R * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * u / L), p || 2))), box = (w, h) => { const l = [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]]; return () => l; };
  // An avocado, half of it, lying on its back: thin at the far end, fat at the near one, and round below
  const AV = { l: 214, w: 78, h: 68, pv: 26, pr: 33 }, pear = v => { const t = clamp(v / AV.l + 0.5, 0, 1); return AV.w * (t > 0.6 ? Math.sqrt(1 - Math.pow((t - 0.6) / 0.4, 2)) : Math.pow(1 - Math.pow((0.6 - t) / 0.6, 2), 0.78)); };
  const pearPoly = u => { const l = []; for (let i = 0; i <= 60; i++) { const v = (i / 60 - 0.5) * AV.l; if (pear(v) >= Math.abs(u)) l.push(v); } if (l.length < 2) { const m = AV.l * 0.1; return Array.from({ length: 24 }, () => [m, AV.h]); } const a = l[0], b = l[l.length - 1], q = []; for (let i = 0; i < 4; i++) q.push([b + (a - b) * i / 4, AV.h]); for (let i = 0; i < 20; i++) { const v = a + (b - a) * i / 19, w = pear(v); q.push([v, AV.h - Math.sqrt(Math.max(0, w * w - u * u)) * AV.h / AV.w]); } return q; };
  const pearPath = (c, k, dv) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const v = (i / 40 - 0.5) * AV.l; c.lineTo(pear(v) * k, dv + (v - dv) * k); } for (let i = 40; i >= 0; i--) { const v = (i / 40 - 0.5) * AV.l; c.lineTo(-pear(v) * k, dv + (v - dv) * k); } c.closePath(); };
  const block = (w, h, tones, side, lines, end) => ({ L: 340, R: Math.hypot(w, h) / 2, H: h / 2, open: 1, poly: box(w, h), tones: (u, nv, nz) => nz > 0.5 ? tones : side, top(c, o, L) { c.lineCap = 'round'; for (const [col, lw, from] of lines) for (let i = from; i < 13; i += 2) { const x = -L / 2 + 14 + i * 27; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x - 12, -w / 2 + 5); c.quadraticCurveTo(x + 20, 0, x - 8, w / 2 - 5); c.stroke(); } }, marks(S) { for (const [col, lw, from] of lines) for (let i = from; i < 13; i += 2) { const x = -S.L / 2 + 6 + i * 27; S.line([[x, w / 2, h - 3], [x + 8, w / 2, h * 0.3]], lw, mix(col, side[1], 0.35), [0, 1, 0]); } }, end });
  const BODY = {
    tomato: { L: 150, R: 86, r: round(150, 86, 2.3), tones: ['#8f1420', '#dd3029', '#ff9c80'], marks(S) { S.line([[-74, 0, 86], [-92, -6, 98]], 9, '#3d7030'); for (let i = 0; i < 6; i++) { const f = i / 6 * TAU + 0.3; S.leaf(f, -73, -52, 0.62, '#4f8f3a'); } } },
    onion: { L: 170, R: 82, r: u => u < -72 || u > 74 ? Math.max(3, round(170, 82, 2)(u) * 0.7) : round(170, 82, 2)(u), tones: ['#6e2450', '#b3558c', '#f7c5e2'], marks(S, o) { for (let i = 0; i < 16; i++) S.along(i / 16 * TAU, 3, o && o.pale ? 'rgba(150,96,30,.45)' : 'rgba(110,30,80,.5)'); for (let i = -2; i < 3; i++) S.line([[-80, i * 3, 82], [-100, i * 9, 78 + (i & 1) * 9]], 3.4, '#e6cfa8'); } },
    potato: { L: 290, R: 82, r: u => round(290, 82, 2.6)(u) * (1 + 0.05 * Math.sin(u * 0.028)), tones: ['#7a4c24', '#c99456', '#f4d6a0'], marks(S) { S.dots(22, 12, 5.4, '#7a4c24'); } },
    criolla: { L: 190, R: 72, r: round(190, 72, 2.2), tones: ['#a86a14', '#f0b73c', '#fff0a4'], marks(S) { S.dots(12, 9, 4.4, '#a86a14'); } },
    camote: { L: 360, R: 70, r: u => round(360, 70, 2)(u) * (1 + 0.05 * Math.sin(u * 0.03 + 1)), tones: ['#561a44', '#9c3c78', '#e094be'], marks(S) { S.dots(18, 3, 6, '#6a2454', 2.4); } },
    // Without its peel, as it goes into the pot
    yuca: { L: 390, R: 56, open: 1, r: u => 56 * (0.86 - 0.12 * u / 195) * (u > 188 ? 0.9 : 1.1), tones: ['#c9b48c', '#f8eed8', '#ffffff'], marks(S) { S.dots(12, 5, 7, '#e4d2ac', 3); } },
    cucumber: { L: 420, R: 50, r: round(420, 50, 7), tones: ['#1f5228', '#4a9440', '#b4e08a'], marks(S) { for (let i = 0; i < 9; i++) S.along(i / 9 * TAU + 0.2, 4, 'rgba(30,86,40,.6)'); S.dots(26, 4, 3.4, '#8fcf74'); } },
    jalapeno: { L: 300, R: 36, r: u => round(300, 36, 4)(u) * (0.94 - 0.2 * u / 150), tones: ['#123c1c', '#2f8238', '#a4e088'], marks(S) { S.line([[-148, 0, 36], [-184, -8, 46]], 11, '#6f9a3c'); } },
    sausage: { L: 380, R: 42, r: round(380, 42, 8), tones: ['#8a2a1c', '#d8603c', '#ffb48a'] },
    chorizo: { L: 390, R: 44, r: round(390, 44, 7), bend: u => 10 - u * u / 2600, tones: ['#5c1812', '#b23c26', '#f29464'], marks(S) { S.dots(46, 15, 4.6, '#f3b08a'); S.dots(30, 22, 4.6, '#6e1c14'); } },
    // Peeled as well: nobody eats the skin
    plantain: { L: 390, R: 44, r: round(390, 44, 4), bend: u => 18 - u * u / 1500, tones: ['#c4903a', '#f6dc94', '#fffbe0'], marks(S) { for (const f of [0.2, 1.1, 2, 2.9]) S.along(f, 3, 'rgba(196,148,66,.7)'); } },
    corn: { L: 320, R: 56, r: round(320, 56, 7), tones: ['#b8741a', '#e8a42c', '#ffd45c'], marks(S) { for (let i = 0; i < 24; i++) for (let j = 0; j < 22; j++) S.on(-150 + j * 14.2 + (i & 1) * 7, i / 24 * TAU, 6.2, (i + j) % 3 ? '#ffdf6e' : '#f4b438'); } },
    salmon: block(150, 60, ['#ff9a68', '#ff9a68', '#ffb48c'], ['#b8441c', '#f0703c', '#ff9058'], [['#ffe6d4', 6, 0]]),
    tuna: block(150, 64, ['#d23a52', '#d8465c', '#ee7888'], ['#7e1428', '#b8243e', '#d84c60'], [['#ee8c98', 3.4, 0]]),
    slab: Object.assign(block(200, 46, ['#6a3820', '#7a4426', '#a8683e'], ['#24100a', '#3e1c10', '#5a2c18'], []), { L: 380, top(c, o, L) { for (let i = 0; i < 60; i++) { const x = ((i * 0.618) % 1 - 0.5) * (L - 24), y = ((i * 0.377) % 1 - 0.5) * 180; c.strokeStyle = i & 1 ? '#c98a5c' : '#4a2414'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 13, y + (i % 3 - 1) * 6); c.stroke(); } }, marks: null }),
    avocado: { L: AV.w * 2, R: 104, H: AV.h / 2, poly: pearPoly, flat: AV.h, tones: (u, nv, nz) => nz > 0.8 ? ['#cfe07c', '#e4ec9c', '#e4ec9c'] : ['#16301a', '#2f5a2c', '#6a9a4c'], marks(S) { S.bumps(); },
      top(c) { for (const [k, col] of [[1, '#24481f'], [0.94, '#7fb048'], [0.85, '#c4dc6c'], [0.7, '#eef0a8']]) { c.fillStyle = col; pearPath(c, k, AV.pv * 0.6); c.fill(); } for (const [r, col, d] of [[AV.pr + 4, '#d9de84', 0], [AV.pr, '#8c9c44', 0], [AV.pr * 0.8, '#b4c062', 5]]) { c.fillStyle = col; c.beginPath(); c.ellipse(-d * 0.4, AV.pv + d, r, r, 0, 0, TAU); c.fill(); } } },
    // Three stalks held together: the green end to the left, the white one with its roots to the right
    scallion: { L: 380, R: 34, H: 22, cuts: 20, tubes: [[-21, 0, 15], [21, 0, 15], [0, 21, 15]], r: () => 15, tones: u => { const k = clamp((u + 40) / 120, 0, 1); return [mix('#1f6a2c', '#a8bc8c', k), mix('#4f9f44', '#f2f7e2', k), mix('#a4dc78', '#ffffff', k)]; }, marks(S) { for (const [v, z] of [[-21, 15], [21, 15], [0, 36]]) for (let i = -1; i < 2; i++) S.line([[189, v + i * 4, z], [206, v + i * 9, z + i * 5]], 2.6, '#e6dcc0'); } },
    cilantro: { L: 320, R: 62, H: 16, cuts: 18, r: () => 30, paint(c, B, S) { for (let i = 0; i < 13; i++) { const a = B.rnd(i, 41), b = B.rnd(i, 42), v = (a - 0.5) * 34, w = (b - 0.5) * 120; S.stalk([-158 + a * 20, v, 6], [40 + b * 70, w, 14], i & 1 ? '#4f8a3a' : '#79b255'); } const l = Array.from({ length: 150 }, (_, i) => { const a = B.rnd(i, 17), b = B.rnd(i, 18), d = B.rnd(i, 19), f = a * TAU, r = Math.sqrt(b); return [66 + Math.cos(f) * 92 * r, Math.sin(f) * 62 * r, 8 + (1 - r) * 30 * d, d, i]; }).sort((p, q) => p[1] - q[1] + (p[2] - q[2])); for (const [u, v, z, d, i] of l) S.leafy(u, v, z, 11 + d * 7, d > 0.62 ? '#9fd268' : d > 0.3 ? '#5da848' : '#357a34', i); } },
    roll: { L: 390, R: 52, open: 1, r: round(406, 52, 26), tones(u, nv, nz, o) {
      const g = o.done === undefined ? o.crisp : o.done; if (o.top && nz > -0.05) { const l = o.top === 'mix' ? ['salmon', 'avocado', 'tuna', 'salmon', 'avocado', 'tuna'] : [o.top], t = l[clamp(Math.floor((u / 390 + 0.5) * 6), 0, 5) % l.length], f = N.FISH[t], q = ((u / 390 + 0.5) * 6 % 1 + 1) % 1; return Math.abs(q - 0.3) < 0.07 || Math.abs(q - 0.7) < 0.07 ? [f[3], f[3], f[3]] : q < 0.05 ? [f[0], f[0], f[0]] : [f[0], f[1], f[2]]; }
      if (o.crisp !== undefined) { const k = N.gold(g); return [mix(k, '#8a4210', 0.5), k, '#fff6d8']; } return o.out ? ['#c9baa8', '#f6eee4', '#ffffff'] : ['#0c1814', '#1c332a', '#55786a'];
    }, marks(S, o) { if (o.top) return; if (o.crisp !== undefined) { const g = N.gold(o.done === undefined ? o.crisp : o.done); S.dots(90, 5, 8, mix(g, '#8a4210', 0.28), 1.4); S.dots(60, 11, 7, '#fff4cf', 1.4); } else if (o.out) { if (o.skin === 'masago') { S.dots(150, 5, 5, '#ff8a2c'); S.dots(110, 9, 4.4, '#ffb45c'); } else if (o.skin) { S.dots(130, 5, 5, '#e2c48c', 1.5); S.dots(60, 9, 5, '#33241e', 1.5); } else S.dots(70, 5, 5.4, '#ddd0c2', 1.7); } } }
  };
  N.FISH = { salmon: ['#d9582c', '#ff9462', '#ffc9a8', '#ffe4d2'], tuna: ['#8f1a30', '#cf3a50', '#f0808c', '#f4a8b0'], avocado: ['#5f9a34', '#a8dc62', '#e4f7b0', '#dff2b4'], shrimp: ['#e07a5c', '#ffd8c8', '#fff4ee', '#ff8f70'], eel: ['#4a2010', '#8a4a22', '#c98244', '#6a3014'], mango: ['#e08a1c', '#ffb934', '#ffe48c', '#ffd668'] };
  N.gold = k => mix('#f6e4b4', '#e8a63c', clamp(k || 0, 0, 1)); N.has = n => !!BODY[n];
  // The slice of half an avocado: skin, green, light, and the hollow of the seed
  const pearFace = (c, u) => { const l = pearPoly(u), m = [(l[0][0] + l[4][0]) / 2, AV.h]; for (const [k, col] of [[1, '#1f3a1c'], [0.92, '#6fa040'], [0.8, '#b9d468'], [0.6, '#eef0a8']]) { c.fillStyle = col; c.beginPath(); l.forEach(([v, z]) => c.lineTo(m[0] + (v - m[0]) * k, m[1] + (z - m[1]) * k)); c.closePath(); c.fill(); } const q = AV.pr * AV.pr - u * u; if (q > 40) { c.save(); c.beginPath(); l.forEach(p => c.lineTo(...p)); c.clip(); for (const [d, col] of [[3, '#d9de84'], [0, '#8c9c44']]) { c.fillStyle = col; c.beginPath(); c.arc(AV.pv, AV.h, Math.sqrt(q) + d, 0, TAU); c.fill(); } c.restore(); } };

  N.make = function (name, look) {
    const b = BODY[name] || BODY.potato, o = look || {}, L = b.L, H = b.H === undefined ? b.R : b.H, tubes = b.tubes || [[0, 0, 0]], M = 26, store = new Map(), bend = b.bend || (() => 0), T = (tilt, uc, lift) => { const f = tilt * Math.PI / 2, C = Math.cos(f), S = Math.sin(f); return { C, S, p: (u, v, z) => N.at(uc + (u - uc) * C + z * S, v, z * C - (u - uc) * S + lift), n: (u, v, z) => [u * C + z * S, v, z * C - u * S] }; };
    const ringAt = (u, t) => b.poly ? b.poly(u) : Array.from({ length: M }, (_, i) => { const f = i / M * TAU, r = b.r(u); return [t[0] + bend(u) + Math.cos(f) * r, (b.tubes ? t[1] + t[2] : b.R) + Math.sin(f) * r]; });
    const liftOf = (a, z, tilt) => { if (!tilt) return 0; const uc = (a + z) / 2, t = T(tilt, uc, 0); let m = 1e9; for (const u of [a, (a + z) / 2, z]) for (const [, q] of ringAt(u, tubes[0])) m = Math.min(m, q * t.C - (u - uc) * t.S); return -m; };
    function paint(c, a, z, tilt) {
      const uc = (a + z) / 2, t = T(tilt, uc, liftOf(a, z, tilt)), B = { c, rnd: A.rnd }, see = n => n[0] * EYE[0] + n[1] * EYE[1] + n[2] * EYE[2];
      B.oval = (x, y, rx, ry, col, turn) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn || 0, 0, TAU); c.fill(); return B; }; B.dots = (n, seed, fn) => { for (let i = 0; i < n; i++) fn(i, A.rnd(i, seed), A.rnd(i, seed + 1), A.rnd(i, seed + 2)); return B; };
      const S = { L, line(l, w, col, n) { l = l.filter(p => p[0] >= a - 40 && p[0] <= z + 40); if (l.length < 2 || l[0][0] < a - (a <= -L / 2 + 1 ? 40 : 0) || l[0][0] > z + (z >= L / 2 - 1 ? 40 : 0) || n && see(t.n(...n)) < 0.05) return; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); l.forEach(p => c.lineTo(...t.p(...p))); c.stroke(); },
        on(u, f, s, col, long) { if (u < a || u > z) return; const r = b.r(u), cv = Math.cos(f), sv = Math.sin(f), n = t.n(0, cv, sv), k = see(n); if (k < 0.12) return; const [x, y] = t.p(u, bend(u) + cv * r, b.R + sv * r); B.oval(x, y, s * (long || 1) * 0.6 + s * 0.4, s * (0.4 + 0.6 * k) * 0.8, col, Math.atan2(UY, UX)); },
        dots(n, seed, s, col, long) { for (let i = 0; i < n; i++) S.on((A.rnd(i, seed) - 0.5) * L * 0.94, A.rnd(i, seed + 1) * TAU, s * (0.7 + A.rnd(i, seed + 2) * 0.6), col, long); },
        along(f, w, col) { const n = t.n(0, Math.cos(f), Math.sin(f)); if (see(n) < 0.02) return; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); for (let i = 0; i <= 16; i++) { const u = a + (z - a) * i / 16, r = b.r(u); c.lineTo(...t.p(u, bend(u) + Math.cos(f) * r, b.R + Math.sin(f) * r)); } c.stroke(); },
        leaf(f, u0, u1, w, col) { if (a > u0 + 4) return; c.fillStyle = col; c.beginPath(); for (const [k, d] of [[0, -0.2], [0.5, -w / 2], [1, 0], [0.5, w / 2], [0, 0.2]]) { const u = Math.min(z, u0 + (u1 - u0) * k), r = b.r(u) + 2; c.lineTo(...t.p(u, Math.cos(f + d) * r, b.R + Math.sin(f + d) * r)); } c.closePath(); c.fill(); },
        bumps() { for (let i = 0; i < 60; i++) { const u = (A.rnd(i, 3) - 0.5) * L * 0.94, k = A.rnd(i, 4), l = pearPoly(u), q = l[4 + Math.floor(k * 19)]; if (u < a || u > z || !q) continue; const m = [AV.pv * 0.5, AV.h], n = [u / AV.w, (q[0] - m[0]) / 110, (q[1] - m[1]) / AV.h], g = Math.hypot(...n) || 1; if (see(t.n(...n.map(v => v / g))) < 0.2) continue; B.oval(...t.p(u, q[0], q[1]), 3.6, 2.8, i & 1 ? '#5f8f48' : '#1c3a1e'); } },
        stalk(p, q, col) { const at = u => p.map((v, i) => v + (q[i] - v) * (u - p[0]) / (q[0] - p[0])), u0 = Math.max(a, p[0]), u1 = Math.min(z, q[0]); if (u1 <= u0) return; c.strokeStyle = col; c.lineWidth = 5.4; c.lineCap = 'butt'; c.beginPath(); c.moveTo(...t.p(...at(u0))); c.lineTo(...t.p(...at(u1))); c.stroke(); },
        leafy(u, v, h, s, col, i) { if (u < a || u > z) return; const [x, y] = t.p(u, v, h); for (let k = 0; k < 3; k++) { const f = i * 2.1 + k * TAU / 3; B.oval(x + Math.cos(f) * s * 0.5, y + Math.sin(f) * s * 0.36, s * 0.56, s * 0.42, col, f); } B.oval(x - s * 0.2, y - s * 0.2, s * 0.3, s * 0.2, mix(col, '#ffffff', 0.25)); } };
      if (b.paint) { b.paint(c, B, S, o); return; }
      const steps = Math.max(2, Math.ceil((z - a) / 6)), us = Array.from({ length: steps + 1 }, (_, i) => a + (z - a) * i / steps); c.lineJoin = 'round';
      for (const tube of tubes) {
        const rings = us.map(u => ringAt(u, tube)), m = rings[0].length; for (let i = steps - 1; i >= 0; i--) for (let j = 0; j < m; j++) {
          const p = rings[i][j], q = rings[i][(j + 1) % m], r = rings[i + 1][(j + 1) % m], s = rings[i + 1][j], du = us[i + 1] - us[i], a1 = [du, r[0] - p[0], r[1] - p[1]], a2 = [du, s[0] - q[0], s[1] - q[1]]; let n = [a1[1] * a2[2] - a1[2] * a2[1], a1[2] * a2[0] - a1[0] * a2[2], a1[0] * a2[1] - a1[1] * a2[0]]; const g = Math.hypot(...n); if (g < 1e-6) continue; n = n.map(v => v / g);
          const w = t.n(...n); if (see(w) <= 0) continue; const tone = o.bare ? [mix(o.bare, '#7a4a1c', 0.4), o.bare, mix(o.bare, '#ffffff', 0.6)] : o.pale ? ['#a8742c', '#e6bc74', '#fff2cc'] : typeof b.tones === 'function' ? b.tones((us[i] + us[i + 1]) / 2, n[1], n[2], o) : b.tones, k = clamp((w[0] * SUN[0] + w[1] * SUN[1] + w[2] * SUN[2] + 0.25) / 1.22, 0, 1), col = k < 0.62 ? mix(tone[0], tone[1], k / 0.62) : mix(tone[1], tone[2], Math.pow((k - 0.62) / 0.38, 1.7));
          c.fillStyle = c.strokeStyle = col; c.lineWidth = 0.9; c.beginPath(); c.moveTo(...t.p(us[i], ...p)); c.lineTo(...t.p(us[i], ...q)); c.lineTo(...t.p(us[i + 1], ...r)); c.lineTo(...t.p(us[i + 1], ...s)); c.closePath(); c.fill(); c.stroke();
        }
        if (tube !== tubes[tubes.length - 1]) face(tube);
      }
      if (b.top && see(t.n(0, 0, 1)) > 0.03) { const h = b.flat || b.poly(0)[2][1], q = t.p(0, 0, h), [ux, uy] = t.p(1, 0, h), [vx, vy] = t.p(0, 1, h); c.save(); c.transform(ux - q[0], uy - q[1], vx - q[0], vy - q[1], q[0], q[1]); c.beginPath(); c.rect(a, -300, z - a, 600); c.clip(); b.top(c, o, L); c.restore(); }
      if (b.marks && !o.bare) b.marks(S, o); face(tubes[tubes.length - 1]);
      function face(tube) {
        if (see(t.n(-1, 0, 0)) < 0.03 || a <= -L / 2 + 0.5 && !b.open) return; const q = t.p(a, 0, 0), e = t.p(a, 1, 0), g = t.p(a, 0, 1); c.save(); c.transform(e[0] - q[0], e[1] - q[1], g[0] - q[0], g[1] - q[1], q[0], q[1]);
        if (name === 'avocado') pearFace(c, a); else if (b.poly) { const l = b.poly(a), w = l[1][0], h = l[2][1]; c.translate(0, h / 2); c.scale(w, -h / 2); INSIDE[name](B, o); } else { const r = b.r(a); if (r > 2) { c.translate(tube[0] + bend(a), b.tubes ? tube[1] + tube[2] : b.R); c.scale(r, -r); INSIDE[name](B, o); } } c.restore();
      }
    }
    return { name, L, R: b.R, H, cuts: b.cuts || 0, seed: name === 'avocado' ? [AV.pv, AV.h, AV.pr] : null, flat: b.poly ? b.poly(0)[2][1] : 0,
      spot(u, v, z, tilt, a, e) { const x = a === undefined ? -L / 2 : a, y = e === undefined ? L / 2 : e; return T(tilt || 0, (x + y) / 2, liftOf(x, y, tilt || 0)).p(u, v, z); },
      shade(a, z) { const side = (u, d) => { u = clamp(u, 1 - L / 2, L / 2 - 1); if (b.poly) { const l = b.poly(u).map(p => p[0]); return d < 0 ? Math.min(...l) : Math.max(...l); } return bend(u) + d * (b.tubes ? 38 : b.paint ? 26 : b.r(u)); }, l = []; for (const d of [-1, 1]) for (let i = 0; i <= 12; i++) { const u = a + (z - a) * (d < 0 ? i : 12 - i) / 12, p = N.at(u, side(u, d), 0); l.push([p[0] + 8, p[1] + 7]); } return l; },
      piece(a, z, tilt, k) {
        const key = [a.toFixed(1), z.toFixed(1), tilt, k.toFixed(3), A.cell].join(); let s = store.get(key); if (s) return s; const t = T(tilt, (a + z) / 2, liftOf(a, z, tilt)), R = b.R + (b.paint ? 24 : 0), e = b.marks && !b.poly ? 30 : 8, l = []; for (const u of [a, z]) for (const v of [-R - e, R + e]) for (const h of [0, b.poly ? (b.flat || b.poly(0)[2][1]) : H + R]) l.push(t.p(u + (u === a ? -e : e) * (Math.abs(u) > L / 2 - 1 ? 1 : 0.2), v, h)); if (b.poly && b.flat) for (const v of [-AV.l / 2, AV.l / 2]) for (const h of [0, AV.h]) for (const u of [a, z]) l.push(t.p(u, v, h));
        const x0 = Math.floor(Math.min(...l.map(p => p[0]))) - 6, y0 = Math.floor(Math.min(...l.map(p => p[1]))) - 6, w = Math.ceil(Math.max(...l.map(p => p[0]))) + 6 - x0, h = Math.ceil(Math.max(...l.map(p => p[1]))) + 6 - y0, img = document.createElement('canvas'); img.width = Math.ceil(w * k); img.height = Math.ceil(h * k); const c = img.getContext('2d', { willReadFrequently: true }); c.scale(k, k); c.translate(-x0, -y0); paint(c, a, z, tilt); c.setTransform(1, 0, 0, 1, 0, 0); A.type(c, 0, 0, img.width, img.height); s = { img, x: x0, y: y0, w, h }; store.set(key, s); if (store.size > 160) store.delete(store.keys().next().value); return s;
      } };
  };
  return N;
})();
