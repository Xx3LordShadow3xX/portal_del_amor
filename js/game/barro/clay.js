/* ========================================
   POTTERY / CLAY
   The clay itself, without any drawing: a lump of N rings, one above the other. Each ring is the same
   bit of clay for its whole life. It has

     V[i]   how much clay it is. Nothing is ever lost or added: what gets thinner gets taller
     m[i]   how far the middle of the wall is from the axis
     t[i]   how thick the wall is, measured across it. As long as nothing is open: the whole radius

   and how tall it stands follows from these three. 1 is about the radius of the lump.

     const C = WOL.Clay(size)          size 1: the usual lump
     C.hold(calm, dt)                  centring: her hands around it, calm 0..1
     C.cone(h, dt)                     up into a cone and down again: h is how tall
     C.press(y, r, dt)                 opening: down to y, and r wide
     C.touch(y, dr, up, dt)            fingers at the height y, inside and outside: dr moves the wall, up is how far they climb
     C.tamp(dt)                        presses the rim down: lower and thicker
     C.smooth(y, dt)                   a wet sponge there
     C.fit(line, k, near)              (only what is nearer to it than that) its width where it stands now, and its height by a thicker or thinner wall
     C.follow(line, k, y, wide)        the whole wall, or only around y, a part k nearer to an outline [[r, y], ..], with the clay it has
     C.flat                            it may lie down like a plate
     C.step(dt, speed)                 every frame. speed: turns per second
     C.shape()                         { y, ox, oy, ix, iy, top, rim }: the outline from below, outside and inside, for the picture
     C.where(y)                        how far the outside is from the axis at that height
     C.keep() / C.put(o)               as plain numbers, for the save

   What the sources say, and what is built in: the clay is centred by hands that do not move, not by strength; a cone up
   and down lines it up; a floor of about one finger is left; the wall is pulled from below in several passes and
   gets thinner with each; the wheel goes slower the taller it is; pushing in makes the wall thicker, pushing out
   makes it thinner; a thin wall below cannot carry what is above it.
   ======================================== */

