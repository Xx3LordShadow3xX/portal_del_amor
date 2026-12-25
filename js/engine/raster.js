/* ========================================
   ENGINE / RASTER

   Turns real drawings and real 3D geometry into characters.

   SubBuffer   a canvas with 2x3 samples per character cell and a depth buffer.
               resolve() picks, for every cell, the glyph whose ink best matches
               the light and dark pattern inside it. That is what keeps edges
               crisp at this resolution.
   paint()     draw with the normal 2D canvas API, get back a character sprite.
   Geo         meshes (heart, lathe, tube, box...), lighting and projection.

   Units: 1 unit = 1 cell width, and units are square. A buffer that is
   `rows` tall is rows * aspect units tall, so circles come out round.
   ======================================== */

(function (root) {
  const WOL = root.WOL;
  const { FrameBuffer, Noise, clamp } = WOL;

  class SubBuffer {
    constructor(cols, rows, atlas) {
      this.cols = cols; this.rows = rows; this.atlas = atlas;
      this.aspect = atlas.ch / atlas.cw;
      this.w = cols * 2; this.h = rows * 3;
      const n = this.w * this.h;
      this.r = new Float32Array(n); this.g = new Float32Array(n); this.b = new Float32Array(n);
      this.a = new Float32Array(n);
      this.e = new Float32Array(n);                 // glow
      this.z = new Float32Array(n).fill(-1e9);      // larger = nearer
      this.reset();
    }
    reset() { this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1; this.y1 = -1; }

    // Only wipes what was touched, so small moving things stay cheap
    clear() {
      for (let y = this.y0; y <= this.y1; y++) {
        const s = y * this.w + this.x0, e = y * this.w + this.x1 + 1;
        this.a.fill(0, s, e); this.z.fill(-1e9, s, e); this.e.fill(0, s, e);
      }
      this.reset();
      return this;
    }
    touch(x, y) {
      if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x;
      if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y;
    }

    // x, y in square units. z: larger is nearer.
    plot(x, y, z, r, g, b, a, glow) {
      const sx = Math.floor(x * 2), sy = Math.floor(y / this.aspect * 3);
      if (sx < 0 || sy < 0 || sx >= this.w || sy >= this.h) return;
      const i = sy * this.w + sx;
      if (z < this.z[i]) return;
      if (a === undefined) a = 1;
      const k = this.a[i];
      if (a >= 1 || k <= 0) { this.r[i] = r; this.g[i] = g; this.b[i] = b; this.a[i] = a; }
      else {
        this.r[i] += (r - this.r[i]) * a; this.g[i] += (g - this.g[i]) * a; this.b[i] += (b - this.b[i]) * a;
        this.a[i] = k + (1 - k) * a;
      }
      if (a > 0.6) this.z[i] = z;
      if (glow) this.e[i] = Math.max(this.e[i], glow);
      this.touch(sx, sy);
    }

    // Additive dot, for clouds of light where many points overlap
    add(x, y, r, g, b, a, glow) {
      const sx = Math.floor(x * 2), sy = Math.floor(y / this.aspect * 3);
      if (sx < 0 || sy < 0 || sx >= this.w || sy >= this.h) return;
      const i = sy * this.w + sx;
      if (this.a[i] <= 0) { this.r[i] = r; this.g[i] = g; this.b[i] = b; this.a[i] = a; }
      else {
        const t = a / (this.a[i] + a);
        this.r[i] += (r - this.r[i]) * t; this.g[i] += (g - this.g[i]) * t; this.b[i] += (b - this.b[i]) * t;
        this.a[i] = Math.min(1, this.a[i] + a);
      }
      if (glow) this.e[i] = Math.max(this.e[i], glow);
      this.touch(sx, sy);
    }

    line(x0, y0, z0, x1, y1, z1, r, g, b, a, glow) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0) * 2, Math.abs(y1 - y0) / this.aspect * 3)));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        this.plot(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, r, g, b, a, glow);
      }
    }

    // Filled triangle. Each vertex: [x, y, z, r, g, b]
    tri(p, q, s, a, glow) {
      const w = this.w, ky = 3 / this.aspect;
      const ax = p[0] * 2, ay = p[1] * ky, bx = q[0] * 2, by = q[1] * ky, cx = s[0] * 2, cy = s[1] * ky;
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < 1e-6) return;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(this.h - 1, Math.ceil(Math.max(ay, by, cy)));
      const inv = 1 / area;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = x + 0.5, Y = y + 0.5;
        const u = ((bx - X) * (cy - Y) - (by - Y) * (cx - X)) * inv;
        const v = ((cx - X) * (ay - Y) - (cy - Y) * (ax - X)) * inv;
        const t = 1 - u - v;
        if (u < -0.001 || v < -0.001 || t < -0.001) continue;
        const z = u * p[2] + v * q[2] + t * s[2], i = y * w + x;
        if (z < this.z[i]) continue;
        const r = u * p[3] + v * q[3] + t * s[3], g = u * p[4] + v * q[4] + t * s[4], b = u * p[5] + v * q[5] + t * s[5];
        if (a >= 1 || this.a[i] <= 0) { this.r[i] = r; this.g[i] = g; this.b[i] = b; this.a[i] = a; }
        else {
          this.r[i] += (r - this.r[i]) * a; this.g[i] += (g - this.g[i]) * a; this.b[i] += (b - this.b[i]) * a;
          this.a[i] += (1 - this.a[i]) * a;
        }
        this.z[i] = z;
        if (glow) this.e[i] = glow;
        this.touch(x, y);
      }
    }

    // Load straight (unpremultiplied) RGBA pixels, already 2x3 per cell
    load(px) {
      for (let i = 0, k = 0; i < this.a.length; i++, k += 4) {
        this.r[i] = px[k] / 255; this.g[i] = px[k + 1] / 255; this.b[i] = px[k + 2] / 255; this.a[i] = px[k + 3] / 255;
      }
      this.x0 = 0; this.y0 = 0; this.x1 = this.w - 1; this.y1 = this.h - 1;
      return this;
    }

    /* Write to a FrameBuffer with this buffer's corner at cell (ox, oy).
       o: ramp     glyph texture for flat areas (default 'standard')
          alpha    overall opacity
          fill     background strength behind the characters (default 0.55)
          ink      character brightness (default 1.3)
          density  >1 packs in heavier characters (default 1)
          glow     bloom for every cell; adds to per-dot glow
          fog      [r,g,b] and fogAmount 0..1, for distance
          flags    WOL.FRONT, WOL.BOLD
          grain    0..1 random variation in density (default 0.12) */
    resolve(fb, ox, oy, o) {
      if (this.x1 < 0) return;
      o = o || {}; ox = Math.round(ox || 0); oy = Math.round(oy || 0);
      const { r: R, g: G, b: B, a: A, e: E, w, atlas } = this;
      const ramp = atlas.ramps[o.ramp] || atlas.ramps.standard;
      const alpha = o.alpha === undefined ? 1 : o.alpha, fill = o.fill === undefined ? 0.55 : o.fill;
      const inkK = o.ink || 1.3, density = o.density || 1, glow = o.glow || 0, flags = o.flags || 0;
      const grain = o.grain === undefined ? 0.12 : o.grain;
      const f = o.fogAmount || 0, fogc = o.fog || [0, 0, 0], keep = 1 - f;
      const c0 = Math.max(this.x0 >> 1, -ox), c1 = Math.min(this.x1 >> 1, fb.cols - 1 - ox);
      const r0 = Math.max(Math.floor(this.y0 / 3), -oy), r1 = Math.min(Math.floor(this.y1 / 3), fb.rows - 1 - oy);
      const L = [0, 0, 0, 0, 0, 0];
      for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) {
        let sa = 0, sr = 0, sg = 0, sb = 0, mx = 0, mn = 1, eg = 0, ua = 0, ur = 0, ug = 0, ub = 0;
        for (let k = 0; k < 6; k++) {
          const i = (y * 3 + (k >> 1)) * w + x * 2 + (k & 1), a = A[i];
          let l = 0;
          if (a > 0) {
            const h = k < 2 ? a : k < 4 ? a * 0.5 : 0;     // share of the upper half
            sa += a; sr += R[i] * a; sg += G[i] * a; sb += B[i] * a;
            ua += h; ur += R[i] * h; ug += G[i] * h; ub += B[i] * h;
            l = Math.sqrt(R[i] * 0.35 + G[i] * 0.5 + B[i] * 0.15) * a;
            if (E[i] > eg) eg = E[i];
          }
          L[k] = l;
          if (l > mx) mx = l; if (l < mn) mn = l;
        }
        if (sa < 0.12) continue;
        let r = sr / sa, g = sg / sa, b = sb / sa;
        const la = sa - ua;
        let r1 = r, g1 = g, b1 = b, r2 = r, g2 = g, b2 = b;
        if (ua > 0.05) { r1 = ur / ua; g1 = ug / ua; b1 = ub / ua; }
        if (la > 0.05) { r2 = (sr - ur) / la; g2 = (sg - ug) / la; b2 = (sb - ub) / la; }
        if (f) { r = r * keep + fogc[0] * f; g = g * keep + fogc[1] * f; b = b * keep + fogc[2] * f;
          r1 = r1 * keep + fogc[0] * f; g1 = g1 * keep + fogc[1] * f; b1 = b1 * keep + fogc[2] * f;
          r2 = r2 * keep + fogc[0] * f; g2 = g2 * keep + fogc[1] * f; b2 = b2 * keep + fogc[2] * f; }
        const cov = Math.min(1, sa / 6 * 1.05) * alpha;
        const h = Noise.hash2(x + ox, y + oy);
        const n = density * (1 - grain + 2 * grain * h);
        let gi;
        if (mx - mn < 0.13) gi = ramp[((clamp((mx + mn) * 0.5 * n, 0, 1) * 63) | 0) * 4 + ((h * 4) & 3)];
        else {
          const s = density * (0.65 + 0.35 / Math.max(mx, 0.3));
          gi = atlas.shape(L[0] * s, L[1] * s, L[2] * s, L[3] * s, L[4] * s, L[5] * s);
        }
        const d = (y + oy) * fb.cols + x + ox;
        fb.halves(d, r1 * fill, g1 * fill, b1 * fill, Math.min(1, ua / 3 * 1.05) * alpha, r2 * fill, g2 * fill, b2 * fill, Math.min(1, la / 3 * 1.05) * alpha);
        const ia = Math.min(1, cov * 1.6);
        fb.ink(d, gi, Math.min(1.2, r * inkK + 0.02), Math.min(1.2, g * inkK + 0.02), Math.min(1.2, b * inkK + 0.02), ia, (glow + eg) * keep, flags);
      }
    }
  }

  /* Draw with a normal 2D canvas context and get a character sprite back.
     draw(ctx, W, H) works in square units: W = cols, H = rows * aspect.
     Bake once and blit() many times; for small moving things (up to about
     40x25 cells) it is fine to call every frame with a reused `Painter`. */
  class Painter {
    constructor(cols, rows, atlas) {
      this.cols = Math.max(1, Math.ceil(cols)); this.rows = Math.max(1, Math.ceil(rows)); this.atlas = atlas;
      this.canvas = document.createElement('canvas');
      this.canvas.width = this.cols * 2; this.canvas.height = this.rows * 3;
      this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
      this.sub = new SubBuffer(this.cols, this.rows, atlas);
      this.fb = new FrameBuffer(this.cols, this.rows, atlas);
    }
    paint(draw, o) {
      const { ctx, canvas } = this, aspect = this.atlas.ch / this.atlas.cw;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(2, 0, 0, 3 / aspect, 0, 0);
      ctx.save(); draw(ctx, this.cols, this.rows * aspect); ctx.restore();
      this.sub.load(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
      this.fb.clear();
      this.sub.resolve(this.fb, 0, 0, o);
      return this.fb;
    }
  }

  /* ---------- Geometry ---------- */

  const Geo = {
    // Rotation about x, then y, then z (radians) as a flat 3x3 matrix
    rot(ax, ay, az) {
      const a = Math.cos(ax), b = Math.sin(ax), c = Math.cos(ay), d = Math.sin(ay), e = Math.cos(az || 0), f = Math.sin(az || 0);
      return [c * e, b * d * e - a * f, a * d * e + b * f,
              c * f, b * d * f + a * e, a * d * f - b * e,
              -d, b * c, a * c];
    },

    // Grid surface: fn(u, v) -> [x, y, z], u and v 0..1. Normals are computed.
    surface(nu, nv, fn, closeU) {
      const pos = [], tris = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...fn(i / nu, j / nv));
      const w = nu + 1;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = j * w + i;
        tris.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
      }
      return Geo.finish(new Float32Array(pos), new Uint32Array(tris), closeU ? { nu, nv } : null);
    },

    finish(pos, tris, seam) {
      const nor = new Float32Array(pos.length);
      for (let i = 0; i < tris.length; i += 3) {
        const a = tris[i] * 3, b = tris[i + 1] * 3, c = tris[i + 2] * 3;
        const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
        const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        for (const k of [a, b, c]) { nor[k] += nx; nor[k + 1] += ny; nor[k + 2] += nz; }
      }
      if (seam) for (let j = 0; j <= seam.nv; j++) {
        const a = j * (seam.nu + 1) * 3, b = a + seam.nu * 3;
        for (let k = 0; k < 3; k++) { const s = nor[a + k] + nor[b + k]; nor[a + k] = s; nor[b + k] = s; }
      }
      for (let i = 0; i < nor.length; i += 3) {
        const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1;
        nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l;
      }
      return { pos, nor, tris, count: pos.length / 3 };
    },

    sphere(n) {
      return Geo.surface(n || 18, Math.ceil((n || 18) / 2), (u, v) => {
        const a = u * Math.PI * 2, b = v * Math.PI;
        return [Math.sin(b) * Math.cos(a), -Math.cos(b), Math.sin(b) * Math.sin(a)];
      }, true);
    },
    // Spin a profile [[radius, y], ...] about the y axis
    lathe(profile, n) {
      const m = profile.length - 1;
      return Geo.surface(n || 16, m, (u, v) => {
        const p = profile[Math.round(v * m)], a = u * Math.PI * 2;
        return [p[0] * Math.cos(a), p[1], p[0] * Math.sin(a)];
      }, true);
    },
    // Tube along a path fn(v) -> [x, y, z] with radius fn(v)
    tube(path, radius, nu, nv) {
      return Geo.surface(nu || 8, nv || 16, (u, v) => {
        const p = path(v), q = path(Math.min(1, v + 0.01)), o = path(Math.max(0, v - 0.01));
        let tx = q[0] - o[0], ty = q[1] - o[1], tz = q[2] - o[2];
        const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
        let ax = -tz, ay = 0, az = tx, m = Math.hypot(ax, az);
        if (m < 0.05) { ax = 1; az = 0; m = 1; }
        ax /= m; az /= m;
        const bx = ty * az - tz * ay, by = tz * ax - tx * az, bz = tx * ay - ty * ax;
        const a = u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const r = typeof radius === 'function' ? radius(v) : radius;
        return [p[0] + (ax * c + bx * s) * r, p[1] + (ay * c + by * s) * r, p[2] + (az * c + bz * s) * r];
      }, true);
    },
    box(w, h, d) {
      const x = w / 2, y = h / 2, z = d / 2, pos = [], tris = [];
      const face = (a, b, c, e) => {
        const k = pos.length / 3; pos.push(...a, ...b, ...c, ...e); tris.push(k, k + 1, k + 2, k, k + 2, k + 3);
      };
      face([-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]);
      face([x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]);
      face([-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]);
      face([-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]);
      face([x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]);
      face([-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]);
      return Geo.finish(new Float32Array(pos), new Uint32Array(tris));
    },
    // A plump heart about 2 units tall, point down (y grows downward)
    heart(n) {
      n = n || 28;
      const outline = a => [Math.pow(Math.sin(a), 3),
        -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
      return Geo.surface(n, 12, (u, v) => {
        const b = (v - 0.5) * Math.PI, s = Math.cos(b), p = outline(u * Math.PI * 2);
        return [p[0] * s, (p[1] + 0.12) * s - 0.12, Math.sin(b) * 0.55];
      }, true);
    },
    // Join meshes: [[mesh, {x,y,z, sx,sy,sz, rot, color}], ...]
    merge(parts) {
      const pos = [], nor = [], tris = [], col = [];
      for (const [m, t] of parts) {
        const o = t || {}, R = o.rot || [1, 0, 0, 0, 1, 0, 0, 0, 1], base = pos.length / 3;
        const s = o.s || 1, sx = o.sx || s, sy = o.sy || s, sz = o.sz || s, c = WOL.Color.hex(o.color || '#ffffff');
        for (let i = 0; i < m.pos.length; i += 3) {
          const x = m.pos[i] * sx, y = m.pos[i + 1] * sy, z = m.pos[i + 2] * sz;
          pos.push(R[0] * x + R[1] * y + R[2] * z + (o.x || 0), R[3] * x + R[4] * y + R[5] * z + (o.y || 0), R[6] * x + R[7] * y + R[8] * z + (o.z || 0));
          const nx = m.nor[i] / sx, ny = m.nor[i + 1] / sy, nz = m.nor[i + 2] / sz, l = Math.hypot(nx, ny, nz) || 1;
          nor.push((R[0] * nx + R[1] * ny + R[2] * nz) / l, (R[3] * nx + R[4] * ny + R[5] * nz) / l, (R[6] * nx + R[7] * ny + R[8] * nz) / l);
          if (m.col) col.push(m.col[i], m.col[i + 1], m.col[i + 2]); else col.push(...c);
        }
        for (const k of m.tris) tris.push(k + base);
      }
      return { pos: new Float32Array(pos), nor: new Float32Array(nor), tris: new Uint32Array(tris), col: new Float32Array(col), count: pos.length / 3 };
    },

    /* Light a mesh and rasterise it into a SubBuffer.
       o: x, y       centre, square units      scale     units per mesh unit
          rot        matrix from Geo.rot       z         depth offset
          color      [r,g,b] if the mesh has no colours of its own
          light      direction towards the light [x,y,z] (y down, z towards viewer)
          ambient    0..1      rim  0..1 edge light      rimColor [r,g,b]
          spec       0..1 highlight      alpha      glow      persp  (0 = none) */
    draw(sub, mesh, o) {
      const R = o.rot || [1, 0, 0, 0, 1, 0, 0, 0, 1], S = o.scale || 1;
      const l = o.light || [-0.5, -0.7, 0.6], ll = Math.hypot(l[0], l[1], l[2]);
      const lx = l[0] / ll, ly = l[1] / ll, lz = l[2] / ll;
      const amb = o.ambient === undefined ? 0.25 : o.ambient, rim = o.rim || 0, spec = o.spec || 0;
      const c = o.color || [1, 1, 1], rc = o.rimColor || [1, 1, 1], persp = o.persp || 0, z0 = o.z || 0;
      const V = mesh.scratch || (mesh.scratch = Array.from({ length: mesh.count }, () => new Float32Array(6)));
      for (let i = 0, k = 0; i < mesh.count; i++, k += 3) {
        const x = mesh.pos[k], y = mesh.pos[k + 1], z = mesh.pos[k + 2];
        const X = R[0] * x + R[1] * y + R[2] * z, Y = R[3] * x + R[4] * y + R[5] * z, Z = R[6] * x + R[7] * y + R[8] * z;
        const a = mesh.nor[k], b = mesh.nor[k + 1], d = mesh.nor[k + 2];
        let nx = R[0] * a + R[1] * b + R[2] * d, ny = R[3] * a + R[4] * b + R[5] * d, nz = R[6] * a + R[7] * b + R[8] * d;
        if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }   // two-sided
        const q = 1 / (1 - Z * persp), v = V[i];
        v[0] = (o.x || 0) + X * S * q; v[1] = (o.y || 0) + Y * S * q; v[2] = z0 + Z * S;
        const dif = Math.max(0, nx * lx + ny * ly + nz * lz), edge = Math.pow(1 - nz, 3) * rim;
        const h = spec ? Math.pow(Math.max(0, 2 * (nx * lx + ny * ly + nz * lz) * nz - lz), 18) * spec : 0;
        const k1 = amb + (1 - amb) * dif;
        const cr = mesh.col ? mesh.col[k] * c[0] : c[0], cg = mesh.col ? mesh.col[k + 1] * c[1] : c[1], cb = mesh.col ? mesh.col[k + 2] * c[2] : c[2];
        v[3] = cr * k1 + rc[0] * edge + h; v[4] = cg * k1 + rc[1] * edge + h; v[5] = cb * k1 + rc[2] * edge + h;
      }
      const a = o.alpha === undefined ? 1 : o.alpha;
      for (let i = 0; i < mesh.tris.length; i += 3) sub.tri(V[mesh.tris[i]], V[mesh.tris[i + 1]], V[mesh.tris[i + 2]], a, o.glow);
    }
  };

  Object.assign(WOL, { SubBuffer, Painter, Geo });
})(window);
