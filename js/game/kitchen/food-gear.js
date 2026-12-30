/* ========================================
   KITCHEN / MORE THINGS ON THE TABLE
   What her hands hold, and what the food comes out of: the knife from above, bowls with something in
   them, the press, the squeezer, the grater, the piping bag. The brushes: food.js.
   Looks that a recipe may ask for (js/data/recipes.js):
     dip      { of: 'smooth' 'meat' 'crumbs' 'rice' 'hogao', color, level }     a small bowl with that in it
     lump     { k: 0 a piece of dough, 1 a ball, color }          ring     { k: 0 a strip, 1 a ring, color }
     rolling  { k: 0..1 how far, out, skin, fill }                cone     { k: 0..1 }
     onion-slab { done }    squeezer { k: 0..1 shut, dry }        cupful   { level, color }
   ======================================== */

(function () {
  const D = KitchenArt.define, mix = KitchenArt.mix, TAU = Math.PI * 2, STEEL = ['#565b6c', '#a9b1c2', '#f2f6fb'], WOOD = ['#6e3f22', '#b97b45', '#e6b377'], NORI = ['#0e1c18', '#23402f', '#4c6e56'];

  /* ---------- The knife ----------
     Drawn once from the side, tip to the front: l runs from the heel (0) to the tip (300) and back to the end of
     the handle (-192), h from the edge (0) up to the back (64). LAY says how that lies in the picture:
       up 0   flat on the table, pointing away from her        up 1   in her hand, upright, seen a little from the left
     KitchenArt.SLANT: so much to the left for each step away from her. The same slant is in what it cuts (steps.js, chop) */

  const HANDLE = N => ({ madera: ['#3a1a10', '#84452a', '#cf8f5a'], cerezo: ['#a83a5c', '#ff9fb8', '#ffe4ec'], noche: ['#1c2048', '#3d4a94', '#93a4e8'], girasol: ['#8a5a10', '#f2ac24', '#ffe9a0'], menta: ['#2f7a62', '#8fd8bc', '#e4fff4'], oro: ['#7a4a10', '#d9a43c', '#fff0b0'] })[N] || ['#3a1a10', '#84452a', '#cf8f5a'];
  // Back, face, edge
  const BLADE = N => ({ cerezo: ['#8c6a84', '#dcc2d2', '#fff4f8'], noche: ['#23284e', '#5c6aa6', '#dfe6ff'], girasol: ['#7a7264', '#d6cfbc', '#fffbe8'], menta: ['#5c7f7a', '#bcd9d2', '#f4fffb'], oro: ['#8a5c18', '#e6b84c', '#fff6cc'] })[N] || ['#59627a', '#b9c2d2', '#ffffff'];
  KitchenArt.KNIVES = ['madera', 'cerezo', 'noche', 'girasol', 'menta', 'oro']; const SLANT = KitchenArt.SLANT = 0.8;
  function flower(B, x, y, r, col, eye, n) { for (let i = 0; i < n; i++) { const f = i / n * TAU + 0.3; B.oval(x + Math.cos(f) * r, y + Math.sin(f) * r, r * 0.72, r * 0.5, col, f); } B.oval(x, y, r * 0.5, r * 0.5, eye); }
  const MARK = {
    cerezo: B => { flower(B, 44, 40, 11, '#ff7fa4', '#fff0b8', 5); flower(B, 78, 47, 7, '#ff9fb8', '#fff0b8', 5); }, noche: B => { for (const [x, y, r] of [[34, 46, 5], [62, 34, 3.4], [88, 50, 4.4], [118, 40, 3], [146, 51, 3.6]]) { B.oval(x, y, r * 1.7, r * 0.5, '#fff3b8'); B.oval(x, y, r * 0.5, r * 1.7, '#fff3b8'); } },
    girasol: B => flower(B, 48, 40, 13, '#f2ac24', '#6a3a14', 9), menta: B => { B.path([[28, 34], [48, 58, 74, 42], [52, 24, 28, 34]], '#4fae8c'); B.line([[32, 36], [68, 42]], 2.5, '#e4fff4'); }, oro: B => { B.oval(42, 46, 9, 8, '#c22c48').oval(56, 46, 9, 8, '#c22c48'); B.path([[34, 43], [64, 43], [49, 24]], '#c22c48'); }
  };
  const EDGE = [[4, 0], [130, -3], [248, -2, 304, 48]], SHAPE = [...EDGE, [262, 64, 190, 66], [0, 68]];
  function knife(c, B, look) {
    const h = HANDLE(look), [dark, face, light] = BLADE(look);
    B.path(SHAPE, B.linear(0, 66, 0, 0, dark, face, mix(face, light, 0.35), light)); c.save(); c.beginPath(); c.moveTo(4, 0); c.lineTo(130, -3); c.quadraticCurveTo(248, -2, 304, 48); c.quadraticCurveTo(262, 64, 190, 66); c.lineTo(0, 68); c.clip();
    // Light runs across the steel, the ground edge is bright, the back is dark
    for (const [x, w, k] of [[96, 34, 0.42], [142, 11, 0.5], [232, 22, 0.34]]) B.path([[x, 0], [x + w, 0], [x + w + 34, 66], [x + 34, 66]], 'rgba(255,255,255,' + k + ')'); B.path([[4, -4], [130, -4], [250, -4, 308, 48], [240, 13, 130, 11], [4, 13]], light); B.line([[4, 14], [130, 12], [236, 13, 298, 48]], 2.5, mix(dark, face, 0.45)); if (MARK[look]) MARK[look](B); c.restore(); B.line([[0, 67], [190, 65], [262, 63, 303, 48]], 4, mix(dark, '#10101c', 0.35)); B.line([[2, 64], [4, 2]], 3, dark);
    // Handle: a neck of steel, wood that fits the hand, three rivets
    c.save(); c.translate(0, -5); c.scale(1.24, 1.13); B.path([[-128, 12], [-156, 10, -154, 34], [-152, 62, -126, 60], [-84, 54, -44, 60], [-14, 64], [-14, 22], [-50, 24, -86, 20]], B.linear(0, 64, 0, 14, h[2], h[1], h[1], h[0])); B.line([[-138, 54], [-84, 49, -22, 57]], 4, mix(h[2], '#ffffff', 0.35)); for (const x of [-36, -76, -116]) { B.oval(x, 37, 6, 6, h[0]); B.oval(x - 1, 38, 4, 4, '#ffeec4'); } c.restore();
    B.path([[-20, 19], [4, 8], [4, 66], [-20, 65]], B.linear(0, 66, 0, 10, '#f4f7fc', '#aab3c6', '#5a6278')); B.line([[-8, 60], [-8, 20]], 3, 'rgba(255,255,255,.7)');
  }
  const flat = [-0.1, -0.84, 0.86, -0.08], held = [-0.98 * SLANT / Math.hypot(1, SLANT), -0.98 / Math.hypot(1, SLANT), 0, -1.66];
  // The middle of the picture is the edge, half way along the blade
  D('chef', 480, 660, (c, o, B) => { const u = o.up || 0, m = flat.map((v, i) => v + (held[i] - v) * u); c.transform(m[0], m[1], m[2], m[3], 240 - 150 * m[0], 330 - 150 * m[1]); knife(c, B, o.look || KitchenArt.knife); });
  // For the shelf: upright, all of it
  D('chef-shelf', 130, 480, (c, o, B) => { c.transform(0, -1, 1.35, 0, 22, 312); knife(c, B, o.look || KitchenArt.knife); });

  /* ---------- Bowls and boxes that hold what goes on ---------- */

  function stuff(B, o, x, y, rx, ry) {
    const k = o.color || '#c8362a', d = mix(k, '#3a1410', 0.35), l = mix(k, '#ffffff', 0.5); B.inside(x, y, rx, ry, () => {
      B.oval(x, y, rx, ry, B.linear(x - rx, y - ry, x + rx, y + ry, l, k, mix(k, d, 0.6)));
      if (o.of === 'meat') B.dots(46, 5, (i, a, b, e) => { const f = a * TAU, r = Math.sqrt(b); B.oval(x + Math.cos(f) * rx * r, y + Math.sin(f) * ry * r, 6 + e * 7, 4 + e * 4, ['#5a2614', '#8a4426', '#e2543c', '#a85a34'][i & 3], e * 3); });
      else if (o.of === 'crumbs') B.dots(90, 7, (i, a, b, e) => { const f = a * TAU, r = Math.sqrt(b); B.oval(x + Math.cos(f) * rx * r, y + Math.sin(f) * ry * r, 3 + e * 5, 2 + e * 3, i % 3 ? mix(k, '#ffffff', e * 0.45) : d, e * 3); });
      else if (o.of === 'rice') B.dots(110, 9, (i, a, b, e) => { const f = a * TAU, r = Math.sqrt(b); B.oval(x + Math.cos(f) * rx * r, y + Math.sin(f) * ry * r, 6, 2.8, i % 3 ? '#ffffff' : '#c4b4a4', e * 3); });
      else if (o.of === 'hogao') B.dots(50, 8, (i, a, b, e) => { const f = a * TAU, r = Math.sqrt(b); B.oval(x + Math.cos(f) * rx * r, y + Math.sin(f) * ry * r, 7, 5, ['#f0604e', '#8fcf5c', '#ffd98a', '#c8301f'][i & 3], e * 3); });
      else B.line([[x - rx * 0.6, y - ry * 0.1], [x - rx * 0.1, y - ry * 0.7, x + rx * 0.4, y - ry * 0.1], [x + rx * 0.5, y + ry * 0.4, x, y + ry * 0.3]], 5, l);
    });
  }
  D('dip', 200, 150, (c, o, B) => {
    const v = o.level === undefined ? 1 : o.level; B.shade(100, 138, 84, 12, 0.5); B.path([[10, 46], [190, 46], [172, 120], [150, 142, 100, 142], [50, 142, 28, 120]], B.linear(10, 40, 190, 140, '#ffffff', '#dfe8f4', '#93a8c8')); for (let i = 0; i < 7; i++) B.oval(36 + i * 21, 96 + Math.abs(i - 3) * -2, 6, 6, i & 1 ? '#5f88c8' : '#d8587a'); B.oval(100, 46, 91, 32, '#f8fbff').oval(100, 48, 80, 26, '#7d92b4');
    if (v > 0.03) { if (o.of === 'rice' || o.of === 'crumbs') B.ball(100, 48 - 12 * v, 64, 12 + 18 * v, [mix(o.color, '#5a2a18', o.of === 'rice' ? 0.42 : 0.3), o.color, mix(o.color, '#ffffff', 0.5)]); stuff(B, o, 100, 58 - 12 * v - (o.of === 'rice' || o.of === 'crumbs' ? 8 * v : 0), 78 - 14 * (1 - v), 24 - 6 * (1 - v)); }
  });
  // What the spoon carries
  D('load', 90, 60, (c, o, B) => { const k = o.color || '#c8362a'; B.ball(45, 32, 32, 20, [mix(k, '#3a1410', 0.35), k, mix(k, '#ffffff', 0.55)]); if (o.of && o.of !== 'smooth') stuff(B, o, 45, 27, 28, 14); });
  // A small glass for what the lemons give
  D('cupful', 140, 130, (c, o, B) => { const k = o.color || '#e4ee9c'; B.shade(70, 120, 48, 9, 0.45); B.path([[22, 18], [118, 18], [106, 112], [70, 122, 34, 112]], 'rgba(205,230,240,.5)'); if (o.level) { const y = 106 - o.level * 72, w = 37 + (106 - y) * 0.12; B.path([[70 - w, y], [70 + w, y], [102, 108], [70, 117, 38, 108]], B.linear(30, y, 110, 116, mix(k, '#ffffff', 0.5), k, mix(k, '#6a7a20', 0.35))); B.oval(70, y, w, 9, mix(k, '#ffffff', 0.45)); } B.line([[34, 30], [44, 104]], 6, 'rgba(255,255,255,.8)'); c.strokeStyle = 'rgba(244,252,255,.95)'; c.lineWidth = 5; c.beginPath(); c.ellipse(70, 18, 48, 11, 0, 0, TAU); c.stroke(); });

  /* ---------- Tools ---------- */

  D('butter-knife', 90, 300, (c, o, B) => { B.box(32, 8, 28, 130, 13, ['#8c2744', '#d9526f', '#ffb3c2']); B.path([[34, 134], [58, 134], [64, 250], [56, 288, 44, 290], [30, 270, 30, 240]], B.linear(28, 140, 66, 290, '#ffffff', '#d2dae6', '#969fb2')); B.path([[24, 214], [40, 200, 62, 210], [76, 240, 62, 276], [40, 292, 24, 268], [16, 240, 24, 214]], B.linear(18, 200, 74, 290, '#fffbe0', '#f8d86c', '#d99a35')); B.line([[32, 226], [48, 218, 58, 232]], 6, '#fffef0'); });
  // It hangs with its tip down
  D('piping', 130, 230, (c, o, B) => { const k = o.color || '#ff9fb8'; B.path([[18, 40], [30, 10, 66, 26], [98, 8, 112, 40], [106, 130], [76, 192], [54, 192], [24, 130]], B.linear(16, 20, 114, 180, '#ffffff', '#f4ecf0', '#b8a4b4')); B.path([[30, 70], [66, 84, 100, 68], [96, 128], [74, 182], [56, 182], [34, 128]], B.linear(30, 60, 100, 180, mix(k, '#ffffff', 0.5), k, mix(k, '#7a3040', 0.25))); B.line([[28, 44], [66, 58, 104, 42]], 6, '#d8486f'); B.path([[52, 188], [78, 188], [70, 226], [60, 226]], B.linear(52, 188, 78, 226, STEEL[2], STEEL[1], STEEL[0])); });
  D('scoop', 110, 300, (c, o, B) => { B.box(42, 6, 26, 130, 12, ['#8c2744', '#d9526f', '#ffb3c2']); B.line([[55, 134], [55, 214]], 13, STEEL[1]).line([[52, 134], [52, 210]], 4, STEEL[2]); B.ball(55, 246, 44, 42, STEEL); if (o.ball) B.ball(55, 256, 39, 36, [mix(o.color || '#fff2d4', '#a07a50', 0.35), o.color || '#fff2d4', '#ffffff']); else B.oval(55, 254, 33, 28, '#7c8496'); });
  D('tongs', 110, 300, (c, o, B) => { const s = o.shut ? 10 : 26; for (const d of [-1, 1]) { B.line([[55, 16], [55 + d * 30, 130, 55 + d * s, 272]], 13, d < 0 ? STEEL[1] : STEEL[0]).line([[54, 20], [53 + d * 30, 130, 53 + d * s, 262]], 4, STEEL[2]); B.oval(55 + d * s, 276, 11, 15, d < 0 ? '#d8486f' : '#a92d58'); } B.oval(55, 16, 15, 11, STEEL[1]); });
  // Flat and heavy, with a handle on top
  D('press', 280, 230, (c, o, B) => { B.path([[8, 132], [8, 164], [20, 222, 140, 222], [260, 222, 272, 164], [272, 132]], B.linear(8, 130, 272, 210, '#d99a5c', '#a8642f', '#5e3018')); B.oval(140, 132, 132, 56, B.linear(20, 80, 260, 190, '#f6cf98', '#d39a5e', '#a8703c')); c.strokeStyle = 'rgba(110,58,26,.45)'; c.lineWidth = 4; for (const k of [0.82, 0.5]) { c.beginPath(); c.ellipse(140, 132, 132 * k, 56 * k, 0, 0, TAU); c.stroke(); } B.line([[140, 128], [140, 62]], 30, WOOD[0]).line([[135, 126], [135, 62]], 13, WOOD[2]); B.ball(140, 42, 40, 30, WOOD); });
  D('squeezer', 300, 190, (c, o, B) => {
    const k = o.k || 0, G = ['#3f7a1c', '#8ac64a', '#dcf49c'], lift = (1 - k) * 62; B.shade(150, 172, 126, 12, 0.45); B.line([[150, 130], [288, 142]], 20, G[0]).line([[150, 126], [286, 137]], 9, G[2]); B.path([[40, 104], [180, 104], [160, 152], [110, 168, 60, 152]], B.linear(40, 100, 180, 160, G[2], G[1], G[0])); B.oval(110, 104, 70, 24, G[0]).oval(110, 104, 60, 19, '#2f5a18'); for (let i = 0; i < 5; i++) B.oval(82 + i * 14, 152, 3, 3, '#1f4210');
    if (o.in) { B.ball(110, 98 - 6 * (1 - k), 52 - 6 * k, 26 - 12 * k, ['#4f8a2c', '#8ac64a', '#c8ea84']); B.oval(110, 92 - 8 * (1 - k), 40, 8, '#6aa838'); }
    B.path([[42, 98 - lift], [178, 98 - lift], [160, 62 - lift * 0.9], [110, 42 - lift * 0.9, 60, 62 - lift * 0.9]], B.linear(40, 40 - lift, 180, 100 - lift, G[2], G[1], G[0])); B.oval(110, 98 - lift, 68, 15, G[1]); B.line([[164, 84 - lift], [288, 114 - lift * 1.25]], 20, G[0]).line([[164, 79 - lift], [285, 109 - lift * 1.25]], 9, G[2]); B.oval(44, 100 - lift * 0.4, 10, 13, STEEL[1]);
  });
  D('grater', 150, 230, (c, o, B) => { B.shade(75, 218, 60, 11, 0.5); B.path([[36, 40], [114, 40], [138, 214], [12, 214]], B.linear(14, 40, 136, 214, STEEL[2], STEEL[1], STEEL[0])); for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) { const w = 46 + r * 7, x = 75 + (i - 1.5) * w * 0.42 + (r & 1 ? 4 : -4), y = 64 + r * 30; B.oval(x, y, 7.4, 7, '#3f4454').oval(x, y + 6, 6.4, 3, '#ffffff'); } B.line([[46, 38], [48, 8, 75, 8], [102, 8, 104, 38]], 13, '#a92d58').line([[46, 34], [50, 6, 75, 6], [99, 6, 102, 34]], 5, '#ff9fb2'); });

  /* ---------- From the shop on the corner ---------- */

  // Matchstick potatoes
  D('papitas', 150, 200, (c, o, B) => { B.shade(75, 190, 60, 10, 0.5); B.path([[16, 22], [134, 22], [142, 100], [136, 186], [14, 186], [8, 100]], B.linear(10, 20, 140, 186, '#ffe46a', '#f6b81e', '#c87c0c')); for (const y of [22, 180]) B.path([[14, y - 6], [136, y - 6], [138, y + 8], [12, y + 8]], '#d5232c'); B.path([[22, 60], [75, 42, 128, 60], [128, 98], [75, 112, 22, 98]], '#d5232c'); B.dots(17, 4, (i, a, b, d) => B.line([[34 + a * 74, 130 + b * 34], [48 + a * 74, 122 + b * 34 + d * 14]], 6, i & 1 ? '#fff2b4' : '#f0c050')); c.fillStyle = '#ffffff'; c.font = '900 27px sans-serif'; c.textAlign = 'center'; c.fillText('PAPITA', 75, 88); B.line([[24, 32], [18, 100], [24, 172]], 6, 'rgba(255,255,255,.55)'); });
  // Parmesan from the mountains
  D('parmesano', 150, 200, (c, o, B) => { B.shade(75, 190, 60, 10, 0.5); B.path([[16, 22], [134, 22], [140, 100], [136, 186], [14, 186], [10, 100]], B.linear(10, 20, 140, 186, '#ffffff', '#eef4fc', '#b4c4dc')); for (const y of [22, 180]) B.path([[14, y - 6], [136, y - 6], [138, y + 8], [12, y + 8]], '#1f56a8'); B.path([[18, 92], [46, 48], [66, 74], [92, 38], [132, 92]], '#3f7fd0').path([[36, 64], [46, 48], [57, 64], [46, 70]], '#ffffff').path([[78, 58], [92, 38], [108, 60], [92, 66]], '#ffffff'); B.box(14, 92, 122, 36, 5, '#d5232c'); c.fillStyle = '#ffffff'; c.font = '900 25px sans-serif'; c.textAlign = 'center'; c.fillText('ALPACA', 75, 119); B.dots(24, 4, (i, a, b) => B.oval(28 + a * 94, 140 + b * 30, 5, 3, i & 1 ? '#fff0b8' : '#f0cf70', a * 3)); });

  /* ---------- Dough in her hands ---------- */

  D('lump', 120, 100, (c, o, B) => { const k = o.color || '#fff0c8', q = o.k || 0, d = mix(k, '#6a3010', 0.35), l = mix(k, '#ffffff', 0.55); B.shade(60, 86, 42, 9, 0.42); if (q > 0.9) { B.ball(60, 50, 40, 36, [d, k, l]); return; } const p = []; for (let i = 0; i <= 48; i++) { const f = i / 48 * TAU, r = 1 + (1 - q) * (0.1 * Math.sin(f * 3 + 2.6) + 0.06 * Math.sin(f * 5 + 2)); p.push([60 + Math.cos(f) * 42 * r, 52 + Math.sin(f) * (26 + 10 * q) * r]); } B.path(p, B.linear(20, 24, 100, 84, l, k, d)); B.dots(Math.round(9 * (1 - q)), 3, (i, a, b) => B.line([[34 + a * 46, 38 + b * 24], [44 + a * 46, 42 + b * 24]], 4, d)); });
  D('seed', 80, 80, (c, o, B) => { B.shade(40, 68, 26, 6, 0.4); B.ball(40, 40, 28, 28, ['#4a2010', '#9a5a2c', '#e8b47c']); B.line([[26, 30], [36, 20, 48, 24]], 5, '#ffe4c0'); });
  // On the board, under her hands. fold: how far its far edge has come over; push: how far it is pushed away; fine: how smooth it is
  D('kneaded', 420, 300, (c, o, B) => {
    const k = o.color || '#f3dcae', f = o.fold || 0, u = o.push || 0, q = o.fine || 0, d = mix(k, '#6a3414', 0.42), l = mix(k, '#ffffff', 0.55), n = 1 - q, rx = 158 - 22 * f + 6 * u, ry = 74 - 14 * f + 20 * u, y = 172 + 14 * f - 26 * u, h = 26 + 16 * f - 10 * u;
    const edge = (x, y, rx, ry, w) => Array.from({ length: 61 }, (_, i) => { const a = i / 60 * TAU, g = 1 + w * (0.05 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 9 + 2)); return [x + Math.cos(a) * rx * g, y + Math.sin(a) * ry * g]; });
    B.shade(210, y + h + ry * 0.8, rx * 1.06, 20, 0.45); B.path(edge(210, y + h, rx, ry, n), d).path(edge(210, y + h * 0.5, rx * 1.01, ry, n), mix(k, d, 0.5)).path(edge(210, y, rx, ry, n), B.linear(60, y - ry, 350, y + ry, l, k, mix(k, d, 0.45)));
    B.dots(Math.round(26 * n), 11, (i, a, b, e) => { const g = a * TAU, r = Math.sqrt(b) * 0.85; B.oval(210 + Math.cos(g) * rx * r, y + Math.sin(g) * ry * r, 9 + e * 9, 5 + e * 5, i & 1 ? mix(k, d, 0.35) : l, e * 3); });
    // Four fingers were here
    if (u > 0.1) for (let i = 0; i < 8; i++) B.oval(126 + (i % 4) * 22 + (i > 3 ? 90 : 0), y - ry * 0.35 + Math.abs(i % 4 - 1.5) * 5, 9, 13 * u, mix(k, d, 0.5));
    if (f > 0.04) { const top = y - ry, hinge = top + 46 * f, end = hinge + (ry * 1.5) * (f * 2 - 1), a = Math.min(hinge, end), b = Math.max(hinge, end), m = (a + b) / 2, half = Math.max(9, (b - a) / 2); B.path(edge(210, m + 10, rx * (0.92 - 0.06 * f), half + 6, n), 'rgba(70,34,12,.45)'); B.path(edge(210, m, rx * (0.94 - 0.05 * f), half + 6, n), B.linear(60, a, 350, b, mix(l, '#ffffff', 0.3), mix(k, l, 0.35), mix(k, d, 0.35))); B.line([[210 - rx * 0.7, end + (end > hinge ? 2 : -2)], [210, end + (end > hinge ? 9 : -9), 210 + rx * 0.7, end + (end > hinge ? 2 : -2)]], 5, mix(k, d, 0.6)); }
    if (q > 0.4) B.line([[210 - rx * 0.55, y - ry * 0.4], [210 - rx * 0.1, y - ry * 0.75, 210 + rx * 0.35, y - ry * 0.5]], 8, 'rgba(255,255,255,.75)');
  });
  D('ring', 150, 100, (c, o, B) => {
    const k = o.color || '#fff4d4', q = o.k || 0, d = mix(k, '#7a3c10', 0.35), l = mix(k, '#ffffff', 0.6), pts = []; B.shade(75, 84, 56, 9, 0.4); for (let i = 0; i <= 22; i++) { const v = i / 22 - 0.5, f = v * TAU * q * 0.985 + Math.PI / 2, L = 128; if (q < 0.04) pts.push([75 + v * L, 52]); else { const R = L / (TAU * q) * (1 - 0.1 * q); pts.push([75 - Math.cos(f) * R * Math.min(1.9, 1 + q * 0.75), 52 + 21 * q + (Math.sin(f) - 1) * R * (1 - 0.02 * q)]); } }
    for (const [w, col, dy] of [[30, d, 4], [26, k, 0], [9, l, -6]]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y + dy) : c.moveTo(x, y + dy)); c.stroke(); }
  });

  /* ---------- Sushi on its way ---------- */

  // It lies across; its end shows how it turns round itself, and it grows
  D('rolling', 440, 210, (c, o, B) => {
    const k = o.k || 0, r = 24 + 46 * Math.sqrt(k), y = 190 - r, x1 = 392, x0 = 30, out = o.out, fill = o.fill || ['#ff9a7c', '#a8dc62']; B.shade(212, 192, 196, 12, 0.5); B.path([[x0, y - r], [x1, y - r], [x1, y + r], [x0, y + r], [x0 - r * 0.4, y, x0, y - r]], B.linear(0, y - r, 0, y + r, ...(out ? ['#ffffff', '#f6eee4', '#b9aa98'] : ['#6a8c72', '#23402f', '#0a1612']))); if (out) B.dots(60, 5, (i, a, b, d) => B.oval(x0 + 8 + a * (x1 - x0 - 20), y - r * 0.8 + b * r * 1.6, 5, 2.6, o.skin === 'masago' ? i & 1 ? '#ff8a2c' : '#ffb45c' : o.skin ? i % 3 ? '#e2c48c' : '#33241e' : '#d8ccc0', d * 3)); else B.line([[x0 + 6, y - r * 0.55], [x1 - 8, y - r * 0.55]], 5, 'rgba(190,226,196,.4)');
    const rx = r * 0.5, e = (q, col) => B.oval(x1, y, rx * q, r * q, col); e(1, out ? '#ffffff' : '#1c332a'); e(0.88, out ? '#1c332a' : '#ffffff'); if (out) e(0.76, '#ffffff'); c.strokeStyle = '#1c332a'; c.lineWidth = 3.4; c.beginPath(); const turns = 0.5 + 1.6 * k; for (let i = 0; i <= 40; i++) { const f = i / 40 * turns * TAU + 0.6, q = 0.3 + 0.46 * i / 40; if (i) c.lineTo(x1 + Math.cos(f) * rx * q, y + Math.sin(f) * r * q); else c.moveTo(x1 + Math.cos(f) * rx * q, y + Math.sin(f) * r * q); } c.stroke(); fill.forEach((f, i) => B.oval(x1 + (i & 1 ? 3 : -3), y + (i - (fill.length - 1) / 2) * r * 0.3, rx * 0.26, r * 0.19, f));
  });
  // Flat, then one corner comes over, and at the end it is a cone
  D('cone', 190, 210, (c, o, B) => {
    const k = o.k || 0; if (k > 0.95) { B.dish('temaki', 95, 106, 166); return; } B.shade(95 - 20 * k, 194 - 14 * k, 78 - 14 * k, 10, 0.4);
    // The corner goes to x, y; what lies beyond the crease comes over, as with paper
    const x = 172 - 132 * k, y = 188 - 118 * k, mx = (172 + x) / 2, my = (188 + y) / 2, nx = -0.746, ny = -0.666, side = p => (p[0] - mx) * nx + (p[1] - my) * ny, SQ = [[14, 40], [172, 40], [172, 188], [14, 188]];
    const cut = w => { const l = []; SQ.forEach((p, i) => { const q = SQ[(i + 1) % 4], a = side(p) * w, b = side(q) * w; if (a >= 0) l.push(p); if (a * b < 0) { const f = a / (a - b); l.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } }); return l; }, over = p => { const d = side(p); return [p[0] - 2 * d * nx, p[1] - 2 * d * ny]; };
    const rest = k ? cut(1) : SQ; c.save(); c.beginPath(); rest.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.clip(); B.path(SQ, B.linear(14, 40, 172, 188, '#4c6e56', '#1c332a', '#0e1c18')); B.path([[22, 48], [110, 48], [66, 180], [22, 180]], '#ffffff'); B.dots(40, 5, (i, a, b, d) => B.oval(26 + a * 74 * (1 - b * 0.45), 54 + b * 118, 5, 2.6, '#ddd0c2', d * 3)); c.restore();
    B.dish('ebi', 74, 96, 116, -1); B.dish('avocado-slice', 44, 84, 56, 0.8).dish('strip-green', 92, 80, 84, -1.1); if (!k) { B.path([[172, 188], [150, 188], [172, 166]], '#4c6e56'); return; }
    const flap = cut(-1).map(over); B.path(flap.map(([u, v]) => [u + 4, v + 7]), 'rgba(16,6,8,.42)'); B.path(flap, B.linear(x, y, 172, 188, '#8cac90', '#3a6050', '#1a3228')); const e = flap.concat([flap[0]]); B.line(e, 3.4, 'rgba(214,242,218,.5)');
  });
  D('fillet', 150, 90, (c, o, B) => { const q = { salmon: ['#d9582c', '#ff9462', '#ffc9a8', '#ffe4d2'], tuna: ['#8f1a30', '#cf3a50', '#f0808c', '#f4a8b0'], avocado: ['#5f9a34', '#a8dc62', '#e4f7b0', '#dff2b4'], shrimp: ['#e07a5c', '#ffd8c8', '#fff4ee', '#ff8f70'], eel: ['#4a2010', '#8a4a22', '#c98244', '#6a3014'], mango: ['#e08a1c', '#ffb934', '#ffe48c', '#ffd668'] }[o.of || 'salmon']; B.shade(75, 76, 58, 7, 0.35); B.path([[10, 46], [18, 14, 76, 12], [136, 14, 142, 44], [130, 74, 76, 72], [18, 76, 10, 46]], B.linear(12, 12, 140, 76, q[2], q[1], q[0])); for (let i = 0; i < 6; i++) B.line([[32 + i * 18, 20 + Math.abs(i - 2.5) * 2], [40 + i * 18, 42, 30 + i * 18, 66]], 4, q[3]); });
  // The boat, still empty
  D('boat', 460, 300, (c, o, B) => {
    B.shade(230, 280, 208, 16, 0.55); B.line([[230, 6], [230, 120]], 10, '#8a5228'); B.path([[238, 10], [340, 30, 336, 92], [286, 78, 238, 92]], B.linear(238, 10, 340, 92, '#fff6ee', '#ffd9de', '#e8a0ae')); B.path([[276, 54], [266, 40, 256, 48], [252, 60, 276, 74], [298, 60, 296, 48], [286, 40, 276, 54]], '#d8344e');
    B.path([[4, 118], [60, 84, 230, 84], [400, 84, 456, 104], [446, 210, 380, 272], [80, 272], [16, 214, 4, 118]], B.linear(10, 90, 450, 272, '#e6b377', '#b8733c', '#6e3a1c')); B.path([[26, 124], [80, 100, 230, 100], [380, 100, 434, 114], [420, 178, 372, 204], [230, 226, 88, 204], [40, 180, 26, 124]], '#7a4422'); B.path([[38, 130], [90, 110, 230, 110], [372, 110, 422, 122], [406, 170, 362, 192], [230, 210, 96, 192], [52, 172, 38, 130]], B.linear(30, 100, 430, 210, '#ffe2b0', '#efc48a', '#d09a5c')); for (const y of [128, 150, 172, 192]) B.line([[58 + (y - 128) * 0.5, y], [230, y + 9, 402 - (y - 128) * 0.5, y - 3]], 3, 'rgba(110,58,26,.45)'); for (const y of [232, 252]) B.line([[58 + (y - 232), y], [230, y + 18, 402 - (y - 232), y - 2]], 4, 'rgba(80,36,14,.5)');
  });

  /* ---------- For the burger he owes her ---------- */

  // A whole slice of onion, thick as bread
  D('onion-slab', 260, 150, (c, o, B) => { const g = o.done || 0, k = mix(o.pale ? '#fbf9ea' : '#f7e4f2', '#f0c478', g), d = mix(o.pale ? '#bcb88c' : '#b98ab4', '#8a4a18', g), l = mix('#ffffff', '#fff0c8', g); B.shade(130, 132, 116, 14, 0.42); B.path([[14, 62], [14, 92], [24, 134, 130, 134], [236, 134, 246, 92], [246, 62]], B.linear(14, 60, 246, 120, mix(k, d, 0.25), mix(k, d, 0.5), d)); B.oval(130, 62, 116, 46, k); c.lineWidth = 6; for (const [q, col] of [[0.94, l], [0.8, d], [0.72, l], [0.56, d], [0.48, l], [0.32, d], [0.22, l]]) { c.strokeStyle = col; c.beginPath(); c.ellipse(130, 62, 116 * q, 46 * q, 0, 0, TAU); c.stroke(); } if (g > 0.4) for (let i = 0; i < 5; i++) B.line([[54 + i * 38, 32 + Math.abs(i - 2) * 5], [40 + i * 38, 90 - Math.abs(i - 2) * 5]], 6, 'rgba(96,44,14,.6)'); });
  // Paper bag and cup. Its arrow stands on its head
  const arrow = (B, x, y, k) => B.path([[x - 40 * k, y + 26 * k], [x + 6 * k, y + 26 * k], [x + 6 * k, y + 44 * k], [x + 44 * k, y + 14 * k], [x + 6 * k, y - 12 * k], [x + 6 * k, y + 6 * k], [x - 18 * k, y + 6 * k], [x - 18 * k, y - 34 * k], [x - 40 * k, y - 34 * k]], '#f8c81c');
  const brand = (B, x, y, k) => { const c = B.c; arrow(B, x, y, k); c.fillStyle = '#d5232c'; c.textAlign = 'center'; c.font = '900 ' + Math.round(27 * k) + 'px sans-serif'; c.fillText('OUT-N', x, y - 34 * k); c.fillText('IN', x - 2 * k, y + 62 * k); };
  D('out-bag', 170, 220, (c, o, B) => { B.shade(85, 210, 70, 11, 0.5); B.path([[14, 26], [156, 26], [162, 208], [8, 208]], B.linear(10, 20, 160, 208, '#ffffff', '#f7efe2', '#c9b89c')); B.path([[14, 30], [30, 14], [46, 28], [64, 12], [84, 28], [104, 12], [122, 28], [140, 14], [156, 30]], '#fffaf0'); B.path([[132, 30], [156, 28], [162, 208], [140, 208]], 'rgba(150,120,84,.28)'); for (const [x, y] of [[34, 186], [66, 186], [98, 186], [130, 186]]) B.oval(x, y, 5, 5, '#d5232c').path([[x - 2, y + 4], [x + 2, y + 4], [x + 1, y + 14], [x - 1, y + 14]], '#4f8a3a'); brand(B, 78, 100, 1.05); });
  D('out-cup', 120, 220, (c, o, B) => { B.shade(60, 210, 44, 9, 0.5); B.line([[66, 40], [82, 2]], 9, '#d5232c'); B.path([[14, 46], [106, 46], [94, 208], [26, 208]], B.linear(14, 40, 106, 208, '#ffffff', '#f7f1ea', '#c4b8aa')); B.path([[24, 176], [97, 176], [95, 208], [26, 208]], '#d5232c'); B.box(8, 34, 104, 20, 9, ['#b8c4d4', '#eaf0f8', '#ffffff']); brand(B, 56, 116, 0.84); });
  // Whipped cream out of the bag, round and round; berry: with a strawberry on top
  D('swirl', 150, 120, (c, o, B) => { const k = o.k === undefined ? 1 : o.k, C = [o.dark || '#dcc8bc', o.color || '#fff8f0', '#ffffff']; if (!k) return; for (const [y, rx, ry, q] of [[92, 62, 24, 0.05], [66, 46, 20, 0.4], [44, 29, 16, 0.75]]) { const f = Math.min(1, Math.max(0, (k - q) / 0.3)); if (f) { B.ball(75, y, rx * f, ry * f, C); B.line([[75 - rx * f * 0.8, y + 5], [75, y + ry * f * 0.9, 75 + rx * f * 0.8, y - 2]], 4, C[0]); } } if (o.berry) B.dish('strawberry', 75, 24, 46, 0.1); });
  D('ice', 100, 90, (c, o, B) => { B.shade(50, 80, 36, 7, 0.35); B.path([[14, 30], [52, 14], [88, 28], [84, 66], [48, 82], [16, 64]], B.linear(14, 14, 88, 80, '#ffffff', '#cfeaf6', '#8fbcd4')); B.path([[14, 30], [52, 14], [88, 28], [50, 44]], '#f6fdff'); B.line([[50, 44], [48, 82]], 4, '#b4dcec').line([[26, 40], [28, 60]], 5, '#ffffff'); });
  D('pasta-sheet', 230, 120, (c, o, B) => { B.shade(115, 104, 100, 9, 0.35); B.path([[22, 22], [208, 18], [222, 96], [10, 100]], '#c99a4c'); B.path([[22, 16], [60, 10, 115, 16], [170, 22, 208, 12], [222, 88], [170, 98, 115, 90], [60, 84, 10, 94]], B.linear(20, 10, 220, 96, '#fff3c8', '#f6dc9c', '#dcb464')); for (let i = 0; i < 4; i++) B.line([[24 - i * 2, 30 + i * 16], [115, 36 + i * 16, 206 + i * 3, 28 + i * 16]], 2.6, 'rgba(255,255,240,.6)'); });
  D('biscuits', 160, 120, (c, o, B) => { for (let i = 0; i < 4; i++) B.dish('oblea', 80, 86 - i * 13, 150); });
})();
