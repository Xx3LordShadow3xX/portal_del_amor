/* ========================================
   MOMENTS, more of them: the rooms downstairs.
   Written with the tools of js/themes/moments.js, see there.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp, Noise } = WOL, { noise2 } = Noise, M = WOL.Moments, D = M.D, W = WOL.Wonders;
  const near = (S, id) => S.things.find(T => T.it.id === id), call = u => u.who || 'two', seated = (m, n) => m.cast.filter(p => p.sat).length >= n;

  /* ---------- The cinema ----------
     The lights go down, the film runs. He does not see the end of it. */

  M.define('cinema', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), two = m.cast.length > 1; m.screen = S.things.find(q => q.it.gives === 'cinema'); m.nap = 24 + S.rand() * 8;
      // Only for as long as they watch: the lamps come back by themselves
      m.dim = S.things.filter(q => q.it.id === 'house-lamp' && !S.off[q.key]).map(q => q.key); for (const k of m.dim) S.off[k] = 1; if (m.screen && !S.tiny) delete S.off[m.screen.key]; if (m.dim.length && !S.tiny) { K.refresh(S); S.sound('switch', { x: 0.5 }); }
      m.cast.forEach(p => { const x = T.x + (two ? p.who === 'he' ? -25 : 25 : 0); K.go(m, p, x, T.z - 66, () => K.sit(m, p, { x, z: T.z - 20, seat: 46, facing: 'away', pose: 'sitting', look: 'up' }, () => { p.sat = 1; })); });
    },
    tick(K, S, u, m, dt) {
      if (m.over) return; const T = m.T, x = K.across(S, T.x, T.z), R = S.rand, he = m.he, she = m.she, two = m.cast.length > 1; if (!seated(m, m.cast.length)) return;
      K.every(m, 'whir', dt, 1.5, 1.9, () => S.sound('whir', { x: 0.7 })); K.every(m, 'talk', dt, 6, 11, () => S.sound('telly', { x: 0.5, power: 0.5 }));
      if (!m.sleep) K.every(m, 'corn', dt, 3, 6, () => { const p = m.cast[R() * m.cast.length | 0], h = p.A.anchor('heads'); S.sound('munch', { x }); for (let i = 0; i < 3; i++) K.mote(S, { x: h.x + (R() - 0.5) * 3, y: h.y - 1, vx: (R() - 0.5) * 4, vy: -2.4 - R(), life: 0.8, g: K.GL.o, c: [1, 0.96, 0.82], glow: 0.2 }); });
      // Somebody small walks through the light and is enormous
      K.every(m, 'shadow', dt, 11, 17, () => { const l = S.pets.map(q => q.kind); if (!l.length) return; const k = l[R() * l.length | 0]; if (W.shadow(S, k)) S.after.push([4, () => { if (u.m !== m || m.over) return; for (const p of m.cast) if (!m.sleep || p !== he) p.A.laugh(2); S.sound('giggle', { x, she: !!she }); }]); });
      K.every(m, 'come', dt, 5, 9, () => K.gather(S, ['dog', 'saga', 'luna', 'cat'], [[T.x - 146, T.z - 26, 'away'], [T.x + 142, T.z - 30, 'away'], [T.x - 60, T.z - 104, 'away'], [T.x + 66, T.z - 108, 'away']], { long: 34 }));
      const cart = near(S, 'popcorn-cart') || near(S, 'popcorn-machine') || near(S, 'cart-cotton'); if (cart && !m.stolen && m.t > 14) { const q = S.pets.find(q => q.kind === 'pup' && q.mode === 'stay' && !q.A.busy); if (q) { m.stolen = 1; K.wakePet(S, q, { key: 'watch', x: cart.x + 58, z: cart.z + 26, h: 0, pose: 'playing', base: cart.z + 26, order: null, look: 'left', long: 12 }); m.thief = q; } }
      if (m.thief && m.thief.mode === 'stay' && m.thief.spot && m.thief.spot.key === 'watch' && !m.crunch) { m.crunch = 1; const q = K.at(S, cart.x + 34, 26, cart.z + 20); S.sound('munch', { x: K.across(S, cart.x, cart.z) }); K.say(S, 'pup', '¡crunch!', 2); for (let i = 0; i < 14; i++) K.mote(S, { x: q.x, y: q.y, vx: (R() - 0.3) * 8, vy: -3 - R() * 4, life: 1.1, g: K.GL.o, c: [1, 0.96, 0.82], glow: 0.2 }); }
      if (two && m.t > m.nap && !m.sleep) { m.sleep = 1; K.slide(m, he, { lie: 0.09 }, 1.6); he.A.pose('sitting', { sit: true, look: 'down' }); S.after.push([2.2, () => { if (u.m !== m || m.over) return; K.say(S, 'she', '¿Ya te dormiste?', 2.4); K.slide(m, she, { x: she.X - 5, lie: -0.05 }, 1.2); }], [5, () => { if (u.m !== m || m.over) return; m.cover = 0.01; S.sound('cloth', { x }); const h = he.A.anchor('heads'); K.love(S, h.x + 3, h.y - 2, 5); }]); }
      if (m.sleep) K.sleepy(S, he, m, dt); if (m.cover) m.cover = Math.min(1, m.cover + dt / 1.4);
    },
    front(K, fb, S, u, m, p) { if (p.who !== 'he' || !m.cover || !p.A.sits || m.over) return; const h = p.A.anchor('heads'), s = S.P.s(p.Z), T = m.T, q = K.at(S, p.X, 104 - 12 * (1 - m.cover), T.z - 8); K.put(fb, S, 'coverlet', D.coverlet, 74, 34, q.x, q.y, s, K.light(S, p.X, 90, p.Z, 0.55), m.cover); },
    end(K, S, u, m) { for (const p of m.cast) p.lieAt = 0; for (const k of m.dim) delete S.off[k]; if (m.dim.length) { K.refresh(S); S.sound('switch', { x: 0.5 }); } }
  });
  D.coverlet = (c, w, h) => { c.fillStyle = '#c8485e'; c.beginPath(); c.moveTo(2, h); c.quadraticCurveTo(0, h * 0.3, w * 0.24, h * 0.16); c.quadraticCurveTo(w * 0.5, -h * 0.06, w * 0.76, h * 0.16); c.quadraticCurveTo(w, h * 0.3, w - 2, h); c.fill(); c.fillStyle = 'rgba(255,226,196,.8)'; for (let i = 0; i < 4; i++) c.fillRect(w * (0.16 + i * 0.22), h * 0.14, 3.6, h); c.fillRect(2, h * 0.52, w - 4, 3.4); };

  /* ---------- The spa ----------
     Behind the folding screen in what they wear, out in a robe. Then feet into
     the hot water, a green face, and tea. */

  const robed = p => p.A.house === 'robe';
  // One after the other they change behind the screen. then(p): out again
  function change(K, S, m, p, B, wait, then, kind) {
    const on = kind || 'robe', robed = p => p.A.house === on;
    if (!B || robed(p)) { if (B || m.fast) { if (!robed(p)) K.wear(p.A, p.who, on); then(p); return; } then(p); return; } if (m.fast) { K.wear(p.A, p.who, on); then(p); return; }
    const x = K.across(S, B.x, B.z), col = M.coloursOf(p.A, p.who), over = (n, draw, w, high) => { S.sound('flip', { x }); K.toss(m, { name: n + p.who + col[0], draw, w, high, x: B.x + (S.rand() - 0.5) * 20, z: B.z + 16, h: 170, vx: -(16 + S.rand() * 30), vh: 170 + S.rand() * 60, g: 420, spin: 5, life: 8, rest: high * 0.3 }); };
    K.slide(m, p, {}, wait, () => K.go(m, p, B.x + (p.who === 'he' ? -12 : 14), Math.max(26, B.z - 20), () => { K.face(m, p, 'front'); S.sound('cloth', { x }); K.slide(m, p, {}, 0.7, () => { over('shirt', D.shirt(col[0]), 34, 32); K.slide(m, p, {}, 0.7, () => { over('pants', D.pants(col[1]), 26, 38); K.wear(p.A, p.who, on); K.slide(m, p, {}, 0.5, () => { const h = p.A.anchor('heads'); K.love(S, h.x, h.y - 2, 3); then(p); }); }); }); }));
  }
  M.change = change;
  M.define('spa', {
    cast: true, calm: true, firm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), B = near(S, 'screen-bamboo'), two = m.cast.length > 1; if (S.off[T.key] && !S.tiny) K.useThing(S, T); u.left += 10;
      m.cast.forEach((p, i) => { const x = T.x + (two ? p.who === 'he' ? -34 : 34 : 0), side = p.who === 'he' && two ? -1 : 1; change(K, S, m, p, B, i * 1.2, () => {
        const edge = [T.x + side * (T.it.w / 2 + 14), T.z - 34], up = () => K.go(m, p, x, T.z - 40, () => K.sit(m, p, { x, z: T.z - 30, seat: 88, facing: 'front', pose: 'sitting', look: 'out' }, () => { p.sat = 1; const q = K.at(S, x, 84, T.z); S.sound('splash', { x: K.across(S, x, T.z), power: 0.5 }); K.steam(S, q.x, q.y, 8, 40 * q.s); })); if (p.Z > T.z - 20) K.go(m, p, edge[0], Math.max(p.Z, T.z + 10), () => K.go(m, p, edge[0], edge[1], up)); else up(); }); });
    },
    tick(K, S, u, m, dt) {
      if (m.over) return; const T = m.T, x = K.across(S, T.x, T.z), R = S.rand, two = m.cast.length > 1; if (!seated(m, m.cast.length)) return; m.in = (m.in || 0) + dt; const t = m.in;
      K.every(m, 'blub', dt, 1.1, 2, () => { S.sound('bubble', { x, low: true }); const q = K.at(S, T.x + (R() - 0.5) * 170, 84, T.z + 1); K.mote(S, { x: q.x, y: q.y, vy: -1.3, life: 1.6, g: K.GL.o, c: [0.86, 0.98, 1], glow: 0.3, sway: 3 }); });
      if (t > 2.5 && !m.mask) { m.mask = 0.01; S.sound('cup', { x }); if (two) K.say(S, 'she', 'Quietecito…', 2.2); } if (m.mask) m.mask = Math.min(1, m.mask + dt / 0.8);
      if (t > 7) K.every(m, 'tea', dt, 6, 10, () => { const p = m.cast[R() * m.cast.length | 0]; if (p.A.busy) return; p.A.pose('sipping', { sit: true, then: [2.6, ['sitting', { sit: true, look: 'out' }]] }); S.sound('cup', { x }); });
      K.every(m, 'hum', dt, 8, 13, () => { const p = m.cast[R() * m.cast.length | 0], h = p.A.anchor('heads'); S.sound('hum', { x, she: p.who === 'she' }); K.notes(S, h.x, h.y - 2, 2); });
      // Luna has never seen such faces
      if (t > 4 && !m.luna) { const q = S.pets.find(q => q.kind === 'luna' && q.mode === 'stay' && !q.A.busy); if (q) { m.luna = q; K.wakePet(S, q, { key: 'watch', x: T.x + 20, z: T.z + 74, h: 0, pose: 'sitting', base: T.z + 74, order: null, look: 'away', long: 24 }); } }
      if (m.luna && !m.shock && m.luna.mode === 'stay' && m.luna.spot && m.luna.spot.key === 'watch') { m.shock = 1; S.after.push([0.9, () => { if (u.m !== m) return; K.say(S, 'luna', '¿¡Miau!?', 2.4); S.sound('meow', { x }); m.luna.A.pose('jumping', { then: 'sitting' }); for (const p of m.cast) p.A.laugh(2.4); S.sound('giggle', { x, she: two || m.cast[0].who === 'she' }); }]); }
      // Haru had to try the water, of course
      if (t > 13 && !m.dog) { const q = S.pets.find(q => q.kind === 'dog' && q.mode === 'stay' && !q.A.busy); if (q) { m.dog = q; K.wakePet(S, q, { key: 'watch', x: T.x - 172, z: T.z + 44, h: 0, pose: 'standing', base: T.z + 44, order: null, look: 'right', long: 7 }); } }
      if (m.dog && !m.shake && m.dog.mode === 'stay' && m.dog.spot && m.dog.spot.key === 'watch') { m.shake = 1; for (let k = 0; k < 3; k++) S.after.push([0.4 + k * 0.35, () => { const q = K.at(S, m.dog.A.X, 40, m.dog.A.Z); S.sound('splash', { x: K.across(S, m.dog.A.X, m.dog.A.Z), power: 0.5 }); for (let i = 0; i < 12; i++) { const a = R() * 6.28; K.mote(S, { x: q.x + Math.cos(a) * 3, y: q.y + Math.sin(a), vx: Math.cos(a) * 13, vy: -2 + Math.sin(a) * 6, life: 0.6 + R() * 0.4, g: K.GL[R() < 0.5 ? "'" : '·'] || K.GL['·'], c: [0.7, 0.9, 1], glow: 0.4 }); } }]); W.wet(S, 'dog', 60); W.wet(S, 'saga', 40); K.say(S, 'dog', '¡Guau!', 1.4); }
      if (two) K.every(m, 'love', dt, 9, 14, () => { const h = m.she.A.anchor('heads'); K.love(S, h.x - 2, h.y - 2, 4); });
    },
    back(K, fb, S, u, m, p) { if (p === m.cast[0]) K.flying(fb, S, m, false); },
    front(K, fb, S, u, m, p) { if (p === m.cast[0]) K.flying(fb, S, m, true); if (!m.mask || !p.A.sits || m.over) return; const h = p.A.anchor('heads'), s = S.P.s(p.Z); K.put(fb, S, 'face' + (p.who === 'he' ? 'b' : 'a'), D.mask(p.who === 'he' ? '#d8ecd4' : '#bfe6cc'), 17, 19, h.x, h.y + 0.3, s, K.light(S, p.X, 150, p.Z, 0.8), 0.94 * m.mask); }
  });
  // A clay mask with two slices of cucumber
  D.mask = col => (c, w, h) => { c.fillStyle = col; c.beginPath(); c.ellipse(w / 2, h * 0.52, w * 0.45, h * 0.47, 0, 0, 7); c.fill(); for (const x of [0.27, 0.73]) { c.fillStyle = '#4f9a4c'; c.beginPath(); c.arc(w * x, h * 0.38, w * 0.2, 0, 7); c.fill(); c.fillStyle = '#c6ec9c'; c.beginPath(); c.arc(w * x, h * 0.38, w * 0.14, 0, 7); c.fill(); } c.fillStyle = '#c8586c'; c.fillRect(w * 0.36, h * 0.74, w * 0.28, h * 0.09); };

  /* ---------- The sauna ----------
     Water on the stones, hotter and hotter, and then out into the snow. In robes. */

  M.define('sauna', {
    cast: true, calm: true, firm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), two = m.cast.length > 1; m.stove = S.things.find(q => q.it.use === 'steam'); m.door = near(S, 'sauna-door'); u.left += 6;
      // The steam is so thick that nobody sees anything. When it lifts they wear robes
      const dress = () => { for (const p of m.cast) if (!robed(p)) K.wear(p.A, p.who, 'robe'); }; m.fog = 0; if (m.fast || m.cast.every(robed)) dress(); else { m.fog = 0.01; m.dress = dress; S.sound('hiss', { x: K.across(S, T.x, T.z) }); W.haze(S, 0.8); }
      m.place = p => T.x + (two ? p.who === 'he' ? -26 : 26 : 0); m.sitDown = (p, then) => K.go(m, p, m.place(p), T.z + 48, () => K.sit(m, p, { x: m.place(p), z: T.z + 12, seat: 57, facing: 'front', pose: 'sitting', look: 'out' }, () => { p.sat = 1; if (then) then(); }));
      for (const p of m.cast) K.slide(m, p, {}, m.fog ? 2.6 : 0.1, () => m.sitDown(p));
    },
    tick(K, S, u, m, dt) {
      const R = S.rand, T = m.T, V = m.stove, Q = m.door, x = K.across(S, T.x, T.z), two = m.cast.length > 1, p = m.cast[R() * m.cast.length | 0];
      if (m.fog) { m.ft = (m.ft || 0) + dt; m.fog = m.ft < 1.1 ? Math.min(1, m.ft / 0.9) : clamp(1 - (m.ft - 1.7) / 1.1, 0, 1); if (m.ft > 1.3 && m.dress) { m.dress(); m.dress = null; } }
      if (WOL.Stage['sauna-door'] !== undefined || m.swing) { const want = m.swing ? 1 : 0, v = WOL.Stage['sauna-door'] || 0, n = clamp(v + (want ? 1 : -1) * dt * 3, 0, 1); if (n !== v || want) WOL.Stage['sauna-door'] = n; else { delete WOL.Stage['sauna-door']; K.refresh(S); } }
      if (m.over) return; if (!m.out && !seated(m, m.cast.length) && !m.poured) return; m.in = (m.in || 0) + dt; const t = m.in;
      if (!m.out) K.every(m, 'hot', dt, 1.1, 2.2, () => { const h = p.A.anchor('heads'); K.mote(S, { x: h.x + (R() - 0.5) * 4, y: h.y - 2, vy: -1.6, life: 1.4, g: K.GL['~'], c: [1, 0.8, 0.66], glow: 0.2, sway: 3 }); });
      // Nobody sits in front of them
      K.every(m, 'room', dt, 3, 6, () => K.gather(S, ['dog', 'saga', 'pup'], [[T.x - 112, T.z + 84, 'right'], [T.x + 118, T.z + 150, 'left'], [T.x + 214, T.z + 118, 'left']], { long: 30 }));
      K.every(m, 'crack', dt, 2.5, 5, () => S.sound('crackle', { x: V ? K.across(S, V.x, V.z) : x }));
      // A ladle of water
      if (V && t > 3 && !m.poured) { m.poured = 1; const q = m.he || m.cast[0]; q.sat = 0; K.getUp(m, q, () => K.go(m, q, V.x - 44, V.z + 40, () => { K.face(m, q, 'right'); q.A.pose('offering', { then: [1.6, 'standing'] }); S.after.push([0.7, () => { W.use(S, V, 'steam', K.across(S, V.x, V.z)); if (two) K.say(S, 'she', '¡Más, más!', 2); }]); K.slide(m, q, {}, 2, () => m.sitDown(q)); })); }
      if (t > 15 && !m.phew) { m.phew = 1; K.say(S, two ? 'he' : call(u), '¡Qué calor!', 2.2); W.haze(S, 0.5); }
      // Out, and in again
      if (Q && t > 18 && !m.out && seated(m, m.cast.length)) {
        m.out = 1; m.cast.forEach((q, i) => { q.sat = 0; K.slide(m, q, {}, i * 0.5, () => K.getUp(m, q, () => { if (!i) K.say(S, two ? 'she' : call(u), '¡A la nieve!', 2); K.go(m, q, Q.x - 12 + i * 10, Q.z + 34, () => { if (!m.swing) { m.swing = 1; WOL.Stage['sauna-door'] = 0.01; K.refresh(S); S.sound('door', { x: K.across(S, Q.x, Q.z) }); W.snow(S, Q, 34); S.sound('pane', { x }); } K.face(m, q, 'away'); K.slide(m, q, { z: Q.z + 8 }, 0.6, () => { q.gone = 1; }); }, 1.7); })); });
        const c = S.pets.find(q => q.kind === 'pup' && q.mode === 'stay'); if (c) { m.pup = c; K.wakePet(S, c, { key: 'watch', x: Q.x - 74, z: Q.z + 66, h: 0, pose: 'sitting', base: Q.z + 66, order: null, look: 'right', long: 14 }); }
      }
      for (const q of m.cast) if (q.gone) q.fade = clamp((q.fade === undefined ? 1 : q.fade) - dt * 3, 0, 1); else if (q.fade < 1) q.fade = clamp(q.fade + dt * 3, 0, 1);
      if (m.out === 1 && m.cast.every(q => q.gone)) { m.out = 2; m.cold = 0; }
      if (m.out === 2) {
        m.cold += dt; K.every(m, 'flakes', dt, 0.5, 0.8, () => W.snow(S, Q, 7)); if (m.cold > 0.7 && !m.brr) { m.brr = 1; const q = K.at(S, Q.x, 150, Q.z); K.say(S, two ? 'she' : call(u), '¡Brrrr!', 2.2); S.sound('giggle', { x, she: true }); S.after.push([0.9, () => S.sound('giggle', { x })]); }
        if (m.cold > 1.8 && m.pup && !m.no) { m.no = 1; K.say(S, 'pup', '¡Ni loca!', 2.4); S.sound('bark', { x: K.across(S, m.pup.A.X, m.pup.A.Z), power: 0.5 }); }
        if (m.cold > 4.4) { m.out = 3; m.cast.forEach((q, i) => { q.gone = 0; q.X = Q.x - 6; q.Z = Q.z + 10; K.face(m, q, 'front'); K.slide(m, q, {}, i * 0.6, () => { for (let k = 0; k < 9; k++) { const h = q.A.anchor('heads'); K.mote(S, { x: h.x + (R() - 0.5) * 5, y: h.y + R() * 3, vx: (R() - 0.5) * 4, vy: 2 + R() * 2, life: 1.4, g: K.GL['*'], c: [0.94, 0.98, 1], glow: 0.3 }); } m.sitDown(q, () => { if (q === m.cast[m.cast.length - 1]) { m.swing = 0; S.sound('door', { x: K.across(S, Q.x, Q.z), power: 0.6 }); } const h = q.A.anchor('heads'); K.love(S, h.x, h.y - 2, 4); q.A.laugh(2.4); if (!i && two) K.say(S, 'he', '¡Otra vez!', 2); }); }); }); u.left = Math.max(u.left, 14); }
      }
      if (m.out === 3 && m.cast.some(q => q.sat)) m.swing = 0;
    },
    front(K, fb, S, u, m, p) {
      if (!m.fog || p !== m.cast[m.cast.length - 1]) return; for (const q of m.cast) for (let i = 0; i < 12; i++) { const c = K.at(S, q.X + Math.sin(i * 2.1 + m.t * 0.6) * 34, 14 + i * 15, q.Z + 6); K.put(fb, S, 'puff' + i % 3, D.puff, 104 + i % 3 * 14, 60 + i % 3 * 8, c.x, c.y, c.s, [1, 0.96, 0.92], m.fog); if (m.fog > 0.6) K.put(fb, S, 'puff1', D.puff, 118, 68, c.x, c.y, c.s, [1, 0.96, 0.92], m.fog); }
    },
    end(K, S, u, m) { m.swing = 0; for (const q of m.cast) { q.gone = 0; q.fade = 1; } if (m.dress) m.dress(); delete WOL.Stage['sauna-door']; K.refresh(S); }
  });
})(typeof window !== 'undefined' ? window : globalThis);
