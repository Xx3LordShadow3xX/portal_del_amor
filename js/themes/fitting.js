/* ========================================
   FITTING: "Probarse ropa", when she says so.
   Whoever is told walks to the mirror and turns around, the picture comes close,
   and the wardrobe opens beside them (js/ui/wardrobe.js, `stand`): whatever is
   taken from the rail is on them at once, right there in the room.

     WOL.Fitting.run            { who, ready, ... } while somebody stands there
     .cast() .dress(slots, context) .spin() .drag(dx) .drop() .touch()
     .ask                       who wants the wardrobe now; js/ui/family.js opens it
     .done()                    the picture goes back, and they show how it turned out

   The room behind is the finished picture, larger (WOL.Arrivals.closer). The figure
   is painted again at that size, so it stays sharp.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp, lerp, smooth } = WOL, M = WOL.Moments, TAU = Math.PI * 2;
  const F = WOL.Fitting = { run: null, ask: null }, soft = u => u * u * (3 - 2 * u), damp = (k, dt) => 1 - Math.exp(-k * dt);
  const calm = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  M.define('dressup', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), p = m.cast[0], G = m.G = T.it.does === 'mirror' ? T : S.things.filter(q => q.layer === 'floor' && q.it.does === 'mirror').sort((a, b) => Math.abs(a.x - T.x) - Math.abs(b.x - T.x))[0];
      K.wear(p.A, p.who, ''); const X = G ? G.x + (G.x > 150 ? -46 : 46) : T.x - (T.x > -60 ? 78 : -78), Z = (G || T).z + 62;
      K.go(m, p, X, Z, () => { K.turn(m, p, 0, 0.6); K.pose(m, p, 'standing', { look: 'out' }); K.wait(m, p, 0.45, () => { m.done = S.tiny || m.over || S.P.slim || root.innerWidth < 900; if (!S.tiny && !m.over) F.ask = p.who; if (!m.done) start(K, S, u, m, p); }); });
    },
    tick(K, S, u, m) { if (m.over) return; const q = F.run; u.left = m.done ? Math.min(u.left, 0.2) : Math.max(u.left, 14); if (q && q.m === m) q.p.A.whirl = q.A.whirl; },       // the one in the room turns along: that is who the mirror shows
    back(K, fb, S, u, m, p) { if (m.G) M.reflect(K, fb, S, m, p.A, p.who, p.X, p.Z, m.G); },
    end(K, S, u, m) { const p = m.cast[0]; p.A.whirl = 0; if (F.ask === p.who) F.ask = null; if (F.run && F.run.m === m) F.done(true); }
  });

  function start(K, S, u, m, p) {
    F.run = { K, S, u, m, p, who: p.who, k: 0, to: 1, wait: 0, t: 0, angle: 0, turn: 0, speed: 0, rest: 0, nextTurn: 5, nextPose: 7, ease: 2.2, bits: [], cam: { x: S.W / 2, y: S.H / 2, z: 1 }, shock: 0, own: null };
    const q = F.run, h = p.A.anchor('heads'); q.A = WOL.placeCouple(S, { only: p.who, x: 0, y: 0, scale: 60, pose: 'standing', facing: 'front', context: 'default', lighting: { rimSide: 1, rimPower: 0.55, show: 0.86 } }); q.feet = K.at(S, p.X, 0, p.Z); q.head = h.y;
    S.sound('cloth', { x: K.across(S, p.X, p.Z) });
  }

  /* ---------- What the wardrobe asks for ---------- */

  const key = q => q.who === 'he' ? 'him' : 'her';
  F.cast = () => {};
  F.dress = function (slots, context) {
    const q = F.run; if (!q) return; const sig = JSON.stringify([slots, context]); if (sig === q.sig) return; const first = q.sig === undefined; q.sig = sig;
    q.A.dress({ [key(q)]: slots }, context); q.p.A.dress({ [key(q)]: slots }, context); if (first) return;
    // A handful of sparks where the cloth changes, and a look down at it
    q.pop = 1; q.S.sound('cloth', { x: 0.3 }); sparks(q, 16); if (calm.matches || q.held) return; const she = q.who === 'she', r = Math.random(); q.nextPose = 5 + Math.random() * 4;
    if (r < 0.36) F.spin(); else if (r < 0.72) act(q, { hands: ['belly', 'belly'], look: 'down', fwd: 0.05 }, 1.3, { hands: ['hips', she ? 'hips' : 'side'], look: 'out' }, 1.6); else act(q, { hands: she ? ['tuck', 'side'] : ['nape', 'side'], look: 'out' }, 1.5);
  };
  F.spin = () => { const q = F.run; if (q && !calm.matches) { q.turn = Math.round(q.angle / TAU) * TAU + TAU; q.ease = 3; q.nextTurn = 6; } };
  F.drag = dx => { const q = F.run; if (q) { q.held = true; q.rest = 3.5; q.angle = q.turn = q.angle + dx * 0.018; q.speed = 0; } };
  F.drop = () => { if (F.run) F.run.held = false; };
  // A touch on them: they laugh
  F.touch = () => { const q = F.run; if (!q || q.A.busy) return; q.A.laugh(1.6); q.S.sound('giggle', { x: 0.3, she: q.who === 'she' }); const h = q.A.anchor('heads'); for (let i = 0; i < 7; i++) bit(q, h.x + (Math.random() - 0.5) * 14, h.y - 2, '♥', q.K.PINKS[Math.random() * 6 | 0]); };
  F.update = () => {};
  F.done = function (cut) {
    const q = F.run; if (!q || q.to === 0) return; q.to = 0; q.turn = Math.round(q.angle / TAU) * TAU; q.ease = 4; const { K, S, u, m, p } = q; p.A.dress(null, 'default'); p.A.house = ''; q.A.dress(null, 'default'); (S.fitted = S.fitted || {})[p.who] = S.t + 900; if (cut) return;       // what she chose stays on: nobody changes again for a while
    K.pose(m, p, 'cheering', { then: [1.5, 'standing'] }); K.wait(m, p, 0.9, () => { const h = p.A.anchor('heads'); K.love(S, h.x, h.y - 2, 7); M.cheer(K, S, p.who); K.wait(m, p, 1.5, () => { m.done = true; }); }); S.sound('win', { x: K.across(S, p.X, p.Z) }); u.left = 9;
  };

  /* ---------- Every frame ---------- */

  function act(q, o, long, o2, long2) { q.A.pose('standing', Object.assign({ seconds: 0.5 }, o)); q.then = [long, () => { if (o2) act(q, o2, long2); else q.A.pose('standing', { seconds: 0.6, look: 'out' }); }]; }
  function bit(q, x, y, g, c, o) { q.bits.push(Object.assign({ x, y, g: q.K.GL[g] || q.K.GL['·'], c, vx: (Math.random() - 0.5) * 7, vy: -2 - Math.random() * 4, t: 0, life: 0.7 + Math.random() * 0.7 }, o)); }
  function sparks(q, n) { const a = q.at; if (!a) return; for (let i = 0; i < n; i++) { const v = Math.random(), w = a.s * 0.17; bit(q, a.x + (Math.random() - 0.5) * 2 * w, a.y - a.s / q.S.aspect * (0.12 + 0.74 * v), Math.random() < 0.55 ? '✦' : Math.random() < 0.5 ? '♥' : '·', Math.random() < 0.5 ? [1, 0.93, 0.74] : [1, 0.72, 0.82]); } }

  F.over = function (fb, S) {
    const q = F.run; if (!q || q.S !== S) return; const dt = S.dt, A = q.A, P = S.P, p = q.p; q.t += dt;
    if (q.to && !S.solo.includes(q.u)) F.done(true);
    q.k = calm.matches ? q.to : clamp(q.k + (q.to ? dt / 1.15 : -dt / 0.8), 0, 1); if (q.k <= 0 && !q.to) { p.fade = 1; F.run = null; return; }
    // Where the picture goes: they fill it from top to bottom, on the side the wardrobe leaves free
    const k = soft(q.k), s = 175 * P.s(p.Z), big = Math.max(1.15, S.H * 0.76 / s), z = lerp(1, big, k), feet = q.K.at(S, p.X, 0, p.Z), room = typeof Panels === 'undefined' ? 0.25 : Panels.room();
    q.cam.z = z; q.cam.x = lerp(S.W / 2, feet.x + (0.5 - room) * S.W / big, k); q.cam.y = lerp(S.H / 2, feet.y * S.aspect - s * 0.47, k); q.dim = 0.3 * k;
    const v = WOL.Arrivals.seen(q); if (z > 1.004) WOL.Arrivals.closer(fb, S, q);
    const x = (feet.x - v.x) * z + S.W / 2, y = ((feet.y * S.aspect - v.y) * z + S.H / 2) / S.aspect, big_ = s * z; q.at = { x, y, s: big_ };
    if (k > 0.01) for (let r = 0, i = 0; r < fb.rows; r++) for (let c = 0; c < fb.cols; c++, i++) { const d = 1 - q.dim * smooth(0.25, 1.1, Math.hypot(c - x, (r - y) * S.aspect + big_ * 0.5) / (big_ * 0.9)); fb.br[i] *= d; fb.bg[i] *= d; fb.bb[i] *= d; fb.lr[i] *= d; fb.lg[i] *= d; fb.lb[i] *= d; fb.ia[i] *= d; fb.glow[i] *= d; }
    // By themselves: a turn, another way to stand
    if (q.rest > 0 && !q.held) q.rest -= dt; if (q.then && (q.then[0] -= dt) <= 0) { const fn = q.then[1]; q.then = null; fn(); }
    if (!calm.matches && !q.held && q.rest <= 0 && q.to) {
      if ((q.nextTurn -= dt) <= 0) { const home = Math.round(q.angle / TAU) * TAU, r = Math.random(); q.nextTurn = 4 + Math.random() * 5; q.ease = 1.7 + Math.random(); q.turn = r < 0.5 ? home : home + (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.7); }
      if ((q.nextPose -= dt) <= 0 && !q.then) { q.nextPose = 7 + Math.random() * 7; const she = q.who === 'she', l = [[{ hands: ['hips', 'hips'], look: 'out' }, 2.6], [{ hands: she ? ['tuck', 'tuck'] : ['nape', 'side'] }, 1.8], [{ hands: ['wing', 'wing'], look: 'down' }, 1.7], [{ hands: ['side', 'hips'], look: 'out', head: 0.3 }, 2.4]][Math.random() * 4 | 0]; act(q, l[0], l[1]); }
    }
    q.speed += ((q.turn - q.angle) * q.ease - q.speed) * Math.min(1, dt * 5); if (!q.held) q.angle += q.speed * dt; A.whirl = Math.abs(q.angle) < 0.002 ? 0 : q.angle;
    // On the floor under them, then the figure
    const w = big_ * 0.17, h = w * 0.2; for (let r = Math.max(0, Math.floor(y - h - 1)); r < Math.min(fb.rows, y + h + 1); r++) for (let c = Math.max(0, Math.floor(x - w)); c < Math.min(fb.cols, x + w); c++) { const e = v => { const n = Math.pow((c + 0.5 - x) / w, 2) + Math.pow((r + v - y) / h, 2); return n < 1 ? 0.45 * k * (1 - n) : 0; }; fb.halves(r * fb.cols + c, 0.07, 0.03, 0.06, e(0.75), 0.07, 0.03, 0.06, e(0.25)); }
    if ((q.shine = (q.shine || 0) - dt) <= 0) { q.shine = 0.1; A.at.x = feet.x; A.at.y = feet.y; q.K.shineOn(S, A, p.X, p.Z, 90); }
    const still = Math.abs(big_ - A.at.scale) < 0.02; A.at.x = x; A.at.y = y; A.at.scale = big_; if (!still) A.repaint(); A.update(dt); A.draw(fb); p.fade = 0;
    q.bits = q.bits.filter(b => { b.t += dt; b.x += b.vx * S.fine * dt; b.y += b.vy * S.fine * dt; b.vy += 3 * dt; b.vx *= 1 - damp(1.4, dt); const a = clamp((b.life - b.t) * 3, 0, 1), c = Math.round(b.x), r = Math.round(b.y); if (a > 0 && fb.inside(c, r)) fb.ink(r * fb.cols + c, b.g, b.c[0], b.c[1], b.c[2], a, a * 0.7); return b.t < b.life; });
  };
})(typeof window === 'undefined' ? globalThis : window);
