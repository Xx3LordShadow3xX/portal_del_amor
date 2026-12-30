/* ========================================
   POTTERY / TURNING
   The clay on the wheel as she sees it: from a little above, wet, turning, in letters as fine as those of the
   kitchen. Calculated anew in every frame from the outline of the clay (clay.js), because every frame it is another one.

     const T = WOL.ClayView({ unit, cell })     unit: how many real pixels 1 is; cell: how wide a letter
     T.paint(C, look)                           C: the clay, look: { clay: [dark, main, light], head, shine, bare: only the wheel, touch, runs }
                                                touch: { x, y: where on the canvas, k: how firmly 0..1, h: at which height of the clay, or null,
                                                up: does it climb }: a dent that goes round, a roll of clay above it, wet shine at the very place
                                                runs: [{ a, y, l, v }] slip that runs down: which side, from where, how long, how much of it
     T.can, T.cx, T.cy                          the canvas, and where the middle of the wheel is on it
     T.at(x, y, z)                              where a point is on that canvas: x right, y up, z towards her
     T.pick(x, y)                               what is painted there: { u: how far round 0..1, v: how high along the outline 0..1, inn } or null
     T.plain()                                  the last picture without letters
     T.HEAD                                     how wide the wheel is

   What has been painted or glazed: look.skin = { w, h, px: its colours, gl: how much each point shines 0..255, hi: how high it
   stands, for stamps and carving, inn: the colour inside, ing: how much it shines there }. w goes round, h from the foot to the rim.
     look.lid = { C, y, x, skin }     another turned thing on top       look.parts = [{ a, pts: [[x, y, z, r], ..] }]  handles, spouts, ears, as
     rows of balls: x away from the pot on the side a, y up, z along it      look.heat = { k, c }  it glows      look.nowheel   no wheel under it
   C.flip: it stands on its head (the skin is that of the pot as it stands). C may have its own C.lump (256 round, 64 up) and C.cap ([[r, y], ..]: how it is closed above, in place of a dome).

   Not too smooth: it is drawn, not photographed. T.tone: how many steps of light there are, and how much the letters stand out.

   Every half letter is one point of the clay: which ring, which side, which way it faces. What turns with it (the
   spiral of her fingers, streaks of slip, a wobble) is found by its angle and C.spin.
   ======================================== */

