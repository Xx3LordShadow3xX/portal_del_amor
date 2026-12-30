/* ========================================
   THE RAIN SONG / THE FALLING NOTES (js/game/lluvia/track.js)
   Over every bowl hangs a curtain of rain in its own colour, from the clouds down to its mouth. The notes are
   fat drops that come down it, all at one speed, so one sees from afar what comes, where and how fast. A drop
   touches the water exactly on its beat.

     const T = LluviaTrack(S, V, colours)       V: the view (js/game/lluvia/view.js), colours: one for every bowl
     T.on        the curtains are drawn (they open from the top down) or not
     T.notes     [{ k, left, hold, p, held, free, lost, side, pair }]   what is on its way, the game keeps it:
                 left: seconds until its beat, hold: how long it goes on, held: her finger is on it, free: she let
                 go early, lost: seconds since it was missed, pair: the bowl that falls together with it
     T.fall      seconds from the clouds to the water           T.beat   where the song is, or null      T.meter   beats in a bar
     T.style     what falls: 'agua', 'corazones', 'petalos', 'estrellas' (js/data/lluvia.js). LluviaTrack.COLOURS: the colours of each
     T.one(fb, x, y, r, c, k)    a single one of them, for the picture on the shelf
     T.at(k, left)   { x, y, r } where a note is                T.dive(note)   it goes under
     T.lanes(fb)  T.steam(fb)  T.drops(fb)  T.wake(fb)          the picture, in this order
   Units: x in cells, y in cells times S.aspect.
   ======================================== */

