/* ========================================
   MANNERS: what the two of them do with their hands in the kitchen, at the
   wash basin and at the table. Written with the tools of js/themes/moments.js.

   Nobody just stands there. Each of them has a list of small acts for every
   activity, takes one after the other, never the same one twice in a row, and
   he does it differently from her:

     busy(K, S, u, m, p, { name: [weight, next => ...], ... })
         begins the next act of puppet p as soon as the last one is over
     K.wait(m, p, seconds, then)      a pause, a little different every time
     K.turn(m, p, angle, seconds)     any angle: 0 looks at us, + to the right,
                                      PI away. 2.1: from the side, half away
     p.hold = { name, draw, w, h, up, hand }
         what they carry. It moves with their hands and lies behind them while
         they look away from us. cabin.js draws it in drawPuppet
   Things on a table belong to the table: `layers`, sorted by depth.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp, lerp, damp, smooth, Noise } = WOL, M = WOL.Moments, K = M.tools, D = M.D, PI = Math.PI, R = Math.random;
  const two = m => m.cast.length > 1, isCat = k => CHARACTERS[k].kind === 'cat', other = (m, p) => m.cast.find(q => q !== p);

  K.wait = (m, p, s, then) => K.slide(m, p, {}, K.tempo(p, s), then);
  K.turn = (m, p, angle, s) => { p.A.turn(angle, m.fast ? 0 : s === undefined ? 0.6 : s); };
  // Hands in the order of the picture, whichever way they look
  const stand = (m, p, o) => p.A.pose('standing', Object.assign({ seconds: m.fast ? 0 : K.tempo(p, 0.55), look: 'down' }, o));
  const drop = p => { p.A.grab(0, null); p.A.grab(1, null); };
  const calm = p => { p.A.busyness = undefined; p.A.scrub = 0; drop(p); };
  function busy(K, S, u, m, p, list) {
    if (!p.free || m.over || p.way || p.slide) return; let sum = 0; const all = Object.keys(list).filter(n => list[n][0] > 0), names = all.length > 2 ? all.filter(n => n !== p.last) : all; for (const n of names) sum += list[n][0];
    let r = R() * sum, name = names[0]; for (const n of names) if ((r -= list[n][0]) <= 0) { name = n; break; }
    p.free = false; p.last = name; list[name][1](() => { p.free = true; });
  }
  M.busy = busy;
  // Somebody asked for them: no time to clear the table
  const hurried = (S, u) => !!(u.order || u.away || u.told > S.t || u.off || u.hurry);
  const headOf = p => p.A.joint_('head', {}), pick = l => l[R() * l.length | 0];

  /* ---------- What they do when they do nothing ----------
     He: hands on the hips, a scratch at the neck, a long stretch, arms crossed.
     She: tucks her hair away, sways, looks at the ceiling, hugs her knees.
     [hands, look, bow, seconds, how often, turn] */

  const IDLE = {
    he: { up: [[['hips', 'hips'], 'out', -0.03, 2.4, 2], [['side', 'nape'], 'down', 0, 1.8, 2], [['stretch', 'stretch'], 'up', -0.08, 1.5, 1], [['crossed', 'crossed'], 'out', 0, 3.6, 2], [['side', 'mouth'], 'up', 0, 2, 1.2], [['side', 'side'], 'out', 0, 1.6, 2, 0.7], [['side', 'belly'], 'down', 0.04, 1.5, 0.6]],
      down: [[['nape', 'nape'], 'up', -0.16, 3.4, 2], [['knees', 'knees'], 'down', 0.3, 2.6, 2], [['lap', 'cheek'], 'out', 0.12, 3, 1.4], [['crossed', 'crossed'], 'out', -0.06, 3, 1.2], [['stretch', 'stretch'], 'up', -0.1, 1.5, 1]] },
    she: { up: [[['side', 'tuck'], 'out', 0, 1.7, 2.4], [['tuck', 'tuck'], 'up', -0.04, 1.8, 1], [['side', 'hips'], 'out', 0, 2.2, 1.6], [['belly', 'belly'], 'up', 0, 2.4, 1.2], [['side', 'cheek'], 'up', 0.02, 2.2, 1.4], [['stretch', 'stretch'], 'up', -0.07, 1.4, 0.9], [['side', 'side'], 'out', 0, 1.5, 2, 0.8]],
      down: [[['lap', 'tuck'], 'out', 0, 1.7, 2], [['cheek', 'cheek'], 'out', 0.24, 3.2, 1.6], [['lap', 'cheek'], 'up', 0.1, 3, 1.6], [['knees', 'knees'], 'out', 0.26, 2.8, 1.4], [['stretch', 'stretch'], 'up', -0.08, 1.4, 1], [['edge', 'edge'], 'up', -0.1, 2.4, 1.2]] }
  };
  M.fidget = (S, o) => {
    const A = o.A, sit = !!A.sits, list = IDLE[o.who][sit ? 'down' : 'up'].filter(n => n !== o.did && !(A.facing === 'away' && n[5])); let r = R() * list.reduce((t, n) => t + n[4], 0), g = list[0]; for (const n of list) if ((r -= n[4]) <= 0) { g = n; break; }
    o.did = g; const flip = R() < 0.5, name = sit ? 'sitting' : 'standing', back = { sit, look: 'out', seconds: 0.6 + R() * 0.4 }; A.pose(name, { sit, seconds: 0.6 + R() * 0.45, hands: flip ? [g[0][1], g[0][0]] : g[0], look: g[1], fwd: g[2], then: [g[3] * (0.7 + R() * 0.7), [name, back]] });
    if (g[5]) { const at = A.base, d = g[5] * (flip ? -1 : 1); A.turn(at + d, 0.7); S.after.push([1.6 + R(), () => { if (o.A === A && o.mode === 'stay' && !A.sits && A.name === 'standing') A.turn(at, 0.7); }]); }
  };

  // With a book or a cup in their hands. [look, bow, head, seconds, how often, what else]
  const SAVOUR = {
    book: [['down', 0.06, 0, 1.2, 3, 'page'], ['down', 0.17, 0.12, 3, 1.6], ['out', 0, 0.5, 2.2, 1.6], ['up', -0.06, -0.2, 2.4, 1.2], ['down', 0.02, 0.1, 1.6, 1.2, 'laugh'], ['down', -0.09, -0.12, 3.4, 1.2]],
    mug: [['down', 0.12, 0, 1.7, 2, 'blow'], ['out', 0, 0.5, 2.6, 2], ['up', -0.05, -0.15, 2, 1.4, 'ah'], ['out', -0.08, -0.45, 3, 1.4], ['down', 0.03, 0.2, 2.4, 1]]
  };
  M.savour = (S, o) => {
    const A = o.A, kind = o.want.book ? 'book' : 'mug', name = A.name, flip = R() < 0.5 ? -1 : 1, list = SAVOUR[kind].filter(n => n !== o.did); let r = R() * list.reduce((t, n) => t + n[4], 0), g = list[0]; for (const n of list) if ((r -= n[4]) <= 0) { g = n; break; }
    o.did = g; const x = K.across ? K.across(S, A.X, A.Z) : 0.5, slow = () => 0.6 + R() * 0.5, KK = M.kit(), h = A.anchor('heads');
    A.pose(name, { sit: true, seconds: slow(), look: g[0], fwd: g[1], head: g[2] * flip, then: [g[3] * (0.7 + R() * 0.7), [name, { sit: true, seconds: slow(), look: kind === 'book' ? 'down' : 'out', head: (R() - 0.5) * 0.2 }]] });
    if (g[5] === 'page') S.sound('page', { x }); else if (g[5] === 'laugh') A.laugh(1.3);
    else if (g[5] === 'blow') for (let i = 0; i < 5; i++) KK.mote(S, { x: h.x + flip * (1 + R()), y: h.y + 3, vx: flip * (2 + R() * 3), vy: -0.6 - R(), life: 1.2, wait: 0.7 + R() * 0.5, g: K.GL['~'] || K.GL['·'], c: [0.94, 0.95, 1], glow: 0.2 });
    else if (g[5] === 'ah') KK.mote(S, { x: h.x + flip * 3, y: h.y - 1, vx: flip, vy: -1.2, life: 1.5, wait: 0.8, g: K.GL['♪'] || K.GL['·'], c: [1, 0.8, 0.7], glow: 0.3 });
  };

  /* ---------- Small drawings, in cm ---------- */

  D.bowl = (c, w, h) => { c.fillStyle = '#5f9fb8'; c.beginPath(); c.moveTo(0, h * 0.3); c.lineTo(w, h * 0.3); c.quadraticCurveTo(w * 0.92, h, w * 0.6, h); c.lineTo(w * 0.4, h); c.quadraticCurveTo(w * 0.08, h, 0, h * 0.3); c.fill(); c.fillStyle = '#8fc8dc'; c.fillRect(w * 0.1, h * 0.36, w * 0.2, h * 0.3); c.fillStyle = '#ffe9b4'; c.beginPath(); c.ellipse(w / 2, h * 0.3, w * 0.46, h * 0.2, 0, 0, 7); c.fill(); };
  D.dish = (c, w, h) => { c.fillStyle = '#8197b4'; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.49, h * 0.49, 0, 0, 7); c.fill(); c.fillStyle = '#c9d6e6'; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.43, h * 0.43, 0, 0, 7); c.fill(); c.strokeStyle = '#5f8fc0'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.27, h * 0.27, 0, 0, 7); c.stroke(); };
  D.panL = (c, w, h) => { c.translate(w, 0); c.scale(-1, 1); D.pan(c, w, h); };
  const FOOD = {
    sandwich(c, w, h) { c.fillStyle = '#c98a48'; c.beginPath(); c.roundRect(0, h * 0.06, w, h * 0.36, 4); c.fill(); c.fillStyle = '#f0c07c'; c.fillRect(w * 0.06, h * 0.08, w * 0.88, h * 0.14); c.fillStyle = '#7fc25e'; c.fillRect(0, h * 0.42, w, h * 0.14); c.fillStyle = '#e8574f'; c.fillRect(w * 0.06, h * 0.54, w * 0.88, h * 0.12); c.fillStyle = '#e6ad66'; c.beginPath(); c.roundRect(0, h * 0.66, w, h * 0.3, 3); c.fill(); },
    cake(c, w, h) { c.fillStyle = '#8a4a34'; c.beginPath(); c.moveTo(0, h * 0.4); c.lineTo(w, h * 0.3); c.lineTo(w, h); c.lineTo(0, h); c.fill(); c.fillStyle = '#fff0e4'; c.fillRect(0, h * 0.58, w, h * 0.12); c.fillStyle = '#ff9db4'; c.beginPath(); c.moveTo(0, h * 0.4); c.lineTo(w, h * 0.24); c.lineTo(w, h * 0.46); c.lineTo(0, h * 0.56); c.fill(); c.fillStyle = '#e23c50'; c.beginPath(); c.arc(w * 0.72, h * 0.18, h * 0.16, 0, 7); c.fill(); },
    apple(c, w, h) { c.fillStyle = '#d93c46'; c.beginPath(); c.arc(w * 0.36, h * 0.58, w * 0.33, 0, 7); c.arc(w * 0.64, h * 0.58, w * 0.33, 0, 7); c.fill(); c.fillStyle = '#ff9a90'; c.beginPath(); c.arc(w * 0.3, h * 0.46, w * 0.1, 0, 7); c.fill(); c.fillStyle = '#6a4a2c'; c.fillRect(w * 0.47, 0, w * 0.08, h * 0.32); c.fillStyle = '#76b84e'; c.fillRect(w * 0.55, h * 0.08, w * 0.24, h * 0.12); }
  };
  // Spaghetti get fewer: 3 full, 0 only the plate
  const SUPPER = [0, 1, 2, 3].map(n => (c, w, h) => { c.fillStyle = '#b9c8dc'; c.beginPath(); c.ellipse(w / 2, h * 0.8, w * 0.49, h * 0.2, 0, 0, 7); c.fill(); c.fillStyle = '#f7fbff'; c.beginPath(); c.ellipse(w / 2, h * 0.74, w * 0.48, h * 0.19, 0, 0, 7); c.fill(); if (!n) { c.fillStyle = '#e8a08c'; c.fillRect(w * 0.36, h * 0.7, w * 0.2, h * 0.08); return; } c.strokeStyle = '#f2cf72'; c.lineWidth = 3; for (let i = 0; i < n + 1; i++) { c.beginPath(); c.ellipse(w / 2, h * (0.64 - i * 0.06), w * (0.14 + n * 0.06 - i * 0.05), h * 0.14, 0, 0, 7); c.stroke(); } if (n > 1) { c.fillStyle = '#d9484f'; c.beginPath(); c.ellipse(w / 2, h * (0.56 - n * 0.06), w * 0.13, h * 0.13, 0, 0, 7); c.fill(); } });

  /* ---------- Pancakes ----------
     The pan stands between them. One holds it and lets them fly, the other one
     whisks, sniffs, steals and gets in the way. */

  M.define('cook', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), f = m.f = T.flip ? -1 : 1, z = u.place.z; m.px = T.x + f * 24; m.flips = 0; m.pan = { h: 0, v: 0, to: 0 }; m.chef = two(m) ? R() < 0.5 ? m.he : m.she : m.cast[0]; m.side = two(m) ? m.chef.X <= other(m, m.chef).X ? -1 : 1 : -f;
      for (const p of m.cast) { const s = p === m.chef ? m.side : -m.side; p.s = s; p.home_ = [m.px + s * (p === m.chef ? 36 : 44), z]; K.go(m, p, p.home_[0], z, () => { K.turn(m, p, -s * 2.05, 0.6); p.free = true; if (p === m.chef) { this.hold(m, p); if (!m.fast) S.sound('pour', { x: K.across(S, T.x, 0) }); } else { p.hold = { name: 'bowl', draw: D.bowl, w: 25, h: 15 }; stand(m, p, { hands: ['work', 'work'] }); p.A.busyness = 1.2; } }); }
    },
    hold(m, p, o) { m.held = true; stand(m, p, Object.assign({ hands: p.s < 0 ? ['work', 'grab'] : ['grab', 'work'], fwd: 0.05 }, o)); p.A.busyness = 0.5; },
    tick(K, S, u, m, dt) {
      const T = m.T, x = K.across(S, T.x, T.z), d = this, P = m.pan, px = m.px; P.v += ((P.to - P.h) * 190 - P.v * 15) * dt; P.h += P.v * dt;
      if (!m.cast.some(p => p.free !== undefined)) return;
      // She sent them here: once they stand at the stove, the cookbook opens (js/game/kitchen/kitchen.js)
      if (u.place.play && !S.tiny) { if (!m.chef.free) return; m.wait = (m.wait || 0) + dt; u.left = Math.max(u.left, 24); if (m.wait > 0.5 && typeof Kitchen !== 'undefined' && Kitchen.seated() || m.wait > 12) u.place.play = false; return; }
      K.every(m, 'sizzle', dt, 1.6, 2.6, () => { S.sound('sizzle', { x }); const q = K.at(S, px, 104, T.z); K.steam(S, q.x, q.y, 3, 4); });
      if (m.t > 1.5 && !m.called) { m.called = true; WOL.Household.smell && WOL.Household.smell(S.cabin ? S.cabin.room : WOL.CabinRoom.where); }
      K.every(m, 'dogs', dt, 4, 8, () => K.gather(S, ['dog', 'saga', 'pup'], [[px + 100, u.place.z + 40, 'left'], [px - 100, u.place.z + 44, 'right'], [px + 130, u.place.z + 66, 'left'], [px - 20, u.place.z + 74, 'away']]));
      if (m.hat) { m.hat.t += dt; if (m.hat.t > 3.2) m.hat = null; }
      const C = m.chef, B = other(m, C), all = () => m.cast.forEach(p => p.A.laugh(1.8 + R()));
      // Done: the plate is shown around, and the first bite is not his or hers alone
      if (!m.done && m.t > 10 && u.left < 7 && C.free) {
        m.done = true; C.free = false; for (const p of m.cast) calm(p); m.held = false; C.hold = { name: 'plate', draw: D.plate, w: 34, h: 24, up: 4 }; C.A.busyness = 0; K.turn(m, C, B ? -C.s * 0.8 : -C.s * 0.25, 0.7); stand(m, C, { look: 'out', hands: ['work', 'work'] }); S.sound('cup', { x }); K.say(S, u.who || C.who, ['¡Listos!', '¡Salieron bien!', '¡A comer!'][R() * 3 | 0], 2.2);
        if (B) { B.free = false; B.hold = null; B.way = B.slide = null; K.turn(m, B, -B.s * 0.9, 0.6); stand(m, B, { look: 'out', hands: ['mouth', 'side'] }); K.wait(m, B, 1.4, () => { S.sound('munch', { x }); B.A.laugh(2); const h = headOf(B); K.love(S, h.x, h.y - 2, 5); stand(m, B, { look: 'up', hands: ['belly', 'side'] }); }); }
        else K.wait(m, C, 1.6, () => { C.A.laugh(1.8); });
        return;
      }
      if (m.done) return;
      const fly = next => {
        const n = ++m.flips, dog = S.pets.find(q => !isCat(q.kind) && q.mode === 'stay' && q.spot && q.spot.key === 'watch'), hat = n === 3 && R() < 0.5; stand(m, C, { seconds: 0.24, hands: C.s < 0 ? ['work', 'grab'] : ['grab', 'work'], fwd: 0.15, hip: 0.965 }); P.to = -7; C.A.busyness = 0;
        K.slide(m, C, {}, 0.28, () => {
          P.to = 15; S.sound('flip', { x }); stand(m, C, { seconds: 0.3, look: 'up', hands: C.s < 0 ? ['work', 'grab'] : ['grab', 'work'], fwd: -0.03 });
          const cake = { name: 'cake', draw: D.pancake, w: 26, high: 11, x: px, z: T.z + 3, h: 108, behind: true };
          if (hat) K.toss(m, Object.assign(cake, { behind: false, z: u.place.z + 2, vx: (C.X - px) / 1.15, vh: 390, life: 1.6, rest: C.who === 'he' ? 176 : 160, land: f => { f.gone = true; m.hat = { p: C, t: 0 }; all(); S.sound('hop', { x }); } }));
          else if (dog && n % 3 === 0) K.toss(m, Object.assign(cake, { behind: false, z: T.z + 20, vx: (dog.A.X - px) / 1.15, vh: 270, life: 1.5, rest: 14, land: f => { f.gone = true; dog.A.pose('jumping', { seconds: 0.2, then: [0.4, 'happy', 2, 'sitting'] }); S.sound('hop', { x: K.across(S, dog.A.X, dog.A.Z) }); const h = dog.A.anchor('head'); K.love(S, h.x, h.y - 1, 4); all(); } }));
          else K.toss(m, Object.assign(cake, { vh: 330 + R() * 90, life: 1.6, rest: 101, land: f => { f.gone = true; P.v = -60; m.plates = Math.min(3, (m.plates || 0) + 0.5); S.sound('sizzle', { x }); } }));
          K.slide(m, C, {}, 0.3, () => { P.to = 0; K.slide(m, C, {}, 1.05 + (hat ? 1.6 : 0), () => { d.hold(m, C); next(); }); });
        });
      };
      busy(K, S, u, m, C, {
        stir: [3, next => { d.hold(m, C); C.A.busyness = 1; K.wait(m, C, 1.8 + R() * 1.4, next); }],
        flip: [m.t > 2.5 ? 6 : 0, fly],
        taste: [1, next => { stand(m, C, { hands: C.s < 0 ? ['mouth', 'grab'] : ['grab', 'mouth'], look: 'out' }); K.wait(m, C, 0.9, () => { stand(m, C, { look: 'up', hands: C.s < 0 ? ['side', 'grab'] : ['grab', 'side'] }); S.sound('munch', { x }); K.wait(m, C, 0.7, next); }); }],
        warm: [0.7, next => { stand(m, C, { hands: C.s < 0 ? ['eyes', 'grab'] : ['grab', 'eyes'], look: 'out' }); K.wait(m, C, 0.8, next); }],
        look: [1, next => { K.turn(m, C, -C.s * 0.9, 0.5); C.A.look('out'); K.wait(m, C, 1.3, () => { K.turn(m, C, -C.s * 2.05, 0.6); K.wait(m, C, 0.5, next); }); }]
      });
      if (B) busy(K, S, u, m, B, {
        whisk: [4, next => { stand(m, B, { hands: ['work', 'work'] }); B.A.busyness = 1.5; K.wait(m, B, 2 + R() * 2, () => { if (R() < 0.5) { const h = B.A.joint_('hand0', {}); for (let i = 0; i < 9; i++) K.mote(S, { x: h.x + (R() - 0.5) * 6, y: h.y - R() * 2, vx: (R() - 0.5) * 6, vy: -1.4 + R() * 1.6, life: 0.9 + R() * 0.8, g: R() < 0.5 ? K.GL['·'] : K.GL['°'], c: [1, 0.98, 0.94], glow: 0.05 }); } next(); }); }],
        pour: [1.6, next => { K.go(m, B, m.px + B.s * 32, B.Z, () => { K.turn(m, B, -B.s * 2.05, 0.3); stand(m, B, { hands: ['work', 'work'], fwd: 0.2 }); B.A.busyness = 0.2; S.sound('pour', { x }); K.wait(m, B, 1, () => K.go(m, B, B.home_[0], B.Z, () => { K.turn(m, B, -B.s * 2.05, 0.3); stand(m, B, { hands: ['work', 'work'] }); next(); })); }); }],
        sniff: [1.2, next => { B.A.busyness = 0; stand(m, B, { hands: ['work', 'work'], fwd: 0.3, look: 'down' }); K.wait(m, B, 1.1, () => { stand(m, B, { hands: ['work', 'work'], look: 'up' }); const h = headOf(B); K.love(S, h.x, h.y - 2, 3); K.wait(m, B, 0.8, next); }); }],
        smile: [1.3, next => { K.turn(m, B, -B.s * 1.25, 0.5); B.A.look('out'); B.A.laugh(1.8); C.A.laugh(1.6); K.wait(m, B, 1.8, () => { K.turn(m, B, -B.s * 2.05, 0.5); next(); }); }],
        kiss: [m.kissed ? 0 : 0.9, next => { m.kissed = 1; const x0 = C.X - C.s * 27; K.go(m, B, x0, C.Z + 7, () => { K.turn(m, B, -B.s * 1.5, 0.35); stand(m, B, { hands: ['work', 'work'], look: B.who === 'she' ? 'up' : 'down', fwd: 0.16 }); K.wait(m, B, 0.6, () => { const h = headOf(C); K.love(S, h.x, h.y - 2, 6); S.sound('kiss', { x }); C.A.laugh(1.6); K.wait(m, B, 0.6, () => K.go(m, B, B.home_[0], B.home_[1], () => { K.turn(m, B, -B.s * 2.05, 0.4); stand(m, B, { hands: ['work', 'work'] }); next(); })); }); }); }]
      });
    },
    always(K, S, u, m) { const C = m.chef; if (m.held && !m.over) { const q = K.at(S, m.px + C.s * 19, 97 + m.pan.h * 0.8, m.T.z + 4); C.A.grab(C.s < 0 ? 1 : 0, q, -0.1); } },
    layers: (K, S, u, m) => [{ z: m.T.z + 3, draw: fb => {
      const T = m.T, c = K.light(S, T.x, 90, T.z + 20), q = K.at(S, m.px + m.side * 7, 95 + m.pan.h, T.z + 2); K.flying(fb, S, m, false);
      const f = m.fly.find(f => f.behind), left = m.side < 0; K.put(fb, S, left ? 'panL' : 'pan', left ? D.panL : D.pan, 44, 14, q.x, q.y, q.s, c);
      if (!f && !m.done && m.flips) { const k = K.at(S, m.px, 99 + m.pan.h, T.z + 2); K.put(fb, S, 'cake', D.pancake, 26, 11, k.x, k.y, k.s, c); }
    } }],
    front(K, fb, S, u, m, p) { if (p === m.cast[m.cast.length - 1]) K.flying(fb, S, m, true); if (m.hat && m.hat.p === p) { const h = p.A.anchor('top'), s = S.P.s(p.Z); K.put(fb, S, 'cake', D.pancake, 26, 11, h.x, h.y + 1 * s, s, K.light(S, p.X, 160, p.Z)); } },
    end(K, S, u, m) {
      m.held = false; for (const p of m.cast) { calm(p); p.hold = null; } if (m.t < 12) return; S.sound('cup', { x: K.across(S, m.T.x, 0) });
      // Whoever cooked alone sometimes carries it upstairs on a tray, for the other one
      const W = WOL.Household, bed = 'nieve/dormitorio', o = u.who === 'he' ? 'she' : 'he'; if (!u.who || hurried(S, u) || W.tray || !W.apart || S.rand() > 0.55 || typeof GameState === 'undefined' || !GameState.lock(bed).open) return;
      W.tray = u.who; if (W.where(o) !== bed) W.send(o, bed, 0); W.send(u.who, bed, 0);
    }
  });

  /* ---------- The dishes ----------
     The sink is between them. One washes and hands over, the other one dries,
     holds the plate against the light and puts it onto the pile. */

  M.define('wash', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), f = T.flip ? -1 : 1, z = u.place.z; m.bx = T.x + f * 40; m.sx = T.x - f * (two(m) ? 46 : 18); m.pile = 0; m.f = f; m.W = two(m) ? (m.he.X > m.she.X) === (f > 0) ? m.he : m.she : m.cast[0];
      for (const p of m.cast) { const s = p.s = p === m.W ? two(m) ? f : -f : -f; K.go(m, p, m.bx + s * (p === m.W ? 33 : 42), z, () => { K.turn(m, p, -s * 2.05, 0.6); p.free = true; stand(m, p, { hands: ['work', 'work'], fwd: p === m.W ? 0.14 : 0 }); p.A.busyness = p === m.W ? 1 : 0.2; }); }
    },
    tick(K, S, u, m, dt) {
      const x = K.across(S, m.T.x, 0), W = m.W, B = other(m, W), dish = { name: 'dish', draw: D.dish, w: 23, h: 23, up: 3 }, scrub = p => { stand(m, p, { hands: ['work', 'work'], fwd: 0.14 }); p.A.busyness = 1; }; if (W.free === undefined) return;
      K.every(m, 'water', dt, 1.5, 1.9, () => S.sound('water', { x, power: 0.5 }));
      K.every(m, 'foam', dt, 0.4, 0.9, () => { const h = K.at(S, m.bx, 98, m.T.z + 4); K.mote(S, { x: h.x + (R() - 0.5) * 6, y: h.y - 1, vx: (R() - 0.5) * 2, vy: -1.5 - R(), life: 1.6 + R(), g: R() < 0.5 ? K.GL.o : K.GL['°'], c: [0.86, 0.95, 1], glow: 0.2, sway: 3 }); });
      const pile = (p, next) => { K.turn(m, p, PI * (R() < 0.5 ? 1 : -1) * 0.92, 0.45); stand(m, p, { hands: ['work', 'work'], fwd: 0.22, look: 'down' }); K.wait(m, p, 0.6, () => { p.hold = null; m.pile = Math.min(5, m.pile + 1); S.sound('cup', { x }); K.turn(m, p, -p.s * 2.05, 0.45); K.wait(m, p, 0.4, next); }); };
      busy(K, S, u, m, W, {
        scrub: [3, next => { scrub(W); K.wait(m, W, 2 + R() * 1.6, next); }],
        plate: [m.want ? 0 : 5, next => {
          scrub(W); m.want = 1; K.wait(m, W, 1.2, () => {
            W.hold = dish; W.A.busyness = 0.3; stand(m, W, { hands: ['work', 'work'], look: 'down' }); S.sound('cup', { x });
            K.wait(m, W, 0.8, () => {
              if (!B) { m.want = 0; stand(m, W, { hands: ['work', 'work'], look: 'up' }); K.wait(m, W, 0.6, () => pile(W, next)); return; }
              const pass = () => { if (!B.free) { K.wait(m, W, 0.2, pass); return; } B.free = false; W.A.busyness = B.A.busyness = 0; K.turn(m, W, -W.s * 1.5, 0.4); K.turn(m, B, -B.s * 1.5, 0.4); stand(m, W, { hands: ['work', 'work'], fwd: 0.2, look: 'out' }); stand(m, B, { hands: ['work', 'work'], fwd: 0.2, look: 'out' });
              K.wait(m, W, 0.65, () => { W.hold = null; B.hold = dish; K.turn(m, W, -W.s * 2.05, 0.5); scrub(W); next(); stand(m, B, { hands: ['work', 'work'], look: 'down' }); B.A.busyness = 1.6;
                K.wait(m, B, 1.5 + R(), () => { B.A.busyness = 0; stand(m, B, { hands: ['work', 'work'], look: 'up', fwd: -0.04 }); const q = B.A.joint_('hand0', {}); K.mote(S, { x: q.x, y: q.y - 3, vx: 0, vy: 0, life: 0.7, g: K.GL['✦'], c: [1, 1, 0.94], glow: 0.7 }); K.wait(m, B, 0.6, () => pile(B, () => { B.free = true; m.want = 0; })); }); }); }; pass();
            });
          });
        }],
        splash: [B && B.free && m.t > 5 ? 1.4 : 0, next => { B.free = false; stand(m, W, { hands: W.s > 0 ? ['out', 'work'] : ['work', 'out'], look: 'out' }); W.A.laugh(2.2); S.sound('water', { x }); const h = headOf(B), a = K.at(S, m.bx, 100, m.T.z + 6); for (let i = 0; i < 14; i++) K.mote(S, { x: a.x + (R() - 0.5) * 4, y: a.y, vx: (h.x - a.x) * (0.8 + R() * 0.8), vy: -6 - R() * 7, life: 0.7, g: R() < 0.5 ? K.GL['·'] : K.GL['•'], c: [0.7, 0.9, 1], glow: 0.35 }); stand(m, B, { seconds: 0.25, hands: ['eyes', 'eyes'], fwd: -0.12, look: 'down' }); K.wait(m, B, 1, () => { stand(m, B, { hands: ['work', 'work'], look: 'out' }); B.A.laugh(1.8); K.wait(m, B, 1.2, () => { B.free = true; }); }); K.wait(m, W, 1.4, next); }],
        sigh: [0.8, next => { stand(m, W, { hands: W.s > 0 ? ['side', 'eyes'] : ['eyes', 'side'], look: 'up' }); K.wait(m, W, 0.9, next); }]
      });
      if (B && !(m.want && W.hold)) busy(K, S, u, m, B, {
        wait: [5, next => { B.A.busyness = 0.3; stand(m, B, { hands: ['work', 'work'], look: 'out' }); K.wait(m, B, 0.7, next); }],
        hum: [1, next => { stand(m, B, { hands: B.who === 'she' ? ['tuck', 'side'] : ['side', 'nape'], look: 'out' }); K.wait(m, B, 0.8, next); }]
      });
    },
    layers: (K, S, u, m) => [{ z: m.T.z + 3, draw: fb => { const c = K.light(S, m.sx, 90, m.T.z + 20); for (let i = 0; i < m.pile; i++) { const q = K.at(S, m.sx, 93 + i * 2.6, m.T.z + 4); K.put(fb, S, 'flat', (k, w, h) => { k.fillStyle = '#a9bdd6'; k.beginPath(); k.ellipse(w / 2, h * 0.62, w / 2, h * 0.36, 0, 0, 7); k.fill(); k.fillStyle = '#f8fbff'; k.beginPath(); k.ellipse(w / 2, h * 0.42, w / 2, h * 0.34, 0, 0, 7); k.fill(); }, 26, 6, q.x, q.y, q.s, c); } } }],
    end(K, S, u, m) { for (const p of m.cast) { calm(p); p.hold = null; } }
  });

  /* ---------- At the wash basin ---------- */

  M.define('freshen', {
    cast: true, calm: true,
    begin(K, S, u, m) { const T = m.T = K.thing(S, u), z = u.place.z; for (const p of m.cast) { const s = p.s = two(m) ? p.who === 'he' ? -1 : 1 : R() < 0.5 ? -1 : 1; p.home_ = [two(m) ? T.x + s * 33 : u.place.x, z]; K.go(m, p, p.home_[0], z, () => { K.turn(m, p, -s * 2.45, 0.6); p.free = true; stand(m, p, { hands: ['side', 'mouth'], look: 'out' }); }); } },
    tick(K, S, u, m, dt) {
      const x = K.across(S, m.T.x, 0); if (m.cast.every(p => p.free === undefined)) return; K.every(m, 'water', dt, 2.4, 4, () => S.sound('water', { x, power: 0.4 })); if (m.cast.some(p => p.A.scrub)) K.every(m, 'brush', dt, 0.5, 0.8, () => S.sound('brush', { x }));
      for (const p of m.cast) {
        const B = other(m, p), he = p.who === 'he', drops = n => { const h = headOf(p); for (let i = 0; i < n; i++) K.mote(S, { x: h.x + (R() - 0.5) * 5, y: h.y, vx: (R() - 0.5) * 7, vy: -2 + R() * 3, life: 0.6 + R() * 0.4, g: K.GL['·'], c: [0.76, 0.92, 1], glow: 0.3 }); };
        busy(K, S, u, m, p, {
          brush: [4, next => { stand(m, p, { hands: p.s < 0 ? ['side', 'mouth'] : ['mouth', 'side'], look: 'out' }); K.wait(m, p, 0.5, () => { p.A.scrub = he ? 1.3 : 1; K.wait(m, p, 2 + R() * 1.8, () => { p.A.scrub = 0; next(); }); }); }],
          rinse: [m.t > 4 ? 2 : 0, next => { stand(m, p, { hands: ['work', 'work'], fwd: 0.55, hip: 0.95 }); p.A.busyness = 0.2; S.sound('water', { x }); K.wait(m, p, 1, () => { stand(m, p, { hands: ['side', 'mouth'], look: 'up' }); K.wait(m, p, 0.7, next); }); }],
          splash: [m.t > 3 ? 1.6 : 0, next => { stand(m, p, { hands: ['work', 'work'], fwd: 0.5, hip: 0.95 }); K.wait(m, p, 0.7, () => { stand(m, p, { hands: ['eyes', 'eyes'], fwd: 0.4, hip: 0.96, seconds: 0.35 }); S.sound('water', { x }); drops(9); K.wait(m, p, 0.9, () => { stand(m, p, { hands: ['side', 'side'], look: 'up' }); K.wait(m, p, 0.6, next); }); }); }],
          hair: [1.6, next => { stand(m, p, { hands: he ? ['side', 'nape'] : ['tuck', 'tuck'], look: 'out' }); K.wait(m, p, he ? 0.9 : 1.6, next); }],
          foam: [B && B.free ? 1.4 : 0, next => { B.free = false; K.turn(m, p, -p.s * 1.4, 0.5); K.turn(m, B, -B.s * 1.4, 0.6); stand(m, p, { hands: ['side', 'hips'], look: 'out' }); p.beard = 1; K.wait(m, p, 0.9, () => { p.A.laugh(1.8); B.A.laugh(2.2); K.wait(m, B, 1.5, () => { K.turn(m, B, -B.s * 2.45, 0.5); B.free = true; }); K.wait(m, p, 1.5, () => { p.beard = 0; K.turn(m, p, -p.s * 2.45, 0.5); next(); }); }); }],
          bump: [B && B.free && m.t > 4 ? 1.2 : 0, next => { B.free = false; stand(m, p, { hands: ['side', 'side'], look: 'out', seconds: 0.3 }); K.slide(m, p, { x: p.home_[0] - p.s * 11 }, 0.28, () => { S.sound('hop', { x, power: 0.4 }); B.A.laugh(1.8); K.slide(m, B, { x: B.home_[0] + B.s * 8 }, 0.24, () => K.slide(m, B, { x: B.home_[0] }, 0.6, () => { B.free = true; })); K.slide(m, p, { x: p.home_[0] }, 0.6, () => { p.A.laugh(1.4); K.wait(m, p, 0.8, next); }); }); }]
        });
      }
    },
    front(K, fb, S, u, m, p) { if (!p.beard) return; const h = headOf(p), s = S.P.s(p.Z), g = -p.s; K.put(fb, S, 'foam-beard', (c, w, H) => { for (const [a, b, r] of [[0.25, 0.45, 0.24], [0.6, 0.4, 0.26], [0.45, 0.72, 0.24]]) { c.fillStyle = '#f4fbff'; c.beginPath(); c.arc(w * a, H * b, w * r, 0, 7); c.fill(); } }, 11, 9, h.x + g * 7 * s, h.y + 5 * s, s, K.light(S, p.X, 140, p.Z, 0.8)); },
    end(K, S, u, m) { for (const p of m.cast) { calm(p); p.beard = 0; } }
  });

  /* ---------- Something nice from the fridge ----------
     It opens, there is a long look into it, up, down, and then exactly what
     everybody knew it would be. */

  M.define('snack', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), p = m.cast[0], f = T.flip ? -1 : 1, x = K.across(S, T.x, 0); let s = f; if (!K.free(S, T.x + s * 50, u.place.z, 6)) s = -f; p.s = s; m.open = 0; m.what = Object.keys(FOOD)[R() * 3 | 0];
      const look = n => {
        const acts = [['hips', 'side', 'up', 0, 1], ['mouth', 'side', 'out', 0.06, 1], ['side', 'nape', 'down', 0.1, 1], ['knees', 'knees', 'down', 0.5, 0.88]], a = acts[n ? 3 : R() * 3 | 0]; stand(m, p, { hands: s > 0 ? [a[1], a[0]] : [a[0], a[1]], look: a[2], fwd: a[3], hip: a[4] });
        K.wait(m, p, 1.1 + R() * 0.6, () => { if (!n) { look(1); return; }
          m.reach = 1; stand(m, p, { hands: s > 0 ? ['grab', 'side'] : ['side', 'grab'], look: 'down', fwd: 0.3, hip: 0.94 }); K.wait(m, p, 0.7, () => { m.reach = 0; p.A.grab(0, null); p.A.grab(1, null); p.hold = { name: m.what, draw: FOOD[m.what], w: m.what === 'apple' ? 13 : 18, h: m.what === 'apple' ? 15 : 14, hand: s > 0 ? 0 : 1 }; stand(m, p, { hands: s > 0 ? ['hold', 'side'] : ['side', 'hold'], look: 'down' }); S.sound('cup', { x });
            // Shut it with the hip
            K.wait(m, p, 0.5, () => { K.turn(m, p, s * 0.5, 0.5); K.slide(m, p, { x: p.X - s * 9 }, 0.32, () => { this.shut(K, S, m); K.slide(m, p, { x: p.X + s * 16 }, 0.5, () => { p.free = true; }); }); }); }); });
      };
      if (m.fast) { K.go(m, p, T.x + s * 52, u.place.z, () => { K.turn(m, p, s * 0.5, 0); p.hold = { name: m.what, draw: FOOD[m.what], w: 17, h: 14, hand: s > 0 ? 0 : 1 }; p.free = true; }); return; }
      K.go(m, p, T.x + s * 50, u.place.z, () => { K.turn(m, p, -s * 2, 0.5); m.reach = 2; stand(m, p, { hands: s > 0 ? ['grab', 'side'] : ['side', 'grab'], look: 'out', fwd: 0.08 }); K.wait(m, p, 0.6, () => { if (m.over) return; m.open = 1; m.reach = 0; p.A.grab(0, null); p.A.grab(1, null); (S.bare || (S.bare = {}))[T.key] = 1; K.refresh(S); S.sound('fridge', { x }); look(0); }); });
    },
    shut(K, S, m) { if (!m.open) return; m.open = 0; if (S.bare) delete S.bare[m.T.key]; K.refresh(S); S.sound('fridge', { x: K.across(S, m.T.x, 0), power: 0.6 }); },
    always(K, S, u, m) { const p = m.cast[0]; if (m.reach && !m.over) p.A.grab(p.s > 0 ? 0 : 1, K.at(S, m.T.x + p.s * (m.reach > 1 ? 24 : 6), m.reach > 1 ? 108 : 84, m.T.z + 6), -0.08); },
    tick(K, S, u, m, dt) {
      const p = m.cast[0], x = K.across(S, m.T.x, 0), a = p.s > 0, hold = (one, o) => stand(m, p, Object.assign({ hands: a ? [one, 'side'] : ['side', one], look: 'out' }, o)); K.every(m, 'dogs', dt, 3, 6, () => K.gather(S, ['pup', 'saga', 'dog'], [[p.X + p.s * 58, u.place.z + 30, a ? 'left' : 'right'], [p.X + 20, u.place.z + 70, 'away']]));
      const dog = S.pets.find(q => !isCat(q.kind) && q.mode === 'stay' && q.spot && q.spot.key === 'watch');
      busy(K, S, u, m, p, {
        bite: [5, next => { hold('mouth'); K.wait(m, p, 0.7, () => { S.sound('munch', { x }); if (m.what !== 'apple') p.hold && (p.hold.w = Math.max(9, p.hold.w - 2)); hold('hold', { look: R() < 0.4 ? 'up' : 'out' }); K.wait(m, p, 0.9 + R(), next); }); }],
        savour: [1, next => { hold('hold', { look: 'up', hands: ['belly', 'hold'] }); const h = headOf(p); K.love(S, h.x, h.y - 2, 2); K.wait(m, p, 1.2, next); }],
        look: [1, next => { K.turn(m, p, (R() - 0.5) * 1.6, 0.6); K.wait(m, p, 1, next); }],
        share: [dog && !m.shared ? 4 : 0, next => { m.shared = 1; const s = dog.A.X > p.X ? 1 : -1; K.turn(m, p, s * 1.1, 0.5); stand(m, p, { hands: s > 0 ? ['side', 'open'] : ['open', 'side'], fwd: 0.6, hip: 0.84, look: 'down' }); K.wait(m, p, 1, () => { const h = dog.A.anchor('head'); K.love(S, h.x, h.y - 1, 4); S.sound('munch', { x }); if (!dog.A.busy) dog.A.pose('happy', { then: [2, 'sitting'] }); K.wait(m, p, 0.6, () => { hold('hold'); p.A.laugh(1.4); next(); }); }); }]
      });
    },
    // The light of the open door lies on whoever stands there and on the floor
    layers: (K, S, u, m) => m.open ? [{ z: m.T.z + 1, draw: fb => { const q = K.at(S, m.T.x, 100, m.T.z + 4), r = 40 * q.s, a = 1; for (let y = -Math.round(r / 1.3); y <= r / 1.1; y++) for (let x = -Math.round(r); x <= r; x++) { const c = Math.round(q.x + x), l = Math.round(q.y + y); if (!fb.inside(c, l)) continue; const d = Math.hypot(x, y * 1.4) / r; if (d < 1) fb.back(l * fb.cols + c, 1, 0.97, 0.84, 0.3 * (1 - d) * a); } } }] : [],
    end(K, S, u, m) { m.reach = 0; calm(m.cast[0]); this.shut(K, S, m); m.cast[0].hold = null; }
  });

  /* ---------- Dinner for two ----------
     They bring it themselves: a plate in the hands, round the table, down it
     goes, and only then they sit. Afterwards the plates go back the same way. */

  const chairAt = (S, T, x) => S.things.find(t => t.it.sit && t.it.w < 100 && t.layer === 'floor' && Math.abs(t.x - x) < 40 && Math.abs(t.z - T.z) < 40);
  const does = (S, d) => S.things.find(t => t.it.does === d && t.layer === 'floor');
  M.define('dinner', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u); m.lit = m.fast ? 1 : 0; m.at = 0; m.set = m.fast ? [1, 1] : [0, 0]; m.glass = m.fast ? [1, 1] : [0, 0]; m.full = [3, 3]; const D_ = m.far = Math.max(64, T.it.w / 2 + 27); m.plate = Math.max(21, D_ - 54); m.wine = m.plate > 30 ? m.plate - 20 : 7; m.pull = [0, 0]; m.out = [0, 0]; const r = WOL.Cooking && WOL.Cooking.dish(S); m.dish = r && r.id; m.portions = m.fast && !!r; K.shoo(S, m, [T.key].concat(S.things.filter(t => t.it.sit && t.layer === 'floor' && Math.abs(t.z - T.z) < 40 && Math.abs(t.x - T.x) < D_ + 43).map(t => t.key)));
      const wall = Math.max(...S.things.map(t => Math.abs(t.x))) + 20;
      m.cast.forEach((p, i) => {
        const s = p.s = p.who === 'he' ? -1 : 1, C = p.C = chairAt(S, T, T.x + s * D_); p.i = i; p.near = [T.x + s * (D_ - 21), T.z + 18]; p.round = [clamp(T.x + s * (D_ + 48), -wall, wall), T.z - 26]; p.sx = C ? C.x : T.x + s * D_; if (!C && m.fast) m.pull[i] = m.out[i] = 1;
        p.from = does(S, i ? 'sink' : 'stove') || does(S, i ? 'stove' : 'sink');
        const pulled = then => { if (C || m.out[i]) { then(); return; } K.turn(m, p, -s * 1.5, 0.3); stand(m, p, { hands: ['work', 'work'], fwd: 0.4, hip: 0.95, look: 'down' }); K.wait(m, p, 0.35, () => { m.out[i] = 1; S.sound('place', { x: K.across(S, p.X, p.Z), power: 0.5 }); K.wait(m, p, 0.7, then); }); };
        const sit = () => K.go(m, p, p.sx, T.z + 16, () => pulled(() => K.sit(m, p, { z: (C ? C.z : T.z) + 2, seat: C ? C.it.h - C.it.sit.y : 42, facing: s < 0 ? 'right' : 'left' }, () => { p.under = C ? Math.max(T.z - 1, C.z + 0.6) : T.z - 1; m.at++; p.free = true; if (!m.fast && m.at === 2) { S.sound('match', { x: K.across(S, T.x, T.z) }); } })));
        if (m.fast) { sit(); return; } if (!p.from) { m.set[i] = m.glass[i] = 1; sit(); return; }
        K.go(m, p, p.from.x + (i ? -20 : 0), p.from.z + 40, () => { K.turn(m, p, PI * 0.93 * -s, 0.45); stand(m, p, { hands: ['work', 'work'], fwd: 0.24 }); K.wait(m, p, 0.75, () => {
          p.hold = this.food(m, 3); p.A.busyness = 0; S.sound('cup', { x: K.across(S, p.X, p.Z) }); stand(m, p, { hands: ['work', 'work'], look: 'down' });
          K.wait(m, p, 0.4, () => this.round(K, m, p, false, () => this.put(K, S, m, p, 1, sit))); }); });
      });
    },
    // From the back of the table to its side, or back
    round(K, m, p, back, then) { const w = back ? [[p.round[0], m.T.z + 10], p.round] : [p.round, [p.round[0], m.T.z + 14], p.near]; const step = () => { const n = w.shift(); if (n) K.go(m, p, n[0], n[1], step); else then(); }; step(); },
    // Where a chair is missing there is a little stool under the table
    always(K, S, u, m, dt) { if (m.pull) for (const i of [0, 1]) m.pull[i] += (m.out[i] - m.pull[i]) * damp(5, dt); },
    // What stood on the table (js/themes/cooking.js), or spaghetti
    food(m, n) { const a = m.dish ? WOL.Cooking.plate(m.dish, n) : { name: 'supper' + n, draw: SUPPER[n] }; return Object.assign(a, m.dish ? { w: 32, h: 22, up: 6 } : { w: 30, h: 16, up: 4 }); },
    // Bends over the table: the plate goes down, or comes up again
    put(K, S, m, p, down, then) {
      const s = p.s, T = m.T; K.turn(m, p, -s * 1.95, 0.45); p.A.busyness = 0; stand(m, p, { hands: ['work', 'work'], fwd: 0.42, hip: 0.97, look: 'down' });
      K.wait(m, p, 0.7, () => { m.set[p.i] = down; m.glass[p.i] = down; p.hold = down ? null : this.food(m, m.full[p.i]); m.portions = m.portions || !!m.dish; S.sound('cup', { x: K.across(S, T.x, T.z) }); stand(m, p, { hands: down ? ['side', 'side'] : ['work', 'work'], look: 'out' }); K.wait(m, p, 0.45, then); });
    },
    tick(K, S, u, m, dt) {
      const ready = m.fast || m.at > 1, T = m.T, x = K.across(S, T.x, T.z); m.lit += ((ready ? 1 : 0) - m.lit) * damp(1.5, dt); if (!ready) return; m.eat = (m.eat || 0) + dt;
      const sit = (p, o) => p.A.pose('sitting', Object.assign({ sit: true, look: 'out', seconds: K.tempo(p, 0.6) }, o)), lead = (p, a, b) => p.s < 0 ? [b, a] : [a, b];
      // The long one, from one mouth to the other
      if (m.eat > 9 && !m.long && (!m.dish || m.dish === 'espagueti') && m.cast.every(p => p.free)) { m.long = 0.01; for (const p of m.cast) { p.free = false; p.A.pose('offering', { sit: true, look: 'out', fwd: 0.1 }); p.A.busyness = 0; } }
      if (m.long && m.long < 6) { m.long += dt; if (m.long > 4.4 && !m.kiss) { m.kiss = true; const q = K.at(S, T.x, 128, T.z); K.love(S, q.x, q.y, 9); S.sound('kiss', { x }); } if (m.long >= 6) for (const p of m.cast) { calm(p); sit(p); p.A.laugh(1.6); p.free = true; } return; }
      if (m.eat > 19 && !m.clink && m.cast.every(p => p.free)) { m.clink = true; for (const p of m.cast) { p.free = false; m.glass[p.i] = 0; p.hold = { name: 'wine', draw: D.glass, w: 11, h: 20, up: 7, hand: p.s < 0 ? 1 : 0 }; sit(p, { hands: lead(p, 'hold', 'lap'), fwd: 0.16 }); K.slide(m, p, {}, 1, () => { if (p.i) S.sound('clink', { x }); sit(p, { hands: lead(p, 'mouth', 'lap') }); K.wait(m, p, 0.9, () => { p.hold = null; m.glass[p.i] = 1; sit(p); p.free = true; }); }); } return; }
      for (const p of m.cast) {
        const he = p.who === 'he', o = other(m, p);
        busy(K, S, u, m, p, {
          eat: [5, next => { sit(p, { hands: lead(p, 'work', 'lap'), look: 'down', fwd: 0.08 }); K.wait(m, p, 0.8, () => { S.sound('fork', { x }); sit(p, { hands: lead(p, 'mouth', 'lap'), look: 'out' }); K.wait(m, p, 0.8, () => { p.bites = (p.bites || 0) + 1; m.full[p.i] = Math.max(0, 3 - (p.bites / 3 | 0)); if (R() < 0.4) S.sound('munch', { x }); next(); }); }); }],
          drink: [m.glass[p.i] ? 1.2 : 0, next => { m.glass[p.i] = 0; p.hold = { name: 'wine', draw: D.glass, w: 11, h: 20, up: 7, hand: p.s < 0 ? 1 : 0 }; sit(p, { hands: lead(p, 'mouth', 'lap') }); K.wait(m, p, 1.3, () => { p.hold = null; m.glass[p.i] = 1; sit(p); K.wait(m, p, 0.5, next); }); }],
          listen: [1.6, next => { sit(p, { hands: he ? ['lap', 'lap'] : lead(p, 'cheek', 'lap'), fwd: he ? -0.05 : 0.12 }); K.wait(m, p, 2 + R() * 1.5, next); }],
          talk: [1.6, next => { sit(p, { hands: lead(p, 'open', 'lap'), fwd: 0.06 }); K.wait(m, p, 1.2, () => { if (R() < 0.6) { p.A.laugh(1.8); o.A.laugh(1.6 + R()); } K.wait(m, p, 1, next); }); }]
        });
      }
      K.every(m, 'pup', dt, 4, 8, () => K.gather(S, ['pup', 'dog', 'saga'], [[T.x + 20, T.z + 40, 'front'], [T.x - 60, T.z + 52, 'right']]));
    },
    // What stands on the table stands on the table: whoever passes before it covers it
    layers: (K, S, u, m) => [{ z: m.T.z - 1.6, draw: fb => { for (const i of [0, 1]) { const v = m.pull ? m.pull[i] : 0; if (v < 0.03) continue; const T = m.T, p = m.cast[i], q = K.at(S, T.x + (p.s || (i ? 1 : -1)) * lerp(T.it.w * 0.22, m.far, v), 23, T.z - 1); K.put(fb, S, 'stool-under', WOL.ItemArt.art('stool-wood'), 44, 46, q.x, q.y, q.s, K.light(S, T.x, 40, T.z, 0.7), Math.min(1, v * 6)); } } }, { z: m.T.z + 0.6, draw: fb => {
      const T = m.T, z = T.z + 1, c = K.light(S, T.x, 90, T.z, 0.75), h = T.it.h - 2;
      for (const p of m.cast) { const s = p.s || (p.who === 'he' ? -1 : 1), i = p.i || 0; if (m.set[i]) { const q = K.at(S, T.x + s * m.plate, h + 6, z); const f = m.d.food(m, m.full[i]); K.put(fb, S, f.name, f.draw, f.w, f.h, q.x, q.y - (f.h - 16) * 0.4 * q.s, q.s, c); } if (m.glass[i]) { const g = K.at(S, T.x + s * m.wine, h + 9, z + (m.plate > 30 ? 0 : 3)); K.put(fb, S, 'wine', D.glass, 11, 20, g.x, g.y, g.s, c); } }
      const q = K.at(S, T.x, h + 14, z), k = m.lit * (0.86 + 0.14 * Noise.noise2(m.t * 5, 3)); if (m.lit > 0.03) { K.put(fb, S, 'candle', D.candle, 18, 30, q.x, q.y, q.s, [1.2, 1.1, 1], m.lit); K.glow(fb, q.x, q.y - 9 * q.s, 90 * q.s, [1, 0.66, 0.3], 0.34 * k); }
    } }],
    front(K, fb, S, u, m, p) {
      if (p !== m.cast[1] || !m.long || m.long >= 4.6) return;
      const a = m.he.A.anchor('heads'), b = m.she.A.anchor('heads'), e = smooth(0.4, 4.4, m.long), x0 = a.x + 2.4 + e * 2, x1 = b.x - 2.4 - e * 2, y = (a.y + b.y) / 2 + 1.2, sag = (1 - e) * 5; for (let x = Math.round(x0); x <= x1; x++) { const v = (x - x0) / Math.max(1, x1 - x0), l = Math.round(y + Math.sin(v * PI) * sag); if (fb.inside(x, l)) fb.ink(l * fb.cols + x, K.GL['~'], 1, 0.84, 0.42, Math.min(1, m.long * 2), 0.2); }
    },
    end(K, S, u, m) { m.long = m.long ? 9 : 0; if (m.dish && m.eat > 8) WOL.Cooking.eaten(); for (const p of m.cast) { calm(p); p.under = null; if (p.hold && p.hold.name === 'wine') { p.hold = null; m.glass[p.i] = 1; } } m.rush = hurried(S, u); },
    leave(K, S, u, m, p, walk) {
      const clear = !m.rush && p.from && m.set[p.i] && m.at > 1; p.way = p.slide = null; if (!clear) { p.hold = null; if (p.A.sits) K.getUp(m, p, () => { m.out[p.i] = 0; walk(); }); else { m.out[p.i] = 0; walk(); } return; }
      // Not both at once: whoever is quicker takes the first plate
      K.wait(m, p, 0.15 + p.i * 0.8, () => K.getUp(m, p, () => { m.out[p.i] = 0; K.go(m, p, p.near[0], p.near[1], () => this.put(K, S, m, p, 0, () => this.round(K, m, p, true, () => K.go(m, p, p.from.x + (p.i ? -20 : 0), p.from.z + 40, () => { K.turn(m, p, PI * 0.93 * -p.s, 0.4); stand(m, p, { hands: ['work', 'work'], fwd: 0.26 }); K.wait(m, p, 0.6, () => { p.hold = null; S.sound('cup', { x: K.across(S, p.X, p.Z) }); p.home = true; }); })))); }));
    }
  });

  /* ---------- A game of chess ----------
     One on each side. A move, a long look, another move. Somebody always says
     check, and the cat knows a move nobody else knows. */

  const CHECKS = [['¡Jaque!', 'No lo vi venir…'], ['Jaque, mi amor.', '¿Desde cuándo está ahí?'], ['¿Ahí? ¿De verdad?', 'Confía en mí.'], ['Te estás riendo.', 'No me estoy riendo.'], ['Ese caballo me cae mal.', 'A él le caes muy bien.'], ['¿Me la regresas?', 'Solo por un beso.']];
  M.define('chess', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T0 = K.thing(S, u), T = m.T = T0.host && u.place.name === 'around' ? T0.host : T0, up = m.up = !!T0.host && T === T0, low = !up && T.it.h < 58, far = m.far = up ? 36 : Math.max(66, T.it.w / 2 + 24); m.set = T0; m.low = low || up; m.pull = [0, 0]; m.out = [0, 0]; m.at = 0; m.line = CHECKS[R() * CHECKS.length | 0]; m.end = Math.max(22, u.left - 11);
      K.shoo(S, m, [T.key, T0.key].concat(S.things.filter(t => t.it.sit && t.layer === 'floor' && Math.abs(t.z - T.z) < 40 && Math.abs(t.x - T.x) < far + 43).map(t => t.key)));
      if (up) { m.cast.forEach((p, i) => { p.i = i; const s = p.s = p.who === 'he' ? -1 : 1; K.go(m, p, T.x + s * far, u.place.z, () => { K.turn(m, p, -s * 2.1); m.at++; p.free = true; }); }); return; }
      m.cast.forEach((p, i) => {
        const s = p.s = p.who === 'he' ? -1 : 1, C = chairAt(S, T, T.x + s * far); p.i = i; p.sx = C ? C.x : T.x + s * far; if (!C && !low && m.fast) m.pull[i] = m.out[i] = 1;
        K.go(m, p, p.sx, T.z + 16, () => { if (!C && !low && !m.out[i]) { m.out[i] = 1; S.sound('place', { x: K.across(S, p.X, p.Z), power: 0.5 }); } K.wait(m, p, m.fast ? 0 : 0.6, () => K.sit(m, p, { z: (C ? C.z : T.z) + 2, seat: C ? C.it.h - C.it.sit.y : low ? 0 : 42, facing: s < 0 ? 'right' : 'left' }, () => { p.under = C ? Math.max(T.z - 1, C.z + 0.6) : T.z - 1; m.at++; p.free = true; })); });
      });
    },
    always(K, S, u, m, dt) { if (m.pull) for (const i of [0, 1]) m.pull[i] += (m.out[i] - m.pull[i]) * damp(5, dt); },
    tick(K, S, u, m, dt) {
      if (m.at < m.cast.length || m.over) return;
      // She sent them here: as soon as they sit, the board comes up (js/game/chess/chess.js)
      if (u.place.play && !S.tiny) { m.wait = (m.wait || 0) + dt; u.left = Math.max(u.left, 30); m.end = Math.max(m.end, (m.play || 0) + 16); if (m.wait > 0.7 && typeof Chess !== 'undefined' && Chess.seated() || m.wait > 14) u.place.play = false; return; }
      if (m.cast.length < 2) { this.alone(K, S, u, m, dt); return; }
      const T = m.set, x = K.across(S, T.x, T.z), sit = (p, o) => p.A.pose(m.up ? 'standing' : 'sitting', Object.assign({ sit: !m.up, look: 'down', seconds: K.tempo(p, 0.6) }, o)), lead = (p, a, b) => p.s < 0 ? [b, a] : [a, b]; m.play = (m.play || 0) + dt;
      if (m.play > m.end && !m.won && !m.turn) {
        m.won = 1; u.left = Math.max(u.left, 9); const w = R() < 0.6 ? m.she : m.he, l = other(m, w); S.sound('piece', { x }); sit(w, { hands: ['high', 'high'], look: 'up', seconds: 0.3 }); K.say(S, w.who, '¡Jaque mate!', 2.2); S.sound('win', { x }); const h = headOf(w); K.love(S, h.x, h.y - 2, 7);
        K.wait(m, l, 0.8, () => { sit(l, { hands: ['cheek', 'cheek'] }); K.wait(m, l, 1.3, () => { l.A.laugh(2); w.A.laugh(2); sit(w, { look: 'out' }); sit(l, { hands: lead(l, 'open', 'lap'), look: 'out' }); K.say(S, l.who, 'Otra. Ahorita mismo.', 2.2); K.wait(m, l, 2, () => { for (const p of m.cast) p.A.pose('offering', { sit: !m.up, look: 'out', fwd: 0.16 }); K.wait(m, l, 0.9, () => { const q = K.at(S, T.x, 124, T.z); K.love(S, q.x, q.y, 6); S.sound('kiss', { x }); K.wait(m, l, 1, () => { for (const p of m.cast) sit(p, { look: 'out' }); }); }); }); }); });
      }
      if (m.won) return;
      // Whose turn it is thinks, reaches out, and sits back. The other one waits, more or less patiently
      if (!m.turn) {
        const p = m.turn = m.next || m.she, o = m.next = other(m, p); sit(p, { hands: pick([lead(p, 'cheek', 'lap'), ['mouth', 'lap'], lead(p, 'lap', 'cheek')]), fwd: 0.12 }); sit(o, { hands: pick([['lap', 'lap'], ['crossed', 'crossed'], lead(o, 'cheek', 'lap')]), look: R() < 0.45 ? 'out' : 'down', fwd: 0.02 });
        K.wait(m, p, 1.3 + R() * 2.6, () => { sit(p, { hands: lead(p, 'work', 'lap'), fwd: 0.24, seconds: 0.4 }); K.wait(m, p, 0.55, () => {
          S.sound('piece', { x }); sit(p, { hands: ['lap', 'lap'], look: 'out', fwd: -0.02 }); const talk = m.play > 7 && !m.said; if (talk) { m.said = 1; K.say(S, p.who, m.line[0], 1.9); K.wait(m, o, 1.6, () => { K.say(S, o.who, m.line[1], 2.2); sit(o, { hands: lead(o, 'open', 'lap'), look: 'out' }); p.A.laugh(1.8); }); }
          K.wait(m, p, talk ? 3.6 : 0.8 + R() * 0.8, () => { m.turn = null; }); }); });
      }
      if (m.play > 13 && !m.cat && m.T === m.set) K.every(m, 'cat', dt, 2, 6, () => { if (m.cat) return; if (K.perch(S, 'cat', { key: T.key + '-board', x: T.x + 4, z: T.z + 2, h: T.it.h - 22, order: T.z + 4, base: T.z + 34, pose: 'sitting', long: 16 })) { m.cat = 1; S.after.push([5, () => { if (u.m === m && !m.won) { K.say(S, 'he', pick(['Misi, esa era mi torre.', 'Misi, no te toca.', 'Eso no se vale, Misi.']), 2.2); m.she.A.laugh(2.2); } }]); } else m.cat = 2; });
      K.every(m, 'dog', dt, 6, 11, () => K.gather(S, ['dog', 'saga', 'pup'], [[T.x - 24, T.z + 50, 'right'], [T.x + 50, T.z + 56, 'left']], { pose: 'lying', long: 30 }));
    },
    // One of them alone tries out moves for both sides
    alone(K, S, u, m, dt) {
      const p = m.cast[0], x = K.across(S, m.set.x, m.set.z), sit = o => p.A.pose(m.up ? 'standing' : 'sitting', Object.assign({ sit: !m.up, look: 'down', seconds: K.tempo(p, 0.6) }, o)), lead = (a, b) => p.s < 0 ? [b, a] : [a, b];
      busy(K, S, u, m, p, {
        think: [3, next => { sit({ hands: pick([lead('cheek', 'lap'), ['mouth', 'lap'], ['crossed', 'crossed']]), fwd: 0.12 }); K.wait(m, p, 1.6 + R() * 2.4, next); }],
        move: [4, next => { sit({ hands: lead('work', 'lap'), fwd: 0.24, seconds: 0.4 }); K.wait(m, p, 0.55, () => { S.sound('piece', { x }); sit({ hands: ['lap', 'lap'], fwd: -0.02 }); K.wait(m, p, 1 + R(), next); }); }],
        dream: [1.2, next => { sit({ look: R() < 0.5 ? 'up' : 'out', fwd: -0.06 }); K.wait(m, p, 1.8 + R() * 1.5, next); }]
      });
    },
    layers: (K, S, u, m) => m.low ? [] : [{ z: m.T.z - 1.6, draw: fb => { for (const i of [0, 1]) { if (!m.cast[i]) continue; const v = m.pull ? m.pull[i] : 0; if (v < 0.03) continue; const T = m.T, q = K.at(S, T.x + (m.cast[i].s || (i ? 1 : -1)) * lerp(T.it.w * 0.22, m.far, v), 23, T.z - 1); K.put(fb, S, 'stool-under', WOL.ItemArt.art('stool-wood'), 44, 46, q.x, q.y, q.s, K.light(S, T.x, 40, T.z, 0.7), Math.min(1, v * 6)); } } }],
    end(K, S, u, m) { for (const p of m.cast) { calm(p); p.under = null; } },
    leave(K, S, u, m, p, walk) { p.way = p.slide = null; const up = () => { m.out[p.i] = 0; walk(); }; if (p.A.sits) K.getUp(m, p, up); else up(); }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
