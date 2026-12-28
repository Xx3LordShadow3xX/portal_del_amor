/* ========================================
   CHESS / TABLE
   Where they play: a wooden table by candle light, and whoever sits on the other side of it:
   he, or one of the animals.

     ChessTable.set({ x, edge, size, foot })   in pixels of the page: the middle of the board, the far edge of
                                         the table, how tall he would stand, and where the board ends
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

  function plank(fb, S) {
    const R = Weather.renderer, { cols, rows } = fb, edge = R.toCells(0, q.edge)[1], cx = R.toCells(q.x, 0)[0]; desk = new WOL.FrameBuffer(cols, rows, fb.atlas); desk.edge = edge; const wood = Color.hex('#9a5a36'), pale = Color.hex('#c98450'), deep = Color.hex('#4c2418');
    for (let r = Math.max(0, Math.floor(edge)); r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, d = (r - edge) / (rows - edge), z = 1 / (0.42 + d * 0.9), X = (c - cx) / cols * z * 7, Y = z * 9, board = Math.floor(X * 0.9 + 60), seam = Math.abs(X * 0.9 + 60 - Math.round(X * 0.9 + 60)), g = noise2(X * 7 + board * 9, Y * 0.35 + board * 3) * 0.5 + noise2(X * 26, Y * 0.8 + board) * 0.32, tone = hash2(board, 5) * 0.22 - 0.11, l = clamp(0.62 + g * 0.42 + tone, 0.1, 1.1) * (seam < 0.022 * z ? 0.55 : 1);
      const col = g > 0.15 ? pale : wood, k = clamp(0.4 + l * 0.6, 0, 1); let R0 = lerp(deep[0], col[0], k), G0 = lerp(deep[1], col[1], k), B0 = lerp(deep[2], col[2], k); if (r < edge + 1) { R0 *= 1.35; G0 *= 1.3; B0 *= 1.2; }
      desk.back(i, R0 * 0.8, G0 * 0.8, B0 * 0.8); const n = clamp(Math.floor((0.5 + g) * 5), 0, 5); if (n && hash2(c, r) < 0.6) desk.ink(i, G[n], R0 * 1.22, G0 * 1.2, B0 * 1.15, 0.42);
    }
  }
  // Candle and cups, as sprites from the shop's own workshop
  const things = () => { const w = innerWidth, s = q.size / 260; return [{ id: 'candles', x: Math.max(52 * s + 14, q.x - q.half - 74 * s - 26), y: q.edge + 88 * s, k: 1.22 * s }, { id: 'cocoa', x: q.x + q.half + 62 * s + 22, y: q.edge + 96 * s, k: 1.35 * s }].filter(o => o.x > 40 && o.x < w - 40); };

  T.draw = function (fb, S, dt) {
    if (!q) return; t += dt; const R = Weather.renderer, { cols, rows } = fb, sig = cols + 'x' + rows + JSON.stringify(q); if (sig !== key || !desk || desk.n !== fb.n) { key = sig; plank(fb, S); } if (forS !== S) { forS = S; him = null; }
    const [hx, ey] = R.toCells(q.x, q.edge), scale = R.toCells(q.size, 0)[0];
    // Changing places: one goes down behind the table, the other comes up
    if (who !== wish) { up -= dt / 0.28; if (up <= 0) { up = 0; who = wish; him = null; mood = 'wait'; next = 0.6; } } else { low = Math.max(0, low - dt); up += ((low > 0 ? 0.42 : 1) - up) * Math.min(1, dt * 7); } const down = (1 - up) * scale * 0.62 / S.aspect, light = { rimSide: -1, rimPower: 0.5, show: 0.9, warm: 0.5 };
    if (!him && who === 'him') him = WOL.placeCouple(S, { only: 'he', x: hx, y: 0, scale, pose: 'standing', facing: 'front', lighting: light });
    if (!him) { him = WOL.placePet(S, { kind: who, x: hx, y: 0, scale: scale * BIG[who], pose: 'sitting', facing: 'front', shy: true, lighting: light }); him.update(0.01); const h = him.anchor('head'); rest = { x: h.x - hx, y: h.y, s: scale }; }
    if (who === 'him') { him.at.x = hx; him.at.scale = scale; him.at.y = ey + scale * 0.60 / S.aspect + down; } else { const k = scale / rest.s; him.at.x = hx - rest.x * k; him.at.scale = scale * BIG[who]; him.at.y = ey - scale * HEAD[who] / S.aspect - rest.y * k + down; } act(dt); him.update(dt); him.draw(fb);
    // The table hides the rest of him
    const fl = flame(), list = things(), can = list[0], [lx, ly] = can ? R.toCells(can.x, can.y - 60 * can.k / 1.2) : [cols * 0.2, ey]; for (let r = Math.max(0, Math.floor(ey)); r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c; fb.copyCell(i, desk, i); const dx = (c - lx) / (cols * 0.42), dy = (r - ly) * S.aspect / (cols * 0.42), far = Math.sqrt(dx * dx + dy * dy), sh = 0.34 + 0.76 * fl * Math.exp(-far * far * 0.85); const m = Math.abs(c + 0.5 - hx) < scale * 0.2 && r < ey + 5 ? 0.62 + 0.076 * (r - ey) : 1;
      const k = sh * m; for (const n of ['br', 'lr', 'ir']) fb[n][i] *= k * 1.05; for (const n of ['bg', 'lg', 'ig']) fb[n][i] *= k * 0.98; for (const n of ['bb', 'lb', 'ib']) fb[n][i] *= k * 0.86;
    }
    if (!T.bare) for (const o of list) {
      const [x, y] = R.toCells(o.x, o.y), s = WOL.ItemArt.sprite(S, o.id, R.toCells(o.k, 0)[0], { t, on: true }); if (!s) continue; const w = s.w * 0.62; for (let r = Math.floor(y - 1); r < y + 2; r++) for (let c = Math.floor(x - w); c < x + w; c++) if (fb.inside(c, r)) { const e = 1 - Math.hypot((c - x) / w, (r - y) / 1.7); if (e > 0) fb.halves(r * cols + c, 0.06, 0.02, 0.03, e * 0.6, 0.06, 0.02, 0.03, e * 0.6); }
      fb.blit(s.fb, x - s.w / 2 + s.dx, y - s.fb.rows + 1); if (o.id === 'cocoa' && Math.random() < dt * 5) puffs.push({ x: x + (Math.random() - 0.5) * s.w * 0.6, y: y - s.h, t: 0, g: STEAM[Math.random() * 4 | 0] });
    }
    if (can) { const reach = scale * 0.95; for (let r = Math.max(0, Math.floor(ly - reach)); r < Math.min(rows, ly + reach); r++) for (let c = Math.max(0, Math.floor(lx - reach)); c < Math.min(cols, lx + reach); c++) { const d = Math.hypot(c - lx, (r - ly) * S.aspect) / reach; if (d < 1) fb.light(r * cols + c, 1, 0.62, 0.3, 0.17 * fl * (1 - d) * (1 - d)); } }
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
