/* ========================================
   WONDERS: things in the house that do more than stand there

   The beam of the projector with its dust, shadows on the screen, steam over
   hot water, wet paws. js/themes/cabin.js calls back() before the figures,
   front() after them, and tick() once per picture.

     WOL.Wonders.shadow(S, kind)       that animal walks through the beam, very large
     WOL.Wonders.wet(S, kind, sec)     it leaves wet paw prints for so long
     WOL.Wonders.use(S, T, 'steam' | 'snow', x)   a click on the hot stones, on the door to the snow
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp, lerp, smooth, Noise } = WOL, { noise2, hash2 } = Noise, W = WOL.Wonders = {};
  const kit = () => WOL.Moments.kit(), lit = (S, T) => !S.off[T.key];
  const find = (S, fn) => S.things.find(T => T.box && fn(T.it));
  // The bright part of a screen, in cells
  function glass(S) {
    const T = find(S, it => it.gives === 'cinema'); if (!T || !lit(S, T) || WOL.Stage[T.it.id] < 0.45) return null;
    const g = T.it.light.self, b = T.box, k = b.wide / T.it.w, ka = b.tall / T.it.h, x0 = b.left - S.cam + g.x * k, y0 = b.top + g.y * ka; return { T, x0, y0, x1: x0 + g.w * k, y1: y0 + g.h * ka };
  }

  /* ---------- Shadows ---------- */

  W.shadow = function (S, kind) { if (S.shadow || S.tiny) return false; const dir = S.rand() < 0.5 ? 1 : -1; S.shadow = { kind, dir, t: 0, long: 9 }; return true; };
  function shadows(fb, S, g) {
    const q = S.shadow; if (!q) return; q.t += S.dt; const w = Math.round(g.x1 - g.x0), h = Math.round(g.y1 - g.y0), x0 = Math.round(g.x0), y0 = Math.round(g.y0); if (q.t > q.long || w < 6 || h < 4) { S.shadow = null; return; }
    if (!q.fb || q.fb.cols !== w || q.fb.rows !== h) { q.fb = new WOL.FrameBuffer(w, h, S.atlas); q.A = WOL.placePet(S, { kind: q.kind, x: 0, y: h, scale: 100, pose: 'walking', facing: q.dir > 0 ? 'right' : 'left', context: 'default', lighting: { show: 1 }, shy: true }); }
    // Half way it stops and looks around: everybody can see it
    const u = q.t / q.long, stop = u > 0.42 && u < 0.62, f = u < 0.42 ? u / 0.42 * 0.5 : u < 0.62 ? 0.5 : 0.5 + (u - 0.62) / 0.38 * 0.5, A = q.A, was = q.stop, reach = w * 0.5 + 60 * S.P.s(0); if (stop !== was) { q.stop = stop; A.pose(stop ? 'sitting' : 'walking', { seconds: 0.4 }); }
    A.at.scale = h * S.aspect * 1.35 * (q.kind === 'dog' || q.kind === 'saga' ? 0.95 : 1.25); A.at.x = w / 2 + q.dir * (f - 0.5) * 2 * reach; A.at.y = h + 1.5; if (!q.on) { q.on = 1; A.lastX = A.at.x; } A.update(S.dt); q.fb.clear(); A.draw(q.fb);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, a = q.fb.cov[i], b = q.fb.lov[i]; if (a + b < 0.1 || !fb.inside(x0 + x, y0 + y)) continue; const j = (y0 + y) * fb.cols + x0 + x; fb.halves(j, 0.05, 0.035, 0.09, a * 0.86, 0.05, 0.035, 0.09, b * 0.86); fb.ia[j] *= 1 - 0.8 * Math.min(1, a + b); }
  }

  /* ---------- The beam ---------- */

  function beam(fb, S, g) {
    const T = find(S, it => it.beam); if (!T) return; const b = T.box, B = T.it.beam, lx = b.left - S.cam + B.x * b.wide / T.it.w, ly = b.top + B.y * b.tall / T.it.h, t = S.t, flick = 0.9 + 0.07 * noise2(t * 5, 1), q = WOL.Shows && g.T.it.screen ? WOL.Shows.at(g.T).c : null, lc = q ? [0.3 + 0.62 * q[0], 0.3 + 0.62 * q[1], 0.32 + 0.62 * q[2]] : [0.86, 0.9, 1];          // the beam has the colours of the picture
    const X0 = Math.max(0, Math.floor(Math.min(lx, g.x0))), X1 = Math.min(fb.cols - 1, Math.ceil(Math.max(lx, g.x1))), Y0 = Math.max(0, Math.floor(Math.min(ly, g.y0))), Y1 = Math.min(fb.rows - 1, Math.ceil(Math.max(ly, g.y1))), G = kit().GL;
    const span = (p, l, a, c) => { a -= l; c -= l; p -= l; let lo = 0, hi = 1; for (const [k, s] of [[a, 1], [c, -1]]) { if (Math.abs(k) < 0.001) { if (p * s < 0) return null; continue; } const v = p / k; if (k * s > 0) hi = Math.min(hi, v); else lo = Math.max(lo, v); } return [lo, hi]; };
    for (let y = Y0; y <= Y1; y++) { const v = span(y + 0.5, ly, g.y0, g.y1); if (!v || v[0] > v[1]) continue; for (let x = X0; x <= X1; x++) {
      const h = span(x + 0.5, lx, g.x0, g.x1); if (!h) continue; const lo = Math.max(v[0], h[0]), hi = Math.min(v[1], h[1]); if (lo > hi || lo > 0.985) continue;
      const u = (lo + hi) / 2, edge = Math.min(1, (hi - lo) * 5), n = 0.62 + 0.5 * noise2(x * 0.09 - t * 0.35, y * 0.2 + u * 3), a = (0.21 * (1 - u) * (1 - u) + 0.045) * flick * n * (0.4 + 0.6 * edge), i = y * fb.cols + x; fb.light(i, lc[0], lc[1], lc[2], a);
      // Dust that drifts through the light
      const cx = Math.floor(x + t * 1.3), d = hash2(cx, y * 7 + Math.floor(t * 0.12 + hash2(cx, y) * 9)); if (d > 0.988) fb.ink(i, G['·'], 1, 0.97, 0.88, 0.75 * Math.sin((t * 0.12 + hash2(cx, y) * 9) % 1 * Math.PI), 0.3);
    } }
  }

  /* ---------- Steam ---------- */

  function steam(fb, S) {
    const K = kit(), D = WOL.Moments.D, t = S.t;
    for (const T of S.things) if (T.it.does === 'spa' && T.box && lit(S, T)) for (let i = 0; i < 9; i++) { const v = (t * 0.09 + i * 0.37) % 1, q = K.at(S, T.x + Math.sin(i * 2.4 + t * 0.21) * 104, 78 + v * 92, T.z + 4); K.put(fb, S, 'puff' + i % 3, D.puff, 74 + i % 3 * 20, 42 + i % 3 * 8, q.x, q.y, q.s, K.light(S, T.x, 120, T.z), 0.2 * Math.sin(v * Math.PI)); }
    // Warm haze under the ceiling, thicker right after a ladle of water
    const stove = find(S, it => it.use === 'steam'); if (stove && lit(S, stove)) { const k = S.haze = Math.max(0.1, (S.haze || 0.1) - S.dt * 0.075), c = [0.95, 0.66, 0.46]; for (let y = 0; y < fb.rows; y++) { const top = 1 - y / fb.rows; for (let x = 0; x < fb.cols; x++) { const i = y * fb.cols + x, n = 0.5 + 0.5 * noise2(x * 0.045 + t * 0.12, y * 0.13 + t * 0.2), a = k * (0.3 + 0.7 * top) * smooth(0.18, 0.95, n) * 0.62; if (a < 0.01) continue; fb.back(i, c[0], c[1], c[2], a * 0.7); fb.ia[i] *= 1 - a * 0.5; } } }
  }
  W.haze = (S, k) => { S.haze = Math.max(S.haze || 0, k); };

  /* ---------- Wet paws ---------- */

  W.wet = (S, kind, sec) => { (S.wet || (S.wet = {}))[kind] = S.t + sec; };
  W.tick = function (S, dt) {
    if (!S.wet) return; const list = S.prints || (S.prints = []);
    for (const o of S.pets) { if (!(S.wet[o.kind] > S.t) || o.h > 4) continue; const p = o.print; if (!p) { o.print = [o.A.X, o.A.Z, 1]; continue; } if (Math.hypot(o.A.X - p[0], (o.A.Z - p[1]) * 1.6) < 15) continue; const s = p[2]; list.push({ x: o.A.X, z: o.A.Z + s * 4, t: S.t }); o.print = [o.A.X, o.A.Z, -s]; }
    while (list.length && S.t - list[0].t > 16) list.shift(); if (list.length > 90) list.shift();
  };
  function prints(fb, S) {
    if (!S.prints) return; const K = kit(); for (const p of S.prints) { const a = 0.55 * smooth(16, 9, S.t - p.t), q = K.at(S, p.x, 0, p.z), X = Math.round(q.x), Y = Math.round(q.y - 0.4); for (let i = 0; i < 2; i++) if (fb.inside(X + i, Y)) { const j = Y * fb.cols + X + i; fb.back(j, 0.34, 0.52, 0.7, a * 0.5); fb.ink(j, K.GL[i ? '•' : 'o'] || K.GL.o, 0.72, 0.9, 1, a, 0); } }
  }

  W.back = function (fb, S) { if (HOUSES[S.cabin.room.split('/')[0]].rooms[S.cabin.room.split('/')[1]].pool) { WOL.Sunny.water(fb, S, S.t); if (S.bow || S.plume) WOL.Sunny.spray(fb, S); } const g = glass(S); if (g) shadows(fb, S, g); else S.shadow = null; prints(fb, S); };
  W.front = function (fb, S) { const g = glass(S); if (g) beam(fb, S, g); steam(fb, S); };
  W.use = function (S, T, use, x) {
    const K = kit(), R = S.rand;
    if (use === 'steam') { S.sound('hiss', { x }); W.haze(S, 0.7); const q = K.at(S, T.x, 112, T.z); K.steam(S, q.x, q.y, 24, 46 * q.s * 2); return; }
    W.snow(S, T, 26); S.sound('pane', { x }); S.sound('door', { x });
  };
  // A gust through the door
  W.snow = function (S, T, n) { const K = kit(), R = S.rand; for (let i = 0; i < n; i++) { const q = K.at(S, T.x + (R() - 0.5) * 70, 20 + R() * 160, T.z + 6); K.mote(S, { x: q.x, y: q.y, vx: -3 - R() * 12, vy: 1 + R() * 3, life: 1.2 + R() * 1.8, wait: R() * 0.5, g: K.GL[['*', '·', '∙', '✻'][R() * 4 | 0]] || K.GL['*'], c: [0.93, 0.97, 1], glow: 0.3, sway: 4 }); } };
})(typeof window !== 'undefined' ? window : globalThis);
