/* ========================================
   PARQUÉS / PIECES
   The pieces and the dice. The pieces are turned and lit in the workshop of the chess (js/game/chess/sets.js):
   here is only their line and their coat. The dice are cubes with round corners that can lie in any way.

     ParquesPieces.COLORS[id]        { name, hex, deep, pale }     ParquesPieces.seats(n) -> the colours by place
     ParquesPieces.sprite(set, color, size)      -> canvas, or null while the workshop is busy. size as `square` there
     ParquesPieces.SETS[id]          { name, coat(color) -> as in ChessSets, form }
     ParquesDice.picture(style, turn, size)      -> canvas: a die of that size in real pixels, turned like that
     ParquesDice.lying(value, yaw)   how it lies with that value on top     ParquesDice.spin(turn, axis, angle)
     ParquesDice.STYLES[id]          { name, body, mark, ... }
   ======================================== */

const ParquesPieces = (function () {
  const Z = ChessSets, { noise, hex, clamp, mix } = Z, N = { SETS: {}, COLORS: {
    rojo: { name: 'Rojo', hex: '#d63f52', deep: '#86182f', pale: '#ff9aa0' }, azul: { name: 'Azul', hex: '#3f78cf', deep: '#1c3f86', pale: '#9cc6ff' }, amarillo: { name: 'Amarillo', hex: '#f2b632', deep: '#a5660f', pale: '#ffe79a' },
    verde: { name: 'Verde', hex: '#3f9a5a', deep: '#17583a', pale: '#a2e0a0' }, morado: { name: 'Morado', hex: '#8a58c4', deep: '#4b2681', pale: '#d2b0ff' }, naranja: { name: 'Naranja', hex: '#ea7a2c', deep: '#97400e', pale: '#ffc48a' } } };
  // By place, against the clock, beginning near her and to the right
  N.seats = n => n === 6 ? ['verde', 'naranja', 'rojo', 'azul', 'morado', 'amarillo'] : ['verde', 'rojo', 'azul', 'amarillo'];

  // A round foot, a waist, a collar and a head: it is known from far away by its colour, from near by its shine
  const arc = (r, y, from, to) => Array.from({ length: 11 }, (_, i) => { const a = mix(from, to, i / 10); return [Math.max(0, r * Math.cos(a)), y + r * Math.sin(a)]; });
  const LINE = [[0, 0], [0.285, 0], [0.285, 0], [0.3, 0.03], [0.3, 0.075], [0.282, 0.105], [0.282, 0.105], [0.262, 0.112], [0.255, 0.15], [0.205, 0.235], [0.15, 0.36], [0.122, 0.49], [0.122, 0.49], [0.186, 0.505], [0.198, 0.53], [0.182, 0.555], [0.122, 0.565], [0.122, 0.565], ...arc(0.178, 0.7, -0.86, Math.PI / 2)];
  const turned = (put, kind, step, { spin }) => { put.id = 0; spin(LINE); return true; };
  // Lacquer over wood: the foot and the ring stay bare
  const lacquer = c => { const a = hex(c.hex), d = hex(c.deep), w = hex('#f0cd94'), v = hex('#b98348'); return { gloss: 0.75, sharp: 52, coat: 0.42, edge: c.deep, edgeK: 0.85, lift: 0.14, halo: hex(c.pale), deep: 0.6, paint(q) {
    const { x, y, z } = q, bare = y < 0.03 || y > 0.496 && y < 0.562, r = Math.sin((Math.hypot(x + 0.3, z - 0.2) * 24 + noise(x * 4, y * 2, z * 4) * 4) * 2) * 0.5 + 0.5, k = bare ? r * 0.7 : clamp(0.06 + r * 0.1 + Math.max(0, 0.3 - y) * 0.5, 0, 1), p = bare ? w : a, s = bare ? v : d; for (let i = 0; i < 3; i++) q.c[i] = mix(p[i], s[i], k); q.glow = 0.04; } }; };
  N.SETS.madera = { name: 'Fichas de madera', coat: lacquer, form: turned };
  // They live in the chess workshop under names of their own, out of sight of its showcase
  const known = new Set(); function register(set, color) { const id = 'pq-' + set + '-' + color; if (!known.has(id)) { known.add(id); const s = N.SETS[set], m = s.coat(N.COLORS[color], color); Object.defineProperty(Z.PIECES, id, { value: { name: s.name, form: (put, kind, step, tools) => s.form(put, kind, step, tools, color), light: m, dark: m }, enumerable: false }); } return id; }
  N.sprite = (set, color, size) => Z.sprite(register(N.SETS[set] ? set : 'madera', color), 0, 1, size);
  return N;
})();

