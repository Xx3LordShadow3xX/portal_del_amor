/* ========================================
   ENGINE / COMPANIONS
   Two cats and three dogs. How they look is in js/data/characters.js, what they
   wear comes from the wardrobe (js/engine/looks.js), and this file gives
   them bodies, moods and a reason to turn up now and then.

   ONE ANIMAL, anywhere (a weather, the cabin, the game, a small picture)

     const pet = WOL.placePet(S, { kind: 'cat', x: 150, y: 70, scale: 30, pose: 'sitting' });
     each frame: pet.update(dt);   pet.draw(fb);

   PLACE   x, y are cells and may have fractions: the middle of the body and the
           ground under the paws. scale is HIS height in the same picture, so
           the same number for the couple and the pets gives true proportions.
           Move them any time: pet.at.x, .at.y, .at.scale. pet.tilt (radians)
           leans them with a slope or a boat. pet.lift = heights above the ground.

   OPTIONS of placePet (all but kind optional)
     kind      'cat' | 'dog' | 'pup' (little and woolly) | 'luna' (a round cat) | 'saga' (the dog's sister)
     pose      'standing'        facing  'right' | 'left' | 'front' | 'away'
     lighting  the same words as the couple: { body, shade, rim, rimSide, rimPower,
               show, warm, warmAt, warmReach, warmColor, glow }
     context   clothes for 'cold', 'rain'... Left out: the weather knows
     wear      { collar: 'id' } to wear no matter what she picked (for a preview)
     shy       true: does not notice the cursor, clicks or music (for the game)

   POSES   pet.pose(name, { seconds, then })  returns the seconds it takes
             sleeping  loaf  lying  sitting  standing  stretching  grooming  sniffing
             playing  happy  tumbled  walking  trotting  running  jumping  ducking
             begging (up on the hind legs)  alert (ears up, one paw lifted)  nudging (the
             nose under your arm)  cuddling  crouching  stalking  pawing  refusing (a paw
             that says no)  flopped (asleep with the legs out behind)  stumbling
           On the way from one to the next nobody moves like the time before: the time it
           takes, which half goes first and the order of the paws are decided anew
           then: what follows: a name, a function, or a list with pauses in seconds:
             pet.pose('stretching', { then: [1.5, 'sitting', 3, () => ..., 'loaf'] })
           Steps follow at.x. Standing still in a walking pose they walk in place.
     pet.face('left', seconds)
     pet.go(x, { gait: 'walking' | 'trotting' | 'running', speed, then })  walks there by
           itself, turning first. pet.ground = x => y keeps the paws on uneven ground
           With y in the options it also walks towards us or away from us, and
           pet.size = y => scale lets it shrink with the distance
     pet.shakeOff(color)         shakes the rain or the snow out of its coat
     pet.spray(n, color, power)  a puff of drops or snow around its paws
     pet.hop(power)              a little jump on the spot, 1 = knee high
     pet.rise(then, hurry)       gets up its own way: stretches, yawns, shakes, or is simply up
     pet.habit(name), .fidget()  a small thing of its own: tilt yawn lick slow thump wiggle ears
                                 look shake paw scratch wash stretch. fidget() chooses
     pet.circle(turns, seconds)  round and round on the spot. pet.crouch(seconds, deep), pet.land()
     pet.steer(yaw, went, dt)    for whoever moves it by hand: the way it is heading (0 to us,
                                 positive to the right) and how many cells it went. It leans into
                                 the turn and its paws stay where they were put
     pet.look({ x, y } | null)   eyes and head follow that point
     pet.touch(x, y)             somebody petted it: purr and hearts, or hop and bark, plus the
                                 hearts she earns for it. { note: false } without the rare line
     pet.startle(x)              something happened right next to it
     pet.live({ x0, x1, rests, calm })  lives on its own between x0 and x1: naps, washes, wanders.
                                 rests = [{ x, y, pose }] favourite places. pet.live(null) stops
     pet.busy, pet.name, pet.moving, pet.hit(x, y), pet.light({...})
     pet.anchor('head' | 'back' | 'top' | 'mouth' | 'feet') -> { x, y } in cells
     pet.draw(fb, { alpha, fog, fogAmount })     pet.reflect(fb, { y, alpha, tint, shift, fade })
     pet.width, pet.height        in cells, standing

   NOW AND THEN: WOL.cameos(S, spots) for a weather, see further down.

   Nothing in here owns a timer or a listener. An animal is repainted 8 to 20
   times a second, depending on how much it moves.
   ======================================== */