window.LluviaTrack = function (S, V, colours) {
  const { Noise, clamp, lerp, smooth, glyph } = WOL, { sin, cos, exp, abs, floor, ceil, round, hypot, min, max, sqrt, PI } = Math, TAU = PI * 2, G = S.G, u = G.u, a = S.aspect, h = a / 2, TOP = -4 * u;
  const RAIN = Array.from('|:\'.').map(glyph), LINE = glyph('-'), SIDE = [glyph('/'), glyph('|'), glyph('\\')], BODY = Array.from('·:+o*%').map(glyph), HEART = glyph('♥'), STAR = glyph('*'), DOT = glyph('·'), QUIET = matchMedia('(prefers-reduced-motion: reduce)');
  const T = { on: false, notes: [], fall: 2.4, beat: null, bar: 60 / 84, meter: 4, style: 'agua', k: 0, flow: 0, slow: 1, wakes: 0, w: 0 }, dives = [], WHITE = [1, 0.97, 0.98], CREAM = [1, 0.93, 0.83], NIGHT = [0.09, 0.02, 0.12];
  const L = V.bowls.map(b => ({ b, x0: G.vx + (b.wx - G.vx) * 0.57, y1: b.wy })), wide = f => lerp(6.6, 11.6, f) * u, big = f => lerp(4.4, 7.6, clamp(f, 0, 1)) * u, part = (l, y) => (y - TOP) / (l.y1 - TOP);
  T.at = (k, left) => { const l = L[k], y0 = l.y1 - left * (l.y1 - TOP) / T.fall, r = big(part(l, y0)), y = y0 - r * 0.86; return { x: lerp(l.x0, l.b.wx, part(l, y)), y, r }; };
  T.inside = (x, y) => { for (const l of L) { const f = part(l, y); if (f > 0 && f < 1.02 && abs(x - lerp(l.x0, l.b.wx, f)) < wide(f) + 3 * u) return l.b.k; } return -1; };

  /* ---------- Dots: half a letter high ---------- */
  const mix = (fb, i, low, c, k) => { const A = low ? fb.lr : fb.br, B = low ? fb.lg : fb.bg, C = low ? fb.lb : fb.bb; A[i] += (c[0] - A[i]) * k; B[i] += (c[1] - B[i]) * k; C[i] += (c[2] - C[i]) * k; };
  // The letters under a dot give way to it
  function dot(fb, X, H, c, k, g) { const r = H >> 1; if (k <= 0.01 || H < 0 || !fb.inside(X, r)) return; const i = r * fb.cols + X; mix(fb, i, H & 1, c, min(1, k)); fb.ia[i] *= 1 - 0.6 * min(1, k); if (g > fb.glow[i]) fb.glow[i] = g; }
  function disc(fb, x, y, r, c, k, g) { for (let H = floor((y - r) / h); H <= (y + r) / h; H++) for (let X = floor(x - r); X <= x + r; X++) dot(fb, X, H, c, k * clamp(r - hypot(X + 0.5 - x, (H + 0.5) * h - y) + 0.5, 0, 1), g); }
  const isHeart = (x, y) => { const q = x * x + y * y - 1; return q * q * q - x * x * y * y * y < 0; };

  /* ---------- Every frame ---------- */
  T.update = dt => {
    T.k = clamp(T.k + (T.on ? dt / 0.9 : -dt / 0.55), 0, 1); T.flow += dt * T.slow; T.w += (T.wakes - T.w) * min(1, dt * 1.1); for (const d of dives) d.t += dt; while (dives.length && dives[0].t > 0.12) dives.shift();
  };
  T.dive = n => { const p = T.at(n.k, max(-0.03, n.left)); dives.push({ k: n.k, x: p.x, y: p.y, r: p.r * (n.p < 0.6 ? 0.86 : 1), t: 0 }); };

  /* ---------- The curtains ---------- */
  T.lanes = fb => {
    if (T.k < 0.004) return; const cols = fb.cols, open = QUIET.matches ? 9 : 1.35, all = QUIET.matches ? T.k : T.on ? 1 : T.k, first = L[0], last = L[4], beat = T.beat;
    const shown = f => (T.on ? clamp((T.k * open - f) / 0.35, 0, 1) : 1) * all, end = min(fb.rows, ceil(G.H / a));
    // Behind them it grows a little darker, softly to both sides
    for (let r = 0; r < end; r++) {
      const y = (r + 0.5) * a, f = part(first, y), x0 = lerp(first.x0, first.b.wx, f) - wide(f), x1 = lerp(last.x0, last.b.wx, f) + wide(f), v = shown(f) * smooth(first.y1 + 4 * u, first.y1 - 34 * u, y) * 0.26; if (v < 0.01) continue;
      for (let c = max(0, floor(x0 - 20 * u)), i = r * cols + c; c < min(cols, x1 + 20 * u); c++, i++) { const m = 1 - v * smooth(-20 * u, 6 * u, min(c - x0, x1 - c)); fb.br[i] *= m; fb.bg[i] *= m; fb.bb[i] *= m; fb.lr[i] *= m; fb.lg[i] *= m; fb.lb[i] *= m; fb.ir[i] *= m; fb.ig[i] *= m; fb.ib[i] *= m; }
    }
    for (const l of L) {
      const { b } = l, k = b.k, C = colours[k], speed = (l.y1 - TOP) / T.fall, lean = (b.wx - l.x0) / (l.y1 - TOP), edge = lean > 0.14 ? 2 : lean < -0.14 ? 0 : 1, scroll = floor(T.flow * speed / a), lit = b.lit * 0.16 + b.near * 0.05 + (V.over === k ? 0.05 : 0), stop = min(fb.rows, ceil((l.y1 + b.ry) / a));
      for (let r = 0; r < stop; r++) {
        const y = (r + 0.5) * a, f = part(l, y), xc = lerp(l.x0, b.wx, f), w = wide(f), v = shown(f); if (v < 0.01) continue; let up = 0, down = 0, bar = 0;
        if (beat !== null) for (let s = 0; s < 2; s++) { const B = beat + (l.y1 - (y + (s - 0.5) * h)) / speed / T.bar, n = round(B), z = 1 - abs(B - n) * T.bar * speed / (0.8 * u); if (z > 0 && n >= 0) { bar = n % T.meter ? 0.5 : 1; if (s) down = z * bar; else up = z * bar; } }
        for (let c = max(0, floor(xc - w - 1)); c <= min(cols - 1, xc + w + 1); c++) {
          const d = abs(c + 0.5 - xc), i = r * cols + c, sill = y > l.y1 - b.ry * 1.5 ? smooth(1.05, 1.5, hypot((c + 0.5 - b.wx) / b.rx, (y - l.y1) / b.ry)) : 1, in_ = clamp(w - d + 0.5, 0, 1) * v * sill, rim = max(0, 1 - abs(d - w + 0.8) / 1.1) * v * sill; if (in_ < 0.01 && rim < 0.01) continue;
          const m = 1 - in_ * 0.46, t = in_ * (k % 4 ? 1 : 1.4) * (0.075 + 0.075 * f + lit) * (1.25 - 0.5 * d / w) + rim * (0.16 + 0.24 * f), A = up * in_ * 0.42, B = down * in_ * 0.42;
          fb.br[i] = fb.br[i] * m + C[0] * (t + A); fb.bg[i] = fb.bg[i] * m + C[1] * (t + A); fb.bb[i] = fb.bb[i] * m + C[2] * (t + A); fb.lr[i] = fb.lr[i] * m + C[0] * (t + B); fb.lg[i] = fb.lg[i] * m + C[1] * (t + B); fb.lb[i] = fb.lb[i] * m + C[2] * (t + B); fb.ir[i] *= m; fb.ig[i] *= m; fb.ib[i] *= m;
          if (rim > 0.55) { fb.ink(i, SIDE[edge], C[0], C[1], C[2], 0.2 + 0.3 * f, 0.06); continue; }
          if (in_ < 0.6) continue; if (up + down > 0.3) { fb.ink(i, LINE, lerp(C[0], 1, 0.4), lerp(C[1], 1, 0.4), lerp(C[2], 1, 0.4), 0.3 + 0.45 * bar, 0.06); continue; }
          // The rain of this curtain: short runs of letters, brightest at their lower end
          const col = round(c - xc) + 40, h0 = Noise.hash2(col, k * 7 + 3), run = 15 + floor(h0 * 9), q = (((r - scroll + floor(h0 * 57)) % run) + run) % run, len = 3 + floor(Noise.hash2(col, k + 60) * 4);
          if (q < len) { const e = (q + 1) / len; fb.ink(i, RAIN[q === len - 1 ? 0 : (len - q) & 3], lerp(C[0], 1, 0.25), lerp(C[1], 1, 0.25), lerp(C[2], 1, 0.25), (0.2 + 0.5 * e) * (0.6 + 0.4 * f) * in_, 0.05); }
        }
      }
    }
    for (const l of L) ring(fb, l);
  };
  /* Where the drop has to be met: cream beads around the mouth and a small heart before it. They grow bright while
     something comes down to them */
  function ring(fb, l) {
    const { b } = l, k = smooth(0.35, 1, T.k), near = max(b.near, V.over === b.k ? 0.5 : 0), c = colours[b.k], rx = b.rim + 1.6 * u, ry = b.ry + 2.6 * u, n = 18, wait = b.wait ? 0.5 + 0.5 * sin(T.flow * 7) : 0; if (k <= 0) return;
    for (let i = 0; i < n; i++) { if (i === 0) continue; const g = i / n * TAU + PI / 2, x = l.b.wx + cos(g) * rx, y = l.y1 + sin(g) * ry, s = (1.1 + 0.3 * near + 0.2 * b.lit + 0.25 * wait) * u, e = 0.86 + 0.14 * near; disc(fb, x, y, s + 0.8 * u, NIGHT, 0.62 * k); disc(fb, x, y, s, [lerp(CREAM[0], c[0], near * 0.5), lerp(CREAM[1], c[1], near * 0.5), lerp(CREAM[2], c[2], near * 0.5)], min(1, e) * k, 0.2 * near + 0.2 * b.lit); }
    little(fb, b.wx, l.y1 + ry + 0.6 * u, (3 + 0.6 * near + 0.5 * wait) * u, c, k * (0.75 + 0.25 * near), 0.25 + 0.3 * near);
  }
  function little(fb, x, y, s, c, k, g) {
    for (let H = floor((y - s * 1.5) / h); H <= (y + s * 1.5) / h; H++) for (let X = floor(x - s * 1.6); X <= x + s * 1.6; X++) { const px = (X + 0.5 - x) / s * 1.15, py = -((H + 0.5) * h - y) / s * 1.15 + 0.1; if (isHeart(px, py)) dot(fb, X, H, py > 0.35 && px < 0 ? [lerp(c[0], 1, 0.5), lerp(c[1], 1, 0.5), lerp(c[2], 1, 0.5)] : c, k, g); else if (isHeart(px * 0.68, py * 0.68)) dot(fb, X, H, NIGHT, k * 0.7); }
  }

  /* ---------- What falls ---------- */

  // A fat drop: round below, a point above, lit from the upper left, the light gathered at its other side, a small heart in it
  function drop(fb, x, y, r, c, k, o) {
    const flat = o && o.flat || 0, clip = o && o.clip, tall = 1.95 - flat, W = r * (1 + flat * 0.35), R1 = r * (1 - flat * 0.3), ink = c[1] > 0.9 && c[0] > 0.9 ? [1, 0.42, 0.62] : [1, 0.98, 0.95], tip = 1 / tall, side = sqrt(1 - tip * tip), bright = o && o.k || 1;
    const half = v => v > -tip ? sqrt(max(0, 1 - v * v)) : v > -tall ? side * Math.pow((v + tall) / (tall - tip), 1.3) : -1;
    for (let H = floor((y - R1 * tall - 1.5) / h); H <= (y + R1 + 1.5) / h; H++) {
      const Y = (H + 0.5) * h, v = (Y - y) / R1; if (clip && Y > clip) break; const w = v > 1 ? -1 : half(v), out = v > 1 ? sqrt(max(0, 1 - Math.pow(v / (1 + 1.2 / r), 2))) : max(w, 0);
      for (let X = floor(x - W - 2); X <= x + W + 2; X++) {
        const p = (X + 0.5 - x) / W, d = abs(p), cover = w < 0 ? 0 : clamp((w - d) * W + 0.5, 0, 1); if (cover < 1) dot(fb, X, H, NIGHT, 0.6 * k * clamp((out - d) * W + 1.7, 0, 1) * (v < -tall || o && o.join && v < -0.6 ? 0 : 1)); if (cover <= 0) continue;
        const e = hypot(p, v), lamp = exp(-((p + 0.34) * (p + 0.34) + (v + 0.3) * (v + 0.3)) * 16), back = smooth(0.55, 0.9, e) * max(0, (p + v) * 0.62), L0 = (0.86 - 0.3 * smooth(0.3, 1, e) + 0.16 * (-p - v) * 0.5) * bright; let q = [c[0] * L0 + back * 0.42, c[1] * L0 + back * 0.42, c[2] * L0 + back * 0.42];
        if (r > 3.2 * u && isHeart(p / 0.52, -(v - 0.12) / 0.52)) q = [lerp(q[0], ink[0], 0.86), lerp(q[1], ink[1], 0.86), lerp(q[2], ink[2], 0.86)]; q = [lerp(q[0], 1, lamp * 0.8), lerp(q[1], 1, lamp * 0.8), lerp(q[2], 1, lamp * 0.8)]; dot(fb, X, H, q, cover * k, 0.16 + 0.12 * bright);
        // Letters of its own that fall with it
        if (!(H & 1) && cover > 0.9 && lamp < 0.5) { const g = BODY[min(5, floor((q[0] + q[1] + q[2]) / 3 * 5.6))]; fb.ink((H >> 1) * fb.cols + X, g, min(1.1, q[0] * 1.18 + 0.05), min(1.1, q[1] * 1.18 + 0.05), min(1.1, q[2] * 1.18 + 0.05), 0.5 * k, 0.14); }
      }
    }
  }
  /* Something else than water: a heart, a blossom, a star. in_(p, v): is this place inside, on a field from -1 to 1?
     The rest is as with the drop: a dark rim, light from the upper left, a gleam at the other side */
  const point = (p, v, turn, n) => { const g = Math.atan2(p, -v) + turn, z = g / TAU * n, f = abs(z - floor(z) - 0.5) * 2; return f; }, SHAPES = {
    corazones: { in_: (p, v) => isHeart(p * 1.06, -v * 1.06 + 0.12), turn: 0 },
    petalos: { in_: (p, v, turn) => { const d = hypot(p, v), f = point(p, v, turn, 5); return d < 0.42 + 0.66 * Math.pow(1 - Math.pow(1 - f, 2.2), 0.62) - (f > 0.86 ? (f - 0.86) * 1.5 : 0); }, turn: 1, eye: [1, 0.84, 0.4] },
    estrellas: { in_: (p, v, turn) => hypot(p, v) < lerp(0.5, 1.12, Math.pow(point(p, v, turn, 5), 1.25)), turn: 1 }
  }, SUB = [-0.25, 0.25];
  function figure(fb, x, y, r, c, k, o) {
    const F = SHAPES[T.style], flat = o && o.flat || 0, clip = o && o.clip, R = r * 1.3, W = R * (1 + flat * 0.3), Y1 = R * (1 - flat * 0.3), cy = y - r * 0.3, bright = o && o.k || 1, turn = F.turn && !QUIET.matches ? (y / (30 * u)) * 0.5 : 0, more = 1 + 1.35 / R;
    for (let H = floor((cy - Y1 * 1.1 - 1.5) / h); H <= (cy + Y1 * 1.1 + 1.5) / h; H++) {
      const Y = (H + 0.5) * h; if (clip && Y > clip) break; for (let X = floor(x - W * 1.1 - 2); X <= x + W * 1.1 + 2; X++) {
        const p = (X + 0.5 - x) / W, v = (Y - cy) / Y1; let n = 0; const far = hypot(p, v); if (far > 1.42) continue; if (far < 0.4) n = 4; else if (far < 1.24) for (const i of SUB) for (const j of SUB) if (F.in_(p + i / W, v + j * h / Y1, turn)) n++; if (n < 4 && F.in_(p / more, v / more, turn)) dot(fb, X, H, NIGHT, 0.62 * k); if (!n) continue;
        const e = far, lamp = exp(-((p + 0.36) * (p + 0.36) + (v + 0.36) * (v + 0.36)) * 18), back = smooth(0.5, 1, e) * max(0, (p + v) * 0.55), L0 = (0.92 - 0.26 * smooth(0.35, 1.05, e) - 0.1 * (p + v)) * bright; let q = c.map(w => w * L0 + back * 0.36);
        if (F.eye) { const f = point(p, v, turn, 5); if (e < 0.26) q = F.eye; else q = q.map((w, i) => w * (f < 0.2 ? 0.74 : 1) * lerp([0.96, 0.74, 0.84][i], 1, smooth(0.26, 0.6, e))); } else if (T.style === 'estrellas') q = q.map(w => lerp(w, 1, 0.55 * smooth(0.5, 0, e)));
        q = q.map(w => lerp(w, 1, lamp * 0.75)); dot(fb, X, H, q, n / 4 * k, 0.16 + 0.14 * bright); if (!(H & 1) && n === 4 && lamp < 0.5) fb.ink((H >> 1) * fb.cols + X, BODY[min(5, floor((q[0] + q[1] + q[2]) / 3 * 5.6))], min(1.1, q[0] * 1.18 + 0.05), min(1.1, q[1] * 1.18 + 0.05), min(1.1, q[2] * 1.18 + 0.05), 0.5 * k, 0.14);
      }
    }
  }
  const one = T.one = (...a) => (SHAPES[T.style] ? figure : drop)(...a), TRAIL = { corazones: HEART, petalos: glyph('`'), estrellas: STAR };

  // A long one: a thin thread of water from y1 up to y0 with small hearts on it, the last one just where it ends. It runs
  // down into the bowl while she holds it, one heart after the other
  function chain(fb, l, y0, y1, c, k, held) {
    const gap = 10 * u, pale = c.map(v => lerp(v, 1, 0.45)), at = y => lerp(l.x0, l.b.wx, part(l, y)) + sin((y - y0) / (9 * u)) * 1.1 * u, g = held ? 0.34 : 0.16;
    for (let H = floor(max(y0, TOP) / h); H <= y1 / h; H++) { const y = (H + 0.5) * h; if (y < y0) continue; const x = at(y), w = (0.75 + 0.25 * sin((y - y0) / (2.3 * u))) * u * (0.7 + 0.5 * part(l, y)); for (let X = floor(x - w - 2); X <= x + w + 2; X++) { const d = abs(X + 0.5 - x); dot(fb, X, H, NIGHT, 0.5 * k * clamp(w + 1.4 - d, 0, 1)); dot(fb, X, H, pale, 0.95 * k * clamp(w - d + 0.5, 0, 1), g); } }
    for (let i = 0, y = y0; y < y1 - 3 * u; i++, y += gap) { if (y < TOP) continue; const f = part(l, y), e = smooth(0, 5 * u, y1 - y); little(fb, at(y), y, (i ? 2.5 : 3.2) * u * (0.72 + 0.5 * f) * (0.5 + 0.5 * e), c, k * (0.4 + 0.6 * e), g + 0.1); }
  }
  // Two that belong together: a thread of water between them, with beads on it
  function bridge(fb, p, q, c, d, k) {
    const n = ceil(abs(q.x - p.x)), sag = (3 + n * 0.035) * u; for (let i = 0; i <= n; i++) { const e = i / n, x = lerp(p.x, q.x, e), y = lerp(p.y, q.y, e) + sag * 4 * e * (1 - e), C = [lerp(c[0], d[0], e), lerp(c[1], d[1], e), lerp(c[2], d[2], e)].map(v => lerp(v, 1, 0.35)); disc(fb, x, y, 1.7 * u, NIGHT, 0.3 * k); disc(fb, x, y, 0.75 * u, C, 0.95 * k, 0.2); if (i % 13 === 6) disc(fb, x, y, 1.5 * u, C, k, 0.35); }
  }
  T.drops = fb => {
    const N = T.notes.slice().sort((p, q) => q.left - p.left), all = clamp(T.k * 1.5, 0, 1); if (all <= 0) return;
    for (const n of N) if (n.hold && !n.lost) { const l = L[n.k], speed = (l.y1 - TOP) / T.fall, y1 = n.held || n.free ? l.y1 : min(l.y1, T.at(n.k, n.left).y), y0 = l.y1 - (n.left + n.hold) * speed; if (y1 - y0 > 2 * u) chain(fb, l, y0, y1, colours[n.k], all * (n.free ? 0.28 : 1) * clamp((y1 - TOP) / (20 * u), 0, 1), !!n.held); }
    for (const n of N) if (n.pair !== undefined && n.pair > n.k && !n.lost && !n.held && !n.free && n.left > -0.02) { const p = T.at(n.k, n.left), q = T.at(n.pair, n.left); bridge(fb, { x: p.x + p.r, y: p.y }, { x: q.x - q.r, y: q.y }, colours[n.k], colours[n.pair], all * clamp((p.y - TOP) / (16 * u), 0, 1)); }
    for (const n of N) {
      if (n.held || n.free) continue; const c = colours[n.k], b = V.bowls[n.k];
      // It slips off the water, over the edge of the bowl, and bursts beside it
      if (n.lost) { const p = T.at(n.k, 0), e = min(1, n.lost / 0.46), t = e * 0.46, X = b.wx + n.side * (b.rim + 7 * u), dy = b.base - 3 * u - p.y, v0 = -30 * u, g = 2 * (dy - v0 * 0.46) / (0.46 * 0.46); if (e < 1) one(fb, lerp(p.x, X, e), p.y + v0 * t + g * t * t / 2, p.r * (0.86 - 0.2 * e), c, 0.92, { k: 0.86, flat: 0.25 * sin(e * PI) }); continue; }
      const p = T.at(n.k, max(0, n.left)), f = clamp(1 - n.left / T.fall, 0, 1), k = all * clamp((p.y - TOP + p.r) / (13 * u), 0, 1), r = p.r * (n.p < 0.6 ? 0.86 : 1);
      if (n.left > 0) for (let i = 1; i < 9; i++) { const y = p.y - r * 1.9 - i * 2.6 * u, l = L[n.k], x = lerp(l.x0, b.wx, part(l, y)) + sin(i * 2.4 + n.k) * r * 0.22 * (1 - i / 10), z = (1 - i / 9) * k * (0.45 + 0.4 * f); if (n.hold) break; disc(fb, x, y, (1.5 - i * 0.12) * u, c, z * 0.8, 0.2 * z); if (i & 1) { const X = floor(x), Y = floor(y / a); if (fb.inside(X, Y)) fb.ink(Y * fb.cols + X, i < 6 && TRAIL[T.style] || (i < 4 ? RAIN[0] : DOT), 1, 0.96, 0.98, z, 0.2 * z); } }
      // On the water, for as long as she still can: a pearl that trembles
      const late = max(0, -n.left), wob = n.left <= 0 ? 0.3 + 0.1 * sin(late * 30) * exp(-late * 5) : 0; one(fb, p.x, p.y + wob * r * 0.2, r, c, k, { join: !!n.hold, k: 0.82 + 0.26 * f + (b.wait ? 0.1 * sin(T.flow * 7) : 0), flat: wob });
    }
    for (const d of dives) { const b = V.bowls[d.k], e = d.t / 0.085; if (e < 1) one(fb, lerp(d.x, b.wx, e), lerp(d.y, b.wy + d.r * 1.9, e * e), d.r, colours[d.k], 1, { k: 1.08, clip: b.wy + b.ry * 0.3 }); }
  };

  /* ---------- What rises ----------
     Out of the bowl comes a little steam. Two threads of it climb from the water, go apart and meet again: a
     heart, for a moment, and then only warm air */
  T.steam = (fb, blooms) => {
    for (const b of blooms) {
      const e = smooth(0.02, 0.6, b.t), r = (8.5 + 4 * b.p) * u, cy = b.y - (17 + 15 * b.t) * u, c = b.c, pale = [lerp(c[0], 1, 0.5), lerp(c[1], 0.94, 0.5), lerp(c[2], 0.98, 0.5)], n = ceil(r * 3.4), out = 1 - smooth(0.9, 1.7, b.t);
      for (const s of [-1, 1]) for (let i = 0, lx = b.x, ly = 0; i <= n; i++) {
        const g = i / n; if (g > e) break; const w = PI - g * PI, age = max(0, b.t - g * 0.5), sway = Noise.noise2(g * 2.6 + b.seed + s * 5, b.t * 1.1) * (1.2 + age * 5.5) * u, x = b.x + s * Math.pow(sin(w), 3) * r + sway, y = cy - (13 * cos(w) - 5 * cos(2 * w) - 2 * cos(3 * w) - cos(4 * w)) / 16 * r - age * 3 * u, step = i ? min(1.4, hypot(x - lx, y - ly) / (0.75 * u)) : 0.3; lx = x; ly = y;          // where the thread turns, its points lie closer: each counts less
        const torn = Noise.noise2(g * 7 + b.seed * 3 + s, age * 1.6) * 0.5 + 0.5, k = out * exp(-age * 0.55) * smooth(age * 0.75 - 0.35, age * 0.75, torn) * (0.62 + 0.3 * smooth(0.12, 0, e - g)); if (k > 0.03) disc(fb, x, y, (1 + age * 1.15) * u, i % 3 ? pale : c, k * 0.4 * step, 0.24 * k);
      }
    }
  };

  /* ---------- The evening wakes ----------
     1: more light (view.js), 2: colours in the rain, 3: petals of light that rise from the water */
  T.wake = fb => {
    if (T.w < 0.05) return; const t = T.flow; const rain = smooth(1.2, 2, T.w), up = smooth(2.2, 3, T.w), W = G.W;
    if (rain > 0) for (let i = 0; i < 70; i++) { const s = Noise.hash2(i, 5), v = (150 + 70 * s) * u, H = G.back + (G.front - G.back) * Noise.hash2(i, 8), p = t * v / H + s * 7, n = floor(p), y = (p - n) * H, x = Noise.hash2(i, n % 997) * W + y * 0.09, c = colours[i % 5], long = (5 + 4 * s) * u; if (T.inside(x, y) >= 0) continue; for (let q = 0; q < long; q += h) dot(fb, floor(x - q * 0.09), floor((y - q) / h), c, 0.6 * rain * (1 - q / long), 0.25 * rain); }
    if (up > 0) for (let i = 0; i < 34; i++) { const s = Noise.hash2(i, 31), life = 6 + 4 * s, p = t / life + s * 9, n = floor(p), e = p - n, x = Noise.hash2(i, n % 991 + 40) * W + sin(t * 0.9 + i) * 5 * u, y = lerp(G.back + 6 * u, G.hor - 120 * u * (0.5 + s), e), k = up * sin(e * PI) * 0.9, c = i & 1 ? [1, 0.72, 0.84] : [1, 0.88, 0.6]; if (QUIET.matches && i > 8) break; if (i % 3) { disc(fb, x, y, (0.9 + 0.5 * sin(t * 2.4 + i * 2)) * u, c, k * 0.85, 0.5 * k); } else { const X = floor(x), Y = floor(y / a); if (fb.inside(X, Y)) fb.ink(Y * fb.cols + X, i % 2 ? HEART : STAR, c[0], c[1], c[2], k, 0.7 * k, WOL.BOLD); } }
  };
  T.disc = disc; T.dot = dot; return T;
};
// One for every bowl, by what falls
LluviaTrack.COLOURS = {
  agua: ['#ff9a5e', '#7fe3ff', '#ffd257', '#f4f0ff', '#ff86bd'], corazones: ['#ff6470', '#ff9ccc', '#ffb45e', '#ffeaf2', '#d58cff'],
  petalos: ['#ff927e', '#a6e89c', '#ffdc6e', '#fff3f0', '#ff96cc'], estrellas: ['#ffb64c', '#86b4ff', '#ffec8e', '#eaf1ff', '#cf9cff']
};
