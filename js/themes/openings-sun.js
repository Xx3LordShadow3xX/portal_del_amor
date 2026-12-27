/* ========================================
   OPENINGS / SUN: the first time in a room of the sunny house

   How such a scene is written: js/themes/openings.js. The names here carry the
   house in front ('sol-piscina'), so a kitchen here is not the kitchen there.
   Everything in a bright key: things pop up, flowers open, water flies.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp } = WOL, O = WOL.Openings, TAU = Math.PI * 2, TUNE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];
  O.keyOf = name => { const [h, r] = name.split('/'); return h === 'nieve' ? r : h + '-' + r; };
  const all = (q, ...ids) => q.S.things.filter(T => ids.includes(T.it.id)), one = (q, id) => all(q, id)[0], xOf = (q, T) => T ? q.K.across(q.S, T.x, T.z) : 0.5, over = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

  // Not there yet; and there it is, with a small cloud and a sound. What stands on it comes along
  const hide = (q, list) => { const A = q.S.away || (q.S.away = {}); for (const T of list) { A[T.key] = 1; (q.gone || (q.gone = new Set())).add(T.key); } };
  const puff = (q, T, n, c) => { const { S, K } = q, R = S.rand; for (let i = 0; i < n; i++) { const a = R() * TAU, p = K.at(S, T.x + Math.cos(a) * T.it.w * 0.4, T.h + T.it.h * R(), T.z + 3); K.mote(S, { x: p.x, y: p.y, vx: Math.cos(a) * 5, vy: -1.4 - R() * 2, life: 0.7 + R() * 0.7, g: K.GL[['∙', '·', '*', '✧'][R() * 4 | 0]], c, glow: 0.5 }); } };
  const show = (q, T, i, c) => { if (!T || !q.gone || !q.gone.has(T.key)) return; q.gone.delete(T.key); delete q.S.away[T.key]; q.K.refresh(q.S); puff(q, T, 12, c || [1, 0.94, 0.76]); q.S.sound(i % 2 ? 'place' : 'hop', { x: xOf(q, T), power: 0.5 }); q.S.sound('piano', { x: xOf(q, T), n: TUNE[i % TUNE.length], power: 0.34 }); };
  const rest = q => { if (q.gone) for (const k of q.gone) if (q.S.away) delete q.S.away[k]; q.gone = null; };
  const unlit = (q, list) => { for (const T of list) if (!q.S.off[T.key]) { q.S.off[T.key] = 1; (q.unlit || (q.unlit = [])).push(T.key); } }, light = (q, T) => { if (!T) return; delete q.S.off[T.key]; q.K.refresh(q.S); q.S.sound('switch', { x: xOf(q, T), power: 0.6 }); };
  // Petals, leaves, seeds: they cross the room on a breath of air
  const drift = (q, n, o) => { const { S, K } = q, R = S.rand; for (let i = 0; i < n; i++) { const p = K.at(S, o.x + (R() - 0.5) * (o.w || 60), o.h + (R() - 0.5) * (o.t || 60), o.z || 8); K.mote(S, { x: p.x, y: p.y, vx: (o.vx || 8) * (0.5 + R()), vy: (o.vy || 1.5) * (0.4 + R()), life: 2.4 + R() * 2.4, wait: R() * (o.wait || 1.6), g: K.GL[o.g[R() * o.g.length | 0]], c: o.c[R() * o.c.length | 0], glow: o.glow || 0.25, sway: 4 }); } };
  const PETAL = [[1, 0.66, 0.76], [1, 0.86, 0.9], [1, 0.95, 0.72]], GREEN = [[0.62, 0.86, 0.42], [0.82, 0.92, 0.5], [0.46, 0.72, 0.36]];
  const S_ = (long, d) => Object.assign({ long }, d, { end: q => { rest(q); if (d.end) d.end(q); } });

  // Breakfast lays itself, and somebody has already smelled it
  O.of['sol-cocina'] = S_(6.4, {
    guest: 'pup',
    start(q) { q.list = [one(q, 'fridge-sun'), one(q, 'stove-sun'), one(q, 'counter-sun'), one(q, 'table-sun'), ...all(q, 'chair-sun'), one(q, 'basket-fruit')].filter(Boolean); hide(q, q.list); },
    tick(q, once) { const { S, K } = q; q.list.forEach((T, i) => once('pop' + i, 0.7 + i * 0.42, () => show(q, T, i, i % 2 ? [1, 0.9, 0.5] : [0.7, 0.94, 1])));
      once('smell', 4, () => { S.sound('sizzle', { x: xOf(q, q.list[1]), power: 0.6 }); const T = one(q, 'stove-sun'); if (T) { const p = K.at(S, T.x, T.h + T.it.h, T.z); K.steam(S, p.x, p.y, 14, 8); } }); once('sniff', 4.8, () => { if (S.pets.some(o => o.kind === 'pup')) { K.say(S, 'pup', '¡guau!', 1.6); S.sound('bark', { x: 0.6, power: 0.5 }); } else if (!S.two.gone) K.say(S, 'she', 'Mmm…', 1.8); }); }
  });
  // The window is open. The morning blows in, and the cat takes the bed
  O.of['sol-dormitorio'] = S_(7, {
    guest: 'cat', start(q) { q.B = one(q, 'bed-sun'); q.C = q.S.pets.find(o => o.kind === 'cat'); },
    tick(q, once) { const { S, K } = q, W = K.WINDOW; once('air', 0.5, () => { S.sound('breeze', { x: 0.3 }); drift(q, 60, { x: W.x, h: (W.y0 + W.y1) / 2, w: 130, t: 120, g: '∙•°*', c: PETAL, wait: 3.6, vx: 11 }); S.wind.gust(0.8, 3); }); once('air2', 2.4, () => S.sound('leaves', { x: 0.4 }));
      once('cat', 2, () => { if (q.C && q.B) K.wakePet(S, q.C, { key: q.B.key + '-cat', x: q.B.x + 30, z: q.B.z + 6, h: 60, pose: 'sleeping', order: q.B.z + 8, base: q.B.z + 60, look: 'left', long: 60 }); }); once('chirp', 3.4, () => S.sound('chirp', { x: 0.25 })); once('chirp2', 4.6, () => S.sound('chirp', { x: 0.2 })); once('purr', 5.4, () => { if (q.C) { S.sound('meow', { x: 0.6, power: 0.4 }); const h = q.C.A.anchor('head'); K.love(S, h.x, h.y - 1, 4); } else if (q.B) { const p = K.at(S, q.B.x, 70, q.B.z); K.love(S, p.x, p.y, 7); S.sound('twinkle', { x: 0.6 }); } }); }
  });
  // One bubble, two bubbles, far too many. The duck has a word to say
  O.of['sol-bano'] = S_(6, {
    start(q) { q.T = one(q, 'tub-sun'); },
    tick(q, once) { const { S, K, dt } = q, T = q.T, R = S.rand; if (!T) return; const x = xOf(q, T); once('water', 0.3, () => S.sound('pour', { x }));
      K.every(q, 'pop', dt * (1 + 4 * over(q.t, 0.5, 3)), 0.3, 0.6, () => { if (q.t > 4.8) return; for (let i = 0; i < 3; i++) { const p = K.at(S, T.x + (R() - 0.5) * T.it.w * 0.8, T.h + 60 + R() * 20, T.z + 4); K.mote(S, { x: p.x, y: p.y, vx: (R() - 0.6) * 5, vy: -2.4 - R() * 3.6, life: 2.2 + R() * 1.8, g: K.GL[['°', 'o', '○'][R() * 3 | 0]], c: [[0.8, 0.96, 1], [1, 0.86, 0.96], [0.94, 1, 0.86]][R() * 3 | 0], glow: 0.5, sway: 4 }); } if (R() < 0.6) S.sound('bubble', { x, low: R() < 0.4 }); });
      once('duck', 3.4, () => { const h = K.at(S, T.x, T.h + T.it.h * 0.9, T.z); (S.says = S.says || []).push({ unit: 'bell', text: '¡Cuac!', left: 1.9, at: { x: h.x, y: h.y } }); S.sound('squeak', { x }); S.sound('piece', { x }); }); once('shine', 4.6, () => S.sound('twinkle', { x })); }
  });
  // A white room, and then somebody opens the paint
  O.of['sol-taller'] = S_(7.4, {
    guest: 'two', start(q) { q.E = one(q, 'easel'); q.list = [one(q, 'table-art'), one(q, 'canvases'), one(q, 'paint-rack'), one(q, 'rug-paint')].filter(Boolean); hide(q, q.list); },
    tick(q, once) {
      const { S, K } = q, R = S.rand, COL = [[1, 0.36, 0.44], [1, 0.72, 0.2], [0.3, 0.76, 0.92], [0.5, 0.84, 0.4], [0.74, 0.48, 0.96]];
      q.list.forEach((T, i) => { once('burst' + i, 1 + i * 0.95, () => { const c = COL[i]; S.sound('splash', { x: xOf(q, T), power: 0.35 }); for (let k = 0; k < 40; k++) { const a = R() * TAU, v = 0.3 + R(), p = K.at(S, T.x, T.rug ? 6 : T.h + Math.min(110, T.it.h * 0.6), T.z + 8); K.mote(S, { x: p.x, y: p.y, vx: Math.cos(a) * 22 * v, vy: Math.sin(a) * 11 * v - 2, life: 0.8 + R() * 0.8, g: K.GL[['•', '●', '∙', 'o'][R() * 4 | 0]] || K.GL['•'], c: R() < 0.75 ? c : COL[R() * 5 | 0], glow: 0.35 }); } show(q, T, i * 2, COL[i]); }); });
      once('what', 5, () => { if (!S.two.gone) { K.say(S, 'she', '¿Quién abrió la pintura?', 2.2); S.couple.laugh(2.4); } }); once('giggle', 5.3, () => S.sound('giggle', { x: 0.5, she: true })); once('him', 6.2, () => { if (!S.two.gone) K.say(S, 'he', ['dog', 'saga', 'pup'].some(WOL.Pack.has) ? 'Fue el perro.' : 'Fue el viento.', 1.8); });
    }
  });
  // Bed by bed, everything comes into flower. Then somebody runs right through it
  O.of['sol-jardin'] = S_(8, {
    guest: 'dog', start(q) { q.beds = all(q, 'flowerbed').sort((a, b) => a.x - b.x); q.more = [one(q, 'hammock'), one(q, 'grill'), one(q, 'parasol')].filter(Boolean); hide(q, q.beds.concat(q.more)); q.L = all(q, 'string-bulbs'); unlit(q, q.L); q.D = q.S.pets.find(o => o.kind === 'dog'); },
    tick(q, once) {
      const { S, K } = q; once('air', 0.2, () => { S.sound('leaves', { x: 0.3 }); S.wind.gust(0.7, 3); drift(q, 50, { x: -K.HALF, h: 150, w: 260, t: 160, z: 90, g: '∙•*°', c: PETAL.concat(GREEN), wait: 4, vx: 13 }); });
      q.beds.forEach((T, i) => { once('bed' + i, 0.9 + i * 0.7, () => { show(q, T, i * 2, PETAL[i % 3]); puff(q, T, 22, PETAL[(i + 1) % 3]); }); }); q.more.forEach((T, i) => once('more' + i, 3.2 + i * 0.5, () => show(q, T, 5 + i)));
      once('run', 4.4, () => { const D = q.D; if (!D) { S.wind.gust(0.9, 2.4); drift(q, 40, { x: -K.HALF, h: 60, w: 200, t: 80, z: 140, g: '∙•*✧', c: PETAL, wait: 1.4, vx: 22, vy: 0.6 }); return; } S.sound('bark', { x: 0.2 }); D.eager = true; K.wakePet(S, D, { key: 'watch', x: K.HALF * 0.5, z: K.DEEP * 0.72, h: 0, pose: 'happy', base: K.DEEP * 0.72, order: null, look: 'left', long: 12 }); }); once('bulbs', 5.6, () => q.L.forEach(T => light(q, T))); once('bird', 6.2, () => S.sound('chirp', { x: 0.8 })); once('win', 6.6, () => S.sound('twinkle', { x: 0.5 }));
    }
  });
  // Nobody on the water. And then somebody is
  O.of['sol-piscina'] = S_(9, {
    guest: 'dog', start(q) { const { S, K } = q, P = q.P = K.POOL; q.D = S.pets.find(o => o.kind === 'dog'); if (q.D && P) K.seat(S, q.D, { key: 'watch', x: -K.HALF + 60, z: P.z0 - 30, h: 0, pose: 'happy', base: P.z0 - 30, order: null, look: 'right', long: 60 }); },
    tick(q, once) {
      const { S, K, P } = q, D = q.D; if (!P) return; const mid = (P.x0 + P.x1) / 2 - 30, z = P.z0 + 62;
      once('bark', 0.5, () => { if (!D) return S.sound('breeze', { x: 0.2 }); S.sound('bark', { x: 0.1 }); K.say(S, 'dog', '¡Guau!', 1.2); }); once('go', 1.1, () => { if (!D) return; D.eager = true; K.wakePet(S, D, { key: 'swim', swim: true, fx: mid - 60, x: mid, z, h: -52, base: P.z0 - 14, pose: 'standing', order: null, look: 'right', long: 9 }); D.eager = true; });
      // As soon as he is in it, and at the latest now: up it goes, and there is a rainbow in the spray
      if (!q.wet && (D && D.h < -20 || q.t > 4.4)) { q.wet = q.t; WOL.Sunny.plunge(S, mid, z, 2.1, true); for (let i = 0; i < 5; i++) WOL.Sunny.drops(S, mid + (S.rand() - 0.5) * 160, 10 + S.rand() * 60, z, 22, 1.9); S.sound('win', { x: 0.5 }); }
      if (q.wet && q.t > q.wet + 0.9) once('rain', 0, () => { for (let i = 0; i < 40; i++) { const p = K.at(S, mid + (S.rand() - 0.5) * 420, 150 + S.rand() * 70, z); K.mote(S, { x: p.x, y: p.y, vy: 9 + S.rand() * 7, life: 0.7, wait: S.rand() * 1.2, g: K.GL["'"], c: [0.82, 0.96, 1], glow: 0.4 }); } S.sound('splash', { x: 0.55, power: 0.4 }); });
      if (q.wet && q.t > q.wet + 2) once('happy', 0, () => { S.sound(D ? 'bark' : 'twinkle', { x: 0.5, power: 0.7 }); const h = D && D.A.anchor('head'); if (h) K.love(S, h.x, h.y - 1, 6); });
    }
  });
  // Mist from the pipes under the glass, and after it everything is twice as green
  O.of['sol-invernadero'] = S_(7.4, {
    start(q) { q.list = [one(q, 'lemon-pot'), one(q, 'shelf-plants'), ...all(q, 'basket-fern'), one(q, 'bench-potting'), one(q, 'chair-rattan')].filter(Boolean); hide(q, q.list); },
    tick(q, once) { const { S, K, t } = q, R = S.rand; once('hiss', 0.4, () => S.sound('hiss', { x: 0.5 })); once('hiss2', 1.6, () => S.sound('hiss', { x: 0.4 }));
      if (t < 3.2) for (let i = 0; i < 4; i++) K.mote(S, { x: S.cols * R(), y: S.rows * (0.1 + 0.2 * R()), vy: 6 + R() * 6, life: 1.6 + R(), g: K.GL[["'", '·', ':'][R() * 3 | 0]], c: [0.86, 0.98, 1], glow: 0.25, sway: 1 });
      q.list.forEach((T, i) => once('grow' + i, 1.7 + i * 0.55, () => { show(q, T, i, GREEN[i % 3]); puff(q, T, 14, GREEN[(i + 1) % 3]); })); once('butterfly', 5.2, () => { S.sound('twinkle', { x: 0.6 }); drift(q, 24, { x: 0, h: 120, w: 300, t: 120, z: 140, g: '✧∙', c: [[1, 0.9, 0.5], [1, 0.74, 0.84]], vx: 3, vy: -1.4, glow: 0.7 }); }); once('bird', 5.8, () => S.sound('chirp', { x: 0.2 })); },
    draw(fb, q) { const a = 0.42 * over(q.t, 0.3, 1.2) * (1 - over(q.t, 2.8, 4.6)); if (a < 0.01) return; const n = WOL.Noise.noise2; for (let y = 0; y < fb.rows; y++) for (let x = 0; x < fb.cols; x++) { const v = 0.5 + 0.5 * n(x * 0.035 + q.t * 0.2, y * 0.09 - q.t * 0.4); fb.back(y * fb.cols + x, 0.88, 0.97, 0.94, a * (0.3 + 0.9 * v)); } }
  });
  // One bulb after the other, the crickets, and then the sheet lights up
  O.of['sol-verano'] = S_(8, {
    guest: 'two', start(q) { q.L = all(q, 'lantern-garden').concat(all(q, 'string-bulbs')); q.V = one(q, 'screen-sheet'); q.C = one(q, 'popcorn-cart'); unlit(q, q.L.concat(q.V || [], one(q, 'projector-sun') || [])); },
    tick(q, once) {
      const { S, K } = q; q.L.forEach((T, i) => once('lamp' + i, 0.9 + i * 0.5, () => { light(q, T); S.sound('piano', { x: xOf(q, T), n: TUNE[i], power: 0.3 }); })); const T = q.V;
      once('whir', 3.8, () => { light(q, one(q, 'projector-sun')); S.sound('whir', { x: 0.75 }); }); once('screen', 4.5, () => { light(q, T); S.sound('win', { x: 0.5 }); if (T) for (let i = 0; i < 5; i++) { const p = K.at(S, T.x + (i - 2) * 50, T.h + T.it.h * 0.6, T.z + 4); K.love(S, p.x, p.y, 4); } }); once('whir2', 5.4, () => S.sound('whir', { x: 0.75 }));
      once('corn', 5.8, () => { const C = q.C; if (!C) return; const x = xOf(q, C); for (let i = 0; i < 8; i++) S.sound('bubble', { x, wait: i * 0.11 }); for (let i = 0; i < 26; i++) { const p = K.at(S, C.x, C.h + C.it.h * 0.7, C.z + 4); K.mote(S, { x: p.x, y: p.y, vx: (S.rand() - 0.5) * 11, vy: -5 - S.rand() * 5, life: 0.7 + S.rand() * 0.6, wait: S.rand() * 0.9, g: K.GL[S.rand() < 0.5 ? '*' : '°'], c: [1, 0.95, 0.76], glow: 0.5 }); } });
      once('lean', 6.8, () => { if (!S.two.gone) { const h = S.couple.anchor('heads'); K.love(S, h.x, h.y - 2, 6); } });
    }
  });
  // Up in the leaves. Luna was here before everybody; the two big ones have to wait below, and say so
  O.of['sol-arbol'] = S_(8, {
    guest: 'luna', start(q) { const { S, K } = q; for (const u of ['dog', 'saga']) WOL.Household.send(u, 'sol/jardin', 0); q.L = S.pets.find(o => o.kind === 'luna'); q.lamp = one(q, 'lantern-tree'); if (q.lamp) unlit(q, [q.lamp]); if (q.L) K.seat(S, q.L, { key: 'watch', x: 30, z: K.DEEP * 0.62, h: 0, pose: 'sitting', base: K.DEEP * 0.62, order: null, look: 'front', long: 40 }); },
    tick(q, once) {
      const { S, K } = q, big = ['dog', 'saga'].some(WOL.Pack.has), below = (text, x) => (S.says = S.says || []).push({ unit: 'bell', text, left: 1.7, at: { x: S.cols * x, y: S.rows * 0.95 } });
      once('leaves', 0.4, () => { S.sound('leaves', { x: 0.5 }); drift(q, 46, { x: -40, h: 190, w: 380, t: 40, z: 60, g: '∙•°', c: GREEN, vx: 3, vy: 5, wait: 3.4 }); }); once('creak', 1.1, () => S.sound('creak', { x: 0.2 })); once('luna', 1.8, () => { if (q.L) { K.say(S, 'luna', '¡Miau!', 1.7); S.sound('meow', { x: 0.5 }); q.L.A.pose('happy', { then: [1.6, 'sitting'] }); } });
      once('wuf', 3.4, () => { if (!big) return S.sound('chirp', { x: 0.2 }); below('¡Guau!', 0.3); S.sound('bark', { x: 0.3, power: 0.4 }); }); once('wuf2', 4.2, () => { if (!big) return S.sound('leaves', { x: 0.6 }); below('¿Guau?', 0.42); S.sound('bark', { x: 0.4, power: 0.34 }); }); once('lamp', 5, () => light(q, q.lamp)); once('look', 5.6, () => { if (q.L) q.L.A.look('down'); }); once('bird', 6, () => S.sound('chirp', { x: 0.8 })); once('love', 6.6, () => { if (q.L) { const h = q.L.A.anchor('head'); K.love(S, h.x, h.y - 1, 4); } });
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
