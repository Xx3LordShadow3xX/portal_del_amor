/* ========================================
   POTTERY / PICTURES
   What stands around in the workshop, and the tools. Painted with the brushes of the kitchen (KitchenArt),
   so in the same letters and the same light.

     p-kiln, p-fire { f: 0..5 }                the brick kiln and the fire in its mouth
     p-shelf                                   the shelf, with a few pots that he has made
     p-tray, p-lip                             the basin around the wheel: behind it, and its near edge
     p-water, p-sponge { wet }, p-tools, p-lumps, p-board      what lies on the table
     p-bed, p-rim                              an unfinished bowl, large enough for a cat: what is behind her, and what is in front
     p-bead, p-heart                           the way it goes, and where it begins
     p-door                                    in the weather: a wheel under its cloth

   Nobody's hands are to be seen: the clay itself shows where it is touched (turning.js), and tools float at the mouse.
   ======================================== */

(function (root) {
  const WOL = root.WOL, A = KitchenArt, D = A.define, TAU = Math.PI * 2, { sin, cos, PI, max, min } = Math, mix = A.mix, rnd = A.rnd;
  const RED = ['#5c2418', '#b0583a', '#eda06c'], SAND = ['#7a5a3c', '#cfa878', '#f8dcae'], CREAM = ['#a08468', '#ead2b0', '#fff4de'], ROSE = ['#7a2c48', '#d06a86', '#ffb8c6'], SEA = ['#1f4c50', '#4c9490', '#b4e4d2'], NIGHT = ['#1c2448', '#46589a', '#a8bcee'];

  /* A turned thing: P is its outline from the foot to the rim as [how wide, how high]; o: { bare: height from which the
     glaze begins, glaze: its colours, rings, in: how dark it is inside, tilt } */
  function turned(B, x, y, P, T, o) {
    const c = B.c; o = o || {}; const tilt = o.tilt || 0.2, n = P.length, top = P[n - 1], at = s => { const f = s * (n - 1), i = min(n - 2, f | 0), k = f - i, p = P[max(0, i - 1)], q = P[i], r = P[i + 1], t = P[min(n - 1, i + 2)], h = j => 0.5 * (2 * q[j] + (r[j] - p[j]) * k + (2 * p[j] - 5 * q[j] + 4 * r[j] - t[j]) * k * k + (3 * q[j] - p[j] - 3 * r[j] + t[j]) * k * k * k); return [max(0.5, h(0)), h(1)]; }, wide = max(...P.map(p => p[0])), light = Q => B.linear(x - wide, 0, x + wide, 0, Q[0], Q[1], Q[2], Q[1], mix(Q[1], Q[0], 0.5), Q[0], mix(Q[0], '#ff9a6a', 0.35));
    B.oval(x + wide * 0.5, y + 1, wide * 1.2, wide * 0.26, 'rgba(30,8,14,.42)');
    const body = (s0, s1) => { c.beginPath(); for (let i = 0; i <= 30; i++) { const [r, h] = at(s0 + (s1 - s0) * i / 30); c.lineTo(x - r, y - h); } for (let i = 30; i >= 0; i--) { const [r, h] = at(s0 + (s1 - s0) * i / 30); c.lineTo(x + r, y - h); } const [r0, h0] = at(s0); c.ellipse(x, y - h0, r0, r0 * tilt, 0, 0, PI); c.closePath(); c.fill(); };
    c.fillStyle = light(T); body(0, 1); if (o.glaze) { c.fillStyle = light(o.glaze); c.save(); c.beginPath(); c.moveTo(x - wide * 2, y - top[1] * 2); c.lineTo(x + wide * 2, y - top[1] * 2); for (let i = 12; i >= -12; i--) c.lineTo(x + wide * i / 10, y - (o.bare || 0) - 3 * sin(i * 1.7) - 2 * sin(i * 3.1 + 1)); c.closePath(); c.clip(); body(0, 1); c.restore(); }
    for (let i = 1; i < (o.rings || 0); i++) { const [r, h] = at(i / o.rings); c.strokeStyle = 'rgba(40,10,10,.26)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, y - h, r, r * tilt, 0, 0.1, PI - 0.1); c.stroke(); }
    const G = o.glaze || T, [r, h] = top; if (r > 2) { B.oval(x, y - h, r, r * tilt + 0.6, G[2]); B.oval(x, y - h + 0.6, r * 0.86, r * tilt * 0.76, mix(G[0], '#1a0a10', o.in === undefined ? 0.45 : o.in)); }
    if (o.shine !== 0) { const [q, e] = at(0.68); c.save(); c.globalAlpha = 0.6; B.oval(x - q * 0.5, y - e, q * 0.09 + 0.8, top[1] * 0.09 + 1, '#fff8ea', 0.12); c.restore(); }
  }
  WOL.turned = turned;

  /* ---------- The kiln ---------- */

  D('p-kiln', 300, 330, (c, o, B) => {
    const brick = (x, y, w, h, s) => { const k = rnd(s, 3), t = k < 0.33 ? ['#5e2420', '#9c4a38', '#cc7452'] : k < 0.7 ? ['#6c2c22', '#b05a40', '#e08a60'] : ['#4e2020', '#86402f', '#b8664a']; B.box(x, y, w, h, 2.5, t); };
    // The chimney
    for (let r = 0; r < 6; r++) for (let i = 0; i < 2; i++) brick(172 + i * 25 - (r & 1 ? 6 : 0) + (r & 1 && i ? 3 : 0), 2 + r * 13, r & 1 ? 28 : 23, 11.5, r * 7 + i + 90); B.box(164, 0, 62, 9, 3, ['#4e2020', '#a05440', '#dc8c66']);
    // Its round back, of bricks in arcs, and clay smeared between them
    c.save(); c.beginPath(); c.moveTo(18, 330); c.lineTo(18, 190); c.bezierCurveTo(20, 96, 84, 62, 150, 62); c.bezierCurveTo(216, 62, 280, 96, 282, 190); c.lineTo(282, 330); c.closePath(); c.fillStyle = '#4a2220'; c.fill(); c.clip();
    for (let r = 0; r < 24; r++) { const y = 62 + r * 13.6; for (let i = -1; i < 12; i++) brick(i * 28 + (r & 1 ? 14 : 0) - 4, y, 26, 12, r * 17 + i); }
    const g = B.linear(0, 0, 300, 0, 'rgba(255,214,160,.16)', 'rgba(255,214,160,.1)', 'rgba(30,6,20,0)', 'rgba(30,6,20,.34)', 'rgba(30,6,20,.7)'); c.fillStyle = g; c.fillRect(0, 0, 300, 330); c.fillStyle = B.linear(0, 60, 0, 200, 'rgba(255,170,120,.24)', 'rgba(255,170,120,0)'); c.fillRect(0, 60, 300, 140); B.oval(232, 82, 66, 22, 'rgba(255,150,110,.22)', 0.5); c.restore();
    // The mouth: an arch of standing bricks, and black behind it
    for (let i = 0; i < 13; i++) { const a = PI + i / 12 * PI; c.save(); c.translate(140 + cos(a) * 68, 226 + sin(a) * 66); c.rotate(a + PI / 2); brick(-9, -12, 17, 25, i + 40); c.restore(); } for (const s of [-1, 1]) for (let r = 0; r < 8; r++) brick(140 + s * 68 - 13, 234 + r * 13.4, 26, 12, r + s * 9 + 60);
    B.path([[84, 330], [84, 226], [86, 172, 140, 170], [194, 172, 196, 226], [196, 330]], '#1a080c'); B.path([[92, 330], [92, 228], [94, 180, 140, 178], [186, 180, 188, 228], [188, 330]], B.linear(0, 180, 0, 320, '#3a100e', '#8a2a14', '#e0661e'));
    // Two hearts scratched into the clay above it
    const heart = (x, y, s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.7, y - s * 0.2, x - s * 0.8, y - s * 1.2, x, y - s * 0.35); c.bezierCurveTo(x + s * 0.8, y - s * 1.2, x + s * 1.7, y - s * 0.2, x, y + s); c.fill(); }; heart(134, 122, 15, '#3a1418'); heart(134, 121, 12, '#ffcf9a'); heart(160, 128, 10, '#3a1418'); heart(160, 127, 7.5, '#ff9c86');
  });
  D('p-fire', 110, 120, (c, o, B) => {
    const f = (o.f || 0) / 6 * TAU, flame = (x, w, h, col, k) => { const s = sin(f + k) * 5, t = 118 - h * (0.9 + 0.12 * sin(f * 2 + k * 2)); B.path([[x - w, 118], [x - w * 1.1, 118 - h * 0.45, x + s, t], [x + w * 1.2, 118 - h * 0.4, x + w, 118]], col); };
    B.oval(55, 108, 52, 30, 'rgba(255,120,40,.55)'); for (const [x, w, h, k] of [[24, 15, 54, 0], [55, 20, 88, 2], [86, 15, 60, 4]]) flame(x, w, h, '#e8501c', k); for (const [x, w, h, k] of [[30, 10, 38, 1], [56, 14, 64, 3], [82, 10, 42, 5]]) flame(x, w, h, '#ff9a2c', k); for (const [x, w, h, k] of [[34, 6, 22, 2], [57, 8, 42, 4], [80, 6, 26, 0]]) flame(x, w, h, '#ffe28a', k);
    for (const [x, y, t] of [[30, 112, 0.1], [78, 113, -0.12]]) { c.save(); c.translate(x, y); c.rotate(t); B.box(-28, -7, 56, 13, 6, ['#2a1010', '#5a2a1c', '#c8602c']); c.restore(); }
  });

  /* ---------- The shelf ---------- */

  D('p-shelf', 280, 340, (c, o, B) => {
    const W = ['#3e1e18', '#8a5234', '#c98a58']; for (const x of [10, 256]) B.box(x, 6, 15, 334, 3, W); B.box(24, 30, 234, 310, 0, 'rgba(26,8,18,.5)');
    const plank = y => { B.box(2, y, 276, 13, 3, W); B.box(6, y + 13, 268, 5, 0, 'rgba(20,6,12,.6)'); }; for (const y of [118, 222, 328]) plank(y);
    turned(B, 60, 118, [[16, 0], [30, 18], [32, 40], [15, 62], [12, 74], [18, 84]], RED, { bare: 24, glaze: SEA }); turned(B, 122, 118, [[14, 0], [26, 10], [33, 26], [34, 34]], SAND, { glaze: CREAM, bare: 8 }); turned(B, 122, 92, [[12, 0], [22, 8], [29, 22], [30, 28]], SAND, { glaze: ROSE, bare: 7 }); turned(B, 200, 118, [[19, 0], [24, 20], [22, 40], [23, 52]], RED, { rings: 5 });
    B.line([[222, 82], [246, 84, 240, 100], [234, 110, 222, 104]], 6, '#a8583a');
    turned(B, 66, 222, [[20, 0], [25, 22], [25, 46]], CREAM, { glaze: ROSE, bare: 30 }); B.line([[90, 184], [112, 186, 108, 202], [104, 212, 91, 208]], 6, '#c9607c'); turned(B, 146, 222, [[18, 0], [36, 20], [38, 42], [20, 60], [16, 66]], SAND, { glaze: NIGHT, bare: 14 }); for (const [x, y] of [[126, 184], [142, 176], [158, 186], [136, 196], [152, 200]]) B.oval(x, y, 1.8, 1.8, '#fff2c8'); turned(B, 218, 222, [[12, 0], [20, 14], [13, 34], [7, 48], [10, 56]], RED, { bare: 20, glaze: CREAM });
    B.line([[216, 168], [214, 146, 222, 132]], 2.4, '#4c7a3c'); B.oval(223, 129, 7, 6, '#e8506c').oval(221, 127, 3.4, 3, '#ffa8b8'); B.oval(209, 150, 6, 2.6, '#5c9448', 0.5);
    turned(B, 64, 328, [[24, 0], [34, 26], [30, 60], [32, 74]], RED, { rings: 6 }); turned(B, 134, 328, [[10, 0], [27, 6], [38, 18], [40, 24]], CREAM, { glaze: SEA, bare: 6 }); turned(B, 134, 310, [[10, 0], [26, 6], [36, 17], [38, 22]], CREAM, { bare: 5, glaze: ROSE }); turned(B, 134, 293, [[10, 0], [25, 6], [34, 16], [36, 20]], CREAM, { bare: 5, glaze: NIGHT }); turned(B, 214, 328, [[22, 0], [28, 20], [16, 50], [20, 66]], SAND, { bare: 26, glaze: ROSE });
    B.box(8, 0, 264, 12, 3, W);
  });

  /* ---------- On the table ---------- */

  // The basin: 1 is 100 here, and the wheel stands in the middle. Seen from as high as the clay itself (TILT in turning.js)
  const TR = 268, TK = 0.453; D('p-tray', 620, 330, (c, o, B) => {
    const x = 310, y = 144; B.shade(x + 22, y + 46, 300, 140, 0.7); B.oval(x, y + 32, TR + 10, (TR + 10) * TK, '#3a1a16'); B.oval(x, y + 24, TR + 10, (TR + 10) * TK, B.linear(x - TR, 0, x + TR, 0, '#f0b080', '#c07a50', '#8a4c34', '#5a2a22', '#8a4838')); B.oval(x, y, TR + 10, (TR + 10) * TK, B.linear(x - TR, 0, x + TR, 0, '#ffd8a8', '#e09c6c', '#b87450', '#8a4c38', '#d07c5c')); B.oval(x, y + 3, TR - 4, (TR - 4) * TK, '#4a201c'); B.oval(x, y + 12, TR - 9, (TR - 9) * TK - 6, B.linear(x - TR, 0, x + TR, 0, '#7a3a2a', '#8c4632', '#5a2a22', '#41201e'));
    // Slip and small bits that have flown off
    c.save(); c.beginPath(); c.ellipse(x, y + 12, TR - 12, (TR - 12) * TK - 7, 0, 0, TAU); c.clip(); for (let i = 0; i < 60; i++) { const a = rnd(i, 1) * TAU, d = 0.86 + rnd(i, 2) * 0.12, px = x + cos(a) * TR * d, py = y + 12 + sin(a) * TR * TK * d * 0.94; B.oval(px, py, 4 + rnd(i, 3) * 12, 1.6 + rnd(i, 4) * 3, rnd(i, 5) > 0.45 ? '#8c4a36' : '#a86048'); } B.oval(x - 150, y + 82, 60, 9, 'rgba(255,206,160,.4)', 0.4); c.restore();
  });
  D('p-lip', 620, 330, (c, o, B) => { const x = 310, y = 144, k = TK; c.beginPath(); c.ellipse(x, y, TR + 10, (TR + 10) * k, 0, 0.02, PI - 0.02); c.ellipse(x, y + 1, TR - 4, (TR - 4) * k, 0, PI - 0.02, 0.02, true); c.closePath(); c.fillStyle = B.linear(x - TR, 0, x + TR, 0, '#ffdcae', '#f0b080', '#c88058', '#96543c', '#d88462'); c.fill(); for (const [a, s] of [[0.5, 5], [1.2, 7], [1.32, 4], [2.2, 6], [2.7, 4]]) B.oval(x + cos(a) * (TR + 3), y + sin(a) * (TR + 3) * k, s, s * 0.5, '#a85840'); });
  D('p-water', 190, 130, (c, o, B) => { B.shade(106, 100, 86, 26, 0.6); turned(B, 95, 108, [[42, 0], [68, 26], [80, 54], [82, 62]], CREAM, { glaze: SEA, bare: 16, tilt: 0.34, shine: 1 }); B.oval(95, 48, 70, 21, '#2f6a70').oval(92, 50, 64, 17, '#7fb8b4').oval(74, 45, 28, 6, '#d6f4ea').oval(118, 56, 20, 3.4, '#a8d8d0'); });
  D('p-sponge', 100, 74, (c, o, B) => { const T = o.wet ? ['#a0622a', '#dc9c48', '#ffd88a'] : ['#b0762c', '#f0b850', '#ffe8a4']; const q = o.press ? 6 : 0; if (!o.wet) B.shade(54, 60, 44, 11, 0.5); B.path([[10, 34 + q], [8, 14 + q, 28, 11 + q], [48, 5 + q, 72, 11 + q], [94, 16 + q, 91, 38], [92, 60, 66, 61], [40, 66, 22, 59], [6, 54, 10, 34 + q]], B.linear(10, 8, 88, 62, T[2], T[1], T[0])); B.dots(34, 5, (i, a, b, d) => B.oval(17 + a * 66, 17 + q + b * (38 - q), 1.4 + d * 3.4, 1 + d * 2.4, a > 0.62 ? '#7c481c' : '#b0742c')); if (o.wet) B.oval(34, 20 + q, 11, 4, '#fff2cc', -0.2); });
  D('p-tools', 250, 190, (c, o, B) => {
    c.save(); c.translate(0, 6); B.shade(130, 150, 116, 34, 0.45); B.path([[14, 38], [120, 22, 226, 32], [236, 90, 240, 158], [130, 176, 24, 164], [20, 100, 14, 38]], B.linear(14, 20, 236, 170, '#e8b0a0', '#c47c7c', '#8c4a5c')); for (let i = 0; i < 9; i++) B.line([[24 + i * 24, 33], [28 + i * 24, 164]], 1.6, 'rgba(255,226,206,.3)');
    B.line([[42, 52], [62, 146]], 7, '#6a3a20').line([[41, 52], [60, 140]], 4, '#d89a5c').line([[62, 146], [65, 158]], 3, '#d8d4dc');                                         // the needle
    c.strokeStyle = '#e8e4ea'; c.lineWidth = 3.4; c.beginPath(); c.ellipse(92, 50, 11, 14, 0, 0, TAU); c.stroke(); B.line([[92, 65], [98, 150]], 8, '#5e3018').line([[91, 66], [96, 144]], 4.6, '#c88450');             // the loop
    B.path([[126, 48], [160, 40, 164, 76], [166, 112, 134, 112], [124, 80, 126, 48]], '#7a4424').path([[129, 51], [156, 45, 159, 76], [160, 106, 137, 107], [128, 80, 129, 51]], B.linear(126, 40, 164, 110, '#f8cf94', '#d89c5c', '#a86a38')).oval(146, 80, 5, 5, '#5a2a18');      // the wooden rib
    B.line([[136, 132], [172, 122, 190, 134], [208, 146, 222, 128]], 2.2, '#f0ecf0'); B.box(128, 126, 12, 16, 4, RED).box(216, 118, 12, 16, 4, RED);                                       // the wire
    B.line([[186, 48], [196, 102]], 7, '#6a3a20').line([[185, 48], [194, 98]], 4, '#e0a86c'); B.path([[184, 50], [176, 30, 184, 22], [194, 30, 190, 50]], '#f4e2c4'); c.restore(); });   // a brush
  // What comes next: balls of clay on a board, as he has weighed them
  D('p-lumps', 230, 170, (c, o, B) => { B.shade(126, 124, 122, 26, 0.75); B.path([[14, 112], [44, 78], [206, 78], [222, 112]], B.linear(14, 78, 222, 112, '#f0bc84', '#c88a58', '#9a6040')); B.box(14, 112, 208, 15, 3, ['#4a261c', '#8a5236', '#c88c5c']); for (const p of [[[40, 104], [210, 100]], [[56, 92], [200, 88]]]) B.line(p, 1.6, 'rgba(90,40,24,.4)'); for (const [x, y, r, T] of [[76, 74, 35, RED], [162, 76, 33, ['#5c2418', '#a4502f', '#dc8a58']], [120, 92, 30, ['#6c2c1c', '#bc6442', '#f4ac78']]]) { B.shade(x + 8, y + r * 0.8, r * 1.1, r * 0.32, 0.6); B.ball(x, y, r, r * 0.84, T); B.oval(x - r * 0.3, y - r * 0.34, r * 0.24, r * 0.14, 'rgba(255,236,214,.6)', -0.4); B.line([[x + r * 0.1, y - r * 0.5], [x + r * 0.5, y - r * 0.2, x + r * 0.6, y + r * 0.2]], 1.8, 'rgba(70,20,14,.4)'); } });

  // An unfinished bowl. Whoever sleeps in it lies between these two
  D('p-bed', 260, 170, (c, o, B) => { B.shade(146, 146, 120, 24, 0.7); B.oval(130, 62, 122, 34, RED[2]).oval(130, 65, 112, 28, '#4a1c16').oval(130, 72, 100, 22, '#6e3020'); });
  D('p-rim', 260, 170, (c, o, B) => { c.beginPath(); c.moveTo(8, 62); c.bezierCurveTo(14, 118, 62, 150, 88, 152); c.ellipse(130, 152, 42, 10, 0, PI, 0, true); c.bezierCurveTo(198, 150, 246, 118, 252, 62); c.ellipse(130, 62, 122, 34, 0, 0, PI); c.closePath(); c.fillStyle = B.linear(8, 0, 252, 0, '#8a4028', '#d8855a', '#f0a878', '#b86040', '#7a3424', '#c8684a'); c.fill(); c.strokeStyle = '#ffc89a'; c.lineWidth = 5; c.beginPath(); c.ellipse(130, 63, 119, 33, 0, 0.06, PI - 0.06); c.stroke(); for (let i = 1; i < 6; i++) { c.strokeStyle = 'rgba(60,16,12,.3)'; c.lineWidth = 2; c.beginPath(); c.ellipse(130, 66 + i * 15, 122 - i * i * 2.9, 33 - i * 3.6, 0, 0.14, PI - 0.14); c.stroke(); } });

  /* ---------- Small things ---------- */

  D('p-bead', 24, 24, (c, o, B) => { B.oval(12, 12, 10.5, 10.5, '#5a2430').oval(12, 12, 7.5, 7.5, o.on ? '#ffc648' : '#fff0dc'); if (o.on) B.oval(10, 9, 3, 2.6, '#fff4c8'); });
  D('p-heart', 60, 56, (c, o, B) => { const h = (s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(30, 28 + s); c.bezierCurveTo(30 - s * 1.75, 28 - s * 0.2, 30 - s * 0.85, 28 - s * 1.3, 30, 28 - s * 0.45); c.bezierCurveTo(30 + s * 0.85, 28 - s * 1.3, 30 + s * 1.75, 28 - s * 0.2, 30, 28 + s); c.fill(); }; h(25, '#5a2430'); h(19.5, '#fff0dc'); h(12.5, '#f0607e'); });

  /* ---------- The way in, in the weather ---------- */

  D('p-door', 300, 200, (c, o, B) => {
    B.shade(150, 182, 146, 18, 0.7); // a low table with the wheel on it
    for (const x of [96, 206]) B.box(x, 118, 14, 66, 3, ['#3a1c18', '#7a4830', '#b87c50']); B.box(76, 104, 164, 17, 4, ['#4a261c', '#94583a', '#dc9c68']); B.box(100, 150, 116, 9, 3, ['#3a1c18', '#6c3e2a', '#a06a44']);
    B.oval(158, 100, 76, 17, '#7c6c78').oval(158, 95, 76, 16, '#efe4e2').oval(158, 95, 60, 11, '#b8a8b0');
    // the cloth over the pot that stands on it, with its folds
    B.path([[106, 98], [112, 84, 116, 60], [116, 34, 132, 26], [136, 12, 158, 12], [180, 12, 184, 26], [202, 34, 202, 60], [204, 84, 212, 98], [200, 112, 190, 102], [178, 114, 166, 104], [152, 114, 142, 103], [126, 112, 106, 98]], B.linear(100, 20, 214, 110, '#fff2e0', '#f4ccc4', '#bc7c88')); for (const p of [[[134, 30], [124, 62, 126, 98]], [[150, 18], [146, 62, 150, 102]], [[178, 26], [188, 62, 188, 98]]]) B.line(p, 3, 'rgba(140,70,90,.5)'); for (const [x, y] of [[132, 66], [166, 54], [186, 84], [142, 90], [160, 84]]) B.oval(x, y, 4, 3.4, '#e0607e').oval(x - 0.6, y - 0.8, 1.6, 1.4, '#ffd0d8');
    turned(B, 42, 182, [[16, 0], [30, 18], [32, 42], [15, 64], [12, 74], [18, 82]], RED, { bare: 26, glaze: SEA }); turned(B, 262, 182, [[14, 0], [27, 12], [33, 30], [34, 38]], SAND, { glaze: ROSE, bare: 10 }); turned(B, 158, 150, [[11, 0], [20, 8], [25, 20], [26, 24]], RED, { glaze: CREAM, bare: 7 });
  });
})(window);
