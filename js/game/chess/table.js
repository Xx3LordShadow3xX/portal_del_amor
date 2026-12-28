/* ========================================
   CHESS / TABLE
   Where they play: a wooden table by candle light, and whoever sits on the other side of it.

     ChessTable.set({ x, edge, size, foot })   in pixels of the page: the middle of the board, the far edge of
                                         the table, how tall he would stand, and where the board ends
     ChessTable.draw(fb, S, dt)          over the soft room
     ChessTable.mood(name, seconds)      'think' 'talk' 'laugh' 'cheer' 'shy' 'wait' 'look' 'clap'
     ChessTable.head()                   { x, y } of his head in pixels, for what he says
   ======================================== */

const ChessTable = (function () {
  const { clamp, lerp, smooth, glyph, Noise, Color } = WOL, { noise2, hash2 } = Noise, T = {}, G = Array.from(' .-~=≈').map(glyph), STEAM = Array.from("~∙°'").map(glyph);
  let q = null, desk = null, key = '', him = null, forS = null, t = 0, mood = 'wait', left = 0, next = 3, puffs = [];
  T.set = o => { q = o; key = ''; };
  T.reset = () => { him = null; desk = null; mood = 'wait'; left = 0; next = 2; };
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
    if (!him) him = WOL.placeCouple(S, { only: 'he', x: hx, y: 0, scale, pose: 'standing', facing: 'front', lighting: { rimSide: -1, rimPower: 0.5, show: 0.9, warm: 0.5 } });
    him.at.x = hx; him.at.scale = scale; him.at.y = ey + scale * 0.60 / S.aspect; act(dt); him.update(dt); him.draw(fb);
    // The table hides the rest of him
    const fl = flame(), list = things(), can = list[0], [lx, ly] = can ? R.toCells(can.x, can.y - 60 * can.k / 1.2) : [cols * 0.2, ey]; for (let r = Math.max(0, Math.floor(ey)); r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c; fb.copyCell(i, desk, i); const dx = (c - lx) / (cols * 0.42), dy = (r - ly) * S.aspect / (cols * 0.42), far = Math.sqrt(dx * dx + dy * dy), sh = 0.34 + 0.76 * fl * Math.exp(-far * far * 0.85); const m = Math.abs(c + 0.5 - hx) < scale * 0.2 && r < ey + 5 ? 0.62 + 0.076 * (r - ey) : 1;
      const k = sh * m; for (const n of ['br', 'lr', 'ir']) fb[n][i] *= k * 1.05; for (const n of ['bg', 'lg', 'ig']) fb[n][i] *= k * 0.98; for (const n of ['bb', 'lb', 'ib']) fb[n][i] *= k * 0.86;
    }
    for (const o of list) {
      const [x, y] = R.toCells(o.x, o.y), s = WOL.ItemArt.sprite(S, o.id, R.toCells(o.k, 0)[0], { t, on: true }); if (!s) continue; const w = s.w * 0.62; for (let r = Math.floor(y - 1); r < y + 2; r++) for (let c = Math.floor(x - w); c < x + w; c++) if (fb.inside(c, r)) { const e = 1 - Math.hypot((c - x) / w, (r - y) / 1.7); if (e > 0) fb.halves(r * cols + c, 0.06, 0.02, 0.03, e * 0.6, 0.06, 0.02, 0.03, e * 0.6); }
      fb.blit(s.fb, x - s.w / 2 + s.dx, y - s.fb.rows + 1); if (o.id === 'cocoa' && Math.random() < dt * 5) puffs.push({ x: x + (Math.random() - 0.5) * s.w * 0.6, y: y - s.h, t: 0, g: STEAM[Math.random() * 4 | 0] });
    }
    if (can) { const reach = scale * 0.95; for (let r = Math.max(0, Math.floor(ly - reach)); r < Math.min(rows, ly + reach); r++) for (let c = Math.max(0, Math.floor(lx - reach)); c < Math.min(cols, lx + reach); c++) { const d = Math.hypot(c - lx, (r - ly) * S.aspect) / reach; if (d < 1) fb.light(r * cols + c, 1, 0.62, 0.3, 0.17 * fl * (1 - d) * (1 - d)); } }
    puffs = puffs.filter(p => { p.t += dt; const c = Math.round(p.x + Math.sin(p.t * 2 + p.x) * 1.2), r = Math.round(p.y - p.t * 2.6); if (fb.inside(c, r)) fb.ink(r * cols + c, p.g, 1, 0.94, 0.88, 0.4 * Math.sin(Math.min(1, p.t / 1.8) * Math.PI)); return p.t < 1.8; });
  };

  /* ---------- What he does meanwhile ---------- */

  const DO = {
    wait: [[{ hands: ['side', 'side'], look: 'out' }, 5], [{ hands: ['cheek', 'side'], look: 'out', head: 0.12 }, 5], [{ hands: ['crossed', 'crossed'], look: 'out' }, 5], [{ hands: ['side', 'side'], look: 'down', fwd: 0.03 }, 3]],
    think: [[{ hands: ['cheek', 'side'], look: 'down', fwd: 0.05 }, 4], [{ hands: ['mouth', 'side'], look: 'down', fwd: 0.04 }, 3.4], [{ hands: ['nape', 'side'], look: 'down', head: -0.14 }, 3]],
    talk: [[{ hands: ['side', 'open'], look: 'out', head: -0.1 }, 2.4], [{ hands: ['open', 'side'], look: 'out', head: 0.1 }, 2.4], [{ hands: ['side', 'side'], look: 'out', fwd: 0.04 }, 2]],
    look: [[{ hands: ['side', 'side'], look: 'down', fwd: 0.06 }, 3]], shy: [[{ hands: ['nape', 'side'], look: 'out', head: 0.2 }, 3]], clap: [[{ hands: ['work', 'work'], look: 'out' }, 2]]
  };
  T.mood = function (name, seconds) {
    if (!him) return; left = seconds || 0; mood = name; next = 0; if (name === 'laugh') { him.laugh(seconds || 1.6); mood = 'wait'; next = seconds || 1.6; } else if (name === 'cheer') { him.pose('cheering', { seconds: 0.5 }); next = seconds || 1.8; mood = 'wait'; }
  };
  function act(dt) {
    if (left > 0 && (left -= dt) <= 0) { mood = 'wait'; next = 0; } if ((next -= dt) > 0) return; const l = DO[mood] || DO.wait, p = l[Math.random() * l.length | 0]; next = p[1] * (0.8 + Math.random() * 0.7); him.pose('standing', Object.assign({ seconds: 0.55 }, p[0]));
  }
  T.head = () => { const R = Weather.renderer; if (!him) return null; const h = him.anchor('his-head'); return { x: h.x * R.cw / R.dpr, y: h.y * R.ch / R.dpr, s: q.size }; };
  return T;
})();
