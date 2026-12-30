/* ========================================
   THE RAIN SONG / PICTURES (js/game/lluvia/bowls.js)
   Five bowls, the wet planks under them, his guitar. Everything is drawn with the brush of the site and comes
   back as letters (S.paint, SubBuffer).

     const A = LluviaArt(S)
     A.bowl(k, w, set) { fb, w, x, y, rx, ry }: a bowl w cells wide, of a set of js/data/lluvia.js. x, y: the middle of its water inside the
                       picture, rx, ry: half the width and height of the water; foot: where it stands
     A.deck(o)         the planks as one picture; o = { vx, hor, back, front }, units
     A.guitar(len, turn, id)    { fb, w, h, hole, bridge, map, fret(n), string(i, x), turn }
     A.cushion(id, u)  her cushion, 64 u wide and 24 u high
   Units: x in cells, y in cells times S.aspect, as everywhere.
   ======================================== */

window.LluviaArt = (function () {
  const { Noise, clamp, lerp, smooth, SubBuffer, FrameBuffer } = WOL, TAU = Math.PI * 2, LOOK = { ramp: 'standard', fill: 0.97, ink: 1.06, grain: 0.03 };

  // Shapes on a field 100 wide. rim: half the width of the mouth; deep: how high the bowl is; wall(t): half its width from rim (0) to foot (1)
  const SHAPE = [
    { rim: 46, lip: 3.4, deep: 52, wall: t => t < 0.42 ? lerp(46, 49, Math.sin(t / 0.42 * 1.57)) : lerp(49, 23, Math.pow((t - 0.42) / 0.58, 1.9)), foot: 24 },
    { rim: 48, lip: 1.8, deep: 47, wall: t => 48 * Math.sqrt(Math.max(0, 1 - Math.pow(t * 0.93, 2.5))) + 1, foot: 19 },
    { rim: 47, lip: 2.6, deep: 43, wall: t => 47 * Math.sqrt(Math.max(0, 1 - Math.pow(t * 0.9, 2.1))), foot: 20 },
    { rim: 47, lip: 1.8, deep: 45, wall: t => lerp(47, 19, Math.pow(t, 1.55)), foot: 20 },
    { rim: 36, lip: 2, deep: 47, wall: t => t < 0.5 ? 36 - 1.4 * t : lerp(35.3, 17, Math.pow((t - 0.5) / 0.5, 2.1)), foot: 17 }
  ];
  const FLAT = 0.25;                           // how round the mouth looks from down here

  function outline(c, G, cx, top, from) {
    const n = 26; c.beginPath();
    for (let i = 0; i <= n; i++) { const t = from + (1 - from) * i / n; c.lineTo(cx - G.wall(t), top + G.deep * t); }
    c.quadraticCurveTo(cx, top + G.deep + G.foot * FLAT * 1.5, cx + G.wall(1), top + G.deep);
    for (let i = n; i >= 0; i--) { const t = from + (1 - from) * i / n; c.lineTo(cx + G.wall(t), top + G.deep * t); }
    if (from === 0) c.ellipse(cx, top, G.rim, G.rim * FLAT, 0, 0, Math.PI); c.closePath();
  }
  const oval = (c, x, y, rx, ry, col, a, b) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, a || 0, b === undefined ? TAU : b); c.fill(); };
  const band = (c, stops, x0, x1) => { const g = c.createLinearGradient(x0, 0, x1, 0); stops.forEach(([t, v]) => g.addColorStop(t, v)); return g; };
  // A line that follows the round of the bowl at height t
  const round = (c, G, cx, top, t, col, w, a, b) => { const r = G.wall(t); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(cx, top + G.deep * t, r, r * FLAT, 0, a === undefined ? 0.06 : a, b === undefined ? Math.PI - 0.06 : b); c.stroke(); };
  // A place on the front of the bowl: angle -1 .. 1, height t
  const at = (G, cx, top, s, t) => { const r = G.wall(t); return [cx + Math.sin(s * 1.5) * r, top + G.deep * t + Math.cos(s * 1.5) * r * FLAT, Math.cos(s * 1.5)]; };
  function heart(c, x, y, r, col, thin) { c.save(); c.translate(x, y); c.scale(r * (thin || 1), r); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0.9); c.bezierCurveTo(-1.5, -0.15, -0.75, -1.15, 0, -0.4); c.bezierCurveTo(0.75, -1.15, 1.5, -0.15, 0, 0.9); c.fill(); c.restore(); }

  const MATTER = [
    // Clay from the wheel, with a painted band. No shine, a little sand
    function (c, G, cx, top) {
      c.save(); outline(c, G, cx, top, 0); c.clip();
      c.fillStyle = band(c, [[0, '#7a3326'], [0.1, '#a5492f'], [0.34, '#e08a58'], [0.55, '#c4653f'], [0.84, '#7c3228'], [0.95, '#a8483f'], [1, '#e87a70']], cx - 49, cx + 49); c.fillRect(0, 0, 200, 200);
      const g = c.createLinearGradient(0, top, 0, top + G.deep + 6); g.addColorStop(0.3, 'rgba(60,14,24,0)'); g.addColorStop(1, 'rgba(48,10,26,.72)'); c.fillStyle = g; c.fillRect(0, 0, 200, 200);
      for (let i = 0; i < 9; i++) round(c, G, cx, top, 0.12 + i * 0.1, 'rgba(70,20,20,.16)', 0.8);
      // Slip: two lines, hearts and drops in between
      round(c, G, cx, top, 0.2, '#f6dcc0', 2); round(c, G, cx, top, 0.6, '#f6dcc0', 2); round(c, G, cx, top, 0.665, '#5c2020', 1.1);
      for (let i = -3; i <= 3; i++) { const [x, y, k] = at(G, cx, top, i / 3.4, 0.4); heart(c, x, y, 6.6, i % 2 ? '#7c2024' : '#fbe6cc', Math.max(0.3, k)); }
      for (let i = -3; i < 3; i++) for (const t of [0.31, 0.49]) { const [x, y, k] = at(G, cx, top, (i + 0.5) / 3.4, t); oval(c, x, y, 1.5 * k + 0.3, 1.5, '#f6dcc0'); }
      c.restore();
    },
    // Glass: one sees the evening through it, and it gathers the light at its bottom
    function (c, G, cx, top) {
      c.save(); outline(c, G, cx, top, 0); c.clip();
      c.fillStyle = band(c, [[0, 'rgba(190,240,250,.8)'], [0.07, 'rgba(120,190,220,.42)'], [0.3, 'rgba(150,210,235,.24)'], [0.7, 'rgba(140,190,225,.24)'], [0.93, 'rgba(150,200,230,.5)'], [1, 'rgba(255,210,225,.9)']], cx - 48, cx + 48); c.fillRect(0, 0, 200, 200);
      // The water in it, a tone deeper, and the big heart upside down in the drop of light
      c.save(); outline(c, G, cx, top, 0.2); c.clip(); c.fillStyle = 'rgba(70,120,180,.36)'; c.fillRect(0, 0, 200, 200);
      const g = c.createRadialGradient(cx - 3, top + G.deep * 0.76, 1, cx - 3, top + G.deep * 0.76, 25); g.addColorStop(0, 'rgba(255,235,240,.95)'); g.addColorStop(0.3, 'rgba(255,140,175,.75)'); g.addColorStop(1, 'rgba(255,90,140,0)'); c.fillStyle = g; c.fillRect(0, 0, 200, 200); c.restore();
      round(c, G, cx, top, 0.965, 'rgba(225,250,255,.85)', 1.8); c.restore();
      c.strokeStyle = 'rgba(215,248,255,.82)'; c.lineWidth = 1.5; outline(c, G, cx, top, 0); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.ellipse(cx, top + 5, 39, 32, 0, Math.PI * 0.94, Math.PI * 0.68, true); c.stroke(); c.lineWidth = 1.6; c.beginPath(); c.ellipse(cx, top + 5, 40, 33, 0, 0.12, 0.62); c.stroke();
    },
    // Copper, beaten by hand: long reflections, and a small dent for every blow
    function (c, G, cx, top) {
      c.save(); outline(c, G, cx, top, 0); c.clip();
      c.fillStyle = band(c, [[0, '#6e2a1c'], [0.09, '#d9774a'], [0.2, '#ffc792'], [0.27, '#ffe9c8'], [0.35, '#e8915a'], [0.5, '#a04a2a'], [0.63, '#6a2618'], [0.76, '#b5583a'], [0.88, '#f09a78'], [0.95, '#ffc4b4'], [1, '#b04a40']], cx - 47, cx + 47); c.fillRect(0, 0, 200, 200);
      const g = c.createLinearGradient(0, top, 0, top + G.deep + 6); g.addColorStop(0, 'rgba(255,190,130,.18)'); g.addColorStop(0.45, 'rgba(90,20,20,0)'); g.addColorStop(1, 'rgba(50,8,20,.7)'); c.fillStyle = g; c.fillRect(0, 0, 200, 200);
      for (let r = 0; r < 4; r++) for (let i = -5; i <= 5; i++) { const [x, y, k] = at(G, cx, top, (i + (r & 1) / 2) / 5.6, 0.2 + r * 0.2); if (k < 0.15) continue; oval(c, x, y, 3.9 * k, 3.4, 'rgba(84,18,16,.5)'); oval(c, x + 0.8 * k, y + 1, 2.7 * k, 2.1, 'rgba(255,206,150,.62)'); }
      round(c, G, cx, top, 0.07, 'rgba(255,226,184,.6)', 1.2);
      c.restore();
    },
    // Porcelain, white and blue: a branch with three flowers
    function (c, G, cx, top) {
      c.save(); outline(c, G, cx, top, 0); c.clip();
      c.fillStyle = band(c, [[0, '#b893b4'], [0.12, '#e6d4e4'], [0.34, '#fffaf6'], [0.6, '#f0e2ea'], [0.86, '#b18fb6'], [0.96, '#f2b6c6'], [1, '#ffd6dc']], cx - 47, cx + 47); c.fillRect(0, 0, 200, 200);
      const g = c.createLinearGradient(0, top, 0, top + G.deep + 5); g.addColorStop(0.4, 'rgba(90,40,110,0)'); g.addColorStop(1, 'rgba(76,30,96,.6)'); c.fillStyle = g; c.fillRect(0, 0, 200, 200);
      const B = '#2f58b4', L = '#6f96dc'; round(c, G, cx, top, 0.12, B, 1.7); round(c, G, cx, top, 0.19, L, 0.9); round(c, G, cx, top, 0.9, B, 1.6);
      c.strokeStyle = B; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 31, top + 26); c.bezierCurveTo(cx - 12, top + 40, cx + 6, top + 18, cx + 29, top + 26); c.stroke(); c.lineWidth = 1.1; c.beginPath(); c.moveTo(cx - 8, top + 30); c.quadraticCurveTo(cx - 6, top + 39, cx + 4, top + 38); c.stroke();
      for (const [x, y, s] of [[-20, 25, 1.3], [3, 27, 1.5], [23, 23, 1.15]]) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57; oval(c, cx + x + Math.cos(a) * 3.7 * s, top + y + Math.sin(a) * 3.7 * s, 2.7 * s, 2.7 * s, i % 2 ? L : B); } oval(c, cx + x, top + y, 1.7 * s, 1.7 * s, '#fff4d8'); }
      for (const [x, y] of [[-27, 31], [-10, 32], [12, 30], [28, 29]]) oval(c, cx + x, top + y, 2.6, 1.3, L);
      c.restore(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2; c.beginPath(); c.ellipse(cx - 3, top + 4, 38, 27, 0, Math.PI * 0.93, Math.PI * 0.76, true); c.stroke();
    },
    // Her teacup: pink, a golden rim, one heart, and its saucer
    function (c, G, cx, top) {
      oval(c, cx, top + G.deep + 3, 47, 9.4, '#7a3a58'); oval(c, cx, top + G.deep + 1, 47, 9, '#f3b8c4'); oval(c, cx - 2, top + G.deep + 0.6, 40, 7, '#ffdfe0'); oval(c, cx, top + G.deep + 1.4, 26, 5, '#c0708c'); c.strokeStyle = '#ffd88c'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(cx, top + G.deep + 1, 46.4, 8.6, 0, 0, TAU); c.stroke();
      for (const [w, col] of [[7.6, '#8c3f60'], [5.4, '#f0a0b6'], [2, '#ffe0e4']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(cx + 36, top + 16, 12.5, 11.5, 0.2, -1.7, 1.9); c.stroke(); }
      c.save(); outline(c, G, cx, top, 0); c.clip();
      c.fillStyle = band(c, [[0, '#b35c7c'], [0.1, '#e893ab'], [0.33, '#ffe2e2'], [0.58, '#f6adbe'], [0.86, '#b05c80'], [0.96, '#f58aa8'], [1, '#ffc0cc']], cx - 36, cx + 36); c.fillRect(0, 0, 200, 200);
      const g = c.createLinearGradient(0, top, 0, top + G.deep + 4); g.addColorStop(0.45, 'rgba(110,20,70,0)'); g.addColorStop(1, 'rgba(96,14,66,.55)'); c.fillStyle = g; c.fillRect(0, 0, 200, 200);
      heart(c, cx - 2, top + 25, 9.2, '#d92c5e'); heart(c, cx - 3.6, top + 22.6, 3, '#ff8fae'); for (const s of [-0.62, 0.6]) { const [x, y] = at(G, cx, top, s, 0.42); heart(c, x, y, 3.2, '#e8688c', 0.7); }
      round(c, G, cx, top, 0.1, '#ffd88c', 1.5); c.restore(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(cx - 24, top + 13); c.lineTo(cx - 23, top + 28); c.stroke();
    }
  ];
  /* ---------- Sets: five of one clay ---------- */

  // The saucer and the ear of the cup, under everything else. edge: dark, middle, light, line
  function ear(c, G, cx, top, [dark, mid, light, line]) {
    oval(c, cx, top + G.deep + 3, 47, 9.4, dark); oval(c, cx, top + G.deep + 1, 47, 9, mid); oval(c, cx - 2, top + G.deep + 0.6, 40, 7, light); oval(c, cx, top + G.deep + 1.4, 26, 5, dark); c.strokeStyle = line; c.lineWidth = 1.3; c.beginPath(); c.ellipse(cx, top + G.deep + 1, 46.4, 8.6, 0, 0, TAU); c.stroke();
    for (const [w, col] of [[7.6, dark], [5.4, mid], [2, light]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(cx + 36, top + 16, 12.5, 11.5, 0.2, -1.7, 1.9); c.stroke(); }
  }
  // The body of any bowl: its colours from left to right, darker below; then what is painted on it
  function clay(c, G, cx, top, stops, foot, paint) {
    c.save(); outline(c, G, cx, top, 0); c.clip(); const r = G.rim + 3; c.fillStyle = band(c, stops, cx - r, cx + r); c.fillRect(0, 0, 200, 200); const g = c.createLinearGradient(0, top, 0, top + G.deep + 6); g.addColorStop(0.38, foot.replace('A', 0)); g.addColorStop(1, foot.replace('A', 0.68)); c.fillStyle = g; c.fillRect(0, 0, 200, 200); paint(); c.restore();
  }
  const gleam = (c, G, cx, top, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.ellipse(cx, top + 5, G.rim * 0.82, G.deep * 0.66, 0, Math.PI * 0.95, Math.PI * 0.72, true); c.stroke(); };
  function star(c, x, y, r, col, thin) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i & 1 ? r * 0.42 : r; c.lineTo(x + Math.cos(a) * q * (thin || 1), y + Math.sin(a) * q); } c.closePath(); c.fill(); }
  function flower(c, x, y, r, col, dark, eye, thin) { const t = thin || 1; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57; oval(c, x + Math.cos(a) * r * 0.62 * t, y + Math.sin(a) * r * 0.62, r * 0.5 * t, r * 0.5, i & 1 ? dark : col); } oval(c, x, y, r * 0.3 * t, r * 0.3, eye); }

  const SETS = {
    // Black clay, polished with a stone until it shines: only light on it, and one row of marks cut by hand
    negro(c, G, cx, top, k) {
      if (k === 4) ear(c, G, cx, top, ['#1c1218', '#4e3d47', '#85727e', '#c78e92']);
      clay(c, G, cx, top, [[0, '#2a1c24'], [0.09, '#5c4853'], [0.22, '#a8959f'], [0.3, '#cdbcc2'], [0.4, '#7a6671'], [0.58, '#3c2d36'], [0.8, '#241820'], [0.93, '#6a4450'], [1, '#f0a0a4']], 'rgba(14,4,14,A)', () => {
        for (let i = 0; i < 8; i++) round(c, G, cx, top, 0.12 + i * 0.11, i & 1 ? 'rgba(255,226,226,.10)' : 'rgba(10,2,10,.26)', 0.9);
        round(c, G, cx, top, 0.2, '#e8b49a', 1.2); round(c, G, cx, top, 0.44, '#e8b49a', 1.2); const n = k === 4 ? 6 : 8; for (let i = 0; i <= n; i++) { const [x0, y0, q] = at(G, cx, top, (i / n * 2 - 1) * 0.94, 0.25), [x1, y1] = at(G, cx, top, ((i + 0.5) / n * 2 - 1) * 0.94, 0.4); if (q < 0.12) continue; c.strokeStyle = '#d69a84'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); const [x2, y2] = at(G, cx, top, ((i + 1) / n * 2 - 1) * 0.94, 0.25); if (i < n) c.lineTo(x2, y2); c.stroke(); }
      }); gleam(c, G, cx, top, 'rgba(255,240,240,.75)', 2.4);
    },
    // White glaze and a brush: flowers all around, every bowl with a garden of its own
    carmen(c, G, cx, top, k) {
      if (k === 4) ear(c, G, cx, top, ['#8f7894', '#e6d6dc', '#fff8f2', '#3f69b8']); const C = [['#d8405c', '#f07a86'], ['#3f69c4', '#7ea2e6'], ['#f0a030', '#ffc860'], ['#a04aa8', '#d088d4'], ['#e0567e', '#ff9ab4']], [a, b] = C[k], [d, e] = C[(k + 1) % 5];
      clay(c, G, cx, top, [[0, '#b4989f'], [0.12, '#e8d8d6'], [0.34, '#fffcf2'], [0.6, '#f4e8dc'], [0.86, '#b89aa8'], [0.96, '#f6bcc0'], [1, '#ffdcd8']], 'rgba(92,44,86,A)', () => {
        round(c, G, cx, top, 0.1, '#3f69b8', 2); round(c, G, cx, top, 0.86, '#3f69b8', 1.6); c.strokeStyle = '#4c8a56'; c.lineWidth = 1.7; c.beginPath(); for (let i = -10; i <= 10; i++) { const [x, y] = at(G, cx, top, i / 10.5, 0.45 + 0.07 * Math.sin(i * 0.95)); i === -10 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
        for (let i = -4; i <= 4; i++) { const [x, y, q] = at(G, cx, top, i / 4.6, 0.5 + (i & 1 ? 0.12 : -0.13)); if (q > 0.2) { c.save(); c.translate(x, y); c.rotate(i & 1 ? 0.7 : -0.6); oval(c, 0, 0, 4.2 * q, 1.9, i & 1 ? '#6aa866' : '#3f7a50'); c.restore(); } }
        for (const [s, t, r] of [[-0.62, 0.42, 6.4], [0, 0.46, 8.4], [0.6, 0.42, 6.6]]) { const [x, y, q] = at(G, cx, top, s, t); flower(c, x, y, r, s ? d : a, s ? e : b, '#ffe27a', Math.max(0.45, q)); } for (const s of [-0.32, 0.31]) { const [x, y, q] = at(G, cx, top, s, 0.24); oval(c, x, y, 2 * q, 2, a); }
      }); gleam(c, G, cx, top, 'rgba(255,255,255,.95)', 2);
    },
    // Night glaze with gold: a moon in the middle, stars around it
    noche(c, G, cx, top, k) {
      if (k === 4) ear(c, G, cx, top, ['#141548', '#3a48a0', '#7f92e8', '#ffd88c']);
      clay(c, G, cx, top, [[0, '#1c2064'], [0.1, '#4a5cc0'], [0.26, '#93a8f6'], [0.42, '#4456b8'], [0.66, '#262c80'], [0.86, '#1a1a58'], [0.95, '#8a5aa8'], [1, '#ffaac0']], 'rgba(10,4,44,A)', () => {
        round(c, G, cx, top, 0.09, '#ffd88c', 1.8); round(c, G, cx, top, 0.9, '#e0a85c', 1.5); const [x, y] = at(G, cx, top, [-0.1, 0.12, 0, -0.14, 0][k], 0.43), r = k === 4 ? 7.4 : 9; oval(c, x, y, r, r, '#ffe6a4'); oval(c, x + r * 0.46, y - r * 0.22, r * 0.86, r * 0.86, '#3a48a4');
        [[-0.72, 0.3, 3.4], [-0.5, 0.58, 2.6], [-0.34, 0.24, 2.3], [0.3, 0.27, 3], [0.46, 0.56, 3.6], [0.7, 0.32, 3], [0.14, 0.7, 2.2], [-0.2, 0.72, 2.4]].forEach(([s, t, q], i) => { const [X, Y, z] = at(G, cx, top, s + 0.05 * Math.sin(k * 3 + i), t); star(c, X, Y, q * 1.25, i % 3 ? '#ffe9b4' : '#ffffff', Math.max(0.4, z)); });
      }); gleam(c, G, cx, top, 'rgba(220,230,255,.9)', 2);
    }
  };

  // The lip: outside, inside, and the wall one sees behind the water
  const LIP = [['#e99a6c', '#5a2020', '#8a3c2c'], ['#e2fbff', 'rgba(80,130,180,.35)', 'rgba(190,235,250,.45)'], ['#ffd9a8', '#52190f', '#c26a40'], ['#ffffff', '#8d6b98', '#e4d3e4'], ['#ffdf9c', '#8a3c5e', '#f0b0c0']];

  const LIPS = { negro: ['#d8b4b4', '#1a0e16', '#5a4650'], carmen: ['#ffffff', '#7d6284', '#ece0e2'], noche: ['#ffdf9c', '#12124a', '#4a5ab8'] };

  function bowl(S, k, w, set) {
    const G = SHAPE[k], a = S.aspect, s = w / 100, wide = k === 4 ? 104 : 104, top = G.rim * FLAT + 5, high = top + G.deep + G.foot * FLAT + (k === 4 ? 10 : 3), cols = Math.ceil(wide * s) + 1, rows = Math.ceil(high * s / a) + 1, cx = 51;
    const fb = S.paint(cols, rows, c => {
      c.scale(s, s); c.lineJoin = 'round'; if (SETS[set]) SETS[set](c, G, cx, top, k); else MATTER[k](c, G, cx, top);
      const [lip, dark, wall] = LIPS[set] || LIP[k], ry = G.rim * FLAT;
      oval(c, cx, top, G.rim + 0.6, ry + 0.8, lip); oval(c, cx, top + 0.7, G.rim - G.lip, ry - G.lip * 0.45, dark); oval(c, cx, top + 0.2, G.rim - G.lip, ry - G.lip * 0.45, wall, Math.PI, TAU);
      // The heart behind lights the far edge from the back
      c.strokeStyle = 'rgba(255,176,190,.95)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(cx, top, G.rim, ry, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
    }, LOOK);
    return { fb, w: cols, h: rows, cx: cx * s, x: cx * s, y: (top + 2.4) * s, rx: (G.rim - G.lip - 1.6) * s, ry: (G.rim * FLAT - G.lip * 0.45 - 1) * s, foot: (top + G.deep + G.foot * FLAT * 0.7 + (k === 4 ? 4 : 0)) * s, half: (k === 4 ? 47 : G.foot + 4) * s, rim: G.rim * s, top: top * s };
  }

  /* The planks run away from us, towards the light: the joints between them all point at the big heart, so every
     bowl has its own way down without any line being drawn for it. Dot by dot, because the grain has to run along */
  const NEAR = [0.6, 0.35, 0.27], FARW = [0.3, 0.13, 0.17];
  function deck(S, o) {
    const a = S.aspect, r0 = Math.floor(o.back / a), rows = S.rows - r0, q = new SubBuffer(S.cols, rows, S.atlas), out = new FrameBuffer(S.cols, rows, S.atlas), deep = o.front - o.hor, wet = new Float32Array(S.cols * rows), bw = o.board, N = Noise.noise2;
    for (let sy = 0; sy < q.h; sy++) {
      const y = (sy + 0.5) / 3 * a + r0 * a, face = y > o.front, z = deep / (Math.min(y, o.front) - o.hor);
      if (y < o.back) continue;
      for (let sx = 0; sx < q.w; sx++) {
        const x = (sx + 0.5) / 2, X = (x - o.vx) * z, n = Math.floor(X / bw + 0.5), f = X / bw + 0.5 - n, h = Noise.hash2(n + 60, 7), i = sy * q.w + sx, edge = Math.min(f, 1 - f) * bw / z;
        let R, G, B;
        const tone = 0.82 + 0.34 * h, t = clamp((y - o.back) / (o.front - o.back), 0, 1);
        if (!face) {
          // Long grain, a few knots, and the wear of many feet
          const long = N(X * 0.85 + n * 9, z * 1.6 + n * 5) * 0.55 + N(X * 2.2 + n * 3, z * 3.1) * 0.35, vein = Math.pow(Math.abs(Math.sin(X * 0.62 + N(X * 0.12 + n, z * 1.9) * 5.2 + h * 9)), 7);
          const kx = (f - 0.3 - 0.4 * Noise.hash2(n, 3)) * bw, kz = (z - 1.12 - 1.1 * Noise.hash2(n, 5)) * 34, kd = Math.sqrt(kx * kx * 1.4 + kz * kz * 0.6), knot = kd < 3.6 ? 0.45 + 0.4 * Math.abs(Math.sin(kd * 2.3)) : 1;
          const l = tone * (0.9 + 0.3 * long) * (1 - 0.34 * vein) * knot * (edge < 0.7 ? 0.28 : edge < 1.5 && f < 0.5 ? 1.24 : 1), cross = Noise.hash2(n, 11) * 1.1 + 1.15, joint = Math.abs(z - cross) * 40 / z / z < 0.6 ? 0.36 : 1;
          R = lerp(FARW[0], NEAR[0], t) * l * joint; G = lerp(FARW[1], NEAR[1], t) * l * joint; B = lerp(FARW[2], NEAR[2], t) * l * joint;
          // Two nails near the front of each plank
          if (Math.abs(y - o.front + 5) < 0.8 && Math.min(Math.abs(f - 0.25), Math.abs(f - 0.75)) * bw < 0.9) { R = 0.2; G = 0.11; B = 0.14; }
          if (y - o.back < 1) { R = 0.98; G = 0.5; B = 0.5; }
        } else {
          // The cut ends: rings, darker, a wet edge on top
          const d = y - o.front, ring = 0.8 + 0.25 * Math.sin(Math.hypot((f - 0.5) * bw * 0.9, d + 9 + h * 6) * 1.9 + N(X * 0.3, d) * 2);
          const l = tone * ring * (edge < 0.8 ? 0.2 : 1) * (d < 1 ? 1.75 : 0.62 - d * 0.02); R = 0.46 * l; G = 0.24 * l; B = 0.23 * l;
        }
        q.r[i] = R; q.g[i] = G; q.b[i] = B; q.a[i] = 1;
        if (!face && sy % 3 === 1 && !(sx & 1)) wet[Math.floor(sy / 3) * S.cols + (sx >> 1)] = clamp(0.2 + 0.95 * smooth(-0.12, 0.34, N(X * 0.045 + 3, z * 1.9 + 8) + 0.35 * N(X * 0.16, z * 4)), 0, 1) * (edge < 0.7 ? 0.2 : 1);
      }
    }
    q.x0 = q.y0 = 0; q.x1 = q.w - 1; q.y1 = q.h - 1; q.resolve(out, 0, 0, { ramp: 'bark', fill: 0.92, ink: 1.16, grain: 0.05, density: 0.9 });
    return { fb: out, r0, wet };
  }

  /* His guitar, seen from the front, lying across his lap: the neck goes up to the right. Drawn on its own axis:
     s along the strings from the bridge (0) to the nut (1) */
  const LEN = 118, WIDE = 48;
  // top: four colours of the wood from the light to the dark, side, grain, line, inlay (two), neck, board, head; slim: how wide the body; pegs: along the head
  const WOODS = {
    cedro: { top: ['#ffd694', '#f2ac5c', '#cf7a38', '#96481f'], side: '#4a1a14', edge: '#5e2416', grain: 'rgba(150,76,30,.32)', line: '#7c3318', trim: '#fbe3b6', rose: '#7a2a1c', inlay: ['#ff8fa4', '#ffd9a0'], neck: '#6a2a1a', board: '#3a1618', head: '#7c341e', slim: 1, pegs: 3 },
    noche: { top: ['#8f9cf0', '#4a58c0', '#2a2f86', '#1a1850'], side: '#0f0c30', edge: '#1a1546', grain: 'rgba(160,176,255,.14)', line: '#ffd88c', trim: '#c9d2ff', rose: '#14123c', inlay: ['#ffe6a4', '#ffffff'], neck: '#3a1c2c', board: '#1c0e20', head: '#23246c', slim: 1, pegs: 3, stars: true },
    tiple: { top: ['#ffe6b4', '#f8c878', '#e09a4a', '#a8602c'], side: '#2c1010', edge: '#3c1614', grain: 'rgba(160,96,40,.3)', line: '#2c1010', trim: '#fff0cc', rose: '#4a1614', inlay: ['#4aa884', '#ffd24e'], neck: '#4a1a14', board: '#241012', head: '#3c1614', slim: 0.82, pegs: 6, leaf: true }
  };
  function guitar(S, len, turn, id) {
    const Q = WOODS[id] || WOODS.cedro, s = len / LEN, a = S.aspect, ct = Math.cos(turn), st = Math.sin(turn), W = (LEN * ct + WIDE * Math.abs(st) + 8) * s, H = (LEN * Math.abs(st) + WIDE * ct + 8) * s, cols = Math.ceil(W), rows = Math.ceil(H / a), ox = (WIDE / 2 * Math.abs(st) + 3) * s, oy = H - (WIDE / 2 * ct + 3) * s;
    const map = (x, y) => [ox + (x * ct + y * st) * s, oy + (-x * st + y * ct) * s];
    const fb = S.paint(cols, rows, c => {
      c.translate(ox, oy); c.scale(s, s); c.rotate(-turn); c.lineJoin = c.lineCap = 'round';
      const n = Q.slim, shape = (d) => { c.beginPath(); c.moveTo(1 - d, 0); c.bezierCurveTo(-1 - d, -27 * n - d, 17, -25 * n - d, 25, -18 * n - d); c.bezierCurveTo(31, -13.500 * n - d, 34, -14 * n - d, 40, -17 * n - d); c.bezierCurveTo(50, -21 * n - d, 56 + d, -13 * n, 56 + d, 0); c.bezierCurveTo(56 + d, 13 * n, 50, 21 * n + d, 40, 17 * n + d); c.bezierCurveTo(34, 14 * n + d, 31, 13.500 * n + d, 25, 18 * n + d); c.bezierCurveTo(17, 25 * n + d, -1 - d, 27 * n + d, 1 - d, 0); c.closePath(); };
      // The side one sees below, then the top
      c.save(); c.translate(0.5, 2.6); shape(1); c.fillStyle = Q.side; c.fill(); c.restore(); shape(1); c.fillStyle = Q.edge; c.fill();
      shape(0); const g = c.createLinearGradient(4, -24, 34, 24); [0, 0.35, 0.72, 1].forEach((v, i) => g.addColorStop(v, Q.top[i])); c.fillStyle = g; c.fill();
      c.save(); shape(0); c.clip(); c.strokeStyle = Q.grain; c.lineWidth = 0.7; for (let i = -10; i <= 10; i++) { c.beginPath(); c.moveTo(-4, i * 2.4); c.lineTo(60, i * 2.4 + Math.sin(i) * 0.6); c.stroke(); } c.restore();
      shape(-1.7); c.strokeStyle = Q.line; c.lineWidth = 0.9; c.stroke(); shape(-0.7); c.strokeStyle = Q.trim; c.lineWidth = 0.7; c.stroke();
      if (Q.stars) for (const [x, y, r] of [[8, -14, 2.2], [20, -18, 1.5], [5, 6, 1.6], [19, 15.5, 2.4], [28, -12.5, 1.4], [49, -11, 1.7], [48, 12, 1.4], [9, 17, 1.4]]) star(c, x, y, r, '#ffe9b4');
      if (Q.leaf) for (const e of [-1, 1]) { for (let i = 0; i < 4; i++) { c.save(); c.translate(7 + i * 5, e * (14.5 + Math.sin(i * 1.2) * 1.8)); c.rotate(e * (0.5 - i * 0.2)); oval(c, 0, 0, 2.6, 1.1, i & 1 ? '#3f8a68' : '#2c6a50'); c.restore(); } heart(c, 4.4, e * 10.5, 2, '#d8405c'); }
      // Rosette and hole: a ring of small hearts, as if he had inlaid them himself
      c.fillStyle = Q.rose; c.beginPath(); c.arc(38, 0, 9.4, 0, TAU); c.fill(); for (let i = 0; i < 14; i++) heart(c, 38 + Math.cos(i / 14 * TAU) * 8, Math.sin(i / 14 * TAU) * 8, 1.35, Q.inlay[i & 1]); c.fillStyle = '#250b10'; c.beginPath(); c.arc(38, 0, 6.5, 0, TAU); c.fill();
      // Bridge
      c.fillStyle = '#4a1c14'; c.fillRect(11, -8.4, 3.8, 16.8); c.fillStyle = '#fff0d4'; c.fillRect(12.6, -4.6, 1.3, 9.2);
      // Neck, frets, head with its pegs
      c.fillStyle = Q.neck; c.fillRect(46, -3.6, 58, 8); c.fillStyle = Q.board; c.fillRect(45, -3.7, 59, 6.9); c.fillStyle = '#e8c89a'; for (let i = 0; i < 13; i++) { const p = 15 + 89 * (1 - Math.pow(2, -i / 12)); c.fillRect(15 + 104 - p - 0.3, -3.7, 0.7, 6.9); } for (const i of [5, 7, 9]) { const p = 89 * (1 - Math.pow(2, -(i - 0.5) / 12)); oval(c, 104 - p, 0, 0.9, 0.9, '#ffe9c0'); }
      c.fillStyle = '#fff0d4'; c.fillRect(103.4, -3.9, 1.1, 7.6);
      for (const x of Q.pegs === 6 ? [106.6, 108.6, 110.6, 112.6, 114.6, 116.6] : [107.5, 111, 114.5]) for (const e of [-1, 1]) { c.fillStyle = '#c99a5a'; c.fillRect(x, e > 0 ? 4 : -7.4, 1.3, 3.4); oval(c, x + 0.6, e * 7.6, 1.5, 1.3, '#fff2dc'); }
      c.fillStyle = Q.head; c.beginPath(); c.moveTo(104.500, -4); c.lineTo(106.5, -5.2); c.lineTo(117, -4.8); c.quadraticCurveTo(114.6, 0, 117, 4.8); c.lineTo(106.5, 5.2); c.lineTo(104.500, 4); c.closePath(); c.fill(); c.fillStyle = '#2c1010'; c.fillRect(106.8, -2.2, 7.5, 1.3); c.fillRect(106.8, 1, 7.5, 1.3);
    }, LOOK);
    return { fb, w: cols, h: rows, map, turn, s, hole: map(38, 0), bridge: map(14, 0), fret: n => map(104 - 89 * (1 - Math.pow(2, -(n - 0.4) / 12)), 0), string: (i, x) => map(x, (i - 2.5) * -0.95) };
  }

  /* Her cushion, seen a little from above, on a field of 64 by 24 */
  const PADS = {
    rosa: { under: ['#4a1236', '#a83a60'], cord: '#ffd2b8', top: ['#ff9aa8', '#e0607e', '#8a2a52'], fold: 'rgba(110,24,66,.55)', knob: '#ffe2c8' },
    mochila: { under: ['#241430', '#7a2030'], cord: '#ffd27a', top: ['#f0943c', '#d4502c', '#8a2436'], fold: 'rgba(0,0,0,0)', knob: '#ffe2a0' },
    nube: { under: ['#5a4a88', '#b4a4d4'], cord: '#ffffff', top: ['#ffffff', '#e8e2fa', '#a898cc'], fold: 'rgba(120,96,170,.4)', knob: '#ffc2d4' }
  };
  function cushion(S, id, u) {
    const Q = PADS[id] || PADS.rosa; return S.paint(Math.ceil(64 * u), Math.ceil(24 * u / S.aspect), c => {
      c.scale(u, u); const pad = (y, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(32, y, 30.5, ry, 0, 0, TAU); c.fill(); }, r = c.createLinearGradient(0, 0, 64, 0); [0, 0.35, 1].forEach((v, i) => r.addColorStop(v, Q.top[i]));
      if (id === 'nube') { for (const [x, y, w, col] of [[10, 15.5, 9, Q.under[1]], [24, 17.5, 11, Q.under[1]], [41, 17.5, 11, Q.under[1]], [54, 15.5, 9, Q.under[1]], [9, 11.5, 8.5, '#d8cef0'], [22, 13.8, 10.5, '#e8e0fa'], [42, 13.8, 10.5, '#dcd2f2'], [55, 11.5, 8.5, '#c0b0e0'], [32, 8.6, 25, r], [15, 7.6, 10, '#ffffff'], [30, 6.2, 12, '#ffffff'], [47, 7.8, 10, '#ece4fc']]) oval(c, x, y, w, w > 20 ? 7.4 : w * 0.62, col); for (const x of [25, 39]) heart(c, x, 9, 1.8, '#ff9ab8'); return; }
      pad(15, 7.6, Q.under[0]); pad(13.6, 7.6, Q.under[1]); c.strokeStyle = Q.cord; c.lineWidth = 1.1; c.beginPath(); c.ellipse(32, 11.8, 30, 7.4, 0, 0.05, Math.PI - 0.05); c.stroke(); pad(9.6, 7.4, r);
      if (id === 'mochila') {
        // Knitted in rounds, as the bags are: rings with steps in them
        for (const [q, col, w] of [[0.93, '#3a1430', 1.5], [0.44, '#2c8f8c', 1.6]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(32, 9.6, 30 * q, 7.2 * q, 0, 0, TAU); c.stroke(); }
        const n = 20; for (let i = 0; i < n; i++) { const g = i / n * TAU, h = (i + 0.5) / n * TAU, p = (a, q) => [32 + Math.cos(a) * 30 * q, 9.6 + Math.sin(a) * 7.2 * q]; c.fillStyle = i & 1 ? '#fff0c8' : '#241430'; c.beginPath(); c.moveTo(...p(g, 0.84)); c.lineTo(...p(h, 0.54)); c.lineTo(...p(g + TAU / n, 0.84)); c.closePath(); c.fill(); }
      }
      c.strokeStyle = Q.fold; c.lineWidth = 1; for (const g of [0.35, 1.1, 2.04, 2.8, 3.6, 5.8]) { c.beginPath(); c.moveTo(32, 9.6); c.lineTo(32 + Math.cos(g) * 28, 9.6 + Math.sin(g) * 6.6); c.stroke(); } c.fillStyle = Q.knob; c.beginPath(); c.arc(32, 9.6, 1.6, 0, TAU); c.fill();
    }, { ramp: 'standard', fill: 0.96, ink: 1.08, grain: 0.03 });
  }

  const make = S => ({ bowl: (k, w, set) => bowl(S, k, w, set), deck: o => deck(S, o), guitar: (len, turn, id) => guitar(S, len, turn, id), cushion: (id, u) => cushion(S, id, u) });
  make.heart = heart; make.star = star; make.flower = flower; make.oval = oval; return make;
})();
