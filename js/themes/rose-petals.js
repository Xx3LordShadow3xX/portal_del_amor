/* ========================================
   THEME / ROSE PETALS

   A rose garden in the last minute of sunset. One great rose opens in the
   low sun, framed by an arch of climbing roses.

   The rose is real geometry: 24 petals, each a bent sheet that is rebuilt as
   it opens. One number, S.bloom (0..1), drives all of it.
   The falling petals are thin plates in air. Gravity, drag that is strong
   across the plate and weak along it, and the torque of the airflow are
   enough to make them slide, stall, flutter and tumble by themselves.

   Units are the engine's square units (1 = one cell width) unless a name
   says rows. World axes for 3D parts: x right, y up, z towards the viewer.
   ======================================== */

(function () {
  const { Noise, Color, Particles, Accumulation, SubBuffer, FrameBuffer, Field, smooth, clamp, lerp, damp, glyph } = WOL;
  const TAU = Math.PI * 2;

  /* ---------- Palette ---------- */

  const SKY = Color.ramp([[0, '#1a0920'], [0.2, '#3a0f33'], [0.42, '#76193f'], [0.6, '#b32f47'],
    [0.77, '#e2624c'], [0.9, '#f79c5b'], [1, '#ffd38a']]);
  const DUSK = Color.ramp([[0, '#140820'], [0.2, '#2c0d33'], [0.42, '#5c1642'], [0.6, '#96264a'],
    [0.77, '#cc4a4a'], [0.9, '#ec7c50'], [1, '#ffb871']]);

  // Petal colours by brightness, shadow to sunlit. Shadows stay saturated.
  const ROSE = {
    red:   Color.ramp([[0, '#24020f'], [0.22, '#5c0519'], [0.45, '#a90b2a'], [0.66, '#e2283e'], [0.84, '#ff6a5e'], [1, '#ffcf9e']]),
    deep:  Color.ramp([[0, '#1a0210'], [0.25, '#47041c'], [0.5, '#860a2c'], [0.7, '#c41a3c'], [0.86, '#f0505a'], [1, '#ffb692']]),
    pink:  Color.ramp([[0, '#3a0a28'], [0.22, '#7d1d4a'], [0.45, '#cc4a78'], [0.66, '#f5839f'], [0.84, '#ffb6b4'], [1, '#ffe6c8']]),
    white: Color.ramp([[0, '#4a2038'], [0.22, '#8a4a60'], [0.45, '#cf8f95'], [0.66, '#f3c6bb'], [0.84, '#ffe6d2'], [1, '#fff6e2']])
  };
  const KINDS = ['red', 'red', 'deep', 'pink', 'pink', 'white'];
  const LEAF = Color.ramp([[0, '#0a0f12'], [0.3, '#16291d'], [0.55, '#2f4d28'], [0.75, '#6b7a34'], [0.9, '#c49a4c'], [1, '#ffd58c']]);

  // Towards the light: warm glow of the low sky from the left, and the sun itself behind
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const KEY = norm([-0.62, 0.46, 0.64]), SUN = norm([-0.84, -0.12, -0.52]);

  /* ---------- Small 3D kit ---------- */

  function mul(A, B, o) {
    o = o || new Array(9);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6];
    return o;
  }
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
  const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };

  /* How a falling plate lies in space: its normal starts vertical, tips by th
     towards the compass direction az, and the plate turns in its own plane by
     roll. Reuses its arrays, because it runs for every petal in every frame. */
  const Ta = [0, 0, 0, 0, 1, 0, 0, 0, 0], Tb = [0, 0, 0, 0, 0, 0, 0, 0, 1], Tc = [0, 0, 0, 0, 0, 1, 0, 0, 0], T1 = new Array(9), T2 = new Array(9), T3 = new Array(9);
  function plate(th, az, roll, view) {
    let c = Math.cos(az), s = Math.sin(az);
    Ta[0] = c; Ta[2] = -s; Ta[6] = s; Ta[8] = c;
    c = Math.cos(th); s = Math.sin(th);
    Tb[0] = c; Tb[1] = s; Tb[3] = -s; Tb[4] = c;
    c = Math.cos(roll); s = Math.sin(roll);
    Tc[0] = c; Tc[1] = -s; Tc[6] = -s; Tc[7] = -c;       // rotX(-90) * rotZ(roll)
    return mul(view, mul(Ta, mul(Tb, Tc, T1), T2), T3);
  }

  /* A bendable sheet: a grid of points in local space (p). project() turns it
     into screen vertices with normals; the caller colours them; fill() draws. */
  class Sheet {
    constructor(nu, nv) {
      this.nu = nu; this.nv = nv; this.n = (nu + 1) * (nv + 1);
      this.p = new Float32Array(this.n * 3);
      this.nor = new Float32Array(this.n * 3);
      this.v = Array.from({ length: this.n }, () => new Float32Array(6));   // x y z r g b
    }
    // fn(u -1..1, v 0..1) -> [x, y, z]
    build(fn) {
      let k = 0;
      for (let j = 0; j <= this.nv; j++) for (let i = 0; i <= this.nu; i++, k += 3) {
        const q = fn(i / this.nu * 2 - 1, j / this.nv);
        this.p[k] = q[0]; this.p[k + 1] = q[1]; this.p[k + 2] = q[2];
      }
      return this;
    }
    project(M, x, y, z, s) {
      const { nu, nv, p, v, nor } = this, w = nu + 1;
      for (let i = 0, k = 0; i < this.n; i++, k += 3) {
        const a = p[k], b = p[k + 1], c = p[k + 2], o = v[i];
        o[0] = x + (M[0] * a + M[1] * b + M[2] * c) * s;
        o[1] = y - (M[3] * a + M[4] * b + M[5] * c) * s;
        o[2] = z + (M[6] * a + M[7] * b + M[8] * c) * s;
      }
      for (let j = 0, i = 0; j <= nv; j++) for (let e = 0; e <= nu; e++, i++) {
        const l = v[e ? i - 1 : i], r = v[e < nu ? i + 1 : i], d = v[j ? i - w : i], t = v[j < nv ? i + w : i];
        const ax = r[0] - l[0], ay = l[1] - r[1], az = r[2] - l[2], bx = t[0] - d[0], by = d[1] - t[1], bz = t[2] - d[2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, q = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nor[i * 3] = nx / q; nor[i * 3 + 1] = ny / q; nor[i * 3 + 2] = nz / q;
      }
    }
    // from: first row to draw, for sheets whose foot is hidden
    fill(sub, glow, from) {
      const { nu, nv, v } = this, w = nu + 1;
      for (let j = from || 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const k = j * w + i;
        tri(sub, v[k], v[k + 1], v[k + w], glow);
        tri(sub, v[k + 1], v[k + w + 1], v[k + w], glow);
      }
    }
  }

  /* Opaque triangle, one span per sample row. The rose alone is a few thousand
     of these per picture, so it steps along spans instead of testing a box. */
  function tri(sub, p, q, s, glow) {
    const ky = 3 / sub.aspect, w = sub.w;
    const ax = p[0] * 2, ay = p[1] * ky, bx = q[0] * 2, by = q[1] * ky, cx = s[0] * 2, cy = s[1] * ky;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (area < 1e-4 && area > -1e-4) return;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(sub.h - 1, Math.ceil(Math.max(ay, by, cy)));
    if (x0 > x1 || y0 > y1) return;
    const inv = 1 / area, E = -0.001, ux = (by - cy) * inv, vx = (cy - ay) * inv, tx = -ux - vx;
    const { r: R, g: G, b: B, a: A, z: Z, e: L } = sub;
    const dz = ux * p[2] + vx * q[2] + tx * s[2], dr = ux * p[3] + vx * q[3] + tx * s[3], dg = ux * p[4] + vx * q[4] + tx * s[4], db = ux * p[5] + vx * q[5] + tx * s[5];
    for (let y = y0; y <= y1; y++) {
      const X = x0 + 0.5, Y = y + 0.5;
      const u = ((bx - X) * (cy - Y) - (by - Y) * (cx - X)) * inv, v = ((cx - X) * (ay - Y) - (cy - Y) * (ax - X)) * inv, t = 1 - u - v;
      let lo = 0, hi = x1 - x0;
      if (ux > 0) lo = Math.max(lo, Math.ceil((E - u) / ux)); else if (ux < 0) hi = Math.min(hi, Math.floor((E - u) / ux)); else if (u < E) continue;
      if (vx > 0) lo = Math.max(lo, Math.ceil((E - v) / vx)); else if (vx < 0) hi = Math.min(hi, Math.floor((E - v) / vx)); else if (v < E) continue;
      if (tx > 0) lo = Math.max(lo, Math.ceil((E - t) / tx)); else if (tx < 0) hi = Math.min(hi, Math.floor((E - t) / tx)); else if (t < E) continue;
      if (lo > hi) continue;
      let i = y * w + x0 + lo, z = u * p[2] + v * q[2] + t * s[2] + dz * lo;
      let r = u * p[3] + v * q[3] + t * s[3] + dr * lo, g = u * p[4] + v * q[4] + t * s[4] + dg * lo, b = u * p[5] + v * q[5] + t * s[5] + db * lo;
      for (let k = lo; k <= hi; k++, i++, z += dz, r += dr, g += dg, b += db) {
        if (z < Z[i]) continue;
        Z[i] = z; R[i] = r; G[i] = g; B[i] = b; A[i] = 1;
        if (glow) L[i] = glow;
      }
    }
    if (x0 < sub.x0) sub.x0 = x0; if (x1 > sub.x1) sub.x1 = x1;
    if (y0 < sub.y0) sub.y0 = y0; if (y1 > sub.y1) sub.y1 = y1;
  }

  /* ---------- The rose ---------- */

  /* Petals are laid out like in the plant: each 137.5 degrees on from the last,
     the youngest rolled tight in the middle, the oldest wide open outside. */
  function makeRose(count, nu, nv, seed) {
    const R = Noise.rng(seed), petals = [];
    for (let k = 0; k < count; k++) {
      const q = k / (count - 1);
      const f = {
        q, th: k * 2.39996 + (R() - 0.5) * 0.3,
        closed: lerp(-0.1, 0.1, q), open: 1.5 * Math.pow(Math.max(0, (q - 0.14) / 0.86), 1.2) - 0.07,
        curl: 0.25 + 1.1 * q * (0.8 + R() * 0.4),
        len: 0.72 + 0.36 * q + (R() - 0.5) * 0.05,
        flare: 0.1 + 0.36 * q, r0: 0.015 + 0.1 * q, h0: 0.08 * (1 - q),
        wide: 0.44 + 0.2 * q, wmax: lerp(1.75, 0.95, smooth(0, 0.5, q)),
        start: 0.36 * (1 - q), tone: (R() - 0.5) * 0.1, seed: R() * 50,
        sheet: new Sheet(q < 0.3 ? nu : nu + 2, nv)
      };
      f.vein = Float32Array.from({ length: f.sheet.nu + 1 }, (_, i) => Noise.noise2(i * 0.9 + f.seed, 21) * 0.06);
      // Every petal has its own wavy lip
      const m = f.sheet.nu + 1;
      f.wave = new Float32Array(m * 2);
      for (let i = 0; i < m; i++) {
        const u = i / f.sheet.nu * 2 - 1;
        f.wave[i] = Noise.noise2(u * 1.5 + f.seed, 3.1) * 0.075 * (0.3 + q);
        f.wave[i + m] = Noise.noise2(u * 1.7 + f.seed, 9.4) * 0.09 * (0.3 + q);
      }
      petals.push(f);
    }
    return petals;
  }

  // Bend one petal for the given bloom. The path climbs from the base in small
  // steps; its slope opens, then the lip rolls outwards.
  function bendPetal(f, bloom, breath) {
    const S = f.sheet, { nu, nv, p } = S, m = nu + 1;
    const b = smooth(f.start, f.start + 0.62, bloom);
    const open = lerp(f.closed, f.open, b) + breath * (0.3 + f.q), curl = f.curl * b * b;
    const len = f.len * lerp(0.7 + 0.14 * f.q, 1, b), ruffle = 0.12 + 0.88 * b, tuck = (1 - b) * (0.75 + 0.35 * f.q);   // a bud tapers to a point
    for (let i = 0; i <= nu; i++) {
      const u = i / nu * 2 - 1, uu = u * u, au = Math.abs(u);
      const cut = 1 - 0.4 * au * uu + 0.05 * Math.pow(1 - au, 3), ds = len * cut / nv;
      const roll = curl * (0.6 + 0.8 * uu) - tuck;
      let r = f.r0, h = f.h0;
      for (let j = 0; j <= nv; j++) {
        const v = j / nv, k = (j * m + i) * 3, v3 = v * v * v;
        const wide = f.wide * (0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.62 * v)));
        const th = f.th + u * Math.min(f.wmax, wide / (r + 0.1));
        // One edge tucks under the neighbour, the other lies over it
        const rr = r + u * 0.028 + f.wave[i] * v3 * ruffle;
        p[k] = rr * Math.cos(th); p[k + 1] = h + f.wave[i + m] * v3 * ruffle; p[k + 2] = rr * Math.sin(th);
        const e = v + 0.5 / nv;
        const a = lerp(1.2, open, smooth(0, f.flare, e)) + roll * smooth(0.55, 1.02, e);
        r = Math.max(0.012, r + Math.sin(a) * ds); h += Math.cos(a) * ds;
      }
    }
  }

  /* o: x, y, s (scale), M (rotation), bloom, breath, ramp, z, light (0..1 swell) */
  function drawRose(sub, petals, o) {
    const { lut } = o.ramp, warm = 1 + (o.light || 0) * 0.25;
    for (const f of petals) {
      const S = f.sheet;
      bendPetal(f, o.bloom, o.breath || 0);
      S.project(o.M, o.x, o.y, o.z || 0, o.s);
      const { nor, v, nu, nv } = S, inner = 1 - f.q;
      for (let j = 0, i = 0; j <= nv; j++) {
        const y = j / nv;
        // Deep in the cup little light arrives; the lip stands free
        const free = smooth(0.12 + 0.3 * inner, 0.95, y);
        for (let e = 0; e <= nu; e++, i++) {
          let nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
          const inside = nz > 0;             // which face of the petal we see
          if (!inside) { nx = -nx; ny = -ny; nz = -nz; }
          const au = Math.abs(e / nu * 2 - 1);
          const dif = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]);
          const through = Math.max(0, -(nx * SUN[0] + ny * SUN[1] + nz * SUN[2]));
          const edge = Math.pow(1 - nz, 3) * Math.max(0, -nx * 0.75 + 0.35 - ny * 0.2);
          const lip = smooth(0.8 + 0.08 * inner, 1, Math.max(y, au * y * 1.12)) * (1 + 0.9 * inner * inner);
          let l = 0.07 + f.tone + f.vein[e] * y + (0.14 + 0.66 * dif * dif) * (0.22 + 0.78 * free) + 0.1 * through * free + lip * (0.1 + 0.16 * dif);
          if (!inside) l *= 0.82;
          l *= warm;
          const q = o.ramp.index(l), w = v[i], g = edge * (0.3 + 0.7 * free) * 0.75;
          w[3] = lut[q] + g; w[4] = lut[q + 1] + g * 0.62; w[5] = lut[q + 2] + g * 0.36;
        }
      }
      S.fill(sub, o.glow || 0, f.q < 0.75 && o.bloom > 0.7 ? 2 : 0);
      // A fine bright line along the lip keeps each petal separate, even when tiny
      const m = nu + 1, z = 0.012 * o.s, from = Math.round(nv * 0.6);
      for (let e = 0; e < nu; e++) lipLine(sub, v[nv * m + e], v[nv * m + e + 1], z, o.line);
      for (let j = from; j < nv; j++) { lipLine(sub, v[j * m], v[j * m + m], z, o.line * (j - from + 1) / (nv - from)); lipLine(sub, v[j * m + nu], v[j * m + m + nu], z, o.line * (j - from + 1) / (nv - from)); }
    }
  }
  function lipLine(sub, a, b, z, k) {
    if (!(k > 0)) return;
    const r = (a[3] + b[3]) * 0.5, g = (a[4] + b[4]) * 0.5, l = (a[5] + b[5]) * 0.5;
    sub.line(a[0], a[1], a[2] + z, b[0], b[1], b[2] + z, r + (1.02 - r) * k, g + (0.6 - g) * k, l + (0.5 - l) * k, 1);
  }

  /* ---------- Leaves and stem ---------- */

  // A leaflet: folded along the midrib, toothed edge, drooping tip
  const leafSheet = () => new Sheet(4, 8).build((u, v) => {
    const w = 0.36 * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8)), 0.8) * (Math.abs(u) > 0.9 ? 0.9 + 0.2 * ((v * 8 | 0) % 2) : 1);
    return [u * w, v, 0.16 * Math.abs(u) * w * 2 - 0.3 * v * v];
  });
  function drawLeaf(sub, sheet, M, x, y, z, s, dark) {
    sheet.project(M, x, y, z, s);
    const { nor, v, nu, nv } = sheet;
    for (let j = 0, i = 0; j <= nv; j++) for (let e = 0; e <= nu; e++, i++) {
      let nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const dif = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]);
      const vein = e === nu / 2 ? 0.14 : 0, through = Math.max(0, -(nx * SUN[0] + ny * SUN[1] + nz * SUN[2])), rim = Math.pow(1 - nz, 2) * Math.max(0, 0.4 - nx);
      const q = LEAF.index((0.24 + 0.5 * dif + 0.2 * through + vein + rim * 0.6) * dark), w = v[i];
      w[3] = LEAF.lut[q]; w[4] = LEAF.lut[q + 1]; w[5] = LEAF.lut[q + 2];
    }
    sheet.fill(sub, 0);
  }

  // Round stem, light from the left. pts: flat list x,y,z; w: half width
  function drawStem(sub, path, w0, w1, n) {
    let a = path(0);
    for (let i = 1; i <= n; i++) {
      const b = path(i / n), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const steps = Math.ceil(l * 2);
      for (let s = 0; s < steps; s++) {
        const t = s / steps, w = lerp(w0, w1, (i - 1 + t) / n), x = a[0] + dx * t, y = a[1] + dy * t, z = a[2] + (b[2] - a[2]) * t;
        for (let c = -w; c <= w; c += 0.45) {
          const k = c / w, q = LEAF.index(0.3 + 0.42 * Math.max(0, -k * 0.8 + 0.25) + (k < -0.6 ? 0.2 : 0));
          sub.plot(x + c * -dy / l * -1, y + c * dx / l * -1, z + (1 - k * k) * w, LEAF.lut[q], LEAF.lut[q + 1], LEAF.lut[q + 2], 1);
        }
      }
      a = b;
    }
  }

  /* ---------- Composition ---------- */

  // Where things go. Everything is relative to the open side of the screen.
  function stage(S) {
    const L = S.layout, c = L.card, a = S.aspect, tall = S.cols < S.rows * a;
    const x0 = c && L.wide ? c.x1 : c || tall ? 0 : S.W * 0.3, x1 = S.W;
    const h = L.wide && !tall ? S.H : (c ? c.y0 * a : S.H * 0.5);   // height that is free of the card
    const cx = (x0 + x1) / 2, R = Math.min((x1 - x0) * (tall ? 0.29 : 0.2), h * 0.235);
    const hy = h * (tall ? 0.8 : 0.71), cy = h * (tall ? 0.42 : 0.4);
    return { x0, x1, h, cx, cy, R, hy, tall, u: R / 36, sx: cx - R * 1.32, sy: hy - R * 0.3 };
  }

  /* ---------- Land: hills in haze, rows of roses running to the sun ---------- */

  function bakeLand(S) {
    const { W, H } = S, G = S.G, P = S.painter(S.cols, S.rows), hy = G.hy, u = G.u;
    const dip = x => 1 - 0.62 * Math.exp(-Math.pow((x - G.sx) / (24 * u), 2));       // the hills part for the sun
    const ridge = (x, k) => hy + 2 * u - [17, 11, 5][k] * u * dip(x) * (0.6 + 0.95 * Noise.fbm2(x * [0.011, 0.016, 0.024][k] / u + k * 9.7, k * 3.3, 3));
    const inks = [['#e0785f', '#f0a06c'], ['#a34a5c', '#dd8062'], ['#5a2342', '#a85054']];
    P.paint(ctx => {
      for (let k = 0; k < 3; k++) {
        // Cypresses stand on the nearer hills
        const g = ctx.createLinearGradient(0, hy - 14 * u, 0, hy + 4 * u);
        g.addColorStop(0, inks[k][0]); g.addColorStop(1, inks[k][1]);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 1) ctx.lineTo(x, ridge(x, k));
        ctx.lineTo(W, H); ctx.fill();
        if (k === 0) continue;
        const R = Noise.rng(40 + k);
        ctx.fillStyle = inks[k][0];
        for (let i = 0; i < 12; i++) {
          const x = (Math.floor(R() * 5) + 0.5 + R() * 0.24) / 5 * W, h = (7 + R() * 6) * u * (k === 1 ? 0.8 : 1.2), w = h * 0.17, y = ridge(x, k) + 1;
          if (Math.abs(x - G.sx) < 14 * u) continue;
          ctx.beginPath(); ctx.moveTo(x, y - h);
          ctx.bezierCurveTo(x + w * 1.1, y - h * 0.62, x + w * 1.25, y - h * 0.2, x + w * 0.5, y);
          ctx.lineTo(x - w * 0.5, y);
          ctx.bezierCurveTo(x - w * 1.25, y - h * 0.2, x - w * 1.1, y - h * 0.62, x, y - h);
          ctx.fill();
        }
      }
      plantRows(ctx, S);
    });
    // A little tooth, so that plain earth and slopes do not look airbrushed
    const sub = P.sub;
    for (let sy = 0, i = 0; sy < sub.h; sy++) for (let sx = 0; sx < sub.w; sx++, i++) {
      if (!sub.a[i]) continue;
      const k = 1 + 0.13 * Noise.noise2(sx * 0.16, sy * 0.3) + 0.09 * Noise.noise2(sx * 0.04, sy * 0.13);
      sub.r[i] *= k; sub.g[i] *= k; sub.b[i] *= k;
    }
    P.fb.clear();
    sub.resolve(P.fb, 0, 0, { ramp: 'foliage', fill: 0.88, ink: 1.18, grain: 0.3 });
    return P.fb;
  }

  const css = c => `rgb(${clamp(c[0], 0, 1) * 255 | 0},${clamp(c[1], 0, 1) * 255 | 0},${clamp(c[2], 0, 1) * 255 | 0})`;

  /* The garden floor. Rows of rose bushes, each row one colour, all meeting at
     the sun. d is the distance below the horizon, which sets size and haze. */
  function plantRows(ctx, S) {
    const { W, H } = S, G = S.G, hy = G.hy + 1.5 * G.u, u = G.u, R = Noise.rng(12), haze = Color.hex('#f6a672');
    const earth = ctx.createLinearGradient(0, hy, 0, H);
    earth.addColorStop(0, '#f6a672'); earth.addColorStop(0.16, '#d97a58'); earth.addColorStop(0.5, '#93434a'); earth.addColorStop(1, '#4a1f38');
    ctx.fillStyle = earth; ctx.fillRect(0, hy, W, H - hy);
    // Light lies along the middle path
    ctx.fillStyle = 'rgba(255,190,120,.4)';
    ctx.beginPath(); ctx.moveTo(G.sx - 1, hy); ctx.lineTo(G.sx + 1, hy); ctx.lineTo(G.sx + (H - hy) * 0.3, H); ctx.lineTo(G.sx - (H - hy) * 0.22, H); ctx.fill();
    const rows = ['red', 'pink', 'white', 'red', 'deep', 'pink'];
    for (let d = 2.4 * u; d < H - hy + 14 * u; d *= 1.085) {
      const f = Math.exp(-d / (9.5 * u)) * 0.92, tone = c => css(Color.mix(c, haze, f)), y0 = hy + d;
      const reach = Math.ceil(W / d) + 1;
      for (let n = -reach; n <= reach; n++) {
        const x0 = G.sx + (n + 0.5) * 1.06 * d;
        if (x0 < -d || x0 > W + d) continue;
        const side = n < 0 ? 1 : -1, bw = 0.27 * d, bh = 0.36 * d, count = clamp(Math.round(d * 1.15 / u), 3, 34);
        ctx.fillStyle = 'rgba(40,10,40,.34)';       // shadow falls away from the sun
        ctx.beginPath(); ctx.ellipse(x0 - side * bw * 0.5, y0, bw * 1.25, bh * 0.2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = tone(LEAF.at(0.22));
        ctx.beginPath(); ctx.ellipse(x0, y0 - bh * 0.42, bw, bh * 0.5, 0, 0, TAU); ctx.fill();
        for (let i = 0; i < count; i++) {
          const a = R() * TAU, q = Math.sqrt(R()), dx = Math.cos(a) * q, dy = Math.sin(a) * q, s = Math.max(0.7, d * 0.085);
          const l = 0.4 + dx * side * 0.26 - dy * 0.2 + (R() - 0.5) * 0.16;
          ctx.fillStyle = tone(LEAF.at(clamp(l, 0.1, 0.88)));
          ctx.beginPath(); ctx.ellipse(x0 + dx * bw, y0 - bh * 0.45 + dy * bh * 0.5, s, s * 0.6, R() * 3, 0, TAU); ctx.fill();
        }
        const ramp = ROSE[rows[((n % 6) + 6) % 6]], blooms = 2 + Math.min(9, count >> 2);
        for (let i = 0; i < blooms; i++) {
          const a = R() * TAU, q = Math.sqrt(R()), dx = Math.cos(a) * q, dy = Math.sin(a) * q - 0.2, s = Math.max(0.75, d * 0.062), l = 0.52 + dx * side * 0.16 - dy * 0.16;
          const x = x0 + dx * bw * 0.9, y = y0 - bh * 0.5 + dy * bh * 0.45;
          ctx.fillStyle = tone(ramp.at(l - 0.14)); ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.9, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = tone(ramp.at(l + 0.2)); ctx.beginPath(); ctx.ellipse(x + side * s * 0.25, y - s * 0.3, s * 0.55, s * 0.45, 0, 0, TAU); ctx.fill();
        }
      }
    }
  }

  /* ---------- Foliage: painted once, then bent by the wind ---------- */

  // One leaf with a lit and a shaded half
  function paintLeaf(ctx, x, y, s, a, l) {
    const col = v => { const q = LEAF.index(v), t = LEAF.lut; return `rgb(${t[q] * 255 | 0},${t[q + 1] * 255 | 0},${t[q + 2] * 255 | 0})`; };
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = col(l);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 0.5, -s * 0.5, s, 0); ctx.quadraticCurveTo(s * 0.5, s * 0.5, 0, 0); ctx.fill();
    ctx.fillStyle = col(l * 0.62);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 0.5, s * 0.5, s, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function smallRose(sub, S, x, y, s, R, z) {
    const kind = KINDS[(R() * KINDS.length) | 0], bloom = 0.45 + R() * 0.55;
    drawRose(sub, S.miniRose, { x, y, s, z, bloom, ramp: ROSE[kind], line: kind === 'white' ? 0.1 : 0.3,
      M: mul(rotZ((R() - 0.5) * 1.1), mul(rotX(0.75 + R() * 0.55), rotY(R() * TAU))) });
  }

  // The arch: painted wood, with climbing roses heavy on the right, thin on the left
  function bakeArch(S) {
    const G = S.G, u = G.u, P = S.painter(S.cols, S.rows), R = Noise.rng(77), roses = [];
    const xl = G.x0 + (G.tall ? 2 : 7) * u, xr = G.x1 - (G.tall ? 3 : 8) * u, spring = G.h * 0.4, top = (G.tall ? 5 : 7) * u, thick = (G.tall ? 5 : 7) * u;
    const mid = (xl + xr) / 2, rx = (xr - xl) / 2, ry = spring - top;
    // Point on the frame. k: 0 foot of the left post .. 1 foot of the right one, o: offset inwards
    const at = (k, o) => {
      if (k < 0.25) return [xl + o, lerp(S.H + 4, spring, k / 0.25)];
      if (k > 0.75) return [xr - o, lerp(spring, S.H + 4, (k - 0.75) / 0.25)];
      const a = Math.PI * (1 - (k - 0.25) / 0.5);
      return [mid + Math.cos(a) * (rx - o), spring - Math.sin(a) * (ry - o)];
    };
    const wood = S.painter(S.cols, S.rows);
    wood.paint(ctx => {
      ctx.lineCap = 'round';
      const stroke = (o, w, color, d) => {
        ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath();
        for (let i = 0; i <= 160; i++) { const p = at(i / 160, o); if (i) ctx.lineTo(p[0] + d, p[1] + d * 0.3); else ctx.moveTo(p[0] + d, p[1]); }
        ctx.stroke();
      };
      // Lattice between the two rails
      ctx.strokeStyle = '#6b3044'; ctx.lineWidth = 0.7 * u;
      for (let i = 0; i < 88; i++) {
        const a = at(i / 88, i % 2 ? 0 : thick), b = at((i + 1) / 88, i % 2 ? thick : 0);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      for (const o of [0, thick]) { stroke(o, 1.7 * u, '#5a2440', 0); stroke(o, 0.6 * u, '#f0a070', -0.45 * u); }
    });
    // Leaves: how thick the growth is along the frame
    const grow = k => 0.2 + 0.95 * smooth(0.42, 0.8, k) + 0.35 * smooth(0.14, 0.02, k) + 0.28 * Noise.noise2(k * 13, 4);
    P.paint(ctx => {
      const n = 1000;
      for (let i = 0; i < n; i++) {
        const k = i / n * 0.98 + 0.01, g = grow(k);
        if (R() > g * 1.25) continue;
        const p = at(k, thick / 2), a = R() * TAU, d = Math.sqrt(R()) * (3 + 8.5 * g) * u;
        const ox = Math.cos(a) * d, oy = Math.sin(a) * d * 0.9;
        const lit = 0.34 - ox / (26 * u) - oy / (34 * u) + (R() - 0.5) * 0.22;
        paintLeaf(ctx, p[0] + ox, p[1] + oy, (3.2 + R() * 2.6) * u, 0.6 + R() * 2.6 - (R() > 0.5 ? 1.8 : 0), clamp(lit, 0.12, 0.86));
      }
      // Loose shoots hang from the top
      for (let i = 0; i < 9; i++) {
        const k = 0.36 + 0.4 * (i / 8) + (R() - 0.5) * 0.03, p = at(k, thick), l = (7 + R() * 13) * u;
        for (let d = 0; d < l; d += 1.5 * u) paintLeaf(ctx, p[0] + Math.sin(d * 0.16 / u + i) * 1.6 * u, p[1] + d, (2.3 - d / l) * u, (d / u | 0) % 2 ? 0.7 : 2.3, 0.3 + R() * 0.3);
      }
    });
    for (let i = 0; i < 46; i++) {
      const k = 0.02 + 0.96 * (i + R()) / 46, g = grow(k);
      if (R() > g * 1.1) continue;
      const p = at(k, thick * (0.1 + R() * 0.9)), d = 6.5 * g * u;
      roses.push([p[0] + (R() - 0.5) * d, p[1] + (R() - 0.5) * d, (3.8 + 3.2 * R() * g) * u]);
    }
    roses.forEach((q, i) => smallRose(P.sub, S, q[0], q[1], q[2], R, i * 0.01));
    return { wood: spansOf(wood.sub), leaves: spansOf(P.sub) };
  }

  // Bushes in front: low in the middle where the great rose stands, high at the sides
  function bakeBushes(S) {
    const G = S.G, u = G.u, P = S.painter(S.cols, S.rows), R = Noise.rng(5), W = S.W, H = S.H, w = (G.x1 - G.x0) / 2;
    const height = x => (5 + 24 * Math.pow(clamp(Math.abs(x - G.cx - 6 * u) / w, 0, 1.25), 2.1) + 5 * Noise.noise2(x * 0.045 / u, 8)) * u * (x < G.x0 ? 0.75 : 1);
    P.paint(ctx => {
      // Clumps from back to front, each a fan of leaves lit on its crown
      const n = Math.round(W / u / 1.5);
      for (let i = 0; i < n; i++) {
        const x = R() * W, h = height(x), k = i / n, y = H + 3 * u - h * (1 - k * 0.85), s = (5.2 + 2.4 * k + R() * 1.4) * u;
        const base = 0.3 - 0.16 * k + 0.12 * Noise.noise2(x * 0.07 / u, k * 3);
        ctx.fillStyle = css(LEAF.at(0.1)); ctx.beginPath(); ctx.ellipse(x, y + s * 0.5, s * 0.9, s * 0.8, 0, 0, TAU); ctx.fill();
        for (let e = 0; e < 7; e++) {
          const a = -Math.PI / 2 + ((e * 3) % 7 - 3) * 0.5 + (R() - 0.5) * 0.3;
          paintLeaf(ctx, x, y + s * 0.35, s * (0.85 + R() * 0.3), a, clamp(base + 0.2 - Math.cos(a) * 0.12 - Math.sin(a) * 0.08 + (R() - 0.5) * 0.1, 0.1, 0.84));
        }
      }
    });
    const n = Math.round(W / u / 9);
    for (let i = 0; i < n; i++) {
      const x = (i + R() * 0.9) / n * W, h = height(x);
      if (h < 7 * u || (x < G.x0 && !G.tall && x > S.layout.card?.x0 + 4)) continue;
      smallRose(P.sub, S, x, H - h * (0.45 + R() * 0.5), (5 + R() * 3.6) * u, R, i * 0.01);
    }
    return spansOf(P.sub);
  }

  /* Slow layers live in a buffer of their own and repaint one slice of rows per
     frame. The cost stays flat instead of arriving in one lump, and nothing
     here moves fast enough for the seams to show. */
  class Sliced {
    constructor(S, r0, r1, slices) {
      this.fb = new FrameBuffer(S.cols, S.rows, S.atlas);
      this.r0 = Math.max(0, r0 | 0); this.r1 = Math.min(S.rows, Math.ceil(r1)); this.n = slices; this.k = -1;
    }
    // paint(r0, r1): rows to redraw. The first call paints everything.
    next(paint) {
      const { fb, r0, r1, n } = this, h = r1 - r0;
      const all = this.k < 0, a = all ? r0 : r0 + (h * this.k / n | 0), b = all ? r1 : r0 + (h * (this.k + 1) / n | 0);
      const i = a * fb.cols, j = b * fb.cols;
      fb.gl.fill(0, i, j); fb.ia.fill(0, i, j); fb.glow.fill(0, i, j); fb.flags.fill(0, i, j); fb.cov.fill(0, i, j); fb.lov.fill(0, i, j);
      paint(a, b);
      this.k = (this.k + 1) % n;
      return fb;
    }
  }

  // Which parts of each sample row hold paint, so empty air costs nothing
  function spansOf(src) {
    const rows = [], pad = 10;
    for (let y = 0; y < src.h; y++) {
      const list = []; let from = -1, last = -99;
      for (let x = 0; x < src.w; x++) if (src.a[y * src.w + x] > 0.05) {
        if (x - last > pad * 2) { if (from >= 0) list.push(Math.max(0, from - pad), Math.min(src.w - 2, last + pad)); from = x; }
        last = x;
      }
      if (from >= 0) list.push(Math.max(0, from - pad), Math.min(src.w - 2, last + pad));
      rows.push(list);
    }
    src.spans = rows;
    return src;
  }

  /* Bend a painted layer in the wind: every sample is fetched from a little to
     the side. Working below cell size is what makes the sway smooth.
     amount(x, y) is looked up every 8 units and interpolated. */
  const shift = new Float32Array(1024);
  function bend(dst, src, r0, r1, amount) {
    const w = src.w, last = Math.ceil(w / 16) + 1;
    for (let y = r0 * 3; y < r1 * 3; y++) {
      if (amount && y % 3 === 0) for (let k = 0; k <= last; k++) shift[k] = amount(k * 8, y / 3 * src.aspect) * 2;
      const spans = src.spans[y];
      for (let n = 0; n < spans.length; n += 2) for (let x = spans[n], i = y * w + x; x <= spans[n + 1]; x++, i++) {
        let j = i, t = 0;
        if (amount) {
          const k = x >> 4, f = x - (shift[k] + (shift[k + 1] - shift[k]) * (x & 15) / 16), a = Math.floor(f);
          if (a < 0 || a >= w - 1) continue;
          t = f - a; j = y * w + a;
        }
        const p = src.a[j] * (1 - t), q = t ? src.a[j + 1] * t : 0, s = p + q;
        if (s < 0.3) continue;
        const o = dst.a[i], k = 1 / s;
        const r = (src.r[j] * p + src.r[j + 1] * q) * k, g = (src.g[j] * p + src.g[j + 1] * q) * k, b = (src.b[j] * p + src.b[j + 1] * q) * k;
        if (o > 0 && s < 0.95) { dst.r[i] += (r - dst.r[i]) * s; dst.g[i] += (g - dst.g[i]) * s; dst.b[i] += (b - dst.b[i]) * s; }
        else { dst.r[i] = r; dst.g[i] = g; dst.b[i] = b; }
        if (s > o) dst.a[i] = s;
      }
    }
    dst.x0 = 0; dst.x1 = w - 1; dst.y0 = Math.min(dst.y0, r0 * 3); dst.y1 = Math.max(dst.y1, r1 * 3 - 1);
  }

  /* ---------- Falling petals ---------- */

  // Cupped plate with a notch at the wide end; y runs from base to lip
  const petalSheet = (cup, twist, n) => new Sheet(n, n).build((u, v) => {
    const w = 0.5 * (0.3 + 0.95 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.66 * v))), a = Math.abs(u);
    return [u * w, (v - 0.5) * (1 - 0.13 * a * a) - (v === 1 && a < 0.2 ? 0.07 : 0), cup * u * u * v + 0.5 * cup * (v - 0.4) * (v - 0.4) * 2 + twist * u * (v - 0.5)];
  });

  // Physics in units of a petal at the middle distance; p.k scales it with depth
  const AIR = { g: 40, across: 2.6, along: 0.35 };

  function spawnPetal(p, S) {
    const R = S.rand;
    p.kind = KINDS[(R() * KINDS.length) | 0];
    p.k = [0.42, 0.78, 1.22][p.depth] * (0.9 + R() * 0.2);
    p.shape = (R() * 3) | 0;
    p.th = (R() - 0.5) * 2; p.om = (R() - 0.5) * 3;       // tilt and tilt speed
    p.az = R() * TAU; p.daz = (R() - 0.5) * 0.7;           // which way it slides
    p.roll = R() * TAU; p.droll = (R() - 0.5) * 1.2;       // turn in its own plane
    const tumbler = R() < 0.3;                             // some spin over and over, most flutter
    p.turn = tumbler ? 0.04 : 0.011 + R() * 0.012; p.still = tumbler ? 0.45 : 1.3 + R() * 0.5; p.lift = tumbler ? 0.12 : 0.1 + R() * 0.15;
    p.vx = 0; p.vy = 4 * p.k; p.rest = 0; p.fade = 1; p.spin = 0;
    p.ground = S.G.hy + (6 + R() * 16) * S.G.u;            // far petals land out in the garden
  }

  function stepPetal(p, S, dt) {
    const a = S.aspect, near = p.depth > 0;
    if (p.rest) return restPetal(p, S, dt);
    const wind = S.wind.at(p.x, p.y) * 30, side = Math.cos(p.az);
    // Slip along the slide direction, seen from the front as side * slip
    let vx = p.vx / p.k, vy = p.vy * a / p.k;
    const h = dt / 2;
    for (let i = 0; i < 2; i++) {
      const c = Math.cos(p.th), s = Math.sin(p.th) * side, wx = vx - wind;
      const al = wx * c * side + vy * Math.sin(p.th), ac = -wx * s + vy * c;    // airflow along and across the plate
      const f = AIR.across * ac * (1 + 0.02 * Math.abs(ac));
      vx += (s * f - c * side * AIR.along * al + p.lift * p.om * vy * side) * h - wx * 0.5 * h;
      vy += (AIR.g - c * f - Math.sin(p.th) * AIR.along * al) * h;
      p.om += (-p.turn * al * ac * 1.4 - p.still * p.om) * h;
      p.th += p.om * h;
    }
    p.vx = vx * p.k; p.vy = clamp(vy * p.k, -60, 34) / a;
    p.az += p.daz * dt; p.roll += p.droll * dt;
    const hit = S.pointer.disturb(p, 24 * (0.6 + p.k * 0.5), 560, dt, a);
    if (hit) { p.om += hit * (6 + Math.min(S.pointer.speed, 120) * 0.18) * dt * (p.seed > 0.5 ? 8 : -8); p.daz = clamp(p.daz + hit * dt * 6 * (p.seed - 0.5), -2, 2); }
    if (!near) {
      if (p.y * a > p.ground) { p.fade -= dt * 1.6; p.vy *= 0.4; p.vx *= 0.8; if (p.fade <= 0) return false; }
      return;
    }
    if (p.vy > 0 && S.acc.land(p.x, p.y + 0.3, p.vy * dt, 0, 1, 1, 1)) {
      if (S.resting >= 54) { dropInto(S, p, 0.9); return false; }
      p.rest = 9 + S.rand() * 16; p.vx = p.vy = 0;
      p.flat = (S.rand() - 0.5) * 0.7; p.th %= TAU;
    }
  }
  function dropInto(S, p, amount) {
    const c = ROSE[p.kind].at(0.62);
    S.acc.land(p.x, p.y + 0.6, 1, amount, c[0], c[1], c[2]);
  }
  // Lying on the drift: visible for a while, then part of it. The cursor lifts it off again.
  function restPetal(p, S, dt) {
    const P = S.pointer;
    p.rest -= dt; S.restNow++;
    p.vx = p.vy = 0;
    p.th += (Math.round(p.th / Math.PI) * Math.PI + p.flat - p.th) * damp(6, dt);
    const s = S.acc.surfaces.find(q => p.x >= q.x0 && p.x < q.x1 && Math.abs(q.y - p.y) < q.max + 4);
    if (s) p.y += (S.acc.top(s, p.x) - 0.35 - p.y) * damp(8, dt);
    const dx = p.x - P.x, dy = (p.y - P.y) * S.aspect, d = Math.hypot(dx, dy);
    if (P.active && P.speed > 14 && d < 13) {
      const k = 1 - d / 13;
      p.rest = 0; p.vx = P.vx * 0.3 * k + dx / (d + 1) * 16; p.vy = -(5 + 10 * S.rand()) * (0.4 + k); p.om = (S.rand() - 0.5) * 16;
      return;
    }
    if (Math.abs(S.wind.x) > 0.42 && S.rand() < dt * 0.1) { p.rest = 0; p.vy = -4; p.vx = S.wind.x * 14; p.om = 5; return; }
    if (p.rest <= 0) { dropInto(S, p, 1.1); return false; }
  }

  function drawPetal(fb, p, S) {
    const sub = S.mini, a = S.aspect, size = [2.9, 5.6, 9.4][p.depth] * p.size * S.pu;
    const ox = Math.floor(p.x) - (sub.cols >> 1), oy = Math.floor(p.y) - (sub.rows >> 1);
    if (ox > fb.cols || oy > fb.rows || ox + sub.cols < 0 || oy + sub.rows < 0) return;
    const sheet = (p.depth ? S.shapes : S.farShapes)[p.shape];
    sub.clear();
    sheet.project(plate(p.th, p.az, p.roll, VIEW), p.x - ox, (p.y - oy) * a, 0, size);
    paintPetal(sheet, ROSE[p.kind], 0);
    sheet.fill(sub, 0);
    const o = p.depth ? NEAR : AWAY;
    o.alpha = p.alpha * p.fade * Math.min(1, p.age * 3);
    sub.resolve(fb, ox, oy, o);
  }
  // Colour a petal by the light on the face we see. The outside is duller.
  function paintPetal(sheet, ramp, lift) {
    const { nor, v, nu, nv } = sheet, lut = ramp.lut;
    for (let j = 0, i = 0; j <= nv; j++) for (let e = 0; e <= nu; e++, i++) {
      let nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
      const inside = nz > 0;
      if (!inside) { nx = -nx; ny = -ny; nz = -nz; }
      const dif = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]);
      const through = Math.max(0, -(nx * SUN[0] + ny * SUN[1] + nz * SUN[2]));
      const l = lift + (inside ? 0.12 : 0.05) + 0.24 * j / nv + (inside ? 0.52 : 0.42) * dif * dif + through * 0.16 + (j === nv ? 0.1 : 0);
      const q = ramp.index(l), w = v[i];
      w[3] = lut[q]; w[4] = lut[q + 1]; w[5] = lut[q + 2];
    }
  }
  const HAZE = [0.86, 0.42, 0.36];
  const VIEW = rotX(0.5);           // we look slightly down on the falling petals
  const NEAR = { ramp: 'petal', fill: 0.98, ink: 1.1, grain: 0, alpha: 1, glow: 0.06 };
  const AWAY = { ramp: 'petal', fill: 0.98, ink: 1.1, grain: 0, alpha: 1, fog: HAZE, fogAmount: 0.28 };

  /* ---------- Layers ---------- */

  function setup(S) {
    const G = S.G = stage(S), a = S.aspect;
    S.rose = makeRose(23, 7, 8, 11);
    S.miniRose = makeRose(11, 4, 5, 23);
    S.leaf = leafSheet();
    S.sepal = new Sheet(2, 5);
    S.bloom = 0; S.lean = { a: 0, v: 0 }; S.look = 0; S.heroNext = 0;
    S.heroW = Math.min(S.cols, Math.ceil(G.R * 3.9)); S.heroX = clamp(Math.round(G.cx - S.heroW / 2), 0, S.cols - S.heroW);
    S.heroFb = new FrameBuffer(S.heroW, S.rows, S.atlas);
    S.heroSub = new SubBuffer(S.heroW, S.rows, S.atlas);

    S.land = bakeLand(S);
    const arch = bakeArch(S);
    S.wood = arch.wood; S.vines = arch.leaves; S.bushes = bakeBushes(S);
    S.skyLayer = new Sliced(S, 0, S.rows, 6); S.archLayer = new Sliced(S, 0, S.rows, 5); S.bushLayer = new Sliced(S, (S.H - 40 * G.u) / a, S.rows, 3);

    // Everything about the sun that only depends on the cell
    const n = S.cols * S.rows, arr = () => new Float32Array(n);
    const sun = S.sun = { d: arr(), turn: arr(), halo: arr(), wide: arr(), warm: arr(), fall: arr(), core: arr() };
    S.hash = arr();
    for (let r = 0, i = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++, i++) {
      const dx = c + 0.5 - G.sx, dy = (r + 0.5) * a - G.sy, d = Math.hypot(dx, dy) / G.u;
      sun.d[i] = d; sun.turn[i] = Math.min(255.99, (Math.atan2(dy, dx) / TAU + 0.5) * 256);
      sun.halo[i] = Math.exp(-d / 30); sun.wide[i] = Math.exp(-d / 85) * 0.34; sun.warm[i] = Math.exp(-d / 105) * 1.5;
      sun.fall[i] = smooth(4, 22, d) * Math.exp(-d / 66) * 0.52; sun.core[i] = Math.exp(-d / 20) * 0.1;
      S.hash[i] = Noise.hash2(c, r);
    }
    S.cloud = new Field(S.cols, Math.min(S.rows, Math.ceil(G.hy / a) + 3), 5, 1);
    S.rays = new Float32Array(256);

    S.pu = clamp(G.u, 0.62, 1.15);
    S.mini = new SubBuffer(22, 13, S.atlas);
    S.shapes = [petalSheet(0.34, 0.12, 4), petalSheet(0.24, -0.3, 4), petalSheet(0.46, 0.2, 4)];
    S.farShapes = [petalSheet(0.34, 0.12, 2), petalSheet(0.24, -0.3, 2), petalSheet(0.46, 0.2, 2)];
    // Petals lying down, for the drifts
    S.lying = Array.from({ length: 30 }, (_, i) => {
      const sub = new SubBuffer(12, 6, S.atlas), out = new FrameBuffer(12, 6, S.atlas), sheet = S.shapes[i % 3], R = S.rand;
      sheet.project(plate((R() - 0.5) * 1.1 + (i % 4 === 0 ? Math.PI : 0), R() * TAU, R() * TAU, rotX(0.72)), 6, 3 * a, 0, (5.6 + R() * 2.4) * S.pu);
      paintPetal(sheet, ROSE[KINDS[i % 6]], (i % 5) * 0.025 - 0.03); sheet.fill(sub, 0);
      sub.resolve(out, 0, 0, NEAR);
      return out;
    });
    S.resting = 0; S.restNow = 0; S.shed = 11;

    S.acc = new Accumulation(S, { ramp: 'petal', crest: false, fill: 0.78, repose: 0.5, soften: 0.15, melt: 0.02, radius: 8, sparkle: 0, shade: [0.5, 0.36, 0.5], glow: 0.05 });
    S.floor = S.acc.surface({ y: S.rows, max: G.tall ? 3 : 5 });
    S.ledge = S.acc.cardLedge({ max: 1.6 });
    // Petals have been falling all afternoon
    for (let x = 0; x < S.cols; x += 1.3) {
      const c = ROSE[KINDS[(S.rand() * 6) | 0]].at(0.5 + S.rand() * 0.2);
      S.acc.deposit(S.floor, x, 1.9 + 3.4 * Math.max(0, Noise.noise2(x * 0.035, 1)) + S.rand(), c[0], c[1], c[2]);
    }

    const area = S.cols * S.rows / 23000;
    S.petals = new Particles({
      max: 300, rate: 10 * Math.max(0.45, area),
      depth: {
        far: { weight: 0.42, size: [0.8, 1.15], alpha: [0.6, 0.85] },
        mid: { weight: 0.34, size: [0.85, 1.15], alpha: [0.95, 1] },
        close: { weight: 0.24, size: [0.8, 1.1], alpha: [1, 1] }
      },
      spawn: spawnPetal, step: stepPetal, draw: drawPetal
    }, S).fill(Math.round(76 * Math.max(0.45, area)));

    // Gold dust in the light
    S.dust = Array.from({ length: Math.round(46 * Math.max(0.4, area)) }, () => ({ x: S.rand() * S.W, y: S.rand() * S.H, s: S.rand(), p: S.rand() * TAU }));
  }

  function update(S) {
    const { t, dt, G } = S, P = S.pointer;
    // Nothing for a breath, then the flower opens
    S.bloom = smooth(0, 1, clamp((t - 0.6) / 10.5, 0, 1)) * 0.96 + 0.04;
    // The stem is a slow spring that the wind pushes
    const L = S.lean, w = S.wind.at(G.cx, G.cy / S.aspect);
    L.v += ((w * 0.3 + Noise.noise2(t * 0.23, 5) * 0.045 - L.a) * 5.5 - L.v * 1.9) * dt; L.a += L.v * dt;
    // The flower turns a little towards whoever is there
    const near = P.active ? clamp((P.x - G.cx) / (S.W * 0.5), -1, 1) * Math.exp(-P.idle * 0.25) : 0;
    S.look += (near * 0.3 - S.look) * damp(1.4, dt);
    if (!S.ledge && S.layout.card) S.ledge = S.acc.cardLedge({ max: 1.6 });

    S.restNow = 0; S.petals.update(dt); S.resting = S.restNow; kick(S, dt);
    if (t > S.shed) { S.shed = t + 2.4 + S.rand() * 4; release(S, 1, 5); }
    for (const m of S.dust) {
      m.x += (S.wind.x * 9 + Noise.noise2(m.s * 90, t * 0.12) * 3.2) * dt; m.y += (Noise.noise2(m.s * 70 + 40, t * 0.1) * 2.6 - 0.5) * dt;
      if (m.x < 0) m.x += S.W; if (m.x > S.W) m.x -= S.W; if (m.y < 0) m.y += S.H; if (m.y > S.H) m.y -= S.H;
    }
  }

  // Let petals go from the rose itself
  function release(S, n, power) {
    const G = S.G, R = S.rand, a = S.aspect;
    for (let i = 0; i < n; i++) {
      const d = R() * TAU, r = G.R * (0.35 + 0.6 * R());
      const p = S.petals.spawn({ layer: R() < 0.55 ? 'mid' : 'close', x: G.cx + S.lean.a * G.R + Math.cos(d) * r, y: (G.cy + Math.sin(d) * r * 0.75) / a });
      if (!p) return;
      p.kind = ['red', 'red', 'pink', 'deep', 'white'][Math.min(4, R() * 5.4 | 0)];
      p.vx = Math.cos(d) * power * (0.5 + R()); p.vy = (Math.sin(d) * 0.7 - 0.55) * power * (0.5 + R()) / a;
      p.om = (R() - 0.5) * 14; p.age = 0.2;
    }
  }

  // Sweeping through a drift throws real petals up, not only loose flecks
  function kick(S, dt) {
    const P = S.pointer, R = S.rand;
    if (!P.active || P.speed < 25) return;
    for (const s of S.acc.surfaces) {
      const i = Math.round(P.x) - s.x0;
      if (i < 0 || i >= s.n || s.h[i] < 0.5 || Math.abs(P.y - s.y + s.h[i]) > 5) continue;
      if (R() > dt * 38) continue;
      const p = S.petals.spawn({ layer: R() < 0.6 ? 'mid' : 'close', x: P.x + (R() - 0.5) * 9, y: s.y - s.h[i] - 0.6 });
      if (!p) return;
      p.vx = clamp(P.vx, -90, 90) * (0.2 + 0.3 * R()); p.vy = -(7 + R() * 13); p.om = (R() - 0.5) * 18; p.age = 0.3;
    }
  }

  function click(S, x, y) {
    release(S, 34, 58);
    S.wind.gust((x < S.G.cx ? 1 : -1) * 0.5, 1.4);
    S.lean.v += (x < S.G.cx ? 1 : -1) * 0.35;
  }

  function drawSky(fb, t, S) {
    const { cloud, rays } = S, u = S.G.u, a = S.aspect;
    fb.copyFrom(S.skyLayer.next((r0, r1) => {
      if (r0 === 0) {
        // New clouds and rays once per round
        cloud.update((c, r) => Noise.fbm3((c + 0.35 * r * a) * 0.0095 / u - t * 0.006, r * a * 0.04 / u, t * 0.018, 3));
        for (let k = 0; k < 256; k++) {
          const x = Math.cos(k / 256 * TAU), y = Math.sin(k / 256 * TAU);
          rays[k] = smooth(-0.1, 0.95, 0.75 * Noise.noise3(x * 3.4, y * 3.4, t * 0.05) + 0.6 * Noise.noise3(x * 8, y * 8, t * 0.07));
        }
      }
      paintSky(S.skyLayer.fb, t, S, r0, r1);
    }));
  }

  function paintSky(fb, t, S, r0, r1) {
    const { G, cloud, sun, hash, rays } = S, a = S.aspect, ramp = fb.ramp('cloud'), dots = fb.ramp('soft'), cols = fb.cols;
    const late = 0.5 - 0.5 * Math.cos(t * TAU / 150), swell = S.music.level * 0.25;
    const hot = 0.85 + 0.05 * Math.sin(t * 0.7) + swell, card = S.layout.card, land = S.land;
    const A = SKY.lut, B = DUSK.lut, R = 10.5 * G.u, cy = G.sy + late * 6 * G.u;       // the disc sinks a little and comes back
    const end = Math.min(r1, Math.ceil((G.hy + 6 * G.u) / a) + 1), roof = cloud.h * cloud.sr - 3;
    for (let r = r0; r < end; r++) {
      const v1 = (r + 0.25) * a / G.hy, k1 = SKY.index(v1), k2 = SKY.index((r + 0.75) * a / G.hy);
      const pr = lerp(A[k1], B[k1], late), pg = lerp(A[k1 + 1], B[k1 + 1], late), pb = lerp(A[k1 + 2], B[k1 + 2], late);
      const qr = lerp(A[k2], B[k2], late), qg = lerp(A[k2 + 1], B[k2 + 1], late), qb = lerp(A[k2 + 2], B[k2 + 2], late);
      const band = smooth(1.0, 0.82, v1) * smooth(-0.15, 0.15, v1), cr = Math.min(r, roof), below = Math.min(roof, r + 2), row = Math.abs((r + 0.5) * a - cy) < R + 2;
      for (let c = 0, i = r * cols; c < cols; c++, i++) {
        if (land.cov[i] > 0.99 && land.lov[i] > 0.99) continue;
        const g = sun.halo[i] * hot * 0.75 + sun.wide[i], h = hash[i], n = cloud.at(c, cr);
        const x1 = pr + (1 - pr) * g, y1 = pg + (0.74 - pg) * g * 0.9, z1 = pb + (0.42 - pb) * g * 0.8;
        fb.halves(i, x1, y1, z1, 1, qr + (1 - qr) * g, qg + (0.74 - qg) * g * 0.9, qb + (0.42 - qb) * g * 0.8, 1);
        // The sky itself is made of faint characters
        const q = dots[(((0.16 + 0.42 * v1 + 0.2 * n) * (0.8 + 0.4 * h) * 63) | 0) * 4 + ((h * 4) | 0)];
        if (q) fb.ink(i, q, x1 * 1.2 + 0.05, y1 * 1.2 + 0.04, z1 * 1.2 + 0.05, 0.62, 0);
        // Thin clouds, lit from below by the sun
        if (n > -0.02 && band > 0) {
          const m = cloud.at(c, cr + 0.5), e1 = smooth(0.06, 0.5, n) * band, e2 = smooth(0.06, 0.5, m) * band;
          if (e1 + e2 > 0.03) {
            const under = clamp(0.4 + (m - cloud.at(c, below)) * 3.4, 0, 1), warm = clamp(sun.warm[i] + v1 * 0.4, 0, 1);
            const l = 0.3 + 0.8 * under * (0.35 + 0.65 * warm) + 0.14 * warm, cov = (e1 + e2) * 0.5;
            const R1 = lerp(0.56, 1, warm) * l, G1 = lerp(0.2, 0.68, warm * (0.35 + 0.65 * under)) * l, B1 = lerp(0.4, 0.46, warm) * l;
            fb.halves(i, R1, G1, B1, e1 * 0.85, R1, G1, B1, e2 * 0.85);
            fb.ink(i, ramp[((clamp(cov * (0.45 + 0.5 * h) + under * 0.12, 0, 1) * 63) | 0) * 4 + ((h * 4) | 0)], R1 * 1.22 + 0.03, G1 * 1.2 + 0.02, B1 * 1.2 + 0.03, 0.2 + 0.6 * cov, under * warm * cov * 0.2);
          }
        }
        if (row && Math.abs(c + 0.5 - G.sx) < R + 1) {     // the sun: a soft-edged disc
          const dx = c + 0.5 - G.sx, p = smooth(R + 0.7, R - 0.7, Math.hypot(dx, (r + 0.25) * a - cy)), s = smooth(R + 0.7, R - 0.7, Math.hypot(dx, (r + 0.75) * a - cy));
          if (p + s > 0.02) {
            fb.halves(i, 1, 0.94, 0.72, p, 1, 0.86, 0.54, s);
            fb.ink(i, RAY[(h * 3) | 0], 1, 0.97, 0.82, (p + s) * 0.35, 0.55 + swell);
          }
        }
      }
    }
    // The land, then rays over sky and land alike
    for (let r = r0; r < r1; r++) for (let c = 0, i = r * cols; c < cols; c++, i++) {
      if (land.cov[i] > 0.99 && land.lov[i] > 0.99) fb.copyCell(i, land, i);
      else if (land.cov[i] > 0 || land.lov[i] > 0) {
        fb.halves(i, land.br[i], land.bg[i], land.bb[i], land.cov[i], land.lr[i], land.lg[i], land.lb[i], land.lov[i]);
        fb.ink(i, land.gl[i], land.ir[i], land.ig[i], land.ib[i], land.ia[i], 0);
      }
      // Quieter behind the card, so its text stays easy to read
      if (card && c >= card.x0 && c < card.x1 && r >= card.y0 && r < card.y1) fb.back(i, 0.16, 0.03, 0.12, 0.26);
      const fall = sun.fall[i], base = sun.core[i];
      if (fall + base < 0.01) continue;
      const k = sun.turn[i], j = k | 0, f = k - j, l = ((rays[j] * (1 - f) + rays[(j + 1) & 255] * f) * fall + base) * hot;
      if (l > 0.008) fb.light(i, 1, 0.62, 0.3, l);
    }
  }
  const RAY = Array.from('*+·').map(glyph);

  function drawArch(fb, t, S) {
    const wx = S.wind.x, u = S.G.u;
    fb.blit(S.archLayer.next((r0, r1) => {
      const sub = S.sub.clear();
      bend(sub, S.wood, r0, r1);
      bend(sub, S.vines, r0, r1, (x, y) => (wx * 1.5 + Noise.noise3(x * 0.05 / u, y * 0.06 / u, t * 0.55) * 0.9) * u);
      sub.resolve(S.archLayer.fb, 0, 0, FOLIAGE);
    }), 0, 0);
  }

  function drawBushes(fb, t, S) {
    const wx = S.wind.x, u = S.G.u, H = S.H;
    fb.blit(S.bushLayer.next((r0, r1) => {
      const sub = S.sub.clear();
      bend(sub, S.bushes, r0, r1, (x, y) => (wx * 3 + Noise.noise3(x * 0.04 / u, y * 0.03 / u, t * 0.6 + 9) * 1.3) * clamp((H - y) / 24, 0, 1.2) * u);
      sub.resolve(S.bushLayer.fb, 0, 0, FOLIAGE);
    }), 0, 0);
  }
  const FOLIAGE = { ramp: 'foliage', fill: 0.84, ink: 1.25, grain: 0.1 };

  function renderHero(S, t) {
    const { G, heroSub: sub } = S, R = G.R, L = S.lean, b = S.bloom, ox = S.heroX;
    const breath = (Math.sin(t * 0.62) * 0.018 + Math.sin(t * 0.37 + 1) * 0.014) * b + S.music.level * 0.03;
    // The bud stands upright; as it opens, the flower lifts its face to us
    const tilt = lerp(0.42, 0.92, smooth(0.1, 0.95, b)) + Math.sin(t * 0.41) * 0.02;
    const M = mul(rotZ(-L.a * 1.1), mul(rotY(S.look), mul(rotX(tilt), rotY(0.5 + S.look * 0.4))));
    const scale = R * lerp(0.86, 1, b);
    // Base of the flower: placed so that the open head is centred on the focus
    const ax = [M[1], M[4], M[7]], head = 0.42 * scale;
    const x = G.cx - ox + L.a * R * 1.1 - ax[0] * head, y = G.cy + ax[1] * head + (1 - b) * R * 0.1;
    sub.clear();
    const foot = [G.cx - ox + R * 0.2, S.H + 6], bottom = S.H + 6;
    // Stem: leaves the flower along its axis, then bends down to the ground
    const p1 = [x - ax[0] * R * 0.55, y + ax[1] * R * 0.62], p2 = [lerp(p1[0], foot[0], 0.55) - R * 0.16, lerp(p1[1], bottom, 0.5)];
    const path = k => {
      const m = 1 - k, A = m * m * m, B = 3 * m * m * k, C = 3 * m * k * k, D = k * k * k;
      return [A * x + B * p1[0] + C * p2[0] + D * foot[0], A * y + B * p1[1] + C * p2[1] + D * foot[1], -R * 0.9 * Math.min(1, 0.25 + k * 2.4)];
    };
    drawStem(sub, path, 0.052 * R, 0.062 * R, 18);
    // Thorns
    for (let i = 0; i < 6; i++) {
      const k = 0.3 + i * 0.115, q = path(k), s = i % 2 ? 1 : -1, w = 0.05 * R;
      tri(sub, [q[0] + s * w * 0.6, q[1] - w * 0.9, q[2] + 1, 0.5, 0.16, 0.16], [q[0] + s * w * 3, q[1] + w * 0.7, q[2] + 1, 0.95, 0.5, 0.36], [q[0] + s * w * 0.6, q[1] + w * 1.1, q[2] + 1, 0.32, 0.1, 0.14]);
    }
    // Compound leaves, each moving late behind the stem
    for (const f of LEAVES) {
      const q = path(f.k), flap = L.a * 1.6 + Math.sin(t * 0.9 + f.k * 9) * 0.035 + L.v * 0.4, dir = f.side * (f.up + flap * f.side);
      const len = R * f.size, ex = Math.sin(dir), ey = Math.cos(dir);
      let px = q[0], py = q[1];
      for (let i = 1; i <= 10; i++) {   // leaf stalk
        const nx = q[0] + ex * len * i / 10 * 0.95, ny = q[1] - ey * len * i / 10 * 0.95 + len * 0.1 * (i / 10) * (i / 10);
        for (let w = 0; w < 3; w++) sub.line(px, py + w * 0.4, q[2] + 2, nx, ny + w * 0.4, q[2] + 2, 0.32 - w * 0.08, 0.34 - w * 0.09, 0.18 - w * 0.03, 1);
        px = nx; py = ny;
      }
      for (const [pos, turn, big] of [[0.45, 1.15, 0.72], [0.45, -1.15, 0.72], [0.98, 0, 1]]) {
        const lx = q[0] + ex * len * pos, ly = q[1] - ey * len * pos + len * 0.1 * pos * pos;
        const Q = mul(rotZ(-dir - turn), mul(rotY(f.side * 0.5 + turn * 0.25), rotX(0.35)));
        drawLeaf(sub, S.leaf, Q, lx, ly, q[2] + 3 + pos, len * 0.78 * big, f.k > 0.5 ? 0.82 : 1);
      }
    }
    // Sepals hug the bud, then fold back under the open flower
    const fold = smooth(0.15, 0.7, b);
    for (let k = 0; k < 5; k++) {
      const th = k / 5 * TAU + 0.4;
      S.sepal.build((u, v) => {
        const w = 0.19 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * v)) + 0.01, e = lerp(0.12, 1.9, fold) * v;
        const r = 0.09 + lerp(0.24 * Math.sin(Math.min(1.6, v * 3.4)), 0.55 * Math.sin(e), fold), h = lerp(0.66 * v, 0.2 * v - 0.3 * v * v, fold) - 0.04;
        return [r * Math.cos(th) - u * w * Math.sin(th), h, r * Math.sin(th) + u * w * Math.cos(th)];
      });
      drawLeaf(sub, S.sepal, M, x, y, 0, scale * 1.02, 0.95);
    }
    drawRose(sub, S.rose, { x, y, s: scale, M, bloom: b, breath, ramp: ROSE.red, light: S.music.level, glow: 0.1, line: 0.42 });
    S.heroFb.clear();
    sub.resolve(S.heroFb, 0, 0, { ramp: 'petal', fill: 0.84, ink: 1.22, grain: 0.06 });
  }
  const LEAVES = [{ k: 0.55, side: 1, up: 1.42, size: 0.82 }, { k: 0.66, side: -1, up: 1.3, size: 0.88 }, { k: 0.86, side: 1, up: 1.05, size: 0.62 }];

  function drawHero(fb, t, S) {
    if (t >= S.heroNext) { renderHero(S, t); S.heroNext = t + 1 / 23; }
    fb.blit(S.heroFb, S.heroX, 0);
  }

  /* A drift is a heap of petals, not a heap of characters. The engine keeps the
     height of the pile; petals lie at fixed places in it, and show as soon as
     the pile reaches them. Scatter the pile and they are gone with it. */
  function drawPile(fb, t, S) {
    const { lying, acc } = S;
    for (const s of acc.surfaces) {
      const step = 2.6 * S.pu, n = Math.floor(s.n / step), base = Math.min(fb.rows, s.y);
      for (let i = 0; i < s.n; i++) {       // dark ground of the heap
        const h = s.h[i];
        for (let r = Math.max(0, Math.round(s.y - h * 0.8)); r < base; r++) fb.back(r * fb.cols + s.x0 + i, 0.2, 0.03, 0.09, Math.min(0.85, h));
      }
      for (let k = 2; k >= 0; k--) for (let i = 0; i < n; i++) {
        const q = Noise.hash2(i + s.x0, k + 31), x = (i + q) * step, h = s.h[clamp(x | 0, 0, s.n - 1)], level = k * 1.25 + q * 0.5 + 0.2;
        const a = smooth(level, level + 0.35, h);
        if (a > 0.05) fb.blit(lying[(q * 997 | 0) % 30], s.x0 + x - 6, s.y - level - 3.1, a < 1 ? { alpha: a } : undefined);
      }
    }
    // Loose petals kicked up from the heap
    for (const q of acc.grains) {
      if (q.m <= 0) continue;
      const c = Math.round(q.x), r = Math.round(q.y);
      if (!fb.inside(c, r)) continue;
      const i = r * fb.cols + c, ramp = ROSE[KINDS[(q.s * 6) | 0]], j = ramp.index(0.55 + 0.2 * Math.sin(q.t * 14 + q.s * 40)), L = ramp.lut;
      fb.ink(i, FLECK[(q.t * 9 + q.s * 8 | 0) % FLECK.length], L[j], L[j + 1], L[j + 2], 1, 0.15);
      if (q.s > 0.45 && c + 1 < fb.cols) fb.back(i, L[j], L[j + 1], L[j + 2], 0.8);
    }
  }
  const FLECK = Array.from('◖●-◗~•').map(glyph).filter(Boolean);

  function drawDust(fb, t, S) {
    for (const m of S.dust) {
      const c = m.x | 0, r = (m.y / S.aspect) | 0;
      if (!fb.inside(c, r)) continue;
      const k = 0.5 + 0.5 * Math.sin(t * (0.7 + m.s) + m.p), i = r * fb.cols + c, near = Math.exp(-S.sun.d[i] / 80);
      const a = k * k * (0.25 + 0.75 * near);
      if (a > 0.08) fb.ink(i, MOTE[(m.s * 3) | 0], 1, 0.84, 0.55, a, a * 0.9);
    }
  }
  const MOTE = Array.from('·•∘').map(glyph), FAR = ['far'], MID = ['mid'], CLOSE = ['close'];

  WOL.defineTheme('rose-petals', {
    accent: '#ff5a6e',
    wind: { strength: [0.12, 0.62], hold: [2.5, 5], pause: [2, 5], lerp: 0.03, first: 4 },
    grade: { bloom: 0.95, vignette: 0.45, gain: 1.04, smooth: 0.65, grain: 0.02, glassTint: [0.075, 0.03, 0.05] },
    trail: {
      glyphs: '❀•∘·', colors: Color.palettes.roses.slice(0, 6), life: [0.7, 1.5], rate: 0.42, gravity: 5, drift: 10, spread: 2, glow: 0.7
    },
    setup, update, click,
    layers: [
      { name: 'sky', draw: drawSky },
      { name: 'far petals', draw(fb, t, S) { S.petals.draw(fb, FAR); } },
      { name: 'arch', draw: drawArch },
      { name: 'rose', draw: drawHero },
      { name: 'mid petals', draw(fb, t, S) { S.petals.draw(fb, MID); drawDust(fb, t, S); } },
      { name: 'bushes', draw: drawBushes },
      { name: 'pile', draw: drawPile },
      { name: 'close petals', draw(fb, t, S) { S.petals.draw(fb, CLOSE); } }
    ]
  });
})();
