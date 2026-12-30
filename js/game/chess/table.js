/* ========================================
   CHESS / TABLE
   Where they play: a wooden table by candle light, and whoever sits on the other side of it:
   he, or one of the animals.

     ChessTable.set({ x, edge, size, half, foot, right })   in pixels of the page: the middle of the board, the far edge of
                                         the table, how tall he would stand, how wide half the board is, where it and the table end; him: where he stands, if not behind the middle
     ChessTable.decor = { cloth, things: [{ id, s, d, v }] }   what lies on it. s: left -1 or right 1 of the board, d: how far
                                         from it, v: how far from the far edge. null: the candles and the cocoa
     ChessTable.boxes()  ChessTable.where(x, y, id)   where the things are, and a place in pixels as { s, d, v }
     ChessTable.draw(fb, S, dt)          over the soft room
     ChessTable.mood(name, seconds)      'think' 'talk' 'laugh' 'cheer' 'shy' 'wait' 'look' 'clap'
     ChessTable.seat(who, now)           'him' or one of the animals. now: without the changing of places
     ChessTable.hide(seconds)            ducks behind the table for a moment: only the ears are left
     ChessTable.bare = true              only the wood, no candles and cups: something else lies there
     ChessTable.head()                   { x, y } of the head in pixels, for what is said
   ======================================== */

