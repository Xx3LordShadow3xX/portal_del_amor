/* ========================================
   PARQUÉS / GUESTS
   Those who come when there are not enough animals in the house yet: the snowman, the bird of the cherry trees, the frog
   of the lake and the chigüiro. Painted like the food of the kitchen, and written in characters.

     ParquesGuests.ALL[id]     { name, art }          ParquesGuests.order
     const it = ParquesGuests.place(S, id, x, y, scale, dir, lit)    dir 1: it looks to the right. y: the ground
     it.update(dt)   it.draw(fb)   it.hop(power)   it.gaze(-1 | 0 | 1)   it.anchor('head') -> { x, y } in cells
   ======================================== */

const ParquesGuests = (function () {
  const N = { order: ['rana', 'pajarita', 'chiguiro', 'muneco'], ALL: { rana: { name: 'La rana del lago', art: 'pq-rana', w: 0.43 }, pajarita: { name: 'La pajarita del cerezo', art: 'pq-pajarita', w: 0.4 }, chiguiro: { name: 'El chigüiro', art: 'pq-chiguiro', w: 0.56 }, muneco: { name: 'El muñeco de nieve', art: 'pq-muneco', w: 0.45 } } }, D = KitchenArt.define, TAU = Math.PI * 2;
  // Eyes that can close and look about: b 1 = closed, g -1..1 to where
  const eye = (B, x, y, r, o, white, ring) => { if (o.b) { B.line([[x - r, y], [x, y + r * 0.8, x + r, y]], r * 0.42, '#2a1626'); return; } if (ring) B.oval(x, y, r * 1.24, r * 1.24, ring); B.oval(x, y, r, r * 1.05, white || '#ffffff'); const g = (o.g || 0) * r * 0.24; B.oval(x + g, y + r * 0.08, r * 0.72, r * 0.8, '#2a1626').oval(x + g - r * 0.24, y - r * 0.26, r * 0.27, r * 0.29, '#ffffff').oval(x + g + r * 0.22, y + r * 0.34, r * 0.13, r * 0.13, '#ffe0c0'); }, blush = (B, x, y, r) => B.oval(x, y, r, r * 0.62, 'rgba(255,110,130,.5)');
  D('pq-rana', 260, 250, (c, o, B) => {
    B.shade(132, 230, 112, 16, 0.4); const G = ['#1f5a3a', '#58ac54', '#c8f08a']; for (const d of [-1, 1]) { B.ball(130 + d * 72, 186, 44, 40, G, d * 0.35); B.ball(130 + d * 84, 224, 36, 12, ['#2a6a3e', '#6cba58', '#d0f49a']); for (let i = -1; i < 2; i++) B.oval(130 + d * 100 + i * 12, 228, 8, 6, '#8ed06a'); }
    B.ball(130, 166, 74, 66, G); B.ball(130, 182, 52, 46, ['#c8c078', '#f4efb4', '#ffffe4']); for (const d of [-1, 1]) { B.line([[130 + d * 50, 168], [130 + d * 56, 202, 130 + d * 30, 218]], 19, '#3f8f48').line([[130 + d * 49, 168], [130 + d * 54, 200, 130 + d * 31, 215]], 10, '#7cc862'); B.oval(130 + d * 27, 220, 15, 9, '#8ed06a'); }
    B.ball(130, 106, 80, 52, G); for (const d of [-1, 1]) { B.ball(130 + d * 44, 64, 31, 30, G); eye(B, 130 + d * 44, 63, 20, o, '#fff6c8'); blush(B, 130 + d * 60, 116, 14); } B.line([[84, 114], [130, 144, 176, 114]], 6, '#1c4a34'); B.oval(120, 92, 3.4, 2.4, '#1c4a34').oval(140, 92, 3.4, 2.4, '#1c4a34'); B.dots(8, 5, (i, a, b) => B.oval(76 + a * 108, 80 + b * 14, 4 + b * 3, 3 + b * 2, 'rgba(30,96,58,.45)'));
    // A leaf of the lake for a hat, with its flower
    B.path([[66, 44], [70, 22, 130, 18], [192, 22, 196, 44], [130, 60, 66, 44]], '#2c7048').path([[70, 40], [78, 22, 130, 20], [182, 22, 190, 40], [130, 52, 70, 40]], '#5cae62'); for (const x of [-40, -14, 14, 40]) B.line([[130, 24], [130 + x, 46]], 2.6, '#a4dc84'); for (let a = 0; a < 5; a++) B.oval(158 + Math.cos(a * 0.7 + 3.5) * 15, 20 + Math.sin(a * 0.7 + 3.5) * 13, 7, 14, a & 1 ? '#ff9cc0' : '#ffd8e8', a * 0.7 - 1.2); B.oval(158, 20, 7, 5, '#ffd76a');
  });
  D('pq-pajarita', 260, 270, (c, o, B) => {
    B.shade(130, 252, 88, 14, 0.4); for (const d of [-1, 1]) { B.line([[130 + d * 26, 224], [130 + d * 28, 246]], 7, '#d87a2c'); for (let i = -1; i < 2; i++) B.line([[130 + d * 28, 246], [130 + d * 28 + i * 13, 254]], 6, '#f0a040'); } B.path([[54, 176], [6, 178, 2, 146], [22, 156, 40, 148], [24, 136, 26, 122], [52, 138, 76, 140]], '#a8385e').path([[58, 170], [20, 170, 12, 154], [30, 158, 48, 152]], '#e87898');
    B.ball(136, 162, 88, 82, ['#a83a64', '#f088a8', '#ffd8e2']); B.ball(150, 184, 58, 54, ['#e8b8b0', '#fff0e8', '#ffffff']); B.ball(136, 92, 64, 58, ['#a83a64', '#f088a8', '#ffd8e2']); B.path([[76, 150], [58, 206, 98, 222], [130, 216, 128, 176], [118, 148, 76, 150]], B.linear(70, 150, 124, 222, '#e06a90', '#8a2c54')); for (let i = 0; i < 3; i++) B.line([[84 + i * 13, 178 + i * 2], [88 + i * 12, 202, 100 + i * 9, 208 - i * 4]], 5, '#ffb4c8');
    for (const x of [122, 176]) { eye(B, x, 88, 14, o); } blush(B, 104, 108, 13); blush(B, 190, 108, 11); B.path([[142, 98], [164, 96], [156, 124]], '#f0962c').path([[144, 99], [162, 97], [153, 108]], '#ffd46a');
    B.path([[120, 40], [106, 6, 126, 10], [132, 20, 136, 36]], '#c84a74').path([[132, 38], [138, 2, 154, 14], [150, 26, 144, 40]], '#f088a8'); for (let a = 0; a < 5; a++) B.oval(98 + Math.cos(a * TAU / 5 - 1.5) * 12, 48 + Math.sin(a * TAU / 5 - 1.5) * 12, 9.500, 9, a & 1 ? '#fff0f6' : '#ffd8e6'); B.oval(98, 48, 5.500, 5.500, '#e0507a'); B.dots(7, 3, (i, a, b) => B.path([[128 + a * 48, 168 + b * 44], [134 + a * 48, 176 + b * 44, 140 + a * 48, 168 + b * 44]], 'rgba(220,150,150,.5)'));
  });
  D('pq-chiguiro', 330, 260, (c, o, B) => {
    B.shade(160, 240, 142, 16, 0.4); const F = ['#5c3420', '#a8703e', '#e8b878']; B.ball(130, 164, 112, 76, F); B.ball(76, 210, 44, 30, F); B.oval(64, 234, 30, 9, '#4a2a22'); for (const x of [178, 214]) { B.box(x - 15, 178, 31, 58, 13, F); B.oval(x + 3, 235, 20, 8, '#4a2a22'); }
    B.dots(70, 8, (i, a, b, d) => { const x = 40 + a * 176, y = 104 + b * 116; if ((x - 130) ** 2 / 11200 + (y - 164) ** 2 / 5000 < 1) B.line([[x, y], [x - 9, y + 7]], 2.6, d > 0.5 ? 'rgba(255,222,166,.5)' : 'rgba(84,42,24,.45)'); });
    B.path([[158, 62], [196, 26, 252, 44], [306, 58, 312, 104], [314, 142, 268, 148], [204, 158, 168, 130], [146, 100, 158, 62]], B.linear(170, 34, 290, 150, '#eec08a', '#b0763f', '#6a3e26')); B.path([[262, 66], [306, 72, 311, 104], [310, 136, 272, 142], [252, 110, 262, 66]], '#8a5636'); B.oval(290, 80, 7, 5, '#2a1626', 0.5).oval(303, 90, 5, 4.500, '#2a1626', 0.5); B.line([[304, 116], [284, 128, 262, 120]], 5, '#4a2a22');
    for (const [x, y] of [[172, 48], [200, 36]]) B.ball(x, y, 15, 17, ['#5c3420', '#96603a', '#d8a068']).oval(x + 1, y + 3, 7, 9, '#5c3420'); eye(B, 222, 76, 13, o, '#fff4dc', '#6a3e26'); blush(B, 236, 108, 15);
    // An orange on its head, as it should be, and a scarf
    B.path([[158, 134], [200, 164, 262, 148], [266, 166, 250, 172], [196, 184, 152, 156]], '#3f78cf').path([[176, 160], [198, 168], [186, 216], [164, 208]], '#2c58a8'); for (let i = 0; i < 4; i++) B.line([[180 + i * 21, 154 + i * 3], [176 + i * 22, 170 + i]], 6, '#ffe8b8'); B.ball(232, 28, 25, 23, ['#c0601a', '#f8982c', '#ffe09a']); B.line([[232, 7], [234, 2]], 5, '#5a7a30'); B.path([[234, 7], [252, -4, 264, 6], [250, 16, 234, 7]], '#6aa84e');
  });
  D('pq-muneco', 260, 300, (c, o, B) => {
    B.shade(130, 282, 104, 16, 0.4); const W = ['#8a9ad0', '#e8eefc', '#ffffff']; B.ball(130, 214, 96, 74, W); B.line([[54, 178], [22, 156, 12, 128]], 8, '#5a3626').line([[24, 152], [6, 150]], 5, '#5a3626').line([[206, 178], [238, 160, 250, 132]], 8, '#5a3626').line([[240, 154], [256, 152]], 5, '#5a3626'); B.ball(130, 108, 66, 60, W);
    for (const y of [196, 222, 248]) B.ball(134, y, 7.500, 7.500, ['#1c1424', '#4a3a54', '#a898b8']); for (const x of [104, 154]) eye(B, x, 100, 11, o, '#ffffff'); blush(B, 86, 122, 13); blush(B, 176, 122, 13); B.path([[128, 108], [186, 118], [130, 126]], '#e8762c').path([[129, 109], [178, 117], [130, 117]], '#ffb060'); B.line([[104, 134], [128, 150, 152, 136]], 5, '#3a2438');
    B.path([[74, 146], [130, 176, 188, 146], [194, 166, 184, 172], [130, 196, 76, 172]], '#c83a56').path([[86, 166], [116, 178], [104, 236], [76, 228]], '#a82c48'); for (let i = 0; i < 4; i++) B.line([[92 + i * 26, 158 + (i % 3 ? 8 : 0)], [90 + i * 26, 174 + (i % 3 ? 8 : 0)]], 7, '#ffe0c8'); for (let i = 0; i < 4; i++) B.line([[80 + i * 8, 228 + i * 2], [78 + i * 8, 242 + i * 2]], 4, '#e87088');
    B.path([[76, 62], [184, 62], [178, 78], [82, 78]], '#2a1c3c').path([[92, 14], [168, 14], [174, 64], [86, 64]], B.linear(90, 14, 174, 64, '#7a64a0', '#4a3868', '#22162e')); B.box(88, 48, 85, 15, 2, '#d8486a'); for (let a = 0; a < 5; a++) B.oval(158 + Math.cos(a * TAU / 5) * 8, 52 + Math.sin(a * TAU / 5) * 8, 6, 6, '#ffd8e8'); B.oval(158, 52, 4, 4, '#ffd76a');
  });
  class Guest {
    constructor(S, id, x, y, scale, dir, lit) { const g = N.ALL[id] || N.ALL.rana; Object.assign(this, { S, id, name: g.name, art: g.art, x, y, dir, lit, w: g.w * scale, t: Math.random() * 9, blink: 2 + Math.random() * 3, b: 0, g: 0.8, h: 0, v: 0, busy: false }); const [aw, ah] = KitchenArt.size(g.art); this.tall = this.w * ah / aw; }
    update(dt) { this.t += dt; if ((this.blink -= dt) < 0) { this.b = this.b ? 0 : 1; this.blink = this.b ? 0.13 : Math.random() < 0.18 ? 0.16 : 2.2 + Math.random() * 3.6; } if (this.h > 0 || this.v) { this.v -= 90 * dt; this.h += this.v * dt; if (this.h <= 0) { this.h = 0; this.v = 0; } } }
    hop(p) { if (!this.h) this.v = 26 * (p || 1); } gaze(g) { this.g = g; }
    draw(fb) { const o = {}; if (this.b) o.b = 1; if (this.g) o.g = this.g; if (this.dir < 0) o.flip = 1; const s = ParquesPicnic.sprite(this.S, this.dir < 0 ? this.art + '-l' : this.art, this.w, o); ParquesPicnic.stamp(fb, s, this.x, this.y - this.h, this.lit, 0.1); }
    anchor() { return { x: this.x, y: (this.y - this.tall * 0.75 - this.h) / this.S.aspect }; }
  }
  // The same ones looking to the left
  for (const g of Object.values(N.ALL)) { const [w, h] = KitchenArt.size(g.art); D(g.art + '-l', w, h, (c, o) => { c.translate(w, 0); c.scale(-1, 1); KitchenArt.draw(c, g.art, o); }); }
  N.place = (S, id, x, y, scale, dir, lit) => new Guest(S, id, x, y, scale, dir, lit);
  return N;
})();