(function (root) {
  const WOL = root.WOL, { clamp, lerp, smooth } = WOL, PI = Math.PI, { sqrt, abs, max, min, exp, hypot } = Math;
  const N = 46, THIN = 0.115, FLOOR = 0.15;                    // the thinnest wall that stands, and the thinnest floor

  WOL.Clay = function (size) {
    const F = () => new Float64Array(N), C = { N, V: F(), m: F(), t: F(), o: F(), g: F(), L: F(), y: F(), floor: 0, wob: 0.23, rough: 1, spin: 0, wet: 0.6, tired: 0, load: 0, open: 0, h: 0, tall: 1.18, deep: 0, wide: 0, fall: null };
    const { V, m, t, o, g, L, y } = C, dirty = () => { C.fresh = false; };
    let out = null;

    /* ---------- The lump ---------- */

    // How wide it is at a part v of its height. k: 0 a drum, 1 a cone
    const line = (v, k) => (1 - 0.62 * k * v) * Math.pow(max(0, 1 - Math.pow(v, 3.4 - k)), 0.42) * (1 + 0.05 * (1 - v));
    const total = 3.62 * (size || 1);
    // Which radius each ring has when all of it is h tall
    function drum(h) {
      const k = smooth(1.35, 2.7, h), n = 160; let I = 0; for (let j = 0; j < n; j++) { const s = line((j + 0.5) / n, k); I += s * s / n; } const R = sqrt(total / (PI * h * I)), want = F(); let i = 0, sum = 0; const each = total / N;
      for (let j = 0; j < n; j++) { const s = line((j + 0.5) / n, k) * R; sum += PI * s * s * h / n; while (i < N && sum >= (i + 0.5) * each) want[i++] = s; } while (i < N) want[i++] = line(0.995, k) * R; return want;
    }
    { const w = drum(1.18); for (let i = 0; i < N; i++) { V[i] = total / N; m[i] = w[i] / 2; t[i] = w[i]; g[i] = 0.12; } }

    const outer = i => o[i] > 0.02 ? m[i] + t[i] / 2 : 2 * m[i];
    C.hold = function (calm, dt) { const k = calm * (0.34 + 0.3 * C.speed); C.wob *= exp(-k * dt); C.rough *= exp(-k * 1.5 * dt); for (let i = 0; i < N; i++) g[i] += (0.5 - g[i]) * dt * 0.8 * calm; };
    C.cone = function (h, dt) { if (C.open > 0) return; h = clamp(h, 0.92, 2.7); const now = C.tall, to = C.tall = now + clamp(h - now, -1.9 * dt, 1.9 * dt), w = drum(to), e = 1 - exp(-dt * 16); for (let i = 0; i < N; i++) { m[i] += (w[i] / 2 - m[i]) * e; t[i] = 2 * m[i]; } C.wob *= exp(-min(1.4, abs(to - now) / dt) * 0.42 * dt); C.rough *= exp(-dt * 1.4); dirty(); };

    /* ---------- Opening ---------- */

    // y: how deep it is pressed. The clay goes out of the way: a little to the side, a little up
    C.press = function (py, r, dt) {
      C.shape(); const base = max(FLOOR + 0.03, py), e = 1 - exp(-dt * 9), top = C.h; C.wide = max(C.wide, r); let first = -1;
      for (let i = 0; i < N; i++) {
        const d = y[i] - base; if (d < 0) continue; if (first < 0) first = i; const round = min(0.3, r * 0.8), k = d >= round ? 1 : sqrt(1 - (1 - d / round) * (1 - d / round)), want = r * k * (1 + 0.16 * clamp(d / max(0.4, top), 0, 1)), a = outer(i), b = o[i] > 0.02 ? max(0, m[i] - t[i] / 2) : 0; if (want <= b) continue; const nb = b + (want - b) * e, na = sqrt(a * a + (nb * nb - b * b) * lerp(0.62, 0.9, clamp(r - 0.3, 0, 1))); m[i] = (na + nb) / 2; t[i] = na - nb; o[i] = smooth(0, 0.2, nb);
      }
      if (first >= 0) { first = min(first, N - 8); C.floor = C.floor ? min(C.floor, first) : first; } C.open = max(C.open, 1 - base / top); C.deep = base; if (C.wide > 0.3) bottom(dt); even(dt * 7, 1); dirty();
    };
    // Where it was left nearly closed it is floor, not wall
    function corner(dt) { const a = i => m[i] - t[i] / 2; while (C.floor < N - 14 && a(C.floor) < 0.6 * a(C.floor + 3)) { o[C.floor] = 0; C.floor++; } for (let i = C.floor; i < N; i++) o[i] += (1 - o[i]) * min(1, dt * 7);
      // Its foot stands under it
      for (let i = C.floor + 2; i >= C.floor; i--) { const up = m[i + 1] * 0.985, e = min(1, dt * 10); if (m[i] < up) { m[i] += (up - m[i]) * e; t[i] += (min(t[i], t[i + 1] * 1.25) - t[i]) * e; } } }
    // No bit of wall can reach further than there is clay in it
    function reach() {
      // A shoulder or a rim that would lie down flat pulls its neighbours along instead: the line stays round
      for (let n = 0; n < 8; n++) for (let j = C.floor + 1; j < N; j++) { const i = n & 1 ? N + C.floor - j : j, d = m[i] - m[i - 1], l = (V[i] + V[i - 1]) / (4 * PI * (m[i] + m[i - 1]) / 2 * max(THIN, (t[i] + t[i - 1]) / 2)), far = l * (d > 0 ? C.flat ? 0.985 : 0.84 : 0.74); if (abs(d) > far) { const x = (abs(d) - far) * 0.48 * (d > 0 ? 1 : -1); m[i] -= x; if (i - 1 > C.floor) m[i - 1] += x; } }
      for (let i = C.floor + 1; i < N; i++) { const far = 0.96 * (V[i] + V[i - 1]) / (4 * PI * m[i - 1] * THIN * 0.9); m[i] = clamp(m[i], m[i - 1] - far, m[i - 1] + far); } }
    // The floor goes along with the wall that stands on it, and never gets too thin: then it takes clay from the wall
    function bottom(dt) {
      const f = C.floor; if (!f) return; const a = max(0.3, m[f + 1] + t[f + 1] / 2), e = 1 - exp(-dt * 12); let h = 0; for (let i = 0; i < f; i++) { m[i] += (a * (0.985 + 0.015 * i / f) / 2 - m[i]) * e; t[i] = 2 * m[i]; o[i] = 0; h += V[i] / (PI * 4 * m[i] * m[i]); }
      if (h < FLOOR) { const need = min(0.4 * dt, (FLOOR - h) * PI * a * a), from = min(N, f + 12); let s = 0; for (let i = f; i < from; i++) s += V[i]; const k = min(0.2, need / s); for (let i = f; i < from; i++) { V[i] *= 1 - k; t[i] *= 1 - k; } for (let i = 0; i < f; i++) V[i] += s * k / f; }
    }

    /* ---------- The wall ---------- */

    // Neighbours help each other out: no steps in the thickness, no kinks in the line. w: where, or everywhere
    const tmp = F(); function even(k, w) {
      const a = C.floor, z = N - 1; k = min(0.24, k * 0.22); for (let i = a; i <= z; i++) { const p = i > a ? t[i - 1] : t[i], q = i < z ? t[i + 1] : t[i]; tmp[i] = (p + q - 2 * t[i]) * k * (w === 1 ? 1 : w[i]); } for (let i = a; i <= z; i++) t[i] += tmp[i];
      for (let i = a; i <= z; i++) { const p = i > a ? m[i - 1] : m[i], q = i < z ? m[i + 1] : 2 * m[i] - m[i - 1]; tmp[i] = (p + q - 2 * m[i]) * k * 0.9 * (w === 1 ? 1 : w[i]); } for (let i = a; i <= z; i++) m[i] += tmp[i];
    }
    const w = F(); C.touch = function (py, dr, up, dt) {
      if (C.fall || !C.floor) return 0; corner(dt); C.shape(); const a = C.floor, top = C.h; py = clamp(py, C.deep * 0.5, top);
      // Below her fingers the wall stands on the wheel and does not want to move; above them it comes along
      for (let i = a; i < N; i++) { const d = y[i] - py, s = d > 0 ? 0.55 + 0.24 * top : 0.3 + 0.12 * top; w[i] = exp(-d * d / (s * s)) * (0.34 + 0.66 * smooth(0, 0.85, y[i])); }
      // Out it is stretched: thinner, and when it is thin already, lower. In: thicker and taller, as long as her fingers fit
      if (dr) { for (let i = a; i < N; i++) { const old = m[i], to = max(0.13 + t[i] / 2, old + dr * w[i]); m[i] = to; t[i] = max(min(t[i], THIN), t[i] * Math.pow(to / old, to > old ? -0.55 : lerp(-0.5, -1, smooth(3.2, 4, top)))); } }
      /* Climbing: between two fingers it gets thinner, and a roll of clay goes up in front of them */
      if (up > 0) { const u = min(up, 2.6 * dt) * (1 - smooth(3.4, 4.1, top)), hot = clamp(C.speed * 1.2, 0.25, 1); for (let i = a; i < N; i++) { const d = (y[i] - py) / 0.24, q = exp(-d * d); if (q < 0.02) continue; const room = smooth(THIN, THIN * 2.4, t[i]); t[i] *= 1 - min(0.3, q * u * 0.68 * hot * room); }
        for (let i = N - 2; i >= a; i--) { const d = (y[i] - py + 0.05) / 0.22, q = exp(-d * d) * smooth(THIN, THIN * 1.8, t[i]) * hot; if (q < 0.02) continue; const f = min(0.25, q * u * 0.42 / max(0.03, L[i])), v = V[i] * f; t[i] *= 1 - f; V[i] -= v; t[i + 1] *= (V[i + 1] + v) / V[i + 1]; V[i + 1] += v; } }
      for (let i = a; i < N; i++) g[i] += (1 - g[i]) * min(1, exp(-Math.pow((y[i] - py) / 0.2, 2)) * dt * 7 * (0.3 + C.speed));
      for (let i = a; i < N; i++) w[i] = max(w[i], 0.2); even(dt * 14, w); reach(); if (top > 4.15) { const k = 1 + (top / 4.15 - 1) * min(1, dt * 9); for (let i = a; i < N; i++) t[i] *= k; } bottom(dt); C.wob += (abs(dr) * 0.02 + max(0, up - 1.5 * dt) * 0.03) * (C.speed < 0.3 ? 2.2 : 1); C.touched = dt * 3; dirty(); return dr;
    };
    C.tamp = function (dt) { if (C.fall || !C.floor) return; C.shape(); for (let i = C.floor; i < N; i++) { const q = smooth(C.h - 0.9, C.h, y[i]); t[i] = min(0.42, t[i] * (1 + q * dt * 0.9)); } even(dt * 5, 1); dirty(); };
    C.smooth = function (py, dt) { C.shape(); for (let i = 0; i < N; i++) { const q = exp(-Math.pow((y[i] - py) / 0.3, 2)); g[i] *= 1 - min(1, q * dt * 3); w[i] = q; } C.wet = min(1, C.wet + dt * 0.4); C.wob *= exp(-dt * 0.5); if (C.floor) even(dt * 5, w); dirty(); };

    // Led to a line: each ring keeps its clay, and the wall is as thick everywhere as that clay allows
    C.follow = function (P, k0, by, wide) {
      if (C.fall || !C.floor) return; const f = C.floor, n = P.length, Y0 = C.deep; let i0 = 0; while (i0 < n - 2 && P[i0 + 1][1] < Y0 * 0.6) i0++; let area = 0, Vw = 0; for (let i = f; i < N; i++) Vw += V[i]; for (let q = 0, th = 0.17; q < 3; q++) { area = 0; for (let i = i0 + 1; i < n; i++) area += 2 * PI * max(0.08, (P[i][0] + P[i - 1][0]) / 2 - th / 2) * hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); th = Vw / area; C.even = th; }
      const th = clamp(Vw / area, THIN, 0.36); let j = i0 + 1, sum = 0, done = 0; const piece = q => 2 * PI * max(0.08, (P[q][0] + P[q - 1][0]) / 2 - th / 2) * hypot(P[q][0] - P[q - 1][0], P[q][1] - P[q - 1][1]) * Vw / area; for (let i = f; i < N; i++) { const at = done + V[i] / 2; done += V[i]; while (j < n - 1 && sum + piece(j) < at) sum += piece(j++); const q = clamp((at - sum) / max(1e-6, piece(j)), 0, 1), r = lerp(P[j - 1][0], P[j][0], q), k = by === undefined ? k0 : k0 * (0.12 + 0.88 * exp(-Math.pow((y[i] - by) / wide, 2))), dr = P[j][0] - P[j - 1][0], dy = P[j][1] - P[j - 1][1], l = hypot(dr, dy) || 1; m[i] += (max(0.1, r - th / 2 * dy / l) - m[i]) * k; t[i] += (th - t[i]) * k; } bottom(0.016); dirty();
    };

    // The last bit of that: each ring out or in to where the outline is at its own height
    C.fit = function (P, k, near) { if (C.fall || !C.floor) return; const s = C.shape(), n = P.length, high = clamp((s.top - C.deep) / max(0.1, P[n - 1][1] - C.deep), 0.5, 2); for (let i = C.floor; i < N; i++) t[i] = clamp(t[i] * (1 + (high - 1) * k), THIN, 0.36); for (let i = C.floor, j = 1; i < N; i++) { while (j < n - 1 && P[j][1] < s.oy[i]) j++; const a = P[j - 1], b = P[j], r = lerp(a[0], b[0], clamp((s.oy[i] - a[1]) / max(1e-4, b[1] - a[1]), 0, 1)); const d = r - s.ox[i]; m[i] = max(0.1, m[i] + clamp(d, -0.3, 0.3) * k * (near ? 1 - smooth(near * 0.6, near, abs(d)) : 1)); } bottom(0.016); dirty(); };

    /* ---------- Every frame ---------- */

    C.speed = 0; C.touched = 0; C.step = function (dt, speed) { C.touched -= dt;
      C.speed += (speed - C.speed) * (1 - exp(-dt * 2.4)); C.spin += C.speed * 2 * PI * dt; if (C.spin > 2e3 * PI) C.spin -= 2e3 * PI; C.wet += (0.55 - C.wet) * dt * 0.05; C.wob = clamp(C.wob, 0, 0.3); if (C.floor) { C.rough *= exp(-dt * 0.8); if (C.rough < 0.02) C.rough = 0; } if (C.floor) C.wob += (0.012 - C.wob) * dt * 0.5;
      if (C.fall) { slump(dt); return; }
      /* How hard the thinnest places work: what stands on them, and how far it hangs over */
      if (C.floor) { C.shape(); let over = 0, arm = 0, worst = 0; for (let i = N - 1; i >= C.floor; i--) { over += V[i]; arm += V[i] * m[i]; const lean = abs(arm / over - m[i]), hold = t[i] * t[i] * m[i] * 190; worst = max(worst, over * (0.28 + min(0.8, lean) * 0.42) / hold); } C.load = worst; C.tired = clamp(C.tired + (worst > 1.35 && C.touched > 0 ? (worst - 1.35) * dt * 0.55 : -dt * 0.5), 0, 1); }
    };
    // It gives way, he catches it, and up it comes again, lower and stronger than before. Nothing is lost
    C.drop = function () { if (C.fall || !C.floor) return; const a = C.floor, to = { m: m.slice(), t: t.slice() }, low = { m: m.slice(), t: t.slice() }; for (let i = a; i < N; i++) { const s = (i - a) / (N - 1 - a); low.t[i] = t[i] * (1.5 + 0.7 * s); low.m[i] = m[i] * (1.05 + 0.5 * Math.sin(s * PI * 0.8)); to.t[i] = max(0.17, t[i] * 1.45); to.m[i] = lerp(m[i], m[a], 0.35); } C.fall = { t: 0, from: { m: m.slice(), t: t.slice() }, low, to }; };
    function slump(dt) { const f = C.fall; f.t += dt; const down = smooth(0, 0.6, f.t), up = smooth(1.15, 2.5, f.t); for (let i = C.floor; i < N; i++) { m[i] = lerp(lerp(f.from.m[i], f.low.m[i], down), f.to.m[i], up); t[i] = lerp(lerp(f.from.t[i], f.low.t[i], down), f.to.t[i], up); } C.wob = max(C.wob, 0.16 * down * (1 - up)); if (f.t > 2.5) { C.fall = null; C.tired = 0; } dirty(); }

    /* ---------- The outline ---------- */

    C.shape = function () {
      if (out && C.fresh) return out; out = out || { y: F(), ox: F(), oy: F(), ix: F(), iy: F(), tx: F(), ty: F() }; let h = 0;
      for (let i = 0; i < N; i++) {
        const M = max(0.02, m[i]), dm = i < N - 1 && i > 0 ? (m[i + 1] - m[i - 1]) / 2 : i ? m[i] - m[i - 1] : m[1] - m[0]; let l = V[i] / (2 * PI * M * t[i]); const k = o[i]; let dy = l;
        // A wall that leans far out is stretched along its own line, and gets thinner for it
        if (k > 0) { const x = abs(dm); if (x > l * 0.985) { l = x / 0.985; t[i] = max(THIN * 0.8, V[i] / (2 * PI * M * l)); } dy = lerp(l, sqrt(max(l * l * 0.03, l * l - x * x)), k); } L[i] = l; y[i] = h + dy / 2; h += dy; const q = hypot(dm, dy) || 1; out.tx[i] = dm / q; out.ty[i] = dy / q;
      }
      for (let i = 0; i < N; i++) { const k = o[i], half = t[i] / 2, nx = lerp(1, out.ty[i], k), ny = lerp(0, -out.tx[i], k); out.y[i] = y[i]; out.ox[i] = m[i] + nx * half; out.oy[i] = max(0, y[i] + ny * half); out.ix[i] = max(0, m[i] - nx * half); out.iy[i] = max(C.deep * 0.98 || 0, y[i] - ny * half); }
      out.top = C.h = h; C.fresh = true; let f = 0; for (let i = 0; i < C.floor; i++) f += L[i]; if (C.floor) C.deep = f; return out;
    };
    C.where = function (py) { const s = C.shape(); for (let i = 1; i < N; i++) if (s.oy[i] >= py) { const k = clamp((py - s.oy[i - 1]) / max(1e-4, s.oy[i] - s.oy[i - 1]), 0, 1); return lerp(s.ox[i - 1], s.ox[i], k); } return s.ox[N - 1]; };
    C.ring = py => { let b = C.floor; C.shape(); for (let i = C.floor; i < N; i++) if (abs(y[i] - py) < abs(y[b] - py)) b = i; return b; };
    C.thick = py => { let b = 0; C.shape(); for (let i = C.floor; i < N; i++) if (abs(y[i] - py) < abs(y[b] - py)) b = i; return t[b]; };
    C.clay = () => V.reduce((a, v) => a + v, 0); C.THIN = THIN;
    const round = v => Math.round(v * 1e4) / 1e4; C.keep = () => ({ V: Array.from(V, round), m: Array.from(m, round), t: Array.from(t, round), o: Array.from(o, round), g: Array.from(g, round), floor: C.floor, wob: round(C.wob), rough: round(C.rough), open: round(C.open) });
    C.put = q => { const l = ['V', 'm', 't', 'o', 'g']; if (!q || l.some(k => !Array.isArray(q[k]) || q[k].length !== N || q[k].some(v => !(v >= 0 && v < 20)))) return false; for (const k of l) C[k].set(q[k]); for (const k of ['floor', 'wob', 'rough', 'open']) C[k] = +q[k] >= 0 ? +q[k] : 0; C.floor = min(N - 8, C.floor | 0); if (q.V.some(v => v < 1e-4) || q.t.some(v => v < 0.01)) return false; dirty(); C.shape(); return true; };
    C.shape(); return C;
  };
})(window);
