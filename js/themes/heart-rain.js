/* ========================================
   THEME / HEART RAIN

   A warm storm at dusk. One huge heart hangs behind the clouds like a moon
   and beats; it is the only strong light, so every beat travels outwards
   through the clouds, the rain and the flooded ground. Two people share an
   umbrella underneath it, which is what makes it look far away and huge.

   Back to front:
     sky        gradient and the lit storm clouds
     heart      the big one, shaded per sample
     veil       clouds that drift in front of it
     pulse      the light of each beat, running outwards, and of lightning
     bolt       the channel of a strike, behind the big heart
     hills      far shore
     water      the wet ground, a rough mirror; a strike glares in it
     mirror     the couple upside down
     ripples    rings of rain, and the swells of hearts and hand that bend
                everything the ground shows
     far rain, the couple, falling hearts, near rain, splashes

   Units: x in cells, y in rows, sizes in cell widths. S.aspect converts.
   ======================================== */

(function () {
  const { Noise, Color, Particles, Geo, SubBuffer, FrameBuffer, Field, smooth, clamp, lerp, damp, glyph, FRONT, BOLD } = WOL;
  const TAU = Math.PI * 2;

  const SKY = Color.ramp([[0, '#14061f'], [0.28, '#341042'], [0.52, '#681a55'], [0.74, '#ab2f5f'], [0.9, '#ea6860'], [1, '#ffa676']]);
  const CLOUD = Color.ramp([[0, '#190828'], [0.22, '#3b1449'], [0.45, '#7d2662'], [0.66, '#d94673'], [0.84, '#ff8288'], [1, '#ffbfa6']]);
  const HERO = Color.ramp([[0, '#43021f'], [0.26, '#9c0540'], [0.5, '#f5165f'], [0.7, '#ff3f7c'], [0.88, '#ff8aa2'], [1, '#ffe9df']]);
  const GLINT = Color.ramp(['#b01f5a', '#ff5580', '#ff9f94', '#ffdcc8']);
  const HEARTS = Color.palettes.hearts;

  /* ---------- The beat ---------- */

  const REST = 1.62;              // seconds from one beat to the next
  const PULSE = new Float32Array(512);   // brightness after a beat, 4 seconds long
  (function () {
    // One thump: quick rise, slow release
    const thump = t => t <= 0 ? 0 : Math.min(1, t / 0.075) * Math.exp(-Math.max(0, t - 0.075) * 5.2);
    for (let i = 0; i < 512; i++) { const t = i / 128; PULSE[i] = thump(t) + 0.62 * thump(t - 0.3); }
  })();
  const pulseAt = t => t <= 0 || t >= 3.98 ? 0 : PULSE[(t * 128) | 0];

  function beat(S, power) {
    const b = S.beats;
    b[1].t = b[0].t; b[1].power = b[0].power;
    b[0].t = 0; b[0].power = power;
    S.nextBeat = REST;
  }

  /* ---------- Cloud sheets ----------
     Clouds are baked once as a tileable height map with its slopes, then lit
     live. Two copies of a sheet slide over each other at different speeds, so
     the shapes keep changing and never visibly repeat. */
  function cloudSheet(w, h, scale, seed, pad) {
    // The first `pad` columns are repeated on the right, so painting never wraps
    const N = Noise.create(seed), W = w + pad, d = new Float32Array(W * h), gx = new Float32Array(W * h), gy = new Float32Array(W * h);
    const R = w / scale / TAU;
    for (let x = 0; x < w; x++) {
      const a = x / w * TAU, cx = Math.cos(a) * R, cz = Math.sin(a) * R;
      for (let y = 0; y < h; y++) {
        const q = y / scale * 1.45;
        // Large masses, then rounded lobes (|noise| has soft tops and sharp creases)
        let v = N.noise3(cx, q, cz) * 0.62, f = 1.9, amp = 0.62;
        for (let o = 0; o < 4; o++) {
          v += (Math.abs(N.noise3(cx * f + o * 9, q * f, cz * f)) - 0.3) * amp;
          f *= 2.05; amp *= 0.5;
        }
        d[y * W + x] = v;
      }
    }
    for (let y = 0; y < h; y++) {
      const row = y * W, up = Math.max(0, y - 1) * W, dn = Math.min(h - 1, y + 1) * W, up4 = Math.max(0, y - 4) * W, dn4 = Math.min(h - 1, y + 4) * W;
      for (let x = 0; x < w; x++) {
        // Fine slope plus the slope over a few cells: detail and volume together
        const l = row + (x + w - 1) % w, r = row + (x + 1) % w, l4 = row + (x + w - 4) % w, r4 = row + (x + 4) % w;
        gx[row + x] = (d[r] - d[l]) * 0.22 + (d[r4] - d[l4]) * 0.09;
        gy[row + x] = (d[dn + x] - d[up + x]) * 0.22 + (d[dn4 + x] - d[up4 + x]) * 0.09;
      }
      for (const a of [d, gx, gy]) a.copyWithin(row + w, row, row + pad);
    }
    return { w, h, W, d, gx, gy };
  }

  /* ---------- Small hearts ----------
     The heart mesh is turned to 24 angles and its surface directions are kept.
     Any size, tilt, sub-cell position and light can then be drawn from them. */
  const TURNS = 24;
  function heartMaps(S, cols) {
    const mesh = Geo.heart(26), rows = Math.ceil(cols / S.aspect * 1.05), maps = [];
    for (let k = 0; k < TURNS; k++) {
      const sub = new SubBuffer(cols, rows, S.atlas), s = cols / 2.12;
      stampMesh(sub, mesh, Geo.rot(0, k / TURNS * Math.PI, 0), cols / 2, rows * S.aspect / 2 + s * 0.02, s);
      maps.push({ w: sub.w, h: sub.h, x: sub.r, y: sub.g, z: sub.b, a: sub.a, s, cx: cols / 2, cy: rows * S.aspect / 2 + s * 0.02 });
    }
    return maps;
  }

  // Rasterise a mesh with its normals in place of colours
  function stampMesh(sub, mesh, R, x, y, s) {
    const V = mesh.v6 || (mesh.v6 = Array.from({ length: mesh.count }, () => new Float32Array(6)));
    for (let i = 0, k = 0; i < mesh.count; i++, k += 3) {
      const a = mesh.pos[k], b = mesh.pos[k + 1], c = mesh.pos[k + 2], v = V[i];
      const d = mesh.nor[k], e = mesh.nor[k + 1], f = mesh.nor[k + 2];
      v[0] = x + (R[0] * a + R[1] * b + R[2] * c) * s;
      v[1] = y + (R[3] * a + R[4] * b + R[5] * c) * s;
      v[2] = (R[6] * a + R[7] * b + R[8] * c) * s;
      const nx = R[0] * d + R[1] * e + R[2] * f, ny = R[3] * d + R[4] * e + R[5] * f, nz = R[6] * d + R[7] * e + R[8] * f;
      const q = nz < 0 ? -1 : 1;
      v[3] = nx * q; v[4] = ny * q; v[5] = nz * q;
    }
    const T = mesh.tris;
    for (let i = 0; i < T.length; i += 3) {
      const p = V[T[i]], q = V[T[i + 1]], r = V[T[i + 2]];
      if (p[2] < 0 && q[2] < 0 && r[2] < 0) continue;      // far side
      sub.tri(p, q, r, 1, 0);
    }
  }

  /* Like SubBuffer.resolve, for things whose outline has to read at a glance:
     inside there is glyph texture on solid paint, and along the edge half and
     eighth blocks cut the outline at twice the cell resolution. */
  const LEFT = glyph('▌'), RIGHT = glyph('▐'), UPPER = glyph('▀'), LOWER = Array.from('▁▂▃▄▅▆▇█').map(glyph);
  function crisp(fb, sub, ox, oy, o) {
    if (sub.x1 < 0) return;
    const { r: R, g: G, b: B, a: A, w } = sub, ramp = fb.ramp(o.ramp), alpha = o.alpha, fill = o.fill, glow = o.glow || 0, fl = o.flags || 0;
    const f = o.fogAmount || 0, keep = 1 - f, fr = f ? o.fog[0] * f : 0, fg = f ? o.fog[1] * f : 0, fb_ = f ? o.fog[2] * f : 0;
    const c0 = Math.max(sub.x0 >> 1, -ox), c1 = Math.min(sub.x1 >> 1, fb.cols - 1 - ox);
    const r0 = Math.max(Math.floor(sub.y0 / 3), -oy), r1 = Math.min(Math.floor(sub.y1 / 3), fb.rows - 1 - oy);
    for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) {
      const i = y * 3 * w + x * 2, j = i + w, k = j + w;
      const a0 = A[i], a1 = A[i + 1], a2 = A[j], a3 = A[j + 1], a4 = A[k], a5 = A[k + 1], sa = a0 + a1 + a2 + a3 + a4 + a5;
      if (sa < 0.7) continue;
      const ua = a0 + a1 + (a2 + a3) * 0.5, la = sa - ua;
      const ur = R[i] * a0 + R[i + 1] * a1 + (R[j] * a2 + R[j + 1] * a3) * 0.5, lr = R[k] * a4 + R[k + 1] * a5 + (R[j] * a2 + R[j + 1] * a3) * 0.5;
      const ug = G[i] * a0 + G[i + 1] * a1 + (G[j] * a2 + G[j + 1] * a3) * 0.5, lg = G[k] * a4 + G[k + 1] * a5 + (G[j] * a2 + G[j + 1] * a3) * 0.5;
      const ub = B[i] * a0 + B[i + 1] * a1 + (B[j] * a2 + B[j + 1] * a3) * 0.5, lb = B[k] * a4 + B[k + 1] * a5 + (B[j] * a2 + B[j + 1] * a3) * 0.5;
      const cr = (ur + lr) / sa * keep + fr, cg = (ug + lg) / sa * keep + fg, cb = (ub + lb) / sa * keep + fb_;
      const d = (y + oy) * fb.cols + x + ox, h = Noise.hash2(x + ox, y + oy);
      const left = a0 + a2 + a4, right = a1 + a3 + a5;
      let gi, m = o.ink, bu = 1, bl = 1, ia = alpha;
      if (sa > 5.2) {
        const l = Math.sqrt(cr * 0.35 + cg * 0.5 + cb * 0.15) * (0.88 + 0.24 * h) * o.density;
        gi = ramp[((clamp(l, 0, 1) * 63) | 0) * 4 + ((h * 4) & 3)];
      } else {
        // The covered side is a solid block; the other side fades with its coverage
        m = fill + 0.08;
        const across = left - right, down = la - ua;
        if (Math.abs(across) >= Math.abs(down)) {
          gi = across > 0 ? LEFT : RIGHT; ia *= Math.min(1, Math.max(left, right) / 2.7);
          bu = across > 0 ? a1 : a0; bl = across > 0 ? a5 : a4;
        } else if (down > 0) { gi = LOWER[clamp(Math.round(sa / 6 * 8) - 1, 0, 7)]; bu = 0; bl = la / 3; }
        else { gi = UPPER; ia *= Math.min(1, ua / 2.7); bu = 0; bl = la / 3; }
      }
      if (bu || bl) {
        const u = ua > 0.05 ? 1 / ua : 0, v = la > 0.05 ? 1 / la : 0;
        fb.halves(d, (ur * u * keep + fr) * fill, (ug * u * keep + fg) * fill, (ub * u * keep + fb_) * fill, bu * alpha,
          (lr * v * keep + fr) * fill, (lg * v * keep + fg) * fill, (lb * v * keep + fb_) * fill, bl * alpha);
      }
      fb.ink(d, gi, Math.min(1.2, cr * m + 0.015), Math.min(1.2, cg * m + 0.015), Math.min(1.2, cb * m + 0.015), ia, glow, fl);
    }
  }

  // A tumbling heart lingers when it faces you and flips quickly past its edge
  const facing = turn => turn - 0.36 * Math.sin(turn * 2);

  const LIT = { ramp: 'standard', fill: 0.86, ink: 1.32, alpha: 1, glow: 0, fog: [0.36, 0.08, 0.32], fogAmount: 0, density: 1, flags: 0 };

  // x, y in cells; w = width in cells; turn and tilt in radians
  function smallHeart(fb, S, x, y, w, turn, tilt, color, alpha, glow, fog, flags) {
    const maps = w > 7 ? S.mapsL : S.mapsS;
    const m = maps[((Math.round(turn / Math.PI * TURNS) % TURNS) + TURNS) % TURNS];
    const sub = S.tiny, s = w / 2, asp = S.aspect, half = s * 1.12;
    const c0 = Math.floor(x - half) - 1, r0 = Math.floor(y - half / asp) - 1;
    const px = x - c0, py = (y - r0) * asp;                 // centre inside the scratch buffer
    const ca = Math.cos(tilt), sa = Math.sin(tilt), k = m.s / s;
    // Direction and strength of the big heart's light from here
    let lx = S.hx - x, ly = (S.hy - y) * asp;
    const ld = Math.hypot(lx, ly) + 1;
    lx /= ld; ly /= ld;
    const near = S.lamp / (1 + (ld / (S.hr * 2.4)) * (ld / (S.hr * 2.4)));
    const R = color[0], G = color[1], B = color[2];
    sub.clear();
    const x0 = Math.max(0, Math.floor((px - half) * 2)), x1 = Math.min(sub.w - 1, Math.ceil((px + half) * 2));
    const y0 = Math.max(0, Math.floor((py - half) / asp * 3)), y1 = Math.min(sub.h - 1, Math.ceil((py + half) / asp * 3));
    for (let sy = y0; sy <= y1; sy++) for (let sx = x0; sx <= x1; sx++) {
      const dx = (sx + 0.5) / 2 - px, dy = (sy + 0.5) / 3 * asp - py;
      const u = (ca * dx + sa * dy) * k + m.cx, v = (-sa * dx + ca * dy) * k + m.cy;
      const mx = Math.floor(u * 2), my = Math.floor(v / asp * 3), q = k > 1.6 ? 1 : 0;
      if (mx < 1 || my < 1 || mx >= m.w - 1 || my >= m.h - 1) continue;
      let j = my * m.w + mx;
      // Coverage from the neighbours keeps the outline steady while it tumbles
      const cov = q ? (m.a[j] * 2 + m.a[j - 1] + m.a[j + 1] + m.a[j - m.w] + m.a[j + m.w]) / 6 : m.a[j];
      if (cov < 0.2) continue;
      if (m.a[j] <= 0) j = m.a[j - 1] > 0 ? j - 1 : m.a[j + 1] > 0 ? j + 1 : m.a[j - m.w] > 0 ? j - m.w : j + m.w;
      const a = m.x[j], b = m.y[j], nz = m.z[j];
      const nx = ca * a - sa * b, ny = sa * a + ca * b;
      const key = Math.max(0, -0.4 * nx - 0.6 * ny + 0.69 * nz);
      const e = 1 - nz, rim = e * e * Math.max(0, nx * lx + ny * ly) * near * 1.3;
      const h = key > 0.93 ? (key - 0.93) * 8 : 0;
      const d = 0.34 + 0.62 * key + 0.1 * near;
      const i = sy * sub.w + sx;
      // Shadows lose green first, so they turn wine red instead of brown
      sub.r[i] = R * d + rim + h; sub.g[i] = G * d * d + rim * 0.42 + h * 0.8; sub.b[i] = B * d * (0.3 + 0.7 * d) + rim * 0.55 + h * 0.88;
      sub.a[i] = cov;
      sub.touch(sx, sy);
    }
    LIT.alpha = alpha; LIT.glow = glow; LIT.fogAmount = fog || 0; LIT.flags = flags || 0;
    crisp(fb, sub, c0, r0, LIT);
  }

  /* ---------- Placement ----------
     Everything that depends on where the interface sits. Runs at the start
     and again if the card moves (it fades in after the loader). */
  function place(S) {
    const L = S.layout, wide = L.wide && S.cols > S.rows * 1.5;
    S.u = wide ? clamp(S.cols / 275, 0.5, 1.25) : clamp(S.cols / 120, 0.5, 0.9);
    const below = L.card ? L.card.y0 - 1 : S.rows * 0.5;
    S.hor = Math.round(wide ? S.rows * 0.775 : clamp(below - 9, S.rows * 0.3, S.rows * 0.78));
    S.floor = wide ? S.rows : Math.min(S.rows, S.hor + 22);     // last row where things land
    S.hr = Math.min(S.hor * S.aspect * 0.335, S.cols * (wide ? 0.14 : 0.34));
    S.tx = L.focus.x + (wide ? S.cols * 0.012 : 0);
    S.ty = wide ? S.hor * 0.475 : S.hor * 0.46;
    S.sig = `${wide} ${wide ? 0 : below}`;
    if (S.pov) S.pov.place(S);                       // seen from another place (js/game/lluvia/view.js)
    const n = S.cols * S.hor * 2;
    S.lx = new Float32Array(n); S.ly = new Float32Array(n); S.fall = new Float32Array(n);
    S.cover = new Float32Array(n); S.veilCover = new Float32Array(n);
    S.dist = new Float32Array(S.cols * S.hor);
    S.dens = new Float32Array(S.cols * S.hor);       // cloud per cell, for the pulse of light
    S.vdens = new Float32Array(S.cols * S.hor);
    const deep = S.rows - S.hor;
    S.height = new Float32Array(S.cols * deep * 6); S.pool = Array.from({ length: 6 }, () => new Float32Array(S.cols * deep));
    S.halo = new Float32Array(n);                    // light of a flash on the air around it
    S.arc = new SubBuffer(S.cols, S.hor + 1, S.atlas); S.flash.on = false; S.flash.k = S.flash.core = 0;
    const top = clamp(Math.floor(S.ty - S.hr * 0.75 / S.aspect), 0, S.hor - 4);
    S.sky = { fb: new FrameBuffer(S.cols, S.rows, S.atlas).clear(true), i: 0, fresh: true, scroll: 0 };
    S.veil = { fb: new FrameBuffer(S.cols, S.hor - top, S.atlas), i: 0, fresh: true, scroll: 0, top };
    S.tick = 0; S.waveless = true;
    S.waves = new Field(S.cols, S.rows - S.hor + 2, 4, 1);
    S.pair.foot = Math.round(S.hor + (S.floor - S.hor) * (wide ? 0.66 : 0.42));
    S.pair.off = (wide ? 7 : 5) * S.u;
    S.pair.shift = (c, r) => S.waves.at(clamp(c, 0, S.cols - 1), r - S.hor) * (0.6 + (r - S.pair.foot - 1) * 0.16);
    S.hx = S.glide = S.tx; S.hy = S.ty; S.bow = null; S.thin = 1;
    bakeHills(S);
    aim(S);
  }

  /* A moonbow, if the heart is a moon. Every few minutes the rain gets thin for a
     while and the light of the heart draws a wide bow of roses and violets behind it. */
  const ROSES = [[0, '#ff9a86'], [0.2, '#ff6f96'], [0.42, '#ffc4c8'], [0.62, '#e58af0'], [0.82, '#9a86ff'], [1, '#6a6af0']];
  function stepBow(S, dt) {
    if (!S.bow) {
      if (!WOL.Rainbow || !S.layout.wide || S.t < 3) return;               // that file may arrive later, the heart has to find its place first, and a phone is too narrow to see a bow around it
      const y = S.hor * S.aspect;
      S.bow = new WOL.Rainbow(S, { x: S.hx, y: y + 6, r: y * 0.9, w: 0.16, second: 0.22, power: 0.5, floor: S.hor, drops: 0, colors: ROSES, first: [90, 200], gap: [280, 560], stay: [26, 40] });
    }
    const B = S.bow;
    B.update(dt);
    S.thin = 1 - 0.6 * (B.on ? smooth(0, 3, B.t) * (B.t < 10 ? 1 : B.shown) : 0);
    if (B.k > 0.3 && !B.seen && !S.duo.kiss) { B.seen = 1; S.couple.look('up'); S.duo.gaze = 5 + 2 * S.rand(); }
  }

  // The couple stands just left of the light on the water, under the heart
  function seat(S) {
    const P = S.pair, C = S.couple, half = C.at.scale * 0.8;
    // Umbrella and all, also when a gust tilts it, they stay in the part no pane ever covers
    C.at.x = clamp(Math.round(S.hx - P.off), S.layout.stage.x0 + half, S.layout.stage.x1 - C.at.scale * 0.89); C.at.y = P.foot + 1;
    // Dome of the umbrella in cells, for the drops that land on it
    const U = C.anchor('umbrella');
    P.ux = U.x; P.uy = U.y; P.uw = U.w; P.uh = U.h;
  }

  // Light direction, falloff and cloud cover for the heart's current spot
  function aim(S) {
    const { cols, hor, aspect, hr } = S;
    for (let y = 0, i = 0; y < hor * 2; y++) {
      const r = (y + 0.5) / 2, v = r / hor, ceiling = smooth(0.46, 0.02, v), bank = smooth(0.62, 0.88, v);
      const under = (r - (S.hy + hr * 0.8 / aspect)) / (hr * 0.34 / aspect);
      for (let c = 0; c < cols; c++, i++) {
        const dx = S.hx - c, dy = (S.hy - r) * aspect, d = Math.sqrt(dx * dx + dy * dy) + 0.001;
        if (!(y & 1)) S.dist[(y >> 1) * cols + c] = d;
        S.lx[i] = dx / d; S.ly[i] = dy / d;
        const q = d / (hr * 1.35);
        S.fall[i] = 1 / (1 + q * q * 0.85);
        const open = Math.exp(-Math.pow(d / (hr * 1.55), 3));
        S.cover[i] = -0.16 + ceiling * 0.62 + bank * 0.2 + 0.14 * smooth(hr * 1.4, hr * 3, d) - open * 0.85;
        S.veilCover[i] = -0.42 + 0.8 * Math.exp(-under * under) - 0.24 * Math.exp(-Math.pow(Math.hypot(dx, dy + hr * 0.16) / (hr * 0.8), 4));
      }
    }
  }

  function bakeHills(S) {
    const h = S.hills = new SubBuffer(S.cols, S.hor + 1, S.atlas);
    h.at = S.hx;
    const base = S.hor * S.aspect, tall = 26 * S.u;
    for (let sx = 0; sx < h.w; sx++) {
      const x = sx / 2, dx = (x - S.hx) / S.W;
      for (let k = 0; k < 2; k++) {
        const f = k ? 0.021 : 0.011, lift = k ? 0.42 : 0.72;
        const top = base - tall * lift * (0.12 + 0.8 * Math.max(0, Noise.fbm2(x * f + k * 40 + 3, k * 9, 4) + 0.42)) * (0.2 + smooth(0.02, 0.42, Math.abs(dx)))
          - (k ? Math.abs(Noise.noise2(x * 0.7, 4)) * 1.1 : 0);
        for (let sy = Math.max(0, Math.floor(top / S.aspect * 3)); sy < h.h - 3; sy++) {
          const y = (sy + 0.5) / 3 * S.aspect, d = (y - top) / tall;
          const edge = Math.exp(-d * 22) * Math.exp(-Math.abs(dx) * 3.2) * (0.6 + 0.6 * Noise.noise2(x * 0.3, 7));
          const n = 0.85 + 0.3 * Noise.noise2(x * 0.18, y * 0.3 + k * 20), fog = smooth(0, 0.3, d) * (k ? 0.3 : 0.55) * (0.5 + 0.5 * Math.exp(-Math.abs(dx) * 3));
          const R = k ? 0.1 : 0.25, G = k ? 0.03 : 0.055, B = k ? 0.15 : 0.27;
          const haze = Math.exp(-dx * dx * 60);         // straight below the heart the shore drowns in light
          h.plot(x + 0.1, y, k, haze * 0.42 + R * n + edge * 0.85 + fog * 0.5, haze * 0.12 + G * n + edge * 0.32 + fog * 0.12, haze * 0.2 + B * n + edge * 0.42 + fog * 0.36, 1);
        }
      }
    }
    // Keep only the rows that have something in them
    h.top = Math.floor(h.y0 / 3);
    h.done = new FrameBuffer(S.cols, S.hor + 1 - h.top, S.atlas);
    h.resolve(h.done, 0, -h.top, { ramp: 'foliage', fill: 0.88, ink: 1.35, grain: 0.3, density: 0.9 });
  }

  /* ---------- Lightning ----------
     Every 20 to 45 seconds the storm discharges, in one of two ways:
       bolt    a fractal channel that splits at its end; the two halves run
               around a small heart and the circuit closes at the tip
       heart   the flash stays inside the clouds and lights them in the
               shape of a heart
     Both follow the same clock as a real one: a faint leader feels its way
     down, the return stroke lights everything, one or two weaker strokes
     reuse the channel, and the air cools from white to rose. F.k is the light
     on the scene (0..1), F.core the light of the channel itself. */
  const HEARTLINE = new Float32Array(130);        // outline of a heart, 2 wide, from the notch round to the notch, y down
  for (let i = 0; i < 65; i++) {
    const a = i / 64 * TAU;
    HEARTLINE[i * 2] = Math.pow(Math.sin(a), 3);
    HEARTLINE[i * 2 + 1] = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16;
  }

  // From a to b through the air: every piece is bent at its middle, down to the smallest
  function channel(R, x0, y0, x1, y1, rough, least) {
    let p = [x0, y0, x1, y1], len = Math.hypot(x1 - x0, y1 - y0);
    while (len > least) {
      const q = [];
      for (let i = 0; i < p.length - 2; i += 2) {
        const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], m = 0.5 + (R() - 0.5) * 0.24, k = (R() - 0.5) * 2 * rough;
        q.push(p[i], p[i + 1], p[i] + dx * m - dy * k, p[i + 1] + dy * m + dx * k);
      }
      q.push(p[p.length - 2], p[p.length - 1]);
      p = q; len /= 2;
    }
    return p;
  }

  // Store a channel: x0 y0 x1 y1, its strength, and when the leader gets there
  function wire(F, p, w, from, unit) {
    let s = from;
    for (let i = 0; i < p.length - 2 && F.n < F.segs.length / 6; i += 2) {
      const k = F.n++ * 6, G = F.segs;
      G[k] = p[i]; G[k + 1] = p[i + 1]; G[k + 2] = p[i + 2]; G[k + 3] = p[i + 3]; G[k + 4] = w; G[k + 5] = s;
      s += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) / unit;
    }
  }

  function strike(S) {
    const F = S.flash, R = S.rand, asp = S.aspect, L = S.layout, ask = S.options && S.options.now;
    F.on = true; F.t = 0; F.k = F.core = 0; F.n = 0; F.struck = false;
    // Beside the giant heart, on either side, never in front of it
    const u = Math.max(0.72, S.u), size = 8 * u, card = L.wide && L.card && L.card.x1 < S.hx ? L.card.x1 : 0;
    const l0 = card + size + 3, l1 = S.hx - S.hr - size - 1, r0 = S.hx + S.hr + size + 2, r1 = S.cols - size - 3;
    const left = l1 > l0 && (r1 <= r0 || R() < 0.7), roomy = left || r1 > r0;
    const side = left ? -1 : roomy ? 1 : R() < 0.5 ? -1 : 1;
    F.kind = !roomy ? 'bolt' : ask === 'bolt' || ask === 'heart' ? ask : R() < 0.62 ? 'bolt' : 'heart';
    if (F.kind === 'bolt') {
      const x = roomy ? left ? lerp(l0, l1, R()) : lerp(r0, r1, R()) : side < 0 ? size + 2 : S.cols - size - 2;
      const y = S.hor * asp * (roomy ? 0.5 + 0.14 * R() : 0.68);          // the notch of the small heart
      const x0 = roomy ? clamp(x + (R() - 0.5) * 52 * u, left ? card - 4 : 4, S.cols - 8) : x - side * (6 + 12 * R()) * u, y0 = asp * 1.5;
      const main = channel(R, x0, y0, x, y, 0.2, 2), n = main.length / 2, unit = (y - y0) * 1.25;
      wire(F, main, 1, 0, unit);
      const twigs = 4 + (R() * 3 | 0);
      for (let i = 0; i < twigs; i++) {
        const j = Math.floor(n * (0.06 + 0.66 * (i + R()) / twigs)), jx = main[j * 2], jy = main[j * 2 + 1], at = j / n;
        const run = (y - jy) * (0.3 + 0.4 * R()), a = Math.atan2(y - jy, x - jx) + (i % 2 ? 1 : -1) * (0.45 + 0.45 * R());
        const twig = channel(R, jx, jy, jx + Math.cos(a) * run, jy + Math.sin(a) * run, 0.15, 3.4);
        wire(F, twig, 0.5, at, unit);
        for (let m = 0; m < (i & 1) + 1; m++) {
          const g = Math.floor(twig.length / 2 * (0.25 + 0.5 * R())) * 2, b = a + (R() < 0.5 ? 1 : -1) * (0.4 + 0.5 * R()), d = run * (0.2 + 0.25 * R());
          wire(F, channel(R, twig[g], twig[g + 1], twig[g] + Math.cos(b) * d, twig[g + 1] + Math.sin(b) * d, 0.14, 3.4), 0.28, at + 0.2, unit);
        }
      }
      // The end parts and closes again: two halves of a heart
      for (const m of [1, -1]) {
        const p = [];
        for (let i = 0; i <= 32; i++) {
          const q = (i / 32) * (1 - i / 32) * 1.6;
          p.push(x + m * HEARTLINE[i * 2] * size + (R() - 0.5) * q, y + (HEARTLINE[i * 2 + 1] - HEARTLINE[1]) * size + (R() - 0.5) * q);
        }
        wire(F, p, 0.96, 1, unit * 1.4);
      }
      F.tip = x; F.x = lerp(x0, x, 0.35); F.y = lerp(y0, y, 0.3) / asp; F.r = 36 * u; F.lead = 0.3;
      glowOf(S, F);
    } else {
      const w = 21 * u, a = left ? card : S.hx + S.hr, b = left ? S.hx - S.hr : S.cols;
      F.x = F.tip = (a + b) / 2 + (R() - 0.5) * 8 * u;
      F.y = S.hor * (0.23 + 0.11 * R()); F.r = w * 1.2; F.lead = 0.3;
      heartOf(S, F, w);
    }
    // At most three strokes, each softer than the one before
    const gap = 0.2 + R() * 0.12;
    F.strokes[0] = F.lead; F.strokes[1] = 1;
    F.strokes[2] = F.lead + gap; F.strokes[3] = 0.6 + R() * 0.12;
    F.strokes[4] = R() < 0.55 ? F.lead + gap * 2 + 0.06 + R() * 0.16 : 99; F.strokes[5] = 0.4 + R() * 0.1;
    // Thunder needs its time to arrive; the farther, the later and the softer
    const far = R();
    F.delay = lerp(0.6, 2.4, far); F.power = lerp(1, 0.45, far);
  }

  // Light that the channel throws on the air around it, per half cell
  function glowOf(S, F) {
    const { cols, hor, aspect, halo } = S, G = F.segs, reach = 13;
    halo.fill(0);
    for (let k = 0; k < F.n; k++) {
      const w = G[k * 6 + 4];
      if (w < 0.4 && k % 2) continue;
      const x = (G[k * 6] + G[k * 6 + 2]) / 2, y = (G[k * 6 + 1] + G[k * 6 + 3]) / 2, a = w * w * 0.8, R = reach * (0.35 + 0.65 * w);
      const r0 = Math.max(0, Math.floor((y - R) / aspect * 2)), r1 = Math.min(hor * 2 - 1, Math.ceil((y + R) / aspect * 2));
      for (let r = r0; r <= r1; r++) for (let c = Math.max(0, Math.floor(x - R)); c <= Math.min(cols - 1, x + R); c++) {
        const dx = c + 0.5 - x, dy = (r + 0.5) / 2 * aspect - y, d = Math.sqrt(dx * dx + dy * dy) / R;
        if (d >= 1) continue;
        const q = a * (1 - d) * (1 - d) / (1 + d * d * 14), i = r * cols + c;
        if (q > halo[i]) halo[i] = q;
      }
    }
  }

  /* The other kind: a heart of cloud, w units to each side, lit from within.
     The billows come from the same sheet as the storm, so it is made of the
     same stuff: they push its edge out and in, their thin rims let the light
     through and the folds between them stay dark. */
  function heartOf(S, F, w) {
    const { cols, hor, aspect, halo } = S, cy = F.y * aspect, H = HEARTLINE, A = S.sheet, shift = Math.floor(S.rand() * A.w);
    halo.fill(0);
    const R = w * 1.7, r0 = Math.max(0, Math.floor((cy - R) / aspect * 2)), r1 = Math.min(hor * 2 - 1, Math.ceil((cy + R) / aspect * 2));
    for (let r = r0; r <= r1; r++) for (let c = Math.max(0, Math.floor(F.x - R)); c <= Math.min(cols - 1, F.x + R); c++) {
      const x = (c + 0.5 - F.x) / w, y = ((r + 0.5) / 2 * aspect - cy) / w;
      let near = 9, inside = false;
      for (let i = 0; i < 64; i++) {
        const ax = H[i * 2], ay = H[i * 2 + 1], bx = H[i * 2 + 2], by = H[i * 2 + 3], ex = x - ax, ey = y - ay, d = ex * ex + ey * ey;
        if (d < near) near = d;
        if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
      }
      const j = Math.min(A.h - 1, r + 20) * A.W + (c * 2 + shift) % A.w, puff = A.d[j];
      const d = Math.sqrt(near) * w * (inside ? 1 : -1) + clamp(puff, -0.7, 0.7) * w * 0.07;
      // Slopes turned towards the middle, where the light is
      const l = Math.hypot(x, y + 0.2) + 0.01, face = clamp(0.62 + (A.gx[j] * x + A.gy[j] * (y + 0.2)) / l * 9, 0.12, 1.3);
      const core = Math.exp(-(x * x + (y + 0.2) * (y + 0.2)) * 2.2), rim = Math.exp(-Math.max(0, d) / (w * 0.075));
      halo[r * cols + c] = smooth(-0.7, 0.7, d) * (0.16 + 0.42 * face * (0.55 + 0.75 * core) + 0.34 * rim) + 0.24 * Math.exp(-Math.abs(d) / (w * 0.24)) * (d < 0 ? 1 : 0.4);
    }
  }

  function stepStorm(S, dt) {
    const F = S.flash, R = S.rand;
    F.next -= dt;
    if (F.next <= 0 && !F.on) { strike(S); F.next = S.options && S.options.now ? 5 + R() * 4 : 20 + R() * 25; }
    if (F.on) {
      F.t += dt;
      let k = 0, core = 0;
      for (let i = 0; i < 6; i += 2) {
        const t = F.t - F.strokes[i], p = F.strokes[i + 1];
        if (t <= 0) continue;
        // A few frames to rise, so it never stings the eyes
        const rise = p * smooth(0, 0.08, t);
        k = Math.max(k, rise * (0.62 * Math.exp(-6.5 * t) + 0.38 * Math.exp(-1.9 * t)));
        core = Math.max(core, p * smooth(0, 0.04, t) * Math.exp(-4 * t));
      }
      F.k = k; F.core = core;
      if (!F.struck && F.t >= F.lead) {
        F.struck = true; F.boom = -F.delay;
        beat(S, 1.35);                                 // the giant heart answers
        if (!S.duo.kiss) { S.couple.look('up'); S.duo.gaze = 1.6 + R() * 1.5; }
        S.sound('thunder', { x: clamp(F.tip / S.cols, 0, 1), power: F.power, delay: F.delay });
      }
      if (F.t > F.lead + 2.6) { F.on = false; F.k = F.core = 0; }
    }
    // The rumble, felt more than seen
    let sx = 0, sy = 0;
    if (F.boom < 4) {
      F.boom += dt;
      if (F.boom > 0) {
        const a = 1.5 * F.power * smooth(0, 0.18, F.boom) * Math.exp(-F.boom * 1.5) * (0.7 + 0.3 * Math.sin(F.boom * 5.3));
        sx = a * Noise.noise2(S.t * 9, 3) * 1.6; sy = a * Noise.noise2(S.t * 11, 8) * 1.6;
      }
    }
    S.jolt *= Math.exp(-7 * dt);
    S.shake[0] = sx; S.shake[1] = S.jolt + sy;
  }

  /* A line one dot wide (half a cell), stored as strength, heat and kind.
     The hottest one keeps the dot. */
  function thread(sub, x0, y0, x1, y1, a, heat, main) {
    const { w, h } = sub, ax = x0 * 2, ay = y0 * 3 / sub.aspect, bx = x1 * 2, by = y1 * 3 / sub.aspect;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
    for (let i = 0; i < n; i++) {
      const x = Math.floor(ax + (bx - ax) * i / n), y = Math.floor(ay + (by - ay) * i / n);
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const k = y * w + x;
      if (sub.a[k] >= a) continue;
      sub.a[k] = a; sub.r[k] = heat; sub.g[k] = main;
      sub.touch(x, y);
    }
  }

  // Which character looks most like these six dots. Solid half blocks for the
  // channel, so it stays crisp; pen strokes for its branches.
  const BLOCKY = Array.from("▌▐▀▄▂/\\'.,`-").map(glyph), PEN = Array.from("|/\\'.,-_│╱╲─").map(glyph);
  function strokeTable(atlas, set, least) {
    const T = new Uint8Array(64);
    for (let bits = 1; bits < 64; bits++) {
      let best = 9e9;
      for (const g of set) {
        let e = 0, top = least;
        for (let k = 0; k < 6; k++) top = Math.max(top, atlas.regions[g * 6 + k]);
        for (let k = 0; k < 6; k++) { const v = atlas.regions[g * 6 + k] / top - (bits >> k & 1); e += v * v; }
        if (e < best) { best = e; T[bits] = g; }
      }
    }
    return T;
  }

  function drawBolt(fb, t, S) {
    const F = S.flash;
    if (!F.on || F.kind !== 'bolt') return;
    const sub = S.arc, G = F.segs, after = F.t - F.lead, front = 1.75 * clamp(F.t / F.lead, 0, 1);
    sub.clear();
    // Branches carry only the first stroke; the channel and its heart stay the longest
    const first = after > 0 ? Math.exp(-3.4 * after) : 0, ember = after > 0 ? 0.95 * Math.exp(-1.9 * after) : 0, linger = after > 0 ? Math.exp(-1.25 * after) : 0;
    for (let i = 0; i < F.n; i++) {
      const k = i * 6, w = G[k + 4], s = G[k + 5], main = w > 0.9 ? 1 : 0;
      let a, heat;
      if (after <= 0) {
        if (s > front) continue;
        heat = Math.exp(-(front - s) * 7) * 0.6; a = (0.42 + 0.55 * heat) * (main ? 1 : 0.8);
      } else {
        heat = main ? Math.max(F.core, s >= 1 ? linger : ember) : first * (0.5 + w);
        a = Math.min(1, heat * 2.1) * (main ? 1 : 0.4 + w);
        // Cooling air breaks up into beads
        if (heat < 0.42) a *= clamp(1.5 - (0.42 - heat) * 5 * Noise.hash2(i >> 1, 7), 0, 1);
      }
      a *= smooth(-0.02, 0.1, s);                      // the root is lost in the cloud
      if (a > 0.04) thread(sub, G[k], G[k + 1], G[k + 2], G[k + 3], a, heat, main);
    }
    if (sub.x1 < 0) return;
    const A = sub.a, w = sub.w, body = S.sub.a, bw = S.sub.w, T = S.strokes || (S.strokes = [strokeTable(S.atlas, PEN, 0.35), strokeTable(S.atlas, BLOCKY, 0.5)]);
    for (let r = Math.floor(sub.y0 / 3); r <= Math.floor(sub.y1 / 3); r++) for (let c = sub.x0 >> 1; c <= sub.x1 >> 1; c++) {
      const i = r * 3 * w + c * 2;
      let bits = 0, a = 0, heat = 0, main = 0;
      for (let k = 0; k < 6; k++) {
        const j = i + (k >> 1) * w + (k & 1);
        if (A[j] <= 0) continue;
        bits |= 1 << k; if (A[j] > a) a = A[j]; if (sub.r[j] > heat) heat = sub.r[j]; if (sub.g[j] > main) main = sub.g[j];
      }
      // It strikes behind the giant heart
      if (!bits || body[(r * 3 + 1) * bw + c * 2] > 0) continue;
      const hot = smooth(0.2, 0.6, heat), g = lerp(0.36, 0.95, hot), b = lerp(0.66, 1, hot), d = r * fb.cols + c, e = a * (main ? 0.2 : 0.08) * (0.4 + 0.6 * hot);
      fb.light(d, 1, 0.6, 0.95, e);
      fb.ink(d, T[main][bits], 1, g, b, a, (main ? 0.6 : 0.3) * (0.35 + hot), main ? BOLD : 0);
    }
  }

  /* ---------- Layers: sky and clouds ---------- */

  const mod = (a, n) => ((a % n) + n) % n;

  /* Clouds move slowly, so each frame repaints a quarter of the sky and the
     whole of it is renewed 15 times a second at an even cost per frame. What
     changes fast, the light of the beat, is added on top in drawPulse. */
  const SLICES = 4;
  function slices(S, o, rows, paint) {
    const n = o.fresh ? SLICES : clamp(Math.round(S.dt * 60), 1, SLICES), size = Math.ceil(rows / SLICES);
    for (let k = 0; k < n; k++) {
      if (o.i === 0) o.scroll = S.scroll;
      paint(o.fb, S, o.i * size, Math.min(rows, (o.i + 1) * size), o.scroll);
      o.i = (o.i + 1) % SLICES;
    }
    o.fresh = false;
  }

  function drawSky(fb, t, S) {
    slices(S, S.sky, S.hor, paintSky);
    fb.copyFrom(S.sky.fb);
  }

  function paintSky(fb, S, from, to, scroll) {
    const { cols, hor, lx, ly, fall, cover, dens } = S, A = S.sheet, w = A.w, W = A.W, ramp = fb.ramp('cloud');
    const s1 = mod(scroll, w), s2 = mod(scroll * 1.7 + w * 0.43, w), i1 = s1 | 0, i2 = s2 | 0, f1 = s1 - i1, f2 = s2 - i2;
    const C = CLOUD.lut, K = SKY.lut, base = 0.62;
    for (let r = from, i = from * cols; r < to; r++) for (let c = 0; c < cols; c++, i++) {
      let la = 0, aa = 0, R0 = 0, G0 = 0, B0 = 0;
      for (let half = 0; half < 2; half++) {
        const y = r * 2 + half, j = y * cols + c, v = y / (hor * 2), fl = fall[j];
        const a0 = Math.min(y, A.h - 1) * W + c + i1, b0 = Math.min(A.h - 1, (y * 0.8 + 9) | 0) * W + c + i2;
        const D = A.d[a0] + (A.d[a0 + 1] - A.d[a0]) * f1 + 0.55 * (A.d[b0] + (A.d[b0 + 1] - A.d[b0]) * f2) + cover[j];
        // Open sky: the gradient, warmed by the heart
        const k = SKY.index(v), g = fl * fl * fl * base * 1.25;
        let R = K[k] + g * 0.72, G = K[k + 1] + g * 0.16, B = K[k + 2] + g * 0.34, l = 0.1 + v * 0.16 + g * 0.2;
        if (D > 0) {
          const a = D > 0.34 ? 1 : D / 0.34 * (2 - D / 0.34);
          const gx = A.gx[a0] + 0.55 * A.gx[b0], gy = A.gy[a0] + 0.55 * A.gy[b0];
          // Slopes that face the heart catch its light; undersides catch the horizon
          const face = clamp(0.36 - (gx * lx[j] + gy * ly[j]) * 13, 0, 1.35), belly = clamp(0.3 - gy * 7, 0, 1);
          const thin = Math.exp(-D * 5);
          const lum = 0.09 + fl * base * (1.45 * face + 0.5 * thin) + v * v * 0.3 * (0.2 + belly) + 0.1 * face;
          const q = CLOUD.index(lum);
          R += (C[q] - R) * a; G += (C[q + 1] - G) * a; B += (C[q + 2] - B) * a;
          l += (0.14 + lum * 0.8 - l) * a; aa += a * (0.35 + 0.65 * face);
        }
        if (half) { fb.lr[i] = R; fb.lg[i] = G; fb.lb[i] = B; } else { fb.br[i] = R; fb.bg[i] = G; fb.bb[i] = B; }
        R0 += R; G0 += G; B0 += B; la += l;
      }
      fb.cov[i] = fb.lov[i] = 1;
      dens[i] = aa * 0.5;
      const h = Noise.hash2(c, r), l = clamp(la * 0.5 + (h - 0.5) * 0.1, 0, 1);
      fb.gl[i] = ramp[((l * 63) | 0) * 4 + ((h * 4) & 3)];
      const e = 0.62 + l * 0.35;
      fb.ir[i] = R0 * e + 0.015; fb.ig[i] = G0 * e + 0.008; fb.ib[i] = B0 * e + 0.02; fb.ia[i] = 1;
    }
  }

  function drawVeil(fb, t, S) {
    const V = S.veil;
    slices(S, V, V.fb.rows, paintVeil);
    fb.blit(V.fb, 0, V.top);
  }

  function paintVeil(fb, S, from, to, scroll) {
    const { cols, lx, ly, fall, veilCover, vdens } = S, A = S.sheet, w = A.w, W = A.W, ramp = fb.ramp('cloud'), top = S.veil.top;
    const s1 = mod(scroll * 2.6 + w * 0.2, w), s2 = mod(scroll * 3.7 + w * 0.71, w), i1 = s1 | 0, i2 = s2 | 0, f1 = s1 - i1, f2 = s2 - i2;
    const C = CLOUD.lut, base = 0.62;
    for (let q = from, i = from * cols; q < to; q++) for (let c = 0, r = q + top, v = r * cols; c < cols; c++, i++, v++) {
      fb.gl[i] = 0; vdens[v] = 0;
      let la = 0, ta = 0, R0 = 0, G0 = 0, B0 = 0;
      for (let half = 0; half < 2; half++) {
        const y = r * 2 + half, j = y * cols + c;
        if (veilCover[j] < -0.4) { if (half) fb.lov[i] = 0; else fb.cov[i] = 0; continue; }
        const a0 = (((y * 1.2 + 31) | 0) % A.h) * W + c + i1, b0 = ((y + 57) % A.h) * W + c + i2;
        const D = A.d[a0] + (A.d[a0 + 1] - A.d[a0]) * f1 + 0.5 * (A.d[b0] + (A.d[b0 + 1] - A.d[b0]) * f2) + veilCover[j];
        let a = 0, R = 0, G = 0, B = 0;
        if (D > 0) {
          // It never hides the heart completely: the light burns through
          a = Math.min(0.96, D * 5) * (1 - 0.42 * smooth(0.5, 0.75, fall[j]));
          const gx = A.gx[a0] + 0.5 * A.gx[b0], gy = A.gy[a0] + 0.5 * A.gy[b0];
          const face = clamp(0.32 - (gx * lx[j] + gy * ly[j]) * 11, 0, 1.3);
          // The heart is behind this layer: thin edges light up, thick parts stay dark
          const lum = 0.1 + fall[j] * base * (0.9 * Math.exp(-D * 4) + 0.85 * face);
          const q = CLOUD.index(lum);
          R = C[q]; G = C[q + 1]; B = C[q + 2];
          la += (0.12 + lum * 0.85) * a; ta += a; R0 += R * a; G0 += G * a; B0 += B * a;
        }
        if (half) { fb.lr[i] = R; fb.lg[i] = G; fb.lb[i] = B; fb.lov[i] = a; } else { fb.br[i] = R; fb.bg[i] = G; fb.bb[i] = B; fb.cov[i] = a; }
      }
      if (ta < 0.08) continue;
      vdens[v] = ta * 0.5;
      const h = Noise.hash2(c, r), l = clamp(la / ta + (h - 0.5) * 0.1, 0, 1), e = (1.25 + l * 0.6) / ta;
      fb.gl[i] = ramp[((l * 63) | 0) * 4 + ((h * 4) & 3)];
      fb.ir[i] = R0 * e + 0.015; fb.ig[i] = G0 * e + 0.008; fb.ib[i] = B0 * e + 0.02; fb.ia[i] = Math.min(1, ta * 0.62);
    }
  }

  /* ---------- Layer: the heart ---------- */

  // The engine's heart, with the crease below the notch smoothed into a belly
  function heroMesh() {
    const m = Geo.heart(44);
    for (let i = 0; i < m.pos.length; i += 3) {
      const k = lerp(smooth(0, 0.42, Math.abs(m.pos[i])), 1, smooth(-0.15, -0.5, m.pos[i + 1])), n = m.nor;
      n[i] *= k;
      const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
      n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
    }
    return m;
  }

  const SIN = Float32Array.from({ length: 512 }, (_, i) => Math.sin(i / 512 * TAU));

  function drawHero(fb, t, S) {
    const sub = S.sub, p = S.thump, sway = 0.36 * Math.sin(t * 0.43);
    const R = Geo.rot(0.1 + 0.05 * Math.sin(t * 0.31), sway, 0.045 * Math.sin(t * 0.27));
    // Each beat fills it: wider first, then taller
    const kx = 1.05 * (1 + 0.085 * p), ky = 1 + 0.06 * p + 0.02 * S.glow;
    for (let i = 0; i < 3; i++) { R[i] *= kx; R[3 + i] *= ky; }
    sub.clear();
    stampMesh(sub, S.hero, R, S.hx, S.hy * S.aspect, S.hr);
    const H = HERO.lut, w = sub.w, wave = S.beats[0].t * 2.4, warm = 0.05 * p + 0.04 * S.music.level;
    const cx = S.hx * 2, cy = S.hy * 3, kr = 1 / (S.hr * 2);
    for (let y = Math.max(0, sub.y0); y <= sub.y1; y++) {
      const v = (y - cy) / 3 * S.aspect / S.hr, bend = Math.sin(v * 6 + t * 0.7) * 1.6 - t * 0.5 + 400;
      for (let x = sub.x0, i = y * w + sub.x0; x <= sub.x1; x++, i++) {
        if (sub.a[i] <= 0) continue;
        const nx = sub.r[i], ny = sub.g[i], nz = sub.b[i];
        const key = Math.max(0, -0.4 * nx - 0.56 * ny + 0.72 * nz), e = 1 - Math.min(1, nz);
        const u = (x - cx) * kr;
        // Light wells up from inside and rolls outwards with the beat
        let roll = 0;
        if (wave < 2) { const q = Math.sqrt(u * u + v * v) - wave, z = 1 - q * q * 7; if (z > 0) roll = z * z * 0.1 * S.beats[0].power; }
        const flow = 0.035 * SIN[((u * 7 + bend) * 81.5) & 511];
        const l = Math.min(0.88, 0.06 + 0.56 * key + 0.14 * nz * nz * nz + warm + roll + flow);
        const k = HERO.index(l), rim = e * e * e * 0.75, s = key > 0.955 ? (key - 0.955) * 9 : 0;
        sub.r[i] = H[k] + rim + s; sub.g[i] = H[k + 1] + rim * 0.42 + s; sub.b[i] = H[k + 2] + rim * 0.52 + s;
      }
    }
    S.heroOut.glow = 0.09 + 0.15 * Math.min(1.2, S.glow);
    crisp(fb, sub, 0, 0, S.heroOut);
  }

  /* ---------- Layer: light of the beat ---------- */

  // Runs every frame over clouds that are only redrawn 15 times a second
  function drawPulse(fb, t, S) {
    const { cols, hor, fall, dist, dens, vdens, shocks, halo } = S, b0 = S.beats[0], b1 = S.beats[1], F = S.flash, asp = S.aspect;
    const body = S.sub.a, bw = S.sub.w;                    // S.sub still holds the heart
    const t0 = b0.t * 128, t1 = b1.t * 128, p0 = b0.power * 0.52, p1 = b1.power * 0.52, late = 128 / 150;
    const wide = F.kind === 'heart', wake = 0.13 * smooth(0, F.lead, F.t) * Math.exp(-Math.max(0, F.t - F.lead) * 3);   // it stirs before it strikes
    const puffs = fb.ramp('cloud'), flash = F.on ? Math.max(0.002, wide ? Math.max(F.k * 0.95, wake) : Math.max(F.core, F.k * 0.8) * 0.75) : 0, rr = F.r * F.r, near = wide ? 0.4 : 1;
    for (let r = 0, i = 0; r < hor; r++) {
      const fy = (r - F.y) * asp, up = r * 2 * cols, row = (r * 3 + 1) * bw;
      for (let c = 0; c < cols; c++, i++) {
        const d = dist[i], x0 = (t0 - d * late) | 0, x1 = (t1 - d * late) | 0;
        // Light needs time to get there, so each beat is a wave
        let a = (x0 > 0 && x0 < 512 ? PULSE[x0] * p0 : 0) + (x1 > 0 && x1 < 512 ? PULSE[x1] * p1 : 0);
        if (a > 0.01) a *= fall[up + c] * (0.12 + dens[i] * 0.75 + vdens[i] * 0.4);
        for (let k = 0; k < shocks.length; k++) {
          const e = Math.abs(d - shocks[k].r) / 8;
          if (e < 1) a += (1 - e) * (1 - e) * shocks[k].k * (0.26 + 0.5 * dens[i] + 0.3 * vdens[i]);
        }
        if (a > 0.006) fb.light(i, 1, 0.36, 0.46, body[row + c * 2] > 0 ? a * 0.3 : a);
        if (flash) {
          // Clouds glow from within: strongest near the strike, and on every
          // side that is turned towards it
          const fx = c - F.x, d2 = fx * fx + fy * fy * 2.2, q = rr / (rr + d2), n = dens[i], solid = body[row + c * 2] > 0 ? 0.22 : 1;
          const gx = c > 0 && c < cols - 1 ? dens[i + 1] - dens[i - 1] : 0, gy = r > 0 && r < hor - 1 ? dens[i + cols] - dens[i - cols] : 0;
          const face = clamp(0.75 + (gx * fx + gy * fy * 1.6) * 3 / (Math.sqrt(d2) + 1), 0.45, 2), m = (q * q * (0.16 + n * face * 2.1) * near + 0.05 + n * 0.09) * F.k * solid;
          const z = flash * solid * (wide ? 1.15 : 1), u = m + halo[up + c] * z, l = m + halo[up + cols + c] * z;
          // Added like light on film: what is bright already gains little, so
          // nothing burns out to grey and the sky keeps its rose
          let e = u * 2.6 / (1 + u * 2.6), v = fb.br[i]; if (v < 1) fb.br[i] = v + (1 - v) * e;
          v = fb.bb[i]; if (v < 0.97) fb.bb[i] = v + (0.97 - v) * e * 0.93;
          v = fb.bg[i]; if (v < 0.85) fb.bg[i] = v + (0.85 - v) * e * 0.72;
          e = l * 2.6 / (1 + l * 2.6); v = fb.lr[i]; if (v < 1) fb.lr[i] = v + (1 - v) * e;
          v = fb.lb[i]; if (v < 0.97) fb.lb[i] = v + (0.97 - v) * e * 0.93;
          v = fb.lg[i]; if (v < 0.85) fb.lg[i] = v + (0.85 - v) * e * 0.72;
          if (wide && u + l > 0.3 && solid === 1 && halo[up + c] > 0.12) {
            // What the light uncovers is cloud, so it is written like cloud
            const h = Noise.hash2(c, r); v = Math.min(1, (u + l) * 0.62);
            fb.ink(i, puffs[((clamp(v + (h - 0.5) * 0.12, 0, 1) * 63) | 0) * 4 + ((h * 4) & 3)], 0.5 + v * 0.6, 0.24 + v * 0.66, 0.55 + v * 0.55, Math.min(1, v * 1.7), v * 0.25);
          } else if (fb.gl[i]) { e = (u + l) / (1 + u + l); fb.ir[i] += (1.05 - fb.ir[i]) * e; fb.ig[i] += (0.9 - fb.ig[i]) * e * 0.72; fb.ib[i] += (1.02 - fb.ib[i]) * e * 0.93; }
        }
      }
    }
  }

  function drawHills(fb, t, S) { fb.blit(S.hills.done, 0, S.hills.top); }

  /* ---------- Layer: wet ground ---------- */

  const WATER = Array.from("  .-~=≈").map(glyph), DASH = Array.from('-~=≈').map(glyph);

  function drawWater(fb, t, S) {
    const { cols, hor, waves } = S, rows = fb.rows, deep = rows - hor, gust = Math.min(1.5, Math.abs(S.wind.x));
    const drift = S.drift, path = S.lamp, G = GLINT.lut;
    if ((S.tick ^= 1) || S.waveless) { S.waveless = false; waves.update((c, r) => Noise.noise3(c * 0.045 - drift * 0.05, r * (0.95 - 0.4 * r / deep) , t * 0.55) + 0.5 * Noise.noise3(c * 0.14 - drift * 0.12, r * 1.3 + 40, t * 0.9)); }
    const reach = Math.min(2.15, (hor - 2) / deep);
    for (let r = hor; r < rows; r++) {
      const q = (r - hor + 0.5) / deep, sr = Math.max(0, Math.floor(hor - 1 - (r - hor) * reach)) * cols;
      const amp = (1.2 + 6 * q) * (0.8 + gust * 0.5), wide = S.hr * (0.34 + 0.42 * q), shade = 0.74 - 0.3 * q;
      const bright = r < S.floor ? path : path * 0.55;        // on phones the rest lies behind the card
      for (let c = 0, i = r * cols; c < cols; c++, i++) {
        const n = waves.at(c, r - hor), h = Noise.hash2(c, r);
        const x = clamp(Math.round(c + n * amp), 0, cols - 1), j = sr + x, ia = fb.gl[j] ? fb.ia[j] * 0.34 : 0;
        const k = shade * (0.8 + 0.34 * n), kk = 1 - ia;
        // Mirror image: lower half of the source cell is the upper half here
        const r1 = (fb.lr[j] * kk + fb.ir[j] * ia) * k, g1 = (fb.lg[j] * kk + fb.ig[j] * ia) * k * 0.86, b1 = (fb.lb[j] * kk + fb.ib[j] * ia) * k + 0.012;
        const r2 = (fb.br[j] * kk + fb.ir[j] * ia) * k, g2 = (fb.bg[j] * kk + fb.ig[j] * ia) * k * 0.86, b2 = (fb.bb[j] * kk + fb.ib[j] * ia) * k + 0.012;
        fb.br[i] = r1; fb.bg[i] = g1; fb.bb[i] = b1; fb.lr[i] = r2; fb.lg[i] = g2; fb.lb[i] = b2;
        fb.glow[i] = 0; fb.flags[i] = 0;
        // The heart's light on the water, broken into dashes
        const dx = (c - S.hx + n * 5 * q) / wide, p = dx > 2.2 || dx < -2.2 ? 0 : Math.exp(-dx * dx);
        const g = p && p * smooth(-0.25, 0.85, n + (h - 0.5) * 0.5 + p * 0.25) * bright;
        if (g > 0.1) {
          const m = GLINT.index(g * 0.72), e = g * 0.5;
          fb.br[i] += G[m] * e; fb.bg[i] += G[m + 1] * e; fb.bb[i] += G[m + 2] * e;
          fb.lr[i] += G[m] * e * 0.7; fb.lg[i] += G[m + 1] * e * 0.7; fb.lb[i] += G[m + 2] * e * 0.7;
          fb.gl[i] = DASH[Math.min(3, (g * 3.4 + h) | 0)];
          fb.ir[i] = G[m] * 1.05; fb.ig[i] = G[m + 1] * 1.05; fb.ib[i] = G[m + 2] * 1.05; fb.ia[i] = Math.min(1, 0.35 + g); fb.glow[i] = g * 0.42;
        } else {
          const l = clamp(0.32 + n * 0.42 + (h - 0.5) * 0.35, 0, 0.99);
          fb.gl[i] = WATER[(l * 7) | 0];
          fb.ir[i] = r1 * 1.5 + 0.03; fb.ig[i] = g1 * 1.5 + 0.015; fb.ib[i] = b1 * 1.5 + 0.04; fb.ia[i] = 0.75;
        }
      }
    }
  }

  /* The strike in the wet ground: a cold, broken path of light below it, wider
     towards us, and a sheen on every wave that is turned the right way */
  function drawGlare(fb, S) {
    const { cols, hor, waves, flash: F } = S, rows = fb.rows, deep = rows - hor, k = F.k, wide = F.kind === 'heart' ? 2.4 : 1;
    for (let r = hor; r < rows; r++) {
      const q = (r - hor + 0.5) / deep, w = (3.5 + 11 * q) * S.u * wide, far = 1 / (60 * S.u);
      for (let c = 0, i = r * cols; c < cols; c++, i++) {
        const n = waves.at(c, r - hor), h = Noise.hash2(c, r + 7), d = c - F.tip + n * 7 * q, dx = d / w, p = dx > 2.2 || dx < -2.2 ? 0 : Math.exp(-dx * dx);
        const sheen = k * (0.035 + 0.15 * smooth(0.05, 0.6, n)) / (1 + d * d * far * far), g = p && p * smooth(-0.3, 0.6, n + (h - 0.5) * 0.5 + p * 0.3) * k;
        const u = sheen + g * 0.55, l = sheen + g * 0.4;
        fb.br[i] += u; fb.bg[i] += u * 0.7; fb.bb[i] += u * 0.96; fb.lr[i] += l; fb.lg[i] += l * 0.7; fb.lb[i] += l * 0.96;
        if (g > 0.1) {
          fb.gl[i] = DASH[Math.min(3, (g * 4 + h) | 0)];
          fb.ir[i] = 1; fb.ig[i] = lerp(0.62, 0.93, g); fb.ib[i] = 1; fb.ia[i] = Math.min(1, 0.4 + g * 1.2); fb.glow[i] = g * 0.55;
        } else if (fb.gl[i]) { fb.ir[i] += sheen * 1.4; fb.ig[i] += sheen * 1.05; fb.ib[i] += sheen * 1.4; }
      }
    }
  }

  // Horizon glow: a band of lit spray where sky and ground meet
  function drawShore(fb, t, S) {
    const { cols, hor } = S;
    for (let k = -2; k <= 2; k++) {
      const r = hor + k, a = (k === 0 ? 0.3 : k === -1 ? 0.22 : 0.11) * (0.75 + 0.35 * S.lamp);
      if (r < 0 || r >= fb.rows) continue;
      for (let c = 0, i = r * cols; c < cols; c++, i++) {
        const d = (c - S.hx) / (S.cols * 0.3);
        fb.light(i, 1, 0.5, 0.42, a / (1 + d * d * 1.6));
      }
    }
  }

  /* ---------- Rings on the ground ---------- */

  const RING = 120, RC = new Float32Array(RING), RS = new Float32Array(RING);
  for (let i = 0; i < RING; i++) { RC[i] = Math.cos(i / RING * TAU); RS[i] = Math.sin(i / RING * TAU); }

  function ripple(S, x, y, size, life, power, c) {
    const q = S.rings[S.ri = (S.ri + 1) % S.rings.length];
    q.x = x; q.y = y; q.size = size; q.life = life; q.k = 1; q.power = power;
    q.r = c ? lerp(1, c[0], 0.45) : 1; q.g = c ? lerp(0.72, c[1], 0.45) : 0.68; q.b = c ? lerp(0.78, c[2], 0.45) : 0.78;
  }

  const G_IN = glyph('('), G_OUT = glyph(')'), G_HI = glyph("'"), G_MID = glyph('-'), G_LO = glyph('_'), G_DOT = glyph('.'), G_FW = glyph('/'), G_BW = glyph('\\');
  function drawRipples(fb, t, S) {
    const { cols, rows } = fb, deep = S.rows - S.hor;
    for (const q of S.rings) {
      if (q.k <= 0) continue;
      const age = 1 - q.k, flat = (0.17 + 0.2 * clamp((q.y - S.hor) / deep, 0, 1)) / S.aspect;
      const turns = q.size > 9 ? 3 : 1;
      for (let w = 0; w < turns; w++) {
        const g = age - w * 0.17;
        if (g <= 0) continue;
        const rx = q.size * (1 - (1 - g) * (1 - g)), ry = rx * flat, a = (1 - g) * Math.min(1, q.k * 1.6) * q.power * (1 - w * 0.22);
        if (a < 0.05) continue;
        const n = clamp(Math.ceil(rx * 5), 6, RING), thin = ry < 0.55;     // less than a row high: one line of text
        for (let k = 0; k < n; k++) {
          const i = (k / n * RING) | 0, y = q.y + RS[i] * ry, r = Math.floor(y), c = Math.round(q.x + RC[i] * rx);
          if (r < S.hor || r >= rows || c < 0 || c >= cols) continue;
          const f = y - r, back = RS[i] < 0, side = Math.abs(RC[i]) > (thin ? 0.8 : 0.93) && rx > 1.4;
          if (thin && back && !side) continue;
          const gi = rx < 1 ? G_DOT : side ? (RC[i] < 0 ? G_IN : G_OUT) : thin ? G_LO : back ? (f < 0.5 ? G_HI : G_MID) : f < 0.5 ? G_MID : G_LO;
          // The far side of a ring faces the heart and shines more
          // and all of it takes on what the ground reflects there
          const i2 = r * cols + c, m = 0.62;
          fb.ink(i2, gi, lerp(q.r, Math.min(1.1, fb.br[i2] * 1.9 + 0.3), m), lerp(q.g, Math.min(1, fb.bg[i2] * 1.9 + 0.2), m), lerp(q.b, Math.min(1.1, fb.bb[i2] * 1.9 + 0.27), m), a * (back ? 1 : 0.7), 0.14);
        }
      }
    }
  }

  /* Swells: the rings of hearts and of the hand are real waves. Their heights
     are added up on a grid of 2 x 3 dots per cell, so where rings cross they
     lift or cancel each other. The surface they bend then shows what the wet
     ground already reflects, a little further up or down: a ring that runs
     through the light of the heart is pink, one below the dark clouds violet. */
  function swell(S, x, y, size, life, power) {
    let q = S.swells[0];
    for (const s of S.swells) { if (s.k <= 0) { q = s; break; } if (s.k < q.k) q = s; }
    q.x = x; q.y = y; q.size = size; q.life = life; q.k = 1; q.power = power; q.lam = clamp(size * 0.3, 3.6, 12);
    q.flat = (0.17 + 0.2 * clamp((y - S.hor) / (S.rows - S.hor), 0, 1)) / S.aspect;       // rows per unit, seen this flat
  }

  function drawSwells(fb, t, S) {
    let live = false;
    for (const q of S.swells) if (q.k > 0) live = true;
    if (!live) return;
    const { cols, hor } = S, deep = fb.rows - hor, w = cols * 2, h = deep * 3, H = S.height;
    H.fill(0);
    for (const q of S.swells) {
      if (q.k <= 0) continue;
      const g = 1 - q.k, R = q.size * (1 - (1 - g) * (1 - g)), lam = q.lam, out = R + lam * 0.5, back = Math.max(0, R - lam * 1.5);
      const A = q.power * Math.min(1, g * 9) * Math.pow(1 - g, 1.15), turn = 512 / lam;
      const y0 = Math.max(0, Math.ceil((q.y - out * q.flat - hor) * 3 - 0.5)), y1 = Math.min(h - 1, Math.floor((q.y + out * q.flat - hor) * 3 - 0.5));
      for (let sy = y0; sy <= y1; sy++) {
        const Y = ((sy + 0.5) / 3 + hor - q.y) / q.flat, yy = Y * Y, span = out * out - yy;
        if (span <= 0) continue;
        const xo = Math.sqrt(span), xi = yy < back * back ? Math.sqrt(back * back - yy) : 0, row = sy * w;
        for (let half = 0; half < 2; half++) {
          const a = half ? q.x + xi : q.x - xo, b = half ? q.x + xo : q.x - xi;
          for (let sx = Math.max(0, Math.ceil(a * 2 - 0.5)), e = Math.min(w - 1, Math.ceil(b * 2 - 0.5) - 1); sx <= e; sx++) {
            const X = (sx + 0.5) / 2 - q.x, u = Math.sqrt(X * X + yy) - R, v = u / lam;
            // One steep crest in front, a trough, and a second one that dies away
            H[row + sx] += SIN[(u * turn + 1664) & 511] * (v > 0 ? 1 - v / 0.5 : 1 + v / 1.5) * A;
          }
        }
      }
    }
    // What the ground shows right now, before it is bent
    const P = S.pool, n = cols * deep, from = hor * cols, src = [fb.br, fb.bg, fb.bb, fb.lr, fb.lg, fb.lb];
    for (let k = 0; k < 6; k++) P[k].set(src[k].subarray(from, from + n));
    const F = S.flash;
    for (let r = 0; r < deep; r++) for (let c = 0, d = from + r * cols, i = r * 3 * w; c < cols; c++, d++, i += 2) {
      const a0 = H[i], a1 = H[i + 1], a2 = H[i + w], a3 = H[i + w + 1], a4 = H[i + w * 2], a5 = H[i + w * 2 + 1];
      const top = Math.max(a0, a1, a2, a3, a4, a5), low = Math.min(a0, a1, a2, a3, a4, a5);
      if (top < 0.05 && low > -0.05) continue;
      const sx = (a1 + a3 + a5 - a0 - a2 - a4) / 3, sy = (a4 + a5 - a0 - a1) / 2;
      const c1 = clamp(c + Math.round(sx * 7), 0, cols - 1), r1 = clamp(r + Math.round(sy * 3.2), 0, deep - 1), j = r1 * cols + c1;
      const up = (a0 + a1 + (a2 + a3) * 0.5) / 3, dn = (a4 + a5 + (a2 + a3) * 0.5) / 3;
      const ku = clamp(1 + up * 1.6, 0.38, 2.5), kl = clamp(1 + dn * 1.6, 0.38, 2.5), lu = Math.max(0, up) * 0.09, ll = Math.max(0, dn) * 0.09;
      const R1 = P[0][j], G1 = P[1][j], B1 = P[2][j], R2 = P[3][j], G2 = P[4][j], B2 = P[5][j];
      fb.br[d] = R1 * ku + lu; fb.bg[d] = G1 * ku + lu * 0.5; fb.bb[d] = B1 * ku + lu; fb.lr[d] = R2 * kl + ll; fb.lg[d] = G2 * kl + ll * 0.5; fb.lb[d] = B2 * kl + ll;
      if (top > 0.1) {
        /* Only the ridge gets a line. Lying: a dash, or a low line, which is
           also the top edge of the row below. Standing: the ends of a ring. */
        const v0 = r > 0 ? H[i - w] + H[i - w + 1] : -1, v1 = a0 + a1, v2 = a2 + a3, v3 = a4 + a5, v4 = r < deep - 1 ? H[i + w * 3] + H[i + w * 3 + 1] : -1;
        const lying = v1 >= v0 && v1 > v2 ? 1 : v2 >= v1 && v2 > v3 ? 2 : v3 >= v2 && v3 > v4 ? 3 : 0;
        const bow = lying === 1 ? 2 * v1 - v0 - v2 : lying === 2 ? 2 * v2 - v1 - v3 : lying ? 2 * v3 - v2 - v4 : 0;
        const west = c > 0 ? H[i + w - 2] + H[i + w - 1] : 0, east = c < cols - 1 ? H[i + w + 2] + H[i + w + 3] : 0, stands = v2 >= west && v2 > east && v2 > 0.2;
        const steep = stands ? 2 * v2 - west - east : 0;
        let g = 0, at = d;
        if (stands && steep > bow * 0.6) {
          const slant = a1 + a4 - a0 - a5;
          g = bow > steep * 0.5 && Math.abs(slant) > 0.12 ? slant > 0 ? G_FW : G_BW : (c > 2 ? H[i + w - 6] : 0) > (c < cols - 3 ? H[i + w + 7] : 0) ? G_IN : G_OUT;
        } else if (lying === 1 && r > 0) { g = G_LO; at = d - cols; }
        else if (lying) g = lying === 3 ? G_LO : G_MID;
        if (g) {
          // The ridge carries the reflected colour, brightened by the sky behind it
          const e = Math.min(1, top * 1.35), l = 0.12 + 0.2 * top + F.k * 0.4;
          fb.ink(at, g, Math.min(1.2, (R1 + R2) * 1.3 + l), Math.min(1.1, (G1 + G2) * 1.3 + l * 0.62), Math.min(1.15, (B1 + B2) * 1.3 + l * 0.86), 0.3 + 0.7 * e, 0.1 + 0.35 * e * e);
          if (at === d) continue;
        }
      }
      if (fb.gl[d]) { const k = low < -0.1 ? 0.55 : 0.85; fb.ia[d] *= k; fb.glow[d] *= k; }
    }
  }

  /* ---------- Splashes ---------- */

  const DROPS = Array.from("·'.°*").map(glyph), SHARDS = Array.from('♥♥♦*•·').map(glyph);

  function mote(S, x, y, vx, vy, life, c, kind) {
    const q = S.motes[S.mi = (S.mi + 1) % S.motes.length];
    q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.k = 1; q.life = life; q.c = c; q.kind = kind; q.seed = S.rand();
    q.floor = y + 0.6;
  }

  const RAINLIT = [1, 0.8, 0.88];

  // A heart bursts: a crown of shards, a flash and rings on the ground
  function burst(S, x, y, w, color, wet) {
    const R = S.rand, n = Math.round(6 + w * 1.5), up = 9 + w * 1.15;
    for (let i = 0; i < n; i++) {
      const a = (i + R()) / n * 2 - 1;
      mote(S, x + a * w * 0.4, y - 0.3, a * (9 + w * 1.7) * (0.6 + R() * 0.7) + S.wind.x * 5, -up * (0.45 + 0.75 * R()) * (1 - Math.abs(a) * 0.45), 0.55 + R() * 0.5, color, i % 3 ? 1 : 2);
    }
    for (let i = 0; i < w; i++) mote(S, x + (R() - 0.5) * w, y, (R() - 0.5) * 34, -(4 + R() * up * 0.7), 0.35 + R() * 0.3, RAINLIT, 0);
    if (wet) {
      if (w < 3) ripple(S, x, y, w * 2.3 + 2, 1.1 + w * 0.09, 1, color);
      else swell(S, x, y, w * 2.5 + 4, 1.5 + w * 0.1, 0.62 + Math.min(0.4, w * 0.03));
    }
    S.lights.push({ x, y, c: color, k: 1, w: w * 1.6 });
    if (S.lights.length > 8) S.lights.shift();
  }

  function stepSplashes(S, dt) {
    for (const q of S.rings) if (q.k > 0) q.k -= dt / q.life;
    for (const q of S.swells) if (q.k > 0) q.k -= dt / q.life;
    for (const q of S.motes) {
      if (q.k <= 0) continue;
      q.k -= dt / q.life;
      q.vy += 46 * S.fine * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.vy > 0 && q.y > q.floor) {
        if (q.kind && q.y > S.hor && q.seed > 0.5) ripple(S, q.x, q.y, 2.5, 0.5, 0.6, q.c);
        q.k = 0;
      }
    }
    for (let i = S.lights.length - 1; i >= 0; i--) { S.lights[i].k -= dt * 2.6; if (S.lights[i].k <= 0) S.lights.splice(i, 1); }
  }

  function drawSplashes(fb, t, S) {
    const cols = fb.cols;
    for (const L of S.lights) {
      const w = L.w * (1.6 - L.k * 0.5), h = w * 0.42;
      for (let r = Math.max(0, Math.floor(L.y - h)); r <= Math.min(fb.rows - 1, L.y + h); r++) for (let c = Math.max(0, Math.floor(L.x - w)); c <= Math.min(cols - 1, L.x + w); c++) {
        const u = (c - L.x) / w, v = (r - L.y) / h, d = 1 - u * u - v * v;
        if (d > 0) fb.light(r * cols + c, L.c[0], L.c[1] * 0.55 + 0.06, L.c[2] * 0.8, d * d * L.k * 0.5);
      }
    }
    for (const q of S.motes) {
      if (q.k <= 0) continue;
      const c = Math.round(q.x), r = Math.round(q.y);
      if (!fb.inside(c, r)) continue;
      const i = r * cols + c, k = 1 - q.k;
      if (q.kind === 0) fb.ink(i, DROPS[Math.min(4, (q.seed * 5) | 0)], q.c[0], q.c[1], q.c[2], q.k * 0.9, 0.15);
      else fb.ink(i, SHARDS[Math.min(5, ((q.kind === 2 ? 0 : 2) + k * 4) | 0)], Math.min(1, q.c[0] + 0.12), q.c[1] * 0.8 + 0.2, q.c[2] * 0.8 + 0.18, Math.min(1, q.k * 1.7), 0.5 * q.k);
    }
  }

  /* ---------- Rain ---------- */

  const RAIN = [
    { n: 430, len: [2, 4],     speed: [34, 46],  a: 0.4, ground: [0.02, 0.2], ease: 2.2 },
    { n: 300, len: [4, 8],     speed: [56, 74],  a: 0.62, ground: [0.2, 0.62], ease: 3.2 },
    { n: 170, len: [8, 15],    speed: [88, 116], a: 0.95, ground: [0.6, 1.15], ease: 4.5 }
  ];
  // Tail to head, by how far the streak leans: upright, slanted, along the diagonal
  const G_UP = Array.from(".':||│").map(glyph), G_MIX = Array.from(".'·::|").map(glyph);
  const G_R = Array.from("`'\\\\╲╲").map(glyph), G_L = Array.from(".,//╱╱").map(glyph);

  function makeRain(S) {
    const R = S.rand, density = clamp(S.cols * S.rows / 23000, 0.35, 1.15);
    return RAIN.map((o, k) => {
      const drops = Array.from({ length: Math.round(o.n * density) }, () => ({ x: R() * S.cols, y: R() * S.rows, l: 0, v: 0, g: 0, s: R() }));
      const layer = { o, k, drops, lean: 0.24 };
      drops.forEach(d => { reset(d, layer, S); d.y = R() * d.g; });
      return layer;
    });
  }
  function reset(d, layer, S) {
    const R = S.rand, o = layer.o;
    d.l = lerp(o.len[0], o.len[1], R()) * S.fine; d.v = lerp(o.speed[0], o.speed[1], R()) * S.fine;
    d.y = -R() * 14; d.x = R() * S.cols; d.g = S.hor + (S.floor - S.hor) * lerp(o.ground[0], o.ground[1], R());
  }

  function stepRain(S, dt) {
    const R = S.rand, card = S.layout.card, dry = card && WOL.letter() > 0.5, P = S.pair;      // while the letter is away it rains right through
    for (const L of S.rain) {
      // Always a slight lean, plus the gust. Near drops answer the wind sooner.
      const want = 0.26 + S.wind.x * 0.52;
      L.lean += (want - L.lean) * damp(L.o.ease, dt);
      const pad = 6 + Math.abs(L.lean) * L.o.len[1], span = S.cols + pad * 2;
      for (const d of L.drops) {
        const y0 = d.y;
        d.y += d.v * dt; d.x += L.lean * d.v * dt;
        if (d.x > S.cols + pad) d.x -= span; else if (d.x < -pad) d.x += span;
        // Some of what falls on the hand bounces off it
        const H = S.hand;
        if (L.k && H.r > 4 && y0 < H.y - 3 && d.y >= H.y - 3 && Math.abs(d.x - H.x) < H.r * 0.8 && R() < 0.6) {
          const side = d.x < H.x ? -1 : 1;
          mote(S, H.x + side * H.r * (0.3 + R() * 0.5), H.y - 2 + R() * 2, side * (10 + R() * 22), -(3 + R() * 9), 0.4, RAINLIT, 0);
        }
        let hit = 0, x = d.x;
        if (d.y >= d.g) hit = 1;
        else if (L.k === 2 && dry && x > card.x0 && x < card.x1 && y0 < card.y0 && d.y >= card.y0) hit = 2;
        else if (L.k === 1 && Math.abs(x - P.ux) < P.uw && y0 < P.uy + 4) {
          const q = (x - P.ux) / P.uw, top = P.uy + q * q * P.uh;
          if (d.y >= top) { hit = 3; d.y = top; }
        }
        if (!hit) continue;
        if (hit === 1) {
          if (L.k === 0 ? R() < 0.25 : R() < 0.8) ripple(S, x, d.g, 1.2 + L.k * 1.9 + R() * 1.5, 0.35 + L.k * 0.16, 0.42 + L.k * 0.16);
          if (L.k && R() < 0.3 + L.k * 0.2) mote(S, x, d.g, (R() - 0.5) * 12, -(5 + R() * 6 * L.k), 0.28, RAINLIT, 0);
        } else {
          const y = hit === 2 ? card.y0 - 0.6 : d.y - 0.5;
          for (let k = 0; k < 2; k++) mote(S, x, y, (R() - 0.5) * 18, -(4 + R() * 9), 0.26, RAINLIT, 0);
        }
        reset(d, L, S);
      }
    }
  }

  /* Where the hand is, the curtain of rain opens: the closer a drop would
     pass, the further it is carried to the side. The gap closes slowly below. */
  function part(S, x, y) {
    const H = S.hand, dy = y - H.y;
    if (dy < -9 || dy > 30) return x;
    const dx = x - H.x;
    if (dx > 34 || dx < -34) return x;
    const g = dy < 0 ? Math.exp(-dy * dy / 14) : Math.exp(-dy * dy / 210), w = H.r * H.r * g;
    return H.x + (dx < 0 ? -1 : 1) * Math.sqrt(dx * dx + w * Math.exp(-dx * dx / 420));
  }

  /* A streak is two things: light painted into the background, spread over two
     columns so any angle comes out smooth, and characters that thicken from
     tail to head. */
  function drawRain(fb, S, L) {
    const { cols, rows, br, bg, bb, lr, lg, lb } = fb, k = L.k, slope = L.lean, steep = Math.abs(slope);
    const hand = S.hand.r > 0.6, shocks = S.shocks, base = L.o.a, soft = k * 0.17;
    const G = steep < 0.3 ? G_UP : steep < 0.72 ? G_MIX : slope > 0 ? G_R : G_L;
    for (const d of L.drops) {
      if (d.s > S.thin) continue;
      const top = Math.max(0, Math.ceil(d.y - d.l)), end = Math.min(rows - 1, Math.floor(Math.min(d.y, d.g)));
      let last = NaN;
      for (let r = top; r <= end; r++) {
        const x1 = d.x - (d.y - r) * slope, x = hand ? part(S, x1, r) : x1;
        const c = Math.round(x), moved = c - last;
        last = c;
        if (c < 0 || c >= cols) continue;
        const i = r * cols + c, q = 1 - (d.y - r) / d.l;
        let lit = r < S.hor ? S.fall[r * 2 * cols + c] : 0.3, more = hand ? Math.min(0.5, Math.abs(x - x1) * 0.05) : 0;
        for (let m = 0; m < shocks.length; m++) {
          const e = Math.abs(Math.hypot(c - S.hx, (r - S.hy) * S.aspect) - shocks[m].r);
          if (e < 11) more += (1 - e / 11) * shocks[m].k;
        }
        lit = Math.min(1, lit * (0.6 + 0.5 * S.lamp) + more * 0.7 + S.flash.k * 0.35);
        const R = 0.72 + 0.28 * lit, Gr = 0.5 + 0.34 * lit, B = 0.8 + 0.08 * lit;
        if (soft) {
          const w = soft * q * q * (0.6 + lit) + more * 0.12;
          for (let half = 0; half < 2; half++) {
            const xs = x + (half - 0.5) * 0.5 * slope, x0 = Math.floor(xs), f = xs - x0;
            for (let m = 0; m < 2; m++) {
              const cc = x0 + m;
              if (cc < 0 || cc >= cols) continue;
              const j = r * cols + cc, a = w * (m ? f : 1 - f);
              if (half) { lr[j] += R * a; lg[j] += Gr * a; lb[j] += B * a; } else { br[j] += R * a; bg[j] += Gr * a; bb[j] += B * a; }
            }
          }
        }
        const a = base * (0.1 + 0.9 * q * q) * (0.62 + 0.5 * lit) + more * 0.25;
        const v = Math.min(5, (q * 5.2 + k * 0.6) | 0);
        const g = moved && steep > 0.3 ? (moved > 0 ? G_R : G_L)[v] : G[v];
        fb.ink(i, g, R, Gr, B, Math.min(1, a), (k === 2 ? 0.18 : 0.04) + lit * 0.12 * k + more * 0.3);
      }
    }
  }

  /* ---------- Falling hearts ---------- */

  function makeHearts(S) {
    const big = S.u;
    return new Particles({
      max: 110, rate: 11 * clamp(S.cols / 230, 0.5, 1.15),
      depth: {
        far:   { weight: 0.36, speed: [7, 11],  size: [1, 2], alpha: [0.6, 0.85], wind: 0.5 },
        mid:   { weight: 0.42, speed: [11, 16], size: [6, 9], alpha: [0.9, 1],    wind: 0.8 },
        close: { weight: 0.22, speed: [16, 23], size: [10, 15],  alpha: [1, 1],      wind: 1.15 }
      },
      spawn(p) {
        const R = S.rand;
        p.color = HEARTS[(R() * HEARTS.length) | 0];
        if (p.depth) p.size *= big;
        p.a = p.vy;                                   // its own falling speed
        p.b = (R() - 0.5) * 7;                        // its own drift
        p.turn = R() * Math.PI; p.roll = (0.7 + R() * 1.3) * (R() < 0.5 ? -1 : 1);
        p.tilt = 0; p.free = 0;
        const q = p.layer === 'far' ? 0.02 + R() * 0.16 : p.layer === 'mid' ? 0.2 + R() * 0.45 : 0.68 + R() * 0.5;
        p.g = S.hor + (S.floor - S.hor) * q;
        // Start upwind, so gusts do not leave one side empty
        p.x = (R() * 1.1 - 0.05) * S.cols - S.wind.x * p.wind * 40;
        p.y = -3 - p.size * 0.6;
      },
      step(p, S, dt) {
        // Air drags the heart towards the wind; it never snaps to it
        const w = S.wind.at(p.x, p.y), flutter = Math.sin(p.age * 1.9 + p.phase);
        const k = p.free > 0 ? 0.9 : 1.5;
        p.vx += (w * 27 * p.wind + p.b + flutter * 5 - p.vx) * damp(k, dt);
        p.vy += (p.a * (1 + 0.16 * flutter - 0.12 * Math.abs(w)) - p.vy) * damp(k, dt);
        p.turn += p.roll * dt * (1 + Math.abs(w) * 0.9);
        p.tilt += (Math.sin(p.age * 1.25 + p.phase) * 0.38 - p.vx * 0.012 - p.tilt) * damp(4, dt);
        if (p.free > 0) p.free -= dt;
        const near = S.pointer.disturb(p, 11 + p.size * 1.1, 420, dt, S.aspect);
        if (near) p.roll += (Math.sign(p.roll) * 5 - p.roll) * near * dt * 4;
        else p.roll += (Math.sign(p.roll) * 1.2 - p.roll) * damp(0.6, dt);
        for (const s of S.shocks) {
          const dx = p.x - S.hx, dy = (p.y - S.hy) * S.aspect, d = Math.hypot(dx, dy) + 1;
          if (Math.abs(d - s.r) < 10) { p.vx += dx / d * 240 * s.k * dt; p.vy += dy / d * 120 * s.k * dt; }
        }
        const foot = p.y + p.size * 0.42 / S.aspect, card = S.layout.card, P = S.pair;
        if (card && p.depth && WOL.letter() > 0.5 && p.vy > 0 && p.x > card.x0 && p.x < card.x1 && foot >= card.y0 && foot - p.vy * dt * 2 < card.y0 + 0.5) {
          burst(S, p.x, card.y0 - 0.4, p.size, p.color, false); return false;
        }
        if (p.depth === 1 && Math.abs(p.x - P.ux) < P.uw && foot > P.uy && foot < P.uy + 4 && p.vy > 0) {
          burst(S, p.x, foot, p.size * 0.8, p.color, false); return false;
        }
        if (foot >= p.g) { 
          if (p.x > -4 && p.x < S.cols + 4) {
            burst(S, p.x, Math.min(p.g, S.rows - 0.6), p.size, p.color, true);
            if (p.depth === 2 && S.t > S.nextDrop) { S.nextDrop = S.t + 2.5 + S.rand() * 6; S.sound('drop', { x: clamp(p.x / S.cols, 0, 1) }); }
          }
          return false;
        }
      },
      draw(fb, p, S) {
        if (p.size < 3) {
          // The farthest are too small for a shape: a lit character and its wake
          const c = Math.round(p.x), r = Math.round(p.y);
          if (!fb.inside(c, r)) return;
          const i = r * fb.cols + c, lit = r < S.hor ? S.fall[r * 2 * fb.cols + c] * 0.5 : 0.2;
          fb.ink(i, HEART, lerp(p.color[0], 1, lit), lerp(p.color[1], 0.45, lit), lerp(p.color[2], 0.6, lit), p.alpha, 0.35, BOLD);
          if (r > 0) fb.ink(i - fb.cols, WAKE, p.color[0], 0.25, p.color[2], p.alpha * 0.5, 0.1);
          return;
        }
        smallHeart(fb, S, p.x, p.y, p.size, facing(p.turn), p.tilt, p.color, p.alpha, 0.16, p.depth === 1 ? 0.1 : 0);
      }
    }, S);
  }
  const HEART = glyph('♥'), WAKE = glyph('·');

  /* ---------- Two people, one umbrella ----------
     The figures and the umbrella come from js/engine/couple.js. */

  function makePair(S) {
    const scale = 31.4 * clamp(S.u, 0.62, 1.2);
    S.couple = WOL.placeCouple(S, { x: S.hx, y: S.pair.foot + 1, scale, pose: 'standing', facing: 'away', outfit: 'rain', hold: 'umbrella', holding: { size: 0.92 },
      lighting: { body: '#4a1746', shade: '#1c0824', rim: '#ff94a0', rimSide: 1, rimPower: 0.95, show: 0.34 } });
  }

  /* Now and then: the cat or the little dog comes to sit under their umbrella, or the dog trots
     along the street and shakes the rain out of his coat */
  function pets(S) {
    const C = S.couple.at, foot = S.pair.foot + 1, wide = S.layout.wide && S.cols > S.rows * 1.5, step = (x, y) => swell(S, x, y, 4 * S.u, 0.9, 0.22);
    const light = { show: 0.72 };
    const mirror = p => ({ y: p.at.y, alpha: 0.5, tint: WET, shift: S.pair.shift });
    return [
      { kind: 'cat', id: 'umbrella', layer: 'pets', beside: [0.9], pup: { first: 'begging', acts: ['sitting', 'begging', 'sitting', 'lying'] }, from: wide ? { x: C.x + 24, y: 'below' } : { x: 'right', y: foot + 0.4 }, at: () => ({ x: C.x + C.scale * 0.42, y: foot + 0.6, scale: C.scale }), gait: 'trotting', first: 'sitting', acts: ['sitting', 'sitting', 'grooming', 'loaf'], faces: ['left', 'front', 'left', 'right'], stay: [35, 70], reflect: mirror, step, light },
      { kind: 'dog', id: 'street', layer: 'pets', beside: [-0.95, 0.85], pair: 0.35, from: { x: 'left', y: wide ? S.rows - 3 : foot + 0.4 }, at: () => ({ x: wide ? C.x - 38 : Math.max(10, C.x - 23), y: wide ? S.rows - 3.4 : foot + 0.4, scale: C.scale * (wide ? 1.14 : 1) }), gait: 'trotting', arrive: p => p.shakeOff(), stay: [25, 50], reflect: mirror, step, light }
    ];
  }

  const LIT_BY_HEART = { body: [0.29, 0.09, 0.275], shade: [0.11, 0.031, 0.141], rim: [1, 0.58, 0.627], power: 0.95 };
  const LIT_BY_STRIKE = { body: [0.5, 0.42, 0.72], shade: [0.24, 0.17, 0.4], rim: [0.93, 0.93, 1] };
  const mix3 = (out, a, b, k) => { for (let i = 0; i < 3; i++) out[i] = a[i] + (b[i] - a[i]) * k; return out; };
  /* For a moment the strike is stronger than the heart: a cold edge on their
     side of it, then the warm one comes back. The two never swap while lit. */
  function lightPair(S) {
    const F = S.flash, P = S.pair, C = S.couple, k = Math.min(1, F.k * 1.25);
    if (Math.abs(k - P.cold) < 0.045 && (k > 0.02 || !P.cold)) return;
    P.cold = k > 0.02 ? k : 0;
    const cold = P.cold > 0.16, L = P.light, U = C.prop;
    mix3(L.body, LIT_BY_HEART.body, LIT_BY_STRIKE.body, P.cold * 0.4); mix3(L.shade, LIT_BY_HEART.shade, LIT_BY_STRIKE.shade, P.cold * 0.4);
    mix3(L.rim, cold ? LIT_BY_STRIKE.rim : LIT_BY_HEART.rim, LIT_BY_STRIKE.rim, 0);
    L.rimSide = cold && F.tip < C.at.x ? -1 : 1;
    L.rimPower = cold ? Math.min(1.5, (P.cold - 0.16) * 2.4) : LIT_BY_HEART.power * (1 - P.cold / 0.16);
    C.light(L);
    // The cloth glows cold too, its edge most of all
    if (U && U.edge) {
      if (!P.cloth) P.cloth = { edge: Array.from(U.edge), stops: Array.from(U.stops) };
      mix3(U.edge, P.cloth.edge, LIT_BY_STRIKE.rim, P.cold * 0.8);
      for (let i = 0; i < 9; i++) U.stops[i] = lerp(P.cloth.stops[i], [1, 0.78, 1][i % 3], P.cold * (i < 3 ? 0.42 : i < 6 ? 0.26 : 0.14));
    }
    C.dirty = true;                                   // repaint now, the flash does not wait
  }

  // Mirror image, torn by the waves. The rings run over it and bend it further
  function drawMirror(fb, t, S) { S.couple.reflect(fb, { y: S.pair.foot + 1, alpha: 0.72, tint: WET, shift: S.pair.shift }); }
  function drawPair(fb, t, S) { S.couple.draw(fb); drawSighs(fb, S); }
  const WET = [0.6, 0.6, 0.62];

  /* Their life besides the rig's own breathing and glances. Every wait is
     random, a gust or a thunderclap brings them closer, and a click makes them
     kiss. While they kiss nothing else reaches them. */
  function stepPair(S, dt) {
    const C = S.couple, D = S.duo, R = S.rand, w = S.wind.x, U = D.umbrella;
    /* The umbrella is a weight on a spring. A gust first carries it along,
       then he turns it into the wind, a little too far, and it settles. */
    const want = 0.04 - clamp(w, -1.5, 1.5) * 0.2, pull = dt > 0 ? clamp((w - U.wind) / dt, -4, 4) : 0;
    U.wind = w;
    U.v += ((want - U.a) * 27 - U.v * 3.3 + pull * 1.9 + Math.abs(w) * 0.9 * Noise.noise2(S.t * 2.7, 31)) * dt;
    U.a = clamp(U.a + U.v * dt, -0.42, 0.42);
    if (C.prop) C.prop.tilt = C.lean = U.a;

    if (D.kiss) { if (C.busy) return; D.kiss = false; D.pose = 'standing'; D.next = 7 + R() * 12; C.look('out'); }
    const blow = Math.abs(w), F = S.flash;
    D.windy = clamp(D.windy + (blow > 1 ? dt : -dt * 0.7), 0, 1);
    const scared = F.boom >= 0 && F.boom < 0.5 && F.power > 0.6 && D.boom !== F.power;
    if (scared) D.boom = F.power;
    if (D.gaze > 0 && (D.gaze -= dt) <= 0) C.look('out');
    if (C.busy) return;
    if (D.pose !== 'leaning-together' && (D.windy > 0.3 || scared && R() < 0.75)) {
      C.pose('leaning-together', { seconds: scared ? 0.9 : 1.2 }); D.pose = 'leaning-together'; D.stay = 1.6 + R() * 2.4; D.shelter = true;
    } else if (D.shelter) {
      // They let go of each other only after it has been quiet for a while
      D.stay = blow > 0.7 ? Math.max(D.stay, 1.2) : D.stay - dt;
      if (D.stay <= 0) { C.pose('standing', { seconds: 1.8 }); D.pose = 'standing'; D.shelter = false; D.next = 8 + R() * 14; }
    } else if ((D.next -= dt) <= 0) {
      const q = R();
      if (D.pose !== 'standing') { C.pose('standing', { seconds: 1.9 }); D.pose = 'standing'; D.next = 9 + R() * 18; }
      else if (q < 0.4) { C.pose('arm-around', { seconds: 1.9, look: R() < 0.5 ? 'up' : 'out' }); D.pose = 'arm-around'; D.next = 7 + R() * 9; }
      else if (q < 0.65) { C.pose('leaning-together', { seconds: 2 }); D.pose = 'leaning-together'; D.next = 6 + R() * 8; }
      else { C.look(q < 0.85 ? 'up' : 'each'); D.gaze = 2.5 + R() * 3; D.next = 8 + R() * 12; }
    }
  }

  function kiss(S) {
    const C = S.couple, D = S.duo, R = S.rand;
    if (D.kiss) return;
    D.kiss = true; D.shelter = false; D.gaze = 0;
    C.pose('kiss', { then: [() => {
      const h = C.anchor('heads');
      S.sound('kiss', { x: clamp(h.x / S.cols, 0, 1) });
      beat(S, 1.5);                                   // the big heart feels it
      for (let i = 0; i < 5; i++) S.sighs.push({ x: h.x + (R() - 0.5) * 5, y: h.y - 1, k: 1, wait: i * 0.24 + R() * 0.16, side: (i % 2 ? 1 : -1) * (1 + R()), size: (3.4 + R() * 1.8) * Math.max(0.8, S.u), seed: R() * 9, color: HEARTS[(R() * HEARTS.length) | 0] });
      swell(S, C.at.x, S.pair.foot + 0.8, 20 * S.u, 2.2, 0.55);
    }, 1.5 + R() * 0.6, ['standing', { seconds: 1.8, look: 'each' }], 0.7] });
  }

  // Small hearts that float up from a kiss, out from under the umbrella
  function stepSighs(S, dt) {
    for (let i = S.sighs.length - 1; i >= 0; i--) {
      const q = S.sighs[i];
      if (q.wait > 0) { q.wait -= dt; continue; }
      q.k -= dt / 2.6; q.y -= (4.2 + 2 * (1 - q.k)) * dt; q.x += (q.side * 7 * q.k + S.wind.x * 6 * (1 - q.k) + Math.sin(S.t * 2.4 + q.seed) * 2) * dt;
      if (q.k <= 0) S.sighs.splice(i, 1);
    }
  }
  function drawSighs(fb, S) {
    for (const q of S.sighs) if (q.wait <= 0) smallHeart(fb, S, q.x, q.y, q.size * (0.55 + 0.45 * smooth(1, 0.8, q.k)), facing(0.35 * Math.sin(S.t * 1.8 + q.seed)), 0.25 * Math.sin(S.t * 1.3 + q.seed), q.color, smooth(0, 0.35, q.k), 0.4);
  }

  // Is this point on the giant heart? Read from its own outline
  function onHeart(S, x, y) {
    const m = S.mapsL[0], k = m.s / S.hr, sx = Math.floor(((x - S.hx) * k + m.cx) * 2), sy = Math.floor(((y - S.hy) * S.aspect * k + m.cy) / S.aspect * 3);
    return sx >= 0 && sy >= 0 && sx < m.w && sy < m.h && m.a[sy * m.w + sx] > 0;
  }

  /* ---------- Theme ---------- */

  const TRAIL = Array.from('♥♥♥♡·').map(glyph);
  const FAR = ['far'], MID = ['mid'], CLOSE = ['close'];

  const theme = {
    accent: '#ff66a3',
    wind: 'rain',
    grade: { bloom: 1.05, vignette: 0.5, gain: 1.04, smooth: 0.7, grain: 0.02, glassTint: [0.075, 0.035, 0.085] },
    trail: { glyphs: '♥♥♥♡·', colors: HEARTS, life: [0.7, 1.5], rate: 0.5, gravity: 5, drift: 9, spread: 2.4, glow: 0.9,
      draw(fb, m, k, S) {
        const e = Math.min(1, k * 1.8);
        if (m.seed < 0.2) { smallHeart(fb, S, m.x, m.y, (3 + 4.5 * Math.sqrt(k)) * Math.max(0.75, S.u), facing(m.seed * 40 + k * 2.4), (m.seed - 0.1) * 6, m.c, e, 0.35, 0, FRONT); return; }
        const c = Math.round(m.x), r = Math.round(m.y);
        if (fb.inside(c, r)) fb.ink(r * fb.cols + c, TRAIL[Math.min(4, ((1 - k) * 5) | 0)], m.c[0], m.c[1] + 0.12, m.c[2] + 0.08, e, k, FRONT);
      }
    },

    setup(S) {
      S.beats = [{ t: 0.2, power: 1 }, { t: 9, power: 0 }];
      S.nextBeat = REST; S.thump = 0; S.glow = 0.5; S.lamp = 1;
      S.shocks = []; S.lights = [];
      S.flash = { on: false, kind: '', t: 0, k: 0, core: 0, x: 0, y: 0, r: 30, tip: 0, lead: 0.2, strokes: new Float32Array(6), segs: new Float32Array(6 * 900), n: 0, struck: false,
        next: S.options && S.options.now ? 0.6 + S.rand() : 12 + S.rand() * 16, boom: 9, delay: 1, power: 1 };
      S.jolt = 0;
      S.hand = { x: -99, y: -99, r: 0 };
      S.scroll = S.rand() * 400; S.drift = 0;
      S.rings = Array.from({ length: 150 }, () => ({ k: 0 })); S.ri = 0;
      S.swells = Array.from({ length: 30 }, () => ({ k: 0 })); S.wake = 0; S.linger0 = 8; S.linger = 1;
      S.motes = Array.from({ length: 420 }, () => ({ k: 0 })); S.mi = 0;
      S.hero = heroMesh();
      S.heroOut = { ramp: 'standard', alpha: 1, fill: 0.7, ink: 1.36, glow: 0.4, density: 1 };
      S.mapsL = heartMaps(S, 26); S.mapsS = heartMaps(S, 10);
      S.tiny = new SubBuffer(26, 16, S.atlas);
      S.sheet = cloudSheet(Math.round(Math.max(S.cols * 1.35, 180)), S.rows * 2, 62 * clamp(S.cols / 275, 0.6, 1.2), 77, S.cols + 2);
      S.pair = { foot: 0, off: 7, shift: null, ux: 0, uy: 0, uw: 1, uh: 1, cold: 0, cloth: null, light: { body: [0, 0, 0], shade: [0, 0, 0], rim: [0, 0, 0], rimSide: 1, rimPower: 0.95 } };
      S.duo = { kiss: false, pose: 'standing', shelter: false, stay: 0, windy: 0, gaze: 0, next: 9 + S.rand() * 12, boom: 0, umbrella: { a: 0.04, v: 0, wind: 0 } };
      S.sighs = []; S.nextDrop = 0;
      place(S);
      if (S.pov) S.pov.people(S);
      else { makePair(S); seat(S); S.pets = WOL.cameos(S, pets); }
      S.rain = makeRain(S);
      S.hearts = S.pov ? S.pov.hearts : makeHearts(S);
      // Start in the middle of the storm: spread hearts over the whole fall
      for (let i = 0; i < 46 * clamp(S.cols / 230, 0.5, 1.1); i++) { const p = S.hearts.spawn(); if (p) { p.x = S.rand() * S.cols; p.y = S.rand() * (p.g - 8); } }
    },

    update(S) {
      const dt = S.dt, L = S.layout;
      // The card can appear or move after the start
      const wide = L.wide && S.cols > S.rows * 1.5, below = L.card ? L.card.y0 - 1 : S.rows * 0.5;
      if (`${wide} ${wide ? 0 : below}` !== S.sig) place(S);
      if (!S.pov) S.tx = L.focus.x + (wide ? S.cols * 0.012 : 0);
      S.glide += (S.tx - S.glide) * (S.t < 0.4 ? 1 : damp(1.8, dt));
      if (Math.abs(S.glide - S.hx) > 1) { S.hx = S.glide; aim(S); }
      else if (Math.abs(S.hx - S.hills.at) > 5 && Math.abs(S.glide - S.tx) < 1) bakeHills(S);

      for (const b of S.beats) b.t += dt;
      S.nextBeat -= dt;
      if (S.nextBeat <= 0) beat(S, 1 + S.music.bass * 0.35);
      const p = pulseAt(S.beats[0].t) * S.beats[0].power + pulseAt(S.beats[1].t) * S.beats[1].power * 0.6;
      S.thump += (p - S.thump) * damp(38, dt);
      S.glow += (Math.min(1.5, p + S.music.level * 0.25) - S.glow) * damp(p > S.glow ? 22 : 4.5, dt);
      S.lamp = 0.8 + 0.5 * S.glow + 0.3 * S.flash.k;

      S.scroll -= (1.1 + S.wind.x * 4.2) * dt;
      S.drift += (0.8 + S.wind.x * 7) * dt;
      for (let i = S.shocks.length - 1; i >= 0; i--) {
        const s = S.shocks[i]; s.t += dt;
        s.r = S.hr * 0.7 + 175 * (1 - Math.exp(-s.t * 1.15)); s.k = Math.pow(Math.max(0, 1 - s.t / 1.9), 1.5);
        if (s.k <= 0) S.shocks.splice(i, 1);
      }

      // The hand eases after the cursor and fades when it has been still for long
      const H = S.hand, q = S.pointer, want = q.active ? (q.idle > 6 ? 6 : 15) * Math.max(0.7, S.u) : 0;
      H.r += (want - H.r) * damp(want > H.r ? 5 : 2.2, dt);
      if (q.active) {
        if (H.x < -50) { H.x = q.x; H.y = q.y; }
        H.x += (q.x - H.x) * damp(13, dt); H.y += (q.y - H.y) * damp(13, dt);
      } else if (H.r < 0.3) H.x = -99;

      stepStorm(S, dt);

      // A hand close to the ground draws a wake; resting there it stirs now and then
      if (q.active && q.y > S.hor - 1.5 && q.y < S.rows) {
        const y = Math.max(q.y, S.hor + 0.8);
        S.wake += q.speed * dt; S.linger -= dt;
        if (S.wake > S.linger0) {
          S.wake = 0; S.linger0 = 7 + S.rand() * 7;
          swell(S, q.x + (S.rand() - 0.5) * 2, y, (9 + Math.min(16, q.speed * 0.13)) * (0.8 + 0.4 * S.rand()), 1.3 + S.rand() * 0.5, 0.5 + Math.min(0.3, q.speed * 0.003));
        } else if (S.linger < 0 && q.idle < 5) { S.linger = 0.9 + S.rand() * 1.3; swell(S, q.x, y, 8 + S.rand() * 5, 1.5, 0.45); }
      }

      if (S.pov) S.pov.update(S, dt);
      else {
        seat(S);
        stepPair(S, dt); stepSighs(S, dt);
        lightPair(S);
        S.couple.update(dt);
        if (S.pets) S.pets.update(dt);

        stepBow(S, dt);
      }
      stepRain(S, dt);
      S.hearts.update(dt);
      stepSplashes(S, dt);
    },

    // The cursor becomes a hand over the two of them and over the giant heart
    hot(S, x, y) { return S.pets && S.pets.hot(x, y) || S.couple.hit(x, y) ? !S.duo.kiss : onHeart(S, x, y); },

    // The heart answers a click with one strong beat, and the click itself blooms
    click(S, x, y) {
      if (S.pets && S.pets.click(x, y)) return;
      if (S.couple.hit(x, y)) { kiss(S); return; }
      if (onHeart(S, x, y)) S.note(x, y);              // it also keeps a love note
      if (y > S.hor + 0.5) swell(S, x, y, 26 * S.u, 2, 0.8);
      beat(S, 1.7);
      S.shocks.push({ t: 0, r: 0, k: 1 });
      if (S.shocks.length > 3) S.shocks.shift();
      S.jolt = 3.5;
      const n = 14, R = S.rand;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + R() * 0.2, v = 42 + R() * 10;
        S.hearts.spawn({ layer: 'mid', x: x + Math.cos(a) * 3, y: y + Math.sin(a) * 1.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v / S.aspect, size: (5 + R() * 2.5) * S.u, free: 1, a: 9 + R() * 5 });
      }
      for (let i = 0; i < 16; i++) mote(S, x, y, (R() - 0.5) * 50, (R() - 0.6) * 26, 0.5, RAINLIT, 0);
    },

    layers: [
      { name: 'sky', draw: drawSky },
      { name: 'moonbow', draw(fb, t, S) { S.bow.draw(fb); }, when: S => S.bow && S.bow.on },
      { name: 'heart', draw: drawHero },
      { name: 'veil', draw: drawVeil },
      { name: 'pulse', draw: drawPulse },
      { name: 'bolt', draw: drawBolt },
      { name: 'hills', draw: drawHills },
      { name: 'water', draw(fb, t, S) { drawWater(fb, t, S); if (S.flash.k > 0.01) drawGlare(fb, S); } },
      { name: 'shore', draw: drawShore },
      { name: 'mirror', draw: drawMirror },
      { name: 'ripples', draw(fb, t, S) { drawRipples(fb, t, S); drawSwells(fb, t, S); } },
      { name: 'pier', draw(fb, t, S) { WOL.LluviaPier.draw(fb, S); }, when: S => !!WOL.LluviaPier && WOL.LluviaPier.on(S) },       // js/game/lluvia/pier.js
      { name: 'far rain', draw(fb, t, S) { S.hearts.draw(fb, FAR); drawRain(fb, S, S.rain[0]); } },
      { name: 'rain', draw(fb, t, S) { drawRain(fb, S, S.rain[1]); S.hearts.draw(fb, MID); } },
      { name: 'couple', draw: drawPair },
      { name: 'pets', draw(fb, t, S) { S.pets.draw(fb, 'pets'); if (WOL.LluviaPier && WOL.LluviaPier.on(S)) WOL.LluviaPier.draw(fb, S, true); } },
      { name: 'near', draw(fb, t, S) { S.hearts.draw(fb, CLOSE); drawRain(fb, S, S.rain[2]); } },
      { name: 'splashes', draw: drawSplashes }
    ]
  };
  WOL.defineTheme('heart-rain', theme);
  WOL.HeartRain = { theme, smallHeart, facing, ripple, swell, mote, beat };       // for the song of the rain (js/game/lluvia/)
})();