const ChessTable = (function () {
  const { clamp, lerp, smooth, glyph, Noise, Color } = WOL, { noise2, hash2 } = Noise, T = {}, G = Array.from(' .-~=≈').map(glyph), STEAM = Array.from("~∙°'").map(glyph);
  let q = null, desk = null, key = '', him = null, forS = null, t = 0, mood = 'wait', left = 0, next = 3, puffs = [], who = 'him', wish = 'him', up = 1, low = 0, rest = null;
  T.set = o => { q = o; key = ''; T.edge = o.edge; };
  T.seat = (w, now) => { wish = w; if (now && who !== w) { who = w; him = null; up = 1; } }; T.hide = s => { low = s; };
  T.reset = () => { him = null; up = 1; low = 0; desk = null; mood = 'wait'; left = 0; next = 2; };
  const flame = () => 0.9 + 0.07 * Math.sin(t * 7.1) + 0.06 * noise2(t * 3.3, 4);

  /* ---------- What it is covered with ----------
     X, Y: a point of the cloth, both in the same measure, r: how many rows from its far edge. Back come the colour and how much
     of a letter lies on it */

  const H = Color.hex, WOOD = { '': ['#9a5a36', '#c98450', '#4c2418'], dark: ['#5c3626', '#825038', '#26100c'], white: ['#c4ae96', '#eadbc4', '#7c6450'] }, cell = v => v - Math.floor(v) - 0.5;
  const linen = (ground, o) => { const g = H(ground), k = o && o.k ? H(o.k) : g; return (X, Y, r) => { const fold = 0.93 + 0.1 * noise2(X * 1.1, Y * 0.5), m = o && o.draw ? o.draw(X, Y, r) : 0; return [0, 1, 2].map(i => lerp(g[i], k[i], m) * fold); }; };
  const CLOTH = T.CLOTHS = {
    gingham: { name: 'De cuadros', at: linen('#fbeee2', { k: '#c8404c', draw: (X, Y) => ((Math.floor(X * 2.2) & 1) + (Math.floor(Y * 2.2) & 1)) * 0.46 }) },
    rose: { name: 'Rosa con puntos', at: linen('#c9677e', { k: '#ffe9ec', draw: (X, Y) => { const j = Math.floor(Y * 2.3); return Math.hypot(cell(X * 2.3 + (j & 1) * 0.5), cell(Y * 2.3)) < 0.2 ? 0.9 : 0; } }) },
    lace: { name: 'De encaje', at: linen('#b8776f', { k: '#fff6ea', draw: (X, Y, r) => { if (r < 3) return Math.abs(cell(X * 3.2)) + r * 0.16 < 0.5 ? 0.95 : 0; const x = cell(X * 1.5), y = cell(Y * 1.5), d = Math.hypot(x, y), a = Math.atan2(y, x), e = Math.abs(x) + Math.abs(y); return e > 0.44 && e < 0.54 || d < 0.07 || d > 0.12 && d < 0.2 + 0.09 * Math.cos(a * 6) ? 0.92 : e > 0.86 ? 0.8 : 0.26; } }) },
    stars: { name: 'Noche', at: linen('#2a3474', { k: '#ffe8a4', draw: (X, Y) => { const i = Math.floor(X * 3.2), j = Math.floor(Y * 3.2), h = hash2(i + 60, j + 60); if (h < 0.55) return 0; const x = Math.abs(cell(X * 3.2) + (h - 0.8) * 0.8), y = Math.abs(cell(Y * 3.2) + (hash2(i, j + 90) - 0.5) * 0.4), b = 0.12 + (h - 0.55) * 0.55; return x * y < 0.004 && x + y < b ? 1 : 0; } }) },
    petals: { name: 'Pétalos', at: linen('#f4dde0', { k: '#e0708e', draw: (X, Y) => { const i = Math.floor(X * 2.6), j = Math.floor(Y * 2.6), h = hash2(i + 50, j + 40); if (h < 0.4) return 0; const x = cell(X * 2.6) + (h - 0.7) * 0.5, y = cell(Y * 2.6), a = h * 40, u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a); return (u / 0.3) ** 2 + (v / (0.17 + u * 0.22)) ** 2 < 1 ? 0.8 : 0; } }) },
    winter: { name: 'De invierno', at: linen('#8c2636', { k: '#fdf0e2', draw: (X, Y) => { const b = Y * 0.95, n = Math.floor(b), w = b - n; if (n & 1) { const x = Math.abs(cell(X * 1.05)), y = Math.abs(w - 0.5); return y < 0.4 && (x < 0.035 || y < 0.035 && x < 0.4 || Math.abs(x - y) < 0.035 && x < 0.28 || Math.abs(x + y - 0.3) < 0.03) ? 0.95 : 0; } return w < 0.07 || w > 0.93 || Math.abs(w - 0.36 - Math.abs(cell(X * 2.1)) * 0.56) < 0.07 ? 0.92 : 0; } }) },
    dark: { name: 'Madera oscura' }, white: { name: 'Madera blanca' }
  };
  // What an X and a Y are, for a small picture of it
  T.sample = (id, x, y) => { const c = CLOTH[id]; if (c && c.at) return c.at(x * 1.5, y * 1.5 + 40, 9); const [w, p, d] = (WOOD[id] || WOOD['']).map(H), g = noise2(x * 5, y * 0.5) * 0.6, seam = Math.abs(cell(x * 0.9)) > 0.47, k = clamp(0.75 + g * 0.4, 0, 1) * (seam ? 0.5 : 1), c1 = g > 0.12 ? p : w; return [0, 1, 2].map(i => lerp(d[i], c1[i], k)); };
  function plank(fb, S) {
    const R = Weather.renderer, { cols, rows } = fb, edge = R.toCells(0, q.edge)[1], cx = R.toCells(q.x, 0)[0]; desk = new WOL.FrameBuffer(cols, rows, fb.atlas); desk.edge = edge; const style = T.decor && T.decor.cloth || '', cloth = CLOTH[style] && CLOTH[style].at, [wood, pale, deep] = (WOOD[style] || WOOD['']).map(H);
    for (let r = Math.max(0, Math.floor(edge)); r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, d = (r - edge) / (rows - edge), z = 1 / (0.42 + d * 0.9), X = (c - cx) / cols * z * 7, Y = z * 9, board = Math.floor(X * 0.9 + 60), seam = Math.abs(X * 0.9 + 60 - Math.round(X * 0.9 + 60)), g = noise2(X * 7 + board * 9, Y * 0.35 + board * 3) * 0.5 + noise2(X * 26, Y * 0.8 + board) * 0.32, tone = hash2(board, 5) * 0.22 - 0.11, l = clamp(0.62 + g * 0.42 + tone, 0.1, 1.1) * (seam < 0.022 * z ? 0.55 : 1);
      if (cloth) { const [a, b, e] = cloth(X, 20 * (rows - edge) / cols * Math.log(0.42 + d * 0.9) + 40, r - edge), u = r < edge + 1 ? 1.12 : 1; desk.back(i, a * 0.78 * u, b * 0.78 * u, e * 0.78 * u); const n = clamp(Math.floor((0.5 + g) * 5), 0, 5); if (hash2(c, r) < 0.8) desk.ink(i, G[Math.max(2, n)], a * 1.06, b * 1.05, e * 1.04, 0.5); continue; }
      const col = g > 0.15 ? pale : wood, k = clamp(0.4 + l * 0.6, 0, 1); let R0 = lerp(deep[0], col[0], k), G0 = lerp(deep[1], col[1], k), B0 = lerp(deep[2], col[2], k); if (r < edge + 1) { R0 *= 1.35; G0 *= 1.3; B0 *= 1.2; }
      desk.back(i, R0 * 0.8, G0 * 0.8, B0 * 0.8); const n = clamp(Math.floor((0.5 + g) * 5), 0, 5); if (n && hash2(c, r) < 0.6) desk.ink(i, G[n], R0 * 1.22, G0 * 1.2, B0 * 1.15, 0.42);
    }
  }
  // Candle and cups, as sprites from the shop's own workshop
  const USUAL = [{ id: 'candles', s: -1, d: 88, v: 88 }, { id: 'cocoa', s: 1, d: 74, v: 96 }], item = id => ITEMS.find(i => i.id === id), end = () => q.right || innerWidth;
  const things = () => { const w = innerWidth, s = q.size / 260; return (T.decor && !T.bare ? T.decor.things : USUAL).map(o => { const i = item(o.id); if (!i) return null; const k = Math.min(1.3, 92 / i.w, 104 / i.h) * s * (0.86 + 0.16 * o.v / 100), half = i.w * k / 2; return { id: o.id, o, i, k, half, h: i.h * k, x: o.s < 0 ? Math.max(half + 8, q.x - q.half - o.d * s) : Math.min(end() - half - 12, q.x + q.half + o.d * s), y: q.edge + o.v * s }; }).filter(o => o && o.x > 40 && o.x < w - 40).sort((a, b) => a.y - b.y); };
  T.boxes = () => q ? things() : [];
  // On the left the buttons of the music have the lower corner
  T.where = (x, y, id) => { const s = q.size / 260, i = item(id), side = x < q.x ? -1 : 1, d = (Math.abs(x - q.x) - q.half) / s, low = (side < 0 ? innerHeight - 200 : q.foot - 16) - q.edge; return { s: side, d: Math.round(clamp(d, i.w * 0.56 - 26 * clamp(1 - (y - q.edge) / (200 * s), 0, 1), 400)), v: Math.round(clamp((y - q.edge) / s, 26, low / s)) }; };

  T.draw = function (fb, S, dt) {
    if (!q) return; t += dt; const R = Weather.renderer, { cols, rows } = fb, sig = cols + 'x' + rows + JSON.stringify(q) + (T.decor && T.decor.cloth || ''); if (sig !== key || !desk || desk.n !== fb.n) { key = sig; plank(fb, S); } if (forS !== S) { forS = S; him = null; }
    const [hx, ey] = R.toCells(q.him || q.x, q.edge), scale = R.toCells(q.size, 0)[0];
    // Changing places: one goes down behind the table, the other comes up
    if (who !== wish) { up -= dt / 0.28; if (up <= 0) { up = 0; who = wish; him = null; mood = 'wait'; next = 0.6; } } else { low = Math.max(0, low - dt); up += ((low > 0 ? 0.42 : 1) - up) * Math.min(1, dt * 7); } const down = (1 - up) * scale * 0.62 / S.aspect, light = { rimSide: -1, rimPower: 0.5, show: 0.9, warm: 0.5 };
    if (!him && who === 'him') him = WOL.placeCouple(S, { only: 'he', x: hx, y: 0, scale, pose: 'standing', facing: 'front', lighting: light });
    if (!him) { him = WOL.placePet(S, { kind: who, x: hx, y: 0, scale: scale * BIG[who], pose: 'sitting', facing: 'front', shy: true, lighting: light }); him.update(0.01); const h = him.anchor('head'); rest = { x: h.x - hx, y: h.y, s: scale }; }
    if (who === 'him') { him.at.x = hx; him.at.scale = scale; him.at.y = ey + scale * 0.60 / S.aspect + down; } else { const k = scale / rest.s; him.at.x = hx - rest.x * k; him.at.scale = scale * BIG[who]; him.at.y = ey - scale * HEAD[who] / S.aspect - rest.y * k + down; } act(dt); him.update(dt); him.draw(fb);
    // The table hides the rest of him
    const fl = flame(), list = things(), lamps = list.filter(o => o.i.light), can = lamps.find(o => o.o.s < 0) || lamps[0], [lx, ly] = can ? R.toCells(can.x, can.y - 60 * can.k / 1.2) : [cols * 0.2, ey]; for (let r = Math.max(0, Math.floor(ey)); r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c; fb.copyCell(i, desk, i); const dx = (c - lx) / (cols * 0.42), dy = (r - ly) * S.aspect / (cols * 0.42), far = Math.sqrt(dx * dx + dy * dy), sh = 0.34 + 0.76 * fl * Math.exp(-far * far * 0.85); const m = Math.abs(c + 0.5 - hx) < scale * 0.2 && r < ey + 5 ? 0.62 + 0.076 * (r - ey) : 1;
      const k = sh * m; for (const n of ['br', 'lr', 'ir']) fb[n][i] *= k * 1.05; for (const n of ['bg', 'lg', 'ig']) fb[n][i] *= k * 0.98; for (const n of ['bb', 'lb', 'ib']) fb[n][i] *= k * 0.86;
    }
    if (!T.bare) for (const o of list) {
      const [x, y] = R.toCells(o.x, o.y), s = WOL.ItemArt.sprite(S, o.id, R.toCells(o.k, 0)[0], { t, on: true }); if (!s) continue; const w = s.w * 0.62; if (T.held === o.o) fb.light(Math.max(0, Math.floor(y)) * cols + Math.max(0, Math.floor(x)), 1, 0.8, 0.5, 0.2); for (let r = Math.floor(y - 1); r < y + 2; r++) for (let c = Math.floor(x - w); c < x + w; c++) if (fb.inside(c, r)) { const e = 1 - Math.hypot((c - x) / w, (r - y) / 1.7); if (e > 0) fb.halves(r * cols + c, 0.06, 0.02, 0.03, e * 0.6, 0.06, 0.02, 0.03, e * 0.6); }
      fb.blit(s.fb, x - s.w / 2 + s.dx, y - s.fb.rows + 1); if ((o.id === 'cocoa' || o.id === 'tea-flowers' || o.id === 'pancakes' || o.id === 'mug-kitten') && Math.random() < dt * 5) puffs.push({ x: x + (Math.random() - 0.5) * s.w * 0.6, y: y - s.h, t: 0, g: STEAM[Math.random() * 4 | 0] });
    }
    for (const lamp of lamps.length ? lamps : []) { const [lx, ly] = R.toCells(lamp.x, lamp.y - 60 * lamp.k / 1.2), [cr, cg, cb] = H(lamp.i.light.color || '#ffb45e'), reach = scale * 0.95; for (let r = Math.max(0, Math.floor(ly - reach)); r < Math.min(rows, ly + reach); r++) for (let c = Math.max(0, Math.floor(lx - reach)); c < Math.min(cols, lx + reach); c++) { const d = Math.hypot(c - lx, (r - ly) * S.aspect) / reach; if (d < 1) fb.light(r * cols + c, cr, cg * 0.9, cb * 0.82, 0.17 / Math.sqrt(lamps.length) * (lamp.i.light.flicker ? fl : 0.92) * (1 - d) * (1 - d)); } }
    puffs = puffs.filter(p => { p.t += dt; const c = Math.round(p.x + Math.sin(p.t * 2 + p.x) * 1.2), r = Math.round(p.y - p.t * 2.6); if (fb.inside(c, r)) fb.ink(r * cols + c, p.g, 1, 0.94, 0.88, 0.4 * Math.sin(Math.min(1, p.t / 1.8) * Math.PI)); return p.t < 1.8; });
  };

  // The animals: how large, and how far above the edge their head is
  const BIG = { cat: 1.12, luna: 1.12, dog: 0.98, saga: 0.98, pup: 1.36 }, HEAD = { cat: 0.2, luna: 0.2, dog: 0.24, saga: 0.24, pup: 0.17 };

  /* ---------- What he does meanwhile ---------- */

  const DO = {
    wait: [[{ hands: ['side', 'side'], look: 'out' }, 5], [{ hands: ['cheek', 'side'], look: 'out', head: 0.12 }, 5], [{ hands: ['crossed', 'crossed'], look: 'out' }, 5], [{ hands: ['side', 'side'], look: 'down', fwd: 0.03 }, 3]],
    think: [[{ hands: ['cheek', 'side'], look: 'down', fwd: 0.05 }, 4], [{ hands: ['mouth', 'side'], look: 'down', fwd: 0.04 }, 3.4], [{ hands: ['nape', 'side'], look: 'down', head: -0.14 }, 3]],
    talk: [[{ hands: ['side', 'open'], look: 'out', head: -0.1 }, 2.4], [{ hands: ['open', 'side'], look: 'out', head: 0.1 }, 2.4], [{ hands: ['side', 'side'], look: 'out', fwd: 0.04 }, 2]],
    look: [[{ hands: ['side', 'side'], look: 'down', fwd: 0.06 }, 3]], shy: [[{ hands: ['nape', 'side'], look: 'out', head: 0.2 }, 3]], clap: [[{ hands: ['work', 'work'], look: 'out' }, 2]]
  };
  T.mood = function (name, seconds) {
    if (!him) return; left = seconds || 0; mood = name; next = 0; if (who !== 'him') { petMood(name); return; } if (name === 'laugh') { him.laugh(seconds || 1.6); mood = 'wait'; next = seconds || 1.6; } else if (name === 'cheer') { him.pose('cheering', { seconds: 0.5 }); next = seconds || 1.8; mood = 'wait'; }
  };
  // An animal at the board: looks at the pieces, tilts its head, is glad, or lets itself fall
  const board = () => { const [x, y] = Weather.renderer.toCells(q.x, q.edge + 120); return { x, y }; };
  function petMood(name) {
    const calm = who === 'luna' || who === 'saga'; next = 2.4 + Math.random() * 2; if (name === 'think' || name === 'look') { him.look(board()); if (name === 'think' && Math.random() < 0.6) him.habit(calm ? 'slow' : 'tilt'); next = left || 3; return; } him.look(null);
    if (name === 'cheer' || name === 'laugh') { him.habit('ears'); him.habit('thump'); if (!calm) him.hop(who === 'pup' ? 0.8 : 0.45); } else if (name === 'shy') { if (who === 'saga') T.hide(1.5); else him.habit(who === 'cat' ? 'look' : who === 'luna' ? 'slow' : 'ears'); } else if (name === 'clap') him.habit('thump'); else if (name === 'talk') him.habit(calm ? 'slow' : 'tilt');
  }
  function act(dt) {
    if (who !== 'him') { if (left > 0 && (left -= dt) <= 0) { mood = 'wait'; him.look(null); } if ((next -= dt) > 0) return; next = 2.5 + Math.random() * 4; if (mood === 'wait') { if (Math.random() < 0.4) him.look(board()); else { him.look(null); const h = ['tilt', 'ears', 'look', 'lick', 'slow', 'yawn']; him.habit(h[Math.random() * h.length | 0]); } } return; }
    if (left > 0 && (left -= dt) <= 0) { mood = 'wait'; next = 0; } if ((next -= dt) > 0) return; const l = DO[mood] || DO.wait, p = l[Math.random() * l.length | 0]; next = p[1] * (0.8 + Math.random() * 0.7); him.pose('standing', Object.assign({ seconds: 0.55 }, p[0]));
  }
  T.head = () => { const R = Weather.renderer; if (!him) return null; const h = him.anchor(who === 'him' ? 'his-head' : 'head'); return { x: h.x * R.cw / R.dpr, y: h.y * R.ch / R.dpr, s: q.size }; };
  return T;
})();
