/* ========================================
   MOMENTS, the sunny house: the pool, the hammock, the barbecue, the garden.
   Written with the tools of js/themes/moments.js, see there. The water itself
   (who is in it, splashes, the rainbow) is in js/themes/sunny-house.js.

   At the pool they wear shirts with sleeves and loose shorts. They change in the
   tent, behind the flap, and come out dressed.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp, lerp, smooth, damp, Noise } = WOL, { noise2 } = Noise, M = WOL.Moments, D = M.D, W = WOL.Sunny, TAU = Math.PI * 2;
  const near = (S, id) => S.things.find(T => T.it.id === id), gives = (S, k) => S.things.find(T => T.it.gives === k), call = u => u.who || 'two', art = id => WOL.ItemArt.art(id);
  const pet = (S, kinds) => S.pets.find(q => kinds.includes(q.kind) && q.mode === 'stay' && !q.A.busy && !WOL.Household.goal(q.kind)), there = (q, key) => q.mode === 'stay' && q.spot && q.spot.key === key;

  // Something is in their hands now: the room draws it no longer
  function take(K, S, m, T) { if (!T || S.tiny || T.it.use === 'garden' || m.took && m.took.includes(T.key)) return; (m.took || (m.took = [])).push(T.key); (S.away || (S.away = {}))[T.key] = 1; K.refresh(S); }
  function give(K, S, m, T) { if (!m.took || T && !m.took.includes(T.key)) return; for (const k of T ? [T.key] : m.took) if (S.away) delete S.away[k]; m.took = T ? m.took.filter(k => k !== T.key) : null; K.refresh(S); }
  // Through the air in a bow
  function leap(m, p, to, sec, top, then) { if (m.fast) { p.X = to.x; p.Z = to.z; p.h = to.h || 0; if (to.lie !== undefined) p.lieAt = to.lie; if (then) then(p); return; } p.way = p.slide = null; p.leap = { x0: p.X, z0: p.Z, h0: p.h, l0: p.lieAt, to, sec, top, t: 0, then }; }
  function fly(m, dt) { for (const p of m.cast) { const l = p.leap; if (!l) continue; l.t += dt; const u = Math.min(1, l.t / l.sec); p.X = lerp(l.x0, l.to.x, u); p.Z = lerp(l.z0, l.to.z, u); p.h = lerp(l.h0, l.to.h || 0, u) + Math.sin(u * Math.PI) * l.top; if (l.to.lie !== undefined) p.lieAt = lerp(l.l0, l.to.lie, u); if (u >= 1) { p.leap = null; if (l.then) l.then(p); } } }
  const two = m => m.cast.length > 1, later = (S, u, m, sec, fn) => S.after.push([sec, () => { if (u.m === m && !m.over) fn(); }]);
  const giggles = (S, m, x) => { for (const p of m.cast) p.A.laugh(2); S.sound('giggle', { x, she: two(m) || m.cast[0].who === 'she' }); };

  /* ---------- Haru jumps in, Bambi has her own boat ---------- */

  function haru(K, S, u, m, dt, at) {
    const P = K.POOL; if (!P || S.tiny) return;
    if (!m.dog && m.on > at) { const q = pet(S, ['dog']) || pet(S, ['saga']); if (q) { m.dog = q; const x = clamp(m.divers || 40, P.x0 + 60, P.x1 - 60); q.eager = true; K.wakePet(S, q, { key: 'swim', swim: true, fx: x - 44, x: x + 10, z: P.z0 + 62, h: -52, base: P.z0 - 14, pose: 'standing', order: null, look: 'right', long: 12 }); q.eager = true; } else m.on = at - 3; }
    const q = m.dog; if (q && there(q, 'swim')) {
      if (!m.bomb) { m.bomb = 1; m.rock = 1; const x = K.across(S, q.A.X, q.A.Z); K.say(S, q.kind, '¡Guau!', 1.6); S.sound('bark', { x }); later(S, u, m, 0.35, () => { giggles(S, m, x); K.say(S, two(m) ? 'she' : call(u), '¡' + CHARACTERS[q.kind].name + '!', 2); }); m.swim = 0; q.spot.x0 = q.spot.x; q.spot.z0 = q.spot.z; }
      // Once around, with only the head above the water
      m.swim += dt; const a = m.swim * 0.42; q.spot.x = q.spot.x0 + Math.sin(a) * 74; q.spot.z = q.spot.z0 + (1 - Math.cos(a)) * 11; const side = Math.cos(a) > 0 ? 'right' : 'left'; if (m.side !== side) { m.side = side; q.A.face(side, 0.5); } K.every(m, 'paddle', dt, 0.7, 1.1, () => { W.splash(S, q.A.X, q.A.Z, 0.45); if (S.rand() < 0.4) S.sound('bubble', { x: K.across(S, q.A.X, q.A.Z) }); });
    }
    if (!m.boat && m.on > at * 0.4) { const F = near(S, 'float-flamingo') || near(S, 'float-donut'); m.boat = 1; if (F) K.perch(S, 'pup', { key: F.key, x: F.x - 4, z: F.z + 1, h: 6, fx: F.x, base: F.z > (P.z0 + P.z1) / 2 ? P.z1 + 24 : P.z0 - 14, order: F.z + 4, pose: 'sitting', long: 46, look: 'left' }); }
    if (m.on > at * 0.7) K.every(m, 'watch', dt, 7, 12, () => K.gather(S, ['cat', 'luna'], [[P.x0 - 40, P.z0 + 40, 'right'], [P.x1 + 44, P.z0 + 90, 'left']], { long: 30 }));
  }

  /* ---------- The pool ---------- */

  M.define('float', {
    cast: true, calm: true, firm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), P = K.POOL, tent = gives(S, 'changing'), pair = two(m); m.B = { x: clamp(T.x, P.x0 + 100, P.x1 - 100), z: clamp(T.z, P.z0 + 90, P.z1 - 26) }; m.on = 0; m.rock = 0; m.divers = m.B.x + (m.B.x > 0 ? -90 : 96); m.wrap = {};
      const d = near(S, 'float-donut'); m.R = { x: m.B.x + (m.B.x > 40 ? -140 : 142), z: Math.min(P.z1 - 16, m.B.z + 34) }; take(K, S, m, T); if (pair && d) take(K, S, m, d);
      u.left += 40; m.cast.forEach((p, i) => M.change(K, S, m, p, tent, i * 1.4, () => {
        const x = p.who === 'he' ? m.divers - 46 : m.divers + (pair ? 26 : -46);
        K.go(m, p, x, P.z0 - 24, () => { K.face(m, p, 'front'); m.ready = (m.ready || 0) + 1; p.wait = 1; });
      }, 'swim'));
      if (m.fast) { m.cast.forEach(p => settle(K, S, u, m, p)); m.gone = 0; m.jumped = 9; }
    },
    tick(K, S, u, m, dt) {
      const P = K.POOL, R = S.rand, t = m.t, x = K.across(S, m.B.x, m.B.z), pair = two(m); if (m.over) return; if (!m.out) u.left = Math.max(u.left, m.on ? 0 : 14); m.rock = Math.max(0, m.rock - dt * 0.35);
      // Hand in hand would be sensible. He runs
      if (m.ready === m.cast.length && !m.jumped) { m.jumped = 1; m.cast.forEach((p, i) => later(S, u, m, 0.5 + i * 2.5, () => { K.face(m, p, 'front'); p.A.pose('jumping', { seconds: 0.25 }); if (!i) { K.say(S, p.who, p.who === 'he' ? '¡Bomba!' : '¡Ahí voy!', 1.6); S.sound('hop', { x }); } leap(m, p, { x: p.X + 16, z: P.z0 + 66, h: -106 }, 0.86, 92, () => {
        W.plunge(S, p.X, p.Z, p.who === 'he' ? 1.4 : 0.9, !i); p.A.pose('cheering', { seconds: 0.3 }); if (i) K.say(S, p.who, '¡Está fría!', 2); else if (pair) { later(S, u, m, 0.6, () => m.she.A.laugh(2)); }
        K.slide(m, p, {}, 1.5, () => { p.A.pose('gliding', { seconds: 0.6 }); const to = p.who === 'he' && pair ? m.R : m.B; K.face(m, p, to.x > p.X ? 'right' : 'left'); K.slide(m, p, { x: to.x, z: to.z - 8 }, 2.6, () => settle(K, S, u, m, p)); }); }); })); }
      fly(m, dt); for (const p of m.cast) if (p.h < -60 && (p.slide || p.on)) K.every(m, 'wake' + p.who, dt, 0.5, 0.8, () => { W.splash(S, p.X, p.Z, 0.5); if (R() < 0.3) S.sound('bubble', { x }); });
      drift(m);
      if (m.cast.every(p => p.on)) {
        m.on += dt; const o = m.on;
        K.every(m, 'lap', dt, 2.2, 4, () => { S.sound('bubble', { x, low: true }); W.splash(S, m.B.x + (R() - 0.5) * 120, m.B.z + 10, 0.35); });
        K.every(m, 'hum', dt, 9, 14, () => { const p = m.cast[R() * m.cast.length | 0], h = p.A.anchor('heads'); S.sound('hum', { x, she: p.who === 'she' }); K.notes(S, h.x, h.y - 2, 2); });
        haru(K, S, u, m, dt, 5);
        // Water fight, very small
        if (pair && o > 15 && !m.fight) { m.fight = 1; const a = m.he, b = m.she; for (let i = 0; i < 3; i++) later(S, u, m, i * 1.1, () => { const [p, q] = i % 2 ? [b, a] : [a, b], h = q.A.anchor('heads'); W.drops(S, (p.X + q.X) / 2, 16, Math.max(p.Z, q.Z), 14, 1); S.sound('splash', { x, power: 0.5 }); q.A.laugh(1.6); if (i === 2) { K.love(S, h.x, h.y - 2, 6); K.say(S, 'she', '¡Ganaste nada!', 2); } }); }
        if (pair && o > 21) K.every(m, 'love', dt, 7, 11, () => { const h = m.she.A.anchor('heads'); K.love(S, h.x, h.y - 1, 3); });
        // Out again, and dry
        if (u.left < 7 && !m.out) { m.out = 1; u.left = 60; m.cast.forEach((p, i) => later(S, u, m, 0.2 + i * 1.6, () => leave(K, S, u, m, p, i))); }
      }
      for (const p of m.cast) { const w = m.wrap[p.who]; if (!w) continue; w.t += dt; w.k = smooth(0, 0.35, w.t) * smooth(3.2, 2.7, w.t); K.every(m, 'rub' + p.who, dt, 0.5, 0.8, () => { if (w.t < 2.7) { S.sound('cloth', { x }); const h = p.A.anchor('heads'); W.drops(S, p.X, 90, p.Z, 3, 0.5); } }); if (w.t > 1.6 && !w.robe) { w.robe = 1; K.wear(p.A, p.who, 'robe'); } if (w.t > 3.4 && !w.done) { w.done = 1; const h = p.A.anchor('heads'); K.love(S, h.x, h.y - 1, 3); m.dry = (m.dry || 0) + 1; if (m.dry === m.cast.length) { u.left = 0.1; m.out = 2; } } }
    },
    back(K, fb, S, u, m, p) {
      if (p !== m.cast.slice().sort((a, b) => a.Z - b.Z)[0] && m.cast.length > 1 && p.who === 'she') { mattress(K, fb, S, m); return; }
      if (p.who === 'he' && two(m)) ring(K, fb, S, m, false); else mattress(K, fb, S, m);
      if (m.cast.length > 1 && p === m.cast[1] && !m.cast[0].on) { /* the boats wait on the water */ }
    },
    front(K, fb, S, u, m, p) {
      if (p.who === 'he' && two(m)) ring(K, fb, S, m, true); const w = m.wrap[p.who], s = S.P.s(p.Z);
      if (w && w.k > 0.02) { const q = K.at(S, p.X, 92, p.Z); K.put(fb, S, 'towel' + p.who, D.towel(p.who === 'he' ? '#4fb0bc' : '#f08a6c'), 62, 104, q.x, q.y + (1 - w.k) * 3, s, K.light(S, p.X, 90, p.Z, 0.7), w.k); }
      else if (p.on && !m.out && Math.abs(p.lieAt) > 0.6 && m.on > 2) { const q = K.at(S, p.X - 14, p.h + 32, p.Z); K.put(fb, S, 'drink', D.drink, 17, 26, q.x, q.y, s, K.light(S, p.X, 60, p.Z, 0.8), smooth(2, 3, m.on)); }
    },
    end(K, S, u, m) { give(K, S, m); for (const p of m.cast) { p.lieTo = 0; if (p.h < -3) { p.lieAt = p.A.laid = 0; p.flat = false; p.A.hang = false; p.seat = null; p.way = p.slide = p.leap = null; p.h = 0; p.Z = K.POOL.z0 - 24; if (p.A.house === 'swim') K.wear(p.A, p.who, 'robe'); } } }
  });
  // Onto the mattress, into the ring
  function settle(K, S, u, m, p) {
    const lies = !(p.who === 'he' && two(m)), at = lies ? m.B : m.R; if (!m.fast) { S.sound('splash', { x: K.across(S, at.x, at.z), power: 0.4 }); W.splash(S, at.x, at.z, 0.9); W.drops(S, at.x, 0, at.z, 8, 0.7); }
    p.A.face('front', m.fast ? 0 : 0.5); if (lies) {
      // Up onto its edge with both hands, the legs still in the water; then she stretches out
      const spot = { x: at.x + 5, z: at.z, h: -5, side: -1, seat: 0, back: 0.93, pillow: 9, slow: 1.15, face: p.who === 'she' && Math.random() < 0.4 ? 'front' : null, hands: Math.random() < 0.5 ? ['belly', 'nape'] : ['nape', 'nape'], head: 0.8 }, lie = () => K.recline(m, p, spot, () => { p.on = 1; p.A.hang = false; p.base = { x: p.X, z: p.Z, h: p.h }; }); p.seat = 0; if (m.fast) { lie(); return; }
      p.A.hang = true; p.A.pose('sitting', { sit: true, seconds: 0.9, look: 'down', hands: ['edge', 'edge'] }); K.slide(m, p, { x: at.x + 8, z: at.z - 3, h: -4 }, 1.05, () => { W.drops(S, p.X, 0, p.Z, 7, 0.6); p.A.pose('sitting', { sit: true, seconds: 0.5, hands: ['tuck', 'edge'] }); K.slide(m, p, {}, K.tempo(p, 0.8), lie); });
    }
    else { p.A.pose('sitting', { sit: true, seconds: m.fast ? 0 : 0.9, look: 'out' }); p.seat = 44; K.slide(m, p, { x: at.x, z: at.z, h: -40 }, 1.1, () => { p.on = 1; p.base = { x: p.X, z: p.Z, h: p.h }; }); }
  }
  // The water carries them a little to and fro
  const sway = (m, who) => { const t = m.t, k = 1 + m.rock * 2.4, o = who ? 1.9 : 0; return { x: 13 * Math.sin(t * 0.23 + o), z: 5 * Math.sin(t * 0.17 + o * 2), h: 1.5 * k * Math.sin(t * 1.5 + o), a: 0.012 * k * Math.sin(t * 1.1 + o) }; };
  function drift(m) { for (const p of m.cast) if (p.on && p.base && !p.off) { const lies = Math.abs(p.lieAt) > 0.6, q = sway(m, lies ? 0 : 1), e = Math.min(1, (p.ease = (p.ease || 0) + m.dt * 0.5)); p.X = p.base.x + q.x * e; p.Z = p.base.z + q.z * e; p.h = p.base.h + q.h * e; if (lies) p.lieAt = -p.back + q.a * e; } }
  function mattress(K, fb, S, m) { const p = m.cast.find(p => p.on && !p.off && Math.abs(p.lieAt) > 0.6), q = sway(m, 0), e = p ? Math.min(1, p.ease || 0) : 0; const a = K.at(S, m.B.x + q.x * e, -13 + 20 + q.h * (p ? e : 0.6), m.B.z + q.z * e); K.put(fb, S, 'mat', (c, w, h) => art('float-bed')(c, w, h, { t: 0 }), 178, 40, a.x, a.y, S.P.s(m.B.z), K.light(S, m.B.x, 30, m.B.z, 0.6)); }
  function ring(K, fb, S, m, front) { const p = m.he, q = sway(m, 1), e = p.on && !p.off ? Math.min(1, p.ease || 0) : 0, a = K.at(S, m.R.x + q.x * e, 5 + q.h * Math.max(0.6 * (1 - e), e), m.R.z + q.z * e); if (!front && p.on && !p.off) return; if (front && !(p.on || p.slide && p.h > -100 && p.A.sits) ) return; K.put(fb, S, 'ring', (c, w, h) => art('float-donut')(c, w, h, { t: 0 }), 116, 36, a.x, a.y, S.P.s(m.R.z), K.light(S, m.R.x, 30, m.R.z, 0.6)); }
  function leave(K, S, u, m, p, i) {
    const P = K.POOL, x = clamp(p.X, P.x0 + 50, P.x1 - 50); p.off = 1; if (p.flat) { p.edge = { x: p.X, z: p.Z - 3, h: -4 }; p.A.hang = true; K.rouse(m, p, () => { p.A.hang = false; leave(K, S, u, m, p, i); }); return; } p.lieTo = 0; S.sound('splash', { x: K.across(S, x, p.Z), power: 0.6 }); p.A.pose('standing', { seconds: 0.6 }); p.seat = null;
    leap(m, p, { x, z: p.Z - 26, h: -106, lie: 0 }, 0.9, 6, () => { W.plunge(S, p.X, p.Z, 0.6); p.A.pose('gliding', { seconds: 0.5 }); K.face(m, p, 'away'); K.slide(m, p, { z: P.z0 + 24 }, 1.8, () => { p.A.pose('jumping', { seconds: 0.3 }); S.sound('splash', { x: K.across(S, x, p.Z), power: 0.5 }); W.drops(S, p.X, 0, p.Z, 12, 0.9); leap(m, p, { x: p.X, z: P.z0 - 26, h: 0 }, 0.8, 34, () => { K.face(m, p, 'front'); p.A.pose('standing', { seconds: 0.4 }); W.drops(S, p.X, 60, p.Z, 9, 0.5); if (i) K.say(S, 'he', 'Ven, te seco.', 2.2); K.slide(m, p, {}, 0.7, () => { m.wrap[p.who] = { t: 0, k: 0 }; }); }); }); });
  }
  D.towel = col => (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, col); g.addColorStop(1, '#2c4a66'); c.fillStyle = col; c.beginPath(); c.moveTo(w * 0.22, 2); c.quadraticCurveTo(w * 0.5, h * 0.05, w * 0.78, 2); c.quadraticCurveTo(w * 0.98, h * 0.3, w * 0.9, h); c.lineTo(w * 0.1, h); c.quadraticCurveTo(w * 0.02, h * 0.3, w * 0.22, 2); c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.86)'; for (let i = 0; i < 4; i++) c.fillRect(0, h * (0.2 + i * 0.22), w, h * 0.07); c.globalAlpha = 0.3; c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore(); c.strokeStyle = 'rgba(40,50,80,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.56, 4); c.quadraticCurveTo(w * 0.46, h * 0.5, w * 0.54, h); c.stroke(); };
  D.drink = (c, w, h) => { c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(w * 0.12, h * 0.36); c.lineTo(w * 0.88, h * 0.36); c.lineTo(w * 0.74, h); c.lineTo(w * 0.26, h); c.fill(); c.fillStyle = '#ff7a6a'; c.fillRect(w * 0.24, h * 0.72, w * 0.52, h * 0.26); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(w * 0.22, h * 0.42, w * 0.12, h * 0.44); c.strokeStyle = '#f4f8ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.6, h * 0.5); c.lineTo(w * 0.78, 1); c.stroke(); c.fillStyle = '#e8508a'; c.beginPath(); c.moveTo(0, h * 0.26); c.quadraticCurveTo(w * 0.3, -h * 0.06, w * 0.62, h * 0.26); c.fill(); };

  /* ---------- Feet in the water ---------- */

  M.define('edge', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const P = K.POOL, x0 = u.place.x; m.on = 0; m.divers = clamp(x0 + (x0 > 30 ? -110 : 110), P.x0 + 70, P.x1 - 70);
      m.cast.forEach(p => { const x = x0 + (two(m) ? p.who === 'he' ? -21 : 21 : 0); K.go(m, p, x, P.z0 - 16, () => { const o = { x, z: P.z0 - 4, seat: 44, facing: 'front', pose: 'sitting', look: 'down' }; if (m.fast) { p.h = -38; K.sit(m, p, o, () => { p.sat = 1; }); return; } K.sit(m, p, o, () => { p.sat = 1; W.splash(S, x, P.z0 + 20, 0.8); S.sound('splash', { x: K.across(S, x, P.z0), power: 0.35 }); }); if (p.slide) p.slide.h = -38; }); });
    },
    tick(K, S, u, m, dt) {
      if (m.over || !m.cast.every(p => p.sat)) return; const P = K.POOL, R = S.rand, x = K.across(S, u.place.x, P.z0); m.on += dt;
      K.every(m, 'kick', dt, 1.1, 2.4, () => { const p = m.cast[R() * m.cast.length | 0]; W.splash(S, p.X + (R() - 0.5) * 16, P.z0 + 18 + R() * 8, 0.55); if (R() < 0.5) { W.drops(S, p.X, 0, P.z0 + 16, 4, 0.6); S.sound('bubble', { x }); } });
      if (two(m)) K.every(m, 'love', dt, 9, 14, () => { const h = m.she.A.anchor('heads'); m.he.A.look('each'); m.she.A.look('each'); K.love(S, h.x - 2, h.y - 2, 4); });
      if (two(m) && m.on > 6 && !m.splash) { m.splash = 1; K.say(S, 'he', 'Mira, un pez…', 2); later(S, u, m, 1.8, () => { W.drops(S, m.he.X + 14, 4, P.z0 + 12, 18, 1.1); S.sound('splash', { x, power: 0.6 }); K.say(S, 'she', '¡Oye!', 1.8); m.he.A.laugh(2.4); }); later(S, u, m, 3.6, () => { W.drops(S, m.she.X - 10, 4, P.z0 + 12, 26, 1.3); S.sound('splash', { x, power: 0.8 }); giggles(S, m, x); }); }
      haru(K, S, u, m, dt, 11);
    }
  });

  /* ---------- The hammock ----------
     It gives way under whoever sits down in it. First he, then she: they sit down,
     swing their legs in and lie close together. Her head is on his shoulder. */

  const WEB = ['#ef7f62', '#fbf6ec', '#4fb0bc', '#ffcf5a', '#fbf6ec', '#f27a9e', '#4fb0bc', '#fbf6ec', '#ef7f62'], KNOT = 76;
  const shade = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => clamp(Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)), 0, 255); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; };
  // Height of the cloth at x (0..270): lower where somebody is
  const web = (m, x) => { const u = clamp((x - 34) / 202, 0, 1), d = (x - m.px) / 52; return KNOT - 40 * Math.sin(u * Math.PI) - m.dip * Math.exp(-d * d) * Math.min(1, 4 * u, 4 * (1 - u)); };
  const strip = (c, h, m, a, b, wide, tone, fringe) => { const WEB_ = m.T && m.T.it.web || WEB; for (let x = 34; x < 236; x += 2) { const y = h - web(m, x), k = Math.min(8, (x - 34) / 202 * 9 | 0), g = c.createLinearGradient(0, y - a, 0, y + b); g.addColorStop(0, shade(WEB_[k], tone + 0.24)); g.addColorStop(0.45, shade(WEB_[k], tone)); g.addColorStop(1, shade(WEB_[k], tone - 0.34)); c.fillStyle = g; c.fillRect(x, y - a, 2.5, a + b); if (fringe && (x - 34) % 8 === 0) { c.strokeStyle = '#fbf6ec'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(x + 1, y + b); c.lineTo(x + 1 + m.sw * 1.2, y + b + 8); c.stroke(); } } };
  D.webBack = m => (c, w, h) => {
    const W = '#c08a52', line = (l, col, a, b) => { c.strokeStyle = col; c.lineWidth = l; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
    for (const x of [9, w - 9]) { const s = x < 50 ? 1 : -1; line(8, '#ad7c49', [x, 6], [x + 4 * s, h - 2]); line(5, '#86603a', [x + 4 * s, h - 28], [x + 34 * s, h - 2]); c.fillStyle = '#d6a878'; c.beginPath(); c.arc(x, 7, 6, 0, 7); c.fill(); } line(5, '#86603a', [14, h - 4], [w - 14, h - 4]);
    for (const e of [0, 1]) for (let i = 0; i < 5; i++) line(1.8, '#f3e4c8', [e ? w - 10 : 10, 16], [e ? w - 36 : 36, h - KNOT - 16 + i * 6]);
    strip(c, h, m, 16, 8, 0, -0.16); c.save(); c.translate(58, h - web(m, 62) - 15); c.rotate(0.28); c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(-19, -8, 38, 16, 8); c.fill(); c.restore();
  };
  D.webFront = m => (c, w, h) => strip(c, h, m, 1, 13, 0, 0.02, true);
  M.define('hammock', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), pair = two(m), R = Math.random; m.on = 0; m.sw = 0; m.kick = 0; m.dip = 4; m.px = 135; m.how = R() < 0.5 ? 0 : 1; K.shoo(S, m, [T.key]); m.amp = m.fast ? 1 : 0;
      m.enter = (p, i) => {
        const he = p.who === 'he', back = pair && he, seat = 26; p.spot = { x: T.x + (back ? -3 : pair ? 17 : 4), z: T.z + (back ? 0 : 5), h: back ? 6 : pair ? -8 : 0, side: -1, seat, back: back ? 0.74 : 0.8, legs: 0.2, pillow: 52, slow: 1.1, face: !pair && he || back ? null : 'front', head: back || !pair ? 0.95 : 0, hands: back ? ['belly', 'nape'] : pair ? ['pillow', 'pillow'] : he ? ['nape', 'nape'] : ['pillow', 'belly'] };
        p.edge = { x: T.x + (pair ? he ? 22 : -14 : 6), z: T.z + 9, h: 0 }; const x = K.across(S, T.x, T.z), lie = () => K.recline(m, p, p.spot, () => { p.on = 1; p.ease = 0; }); if (m.fast) { p.seat = seat; lie(); p.ease = 1; return; }
        // Turned round, a look back at it, and down
        K.go(m, p, p.edge.x, T.z + 32, () => K.sit(m, p, { x: p.edge.x, z: p.edge.z, seat, facing: 'front', look: 'down' }, () => {
          p.rise = [p.edge.x, T.z + 34]; m.kick = 1; S.sound('creak', { x, power: 1 }); p.A.pose('sitting', { sit: true, seconds: 0.5, hands: ['edge', 'edge'], look: 'down' }); if (R() < 0.6) p.A.laugh(1.1);
          K.slide(m, p, {}, K.tempo(p, 0.9), () => { S.sound('cloth', { x }); lie(); if (!i) m.free = 1; });
        }));
      };
      (S.away || (S.away = {}))[T.key] = 1; m.took = [T.key]; K.refresh(S);
      m.cast.forEach((p, i) => { if (m.fast) m.enter(p, i); else if (!i) K.slide(m, p, {}, 0.2, () => m.enter(p, i)); else { const wait = () => m.free ? m.enter(p, i) : K.slide(m, p, {}, 0.3, wait); K.go(m, p, T.x - 66, T.z + 40, () => { K.face(m, p, 'right'); wait(); }); } });
      if (m.fast) { m.dip = 14; m.on = 3; }
    },
    always(K, S, u, m, dt) {
      const T = m.T; let w = 0, at = 0; for (const p of m.cast) if (p.A.sits && !p.leap) { w += 1; at += p.X - T.x + 135; }
      m.dip += ((w ? 7 + 5 * w : 0) - m.dip) * damp(5, dt); if (w) m.px += (at / w - m.px) * damp(4, dt); m.kick = Math.max(0, m.kick - dt * 0.7);
      const was = m.sw; m.amp += ((m.over ? 0.2 : w ? m.wild ? 3 : 0.9 : 0.12) - m.amp) * Math.min(1, dt * 0.9); m.sw = (m.amp + m.kick * 1.2) * Math.sin(m.t * (m.wild ? 2.5 : 1.35)); if (was > 0 !== m.sw > 0 && w) S.sound('creak', { x: K.across(S, T.x, T.z), power: m.wild ? 1 : 0.5 });
      // Towards us and away again: it comes nearer, and a little higher at both ends
      for (const p of m.cast) if (p.on && p.flat && !p.leap && !p.slide) { const e = p.ease = Math.min(1, (p.ease || 0) + dt * 0.6); p.X = p.spot.x + m.sw * 1.6 * e; p.Z = p.spot.z + m.sw * 1.1 * e; p.h = p.spot.h + (Math.abs(m.sw) * 0.9 - m.sw * 0.9) * e; p.lieAt = -p.back + m.sw * 0.012 * e; }
    },
    tick(K, S, u, m, dt) {
      const T = m.T, R = S.rand, x = K.across(S, T.x, T.z); if (m.over) return; fly(m, dt); if (!m.cast.every(p => p.on)) return; m.on += dt;
      if (m.on > 5 && !m.cat) { m.cat = 1; if (!K.perch(S, R() < 0.5 ? 'luna' : 'cat', { key: T.key, x: T.x + 14, z: T.z + 2, h: 58, order: T.z + 9.5, base: T.z + 40, pose: 'loaf', long: 60 })) m.cat = 0, m.on = Math.min(m.on, 4.6); else m.puss = S.pets.find(q => q.to && q.to.key === T.key); }
      if (m.puss && m.puss.spot && m.puss.spot.key === T.key) m.puss.spot.x = T.x + 14 + m.sw * 1.6;
      if (two(m)) K.every(m, 'love', dt, 9, 16, () => { const h = m.she.A.anchor('heads'); K.love(S, h.x + 2, h.y - 2, 3); });
      for (const p of m.cast) { const k = p.A.knees || (p.A.knees = [0.12, 0.12]), w = p.bend || (p.bend = [0.1, 0.4]); for (const i of [0, 1]) k[i] += (w[i] - k[i]) * damp(1.2, dt); K.every(m, 'knee' + p.who, dt, 5, 11, () => { w[0] = R() * 0.55; w[1] = R() * 0.55; }); }
      // One of them wanted to turn over
      if (m.on > 12 && !m.tip && u.left > 15) { m.tip = 1; m.wild = 1; K.say(S, two(m) ? 'she' : call(u), two(m) ? '¡No te muevas!' : 'Uy, uy, uy…', 2); }
      if (m.tip === 1 && m.on > 15) {
        m.tip = 2; m.wild = 0; m.kick = 1; S.sound('flip', { x }); const c = m.puss; if (c && c.spot && c.spot.key === T.key) K.wakePet(S, c);
        m.cast.forEach((p, i) => { p.on = 0; p.A.legUp = 0; p.A.pose('lying', { seconds: 0.4, hands: ['open', 'open'] }); leap(m, p, { x: p.X + (i ? 46 : -26), z: T.z + 36 + i * 13, h: -p.seat, lie: -0.96 }, 0.6, 24, () => { S.sound('cloth', { x }); const q = K.at(S, p.X - 30, 6, p.Z); for (let k = 0; k < 14; k++) K.mote(S, { x: q.x + (R() - 0.5) * 60, y: q.y, vx: (R() - 0.5) * 9, vy: -3 - R() * 3, life: 0.9, g: K.GL[R() < 0.5 ? "'" : ','] || K.GL['·'], c: [0.62, 0.86, 0.4], glow: 0.1 }); }); });
        later(S, u, m, 1.5, () => { giggles(S, m, x); m.cast.forEach(p => p.A.pose('lying', { seconds: 0.5, hands: ['belly', p.who === 'she' ? 'mouth' : 'belly'] })); K.say(S, two(m) ? 'he' : call(u), two(m) ? 'Fue la hamaca.' : 'Nadie vio nada.', 2.4); const h = m.cast[0].A.anchor('heads'); if (two(m)) K.love(S, h.x + 4, h.y - 2, 7); K.gather(S, ['dog', 'saga', 'pup'], [[T.x - 128, T.z + 62, 'right'], [T.x + 132, T.z + 58, 'left'], [T.x + 20, T.z + 92, 'away']], { long: 16 }); });
        m.free = 0; m.cast.forEach((p, i) => later(S, u, m, 4 + i * 0.8, () => { p.edge = { x: p.X, z: p.Z + 3, h: -p.seat }; p.rise = [p.X, p.Z + 6]; K.rouse(m, p, () => K.getUp(m, p, () => { const wait = () => !i || m.free ? m.enter(p, i) : K.slide(m, p, {}, 0.3, wait); wait(); })); })); m.on = 13; u.left = Math.max(u.left, 28);
      }
      if (m.tip === 2) K.sleepy(S, m.cast[R() * m.cast.length | 0], m, dt); K.every(m, 'leaf', dt, 2, 5, () => { const q = K.at(S, T.x + (R() - 0.5) * 200, 190, T.z); K.mote(S, { x: q.x, y: q.y, vx: 1.4, vy: 2, life: 4.4, g: K.GL['•'] || K.GL['·'], c: [0.6, 0.82, 0.36], glow: 0.05, sway: 7 }); });
    },
    layers(K, S, u, m) {
      const T = m.T, s = S.P.s(T.z), sig = Math.round(m.dip * 2) + '|' + Math.round(m.px / 2) + '|' + Math.round(m.sw * 2), l = K.light(S, T.x, 60, T.z, 0.6), draw = (name, art) => fb => { const b = K.live(S, m, name, T.it.w, T.it.h, s, sig, art(m)), q = K.at(S, T.x - T.it.w / 2, 0, T.z); K.blitLit(fb, b, q.x - 1 + m.sw * 0.4, q.y - b.rows + (name === 'web' ? m.sw * 0.25 : 0), l, 1); };
      return [{ z: T.z - 2, draw: draw('posts', D.webBack) }, { z: T.z + 8.6, draw: draw('web', D.webFront) }];
    },
    leave(K, S, u, m, p, walk) { p.leap = null; m.wild = 0; const i = two(m) && p.who === 'he' ? 1 : 0; if (p.flat && p.h < -p.seat + 4) { p.edge = { x: p.X, z: p.Z + 3, h: -p.seat }; p.rise = [p.X, p.Z + 6]; } p.way = p.slide = null; if (p.flat) K.slide(m, p, {}, 0.1 + i * K.tempo(p, 1.1), () => K.rouse(m, p, () => { m.kick = 1; K.getUp(m, p, walk); })); else if (p.A.sits) K.getUp(m, p, walk); else walk(); },
    end(K, S, u, m) { for (const q of S.pets) if (q.spot && q.spot.key === m.T.key) q.left = Math.min(q.left, 0.4); }
  });
  // The hammock belongs to the room again once they stand beside it
  const over = M.back; M.back = function (S, u, dt) { const m = u.m, done = over(S, u, dt); if (done && m && m.act === 'hammock') give(M.kit(), S, m); return done; };

  /* ---------- The barbecue ---------- */

  D.patty = (c, w, h) => { c.fillStyle = '#5a2a1c'; c.beginPath(); c.ellipse(w / 2, h * 0.55, w * 0.48, h * 0.42, 0, 0, 7); c.fill(); c.fillStyle = '#a8543a'; c.beginPath(); c.ellipse(w / 2, h * 0.4, w * 0.42, h * 0.28, 0, 0, 7); c.fill(); };
  D.tacos = (c, w, h) => { c.fillStyle = '#f7fbff'; c.beginPath(); c.ellipse(w / 2, h * 0.8, w * 0.49, h * 0.18, 0, 0, 7); c.fill(); for (let i = 0; i < 3; i++) { const x = w * (0.24 + i * 0.26); c.fillStyle = '#7fb850'; c.beginPath(); c.arc(x, h * 0.62, w * 0.15, Math.PI, 0); c.fill(); c.fillStyle = '#e8b04a'; c.beginPath(); c.arc(x + 1.5, h * 0.76, w * 0.16, Math.PI, 0); c.fill(); c.fillStyle = '#d8483a'; c.fillRect(x - 3, h * 0.42, 5, 4); } };
  M.define('grill', {
    cast: true, calm: true,
    begin(K, S, u, m) { const T = m.T = K.thing(S, u), p = m.cast[0]; m.dir = Math.abs(T.x - p.X) < 12 ? 1 : T.x > p.X ? 1 : -1; m.flips = 0; if (S.off[T.key] && !S.tiny) { K.useThing(S, T); S.sound('match', { x: K.across(S, T.x, T.z) }); } K.turn(m, p, m.dir * 2.3, 0.6); K.pose(m, p, 'standing', { hands: ['work', 'work'], look: 'down', fwd: 0.1 }); K.wait(m, p, 0.7, () => { p.free = true; }); },
    tick(K, S, u, m, dt) {
      const A = u.A, T = m.T, R = S.rand, x = K.across(S, T.x, T.z), he = u.who === 'he';
      if (S.off[T.key] || m.over) return; const smoke = (n, k) => { const q = K.at(S, T.x - 8, 84, T.z); for (let i = 0; i < n; i++) { const g = 0.62 + R() * 0.26; K.mote(S, { x: q.x + (R() - 0.5) * 8 * k, y: q.y - R() * 2, vx: 0.8 + R() * 2 * k, vy: -2.4 - R() * 2.4, life: 1.8 + R() * 1.6, wait: R() * 0.6, g: K.GL[['~', 'o', '°', '∙'][R() * 4 | 0]], c: [g, g, g * 1.04], glow: 0, sway: 5 * k }); } };
      K.every(m, 'sizzle', dt, 1.5, 2.4, () => { S.sound('sizzle', { x }); smoke(4, 1); });
      const flip = () => { const n = ++m.flips, dog = S.pets.find(q => ['dog', 'saga'].includes(q.kind) && there(q, 'watch')); S.sound('flip', { x });
        if (dog && n % 3 === 0) K.toss(m, { name: 'patty', draw: D.patty, w: 20, high: 9, x: T.x - 6, z: T.z + 14, h: 80, vx: (dog.A.X - T.x) / 1.1, vh: 250, life: 1.5, rest: 14, land: f => { f.gone = true; dog.A.pose('jumping', { seconds: 0.2, then: [0.4, 'happy', 2, 'sitting'] }); S.sound('munch', { x: K.across(S, dog.A.X, dog.A.Z) }); const h = dog.A.anchor('head'); K.love(S, h.x, h.y - 1, 4); if (!A.busy) A.laugh(2); } });
        else K.toss(m, { name: 'patty', draw: D.patty, w: 20, high: 9, x: T.x - 6, z: T.z + 4, h: 78, vh: 320 + R() * 60, life: 1.36, rest: 74, land: f => { f.gone = true; S.sound('sizzle', { x }); smoke(3, 1); } }); };
      const p = m.cast[0], d = m.dir, near = d > 0 ? 1 : 0, two = (a, b) => near ? [a, b] : [b, a], do_ = (hands, o) => A.pose('standing', Object.assign({ hands, look: 'down', fwd: 0.1, seconds: K.tempo(p, 0.5) }, o)), fan = '¡Fuera, humo!';
      if (!m.plate && !m.coughs) WOL.Moments.busy(K, S, u, m, p, {
        flip: [m.t > 2 ? 5 : 0, next => { do_(['work', 'work'], { fwd: 0.22 }); K.wait(m, p, 0.55, () => { flip(); do_(two('side', 'high'), { look: 'up', fwd: -0.05, seconds: 0.28 }); K.wait(m, p, 1.25, () => { do_(['work', 'work'], { seconds: 0.25 }); K.wait(m, p, 0.6, next); }); }); }],
        press: [2.4, next => { do_(two('hips', 'work'), { fwd: 0.18 }); A.busyness = 1.2; S.sound('sizzle', { x }); smoke(5, 1.3); K.wait(m, p, 1.3, () => { A.busyness = 0; next(); }); }],
        brow: [1.4, next => { do_(two('eyes', 'work'), { look: 'up', fwd: -0.02 }); K.wait(m, p, 1, next); }],
        fan: [m.cloud ? 2 : 0.8, next => { do_(['high', 'high'], { look: 'out', fwd: -0.08 }); A.busyness = 1.6; if (m.cloud && !m.fanned) { m.fanned = 1; K.say(S, u.who, fan, 1.8); } K.wait(m, p, 1.3, () => { A.busyness = 0; next(); }); }],
        taste: [m.t > 7 ? 1.6 : 0, next => { do_(two('side', 'mouth'), { look: 'out' }); K.wait(m, p, 0.8, () => { S.sound('munch', { x }); A.scrub = 0.4; K.wait(m, p, 0.8, () => { A.scrub = 0; const h = A.anchor('heads'); K.love(S, h.x, h.y - 2, 2); K.wait(m, p, 0.5, next); }); }); }],
        look: [1.6, next => { K.turn(m, p, d * 0.9, 0.6); do_(['hips', 'hips'], { look: 'out', fwd: 0 }); K.wait(m, p, 1.6, () => { K.turn(m, p, d * 2.3, 0.6); do_(['work', 'work']); K.wait(m, p, 0.5, next); }); }]
      });
      // Too much of everything at once
      if (m.t > 12 && !m.cloud) { m.cloud = 1; S.sound('hiss', { x }); S.plumeAt = null; m.puffs = 0.01; later(S, u, m, 0.9, () => { K.say(S, u.who, '¡Cof, cof!', 2.2); S.sound('cough', { x }); m.coughs = 1; K.turn(m, p, d * 0.7, 0.4); do_(['mouth', 'nape'], { fwd: 0.4, seconds: 0.3 }); A.laugh(1.6); }); later(S, u, m, 2.9, () => { m.coughs = 0; K.turn(m, p, d * 2.3, 0.5); do_(['work', 'work']); K.wait(m, p, 0.5, () => { p.free = true; }); }); later(S, u, m, 4.2, () => K.say(S, u.who, he ? 'Todo bajo control.' : 'Así va, ¿no?', 2.4)); }
      if (m.puffs) { m.puffs += dt; if (m.puffs < 1.6) smoke(2, 2.4); }
      if (m.t > 1.5 && !m.called) { m.called = true; WOL.Household.smell(S.cabin.room); }
      K.every(m, 'dogs', dt, 3, 7, () => K.gather(S, ['dog', 'saga', 'pup'], [[u.place.x - 62, u.place.z + 30, 'right'], [u.place.x - 112, u.place.z + 44, 'right'], [u.place.x + 20, u.place.z + 64, 'away']], { long: 30 }));
      if (u.left < 7 && !m.plate) { m.plate = 0.01; K.say(S, u.who, '¡A comer!', 2.4); S.sound('cup', { x }); p.free = false; p.slide = null; K.turn(m, p, 0, 0.5); A.pose('offering', { look: 'out' }); A.busyness = undefined; for (const q of S.pets) if (there(q, 'watch')) q.A.pose('happy', { then: [3, 'sitting'] }); } if (m.plate) m.plate = Math.min(1, m.plate + dt * 2);
    },
    back(K, fb, S, u, m) { K.flying(fb, S, m, false); },
    front(K, fb, S, u, m) {
      K.flying(fb, S, m, true); const A = u.A, s = S.P.s(A.Z); if (m.plate) { const h = A.anchor('hands'); K.put(fb, S, 'tacos', D.tacos, 46, 26, h.x, h.y - 3 * s, s, K.light(S, A.X, 90, A.Z, 0.7), m.plate); }
      if (m.puffs && m.puffs < 5) { const k = smooth(0, 0.7, m.puffs) * smooth(5, 2.6, m.puffs), T = m.T; for (let i = 0; i < 8; i++) { const v = m.puffs * 14, q = K.at(S, T.x - 30 + Math.sin(i * 2.3 + m.t * 0.7) * 52, 78 + (i * 37 % 96) + v, T.z + 8); K.put(fb, S, 'puff' + i % 3, D.puff, 92 + i % 3 * 16, 54 + i % 3 * 8, q.x, q.y, q.s, [0.86, 0.86, 0.9], 0.62 * k); } }
    },
    end(K, S, u) { u.A.busyness = undefined; }
  });

  /* ---------- Watering ---------- */

  M.define('water', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const p = m.cast[0]; m.T = K.thing(S, u); m.can = S.things.find(T => T.it.gives === 'can' && T.it.use !== 'garden') || (m.T && m.T.it.gives === 'can' ? m.T : gives(S, 'can')); if (!m.T || !m.can) { m.over = true; u.left = 0; m.list = []; return; } m.list = [m.T].concat(S.things.filter(T => T.it.does === 'water' && T !== m.T && Math.abs(T.x - m.T.x) < 420 && T.it.stand)).slice(0, 3); m.n = 0; m.home = [clamp(m.can.x + 30, -K.HALF + 50, K.HALF - 50), clamp((m.can.host ? m.can.host.z : m.can.z) + 16, 66, K.DEEP - 12)];
      m.next = () => { while (m.n < m.list.length && !S.byKey.has(m.list[m.n].key)) m.n++; if (m.n >= m.list.length) { m.pour = 0; m.n = 9; return; } const T = m.list[m.n], z = Math.max(60, T.z + (T.it.stand.z || 26)), away = (T.it.stand.facing || 'away') === 'away', x = T.x + (T.it.stand.x - T.it.w / 2); m.pour = 0; K.go(m, p, x, z, () => { m.away = away; m.x = x; m.z = z; K.turn(m, p, away ? Math.PI - 0.75 : Math.PI / 2, 0.6); K.pose(m, p, 'standing', { hands: ['side', 'out'], look: 'down', fwd: 0.12 }); K.wait(m, p, 0.5, () => { m.pour = 0.01; m.at = T; p.free = true; }); }); };
      if (m.fast) { m.held = 1; take(K, S, m, m.can); m.next(); return; }
      K.go(m, p, m.home[0], m.home[1], () => { K.face(m, p, 'left'); p.A.pose('picking-up', { seconds: 0.6 }); K.slide(m, p, {}, 1, () => { take(K, S, m, m.can); m.held = 1; S.sound('cup', { x: K.across(S, p.X, p.Z) }); m.next(); }); });
    },
    tick(K, S, u, m, dt) {
      const p = m.cast[0], R = S.rand; if (m.over) return;
      // She sent them to the potting table to do it herself: as soon as they stand there, it opens (js/game/garden/garden.js)
      if (u.place.play && !S.tiny && m.pour) { m.wait = (m.wait || 0) + dt; u.left = Math.max(u.left, 20); if (m.wait > 0.5 && typeof Garden !== 'undefined' && Garden.seated() || m.wait > 12) u.place.play = false; }
      // The can hangs from her hand, and tips over the flowers
      if (!m.held) p.hold = null; else { const back = Math.sin(p.A.base) < -0.2, tip = m.pour > 0.2; p.hold = { name: 'can' + (tip ? 1 : 0) + (back ? 'l' : ''), w: 60, h: 58, up: tip ? 2 : -9, side: tip ? 20 : 0, hand: tip ? 1 : undefined, draw: (c, w, H) => { c.translate(w / 2, H / 2); if (back) c.scale(-1, 1); c.rotate(tip ? 0.55 : 0); c.translate(-25, -21); art('watering-can')(c, 50, 42, {}); } }; }
      if (m.pour) {
        m.pour += dt; const T = m.at, x = K.across(S, T.x, T.z), sx = p.X + (m.away ? 58 : 66), top = 74, water = (hands, o) => p.A.pose('standing', Object.assign({ hands, look: 'down', fwd: 0.12, seconds: K.tempo(p, 0.7) }, o));
        // A little here, a little there, and one has to look at every flower
        WOL.Moments.busy(K, S, u, m, p, {
          along: [3, next => { p.A.pose('standing', { hands: ['side', 'out'], look: 'down', fwd: 0.1 }); K.slide(m, p, { x: m.x + (Math.random() - 0.5) * 34 }, 1.5, () => K.wait(m, p, 0.6, next)); }],
          low: [2, next => { water(['knees', 'out'], { fwd: 0.38 }); K.wait(m, p, 1.7, next); }],
          smell: [1.2, next => { water(['side', 'out'], { fwd: 0.3, look: 'out' }); K.wait(m, p, 1, () => { const h = p.A.anchor('heads'); K.love(S, h.x, h.y - 2, 2); K.wait(m, p, 0.6, next); }); }],
          sun: [1, next => { water(['eyes', 'out'], { fwd: -0.03, look: 'up' }); K.wait(m, p, 1.5, next); }],
          hips: [1, next => { water(['hips', 'out'], { fwd: 0.02 }); K.wait(m, p, 1.6, next); }]
        });
        K.every(m, 'rain', dt, 0.06, 0.1, () => { for (let i = 0; i < 2; i++) { const q = K.at(S, sx + (R() - 0.5) * 22, top + 12, T.z + 3); K.mote(S, { x: q.x, y: q.y, vx: (R() - 0.5) * 1.6, vy: 7 + R() * 3, life: 0.5, g: K.GL["'"], c: [0.72, 0.93, 1], glow: 0.35, sway: 0 }); } }); K.every(m, 'sound', dt, 1.3, 1.7, () => S.sound('water', { x, power: 0.4 }));
        K.every(m, 'grow', dt, 0.8, 1.4, () => { const q = K.at(S, T.x + (R() - 0.5) * T.it.w * 0.8, T.it.h * (0.6 + 0.4 * R()), T.z + 2); K.mote(S, { x: q.x, y: q.y, vy: -1, life: 1.3, g: K.GL[R() < 0.5 ? '✿' : '✦'] || K.GL['*'], c: R() < 0.5 ? [1, 0.72, 0.82] : [0.8, 1, 0.6], glow: 0.4 }); });
        // One drop goes where it should not
        if (!m.cat && m.pour > 1.2) { m.cat = pet(S, ['cat', 'luna', 'pup']); if (m.cat) K.wakePet(S, m.cat, { key: 'watch', x: T.x + (m.away ? 74 : 30), z: Math.min(K.DEEP - 12, T.z + 44), h: 0, pose: 'sitting', base: Math.min(K.DEEP - 12, T.z + 44), order: null, look: 'left', long: 26 }); }
        if (m.cat && !m.nose && there(m.cat, 'watch')) { m.nose = 1; const c = m.cat; later(S, u, m, 0.6, () => { const h = c.A.anchor('head'); K.mote(S, { x: h.x, y: h.y - 5, vy: 9, life: 0.6, g: K.GL['•'] || K.GL.o, c: [0.7, 0.93, 1], glow: 0.6, sway: 0 }); }); later(S, u, m, 1.1, () => { c.A.pose('jumping', { seconds: 0.2, then: [0.5, 'playing'] }); K.say(S, c.kind, c.kind === 'pup' ? '¡Achú!' : '¿¡Miau!?', 2); S.sound(c.kind === 'pup' ? 'bark' : 'meow', { x: K.across(S, c.A.X, c.A.Z), power: 0.7 }); p.A.laugh(2); }); }
        if (m.pour > 9 && p.free) { m.pour = 0; p.free = false; m.n++; if (m.n < m.list.length && u.left > 14) m.next(); else m.n = 9; }
      }
      if (m.held && (m.n === 9 || u.left < 5) && !m.done) { m.done = 1; m.pour = 0; u.left = 14; K.go(m, p, m.home[0], m.home[1], () => { K.face(m, p, 'left'); p.A.pose('picking-up', { seconds: 0.5 }); K.slide(m, p, {}, 0.8, () => { m.held = 0; give(K, S, m, m.can); u.left = 0.4; }); }); }
    },
    end(K, S, u, m) { m.cast[0].hold = null; give(K, S, m); }
  });

  /* ---------- Ball ---------- */

  M.define('fetch', {
    cast: true, calm: true,
    begin(K, S, u, m) { const T = m.T = K.thing(S, u); m.ball = { x: T.x, h: 18, z: T.z + 1 }; m.n = 0; m.side = 1; m.cast.forEach((p, i) => { const x = clamp(T.x + (two(m) ? p.who === 'he' ? -34 : 34 : 0), -K.HALF + 60, K.HALF - 60); K.go(m, p, x, Math.min(K.DEEP - 10, T.z + 14), () => { K.face(m, p, 'front'); m.set = (m.set || 0) + 1; }); }); take(K, S, m, T); m.state = 'hand'; m.wait = m.fast ? 2 : 3; m.w = m.cast[0]; },
    tick(K, S, u, m, dt) {
      if (m.over) return; const R = S.rand, b = m.ball, p = m.w, x = K.across(S, b.x, b.z); m.wait -= dt;
      if (m.state === 'hand') {
        b.x = p.X + 10; b.z = p.Z + 1; b.h = 92; if (m.wait > 0 || (m.set || 0) < m.cast.length) return; const dog = pet(S, m.n % 2 ? ['saga', 'dog'] : ['dog', 'saga']) || pet(S, ['pup']); if (!dog) { m.wait = 2; return; }
        // Where there is room: to the left, to the right
        let to = null; for (let i = 0; i < 14 && !to; i++) { const X = clamp(p.X + m.side * (130 + R() * 230), -K.HALF + 60, K.HALF - 60), Z = clamp(p.Z + (R() - 0.6) * 130, 90, K.DEEP - 20); if (K.free(S, X, Z, 8, dog)) to = [X, Z]; else if (i === 6) m.side = -m.side; } if (!to) { m.wait = 2; return; }
        m.n++; m.side = -m.side; K.face(m, p, to[0] > p.X ? 'right' : 'left'); p.A.pose('cheering', { seconds: 0.25, then: [0.7, 'standing'] }); K.say(S, p.who, m.n === 1 ? '¡Ve por ella!' : ['¡Dale!', '¡Atrápala!', '¡Corre!'][m.n % 3], 1.5); S.sound('flip', { x }); m.state = 'air'; m.t0 = m.t; m.from = { x: b.x, z: b.z, h: 110 }; m.to = to; m.long = 1.15; m.dog = dog; dog.eager = true; K.wakePet(S, dog, { key: 'watch', x: to[0], z: to[1], h: 0, pose: 'happy', base: to[1], order: null, look: null, long: 20 }); dog.eager = true;
      } else if (m.state === 'air') { const v = (m.t - m.t0) / m.long; if (v < 1) { b.x = lerp(m.from.x, m.to[0], v); b.z = lerp(m.from.z, m.to[1], v); b.h = lerp(m.from.h, 18, v) + Math.sin(v * Math.PI) * 120; } else { const w = v - 1; b.x = m.to[0]; b.z = m.to[1]; b.h = 18 + Math.abs(Math.sin(w * 5)) * 46 * Math.exp(-w * 2.2); if (w > 0.02 && !m.thud) { m.thud = 1; S.sound('hop', { x }); } }
        if (there(m.dog, 'watch') && Math.hypot(m.dog.A.X - m.to[0], m.dog.A.Z - m.to[1]) < 8) { m.state = 'back'; m.thud = 0; const X = clamp(p.X + (m.dog.A.X > p.X ? 62 : -62), -K.HALF + 50, K.HALF - 50), Z = Math.min(K.DEEP - 12, p.Z + 12); S.sound('bark', { x, power: 0.6 }); K.say(S, m.dog.kind, '¡Guau!', 1.2); const to = K.free(S, X, Z, 0, m.dog) ? [X, Z] : [p.X, Math.min(K.DEEP - 8, p.Z + 34)]; m.home = to; later(S, u, m, 0.7, () => { m.dog.eager = true; K.wakePet(S, m.dog, { key: 'watch', x: to[0], z: to[1], h: 0, pose: 'sitting', base: to[1], order: null, look: to[0] > p.X ? 'left' : 'right', long: 16 }); m.dog.eager = true; }); }
        else if (m.t - m.t0 > 13) { m.state = 'hand'; m.wait = 1; } }
      else if (m.state === 'back') { const h = m.dog.A, s = h.facing === 'left' ? -1 : h.facing === 'right' ? 1 : 0; b.x = h.X + s * 34; b.z = h.Z + 3; b.h = 30 + (m.dog.mode === 'walk' ? 3 * Math.abs(Math.sin(m.t * 9)) : 0); if (there(m.dog, 'watch') && Math.hypot(h.X - m.home[0], h.Z - m.home[1]) < 8) { m.state = 'hand'; m.wait = 2.2; const a = h.anchor('head'); K.love(S, a.x, a.y - 1, 4); h.pose('happy', { then: [1.6, 'sitting'] }); if (two(m)) m.w = m.w === m.he ? m.she : m.he; K.pose(m, m.w, 'picking-up', { seconds: 0.5, then: [0.6, 'standing'] }); if (m.n % 2 === 0) giggles(S, m, x); } else if (m.t - m.t0 > 26) { m.state = 'hand'; m.wait = 1; } }
      K.every(m, 'crowd', dt, 5, 9, () => K.gather(S, ['cat', 'luna'], [[m.cast[0].X - 90, m.cast[0].Z - 20, 'right']], { long: 24 }));
    },
    front(K, fb, S, u, m, p) { if (p !== m.cast[m.cast.length - 1] || m.over) return; const b = m.ball, q = K.at(S, b.x, b.h, b.z), k = Math.round(m.state === 'air' ? m.t * 6 : 0) % 4; if (b.h < 60) { const g = K.at(S, b.x, 0, b.z), i = Math.round(g.y) * fb.cols + Math.round(g.x); for (let d = -2; d <= 2; d++) if (fb.inside(Math.round(g.x) + d, Math.round(g.y))) fb.back(i + d, 0.05, 0.08, 0.1, 0.3); } K.put(fb, S, 'ball' + k, (c, w, h) => { c.translate(w / 2, h / 2); c.rotate(k * Math.PI / 2); c.translate(-w / 2, -h / 2); art('ball-beach')(c, w, h, {}); }, 32, 32, q.x, q.y, q.s, K.light(S, b.x, 40, b.z, 0.7)); },
    end(K, S, u, m) { give(K, S, m); }
  });

  /* ---------- The evening from the terrace ----------
     The day goes by in half a minute, and afterwards it is the real hour again. */

  M.define('sunset', {
    calm: true,
    begin(K, S, u, m) { const A = K.body(S, u), h = S.hour(); if (!S.tiny) { S.dusk = { h: m.fast ? Math.max(h, 18.2) : h, to: 18.3, v: Math.max(0.5, (18.3 - h) / 4) }; if (h > 18.3) S.dusk.to = h; } K.pose(m, A, u.who ? 'standing' : 'arm-around', { look: 'out' }); A.face('away', m.fast ? 0 : 0.6); },
    tick(K, S, u, m, dt) {
      const A = K.body(S, u), R = S.rand, x = K.across(S, u.place.x, u.place.z), P = u.place; if (S.dusk && !S.dusk.end && m.t > 5) { S.dusk.to = 20.35; S.dusk.v = 0.072; }
      K.every(m, 'breeze', dt, 5, 8, () => { S.sound('breeze', { x: R() }); for (let i = 0; i < 6; i++) K.mote(S, { x: R() * S.cols * 0.5, y: S.rows * (0.2 + R() * 0.4), vx: 9 + R() * 8, vy: 0.6 + R(), life: 4, wait: R() * 2, g: K.GL['•'] || K.GL['·'], c: R() < 0.5 ? [1, 0.7, 0.76] : [1, 0.86, 0.6], glow: 0.2, sway: 6 }); });
      if (m.t > 2) K.every(m, 'sit', dt, 3, 6, () => K.gather(S, null, [[P.x - 74, P.z + 12, 'away'], [P.x + 72, P.z + 14, 'away'], [P.x - 122, P.z + 22, 'away'], [P.x + 118, P.z + 26, 'away'], [P.x - 24, P.z + 44, 'away']], { long: 44 }));
      if (m.t > 5) K.every(m, 'small', dt, 4, 8, () => { if (A.busy) return; const r = Math.random(); if (u.who) A.pose('standing', { hands: [['side', 'eyes'], ['hips', 'hips'], u.who === 'he' ? ['nape', 'nape'] : ['tuck', 'side'], ['stretch', 'stretch']][r * 4 | 0], look: r < 0.5 ? 'out' : 'up', then: [2 + Math.random() * 2, ['standing', { look: 'out' }]] }); else if (r < 0.35) A.look('each'); else if (r < 0.6) A.pose('leaning-together', { look: 'out', seconds: 1.2, then: [4, ['arm-around', { look: 'out' }]] }); else if (r < 0.8) A.look('up'); else A.look('out'); });
      if (!u.who && m.t > 13 && !m.said) { m.said = 1; K.say(S, 'she', 'Qué bonito…', 2.6); later(S, u, m, 3, () => K.say(S, 'he', 'Sí. El cielo también.', 3)); later(S, u, m, 6, () => { A.pose('leaning-together', { look: 'out' }); const h = A.anchor('heads'); K.love(S, h.x, h.y - 2, 8); }); }
      if (u.who && m.t > 13 && !m.said) { m.said = 1; K.say(S, u.who, 'Ojalá no se acabe.', 2.8); }
    },
    end(K, S) { if (S.dusk) S.dusk.end = true; }
  });
  M.define('stars', {
    calm: true,
    begin(K, S, u, m) { const A = K.body(S, u); K.pose(m, A, u.who ? 'standing' : 'pointing', u.who ? { look: 'up' } : { who: 'he', at: { x: S.cols * 0.62, y: 6 } }); A.face('away', m.fast ? 0 : 0.6); },
    tick(K, S, u, m, dt) {
      const A = K.body(S, u), R = S.rand, P = u.place; K.every(m, 'fall', dt, 6, 11, () => { const x = S.cols * (0.1 + R() * 0.5), y = 2 + R() * 5; for (let i = 0; i < 9; i++) K.mote(S, { x: x - i * 1.6, y: y - i * 0.5, vx: 46, vy: 13, life: 0.9, wait: i * 0.025, g: K.GL[i ? '·' : '✦'] || K.GL['*'], c: [1, 0.97, 0.86], glow: 0.8 - i * 0.07, sway: 0 }); S.sound('twinkle', { x: 0.6 }); if (!m.wish) { m.wish = 1; later(S, u, m, 0.8, () => K.say(S, u.who || 'she', 'Pide un deseo.', 2.6)); if (!u.who) later(S, u, m, 4, () => { K.say(S, 'he', 'Ya se me cumplió.', 2.8); A.pose('arm-around', { look: 'up' }); const h = A.anchor('heads'); K.love(S, h.x, h.y - 2, 7); }); } });
      if (m.t > 3) K.every(m, 'sit', dt, 4, 8, () => K.gather(S, null, [[P.x - 78, P.z + 14, 'away'], [P.x + 76, P.z + 16, 'away'], [P.x - 126, P.z + 26, 'away']], { long: 34 })); K.every(m, 'breeze', dt, 7, 12, () => S.sound('breeze', { x: R() }));
    }
  });
  M.define('scope', {
    calm: true,
    begin(K, S, u, m) { m.T = K.thing(S, u); K.pose(m, u.A, 'working', { look: 'out' }); },
    tick(K, S, u, m, dt) {
      const T = m.T, R = S.rand, x = K.across(S, T.x, T.z), night = S.now.dark > 0.5, q = K.at(S, T.x - 30, T.it.h + 6, T.z); K.every(m, 'turn', dt, 3, 6, () => S.sound('piece', { x, power: 0.5 }));
      K.every(m, 'see', dt, 4, 7, () => { for (let i = 0; i < 6; i++) K.mote(S, { x: q.x + (R() - 0.5) * 9, y: q.y - R() * 3, vx: -1 + R() * 2, vy: -1.6, life: 2, wait: i * 0.12, g: K.GL[night ? '✦' : '♪'] || K.GL['*'], c: night ? [1, 0.95, 0.75] : [0.7, 0.9, 1], glow: 0.6 }); S.sound(night ? 'twinkle' : 'chirp', { x }); });
      if (m.t > 8 && !m.said) { m.said = 1; K.say(S, u.who, night ? '¡Ahí está nuestra estrella!' : '¡Un pajarito azul!', 2.8); u.A.pose('cheering', { then: [1.6, ['working', { look: 'out' }]] }); }
      if (m.t > 3) K.every(m, 'cat', dt, 6, 10, () => K.gather(S, ['luna', 'cat'], [[T.x - 66, T.z + 30, 'away'], [u.place.x + 60, u.place.z + 22, 'left']], { long: 24 }));
    }
  });

  /* ---------- Drawing ---------- */

  D.sheet = n => (c, w, h) => {
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,90,80,.35)'; c.lineWidth = 1.4; c.strokeRect(0.7, 0.7, w - 1.4, h - 1.4); c.lineCap = c.lineJoin = 'round'; c.lineWidth = 3.4;
    if (n === 0) { c.fillStyle = '#e8476a'; c.beginPath(); c.moveTo(w / 2, h * 0.84); c.bezierCurveTo(w * 0.02, h * 0.46, w * 0.24, h * 0.08, w / 2, h * 0.34); c.bezierCurveTo(w * 0.76, h * 0.08, w * 0.98, h * 0.46, w / 2, h * 0.84); c.fill(); }
    else if (n === 1) { c.fillStyle = '#e8a04a'; c.beginPath(); c.ellipse(w * 0.5, h * 0.6, w * 0.27, h * 0.25, 0, 0, 7); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w * (0.5 + s * 0.27), h * 0.52); c.lineTo(w * (0.5 + s * 0.24), h * 0.16); c.lineTo(w * (0.5 + s * 0.05), h * 0.38); c.fill(); } c.fillStyle = '#3a2430'; for (const s of [-1, 1]) c.fillRect(w * (0.5 + s * 0.12) - 1.6, h * 0.54, 3.4, 4); c.fillRect(w * 0.47, h * 0.66, w * 0.07, 3); }
    else { c.fillStyle = '#ffcf5a'; c.beginPath(); c.arc(w * 0.8, h * 0.2, w * 0.11, 0, 7); c.fill(); c.fillStyle = '#8fc46a'; c.fillRect(2, h * 0.78, w - 4, h * 0.2); c.fillStyle = '#f3dfb8'; c.fillRect(w * 0.24, h * 0.46, w * 0.42, h * 0.34); c.fillStyle = '#cf6f4a'; c.beginPath(); c.moveTo(w * 0.16, h * 0.48); c.lineTo(w * 0.45, h * 0.2); c.lineTo(w * 0.74, h * 0.48); c.fill(); c.fillStyle = '#5a7ab0'; c.fillRect(w * 0.4, h * 0.56, w * 0.12, h * 0.24); }
  };
  D.plane = (c, w, h) => { c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(w, h * 0.36); c.lineTo(0, 0); c.lineTo(w * 0.24, h * 0.5); c.fill(); c.fillStyle = '#c4d4e8'; c.beginPath(); c.moveTo(w, h * 0.36); c.lineTo(w * 0.24, h * 0.5); c.lineTo(w * 0.36, h); c.fill(); };
  M.define('draw', {
    cast: true, calm: true,
    begin(K, S, u, m) { const p = m.cast[0]; m.T = K.thing(S, u); m.n = S.rand() * 3 | 0; m.side = S.rand() < 0.5 ? 1 : -1; K.turn(m, p, m.side * 2.35, 0.6); K.pose(m, p, 'standing', { hands: ['work', 'work'], look: 'down', fwd: 0.24 }); K.wait(m, p, 0.7, () => { p.free = true; }); },
    tick(K, S, u, m, dt) {
      if (m.over) return; const p = m.cast[0], d = m.side, bend = (hands, o) => p.A.pose('standing', Object.assign({ hands, look: 'down', fwd: 0.24, seconds: K.tempo(p, 0.5) }, o)), near = d > 0 ? ['work', 'out'] : ['out', 'work'];
      if (!m.show) WOL.Moments.busy(K, S, u, m, p, {
        draw: [6, next => { bend(['work', 'work'], { fwd: 0.22 + Math.random() * 0.14 }); K.wait(m, p, 0.3, () => { p.A.busyness = 0.7 + Math.random() * 0.5; K.wait(m, p, 1.8 + Math.random() * 2, () => { p.A.busyness = 0; next(); }); }); }],
        colour: [2.4, next => { bend(near, { fwd: 0.32 }); K.wait(m, p, 0.7, () => { S.sound('pen', { x: K.across(S, p.X, p.Z), power: 0.6 }); bend(['work', 'work']); K.wait(m, p, 0.4, next); }); }],
        // Blows the crumbs off the paper
        blow: [1.3, next => { bend(['work', 'mouth'], { fwd: 0.44 }); K.wait(m, p, 0.6, () => { const h = p.A.anchor('heads'); for (let i = 0; i < 7; i++) K.mote(S, { x: h.x - d * -2, y: h.y + 3, vx: d * (3 + Math.random() * 6), vy: 1 - Math.random() * 3, life: 0.9, g: K.GL['·'], c: [1, 0.8 - Math.random() * 0.4, 0.6 + Math.random() * 0.4], glow: 0.3 }); K.wait(m, p, 0.5, next); }); }],
        tilt: [1.6, next => { bend(['hips', 'work'], { fwd: 0.02, head: 0.5 * d }); K.wait(m, p, 1.5, next); }],
        out: [1.2, next => { K.turn(m, p, Math.PI, 0.5); bend(p.who === 'he' ? ['side', 'nape'] : ['tuck', 'side'], { fwd: 0, look: 'out' }); K.wait(m, p, 1.9, () => { m.side = Math.random() < 0.5 ? 1 : -1; K.turn(m, p, m.side * 2.35, 0.6); K.wait(m, p, 0.3, next); }); }]
      });
      const A = u.A, T = m.T, R = S.rand, x = K.across(S, T.x, T.z); if (!m.show) { K.every(m, 'pen', dt, 0.9, 1.8, () => S.sound('pen', { x })); K.every(m, 'dust', dt, 1.2, 2.4, () => { const q = K.at(S, T.x + (R() - 0.5) * 60, T.it.h + 4, T.z); K.mote(S, { x: q.x, y: q.y, vy: -1.4, vx: (R() - 0.5) * 2, life: 1.1, g: K.GL['·'], c: [[1, 0.5, 0.6], [0.5, 0.8, 1], [1, 0.85, 0.4], [0.6, 0.9, 0.5]][R() * 4 | 0], glow: 0.4 }); }); }
      if (m.t > 4) K.every(m, 'near', dt, 5, 9, () => K.gather(S, ['luna', 'cat', 'pup'], [[u.place.x + 66, u.place.z + 22, 'left'], [u.place.x - 68, u.place.z + 26, 'right']], { long: 26 }));
      if (m.t > 13 && !m.show) { m.show = 0.01; A.busyness = undefined; p.free = false; p.slide = null; K.turn(m, p, 0, 0.6); A.pose('offering', { look: 'out' }); S.sound('page', { x }); const one = [u.who === 'he' ? 'dog' : 'cat'].concat(WOL.Pack.list()).find(WOL.Pack.has), who = one && CHARACTERS[one].name; K.say(S, u.who, ['Es para ti.', !who ? 'Somos tú y yo. Creo.' : u.who === 'he' ? 'Es ' + who + '. Creo.' : 'Es ' + who + '. ¿A que sí?', 'Nuestra casita.'][m.n], 3); const h = A.anchor('heads'); later(S, u, m, 1, () => K.love(S, h.x, h.y - 2, 4)); }
      if (m.show && m.show < 9) { m.show += dt; if (m.show > 5.4 && !m.fold) { m.fold = 1; S.sound('page', { x }); A.pose('cheering', { seconds: 0.3, then: [0.8, 'standing'] }); const dir = A.X > 0 ? -1 : 1, to = clamp(A.X + dir * 300, -K.HALF + 60, K.HALF - 60), z = clamp(A.Z + 90, 90, K.DEEP - 20); m.plane = { x0: A.X, z0: A.Z + 4, x1: to, z1: z, t: 0, dir }; const c = pet(S, ['cat', 'luna', 'pup']); if (c) { c.eager = true; K.wakePet(S, c, { key: 'watch', x: to, z, h: 0, pose: 'playing', base: z, order: null, look: null, long: 12 }); c.eager = true; } later(S, u, m, 3.2, () => { A.laugh(2); m.show = 99; m.n = (m.n + 1) % 3; A.face('away', 0.5); A.pose('working', { look: 'down' }); }); } }
      if (m.plane) m.plane.t += dt;
    },
    front(K, fb, S, u, m) {
      const A = u.A, s = S.P.s(A.Z); if (m.show && !m.fold) { const h = A.anchor('hands'); K.put(fb, S, 'sheet' + m.n, D.sheet(m.n), 48, 40, h.x, h.y - 6 * s, s, K.light(S, A.X, 100, A.Z, 0.8), smooth(0, 0.5, m.show)); }
      const p = m.plane; if (p && p.t < 9) { const v = Math.min(1, p.t / 2.6), e = v * (2 - v) * 0.4 + v * 0.6, q = K.at(S, lerp(p.x0, p.x1, e), lerp(112, 3, v * v) + Math.sin(v * 9) * 12 * (1 - v), lerp(p.z0, p.z1, e)); K.put(fb, S, 'plane' + p.dir, (c, w, h) => { if (p.dir < 0) { c.translate(w, 0); c.scale(-1, 1); } D.plane(c, w, h); }, 30, 16, q.x, q.y, q.s, K.light(S, p.x1, 60, p.z1, 0.8), smooth(9, 8, p.t)); }
    },
    end(K, S, u) { u.A.busyness = undefined; }
  });

  /* ---------- Up in the tree ---------- */

  M.define('nest', {
    calm: true,
    begin(K, S, u, m) { const A = K.body(S, u), T = m.T = K.thing(S, u); K.pose(m, A, u.who ? 'sitting' : 'arm-around', { sit: true, look: 'out' }); A.face('away', m.fast ? 0 : 0.7); if (!m.fast) S.sound('leaves', { x: K.across(S, T.x, T.z) });
      // Luna knew it before them
      K.perch(S, 'luna', { key: T.key + '-end', x: T.x + 68, z: T.z + 1, h: 38, order: T.z + 4, base: T.z + 30, pose: 'sitting', look: 'away', long: 60 }); },
    tick(K, S, u, m, dt) {
      const A = K.body(S, u), T = m.T, R = S.rand, L = near(S, 'rope-ladder'), V = K.WINDOW; K.every(m, 'leaves', dt, 4, 7, () => { S.sound('leaves', { x: R() }); for (let i = 0; i < 5; i++) { const q = K.at(S, V.x + (R() - 0.5) * V.half * 2, V.y1 - 6, 4); K.mote(S, { x: q.x, y: q.y, vx: 1 + R() * 2, vy: 2 + R(), life: 3, wait: R(), g: K.GL['•'] || K.GL['·'], c: R() < 0.6 ? [0.58, 0.82, 0.38] : [0.96, 0.84, 0.42], glow: 0.1, sway: 7 }); } });
      // The big ones cannot climb. They say so
      if (m.t > 5) K.every(m, 'below', dt, 9, 14, () => { if (!['dog', 'saga'].some(WOL.Pack.has)) return; const x = L ? L.x : -90, z = L ? L.z + 12 : 200; S.sound('bark', { x: K.across(S, x, z), power: 0.35 }); const q = K.at(S, x, 16, z); (S.says = S.says || []).push({ unit: 'dog', text: R() < 0.5 ? '¡Guau! (abajo)' : '¿Guau?', left: 2.2, at: { x: q.x, y: q.y } }); if (!A.busy && R() < 0.6) { A.laugh(1.8); S.sound('giggle', { x: 0.5, she: u.who !== 'he' }); } });
      if (!u.who) K.every(m, 'love', dt, 8, 13, () => { const h = A.anchor('heads'); K.love(S, h.x, h.y - 2, 5); }); K.every(m, 'bird', dt, 6, 10, () => S.sound('chirp', { x: R() }));
      if (m.t > 8 && !m.said) { m.said = 1; K.say(S, u.who || 'he', u.who ? 'Desde aquí se ve todo.' : 'Aquí nadie nos encuentra.', 2.8); }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
