/* ========================================
   THEMES / VILLA
   The sunny house from outside: white walls and clay tiles at the edge of the
   meadow in "Día Soleado". It grows. Every room she opens adds its own piece:
   the kitchen with its chimney, the bedroom with blue shutters, a little round
   tower for the bathroom, the glass of the greenhouse, the garden, the pool.
   A lamp burns where somebody is, and one sees who.

     WOL.Villa.update(S)        once per frame. It finds its own place beside the card
     WOL.Villa.draw(fb, t, S)   behind the flowers and behind everybody who walks there
     WOL.Villa.hit(S, x, y)     the cell belongs to it. A click leads inside: Cabin.enter('sol')
     S.villa.door               { x, y, high } in units, for the way in (js/ui/cabin.js)

   Before she has coloured his drawing in there is only the meadow (js/data/story.js). The first time she
   comes here afterwards the house comes up out of the grass: his lines first, then the paint, in broad
   strokes. Its roof and its door keep the two colours she chose.

   Measures are in centimetres of a small model: x to the right, h up from the grass.
   ======================================== */

(function (root) {
  const WOL = root.WOL, { clamp, lerp, smooth, damp, Noise } = WOL, V = {}, TAU = Math.PI * 2, W = 640, H = 262, FOOT = 56, FRONT = 376;
  const WALL = '#f6dcc0', DARK = '#c49cb0';
  // Roof [dark, itself, lit] and door [itself, its lines], from her picture
  const mix = (a, b, t) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const hers = () => { const q = WOL.Story && WOL.Story.data('tinta'); return q && /^#[0-9a-f]{6}$/.test(q.roof) && /^#[0-9a-f]{6}$/.test(q.door) ? q : null; };
  let RED = '#b04a44', TILE = '#d9694a', LIT = '#ffb27a', RIM = '#7c3440', BLUE = '#3f8596', DEEP = '#25708c';
  function dye() { const q = hers(); if (!q) { RED = '#b04a44'; TILE = '#d9694a'; LIT = '#ffb27a'; RIM = '#7c3440'; BLUE = '#3f8596'; DEEP = '#25708c'; return; } TILE = q.roof; RED = mix(q.roof, '#5a2040', 0.32); LIT = mix(q.roof, '#ffe0a8', 0.5); RIM = mix(q.roof, '#2a1026', 0.58); BLUE = q.door; DEEP = mix(q.door, '#2a1030', 0.4); }
  V.colours = () => hers();
  const G = {}; for (const c of '█▀▄=-|*') G[c] = WOL.glyph(c);

  // What stands where. win: [x, h, wide, tall] of its lit window; stand: where one sees somebody who is outside there
  const PARTS = {
    sala: { win: [226, 26, 52, 42] }, terraza: { stand: [236, 88] }, cocina: { win: [84, 28, 34, 28] }, dormitorio: { win: [92, 98, 36, 30] }, bano: { win: [40, 88, 20, 22], fog: true },
    vestidor: { win: [180, 100, 24, 20] }, taller: { win: [304, 78, 54, 44] }, invernadero: { win: [8, 12, 44, 26], glass: true }, jardin: { stand: [262, -30] }, piscina: { stand: [70, -22] }, verano: { stand: [600, 2] }, arbol: { win: [404, 92, 28, 22] }
  };
  const isOpen = r => { const L = GameState.lock('sol/' + r); return L.open && L.built; };
  const signature = () => Object.keys(PARTS).filter(isOpen).join();

  /* ---------- The model ---------- */

  function paint(c, open) {
    dye();
    const Y = h => H - FOOT - h, has = r => open.has(r);
    const poly = (f, p) => { c.fillStyle = f; c.beginPath(); p.forEach(([x, h], i) => c[i ? 'lineTo' : 'moveTo'](x, Y(h))); c.closePath(); c.fill(); };
    const box = (f, x, h, w, t) => { c.fillStyle = f; c.fillRect(x, Y(h + t), w, t); };
    const line = (f, w, ...p) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); p.forEach(([x, h], i) => c[i ? 'lineTo' : 'moveTo'](x, Y(h))); c.stroke(); };
    const oval = (f, x, h, a, b) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, Y(h), a, b, 0, 0, TAU); c.fill(); };
    const rnd = n => Noise.hash2(n, 71);
    // The sun stands to the right: warm on that side, violet on the other
    const wall = (x, h, w, t) => { const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#cfa9b4'); g.addColorStop(0.3, '#ecd2c8'); g.addColorStop(1, WALL); c.fillStyle = g; c.fillRect(x, Y(h + t), w, t); const d = c.createLinearGradient(0, Y(h + t), 0, Y(h)); d.addColorStop(0, 'rgba(96,40,80,.34)'); d.addColorStop(0.2, 'rgba(96,40,80,0)'); d.addColorStop(0.8, 'rgba(120,80,60,0)'); d.addColorStop(1, 'rgba(110,80,50,.3)'); c.fillStyle = d; c.fillRect(x, Y(h + t), w, t); box('#fff6e4', x + w - 3, h, 3, t); };
    const roof = (x, h, w, rise, mid) => { const a = x - 6, b = x + w + 6; poly(RED, [[a, h], [x + w * (mid === undefined ? 0.5 : mid), h + rise], [b, h]]); poly(TILE, [[x + w * 0.3, h], [x + w * (mid === undefined ? 0.5 : mid), h + rise], [b, h]]); for (let i = 1; i < 5; i++) line('rgba(112,34,40,.5)', 2.4, [lerp(a, b, i / 5), h], [lerp(a, b, lerp(i / 5, 0.5, 0.86)), h + rise * 0.84]); line(LIT, 3, [x + w * (mid === undefined ? 0.5 : mid), h + rise], [b, h + 1]); box(RIM, a, h - 3, b - a, 4); };
    const frame = (r, shutters) => { const [x, h, w, t] = PARTS[r].win; if (shutters) for (const s of [x - 10, x + w + 2]) { box(BLUE, s, h - 1, 8, t + 2); line(DEEP, 1.6, [s + 4, h], [s + 4, h + t]); } box('#fff0d8', x - 3, h - 3, w + 6, t + 6); box('#5a3a62', x, h, w, t); };
    const bush = (x, h, r, col, n) => { for (let i = 0; i < n; i++) oval(i % 3 ? col[0] : col[1], x + (rnd(i + x) - 0.5) * r * 1.8, h + rnd(i * 3 + x) * r * 0.9, r * 0.42, r * 0.36); };

    // The little hill it stands on: golden where the sun gets to, and it runs out into the meadow
    const hill = c.createLinearGradient(0, Y(8), 0, Y(-FOOT)); hill.addColorStop(0, '#d2ab4a'); hill.addColorStop(0.2, '#a3953c'); hill.addColorStop(0.75, '#8a8a38'); hill.addColorStop(1, 'rgba(138,130,52,0)'); c.fillStyle = hill; c.beginPath(); c.moveTo(-10, Y(-FOOT)); c.bezierCurveTo(-4, Y(-10), 20, Y(3), 90, Y(4)); c.lineTo(W - 130, Y(3)); c.bezierCurveTo(W - 50, Y(2), W - 10, Y(-14), W, Y(-FOOT)); c.closePath(); c.fill();
    for (let i = 0; i < 260; i++) { const x = 12 + rnd(i + 300) * (W - 40), h = -4 - rnd(i + 700) * (FOOT - 16); line(['#c6a648', '#77803a', '#93923c', '#e0bd5a'][i % 4], 3, [x, h], [x + 2, h + 7]); if (i % 9 === 0) oval(['#ff8aa0', '#fff0d0', '#ffd24a'][i % 3], x, h + 6, 3.4, 3); }
    // A path comes up to the door
    poly('#dcb98a', [[176, 0], [202, 0], [214, -16], [196, -34], [206, -FOOT + 6], [172, -FOOT + 6], [170, -34], [186, -16]]);
    /* Behind: trees, tower, upper floor */
    bush(20, 14, 40, ['#5f7a3a', '#87984a'], 16); bush(330, 18, 52, ['#5f7a3a', '#93a04c'], 18);
    if (has('bano')) { wall(30, 0, 40, 122); poly(RED, [[24, 122], [50, 154], [76, 122]]); poly(TILE, [[44, 122], [50, 154], [76, 122]]); line(LIT, 3, [50, 154], [76, 123]); const [x, h, w, t] = PARTS.bano.win; oval('#ffffff', x + w / 2, h + t / 2, w / 2 + 4, t / 2 + 4); oval('#6a4a70', x + w / 2, h + t / 2, w / 2, t / 2); }
    if (has('vestidor')) { wall(166, 80, 56, 52); roof(166, 132, 56, 16); frame('vestidor'); }
    if (has('dormitorio')) { wall(70, 70, 84, 72); roof(70, 142, 84, 34); frame('dormitorio', true); line('#ffffff', 2.6, [78, 84], [146, 84]); for (let i = 0; i < 9; i++) line('#ffffff', 1.8, [80 + i * 8, 76], [80 + i * 8, 84]); }
    /* Kitchen, living room, studio */
    if (has('cocina')) { box('#c98a72', 70, 70, 14, has('dormitorio') ? 0 : 30); if (!has('dormitorio')) box('#8a4a4a', 68, 98, 18, 5); wall(64, 0, 92, 70); if (!has('dormitorio')) roof(64, 70, 92, 22); else box(RED, 60, 68, 98, 7); frame('cocina', true); for (let i = 0; i < 6; i++) oval(i % 2 ? '#ff8aa0' : '#f04a5c', 84 + i * 7, 24, 4, 3.4); box('#8a5a3c', 82, 18, 40, 5); }
    if (has('taller')) { wall(290, 0, 84, 124); poly(RED, [[284, 124], [372, 146], [380, 124]]); line(LIT, 3, [284, 125], [372, 147]); frame('taller'); for (let i = 0; i < 22; i++) oval(i % 3 ? '#e0559a' : '#ff9cc8', 292 + rnd(i) * 26, 4 + rnd(i + 40) * 68, 6, 5); box(BLUE, 338, 0, 24, 46); box(DEEP, 349, 0, 2, 46); }
    wall(150, 0, 146, 82); box(RED, 144, 78, 158, 8); box(TILE, 170, 80, 132, 6); for (let i = 0; i < 13; i++) box('rgba(112,34,40,.45)', 150 + i * 12, 78, 3, 8);
    // The terrace on top of it, with its rail, a pot and a string of bulbs
    for (let i = 0; i < 12; i++) box('#fff2e2', 170 + i * 11, 86, 3.4, 16); box('#ffffff', 166, 102, 134, 4); bush(178, 98, 12, ['#6f8f3e', '#e85a72'], 6); bush(288, 98, 12, ['#6f8f3e', '#ff9a4a'], 6);
    // Its door, and the way to it
    box('#ffffff', 172, 0, 34, 60); box(BLUE, 175, 0, 28, 57); oval('#ffe2a0', 189, 40, 5.4, 5.4); oval('#ffd27a', 198, 26, 2.4, 2.4); frame('sala'); box('#2f8a9a', 222, 18, 60, 5); for (let i = 0; i < 8; i++) oval(i % 2 ? '#ffd24a' : '#ff7a6a', 226 + i * 7.4, 25, 4.4, 3.6);
    for (let i = 0; i < 12; i++) oval(i % 3 ? '#d44a90' : '#ff9cc8', 150 + rnd(i + 7) * 20, 40 + rnd(i + 90) * 42, 6, 5);
    if (has('invernadero')) { poly('#bfe4e2', [[0, 0], [0, 42], [30, 60], [60, 42], [60, 0]]); bush(18, 6, 16, ['#5f9a4a', '#9cc85a'], 7); bush(42, 6, 14, ['#4f8a44', '#ffd24a'], 6); for (const x of [0, 15, 30, 45, 60]) line('#ffffff', 2.4, [x, 0], [x, 42 + (1 - Math.abs(x - 30) / 30) * 18]); line('#ffffff', 3, [0, 42], [30, 60], [60, 42]); line('#ffffff', 2.4, [0, 22], [60, 22]); }
    /* The garden, the pool, the cinema under the sky */
    if (has('jardin') || has('arbol')) { const big = has('arbol'); box('#7a4a34', 410, 0, big ? 15 : 9, big ? 96 : 50); if (big) line('#7a4a34', 8, [417, 60], [450, 104]); bush(418, big ? 104 : 48, big ? 46 : 30, ['#5f8a34', '#a4b44a'], big ? 34 : 22); if (big) { box('#8a5a3a', 392, 82, 54, 5); box('#c98a54', 398, 86, 42, 34); roof(396, 118, 46, 18); frame('arbol'); for (let i = 0; i < 6; i++) box('#a8774c', 394, 10 + i * 13, 12, 3); line('#8a5a3a', 2, [394, 0], [394, 84]); line('#8a5a3a', 2, [406, 0], [406, 84]); } }
    // On the slope before the house, where nothing hides them: beds behind a white fence, and the water
    if (has('jardin')) { box('#6f8a34', 226, -26, 122, 14); for (let i = 0; i < 40; i++) oval(['#ff6a8e', '#ffd24a', '#fff4e4', '#b56ae0', '#ff9a4a'][i % 5], 230 + (i * 3) + rnd(i + 21) * 3, -22 + rnd(i + 5) * 14, 5, 4.4); for (let x = 224; x < 352; x += 12) box('#fff0dc', x, -34, 5, 20); box('#fff0dc', 222, -24, 130, 4); }
    if (has('piscina')) { oval('#f0d8b8', 104, -22, 60, 15); oval('#2fb4cc', 104, -22, 52, 11); oval('#7ee4ea', 112, -20, 34, 5); oval('#e6ffff', 124, -19, 14, 2.4); line('#fff0dc', 3.4, [48, -18], [48, 20]); for (let i = 0; i < 5; i++) poly(i % 2 ? '#fff4e4' : '#ff6a5a', [[22 + i * 10.4, 14], [48, 32], [32.4 + i * 10.4, 14]]); }
    if (has('verano')) { for (const x of [574, 634]) box('#8a5a3a', x, 0, 4, 58); box('#fff8ec', 580, 16, 52, 36); }
    // Grass grows over its feet
    for (let i = 0; i < 150; i++) { const x = i * 4.3 + rnd(i) * 3, out = x > FRONT + 4 && !has('jardin') && x < 476 || x > 476 && x < 568 || x > 568 && !has('verano') || x < 62 && !has('invernadero') && !has('bano'); if (out) continue; line(i % 3 ? '#8a8a34' : '#c2a440', 3, [x, -9], [x + 2, 1 + rnd(i + 8) * 5]); }
  }

  /* ---------- Its place ---------- */

  function place(S) {
    const L = S.layout, card = L.card, sun = S.pair && S.pair[0], k = S.wide ? S.k : 0.52;
    let x0, s; if (S.wide && sun && card && card.x1 < sun.x) { x0 = card.x1 + 1.5; s = clamp((sun.x - 5 * k - x0) / FRONT, 0.06 * k, 0.122 * k); }
    else if (S.wide && sun) { x0 = sun.x - sun.r - 40 * k; s = 0.1 * k; } else { x0 = L.stage.x0 + 0.5; s = 0.052; }
    const y = S.hzY - (S.wide ? 2.2 : 0.6) * k, q = S.villa = { x0: Math.round(x0), y, s, open: new Set(), sig: null, on: {}, seen: {}, who: {}, puffs: [], at: card ? card.x1 : -1, warm: 0 };
    q.door = { x: q.x0 + 189 * s, y: y - 28 * s, high: 60 * s }; return q;
  }

  // 0: nothing but grass, 1: it stands there. It grows only while she looks, and once it is there it stays
  const there = () => { const T = WOL.Story; return !T || T.was('sol') || !!T.data('alza') || !T.has('sol'); }, LONG = 9;
  let up = 0;
  function rise(S) {
    if (there()) return 1; if (S.t < 1.6 || typeof Tale !== 'undefined' && Tale.on || S.show) return up; const was = up, snd = (n, o) => S.sound(n, Object.assign({ x: 0.34 }, o)); up = Math.min(1, up + S.dt / LONG);
    for (let i = 1; i < 10; i++) if (was < i / 10 && up >= i / 10) snd(i < 4 ? 'pen' : 'brush', { power: 0.6 }); if (was < 0.97 && up >= 0.97) { snd('win'); if (S.couple && S.couple.laugh) S.couple.laugh(2); }
    if (up === 1) { up = 0; WOL.Story.data('alza', 1); if (typeof Dock !== 'undefined' && Dock.say) Dock.say('Ahí está. Con tus colores.'); return 1; } return up;
  }

  V.update = function (S) {
    if (WOL.Story && !WOL.Story.has('sol')) { S.villa = null; return; }
    const card = S.layout.card, dt = S.dt; let q = S.villa; if (!q || q.at !== (card ? card.x1 : -1)) q = place(S);
    if (q.sig === null || (q.look = (q.look || 0) - dt) <= 0) { q.look = 1; const sig = signature(); if (sig !== q.sig) { q.sig = sig; q.open = new Set(sig.split(',')); WOL.ItemArt.part('villa', { id: 'villa', w: W, h: H }, c => paint(c, q.open)); if (S.itemSprites) for (const k of S.itemSprites.keys()) if (k.startsWith('villa|')) S.itemSprites.delete(k); } }
    q.up = rise(S); const tint = JSON.stringify(hers()); if (q.tint !== tint) { if (q.tint !== undefined) q.sig = null; q.tint = tint; }
    // Who is at home. Those at the picnic and in the flowers are not
    const HH = WOL.Household; HH.tick(dt, null); const out = u => PETS.includes(u) ? !!S.pets && S.pets.out(u) : !!S.couple; for (const k of PETS) if (out(k)) HH.outdoors(k, 'sol');
    for (const r of q.open) { const who = HH.inside('sol/' + r).filter(u => !out(u)), on = who.length ? 1 : r === 'sala' || r === 'cocina' ? 0.72 : 0.42; if (who.length) q.who[r] = who; q.on[r] = (q.on[r] || 0) + (on - (q.on[r] || 0)) * damp(2, dt); q.seen[r] = (q.seen[r] || 0) + ((who.length ? 1 : 0) - (q.seen[r] || 0)) * damp(3, dt); }
    const P = S.pointer; q.warm += ((P.active && V.hit(S, P.x, P.y) ? 1 : 0) - q.warm) * damp(6, dt);
  };

  // A few half cells are enough to know them
  const SIT = ['.#..', '.###', '.##.', '###.'], SHAPES = { cat: ['#.#', '###', '###'], luna: ['#.#', '###', '###'], dog: SIT, saga: SIT, pup: ['.#.', '###', '##.'], person: ['.##.', '.##.', '####', '####'] };
  // x, y: its left lower corner in cells and half rows. Inside of c0 .. c1 and above r0
  function figure(fb, u, x, low, col, k, c0, c1, top, flip) {
    const art = SHAPES[PETS.includes(u) ? u : 'person'], wide = art[0].length;
    for (let j = 0; j < art.length; j++) for (let i = 0; i < wide; i++) { if (art[j][flip ? wide - 1 - i : i] !== '#') continue; const c = x + i, y = low - art.length + 1 + j, r = y >> 1; if (c < c0 || c >= c1 || y < top || !fb.inside(c, r)) continue; const n = r * fb.cols + c, up = !(y & 1); fb.halves(n, col[0], col[1], col[2], up ? k : 0, col[0], col[1], col[2], up ? 0 : k); fb.gl[n] = 0; fb.glow[n] *= 1 - 0.5 * k; }
  }

  /* It comes out of the meadow. His lines, from the ground up: wherever two colours of the picture meet. Then her
     paint in broad strokes, one row after the other, each the other way round, wet at its end */
  const WET = ['▄', '█', '=', '-'];
  function grow(fb, S, q, src, x, y, c) {
    const u = q.up, R = src.rows, C = src.cols, line = smooth(0, 0.42, u) * 1.12, coat = clamp((u - 0.26) / 0.72, 0, 1), BANDS = Math.max(4, Math.round(R / 3)), lum = j => src.cov[j] > 0.4 ? src.br[j] * 0.5 + src.bg[j] * 0.8 + src.bb[j] * 0.3 : -1;
    for (let r = Math.max(0, -y); r < R && r + y < fb.rows; r++) for (let i = 0; i < C; i++) {
      const X = x + i, j = r * C + i, a = src.cov[j], b = src.lov[j]; if (X < 0 || X >= fb.cols || a < 0.02 && b < 0.02) continue; const n = (r + y) * fb.cols + X, h = 1 - r / R, noise = Noise.hash2(i, r), band = Math.min(BANDS - 1, Math.floor(h * BANDS)), v = band & 1 ? 1 - i / C : i / C, at = (band + v * 1.5 + noise * 0.22) / (BANDS + 0.75), d = coat - at;
      if (d > 0) { const wet = Math.exp(-d * 26), w = 0.55 * wet; fb.halves(n, lerp(src.br[j] * c[0], 1, w), lerp(src.bg[j] * c[1], 0.9, w), lerp(src.bb[j] * c[2], 0.8, w), a, lerp(src.lr[j] * c[0], 1, w), lerp(src.lg[j] * c[1], 0.9, w), lerp(src.lb[j] * c[2], 0.8, w), b); if (wet > 0.6 && a > 0.5) fb.ink(n, G[WET[noise * 4 | 0]], 1, 0.94, 0.82, 0.8 * wet, 0.5 * wet); else if (src.gl[j]) fb.ink(n, src.gl[j], src.ir[j] * c[0], src.ig[j] * c[1], src.ib[j] * c[2], src.ia[j], 0); else if (a > 0.5) fb.gl[n] = 0; continue; }
      if (h > line + noise * 0.05 || r > R - 5) continue; const L = lum(j), e1 = Math.abs(L - (i ? lum(j - 1) : -1)), e2 = Math.abs(L - (r ? lum(j - C) : -1)); if (Math.max(e1, e2) < 0.24) continue;
      fb.ink(n, G[e1 > e2 ? '|' : '-'], 0.34, 0.14, 0.24, 0.95, 0.05);
    }
    // Where the brush is now: petals and drops of her colours
    const T = hers(); if (coat > 0 && coat < 1 && T) { const band = Math.min(BANDS - 1, Math.floor(coat * (BANDS + 0.75))), v = clamp((coat * (BANDS + 0.75) - band) / 1.5, 0, 1), i = band & 1 ? 1 - v : v, X = x + i * C, Y = y + (1 - (band + 0.5) / BANDS) * R; for (let k = 0; k < 9; k++) { const a = S.t * 3 + k * 2.4, rr = 1 + (S.t * 2.2 + k * 0.37) % 1 * 5, cc = Math.round(X + Math.cos(a) * rr * 1.7), q1 = Math.round(Y + Math.sin(a) * rr * 0.7); if (!fb.inside(cc, q1)) continue; const p = [1, 3, 5].map(o => parseInt((k & 1 ? T.roof : T.door).slice(o, o + 2), 16) / 255); fb.ink(q1 * fb.cols + cc, G['*'], p[0], p[1], p[2], 1 - rr / 7, 0.5); } }
  }

  V.draw = function (fb, t, S) {
    const q = S.villa; if (!q || q.sig === null) return; const A = S.aspect, g = S.gold, s = q.s, T = S.tint, sp = WOL.ItemArt.sprite(S, 'villa', s, {}); if (!sp) return;
    const base = q.y + FOOT * s, x = q.x0 + sp.dx, y = Math.round(base / A) - sp.fb.rows + 1, src = sp.fb, dim = lerp(0.86, 0.68, g) * (1 + 0.1 * q.warm), c = [dim * T[0], dim * T[1] * 0.95, dim * T[2] * lerp(0.86, 0.8, g)]; q.src = src; q.sx = x; q.sy = y;
    if (q.up < 1) { grow(fb, S, q, src, x, y, c); return; }
    for (let r = Math.max(0, -y); r < src.rows && r + y < fb.rows; r++) for (let i = 0; i < src.cols; i++) {
      const X = x + i, j = r * src.cols + i, a = src.cov[j], b = src.lov[j]; if (X < 0 || X >= fb.cols || a < 0.02 && b < 0.02 && !src.gl[j]) continue; const n = (r + y) * fb.cols + X;
      fb.halves(n, src.br[j] * c[0], src.bg[j] * c[1], src.bb[j] * c[2], a, src.lr[j] * c[0], src.lg[j] * c[1], src.lb[j] * c[2], b); if (src.gl[j]) fb.ink(n, src.gl[j], src.ir[j] * c[0], src.ig[j] * c[1], src.ib[j] * c[2], src.ia[j], 0); else if (a > 0.5) fb.gl[n] = 0;
    }
    const line = base / A - FOOT * s / A;                                            // the row of the grass
    for (const r of q.open) {
      const p = PARTS[r], on = (q.on[r] || 0) * lerp(0.86, 1, g) + 0.35 * q.warm * (1 - (q.on[r] || 0)), who = q.who[r] || [], k = q.seen[r] || 0; if (!p) continue;
      if (p.stand) { if (k < 0.03) continue; who.slice(0, 3).forEach((u, n) => { const f = Noise.noise2(Math.floor(t / 5.3) + n * 9, u.charCodeAt(0)); figure(fb, u, Math.round(q.x0 + (p.stand[0] + n * 34 + f * 14) * s), Math.floor((line - p.stand[1] * s / A) * 2) - 1, [0.26 - 0.06 * g, 0.12, 0.2], 0.92 * k, 0, fb.cols, 0, f > 0); }); continue; }
      const [wx, wh, ww, wt] = p.win, c0 = Math.round(q.x0 + wx * s), c1 = Math.max(c0 + 2, Math.round(q.x0 + (wx + ww) * s)), y1 = Math.round((line - wh * s / A) * 2), y0 = Math.min(y1 - 2, Math.round((line - (wh + wt) * s / A) * 2)), lamp = on * (0.95 + 0.05 * Noise.noise2(t * 0.6, wx));
      for (let Y = y0; Y < y1; Y++) for (let C = c0; C < c1; C++) {
        const R = Y >> 1; if (!fb.inside(C, R)) continue; const n = R * fb.cols + C, u = (C + 0.5 - c0) / (c1 - c0), v = (Y - y0) / (y1 - y0), sky = 0.14 + 0.16 * smooth(0.5, 0, Math.abs(u + v * 0.7 - 0.7)), a = p.glass ? 0.3 * on : 1;
        const l = clamp(lamp * (1.04 - 0.14 * Math.abs(u * 2 - 1) - 0.14 * v), 0, 1), m = Math.pow(l, 0.7), cr = lerp(sky * 1.5, 1.02, m), cg = lerp(sky * 1.1, p.fog ? 0.84 : 0.72, m), cb = lerp(sky * 1.7, p.fog ? 0.62 : 0.24, m), up = !(Y & 1); fb.halves(n, cr, cg, cb, up ? a : 0, cr, cg, cb, up ? 0 : a);
        if (!p.glass) { fb.gl[n] = 0; if (c1 - c0 > 4 && C === c0 + ((c1 - c0) >> 1) && !p.fog) fb.ink(n, G['|'], 0.62, 0.36, 0.2, 0.7, 0.3 * lamp); else fb.ink(n, G[C & 1 ? '=' : '-'], cr * 1.05, cg, cb, 0.5, 0.9 * lamp); }
      }
      if (k > 0.03 && !p.fog) { const n = Math.floor(t / 17) % who.length, u = who[n], wide = SHAPES[PETS.includes(u) ? u : 'person'][0].length, f = Noise.noise2(Math.floor(t / 3.7) * 0.7, wx); figure(fb, u, c0 + Math.round(Math.max(0, c1 - c0 - wide) * clamp(0.5 + f, 0, 1)), y1 - 1, [0.3, 0.12, 0.12], k, c0, c1, y0, f > 0); }
    }
    // The bulbs over the terrace, and over the chairs of the cinema
    const bulbs = (x0, h0, x1, h1, n, sag) => { for (let i = 0; i <= n; i++) { const u = i / n, C = Math.round(q.x0 + lerp(x0, x1, u) * s), Y = Math.round((line - (lerp(h0, h1, u) - sag * 4 * u * (1 - u)) * s / A) * 2), R = Y >> 1; if (!fb.inside(C, R)) continue; const n1 = R * fb.cols + C, e = (0.5 + 0.5 * g) * (0.86 + 0.14 * Math.sin(t * 1.7 + i * 2)), up = !(Y & 1); fb.halves(n1, 1, 0.84, 0.46, up ? e : 0, 1, 0.84, 0.46, up ? 0 : e); fb.glow[n1] = Math.max(fb.glow[n1], 0.9 * e); } };
    bulbs(168, 122, 298, 122, 9, 12); if (q.open.has('verano')) bulbs(576, 58, 636, 58, 5, 10); if (q.open.has('jardin')) bulbs(376, 58, 474, 50, 7, 12);
    // Smoke from the kitchen when somebody cooks there
    if (q.open.has('cocina') && !q.open.has('dormitorio')) for (let i = 0; i < 5; i++) { const u = (t * 0.09 + i / 5) % 1, C = Math.round(q.x0 + 77 * s + (u * 7 + 1.4 * Math.sin(t * 0.5 + i * 2)) * (0.4 + u)), R = Math.round(line - 106 * s / A - u * 7); if (fb.inside(C, R)) fb.light(R * fb.cols + C, 0.9, 0.72, 0.66, 0.2 * smooth(0, 0.15, u) * smooth(1, 0.4, u)); }
  };

  V.hit = function (S, x, y) {
    const q = S.villa; if (!q || !q.src || q.up < 1) return false; const i = Math.floor(x) - q.sx, r = Math.floor(y) - q.sy; if (i < 0 || r < 0 || i >= q.src.cols || r >= q.src.rows) return false;
    const n = r * q.src.cols + i; return q.src.cov[n] + q.src.lov[n] > 0.7;
  };

  WOL.Villa = V;
})(window);