(function (root) {
  const WOL = root.WOL;
  const { FrameBuffer, Noise, clamp, lerp, smooth, damp, glyph } = WOL;
  const PI = Math.PI, TAU = PI * 2, HALF = PI / 2, RAD = PI / 180;

  const setColor = (out, c) => {
    if (typeof c === 'string') { const n = parseInt(c.slice(1), 16); out[0] = (n >> 16 & 255) / 255; out[1] = (n >> 8 & 255) / 255; out[2] = (n & 255) / 255; }
    else { out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; }
    return out;
  };
  const rgb = c => setColor([0, 0, 0], c);
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const near = (a, b) => b + Math.round((a - b) / TAU) * TAU;          // b, by the short way round from a

  /* ---------- Fur: soft shapes at 2 x 4 dots per cell ----------
     The couple is cut from outlines. An animal is made of round pieces that
     flow into each other, so it stays whole in every turn: each part is a few
     capsules, and a dot belongs to it when it is close enough to one of them. */

  const MAXC = 12, FACE = 253;
  const AX = new Float32Array(MAXC), AY = new Float32Array(MAXC), BX = new Float32Array(MAXC), BY = new Float32Array(MAXC), RA = new Float32Array(MAXC), RB = new Float32Array(MAXC), UA = new Float32Array(MAXC), UB = new Float32Array(MAXC);
  const DD = new Float32Array(MAXC), DX = new Float32Array(MAXC), DY = new Float32Array(MAXC), DU = new Float32Array(MAXC);
  const QX = new Float32Array(40), QY = new Float32Array(40), CROSS = new Float32Array(24);
  const MC = new Float32Array(3);                                       // what a coat answers
  const C4 = new Float32Array(4), R4 = new Float32Array(4), G4 = new Float32Array(4), B4 = new Float32Array(4);
  const LEFT = glyph('▌'), RIGHT = glyph('▐'), UPPER = glyph('▀'), LOWER = Array.from('▁▂▃▄▅▆▇█').map(glyph);

  class Fur {
    constructor(cols, rows, atlas) {
      this.cols = cols; this.rows = rows; this.w = cols * 2; this.h = rows * 4;
      const n = this.w * this.h;
      this.r = new Float32Array(n); this.g = new Float32Array(n); this.b = new Float32Array(n); this.a = new Float32Array(n);
      this.lay = new Uint8Array(n); this.row = new Float32Array(this.w + 2);
      this.fb = new FrameBuffer(cols, rows, atlas);
      this.amb = new Float32Array(this.h * 3); this.lum = new Float32Array(this.h);
      this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1;
      this.show = 0.4; this.side = 1; this.warm = 0; this.wx = 0; this.wy = 0; this.wr = 1; this.wc = new Float32Array(3); this.ry = 1;
    }
    clear() {
      this.wool = 0;
      for (let y = Math.max(0, this.y0); y <= this.y1; y++) { const s = y * this.w + this.x0, e = y * this.w + this.x1 + 1; this.a.fill(0, s, e); this.lay.fill(0, s, e); }
      this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1;
    }
    // One dot of colour m, lit by the scene. nx, ny: where its surface looks, -1..1
    put(x, y, cov, m, tone, nx, ny, layer) {
      const i = y * this.w + x, k = y * 3, sh = this.show, L = this.lum[y] * sh, t = tone * (1 + 0.24 * nx * this.side - 0.17 * ny);
      let r = (this.amb[k] * (1 - sh) + m[0] * L) * t, g = (this.amb[k + 1] * (1 - sh) + m[1] * L) * t, b = (this.amb[k + 2] * (1 - sh) + m[2] * L) * t;
      if (this.warm > 0) {
        const dx = this.wx - x, dy = this.wy - y, d = Math.sqrt(dx * dx + dy * dy) / this.wr;
        if (d < 1) {
          const f = clamp(0.5 + 0.62 * nx * (dx > 0 ? 1 : -1) * Math.min(1, Math.abs(dx) / 6), 0.05, 1), e = (1 - d) * (1.25 - d) * this.warm * f;
          r += (0.16 + m[0]) * this.wc[0] * e; g += (0.10 + m[1] * 0.92) * this.wc[1] * e; b += (0.06 + m[2] * 0.85) * this.wc[2] * e;
        }
      }
      const a = this.a[i];
      if (cov > 0.96 || a <= 0) { this.r[i] = r; this.g[i] = g; this.b[i] = b; this.a[i] = cov > 0.96 ? 1 : cov; }
      else { const o = a + (1 - a) * cov, u = cov / o; this.r[i] += (r - this.r[i]) * u; this.g[i] += (g - this.g[i]) * u; this.b[i] += (b - this.b[i]) * u; this.a[i] = o; }
      if (cov >= 0.45) this.lay[i] = layer;
      if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y;
    }
    /* n capsules (AX..UB, y already in the measure of x), melted together over k dots.
       m: a colour, or a coat (u, nx, ny) that writes its colour into MC */
    blob(n, k, m, tone, layer) {
      const { w, h, ry } = this, coat = typeof m === 'function', wool = layer === FACE ? 0 : this.wool, ox = AX[0] * 0.38 - layer * 3.7, oy = AY[0] * 0.38;
      let xa = 1e9, xb = -1e9, ya = 1e9, yb = -1e9;
      for (let i = 0; i < n; i++) {
        const r = Math.max(RA[i], RB[i]) + 1 + k * 0.3 + wool;
        xa = Math.min(xa, AX[i] - r, BX[i] - r); xb = Math.max(xb, AX[i] + r, BX[i] + r); ya = Math.min(ya, AY[i] - r, BY[i] - r); yb = Math.max(yb, AY[i] + r, BY[i] + r);
      }
      const X0 = Math.max(0, Math.floor(xa)), X1 = Math.min(w - 1, Math.ceil(xb)), Y0 = Math.max(0, Math.floor(ya * ry)), Y1 = Math.min(h - 1, Math.ceil(yb * ry));
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const px = x + 0.5, py = (y + 0.5) / ry;
        let d = 1e9, lo = 1e9;
        for (let i = 0; i < n; i++) {
          const ax = AX[i], ay = AY[i], bx = BX[i] - ax, by = BY[i] - ay, qx = px - ax, qy = py - ay, l = bx * bx + by * by;
          let t = l > 1e-6 ? (qx * bx + qy * by) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = qx - bx * t, ey = qy - by * t, r = RA[i] + (RB[i] - RA[i]) * t, e = Math.sqrt(ex * ex + ey * ey), di = e - r;
          DD[i] = di; DX[i] = ex / (r + 0.01); DY[i] = ey / (r + 0.01); DU[i] = UA[i] + (UB[i] - UA[i]) * t;
          if (di < lo) lo = di;
          if (i === 0) d = di; else { const q = Math.max(0, k - Math.abs(d - di)); d = Math.min(d, di) - (k > 0 ? q * q / (4 * k) : 0); }
        }
        // Curls: the outline comes and goes, and the light with it
        let curl = 0;
        if (wool && d < 1 + wool) { curl = Noise.noise2(px * 0.38 - ox, py * 0.38 - oy); if (d > -1 - wool) curl += 0.5 * Noise.noise2(px * 0.8 - ox * 2.1, py * 0.8 - oy * 2.1); d -= curl * wool; }
        const cov = 0.5 - d;
        // Far from everything: the next dots cannot be on it either
        if (cov < 0.04) { if (d > 4 + 2 * wool) x += (d - 1 - 2 * wool) * 0.7 | 0; continue; }
        let nx = 0, ny = 0, u = 0, s = 0;
        for (let i = 0; i < n; i++) { const q = 1 - (DD[i] - lo) / (k + 0.8); if (q <= 0) continue; const f = q * q; nx += DX[i] * f; ny += DY[i] * f; u += DU[i] * f; s += f; }
        nx = clamp(nx / s, -1, 1); ny = clamp(ny / s, -1, 1);
        if (coat) m(u / s, nx, ny);
        this.put(x, y, cov > 1 ? 1 : cov, coat ? MC : m, curl ? tone * (1 + 0.13 * clamp(curl, -1, 1)) : tone, nx, ny, layer);
      }
    }
    // An outline with corners: ears, hats, ribbons. Points in QX, QY (real dots)
    fill(n, m, tone, layer) {
      const { w, h, row } = this;
      let ya = 1e9, yb = -1e9;
      for (let i = 0; i < n; i++) { if (QY[i] < ya) ya = QY[i]; if (QY[i] > yb) yb = QY[i]; }
      ya = Math.max(0, Math.floor(ya)); yb = Math.min(h - 1, Math.floor(yb));
      for (let y = ya; y <= yb; y++) {
        let lo = 1e9, hi = -1e9;
        for (let s = 0; s < 3; s++) {
          const Y = y + (s + 0.5) / 3;
          let k = 0;
          for (let i = 0, j = n - 1; i < n; j = i++) if ((QY[i] <= Y) !== (QY[j] <= Y) && k < 24) CROSS[k++] = QX[i] + (Y - QY[i]) / (QY[j] - QY[i]) * (QX[j] - QX[i]);
          for (let i = 1; i < k; i++) { const v = CROSS[i]; let j = i - 1; while (j >= 0 && CROSS[j] > v) { CROSS[j + 1] = CROSS[j]; j--; } CROSS[j + 1] = v; }
          for (let i = 0; i + 1 < k; i += 2) {
            const a = Math.max(0, CROSS[i]), b = Math.min(w, CROSS[i + 1]);
            if (b <= a) continue;
            if (a < lo) lo = a; if (b > hi) hi = b;
            const p = a | 0, q = Math.min(w - 1, b | 0);
            if (p === q) row[p] += (b - a) / 3; else { row[p] += (p + 1 - a) / 3; for (let x = p + 1; x < q; x++) row[x] += 1 / 3; row[q] += (b - q) / 3; }
          }
        }
        if (hi <= lo) continue;
        const p = lo | 0, q = Math.min(w - 1, hi | 0), half = Math.max(0.5, (hi - lo) / 2), mid = (hi + lo) / 2;
        for (let x = p; x <= q; x++) { const cov = Math.min(1, row[x]); row[x] = 0; if (cov >= 0.04) this.put(x, y, cov, m, tone, clamp((x + 0.5 - mid) / half, -1, 1), 0, layer); }
      }
    }
    // Light along the edges that face it, and a finer one where a paw or the head passes in front
    edge(rc, power, side) {
      const { w, h, lay, a } = this, d = side >= 0 ? 1 : -1;
      for (let y = this.y0; y <= this.y1; y++) for (let x = this.x0, i = y * w + x; x <= this.x1; x++, i++) {
        const o = lay[i];
        if (!o || o === FACE) continue;                                  // eyes and nose keep their own colour
        const X1 = x + d, X2 = x - d, lit = X1 >= 0 && X1 < w ? i + d : -1, up = y > 0 ? i - w : -1, dark = X2 >= 0 && X2 < w ? i - d : -1;
        let k = 0;
        if (lit < 0 || a[lit] < 0.4) k = 0.86; else if (o & 1 && lay[lit] < o) k = 0.3;
        if (k < 0.62 && (up < 0 || a[up] < 0.4)) k = 0.62;
        if (this.warm > 0) {
          const dx = this.wx - x, dy = this.wy - y, e = 1 - Math.sqrt(dx * dx + dy * dy) / this.wr, l = dx > 0 ? i + 1 : i - 1, X3 = dx > 0 ? x + 1 : x - 1;
          if (e > 0 && Math.abs(dx) > 1.5 && (X3 < 0 || X3 >= w || a[l] < 0.4)) { const m = Math.min(0.8, e * 1.1 * this.warm); this.r[i] += (this.wc[0] - this.r[i]) * m; this.g[i] += (this.wc[1] - this.g[i]) * m; this.b[i] += (this.wc[2] * 0.9 - this.b[i]) * m; k *= 1 - m; }
        }
        if (!k) {
          // Under the chin, over a tail that lies in front: a little shadow keeps the parts apart
          const over = j => j >= 0 && j < a.length && lay[j] > o && (lay[j] & 1) && lay[j] !== FACE;
          if (over(dark) || over(lit) || over(i - w) || over(i + w)) { this.r[i] *= 0.7; this.g[i] *= 0.7; this.b[i] *= 0.74; }
          continue;
        }
        // A leg two dots wide would be all edge and no leg
        if (dark < 0 || a[dark] < 0.5) k *= 0.5; else { const b2 = x - 2 * d; if (b2 < 0 || b2 >= w || a[i - 2 * d] < 0.5) k *= 0.66; }
        k = Math.min(1, k * power * (0.4 + 0.6 * smooth(0.05, 0.6, (this.foot - y) / this.tall)));
        this.r[i] += (rc[0] - this.r[i]) * k; this.g[i] += (rc[1] - this.g[i]) * k; this.b[i] += (rc[2] - this.b[i]) * k;
      }
    }
    /* Dots to characters, the same way as for the couple: texture inside, and
       half and eighth blocks where a cell is cut by an edge. */
    resolve(glow) {
      const { fb, w, r: R, g: G, b: B, a: A } = this, ramp = fb.ramp('standard'), FILL = 0.92, BLOCK = 0.98, INK = 1.3;
      fb.clear();
      if (this.x1 < 0) return fb;
      for (let y = this.y0 >> 2; y <= this.y1 >> 2; y++) for (let x = this.x0 >> 1; x <= this.x1 >> 1; x++) {
        const i = y * 4 * w + x * 2;
        let sum = 0;
        for (let q = 0; q < 4; q++) {
          const j = i + (q & 1) + (q >> 1) * 2 * w, k = j + w, u = A[j], v = A[k], c = u + v;
          C4[q] = c / 2; sum += c;
          if (c > 0) { R4[q] = (R[j] * u + R[k] * v) / c; G4[q] = (G[j] * u + G[k] * v) / c; B4[q] = (B[j] * u + B[k] * v) / c; } else R4[q] = G4[q] = B4[q] = 0;
        }
        if (sum < 0.55) continue;
        const L = C4[0] + C4[2], Q = C4[1] + C4[3], U = C4[0] + C4[1], D = C4[2] + C4[3], d = y * fb.cols + x;
        const mix = (p, q, s, V) => (V[p] * C4[p] + V[q] * C4[q]) / (s || 1);
        const lr = mix(0, 2, L, R4), lg = mix(0, 2, L, G4), lb = mix(0, 2, L, B4), qr = mix(1, 3, Q, R4), qg = mix(1, 3, Q, G4), qb = mix(1, 3, Q, B4);
        const ur = mix(0, 1, U, R4), ug = mix(0, 1, U, G4), ub = mix(0, 1, U, B4), dr = mix(2, 3, D, R4), dg = mix(2, 3, D, G4), db = mix(2, 3, D, B4);
        const across = Math.abs(lr - qr) + Math.abs(lg - qg) + Math.abs(lb - qb), full = sum > 7.3;
        if (full && across < 0.12) {
          fb.halves(d, ur * FILL, ug * FILL, ub * FILL, 1, dr * FILL, dg * FILL, db * FILL, 1);
          const cr = (ur + dr) / 2, cg = (ug + dg) / 2, cb = (ub + db) / 2, n = Noise.hash2(x, y), l = Math.sqrt(cr * 0.35 + cg * 0.5 + cb * 0.15) * (0.88 + 0.24 * n);
          fb.ink(d, ramp[((l >= 1 ? 1 : l) * 63 | 0) * 4 + ((n * 4) & 3)], Math.min(1.2, cr * INK + 0.02), Math.min(1.2, cg * INK + 0.02), Math.min(1.2, cb * INK + 0.02), 0.8, glow);
        } else if (full || Math.abs(L - Q) >= Math.abs(U - D) - 0.01) {
          const left = full ? Math.abs(R4[0] - R4[2]) + Math.abs(G4[0] - G4[2]) <= Math.abs(R4[1] - R4[3]) + Math.abs(G4[1] - G4[3]) : L >= Q;
          const o = left ? 1 : 0, c1 = C4[o], c2 = C4[o + 2], ia = Math.min(1, (left ? L : Q) / 2 * 1.06), r = left ? lr : qr, g = left ? lg : qg, b = left ? lb : qb;
          if (c1 > 0.03 || c2 > 0.03) fb.halves(d, R4[o] * FILL, G4[o] * FILL, B4[o] * FILL, c1, R4[o + 2] * FILL, G4[o + 2] * FILL, B4[o + 2] * FILL, c2);
          if (ia < 0.45) { const h2 = 1 - o; fb.halves(d, r * FILL, g * FILL, b * FILL, C4[h2] * 0.5, r * FILL, g * FILL, b * FILL, C4[h2 + 2] * 0.5); }
          else fb.ink(d, left ? LEFT : RIGHT, r * BLOCK, g * BLOCK, b * BLOCK, ia, glow);
        } else if (D > U) {
          if (U > 0.06) fb.halves(d, ur * FILL, ug * FILL, ub * FILL, U / 2 * (U > 1 ? 1 : 0.6), 0, 0, 0, 0);
          fb.ink(d, LOWER[clamp(Math.round(sum) - 1, 0, 7)], dr * BLOCK, dg * BLOCK, db * BLOCK, 1, glow);
        } else {
          if (D > 0.06) fb.halves(d, 0, 0, 0, 0, dr * FILL, dg * FILL, db * FILL, D / 2);
          if (U > 0.86) fb.ink(d, UPPER, ur * BLOCK, ug * BLOCK, ub * BLOCK, Math.min(1, U / 2 * 1.06), glow); else fb.halves(d, ur * FILL, ug * FILL, ub * FILL, U / 2, 0, 0, 0, 0);
        }
      }
      return fb;
    }
  }

  /* ---------- What a body is made of ----------
     Everything is measured in shoulder heights H of the animal, H itself in
     heights of him. f = forward, y = up, s = sideways (to its left or right). */

  const BUILD = {
    cat: { H: 0.172, chest: 0.25, waist: 0.215, rump: 0.25, neck: 0.15, head: 0.31, side: 0.11, paw: 0.085, leg: 0.088, thigh: 0.19, tail: 1.32, tailR: 0.075, back: 0.26, stride: [1.2, 1.75, 3.0], pace: [1.3, 2.2, 2.5] },
    dog: { H: 0.27, chest: 0.25, waist: 0.178, rump: 0.21, neck: 0.15, head: 0.25, side: 0.115, paw: 0.074, leg: 0.068, thigh: 0.16, tail: 0.82, tailR: 0.075, back: 0.22, stride: [1.25, 1.9, 2.95], pace: [1.2, 2.0, 2.5] },
    luna: { H: 0.172, chest: 0.395, waist: 0.37, rump: 0.375, neck: 0.36, head: 0.385, side: 0.13, paw: 0.105, leg: 0.125, thigh: 0.25, tail: 1.0, tailR: 0.092, back: 0.3, stride: [1.05, 1.5, 2.5], pace: [1.3, 2.3, 2.7] },
    saga: null,                                                         // built like her sister
    pup: { H: 0.27, chest: 0.3, waist: 0.28, rump: 0.29, neck: 0.22, head: 0.32, side: 0.13, paw: 0.105, leg: 0.1, thigh: 0.19, tail: 0.56, tailR: 0.085, back: 0.28, stride: [1.05, 1.5, 2.4], pace: [1.6, 2.8, 3.2] }
  };
  BUILD.saga = Object.assign({}, BUILD.dog, { head: 0.245 });
  const CAM = 0.16;                                                     // a slight look from above, as for the couple

  /* The numbers of a pose. All of them glide.
     R rump, C chest (f, y). M: how much the back is arched. H head, seen from the
     chest; P its pitch, T turned to the viewer (degrees), O rolled. A front paws,
     B hind paws, seen from chest and rump (0 = the side nearer to us). TB the tail's
     first direction (degrees above backwards), TC how it bends from piece to piece.
     E eyes open, K ears (1 up, -1 flat back), W hind foot lies flat, N legs hidden under the body */
  const NAMES = ['Rf', 'Ry', 'Cf', 'Cy', 'M', 'Hf', 'Hy', 'P', 'T', 'O', 'A0f', 'A0y', 'A1f', 'A1y', 'B0f', 'B0y', 'B1f', 'B1y', 'TB', 'TC', 'E', 'K', 'W', 'N', 'FAT'];
  const I = {}; NAMES.forEach((n, i) => { I[n] = i; });
  const CH = NAMES.length, PAW = 0.05;
  const STAND = {
    cat: { Rf: -0.6, Ry: 0.78, Cf: 0.52, Cy: 0.76, M: 0.0, Hf: 0.42, Hy: 0.36, P: -4, T: 46, O: 0, A0f: 0.02, A1f: 0.08, B0f: -0.03, B1f: 0.06, A0y: PAW, A1y: PAW, B0y: PAW, B1y: PAW, TB: 38, TC: 13, E: 1, K: 0.6, W: 0, N: 0, FAT: 1 },
    dog: { Rf: -0.52, Ry: 0.8, Cf: 0.46, Cy: 0.78, M: 0.0, Hf: 0.34, Hy: 0.56, P: -4, T: 30, O: 0, A0f: 0.0, A1f: 0.07, B0f: -0.05, B1f: 0.06, A0y: PAW, A1y: PAW, B0y: PAW, B1y: PAW, TB: 62, TC: 30, E: 1, K: 0.5, W: 0, N: 0, FAT: 1 }
  };
  // seconds: how long it takes to get there. gait 1 walk, 2 trot, 3 gallop. low: legs work under a lowered body.
  // rest: 'sit' or 'down'. From there it gets up by a way of its own, see ROUTES
  const POSES = {
    standing: { seconds: 0.7, cat: {}, dog: {} },
    sitting: { seconds: 0.9, rest: 'sit',
      cat: { Rf: -0.3, Ry: 0.31, Cf: 0.1, Cy: 0.8, M: 0.05, Hf: 0.12, Hy: 0.45, T: 56, A0f: 0.12, A1f: 0.16, B0f: 0.3, B1f: 0.34, TB: -58, TC: -30, W: 1, FAT: 1.04 },
      dog: { Rf: -0.34, Ry: 0.29, Cf: 0.1, Cy: 0.79, M: 0.03, Hf: 0.14, Hy: 0.56, T: 40, A0f: 0.12, A1f: 0.17, B0f: 0.32, B1f: 0.36, TB: 4, TC: 20, W: 1, FAT: 1.02 } },
    lying: { seconds: 1.1, rest: 'down',
      cat: { Rf: -0.54, Ry: 0.27, Cf: 0.36, Cy: 0.33, M: 0.0, Hf: 0.27, Hy: 0.42, T: 56, A0f: 0.44, A1f: 0.52, B0f: 0.36, B1f: 0.3, TB: -12, TC: 7, W: 1, FAT: 1.02 },
      dog: { Rf: -0.56, Ry: 0.24, Cf: 0.36, Cy: 0.33, M: 0.0, Hf: 0.25, Hy: 0.55, T: 38, A0f: 0.48, A1f: 0.56, B0f: 0.36, B1f: 0.3, TB: -4, TC: 12, W: 1, FAT: 1 } },
    loaf: { seconds: 1.2, rest: 'down',
      cat: { Rf: -0.38, Ry: 0.29, Cf: 0.3, Cy: 0.31, M: 0.07, Hf: 0.2, Hy: 0.36, T: 60, E: 0.55, K: 0.35, A0f: 0.12, A1f: 0.14, B0f: 0.22, B1f: 0.22, TB: -62, TC: -34, W: 1, N: 1, FAT: 1.12 },
      dog: { Rf: -0.56, Ry: 0.24, Cf: 0.34, Cy: 0.28, M: 0.0, Hf: 0.5, Hy: 0.0, P: -6, T: 34, E: 0.6, K: 0, A0f: 0.44, A1f: 0.5, B0f: 0.36, B1f: 0.3, TB: -8, TC: 8, W: 1, FAT: 1 } },
    sleeping: { seconds: 1.6, rest: 'down',
      cat: { Rf: -0.34, Ry: 0.28, Cf: 0.24, Cy: 0.25, M: 0.13, Hf: 0.33, Hy: 0.03, P: -22, T: 58, O: 14, E: 0, K: 0.35, A0f: 0.1, A1f: 0.1, B0f: 0.2, B1f: 0.2, TB: -72, TC: -21, W: 1, N: 1, FAT: 1.12 },
      dog: { Rf: -0.5, Ry: 0.25, Cf: 0.26, Cy: 0.25, M: 0.06, Hf: 0.42, Hy: -0.06, P: -12, T: 24, O: 8, E: 0, K: -0.2, A0f: 0.36, A1f: 0.4, B0f: 0.34, B1f: 0.3, TB: -40, TC: -26, W: 1, FAT: 1.05 } },
    stretching: { seconds: 0.9,
      cat: { Rf: -0.62, Ry: 0.84, Cf: 0.32, Cy: 0.36, M: -0.05, Hf: 0.4, Hy: 0.14, P: 12, T: 26, E: 0.1, K: -0.3, A0f: 0.6, A1f: 0.68, B0f: -0.04, B1f: 0.06, TB: 72, TC: 10 },
      dog: { Rf: -0.52, Ry: 0.82, Cf: 0.3, Cy: 0.36, M: -0.04, Hf: 0.36, Hy: 0.26, P: 10, T: 28, E: 0.2, K: 0, A0f: 0.56, A1f: 0.64, B0f: -0.05, B1f: 0.06, TB: 62, TC: 26 } },
    grooming: { seconds: 0.9, rest: 'sit', from: 'sitting',
      cat: { Hf: 0.17, Hy: 0.33, P: -30, T: 60, O: 10, E: 0.15, A0f: 0.4, A0y: 0.84 },
      dog: { Hf: 0.1, Hy: 0.5, P: -10, T: 34, O: 30, E: 0.25, B0f: 0.5, B0y: 0.86, W: 0.4 } },
    sniffing: { seconds: 0.7,
      cat: { Cy: 0.66, Hf: 0.5, Hy: -0.32, P: -34, T: 20, K: 0.9, TB: 24, TC: 12 },
      dog: { Cy: 0.7, Hf: 0.5, Hy: -0.4, P: -44, T: 16, K: 0.3, TB: 50, TC: 24 } },
    playing: { seconds: 0.55,
      cat: { Rf: -0.44, Ry: 0.5, Cf: 0.3, Cy: 0.6, Hf: 0.32, Hy: 0.34, T: 26, K: 1, A0f: 0.5, A0y: 0.7, A1f: 0.14, B0f: 0.14, B1f: 0.2, TB: 6, TC: 15, W: 0.7 },
      dog: { Rf: -0.5, Ry: 0.84, Cf: 0.34, Cy: 0.42, Hf: 0.36, Hy: 0.4, P: 8, T: 34, K: 0.8, A0f: 0.4, A1f: 0.5, TB: 70, TC: 24 } },
    happy: { seconds: 0.5,
      cat: { Hy: 0.44, Hf: 0.36, P: 14, T: 44, O: 8, E: 0.12, K: 0.8, TB: 84, TC: 7 },
      dog: { Hy: 0.62, P: 12, T: 44, K: 0.4, TB: 70, TC: 30 } },
    tumbled: { seconds: 0.3, rest: 'sit',
      cat: { Rf: -0.26, Ry: 0.27, Cf: -0.02, Cy: 0.74, Hf: 0.1, Hy: 0.44, P: 8, T: 58, O: -10, K: -0.5, A0f: 0.36, A0y: 0.42, A1f: 0.34, A1y: 0.5, B0f: 0.6, B1f: 0.66, B0y: 0.12, B1y: 0.12, TB: -6, TC: 14, W: 0.2, FAT: 1.05 },
      dog: { Rf: -0.3, Ry: 0.26, Cf: -0.02, Cy: 0.72, Hf: 0.12, Hy: 0.54, P: 8, T: 56, O: -12, K: -0.2, A0f: 0.36, A0y: 0.4, A1f: 0.34, A1y: 0.48, B0f: 0.62, B1f: 0.68, B0y: 0.12, B1y: 0.12, TB: 0, TC: 16, W: 0.2 } },
    walking: { seconds: 0.5, gait: 1, cat: { Cy: 0.75, Hf: 0.47, Hy: 0.28, T: 34, TB: 46, TC: 12 }, dog: { Hf: 0.38, Hy: 0.5, T: 20 } },
    trotting: { seconds: 0.45, gait: 2, cat: { Hf: 0.48, Hy: 0.3, T: 16, TB: 62, TC: 8, K: 0.8 }, dog: { Hf: 0.4, Hy: 0.5, T: 14, TB: 70, TC: 26 } },
    running: { seconds: 0.35, gait: 3, cat: { Hf: 0.52, Hy: 0.16, T: 8, TB: 14, TC: 6, K: -0.2 }, dog: { Hf: 0.5, Hy: 0.3, T: 8, TB: 26, TC: 14, K: -0.6 } },
    begging: { seconds: 0.6, rest: 'sit',
      cat: { Rf: -0.12, Ry: 0.5, Cf: 0.06, Cy: 1.12, Hf: 0.12, Hy: 0.42, P: 12, T: 40, A0f: 0.3, A0y: 1.02, A1f: 0.32, A1y: 0.9, B0f: 0.12, B1f: 0.2, TB: -4, TC: 12, W: 0.8 },
      dog: { Rf: -0.12, Ry: 0.6, Cf: 0.06, Cy: 1.2, Hf: 0.14, Hy: 0.5, P: 14, T: 36, A0f: 0.34, A0y: 1.06, A1f: 0.36, A1y: 0.94, B0f: 0.06, B1f: 0.16, TB: 30, TC: 24, W: 0.5 } },
    jumping: { seconds: 0.16,
      cat: { Rf: -0.6, Ry: 0.8, Cf: 0.54, Cy: 0.92, Hf: 0.46, Hy: 0.26, P: 8, T: 10, A0f: 0.52, A0y: 0.72, A1f: 0.4, A1y: 0.62, B0f: -0.56, B0y: 0.44, B1f: -0.48, B1y: 0.36, TB: 10, TC: 10, K: 0.3 },
      dog: { Rf: -0.54, Ry: 0.8, Cf: 0.48, Cy: 0.94, Hf: 0.44, Hy: 0.42, P: 8, T: 10, A0f: 0.5, A0y: 0.7, A1f: 0.38, A1y: 0.6, B0f: -0.56, B0y: 0.44, B1f: -0.48, B1y: 0.36, TB: 40, TC: 20, K: 0.7 } },
    ducking: { seconds: 0.14, gait: 3, low: 0.5,
      cat: { Ry: 0.46, Cy: 0.42, Hf: 0.5, Hy: 0.02, P: -4, T: 10, K: -1, TB: 2, TC: 2 },
      dog: { Ry: 0.46, Cy: 0.42, Hf: 0.5, Hy: 0.06, P: -4, T: 10, K: -1, TB: 6, TC: 6 } },
    // Something was said, or something smells good: tall, ears up, one paw off the ground
    alert: { seconds: 0.4,
      cat: { Cy: 0.79, Hf: 0.38, Hy: 0.46, P: 4, T: 40, K: 1, A0f: 0.14, A0y: 0.24, TB: 74, TC: 5 },
      dog: { Cy: 0.81, Hf: 0.32, Hy: 0.64, P: 3, T: 34, K: 1, A0f: 0.18, A0y: 0.3, TB: 66, TC: 26 } },
    // The nose under an arm, and up: keep going
    nudging: { seconds: 0.55,
      cat: { Cy: 0.72, Hf: 0.46, Hy: 0.2, P: -10, T: 26, O: 16, E: 0.15, K: 0.2, TB: 84, TC: 4 },
      dog: { Cy: 0.68, Hf: 0.5, Hy: 0.18, P: -6, T: 22, O: 6, E: 0.75, K: -0.2, TB: 54, TC: 24 } },
    // Lying against somebody, the head heavy
    cuddling: { seconds: 1.3, rest: 'down', from: 'lying',
      cat: { Hf: 0.3, Hy: 0.3, P: 4, O: 20, E: 0.1, K: 0.3, N: 0.6, FAT: 1.08 },
      dog: { Rf: -0.5, Hf: 0.36, Hy: 0.36, P: 8, O: 22, T: 44, E: 0.28, K: -0.3, TB: -20, TC: -8, FAT: 1.03 } },
    // Low on all fours, all eyes: about to pounce
    crouching: { seconds: 0.45,
      cat: { Rf: -0.5, Ry: 0.5, Cf: 0.4, Cy: 0.4, M: 0.03, Hf: 0.42, Hy: 0.12, P: 2, T: 16, K: 1, A0f: 0.12, A1f: 0.2, B0f: 0.1, B1f: 0.2, TB: 0, TC: 3, W: 0.3 },
      dog: { Rf: -0.5, Ry: 0.6, Cf: 0.42, Cy: 0.46, Hf: 0.44, Hy: 0.16, P: 2, T: 18, K: 0.6, A0f: 0.2, A1f: 0.3, B0f: 0.02, B1f: 0.12, TB: 20, TC: 10, W: 0.2 } },
    stalking: { seconds: 0.5, gait: 1, low: 0.6,
      cat: { Rf: -0.58, Ry: 0.56, Cf: 0.5, Cy: 0.48, M: 0.02, Hf: 0.5, Hy: 0.06, P: 0, T: 12, K: 0.9, TB: 2, TC: 4 },
      dog: { Ry: 0.68, Cy: 0.6, Hf: 0.54, Hy: 0.02, P: 0, T: 12, K: 0.2, TB: 16, TC: 10 } },
    // Sitting, a paw out: play with me, give me some
    pawing: { seconds: 0.4, rest: 'sit', from: 'sitting',
      cat: { Rf: -0.26, Cf: 0.13, Cy: 0.82, Hf: 0.16, Hy: 0.44, T: 40, K: 0.9, A0f: 0.5, A0y: 0.62 },
      dog: { Cf: 0.12, Cy: 0.8, Hy: 0.58, P: 6, T: 40, O: 6, K: 0.6, A0f: 0.46, A0y: 0.52 } },
    // The same paw, and it means no
    refusing: { seconds: 0.5, rest: 'sit', from: 'sitting',
      cat: { Rf: -0.32, Cf: 0.05, Cy: 0.82, M: 0.08, Hf: -0.02, Hy: 0.44, P: 14, T: 70, O: -8, E: 0.45, K: -0.8, A0f: 0.5, A0y: 0.66, TB: -20, TC: -10 },
      dog: { Cf: 0.05, Hf: 0.04, Hy: 0.56, P: 12, T: 70, O: -8, E: 0.5, K: -0.6, A0f: 0.46, A0y: 0.56 } },
    // Fallen asleep in the middle of it, legs out behind
    flopped: { seconds: 0.6, rest: 'down',
      cat: { Rf: -0.5, Ry: 0.24, Cf: 0.3, Cy: 0.24, Hf: 0.42, Hy: -0.04, P: -8, T: 40, O: 24, E: 0, K: 0.2, A0f: 0.46, A1f: 0.54, B0f: -0.3, B1f: -0.22, TB: -6, TC: 4, FAT: 1.06 },
      dog: { Rf: -0.46, Ry: 0.24, Cf: 0.34, Cy: 0.24, Hf: 0.46, Hy: -0.04, P: -4, T: 34, O: 14, E: 0, K: -0.3, A0f: 0.5, A1f: 0.56, B0f: -0.36, B1f: -0.28, TB: -4, TC: 6, FAT: 1.05 } },
    // The front paws were faster than the rest
    stumbling: { seconds: 0.18,
      cat: { Rf: -0.5, Ry: 0.78, Cf: 0.4, Cy: 0.42, Hf: 0.42, Hy: 0.0, P: -16, T: 14, E: 0.3, K: -0.6, A0f: -0.12, A1f: 0.36, TB: 60, TC: 4 },
      dog: { Rf: -0.44, Ry: 0.8, Cf: 0.4, Cy: 0.4, Hf: 0.42, Hy: 0.02, P: -18, T: 14, E: 0.3, K: -0.5, A0f: -0.14, A1f: 0.4, TB: 60, TC: 20 } }
  };
  // Every pose as plain numbers, once per animal
  const SHEET = {};
  for (const kind of ['cat', 'dog']) {
    SHEET[kind] = {};
    for (const name in POSES) {
      const P = POSES[name], all = Object.assign({}, STAND[kind], P.from ? POSES[P.from][kind] : null, P[kind]), v = new Float32Array(CH);
      NAMES.forEach((n, i) => { v[i] = all[n]; });
      SHEET[kind][name] = v;
    }
  }
  // The little one: the dog's poses, carried lower, and never deeper in the ground than it is round
  SHEET.pup = {};
  for (const name in POSES) { const v = SHEET.pup[name] = SHEET.dog[name].slice(); v[I.Ry] = Math.max(0.9 * v[I.Ry], 0.3); v[I.Cy] = Math.max(0.9 * v[I.Cy], 0.31); v[I.Hy] = Math.max(v[I.Hy] * 0.86, 0.02); v[I.K] *= 0.5; }
  // Luna is a round Persian on short legs: a cat's poses, carried lower, the head tucked in
  SHEET.luna = {};
  for (const name in POSES) { const v = SHEET.luna[name] = SHEET.cat[name].slice(); v[I.Ry] = Math.max(0.94 * v[I.Ry], 0.455); v[I.Cy] = Math.max(0.94 * v[I.Cy], 0.45); v[I.Hy] = Math.max(v[I.Hy] * 0.9, 0.06); v[I.Hf] *= 0.88; }
  SHEET.saga = {};
  for (const name in POSES) SHEET.saga[name] = SHEET.dog[name].slice();
  /* Nobody holds itself like anybody else. Haru: neck up, ears up. Saga: a softer
     back, the head a little low and to one side, as herding dogs carry it. Bambi:
     bottom up, nose up. Misi: long and light. Luna: a cushion */
  const OWN = {
    dog: { standing: { Hy: 0.05, K: 0.35, TB: 6 }, sitting: { Cf: 0.03, Cy: 0.025, Hy: 0.05, K: 0.4 }, walking: { Hy: 0.07, K: 0.25, TB: 8 }, trotting: { Hy: 0.05, K: 0.3 }, lying: { Hy: 0.05, K: 0.3 }, happy: { K: 0.3 } },
    saga: { standing: { Hy: -0.07, Hf: 0.05, O: 5, TB: -14 }, sitting: { Rf: 0.03, Cy: -0.03, Hy: -0.05, Hf: 0.05, O: 8, B0f: 0.05 }, walking: { Hy: -0.15, Hf: 0.06, TB: -16 }, trotting: { Hy: -0.12, Hf: 0.05, TB: -18 }, running: { Hy: -0.06, TB: -8 }, lying: { Hy: -0.06, O: 9 }, sniffing: { TB: -10 } },
    pup: { standing: { Ry: 0.03, Cy: -0.02, P: 4, TB: 8 }, sitting: { Rf: 0.05, B0f: 0.1, B1f: 0.16, Hy: 0.03, P: 5 }, walking: { Ry: 0.02, P: 5, TB: 10 }, trotting: { P: 4, TB: 8 }, playing: { Cy: -0.04, Ry: 0.03 } },
    cat: { standing: { TB: 14, TC: -3 }, sitting: { Cy: 0.03, Hy: 0.03 }, walking: { TB: 22, TC: -3, Hy: 0.03 }, trotting: { TB: 14 }, playing: { Cy: 0.03 } },
    luna: { standing: { Hy: -0.02, TB: -4 }, sitting: { Rf: 0.03, Cf: -0.03, E: -0.15 }, walking: { TB: 4, Hy: -0.02 }, lying: { E: -0.25 }, trotting: { TB: -20 } }
  };
  for (const kind in OWN) for (const name in OWN[kind]) for (const n in OWN[kind][name]) SHEET[kind][name][I[n]] += OWN[kind][name][n];
  // Rump and legs lead, the head comes a little later, the tail last
  const LAG = new Float32Array(CH).fill(0);
  for (const n of ['Hf', 'Hy', 'P', 'T', 'O', 'E', 'K']) LAG[I[n]] = 0.14;
  LAG[I.TB] = LAG[I.TC] = 0.2; LAG[I.Cf] = LAG[I.Cy] = 0.06;
  // Getting up it is the other way round: first it looks up, then comes the body
  const LEAD = new Float32Array(CH).fill(0.12);
  for (const n of ['Hf', 'Hy', 'P', 'T', 'O', 'E', 'K']) LEAD[I[n]] = 0;
  LEAD[I.TB] = LEAD[I.TC] = 0.24;

  /* Between lying and standing lies a moment in which the weight is on one half of
     the body. Which half, everybody decides anew each time: [what, share of the way, how often] */
  const HALFWAY = {
    hind: { Rf: -0.5, Ry: 0.7, Cf: 0.4, Cy: 0.4, M: 0, Hf: 0.36, Hy: 0.36, P: -8, W: 0 },          // bottom first, like a bow
    seat: { Rf: -0.42, Ry: 0.32, Cf: 0.14, Cy: 0.68, M: 0.03, Hf: 0.22, Hy: 0.5, W: 0.8 },       // front first, by way of sitting
    hunch: { Rf: -0.4, Ry: 0.55, Cf: 0.32, Cy: 0.52, M: 0.15, Hf: 0.3, Hy: 0.16, P: -14, W: 0.3 }, // a cat's round back
    elbow: { Rf: -0.52, Ry: 0.72, Cf: 0.38, Cy: 0.42, M: 0, Hf: 0.34, Hy: 0.4, W: 0 },            // elbows down first
    fold: { Rf: -0.5, Ry: 0.46, Cf: 0.4, Cy: 0.5, M: 0.04, Hf: 0.32, Hy: 0.36, W: 0.5 },          // all four at once
    push: { Rf: -0.44, Ry: 0.62, Cf: 0.24, Cy: 0.72, M: 0.02, Hf: 0.4, Hy: 0.3, P: -8, W: 0.2 }     // from sitting: the head goes forward, the bottom follows
  };
  const ROUTES = {
    dog: { up: [['hind', 0.52, 6], ['seat', 0.46, 3]], down: [['elbow', 0.5, 4], ['seat', 0.45, 5], ['fold', 0.5, 2]], rise: [['push', 0.5, 1]] },
    cat: { up: [['hunch', 0.5, 5], ['seat', 0.48, 3], ['hind', 0.5, 2]], down: [['fold', 0.5, 5], ['seat', 0.45, 4], ['hunch', 0.45, 2]], rise: [['push', 0.5, 1]] }
  };
  const ROUTE = {};
  for (const kind in SHEET) {
    ROUTE[kind] = {};
    const low = kind === 'pup' ? 0.9 : kind === 'luna' ? 0.95 : 1, of = ROUTES[kind === 'cat' || kind === 'luna' ? 'cat' : 'dog'];
    for (const way in of) ROUTE[kind][way] = of[way].map(([name, share, often]) => {
      const v = new Float32Array(CH).fill(NaN); for (const n in HALFWAY[name]) v[I[n]] = HALFWAY[name][n] * (n === 'Ry' || n === 'Cy' ? low : 1);
      return { v, share, often };
    });
  }
  // From a to b in one stretch of the way (h long), arriving with the speed it had: no corners in a movement
  const glide = (a, b, va, vb, h, u) => { const q = u * u, w = q * u; return (2 * w - 3 * q + 1) * a + (w - 2 * q + u) * h * va + (3 * q - 2 * w) * b + (w - q) * h * vb; };
  const FEET = [I.A0f, I.A1f, I.B0f, I.B1f], ON = [I.Cf, I.Cf, I.Rf, I.Rf], FOOT = new Uint8Array(CH); for (const i of FEET) FOOT[i] = FOOT[i + 1] = 1;

  /* When each foot comes down, as a share of the step (front near, front far, hind
     near, hind far), for how long it stays, how high it is lifted. c, r: how far chest
     and rump go up and down, and when in the step they are highest; twice per step,
     except in a gallop. n: the head against it. Walking, the body goes over the
     standing leg like over a stick; trotting, it sinks in and flies; galloping, it
     folds up and opens */
  const GAIT = [null,
    { at: [0.25, 0.75, 0, 0.5], down: 0.63, up: 0.15, c: 0.02, cAt: 0.06, r: 0.016, rAt: 0.31, beat: 2, n: 0.6 },
    { at: [0, 0.5, 0.5, 0], down: 0.42, up: 0.26, c: 0.045, cAt: 0.46, r: 0.04, rAt: 0.47, beat: 2, n: 0.75 },
    { at: [0.5, 0.62, 0, 0.1], down: 0.28, up: 0.36, c: 0.1, cAt: 0.24, r: 0.1, rAt: 0.7, beat: 1, n: 0.7 }
  ];
  // Its own way of moving and being, see `ways` in js/data/characters.js
  const WAYS = { tempo: 1, bounce: 1, roll: 1, lift: 1, nod: 1, sleepy: 1, habits: { look: 1 } };
  const LIGHT = { body: '#5a3a66', shade: '#24132f', rim: '#ffd0c0', rimSide: 1, rimPower: 0.8, show: 0.5, warm: 0, warmAt: null, warmReach: 0.92, warmColor: '#ffb060', glow: 0 };
  const COLORS = ['body', 'shade', 'rim', 'warmColor'];
  const FLOOR = 1.8;                                                    // the ground is seen at a slant: a step into the distance covers less of the picture
  const YAW = { front: 0.0, right: HALF, left: -HALF, away: PI };
  const PINK = [1, 0.62, 0.66], TONGUE = [1, 0.5, 0.55], MOUTH = [0.42, 0.13, 0.17], DARK = [0.1, 0.07, 0.1], WHITE = [1, 1, 1], GOLD = [1, 0.82, 0.32], CENTRE = [1, 0.86, 0.4];
  const HEARTS = Array.from('♥♥♡').map(glyph), TINY = Array.from('·♥').map(glyph), DROPS = Array.from("·.'•").map(glyph), NOTE = [[1, 0.42, 0.6], [1, 0.62, 0.74], [1, 0.8, 0.84], [1, 0.52, 0.5]];

  /* ---------- One animal ---------- */

  const way0 = q => !(q.v[I.Cy] > q.v[I.Ry]);                                // which half moves first

  class Pet {
    constructor(S, o) {
      this.S = S; this.o = o; this.kind = BUILD[o.kind] ? o.kind : 'cat'; this.pup = this.kind === 'pup'; this.dog = this.pup || this.kind === 'dog' || this.kind === 'saga'; this.ways = Object.assign({}, WAYS, (typeof CHARACTERS !== 'undefined' && CHARACTERS[this.kind] || {}).ways);
      // Its own dice: a pet must not change the weather around it
      this.rand = Noise.rng((((WOL.petSeed = (WOL.petSeed || 0) + 1) * 7919) + ((typeof Weather !== 'undefined' && Weather.seed) || Date.now())) >>> 0);
      this.at = { x: o.x === undefined ? S.cols / 2 : o.x, y: o.y === undefined ? S.rows : o.y, scale: o.scale || 30 };
      this.tilt = 0; this.lift = 0; this.shy = !!o.shy; this.ground = null;
      this.lit = { rimSide: 1, rimPower: 0.8, show: 0.5, warm: 0, warmAt: null, warmReach: 0.92, glow: 0 };
      for (const k of COLORS) this.lit[k] = new Float32Array(3);
      this.light(LIGHT); if (o.lighting) this.light(o.lighting);
      this.looks(); this.dress(o.wear || null);
      this.c = new Float32Array(CH); this.from = new Float32Array(CH); this.v = new Float32Array(CH); this.cv = new Float32Array(CH); this.cv0 = new Float32Array(CH); this.feet = [0, 1, 2, 3].map(() => [0, 0, 0]); this.sweep = 0.2; this.yv = 0; this.via = null; this.steps = [0, 1, 2, 3].map(() => ({ x0: 0, y0: 0, x1: 0, y1: 0, s: 0, w: 1, up: 0 })); this.lag = LAG;
      this.facing = o.facing || 'right'; this.yaw = this.yawFrom = this.yawTo = this.angle(this.facing); this.q = 1; this.turn = 1;
      this.name = 'standing'; this.p = 1; this.seconds = 1; this.queue = []; this.wait = 0;
      this.t = this.rand() * 60; this.phase = this.rand(); this.gait = [0, 0, 0, 0]; this.speed = 0; this.moving = 0;
      this.lastX = this.at.x; this.long = 1; this.driven = null; this.yawWas = this.yaw; this.spinning = 0; this.bend = 0; this.bendV = 0; this.steer_ = 0; this.load = 0; this.loadFor = 0; this.leapIn = 0; this.cock = 0; this.cockTo = 0; this.cockFor = 0; this.yawn = 0; this.lick = 0; this.wiggle = 0; this.thump = 0; this.trip = null; this.life = null;
      this.gaze = 0; this.gazeYaw = 0; this.gazePitch = 0; this.target = null; this.interest = 0; this.bored = this.rand() * 2;
      this.blink = 0; this.nextBlink = 1 + this.rand() * 4; this.slow = 0; this.flick = [0, 0]; this.nextFlick = 1 + this.rand() * 5;
      this.glance = 0; this.glanceTo = 0; this.nextGlance = 2 + this.rand() * 5;
      this.air = 0; this.airV = 0; this.airUp = 1; this.fly = null; this.flight = 0; this.arc = 0; this.skip = 0; this.skipTo = 0; this.squash = 0; this.squashV = 0; this.perk = 0; this.wag = 0; this.wild = 0; this.pant = 0; this.earX = 0; this.earV = 0; this.shake = 0;
      this.motes = []; this.marks = {}; this.tail = new Float32Array(16); this.joints = new Float32Array(3);
      this.fur = null; this.clock = 9; this.dirty = true; this.ix = this.iy = 0; this.px = this.py = 0;
      this.pose(o.pose || 'standing', { seconds: 0 });
      this.update(0);
    }

    /* ---------- Looks ---------- */

    looks() {
      const C = typeof CHARACTERS !== 'undefined' && CHARACTERS[this.kind] || {}, dog = this.dog;
      const c = this.C = { coat: rgb(C.coat || '#c98a4e'), belly: rgb(C.belly || '#f7e3c6'), marks: rgb(C.marks || '#8a5426'), eyes: rgb(C.eyes || (dog ? '#2a1610' : '#a8d86a')), nose: rgb(C.nose || (dog ? '#2a1a1c' : '#f08a8a')),
        collar: C.collar ? rgb(C.collar) : null, pattern: C.pattern || 'plain', size: C.size || 1, fur: C.fur === undefined ? 0.4 : C.fur, curl: C.curl || 0, ears: C.ears || (dog ? 'floppy' : 'pointed'), tail: C.tail || (dog ? 'curly' : 'long') };
      this.B = BUILD[this.kind]; this.title = C.name || '';
      this.tailLong = c.tail === 'short' ? 0.3 : c.tail === 'fluffy' ? 0.92 : 1; this.tailFat = (c.tail === 'fluffy' ? 1.9 : 1) * (1 + 0.5 * c.fur);
      const to = (m, k) => { for (let i = 0; i < 3; i++) MC[i] += (m[i] - MC[i]) * k; };
      const start = () => { MC[0] = c.coat[0]; MC[1] = c.coat[1]; MC[2] = c.coat[2]; };
      const P = c.pattern, me = this;
      // u: 0 rump, 1 chest, 1.4 neck. ny: -1 back, 1 belly
      this.coat = (u, nx, ny) => {
        start();
        if (P === 'tabby') { if (ny < 0.4) to(c.marks, 0.75 * smooth(0.1, 0.55, Math.sin((u * me.bands + ny * 0.22 + 0.12) * TAU)) * smooth(0.42, 0.05, ny)); to(c.belly, 0.85 * smooth(0.42, 0.72, ny + (u > 0.95 ? (u - 0.95) * 0.7 : 0))); }
        else if (P === 'patches') { const n = Noise.noise2(u * 2.1 + 3.3, ny * 0.8 + 7.7) + (ny < -0.2 ? 0.12 : 0); to(c.marks, 0.9 * smooth(0.04, 0.2, n)); to(c.belly, 0.95 * smooth(0.3, 0.6, ny + (u > 0.9 ? (u - 0.9) * 1.2 : 0))); }
        else if (P === 'calico') {
          // Orange shoulders, a dark tabby saddle, orange and dark on the rump. White below and in front, with a clear border
          const q = u + 0.06 * Math.sin(ny * 4 + 1), fore = Math.max(nx * me.sn, me.cs * 0.9);
          const dark = q < 0.3 ? smooth(0.05, 0.3, Noise.noise2(q * 6 + 2, ny * 1.4)) * 0.8 : smooth(0.27, 0.33, q) * smooth(0.76, 0.69, q);
          to(c.marks, dark);
          if (me.k > 13 && dark > 0.4) to(me.brown, 0.65 * smooth(0.35, 0.8, Math.sin((u * me.bands * 1.7 + ny * 0.3) * TAU)));
          to(c.belly, Math.max(smooth(0.2, 0.3, ny + 0.1 * Math.sin(u * 9)), u > 0.86 ? smooth(0.18, 0.34, fore + Math.max(0, ny) * 0.5) * smooth(-0.95, -0.7, ny) : 0));
        } else if (P === 'merle') {
          // Soft clouds, darker along the back. The cloak hangs over the shoulders: white only in front, under the chin
          const n = Noise.noise2(u * 3.4 + 1.7, ny * 1.5 + 4.2) + 0.4 * Noise.noise2(u * 8, ny * 3 + 9), fore = Math.max(nx * me.sn, me.cs * (1 - 1.5 * nx * nx));
          to(c.marks, clamp(0.55 * smooth(0.05, 0.4, n) + 0.4 * smooth(-0.4, -0.9, ny), 0, 0.8)); to(me.pale, 0.6 * smooth(-0.05, -0.4, n));
          to(c.belly, Math.max(smooth(0.5, 0.66, ny), smooth(0.1, 0.32, fore + 0.1 * Math.sin(ny * 6 + u * 9) + Math.max(0, ny) * 0.4 + (u > 1.05 ? 0.25 * me.cs : 0)) * smooth(0.8 - 0.75 * Math.max(0, me.cs), 0.98 - 0.75 * Math.max(0, me.cs), u)));
        } else if (P === 'border') {
          // A black saddle with a clear, wavy edge; neck, chest and belly are snow
          const q = u + 0.07 * Math.sin(ny * 5 + 0.6);
          to(c.belly, Math.max(smooth(0.3, 0.42, ny + 0.12 * Math.sin(u * 8)), smooth(0.8, 0.86, q), me.cs > 0.35 ? smooth(-0.96, -0.8, ny) : 0));
        } else if (P === 'tortie') {
          // Nothing has an edge: smoke, dark strands and brushed gold, a paler belly
          const n = Noise.noise2(u * 3.4 + 2.6, ny * 2.6 + 1.4) + 0.5 * Noise.noise2(u * 9, ny * 7 + 5), g = Noise.noise2(u * 3.8 + 9.2, ny * 3.2 + 6.3) + 0.45 * Noise.noise2(u * 11 + 4, ny * 9);
          to(c.marks, 0.72 * smooth(0.0, 0.42, n)); to(c.belly, 0.36 * smooth(0.24, 0.7, g)); to(me.pale, 0.4 * smooth(0.3, 0.9, ny));
        }
        else if (P === 'tuxedo') to(c.belly, smooth(0.2, 0.45, ny + (u > 0.85 ? (u - 0.85) * 1.6 : -0.3)));
        else to(c.belly, (P === 'points' ? 0.5 : 0.7) * smooth(0.35, 0.8, ny + (u > 0.95 ? (u - 0.95) * 0.5 : 0)));
      };
      // u: 0 at the body, 1 at the paw
      this.legCoat = (u, nx) => {
        start();
        if (P === 'calico') to(c.belly, me.hind ? smooth(0.1, 0.17, u) : me.cs > 0.4 ? 1 : smooth(0.06, 0.13, u));
        else if (P === 'merle') { to(c.marks, 0.3); to(c.belly, me.hind ? smooth(0.58, 0.68, u) : Math.max(smooth(0.42, 0.56, u), me.cs > 0.4 ? smooth(0.5, 0.1, nx * me.out) : 0)); }
        else if (P === 'border') to(c.belly, me.hind ? smooth(0.4, 0.48, u) : 1);
        else if (P === 'tortie') { const n = Noise.noise2(u * 6 + (me.hind ? 3 : 8), 2.2); to(c.marks, 0.55 * smooth(0, 0.4, n)); to(c.belly, Math.max(0.22 * smooth(0.1, 0.45, -n), 0.5 * smooth(0.86, 0.95, u))); }
        else if (P === 'tuxedo' || P === 'patches') to(c.belly, smooth(0.6, 0.72, u));
        else if (P === 'points') to(c.marks, smooth(0.35, 0.8, u));
        else { if (P === 'tabby' && me.dotsH > 13) to(c.marks, 0.6 * smooth(0.3, 0.7, Math.sin(u * 3.2 * TAU)) * smooth(0.75, 0.55, u)); to(c.belly, 0.7 * smooth(0.72, 0.9, u)); }
      };
      this.tailCoat = u => {
        start();
        if (P === 'calico') { to(c.marks, 0.28 + 0.3 * smooth(0.1, 0.7, Math.sin(u * 3.5 * TAU))); to(DARK, 0.85 * smooth(0.8, 0.87, u)); }
        else if (P === 'merle' || P === 'border') { to(c.marks, 0.6 * smooth(0.6, 0.1, u)); to(c.belly, smooth(0.62, 0.74, u)); }
        else if (P === 'tortie') { const n = Noise.noise2(u * 7 + 1, 4.4); to(c.marks, 0.6 * smooth(0, 0.4, n)); to(c.belly, Math.max(0.25 * smooth(0.1, 0.45, -n), 0.45 * smooth(0.8, 0.95, u))); }
        else if (P === 'cream') to(c.marks, 0.85 * smooth(0.05, 0.4, u));
        else if (P === 'tabby') to(c.marks, Math.max(0.75 * smooth(0.0, 0.5, Math.sin(u * (me.dotsH > 12 ? 4 : 2.5) * TAU)), smooth(0.8, 0.9, u)));
        else if (P === 'tuxedo' || P === 'patches') { if (P === 'patches') to(c.marks, 0.7 * smooth(0.5, 0.2, u)); to(c.belly, smooth(0.62, 0.76, u)); }
        else if (P === 'points') to(c.marks, smooth(0.1, 0.5, u));
      };
      this.brow = c.coat.map((v, i) => lerp(v, c.marks[i], 0.3)); this.beard = c.coat.map((v, i) => lerp(v, c.marks[i], 0.6)); this.inner = c.marks.map((v, i) => lerp(v, [0.62, 0.46, 0.46][i], 0.45)); this.pale = c.coat.map(v => Math.min(1, v * 1.32 + 0.05)); this.cream = c.belly.map((v, i) => lerp(v, [1, 0.93, 0.82][i], 0.55)); this.brown = c.marks.map((v, i) => lerp(v, c.coat[i], 0.42));
      this.headCoat = (u, nx, ny) => { start(); if (P === 'calico') to(c.marks, 0.95); else if (P === 'merle') { const n = Noise.noise2(nx * 2.6 + 3.1, ny * 2.2 + 8.2); to(c.marks, 0.2 + 0.4 * smooth(0, 0.4, n)); to(me.pale, 0.55 * smooth(-0.35, -0.8, ny) * (1 - Math.abs(nx) * 0.5)); } else if (P === 'tortie') { const n = Noise.noise2(nx * 3.1 + 1.3, ny * 3 + 2.7); to(c.marks, 0.22 + 0.4 * smooth(0, 0.4, n)); to(c.belly, 0.3 * smooth(0.1, 0.5, -n)); } else if (P === 'tabby') to(c.marks, 0.42 * smooth(-0.35, -0.75, ny)); else if (P === 'points') to(c.marks, 0.45 * smooth(-0.2, 0.7, ny)); };
      this.ear = P === 'plain' || P === 'tuxedo' ? c.coat.map(v => v * 0.82) : c.marks;
      this.dirty = true;
    }

    // What it wears: slots by hand, or what she picked in the wardrobe
    dress(wear) {
      const K = WOL.Looks, find = id => typeof id !== 'string' ? { wear: id } : typeof Catalog !== 'undefined' ? Catalog.get(id) : null;
      this.wear = wear; this.dressed = K ? K.version : 0;
      const slots = wear || (K ? K.slots(this.kind, this.o.context || K.context(this.S.id, this.S.hour ? this.S.hour() : 12) || 'default') : {}) || {};
      const w = this.worn = { collar: this.C.collar ? { color: this.C.collar } : null, scarf: null, head: [] };
      for (const s in slots) {
        const it = slots[s] && find(slots[s]);
        if (!it || !it.wear) continue;
        const n = it.wear;
        if (n.collar) w.collar = { color: rgb(n.collar.color), bell: n.collar.bell ? n.collar.bell === true ? GOLD : rgb(n.collar.bell) : null, bow: n.collar.bow ? n.collar.bow === true ? rgb(n.collar.color) : rgb(n.collar.bow) : null, tag: n.collar.tag ? rgb(n.collar.tag) : null };
        if (n.scarf) w.scarf = { color: rgb(n.scarf.color), stripe: n.scarf.stripe ? rgb(n.scarf.stripe) : null };
        for (const p of n.head || []) { const q = Object.assign({}, p); for (const k of ['cap', 'brim', 'peak', 'band', 'bead', 'lens', 'frame', 'pom']) if (typeof q[k] === 'string') q[k] = rgb(q[k]); w.head.push(q); }
      }
      this.dirty = true;
      return this;
    }

    light(o) {
      const L = this.lit;
      for (const k in o) if (COLORS.includes(k)) setColor(L[k], o[k]); else L[k] = o[k];
      return this;
    }

    get busy() { return this.p < 1 || this.queue.length > 0 || this.wait > 0 || !!this.trip; }
    get big() { return 1 + (this.pup ? 0.5 : this.dog ? 0.26 : 0.46) * smooth(42, 14, this.at.scale / (this.near || 1)); }                                // small ones are drawn a little larger, or nobody would see who it is
    get H() { return this.B.H * this.C.size * this.big; }                                       // shoulder height in heights of him
    get height() { return this.H * 1.5 * this.at.scale / this.S.aspect; }
    get width() { return this.H * 2.6 * this.at.scale; }
    get awake() { return this.name !== 'sleeping' && this.name !== 'flopped'; }

    /* ---------- Doing something ---------- */

    pose(name, o) {
      if (!POSES[name]) throw new Error('No such pose for a pet: ' + name);
      this.queue.length = 0; this.wait = 0; this.trip = null;
      return this.take(name, o || {});
    }
    take(name, o) {
      if (o.then !== undefined) this.queue = (Array.isArray(o.then) ? o.then.slice() : [o.then]).concat(this.queue);
      if (name !== this.name || o.seconds === 0) {
        const P = POSES[name], was = POSES[this.name].rest || 'up', now = P.rest || 'up', r = this.rand;
        this.from.set(this.c); this.cv0.set(this.cv); this.name = name; this.P = P; this.to = SHEET[this.kind][name];
        let s = o.seconds === undefined ? P.seconds : o.seconds;
        // Never twice the same: a little faster or slower, by one way or by another
        this.via = null; this.lag = was !== 'up' && now === 'up' ? LEAD : LAG;
        if (s > 0.2 && !this.shy) {
          s *= (0.86 + 0.34 * r()) / this.ways.tempo * (o.seconds === undefined && this.wild > 0.5 ? 0.7 : 1);
          if (was === 'down' && now === 'up') s = Math.max(s, 0.8 / this.ways.tempo);
          const way = was === now ? null : was === 'sit' && now === 'up' ? 'rise' : now === 'down' && was === 'up' ? 'down' : was === 'down' && now === 'up' ? 'up' : null;
          if (way && s > 0.4) { const all = ROUTE[this.kind][way]; let sum = 0; for (const q of all) sum += q.often; let k = r() * sum; for (const q of all) if ((k -= q.often) <= 0) { this.via = q; break; } this.viaBy = 0.8 + 0.35 * r(); this.viaAt = clamp(this.via.share + (r() - 0.5) * 0.12, 0.3, 0.65); }
        }
        this.seconds = s; this.p = s > 0 ? 0 : 1; this.since = 0; this.thud = now !== 'up' && was !== now;
        // The paws do not slide: they are set down one after the other
        const first = r() < 0.5 ? 0 : 1, hind = this.via ? way0(this.via) : r() < 0.5;
        for (let i = 0; i < 4; i++) {
          const q = this.steps[i], c = this.c, T = this.to, on = ON[i], f = FEET[i];
          q.x0 = c[on] + c[f]; q.y0 = c[f + 1]; q.x1 = T[on] + T[f]; q.y1 = T[f + 1];
          const far = Math.abs(q.x1 - q.x0), order = ((i > 1) === hind ? 0 : 0.34) + ((i & 1) === first ? 0 : 0.17), ground = q.y0 < 0.12 && q.y1 < 0.12;
          q.w = s > 0.35 ? 0.46 : 1; q.s = s > 0.35 ? order : 0; q.up = ground && far > 0.05 ? Math.min(0.15, 0.03 + far * 0.3) : 0;
        }
        this.clock = 9;
      }
      return this.p < 1 ? this.seconds : 0;
    }
    next() {
      while (this.queue.length && !this.wait) {
        const s = this.queue.shift();
        if (typeof s === 'number') this.wait = s;
        else if (typeof s === 'function') s(this);
        else if (Array.isArray(s)) { this.take(s[0], s[1] || {}); break; }
        else { this.take(s, {}); break; }
        if (this.trip) break;
      }
    }
    angle(f) { return typeof f === 'number' ? f : f in YAW ? YAW[f] : HALF; }
    face(f, seconds) {
      const to = near(this.yaw, this.angle(f));
      this.facing = f;
      if (Math.abs(to - this.yaw) < 0.01) return 0;
      // Turning round, it shows us its face, never its back
      this.yawFrom = this.yaw; this.yawTo = Math.abs(to - this.yaw) > 3 && Math.abs(Math.sin(to)) > 0.7 && Math.abs(this.yaw) < 2 ? -this.yaw : to;
      const wide = Math.abs(this.yawTo - this.yaw);
      this.turn = seconds === undefined ? 0.35 + 0.28 * wide : seconds > 0.1 ? Math.max(seconds, 0.24 * wide) : seconds; this.q = 0;
      if (this.turn <= 0) { this.q = 1; this.yaw = this.yawTo; }
      return this.turn;
    }
    // Whoever moves it by hand says every moment where it is heading (radians, 0 to us, positive to the right) and how far it went, in cells
    steer(yaw, went, dt) {
      const d = near(this.yaw, yaw) - this.yaw;
      this.yawTo = this.yaw + d; this.facing = yaw; this.q = 1;
      this.steer_ += (clamp(d * 7, -4.6, 4.6) - this.steer_) * damp(9, dt); this.yaw += this.steer_ * dt; this.driven = went;
    }
    // Round and round on the spot, as before lying down
    circle(turns, seconds) { this.yawFrom = this.yaw; this.yawTo = this.yaw + turns * TAU; this.facing = this.yawTo; this.turn = seconds || Math.abs(turns) * 2.1; this.q = 0; return this.turn; }
    // Which way it looks along the picture: 1 right, -1 left
    get dir() { return Math.sin(this.yawTo) >= 0 ? 1 : -1; }

    go(x, o) {
      o = o || {};
      const gait = o.gait || 'walking', g = POSES[gait].gait || 1, H = this.H * this.at.scale;
      const then = o.then, dx = x - this.at.x, dy = o.y === undefined ? 0 : (o.y - this.at.y) * this.S.aspect * FLOOR, d = Math.hypot(dx, dy);
      this.queue.length = 0; this.wait = 0;
      if (d < 0.3) { if (then) { this.queue = Array.isArray(then) ? then.slice() : [then]; } return 0; }
      this.face(dy ? Math.atan2(dx, dy) : dx > 0 ? 'right' : 'left', 0.55);
      this.trip = { x, y: o.y, v: 0, top: o.speed || H * this.B.stride[g - 1] * this.B.pace[g - 1], then, gait, stop: o.stop !== false };
      this.take(gait, {});
      return d / this.trip.top;
    }
    travel(dt) {
      const T = this.trip, at = this.at, H = this.H * at.scale, dx = T.x - at.x, dy = T.y === undefined ? 0 : (T.y - at.y) * this.S.aspect * FLOOR, d = Math.hypot(dx, dy) || 1e-6;
      const facing = clamp((Math.sin(this.yaw) * dx + (dy ? Math.cos(this.yaw) * dy : 0)) / d, 0, 1);
      // Slows down before it stops, and does not slide while it is still turning
      const up = this.P.gait && this.p < 1 && this.lag === LEAD ? smooth(0.55, 0.95, this.p) : 1;
      const want = T.top * facing * up * (T.stop ? Math.min(1, Math.sqrt(d / (H * 0.9)) + 0.12) : 1);
      T.v += (want - T.v) * damp(5, dt);
      const s = Math.min(d, T.v * dt);
      at.x += s * dx / d; this.went = s;
      if (this.ground) at.y = this.ground(at.x); else if (dy) at.y += s * dy / d / this.S.aspect / FLOOR;
      if (this.size) at.scale = this.size(at.y);
      if (d - s < 0.12) {
        this.trip = null;
        const then = T.then === undefined ? 'standing' : T.then;
        this.queue = (Array.isArray(then) ? then.slice() : [then]).concat(this.queue); this.next();
      }
    }

    /* A leap in a bow: the front goes up first, the back rounds at the top, the
       front paws land first. Standing still it leaps a little way forward, and
       the next time back again. Whoever moves the animal through the air by hand
       (the game, the cabin) sets pet.fly from 1, going up, to -1, coming down. */
    hop(power) {
      if (this.air > 0.02 || this.leapIn > 0) return;
      this.leapPower = power === undefined ? 1 : power;
      if (this.shy) { this.leap(); return; }
      this.leapIn = 0.09 + 0.05 * this.leapPower; this.crouch(this.leapIn + 0.02, 0.2);          // first down, then up
    }
    leap() {
      this.airV = this.airUp = Math.sqrt(2 * 9.5 * 0.36 * this.leapPower); this.air = 0.001; this.squashV += 2.2;
      this.skipFrom = this.skip; this.skipTo = this.trip || this.driven !== null || this.o.still ? 0 : this.skip > 0.05 ? 0 : 0.42;
      this.skipWay = this.skip > 0.05 ? this.skipWay : Math.sin(this.yawTo) * 1;
    }
    // Weight on bent legs, for so many seconds. land: it comes down on them
    crouch(seconds, deep) { this.load = deep === undefined ? 0.2 : deep; this.loadFor = seconds; }
    land(power) { this.squashV -= 2.4 * (power === undefined ? 1 : power); this.earV -= 3; }
    /* The small things it does between the big ones. Which of them it is fond of
       says `habits` in js/data/characters.js */
    habit(name) {
      const r = this.rand, up = !this.P.rest, side = r() < 0.5 ? -1 : 1;
      if (name === 'tilt') { this.cockTo = side * (16 + 12 * r()); this.cockFor = 1.1 + r() * 1.8; this.perk = 1; if (r() < 0.35) this.cockNext = [0.9 + r() * 0.6, -this.cockTo]; }
      else if (name === 'yawn') { this.yawn = this.yawnFor = 1.5 + 0.5 * r(); }
      else if (name === 'lick') { this.lick = 0.9 + r() * 0.7; }
      else if (name === 'slow') { this.slow = 2 + r(); this.glanceTo = 0; }
      else if (name === 'thump') { this.thump = 1 + r() * 1.5; this.wag = Math.max(this.wag, this.thump); }
      else if (name === 'wiggle') { this.wiggle = 0.8 + r() * 0.7; }
      else if (name === 'ears') { this.perk = 1; this.flick[0] = this.flick[1] = 1; this.glanceTo = side * 45; this.nextGlance = 1.5 + r(); }
      else if (name === 'look') { this.glanceTo = side * (35 + 40 * r()); this.nextGlance = 1.2 + 2 * r(); }
      else if (name === 'shake') { if (this.P.rest !== 'down') { this.shake = 0.9; this.drops = null; } }
      else if (name === 'paw' && !this.P.rest) this.take('alert', { then: [0.9 + r() * 1.2, this.name] });
      else if (name === 'scratch' && this.name === 'sitting') this.take('grooming', { then: [1.2 + r() * 2.6, 'sitting'] });
      else if (name === 'wash' && this.name === 'sitting') this.take('grooming', { then: [2.5 + r() * 4, 'sitting'] });
      else if (name === 'stretch' && up) this.take('stretching', { then: [0.8 + r(), 'standing'] });
      else return false;
      return true;
    }
    // One of its own, by how often it does it
    fidget() { const H = this.ways.habits, list = Object.keys(H); let sum = 0; for (const k of list) sum += H[k]; let q = this.rand() * sum; for (const k of list) if ((q -= H[k]) <= 0) return this.habit(k) && k; return ''; }
    /* Up from wherever it lies, its own way: stretches at length, or shakes, or yawns
       first, or is simply up. then: what follows. Returns nothing: ask busy */
    rise(then, hurry) {
      const r = this.rand, k = r(), rest = this.P.rest, slow = this.name === 'sleeping' || this.name === 'flopped' || this.name === 'loaf' || rest === 'down' && r() < 0.4, w = this.ways, end = then === undefined ? 'standing' : then, list = [];
      if (hurry) { this.wild = Math.max(this.wild, 0.6); this.perk = 1; this.pose('standing', { seconds: 0.5, then: [0.05].concat(end) }); return; }
      if (this.name === 'sleeping' || this.name === 'flopped') { list.push([this.dog ? 'lying' : r() < 0.5 ? 'loaf' : 'lying', { seconds: 0.8 }], 0.4 + r() * 1.1); if (r() < 0.5 * w.sleepy) list.push(() => this.habit('yawn'), 1.2); else if (r() < 0.4) list.push(() => this.habit('look'), 0.6); }
      if (slow && k < 0.4 * w.sleepy) { list.push('stretching', 0.5 + r() * 1.1); if (r() < 0.35) list.push(() => this.habit('yawn'), 0.5); list.push('standing', 0.1 + r() * 0.3); }
      else if (rest === 'down' && k < 0.62) { list.push('sitting', 0.3 + r() * 1.2, 'standing', 0.1 + r() * 0.2); }
      else list.push('standing', 0.1 + r() * 0.5);
      if (slow && this.dog && r() < 0.35) list.push(() => this.habit('shake'), 0.8);
      if (Array.isArray(end)) list.push(...end); else list.push(end);
      const first = list.shift(); this.pose(Array.isArray(first) ? first[0] : first, { seconds: Array.isArray(first) ? first[1].seconds : undefined, then: list });
    }
    look(p) { this.target = p || null; }
    shakeOff(color) { this.shake = 1.35; this.drops = color || [0.82, 0.88, 1]; }
    spray(n, color, power) {
      const r = this.rand, w = this.width * 0.3, k = (power || 1) * this.H * this.at.scale;
      for (let i = 0; i < n; i++) this.motes.push({ x: this.at.x + (r() - 0.5) * w * 2, y: this.at.y - 0.4 - r() * 0.4, vx: (r() - 0.5) * k * 2.4, vy: -(0.4 + r()) * k * 0.9, a: 14, k: 1, life: 0.45 + r() * 0.4, wait: 0, s: 0, dull: 1, c: color, g: DROPS[r() * 4 | 0] });
    }

    startle(x) {
      if (this.shy) return;
      this.wild = 1; this.perk = 1;
      const dir = x === undefined ? 0 : Math.sign(x - this.at.x);
      if (!this.awake || this.name === 'loaf') { const was = this.name; this.wake = 0; this.take('lying', { seconds: 0.35, then: [2.5 + this.rand() * 2.5, was] }); }
      else { this.hop(0.8); if (!this.trip && dir && this.rand() < 0.6) this.face(dir > 0 ? 'right' : 'left', 0.35); }
      this.gazeAt = x === undefined ? null : { x, y: this.at.y - 1 }; this.interest = 1.6;
    }

    /* Somebody petted it. The sweet answer, the hearts she earns, and once in
       a while a line of its own (js/data/love-notes.js, 'pet-cat', 'pet-dog') */
    touch(x, y, o) {
      o = o || {};
      const S = this.S, k = this.kind, here = this.anchor('head'), sx = clamp(here.x / S.cols, 0, 1);
      voices();
      this.touched = (this.touched || 0) + 1;
      // How often just now: the third time they answer differently than the first
      this.fond = this.t - (this.fondAt || -99) < 9 ? (this.fond || 0) + 1 : 1; this.fondAt = this.t;
      this.perk = 1; this.wag = 3; this.hearts(this.dog ? 3 : 5);
      this.answer(this.fond, () => S.sound(this.dog ? 'bark' : 'purr', { x: sx }));
      this.interest = 2; this.gazeAt = null;
      if (typeof GameState !== 'undefined' && o.reward !== false) {
        const R = typeof Weather !== 'undefined' && Weather.renderer, u = R ? R.cw / R.dpr : 0, v = R ? R.ch / R.dpr : 0, px = { x: here.x * u, y: (here.y - 2) * v };
        const place = o.place || S.id;
        if (place && GameState.found('cameos', k + ':' + place)) GameState.reward('cameo', k + ':' + place, Object.assign({ name: this.title }, px));
        GameState.reward('pet', k, px);
      }
      if (o.note !== false && !this.shy) {
        const key = 'pet-' + k;
        // Not on the very first touches: then it is about the animal
        if (WOL.petTouches === undefined) WOL.petTouches = 0;
        if (++WOL.petTouches > 1 && this.rand() < 0.2 && S.hasNote && S.hasNote(key)) S.note(here.x, here.y - 1, key);
      }
      return true;
    }
    // What each of them does with a hand. say: its voice
    answer(n, say) {
      const r = this.rand, k = this.kind, rest = this.P.rest, asleep = !this.awake, still = this.o.still, back = this.name, sit = rest === 'down' ? back : 'sitting';
      if (this.P.gait || this.trip) { if (this.dog) { if (!still) this.hop(k === 'pup' ? 0.9 : 0.6); say(); } else { this.slow = 1; say(); } return; }
      if (k === 'dog') {
        // Haru: is that for me? She sits up nicely, tilts her head, gives a paw
        if (asleep || rest === 'down') { this.take('lying', { seconds: 0.45, then: [0.4, () => { this.habit('tilt'); say(); }, 1.6].concat(n > 1 ? ['sitting', 0.4, () => this.habit('tilt'), 1.5] : []) }); return; }
        if (n > 2 && !still) { this.take('happy', { then: [1.8, 'sitting', 0.3, () => this.habit('tilt')] }); this.hop(0.9); say(); return; }
        this.habit('tilt'); this.take(n > 1 || r() < 0.4 ? 'pawing' : 'sitting', { then: [1.8 + r(), 'sitting'] }); say();
      } else if (k === 'saga') {
        // Saga: more. The nose under the hand, and in the end all of her against you
        if (asleep) { this.habit('thump'); this.take('cuddling', { then: [4 + r() * 3, back] }); return; }
        if (n > 2 || rest === 'down') { this.habit('thump'); this.take('cuddling', { then: [5 + r() * 4, sit] }); if (n > 2) say(); return; }
        this.take('nudging', { then: [1.7 + r() * 1.2, 'sitting', 0.2, () => this.habit('thump')] }); if (r() < 0.5) say();
      } else if (k === 'pup') {
        // Bambi: everything at once
        if (asleep && n < 3) { this.habit('thump'); this.flick[0] = this.flick[1] = 1; return; }
        say(); const q = r();
        if (still || rest === 'down' && q < 0.5) { this.habit('thump'); this.take('happy', { then: [1.8, sit] }); return; }
        this.hop(0.9);
        if (q < 0.4) this.take('standing', { seconds: 0.3, then: [0.25, () => this.circle(r() < 0.5 ? 1 : -1, 0.8), 0.8, () => this.hop(0.7), 0.4, 'happy', 1.4, 'sitting'] });
        else if (q < 0.7) this.take('happy', { then: [1.4, () => this.hop(0.7), 0.7, 'sitting', 0.3, () => this.habit('tilt')] });
        else this.take('playing', { then: [0.9, () => this.hop(0.8), 0.6, 'stumbling', 0.15, 'happy', 1.3, 'sitting'] });
      } else if (k === 'cat') {
        // Misi: rubs against it once, then the hand is a toy
        say(); this.slow = asleep || rest === 'down' ? 2 : 0;
        if (asleep) return;
        if (rest === 'down' && n < 3) { this.take('cuddling', { then: [3 + r() * 2, back] }); return; }
        if (n < 3 && r() < 0.6) { this.take('nudging', { then: [2 + r(), 'sitting'] }); return; }
        if (n > 2 && !still) this.take('crouching', { then: [0.2, () => this.habit('wiggle'), 0.8, () => this.hop(0.9), 0.5, 'playing', 1.8 + r(), 'sitting'] }); else this.take('playing', { then: [1.8 + r() * 1.4, sit] });
      } else {
        // Luna: a slow blink is a lot. Then it is enough
        this.slow = 2.6; this.perk = 0.3;
        if (n > 3 && !asleep) { this.fedUp = n > 4; this.take(still && rest === 'down' ? back : 'refusing', { then: [1.6 + r(), () => { this.glanceTo = 60; this.nextGlance = 3; }, 'sitting'] }); if (n === 4) say(); } else { say(); if (rest === 'down' && !asleep && r() < 0.4) this.take('cuddling', { then: [3 + r() * 3, back] }); }
      }
    }
    hearts(n) {
      const h = this.anchor('top'), w = this.width * 0.16;
      for (let i = 0; i < n; i++) this.motes.push({ x: h.x + (this.rand() - 0.5) * w * 2, y: h.y - 0.2 - this.rand(), vx: (this.rand() - 0.5) * 3.4, vy: -1.6 - this.rand() * 2.2, k: 1, life: 1.2 + this.rand() * 1.1, wait: i * 0.13 * this.rand() * 2, s: this.rand() * 9, c: NOTE[this.rand() * 4 | 0], g: this.rand() < 0.75 ? HEARTS[this.rand() * 3 | 0] : TINY[this.rand() * 2 | 0] });
    }

    /* ---------- Living on its own ---------- */

    live(o) { this.life = o ? Object.assign({ wait: 1 + this.rand() * 4 }, o) : null; return this; }
    decide() {
      const L = this.life, r = this.rand, cat = !this.dog, long = L.calm ? 1.7 : 1, now = this.name;
      const rest = L.rests && L.rests.length && r() < 0.45 ? L.rests[r() * L.rests.length | 0] : null, room = L.x1 - L.x0;
      if (now === 'sleeping') { this.take('lying', { then: [2 + r() * 3, 'stretching', 1.4, 'standing'] }); L.wait = 8 + r() * 5; return; }
      if (rest) { const stay = 14 + r() * 26 * long; this.go(rest.x, { gait: r() < 0.25 ? 'trotting' : 'walking', then: [() => { if (rest.y !== undefined && !this.ground) this.at.y = rest.y; if (rest.facing) this.face(rest.facing); }, rest.pose || (cat ? 'loaf' : 'lying')] }); L.wait = stay; return; }
      const k = r();
      if (k < 0.3 && room > this.width * 0.6) {
        let x = lerp(L.x0, L.x1, r()); if (Math.abs(x - this.at.x) < this.width * 0.5) x = this.at.x > (L.x0 + L.x1) / 2 ? L.x0 : L.x1;
        this.go(x, { gait: r() < (cat ? 0.15 : 0.4) ? 'trotting' : 'walking', then: r() < 0.5 ? ['sniffing', 1.6 + r() * 2, 'standing', 1, 'sitting'] : ['standing', 1, 'sitting'] }); L.wait = 9 + r() * 12;
      } else if (k < 0.45) { this.take('stretching', { then: [1.3 + r(), 'standing', 1.2, r() < 0.5 ? 'sitting' : cat ? 'loaf' : 'lying'] }); L.wait = 10 + r() * 12; }
      else if (k < 0.62) { this.take('sitting', { then: [0.8, 'grooming', (cat ? 4 : 1.5) + r() * 3, 'sitting'] }); L.wait = 10 + r() * 10; }
      else if (k < 0.72) { this.take('playing', { then: [1.8 + r() * 2, 'sitting'] }); L.wait = 7 + r() * 8; }
      else if (k < 0.86) { this.take(cat ? 'loaf' : 'lying', {}); L.wait = 14 + r() * 20 * long; }
      else { this.take('lying', { then: [2, 'sleeping'] }); L.wait = 24 + r() * 40 * long; }
    }

    /* ---------- Every frame ---------- */

    update(dt) {
      const S = this.S, r = this.rand, at = this.at, P = this.P, H = this.H * at.scale;
      this.t += dt; this.since += dt;
      if (WOL.Looks && this.dressed !== WOL.Looks.version) { this.looks(); this.dress(this.wear); }
      this.went = 0; if (this.trip) this.travel(dt);
      // Transitions, and what was to follow
      if (this.p < 1) { this.p = Math.min(1, this.p + dt / this.seconds); }
      else if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { this.wait = 0; this.next(); } }
      else if (this.queue.length && !this.trip) this.next();
      else if (this.life && !this.trip && dt > 0) { this.life.wait -= dt; if (this.life.wait <= 0) this.decide(); }
      this.shape_(dt);
      if (this.q < 1) { this.q = Math.min(1, this.q + dt / this.turn); this.yaw = lerp(this.yawFrom, this.yawTo, ease(this.q)); }
      // How fast it is turning: the head goes first, the spine bends into it
      if (dt > 0) { const v = (this.yaw - this.yawWas) / dt; this.yv += (clamp(v, -6, 6) - this.yv) * damp(12, dt); this.bend += (clamp(this.yv * 0.055, -0.16, 0.16) - this.bend) * damp(7, dt); } this.yawWas = this.yaw;

      // Steps: as far as it really went, or in place. Turning on the spot takes steps too
      const g = this.P.gait || 0, B = this.B, driven = this.driven !== null, moved = driven ? this.driven : this.went || at.x - this.lastX; this.lastX = at.x; this.driven = null;
      const round_ = !g && !this.P.rest && Math.abs(this.yv) > 0.45 ? Math.min(0.85, Math.abs(this.yv) * 0.6) : 0;
      for (let k = 1; k < 4; k++) this.gait[k] += ((g === k ? 1 : k === 1 ? round_ : 0) - this.gait[k]) * damp(9, dt);
      if (dt > 0) this.speed += (Math.abs(moved) / dt / H - this.speed) * damp(8, dt);
      if (g) {
        const own = driven || Math.abs(moved) > 0.0005 && Math.abs(moved) < H * 2, stride = B.stride[g - 1];
        this.long = own ? clamp(0.74 + 0.26 * this.speed / (stride * B.pace[g - 1]), 0.74, g === 3 ? 1.4 : 1.1) : 1;                  // slower, and the steps get shorter
        const cycles = own ? Math.abs(moved) / (stride * H * this.long) : B.pace[g - 1] * dt * (this.trip ? 0.3 : 1);
        this.phase = (this.phase + cycles) % 1;
      } else if (round_) this.phase = (this.phase + Math.abs(this.yv) * dt / 1.6) % 1;
      this.sweep += ((g === 1 ? B.stride[0] * this.long * GAIT[1].down : 0.14) - this.sweep) * damp(g ? 12 : 7, dt);
      this.moving = Math.max(this.gait[1], this.gait[2], this.gait[3]);

      // In the air
      if (this.leapIn > 0 && (this.leapIn -= dt) <= 0) this.leap();
      if (this.air > 0 || this.airV > 0) {
        this.airV -= 9.5 * dt; this.air += this.airV * dt;
        this.skip = lerp(this.skipFrom, this.skipTo, clamp((this.airUp - this.airV) / (2 * this.airUp), 0, 1));
        if (this.air <= 0) { this.skip = this.skipTo; this.squashV -= Math.min(3.4, -this.airV * 1.2); this.air = 0; this.airV = 0; }
      }
      if (this.trip && this.skip) { at.x += this.skip * this.skipWay * H; this.lastX = at.x; this.skip = this.skipTo = 0; }
      const flying = this.fly !== null || this.air > 0.012;
      this.flight += ((flying ? 1 : 0) - this.flight) * damp(flying ? 16 : 11, dt);
      this.arc += ((this.fly !== null ? clamp(this.fly, -1, 1) : this.air > 0 ? clamp(this.airV / this.airUp, -1, 1) : this.arc * 0.4) - this.arc) * damp(20, dt);
      if (this.loadFor > 0) this.loadFor -= dt; else this.load = 0;
      this.squashV += ((-this.load - this.squash) * 190 - this.squashV * (this.load ? 22 : 15)) * Math.min(dt, 0.03); this.squash = clamp(this.squash + this.squashV * Math.min(dt, 0.03), -0.3, 0.2);

      if (this.shake > 0) {
        this.shake -= dt;
        // Drops fly off while it lasts, in all directions
        const u = this.width * 0.36, k = this.H * at.scale;
        for (let n = this.drops ? dt * 46 * Math.min(1, this.shake * 1.6) : 0, b = this.anchor('back'); n > r(); n--) { const a = r() * PI; this.motes.push({ x: b.x + (r() - 0.5) * u * 1.6, y: b.y + r() * 0.8, vx: Math.cos(a) * k * (1.6 + 1.6 * r()), vy: -Math.sin(a) * k * (0.5 + 0.8 * r()), a: 22, k: 1, life: 0.35 + r() * 0.35, wait: 0, s: 0, dull: 1, c: this.drops, g: DROPS[r() * 4 | 0] }); }
      }
      this.mind(dt);
      if (this.motes.length) this.motes = this.motes.filter(m => {
        if (m.wait > 0) { m.wait -= dt; return true; }
        m.k -= dt / m.life; if (m.a) m.vy += m.a * dt; const f = m.a ? 1 : this.S.fine || 1; m.x += (m.vx + (m.a ? 0 : Math.sin(this.t * 3 + m.s) * 1.4) + (S.wind ? S.wind.x * 2 : 0)) * f * dt; m.y += m.vy * f * dt; if (!m.a) m.vy *= 1 - 0.6 * dt;
        return m.k > 0;
      });
      // How often it is painted anew: a sleeper hardly moves
      this.clock += dt;
      const busy = this.p < 1 || this.q < 1 || this.yawn > 0 || this.wiggle > 0 || this.lick > 0 || this.moving > 0.05 || this.air > 0 || this.flight > 0.02 || Math.abs(this.squash) > 0.01 || this.wag > 0.1 || this.shake > 0;
      if (this.clock >= 1 / (this.gait[3] > 0.4 || flying ? 26 : busy ? 20 : !this.awake ? 8 : 12)) { this.dirty = true; this.clock = 0; }
    }

    // The pose on its way from one to the next
    shape_(dt) {
      const c = this.c, to = this.to, p = this.p, cv = this.cv;
      if (p >= 1) { c.set(to); cv.fill(0); return; }
      const V = this.via, L = this.lag, S = this.viaAt, T = this.seconds, from = this.from;
      for (let i = 0; i < CH; i++) {
        if (FOOT[i]) continue;
        const l = L[i], h = 1 - l - (l ? 0 : 0.12), q = clamp((p - l) / h, 0, 1), a = from[i], b = to[i], was = c[i]; let m = V ? V.v[i] : NaN;
        const v0 = l ? 0 : clamp(this.cv0[i] * T * h, -1.5 * Math.abs(b - a) - 0.1, 1.5 * Math.abs(b - a) + 0.1);
        if (m === m) {
          const mid = lerp(a, b, S); m = mid + (m - mid) * this.viaBy;
          const g1 = (m - a) / S, g2 = (b - m) / (1 - S), k = g1 * g2 > 0 ? 2 * g1 * g2 / (g1 + g2) : 0;
          c[i] = q < S ? glide(a, m, v0, k, S, q / S) : glide(m, b, k, 0, 1 - S, (q - S) / (1 - S));
        } else c[i] = glide(a, b, v0, 0, 1, q);
        if (dt > 0) cv[i] = (c[i] - was) / dt;
      }
      for (let i = 0; i < 4; i++) {
        const q = this.steps[i], u = clamp((p - q.s) / q.w, 0, 1), e = ease(u);
        c[FEET[i]] = lerp(q.x0, q.x1, e) - c[ON[i]]; c[FEET[i] + 1] = lerp(q.y0, q.y1, e) + Math.sin(u * PI) * q.up;
      }
      if (this.thud && p > 0.8) { this.thud = false; this.squashV -= this.P.rest === 'down' ? 0.75 : 0.5; }           // it has weight
    }

    // Small things that happen by themselves, never on a beat
    mind(dt) {
      const S = this.S, r = this.rand, sleepy = !this.awake, M = S.music || {}, pt = S.pointer;
      const tick = (name, lo, hi, fn) => { this[name] -= dt; if (this[name] <= 0) { this[name] = lo + (hi - lo) * Math.pow(r(), 1.4); fn(); } };
      tick('nextBlink', 1.6, 7, () => { this.blink = 1; if (!this.dog && !sleepy && r() < 0.35 && this.slow <= 0) this.slow = 1.5 + r(); });
      tick('nextFlick', sleepy ? 4 : 1.6, sleepy ? 14 : 8, () => { this.flick[r() < 0.5 ? 0 : 1] = 1; if (r() < 0.3) this.nextFlick = 0.22; });
      tick('nextGlance', 1.8, 7, () => { this.glanceTo = r() < 0.4 ? 0 : (r() - 0.5) * 70; });
      this.blink = Math.max(0, this.blink - dt * 6); this.slow = Math.max(0, this.slow - dt);
      this.flick[0] = Math.max(0, this.flick[0] - dt * 4.5); this.flick[1] = Math.max(0, this.flick[1] - dt * 4.5);
      this.glance += (this.glanceTo - this.glance) * damp(4, dt);
      this.yawn = Math.max(0, this.yawn - dt); this.lick = Math.max(0, this.lick - dt); this.wiggle = Math.max(0, this.wiggle - dt); this.thump = Math.max(0, this.thump - dt);
      if (this.cockFor > 0 && (this.cockFor -= dt) <= 0) { const n = this.cockNext; this.cockNext = null; if (n) { this.cockFor = n[0]; this.cockTo = n[1]; } else this.cockTo = 0; }
      this.cock += (this.cockTo - this.cock) * damp(7, dt);
      this.wild = Math.max(0, this.wild - dt * 0.7); this.wag = Math.max(0, this.wag - dt);

      // Curious about the cursor: a glance, then it has seen enough
      const h = this.anchor('head'), A = S.aspect, reach = Math.max(12, this.H * this.at.scale * 3.2);
      this.interest = Math.max(0, this.interest - dt); this.bored = Math.max(0, this.bored - dt);
      let to = this.target || (this.interest > 0 ? this.gazeAt || null : null);
      if (!to && !this.shy && pt && pt.active && !sleepy) {
        const d = Math.hypot(pt.x - h.x, (pt.y - h.y) * A);
        if (d < reach && this.bored <= 0 && this.interest <= 0 && pt.idle < 1.5) { this.interest = 1.3 + r() * 2.2; this.bored = this.interest + 2.5 + r() * 6; }
        if (this.interest > 0 && d < reach * 1.5) to = pt;
      }
      this.gaze += ((to ? 1 : 0) - this.gaze) * damp(to ? 6 : 3, dt);
      if (to) {
        const dx = to.x - h.x, dy = (h.y - to.y) * A, D = this.H * this.at.scale * 1.7;
        const yaw = Math.atan2(dx, D), pitch = Math.atan2(dy, Math.hypot(dx, D)) * 0.8, k = damp(7, dt);
        this.gazeYaw += (yaw - this.gazeYaw) * k; this.gazePitch += (clamp(pitch, -0.6, 0.7) - this.gazePitch) * k;
      }
      // Music: ears up, the tail finds its own time
      const song = !this.shy && M.playing ? 0.35 + 0.65 * (M.level || 0) : 0;
      if (song && !this.heard && dt > 0 && !sleepy) { this.interest = Math.max(this.interest, 0.01); this.perk = 1; }
      this.heard = !!song; this.song = (this.song || 0) + (song - (this.song || 0)) * damp(2, dt); this.beat = (this.beat || 0) + ((song ? M.bass || 0 : 0) - (this.beat || 0)) * damp(9, dt);
      this.perk = Math.max(this.gaze * 0.8, this.perk - dt * 0.45, this.song * 0.55);
      // Floppy ears lag behind every hop
      const pull = -this.airV * 0.32 + (this.moving > 0.1 ? Math.sin(this.phase * TAU * 2) * 0.22 * this.moving : 0) + clamp(this.speed * 0.12, 0, 0.5);
      this.earV += ((pull - this.earX) * 120 - this.earV * 11) * Math.min(dt, 0.03); this.earX += this.earV * Math.min(dt, 0.03);
      const want = this.dog ? (this.name === 'happy' ? 1 : 0) + (this.wag > 0 ? 1 : 0) + 0.35 * this.song + 0.3 * this.gaze + (this.name === 'playing' ? 0.9 : 0) + (this.moving > 0.3 ? 0.4 : 0) : 0;
      this.wagging = (this.wagging || 0) + (Math.min(1, want) - (this.wagging || 0)) * damp(4, dt);
      this.wagAt = (this.wagAt || 0) + dt * (9 + 11 * this.wagging) * (0.85 + 0.3 * Noise.noise2(this.t * 0.8, 5));
      const panting = this.dog && (this.name === 'happy' || this.name === 'running' || this.name === 'trotting' || this.wag > 0);
      this.pant += ((panting ? 1 : 0) - this.pant) * damp(panting ? 3 : 0.8, dt);
    }

    /* ---------- Painting ---------- */

    room() {
      const S = this.S, h = this.H * this.at.scale, cols = Math.ceil(h * 4.4) + 6, up = Math.ceil(h * 2.5 / S.aspect) + 2, down = Math.ceil(h * 0.5 / S.aspect) + 2;
      if (!this.fur || cols > this.fur.cols || up > this.up || down > this.down) { this.up = up; this.down = down; this.fur = new Fur(cols, up + down, S.atlas); }
    }

    // Animal to dots. f, y, s in shoulder heights. Leaves the place in this.sx, sy (sy in the measure of x) and the depth in sz
    dot(f, y, s) {
      const X = f * this.sn + s * this.cs, z = f * this.cs - s * this.sn, Y = y - z * CAM;
      this.sx = this.ox + (X * this.ct + Y * this.st) * this.k; this.sy = this.oy - (Y * this.ct - X * this.st) * this.k; this.sz = z;
    }
    cap(i, f0, y0, s0, r0, f1, y1, s1, r1, u0, u1) {
      const least = this.thin;
      this.dot(f0, y0, s0); AX[i] = this.sx; AY[i] = this.sy; this.dot(f1, y1, s1); BX[i] = this.sx; BY[i] = this.sy;
      RA[i] = Math.max(least, r0 * this.k); RB[i] = Math.max(least, r1 * this.k); UA[i] = u0; UB[i] = u1;
    }

    paint() {
      this.room();
      const S = this.S, F = this.fur, at = this.at, L = this.lit, c = this.c, t = this.t, B = this.B, G = this.gait;
      this.ix = Math.floor(at.x); this.iy = Math.floor(at.y); this.px = at.x; this.py = at.y;
      const mid = this.mid = F.cols >> 1, ry = F.ry = 2 / S.aspect;                  // a dot is half a cell wide and a quarter of a row high
      this.k = this.H * at.scale * 2; this.dotsH = this.k;
      this.ox = (mid + at.x - this.ix + this.skip * (this.skipWay || 0) * this.H * at.scale) * 2; this.oy = (this.up + at.y - this.iy) * 4 / ry - (this.lift * at.scale + this.air * this.H * at.scale) * 2;
      const jolt = this.shake > 0 ? Math.sin(t * 38) * smooth(0, 0.3, this.shake) * smooth(1.35, 1.1, this.shake) : 0, yaw = this.yaw + jolt * 0.34;
      this.sn = Math.sin(yaw); this.cs = Math.cos(yaw); const W = this.ways; this.ct = Math.cos(this.tilt); this.st = Math.sin(this.tilt);
      this.thin = this.k < 9 ? 0.62 : 0.72; this.bands = clamp(Math.round(this.k * 1.1 / 4.4), 2, 6);
      F.clear(); F.foot = (this.up + at.y - this.iy) * 4; F.tall = this.k * 1.5 * ry;
      for (let y = 0; y < F.h; y++) {
        const v = clamp((F.foot - y) / F.tall, 0, 1), k = y * 3;
        for (let i = 0; i < 3; i++) F.amb[k + i] = L.shade[i] + (L.body[i] - L.shade[i]) * (0.35 + 0.65 * v);
        F.lum[y] = (F.amb[k] * 0.35 + F.amb[k + 1] * 0.45 + F.amb[k + 2] * 0.2) * 3.4 + 0.05;                    // fur is lighter than cloth: white must stay white
      }
      const side = F.side = L.rimSide < 0 ? -1 : 1; F.show = Math.max(L.show, 0.92 * Math.sqrt(Math.max(0, L.show))); F.warm = L.warm;
      if (F.warm > 0) {
        const w = L.warmAt || at;
        F.wx = (w.x - this.ix + mid) * 2; F.wy = (w.y - this.iy + this.up) * 4 - (L.warmAt ? 0 : this.k); F.wr = at.scale * 2 * L.warmReach; F.wc.set(L.warmColor);
      }

      /* The body this very moment: pose + breath + steps */
      const v = this.v, F1 = this.flight, J1 = this.to === undefined ? null : SHEET[this.kind].jumping; v.set(c);
      // Whatever it was doing: in the air it is an animal that leaps
      if (F1 > 0.01) for (let i = 0; i < CH; i++) if (i !== I.E && i !== I.T && i !== I.O && i !== I.K) v[i] = lerp(v[i], J1[i], F1);
      const sleepy = !this.awake, breath = Math.sin(t * (sleepy ? 1.5 : 2.3) + 0.8 * Noise.noise2(t * 0.35, 3)) * (sleepy ? 0.022 : 0.012) + this.pant * 0.014 * Math.sin(t * 17);
      const sq = this.squash, low = this.P.low ? this.P.low : 1;
      v[I.Ry] *= 1 + sq; v[I.Cy] *= 1 + sq * 1.2; v[I.Hy] += sq * 0.5; if (jolt) { v[I.O] += jolt * 30; v[I.Hy] -= 0.08 * Math.abs(jolt); v[I.FAT] *= 1 + 0.12 * Math.abs(jolt); }
      const feet = this.feet, own = this.sn >= 0 ? 0 : 1; let swing = 0, roll = 0;
      for (let i = 0; i < 4; i++) { const f = feet[i], n = FEET[i]; f[0] = v[n]; f[1] = v[n + 1]; f[2] = 0; }
      // Standing still is never quite still: the weight goes from one leg to the other
      const idle = (1 - Math.min(1, G[1] + G[2] + G[3])) * (sleepy ? 0 : 1) * (1 - F1);
      if (idle > 0.05) {
        const a = Noise.noise2(t * 0.33, 61) * 0.03 * idle, b = Noise.noise2(t * 0.27, 67) * 0.024 * idle; v[I.Rf] += a; v[I.Cf] += b; feet[0][0] -= b; feet[1][0] -= b; feet[2][0] -= a; feet[3][0] -= a;
        v[I.Hf] += Noise.noise2(t * 0.4, 71) * 0.03 * idle; v[I.Hy] += Noise.noise2(t * 0.37, 73) * 0.03 * idle; roll = Noise.noise2(t * 0.3, 79) * 0.03 * idle;
      }
      for (let g = 1; g < 4; g++) {
        const w = G[g];
        if (w < 0.01) continue;
        const Q = GAIT[g], here = g === 1 && !this.P.gait, sweep = g === 1 ? this.sweep : Math.min(0.92, B.stride[g - 1] * this.long * Q.down), up = Q.up * W.lift * (here ? 0.6 : 1), ph = this.phase;
        // Folds up when the hind legs come forward, opens when they have pushed
        const fold = g === 3 ? Math.cos(TAU * (ph - 0.84)) * w : 0, df = 0.1 * fold, dc = -0.055 * fold;
        v[I.Rf] += df; v[I.Cf] += dc; v[I.M] += (fold > 0 ? 0.13 : 0.05) * fold; v[I.TB] += g === 3 ? 16 * Math.cos(TAU * (ph - 0.6)) * w : 0;
        for (let i = 0; i < 4; i++) {
          const u = (ph + Q.at[i ^ own]) % 1, F = feet[i]; let x, y = 0, bent = 0;
          if (u < Q.down) x = 0.5 - u / Q.down; else { const a = (u - Q.down) / (1 - Q.down); x = -0.5 + ease(a); y = Math.sin(Math.pow(a, 0.8) * PI) * up * (i > 1 ? 0.82 : 1); bent = Math.sin(Math.min(1, a * 1.15) * PI) * (1 - 0.6 * a); }
          F[0] += ((i < 2 ? 0.03 - dc : (g === 3 ? 0.06 : -0.03) - df) + x * sweep - F[0]) * w; F[1] += (PAW + y * low - F[1]) * w; F[2] += bent * w;
        }
        const c1 = Math.cos(TAU * Q.beat * (ph - Q.cAt)) * Q.c * W.bounce * w * low * (here ? 0.4 : 1), r1 = Math.cos(TAU * Q.beat * (ph - Q.rAt)) * Q.r * W.bounce * w * low * (here ? 0.4 : 1);
        v[I.Cy] += c1; v[I.Ry] += r1; v[I.Hy] -= Q.n * c1; v[I.Hf] -= dc * 0.6;
        if (g < 3) { const nod = Math.cos(TAU * 2 * (ph - Q.cAt - 0.16)) * w * W.nod; v[I.Hy] += 0.014 * nod; v[I.P] += 2.6 * nod; v[I.Hf] += 0.012 * nod; roll += Math.cos(TAU * (ph - 0.06)) * 0.03 * W.roll * w * (g === 1 ? 1 : 0.5); }
        else v[I.P] += 5 * Math.sin(TAU * (ph - 0.3)) * w;
        swing += w;
      }
      // It stops with a last small step, not on wheels
      if (!this.P.gait && swing > 0.02 && swing < 0.98 && !this.P.rest) { const k = 0.32 * swing * (1 - swing); feet[this.phase < 0.5 ? 0 : 1][1] += k; feet[this.phase < 0.5 ? 3 : 2][1] += k; }
      // What the hands of the clock add to some poses
      const wob = (n, sp, amt) => Noise.noise2(t * sp, n) * amt;
      if (this.p > 0.4) {
        const on = smooth(0.4, 1, this.p);
        if (this.name === 'grooming') {
          const lick = Math.sin(t * (this.dog ? 21 : 7.4)) * (0.6 + 0.4 * Noise.noise2(t * 0.7, 11));
          if (this.dog) { feet[2][0] += lick * 0.07 * on; feet[2][1] += lick * 0.1 * on; v[I.O] += lick * 4; } else { v[I.Hy] += lick * 0.05 * on; v[I.P] += lick * 9 * on; feet[0][1] += (0.04 * Math.sin(t * 1.1) - lick * 0.02) * on; }
        } else if (this.name === 'sniffing') { v[I.Hf] += (0.05 * Math.sin(t * 2.1) + wob(12, 1.1, 0.1)) * on; v[I.Hy] += Math.max(0, wob(13, 1.6, 0.12)) * on; v[I.P] += Math.sin(t * 13) * 3; }
        else if (this.name === 'playing') {
          if (this.dog) { const b = Math.max(0, wob(14, 0.9, 1)); v[I.Cy] += b * 0.12 * Math.abs(Math.sin(t * 7)) * on; } else { const b = Math.sin(t * 6.5 + 2 * Noise.noise2(t, 15)); feet[0][0] += b * 0.17 * on; feet[0][1] += (0.12 * Math.cos(t * 6.5) + b * 0.1) * on; }
        } else if (this.name === 'happy') {
          if (this.dog) { const b = Math.abs(Math.sin(t * 6.2)); v[I.Cy] += b * 0.12 * on; feet[0][1] += b * 0.16 * on; feet[1][1] += b * 0.12 * on; } else { v[I.O] += 12 * Math.sin(t * 1.7) * on; v[I.Hf] += 0.03 * Math.sin(t * 1.7 + 1) * on; }
        } else if (this.name === 'stretching') { v[I.Cy] += 0.02 * Math.sin(t * 9) * wob(16, 0.6, 1); feet[0][0] += 0.03 * Math.sin(t * 2.6); }
        else if (this.name === 'nudging') { const k = t * (this.dog ? 5.2 : 3.4), b = Math.max(0, Math.sin(k)) * (0.65 + 0.35 * Noise.noise2(t * 0.8, 17)); v[I.Hy] += 0.2 * b * on; v[I.Hf] += 0.06 * Math.sin(k + 0.7) * on; v[I.P] += (this.dog ? 24 : 12) * b * on; v[I.Cy] += 0.03 * b * on; v[I.O] += 8 * Math.sin(k * 0.5) * on; }
        else if (this.name === 'pawing') { const b = Math.sin(t * 5.4 + Noise.noise2(t * 0.7, 18)), k = smooth(-0.3, 0.6, Noise.noise2(t * 0.5, 19) + 0.3); feet[0][1] += 0.13 * b * k * on; feet[0][0] += 0.06 * Math.cos(t * 5.4) * k * on; }
        else if (this.name === 'refusing') { const b = smooth(0.2, 0.9, Math.sin(this.since * 3.1)); feet[0][0] += 0.1 * b * on; feet[0][1] += 0.03 * b * on; v[I.Hf] -= 0.04 * b * on; v[I.P] += 5 * b * on; }
        else if (this.name === 'cuddling') { v[I.O] += 6 * Math.sin(t * 1.05) * on; v[I.Hf] += 0.025 * Math.sin(t * 1.05 + 1) * on; v[I.Hy] += 0.02 * Math.sin(t * 0.7) * on; }
        else if (this.name === 'alert') feet[0][1] += 0.02 * Math.sin(t * 2.2) * on;
        else if (this.name === 'jumping') { feet[2][1] += 0.03 * Math.sin(t * 9); }
      }
      if (F1 > 0.01) {
        /* The bow. arc 1: front up, hind legs still pushing. 0: rounded, all four
           tucked in. -1: front paws reach for the ground, hind legs under the belly */
        const a = this.arc, top = 1 - a * a, up = Math.max(0, a), dn = Math.max(0, -a), th = (this.dog ? 0.46 : 0.52) * a, cs = Math.cos(th * F1), sn = Math.sin(th * F1), mf = (v[I.Rf] + v[I.Cf]) / 2, my = (v[I.Ry] + v[I.Cy]) / 2;
        for (const [f, y] of [[I.Rf, I.Ry], [I.Cf, I.Cy]]) { const x = v[f] - mf, z = v[y] - my; v[f] = mf + x * cs - z * sn; v[y] = my + x * sn + z * cs; }
        const near2 = 1 - 0.09 * top * F1; v[I.Rf] = mf + (v[I.Rf] - mf) * near2; v[I.Cf] = mf + (v[I.Cf] - mf) * near2;
        v[I.M] += (0.17 * top + 0.03) * F1; v[I.P] += (12 * a - 6 * top) * F1; v[I.Hy] += (0.05 * a - 0.08 * top) * F1; v[I.TB] += (26 * dn - 22 * up) * F1;
        const F2 = [[0.3 * up + 0.36 * top + 0.46 * dn, v[I.Cy] - (0.34 * up + 0.4 * top + 0.66 * dn)], [0.2 * up + 0.26 * top + 0.36 * dn, v[I.Cy] - (0.42 * up + 0.46 * top + 0.7 * dn)], [-0.42 * up - 0.16 * top + 0.2 * dn, v[I.Ry] - (0.62 * up + 0.46 * top + 0.44 * dn)], [-0.32 * up - 0.06 * top + 0.28 * dn, v[I.Ry] - (0.66 * up + 0.5 * top + 0.48 * dn)]];
        for (let i = 0; i < 4; i++) { feet[i][0] = lerp(feet[i][0], F2[i][0], F1); feet[i][1] = lerp(feet[i][1], F2[i][1], F1); }
      }

      if (this.wiggle > 0) { const b = Math.sin(t * 15) * Math.min(1, this.wiggle * 3); v[I.Ry] += 0.022 * b; feet[2][1] += 0.05 * Math.max(0, b); feet[3][1] += 0.05 * Math.max(0, -b); v[I.TB] += 16 * Math.sin(t * 7.5); this.shimmy = 0.05 * b; } else this.shimmy = 0;
      if (this.thump > 0) v[I.TB] += 20 * Math.abs(Math.sin(t * 9)) * Math.min(1, this.thump * 2);
      const gape = this.gape = this.yawn > 0 ? smooth(0, 0.4, 1 - this.yawn / this.yawnFor) * smooth(0, 0.28, this.yawn / this.yawnFor) : 0;
      if (gape) { v[I.P] += 20 * gape; v[I.Hy] += 0.04 * gape; v[I.E] *= 1 - gape; v[I.K] -= 0.7 * gape; }
      /* Which side is nearer to us, so that paw 0 is the near one */
      const s0 = this.sn >= 0 ? -1 : 1, J = this.J || (this.J = {});
      J.rf = v[I.Rf]; J.ry = v[I.Ry]; J.cf = v[I.Cf]; J.cy = v[I.Cy]; J.hf = J.cf + v[I.Hf]; J.hy = J.cy + v[I.Hy];
      // Sideways: the spine in a turn, the hips behind a wagging tail
      const wagged = this.dog ? Math.sin((this.wagAt || 0) - 0.9) * (this.wagging || 0) * (idle > 0.3 && this.P.rest !== 'down' ? 0.045 : 0.015) : 0;
      J.cs = roll + this.bend * 0.35 - wagged * 0.4; J.rs = roll * 0.8 - this.bend * 0.35 + this.shimmy + wagged; J.hs = roll * 0.4 + this.bend * 1.6; J.slide = Math.min(1, swing);
      const fat = v[I.FAT], hide = v[I.N], fluffy = 1 + 0.1 * this.C.fur;
      const small = this.small = smooth(20, 9, this.k); this.hr = B.head * (1 + (this.dog ? 0.12 : 0.16) * small) * this.k;

      F.wool = this.C.curl * clamp(this.k * 0.055, 0.5, 1.5);
      /* From the farthest part to the nearest */
      const parts = [];
      const legZ = (f, s) => f * this.cs - s * this.sn;
      if (hide < 0.96) {
        for (let i = 0; i < 2; i++) { const s = (i ? -s0 : s0) * B.side; parts.push([legZ(J.cf, s) + (Math.abs(this.sn) > 0.7 ? (i ? -0.2 : 0.08) : 0.05), 1, i, s]); parts.push([legZ(J.rf, s) + (Math.abs(this.sn) > 0.7 ? (i ? -0.22 : 0.07) : 0.05), 2, i, s]); }
      }
      const wrap = v[I.TB] < -30 || v[I.TC] < -10;
      parts.push([legZ(J.rf - 0.3, 0) + (wrap ? 0.6 : -0.1), 3, 0, 0], [0, 0, 0, 0], [legZ(J.hf, 0) + 0.3, 4, 0, 0]);
      parts.sort((a, b) => a[0] - b[0]);
      let ly = 2;
      for (const [z, what, i, s] of parts) {
        ly += 2;
        if (what === 0) this.torso(F, v, fat * fluffy * (1 + breath), breath, ly);
        else if (what === 1) this.foreleg(F, feet[i], s, i, ly, hide);
        else if (what === 2) this.hindleg(F, feet[2 + i], s, i, ly, hide, v[I.W]);
        else if (what === 3) this.brush(F, v, ly, wrap);
        else this.head(F, v, ly);
      }
      F.wool = 0; F.edge(L.rim, L.rimPower, side);
      F.resolve(L.glow);
      this.dirty = false;
    }

    torso(F, v, fat, breath, ly) {
      const B = this.B, J = this.J, mf = (J.rf + J.cf) / 2, my = (J.ry + J.cy) / 2 + v[I.M], ms = (J.rs + J.cs) / 2 - this.bend * 0.3, k = this.k;
      this.cap(0, J.rf, J.ry, J.rs, B.rump * fat, mf, my, ms, B.waist * fat * (1 + breath * 1.5), 0, 0.5);
      this.cap(1, mf, my, ms, B.waist * fat * (1 + breath * 1.5), J.cf, J.cy, J.cs, B.chest * fat, 0.5, 1);
      const nf = lerp(J.cf, J.hf, 0.62), ny = lerp(J.cy, J.hy, 0.62), ns = lerp(J.cs, J.hs, 0.62);
      this.cap(2, J.cf + 0.03, J.cy + 0.06, J.cs, B.chest * fat * 0.8, nf, ny, ns, B.neck * fat, 1.02, 1.4);
      const ruff = this.C.fur > 0.5 ? (this.C.fur - 0.5) * (this.pup ? 0.7 : this.dog ? 2 : 1) : 0;
      if (ruff) this.cap(3, J.cf + 0.1, J.cy + 0.04, J.cs, B.chest * (0.78 + 0.2 * ruff), lerp(J.cf, J.hf, 0.5) + 0.03, lerp(J.cy, J.hy, 0.5) - 0.02, ns, B.neck * (1.2 + 0.35 * ruff), 1.08, 1.3);
      F.blob(ruff ? 4 : 3, k * 0.16, this.coat, this.name === 'sleeping' ? 0.9 : 1, ly);
    }

    // Two bones from (f, y) to the paw; the joint goes to `way` (1 forwards, -1 backwards)
    bones(f, y, tf, ty, l1, l2, way) {
      const dx = tf - f, dy = ty - y, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.002), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), o = Math.sqrt(Math.max(0, l1 * l1 - a * a)), l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
      // Of the two solutions the one that lies on that side
      let px = -uy, py = ux; if (px * way < 0) { px = -px; py = -py; }
      this.kf = f + ux * a + px * o; this.ky = y + uy * a + py * o; this.ef = f + ux * d; this.ey = y + uy * d;
    }
    foreleg(F, foot, s, far, ly, hide) {
      this.hind = false; this.out = Math.sign(s * this.cs);
      const B = this.B, J = this.J, r = B.leg * (1 - hide * 0.8), pull = clamp(foot[0], -0.45, 0.45) * J.slide, sf = J.cf + 0.24 * pull, sy = J.cy - 0.1 - 0.03 * Math.abs(pull), so = s * 0.9 + J.cs, curl = foot[2] * 1.15;          // the shoulder blade goes along
      this.bones(sf, sy, J.cf + foot[0], foot[1], 0.34, 0.36, -1);
      const kf = this.kf, ky = Math.max(0.08, this.ky), ef = this.ef, ey = this.ey;
      this.cap(0, sf, sy, so, B.chest * 0.5, kf, ky, s + J.cs * 0.5, r * 1.15, 0, 0.45);
      this.cap(1, kf, ky, s + J.cs * 0.5, r * 1.15, ef, ey, s, r, 0.45, 0.92);
      this.cap(2, ef, ey, s, B.paw, ef + 0.07 * Math.cos(curl) - 0.02 * curl, ey - 0.005 - 0.075 * Math.sin(curl), s, B.paw * 0.95, 0.95, 1);
      F.blob(3, this.k * 0.05, this.legCoat, far && Math.abs(this.sn) > 0.4 ? 0.7 : 1, ly);
    }
    hindleg(F, foot, s, far, ly, hide, flat) {
      this.hind = true;
      const B = this.B, J = this.J, r = B.leg * (1 - hide * 0.8), pull = clamp(foot[0], -0.45, 0.45) * J.slide, hf = J.rf + 0.13 * pull, hy = J.ry - 0.04, pf = J.rf + foot[0], py = foot[1], curl = foot[2] * 1.2;
      const heel = J.slide * (1 - flat) * clamp(-foot[0] * 0.9, -0.12, 0.3), af = pf - lerp(0.07, 0.22, flat) - heel * 0.35, ay = py + lerp(0.22, 0.02, flat) + heel * 0.12;            // behind the body it pushes off from its toes
      this.bones(hf, hy, af, ay, 0.36, 0.36, 1);
      const kf = this.kf, ky = clamp(this.ky, 0.12, Math.max(0.12, hy + 0.05)), ef = this.ef, ey = this.ey, w = s * (1 + 1.15 * flat);
      this.cap(0, hf, hy, s * 0.9 + J.rs, B.thigh * (1 + 0.2 * this.C.fur), kf, ky, w, B.thigh * (1 + 0.15 * this.C.fur) * lerp(0.62, 0.95, flat), 0, 0.4);
      this.cap(1, kf, ky, w, r * lerp(1.35, 1.6, flat), ef, ey, w, r, 0.4, 0.7);
      this.cap(2, ef, ey, w, r, pf + (ef - af), py + (ey - ay), w, B.paw, 0.7, 0.95);
      this.cap(3, pf + (ef - af), py + (ey - ay), w, B.paw, pf + (ef - af) + 0.08 * Math.cos(curl), py + (ey - ay) - 0.08 * Math.sin(curl), w, B.paw * 0.95, 0.95, 1);
      F.blob(4, this.k * 0.07, this.legCoat, far && Math.abs(this.sn) > 0.4 ? 0.7 : 1, ly);
    }

    brush(F, v, ly, wrap) {
      const B = this.B, J = this.J, t = this.t, n = 7, len = B.tail * this.tailLong * (this.C.tail === 'plume' ? 1.16 : 1) / n, sleepy = !this.awake, swish = sleepy ? 0.12 : 1;
      const plume = this.C.tail === 'plume', straight = this.dog && this.C.tail === 'long';
      // A plume hangs low and swings up at the end; joy lifts it
      let tb = v[I.TB], tc = v[I.TC];
      if (plume || straight) { if (tc > 0) { tb = (tb > 45 ? tb - (this.pup ? 30 : 92) : tb * 0.5 - (this.pup ? -8 : 8)) + (this.wagging || 0) * 52; tc = tc * 0.32 + 1; } }
      else if (this.dog && this.C.tail === 'curly') tc *= 1.45;
      let f = J.rf - B.rump * 0.72, y = J.ry + B.rump * (plume ? 0.2 : 0.35), s = J.rs, a = tb * RAD;
      const w = this.wagging || 0, wag = Math.sin(this.wagAt || 0) * w, lively = 0.4 + 0.5 * this.song + 0.7 * this.wild;
      for (let i = 0; i < n; i++) {
        const u = (i + 1) / n;
        // A wave that runs down to the tip and is never quite the same
        const wave = (Noise.noise2(t * (0.55 + 0.5 * this.song) - i * 0.24, 31) * 26 * lively + Math.sin(t * 2.2 - i * 0.6) * 5 * this.song) * u * swish + (this.dog ? wag * 20 : (this.moving > 0.2 ? Math.sin(this.phase * TAU - i * 0.5) * 7 * u : 0));
        const b = a + wave * RAD, nf = f - Math.cos(b) * len, ny = Math.max(plume ? 0.1 : this.C.tail === 'fluffy' ? B.tailR * this.tailFat * 0.85 : 0.055, y + Math.sin(b) * len), ns = s + (this.dog ? wag * 0.06 : Noise.noise2(t * 0.4 - i * 0.2, 41) * 0.04 * swish) - this.bend * 0.3;
        const r0 = B.tailR * this.tailFat * (plume ? 0.5 + 1.05 * Math.sin(Math.min(1, u * 1.05) * 2.55) : this.C.tail === 'fluffy' || straight ? 0.7 + 0.6 * Math.sin(u * 2.6) : 1.05 - 0.35 * u);
        this.cap(i, f, y, s, i ? RB[i - 1] / this.k : r0, nf, ny, ns, r0, i / n, u);
        f = nf; y = ny; s = ns; a += tc * RAD + (y <= 0.101 && Math.sin(a) < 0 && tb > -58 ? 0.22 : 0);
      }
      F.blob(n, this.k * 0.05, this.tailCoat, wrap ? 1.12 : 0.96, ly | 1);
    }

    /* The head: a frame of its own, in half heads. f to the nose, u up, s to the side */
    at_(i, f, u, s) {
      const f1 = f * this.hcp - u * this.hsp, u1 = f * this.hsp + u * this.hcp, X = f1 * this.hsn + s * this.hcs, z = f1 * this.hcs - s * this.hsn;
      QX[i] = this.hx + (X * this.hcr - u1 * this.hsr) * this.hr; QY[i] = this.hyy - (u1 * this.hcr + X * this.hsr) * this.hr; this.qz = z;
      return z;
    }
    ball(i, f, u, s, r, f2, u2, s2, r2) {
      this.at_(0, f, u, s); AX[i] = QX[0]; AY[i] = QY[0]; this.at_(0, f2 === undefined ? f : f2, u2 === undefined ? u : u2, s2 === undefined ? s : s2); BX[i] = QX[0]; BY[i] = QY[0];
      RA[i] = Math.max(0.5, r * this.hr); RB[i] = Math.max(0.5, (r2 === undefined ? r : r2) * this.hr); UA[i] = UB[i] = 0;
    }
    spot(F, f, u, s, r, m, tone, ly, wide) { if (this.at_(0, f, u, s) < -0.1) return false; AX[0] = BX[0] = QX[0]; AY[0] = BY[0] = QY[0]; if (wide) { AX[0] -= wide * this.hcr; BX[0] += wide * this.hcr; AY[0] -= wide * this.hsr; BY[0] += wide * this.hsr; } RA[0] = RB[0] = r; F.blob(1, 0, m, tone, ly); return true; }
    points(n) { for (let i = 0; i < n; i++) QY[i] *= this.fur.ry; }

    head(F, v, ly) {
      const J = this.J, dog = this.dog, C = this.C, hr = this.hr;
      this.dot(J.hf, J.hy, J.hs); this.hx = this.sx; this.hyy = this.sy;
      // Turned to the viewer by T, or to whatever caught its eye
      let rel = near(0, -this.yaw); rel = clamp(rel, -v[I.T] * RAD, v[I.T] * RAD);
      const back = Math.abs(near(0, this.yaw)) > 2.2, calm = !this.awake ? 0 : 1 - 0.7 * this.moving;
      let yaw = this.yaw + (back ? 0 : rel) + this.glance * RAD * calm * (1 - this.gaze) * (back ? 1.6 : 1) + clamp(this.yv * 0.13, -0.5, 0.5), pitch = v[I.P] * RAD + this.beat * 0.09 * calm + Noise.noise2(this.t * 0.5, 51) * 0.06 * calm;
      if (this.gaze > 0.01 && this.awake) { const g = ease(this.gaze) * (this.name === 'grooming' ? 0.6 : 1), want = this.yaw + clamp(near(0, this.gazeYaw - this.yaw), -1.75, 1.75); yaw = lerp(yaw, want, g); pitch = lerp(pitch, this.gazePitch, g * 0.85); }
      const roll = (v[I.O] + 7 * (this.song || 0) * Math.sin(this.t * 1.9) * calm) * RAD * (this.sn >= 0 ? 1 : -1) + this.tilt + this.gaze * 0.12 * Math.sin(this.t * 0.7) + this.cock * RAD;
      this.hsn = Math.sin(yaw); this.hcs = Math.cos(yaw); this.hsp = Math.sin(pitch); this.hcp = Math.cos(pitch); this.hsr = Math.sin(roll); this.hcr = Math.cos(roll); this.hyaw = yaw;
      const L = ly | 1, open = v[I.E] * (1 - Math.min(1, this.blink * 1.4)) * (this.slow > 0 ? smooth(0.7, 0.2, Math.min(1, Math.min(this.slow, 1.4) / 0.7)) : 1), K = clamp(v[I.K] + this.perk * 0.6, -1, 1);
      const wool = F.wool; F.wool = 0; this.collar(F, v, ly); F.wool = wool;
      const farEar = this.hsn > 0 ? 1 : -1;                          // the ear on the other side goes behind the head
      this.earOf(F, farEar, K, L);
      if (dog) {
        const collie = C.pattern === 'merle' || C.pattern === 'border', woolly = C.curl > 0.4;
        if (woolly) {
          // A round cloud with a tuft on top, a short nose in it and a beard in the colour of the ears
          this.ball(0, 0, 0.08, 0, 1); this.ball(1, 0.3, -0.3, 0, 0.72, 0.84, -0.36, 0, 0.5); this.ball(2, -0.2, -0.3, 0, 0.84); this.ball(3, 0.12, 0.86, -0.24, 0.42, 0.12, 0.92, 0.24, 0.42);
          F.blob(4, hr * 0.3, this.headCoat, 1.06, L);
          if (this.hcs > -0.4) { this.ball(0, 0.92, -0.66, -0.22, 0.28, 0.92, -0.66, 0.22); F.blob(1, 0, this.beard, 1, L); }
        } else if (collie) {
          // Broad between the ears, long fur on the cheeks, a muzzle that grows narrow
          this.ball(0, 0, 0.12, -0.12, 0.88, 0, 0.12, 0.12); this.ball(1, 0.06, -0.3, -0.36, 0.62, 0.06, -0.3, 0.36); this.ball(2, 0.4, -0.12, 0, 0.62, 1.5, -0.4, 0, 0.33); this.ball(3, -0.1, -0.72, -0.2, 0.5, -0.1, -0.72, 0.2);
          F.blob(4, hr * 0.26, this.headCoat, 1.05, L);
        } else { this.ball(0, 0, 0.05, 0, 0.96); this.ball(1, 0.35, -0.12, 0, 0.72, 1.4, -0.32, 0, 0.42); this.ball(2, -0.2, -0.1, 0, 0.85);
        F.blob(3, hr * 0.3, this.headCoat, 1.05, L); }
        if (C.pattern === 'merle') {
          // A dark mask from the eyes out to the cheeks; between them the narrow blaze that opens into a white muzzle and chin
          for (let s = -1; s <= 1; s += 2) if (this.at_(0, 0.7, 0.14, s * 0.48) > -0.15) { this.ball(0, 0.74, 0.2, s * 0.42, 0.27, 0.34, -0.22, s * 0.84, 0.3); F.blob(1, 0, C.marks, 1.05, L); this.ball(0, 0.78, 0.36, s * 0.36, 0.17, 0.66, 0.4, s * 0.56, 0.15); F.blob(1, 0, this.brow, 1.02, L); }
          if (this.hcs > -0.35) {
            const thin = Math.max(0.085, 0.46 / hr);
            this.ball(0, 0.42, 1.0, 0.02, thin * 1.25, 0.94, 0.26, 0, thin); this.ball(1, 0.94, 0.26, 0, thin, 1.12, -0.16, 0, 0.27); this.ball(2, 1.0, -0.36, 0, 0.42, 1.52, -0.42, 0, 0.33); this.ball(3, 0.5, -0.78, -0.12, 0.34, 0.5, -0.78, 0.12);
            F.blob(4, hr * 0.08, C.belly, 1.08, L);
          }
        } else if (C.pattern === 'border') {
          // White all down the middle and round her left eye; the right eye looks out of the black
          if (this.hcs > -0.45) {
            this.ball(0, 0.4, 0.96, 0.1, 0.24, 0.84, 0.2, 0.12, 0.3); this.ball(1, 0.72, 0.18, 0.34, 0.33, 0.66, -0.1, 0.48, 0.3); this.ball(2, 1.0, -0.36, 0, 0.42, 1.52, -0.42, 0, 0.34); this.ball(3, 0.3, -0.7, -0.3, 0.42, 0.3, -0.66, 0.42);
            F.blob(4, hr * 0.12, C.belly, 1.08, L);
            // Freckles on the muzzle
            if (hr > 7) for (const [f, u, s] of [[1.3, -0.26, 0.22], [1.2, -0.44, 0.34], [1.22, -0.3, -0.3], [1.1, -0.5, -0.36]]) this.spot(F, f, u, s, hr * 0.035, C.coat, 1.6, L);
          }
        } else if (!woolly && (C.pattern !== 'plain' || this.k > 14)) { this.ball(0, 0.85, -0.42, 0, 0.42, 1.42, -0.38, 0, 0.36); if (this.hcs > -0.3) F.blob(1, 0, C.belly, 1.05, L); }
        if (C.pattern === 'patches' && this.hcs * 1 + 0.6 > 0) { this.at_(0, 0.62, 0.3, 0.5); if (this.qz > -0.1) { AX[0] = BX[0] = QX[0]; AY[0] = BY[0] = QY[0]; RA[0] = RB[0] = hr * 0.42; F.blob(1, 0, C.marks, 1.02, L); } }
      } else if (C.pattern === 'tortie') {
        // A Persian: wide, flat, all cheeks. The nose sits high between the eyes, the mouth looks a little cross
        this.ball(0, 0, 0.0, -0.24, 0.86, 0, 0.0, 0.24); this.ball(1, 0.16, -0.36, -0.66, 0.56, 0.16, -0.36, 0.66); this.ball(2, 0.5, -0.36, -0.14, 0.42, 0.5, -0.36, 0.14); this.ball(3, -0.1, -0.8, -0.44, 0.5, -0.1, -0.8, 0.44);
        F.blob(4, hr * 0.26, this.headCoat, 1.06, L);
        F.wool = 0;
        if (this.hcs > -0.3) {
          const line = (a, b, r, m, tone) => { if (this.at_(0, a[0], a[1], a[2]) < -0.1) return; this.ball(0, a[0], a[1], a[2], r, b[0], b[1], b[2], r * 0.8); F.blob(1, 0, m, tone, L); };
          // Gold over one eye and on the other cheek, the pale flame on her forehead, dark round the nose
          line([0.62, 0.46, -0.46], [0.5, 0.7, -0.5], 0.18, C.belly, 0.84); line([0.6, -0.28, 0.66], [0.52, -0.46, 0.5], 0.17, C.belly, 0.84); line([0.56, -0.4, -0.62], [0.5, -0.6, -0.5], 0.12, C.belly, 0.74);
          line([0.9, 0.24, 0.04], [0.6, 0.78, 0.1], Math.max(0.09, 0.5 / hr), this.cream, 0.9);
          line([0.86, -0.14, -0.1], [0.86, -0.14, 0.1], 0.2, C.marks, 1.15); line([0.84, -0.46, -0.16], [0.84, -0.46, 0.16], 0.17, this.cream, 0.9);
        }
        F.wool = wool;
      } else {
        this.ball(0, 0, 0.1, -0.14, 0.86, 0, 0.1, 0.14); this.ball(1, 0.34, -0.36, -0.17, 0.5, 0.34, -0.36, 0.17); this.ball(2, 0.5, -0.26, 0, 0.46, 0.74, -0.34, 0, 0.33);
        F.blob(3, hr * 0.28, this.headCoat, 1.06, L);
        if (C.pattern === 'calico') {
          // Orange over her right eye, a white wedge between the eyes, white cheeks and chin
          if (this.at_(0, 0.62, 0.42, -0.46) > -0.2) { this.ball(0, 0.62, 0.62, -0.3, 0.26, 0.72, 0.12, -0.56, 0.24); F.blob(1, 0, C.coat, 1.12, L); }
          if (hr > 4.6) for (let s = -1; s <= 1; s++) if (this.at_(0, 0.5, 0.7, s * 0.3 + 0.1) > 0) { this.ball(0, 0.56, 0.6, s * 0.3 + 0.1, 0.05, 0.1, 1.0, s * 0.32 + 0.1, 0.05); RA[0] = RB[0] = Math.max(0.4, hr * 0.05); F.blob(1, 0, this.brown, 1.15, L); }
          if (this.hcs > -0.5) {
            const thin = Math.max(0.08, 0.42 / hr);
            this.ball(0, 0.84, 0.5, 0, thin, 0.98, -0.1, 0, 0.17); this.ball(1, 0.74, -0.4, -0.15, 0.33, 0.74, -0.4, 0.15); this.ball(2, 0.32, -0.7, -0.12, 0.28, 0.32, -0.7, 0.12);
            F.blob(3, hr * 0.12, C.belly, 1.08, L);
          }
        } else if (this.hcs > -0.45) { this.ball(0, 0.72, -0.4, -0.16, 0.34, 0.72, -0.4, 0.16); F.blob(1, 0, C.pattern === 'points' ? C.marks : C.belly, 1.04, L); }
        // Three little lines on the forehead of a tabby
        if (C.pattern === 'tabby' && hr > 4.4) for (let s = -1; s <= 1; s++) if (this.at_(0, 0.62, 0.5, s * 0.26) > 0) { this.ball(0, 0.62, 0.42, s * 0.26, 0.07, 0.3, 0.92, s * 0.3, 0.07); F.blob(1, 0, C.marks, 0.9, L); }
      }
      this.earOf(F, -farEar, K, L);
      // The face, as far as there are dots for it
      const persian = C.pattern === 'tortie', collie = C.pattern === 'merle' || C.pattern === 'border', e = Math.max(0.56, hr * (collie ? 0.125 : dog ? 0.13 : 0.19)), nose = Math.max(0.6, hr * (collie ? 0.23 : dog ? 0.2 : 0.12));
      for (let s = -1; s <= 1; s += 2) {
        const f = dog ? 0.8 : 0.86, u = dog ? 0.2 : 0.06, w = dog ? 0.4 : persian ? 0.48 : 0.44;
        if (this.at_(0, f, u, s * w) < 0.18) continue;
        const masked = C.pattern === 'calico' || C.pattern === 'merle' || persian || C.pattern === 'border' && s < 0;
        if (open < 0.35) this.spot(F, f, u - 0.06, s * w, Math.max(0.36, hr * 0.05), masked && !(s < 0 && !dog) ? this.brown : DARK, masked ? 0.85 : 0.55, FACE, hr * 0.13);
        else {
          const wild = 1 + 0.3 * this.wild;
          if (persian && hr > 4.6) {
            // Large copper eyes, nearly all pupil
            this.spot(F, f, u, s * w, e * 1.12 * wild, DARK, 0.6, FACE); this.spot(F, f + 0.02, u, s * w, e * 0.9 * wild, C.eyes, 1.0, FACE); this.spot(F, f + 0.03, u + 0.01, s * w, e * 0.68 * wild, DARK, 0.4, FACE);
          } else if (collie && hr > 5.2) {
            // Almond eyes: a dark lid, the warm iris, a pupil that leaves a ring of it
            const g = C.pattern === 'merle' ? 0.74 : 1;
            this.spot(F, f, u, s * w, e * 1.25 * g * wild, DARK, 0.45, FACE, hr * 0.04); this.spot(F, f + 0.02, u - 0.01, s * w, e * 0.92 * g * wild, C.eyes, 1.05, FACE); this.spot(F, f + 0.03, u, s * w, e * (g < 1 ? 0.5 : 0.74) * wild, DARK, 0.4, FACE);
          } else if (C.pattern === 'merle') this.spot(F, f, u, s * w, Math.max(0.5, e * 0.8) * wild, DARK, 0.5, FACE);
          else if (masked && hr <= 5.2) this.spot(F, f, u, s * w, Math.max(0.6, e * 0.9) * wild, C.eyes, 1.5, FACE);
          else if ((!dog || masked) && hr > 5.2) { this.spot(F, f, u, s * w, e * 1.15 * wild, C.eyes, 1.35, FACE); this.spot(F, f + 0.03, u, s * w, e * 0.5 * wild, DARK, 0.4, FACE); }
          else this.spot(F, f, u, s * w, e * wild * (0.6 + 0.4 * open), dog || hr < 3.4 ? DARK : C.eyes.map((c, i) => c * 0.35), 0.5, FACE);
          if (hr > (C.pattern === 'merle' ? 13 : 6.5)) this.spot(F, f + 0.04, u + (collie ? 0.05 : 0.1), s * w + (collie ? 0.03 : 0.06), Math.max(0.4, e * (C.pattern === 'merle' ? 0.17 : 0.24)), WHITE, C.pattern === 'merle' ? 1.3 : 1.9, FACE);
        }
      }
      // Hair falls a little over the eyes
      if (dog && C.curl > 0.4 && hr > 4.4 && this.hcs > -0.2) { this.ball(0, 0.78, 0.5, -0.36, 0.2, 0.78, 0.5, 0.36); F.blob(1, 0, C.coat, 1.1, L); }
      if (dog) {
        // The mouth: a line down from the nose and a smile to each side; when she pants it is open
        if (collie && hr > 6.5 && this.hcs > 0.1) for (let s = -1; s <= 1; s += 2) { this.ball(0, 1.6, -0.62, 0, 0.0, 1.05, -0.74 + 0.08 * this.pant, s * 0.36, 0.0); RA[0] = RB[0] = Math.max(0.36, hr * 0.035); F.blob(1, 0, C.nose, 1.4, FACE); }
        if (this.pant > 0.4 && this.at_(0, 1.3, -0.8, 0) > -0.3) this.spot(F, 1.22, -0.8 - 0.06 * Math.sin(this.t * 17), 0, Math.max(0.6, hr * 0.17), TONGUE, 1.15, FACE);
        this.spot(F, collie ? 1.84 : C.curl > 0.4 ? 1.34 : 1.72, C.curl > 0.4 ? -0.26 : collie ? -0.28 : -0.2, 0, nose, C.nose, 0.6, FACE);
      } else {
        this.spot(F, persian ? 0.98 : 1.06, persian ? -0.1 : -0.24, 0, nose * 0.85, C.nose, persian ? 0.8 : 1.1, FACE, persian ? hr * 0.05 : 0);
        if (persian && hr > 6 && this.hcs > 0.3) for (let s = -1; s <= 1; s += 2) { this.ball(0, 0.94, -0.36, 0, 0.0, 0.86, -0.5, s * 0.26, 0.0); RA[0] = RB[0] = Math.max(0.34, hr * 0.035); F.blob(1, 0, C.nose, 0.9, FACE); }
        if (hr > 7.5 && this.hcs > 0.2 && !persian) for (let s = -1; s <= 1; s += 2) { this.ball(0, 0.9, -0.36, s * 0.42, 0.0, 0.7, -0.3 + 0.04 * Math.sin(this.t * 1.3 + s), s * 1.35, 0.0); RA[0] = RB[0] = 0.32; F.blob(1, 0, WHITE, 1.1, FACE); }
      }
      // A yawn, and a tongue over the nose
      if (this.gape > 0.15 && this.hcs > -0.2) { const g = this.gape, f = dog ? collie ? 1.42 : 1.12 : 0.9, u = dog ? -0.72 : -0.5, r = Math.max(0.6, hr * (dog ? 0.2 : 0.2)); this.ball(0, f, u, 0, 0, f - 0.12, u - 0.34 * g, 0, 0); RA[0] = r; RB[0] = r * (0.7 + 0.5 * g); F.blob(1, 0, MOUTH, 0.8, FACE); if (hr > 4) this.spot(F, f + 0.02, u - 0.3 * g, 0, r * 0.62, TONGUE, 1, FACE); }
      else if (this.lick > 0 && this.hcs > -0.1) { const g = Math.sin(this.lick * 11); if (g > -0.2) this.spot(F, dog ? collie ? 1.78 : 1.34 : 1.02, (dog ? -0.44 : -0.36) + 0.16 * g, 0.08 * Math.cos(this.lick * 5), Math.max(0.6, hr * 0.13), TONGUE, 1.15, FACE); }
      F.wool = 0; this.headwear(F, L); F.wool = wool;
    }

    earOf(F, s, K, ly) {
      const C = this.C, fl = this.flick[s < 0 ? 0 : 1], tw = fl > 0 ? Math.sin(fl * PI) * (this.dog ? 0.3 : 0.34) : 0, far = s * this.hsn > 0.3 ? 0.8 : 1;
      if (this.dog && C.ears !== 'pointed' && C.ears !== 'tipped') {
        // Hangs from the top of the head, swings on its own
        const x = clamp(this.earX, -0.9, 0.9), up = Math.max(0, x) + tw * 0.6 + Math.max(0, K) * 0.12, out = 0.92 + 0.34 * up;
        this.ball(0, -0.08, 0.66, s * 0.6, 0.2, -0.16, 0.26 + 0.2 * up, s * out, 0.34);
        this.ball(1, -0.16, 0.26 + 0.2 * up, s * out, 0.34, -0.1 - 0.34 * up, -0.62 + 1.1 * up, s * (1.0 + 0.4 * up), 0.26);
        if (C.curl) for (let i = 0; i < 2; i++) { RA[i] *= 1.22; RB[i] *= 1.3; }
        F.blob(2, this.hr * 0.15, this.ear, 0.9 * far, ly);
        return;
      }
      if (C.ears === 'tipped') {
        // Upright and set wide, the tips fold over; alert they stand up, happy or running they go back
        const back = clamp(-K + this.speed * 0.12 + (this.wagging || 0) * 0.55, 0, 1), up = smooth(0.6, 1, K) * (1 - back), kf = -0.1 - 0.62 * back, ku = 1.3 - 0.7 * back + 0.12 * up, ks = s * (1.0 + 0.26 * back + tw * 0.4), fall = C.pattern === 'border' || s < 0 ? 0.42 : 0.1, tf = kf + 0.12 + fall * 0.7 - 0.3 * back, tu = ku + lerp(0.32 - fall * 1.3, 0.46, up) - 0.4 * back, ts = s * (1.3 + fall * 0.3 - 0.06 * back - 0.14 * up);
        const four = (a, b, c, d, tone) => { this.at_(0, a[0], a[1], a[2]); this.at_(1, b[0], b[1], b[2]); this.at_(2, c[0], c[1], c[2]); this.at_(3, d[0], d[1], d[2]); this.points(4); F.fill(4, this.ear, tone, ly); };
        four([-0.5, 0.4, s * 0.62], [0.34, 0.5, s * 0.62], [kf + 0.27, ku, ks * 0.94], [kf - 0.27, ku - 0.05, ks * 0.94], 0.9 * far);
        four([0, 0.8, s * 0.2], [0, 0.1, s * 1.02], [kf, ku - 0.16, ks + s * 0.27], [kf, ku + 0.08, ks - s * 0.27], 0.98 * far);
        if (this.hcs > 0.3 && this.hr > 4) { this.at_(0, 0.1, 0.64, s * 0.5); this.at_(1, 0.1, 0.4, s * 0.86); this.at_(2, kf + 0.1, ku - 0.2, ks); this.points(3); F.fill(3, this.inner, 0.9 * far, ly); }
        four([kf - 0.28, ku - 0.06, ks * 0.96], [kf + 0.26, ku + 0.02, ks * 0.9], [tf + 0.07, tu, ts], [tf - 0.1, tu, ts], 0.84 * far);
        four([kf, ku + 0.1, ks - s * 0.28], [kf, ku - 0.17, ks + s * 0.27], [tf, tu - 0.05, ts + s * 0.1], [tf, tu + 0.05, ts - s * 0.12], 0.84 * far);
        return;
      }
      const fold = C.ears === 'folded' ? 1 : 0, tall = this.dog ? 1.62 : C.ears === 'small' ? 1.24 : 1.68 - 0.08 * this.small, tip = tall * (fold ? 0.72 : 1) - 0.34 * Math.max(0, -K) - tw * 0.5, lean = K < 0 ? -K * 0.62 : -0.1 * K, out = s * (0.78 + 0.2 * Math.max(0, -K) + tw), f = -lean * 1.0 + (fold ? 0.4 : 0);
      // Blunt at the tip, or a small one would be no more than a hair
      const e = 0.05 + 0.15 * this.small, tri = (a, b, c, m, tone) => {
        this.at_(0, a[0], a[1], a[2]); this.at_(1, b[0], b[1], b[2]); this.at_(2, lerp(c[0], b[0], e), lerp(c[1], b[1], e * 0.4), lerp(c[2], b[2], e)); this.at_(3, lerp(c[0], a[0], e), lerp(c[1], a[1], e * 0.4), lerp(c[2], a[2], e));
        this.points(4); F.fill(4, m, tone, ly);
      };
      const top = [f, tip, out], hue = C.pattern === 'tabby' ? C.coat : this.ear;
      tri([-0.52, 0.42, s * 0.52], [0.42, 0.5, s * 0.52], top, hue, 0.92 * far);
      tri([0.02, 0.66, s * (0.08 + 0.1 * this.small)], [0.0, 0.16, s * (1.08 + 0.14 * this.small)], top, hue, 1.02 * far);
      // The pink inside, when it is turned to us
      if (this.hcs > 0.25 && this.hr > 2.6 && !fold) tri([0.14, 0.7, s * 0.34], [0.12, 0.4, s * 0.88], [f, tip - 0.34, out * 0.98], C.ears === 'small' ? this.inner : PINK, 0.86 * far);
    }

    // Collar, bell, bow or a scarf: a band across the neck, under the chin
    collar(F, v, ly) {
      const W = this.worn, J = this.J, w = W.scarf || W.collar;
      if (!w || this.name === 'sleeping' && !this.dog && !W.scarf) return;
      const u = this.dog ? 0.52 : 0.46, f = lerp(J.cf, J.hf, u), y = lerp(J.cy + 0.03, J.hy, u), r = this.B.neck * (1.28 + 0.2 * this.C.fur), big = W.scarf ? 0.085 : 0.05;
      this.dot(J.hf, J.hy, J.hs); const ax = this.sx, ay = this.sy; this.dot(J.cf, J.cy, J.cs); let dx = ax - this.sx, dy = ay - this.sy; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      this.dot(f, y, lerp(J.cs, J.hs, u));
      // From the front a round chin hangs over it, so there it lies a little lower on the chest
      const low = this.dog && !this.pup ? 0 : smooth(0.35, 0.9, this.cs) * this.hr * (this.pup ? 0.5 : 0.42);
      const x = this.sx, Y = this.sy + low, R = r * this.k, h = Math.max(0.75, big * this.k);
      AX[0] = x - dy * R; AY[0] = Y + dx * R; BX[0] = x + dy * R; BY[0] = Y - dx * R; RA[0] = RB[0] = h; F.blob(1, 0, w.color, 1.12, ly | 1);
      // What hangs from it is under the chin: on the side the animal looks to
      const g = Math.abs(this.sn), fx = x + this.sn * R * 0.85, fy = Y + R * (0.42 * g + 0.1 * (1 - g)) + h;
      const dot = (px, py, q, m, tone) => { AX[0] = BX[0] = px; AY[0] = BY[0] = py; RA[0] = RB[0] = Math.max(0.7, q); F.blob(1, 0, m, tone, ly | 1); };
      if (this.cs < -0.4) return;
      if (W.scarf) { QX[0] = fx - R * 0.7; QY[0] = fy - h; QX[1] = fx + R * 0.7; QY[1] = fy - h; QX[2] = fx; QY[2] = fy + R * 1.25; this.points(3); F.fill(3, w.color, 1.02, ly | 1); if (w.stripe && this.k > 12) dot(fx, fy + R * 0.2, R * 0.2, w.stripe, 1.1); return; }
      if (w.bow) { const q = Math.max(1.2, 0.17 * this.k); for (let s = -1; s <= 1; s += 2) { QX[0] = fx; QY[0] = fy; QX[1] = fx + s * q; QY[1] = fy - q * 0.7; QX[2] = fx + s * q; QY[2] = fy + q * 0.6; this.points(3); F.fill(3, w.bow, s > 0 ? 1.2 : 1.05, ly | 1); } dot(fx, fy, q * 0.28, w.bow, 0.85); }
      else if (w.bell || w.tag) dot(fx, fy + h * 0.5, 0.075 * this.k, w.bell || w.tag, 1.35);
      else if (this.k > 13) dot(fx, fy + h * 0.4, 0.05 * this.k, GOLD, 1.25);
    }

    // The same parts as for the two of them, see js/data/outfits.js. An animal's crown is where its ears begin
    headwear(F, ly) {
      const H = this.worn.head;
      if (!H.length) return;
      const s = this.hsn, c = this.hcs, flatU = (i, x, u) => { QX[i] = this.hx + (x * this.hcr - u * this.hsr) * this.hr; QY[i] = this.hyy - (u * this.hcr + x * this.hsr) * this.hr; };
      const lift = 0.34, dy = this.hsp * 0.4;
      for (const p of H) {
        if (p.cap) {
          const w = (p.wide || 1.13) * 0.72, t = (p.tall || 0.98) * 0.86, y = (p.base === undefined ? 0.28 : p.base) + lift;
          for (let i = 0; i < 9; i++) { const a = PI * i / 8; flatU(i, Math.cos(a) * w - s * 0.06, Math.sin(a) * t + y + dy); }
          flatU(9, -w - s * 0.06, y - 0.12 + dy); flatU(10, w - s * 0.06, y - 0.12 + dy);
          this.points(11); F.fill(11, p.cap, 1, ly);
        }
        if (p.pom) { flatU(0, -s * 0.2, 1.58 + dy); AX[0] = BX[0] = QX[0]; AY[0] = BY[0] = QY[0]; RA[0] = RB[0] = Math.max(0.8, this.hr * 0.26); F.blob(1, 0, p.pom, 1.1, ly); }
        if (p.brim) { const y = (p.at === undefined ? 0.36 : p.at) + lift, w = (p.wide || 1.8) * 0.72, d = p.droop || 0; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; flatU(i, Math.cos(a) * w, y + Math.sin(a) * 0.15 - d * Math.abs(Math.cos(a)) + dy); } this.points(12); F.fill(12, p.brim, 1.06, ly); }
        if (p.peak && c > -0.75) { const y = (p.at === undefined ? 0.34 : p.at) + lift, l = p.long || 0.75, x = s * 0.7, w = 0.24 + 0.42 * Math.abs(c); flatU(0, x - w, y + 0.12 + dy); flatU(1, x - w * 0.8 + s * l, y - 0.1 + dy); flatU(2, x + w * 0.8 + s * l, y - 0.1 + dy); flatU(3, x + w, y + 0.12 + dy); this.points(4); F.fill(4, p.peak, 0.9, ly); }
        if (p.band) { const y = Math.min(0.78, (p.at === undefined ? 0.52 : p.at) + 0.1), t = (p.thick || 0.16) / 2 + 0.03, w = 1.04 * Math.sqrt(Math.max(0.1, 1 - y * y * 0.72)); flatU(0, -w, y - t + dy); flatU(1, 0, y - t + 0.08 + dy); flatU(2, w, y - t + dy); flatU(3, w, y + t + dy); flatU(4, 0, y + t + 0.08 + dy); flatU(5, -w, y + t + dy); this.points(6); F.fill(6, p.band, 1.08, ly); }
        if (p.bead) for (let e = 0; e < (p.both ? 2 : 1); e++) {
          const lon = (p.lon || 0) * RAD * (e ? -1 : 1), v = p.v || 0, g = Math.max(0.35, Math.sqrt(Math.max(0, 1 - Math.min(1, v * v))));
          if (this.at_(0, Math.cos(lon) * g, v, Math.sin(lon) * g) > -0.15) this.shape(F, p.shape || 'disc', QX[0], QY[0], Math.max(0.7, (p.r || 0.12) * this.hr * 1.25), p.bead, ly);
        }
        if (p.frame && this.hr > 3) {
          const r = (p.r || 0.27) * this.hr;
          for (let e = -1; e <= 1; e += 2) {
            if (this.at_(0, 0.9, 0.1, e * 0.42) < 0.2) continue;
            const x = QX[0], y = QY[0];
            this.disc(F, x, y, r, p.frame, 1, ly); this.disc(F, x, y, Math.max(0.4, r - Math.max(0.55, r * 0.24)), p.lens || this.C.coat, p.lens ? 1 : 1.2, ly);
            if (!p.lens) this.disc(F, x, y, Math.max(0.5, this.hr * 0.1), DARK, 0.6, ly);
          }
        }
      }
    }
    disc(F, x, y, r, m, tone, ly) { AX[0] = BX[0] = x; AY[0] = BY[0] = y; RA[0] = RB[0] = r; F.blob(1, 0, m, tone, ly); }
    shape(F, kind, x, y, r, m, ly) {
      const put = (i, a, b) => { QX[i] = x + a * r; QY[i] = y + b * r; };
      if (kind === 'heart' && r > 1) { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, q = Math.sin(a); put(i, q * q * q * 1.05, -(0.8 * Math.cos(a) - 0.33 * Math.cos(2 * a) - 0.12 * Math.cos(3 * a))); } this.points(14); F.fill(14, m, 1.15, ly); }
      else if (kind === 'star' && r > 1) { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, d = i & 1 ? 0.45 : 1.15; put(i, Math.sin(a) * d, -Math.cos(a) * d); } this.points(10); F.fill(10, m, 1.25, ly); }
      else if (kind === 'flower' && r > 1) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; this.disc(F, x + Math.sin(a) * r * 0.62, y - Math.cos(a) * r * 0.62, r * 0.52, m, 1.12, ly); } this.disc(F, x, y, r * 0.36, CENTRE, 1.2, ly); }
      else if (kind === 'bow' && r > 0.8) { for (let s = -1; s <= 1; s += 2) { put(0, 0, -0.16); put(1, s * 1.15, -0.72); put(2, s * 1.15, 0.6); put(3, 0, 0.16); this.points(4); F.fill(4, m, s > 0 ? 1.15 : 1, ly); } this.disc(F, x, y, r * 0.3, m, 0.8, ly); }
      else this.disc(F, x, y, r, m, 1.15, ly);
    }

    /* ---------- For the scene ---------- */

    draw(fb, o) {
      if (this.dirty || !this.fur) this.paint();
      const at = this.at, x = this.ix - this.mid + Math.round(at.x - this.px), y = this.iy - this.up + Math.round(at.y - this.py);
      fb.blit(this.fur.fb, x, y, o);
      for (const m of this.motes) {
        const c = Math.round(m.x), r = Math.round(m.y);
        if (m.wait > 0 || !fb.inside(c, r)) continue;
        const e = Math.min(1, m.k * 2.2) * Math.min(1, (1 - m.k) * 8) * (o && o.alpha !== undefined ? o.alpha : 1);
        fb.ink(r * fb.cols + c, m.g, m.c[0], m.c[1], m.c[2], e, m.dull ? 0.1 : e * 0.8, 0);
      }
    }

    // Upside down below row y, as if in water, ice or a wet street
    // Its picture and the cell where that begins, for water that mirrors the world by itself
    image() {
      if (this.dirty || !this.fur) this.paint();
      return { src: this.fur.fb, x: this.ix - this.mid + Math.round(this.at.x - this.px), y: this.iy - this.up + Math.round(this.at.y - this.py) };
    }
    reflect(fb, o) {
      if (this.dirty || !this.fur) this.paint();
      o = o || {};
      const s = this.fur.fb, at = this.at, x0 = this.ix - this.mid + Math.round(at.x - this.px), y0 = this.iy - this.up + Math.round(at.y - this.py), line = Math.round(o.y === undefined ? at.y : o.y), alpha = o.alpha === undefined ? 0.6 : o.alpha, T = o.tint || [0.6, 0.6, 0.66], fade = o.fade === undefined ? 0.6 : o.fade, tall = Math.max(3, this.height);
      for (let r = Math.max(0, line); r < fb.rows; r++) {
        const q0 = line - 1 - (r - line) - y0;
        if (q0 < 0) break;
        if (q0 >= s.rows) continue;
        const a = alpha * Math.max(0, 1 - (r - line) / tall * fade);
        for (let c = 0; c < s.cols; c++) {
          const q = q0 * s.cols + c, ink = s.gl[q] ? s.ia[q] : 0; let ua = s.cov[q], la = s.lov[q];
          if (ua < 0.05 && la < 0.05 && ink < 0.05) continue;
          const x = x0 + c + (o.shift ? Math.round(o.shift(x0 + c, r)) : 0);
          if (x < 0 || x >= fb.cols) continue;
          let ur = s.br[q], ug = s.bg[q], ub = s.bb[q], lr = s.lr[q], lg = s.lg[q], lb = s.lb[q];
          if (ink) { const g = this.S.atlas.coverage[s.gl[q]] * ink, gu = ua > 0.5 ? g : 1, gl = la > 0.5 ? g : 1; ur += (s.ir[q] - ur) * gu; ug += (s.ig[q] - ug) * gu; ub += (s.ib[q] - ub) * gu; lr += (s.ir[q] - lr) * gl; lg += (s.ig[q] - lg) * gl; lb += (s.ib[q] - lb) * gl; ua = Math.max(ua, Math.min(1, g)); la = Math.max(la, Math.min(1, g)); }
          fb.halves(r * fb.cols + x, lr * T[0], lg * T[1], lb * T[2], la * a, ur * T[0], ug * T[1], ub * T[2], ua * a);
        }
      }
    }

    anchor(name) {
      const out = this.marks[name] || (this.marks[name] = { x: 0, y: 0 }), c = this.c, H = this.H * this.at.scale;
      let f = 0, y = 0;
      const hf = c[I.Cf] + c[I.Hf], hy = c[I.Cy] + c[I.Hy];
      if (name === 'head') { f = hf; y = hy; } else if (name === 'top') { f = hf; y = hy + this.B.head * 1.5; } else if (name === 'mouth') { f = hf + this.B.head * (this.dog ? 1.5 : 0.9); y = hy - this.B.head * 0.4; }
      else if (name === 'back') { f = (c[I.Rf] + c[I.Cf]) / 2; y = Math.max(c[I.Ry], c[I.Cy]) + this.B.back; }
      const X = f * Math.sin(this.yaw), Y = y - f * Math.cos(this.yaw) * CAM + this.air + this.lift / this.H, cs = Math.cos(this.tilt), sn = Math.sin(this.tilt);
      out.x = this.at.x + (X * cs + Y * sn + this.skip * (this.skipWay || 0)) * H; out.y = this.at.y - (Y * cs - X * sn) * H / this.S.aspect;
      return out;
    }

    hit(x, y) {
      const s = this.fur && this.fur.fb;
      if (!s) return false;
      const c = Math.floor(x - (this.ix - this.mid + this.at.x - this.px)), r = Math.floor(y - (this.iy - this.up + this.at.y - this.py));
      for (let j = r - 1; j <= r + 1; j++) for (let i = c - 2; i <= c + 2; i++) {
        if (i < 0 || j < 0 || i >= s.cols || j >= s.rows) continue;
        const q = j * s.cols + i;
        if (s.gl[q] || s.cov[q] > 0.3 || s.lov[q] > 0.3) return true;
      }
      return false;
    }
  }

  /* ---------- Their voices ---------- */

  let spoken = false;
  function voices() {
    if (spoken || typeof AmbientSound === 'undefined' || !AmbientSound.EVENTS) return;
    spoken = true;
    const E = AmbientSound.EVENTS, R = Math.random, between = (a, b) => a + (b - a) * R();
    // Two breaths of purring: low noise that flutters some 25 times a second
    E.purr = (bed, at, x) => {
      const P = bed.voice({ x, g: 0.09, wet: 0.12 }), g = P.gain(0, P.out), low = P.filter('lowpass', 210, 0.8, g), flutter = P.gain(0.5, low), T = 2.6;
      P.noise(P.filter('bandpass', 105, 0.7, flutter), at);
      const beat = P.osc('sine', between(23, 27), P.gain(0.5, flutter.gain), at);
      beat.frequency.linearRampToValueAtTime(between(21, 25), at + T);
      g.gain.setValueAtTime(0, at);
      [[0.25, 1], [1.0, 0.8], [1.2, 0.25], [1.45, 0.9], [2.1, 0.7], [T, 0]].forEach(([t, v]) => g.gain.linearRampToValueAtTime(v, at + t));
      P.until(at + T + 0.05);
    };
    // A small, friendly bark, more "uf" than "guau"
    E.bark = (bed, at, x) => {
      for (let i = 0, t = at, n = R() < 0.55 ? 2 : 1; i < n; i++, t += between(0.2, 0.28)) {
        const P = bed.voice({ x, g: 0.05 * (i ? 0.8 : 1), wet: 0.35, cut: 1900 }), g = P.gain(0, P.out), f = between(300, 350), o = P.osc('triangle', f, g, t), h = P.gain(0.5, g);
        o.frequency.setValueAtTime(f * 0.8, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.035); o.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.14);
        P.noise(P.filter('bandpass', 720, 1.1, h), t);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.018); g.gain.linearRampToValueAtTime(0.5, t + 0.07); g.gain.linearRampToValueAtTime(0, t + 0.16);
        P.until(t + 0.2);
      }
    };
    E.meow = (bed, at, x) => {
      const P = bed.voice({ x, g: 0.022, wet: 0.5, cut: 3200 }), g = P.gain(0, P.out), F = P.filter('bandpass', 900, 1.6, g), f = between(560, 660), T = between(0.42, 0.6), o = P.osc('sawtooth', f, F, at);
      o.frequency.setValueAtTime(f * 0.86, at); o.frequency.linearRampToValueAtTime(f * 1.16, at + T * 0.35); o.frequency.linearRampToValueAtTime(f * 0.8, at + T);
      F.frequency.setValueAtTime(800, at); F.frequency.linearRampToValueAtTime(1900, at + T * 0.4); F.frequency.linearRampToValueAtTime(850, at + T);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + T * 0.2); g.gain.linearRampToValueAtTime(0.7, at + T * 0.6); g.gain.linearRampToValueAtTime(0, at + T);
      P.until(at + T + 0.05);
    };
    Object.assign(AmbientSound.LOUD, { purr: 4.6, bark: 1.4, meow: 4 });
    Object.assign(AmbientSound.APART, { purr: 2.2, bark: 0.6, meow: 4 });
  }

  /* ---------- Now and then: visits ----------
     A weather says where its animals could turn up, this decides who, when and
     where. Each of them has dice of its own, so there can be none, one or all of
     them, in any combination: about two in the first minute, and later they come
     and go. Whoever has not been found in this weather yet is a little keener.

       S.pets = WOL.cameos(S, S => [spot, spot, ...]);       in setup
       S.pets.update(dt)                                     in update
       if (S.pets.click(x, y)) return;                       first thing in click
       S.pets.hot(x, y)                                      in hot
       S.pets.draw(fb, 'name of a layer')                    at the right depth

     The list is asked for when somebody is about to come, so it knows the layout
     of that moment. A SPOT:
       kind, id, layer    'cat' | 'dog' | 'pup', a name, and the layer it is drawn on
       at                 () => ({ x, y, scale, tilt }) where it stays
       pup                true or { changes }: the little one likes this place too, on her own
       pair               0..1: how often a dog brings somebody along: her sister or the little one
       beside             [-1, 0.95, ...] room for more next to the first, in heights of the couple to the right
       luna, saga         everybody shares: Luna likes what the cat likes, Saga what the dog likes. false: not here.
                          Cats also sit down at the dogs' places on the ground
       there: true        is there when the scene begins, and stays. Never pops up later, so a weather
                          needs a place with a way in as well
       rides: true        at() is asked every frame (a boat)
       from               where it comes from: { x, y }, cells or the words
                          x: 'left' | 'right' (outside the picture), y: 'below'
       out                where it leaves to; left out: the way it came
       cross: true        does not stop, runs from one to the other
       peek               rises this many units from behind something, and sinks again
       clip               () => row: nothing is drawn from this row on. For the edge of the letter:
                          whoever looks over it goes when the letter goes
       size               y => scale, when the ground runs into the distance
       ground             x => y, uneven ground
       gait, bound        'walking'...; bound: leaps as it goes, as in deep snow
       acts, faces        what it does and where it looks meanwhile (names, repeat for more often)
       roam               [x0, x1] it strolls between these
       stay               [seconds, seconds]
       arrive             pet => ... once, when it gets there
       step               (x, y, pet) => ... at each step      land  the same, after a leap
       watch              () => ({ x, y } | null) something to look at
       light              {...} or () => ({...}), on top of the couple's own light
       wade               rows of grass that cover its legs
       shade, reflect, prints    a shadow (0..1), a mirror image (options of pet.reflect),
                          paw prints { color, life }
     Testing: ?now=1 brings somebody at once, ?pet=cat, ?pet=dog2, ?pet=both, ?pet=sisters, ?pet=all or ?pet=<id> says who. */

  // Who else likes the places of the cat and of the dog. A spot may say luna / saga: false or { changes }
  const LIKE = { cat: 'luna', dog: 'saga' };
  const ACTS = { luna: ['loaf', 'loaf', 'sitting', 'sitting', 'lying', 'sleeping', 'grooming'], saga: ['sitting', 'sitting', 'playing', 'standing', 'lying', 'sniffing', 'happy'], pup: ['sitting', 'sitting', 'playing', 'lying', 'sniffing', 'begging', 'happy'], cat: ['sitting', 'sitting', 'loaf', 'loaf', 'grooming', 'lying'], dog: ['sitting', 'sitting', 'lying', 'sniffing', 'standing', 'playing'] };

  // Cats settle down, whatever the place was made for
  const calmer = acts => acts && acts.map(a => a === 'playing' || a === 'standing' ? 'loaf' : a);

  /* One animal and its comings and goings: when it is due, and the visit it is on */
  class Visit {
    constructor(all, kind) { this.all = all; this.S = all.S; this.rand = all.rand; this.kind = kind; this.pet = null; this.spot = null; this.prints = []; this.last = ''; this.next = null; this.shownLayer = ''; this.wait = 0; this.with = null; }
    between(a, b) { return a + (b - a) * this.rand(); }

    // Outside the picture, for an animal of this size
    place(p, w) {
      const S = this.S, q = this.spot, at = { x: w.x, y: w.y, scale: w.scale }, now = p.at.scale;
      if (w.x === 'left') at.x = -p.width * 0.8 - 1; else if (w.x === 'right') at.x = S.cols + p.width * 0.8 + 1;
      if (w.y === 'below') { at.y = S.rows + 1; for (let i = 0; i < 3; i++) { if (q.size) p.at.scale = q.size(at.y); at.y = S.rows + p.height * 1.4 + 1.5; } }
      p.at.scale = now;                              // as large as out there only once it is out there
      return at;
    }

    begin(q) {
      const S = this.S, to = q.at ? q.at(S) : null; this.spot = q; this.last = q.id; this.next = null; this.mode = 'stay'; this.left = q.there ? 1e9 : this.between(...(q.stay || [28, 60])); this.act = this.between(3, 9); this.up = 1; this.far = 0; this.side = 1; this.leap = 0.3; this.wasUp = 0;
      const acts = q.acts || ACTS[this.kind], first = q.first || acts[this.rand() * acts.length | 0], f = q.faces || ['right', 'left', 'front'];
      const p = this.pet = WOL.placePet(S, { kind: this.kind, x: 0, y: 0, scale: to ? to.scale || (q.size ? q.size(to.y) : 30) : 30, facing: f[this.rand() * f.length | 0], pose: q.there || q.peek ? first : 'standing' });
      p.size = q.size || null; p.ground = q.ground || null;
      if (q.there || q.peek) { p.at.x = to.x; p.at.y = to.y; p.tilt = to.tilt || 0; if (q.peek) { this.up = 0; this.mode = 'come'; p.lift = -q.peek / p.at.scale; } }
      else {
        const a = this.place(p, q.from); p.at.x = a.x; p.at.y = q.ground ? q.ground(a.x) : a.y; if (q.size) p.at.scale = q.size(p.at.y);
        this.mode = q.cross ? 'go' : 'come';
        const b = q.cross ? this.place(p, q.out) : to;
        this.travel(b, q.cross ? 'standing' : ['standing', () => { if (to.y !== undefined && !q.ground) p.face(Math.sin(p.yaw) < 0 ? 'left' : 'right', 0.5); }, q.arrive ? 0.5 : 0.05, () => { if (q.arrive) q.arrive(p); }, q.arrive ? 1.7 : 0.7, q.first || 'sitting'], !q.cross);
        // Already on its way: it does not turn round out there
        p.q = 1; p.yaw = p.yawTo;
      }
      p.lastX = p.at.x; this.light(); p.update(0);
    }
    travel(to, then, stop) { const p = this.pet, q = this.spot; p.go(to.x, { y: q.ground || to.y === undefined ? undefined : to.y, gait: q.gait || 'walking', then, stop }); }
    end() { this.pet = null; this.spot = null; this.with = null; this.wait = this.between(70, 200) * (this.all.now ? 0.05 : 1); }

    // The same light as the two of them
    light() {
      const S = this.S, q = this.spot, p = this.pet, c = S.couple && S.couple.lit, own = (this.all.pet = p, typeof q.light === 'function' ? q.light(S) : q.light);
      if (c) for (const k of ['body', 'shade', 'rim', 'rimSide', 'rimPower', 'show', 'warm', 'warmAt', 'warmReach', 'warmColor']) if (c[k] !== undefined) { if (COLORS.includes(k)) p.lit[k].set(c[k]); else p.lit[k] = c[k]; }
      if (own) p.light(own);
    }

    update(dt) {
      const S = this.S;
      if (this.prints.length) { const life = this.life || 24; this.prints = this.prints.filter(m => S.t - m.born < life); }
      if (!this.pet) {
        if ((this.wait -= dt) > 0) return;
        const q = this.next || this.all.choose(this);
        if (!q || q.when && !q.when(S)) { this.next = q; this.wait = q ? 6 : this.between(12, 30); return; }
        this.begin(q); this.all.company(this);
      }
      const q = this.spot, p = this.pet;
      this.light();
      if (q.rides && this.mode !== 'gone') { const a = q.at(S); p.at.x = a.x; p.at.y = a.y; p.tilt = a.tilt || 0; p.lastX = a.x; }
      if (q.watch) p.look(this.mode === 'stay' && p.awake ? q.watch(S) : null);
      // Leaps, steps and the marks they leave
      if (p.trip && q.bound && p.air <= 0 && (this.leap -= dt) <= 0) { this.leap = this.between(0.25, 0.7); p.hop(this.between(0.5, 1)); }
      const x0 = p.at.x, y0 = p.at.y;
      p.update(dt);
      if (this.wasUp && p.air <= 0 && q.land) q.land(p.at.x, p.at.y, p);
      this.wasUp = p.air > 0;
      this.far += Math.hypot(p.at.x - x0, (p.at.y - y0) * S.aspect * 1.8);
      if (!q.rides && this.far > p.H * p.at.scale * 0.42) {
        this.far = 0; this.side = -this.side;
        if (p.air <= 0) { if (q.prints) { this.life = q.prints.life; this.prints.push({ x: p.at.x - p.dir * p.width * 0.1, y: p.at.y - 0.25 + this.side * 0.22, born: S.t }); } if (q.step) q.step(p.at.x, p.at.y, p); }
      }
      if (q.peek) {
        const want = this.mode === 'go' || this.duck > 0 ? 0 : 1; if (this.duck > 0) this.duck -= dt;
        this.up = clamp(this.up + (want ? dt / 1.1 : -dt / (this.mode === 'go' ? 1.3 : 0.28)), 0, 1); p.lift = -q.peek * (1 - ease(this.up)) / p.at.scale;
      }

      if (this.mode === 'come') { if (q.peek ? this.up >= 1 : !p.trip) this.mode = 'stay'; }
      else if (this.mode === 'stay') {
        if (!p.busy) { this.left -= dt; this.act -= dt; }
        if (this.left <= 0) {
          this.mode = 'go';
          if (!q.peek) { const to = this.place(p, q.out || q.from); if (p.P.rest) p.rise(() => this.travel(to, 'standing', false)); else this.travel(to, 'standing', false); }
        } else if (this.act <= 0) this.something(q, p);
      } else if (q.peek ? this.up <= 0 : !p.busy) this.end();
    }

    // Something else to do, never on a beat
    something(q, p) {
      const r = this.rand, acts = q.acts || ACTS[this.kind], f = q.faces || ['right', 'left', 'front'];
      this.act = this.between(5, 13) * (1 + r());
      if (q.roam && r() < 0.35) {
        const x = lerp(q.roam[0], q.roam[1], r());
        if (Math.abs(x - p.at.x) > p.width * 0.4) { p.go(x, { gait: r() < 0.3 ? 'trotting' : 'walking', then: r() < 0.5 ? ['sniffing', 2 + r() * 2, 'sitting'] : [0.5, 'sitting'] }); return; }
      }
      if (r() < 0.45 && p.awake) { p.fidget(); this.act *= 0.6; return; }
      const a = acts[r() * acts.length | 0];
      if (a === p.name) { if (r() < 0.6) p.face(f[r() * f.length | 0], 0.8); return; }
      if (p.name === 'sleeping') p.pose('loaf', { seconds: 1.6 });
      else if (a === 'grooming' || a === 'playing' || a === 'sniffing') { p.pose(a, { then: [2.5 + r() * 4, acts.includes('sitting') ? 'sitting' : p.name] }); }
      else p.pose(a);
      if (r() < 0.4) p.face(f[r() * f.length | 0], 0.8);
      if (a === 'sleeping') this.act *= 2.5;
    }

    draw(fb, layer) {
      const S = this.S, q = this.spot, p = this.pet;
      if (q) this.shownLayer = q.layer;
      if (this.shownLayer !== layer) return;
      if (this.prints.length) this.marks(fb);
      if (!p) return;
      const rows = fb.rows, cut = q.clip ? q.clip(S) : rows;
      if (q.shade) this.shadow(fb, q.shade);
      if (q.reflect) { const o = typeof q.reflect === 'function' ? q.reflect(p) : q.reflect; p.reflect(fb, o); }
      // Behind an edge: for this one drawing the picture ends there
      if (q.wade) this.grass(fb, q.wade, true);
      fb.rows = Math.min(rows, Math.round(cut)); p.draw(fb, q.clip && WOL.letter ? { alpha: WOL.letter() } : q.fog ? q.fog(p) : undefined); fb.rows = rows;
      if (q.wade) this.grass(fb, q.wade, false);
    }
    // What stood there before comes back over the legs, more of it further down
    grass(fb, n, before) {
      const p = this.pet, w = Math.ceil(p.width * 0.8), c0 = Math.round(p.at.x) - w, r0 = Math.round(p.at.y - n), rows = Math.ceil(n) + 2, cols = w * 2 + 1;
      if (before && (!this.keep || this.keep.cols !== cols || this.keep.rows !== rows)) this.keep = new FrameBuffer(cols, rows, this.S.atlas);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (!fb.inside(c0 + c, r0 + r)) continue;
        const i = (r0 + r) * fb.cols + c0 + c, j = r * cols + c;
        if (before) this.keep.copyCell(j, fb, i); else if (Noise.hash2(c0 + c, 77) * 0.75 + Noise.hash2(c0 + c, r0 + r) * 0.25 < (r + 0.4 - p.air * 3) / n) fb.copyCell(i, this.keep, j);
      }
    }
    shadow(fb, k) {
      const S = this.S, p = this.pet, a = p.at, A = S.aspect, w = p.width * (0.16 + 0.2 * Math.abs(p.sn || 0)), h = p.H * a.scale * 0.17, up = clamp(p.air * 1.4, 0, 0.7);
      for (let r = Math.max(0, Math.floor(a.y - h / A - 1)); r < Math.min(fb.rows, a.y + h / A + 1); r++) for (let c = Math.max(0, Math.floor(a.x - w)); c < Math.min(fb.cols, a.x + w); c++) {
        const u = (c + 0.5 - a.x) / w, i = r * fb.cols + c;
        for (let j = 0; j < 2; j++) {
          const v = ((r + 0.25 + j * 0.5 - a.y) * A + h * 0.25) / h, e = 1 - u * u - v * v; if (e <= 0) continue;
          const m = 1 - k * (1 - up) * Math.min(1, e * 1.7);
          if (j) { fb.lr[i] *= m; fb.lg[i] *= m; fb.lb[i] *= m; } else { fb.br[i] *= m; fb.bg[i] *= m; fb.bb[i] *= m; }
          if (fb.gl[i]) fb.ia[i] *= 0.5 + 0.5 * m;
        }
      }
    }
    marks(fb) {
      const S = this.S, q = this.spot && this.spot.prints || this.tint; if (!q) return; this.tint = q;
      const [r, g, b] = q.color;
      for (const m of this.prints) {
        const x = Math.round(m.x), y = Math.floor(m.y), low = m.y - y > 0.5, k = Math.min(1, (1 - (S.t - m.born) / q.life) * 1.8) * 0.75; if (!fb.inside(x, y) || k <= 0) continue;
        const i = y * fb.cols + x; fb.halves(i, r, g, b, low ? 0 : k, r, g, b, low ? k : 0); if (fb.gl[i]) fb.ia[i] *= 1 - k * 0.8;
      }
    }

    hot(x, y) { const q = this.spot, p = this.pet; return !!p && this.up > 0.5 && (!q.clip || y < q.clip(this.S) && !(WOL.letter && WOL.letter() < 0.5)) && p.hit(x, y); }
    // True when the click was for the animal. A click close by gives it a little fright, and stays a click for the weather
    click(x, y) {
      const p = this.pet; if (!p) return false;
      if (this.hot(x, y)) { p.touch(x, y); this.left += 6; this.act = Math.max(this.act, 5); return true; }
      const h = p.anchor('back');
      if (Math.hypot(x - h.x, (y - h.y) * this.S.aspect) < p.width * 1.1 + 4) { if (this.spot.peek && this.mode === 'stay') { this.duck = 0.9 + this.rand() * 1.4; p.perk = 1; } else p.startle(x); }
      return false;
    }
    about() { const p = this.pet; return p ? { kind: p.kind, id: this.spot.id, mode: this.mode, name: p.name, x: +p.at.x.toFixed(1), y: +p.at.y.toFixed(1), scale: +p.at.scale.toFixed(1), slot: this.spot.slot } : { kind: this.kind, wait: +this.wait.toFixed(1), next: this.next && this.next.id }; }
  }

  /* All of them. Each has dice of its own, so any of them can be here together */
  class Cameos {
    constructor(S, spots) {
      this.S = S; this.spots = spots; this.first = true; this.pet = null;
      this.rand = Noise.rng((((WOL.petSeed = (WOL.petSeed || 0) + 1) * 104729) + ((typeof Weather !== 'undefined' && Weather.seed) || Date.now())) >>> 0);
      const o = S.options || {}; this.only = o.pet && o.pet !== '1' ? String(o.pet) : ''; this.now = !!(o.now || o.pet);
      this.list = Object.keys(ACTS).filter(k => CHARACTERS[k] && WOL.Pack.has(k)).map(k => new Visit(this, k));
    }
    here() { return this.list.filter(v => v.pet); }
    met(kind) { return typeof GameState !== 'undefined' && !!GameState.has && GameState.has('cameos', kind + ':' + this.S.id); }

    // A place for this animal: free, or with room beside whoever is there already. near: this place and no other
    choose(v, near) {
      const S = this.S, kind = v.kind, cat = CHARACTERS[kind].kind === 'cat', only = this.only, n = {}, all = [], both = only === 'both' || only === 'sisters';
      // Before a house (S.yard): whoever is in the other one seldom comes all the way over
      if (S.yard && !only && WOL.Household && WOL.Household.staying(kind)) return null;          // still busy in the house
      if (S.yard && !only && WOL.Household && WOL.Household.known(S.yard) && WOL.Household.abroad(kind, S.yard) && this.met(kind) && this.rand() < 0.85) return null;
      for (const q of this.spots(S)) if (q) {
        const tag = q.kind + (n[q.kind] = (n[q.kind] || 0) + 1), own = q.kind === kind || LIKE[q.kind] === kind && q[kind] !== false;
        if (near ? q.id !== near : q.there && !this.first || both && !q.pair || (only === tag || only === q.id) && q.kind !== kind) continue;
        if (!near && /^(cat|dog)\d$/.test(only) && only !== tag || !near && !both && only && only !== 'all' && !CHARACTERS[only] && only !== tag && only !== q.id) continue;
        // The little one goes where the big ones go, and a cat may sit down with the dogs
        if (!own && !near && !(kind === 'pup' ? q.pup || q.beside : cat && q.kind === 'dog' && !q.peek && !q.cross)) continue;
        const used = this.list.filter(o => o !== v && (o.pet ? o.spot : o.next) && (o.pet ? o.spot : o.next).id === q.id).map(o => (o.pet ? o.spot : o.next).slot), rows = q.cross ? [0, 0, 0] : [0].concat(q.beside || []);
        let slot = 0; while (used.includes(slot)) slot++;
        if (slot >= rows.length) continue;
        all.push([this.spotFor(q, kind, cat, own, slot, rows[slot]), (own ? 1.5 : 0.8) * (q.id === v.last ? 0.3 : 1) * (q.often || 1) * (used.length ? 1.2 : 1)]);
      }
      let sum = 0; for (const a of all) sum += a[1];
      let r = this.rand() * sum; for (const a of all) if ((r -= a[1]) <= 0) return a[0];
      return null;
    }
    spotFor(q, kind, cat, own, slot, side) {
      const S = this.S, o = Object.assign({}, q, { slot }, q[kind] || null, kind === 'pup' && q.pup ? { acts: undefined, first: undefined } : null, kind === 'pup' ? q.pup : null);
      if (cat) o.acts = own ? kind === 'cat' ? q.acts : calmer(q.acts) : undefined;
      else if (!own && !(kind === 'pup' && q.pup)) o.acts = o.first = undefined;
      if (!slot || q.cross) return o;
      // Next to the first one, a little nearer to us
      const at = o.at;
      o.at = () => { const a = at(S), x = a.x + side * (a.scale || (q.size ? q.size(a.y) : 30)); return Object.assign({}, a, { x, y: q.ground ? q.ground(x) : a.y + (q.there ? 0 : 0.4) }); };
      if (q.from && typeof q.from.y === 'number' && !q.ground) o.from = Object.assign({}, q.from, { y: q.from.y + 0.4 });
      o.roam = null; if (q.there) o.acts = calmer(o.acts);
      return o;
    }

    // Who comes in this visit, and when. Whoever was never found here is a little keener
    dice() {
      const o = this.only, r = this.rand, two = o === 'both' ? ['dog'] : o === 'sisters' ? ['dog'] : null;
      for (const v of this.list.slice().sort(() => r() - 0.5)) {
        const wanted = !o || o === 'all' || (two ? two.includes(v.kind) : CHARACTERS[o] ? o === v.kind : true);
        if (!wanted) { v.wait = 1e9; continue; }
        const q = this.now || r() < (this.met(v.kind) ? 0.4 : 0.55) ? this.choose(v) : null;
        if (q && q.there) { v.begin(q); v.wait = 0; } else { v.next = q; v.wait = q ? this.now ? 0.3 + r() * (o === 'all' ? 5 : 0) : v.between(3, 50) : o && !this.now ? 1e9 : v.between(50, 170); }
      }
      this.first = false;
    }
    // Somebody comes along: the sister, or the little one
    company(v) {
      const q = v.spot, sister = CHARACTERS[v.kind].sister, o = this.only, two = o === 'both' || o === 'sisters';
      if (!q.pair || v.with || q.slot || q.kind !== 'dog' || !(two || !o && this.rand() < q.pair)) return;
      const who = sister && (o === 'sisters' || o !== 'both' && this.rand() < 0.5) ? sister : 'pup', m = this.list.find(x => x.kind === who);
      if (!m || m === v || m.pet) return;
      m.next = null; const p = this.choose(m, q.id); if (!p) return;
      m.next = Object.assign(p, { arrive: null, stay: [1e8, 1e8] }); m.wait = v.between(0.45, 0.9); m.with = v;
    }

    update(dt) {
      if (this.first) this.dice();
      for (const v of this.list) {
        v.update(dt);
        if (v.with && v.pet && v.mode === 'stay' && (!v.with.pet || v.with.mode === 'go')) v.left = Math.min(v.left, 0.4);
      }
      const here = this.here(); this.pet = here.length ? here[0].pet : null;
      if (here.length > 1 && this.rand() < dt * 0.12) this.together(here);
    }
    // Two that sit side by side have something to say to each other
    together(here) {
      const r = this.rand, idle = here.filter(v => v.mode === 'stay' && !v.pet.busy && v.pet.awake), A = this.S.aspect;
      for (const v of idle) for (const m of idle) {
        const p = v.pet, o = m.pet; if (v === m || r() < 0.4 || Math.abs(p.at.x - o.at.x) > p.at.scale * 1.7 || Math.abs(p.at.y - o.at.y) * A > p.at.scale * 0.4) continue;
        const d = o.at.x > p.at.x ? 1 : -1, cats = [v, m].filter(x => CHARACTERS[x.kind].kind === 'cat').length, still = v.spot.rides || v.spot.there || m.spot.there;
        p.face(d > 0 ? 'right' : 'left', 0.5); o.face(d > 0 ? 'left' : 'right', 0.4);
        const kinds = v.kind + ' ' + m.kind, room = !still && !p.o.still;
        // Luna has had enough; Misi has a paw for everybody; the sisters, and Saga with the little one, lean on each other
        if (m.kind === 'luna' && r() < 0.6) { o.pose('refusing', { then: [1.8, 'sitting'] }); if (room) { p.pose(v.kind === 'cat' || v.kind === 'pup' ? 'playing' : 'sitting', { then: [1.2, 'sitting', 0.3, () => p.habit('tilt')] }); } }
        else if (/saga (dog|pup)|dog saga/.test(kinds) && r() < 0.55) { p.pose('nudging', { then: [1.8 + r(), 'cuddling', 6 + r() * 6, 'sitting'] }); o.habit('thump'); o.habit('look'); }
        else if (v.kind === 'cat' && m.kind !== 'luna' && room && r() < 0.6) { p.pose('crouching', { then: [0.4, () => p.habit('wiggle'), 0.9, () => p.hop(0.7), 0.4, 'playing', 1.8, 'sitting'] }); o.pose('sitting', { then: [1.6, () => { o.perk = 1; if (o.dog) o.hop(0.6); }, 0.4, o.dog ? 'playing' : 'sitting', 1.6, 'sitting'] }); }
        else if (!cats && !still) {
          // They play: one bows, the other answers
          o.pose('playing', { then: [1.2 + r(), 'begging', 1, 'playing', 1.4, 'sitting'] }); o.hop(0.8); p.pose('playing', { then: [2.6 + r() * 2, 'sitting'] });
        } else if (CHARACTERS[v.kind].kind === 'cat') p.pose('grooming', { then: [2.5 + r() * 3, 'sitting'] });
        v.act = m.act = 9; return;
      }
    }

    order() { return this.here().sort((a, b) => a.pet.at.y - b.pet.at.y); }
    draw(fb, layer) { for (const v of this.list) if (!v.pet && v.prints.length) v.draw(fb, layer); for (const v of this.order()) v.draw(fb, layer); }
    hot(x, y) { return this.list.some(v => v.hot(x, y)); }
    // True when the click was for one of them
    click(x, y) {
      const top = this.order().reverse().find(v => v.hot(x, y)); if (top) return top.click(x, y);
      for (const v of this.here()) v.click(x, y);
      return false;
    }
    about() { const h = this.here(); return Object.assign({}, h[0] || this.list[0] ? (h[0] || this.list[0]).about() : null, { all: this.list.map(v => v.about()) }); }
  }

  Cameos.prototype.out = function (kind) { return this.list.some(v => v.kind === kind && !!v.pet); };
  WOL.cameos = (S, spots) => new Cameos(S, spots);
  WOL.placePet = (S, options) => { voices(); return new Pet(S, options || {}); };
  WOL.placePet.poses = Object.keys(POSES);
})(window);
