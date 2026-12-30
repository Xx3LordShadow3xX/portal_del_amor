/* ========================================
   PARQUÉS / BANK
   The way in, in the Noche Estrellada: a low tongue of the shore where the boat has just been tied up, and a blanket
   in its grass with the board, a basket and a small lantern. All of it belongs to that night: dark, flat, seen from
   far away, and never louder than the boat. Painted once; only the light of the lantern, what it does on the water, and the
   rope are alive.

     ParquesBank.draw(fb, S, near, clock)       near 0..1: she points at it
     ParquesBank.spot(S) -> { x0, y0, x1, y1 }  where the blanket lies, in units       ParquesBank.at   the same, or null
   ======================================== */

const ParquesBank = (function () {
  const { Noise, smooth, clamp, lerp, glyph } = WOL, N = { at: null }, calm = matchMedia('(prefers-reduced-motion: reduce)'), hash = Noise.hash2, WAVE = Array.from('~=-≈').map(glyph); let baked = null;

  // The tongue comes in from the left and ends just before the bow
  function place(S) {
    const u = Math.min(S.W / 280, S.H / 158), B = S.boat, c = S.layout.card, bow = B ? B.x - 12.4 * B.k : S.W * 0.55, tip = bow - 3.5 * u, wide = Math.min(46 * u, tip * 0.42), x1 = tip - 10 * u, under = c ? c.y1 * S.aspect : 0;
    const y1 = S.H - 6.4 * u, y0 = Math.max(y1 - 13.5 * u, S.hzY + 3.5 * u, under + 3 * u); return { u, tip, x0: x1 - wide, x1, y0, y1, w: wide, h: y1 - y0, A: S.aspect };
  }
  N.spot = S => { const q = place(S); return { x0: q.x0 - 2 * q.u, y0: q.y0 - 3 * q.u, x1: q.x1 + 4 * q.u, y1: q.y1 + 1.5 * q.u }; };

  function paint(S, q) {
    const { u, tip, x0, y0, w, h, A } = q, top = Math.floor((y0 - 11 * u) / A), Y0 = top * A, rows = S.rows - top, cols = Math.min(S.cols, Math.ceil(tip + 4 * u)), n1 = (x, k, s) => Noise.noise2(x * k / u, s);
    // Where the grass begins and where the water does again
    const back = x => { const t = clamp(x / tip, 0, 1); return lerp(y0 - 1.7 * u, y0 + h * 0.5, Math.pow(t, 9)) + 1.5 * u * n1(x, 0.05, 4) * (1 - t) + 0.35 * u * n1(x, 0.4, 7); }, front = x => { const t = clamp(x / tip, 0, 1); return lerp(q.y1 + 1.9 * u, q.y1 - h * 0.2, Math.pow(t, 11)) + 0.55 * u * n1(x, 0.13, 12) ; };
    const lx = q.x0 + w * 0.985, ly = y0 + h * 0.5, warm = (x, y) => { const d = Math.hypot(x - lx, (y - ly) * 1.9) / (15 * u); return Math.exp(-d * d * 1.9); }, tone = (x, y, c, own) => { const e = warm(x, y), a = own || 0; return 'rgb(' + [c[0] * (0.46 + a) + c[0] * e * 0.66 + e * 0.05, c[1] * (0.46 + a) + c[1] * e * 0.36 + e * 0.018, c[2] * (0.78 + a) + c[2] * e * 0.02].map(v => Math.round(clamp(v, 0, 1) * 255)) + ')'; };
    const fb = S.paint(cols, rows, c => {
      c.translate(0, -Y0); c.lineCap = c.lineJoin = 'round';
      for (let x = 0; x < cols; x += 0.5) { const b = back(x), f = front(x); if (f - b < 0.3 * u) continue; for (let y = b; y < f; y += 0.6) { const wet = smooth(1.7 * u, 0, f - y), v = 0.5 + 0.5 * Noise.fbm2(x * 0.1 / u, y * 0.3 / u, 3); c.fillStyle = tone(x, y, wet > 0.5 ? [0.1, 0.09, 0.15] : [0.085 + 0.07 * v, 0.13 + 0.12 * v, 0.17 + 0.1 * v]); c.fillRect(x, y, 0.8, 0.9); } }
      const blade = (x, y, l, d, t, thick) => { c.strokeStyle = tone(x, y, [0.17 + 0.17 * t, 0.27 + 0.27 * t, 0.3 + 0.2 * t]); c.lineWidth = (thick || 0.55) * u; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + d * 0.3, y - l * 0.6, x + d, y - l); c.stroke(); };
      const tufts = Math.round(tip / u * 3.2); for (let i = 0; i < tufts; i++) { const x = hash(i, 1) * tip * 0.985, b = back(x), f = front(x) - 1.6 * u; if (f < b) continue; const y = b + Math.pow(hash(i, 2), 1.4) * (f - b); blade(x, y + 0.3 * u, (1 + hash(i, 3) * 1.3) * u, (hash(i, 4) - 0.4) * 1.5 * u, hash(i, 5)); }
      // Wet stones where it goes down into the lake
      for (let i = 0; i < 15; i++) { const x = tip * (0.16 + 0.82 * hash(i, 31)), y = front(x) - (0.2 + 0.5 * hash(i, 32)) * u, r = (0.7 + 1.1 * hash(i, 33)) * u; c.fillStyle = tone(x, y, [0.17, 0.15, 0.24]); c.beginPath(); c.ellipse(x, y, r, r * 0.5, 0, 0, 7); c.fill(); c.fillStyle = tone(x, y, [0.36, 0.33, 0.52]); c.beginPath(); c.ellipse(x + r * 0.15, y - r * 0.2, r * 0.6, r * 0.18, 0, 0, 7); c.fill(); }
      // The blanket follows the ground: long, thin, one corner turned over
      const ground = s => 0.5 * u * Math.sin(s * 5.2 + 0.6), P = (s, t) => { const e = lerp(0.1, 0, t); return [q.x0 + w * (e + s * (1 - e * 1.75) + (1 - t) * 0.015), y0 + h * (0.1 + 0.86 * Math.pow(t, 1.15)) + ground(s + t * 0.3) * (0.4 + 0.6 * t) + s * 0.5 * u]; }, quad = (a, b, s, t, col, lift) => { c.fillStyle = col; c.beginPath(); [[a, b], [s, b], [s, t], [a, t]].forEach((o, i) => { const p = P(o[0], o[1]); c[i ? 'lineTo' : 'moveTo'](p[0], p[1] - (lift || 0)); }); c.closePath(); c.fill(); };
      c.save(); c.translate(0.4 * u, 0.7 * u); quad(0, 0, 1, 1, 'rgb(6,6,18)'); c.restore();
      const m = 11, k = 4, WOOL = [[0.9, 0.78, 0.8], [0.62, 0.3, 0.42], [0.42, 0.11, 0.25]]; for (let j = 0; j < k; j++) for (let i = 0; i < m; i++) { const p = P((i + 0.5) / m, (j + 0.5) / k), v = (i & 1) + (j & 1), f = 0.86 + 0.2 * Noise.noise2(i * 0.6, j * 0.9 + 3); quad(i / m, j / k, (i + 1.06) / m, (j + 1.06) / k, tone(p[0], p[1], WOOL[v].map(z => z * f), -0.03)); }
      { const a = P(0, 1), b = P(0.075, 1), d = P(0.012, 0.68); c.fillStyle = tone(a[0], a[1], [0.8, 0.68, 0.74]); c.beginPath(); c.moveTo(...b); c.lineTo(...d); c.lineTo(d[0] + 2.4 * u, d[1] + 1.1 * u); c.closePath(); c.fill(); }
      // Grass in front of its edge: it lies in it, not on it
      for (let i = 0; i < 46; i++) { const s = hash(i, 51), p = P(s, 1); blade(p[0], p[1] + 0.9 * u, (0.9 + hash(i, 52) * 1.2) * u, (hash(i, 53) - 0.5) * 1.4 * u, hash(i, 54) * 0.8); } for (let i = 0; i < 9; i++) { const p = P(0, i / 8), r = P(1, i / 8); blade(p[0] - 0.2 * u, p[1] + 0.6 * u, 1.6 * u, -0.6 * u, 0.4); blade(r[0] + 0.2 * u, r[1] + 0.6 * u, 1.5 * u, 0.7 * u, 0.4); }
      // The board: dark wood and a small cross in four colours, turned like the blanket
      const s0 = 0.34, s1 = 0.7, t0 = 0.14, t1 = 0.84, at = (a, b, a2, b2, col, l) => quad(lerp(s0, s1, a), lerp(t0, t1, b), lerp(s0, s1, a2), lerp(t0, t1, b2), col, l), o = P((s0 + s1) / 2, (t0 + t1) / 2), T = z => tone(o[0], o[1], z, 0.1); c.save(); c.translate(0.3 * u, 0.55 * u); at(-0.03, 0, 1.03, 1.04, 'rgb(8,5,14)'); c.restore(); at(0, 0, 1, 1, T([0.3, 0.17, 0.15])); at(0.06, 0.06, 0.94, 0.9, T([0.46, 0.28, 0.22]));
      at(0.36, 0.05, 0.64, 0.5, T([0.3, 0.52, 0.95])); at(0.36, 0.5, 0.64, 0.95, T([0.26, 0.66, 0.42])); at(0.05, 0.33, 0.4, 0.68, T([0.98, 0.72, 0.24])); at(0.6, 0.33, 0.95, 0.68, T([0.92, 0.28, 0.38])); at(0.38, 0.35, 0.62, 0.66, T([0.95, 0.86, 0.7]));
      // Basket and plate: shapes with a warm edge on the side of the light
      const shape = (x, y, d) => { c.fillStyle = tone(x, y, [0.24, 0.15, 0.17]); d(0); c.fill(); c.save(); d(0); c.clip(); c.strokeStyle = 'rgb(196,122,72)'; c.lineWidth = 0.75 * u; d(1); c.stroke(); c.restore(); }; let b = P(0.17, 0.42); const [bx, by] = b; c.strokeStyle = tone(bx, by, [0.3, 0.18, 0.17]); c.lineWidth = 0.7 * u; c.beginPath(); c.ellipse(bx, by - 3 * u, 2.6 * u, 3.1 * u, 0, Math.PI, 0); c.stroke(); c.strokeStyle = 'rgb(170,104,66)'; c.lineWidth = 0.45 * u; c.beginPath(); c.ellipse(bx, by - 3 * u, 2.7 * u, 3.2 * u, 0, -1.1, 0); c.stroke();
      shape(bx, by, k => { c.beginPath(); c.moveTo(bx - 3.6 * u, by - 3.1 * u); c.lineTo(bx + 3.6 * u - k * 0.1 * u, by - 3.1 * u); c.lineTo(bx + 2.9 * u, by + 0.5 * u); c.lineTo(bx - 2.9 * u, by + 0.5 * u); c.closePath(); }); c.fillStyle = tone(bx, by, [0.62, 0.5, 0.56]); c.beginPath(); c.ellipse(bx - 0.2 * u, by - 3 * u, 3.3 * u, 0.7 * u, 0, 0, 7); c.fill();
      b = P(0.81, 0.36); c.fillStyle = tone(b[0], b[1], [0.6, 0.52, 0.6]); c.beginPath(); c.ellipse(b[0], b[1], 2.6 * u, 0.9 * u, 0, 0, 7); c.fill(); c.fillStyle = tone(b[0], b[1], [0.5, 0.28, 0.14], 0.1); c.beginPath(); c.ellipse(b[0], b[1] - 0.8 * u, 1.7 * u, 0.9 * u, 0, 0, 7); c.fill();
      // The lantern stands in the grass beside it
      c.fillStyle = 'rgb(40,24,34)'; c.fillRect(lx - 1.5 * u, ly + 0.1 * u, 3 * u, 0.8 * u); c.fillRect(lx - 1.2 * u, ly - 5 * u, 2.4 * u, 0.8 * u); c.strokeStyle = 'rgb(88,56,52)'; c.lineWidth = 0.45 * u; c.beginPath(); c.ellipse(lx, ly - 5 * u, 1.1 * u, 1.5 * u, 0, Math.PI, 0); c.stroke(); c.fillStyle = 'rgb(236,146,62)'; c.fillRect(lx - 1.15 * u, ly - 4.2 * u, 2.3 * u, 4.3 * u); c.fillStyle = 'rgb(255,226,150)'; c.beginPath(); c.ellipse(lx, ly - 1.8 * u, 0.75 * u, 1.5 * u, 0, 0, 7); c.fill();
      for (let i = 0; i < 6; i++) blade(lx + (i - 2.5) * 0.8 * u, ly + 1.5 * u, (1 + hash(i, 61)) * u, (i - 2.5) * 0.2 * u, 0.9);
      for (let x = 0; x < tip - 2 * u; x += 1) { const y = back(x), v = hash(x | 0, 91); if (v > 0.5) blade(x, y + 0.5 * u, (0.7 + v) * u, (v - 0.7) * 2 * u, 0.75 * v, 0.45); }
      // Reeds, at the tip and by the card, and the post for the rope
      for (const [mid, many, tall] of [[tip * 0.975, 7, 5.5], [q.x0 - 6 * u, 9, 6.5], [tip * 0.18, 8, 6]]) for (let i = 0; i < many; i++) { const x = mid + (hash(i, mid | 0) - 0.5) * 6.5 * u, y = Math.min(front(x) - 0.4 * u, back(x) + 1.4 * u + hash(i, 71) * u), l = tall * (0.6 + 0.6 * hash(i, 72)) * u, d = (hash(i, 73) - 0.35) * 2.6 * u; blade(x, y, l, d, 0.15 + 0.4 * hash(i, 74), 0.5); if (i % 3 === 0) { c.strokeStyle = tone(x, y, [0.3, 0.17, 0.2]); c.lineWidth = 0.95 * u; c.beginPath(); c.moveTo(x + d * 0.86, y - l * 0.88); c.lineTo(x + d, y - l - 0.8 * u); c.stroke(); } }
      const px = tip - 3 * u, py = lerp(back(px), front(px), 0.45); c.fillStyle = tone(px, py, [0.32, 0.22, 0.24]); c.fillRect(px - 0.55 * u, py - 3.6 * u, 1.1 * u, 4 * u); c.fillStyle = tone(px, py, [0.55, 0.38, 0.36]); c.fillRect(px - 0.55 * u, py - 3.8 * u, 1.1 * u, 0.6 * u); q.post = { x: px, y: py - 3 * u }; q.front = front;
    }, { ramp: 'foliage', fill: 0.9, ink: 1.22, grain: 0.05 });
    return Object.assign(q, { fb, top, lx, ly, S, key: key(S) });
  }
  const key = S => [S.cols, S.rows, S.layout.card ? S.layout.card.x1 : 0, S.boat ? Math.round(S.boat.x) : 0].join();

  N.draw = function (fb, S, near, clock) {
    if (!baked || baked.S !== S || baked.key !== key(S)) baked = paint(S, place(S)); const q = baked, { u, A, lx, ly } = q, f = q.fb, still = calm.matches, k = 1 + near * 0.16; N.at = N.spot(S);
    for (let r = 0, j = 0; r < f.rows; r++) for (let c = 0; c < f.cols; c++, j++) { if (f.cov[j] < 0.05 && f.lov[j] < 0.05 || !fb.inside(c, r + q.top)) continue; const i = (r + q.top) * fb.cols + c; fb.halves(i, f.br[j] * k, f.bg[j] * k, f.bb[j] * k, f.cov[j], f.lr[j] * k, f.lg[j] * k, f.lb[j] * k, f.lov[j]); if (f.gl[j]) fb.ink(i, f.gl[j], f.ir[j] * k, f.ig[j] * k, f.ib[j] * k, f.ia[j], 0); }
    // The rope to the bow, slack, and it follows the boat
    if (S.boat && S.boat.pole !== undefined) { const B = S.boat, a = q.post, bx = B.x - 11.3 * B.k, by = B.row * A + B.bob - 2.5 * B.k + 11.3 * B.k * -B.tilt, n = Math.ceil((bx - a.x) * 2); for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(a.x, bx, t), y = lerp(a.y, by, t) + Math.sin(t * Math.PI) * 1.8 * u, c = Math.floor(x), r = Math.floor(y / A); if (!fb.inside(c, r)) continue; const up = y / A - r < 0.5, j = r * fb.cols + c; fb.halves(j, 0.33, 0.24, 0.3, up ? 0.62 : 0, 0.33, 0.24, 0.3, up ? 0 : 0.62); } }
    const e = (still ? 1 : 0.9 + 0.1 * Noise.noise2(clock * 2.2, 5) + 0.06 * Noise.noise2(clock * 6.5, 9)) * (0.85 + near * 0.4), y = ly - 1.8 * u, R = 12 * u;
    for (let r = Math.max(0, Math.floor((y - R) / A)); r <= Math.min(fb.rows - 1, (y + R) / A); r++) for (let c = Math.max(0, Math.floor(lx - R)); c <= Math.min(fb.cols - 1, lx + R); c++) { const d = Math.hypot(c + 0.5 - lx, ((r + 0.5) * A - y) * 1.25) / R; if (d < 1) fb.light(r * fb.cols + c, 1, 0.56, 0.24, (1 - d) * (1 - d) * 0.34 * e); }
    for (let c = 0; c < q.tip; c++) { const y2 = q.front(c + 0.5) + 0.5 * A, r = Math.floor(y2 / A), v = hash(c >> 1, 7), z = 0.5 + 0.5 * Math.sin(c * 0.35 / u + 4 * v - (still ? 0 : clock * 0.9)); if (r < fb.rows && z > 0.34) fb.ink(r * fb.cols + c, WAVE[(v * 4) | 0], 0.5, 0.46, 0.86, z * 0.5, z * 0.12); }
    const c0 = Math.floor(lx), r0 = Math.floor(y / A); if (fb.inside(c0, r0)) fb.ink(r0 * fb.cols + c0, glyph('◆'), 1, 0.86, 0.55, 0.9, 0.9 * e);
    // What of it lies on the water below: short strokes that come and go
    const y1 = q.front(lx) + 0.4 * u; for (let r = Math.ceil(y1 / A); r < fb.rows; r++) { const d = r - y1 / A, wide = (1.6 + d * 0.8) * u * (still ? 1 : 0.9 + 0.5 * Noise.noise2(r * 0.9, clock * 0.8 + 3)), mid = lx + (S.ripple ? S.ripple.at(clamp(lx | 0, 0, fb.cols - 1), Math.max(0, r - S.hz)) * 3 : 0); for (let c = Math.max(0, Math.floor(mid - wide)); c <= Math.min(fb.cols - 1, mid + wide); c++) { const v = (c + 0.5 - mid) / wide, s = still ? 0.6 : 0.5 + 0.5 * Math.sin(r * 2.3 - clock * 1.3 + c * 0.7 + 3 * hash(c >> 1, r)), z = (1 - v * v) * (0.25 + 0.75 * s) * e * Math.exp(-d * 0.12); if (z < 0.08) continue; const i = r * fb.cols + c; fb.light(i, 1, 0.52, 0.2, z * 0.42); if (z > 0.28) fb.ink(i, WAVE[(hash(c, r) * 4) | 0], 1, 0.66, 0.34, Math.min(1, z), z * 0.5); } }
  };
  return N;
})();
