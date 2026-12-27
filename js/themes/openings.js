/* ========================================
   OPENINGS: what happens in a room the first time its door is open

   js/ui/cabin.js goes in after the lock and plays it once; a click ends it.

   WOL.Openings.of[room] = { long, guest?, start(q), tick(q, once), draw(fb, q), end(q) }
     q       { S, K, t, dt }, and whatever the scene keeps there
     once    once(name, seconds, fn): fn when that moment comes, a single time
     guest   who comes in with her. An animal only if it lives here already: every scene is
             lovely without one, too
   WOL.Stage[item id] = 0..1: that thing is drawn unfinished (its drawing in
   js/engine/item-art.js looks at o.stage). Nothing there: as always.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp } = WOL, O = WOL.Openings = { of: {} }; WOL.Stage = {};
  const thing = (S, id) => S.things.find(T => T.it.id === id), ease = u => u * u * (3 - 2 * u), SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
  const over = (t, a, b) => clamp((t - a) / (b - a), 0, 1), xOf = (q, T) => T ? q.K.across(q.S, T.x, T.z) : 0.5;
  // In the dark until its moment comes
  const dark = (q, T) => { if (T && !q.S.off[T.key]) { q.S.off[T.key] = 1; (q.unlit || (q.unlit = [])).push(T.key); } }, bright = (q, T) => { if (T) delete q.S.off[T.key]; };

  O.begin = function (S, room) {
    const d = O.of[room]; if (!d) return null; const q = { S, K: WOL.Moments.kit(), d, t: 0, dt: 0, said: {} };
    if (d.start) d.start(q); q.K.refresh(S); return q;
  };
  O.tick = function (q, dt) { q.dt = dt; q.t += dt; q.d.tick(q, (name, at, fn) => { if (q.t >= at && !q.said[name]) { q.said[name] = 1; fn(); } }); return q.fin || q.t >= q.d.long; };
  // Finished or cut short: everything as it will be from now on
  O.end = function (q) { if (q.over) return; q.over = true; WOL.Stage = {}; for (const k of q.unlit || []) delete q.S.off[k]; if (q.d.end) q.d.end(q); q.K.refresh(q.S); };

  // The clothes swing in on their hangers, then the bulbs around the mirror, one by one
  O.of.vestidor = {
    long: 6.4,
    start(q) { q.mirror = thing(q.S, 'vanity'); WOL.Stage['rail-hers'] = WOL.Stage['rail-his'] = 0; dark(q, q.mirror); },
    tick(q, once) {
      const { S, K, t } = q, a = thing(S, 'rail-hers'), b = thing(S, 'rail-his'); WOL.Stage['rail-hers'] = over(t, 0.7, 3.2); WOL.Stage['rail-his'] = over(t, 1, 3.5);
      for (let i = 0; i < 9; i++) once('hang' + i, 0.8 + i * 0.27, () => S.sound(i % 3 ? 'switch' : 'cloth', { x: xOf(q, i % 2 ? b : a), power: 0.5 }));
      once('dark', 3.5, () => { WOL.Stage.vanity = 0; bright(q, q.mirror); K.refresh(S); });
      if (t > 3.5) { WOL.Stage.vanity = over(t, 3.5, 5.3); for (let i = 0; i < 12; i++) once('bulb' + i, 3.5 + 1.8 * (i + 1) / 12, () => S.sound('piano', { x: xOf(q, q.mirror), n: 67 + SCALE[i], power: 0.32 })); }
      once('shine', 5.4, () => { const T = q.mirror; if (!T) return; for (let i = 0; i < 16; i++) { const v = i / 16 * 6.28, p = K.at(S, T.x + Math.cos(v) * 40, T.h + T.it.h - 44 + Math.sin(v) * 40, T.z + 2); K.mote(S, { x: p.x, y: p.y, vx: Math.cos(v) * 2.4, vy: -Math.sin(v) * 1.2, life: 1.5, g: K.GL['✦'], c: [1, 0.9, 0.68], glow: 0.8 }); } });
    }
  };

  // The books slide onto their shelves, then somebody turns the lamp on
  O.of.estudio = {
    long: 6, start(q) { WOL.Stage.bookcase = 0; q.lamp = thing(q.S, 'lamp-desk'); dark(q, q.lamp); },
    tick(q, once) {
      const { S, K, t } = q, T = thing(S, 'bookcase'); WOL.Stage.bookcase = over(t, 0.6, 3.9);
      for (let i = 0; i < 14; i++) once('book' + i, 0.75 + i * 0.225, () => S.sound(i % 2 ? 'piece' : 'page', { x: xOf(q, T), power: 0.6 }));
      once('lamp', 4.4, () => { bright(q, q.lamp); K.refresh(S); S.sound('switch', { x: xOf(q, q.lamp) }); const L = q.lamp; if (L) for (let i = 0; i < 9; i++) { const p = K.at(S, L.x + (S.rand() - 0.5) * 40, L.h + 30 + S.rand() * 20, L.z); K.mote(S, { x: p.x, y: p.y, vy: -1 - S.rand(), life: 2, g: K.GL['·'], c: [1, 0.92, 0.6], glow: 0.7, sway: 2 }); } });
    }
  };

  // Luna pulls the sheet off the piano, and tries it at once. Without her the wind does it, and the keys play all by themselves
  O.of.musica = {
    long: 9, guest: 'luna',
    start(q) { const { S, K } = q; WOL.Stage['piano-upright'] = 0; q.T = thing(S, 'piano-upright'); q.L = S.pets.find(o => o.kind === 'luna'); if (q.L && q.T) K.seat(S, q.L, { key: 'sheet', x: q.T.x + 84, z: q.T.z + 36, h: 0, pose: 'playing', base: q.T.z + 36, order: null, look: 'left', long: 60 }); },
    tick(q, once) {
      const { S, K, t, T, L } = q; if (!T) return; const x = xOf(q, T);
      // Two tugs that do little, then all of it at once
      WOL.Stage['piano-upright'] = t < 1.9 ? 0.09 * ease(over(t, 0.9, 1.15)) + 0.09 * ease(over(t, 1.5, 1.75)) : 0.18 + 0.82 * Math.pow(over(t, 1.95, 3), 1.6);
      once('tug', 0.95, () => S.sound('cloth', { x, power: 0.6 })); once('tug2', 1.55, () => S.sound('cloth', { x, power: 0.8 })); once('off', 2, () => S.sound('cloth', { x }));
      once('dust', 2.2, () => { for (let i = 0; i < 60; i++) { const p = K.at(S, T.x + (S.rand() - 0.5) * 170, 10 + S.rand() * 130, T.z + 6); K.mote(S, { x: p.x, y: p.y, vx: (S.rand() - 0.3) * 4, vy: -0.4 - S.rand() * 1.4, life: 2 + S.rand() * 2.6, g: K.GL[S.rand() < 0.5 ? '·' : '∙'], c: [1, 0.9, 0.76], glow: 0.35, sway: 3 }); } });
      once('keys', 3.4, () => { if (L) K.wakePet(S, L, { key: T.key + '-keys', x: T.x + 22, z: T.z + 6, h: 48, pose: 'sitting', order: T.z + 4, base: T.z + 34, look: 'front', long: 26 }); });
      if (!L && t > 3.8 && !q.sat) q.sat = t;
      if (L && !q.sat && L.mode === 'stay' && L.spot && L.spot.key === T.key + '-keys') q.sat = t;
      if (q.sat) [[0.1, [52, 53, 55]], [1.1, [60, 61]], [1.7, [64, 67, 71]]].forEach(([s, notes], i) => { if (t > q.sat + s) once('plin' + i, 0, () => { notes.forEach((n, k) => S.sound('piano', { x, n, wait: k * 0.05, power: 0.8 })); const p = K.at(S, T.x + 22, 118, T.z); K.notes(S, p.x, p.y, 3); if (i === 0) { if (L) K.say(S, 'luna', '¡plin!', 1.7); else (S.says = S.says || []).push({ unit: 'bell', text: '¿plin?', left: 1.9, at: { x: p.x, y: p.y } }); } }); });
    }
  };

  // The curtain opens, the projector flickers, and the first picture is for her
  O.of.cine = {
    long: 8.6, start(q) { const { S } = q; WOL.Stage['screen-cinema'] = 0; q.T = thing(S, 'screen-cinema'); if (q.T) delete S.off[q.T.key]; for (const T of S.things) if (T.it.id === 'house-lamp') dark(q, T); },
    tick(q, once) {
      const { S, K, t } = q, x = 0.5; WOL.Stage['screen-cinema'] = t < 1 ? 0 : t < 3 ? 0.449 * over(t, 1, 3) : 0.45 + 0.55 * over(t, 3.1, 5.6);
      once('open', 1, () => S.sound('cloth', { x })); once('open2', 1.7, () => S.sound('cloth', { x })); for (let i = 0; i < 4; i++) once('whir' + i, 3.1 + i * 1.4, () => S.sound('whir', { x: 0.7 }));
      once('for you', 4.6, () => { S.sound('win', { x }); const T = q.T; if (T) for (let i = 0; i < 5; i++) { const p = K.at(S, T.x + (i - 2) * 56, T.h + 40, T.z + 4); K.love(S, p.x, p.y, 5); } });
    }
  };
  // The room is one white cloud. When it lifts, they are standing there in robes, laughing
  O.of.spa = {
    long: 7, guest: 'two',
    start(q) { const { S, K } = q, C = S.couple; if (S.two.gone) return; S.two.left = Math.max(S.two.left, 9); q.C = C; C.dress({ him: { outer: 'home-robe-him', shoes: 'home-slippers' }, her: { outer: 'home-robe-her', shoes: 'home-slippers' } }); C.house = 'robe'; },
    tick(q, once) { const { S, t } = q; once('steam', 0.1, () => S.sound('hiss', { x: 0.5 })); once('laugh', 2.6, () => { if (q.C) { q.C.laugh(3); const h = q.C.anchor('heads'); q.K.love(S, h.x, h.y - 2, 8); } S.sound('giggle', { x: 0.5, she: true }); }); once('laugh2', 3.6, () => S.sound('giggle', { x: 0.5 })); once('blub', 4.6, () => S.sound('bubble', { x: 0.5, low: true })); },
    draw(fb, q) { const { S, K, t } = q, a = 1 - ease(over(t, 0.9, 4.4)); if (a < 0.01) return; const n = WOL.Noise.noise2; for (let y = 0; y < fb.rows; y++) for (let x = 0; x < fb.cols; x++) { const v = 0.5 + 0.5 * n(x * 0.04 + t * 0.2, y * 0.1 - t * 0.3), k = Math.min(0.97, a * a * 0.75 + a * v * 0.75), i = y * fb.cols + x; if (k > 0.01) { fb.back(i, 0.86 - 0.12 * v, 0.93 - 0.08 * v, 0.97, k); fb.ia[i] *= 1 - k * 0.9; } } }
  };
  // Hot on this side, and then the back door has a word to say
  O.of.sauna = {
    long: 6.4, start(q) { q.V = thing(q.S, 'sauna-stove'); q.D = thing(q.S, 'sauna-door'); WOL.Stage['sauna-door'] = 0; dark(q, q.V); },
    tick(q, once) {
      const { S, K, t } = q, W = WOL.Wonders; WOL.Stage['sauna-door'] = Math.sin(over(t, 3.3, 5.6) * Math.PI) * 0.9;
      once('fire', 0.8, () => { bright(q, q.V); K.refresh(S); S.sound('match', { x: xOf(q, q.V) }); }); once('hiss', 1.5, () => { if (q.V) W.use(S, q.V, 'steam', xOf(q, q.V)); });
      once('gust', 3.4, () => { if (q.D) { W.snow(S, q.D, 46); S.sound('door', { x: xOf(q, q.D) }); S.sound('pane', { x: xOf(q, q.D) }); } }); once('gust2', 4.2, () => { if (q.D) W.snow(S, q.D, 26); });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