(function (root) {
  const WOL = root.WOL, { clamp, lerp, smooth, Noise } = WOL, { sqrt, abs, max, min, exp, cos, sin, PI, floor, ceil, pow } = Math, TAU = PI * 2;
  const TILT = 0.47, ct = cos(TILT), st = sin(TILT), HEAD = 2.22, EDGE = 0.17, WIDE = 2.9, TALL = 4.5;
  const unit = v => { const l = Math.hypot(...v); return v.map(a => a / l); }, KEY = unit([-0.62, 0.62, 0.5]), SUN = unit([0.8, 0.22, -0.52]), HALF = unit([KEY[0], KEY[1] + st, KEY[2] + ct]), hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  // Streaks that lie along the turn: 256 round, 64 up
  const SLIP = (() => { const o = new Float32Array(256 * 64); for (let v = 0; v < 64; v++) for (let u = 0; u < 256; u++) { const a = u / 256 * TAU; o[v * 256 + u] = 0.6 * Noise.noise3(cos(a) * 1.5, sin(a) * 1.5, v * 0.55) + 0.4 * Noise.noise3(cos(a) * 5 + 9, sin(a) * 5, v * 0.9); } return o; })();
  const WAVE = Float32Array.from({ length: 512 }, (_, i) => cos(i / 512 * TAU));
  // How uneven a lump is before it is centred: 256 round, one row for each ring
  const LUMPS = (() => { const o = new Float32Array(256 * 64); for (let v = 0; v < 64; v++) for (let u = 0; u < 256; u++) { const a = u / 256 * TAU, y = v * 0.026; o[v * 256 + u] = 0.07 * Noise.noise3(cos(a) * 1.3, sin(a) * 1.3, y * 1.4) + 0.035 * Noise.noise3(cos(a) * 3 + 5, sin(a) * 3, y * 3); } return o; })();
  const ATLAS = {}, atlasOf = cw => ATLAS[cw] || (ATLAS[cw] = (() => { const a = new WOL.GlyphAtlas(cw, cw * 2), w = cw * 16, px = a.canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, cw * 32).data; a.ink = new Uint8Array(w * cw * 32); for (let i = 0; i < a.ink.length; i++) a.ink[i] = Math.round(px[i * 4 + 3] / 255 * 3); return a; })());

  WOL.ClayTone = { steps: 11, between: 0.65, ink: 1.29, own: 0.28, ring: 1 };
  WOL.ClayView = function (o) {
    const U = o.unit, cw = o.cell, ch = cw * 2, q = cw / 2, T = { HEAD, TILT, unit: U, tone: WOL.ClayTone }, A = atlasOf(cw), RING = () => T.tone.ring ? max(0.1, 2 * ch / (U * ct)) : 0.105;
    const W = ceil(WIDE * 2 * U / cw) * cw, up = ceil((TALL * ct + 0.9) * U / ch) * ch, H = up + ceil((HEAD * st + EDGE + 0.1) * U / ch) * ch, cols = W / cw, rows = H / ch, sw = cols * 2, sh = rows * 4, n = sw * sh, cx = T.cx = W / 2, cy = T.cy = up;
    const can = T.can = document.createElement('canvas'); can.width = W; can.height = H; const g = can.getContext('2d', { willReadFrequently: true }), img = g.createImageData(W, H), px = new Uint32Array(img.data.buffer);
    const F = () => new Float32Array(n), D = F(), J = F(), Z = F(), R = F(), G = F(), B = F(), on = new Uint8Array(n), M = 130, line = () => ({ r: new Float64Array(M), y: new Float64Array(M), nr: new Float64Array(M), ny: new Float64Array(M), g: new Float64Array(M), s: new Float64Array(M), dark: new Float64Array(M), ex: new Float64Array(M), ez: new Float64Array(M), n: 0, N: 0 }), P = line(); let P2 = null, NX = null, NY = null, NZ = null;
    const sx = Uint16Array.from({ length: cw }, (_, x) => x * 2 >= cw ? 1 : 0), sy = Uint16Array.from({ length: ch }, (_, y) => min(3, y * 4 / ch | 0));
    T.at = (x, y, z) => ({ x: cx + x * U, y: cy - (y * ct - (z || 0) * st) * U });

    /* ---------- The outline as one line: up the outside, over the rim, down the inside ---------- */

    const OX = new Float64Array(64), OY = new Float64Array(64), IX = new Float64Array(64); let slipY = -9, slipK = 0;
    function outline(C, touch, P, lift) {
      const q0 = C.shape(), s = { ox: OX, oy: OY, ix: IX, iy: q0.iy, top: q0.top }, N = C.N, open = C.floor > 0 || C.open > 0; let k = 0, len = 0; const put = (r, y, nr, ny, gr, dark) => { if (k) len += Math.hypot(r - P.r[k - 1], y + lift - P.y[k - 1]); P.r[k] = r; P.y[k] = y + lift; const l = Math.hypot(nr, ny) || 1; P.nr[k] = nr / l; P.ny[k] = ny / l; P.g[k] = gr; P.s[k] = len; P.dark[k] = dark; k++; };
      P.N = N; const top = s.top; OX.set(q0.ox); OY.set(q0.oy); IX.set(q0.ix); slipK = 0;
      // Where it is touched the wall gives way a little, all the way round; what is pushed up stands above it as a roll
      if (touch && touch.h !== null && touch.k > 0.02) { slipY = touch.h; slipK = touch.k; const up = touch.up || 0; for (let i = 0; i < N; i++) { const d = q0.y[i] - touch.h, a = d / 0.105, b = (d - 0.2) / 0.11, e = (d + 0.19) / 0.12, v = touch.k * (-0.085 * exp(-a * a) + (0.022 + 0.055 * up) * exp(-b * b) + 0.014 * exp(-e * e)); OX[i] += v; if (open && i >= C.floor) IX[i] = max(0, IX[i] - v * 0.6 * up); } }
      put(s.ox[0], 0, 1, 0, C.g[0], 1); for (let i = 0; i < N; i++) { const a = max(0, i - 1), b = min(N - 1, i + 1), dr = s.ox[b] - s.ox[a], dy = s.oy[b] - s.oy[a]; put(s.ox[i], s.oy[i], dy, -dr, C.g[i], 1); }
      const e = N - 1; if (!open && C.cap) { for (let i = 0; i < C.cap.length; i++) { const p = C.cap[i], a = C.cap[max(0, i - 1)], b = C.cap[min(C.cap.length - 1, i + 1)]; put(p[0], p[1], b[1] - a[1], a[0] - b[0] || 0.01, 0.3, p[2] === undefined ? 1 : p[2]); } P.n = k; return; }
      if (!open) { const r = s.ox[e], y = s.oy[e]; for (let i = 1; i <= 6; i++) { const f = i / 6; put(r * (1 - f), y + 0.05 * Math.sin(f * PI / 2), 1 - f, 1.2 + f * 6, 0.35 * (1 - f), 1); } P.n = k; return; }
      // The rim is round, whatever she has done to it
      const mx = (s.ox[e] + s.ix[e]) / 2, my = (s.oy[e] + s.iy[e]) / 2, hx = (s.ox[e] - s.ix[e]) / 2, hy = (s.oy[e] - s.iy[e]) / 2, h = Math.hypot(hx, hy) || 0.01, tx = -hy, ty = hx; for (let i = 1; i < 8; i++) { const a = i / 8 * PI, c = cos(a), d = sin(a); put(mx + hx * c + tx * d, my + hy * c + ty * d, hx * c + tx * d, hy * c + ty * d, C.g[e] * 0.3, 1); } void h;
      const mouth = max(0.12, s.ix[e]); for (let i = e; i >= C.floor; i--) { const a = max(C.floor, i - 1), b = min(e, i + 1), dr = s.ix[b] - s.ix[a], dy = s.iy[b] - s.iy[a], deep = max(0, top - s.iy[i]) / mouth; put(s.ix[i], s.iy[i], -dy, dr, C.g[i] * 0.8, 0.9 / (1 + 0.62 * deep + 0.34 * deep * deep)); }
      const r = P.r[k - 1], y = P.y[k - 1] - lift, deep = (top - C.deep) / mouth, d = 0.92 / (1 + 0.62 * deep + 0.34 * deep * deep); for (let i = 1; i <= 7; i++) { const f = i / 7; put(r * (1 - f), lerp(y, C.deep, smooth(0, 0.3, f)), -0.6 * (1 - f) * (1 - f), 1, 0.4, d * (0.86 + 0.14 * f) * (C.hole && r * (1 - f) < 0.2 ? 0.06 : 1)); } P.n = k;
    }

    /* ---------- One frame ---------- */

    let box = [0, 0, sw, sh], old = null, now = null;
    // One turned thing into the points: for each column where its outline is, on the near side and on the far one
    function raster(P, C, tag, spin, cu, cv, k, wide) {
      const n = P.n, { ex, ez } = P, Pr = P.r, Py = P.y, outer = P.N, rough = C.rough || 0, bumpy = rough > 0.02, L = C.lump || LUMPS, c0 = max(0, floor(cu - wide * k)), c1 = min(sw, ceil(cu + wide * k)); for (let c = c0; c < c1; c++) {
          const x = (c + 0.5 - cu) / k; for (let sg = 1; sg >= -1; sg -= 2) {
            let pr = 0, pv = 0, pd = 0, pz = 0, ok = false, had = false; for (let i = sg < 0 ? outer : 0; i < n; i++) {   // the far side of the outside is never to be seen
              const dx = x - ex[i], ax = abs(dx); const h0 = Py[i]; let r = Pr[i]; if (bumpy && r > 0.05 && r > ax * 0.8) { const a = Math.atan2(sg * sqrt(max(0, r * r - dx * dx)), dx) + spin; r *= 1 + rough * L[(i < 64 ? i : 63) * 256 + (a * 256 / TAU & 255)]; }
              const inn = r > ax; let z = 0, v, d; if (inn) z = sg * sqrt(r * r - dx * dx); z += ez[i]; v = cv - (h0 * ct - z * st) * k; d = z * ct + h0 * st;
              if (had && (inn || ok)) {
                let ja = i - 1, jb = i, va = pv, vb = v, da = pd, db = d, za = pz, zb = z; if (!ok || !inn) { const f = clamp((ax - pr) / (r - pr || 1e-6), 0, 1), jm = i - 1 + f, zm = lerp(ez[i - 1], ez[i], f), ym = lerp(P.y[i - 1], P.y[i], f), vm = cv - (ym * ct - zm * st) * k, dm = zm * ct + ym * st; if (!ok) { ja = jm; va = vm; da = dm; za = zm; } else { jb = jm; vb = vm; db = dm; zb = zm; } }
                const lo = va < vb ? va : vb, hi = va < vb ? vb : va, l = vb - va; let a = ceil(lo - 0.5), b = ceil(hi - 0.5) - 1; if (a < 0) a = 0; if (b > sh - 1) b = sh - 1; for (let s = a; s <= b; s++) { const f = (s + 0.5 - va) / l, d1 = da + (db - da) * f, m = s * sw + c; if (d1 > D[m]) { D[m] = d1; J[m] = ja + (jb - ja) * f; Z[m] = za + (zb - za) * f; on[m] = tag; } }
              }
              pr = r; pv = v; pd = d; pz = z; ok = inn; had = true;
            }
          }
        }
    }
    // Handles and the like: balls close together, each with the way it faces
    function balls(list, spin, cu, cv, k) {
      if (!NX) { NX = F(); NY = F(); NZ = F(); } list.forEach((p, i) => { const a = p.a - spin, ca = cos(a), sa = sin(a), l = p.pts; for (let j = 0; j < l.length; j++) { const q0 = l[j], q1 = l[min(l.length - 1, j + 1)], gap = Math.hypot(q1[0] - q0[0], q1[1] - q0[1], (q1[2] || 0) - (q0[2] || 0)), n = max(1, ceil(gap * k / 1.6)); for (let e = 0; e < n; e++) {
        const f = e / n, X = lerp(q0[0], q1[0], f), Y = lerp(q0[1], q1[1], f), Q = lerp(q0[2] || 0, q1[2] || 0, f), r = lerp(q0[3], q1[3], f), x = X * ca - Q * sa, z = X * sa + Q * ca, U0 = cu + x * k, V0 = cv - (Y * ct - z * st) * k, R0 = r * k, d0 = z * ct + Y * st;
        for (let r1 = max(0, ceil(V0 - R0 - 0.5)); r1 <= min(sh - 1, V0 + R0 - 0.5); r1++) for (let c = max(0, ceil(U0 - R0 - 0.5)); c <= min(sw - 1, U0 + R0 - 0.5); c++) { const dx = (c + 0.5 - U0) / R0, dy = -(r1 + 0.5 - V0) / R0, dd = 1 - dx * dx - dy * dy; if (dd <= 0) continue; const dz = sqrt(dd), d = d0 + dz * r, m = r1 * sw + c; if (d <= D[m]) continue; D[m] = d; on[m] = 3 + i; NX[m] = dx; NY[m] = dy * ct + dz * st; NZ[m] = -dy * st + dz * ct; J[m] = Y; Z[m] = f + j; }
      } } });
    }
    T.pick = function (x, y) { if (!now) return null; const c = floor(x / q), r = floor(y / q), m = r * sw + c; if (c < 0 || r < 0 || c >= sw || r >= sh || on[m] !== 1) return null; const { cu, k, spin } = now, j = J[m], i = min(P.n - 2, j | 0), f = j - i, rr = max(0.02, lerp(P.r[i], P.r[i + 1], f)), cs = clamp(((c + 0.5 - cu) / k - lerp(P.ex[i], P.ex[i + 1], f)) / rr, -1, 1), sn = (Z[m] < 0 ? -1 : 1) * sqrt(1 - cs * cs), u = (Math.atan2(sn, cs) + spin) / TAU; return { u: u - floor(u), v: now.flip ? 1 - clamp(j / P.N, 0, 1) : clamp(j / P.N, 0, 1), inn: j > P.N + 5, y: lerp(P.y[i], P.y[i + 1], f) }; };
    T.paint = function (C, look) {
      const spin = C.spin, ca = cos(spin), sa = sin(spin), cu = cx / q, cv = cy / q, k = U / q, tone = look.clay.map(hex), wet = look.shine === undefined ? 0.8 : look.shine; let y0 = floor(cv - HEAD * st * k) - 1, x0 = floor(cu - HEAD * k) - 1, x1 = ceil(cu + HEAD * k) + 1;
      if (!look.bare) {
        outline(C, look.touch, P, look.lift || 0); const n = P.n, top = C.h, wob = C.wob || 0, wide = max(...P.r.subarray(0, n)) + wob + 0.1; let side = wide, high = top + 0.1; if (look.lid) { P2 = P2 || line(); outline(look.lid.C, null, P2, look.lid.y); side = max(side, ...P2.r.subarray(0, P2.n)); high = max(high, look.lid.y + look.lid.C.h + 0.1); P2.ex.fill(look.lid.x || 0); P2.ez.fill(0); side += abs(look.lid.x || 0); } for (const p of look.parts || []) for (const w of p.pts) { side = max(side, Math.hypot(w[0], w[2] || 0) + w[3]); high = max(high, w[1] + w[3]); }
        x0 = max(0, min(look.nowheel ? 1e9 : x0, floor(cu - side * k) - 1)); x1 = min(sw, max(look.nowheel ? 0 : x1, ceil(cu + side * k) + 1)); y0 = max(0, min(look.nowheel ? 1e9 : y0, floor(cv - (high + (look.lift || 0)) * ct * k - (side + 0.1) * st * k)));
        fresh(x0, x1, y0); for (let i = 0; i < n; i++) { const f = wob * (0.25 + 0.75 * P.y[i] / max(0.6, top)), l = C.lean ? C.lean * P.y[i] : 0; P.ex[i] = f * ca + l; P.ez[i] = -f * sa; }
        raster(P, C, 1, spin, cu, cv, k, wide + (C.lean ? abs(C.lean) * top : 0)); if (look.lid) raster(P2, look.lid.C, 2, spin, cu, cv, k, side); if (look.parts && look.parts.length) balls(look.parts, spin, cu, cv, k); now = { cu, cv, k, spin, flip: C.flip };
        light(P, C, 1, look, look.skin, tone, wet, spin, x0, x1, y0, cu, k); if (look.lid) light(P2, look.lid.C, 2, look, look.lid.skin, tone, wet, spin, x0, x1, y0, cu, k); if (look.parts && look.parts.length) round(look, tone, wet, x0, x1, y0); if (look.runs && look.runs.length) drip(C, look, tone, spin, cu, cv, k);
      }
      if (look.bare) fresh(x0, x1, y0); if (!look.nowheel) wheel(C, look, tone, spin, x0, x1, cu, cv, k); if (look.heat) glow(look.heat, x0, x1, y0); type(x0, x1, y0);
    };

    let was = null; function fresh(x0, x1, y0) { const b = was ? [min(x0, was[0]), max(x1, was[1]), min(y0, was[2])] : [0, sw, 0], a = max(0, b[0]), z = min(sw, b[1]); was = [x0, x1, y0]; for (let r = max(0, b[2]); r < sh; r++) { on.fill(0, r * sw + a, r * sw + z); D.fill(-1e9, r * sw + a, r * sw + z); } }
    // The colour of the clay at every point: a warm lamp from the upper left (the kiln), the last sun from behind on the right
    // A colour that was painted on, as dark, main and light
    const own3 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; function painted(r, g, b) { const [d, m, l] = own3, L = (r * 0.35 + g * 0.5 + b * 0.15) / 255, w = smooth(0.5, 0.92, L), k = 1 - 0.27 * w; soft = 1 - 0.55 * w; d[0] = r * (0.36 - 0.02 * w) + 14; d[1] = g * (0.32 - 0.04 * w) + 4; d[2] = b * 0.36 + 12; m[0] = r * k; m[1] = g * k; m[2] = b * (k + 0.01); l[0] = lerp(r * 0.6 + 102, r, w); l[1] = lerp(g * 0.6 + 96, g * 0.99, w); l[2] = lerp(b * 0.6 + 88, b * 0.97, w); return own3; } let soft = 1;
    function light(P, C, tag, look, skin, tone0, wet0, spin, x0, x1, y0, cu, k) {
      soft = 1; const ex = P.ex, sw1 = skin ? skin.w : 0, sh1 = skin ? skin.h : 0; let tone = tone0, wet = wet0, [dk, md, lt] = tone0; const O = tag === 1 ? look.touch : null, ok = O && O.k > 0.02, ou = ok ? O.x / q : 0, ov = ok ? O.y / q : 0, wash = lt.map((v, i) => v * 0.72 + [255, 214, 184][i] * 0.28), pitch = RING(), gone = (look.rings === undefined ? 1 : look.rings), calm = (1 - 0.35 * smooth(1.2, 2.6, C.speed || 0)) * gone, warm = look.warm === undefined ? 1 : look.warm, sunny = look.sun || [255, 150, 96];
      for (let r = y0; r < sh; r++) for (let c = x0, m = r * sw + x0; c < x1; c++, m++) {
        if (on[m] !== tag) continue; const j = J[m], i = min(P.n - 2, j | 0), f = j - i, L = (a) => a[i] + (a[i + 1] - a[i]) * f, rr = max(0.02, L(P.r)), x = (c + 0.5 - cu) / k - lerp(ex[i], ex[i + 1], f); let cs = clamp(x / rr, -1, 1), sn = sqrt(1 - cs * cs); const zz = Z[m]; if (zz < 0) sn = -sn; const an = Math.atan2(sn, cs) + spin, s = L(P.s), y = L(P.y); let nr = L(P.nr), ny = L(P.ny), bump = 0;
        // What has been painted, stamped or glazed at this very point
        if (skin) { if (j > P.N + 3.5 && !C.flip) { [dk, md, lt] = painted(...skin.inn); wet = skin.ing / 230; } else { const u = (an / TAU * sw1 % sw1 + sw1) % sw1 | 0, v0 = min(sh1 - 1, j / P.N * sh1 | 0), v = C.flip ? sh1 - 1 - v0 : v0, e = v * sw1 + u; [dk, md, lt] = painted(skin.px[e * 3], skin.px[e * 3 + 1], skin.px[e * 3 + 2]); wet = skin.gl[e] / 230; if (skin.hi) { const hi = skin.hi, a = hi[v * sw1 + (u + 1) % sw1] - hi[v * sw1 + (u + sw1 - 1) % sw1], b = hi[min(sh1 - 1, v + 1) * sw1 + u] - hi[max(0, v - 1) * sw1 + u]; bump = clamp((a * 0.5 - b * 0.7) * 0.16, -0.3, 0.3) + clamp(hi[e] * 0.06, -0.16, 0.1); } } }
        // The spiral her fingers leave
        const gr = L(P.g), w = (s / pitch + an / TAU) * 512 | 0, sl = gr * 0.46 * calm * WAVE[w & 511], a = nr; nr -= ny * sl; ny += a * sl; let nx = nr * cs, nz = nr * sn; const l = 1 / sqrt(nx * nx + ny * ny + nz * nz); nx *= l; ny *= l; nz *= l;
        const slip = SLIP[((s * 13 | 0) & 63) * 256 + ((an * 256 / TAU | 0) & 255)], dark = L(P.dark), foot = i < C.N ? smooth(-0.05, 0.3, y) * 0.35 + 0.65 : 1, dif = max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]), face = max(0, ny * st + nz * ct), edge = (1 - face) * (1 - face), sun = max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]), h = max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]);
        let v = (0.1 + 0.2 * (0.5 + 0.5 * ny) + 0.74 * dif * (0.86 + 0.14 * warm)) * foot * (0.12 + 0.88 * dark) + slip * 0.055 + gr * 0.05 * WAVE[w + 384 & 511] * calm + bump; v = clamp(v, 0, 1);
        const p = v < 0.52 ? v / 0.52 : (v - 0.52) / 0.48, lo = v < 0.52 ? dk : md, hi = v < 0.52 ? md : lt, h2 = h * h, h8 = h2 * h2 * h2 * h2, sp = soft * wet * dark * (0.13 * h8 + 0.5 * (h8 * h8 * h8 * h8 * h8 * h8 * h8) * clamp(0.7 + slip * 1.6, 0.1, 1.3)) * 255, e = edge * sun * 0.95 * dark * (look.dusk === undefined ? 1 : look.dusk), sk = edge * (1 - sun) * 0.1 * dark * 255;
        // Slip gathers under the finger, thin and pale, and shines
        let film = 0, glow = 0; if (slipK && tag === 1 && i < C.N) { const d = (y - slipY + 0.13) / 0.1; film = slipK * 0.8 * exp(-d * d) * clamp(0.6 + slip * 1.5, 0, 1); } if (ok) { const dx = (c + 0.5 - ou) / k, dy = (r + 0.5 - ov) / k, d = dx * dx / 0.17 + dy * dy / 0.04; if (d < 6) { glow = O.k * exp(-d) * clamp(0.85 + slip * 0.9, 0, 1.2); film = max(film, glow * 0.6); } }
        const sh = glow * dark * 130 + film * 30 * dark; R[m] = lo[0] + (hi[0] - lo[0]) * p + sp + sunny[0] * e + sk * 0.7; G[m] = lo[1] + (hi[1] - lo[1]) * p + sp * 0.93 + sunny[1] * e + sk * 0.42; B[m] = lo[2] + (hi[2] - lo[2]) * p + sp * 0.82 + sunny[2] * e + sk * 0.62; if (film > 0.01) { const l = 0.35 + 0.65 * v; R[m] = lerp(R[m], wash[0] * l, film); G[m] = lerp(G[m], wash[1] * l, film); B[m] = lerp(B[m], wash[2] * l, film); } if (sh > 1) { R[m] += sh; G[m] += sh * 0.9; B[m] += sh * 0.78; }
      }
    }
    function round(look, tone, wet0, x0, x1, y0) {
      const parts = look.parts, skin = look.skin, sunny = look.sun || [255, 150, 96], tones = parts.map(p => p.clay ? p.clay.map(hex) : null); for (let r = y0; r < sh; r++) for (let c = x0, m = r * sw + x0; c < x1; c++, m++) {
        if (on[m] < 3) continue; const p = parts[on[m] - 3], nx = NX[m], ny = NY[m], nz = NZ[m]; let [dk, md, lt] = tones[on[m] - 3] || tone, wet = p.wet === undefined ? wet0 : p.wet; if (skin && !p.clay) { const Y = J[m]; let i = 0; while (i < P.N - 1 && P.y[i + 1] < Y) i++; const u = ((p.u === undefined ? p.a / TAU : p.u) * skin.w % skin.w + skin.w) % skin.w | 0, v0 = min(skin.h - 1, (i + 0.5) / P.N * skin.h | 0), e = (now.flip ? skin.h - 1 - v0 : v0) * skin.w + u; [dk, md, lt] = painted(skin.px[e * 3], skin.px[e * 3 + 1], skin.px[e * 3 + 2]); wet = skin.gl[e] / 230; }
        const dif = max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]), face = max(0, ny * st + nz * ct), edge = (1 - face) * (1 - face), sun = max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]), h = max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]), v = clamp(0.1 + 0.2 * (0.5 + 0.5 * ny) + 0.74 * dif, 0, 1) * (p.dark === undefined ? 1 : p.dark), q0 = v < 0.52 ? v / 0.52 : (v - 0.52) / 0.48, lo = v < 0.52 ? dk : md, hi = v < 0.52 ? md : lt, h8 = pow(h, 8), sp = (p.clay ? 1 : soft) * wet * (0.13 * h8 + 0.5 * pow(h8, 6)) * 255, e = edge * sun * 0.8 * (look.dusk === undefined ? 1 : look.dusk);
        R[m] = lo[0] + (hi[0] - lo[0]) * q0 + sp + sunny[0] * e; G[m] = lo[1] + (hi[1] - lo[1]) * q0 + sp * 0.93 + sunny[1] * e; B[m] = lo[2] + (hi[2] - lo[2]) * q0 + sp * 0.82 + sunny[2] * e;
      }
    }
    // In the fire it gives light of its own, and its colours go under in that
    function glow(o, x0, x1, y0) { const k = o.k, [r1, g1, b1] = o.c; for (let r = y0; r < sh; r++) for (let c = x0, m = r * sw + x0; c < x1; c++, m++) { if (!on[m]) continue; const l = (R[m] * 0.35 + G[m] * 0.5 + B[m] * 0.15) / 255, a = 0.5 + 0.9 * l; R[m] = R[m] * (1 - 0.8 * k) * (o.dark || 1) + r1 * a * k; G[m] = G[m] * (1 - 0.8 * k) * (o.dark || 1) + g1 * a * k; B[m] = B[m] * (1 - 0.8 * k) * (o.dark || 1) + b1 * a * k; } }
    // Slip that runs down, on the side of the clay where it began: it turns with it. Thick below, thin above
    function drip(C, look, tone, spin, cu, cv, k) {
      const s = C.shape(), lt = tone[2]; for (const o of look.runs) { const a = o.a - spin, ca = cos(a), sa = sin(a); if (sa < 0.05) continue; const n = max(2, ceil(o.l * k * 1.6)); for (let e = 0; e <= n; e++) { const f = e / n, y = o.y - o.l * f; if (y < 0.02) break; let i = 0; while (i < C.N - 1 && s.oy[i] < y) i++; const w = (0.35 + 0.65 * f * f) * 0.05 * k * abs(sa), X = cu + s.ox[i] * ca * k, V = cv - (y * ct - s.ox[i] * sa * st) * k; for (let x = floor(X - w); x <= X + w; x++) { const r = floor(V), m = r * sw + x; if (r < 0 || r >= sh || x < 0 || x >= sw || !on[m]) continue; const side = (x + 0.5 - X) / (w + 0.5), v = o.v * (0.45 + 0.4 * f), hi = side < 0.1 ? 1.12 : 0.74, tip = f > 0.86 ? 1.14 : 1; R[m] = lerp(R[m], min(255, lt[0] * hi * tip), v); G[m] = lerp(G[m], min(255, lt[1] * hi * tip), v); B[m] = lerp(B[m], min(255, lt[2] * hi * tip), v); } } }
    }

    // The head of the wheel: turned metal, with what splashes on it
    const WV = F(), WA = new Uint8Array(n), WD = F(), WR = new Uint8Array(n), WL = F(), WF = F(); for (let r = 0, m = 0; r < sh; r++) for (let c = 0; c < sw; c++, m++) {
      const k = U / q, x = (c + 0.5 - cx / q) / k, z = (r + 0.5 - cy / q) / k / st, d = sqrt(x * x + z * z); WD[m] = 99; if (abs(z) > HEAD || d > HEAD) continue; const an = Math.atan2(z, x), line = 0.5 + 0.5 * cos(d * TAU / 0.148), fan = pow(abs(cos(an + 2.55)), 7), fan2 = pow(abs(cos(an - 0.55)), 16); WD[m] = d; WA[m] = (an / TAU + 1) * 256 & 255; WR[m] = d * 16 & 63; WL[m] = 0.62 + 0.38 * fan + 0.12 * line; WF[m] = fan; WV[m] = 0.3 + 0.42 * fan + 0.16 * fan2 + 0.09 * line - (line < 0.06 ? 0.1 : 0) + (d > HEAD - 0.07 ? 0.22 : 0);
    }
    function wheel(C, look, tone, spin, x0, x1, cu, cv, k) {
      const turn = Math.round(spin / TAU * 256), pins = [0, PI].map(p => [1.93 * cos(spin - p), -1.93 * sin(spin - p)]);
      const [hd, hm, hl] = (look.head || ['#4a3f4c', '#a29aa4', '#f3e8e4']).map(hex), clay = tone[1], bare = look.bare, base = bare ? 0 : P.r[0], a0 = max(0, floor(cv - HEAD * st * k)), a1 = min(sh, ceil(cv + (HEAD * st + EDGE * ct) * k)), mess = look.mess === undefined ? 0.7 : look.mess;
      for (let r = a0; r < a1; r++) for (let c = max(0, x0), m = r * sw + c; c < x1; c++, m++) {
        if (on[m]) continue; const x = (c + 0.5 - cu) / k; if (abs(x) > HEAD) continue; const z = (r + 0.5 - cv) / k / st, d = WD[m];
        if (d > HEAD) { // its edge
          if (z < 0) continue; const zf = sqrt(HEAD * HEAD - x * x), down = ((r + 0.5 - cv) / k - zf * st) / ct; if (down < 0 || down > EDGE) continue; const n = x / HEAD, v = clamp(0.3 + 0.55 * max(0, -n * 0.75 + 0.35) + 0.35 * exp(-pow((n + 0.42) / 0.1, 2)) - down * 1.2, 0, 1), rim = down < 0.045 ? 0.3 : 0; on[m] = 1; const q = min(1, v + rim), lo = q < 0.5 ? hd : hm, hi = q < 0.5 ? hm : hl, p = q < 0.5 ? q * 2 : q * 2 - 1; R[m] = lo[0] + (hi[0] - lo[0]) * p; G[m] = lo[1] + (hi[1] - lo[1]) * p; B[m] = lo[2] + (hi[2] - lo[2]) * p; continue; }
        const am = WA[m] + turn & 255; let v = WV[m] + 0.05 * SLIP[WR[m] * 256 + am];
        // Two pins for the boards, and they show how it turns
        for (const p of pins) { const hx = x - p[0], hz = z - p[1]; if (hx * hx + hz * hz < 0.0064) v = 0.03; }
        let sR, sG, sB; v = clamp(v, 0, 1); { const lo = v < 0.5 ? hd : hm, hi = v < 0.5 ? hm : hl, p = v < 0.5 ? v * 2 : v * 2 - 1; sR = lo[0] + (hi[0] - lo[0]) * p; sG = lo[1] + (hi[1] - lo[1]) * p; sB = lo[2] + (hi[2] - lo[2]) * p; }
        if (!bare) { const far = d - base, s = SLIP[((d * 21 + 7 | 0) & 63) * 256 + am], wet = clamp((mess * 0.75 - far * 0.62 + s * 0.8) * 3.2, 0, 1) * mess, lit = WL[m]; sR = lerp(sR, clay[0] * lit, wet); sG = lerp(sG, clay[1] * lit, wet); sB = lerp(sB, clay[2] * lit, wet);
          // The shadow of what stands on it falls to the right, away from the kiln
          const bx = x - 0.3 * min(1.6, C.h) * 0.55, bz = z + 0.12, sd = sqrt(bx * bx + bz * bz) - base, sh2 = min(1 - 0.58 * exp(-max(0, far) / 0.13), 1 - 0.52 * (1 - smooth(-0.15, 0.42, sd))); sR *= sh2; sG *= sh2 * 0.97; sB *= sh2; }
        on[m] = 1; R[m] = sR; G[m] = sG; B[m] = sB;
      }
    }

    // The same without letters, a point for each half of them: for whoever makes letters of it himself (the things of the house)
    T.plain = function () { const c = document.createElement('canvas'), g2 = (c.width = sw, c.height = sh, c.getContext('2d')), d = g2.createImageData(sw, sh); for (let m = 0; m < n; m++) if (on[m]) { d.data[m * 4] = R[m]; d.data[m * 4 + 1] = G[m]; d.data[m * 4 + 2] = B[m]; d.data[m * 4 + 3] = 255; } g2.putImageData(d, 0, 0); return c; };

    // In letters: each with the colour of what is under it, the paper between them darker. As KitchenArt does it, but fast enough for every frame
    const pal = new Uint32Array(32), Lm = new Float32Array(8);
    function type(x0, x1, y0) {
      const { between, ink, own, steps } = T.tone, line = cw * 16, b = [max(0, x0 >> 1), max(0, y0 >> 2), min(cols, (x1 >> 1) + 1), rows]; if (old) { b[0] = min(b[0], old[0]); b[1] = min(b[1], old[1]); b[2] = max(b[2], old[2]); } old = [max(0, x0 >> 1), max(0, y0 >> 2), min(cols, (x1 >> 1) + 1), rows];
      for (let r = b[1]; r < b[3]; r++) for (let c = b[0]; c < b[2]; c++) {
        let nn = 0, mr = 0, mg = 0, mb = 0, mx = 0, mn = 1; const at = r * 4 * sw + c * 2; for (let e = 0; e < 8; e++) { const m = at + (e >> 1) * sw + (e & 1); if (on[m]) { nn++; let l = sqrt((R[m] * 0.35 + G[m] * 0.5 + B[m] * 0.15) / 255); if (steps) { const w = (floor(l * steps) + 0.5) / steps, f = w * w / max(1e-4, l * l); l = w; R[m] = min(255, R[m] * f); G[m] = min(255, G[m] * f); B[m] = min(255, B[m] * f); } mr += R[m]; mg += G[m]; mb += B[m]; Lm[e] = l; if (l > mx) mx = l; if (l < mn) mn = l; } else { Lm[e] = 0; mn = 0; } }
        const o0 = r * ch * W + c * cw; if (!nn) { for (let y = 0; y < ch; y++) px.fill(0, o0 + y * W, o0 + y * W + cw); continue; } mr /= nn; mg /= nn; mb /= nn;
        const h = Noise.hash2(c, r), gi = mx - mn < 0.15 ? A.ramps.standard[(clamp((mx + mn) * 0.5 * (0.86 + 0.24 * h), 0.24, 1) * 63 | 0) * 4 + (h * 4 & 3)] : A.shape(Lm[0] + 0.1, Lm[1] + 0.1, (Lm[2] + Lm[4]) / 2 + 0.1, (Lm[3] + Lm[5]) / 2 + 0.1, Lm[6] + 0.1, Lm[7] + 0.1), gx = (gi & 15) * cw, gy = (gi >> 4) * ch;
        for (let e = 0; e < 8; e++) { const m = at + (e >> 1) * sw + (e & 1); if (!on[m]) { pal[e * 4] = pal[e * 4 + 1] = pal[e * 4 + 2] = pal[e * 4 + 3] = 0; continue; } const pr = R[m], pg = G[m], pb = B[m]; const r0 = pr * between, g0 = pg * between, b0 = pb * between, r3 = ((mr + (pr - mr) * own) * ink + 4 - r0) / 3, g3 = ((mg + (pg - mg) * own) * ink + 4 - g0) / 3, b3 = ((mb + (pb - mb) * own) * ink + 4 - b0) / 3; for (let s = 0; s < 4; s++) { let R1 = r0 + r3 * s, G1 = g0 + g3 * s, B1 = b0 + b3 * s; if (R1 > 255) R1 = 255; if (G1 > 255) G1 = 255; if (B1 > 255) B1 = 255; pal[e * 4 + s] = 0xff000000 | B1 << 16 | G1 << 8 | R1; } }
        for (let y = 0; y < ch; y++) { const s4 = sy[y] * 2, a = o0 + y * W, gl = (gy + y) * line + gx; for (let x = 0; x < cw; x++) px[a + x] = pal[(s4 + sx[x]) * 4 + A.ink[gl + x]]; }
      }
      const X = b[0] * cw, Y = b[1] * ch; g.putImageData(img, 0, 0, X, Y, (b[2] - b[0]) * cw, H - Y); box = [X, Y, (b[2] - b[0]) * cw, H - Y]; T.box = box;
    }
    void sw; return T;
  };
})(window);
