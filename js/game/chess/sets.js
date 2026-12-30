/* ========================================
   CHESS / SETS
   The pieces, turned on a lathe: each is a line spun around its middle (the knight is
   carved), made of points in space, then lit like wood on a table by a window.

     ChessSets.sprite(style, side, kind, square)   -> canvas, or null while the workshop is busy
         side 0 light, 1 dark; kind 1..6 (pawn, knight, bishop, rook, queen, king)
         square: how wide a field is, in real pixels. The canvas is WIDE x TALL fields,
         and the middle of the foot is at (WIDE / 2, FOOT) fields from its top left corner
     ChessSets.work(ms)       some milliseconds of carving; true: everything asked for is ready
     ChessSets.PIECES[id]     { name, light, dark }: a material for either side
     ChessSets.BOARDS[id]     { name, light, dark, frame, ... }: see board.js

   ChessSets.typed(image, cell, how)   writes a picture in characters

   A shape is only calculated once for a size; another style is only another coat.
   ======================================== */

const ChessSets = (function () {
  const Z = { WIDE: 1.3, TALL: 1.72, FOOT: 1.36 }, SS = 3, TILT = 0.5, ct = Math.cos(TILT), st = Math.sin(TILT);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const hash = (x, y, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function noise(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = v => v * v * (3 - 2 * v), u = s(x - i), v = s(y - j), w = s(z - k), L = (a, b, t) => a + (b - a) * t;
    return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
  }
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);

  /* ---------- Shapes ----------
     [distance from the middle, height], from the foot up, in fields. The same place twice: a sharp edge */

  const foot = r => [[0, 0], [r, 0], [r, 0], [r + 0.012, 0.022], [r + 0.012, 0.06], [r - 0.006, 0.085], [r - 0.006, 0.085], [r - 0.032, 0.098], [r - 0.03, 0.125], [r - 0.062, 0.158], [r - 0.062, 0.158]];
  const ball = (r, y, from, to) => { const o = []; for (let i = 0; i <= 10; i++) { const a = mix(from, to, i / 10); o.push([Math.max(0, r * Math.cos(a)), y + r * Math.sin(a)]); } return o; };
  const LATHE = {
    1: [...foot(0.265), [0.165, 0.215], [0.118, 0.31], [0.1, 0.415], [0.1, 0.415], [0.17, 0.432], [0.182, 0.452], [0.165, 0.474], [0.1, 0.486], [0.1, 0.486], ...ball(0.152, 0.612, -0.96, Math.PI / 2)],
    2: [...foot(0.3), [0.25, 0.186], [0.262, 0.212], [0.25, 0.236], [0, 0.25]],
    3: [...foot(0.29), [0.17, 0.235], [0.116, 0.38], [0.1, 0.545], [0.1, 0.545], [0.178, 0.558], [0.19, 0.578], [0.17, 0.598], [0.118, 0.606], [0.118, 0.606], [0.138, 0.622], [0.138, 0.638], [0.104, 0.652], [0.104, 0.652], [0.15, 0.7], [0.162, 0.76], [0.142, 0.835], [0.1, 0.9], [0.046, 0.94], [0.03, 0.948], [0.03, 0.948], ...ball(0.044, 0.982, -0.85, Math.PI / 2)],
    4: [...foot(0.3), [0.21, 0.225], [0.17, 0.32], [0.155, 0.47], [0.158, 0.515], [0.158, 0.515], [0.198, 0.53], [0.204, 0.55], [0.186, 0.566], [0.186, 0.566], [0.216, 0.6], [0.222, 0.615], [0.222, 0.735], [0.218, 0.745], [0.218, 0.745], [0.152, 0.745], [0.152, 0.745], [0.148, 0.668], [0.148, 0.668], [0, 0.66]],
    5: [...foot(0.31), [0.186, 0.245], [0.124, 0.42], [0.108, 0.65], [0.108, 0.65], [0.19, 0.664], [0.204, 0.686], [0.184, 0.708], [0.126, 0.716], [0.126, 0.716], [0.15, 0.734], [0.148, 0.752], [0.11, 0.768], [0.11, 0.768], [0.126, 0.84], [0.17, 0.94], [0.206, 0.985], [0.206, 0.985], [0.19, 0.998], [0.166, 0.985], [0.166, 0.985], [0.13, 1.02], [0.058, 1.05], [0.032, 1.052], [0.032, 1.052], ...ball(0.05, 1.092, -0.8, Math.PI / 2)],
    6: [...foot(0.32), [0.196, 0.25], [0.134, 0.43], [0.118, 0.69], [0.118, 0.69], [0.202, 0.704], [0.216, 0.728], [0.196, 0.75], [0.136, 0.758], [0.136, 0.758], [0.162, 0.778], [0.16, 0.796], [0.12, 0.812], [0.12, 0.812], [0.142, 0.9], [0.186, 1.0], [0.194, 1.02], [0.194, 1.02], [0.176, 1.05], [0.11, 1.078], [0.05, 1.092], [0.05, 1.092], [0.042, 1.112], [0, 1.116]]
  };

  // The line, smooth except at the sharp edges: points close together, with the way they face
  function turned(line, step) {
    const out = []; let a = 0; const runs = []; for (let i = 1; i <= line.length; i++) if (i === line.length || line[i][0] === line[i - 1][0] && line[i][1] === line[i - 1][1]) { runs.push(line.slice(a, i)); a = i; }
    for (const p of runs) for (let i = 0; i + 1 < p.length; i++) {
      const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p[i + 1], n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 1.15 / step)), m1 = [(p2[0] - p0[0]) / 2, (p2[1] - p0[1]) / 2], m2 = [(p3[0] - p1[0]) / 2, (p3[1] - p1[1]) / 2];
      if (p.length === 2) { m1[0] = m2[0] = p2[0] - p1[0]; m1[1] = m2[1] = p2[1] - p1[1]; }
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, q = [0, 1].map(c => (2 * t3 - 3 * t2 + 1) * p1[c] + (t3 - 2 * t2 + t) * m1[c] + (-2 * t3 + 3 * t2) * p2[c] + (t3 - t2) * m2[c]), d = [0, 1].map(c => (6 * t2 - 6 * t) * p1[c] + (3 * t2 - 4 * t + 1) * m1[c] + (-6 * t2 + 6 * t) * p2[c] + (3 * t2 - 2 * t) * m2[c]), l = Math.hypot(d[0], d[1]) || 1; out.push([Math.max(0, q[0]), q[1], d[1] / l, -d[0] / l]); }
    }
    return out;
  }

  /* ---------- Points in space ---------- */

  function shape(kind, square, form) {
    const px = square * SS, W = Math.ceil(Z.WIDE * px), H = Math.ceil(Z.TALL * px), n = W * H, cx = W / 2, cy = Z.FOOT * px;
    const B = { W, H, px, z: new Float32Array(n).fill(-9), nx: new Float32Array(n), ny: new Float32Array(n), nz: new Float32Array(n), ox: new Float32Array(n), oy: new Float32Array(n), oz: new Float32Array(n), id: new Uint8Array(n) }, step = 0.62 / px;
    // x to the right, y up, z towards her; seen from a little above
    const put = (x, y, z, a, b, c) => { const X = cx + x * px | 0, Y = cy - (y * ct - z * st) * px | 0; if (X < 0 || Y < 0 || X >= W || Y >= H) return; const i = Y * W + X, d = z * ct + y * st; if (d <= B.z[i]) return; B.z[i] = d; B.id[i] = put.id; B.nx[i] = a; B.ny[i] = b * ct - c * st; B.nz[i] = c * ct + b * st; B.ox[i] = x; B.oy[i] = y; B.oz[i] = z; };
    const spin = (line, o) => { o = o || {}; for (const [r, y, a, b] of turned(line, step)) { const m = Math.max(6, Math.ceil(Math.PI * 2 * r / step)); for (let i = 0; i < m; i++) { const f = i / m * Math.PI * 2, c = Math.cos(f), s = Math.sin(f); if (o.skip && o.skip(f, y, r)) continue; const e = o.bend ? o.bend(f, y, r) : null; const R = e ? r + e[0] : r, q = e ? y + (e[1] || 0) : y; let nx = c * a, ny = b, nz = s * a; if (e && e[2]) { nx -= s * e[2]; nz += c * e[2]; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; } put(R * c, q, R * s, nx, ny, nz); } } };
    put.id = 0; if (form) { if (form(put, kind, step, { spin, foot, LATHE })) { finish(); return B; } }
    // A box with round edges, for the cross and the walls of the tower's teeth
    const block = (x, y, z, w, h, d, r) => { const f = (u, v, k, sx, sy, sz) => { const q = [Math.max(Math.abs(u) - 1 + r / sx, 0) * sx * Math.sign(u), Math.max(Math.abs(v) - 1 + r / sy, 0) * sy * Math.sign(v)], e = Math.hypot(q[0], q[1]) / r; return [q[0], q[1], e]; };
      for (let a = -w; a <= w; a += step) for (let b = -h; b <= h; b += step) { const [p, q, e] = f(a / w, b / h, 0, w, h); if (e > 1) continue; const c = Math.sqrt(1 - e * e), Zz = d - r + r * c; put(x + a, y + b, z + Zz, p / r, q / r, c); put(x + a, y + b, z - Zz, p / r, q / r, -c); }
      for (let a = -d + r; a <= d - r; a += step) { for (let b = -h; b <= h; b += step) for (const s of [-1, 1]) put(x + s * w, y + b, z + a, s, 0, 0); for (let b = -w; b <= w; b += step) for (const s of [-1, 1]) put(x + b, y + s * h, z + a, 0, s, 0); } };
    if (kind === 4) { // six teeth
      const gap = f => { const u = ((f / (Math.PI * 2) * 6 + 0.25) % 1 + 1) % 1; return u < 0.26; }; spin(LATHE[4], { skip: (f, y, r) => y > 0.677 && r > 0.14 && gap(f) });
      for (let k = 0; k < 6; k++) for (const e of [-0.25, 0.01]) { const f = (k + e) / 6 * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), g = e < 0 ? 1 : -1; for (let r = 0.15; r < 0.22; r += step) for (let y = 0.677; y < 0.745; y += step) put(r * c, y, r * s, -s * g, 0, c * g); }
      for (let k = 0; k < 6; k++) for (let f = (k - 0.25) / 6 * Math.PI * 2; f < (k + 0.01) / 6 * Math.PI * 2; f += step / 0.2) for (let r = 0.148; r < 0.222; r += step) put(r * Math.cos(f), 0.677, r * Math.sin(f), 0, 1, 0);
    } else if (kind === 5) { // the crown opens in nine points
      const w = f => Math.cos(f * 9 + 0.7); spin(LATHE[5], { bend: (f, y, r) => { if (y < 0.86 || y > 1.0) return null; const u = soft(0.86, 0.985, y); return [w(f) * 0.012 * u, (w(f) * 0.026) * u, Math.sin(f * 9 + 0.7) * 0.55 * u]; } });
    } else if (kind === 3) { // the cut in the bishop's hat
      spin(LATHE[3], { bend: (f, y, r) => { if (y < 0.68 || y > 0.93) return null; const x = r * Math.cos(f), z = r * Math.sin(f), d = (x * 0.78 + (y - 0.83) * 0.62); if (z < -0.05 || x < -0.02) return null; const k = Math.exp(-d * d / 0.00016); return k > 0.02 ? [-0.05 * k, 0, 0] : null; } });
    } else if (kind === 6) { spin(LATHE[6]); block(0, 1.185, 0, 0.026, 0.082, 0.024, 0.012); block(0, 1.2, 0, 0.068, 0.025, 0.024, 0.012);
    } else { spin(LATHE[kind]); if (kind === 2) horse(put, step); }
    finish(); return B;
    function finish() {
    // Points leave pin holes: what lies in one is taken from beside it
    const holes = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, t = B.z[i] + 0.07; for (const d of [1, W]) if (B.z[i - d] > t && B.z[i + d] > t && Math.abs(B.z[i - d] - B.z[i + d]) < 0.05) { holes.push(i, i - d); break; } }
    for (const q of ['z', 'nx', 'ny', 'nz', 'ox', 'oy', 'oz', 'id']) { const from = B[q].slice(); for (let k = 0; k < holes.length; k += 2) B[q][holes[k]] = from[holes[k + 1]]; }
    shade(B); }
  }

  /* The knight: a drawn outline, blown up like dough, then cut with a knife. 100 = its height above the foot */
  function horse(put, step) {
    const N = 300, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), read = () => { const d = g.getImageData(0, 0, N, N).data, o = new Float32Array(N * N); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3] / 255; return o; };
    g.setTransform(N / 110, 0, 0, N / 110, N * 5 / 110, N * 5 / 110);
    g.fill(new Path2D('M27 101C27 90 37 82 43 72C47 65 46 60 43 58C37 59 32 62 28 67C24 72 16 72 13 67C10 62 11 57 14 52C19 45 23 40 26 32C28 25 31 19 36 14L36 2C42 5 46 8 49 11C65 13 78 27 82 48C85 68 80 88 77 101Z')); const M = read();
    const cut = (w, d, blur) => { g.clearRect(-9, -9, 130, 130); g.lineCap = g.lineJoin = 'round'; g.lineWidth = w; g.stroke(new Path2D(d)); return smear(read(), N, blur); };
    const mane = cut(1.7, 'M49 12C54 18 55 26 53 33M58 15C62 22 62 31 59 39M66 21C69 29 68 38 64 46M73 29C75 38 73 46 68 54M79 40C80 48 77 57 71 63M82 53C82 61 79 69 73 74M82 67C82 74 79 80 74 85', 2), edge = cut(1.5, 'M46 15C50 22 48 31 47 38C46 50 58 60 63 72C66 80 66 90 64 101', 2), face = cut(1.5, 'M15 64C19 63 23 61 26 57M44 57C49 50 49 42 44 36M36 14C38 18 41 19 45 17', 2), eye = cut(4.4, 'M33 32L35 31', 2), nose = cut(3, 'M17.5 55.5L18 55', 2), brow = cut(2.6, 'M28 28C32 25 36 25 39 28', 3);
    // How far from the rim, by two walks over the picture
    const D = new Float32Array(N * N); for (let i = 0; i < D.length; i++) D[i] = M[i] > 0.5 ? 1e6 : 0; const see = (i, j, w) => { if (D[j] + w < D[i]) D[i] = D[j] + w; };
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; see(i, i - 1, 1); see(i, i - N, 1); see(i, i - N - 1, 1.414); see(i, i - N + 1, 1.414); } for (let y = N - 2; y > 0; y--) for (let x = N - 2; x > 0; x--) { const i = y * N + x; see(i, i + 1, 1); see(i, i + N, 1); see(i, i + N + 1, 1.414); see(i, i + N - 1, 1.414); }
    const u = 110 / N, tall = 0.79 / 100, h = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!D[i]) continue; const Y = (y * u - 5) / 100, thick = mix(12, 23, soft(0.25, 1, Y)) * (Y < 0.13 ? mix(0.36, 1, soft(-0.02, 0.17, Y)) : 1), e = clamp(D[i] * u / (thick * 0.92), 0, 1); h[i] = thick * Math.sqrt(1 - (1 - e) * (1 - e)); }
    const S = smear(h, N, 2); for (let i = 0; i < S.length; i++) S[i] = Math.max(0, S[i] - (mane[i] * 3 + edge[i] * 2.6 + face[i] * 2.2 + eye[i] * 3.4 + nose[i] * 2.6) + brow[i] * 1.6);
    const turn = -0.42, cy = Math.cos(turn), sy = Math.sin(turn), at = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, k = j * N + i; return (S[k] * (1 - a) + S[k + 1] * a) * (1 - b) + (S[k + N] * (1 - a) + S[k + N + 1] * a) * b; }, inside = (x, y) => M[(y + 0.5 | 0) * N + (x + 0.5 | 0)] > 0.5, d = step / tall / u * 0.8;
    for (let y = 2; y < N - 3; y += d) for (let x = 2; x < N - 3; x += d) {
      if (!inside(x, y)) continue; const H = at(x, y), gx = (at(x + 1, y) - at(x - 1, y)) / (2 * u), gy = (at(x, y + 1) - at(x, y - 1)) / (2 * u), l = Math.hypot(gx, gy, 1), X = (x * u - 5 - 52) * tall, Y = 0.225 + (100 - (y * u - 5)) * tall;
      const place = (z, a, b, c) => put(X * cy + z * sy, Y, -X * sy + z * cy, a * cy + c * sy, b, -a * sy + c * cy); place(H * tall, -gx / l, gy / l, 1 / l); place(-H * tall, -gx / l, gy / l, -1 / l);
      if (D[(y | 0) * N + (x | 0)] < 4) { const q = Math.hypot(gx, gy) || 1; for (let z = -H * tall; z < H * tall; z += step) place(z, -gx / q, gy / q, 0); }
    }
  }
  function smear(a, N, r) { let b = a; for (let k = 0; k < 2; k++) for (const d of [1, N]) { const o = new Float32Array(b.length); for (let i = r * N; i < b.length - r * N; i++) { let s = 0; for (let j = -r; j <= r; j++) s += b[i + j * d]; o[i] = s / (2 * r + 1); } b = o; } return b; }

  // Where little light gets in: under a collar, in a cut
  function shade(B) {
    const { W, H, z } = B, R = Math.round(B.px * 0.045), sum = new Float64Array((W + 1) * (H + 1)), cnt = new Float64Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) { let a = 0, c = 0; for (let x = 0; x < W; x++) { const v = z[y * W + x]; if (v > -8) { a += v; c++; } sum[(y + 1) * (W + 1) + x + 1] = sum[y * (W + 1) + x + 1] + a; cnt[(y + 1) * (W + 1) + x + 1] = cnt[y * (W + 1) + x + 1] + c; } }
    const o = B.dark = new Float32Array(W * H); const mean = (x, y, r) => { const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1), q = (T) => T[y1 * (W + 1) + x1] - T[y0 * (W + 1) + x1] - T[y1 * (W + 1) + x0] + T[y0 * (W + 1) + x0], c = q(cnt); return c ? q(sum) / c : -9; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (z[i] < -8) continue; const up = Math.max(0, y - R); o[i] = clamp((mean(x, up, R) - z[i]) * 7, 0, 1) * 0.55 + clamp((mean(x, y, R * 2) - z[i]) * 9, 0, 1) * 0.5 + clamp((mean(x, y, Math.max(1, R >> 1)) - z[i]) * 26, 0, 1) * 0.35; }
  }

  /* ---------- A coat ----------
     paint(q): q.c is the colour to be filled in, from where it is on the piece. gloss, sharp: how it shines */

  const L1 = [-0.5, 0.62, 0.6], L2 = [0.75, 0.25, 0.35], unit = v => { const l = Math.hypot(...v); return v.map(a => a / l); }, KEY = unit(L1), FILL = unit(L2);
  function wood(a, b, o) {
    const A = hex(a), C = hex(b); return Object.assign({ gloss: 0.5, sharp: 46, coat: 0.34, paint(q) {
      const { x, y, z } = q, wob = noise(x * 3 + 7, y * 1.2, z * 3) * 1.1, ring = Math.hypot(x * 1.0 + 0.42, z * 1.3 - 0.28) * 21 + wob * 3.2 + y * 1.1, r = 0.5 + 0.5 * Math.sin(ring * 2.1), fine = noise(x * 70, y * 5, z * 70), k = clamp(r * r * 0.75 + (fine - 0.5) * 0.55, 0, 1);
      for (let i = 0; i < 3; i++) q.c[i] = mix(A[i], C[i], k); } }, o);
  }
  Z.PIECES = {
    wood: { name: 'Madera', light: wood('#f1d3a0', '#d6a566', { edge: '#5b3216', edgeK: 0.75 }), dark: wood('#6d3522', '#34120b', { edge: '#f2bf92', edgeK: 0.46, lift: 0.1 }) }
  };

  function coat(B, m, square, kind) {
    const { W, H } = B, w = Math.round(W / SS), h = Math.round(H / SS), out = new Float32Array(w * h * 4), q = { c: [0, 0, 0], x: 0, y: 0, z: 0, kind }, E = hex(m.edge);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (B.z[i] < -8) continue; const X = x / SS | 0, Y = y / SS | 0; if (X >= w || Y >= h) continue; let nx = B.nx[i], ny = B.ny[i], nz = B.nz[i]; const d = 1 - B.dark[i] * (m.deep || 0.72); q.glow = 0;
      q.x = B.ox[i]; q.y = B.oy[i]; q.z = B.oz[i]; q.nx = nx; q.ny = ny; q.nz = nz; q.id = B.id[i]; m.paint(q); if (m.fold) { [nx, ny, nz] = m.fold(q); }
      const key = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]), fill = Math.max(0, nx * FILL[0] + ny * FILL[1] + nz * FILL[2]), sky = 0.5 + 0.5 * ny, lit = ((0.2 + 0.18 * sky + 0.86 * key + 0.2 * fill) * d) * (1 - q.glow) + q.glow, back = Math.pow(1 - clamp(nz, 0, 1), 3);
      // What the lacquer mirrors: a window up to the left, and the room
      const rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1, s = Math.pow(Math.max(0, rx * KEY[0] + ry * KEY[1] + rz * KEY[2]), m.sharp) * m.gloss, a = rx / (rz + 1.4), b = ry / (rz + 1.4), pane = soft(-0.62, -0.56, a) * (1 - soft(-0.24, -0.18, a)) * soft(0.16, 0.22, b) * (1 - soft(0.62, 0.68, b)) * (1 - 0.75 * (1 - soft(0.008, 0.02, Math.abs(a + 0.4)))) * (1 - 0.75 * (1 - soft(0.008, 0.02, Math.abs(b - 0.42)))), shine = (s * 0.5 + pane * m.coat) * d, rim = back * (m.lift || 0.05) * (0.4 + sky);
      const j = (Y * w + X) * 4, k = m.edgeK * soft(0.42, 0.1, nz) * 0.6; for (let c = 0; c < 3; c++) out[j + c] += mix(q.c[c] * lit * [1.04, 1, 0.94][c], E[c], k) + shine * (m.tint ? m.tint[c] : [1, 0.97, 0.9][c]) + rim * (m.halo ? m.halo[c] : [1, 0.86, 0.72][c]); out[j + 3]++;
    }
    const can = document.createElement('canvas'); can.width = w; can.height = h; const g = can.getContext('2d'), img = g.createImageData(w, h), full = SS * SS;
    // A thin line around it, so that it stands out on either colour
    for (let i = 0; i < w * h; i++) { const n = out[i * 4 + 3]; let a = n / full, r = n ? out[i * 4] / n : 0, G = n ? out[i * 4 + 1] / n : 0, b = n ? out[i * 4 + 2] / n : 0; if (a < 1) { let near = 0; const x = i % w; for (const [dx, k] of [[-1, 1], [1, 1], [-w, 1], [w, 1], [-w - 1, 0.7], [-w + 1, 0.7], [w - 1, 0.7], [w + 1, 0.7]]) { const j = i + dx; if (j < 0 || j >= w * h || Math.abs(j % w - x) > 1) continue; near = Math.max(near, out[j * 4 + 3] / full * k); } const e = near * (1 - a) * m.edgeK, t = a + e; if (t > 0) { r = (r * a + E[0] * e) / t; G = (G * a + E[1] * e) / t; b = (b * a + E[2] * e) / t; } a = t; } img.data[i * 4] = clamp(r, 0, 1) * 255; img.data[i * 4 + 1] = clamp(G, 0, 1) * 255; img.data[i * 4 + 2] = clamp(b, 0, 1) * 255; img.data[i * 4 + 3] = a * 255; }
    const fine = m.fine && m.fine[kind]; Z.typed(img, fine ? Math.max(4, Math.round(square / 22)) : Z.cell(square), fine ? FACES : m.typed || MEN); g.putImageData(img, 0, 0); return can;
  }

  /* ---------- Characters ----------
     Everything on the board is written, like the rest of the world: over the lit shape lies a
     screen of characters, thick ones where there is light. Between them it is darker. The
     outline of the shape stays sharp, so that a piece is known at a glance */

  const FACES = { between: 0.9, ink: 1.1, own: 0.86 }, MEN = { between: 0.68, ink: 1.32, own: 0.45 }, WOOD = { between: 0.88, ink: 1.06, own: 0.6 }, atlases = {}, cloths = {};
  Z.cell = square => { const f = Weather.renderer ? Weather.renderer.fine : 1; return Math.max(f > 1 ? 5 : 4, Math.round(square / 13 / f)); };          // as fine as the letters of the room around it
  const atlasOf = cw => atlases[cw] || (atlases[cw] = (() => { const a = new WOL.GlyphAtlas(cw, cw * 2), w = cw * 16, px = a.canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, cw * 32).data; a.mask = new Float32Array(w * cw * 32); for (let i = 0; i < a.mask.length; i++) a.mask[i] = px[i * 4 + 3] / 255; return a; })());
  Z.typed = function (img, cw, o) {
    o = o || WOOD; const { width: W, height: H, data: D } = img, A = atlasOf(cw), ch = cw * 2, L = [0, 0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0, 0], line = cw * 16;
    for (let y0 = 0; y0 < H; y0 += ch) for (let x0 = 0; x0 < W; x0 += cw) {
      const w = Math.min(cw, W - x0), h = Math.min(ch, H - y0); let a = 0, r = 0, g = 0, b = 0; L.fill(0); n.fill(0);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y0 + y) * W + x0 + x) * 4, q = D[i + 3] / 255, k = Math.min(2, y * 3 / ch | 0) * 2 + (x * 2 >= cw ? 1 : 0); n[k]++; if (!q) continue; a += q; r += D[i] * q; g += D[i + 1] * q; b += D[i + 2] * q; L[k] += Math.sqrt((D[i] * 0.35 + D[i + 1] * 0.5 + D[i + 2] * 0.15) / 255) * q; }
      if (a < 0.5) continue; r /= a; g /= a; b /= a; let mx = 0, mn = 1; for (let k = 0; k < 6; k++) { L[k] = n[k] ? L[k] / n[k] : 0; mx = Math.max(mx, L[k]); mn = Math.min(mn, L[k]); } const v = hash(x0 / cw + (o.x || 0), y0 / ch + (o.y || 0), 3), gi = mx - mn < 0.16 ? A.ramps.standard[(clamp((mx + mn) * 0.5 * (0.86 + 0.24 * v), 0.24, 1) * 63 | 0) * 4 + (v * 4 & 3)] : A.shape(L[0] + 0.1, L[1] + 0.1, L[2] + 0.1, L[3] + 0.1, L[4] + 0.1, L[5] + 0.1), gx = (gi & 15) * cw, gy = (gi >> 4) * ch;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y0 + y) * W + x0 + x) * 4; if (!D[i + 3]) continue; const m = A.mask[(gy + y) * line + gx + x], e = o.own; D[i] = Math.min(255, mix(D[i] * o.between, mix(r, D[i], e) * o.ink + 4, m)); D[i + 1] = Math.min(255, mix(D[i + 1] * o.between, mix(g, D[i + 1], e) * o.ink + 4, m)); D[i + 2] = Math.min(255, mix(D[i + 2] * o.between, mix(b, D[i + 2], e) * o.ink + 4, m)); }
    }
  };
  // Cloth for arrows: hearts and dots on a darker ground
  Z.cloth = function (g, color, cw) {
    const k = color + cw; if (!cloths[k]) { const n = 6, c = document.createElement('canvas'); c.width = cw * n; c.height = cw * 2 * n; const q = c.getContext('2d'), d = q.createImageData(c.width, c.height), h = hex(color), A = atlasOf(cw), set = Array.from('*o+x=%').map(WOL.glyph); for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++) { const gi = set[hash(x / cw | 0, y / cw / 2 | 0, 8) * set.length | 0], m = A.mask[((gi >> 4) * cw * 2 + y % (cw * 2)) * cw * 16 + (gi & 15) * cw + x % cw], i = (y * d.width + x) * 4; for (let j = 0; j < 3; j++) d.data[i + j] = 255 * mix(h[j] * 0.8, Math.min(1, h[j] * 1.1 + 0.16), m); d.data[i + 3] = 255; } q.putImageData(d, 0, 0); cloths[k] = c; }
    return g.createPattern(cloths[k], 'repeat');
  };

  /* ---------- The workshop ---------- */

  const shapes = new Map(), done = new Map(), todo = [];
  Z.sprite = function (style, side, kind, square) {
    square = Math.round(square); const key = style + side + kind + '/' + square, c = done.get(key); if (c) { done.delete(key); done.set(key, c); return c; } if (!todo.some(t => t.key === key)) todo.push({ key, style, side, kind, square }); return null;
  };
  Z.work = function (ms) {
    const end = performance.now() + (ms || 0); while (todo.length) {
      const t = todo[0], look = Z.PIECES[t.style] || Z.PIECES.wood, sk = (look.form ? t.style : '') + t.kind + '/' + t.square; let B = shapes.get(sk); if (!B) { shapes.set(sk, B = shape(t.kind, t.square, look.form)); if (shapes.size > 14) shapes.delete(shapes.keys().next().value); if (performance.now() > end) return false; }
      done.set(t.key, coat(B, look[t.side ? 'dark' : 'light'], t.square, t.kind)); if (done.size > 90) done.delete(done.keys().next().value); todo.shift(); if (performance.now() > end) return !todo.length;
    } return true;
  };

  // square(q, u, v, dark): the colour of a point, u and v in fields from the far left corner. frame: the same for the rim
  const veneer = (q, c, u, v, way, seed, power) => { const a = way ? u : v, b = way ? v : u, w = noise(a * 0.7 + seed, b * 1.6, seed) * 2.6, r = Math.sin((b * 9 + w * 3.2) * 2.4), f = noise(a * 3 + seed, b * 62, 3) - 0.5, k = 1 + power * (r * 0.07 + f * 0.2 + (hash(seed, 3, 5) - 0.5) * 0.16); q[0] = c[0] * k; q[1] = c[1] * k; q[2] = c[2] * (k * 1.06 - 0.06); };
  const timber = (name, light, dark, rim, o) => { const l = hex(light), d = hex(dark), r = hex(rim); return Object.assign({ name, gloss: 0.1, line: '#d9a964', words: '#efcf9c', square(q, u, v, k) { veneer(q, k ? d : l, u, v, k, (Math.floor(u) + Math.floor(v) * 8) * 7.3 + 1, 1); }, frame(q, u, v, side) { veneer(q, r, u, v, side, 40 + side, 1.3); } }, o); };
  Z.BOARDS = { walnut: timber('Nogal', '#e9c99c', '#a56b40', '#5a2f1c') };
  Object.assign(Z, { noise, hex, hash, mix, soft, clamp, timber, shapes: () => shapes.size });
  return Z;
})();