const ParquesDice = (function () {
  const Z = ChessSets, { hex, clamp, mix, noise } = Z, N = { STYLES: { hueso: { name: 'De hueso', body: '#fff3dc', shade: '#d3a877', mark: '#7c1f38', one: '#d8304e', gloss: 0.5 } } }, st = Math.sin(0.72), ct = Math.cos(0.72), TAU = Math.PI * 2;
  const mul = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]); return o; }, about = (x, y, z, f) => { const c = Math.cos(f), s = Math.sin(f), k = 1 - c; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; };
  N.spin = (turn, [x, y, z], f) => mul(about(x, y, z, f), turn);
  // Which face looks up: 1 +y, 6 -y, 2 +z, 5 -z, 3 +x, 4 -x. Opposite ones make seven
  const Q = Math.PI / 2, UP = { 1: about(1, 0, 0, 0), 6: about(1, 0, 0, Math.PI), 2: about(1, 0, 0, -Q), 5: about(1, 0, 0, Q), 3: about(0, 0, 1, Q), 4: about(0, 0, 1, -Q) }; N.lying = (v, yaw) => mul(about(0, 1, 0, yaw || 0), UP[v]);
  N.value = m => { let best = 1, top = -9; for (const [v, y] of [[1, m[4]], [6, -m[4]], [2, m[5]], [5, -m[5]], [3, m[3]], [4, -m[3]]]) if (y > top) { top = y; best = v; } return best; };
  const D = 0.46, PIPS = { 1: [[0, 0]], 2: [[-D, -D], [D, D]], 3: [[-D, -D], [0, 0], [D, D]], 4: [[-D, -D], [D, D], [-D, D], [D, -D]], 5: [[-D, -D], [D, D], [-D, D], [D, -D], [0, 0]], 6: [[-D, -D], [-D, 0], [-D, D], [D, -D], [D, 0], [D, D]] };
  const kept = new Map(), heart = (u, v) => { const x = u * 2.7, y = -v * 2.7 + 0.12, q = x * x + y * y - 1; return q * q * q - x * x * y * y * y < 0; };
  N.picture = function (style, m, size) {
    const key = style + '|' + Math.round(size) + '|' + m.map(v => v.toFixed(2)).join(), old = kept.get(key); if (old) return old; const S = N.STYLES[style] || N.STYLES.hueso, W = Math.ceil(size * 1.9), c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), img = g.createImageData(W, W), P = img.data, body = hex(S.body), shade = hex(S.shade), mark = hex(S.mark), one = hex(S.one || S.mark), k = 2 / size, R = 0.26, B = 1 - R, L = [-0.52, 0.72, 0.46], half = 2;
    for (let Y = 0; Y < W; Y += half) for (let X = 0; X < W; X += half) {
      // From above and in front, straight lines of sight: march until it touches
      const sx = (X + 1 - W / 2) * k, sy = -(Y + 1 - W / 2) * k; if (sx * sx + sy * sy > 3) continue; let ox = sx, oy = sy * ct + 3 * st, oz = -sy * st + 3 * ct, t = 0, hit = false, px, py, pz, q0, q1, q2;
      const ax = m[0] * ox + m[3] * oy + m[6] * oz, ay = m[1] * ox + m[4] * oy + m[7] * oz, az = m[2] * ox + m[5] * oy + m[8] * oz, dx = -(m[3] * st + m[6] * ct), dy = -(m[4] * st + m[7] * ct), dz = -(m[5] * st + m[8] * ct);
      for (let i = 0; i < 26; i++) { px = ax + dx * t; py = ay + dy * t; pz = az + dz * t; q0 = Math.max(0, Math.abs(px) - B); q1 = Math.max(0, Math.abs(py) - B); q2 = Math.max(0, Math.abs(pz) - B); const d = Math.sqrt(q0 * q0 + q1 * q1 + q2 * q2) - R; if (d < 0.012) { hit = true; break; } t += d; if (t > 6) break; } if (!hit) continue;
      const l = Math.hypot(q0, q1, q2) || 1, n = [q0 * Math.sign(px) / l, q1 * Math.sign(py) / l, q2 * Math.sign(pz) / l], w = [m[0] * n[0] + m[1] * n[1] + m[2] * n[2], m[3] * n[0] + m[4] * n[1] + m[5] * n[2], m[6] * n[0] + m[7] * n[1] + m[8] * n[2]], a = [Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])], big = a[0] > a[1] ? a[0] > a[2] ? 0 : 2 : a[1] > a[2] ? 1 : 2;
      const [v, u0, v0] = big === 0 ? [n[0] > 0 ? 3 : 4, pz, py] : big === 1 ? [n[1] > 0 ? 1 : 6, px, pz] : [n[2] > 0 ? 2 : 5, px, py], key1 = Math.max(0, w[0] * L[0] + w[1] * L[1] + w[2] * L[2]), lit = 0.36 + 0.24 * Math.max(0, w[1]) + 0.6 * key1, sp = Math.pow(Math.max(0, 2 * key1 * (w[1] * st + w[2] * ct) - (L[1] * st + L[2] * ct)), 22) * S.gloss, edge = 1 - a[big]; let col = body, pit = 1;
      for (const [x, y] of PIPS[v]) { const e = Math.hypot(u0 - x, v0 - y), r = v === 1 ? 0.34 : 0.185; if (v === 1 ? heart((u0 - x) / 0.94, (big === 1 ? v0 : -v0) - y) : e < r) { col = v === 1 ? one : mark; pit = 0.86 + 0.3 * ((u0 - x) + (v0 - y)); } } const grain = 0.97 + 0.07 * noise(px * 5, py * 5, pz * 9);
      const o = [0, 1, 2].map(i => clamp((mix(shade[i], col[i], clamp(lit * 1.05, 0, 1)) * (0.5 + 0.56 * lit) * pit * grain + sp * 0.6 + edge * 0.1) * [1.02, 0.98, 0.9][i], 0, 1) * 255); for (let y = Y; y < Math.min(W, Y + half); y++) for (let x = X; x < Math.min(W, X + half); x++) { const i = (y * W + x) * 4; P[i] = o[0]; P[i + 1] = o[1]; P[i + 2] = o[2]; P[i + 3] = 255; }
    }
    // A dark line around it, so that it stands out on the light squares too
    const A = new Uint8Array(W * W); for (let i = 0; i < A.length; i++) A[i] = P[i * 4 + 3] ? 1 : 0; const e = Math.max(2, Math.round(size / 26)); for (let y = e; y < W - e; y++) for (let x = e; x < W - e; x++) { const i = y * W + x; if (A[i] || !(A[i - e] || A[i + e] || A[i - e * W] || A[i + e * W])) continue; const j = i * 4; P[j] = 74; P[j + 1] = 32; P[j + 2] = 34; P[j + 3] = 230; }
    Z.typed(img, Math.max(4, Math.round(Z.cell(60) * 0.9)), { between: 0.86, ink: 1.06, own: 0.72 }); g.putImageData(img, 0, 0); kept.set(key, c); if (kept.size > 40) kept.delete(kept.keys().next().value); return c;
  };
  return N;
})();
