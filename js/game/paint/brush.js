/* ========================================
   PAINT / BRUSH
   The colours on the canvas and everything that can be done to them. Knows nothing of the page.

     const b = PaintBrush(px, w, h, walls)    px: Float32Array, three numbers per point   walls: lines to stop at, or null
     b.down(x, y, { tool, color: [r, g, b], size, mirror })   b.move(x, y)   b.up()       in points
     b.undo()  b.redo()  b.can -> [undo, redo]
     b.dirty -> [x0, y0, x1, y1] or null        what has changed since b.clean()
     b.px  b.used                                used: how much of the paper has colour, 0 to 1
     PaintBrush.TOOLS   PaintBrush.STAMPS        what there is, and how wide each size of a tool is

   A stroke is laid over what was there when it began: it never gets darker by going over itself.
   ======================================== */

const PaintBrush = (function () {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, { hash2, noise2 } = WOL.Noise;
  // Radius in points for the four sizes; much: how strong; soft: how far it fades at the edge
  const TOOLS = {
    brush: { r: [1, 2, 3.6, 6.5], much: 1, soft: 0.9 }, water: { r: [2.2, 4, 7, 11], much: 0.42, soft: 0.45, wet: true }, pencil: { r: [0.5, 0.8, 1.2, 1.8], much: 0.92, soft: 0.6, grain: true },
    sponge: { r: [2.5, 4.5, 7.5, 12], much: 0.95, soft: 1, holes: true }, finger: { r: [1.6, 2.8, 4.6, 7.5], drag: true }, rubber: { r: [1.2, 2.6, 5, 9], much: 1, soft: 0.8, paper: true }, bucket: { r: [0, 0, 0, 0], fill: true }, stamp: { r: [4, 6.5, 10, 15], stamp: true }, drop: { r: [0, 0, 0, 0], pick: true }
  };
  // Drawn with the brush of a canvas, 2 by 2 around the middle. light and dark: two more tones of the same colour
  const heart = c => { c.beginPath(); c.moveTo(0, 0.86); c.bezierCurveTo(-1.35, -0.1, -0.9, -0.95, -0.42, -0.9); c.bezierCurveTo(-0.15, -0.88, 0, -0.62, 0, -0.45); c.bezierCurveTo(0, -0.62, 0.15, -0.88, 0.42, -0.9); c.bezierCurveTo(0.9, -0.95, 1.35, -0.1, 0, 0.86); c.fill(); };
  const oval = (c, x, y, a, b, t) => { c.beginPath(); c.ellipse(x, y, a, b, t || 0, 0, TAU); c.fill(); }, star = (c, r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, q = i & 1 ? r * 0.46 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); };
  const STAMPS = {
    heart: ['Corazón', (c, m, l) => { heart(c); c.fillStyle = l; oval(c, -0.42, -0.5, 0.2, 0.14, -0.6); }],
    star: ['Estrella', (c, m, l) => { star(c, 1); c.fillStyle = l; star(c, 0.45); }],
    flower: ['Flor', (c, m, l, d) => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * TAU; oval(c, Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0.4, 0.34, a); } c.fillStyle = d; oval(c, 0, 0, 0.27, 0.27); }],
    leaf: ['Hoja', (c, m, l, d) => { c.beginPath(); c.moveTo(-0.9, 0.7); c.quadraticCurveTo(-0.8, -0.8, 0.95, -0.85); c.quadraticCurveTo(0.8, 0.8, -0.9, 0.7); c.fill(); c.strokeStyle = d; c.lineWidth = 0.13; c.beginPath(); c.moveTo(-0.95, 0.8); c.quadraticCurveTo(-0.1, 0.1, 0.55, -0.5); c.stroke(); }],
    paw: ['Huellita', c => { oval(c, 0, 0.36, 0.52, 0.44); oval(c, -0.68, -0.16, 0.22, 0.29, -0.35); oval(c, 0.68, -0.16, 0.22, 0.29, 0.35); oval(c, -0.26, -0.58, 0.22, 0.31); oval(c, 0.26, -0.58, 0.22, 0.31); }],
    moon: ['Luna', c => { c.beginPath(); c.arc(0, 0, 0.92, 0.75, TAU - 0.75); c.quadraticCurveTo(-0.3, 0, 0.67, 0.63); c.fill(); }],
    cloud: ['Nube', c => { oval(c, -0.52, 0.18, 0.44, 0.36); oval(c, 0.52, 0.18, 0.44, 0.36); oval(c, 0, -0.1, 0.52, 0.5); c.fillRect(-0.55, 0.1, 1.1, 0.44); }],
    butterfly: ['Mariposa', (c, m, l, d) => { for (const s of [-1, 1]) { oval(c, s * 0.52, -0.36, 0.48, 0.4, s * -0.6); oval(c, s * 0.4, 0.42, 0.34, 0.36, s * 0.5); } c.fillStyle = l; for (const s of [-1, 1]) oval(c, s * 0.55, -0.38, 0.2, 0.16, s * -0.6); c.fillStyle = d; oval(c, 0, 0, 0.12, 0.62); }]
  };
  const css = c => 'rgb(' + c.map(v => Math.round(v)).join(',') + ')', near = (c, to, k) => c.map((v, i) => v + (to[i] - v) * k);
  function stampOf(id, r, color) {
    const s = Math.ceil(r * 2 + 3), k = 4, c = document.createElement('canvas'); c.width = c.height = s * k; const g = c.getContext('2d'); g.translate(s * k / 2, s * k / 2); g.scale(r * k, r * k); g.lineCap = 'round'; g.fillStyle = css(color); STAMPS[id][1](g, css(color), css(near(color, [255, 250, 235], 0.5)), css(near(color, [60, 20, 40], 0.38)));
    const o = document.createElement('canvas'); o.width = o.height = s; const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, s, s); return q.getImageData(0, 0, s, s);
  }

  function make(px, w, h, walls) {
    const N = { px, dirty: null }, n = w * h, past = [], future = [], PAPER = WOL.Paintings.PAPER; let q = null, base = null, cov = null, last = null, carry = null, seed = 0;
    const snap = () => Uint8Array.from(px), put = s => { px.set(s); touch(0, 0, w, h); };
    const touch = (x0, y0, x1, y1) => { x0 = clamp(Math.floor(x0), 0, w); y0 = clamp(Math.floor(y0), 0, h); x1 = clamp(Math.ceil(x1), 0, w); y1 = clamp(Math.ceil(y1), 0, h); if (x1 <= x0 || y1 <= y0) return; const d = N.dirty; N.dirty = d ? [Math.min(d[0], x0), Math.min(d[1], y0), Math.max(d[2], x1), Math.max(d[3], y1)] : [x0, y0, x1, y1]; };
    N.clean = () => { N.dirty = null; };
    function lay(i, a) {
      if (a <= cov[i]) return; cov[i] = a; const T = q.T, k = a * T.much; for (let j = 0; j < 3; j++) { const b = base[i * 3 + j], c = T.paper ? PAPER[j] : q.color[j], to = T.wet ? c * (0.35 + 0.65 * b / 255) : c; px[i * 3 + j] = b + (to - b) * k; }
    }
    function dab(x, y) {
      const T = q.T, r = q.r, s = r + 1.2, x0 = Math.max(0, Math.floor(x - s)), x1 = Math.min(w - 1, Math.ceil(x + s)), y0 = Math.max(0, Math.floor(y - s)), y1 = Math.min(h - 1, Math.ceil(y + s)); seed++;
      for (let v = y0; v <= y1; v++) for (let u = x0; u <= x1; u++) {
        const d = Math.hypot(u + 0.5 - x, v + 0.5 - y); let a;
        if (T.wet) a = clamp((r * (0.86 + 0.3 * noise2(u * 0.33 + 9, v * 0.33)) - d) / (r * T.soft) + 0.25, 0, 1) * (0.84 + 0.26 * noise2(u * 0.5, v * 0.5 + 30)); else a = clamp((r - d) / T.soft + 0.5, 0, 1); if (a <= 0) continue;
        if (T.grain) a *= hash2(u, v) < 0.86 ? 1 : 0.45; if (T.holes && hash2(u * 3 + seed, v * 5 + seed * 7) < 0.86 + 0.13 * d / r) continue; lay(v * w + u, Math.min(1, a));
      } touch(x0, y0, x1 + 1, y1 + 1);
    }
    // The finger takes along what lies under it
    function drag(x, y, side) {
      const r = q.r, s = Math.ceil(r), D = s * 2 + 1, c = carry[side] || (carry[side] = new Float32Array(D * D * 3).fill(-1)), cx = Math.floor(x), cy = Math.floor(y); for (let v = -s; v <= s; v++) for (let u = -s; u <= s; u++) {
        const X = cx + u, Y = cy + v, d = Math.hypot(u, v); if (X < 0 || Y < 0 || X >= w || Y >= h || d > r) continue; const i = (Y * w + X) * 3, j = ((v + s) * D + u + s) * 3, k = 0.8 * clamp((r - d) / (r * 0.5) + 0.2, 0, 1); for (let e = 0; e < 3; e++) { const was = c[j + e] < 0 ? px[i + e] : c[j + e], now = px[i + e] + (was - px[i + e]) * k; c[j + e] = was + (px[i + e] - was) * 0.24; px[i + e] = now; }
      } touch(cx - s, cy - s, cx + s + 1, cy + s + 1);
    }
    function pour(x, y) {
      x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h) return false; const at = y * w + x, c = [px[at * 3], px[at * 3 + 1], px[at * 3 + 2]], seen = new Uint8Array(n), list = [at], wall = i => walls && walls[i] > 0.52, like = i => Math.abs(px[i * 3] - c[0]) + Math.abs(px[i * 3 + 1] - c[1]) + Math.abs(px[i * 3 + 2] - c[2]) < 66; if (wall(at)) return pourNear(x, y); if (Math.abs(q.color[0] - c[0]) + Math.abs(q.color[1] - c[1]) + Math.abs(q.color[2] - c[2]) < 3) return false; seen[at] = 1;
      for (let k = 0; k < list.length; k++) { const i = list[k], X = i % w; for (const j of [X ? i - 1 : -1, X < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !seen[j] && like(j) && !wall(j)) { seen[j] = 1; list.push(j); } }
      // Half a point under the lines, so that no paper is left along them
      const edge = []; if (walls) for (const i of list) { const X = i % w; for (const j of [X ? i - 1 : -1, X < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !seen[j] && walls[j] > 0.2) { seen[j] = 1; edge.push(j); } }
      for (const i of list.concat(edge)) for (let j = 0; j < 3; j++) px[i * 3 + j] = q.color[j]; touch(0, 0, w, h); return true;
    }
    // On a line: the free point next to it
    function pourNear(x, y) { for (let r = 1; r < 4; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < w && Y < h && walls[Y * w + X] <= 0.52) return pour(X, Y); } return false; }
    function press(x, y, flip) {
      const s = stampOf(q.stamp, q.r, q.color), S = s.width, x0 = Math.round(x - S / 2), y0 = Math.round(y - S / 2); for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const X = x0 + u, Y = y0 + v, j = (v * S + (flip ? S - 1 - u : u)) * 4, a = s.data[j + 3] / 255; if (!a || X < 0 || Y < 0 || X >= w || Y >= h) continue; const i = (Y * w + X) * 3; for (let e = 0; e < 3; e++) px[i + e] += (s.data[j + e] - px[i + e]) * a; } touch(x0, y0, x0 + S, y0 + S);
    }
    const both = fn => { fn(0); if (q.mirror) fn(1); }, other = (x, side) => side ? w - x : x;
    N.down = function (x, y, o) {
      if (q) N.up(); const T = TOOLS[o.tool]; if (T.pick) { const i = (clamp(Math.floor(y), 0, h - 1) * w + clamp(Math.floor(x), 0, w - 1)) * 3; return [px[i], px[i + 1], px[i + 2]]; }
      const was = snap(); q = Object.assign({ T, r: T.r[o.size] }, o); if (T.fill || T.stamp) { let did = false; both(s => { if (T.fill) did = pour(other(x, s), y) || did; else { press(other(x, s), y, s); did = true; } }); q = null; if (did) { past.push(was); future.length = 0; if (past.length > 60) past.shift(); } return did; }
      past.push(was); future.length = 0; if (past.length > 60) past.shift(); base = Float32Array.from(px); cov = new Float32Array(n); carry = []; last = [x, y]; spot(x, y); return true;
    };
    const spot = (x, y) => both(s => q.T.drag ? drag(other(x, s), y, s) : dab(other(x, s), y));
    N.move = function (x, y) { if (!q) return; const step = q.T.drag ? Math.max(0.6, q.r * 0.2) : q.T.holes ? q.r * 0.6 : Math.max(0.3, q.r * 0.28), d = Math.hypot(x - last[0], y - last[1]), k = Math.floor(d / step); if (!k) return; const [a, b] = last; for (let i = 1; i <= k; i++) spot(a + (x - a) * i * step / d, b + (y - b) * i * step / d); last = [a + (x - a) * k * step / d, b + (y - b) * k * step / d]; };
    N.up = () => { q = base = cov = carry = null; };
    N.undo = () => { N.up(); if (!past.length) return false; future.push(snap()); put(past.pop()); return true; }; N.redo = () => { N.up(); if (!future.length) return false; past.push(snap()); put(future.pop()); return true; };
    Object.defineProperty(N, 'can', { get: () => [!!past.length, !!future.length] }); Object.defineProperty(N, 'busy', { get: () => !!q });
    Object.defineProperty(N, 'used', { get() { let k = 0; for (let i = 0; i < n; i++) if (Math.abs(px[i * 3] - PAPER[0]) + Math.abs(px[i * 3 + 1] - PAPER[1]) + Math.abs(px[i * 3 + 2] - PAPER[2]) > 24) k++; return k / n; } });
    return N;
  }
  make.TOOLS = TOOLS; make.STAMPS = STAMPS; make.stampOf = stampOf; return make;
})();
