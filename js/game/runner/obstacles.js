/* ========================================
   RUNNER / OBSTACLES
   What stands and hangs on the way, the hearts, and the hand that lays them
   out. Everything is soft: nobody gets hurt in here.

   A THING   { id, kind: 'jump' | 'duck', w, up, box, paint(P, low, k), ... }
     w, up      size of its sheet, in hundredths of his height
     box        [x0, x1, y0, y1] what counts, in heights around its foot. Always
                a good deal smaller than what is seen
     paint      draws around x = 0, ground at y = 0. low: how far down the hanging
                ones may come (it depends on who is running). k: 0..1 through `frames`
     frames, rate   pictures of a small loop, and how many a second
     bob, sway      floats up and down by so many hundredths
     rush           comes towards her a little faster than the ground, and is
                    exactly in its place when she gets there

   To add one: write it into THINGS under its weather. The course picks it up
   by itself and keeps the gaps fair (see Course).
   ======================================== */

(function (root) {
  const WOL = root.WOL;
  const { SubBuffer, FrameBuffer, Geo, Color, clamp, smooth } = WOL;
  const { Sheet, B, css, halo } = WOL.RunnerTrack;
  const TAU = Math.PI * 2, mix = Color.mix, rgb = Color.hex;

  /* ---------- Small helpers ---------- */

  const rect = (P, x, y, w, h, c, a) => { P.ctx.fillStyle = css(c, a); P.ctx.fillRect(x, y, w, h); };
  const heart = (P, x, y, r, c, a) => { const g = P.ctx; g.fillStyle = css(c, a); g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.9, y - r * 1.25, x, y - r * 0.45); g.bezierCurveTo(x + r * 0.9, y - r * 1.25, x + r * 1.7, y - r * 0.1, x, y + r); g.fill(); };
  // Asleep, and happy about it
  const face = (P, x, y, s, c) => {
    const g = P.ctx; g.strokeStyle = css(c || '#4a3a78'); g.lineWidth = Math.max(2.4, s * 0.24);
    for (const d of [-1, 1]) { g.beginPath(); g.arc(x + d * s, y - s * 0.2, s * 0.46, 0.35, Math.PI - 0.35); g.stroke(); B.oval(P, x + d * s * 1.75, y + s * 0.5, s * 0.42, s * 0.3, '#ff9ab8', 0, 0.8); }
    g.beginPath(); g.arc(x, y + s * 0.28, s * 0.3, 0.2, Math.PI - 0.2); g.stroke();
  };
  const poly = (P, x, y, pts, c, a) => B.shape(P, x, y, pts, c, a);
  const starry = (P, x, y, r, turn, c) => {
    const t = B.star(r).map(([a, b]) => [a * Math.cos(turn) - b * Math.sin(turn), a * Math.sin(turn) + b * Math.cos(turn)]);
    const g = P.ctx; g.lineJoin = 'round'; g.lineWidth = r * 0.3; g.strokeStyle = css(c[0]); g.beginPath(); t.forEach((p, i) => i ? g.lineTo(x + p[0], y + p[1]) : g.moveTo(x + p[0], y + p[1])); g.closePath(); g.stroke();
    poly(P, x, y, t, c[1]); poly(P, x - r * 0.06, y - r * 0.08, t.map(p => [p[0] * 0.66, p[1] * 0.66]), c[2]);
  };
  // An umbrella around its handle; tilt in radians
  const umbrella = (P, x, y, r, tilt, c) => {
    const g = P.ctx; g.save(); g.translate(x, y); g.rotate(tilt);
    g.strokeStyle = css('#f0dcd0'); g.lineWidth = 3; g.beginPath(); g.moveTo(0, -r * 0.6); g.lineTo(0, r * 0.62); g.arc(-r * 0.1, r * 0.62, r * 0.1, 0, Math.PI); g.stroke();
    g.beginPath(); g.moveTo(-r, 0); g.bezierCurveTo(-r * 0.95, -r * 0.95, r * 0.95, -r * 0.95, r, 0);
    for (let i = 3; i >= -3; i--) { const a = i / 4 + 0.125, b = (i - 1) / 4 + 0.125; if (i > -4) g.quadraticCurveTo((a + b) / 2 * r, -r * 0.13, Math.max(-1, b) * r, 0); }
    g.closePath(); g.fillStyle = css(c[1]); g.fill();
    for (const [a, b, k] of [[-1, -0.5, 2], [0, 0.5, 2], [0.5, 1, 0]]) { g.beginPath(); g.moveTo(a * r, 0); g.quadraticCurveTo(a * r * 0.86, -r * 0.5, 0, -r * 0.71); g.quadraticCurveTo(b * r * 0.86, -r * 0.5, b * r, 0); g.closePath(); g.fillStyle = css(c[k]); g.fill(); }
    g.fillStyle = css(c[0]); g.fillRect(-1.6, -r * 0.8, 3.2, r * 0.12); g.restore();
  };
  const bee = (P, x, y, s, up) => {
    B.oval(P, x - s * 0.1, y - s * (up ? 1.0 : 0.72), s * 0.34, s * (up ? 0.62 : 0.4), '#ffffff', up ? -0.3 : -0.9, 0.85); B.oval(P, x + s * 0.32, y - s * (up ? 0.94 : 0.7), s * 0.3, s * (up ? 0.54 : 0.36), '#e4f0ff', up ? 0.3 : 0.8, 0.8);
    B.oval(P, x, y, s, s * 0.7, '#3a2210'); B.oval(P, x, y, s * 0.9, s * 0.6, '#ffc83a'); for (const d of [0.08, 0.5]) rect(P, x + s * d, y - s * 0.56, s * 0.22, s * 1.1, '#3a2210');
    B.oval(P, x - s * 0.5, y - s * 0.12, s * 0.13, s * 0.15, '#1c0e08'); B.oval(P, x - s * 0.62, y + s * 0.22, s * 0.17, s * 0.12, '#ff8a8a');
  };

  /* ---------- The things, by weather ---------- */

  const LILAC = ['#6a68b8', '#8a84cc', '#aaa0e0', '#cabcf0', '#e8dcfc'], NAVY = ['#4c56a4', '#6a74bc', '#8a92d4', '#aeb4ea', '#d4d8fc'];
  const RED = ['#8a1c1c', '#d8482c', '#ff7a50'], DARK = ['#0c1c14', '#1a3622', '#2c5632', '#4e7a3c', '#90964c'];
  const PINKS = ['#b0647e', '#d98aa6', '#f4b4ca', '#ffd6e2', '#fff2f6'], ROSES = [['#6a0c22', '#d02840', '#ff7a84'], ['#8a2a4a', '#ec6a8c', '#ffb8c6'], ['#a86a70', '#f6d0cc', '#fff6f0']];

  const THINGS = {
    'clear-sky': [
      { id: 'sleepy cloud', kind: 'jump', w: 100, up: 54, rim: '#ffffff', box: [-0.2, 0.2, 0, 0.27], paint(P) { B.cloud(P, 0, 0, 78, 34, NAVY, { low: 0, n: 6 }); B.oval(P, 0, 3, 34, 7, NAVY[1]); face(P, -3, -14, 8, '#2c2c6a'); } },
      { id: 'fallen star', kind: 'jump', w: 66, up: 58, rim: '#ffd98a', box: [-0.14, 0.14, 0, 0.3], paint(P) { starry(P, 0, -20, 21, 0.12, ['#c87a1c', '#ffc23c', '#ffe48a']); face(P, 0, -18, 5.4, '#7a3c10'); P.light(0, -20, 40, '#ffd070', 0.5); } },
      { id: 'heart mobile', kind: 'duck', w: 130, up: 178, rim: '#ffffff', box: [-0.36, 0.36, 0.8, 1.5], bob: 3, paint(P, low) { B.cloud(P, 0, -low - 46, 112, 42, NAVY, { low: 0, n: 7 }); B.oval(P, 0, -low - 42, 50, 8, NAVY[1]); [[-36, 20], [-13, 6], [12, 16], [35, 5]].forEach(([x, y], i) => { B.line(P, [[x, -low - 40], [x, -low - y - 6]], 1.8, '#ffffff', 0.9); heart(P, x, -low - y, 8, i % 2 ? '#ff6a98' : '#ff9ab8'); }); face(P, -2, -low - 60, 7, '#2c2c6a'); } },
      { id: 'kite', kind: 'duck', w: 130, up: 170, rim: '#ffffff', box: [-0.22, 0.26, 0.8, 1.35], bob: 6, rush: 0.18, paint(P, low) { const y = -low - 34; B.line(P, [[14, y + 22], [30, y + 30], [42, y + 18], [56, y + 28]], 2.4, '#fff0f6'); for (const [x, q] of [[30, 30], [43, 19], [56, 28]]) { B.oval(P, x - 4, y + q, 5, 3, '#ff6a98', 0.5); B.oval(P, x + 4, y + q, 5, 3, '#ffb0c8', -0.5); } const k = [[-34, 6], [-4, -30], [26, -8], [14, 26]]; poly(P, 0, y, k, '#e0406e'); poly(P, 0, y, [k[0], k[1], [0, 0]], '#ff8aa8'); poly(P, 0, y, [k[1], k[2], [0, 0]], '#ffd24a'); poly(P, 0, y, [k[2], k[3], [0, 0]], '#ff6a98'); heart(P, -5, y - 4, 8, '#fff6f0'); } }
    ],
    'sunny-bliss': [
      { id: 'fence', kind: 'jump', w: 84, up: 58, rim: '#4a2c10', box: [-0.2, 0.2, 0, 0.34], paint(P) { for (const y of [-29, -13]) { rect(P, -36, y, 72, 6, '#c8a67a'); rect(P, -36, y, 72, 2.4, '#fff0d4'); } for (const x of [-26, -2, 22]) { poly(P, x, 3, [[-6.5, 0], [-6.5, -39], [0, -47], [6.5, -39], [6.5, 0]], '#e8d0a8'); poly(P, x, 3, [[-6.5, 0], [-6.5, -39], [0, -47], [0, 0]], '#fff8e8'); } B.sunflower(P, 11, -9, 8); } },
      { id: 'hay', kind: 'jump', w: 72, up: 54, rim: '#5a3a10', box: [-0.17, 0.17, 0, 0.32], paint(P) { B.oval(P, 0, -20, 24, 23, '#a8741c'); B.oval(P, -1, -21, 21.5, 20.5, '#e0aa38'); for (const r of [15, 9.4, 4]) { P.ctx.strokeStyle = css(r === 9.4 ? '#ffe08a' : '#a8741c'); P.ctx.lineWidth = 3; P.ctx.beginPath(); P.ctx.ellipse(-1, -21, r, r, 0, 0, TAU); P.ctx.stroke(); } B.grass(P, -28, 26, 3, 11, ['#e8b83c', '#c89230', '#8f9a34'], 4); } },
      { id: 'basket', kind: 'jump', w: 80, up: 62, rim: '#4a2c10', box: [-0.17, 0.17, 0, 0.3], paint(P) { const g = P.ctx; g.strokeStyle = css('#8a5424'); g.lineWidth = 4; g.beginPath(); g.ellipse(0, -22, 21, 23, 0, Math.PI, 0); g.stroke(); for (const [x, y, c] of [[-13, -27, '#ff8fa6'], [0, -31, '#fff8ea'], [13, -27, '#ffd24a']]) B.daisy(P, x, y, 9, c, '#e8952c', 6); poly(P, 0, 3, [[-19, 0], [-25, -25], [25, -25], [19, 0]], '#b87434'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) rect(P, -21 + i * 11 + (j % 2) * 5, -20 + j * 7.4, 6, 3.4, '#e8ac62'); rect(P, -26, -25, 52, 4.5, '#ffd08a'); } },
      { id: 'bees', kind: 'duck', w: 130, up: 160, rim: '#fff0c0', box: [-0.34, 0.34, 0.8, 1.2], frames: 2, rate: 14, bob: 5, rush: 0.12, paint(P, low, k) { bee(P, -36, -low - 14, 12.5, k < 0.5); bee(P, 2, -low - 34, 13.5, k >= 0.5); bee(P, 38, -low - 13, 12, k < 0.5); } },
      { id: 'nodding sunflower', kind: 'duck', w: 190, up: 220, rim: '#3a2408', box: [-0.26, 0.26, 0.8, 1.4], paint(P, low) { const y = -low - 27; B.bough(P, [[62, 2], [66, -70], [56, -138], [28, y - 58], [4, y - 40], [-3, y - 14]], 9, 6.5, '#3c5218', '#8aa03a'); B.oval(P, 76, -56, 22, 8, '#5f7a26', -0.5); B.oval(P, 46, -96, 22, 8, '#42581c', 0.5); B.sunflower(P, -4, y, 32); } }
    ],
    'cherry-blossoms': [
      { id: 'bridge rail', kind: 'jump', w: 92, up: 58, rim: '#3a1414', box: [-0.22, 0.22, 0, 0.32], paint(P) { for (const [y, h] of [[-32, 5.5], [-17, 4.5]]) { rect(P, -34, y, 68, h, RED[1]); rect(P, -34, y, 68, 2, RED[2]); } for (const x of [-29, 0, 29]) { rect(P, x - 4, -39, 8, 43, RED[0]); rect(P, x - 4, -39, 4.4, 43, x ? RED[2] : RED[1]); B.oval(P, x, -42, 5.6, 5, '#f0a83c'); B.oval(P, x - 1.4, -43.4, 2.6, 2.2, '#ffe49a'); } } },
      { id: 'stone lantern', kind: 'jump', w: 66, up: 60, rim: '#2a3a34', box: [-0.14, 0.14, 0, 0.34], paint(P) { const c = ['#66706a', '#9aa498', '#ccd2be']; rect(P, -14, -4, 28, 8, c[0]); rect(P, -7, -19, 14, 16, c[1]); rect(P, -7, -19, 5, 16, c[2]); rect(P, -14, -22, 28, 5, c[0]); rect(P, -11, -36, 22, 15, c[1]); rect(P, -6, -34, 12, 12, '#ffd98a'); poly(P, 0, -35, [[-22, 0], [-9, -12], [9, -12], [22, 0]], c[1]); poly(P, 0, -36, [[-22, 0], [-9, -11], [0, -11], [0, 0]], c[2]); B.oval(P, 0, -49, 4, 4.4, c[2]); B.oval(P, -10, 2, 9, 3.4, '#7fa65e'); P.light(0, -28, 34, '#ffc878', 0.6); } },
      { id: 'petal heap', kind: 'jump', w: 104, up: 44, rim: '#a8506e', box: [-0.24, 0.24, 0, 0.2], paint(P) { B.leaves(P, 0, 2, 40, 23, PINKS, { leaf: 5, n: 1.4 }); rect(P, -48, 5, 96, 30, '#000000', 0); B.oval(P, -10, -23, 4, 2.6, '#fff2f6', 0.4); B.oval(P, 17, -27, 4, 2.6, '#ffd6e2', -0.5); } },
      { id: 'low branch', kind: 'duck', w: 300, up: 330, rim: '#7a3e5a', box: [-0.42, 0.36, 0.8, 1.4], paint(P, low) {
        const y = -low - 30, bark = ['#4a2c34', '#94625c'];
        B.bough(P, [[92, 4], [84, -80], [94, -160], [78, -250], [70, -300]], 27, 13, ...bark); B.bough(P, [[92, -140], [50, y - 34], [6, y - 14], [-44, y - 4]], 13, 5, ...bark); B.bough(P, [[88, -190], [120, -236], [132, -262]], 10, 5, ...bark);
        const puff = (x, v, r) => { B.leaves(P, x - r * 0.6, v + 3, r * 0.7, r * 0.42, PINKS, { leaf: 4.8 }); B.leaves(P, x + r * 0.6, v + 2, r * 0.7, r * 0.42, PINKS, { leaf: 4.8 }); B.leaves(P, x, v - r * 0.16, r * 0.86, r * 0.52, PINKS, { leaf: 4.8 }); };
        puff(64, -276, 52); puff(112, -262, 34); puff(20, -240, 34); puff(48, y - 40, 26); puff(-46, y + 2, 32); puff(4, y - 10, 34); puff(-20, y + 12, 26);
      } },
      { id: 'paper lanterns', kind: 'duck', w: 190, up: 190, rim: '#5a2030', box: [-0.4, 0.4, 0.8, 1.4], paint(P, low) {
        for (const x of [-80, 80]) { rect(P, x - 3, -172, 6, 176, '#6a7a4a'); rect(P, x - 3, -172, 2.4, 176, '#b0bc7a'); for (let y = -150; y < 0; y += 38) rect(P, x - 4, y, 8, 2.4, '#4a5a34'); }
        const line = x => -166 + 22 * (1 - x * x / 6400); B.line(P, Array.from({ length: 17 }, (_, i) => [-80 + i * 10, line(-80 + i * 10)]), 2.4, '#5a3a30');
        for (const [x, c] of [[-46, ['#b02c34', '#f05c50', '#ffb090']], [0, ['#d8b890', '#fff0d0', '#ffffff']], [46, ['#b02c34', '#f05c50', '#ffb090']]]) { const y = -low - 24; B.line(P, [[x, line(x)], [x, y - 20]], 2, '#5a3a30'); B.oval(P, x, y, 17, 20, c[0]); B.oval(P, x - 1, y, 14, 18.5, c[1]); B.oval(P, x - 5, y - 4, 5, 11, c[2]); rect(P, x - 7, y - 22, 14, 4, '#3a2020'); rect(P, x - 7, y + 17, 14, 4, '#3a2020'); P.light(x, y, 46, '#ffb070', 0.45); }
      } }
    ],
    'rose-petals': [
      { id: 'rose bush', kind: 'jump', w: 96, up: 58, rim: '#ffb080', box: [-0.22, 0.22, 0, 0.3], paint(P) { B.leaves(P, 0, -15, 36, 25, DARK, { leaf: 5 }); B.leaves(P, -20, -8, 20, 15, DARK, { leaf: 5 }); B.leaves(P, 21, -8, 20, 15, DARK, { leaf: 5 }); [[-22, -13], [-4, -29], [15, -20], [27, -7], [-7, -10], [-33, -3]].forEach(([x, y], i) => B.rose(P, x, y, i === 1 ? 10.5 : 8.4, ROSES[i % 3])); } },
      { id: 'flower pot', kind: 'jump', w: 66, up: 66, rim: '#ffb080', box: [-0.14, 0.14, 0, 0.36], paint(P) { B.leaves(P, 0, -28, 20, 12, DARK, { leaf: 4.6 }); poly(P, 0, 4, [[-12, 0], [-17, -24], [17, -24], [12, 0]], '#a84e2e'); poly(P, 0, 4, [[-12, 0], [-17, -24], [-4, -24], [-3, 0]], '#e08a54'); rect(P, -20, -26, 40, 7, '#c0603a'); rect(P, -20, -26, 16, 7, '#f0a070'); B.rose(P, -1, -41, 12.5, ROSES[0]); } },
      { id: 'dancing petals', kind: 'duck', w: 150, up: 170, rim: null, box: [-0.36, 0.36, 0.8, 1.35], frames: 8, rate: 9, rush: 0.12, bob: 3, paint(P, low, k) {
        const c = ['#ff5a74', '#ffd0ca', '#c82440', '#ff94a2', '#fff0ea'], y = -low - 32;
        for (let i = 0; i < 34; i++) { const h = WOL.Noise.hash2(i, 5), q = WOL.Noise.hash2(i, 9), a = (h + k * (i % 3 ? 1 : 1)) * TAU, r = 0.35 + 0.65 * q, z = Math.sin(a); B.oval(P, Math.cos(a) * 54 * r + 6 * (h - 0.5), y + z * 17 * r + (q - 0.5) * 40, 6.8 - 1.5 * z, 3.6, c[i % 5], a * 1.7 + i, z < -0.4 ? 0.7 : 1); }
      } },
      { id: 'garland', kind: 'duck', w: 210, up: 230, rim: '#ffb080', box: [-0.42, 0.42, 0.8, 1.4], paint(P, low) {
        for (const x of [-84, 84]) { rect(P, x - 4, -206, 8, 210, '#7a4a34'); rect(P, x - 4, -206, 3, 210, '#d89058'); } rect(P, -92, -210, 184, 8, '#7a4a34'); rect(P, -92, -210, 184, 3, '#d89058');
        for (let i = 0; i <= 18; i++) { const u = i / 9 - 1, x = u * 84, y = -low - 14 - (190 - low) * u * u * 0.9; B.leaves(P, x, y, 14, 12, DARK, { leaf: 4.6 }); if (i % 2) B.rose(P, x + 2, y + 2, 10 - 2 * Math.abs(u), ROSES[(i >> 1) % 3]); }
        B.leaves(P, -84, -196, 22, 18, DARK); B.leaves(P, 84, -196, 22, 18, DARK); B.rose(P, -80, -200, 10, ROSES[1]); B.rose(P, 80, -198, 10, ROSES[0]);
      } }
    ],
    'heart-rain': [
      { id: 'puddle', kind: 'jump', w: 128, up: 14, down: 24, rim: null, box: [-0.3, 0.3, 0, 0.1], frames: 6, rate: 6, paint(P, low, k) {
        B.oval(P, 0, 5, 56, 10, '#ffb4cc'); B.oval(P, 0, 6, 53, 8.6, '#5c1c6a'); B.oval(P, 4, 7, 42, 6, '#c84a92'); B.oval(P, -8, 5, 24, 2.6, '#ffb08a'); heart(P, 22, 7, 4, '#ff8ab0');
        for (const [x, d] of [[-24, 0], [18, 0.5]]) { const q = (k + d) % 1, g = P.ctx; g.strokeStyle = css('#ffffff', 0.95 * (1 - q)); g.lineWidth = 2; g.beginPath(); g.ellipse(x, 6, 4 + 18 * q, 1.6 + 4.6 * q, 0, 0, TAU); g.stroke(); if (q < 0.25) { rect(P, x - 1, -8 + q * 20, 2, 7, '#ffe0ec'); } }
      } },
      { id: 'open umbrella', kind: 'jump', w: 100, up: 60, rim: '#ffb0c8', box: [-0.2, 0.2, 0, 0.32], paint(P) { umbrella(P, 4, -7, 33, -0.42, ['#b02058', '#f04a86', '#ffa0c0']); } },
      { id: 'rain boots', kind: 'jump', w: 74, up: 54, rim: '#ffb0c8', box: [-0.17, 0.17, 0, 0.3], paint(P) { for (const x of [11, -11]) { poly(P, x, 4, [[-9, 0], [-9, -36], [7, -36], [7, -13], [18, -8], [18, 0]], '#d89018'); poly(P, x, 4, [[-9, 0], [-9, -36], [-1, -36], [0, -8], [14, -5], [14, 0]], '#ffd04a'); rect(P, x - 10, -36, 18, 6, '#fff0b0'); rect(P, x - 9, 1, 27, 3.4, '#8a4a10'); heart(P, x - 1, -20, 5, '#ff5a86'); } } },
      { id: 'flying umbrella', kind: 'duck', w: 140, up: 190, rim: '#ffb0c8', box: [-0.3, 0.3, 0.8, 1.5], bob: 6, rush: 0.12, paint(P, low) { umbrella(P, 0, -low - 38, 50, 0.16, ['#7a2a9a', '#b85ad0', '#ecb0f0']); } },
      { id: 'cloud of hearts', kind: 'duck', w: 130, up: 180, rim: '#ffb0c8', box: [-0.34, 0.34, 0.8, 1.4], bob: 3, frames: 6, rate: 7, paint(P, low, k) { const R = P.R; P.R = WOL.Noise.rng(5); for (let i = 0; i < 6; i++) { const q = (k + i * 0.37) % 1; heart(P, -36 + i * 14.5, -low - 30 + q * 32, 5.4, i % 2 ? '#ff6a98' : '#ffa8c0', 1 - q * q * 0.7); } B.cloud(P, 0, -low - 38, 104, 44, ['#5a2078', '#7c3490', '#a852a8', '#d880c0', '#ffbcd8'], { low: 0, n: 7 }); B.oval(P, 0, -low - 35, 46, 8, '#7c3490'); face(P, -2, -low - 50, 7, '#3a0c4a'); P.R = R; } }
    ],
    'starry-romance': [
      { id: 'mushrooms', kind: 'jump', w: 86, up: 60, rim: '#5ce8e0', box: [-0.18, 0.18, 0, 0.3], paint(P) { for (const [x, h, r, c] of [[-20, 19, 12, ['#7a3a9c', '#e07ae0', '#ffd0fa']], [20, 24, 14, ['#3a6ab8', '#6ab8ff', '#d8f0ff']], [0, 35, 19, ['#1c8a94', '#5ce8e0', '#e0fffa']]]) { poly(P, x, 4, [[-r * 0.28, 0], [-r * 0.22, -h], [r * 0.22, -h], [r * 0.28, 0]], '#c8c8f4'); P.ctx.fillStyle = css(c[0]); P.ctx.beginPath(); P.ctx.ellipse(x, 6 - h, r, r * 0.86, 0, Math.PI, 0); P.ctx.fill(); P.ctx.fillStyle = css(c[1]); P.ctx.beginPath(); P.ctx.ellipse(x - 1, 5 - h, r * 0.86, r * 0.72, 0, Math.PI, 0); P.ctx.fill(); for (const [u, v] of [[-0.4, -0.3], [0.15, -0.52], [0.45, -0.2]]) B.oval(P, x + u * r, 5 - h + v * r, r * 0.17, r * 0.14, c[2]); P.light(x, 0 - h, r * 2.4, c[1], 0.7); } } },
      { id: 'little star', kind: 'jump', w: 70, up: 62, rim: '#ffd98a', box: [-0.14, 0.14, 0, 0.3], paint(P) { starry(P, 0, -20, 22, -0.14, ['#c87a2c', '#ffcf4a', '#fff0a8']); face(P, 0, -18, 5.6, '#7a3c10'); P.light(0, -20, 62, '#ffd070', 0.9); } },
      { id: 'jellyfish', kind: 'duck', w: 120, up: 250, rim: null, box: [-0.24, 0.24, 0.8, 1.9], frames: 8, rate: 7, bob: 5, rush: 0.05, paint(P, low, k) {
        const g = P.ctx, y = -low - 78, c = P.tone ? ['#3a1a7c', '#f07ad8', '#ffe0fa'] : ['#12487c', '#5ce8e0', '#e0fffa'], pulse = Math.sin(k * TAU);
        for (let i = 0; i < 7; i++) { const x = (i - 3) * 10.5, l = 62 + (i % 2 ? 14 : 0) - Math.abs(i - 3) * 5, pts = []; for (let j = 0; j <= 7; j++) { const v = j / 7; pts.push([x * (1 - 0.18 * v) + Math.sin(k * TAU - v * 4 + i) * 5.5 * v, y + 2 + l * v]); } B.line(P, pts, i % 2 ? 2.4 : 3.4, i % 2 ? c[2] : c[1], 0.92); }
        const w = 41 + 2.5 * pulse, h = 45 - 2.5 * pulse; g.fillStyle = css(c[0], 0.92); g.beginPath(); g.ellipse(0, y + 4, w, h, 0, Math.PI, 0); for (let i = 0; i < 5; i++) g.quadraticCurveTo(w - (i + 0.5) * w * 0.4, y + 12, w - (i + 1) * w * 0.4, y + 4); g.fill();
        g.strokeStyle = css(c[1]); g.lineWidth = 3.6; g.stroke(); g.strokeStyle = css(c[2], 0.9); g.lineWidth = 2.6; g.beginPath(); g.ellipse(-3, y + 1, w * 0.72, h * 0.72, 0, Math.PI * 1.08, Math.PI * 1.5); g.stroke(); heart(P, 1, y - 14, 10, P.tone ? '#8af4ff' : '#ff8ac8'); P.light(0, y - 8, 84, c[1], 0.7);
      } },
      { id: 'shooting star', kind: 'duck', w: 220, up: 190, rim: null, box: [-0.2, 0.2, 0.8, 1.2], rush: 0.3, paint(P, low) { const y = -low - 22; for (let i = 0; i < 26; i++) { const v = i / 26; B.oval(P, 8 + v * 88, y - v * 62, 12 * (1 - v) + 1.4, 7.5 * (1 - v) + 1.2, mix(rgb('#fff4c8'), rgb('#b08aff'), v), -0.6, 0.9 * (1 - v)); } starry(P, 0, y, 18, 0.3, ['#e8952c', '#ffdc5a', '#fffbe0']); face(P, 0, y + 1, 4.8, '#7a3c10'); P.light(0, y, 66, '#ffe08a', 1); P.light(36, y - 24, 40, '#c8a8ff', 0.5); } }
    ],
    'love-snow': [
      { id: 'snowdrift', kind: 'jump', w: 118, up: 46, down: 14, rim: '#5a78c0', box: [-0.26, 0.26, 0, 0.24], paint(P) { B.oval(P, 0, 6, 50, 34, '#7c98d8'); B.oval(P, -4, 4, 44, 31, '#b4caf4'); B.oval(P, -10, -2, 32, 22, '#e6f0ff'); B.oval(P, -14, -9, 20, 12, '#ffffff'); rect(P, -56, 8, 112, 10, '#d2e0fb'); B.line(P, [[14, -20], [17, -34]], 2.4, '#4a3850'); B.oval(P, 9, -32, 7, 4, '#2c6a4c', 0.5); B.oval(P, 24, -34, 7, 4, '#3f8a5c', -0.5); for (const [x, y] of [[14, -28], [20, -28], [17, -24]]) B.oval(P, x, y, 3.3, 3.3, '#f03a50'); } },
      { id: 'snowman', kind: 'jump', w: 78, up: 72, rim: '#4a68b4', box: [-0.15, 0.15, 0, 0.38], paint(P) { B.line(P, [[-13, -23], [-28, -34]], 3, '#4a3040'); B.line(P, [[13, -23], [28, -32]], 3, '#4a3040'); for (const [y, r] of [[-11, 19], [-36, 13.5]]) { B.oval(P, 0, y, r, r * 0.9, '#8ea8e0'); B.oval(P, -2, y - 1, r * 0.9, r * 0.82, '#dce8ff'); B.oval(P, -4, y - 3, r * 0.62, r * 0.56, '#ffffff'); } rect(P, -13, -28, 26, 6.5, '#e8384c'); rect(P, 5, -26, 7, 15, '#c02438'); B.oval(P, -5, -39, 2.2, 2.4, '#1c1830'); B.oval(P, 4, -39, 2.2, 2.4, '#1c1830'); poly(P, -1, -35, [[0, -2], [0, 2.6], [-14, 1.4]], '#ff8a3c'); rect(P, -11, -50, 22, 4.4, '#2c2c5c'); rect(P, -7.4, -61, 15, 12, '#3c3c78'); rect(P, -7.4, -53, 15, 3.4, '#e8384c'); } },
      { id: 'present', kind: 'jump', w: 70, up: 58, rim: '#4a68b4', box: [-0.17, 0.17, 0, 0.32], paint(P) { rect(P, -20, -24, 40, 28, '#b8243c'); rect(P, -20, -24, 24, 28, '#e8405a'); rect(P, -23, -31, 46, 9, '#f06078'); rect(P, -5, -31, 10, 35, '#ffe08a'); rect(P, -5, -31, 4, 35, '#fff6c8'); B.oval(P, -9, -37, 10, 6, '#ffd05a', 0.4); B.oval(P, 9, -37, 10, 6, '#ffe08a', -0.4); B.oval(P, 0, -34, 4.4, 4, '#fff6c8'); B.oval(P, 0, 6, 28, 4.6, '#f6faff'); } },
      { id: 'icicle bough', kind: 'duck', w: 280, up: 330, rim: '#5a78c0', box: [-0.4, 0.34, 0.8, 1.35], paint(P, low) {
        B.fir(P, 104, 4, 320, ['#14264e', '#28447a'], ['#8aa6e0', '#eef4ff']); const y = -low - 40;
        B.bough(P, [[104, -150], [60, y - 22], [8, y - 6], [-50, y + 2]], 10, 4, '#3c2c44', '#7a5a6a');
        for (let i = 0; i < 9; i++) { const u = i / 8, x = 70 - u * 122, v = y - 20 + 22 * Math.sqrt(u); poly(P, x, v, [[-15, 3], [-4, 14], [0, 9], [6, 16], [15, 2], [0, -6]], i % 2 ? '#28447a' : '#1c3466'); B.oval(P, x, v - 4, 16, 6.4, '#a8c0ee'); B.oval(P, x - 2, v - 6, 14, 4.8, '#ffffff'); }
        for (let i = 0; i < 7; i++) { const x = 52 - i * 16, l = [22, 30, 18, 32, 24, 31, 17][i], v = y + 4 + (i > 2 ? 4 : 0); poly(P, x, v, [[-4.2, 0], [4.2, 0], [0.6, l], [-0.6, l]], '#8ac4f0'); poly(P, x, v, [[-3, 0], [0.4, 0], [0, l * 0.9]], '#f4fcff'); }
      } },
      { id: 'fairy lights', kind: 'duck', w: 200, up: 190, rim: '#2c3c78', box: [-0.42, 0.42, 0.8, 1.3], paint(P, low) {
        for (const x of [-84, 84]) { rect(P, x - 4, -172, 8, 176, '#3c2c44'); rect(P, x - 4, -172, 3, 176, '#7a6480'); B.oval(P, x, -174, 9, 5, '#ffffff'); }
        const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 10 - 1; pts.push([u * 84, -low - 20 - (146 - low) * u * u]); } B.line(P, pts, 2.6, '#1c3a3a');
        const c = ['#ff5a6a', '#ffd04a', '#6af0b0', '#7ac8ff', '#ff8ae0']; for (let i = 1; i < 10; i++) { const [x, y] = pts[i * 2]; B.oval(P, x, y + 9, 6, 8, c[i % 5]); B.oval(P, x - 1.4, y + 7, 2.4, 3.2, '#ffffff'); P.light(x, y + 9, 24, c[i % 5], 0.8); }
      } }
    ]
  };

  /* ---------- Painting them ---------- */

  // A soft edge of light or shade all around, so that nothing melts into the scenery
  function edge(P, c, o) {
    const g = P.ctx, k = P.k;
    if (!c) return;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.globalAlpha = 1;
    g.shadowColor = css(c, 1); g.shadowBlur = Math.max(2, 7 * k * 2); g.drawImage(P.canvas, 0, 0); g.shadowBlur = Math.max(1, 2.4 * k * 2); g.drawImage(P.canvas, 0, 0); g.restore();
  }

  function* bake(world) {
    const { S, view, id } = world, out = world.things = [];
    for (const def of THINGS[id] || THINGS['clear-sky']) {
      const n = def.frames || 1, pics = [], tone = S.rand() < 0.5;
      for (let i = 0; i < n; i++) {
        const P = new Sheet(view, def.w, def.up, def.down || 12, S.rand, false);
        P.tone = tone; def.paint(P, view.low, i / n); edge(P, def.rim);
        P.ctx.getImageData(0, 0, 1, 1); yield;
        yield* P.print({ fill: 0.92, ink: 1.14, rough: 0.07, ramp: 'soft' }, S.atlas);
        // The bright seam is light, not letters
        for (let q = 0, f = P.fb; q < f.n; q++) { const full = Math.min(f.cov[q], f.lov[q]); if (full < 0.98) f.ia[q] *= 0.18 + 0.5 * full * full; }
        pics.push(P);
      }
      out.push({ def, pics });
    }
  }

  // The weather's light falls on them too, but they stay easier to see than the scenery
  const TINT = [1, 1, 1];
  function draw(fb, world, thing, x, y, t, alpha) {
    const { def, pics } = thing.art, P = pics[def.frames ? Math.floor(t * def.rate + thing.seed * 7) % def.frames : 0], s = P.fb, k = P.k;
    const bob = def.bob ? Math.sin(t * 2.1 + thing.seed * 9) * def.bob * k / fb.aspect : 0;
    const x0 = Math.round(x - P.cols / 2), y0 = Math.round(y + bob) - P.top, T = world.tint, a = alpha === undefined ? 1 : alpha;
    for (let i = 0; i < 3; i++) TINT[i] = 0.45 + 0.55 * T[i];
    for (let r = Math.max(0, -y0), r1 = Math.min(P.rows, fb.rows - y0); r < r1; r++) {
      if (!P.used[r]) continue;
      for (let c = Math.max(0, -x0), c1 = Math.min(P.cols, fb.cols - x0), q = r * P.cols + c, d = (r + y0) * fb.cols + x0 + c; c < c1; c++, q++, d++) {
        const u = s.cov[q] * a, v = s.lov[q] * a, g = s.gl[q];
        if (u > 0.004 || v > 0.004) fb.halves(d, s.br[q] * TINT[0], s.bg[q] * TINT[1], s.bb[q] * TINT[2], u, s.lr[q] * TINT[0], s.lg[q] * TINT[1], s.lb[q] * TINT[2], v);
        if (g && s.ia[q] * a > 0.02) fb.ink(d, g, s.ir[q] * TINT[0], s.ig[q] * TINT[1], s.ib[q] * TINT[2], s.ia[q] * a, s.glow[q] / Math.max(0.05, s.ia[q]), 0);
      }
    }
    for (const l of P.lights) halo(fb, x + l.x * k, y + bob + l.y * k / fb.aspect, l.r * k, l.c, l.p * 0.4 * a);
  }

  /* ---------- Hearts: a real one, turning ---------- */

  const TURNS = 10;
  function hearts(S, view) {
    const mesh = Geo.heart(18), make = (size, color, rim) => Array.from({ length: TURNS }, (_, i) => {
      const w = Math.ceil(size * 2.9), h = Math.ceil(size * 2.9 / S.aspect), sub = new SubBuffer(w, h, S.atlas), fb = new FrameBuffer(w, h, S.atlas);
      Geo.draw(sub, mesh, { x: w / 2, y: h * S.aspect / 2, scale: size, rot: Geo.rot(0.08, Math.sin(i / TURNS * TAU) * 0.95, 0), color, light: [-0.5, -0.8, 0.8], ambient: 0.5, rim: 0.9, rimColor: rim, spec: 0.6 });
      sub.resolve(fb, 0, 0, { ramp: 'petal', fill: 0.95, ink: 1.15, glow: 0.22, grain: 0.05 });
      return fb;
    });
    const s = Math.max(2.5, view.scale * 0.1);
    return { small: make(s, [1, 0.24, 0.46], [1, 0.8, 0.86]), big: make(s * 1.75, [1, 0.36, 0.44], [1, 0.92, 0.62]), size: s };
  }
  function drawHeart(fb, set, h, x, y, t) {
    const list = h.big ? set.big : set.small, f = list[Math.floor((t * 0.55 + h.seed) * TURNS) % TURNS], s = h.big ? set.size * 1.75 : set.size;
    halo(fb, x, y, s * 2.7, h.big ? [1, 0.75, 0.5] : [1, 0.5, 0.65], 0.32);
    fb.blit(f, x - f.cols / 2, y - f.rows / 2);
  }

  /* ---------- The course ----------
     Lays out the way ahead while she runs. Distances are heights; gaps are
     thought of in seconds and turned into distance at the speed she runs, so
     there is the same time to react at every speed and on every screen.

       after a jump or a duck, the same again    1.55 s at least
       a jump next to a duck                     1.95 s at least
       after 3 to 5 of them                      a quiet stretch, only hearts   */

  const GAP = { same: 1.55, other: 1.95 };

  class Course {
    // body: how tall the runner is, in heights
    constructor(rand, body) { this.R = rand; this.body = body; this.list = []; this.at = 0; this.last = null; this.count = 0; this.left = 3; this.hold = false; this.sinceBig = 0; this.bag = []; this.lesson = null; }
    between(a, b) { return a + (b - a) * this.R(); }
    heart(x, lift, big) { this.list.push({ heart: true, x, y: 0.62 * this.body + lift, big: !!big, seed: this.R(), taken: 0 }); }

    // Each kind of thing comes once before any comes again
    pick(things, kind) {
      const fits = this.bag.filter(a => things.includes(a) && (!kind || a.def.kind === kind));
      if (!fits.length) { this.bag = this.bag.filter(a => things.includes(a)).concat(things.filter(a => !kind || a.def.kind === kind)); return this.pick(things, kind); }
      const a = fits[this.R() * fits.length | 0]; this.bag.splice(this.bag.indexOf(a), 1);
      return a;
    }

    block(x, art, v) {
      const jump = art.def.kind === 'jump', t = { x, art, box: art.def.box, seed: this.R(), jump, passed: false, off: 0 };
      this.list.push(t);
      const q = this.R();
      if (jump && q < 0.7) { const d = v * 0.17; this.heart(x - d, 0.58); this.heart(x, 0.84); this.heart(x + d, 0.58); }
      else if (!jump && q < 0.6) for (let i = 0; i < 3; i++) this.heart(x + v * (0.55 + i * 0.15), 0);
      return t;
    }

    // Only hearts for a while. Returns how long it is
    rest(x, v) {
      const q = this.R(), n = 5 + this.R() * 4 | 0;
      this.sinceBig++;
      if (this.sinceBig > 2 && this.R() < 0.55) { this.sinceBig = 0; for (let i = 0; i < 3; i++) this.heart(x + v * 0.17 * i, 0); this.heart(x + v * 1.25, 1.02, true); return v * 2.2; }
      if (q < 0.4) { for (let i = 0; i < n; i++) this.heart(x + v * 0.17 * i, 0.1 * Math.sin(i * 0.9)); return v * 0.17 * n; }
      if (q < 0.75) { for (let i = 0; i < 5; i++) this.heart(x + v * 0.15 * i, [0.32, 0.68, 0.84, 0.68, 0.32][i]); return v * 0.75; }
      for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) this.heart(x + v * (j * 1.25 + 0.15 * i), [0.5, 0.8, 0.5][i]);
      return v * 1.7;
    }

    /* dist: where she is. far: how far she can see. v: heights a second.
       things: what this weather has. slack: 1, more in the calm setting */
    fill(dist, far, v, things, slack) {
      if (this.at < dist + 1) this.at = dist + 1;
      while (this.at < dist + far + 0.6) {
        if (this.lesson) { if (!this.teach(dist, far, v, things)) return; continue; }
        if (this.hold || this.left <= 0) {
          this.at += v * this.between(0.9, 1.5) * slack; this.at += this.rest(this.at, v); this.at += v * this.between(0.7, 1.4);
          if (!this.hold) { this.left = 3 + this.R() * 3 | 0; this.last = null; this.at += v * 0.7; }
          continue;
        }
        const kind = this.R() < (this.last === 'jump' ? 0.46 : 0.66) ? 'jump' : 'duck', art = this.pick(things, kind);
        const gap = (this.last ? this.last === kind ? GAP.same : GAP.other : 1.5) + Math.pow(this.R(), 1.6) * 1.5;
        this.at += v * gap * slack + (art.def.box[1] - art.def.box[0]) / 2;
        this.block(this.at, art, v); this.at += (art.def.box[1] - art.def.box[0]) / 2; this.last = kind; this.left--;
      }
    }

    // The very first time: one to jump over, one to duck under, with room around them
    teach(dist, far, v, things) {
      const L = this.lesson;
      if (L.step === 0) { for (let i = 0; i < 4; i++) this.heart(this.at + v * (1 + 0.17 * i), 0); this.at += v * 3.4; L.jump = this.block(this.at, this.pick(things, 'jump'), v); L.step = 1; this.at += v * 3.6; return true; }
      if (L.step === 1) { L.duck = this.block(this.at, this.pick(things, 'duck'), v); L.step = 2; this.at += v * 2.4; this.lesson = null; this.last = null; this.left = 0; return true; }
      return true;
    }

    // Forget what lies behind
    tidy(dist, back) { let n = 0; for (const t of this.list) if (t.x > dist - back && !(t.heart && t.taken > 0.4)) this.list[n++] = t; this.list.length = n; }
    get clear() { return !this.list.some(t => !t.heart); }
  }

  WOL.RunnerThings = { THINGS, bake, draw, hearts, drawHeart, Course, GAP };
})(window);
