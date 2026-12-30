/* ========================================
   THEME / ROSE PETALS

   A rose garden in the last minutes of sunset. One great rose opens in the
   low sun, framed by an arch of climbing roses. The sun goes down, stars and
   fireflies come out, and after a while the gold returns (one round takes about
   seven minutes). Two people drift by under a heart-shaped balloon, now this way
   and now that way. It carries the love note.

   The rose is real geometry: 24 petals, each a bent sheet that is rebuilt as
   it opens. One number, S.bloom (0..1), drives all of it.
   The falling petals are thin plates in air. Gravity, drag that is strong
   across the plate and weak along it, and the torque of the airflow are
   enough to make them slide, stall, flutter and tumble by themselves.

   Units are the engine's square units (1 = one cell width) unless a name
   says rows. World axes for 3D parts: x right, y up, z towards the viewer.
   ======================================== */

(function () {
  const { Noise, Color, Particles, Accumulation, Crossing, SubBuffer, FrameBuffer, Field, smooth, clamp, lerp, damp, glyph } = WOL;
  const TAU = Math.PI * 2;

  /* ---------- Palette ---------- */

  const SKY = Color.ramp([[0, '#1a0920'], [0.2, '#3a0f33'], [0.42, '#76193f'], [0.6, '#b32f47'],
    [0.77, '#e2624c'], [0.9, '#f79c5b'], [1, '#ffd38a']]);
  const DUSK = Color.ramp([[0, '#140820'], [0.2, '#2c0d33'], [0.42, '#5c1642'], [0.6, '#96264a'],
    [0.77, '#cc4a4a'], [0.9, '#ec7c50'], [1, '#ffb871']]);

  const ROSY = Color.ramp([[0, '#150a2e'], [0.2, '#331148'], [0.42, '#6f1f5a'], [0.6, '#ab3764'],
    [0.77, '#dc606c'], [0.9, '#f4907a'], [1, '#ffbf92']]);
  const VIOLET = Color.ramp([[0, '#0b0926'], [0.2, '#1c1345'], [0.42, '#402069'], [0.6, '#6b2e7c'],
    [0.77, '#9f4a87'], [0.9, '#cf6f8c'], [1, '#f0a096']]);
  const INDIGO = Color.ramp([[0, '#050819'], [0.2, '#0a1034'], [0.42, '#161a50'], [0.6, '#282468'],
    [0.77, '#432f7a'], [0.9, '#6a4088'], [1, '#955a94']]);

  /* ---------- The evening ----------
     S.dusk (0 golden .. 1 deep indigo) is the time of day. Every layer takes its
     light from S.now, mixed from the five moments below. Nothing is painted
     again for it: the land is recoloured cell by cell, a slice at a time, the
     foliage is tinted while the wind bends it, the rose is lit afresh in every
     picture anyway, and the petals on the ground take turns. */
  const LOOP = 432;                                     // seconds from gold to indigo and back to gold
  const DAYLIGHT = [SKY, DUSK, ROSY, VIOLET, INDIGO], AT = [0, 0.18, 0.44, 0.7, 1];
  const MOMENTS = {
    //           gold              late gold          rose               violet             indigo
    sink:       [0, 6, 21, 32, 36],                                                                      // the sun below its first place, in G.u
    disc:       [[1, 0.94, 0.72], [1, 0.90, 0.64], [1, 0.62, 0.42], [1, 0.5, 0.4], [1, 0.5, 0.4]],         // its upper and its lower half
    discLow:    [[1, 0.86, 0.54], [1, 0.76, 0.44], [1, 0.40, 0.34], [1, 0.3, 0.3], [1, 0.3, 0.3]],
    halo:       [[1, 0.74, 0.42], [1, 0.70, 0.40], [1, 0.52, 0.42], [0.86, 0.38, 0.52], [0.50, 0.30, 0.62]],
    haloK:      [1, 1, 0.86, 0.5, 0.3],
    ray:        [[1, 0.62, 0.30], [1, 0.58, 0.30], [1, 0.46, 0.36], [0.9, 0.36, 0.5], [0.9, 0.36, 0.5]],
    rayK:       [1, 1, 0.5, 0, 0],
    cloudLow:   [[0.56, 0.20, 0.40], [0.53, 0.18, 0.40], [0.44, 0.17, 0.42], [0.27, 0.16, 0.41], [0.13, 0.12, 0.33]],
    cloudLit:   [[1, 0.68, 0.46], [1, 0.62, 0.44], [1, 0.48, 0.46], [0.80, 0.42, 0.62], [0.38, 0.30, 0.60]],
    land:       [[1, 1, 1], [0.99, 0.94, 0.98], [0.86, 0.68, 0.86], [0.60, 0.48, 0.88], [0.31, 0.32, 0.78]],
    veil:       [[0.16, 0.03, 0.12], [0.15, 0.03, 0.12], [0.12, 0.03, 0.13], [0.08, 0.03, 0.14], [0.04, 0.03, 0.13]],   // behind the card
    leaf:       [[1, 1, 1], [0.99, 0.94, 0.96], [0.82, 0.70, 0.84], [0.58, 0.54, 0.80], [0.36, 0.42, 0.72]],   // foliage, painted by day
    air:        [[0, 0, 0], [0, 0, 0], [0.34, 0.10, 0.28], [0.20, 0.10, 0.36], [0.07, 0.08, 0.28]],
    airK:       [0, 0, 0.08, 0.12, 0.14],
    key:        [1, 0.94, 0.68, 0.52, 0.46],              // light on the face of the great rose
    through:    [0.1, 0.14, 0.34, 0.24, 0.12],            // light that comes through its petals from behind
    edge:       [[0.75, 0.465, 0.27], [0.80, 0.47, 0.28], [1.05, 0.50, 0.42], [0.86, 0.40, 0.70], [0.46, 0.38, 0.86]],
    lip:        [[1.02, 0.60, 0.50], [1.02, 0.60, 0.50], [1.02, 0.54, 0.52], [0.92, 0.50, 0.70], [0.68, 0.46, 0.88]],
    flesh:      [[1, 1, 1], [1, 0.97, 0.98], [0.96, 0.80, 0.92], [0.80, 0.60, 0.92], [0.62, 0.46, 0.90]],
    petal:      [[1, 1, 1], [1, 0.96, 0.98], [0.92, 0.76, 0.88], [0.72, 0.60, 0.88], [0.52, 0.46, 0.80]],      // everything that falls or lies
    haze:       [[0.86, 0.42, 0.36], [0.84, 0.38, 0.36], [0.74, 0.30, 0.40], [0.46, 0.22, 0.46], [0.18, 0.14, 0.38]],
    silkSun:    [[1.05, 0.80, 0.62], [1.08, 0.76, 0.58], [1.05, 0.58, 0.54], [0.66, 0.40, 0.60], [0.30, 0.26, 0.56]],   // the balloon: from the sun's side,
    silkTop:    [[0.86, 0.54, 0.58], [0.82, 0.50, 0.57], [0.68, 0.41, 0.56], [0.44, 0.31, 0.57], [0.25, 0.23, 0.50]],   // from the sky above,
    silkLow:    [[0.74, 0.50, 0.42], [0.72, 0.46, 0.42], [0.66, 0.38, 0.46], [0.42, 0.28, 0.48], [0.22, 0.18, 0.40]],   // and from the horizon
    wicker:     [[1, 1, 1], [1, 0.94, 0.94], [0.88, 0.70, 0.80], [0.60, 0.50, 0.74], [0.34, 0.34, 0.62]],
    body:       [[0.31, 0.10, 0.22], [0.30, 0.10, 0.22], [0.27, 0.10, 0.25], [0.22, 0.12, 0.32], [0.17, 0.14, 0.34]],   // the two in the basket
    shade:      [[0.20, 0.07, 0.17], [0.19, 0.07, 0.17], [0.16, 0.06, 0.17], [0.11, 0.06, 0.18], [0.07, 0.06, 0.18]],
    rimK:       [0.3, 0.32, 0.42, 0.55, 0.6],
    rim:        [[1, 0.80, 0.52], [1, 0.76, 0.48], [1, 0.60, 0.50], [0.92, 0.52, 0.72], [0.58, 0.50, 0.94]],
    dust:       [1, 1, 0.55, 0, 0],
    stars:      [0, 0, 0.1, 0.55, 1],
    flies:      [0, 0, 0.22, 0.85, 1]
  };
  // Mix all of it for one value of dusk
  function moment(out, d) {
    let i = 0;
    while (i < 3 && d > AT[i + 1]) i++;
    const t = clamp((d - AT[i]) / (AT[i + 1] - AT[i]), 0, 1), A = DAYLIGHT[i].lut, B = DAYLIGHT[i + 1].lut, sky = out.sky || (out.sky = new Float32Array(A.length));
    for (let k = 0; k < A.length; k++) sky[k] = A[k] + (B[k] - A[k]) * t;
    for (const name in MOMENTS) {
      const a = MOMENTS[name][i], b = MOMENTS[name][i + 1];
      if (typeof a === 'number') { out[name] = a + (b - a) * t; continue; }
      const o = out[name] || (out[name] = [0, 0, 0]);
      for (let k = 0; k < 3; k++) o[k] = a[k] + (b[k] - a[k]) * t;
    }
    out.dusk = d;
    return out;
  }
  const GOLD = moment({}, 0);          // the light everything is painted in
  // Gold for over a minute, down in two and a half, about a minute of night, and home again
  const evening = p => smooth(0.1, 0.53, p) * (1 - smooth(0.67, 0.985, p));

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
    const { lut } = o.ramp, warm = 1 + (o.light || 0) * 0.25, { key, through: glowing, edge: E, lip: N, flesh: F } = o.now || GOLD, lamp = o.lamp;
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
          let l = 0.07 + f.tone + f.vein[e] * y + (0.14 + 0.66 * dif * dif) * (0.22 + 0.78 * free) * key + glowing * through * free + lip * (0.1 + 0.16 * dif * key);
          if (!inside) l *= 0.82;
          l *= warm;
          const q = o.ramp.index(l), w = v[i], g = edge * (0.3 + 0.7 * free);
          w[3] = lut[q] * F[0] + g * E[0]; w[4] = lut[q + 1] * F[1] + g * E[1]; w[5] = lut[q + 2] * F[2] + g * E[2];
          if (lamp) {                        // the balloon has lit its burner nearby
            const m = lamp[3] * Math.max(0, nx * lamp[0] + ny * lamp[1] + nz * lamp[2]) * (0.25 + 0.75 * free);
            w[3] += m; w[4] += m * 0.36; w[5] += m * 0.2;
          }
        }
      }
      S.fill(sub, o.glow || 0, f.q < 0.75 && o.bloom > 0.7 ? 2 : 0);
      // A fine bright line along the lip keeps each petal separate, even when tiny
      const m = nu + 1, z = 0.012 * o.s, from = Math.round(nv * 0.6);
      for (let e = 0; e < nu; e++) lipLine(sub, v[nv * m + e], v[nv * m + e + 1], z, o.line, N);
      for (let j = from; j < nv; j++) { lipLine(sub, v[j * m], v[j * m + m], z, o.line * (j - from + 1) / (nv - from), N); lipLine(sub, v[j * m + nu], v[j * m + m + nu], z, o.line * (j - from + 1) / (nv - from), N); }
    }
  }
  function lipLine(sub, a, b, z, k, N) {
    if (!(k > 0)) return;
    const r = (a[3] + b[3]) * 0.5, g = (a[4] + b[4]) * 0.5, l = (a[5] + b[5]) * 0.5;
    sub.line(a[0], a[1], a[2] + z, b[0], b[1], b[2] + z, r + (N[0] - r) * k, g + (N[1] - g) * k, l + (N[2] - l) * k, 1);
  }

  /* ---------- Leaves and stem ---------- */

  // A leaflet: folded along the midrib, toothed edge, drooping tip
  const leafSheet = () => new Sheet(4, 8).build((u, v) => {
    const w = 0.36 * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8)), 0.8) * (Math.abs(u) > 0.9 ? 0.9 + 0.2 * ((v * 8 | 0) % 2) : 1);
    return [u * w, v, 0.16 * Math.abs(u) * w * 2 - 0.3 * v * v];
  });
  function drawLeaf(sub, sheet, M, x, y, z, s, dark, now) {
    sheet.project(M, x, y, z, s);
    const { nor, v, nu, nv } = sheet, { leaf: T, edge: E } = now, back = now.dusk * 0.5;
    for (let j = 0, i = 0; j <= nv; j++) for (let e = 0; e <= nu; e++, i++) {
      let nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const dif = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]);
      const vein = e === nu / 2 ? 0.14 : 0, through = Math.max(0, -(nx * SUN[0] + ny * SUN[1] + nz * SUN[2])), rim = Math.pow(1 - nz, 2) * Math.max(0, 0.4 - nx);
      const q = LEAF.index((0.24 + 0.5 * dif + 0.2 * through + vein + rim * 0.6) * dark), w = v[i], g = rim * back;
      w[3] = LEAF.lut[q] * T[0] + E[0] * g; w[4] = LEAF.lut[q + 1] * T[1] + E[1] * g; w[5] = LEAF.lut[q + 2] * T[2] + E[2] * g;
    }
    sheet.fill(sub, 0);
  }

  // Round stem, light from the left. pts: flat list x,y,z; w: half width
  function drawStem(sub, path, w0, w1, n, T) {
    let a = path(0);
    for (let i = 1; i <= n; i++) {
      const b = path(i / n), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const steps = Math.ceil(l * 2);
      for (let s = 0; s < steps; s++) {
        const t = s / steps, w = lerp(w0, w1, (i - 1 + t) / n), x = a[0] + dx * t, y = a[1] + dy * t, z = a[2] + (b[2] - a[2]) * t;
        for (let c = -w; c <= w; c += 0.45) {
          const k = c / w, q = LEAF.index(0.3 + 0.42 * Math.max(0, -k * 0.8 + 0.25) + (k < -0.6 ? 0.2 : 0));
          sub.plot(x + c * -dy / l * -1, y + c * dx / l * -1, z + (1 - k * k) * w, LEAF.lut[q] * T[0], LEAF.lut[q + 1] * T[1], LEAF.lut[q + 2] * T[2], 1);
        }
      }
      a = b;
    }
  }

  /* ---------- Composition ---------- */

  // Where things go. Everything is relative to the open side of the screen.
  function stage(S) {
    if (S.pov) return S.pov;                            // the workshop under the arch (js/game/barro/workshop.js) looks at it from elsewhere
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
    const G = S.G, u = G.u, P = S.painter(S.cols, S.rows), R = Noise.rng(5), W = S.W, H = G.floor || S.H, w = (G.x1 - G.x0) / 2;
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

  /* Lay a painted buffer (or the cells c0..c1, r0..r1 of it) over the frame, its
     corner at cell x, y. The same as fb.blit, but most cells here are solid
     paint, and those are simply copied. spans: only these columns of each row. */
  function lay(fb, src, x, y, c0, c1, r0, r1, alpha, spans) {
    x = Math.round(x); y = Math.round(y);
    c0 = Math.max(c0, -x); c1 = Math.min(c1, fb.cols - x); r0 = Math.max(r0, -y); r1 = Math.min(r1, fb.rows - y);
    const { cov, lov, gl, ia, br, bg, bb, lr, lg, lb, ir, ig, ib, glow, flags } = src, solid = alpha >= 0.996 ? 0.996 : 2;
    for (let r = r0; r < r1; r++) {
      const list = spans && spans[r], n = list ? list.length : 2;
      for (let k = 0; k < n; k += 2) {
        const a0 = list ? Math.max(c0, list[k]) : c0, a1 = list ? Math.min(c1, list[k + 1]) : c1;
        for (let c = a0, s = r * src.cols + a0, d = (r + y) * fb.cols + x + a0; c < a1; c++, s++, d++) {
          const u = cov[s], l = lov[s], g = gl[s];
          if (u < 0.004 && l < 0.004 && !g) continue;
          if (u >= solid && l >= solid) {
            fb.br[d] = br[s]; fb.bg[d] = bg[s]; fb.bb[d] = bb[s]; fb.lr[d] = lr[s]; fb.lg[d] = lg[s]; fb.lb[d] = lb[s];
            fb.gl[d] = g; fb.ir[d] = ir[s]; fb.ig[d] = ig[s]; fb.ib[d] = ib[s]; fb.ia[d] = g ? ia[s] : 0; fb.glow[d] = g ? glow[s] : 0; fb.flags[d] = flags[s];
            continue;
          }
          fb.halves(d, br[s], bg[s], bb[s], u * alpha, lr[s], lg[s], lb[s], l * alpha);
          if (g && ia[s] * alpha > 0.02) fb.ink(d, g, ir[s], ig[s], ib[s], ia[s] * alpha, glow[s] / Math.max(0.05, ia[s]), flags[s]);
        }
      }
    }
  }
  // Columns of each row of cells that any of these painted layers can reach
  function columnsOf(layers, cols, rows) {
    return Array.from({ length: rows }, (_, r) => {
      const on = new Uint8Array(cols + 1), list = [];
      for (const l of layers) for (let y = r * 3; y < r * 3 + 3; y++) for (let n = 0; n < l.spans[y].length; n += 2) on.fill(1, l.spans[y][n] >> 1, Math.min(cols, (l.spans[y][n + 1] >> 1) + 1));
      for (let c = 0; c <= cols; c++) if (on[c] !== (c ? on[c - 1] : 0)) list.push(c);
      return list;
    });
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
     amount(x, y) is looked up every 8 units and interpolated. T tints the
     paint for the time of day. */
  const shift = new Float32Array(1024);
  function bend(dst, src, r0, r1, T, amount) {
    const w = src.w, last = Math.ceil(w / 16) + 1, tr = T[0], tg = T[1], tb = T[2];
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
        const r = (src.r[j] * p + src.r[j + 1] * q) * k * tr, g = (src.g[j] * p + src.g[j + 1] * q) * k * tg, b = (src.b[j] * p + src.b[j + 1] * q) * k * tb;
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
    p.shown = 0; p.vx = 0; p.vy = 4 * p.k; p.rest = 0; p.fade = 1; p.spin = 0;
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
    if (s && s.kept) { p.rest = 0; p.vy = 1; return; }               // the card it lay on has gone: it falls on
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

  /* A petal is turned and lit in every second frame, one that lies still ever
     more rarely. In between its last picture moves along. */
  function drawPetal(fb, p, S) {
    const sub = S.mini, a = S.aspect, size = [2.9, 5.6, 9.4][p.depth] * p.size * S.pu;
    const ox = Math.floor(p.x) - (sub.cols >> 1), oy = Math.floor(p.y) - (sub.rows >> 1);
    if (ox > fb.cols || oy > fb.rows || ox + sub.cols < 0 || oy + sub.rows < 0) { p.shown = 0; return; }
    const alpha = p.alpha * p.fade * Math.min(1, p.age * 3), old = p.img;
    if (old && p.shown > 0 && p.age > 0.05) {
      p.shown--;
      lay(fb, old, p.ox + Math.round(p.x - p.px), p.oy + Math.round(p.y - p.py), p.c0, p.c1, p.r0, p.r1, alpha);
      return;
    }
    const img = old || (p.img = new FrameBuffer(sub.cols, sub.rows, S.atlas));
    const sheet = (p.depth ? S.shapes : S.farShapes)[p.shape];
    sub.clear();
    sheet.project(plate(p.th, p.az, p.roll, VIEW), p.x - ox, (p.y - oy) * a, 0, size);
    paintPetal(sheet, ROSE[p.kind], 0, S.now.petal);
    sheet.fill(sub, 0);
    sub.resolve(img.clear(), 0, 0, p.depth ? NEAR : AWAY);
    p.shown = p.rest && Math.abs(Math.round(p.th / Math.PI) * Math.PI + p.flat - p.th) < 0.05 ? 7 : 1; p.px = p.x; p.py = p.y; p.ox = ox; p.oy = oy;
    p.c0 = sub.x0 >> 1; p.c1 = (sub.x1 >> 1) + 1; p.r0 = sub.y0 / 3 | 0; p.r1 = (sub.y1 / 3 | 0) + 1;
    lay(fb, img, ox, oy, p.c0, p.c1, p.r0, p.r1, alpha);
  }
  // Colour a petal by the light on the face we see. The outside is duller.
  function paintPetal(sheet, ramp, lift, T) {
    const { nor, v, nu, nv } = sheet, lut = ramp.lut;
    for (let j = 0, i = 0; j <= nv; j++) for (let e = 0; e <= nu; e++, i++) {
      let nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
      const inside = nz > 0;
      if (!inside) { nx = -nx; ny = -ny; nz = -nz; }
      const dif = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]);
      const through = Math.max(0, -(nx * SUN[0] + ny * SUN[1] + nz * SUN[2]));
      const l = lift + (inside ? 0.12 : 0.05) + 0.24 * j / nv + (inside ? 0.52 : 0.42) * dif * dif + through * 0.16 + (j === nv ? 0.1 : 0);
      const q = ramp.index(l), w = v[i];
      w[3] = lut[q] * T[0]; w[4] = lut[q + 1] * T[1]; w[5] = lut[q + 2] * T[2];
    }
  }
  const VIEW = rotX(0.5);           // we look slightly down on the falling petals
  const NEAR = { ramp: 'petal', fill: 0.98, ink: 1.1, grain: 0, alpha: 1, glow: 0.06 };
  const AWAY = { ramp: 'petal', fill: 0.98, ink: 1.1, grain: 0, alpha: 1, fog: null, fogAmount: 0.28 };

  /* ---------- Layers ---------- */

  function setup(S) {
    const G = S.G = stage(S), a = S.aspect;
    S.dusk = 0; S.now = {}; clock(S);
    S.rose = makeRose(23, 7, 8, 11);
    S.miniRose = makeRose(11, 4, 5, 23);
    S.leaf = leafSheet();
    S.sepal = new Sheet(2, 5);
    S.bloom = 0; S.lean = { a: 0, v: 0 }; S.look = 0; S.heroNext = 0;
    S.heroW = Math.min(S.cols, Math.ceil(G.R * 3.9)); S.heroX = clamp(Math.round(G.cx - S.heroW / 2), 0, S.cols - S.heroW);
    S.heroFb = new FrameBuffer(S.heroW, S.rows, S.atlas);
    S.heroSub = new SubBuffer(S.heroW, S.rows, S.atlas);

    S.land = bakeLand(S);
    S.landNow = new FrameBuffer(S.cols, S.rows, S.atlas).copyFrom(S.land); S.landDusk = 0; S.recolour = false;
    const arch = bakeArch(S);
    S.wood = arch.wood; S.vines = arch.leaves; S.bushes = bakeBushes(S); S.archSpans = columnsOf([S.wood, S.vines], S.cols, S.rows);
    S.skyLayer = new Sliced(S, 0, S.rows, 6); S.archLayer = new Sliced(S, 0, S.rows, 6); S.bushLayer = new Sliced(S, ((G.floor || S.H) - 40 * G.u) / a, S.rows, 4);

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
      const R = S.rand, M = plate((R() - 0.5) * 1.1 + (i % 4 === 0 ? Math.PI : 0), R() * TAU, R() * TAU, rotX(0.72)).slice();
      return { fb: new FrameBuffer(12, 6, S.atlas), M, s: (5.6 + R() * 2.4) * S.pu, dusk: -1 };
    });
    S.heap = new SubBuffer(12, 6, S.atlas); S.heapFb = new FrameBuffer(S.cols, S.rows, S.atlas); S.heapNext = 0; S.turnOf = 0;
    for (let i = 0; i < 30; i++) paintLying(S, i);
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

    S.stars = sowStars(S); S.flies = sowFlies(S); buildBalloon(S); S.pets = WOL.cameos(S, pets);
    // Gold dust in the light
    S.dust = Array.from({ length: Math.round(46 * Math.max(0.4, area)) }, () => ({ x: S.rand() * S.W, y: S.rand() * S.H, s: S.rand(), p: S.rand() * TAU }));
  }

  /* First stars. Each has its own hour to appear: high and bright ones first,
     those in the glow of the horizon last. They are painted with the sky. */
  function sowStars(S) {
    const { G, cols } = S, R = Noise.rng(91), low = G.hy / S.aspect, n = Math.round(cols * low / 78), list = [];
    for (let k = 0; k < n; k++) {
      const v = Math.pow(R(), 1.25) * 0.9, c = R() * cols | 0, big = R(), hue = R();
      list.push({ c, r: v * low | 0, from: 0.12 + 0.62 * v + 0.3 * (1 - big) * R(), a: 0.4 + 0.6 * big * big, p: R() * 60, k: 0.5 + R() * 1.2,
        g: big > 0.95 ? STAR[3] : big > 0.88 ? STAR[2] : big > 0.45 ? STAR[1] : STAR[0], glow: big > 0.8 ? 0.8 : 0.25, col: hue < 0.3 ? [1, 0.86, 0.8] : hue < 0.65 ? [0.82, 0.86, 1] : [1, 0.97, 0.94] });
    }
    // The evening star, alone for a while above the place where the sun went down
    list.push({ c: Math.round(G.sx - 6 * G.u), r: Math.round((G.hy - 47 * G.u) / S.aspect), from: 0.02, a: 1, p: 3, k: 0.7, g: STAR[3], glow: 1.5, col: [1, 0.96, 0.86] });
    return list.sort((a, b) => a.r - b.r);
  }
  const STAR = Array.from('·•+✦').map(glyph);

  /* Fireflies. One wanders in slow loops and stays dark for most of the time.
     When it feels like it, it glows once or twice while it swoops upwards, and
     the light dies away slower than it came. z: 0 far out in the rows, 1 near. */
  function sowFlies(S) {
    const n = Math.round(34 * clamp(S.cols * S.rows / 23000, 0.45, 1.2)), R = S.rand;
    return Array.from({ length: n }, (_, i) => {
      const guest = i < 5, f = { z: guest ? 0.75 : i % 3 ? R() : R() * 0.35, guest, x: 0, y: 0, dir: R() * TAU, seed: R() * 90, wait: R() * 5, lit: 0, up: 0, more: 0, on: 0, long: 1, power: 1 };
      home(S, f); f.x = R() * S.W; f.y = f.hy;
      return f;
    });
  }
  // Somewhere new to go
  function home(S, f) {
    const G = S.G, R = S.rand, floor = G.hy + (4 + 0.62 * f.z * f.z * (S.H - G.hy) / G.u) * G.u;
    f.hx = f.guest ? lerp(G.x0 + 8 * G.u, G.x1 - 20 * G.u, R()) : R() * S.W;
    f.hy = f.guest ? G.hy - (6 + 34 * R()) * G.u : floor - R() * (6 + 16 * f.z) * G.u;
  }
  function flyAbout(S, dt) {
    if (S.now.flies < 0.02) return;
    const R = S.rand, u = S.G.u;
    for (const f of S.flies) {
      const q = 0.35 + 0.65 * f.z, dx = f.hx - f.x, dy = f.hy - f.y;
      if (dx * dx + dy * dy < 60 * u * u || R() < dt * 0.05) home(S, f);
      let turn = Math.atan2(dy, dx) - f.dir; turn -= Math.round(turn / TAU) * TAU;
      f.dir += (clamp(turn, -1, 1) * 0.7 + Noise.noise2(S.t * 0.7, f.seed) * 2.6) * dt;
      f.x += (Math.cos(f.dir) * 5.5 * q + S.wind.x * 4 * q) * u * dt; f.y += (Math.sin(f.dir) * 3.2 * q - f.up * 7 * q) * u * dt;
      f.x = clamp(f.x, -6, S.W + 6);
      if (f.on > 0) {
        f.on -= dt;
        const k = 1 - f.on / f.long;
        f.lit = smooth(0, 0.22, k) * Math.pow(1 - smooth(0.25, 1, k), 1.4) * f.power; f.up += ((k < 0.6 ? 1 : 0) - f.up) * damp(5, dt);
        if (f.on <= 0) { f.lit = 0; f.wait = f.more-- > 0 ? 0.12 + R() * 0.3 : 0.9 + R() * R() * 7; }
      } else {
        f.up += -f.up * damp(3, dt); f.wait -= dt;
        if (f.wait <= 0) { if (f.more < 0) f.more = R() < 0.35 ? 1 : 0; f.long = 0.7 + R() * 1.1; f.on = f.long; f.power = 0.6 + R() * 0.4; }
      }
    }
  }
  // near: those before the great rose, otherwise the ones behind it
  function drawFlies(fb, S, near) {
    const night = S.now.flies;
    if (night < 0.02) return;
    const a = S.aspect, u = S.G.u;
    for (const f of S.flies) {
      const k = f.lit * night;
      if (k < 0.04 || f.z > 0.5 !== near) continue;
      const c = Math.floor(f.x), r = Math.floor(f.y / a), reach = (2.2 + 4.6 * f.z) * u, w = Math.ceil(reach), h = Math.ceil(reach / a);
      for (let y = r - h; y <= r + h; y++) for (let x = c - w; x <= c + w; x++) {
        if (!fb.inside(x, y)) continue;
        const ex = x + 0.5 - f.x, ey = (y + 0.5) * a - f.y, d = (ex * ex + ey * ey) / (reach * reach);
        if (d < 1) fb.light(y * fb.cols + x, 0.95, 0.72, 0.2, (1 - d) * (1 - d) * k * 0.42);
      }
      if (fb.inside(c, r)) fb.ink(r * fb.cols + c, f.z > 0.62 ? FLY[2] : f.z > 0.3 ? FLY[1] : FLY[0], 1, 0.95, 0.56, Math.min(1, k * 1.5), k * 1.6);
    }
  }
  const FLY = Array.from('•∙●').map(glyph);

  /* ---------- The balloon ----------
     A heart of silk with two people under it. It crosses the sky behind
     the great rose (before the arch, or the vines would cut the heart to bits), races past where nobody can see it, and takes its
     time in the open sky over the sun.
     The heart is a real volume, (x2 + 9/4 y2 + z2 - 1)3 = x2 z3 + 9/80 y2 z3
     with rounder lobes and a deeper cleft, cut into ten gores that bulge between their seams. It is painted once, as
     normals and dyes; light is laid on it when the light changes, and a turned
     copy goes to the screen twenty times a second.
     Measures are for a balloon 88 units tall, F.b scales them. y is counted
     from the middle of the heart, for the basket from its rim. */
  const SILK = Color.ramp([[0, '#a51444'], [0.22, '#dc3866'], [0.5, '#fb6e92'], [0.78, '#ffa2b5'], [1, '#ffd2d4']]);
  const PLUMP = 1.25, WIDE = 22, LOWER = 1.24, CUT = -0.82, MOUTH = 23.2, SKIRT = 27.6, FRAME = 8.4, RIM = 23, DEEP = 11.4, TALL = 23.4;   // FRAME, RIM: below the mouth

  function bakeSilk(b) {
    const w = Math.ceil(54 * b) * 2 + 2, h = Math.ceil(59 * b) * 2, n = w * h, arr = () => new Float32Array(n);
    const E = { w, h, mx: w / 2, my: 30 * b * 2, nx: arr(), ny: arr(), nz: arr(), ar: arr(), ag: arr(), ab: arr(), a: arr(), heat: arr(), lr: arr(), lg: arr(), lb: arr(), r: arr(), g: arr(), b: arr(), litAt: null };
    const inside = (x, z) => { const q = x * x + z * z - 1; return z > CUT && q * q * q <= PLUMP * x * x * z * z * z; }, cleft = (x, z) => z + 0.2 * Math.exp(-x * x / 0.05) * smooth(0.25, 1, z);
    for (let py = 0, i = 0; py < h; py++) for (let px = 0; px < w; px++, i++) {
      const X = (px + 0.5 - E.mx) / 2 / b, Y = (py + 0.5 - E.my) / 2 / b;      // measures, y down
      const x = X / WIDE, z0 = Y < 0 ? -Y / WIDE : -Y / WIDE / LOWER, z = cleft(x, z0), step = 0.165 / b / WIDE;
      let cover = 0, nx, ny, nz, v, f, dark = 1;
      for (let k = 0; k < 9; k++) { const e = x + (k % 3 - 1) * step; cover += inside(e, cleft(e, z0 + ((k / 3 | 0) - 1) * step)) ? 1 / 9 : 0; }
      if (cover > 0) {
        // How far the silk stands out towards us here
        let lo = 0, hi = 1;
        for (let k = 0; k < 18; k++) { const q = (lo + hi) / 2, A = x * x + 2.25 * q + z * z - 1; if (A * A * A - PLUMP * x * x * z * z * z - 0.1125 * q * z * z * z > 0) hi = q; else lo = q; }
        const y = Math.sqrt(lo), A = x * x + 2.25 * lo + z * z - 1, z3 = z * z * z;
        nx = 6 * x * A * A - 2 * PLUMP * x * z3 + smooth(0.55, 1.05, z) * Math.exp(-x * x / 0.05) * -x * 9 * Math.abs(A * A); ny = -(6 * z * A * A - 3 * PLUMP * x * x * z * z - 0.3375 * lo * z * z) / (z < 0 ? LOWER : 1); nz = 13.5 * y * A * A - 0.225 * y * z3;
        f = Math.atan2(x, y * 1.75 + 1e-4) / Math.PI * 5 + 0.5; v = (z0 + 0.82) / 2.05;
      } else if (Y > MOUTH - 1 && Y < SKIRT) {
        // The skirt, its hem cut in scallops
        const k = (Y - MOUTH) / (SKIRT - MOUTH), half = 4.7 + 1.1 * smooth(0, 1, k), u = X / half;
        if (Math.abs(u) > 1.05) continue;
        const a = Math.asin(clamp(u, -1, 1)); f = a / Math.PI * 7 + 0.5;
        const hem = SKIRT - 1.7 + 1.7 * Math.sqrt(Math.max(0, 1 - Math.pow((f - Math.floor(f) - 0.5) * 2, 2)));
        cover = clamp((half - Math.abs(X)) * 2 * b + 0.5, 0, 1) * clamp((hem - Y) * 2 * b + 0.5, 0, 1);
        if (cover <= 0) continue;
        nx = Math.sin(a); ny = 0.1; nz = Math.cos(a); v = 0.03 + 0.1 * (1 - k); dark = Y < MOUTH + 0.8 ? 0.6 : 0.95;
      } else continue;
      const gore = Math.floor(f), at = f - gore;
      let l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      // Between two seams the silk swells
      const tl = Math.hypot(nx, nz) || 1, swell = (at - 0.5) * 1.05;
      nx += nz / tl * swell; nz = Math.max(0.02, nz - nx / tl * swell * 0.6);
      l = Math.hypot(nx, ny, nz); E.nx[i] = nx / l; E.ny[i] = ny / l; E.nz[i] = nz / l;
      const seam = 1 - 0.42 * smooth(0.075, 0.02, Math.min(at, 1 - at)), q = SILK.index(v + (gore & 1 ? 0.2 : -0.04));
      E.ar[i] = SILK.lut[q] * seam * dark; E.ag[i] = SILK.lut[q + 1] * seam * dark; E.ab[i] = SILK.lut[q + 2] * seam * dark; E.a[i] = cover;
      const d = Math.hypot(X / 24, (Y - 10) / 26);
      E.heat[i] = (0.16 + 1.0 / (1 + 2.9 * d * d)) * seam * (0.8 + 0.2 * E.nz[i]);                     // how much of the flame's light arrives here
    }
    return E;
  }
  // Light from the evening. sx, sy: where the sun is, seen from the balloon
  function lightSilk(E, now, sx, sy) {
    const s = norm([sx, sy, 34]), { silkSun: A, silkTop: B, silkLow: C, rim: D } = now, side = clamp(sx / 14, -1, 1);
    for (let i = 0; i < E.a.length; i++) {
      if (!E.a[i]) continue;
      const nx = E.nx[i], ny = E.ny[i], nz = E.nz[i], dif = Math.max(0, nx * s[0] + ny * s[1] + nz * s[2]), open = 0.42 + 0.58 * nz, up = (0.5 - 0.5 * ny) * open, low = (0.5 + 0.5 * ny) * open;
      const edge = Math.pow(1 - nz, 3) * Math.max(0, nx * side + ny * 0.5 + 0.1) * 0.55, sheen = Math.pow(Math.max(0, nz * 0.8 - ny * 0.45 + nx * side * 0.4), 16) * 0.2, k = dif * dif * 0.5 + dif * 0.6;
      E.lr[i] = E.ar[i] * (A[0] * k + B[0] * up + C[0] * low) + D[0] * edge + sheen * (A[0] * 0.5 + B[0]);
      E.lg[i] = E.ag[i] * (A[1] * k + B[1] * up + C[1] * low) + D[1] * edge + sheen * (A[1] * 0.5 + B[1]);
      E.lb[i] = E.ab[i] * (A[2] * k + B[2] * up + C[2] * low) + D[2] * edge + sheen * (A[2] * 0.5 + B[2]);
    }
    E.fire = -1;
  }
  // And from the flame inside
  function fireSilk(E, k) {
    for (let i = 0; i < E.a.length; i++) {
      if (!E.a[i]) continue;
      const q = k * E.heat[i], p = q * q * 0.16;
      E.r[i] = E.lr[i] + E.ar[i] * q * 1.05 + p; E.g[i] = E.lg[i] + (E.ag[i] * 0.75 + 0.1) * q + p * 0.55; E.b[i] = E.lb[i] + E.ab[i] * q * 0.42 + p * 0.1;
    }
    E.fire = k;
  }

  function buildBalloon(S) {
    const G = S.G, b = G.tall ? 0.43 * G.h / 88 : Math.min(0.545 * S.H, (G.cx - G.R - G.x0) * 1.7) / 88, a = S.aspect;
    const F = S.balloon = {
      b, silk: bakeSilk(b), x: 0, y: 0, v: 3, vx: 0, heat: 0.4, up: 0, burn: 0, on: 0, next: 2, power: 1, paint: 0, trip: 0,
      top: { a: 0, v: 0 }, low: { a: 0, v: 0 }, ox: 0, oy: 0, mood: 5, back: 0,
      open: (G.x0 + G.cx - G.R) / 2                               // the middle of the open sky
    };
    const cols = Math.ceil(66 * b) + 6, rows = Math.ceil(100 * b / a) + 4;
    F.sub = new SubBuffer(cols, rows, S.atlas); F.fb = new FrameBuffer(cols, rows, S.atlas);
    F.sub2 = new SubBuffer(Math.ceil(32 * b) + 4, Math.ceil(20 * b / a) + 4, S.atlas); F.fb2 = new FrameBuffer(F.sub2.cols, F.sub2.rows, S.atlas);
    const y = (G.tall ? G.hy + 7 * G.u - 57.6 * b : 38 * b) / S.H;
    F.way = new Crossing({ w: 62 * b, margin: 14, gap: [16, 36], first: [4, 9], speed: [3, 3.8], y: [y, y + (G.tall ? 0.01 : 0.035)], climb: G.tall ? 0.006 : 0.022, bob: 0.5 }, S);
    F.two = WOL.placeCouple(S, { x: -99, y: 0, scale: TALL * b, pose: 'arm-around', facing: 'front', outfit: 'summer', mirror: S.rand() < 0.5, lighting: { show: 0.2 } });
  }

  function flyBalloon(S, dt) {
    const F = S.balloon, way = F.way, G = S.G, R = S.rand, card = S.layout.card, L = S.layout;
    if (!way.on) {
      // It is always the same balloon: where it went out of sight, there it comes back
      if (way.wait - dt <= 0) way.start(way.trips ? -way.dir : R() < 0.5 ? 1 : -1); else way.update(dt);
      if (!way.on) return;
    }
    if (F.trip !== way.trips) {
      F.trip = way.trips; F.v = 7; F.vx = way.dir * F.v; F.top.a = F.top.v = F.low.a = F.low.v = 0; F.up = 0; F.heat = 0.5; F.burn = 0; F.on = 0; F.next = 1 + R() * 4; F.kissed = R() < 0.45;
    }
    // Quick behind the card and the rose, slow where it can be seen best
    const hid = way.x < -30 * F.b || way.x > S.cols + 30 * F.b || L.wide && card && way.x < card.x1 - 14 && way.x > card.x0 - 30, rose = Math.abs(way.x - G.cx - G.R * 0.15) < G.R * 0.62;
    const calm = G.tall ? 0 : Math.exp(-Math.pow((way.x - F.open) / (24 * F.b), 2)), want = hid ? 7.5 : lerp(rose ? 4.6 : way.speed, 1, calm);
    F.v += (want - F.v) * damp(0.75, dt);
    const vx = Math.max(0.6, F.v + S.wind.x * way.dir * 1.6) * way.dir, ax = (vx - F.vx) / Math.max(dt, 0.001);
    F.vx = vx;
    way.update(dt, vx - way.dir * way.speed);
    if (!way.on) return;

    // The heart leans with the wind; the basket hangs from it and always comes late
    const T = F.top, B = F.low, ta = (S.wind.at(way.x, way.y) * 0.085 + Noise.noise2(S.t * 0.17, 61) * 0.05 + ax * 0.012 - T.a) * 1.5 - T.v * 0.75;
    T.v += ta * dt; T.a += T.v * dt;
    B.v += ((ax * 0.022 - ta * 0.42 + Noise.noise2(S.t * 0.31, 83) * 0.03 - B.a) * 2.9 - B.v * 0.42) * dt; B.a = clamp(B.a + B.v * dt, -0.2, 0.2);

    // The burner: when it feels like it. Hot air lifts, and slowly cools
    if (F.on > 0) { F.on -= dt; if (F.on <= 0) F.next = R() < 0.25 ? 0.5 + R() : 5 + R() * 11; }
    else if ((F.next -= dt) <= 0) {
      F.on = 1 + R() * 2.1; F.power = 0.7 + R() * 0.3;
      if (way.x > -6 && way.x < S.cols + 6) S.sound('burner', { x: clamp(way.x / S.cols, 0, 1), power: F.power });
      if (R() < 0.4 && !F.two.busy) { F.two.look('up'); F.back = F.on + 0.8; }
    }
    F.burn += ((F.on > 0 ? F.power : 0) - F.burn) * damp(F.on > 0 ? 9 : 2.6, dt);
    F.heat += ((F.on > 0 ? 0.34 : 0) - F.heat * 0.055) * dt; F.up += ((F.heat - 0.5) * 7 * F.b - F.up) * damp(0.45, dt);
    F.x = way.x; F.y = way.y * S.aspect - clamp(F.up, -4 * F.b, 6 * F.b);

    crew(S, F, dt, calm);
  }
  // What the two of them do up there
  function crew(S, F, dt, calm) {
    const C = F.two, R = S.rand;
    if (F.back > 0 && (F.back -= dt) <= 0) C.look(R() < 0.5 ? 'down' : 'out');
    if ((F.mood -= dt) <= 0 && !C.busy) {
      F.mood = 6 + R() * 9;
      const k = R();
      if (!F.kissed && calm > 0.5 && k < 0.35) { F.kissed = true; C.pose('kiss', { then: [1.6 + R() * 1.4, ['arm-around', { look: 'out' }]] }); }
      else if (k < 0.4) C.pose('arm-around', { look: R() < 0.55 ? 'down' : 'out' });
      else if (k < 0.65) C.pose('leaning-together', { look: R() < 0.4 ? 'down' : 'out' });
      else if (k < 0.8) C.pose('holding-hands', { look: 'down' });
      else C.look(['down', 'each', 'out'][R() * 3 | 0]);
    }
    const [mx, my] = hang(F, 0, RIM + DEEP - 0.6);
    C.at.x = mx; C.at.y = my / S.aspect; C.tilt = F.low.a;
    C.update(dt);
    // They are painted together with the basket, so that nothing slides
    F.paint -= dt; F.fresh = F.paint <= 0;
    if (F.fresh) F.paint = 1 / 21;
    C.dirty = F.fresh || !C.ink;
  }
  // From the measures of the basket (y below the mouth) to the screen, in units
  function hang(F, x, y) {
    const b = F.b, s = Math.sin(F.top.a), c = Math.cos(F.top.a), u = Math.sin(F.low.a), v = Math.cos(F.low.a);
    SPOT[0] = F.x + (-MOUTH * s + x * v - y * u) * b; SPOT[1] = F.y + (MOUTH * c + x * u + y * v) * b;
    return SPOT;
  }
  const SPOT = [0, 0];

  function paintBalloon(S, F) {
    const { b, silk: E, sub, sub2 } = F, a = S.aspect, G = S.G, now = S.now, W = now.wicker, night = now.dusk;
    // New light only when there is something new about it
    const sx = G.sx - F.x, sy = G.sy + Math.min(12, now.sink) * G.u - F.y, L = E.litAt;
    if (!L || Math.abs(L[0] - sx) > 5 || Math.abs(L[1] - sy) > 8 || Math.abs(L[2] - night) > 0.012) { lightSilk(E, now, sx, sy); E.litAt = [sx, sy, night]; }
    const flick = 0.88 + 0.14 * Noise.noise2(S.t * 9, 5) + 0.08 * Noise.noise2(S.t * 21, 7), burn = F.burn * flick, fire = burn * lerp(0.34, 1.15, night) + 0.13 * night;
    if (Math.abs(fire - E.fire) > 0.025) fireSilk(E, fire);
    F.shine = fire;

    // The heart, turned: every sample is fetched from the painting
    const ox = F.ox = Math.floor(F.x) - (sub.cols >> 1), oy = F.oy = Math.floor((F.y - 33 * b) / a), c = Math.cos(F.top.a), s = Math.sin(F.top.a), w = E.w;
    sub.clear();
    const bot = Math.min(sub.h - 1, Math.ceil((F.y + 31 * b - oy * a) / a * 3));
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let y = 0, k = 0; y <= bot; y++) {
      const dy = (y + 0.5) / 3 * a + oy * a - F.y;
      k = y * sub.w;
      for (let x = 0; x < sub.w; x++, k++) {
        const dx = (x + 0.5) / 2 + ox - F.x, u = (dx * c + dy * s) * 2 + E.mx - 0.5, v = (dy * c - dx * s) * 2 + E.my - 0.5;
        if (u < 0 || v < 0 || u >= w - 1 || v >= E.h - 1) continue;
        const iu = u | 0, iv = v | 0, fu = u - iu, fv = v - iv, i = iv * w + iu;
        const p = E.a[i] * (1 - fu) * (1 - fv), q = E.a[i + 1] * fu * (1 - fv), m = E.a[i + w] * (1 - fu) * fv, n = E.a[i + w + 1] * fu * fv, sum = p + q + m + n;
        if (sum < 0.06) continue;
        const g = 1 / sum;
        sub.r[k] = (E.r[i] * p + E.r[i + 1] * q + E.r[i + w] * m + E.r[i + w + 1] * n) * g;
        sub.g[k] = (E.g[i] * p + E.g[i + 1] * q + E.g[i + w] * m + E.g[i + w + 1] * n) * g;
        sub.b[k] = (E.b[i] * p + E.b[i + 1] * q + E.b[i + w] * m + E.b[i + w + 1] * n) * g;
        sub.a[k] = sum; sub.z[k] = 0; sub.e[k] = fire * 0.3;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    if (x1 >= 0) { sub.touch(x0, y0); sub.touch(x1, y1); }

    // Ropes from the hem to the burner's frame, thin struts from there to the basket
    const line = (px, py, qx, qy, r, g, l) => { sub.line(px - ox, py - oy * a, 2, qx - ox, qy - oy * a, 2, r * W[0] + burn * 0.25, g * W[1] + burn * 0.12, l * W[2], 0.92); };
    const lamp = 1 + burn * 0.5;
    for (const [m, f, k] of ROPES) {
      const hx = m, hy = SKIRT - 1.5, px = F.x + (hx * c - hy * s) * b, py = F.y + (hx * s + hy * c) * b, q = hang(F, f, FRAME), qx = q[0], qy = q[1], r = hang(F, k, RIM);
      line(px, py, qx, qy, 0.42, 0.16, 0.22); line(qx, qy, r[0], r[1], 0.34 * lamp, 0.13, 0.20);
    }
    const p = hang(F, -5.8, FRAME), px = p[0], py = p[1], q = hang(F, 5.8, FRAME);
    line(px, py, q[0], q[1], 0.36, 0.15, 0.22);
    for (let y = -1; y <= 1.2; y += 0.3) for (let x = -1.7; x <= 1.7; x += 0.4) { const m = hang(F, x, FRAME + y), l = 0.75 - x * 0.16; sub.plot(m[0] - ox, m[1] - oy * a, 3, 0.52 * l * W[0] + burn * 0.4, 0.42 * l * W[1] + burn * 0.2, 0.46 * l * W[2], 1); }
    // The flame, and the small blue one that never goes out
    const len = 1 + burn * 8.4, fat = 0.45 + burn * 1.35;
    for (let k = 0; k <= 1; k += 0.05 / b) {
      const m = Math.sin(Math.PI * Math.pow(1 - k, 0.62)) * fat + 0.14, bow = Math.sin(k * 5 + S.t * 17) * 0.4 * k * burn;
      for (let x = -m; x <= m; x += 0.35 / b) {
        const o = hang(F, x + bow, FRAME - 1.2 - k * len), e = 1 - Math.abs(x) / m, core = e * (1 - k * 0.75);
        sub.plot(o[0] - ox, o[1] - oy * a, 4, burn < 0.08 ? 0.5 : 1, burn < 0.08 ? 0.62 : 0.55 + 0.45 * core, burn < 0.08 ? 1 : 0.14 + 0.72 * core * core, 1, 0.5 + burn * 0.9);
      }
    }
    F.fb.clear(); sub.resolve(F.fb, 0, 0, SILKY);

    // The basket: willow woven round, a padded rim, all of it turned with the swing
    const mid = hang(F, 0, RIM + DEEP / 2), bx = mid[0], by = mid[1], ox2 = F.ox2 = Math.floor(bx) - (sub2.cols >> 1), oy2 = F.oy2 = Math.floor(by / a) - (sub2.rows >> 1), lc = Math.cos(F.low.a), ls = Math.sin(F.low.a);
    const side = clamp(sx / 14, -1, 1), sun = now.silkSun, low = now.silkLow, top = now.silkTop;
    sub2.clear();
    for (let sy2 = 0; sy2 < sub2.h; sy2++) for (let sx2 = 0; sx2 < sub2.w; sx2++) {
      const dx = (sx2 + 0.5) / 2 + ox2 - bx, dy = (sy2 + 0.5) / 3 * a + oy2 * a - by, x = (dx * lc + dy * ls) / b, y = (dy * lc - dx * ls) / b + DEEP / 2;
      const pad = y < 1, half = pad ? 10.4 - 0.3 * y * y : lerp(9.9, 8.3, y / DEEP) - 1.6 * Math.pow(Math.max(0, (y - DEEP + 2) / 2), 2), u = x / half;
      const cover = clamp((half - Math.abs(x)) * 2 * b + 0.5, 0, 1) * clamp((Math.min(y + 0.9, DEEP - y)) * 1.6 * b + 0.5, 0, 1);
      if (cover < 0.06 || Math.abs(u) > 1.2) continue;
      const nx = clamp(u, -1, 1), nz = Math.sqrt(1 - nx * nx), l = 0.4 * nz + 0.85 * Math.max(0, nx * side * 0.9 + nz * 0.42), glow = burn * 0.5 * Math.max(0, 1 - y / 6);
      let r, g, d;
      if (pad) { const e = 1 - Math.abs(y - 0.05) * 0.45; r = 0.80 * e; g = 0.17 * e; d = 0.32 * e; }
      else {
        const row = Math.floor((y + 0.6 * nz) / 1.75), col = Math.floor(Math.asin(nx) * half / 2.1 + 40), e = ((row + col) & 1 ? 1.12 : 0.66) * (y < 2 ? 0.72 : 1);
        r = 0.86 * e; g = 0.53 * e; d = 0.30 * e;
      }
      const i = sy2 * sub2.w + sx2;
      sub2.r[i] = r * (sun[0] * l + low[0] * 0.36 + top[0] * 0.34 + glow); sub2.g[i] = g * (sun[1] * l + low[1] * 0.36 + top[1] * 0.34 + glow * 0.7); sub2.b[i] = d * (sun[2] * l + low[2] * 0.45 + top[2] * 0.4 + glow * 0.35);
      sub2.a[i] = cover; sub2.touch(sx2, sy2);
    }
    F.fb2.clear(); sub2.resolve(F.fb2, 0, 0, WOVEN);

    // Their light: the sun at the edges, the flame from above
    const lit = LIT; lit.body = now.body; lit.shade = now.shade; lit.rim = now.rim; lit.rimSide = sx < 0 ? -1 : 1; lit.rimPower = now.rimK * (0.6 + 0.4 * Math.min(1, Math.abs(sx) / 16)) * (1 - 0.55 * night);
    const h = hang(F, 0, FRAME - 3); lit.warm = burn * lerp(0.2, 0.42, night) + 0.06 * night; LAMP.x = h[0]; LAMP.y = h[1] / a;
    F.two.light(lit);
  }
  const ROPES = [[-5, -5.8, -9.4], [5, 5.8, 9.4], [-2.4, -3.6, -6.6], [2.4, 3.6, 6.6]], LAMP = { x: 0, y: 0 };
  const LIT = { warmAt: LAMP, warmReach: 1.35, warmColor: '#ffae5e' };
  const SILKY = { ramp: 'petal', fill: 0.9, ink: 1.16, grain: 0.06 }, WOVEN = { ramp: 'standard', fill: 0.9, ink: 1.2, grain: 0 };

  function drawBalloon(fb, t, S) {
    const F = S.balloon, a = S.aspect;
    if (F.fresh || F.seen !== F.trip) { paintBalloon(S, F); F.seen = F.trip; }
    // At dusk the lit silk throws light into the air around it
    const k = (F.shine - 0.13) * S.now.dusk * 0.2;
    if (k > 0.01) {
      const R = 50 * F.b, r0 = Math.max(0, Math.floor((F.y - R) / a)), r1 = Math.min(fb.rows - 1, Math.ceil((F.y + R) / a)), c0 = Math.max(0, Math.floor(F.x - R)), c1 = Math.min(fb.cols - 1, Math.ceil(F.x + R));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const dx = c + 0.5 - F.x, dy = (r + 0.5) * a - F.y, d = (dx * dx + dy * dy) / (R * R);
        if (d < 1) fb.light(r * fb.cols + c, 1, 0.42, 0.34, (1 - d) * (1 - d) * k);
      }
    }
    lay(fb, F.fb, F.ox, F.oy, F.sub.x0 >> 1, (F.sub.x1 >> 1) + 1, F.sub.y0 / 3 | 0, F.fb.rows, 1);
    F.two.draw(fb);
    lay(fb, F.fb2, F.ox2, F.oy2, 0, F.fb2.cols, 0, F.fb2.rows, 1);
  }

  // One petal of the heap, in the light of the moment
  function paintLying(S, i) {
    const q = S.lying[i], sheet = S.shapes[i % 3], sub = S.heap.clear();
    sheet.project(q.M, 6, 3 * S.aspect, 0, q.s);
    paintPetal(sheet, ROSE[KINDS[i % 6]], (i % 5) * 0.025 - 0.03, S.now.petal); sheet.fill(sub, 0);
    sub.resolve(q.fb.clear(), 0, 0, NEAR);
    q.dusk = S.dusk;
  }

  // Where the evening stands. ?phase= holds it: 0 golden, 1 deep night
  function clock(S) {
    const held = parseFloat(S.options.phase);
    const d = held >= 0 ? Math.min(1, held) : evening(S.t / LOOP % 1);
    if (S.now.sky && Math.abs(d - S.now.dusk) < 0.0008) return;
    S.dusk = d; moment(S.now, d);
    S.mood.night = smooth(0.35, 0.95, d);
    AWAY.fog = S.now.haze; FOLIAGE.fog = S.now.air; FOLIAGE.fogAmount = S.now.airK;
  }

  function update(S) {
    const { t, dt, G } = S, P = S.pointer;
    clock(S);
    // The heap takes the new light one petal at a time
    S.turnOf = (S.turnOf + 1) % 90;
    if (S.turnOf % 3 === 0 && Math.abs(S.lying[S.turnOf / 3].dusk - S.dusk) > 0.004) paintLying(S, S.turnOf / 3);
    // Nothing for a breath, then the flower opens
    S.bloom = smooth(0, 1, clamp((t - 0.6) / 10.5, 0, 1)) * 0.96 + 0.04;
    // The stem is a slow spring that the wind pushes
    const L = S.lean, w = S.wind.at(G.cx, G.cy / S.aspect);
    L.v += ((w * 0.3 + Noise.noise2(t * 0.23, 5) * 0.045 - L.a) * 5.5 - L.v * 1.9) * dt; L.a += L.v * dt;
    // The flower turns a little towards whoever is there
    const near = P.active ? clamp((P.x - G.cx) / (S.W * 0.5), -1, 1) * Math.exp(-P.idle * 0.25) : 0;
    S.look += (near * 0.3 - S.look) * damp(1.4, dt);
    if (!S.ledge && S.layout.card) S.ledge = S.acc.cardLedge({ max: 1.6 });

    flyAbout(S, dt); flyBalloon(S, dt); S.pets.update(dt);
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

  // Is this cell on the balloon, its basket or the two in it? Not where the rose hides it
  function onBalloon(S, x, y) {
    const F = S.balloon;
    if (!F.way.on || !S.G.tall && onRose(S, x, y)) return false;
    const dx = (x - F.x) / F.b, dy = (y * S.aspect - F.y) / F.b;
    return dx * dx / 600 + (dy + 3) * (dy + 3) / 780 < 1 || Math.abs(dx) < 10 && dy > 20 && dy < 60 || F.two.hit(x, y);
  }
  // Is this cell on the great rose?
  function onRose(S, x, y) {
    const G = S.G, k = lerp(0.42, 1, S.bloom), dx = x - G.cx - S.lean.a * G.R * 1.1, dy = y * S.aspect - G.cy;
    return dx * dx / (1.0 * k * k) + dy * dy / (0.92 * k * k) < G.R * G.R;
  }
  const hot = (S, x, y) => S.pets.hot(x, y) || onBalloon(S, x, y);

  /* Now and then: the cat comes out from behind the bushes (on a phone over the
     edge of the letter), or the dog trots up the rows of roses to the sun, sits
     down to look at it, and comes back. */
  function pets(S) {
    const G = S.G, a = S.aspect, u = G.u, c = S.layout.card, near = G.tall ? 26 : 46 * clamp(u, 0.7, 1.2), deep = (G.tall ? G.h : S.H) - G.hy, size = y => clamp(near * (y * a - G.hy) / deep, 5, near * 1.5);
    const light = () => { const d = S.dusk; return { body: Color.mix([0.52, 0.27, 0.3], [0.25, 0.17, 0.36], d), shade: Color.mix([0.27, 0.1, 0.17], [0.1, 0.06, 0.19], d), rim: Color.mix([1, 0.8, 0.52], [1, 0.52, 0.56], d), rimSide: S.pets.pet && S.pets.pet.at.x > G.sx ? -1 : 1, rimPower: 0.95, show: 0.5 - 0.12 * d }; };
    const far = G.hy + deep * (G.tall ? 0.6 : 0.44), line = y => G.sx - 1 * u - (y - G.hy) * (G.tall ? -0.25 : 0.24);
    return [
      G.tall ? c && { kind: 'cat', id: 'letter', layer: 'front', peek: 9, clip: () => (S.layout.card || c).y0, at: () => ({ x: S.cols * 0.76, y: c.y0 + 0.2, scale: 32 }), acts: ['sitting', 'sitting', 'standing'], faces: ['front', 'left', 'left'], stay: [30, 60], light: () => Object.assign(light(), { show: 0.86 }) }
        : { kind: 'cat', id: 'bushes', layer: 'front', beside: [-0.95], from: { x: G.x0 - 1, y: (S.H - 8 * u) / a }, at: () => ({ x: G.cx - G.R * 1.32, y: (S.H - 19 * u) / a, scale: near * 0.92 }), shade: 0.3, acts: ['sitting', 'sitting', 'grooming'], faces: ['front', 'right', 'left'], stay: [35, 70], light },
      { kind: 'dog', id: 'path', layer: 'path', beside: [0.95, -0.95], pup: { acts: ['sitting', 'sitting', 'playing', 'begging'] }, pair: 0.3, from: { x: line(S.H), y: G.tall ? c ? c.y1 : S.rows : 'below' }, at: () => ({ x: line(far), y: far / a }), size, gait: 'trotting', shade: 0.35, acts: ['sitting', 'sitting', 'lying', 'standing'], faces: ['away', 'away', 'right', 'front'], first: 'sitting', stay: [18, 40], light }
    ];
  }

  function click(S, x, y) {
    if (S.pets.click(x, y)) return;
    if (onBalloon(S, x, y)) {
      // They answer with the flame, and look down to whoever is there
      const F = S.balloon;
      S.note(x, y);
      if (F.on <= 0) F.next = 0;
      if (!F.two.busy) { F.two.look('down'); F.back = 3; F.mood = Math.max(F.mood, 4); }
      return;
    }
    release(S, 34, 58);
    S.wind.gust((x < S.G.cx ? 1 : -1) * 0.5, 1.4);
    S.lean.v += (x < S.G.cx ? 1 : -1) * 0.35;
  }

  function drawSky(fb, t, S) {
    const { cloud, rays } = S, u = S.G.u, a = S.aspect;
    fb.copyFrom(S.skyLayer.next((r0, r1) => {
      if (r0 === 0) {
        S.recolour = Math.abs(S.landDusk - S.dusk) > 0.003;
        if (S.recolour) S.landDusk = S.dusk;
        // New clouds and rays once per round
        cloud.update((c, r) => Noise.fbm3((c + 0.35 * r * a) * 0.0095 / u - t * 0.006, r * a * 0.04 / u, t * 0.018, 3));
        if (S.now.rayK > 0.01) for (let k = 0; k < 256; k++) {
          const x = Math.cos(k / 256 * TAU), y = Math.sin(k / 256 * TAU);
          rays[k] = smooth(-0.1, 0.95, 0.75 * Noise.noise3(x * 3.4, y * 3.4, t * 0.05) + 0.6 * Noise.noise3(x * 8, y * 8, t * 0.07));
        }
      }
      paintSky(S.skyLayer.fb, t, S, r0, r1);
    }));
  }

  function paintSky(fb, t, S, r0, r1) {
    const { G, cloud, sun, hash, rays, now } = S, a = S.aspect, ramp = fb.ramp('cloud'), dots = fb.ramp('soft'), cols = fb.cols;
    const { sky: A, halo: HL, haloK, disc: D1, discLow: D2, cloudLow: CL, cloudLit: CH, veil: V } = now, swell = S.music.level * 0.25;
    const hot = 0.85 + 0.05 * Math.sin(t * 0.7) + swell, card = S.layout.card, land = S.landNow;
    const R = 10.5 * G.u, cy = G.sy + now.sink * G.u, up = cy - R < G.hy + 2 * G.u;
    const end = Math.min(r1, Math.ceil((G.hy + 6 * G.u) / a) + 1), roof = cloud.h * cloud.sr - 3;
    for (let r = r0; r < end; r++) {
      const v1 = (r + 0.25) * a / G.hy, k1 = SKY.index(v1), k2 = SKY.index((r + 0.75) * a / G.hy);
      const pr = A[k1], pg = A[k1 + 1], pb = A[k1 + 2], qr = A[k2], qg = A[k2 + 1], qb = A[k2 + 2];
      const band = smooth(1.0, 0.82, v1) * smooth(-0.15, 0.15, v1), cr = Math.min(r, roof), below = Math.min(roof, r + 2), row = up && Math.abs((r + 0.5) * a - cy) < R + 2;
      for (let c = 0, i = r * cols; c < cols; c++, i++) {
        if (land.cov[i] > 0.99 && land.lov[i] > 0.99) continue;
        const g = (sun.halo[i] * hot * 0.75 + sun.wide[i]) * haloK, h = hash[i], n = cloud.at(c, cr);
        const x1 = pr + (HL[0] - pr) * g, y1 = pg + (HL[1] - pg) * g * 0.9, z1 = pb + (HL[2] - pb) * g * 0.8;
        fb.halves(i, x1, y1, z1, 1, qr + (HL[0] - qr) * g, qg + (HL[1] - qg) * g * 0.9, qb + (HL[2] - qb) * g * 0.8, 1);
        // The sky itself is made of faint characters
        const q = dots[(((0.16 + 0.42 * v1 + 0.2 * n) * (0.8 + 0.4 * h) * 63) | 0) * 4 + ((h * 4) | 0)];
        if (q) fb.ink(i, q, x1 * 1.2 + 0.05, y1 * 1.2 + 0.04, z1 * 1.2 + 0.05, 0.62, 0);
        // Thin clouds, lit from below by the sun
        if (n > -0.02 && band > 0) {
          const m = cloud.at(c, cr + 0.5), e1 = smooth(0.06, 0.5, n) * band, e2 = smooth(0.06, 0.5, m) * band;
          if (e1 + e2 > 0.03) {
            const under = clamp(0.4 + (m - cloud.at(c, below)) * 3.4, 0, 1), warm = clamp(sun.warm[i] + v1 * 0.4, 0, 1);
            const l = 0.3 + 0.8 * under * (0.35 + 0.65 * warm) + 0.14 * warm, cov = (e1 + e2) * 0.5;
            const R1 = lerp(CL[0], CH[0], warm) * l, G1 = lerp(CL[1], CH[1], warm * (0.35 + 0.65 * under)) * l, B1 = lerp(CL[2], CH[2], warm) * l;
            fb.halves(i, R1, G1, B1, e1 * 0.85, R1, G1, B1, e2 * 0.85);
            fb.ink(i, ramp[((clamp(cov * (0.45 + 0.5 * h) + under * 0.12, 0, 1) * 63) | 0) * 4 + ((h * 4) | 0)], R1 * 1.22 + 0.03, G1 * 1.2 + 0.02, B1 * 1.2 + 0.03, 0.2 + 0.6 * cov, under * warm * cov * 0.2);
          }
        }
        if (row && Math.abs(c + 0.5 - G.sx) < R + 1) {     // the sun: a soft-edged disc
          const dx = c + 0.5 - G.sx, p = smooth(R + 0.7, R - 0.7, Math.hypot(dx, (r + 0.25) * a - cy)), s = smooth(R + 0.7, R - 0.7, Math.hypot(dx, (r + 0.75) * a - cy));
          if (p + s > 0.02) {
            fb.halves(i, D1[0], D1[1], D1[2], p, D2[0], D2[1], D2[2], s);
            fb.ink(i, RAY[(h * 3) | 0], 1, D1[1] + 0.03, D1[2] + 0.1, (p + s) * 0.35, 0.55 + swell);
          }
        }
      }
    }
    if (now.stars > 0.02) for (const q of S.stars) {
      if (q.r < r0 || q.r >= end) continue;
      const i = q.r * cols + q.c, cover = smooth(-0.02, 0.4, cloud.at(q.c, Math.min(q.r, roof)));
      const k = smooth(q.from, q.from + 0.16, now.stars) * q.a * (0.72 + 0.5 * Noise.noise2(t * q.k, q.p)) * (1 - 0.85 * cover);
      if (k > 0.05 && land.cov[i] < 0.05) fb.ink(i, q.g, q.col[0], q.col[1], q.col[2], Math.max(0.42, k), q.glow * k);
    }
    // The land, then rays over sky and land alike
    if (S.recolour) recolour(land, S.land, r0 * cols, r1 * cols, now.land);
    const rayK = now.rayK * hot, Y = now.ray;
    for (let r = r0; r < r1; r++) for (let c = 0, i = r * cols; c < cols; c++, i++) {
      if (land.cov[i] > 0.99 && land.lov[i] > 0.99) fb.copyCell(i, land, i);
      else if (land.cov[i] > 0 || land.lov[i] > 0) {
        fb.halves(i, land.br[i], land.bg[i], land.bb[i], land.cov[i], land.lr[i], land.lg[i], land.lb[i], land.lov[i]);
        fb.ink(i, land.gl[i], land.ir[i], land.ig[i], land.ib[i], land.ia[i], 0);
      }
      // Quieter behind the card, so its text stays easy to read
      if (card && c >= card.x0 && c < card.x1 && r >= card.y0 && r < card.y1) fb.back(i, V[0], V[1], V[2], 0.26 * WOL.letter());
      if (rayK < 0.01) continue;
      const fall = sun.fall[i], base = sun.core[i];
      if (fall + base < 0.01) continue;
      const k = sun.turn[i], j = k | 0, f = k - j, l = ((rays[j] * (1 - f) + rays[(j + 1) & 255] * f) * fall + base) * rayK;
      if (l > 0.008) fb.light(i, Y[0], Y[1], Y[2], l);
    }
  }
  // The painted land under another light
  function recolour(dst, src, i0, i1, T) {
    const tr = T[0], tg = T[1], tb = T[2];
    for (let i = i0; i < i1; i++) {
      if (!(src.cov[i] + src.lov[i])) continue;
      dst.br[i] = src.br[i] * tr; dst.bg[i] = src.bg[i] * tg; dst.bb[i] = src.bb[i] * tb;
      dst.lr[i] = src.lr[i] * tr; dst.lg[i] = src.lg[i] * tg; dst.lb[i] = src.lb[i] * tb;
      dst.ir[i] = src.ir[i] * tr; dst.ig[i] = src.ig[i] * tg; dst.ib[i] = src.ib[i] * tb;
    }
  }
  const RAY = Array.from('*+·').map(glyph);

  function drawArch(fb, t, S) {
    const wx = S.wind.x, u = S.G.u;
    lay(fb, S.archLayer.next((r0, r1) => {
      const sub = S.sub.clear();
      bend(sub, S.wood, r0, r1, S.now.leaf);
      bend(sub, S.vines, r0, r1, S.now.leaf, (x, y) => (wx * 1.5 + Noise.noise3(x * 0.05 / u, y * 0.06 / u, t * 0.55) * 0.9) * u);
      sub.resolve(S.archLayer.fb, 0, 0, FOLIAGE);
    }), 0, 0, 0, S.cols, 0, S.rows, 1, S.archSpans);
  }

  function drawBushes(fb, t, S) {
    const wx = S.wind.x, u = S.G.u, H = S.G.floor || S.H;
    lay(fb, S.bushLayer.next((r0, r1) => {
      const sub = S.sub.clear();
      bend(sub, S.bushes, r0, r1, S.now.leaf, (x, y) => (wx * 3 + Noise.noise3(x * 0.04 / u, y * 0.03 / u, t * 0.6 + 9) * 1.3) * clamp((H - y) / 24, 0, 1.2) * u);
      sub.resolve(S.bushLayer.fb, 0, 0, FOLIAGE);
    }), 0, 0, 0, S.cols, S.bushLayer.r0, S.rows, 1);
  }
  const FOLIAGE = { ramp: 'foliage', fill: 0.84, ink: 1.25, grain: 0.1, fog: null, fogAmount: 0 };

  function renderHero(S, t) {
    const { G, heroSub: sub, now } = S, T = now.leaf, R = G.R, L = S.lean, b = S.bloom, ox = S.heroX;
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
    drawStem(sub, path, 0.052 * R, 0.062 * R, 18, T);
    // Thorns
    for (let i = 0; i < 6; i++) {
      const k = 0.3 + i * 0.115, q = path(k), s = i % 2 ? 1 : -1, w = 0.05 * R;
      tri(sub, [q[0] + s * w * 0.6, q[1] - w * 0.9, q[2] + 1, 0.5 * T[0], 0.16 * T[1], 0.16 * T[2]], [q[0] + s * w * 3, q[1] + w * 0.7, q[2] + 1, 0.95 * T[0], 0.5 * T[1], 0.36 * T[2]], [q[0] + s * w * 0.6, q[1] + w * 1.1, q[2] + 1, 0.32 * T[0], 0.1 * T[1], 0.14 * T[2]]);
    }
    // Compound leaves, each moving late behind the stem
    for (const f of LEAVES) {
      const q = path(f.k), flap = L.a * 1.6 + Math.sin(t * 0.9 + f.k * 9) * 0.035 + L.v * 0.4, dir = f.side * (f.up + flap * f.side);
      const len = R * f.size, ex = Math.sin(dir), ey = Math.cos(dir);
      let px = q[0], py = q[1];
      for (let i = 1; i <= 10; i++) {   // leaf stalk
        const nx = q[0] + ex * len * i / 10 * 0.95, ny = q[1] - ey * len * i / 10 * 0.95 + len * 0.1 * (i / 10) * (i / 10);
        for (let w = 0; w < 3; w++) sub.line(px, py + w * 0.4, q[2] + 2, nx, ny + w * 0.4, q[2] + 2, (0.32 - w * 0.08) * T[0], (0.34 - w * 0.09) * T[1], (0.18 - w * 0.03) * T[2], 1);
        px = nx; py = ny;
      }
      for (const [pos, turn, big] of [[0.45, 1.15, 0.72], [0.45, -1.15, 0.72], [0.98, 0, 1]]) {
        const lx = q[0] + ex * len * pos, ly = q[1] - ey * len * pos + len * 0.1 * pos * pos;
        const Q = mul(rotZ(-dir - turn), mul(rotY(f.side * 0.5 + turn * 0.25), rotX(0.35)));
        drawLeaf(sub, S.leaf, Q, lx, ly, q[2] + 3 + pos, len * 0.78 * big, f.k > 0.5 ? 0.82 : 1, now);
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
      drawLeaf(sub, S.sepal, M, x, y, 0, scale * 1.02, 0.95, now);
    }
    drawRose(sub, S.rose, { x, y, s: scale, M, bloom: b, breath, ramp: ROSE.red, light: S.music.level, glow: 0.1, line: 0.42, now, lamp: lampLight(S) });
    S.heroFb.clear();
    sub.resolve(S.heroFb, 0, 0, { ramp: 'petal', fill: 0.84, ink: 1.22, grain: 0.06 });
  }
  // The burning balloon as a lamp for the rose: direction (y up) and strength
  function lampLight(S) {
    const F = S.balloon, G = S.G;
    if (!F.way.on || F.burn * S.dusk < 0.04) return null;
    const dx = F.x - G.cx, dy = G.cy - F.y, l = Math.hypot(dx, dy, 26) || 1;
    LAMPLIGHT[0] = dx / l; LAMPLIGHT[1] = dy / l; LAMPLIGHT[2] = 0.3; LAMPLIGHT[3] = F.burn * S.dusk * 0.6 * Math.exp(-Math.pow(l / (G.R * 1.9), 2));
    return LAMPLIGHT;
  }
  const LAMPLIGHT = [0, 0, 0, 0];
  const LEAVES = [{ k: 0.55, side: 1, up: 1.42, size: 0.82 }, { k: 0.66, side: -1, up: 1.3, size: 0.88 }, { k: 0.86, side: 1, up: 1.05, size: 0.62 }];

  function drawHero(fb, t, S) {
    if (t >= S.heroNext) {
      renderHero(S, t);
      // Once it is open it only breathes. That needs fewer pictures than opening or a gust
      const L = S.lean, quiet = S.bloom > 0.998 && Math.abs(L.v) < 0.1 && S.pointer.idle > 1.5;
      S.heroNext = t + 1 / (quiet ? 15 : 23);
    }
    const q = S.heroSub;
    lay(fb, S.heroFb, S.heroX, 0, q.x0 >> 1, (q.x1 >> 1) + 1, q.y0 / 3 | 0, S.rows, 1);
  }

  /* A drift is a heap of petals, not a heap of characters. The engine keeps the
     height of the pile; petals lie at fixed places in it, and show as soon as
     the pile reaches them. Scatter the pile and they are gone with it. */
  function drawPile(fb, t, S) {
    const { acc, heapFb } = S, T = S.now.petal;
    // It changes slowly, except under the cursor
    if (t >= S.heapNext) { heapFb.clear(); paintPile(heapFb, S, T); S.heapNext = t + (S.pointer.active && S.pointer.idle < 1 ? 1 / 24 : 1 / 11); }
    for (const s of acc.surfaces) lay(fb, heapFb, 0, 0, Math.max(0, s.x0 - 8), Math.min(fb.cols, s.x0 + s.n + 8), Math.max(0, Math.floor(s.y - s.max - 6)), Math.min(fb.rows, Math.ceil(s.y) + 3), 1);
    drawGrains(fb, S, T);
  }
  function paintPile(fb, S, T) {
    const { lying, acc } = S;
    for (const s of acc.surfaces) {
      const step = 2.6 * S.pu, n = Math.floor(s.n / step), base = Math.min(fb.rows, s.y);
      for (let i = 0; i < s.n; i++) {       // dark ground of the heap
        const h = s.h[i];
        for (let r = Math.max(0, Math.round(s.y - h * 0.8)); r < base; r++) fb.back(r * fb.cols + s.x0 + i, 0.2 * T[0], 0.03 * T[1], 0.09 * T[2], Math.min(0.85, h));
      }
      for (let k = 2; k >= 0; k--) for (let i = 0; i < n; i++) {
        const q = Noise.hash2(i + s.x0, k + 31), x = (i + q) * step, h = s.h[clamp(x | 0, 0, s.n - 1)], level = k * 1.25 + q * 0.5 + 0.2;
        const a = smooth(level, level + 0.35, h);
        if (a > 0.05) fb.blit(lying[(q * 997 | 0) % 30].fb, s.x0 + x - 6, s.y - level - 3.1, a < 1 ? { alpha: a } : undefined);
      }
    }
  }
  // Loose petals kicked up from the heap
  function drawGrains(fb, S, T) {
    for (const q of S.acc.grains) {
      if (q.m <= 0) continue;
      const c = Math.round(q.x), r = Math.round(q.y);
      if (!fb.inside(c, r)) continue;
      const i = r * fb.cols + c, ramp = ROSE[KINDS[(q.s * 6) | 0]], j = ramp.index(0.55 + 0.2 * Math.sin(q.t * 14 + q.s * 40)), L = ramp.lut;
      fb.ink(i, FLECK[(q.t * 9 + q.s * 8 | 0) % FLECK.length], L[j] * T[0], L[j + 1] * T[1], L[j + 2] * T[2], 1, 0.15);
      if (q.s > 0.45 && c + 1 < fb.cols) fb.back(i, L[j] * T[0], L[j + 1] * T[1], L[j + 2] * T[2], 0.8);
    }
  }
  const FLECK = Array.from('◖●-◗~•').map(glyph).filter(Boolean);

  function drawDust(fb, t, S) {
    const lit = S.now.dust;
    if (lit > 0.05) for (const m of S.dust) {
      const c = m.x | 0, r = (m.y / S.aspect) | 0;
      if (!fb.inside(c, r)) continue;
      const k = 0.5 + 0.5 * Math.sin(t * (0.7 + m.s) + m.p), i = r * fb.cols + c, near = Math.exp(-S.sun.d[i] / 80);
      const a = k * k * (0.25 + 0.75 * near) * lit;
      if (a > 0.08) fb.ink(i, MOTE[(m.s * 3) | 0], 1, 0.84, 0.55, a, a * 0.9);
    }
  }
  const MOTE = Array.from('·•∘').map(glyph), FAR = ['far'], MID = ['mid'], CLOSE = ['close'];
  WOL.RoseGarden = { setup, update, sky: drawSky, arch: drawArch, bushes: drawBushes, flies: drawFlies, dust: drawDust };

  WOL.defineTheme('rose-petals', {
    accent: '#ff5a6e',
    wind: { strength: [0.12, 0.62], hold: [2.5, 5], pause: [2, 5], lerp: 0.03, first: 4 },
    grade: { bloom: 0.95, vignette: 0.45, gain: 1.04, smooth: 0.65, grain: 0.02, glassTint: [0.075, 0.03, 0.05] },
    trail: {
      glyphs: '❀•∘·', colors: Color.palettes.roses.slice(0, 6), life: [0.7, 1.5], rate: 0.42, gravity: 5, drift: 10, spread: 2, glow: 0.7
    },
    setup, update, click, hot,
    layers: [
      { name: 'sky', draw: drawSky },
      { name: 'far petals', draw(fb, t, S) { S.petals.draw(fb, FAR); drawFlies(fb, S, false); } },
      { name: 'path', draw(fb, t, S) { S.pets.draw(fb, 'path'); } },
      { name: 'arch', draw: drawArch },
      { name: 'balloon', draw: drawBalloon, when: S => S.balloon.way.on && !S.G.tall },
      { name: 'rose', draw: drawHero },
      // On a phone the rose fills the sky: there the balloon passes in front, or nobody would see its heart
      { name: 'balloon near', draw: drawBalloon, when: S => S.balloon.way.on && S.G.tall },
      { name: 'mid petals', draw(fb, t, S) { S.petals.draw(fb, MID); drawDust(fb, t, S); } },
      { name: 'pets', draw(fb, t, S) { S.pets.draw(fb, 'front'); } },
      { name: 'bushes', draw: drawBushes },
      { name: 'pile', draw: drawPile },
      { name: 'close petals', draw(fb, t, S) { drawFlies(fb, S, true); S.petals.draw(fb, CLOSE); } }
    ]
  });
})();
