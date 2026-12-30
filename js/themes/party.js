/* ========================================
   PARTY: how the living room looks and what happens there on a special day

   Which day it is comes from js/save/special-days.js, the words from
   js/data/special-words.js, the lines on the screen and her breath from
   js/ui/party.js. The room (js/themes/cabin.js) asks for the things that are up
   and lets the scene run like the opening of a room (js/themes/openings.js).

     WOL.Party.day(room)      what this room celebrates now, or null
     WOL.Party.extra(S)       the things that stand there because of it. They are not hers:
                              never saved, and out of the way while she decorates
     WOL.Party.place()        where the two of them are while it goes on
     WOL.Party.show           { day, room } while it is seen again on another day
     WOL.Party.breath(on)     she blows, or not
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp, damp, smooth, glyph, Noise } = WOL, { noise2 } = Noise, A = WOL.ItemArt, O = WOL.Openings, M = WOL.Moments, TAU = Math.PI * 2;
  const P = WOL.Party = { show: null, run: null }, { tone, grad, box, flat, ball, oval, shape, line, heart, star, leaf, flower, legs } = A.brush;
  const BRIGHT = ['#f2607e', '#ffc94d', '#58bfe0', '#8fd07a', '#b98ae6', '#ff9a5a'], GL = {}; for (const c of "▀▄'·~°♥♡✦*") GL[c] = glyph(c);

  /* ---------- What is up ---------- */

  const living = room => /\/sala$/.test(room);
  P.day = function (room) {
    if (P.show && P.show.room !== room) return null; if (P.show) return P.show.day; if (!living(room) || typeof SpecialDays === 'undefined') return null;
    const q = SpecialDays.today(); return q && SpecialDays.was(q) ? q : null;
  };
  // A free piece of the floor, w wide, as near as possible to (x, z)
  function spot(S, K, w, x, z, taken) {
    const deep = K.DEEP, F = K.FIRE, ok = (X, Z) => Math.abs(X) + w / 2 < K.HALF - 6 && !(!F.none && Math.abs(X - F.x) < F.half + w * 0.42 && Z < F.z + 46) && !K.DOORS.some(d => d.wall === 'back' ? Math.abs(X - d.at) < w / 2 + 40 && Z < 70 : Math.abs(Z - d.at) < 56 && K.HALF - Math.abs(X) - w / 2 < 50 && X < 0 === (d.wall === 'left'))
      && !S.entries.concat(taken).some(e => { const it = e.layer === 'floor' && WOL.CabinRoom.itemOf(e.id); return it && Math.abs(X - e.x) < (w + it.w) / 2 + 4 && Math.abs(Z - e.y) < 34; });
    let best = [x, z], far = 1e9; for (let X = -K.HALF + w / 2 + 8; X <= K.HALF - w / 2 - 8; X += 12) for (let Z = 40; Z <= deep - 60; Z += 14) { const d = Math.hypot(X - x, (Z - z) * 1.4); if (d < far && ok(X, Z)) { far = d; best = [X, Z]; } } return best;
  }
  const season = m => m > 11 || m < 3 ? 'snowman' : m < 6 ? 'tulips' : m < 9 ? 'sunflowers' : 'pumpkin';
  P.extra = function (S) {
    const K = M.kit(), day = P.day(K.room); if (!day) return []; const mark = K.room + JSON.stringify(S.entries.map(e => [e.id, e.x, e.y])); if (P.kept && P.kept.mark === mark && P.kept.day === day.kind) return P.kept.list;
    const out = [], floor = (id, key, w, x, z, o) => { const [X, Z] = spot(S, K, w, x, z, out), e = Object.assign({ id, key: 'party-' + key, surface: 'floor', layer: 'floor', x: X, y: Z }, o); out.push(e); return e; };
    const on = (id, key, host, x) => out.push({ id, key: 'party-' + key, surface: 'floor', layer: 'on', host: 'party-' + host, x, y: 0 }), up = (id, key, x) => out.push({ id, key: 'party-' + key, surface: 'ceiling', layer: 'ceiling', x, y: 0 });
    if (day.kind === 'us') {
      const T = floor('party-supper', 'table', 250, -10, K.DEEP * 0.55), [x, z] = [T.x, T.y]; for (const s of [-1, 1]) out.push({ id: K.SUN ? 'chair-sun' : 'chair-wood', key: 'party-chair' + s, surface: 'floor', layer: 'floor', x: x + s * 92, y: z, flip: s > 0 });
      out.push({ id: 'party-petals', key: 'party-petals', surface: 'floor', layer: 'rug', x, y: Math.min(K.DEEP - 40, z + 34) });
      [[-172, 40], [172, 40], [-128, 92], [128, 92]].forEach(([dx, dz], i) => out.push({ id: 'candles', key: 'party-light' + i, surface: 'floor', layer: 'floor', x: clamp(x + dx, -K.HALF + 26, K.HALF - 26), y: Math.min(K.DEEP - 12, z + dz) })); up('fairy-lights', 'fairy1', -150); up('fairy-lights', 'fairy2', 150);
    } else {
      const T = floor('party-table', 'table', 250, -10, K.DEEP * 0.52); on('party-cake', 'cake', 'table', 0); on('party-' + season(SpecialDays.now().m), 'season', 'table', 50); on('party-plates', 'plates', 'table', -50);
      out.push({ id: 'stool-wood', key: 'party-stool', surface: 'floor', layer: 'floor', x: T.x - 112, y: T.y - 4 }); floor('party-balloons', 'air1', 70, -K.HALF + 60, 60); floor('party-balloons', 'air2', 70, K.HALF - 60, 60, { flip: true }); floor('party-gifts', 'gifts', 100, K.HALF - 116, K.DEEP * 0.72); up('party-banner', 'banner', 0);
    }
    P.kept = { mark, day: day.kind, list: out }; return out;
  };
  P.place = () => { const e = (P.kept && P.kept.list || []).find(e => e.key === 'party-table'); return e && { name: 'party', kind: 'party', key: e.key, x: e.x, z: e.y + 40, facing: 'front', act: P.kept.day === 'us' ? 'dinner' : 'party' }; };

  /* ---------- How they are drawn ---------- */

  const part = (id, o, draw) => A.part(id, Object.assign({ id, tags: [], category: 'cozy', name: '', on: ['floor'] }, o), draw);
  // A cloth down to the floor, with a scalloped edge
  const cloth = (c, w, h, a, b) => {
    shape(c, grad(c, 0, 0, w, 0, tone(a, 0.12), a, tone(a, -0.3)), [5, 4], [w - 5, 4], [w - 1, h - 3], [1, h - 3]); for (let x = 14; x < w - 8; x += 21) line(c, 3, tone(a, -0.2), [x, 22], [x + (x - w / 2) * 0.04, h - 5]);
    for (let i = 0, n = Math.round((w - 6) / 17); i < n; i++) { const x = 4 + (i + 0.5) * (w - 8) / n; oval(c, x, 17, (w - 8) / n / 2 + 0.6, 8.5, i % 2 ? b : tone(b, -0.1)); } box(c, 3, 1, w - 6, 9, 4, b, 1.1);
  };
  part('party-table', { w: 150, h: 76, surface: { y: 5, x0: 10, x1: 140, kind: 'table' } }, (c, w, h) => cloth(c, w, h, '#f7b9c4', '#fff3e2'));
  part('party-supper', { w: 130, h: 76, does: 'table', around: 46, surface: { y: 5, x0: 10, x1: 120, kind: 'table' } }, (c, w, h) => { cloth(c, w, h, '#fbf1e4', '#fffaf0'); shape(c, grad(c, 0, 4, 0, 50, '#d8516e', '#a82f50'), [52, 2], [78, 2], [80, 44], [65, 52], [50, 44]); });
  const CANDLES = [-17, -8.5, 0, 8.5, 17], CAKE = { w: 74, h: 62, top: 20 };
  part('party-cake', { w: CAKE.w, h: CAKE.h, on: ['table'], light: { x: 37, y: 8, color: '#ffb45e', reach: 150, power: 0.5, flicker: 0.3 }, use: 'lamp' }, c => {
    oval(c, 37, 58, 36, 4.4, tone('#cfdcea', -0.3)); oval(c, 37, 56.4, 36, 4.4, '#eef5fb');
    box(c, 7, 38, 60, 18, 4, '#f6a9b8', 1.1); for (let i = 0; i < 8; i++) oval(c, 11 + i * 7.5, 40, 4.4, 4.6 + (i % 2) * 2.4, '#fffaf2'); for (let i = 0; i < 7; i++) ball(c, 13 + i * 8, 54, 2.7, 2.7, '#fff2e0');
    box(c, 16, 21, 42, 18, 4, '#fff0dc', 1.1); for (let i = 0; i < 6; i++) oval(c, 19.5 + i * 7, 23, 4, 3.6 + (i % 2) * 2, '#f2748f'); for (const x of [20, 28.5, 45.5, 54]) ball(c, x, 35.6, 2.9, 2.9, '#e0304e'); heart(c, 37, 32, 5, '#e0304e');
    CANDLES.forEach((x, i) => { box(c, 37 + x - 1.9, 10, 3.8, 12, 1, ['#7fc4ec', '#ffd35a', '#f58aa6', '#a6dc84', '#c79cf0'][i], 0.6); flat(c, 37 + x - 1.9, 14, 3.8, 1.8, '#ffffff'); });
  });
  part('party-plates', { w: 40, h: 22, on: ['table'] }, c => { for (let i = 3; i >= 0; i--) { oval(c, 20, 19 - i * 3 + 1, 18, 3.6, '#a9bdd2'); oval(c, 20, 18 - i * 3, 18, 3.4, i ? '#e6eff7' : '#fbfdff'); } oval(c, 20, 9, 9, 1.8, '#f7b9c4'); });
  part('party-gifts', { w: 104, h: 74 }, c => {
    const gift = (x, y, w, h, a, b) => { box(c, x, y + 5, w, h - 5, 2, a, 1.1); flat(c, x + w / 2 - 4, y + 5, 8, h - 5, b); box(c, x - 2, y, w + 4, 11, 2, tone(a, 0.1), 1.1); flat(c, x + w / 2 - 4, y, 8, 11, b); for (const s of [-1, 1]) oval(c, x + w / 2 + s * 6, y - 3, 6, 4, tone(b, s < 0 ? 0.1 : -0.12)); ball(c, x + w / 2, y - 2, 3.2, 3.2, b); };
    gift(30, 8, 40, 38, '#58bfe0', '#fff3d2'); gift(4, 36, 46, 38, '#f2607e', '#ffd86a'); gift(58, 42, 42, 32, '#8fd07a', '#fff6e6');
  });
  part('party-balloons', { w: 84, h: 196, fps: 6 }, (c, w, h, o) => {
    const L = [[20, 44, 0, 17, 21], [60, 36, 2, 18, 22], [40, 22, 1, 18, 22], [32, 70, 4, 15, 19], [64, 72, 3, 15, 19]], t = o.t || 0; box(c, 34, 180, 16, 15, 3, '#ffd35a', 1.1);
    L.forEach(([x, y, k, rx, ry], i) => { const dx = 3.4 * noise2(t * 0.35, i * 5.1), dy = 2 * noise2(t * 0.3, i * 7.7 + 40), X = x + dx, Y = y + dy; c.strokeStyle = 'rgba(255,250,240,.75)'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(X, Y + ry); c.quadraticCurveTo(X + (42 - X) * 0.2, 130, 42, 181); c.stroke(); });
    [3, 4, 0, 1, 2].forEach(i => { const [x, y, k, rx, ry] = L[i], X = x + 3.4 * noise2(t * 0.35, i * 5.1), Y = y + 2 * noise2(t * 0.3, i * 7.7 + 40); shape(c, tone(BRIGHT[k], -0.2), [X - 3, Y + ry + 4], [X + 3, Y + ry + 4], [X, Y + ry - 2]); ball(c, X, Y, rx, ry, BRIGHT[k], 1.1); oval(c, X - rx * 0.36, Y - ry * 0.42, rx * 0.2, ry * 0.24, 'rgba(255,255,255,.8)'); });
  });
  // One flag for each letter. They fall open one after the other. The letters are set cell by cell in
  // letters(), a drawing this small would only blur them
  const WORD = 'FELICIDADES', FLAG = 31;
  part('party-banner', { w: WORD.length * FLAG + 16, h: 76, on: ['ceiling'] }, (c, w, h, o) => {
    const u = o.stage === undefined ? 1 : o.stage, y = x => 6 + 26 * 4 * (x / w) * (1 - x / w); c.strokeStyle = '#fff2dc'; c.lineWidth = 2.8; c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y(x)); c.stroke();
    Array.from(WORD).forEach((ch, i) => {
      const e = clamp(u * (WORD.length + 3) - i, 0, 1), x = 8 + i * FLAG, a = y(x + FLAG / 2), col = BRIGHT[i % 6], q = e * e * (3 - 2 * e); if (q < 0.03) return;
      c.save(); c.translate(x, a); c.scale(1, q); shape(c, grad(c, 0, 0, 0, 38, tone(col, 0.16), col, tone(col, -0.16)), [1, 0], [FLAG - 1, 0], [FLAG - 1, 30], [FLAG / 2, 39], [1, 30]); c.restore();
    });
  });
  // Petals on the floor, thicker towards the table
  part('party-petals', { w: 330, h: 74, on: ['rug'], tags: ['rug'] }, (c, w, h, o) => {
    const n = 150 * (o.stage === undefined ? 1 : o.stage), C = ['#e23c3c', '#f79080', '#c62836', '#ffd0bc', '#f05c54']; for (let i = 0; i < n; i++) { const a = Noise.hash2(i, 3) * TAU, r = Math.pow(Noise.hash2(i, 9), 0.6), x = w / 2 + Math.cos(a) * r * w * 0.48, y = h / 2 + Math.sin(a) * r * h * 0.46, s = 3.4 + 2.4 * Noise.hash2(i, 5); c.save(); c.translate(x, y); c.rotate(Noise.hash2(i, 7) * 3); oval(c, 0, 0, s, s * 0.55, C[i % 5]); c.restore(); }
  });
  // What the year has brought
  part('party-pumpkin', { w: 40, h: 32, on: ['table'] }, c => { for (const [x, r] of [[8, 8], [32, 8], [14, 10], [26, 10], [20, 10]]) ball(c, x, 19, r, 12.5, x === 20 ? '#f08a34' : '#dd7426', 1.05); box(c, 17.4, 1, 5.4, 9, 2, '#6f8a45'); leaf && oval(c, 27, 7, 6, 2.6, '#7f9f4c'); });
  part('party-tulips', { w: 34, h: 52, on: ['table'] }, c => { box(c, 8, 28, 18, 23, 5, '#8fc4e4', 1.1); for (const [x, y, k] of [[8, 13, '#f2607e'], [17, 8, '#ffc94d'], [26, 14, '#f58aa6']]) { line(c, 2.6, '#5fa052', [17, 30], [x, y + 5]); ball(c, x, y, 5.4, 7, k, 1.1); } });
  part('party-sunflowers', { w: 40, h: 56, on: ['table'] }, c => { box(c, 11, 32, 18, 23, 4, '#f3e2c4', 1.1); for (const [x, y, r] of [[11, 18, 10], [29, 17, 10], [20, 11, 11]]) { line(c, 3, '#5f8f42', [20, 34], [x, y]); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; oval(c, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, 3.8, 3.8, '#ffc93a'); } ball(c, x, y, r * 0.45, r * 0.45, '#7a4a24'); } });
  part('party-snowman', { w: 32, h: 50, on: ['table'] }, c => { ball(c, 16, 37, 13, 12, '#f2f7fd', 0.8); ball(c, 16, 19, 9, 9, '#f8fbff', 0.8); box(c, 8, 9, 16, 4, 1, '#3d4a68'); box(c, 11, 1, 10, 9, 1, '#3d4a68'); flat(c, 8, 25, 16, 4, '#e2486a'); for (const x of [13, 19]) oval(c, x, 18, 1.6, 1.6, '#2a2433'); shape(c, '#f08a34', [16, 20], [24, 22], [16, 23]); });

  /* ---------- Hats ---------- */

  // Over what they wear anyway. Everybody in the living room has one on, as long as nothing else is on
  const HATS = { him: 'home-hat-party-him', her: 'home-hat-party-her' }, L = WOL.Looks, stamp = o => { o.party = L.version; return o; };
  P.tick = function (S) {
    const K = M.kit(), q = P.day(K.room), on = !!q && q.kind !== 'us'; if (!on && !S.hats) return; S.hats = on;
    for (const o of S.pets) { const w = o.A.wear; if (on ? !w || w.party !== L.version : w && w.party) o.A.dress(on ? stamp(Object.assign({}, L.slots(o.kind, 'default'), { hat: 'pet-hat-party' })) : null); }
    const all = [S.couple].concat(S.solo.map(o => o.A)); for (const u of [S.two].concat(S.solo)) if (u.m && u.m.cast) all.push(...u.m.cast.map(p => p.A));
    for (const C of all) if (C && !C.house && (on ? !C.own || C.own.party && C.own.party !== L.version : C.own && C.own.party)) { const o = {}; if (on) for (const k in HATS) o[k] = Object.assign({}, L.slots(k, C.context || 'default'), { hat: HATS[k] }); C.dress(on ? stamp(o) : null); }
  };

  /* ---------- Paper in the air, flames, eyelids ---------- */

  function confetti(S, q, n, x, y) {
    const R = S.rand, L = q.bits || (q.bits = []); for (let i = 0; i < n && L.length < 260; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.4, v = 22 + R() * 34; L.push({ x: x + (R() - 0.5) * 8, y: y + (R() - 0.5) * 3, vx: Math.cos(a) * v * 1.5, vy: Math.sin(a) * v * 0.62, c: WOL.Color.hex(BRIGHT[R() * 6 | 0]), s: R() * 99, f: 5 + R() * 9, k: 5 + R() * 4, lie: 0 }); }
  }
  function drift(S, q, dt) {
    if (q.bits) q.bits = q.bits.filter(b => { b.k -= dt; if (b.lie) return b.k > 0; b.vx *= Math.exp(-dt * 1.9); b.vy += (6 - b.vy) * damp(1.5, dt); b.x += (b.vx + 5 * noise2(S.t * 0.8, b.s)) * S.fine * dt; b.y += b.vy * S.fine * dt; if (b.y > S.rows * (0.66 + 0.3 * ((b.s * 7.3) % 1))) { b.lie = 1; b.k = Math.min(b.k, 3); } return b.k > 0; });
  }
  // z: where in the depth of the room. js/themes/cabin.js sorts them in between the people
  P.folk = function (S) {
    const K = M.kit(), q = P.run, out = [], T = S.byKey && S.byKey.get('party-cake'); if (T && T.show && !(S.away && S.away[T.key]) && !S.still) out.push({ z: T.z + 0.6, draw: fb => flames(K, fb, S, T, q) }); const B = S.byKey && S.byKey.get('party-banner'); if (B && B.show && !S.still) out.push({ z: B.z, draw: fb => letters(K, fb, S, B) }); if (q && q.bits && q.bits.length) out.push({ z: 1e4, draw: fb => paper(fb, S, q) }); return out;
  };
  const FONT = { F: '11111 10000 10000 11110 10000 10000 10000', E: '11111 10000 10000 11110 10000 10000 11111', L: '10000 10000 10000 10000 10000 10000 11111', I: '01110 00100 00100 00100 00100 00100 01110', C: '01111 10000 10000 10000 10000 10000 01111', D: '11110 10001 10001 10001 10001 10001 11110', A: '01110 10001 10001 11111 10001 10001 10001', S: '01111 10000 10000 01110 00001 00001 11110' }; for (const k in FONT) FONT[k] = FONT[k].split(' ');
  function letters(K, fb, S, T) {
    const u = WOL.Stage['party-banner'], w = T.it.w, l = K.light(S, T.x, T.h, T.z + 4, 1), c = [1, 0.98, 0.93].map((v, i) => v * clamp(l[i] * 1.15 + 0.12, 0, 1.05));
    if (K.at(S, T.x + FLAG, T.h, T.z).x - K.at(S, T.x, T.h, T.z).x < 6.4) return;              // too small to read, as on the map
    Array.from(WORD).forEach((ch, i) => {
      if (u !== undefined && u * (WORD.length + 3) - i < 1.7) return; const x = 8 + (i + 0.5) * FLAG, y = 6 + 104 * (x / w) * (1 - x / w) + 16, p = K.at(S, T.x - w / 2 + x, T.h + T.it.h - y, T.z), X = Math.round(p.x - 2.5), Y = Math.round(p.y * 2 - 3.5);
      FONT[ch].forEach((row, r) => { for (let k = 0; k < 5; k++) if (row[k] === '1') { const h = Y + r, a = X + k, b = h >> 1; if (fb.inside(a, b)) fb.halves(b * fb.cols + a, c[0], c[1], c[2], h & 1 ? 0 : 1, c[0], c[1], c[2], h & 1 ? 1 : 0); } });
    });
  }
  function flames(K, fb, S, T, q) {
    const lit = !S.off[T.key], up = q && q.fire, blow = q ? q.wind || 0 : 0, k0 = K.at(S, T.x, T.h + CAKE.h - 8, T.z).s;
    CANDLES.forEach((dx, i) => {
      const k = up ? up[i] : lit ? 1 : 0; if (k < 0.05) return; const p = K.at(S, T.x + dx, T.h + CAKE.h - 9, T.z), w = 0.8 + 0.2 * noise2(S.t * 7, i * 9), lean = -blow * (1.6 + noise2(S.t * 13, i * 4)), x = Math.round(p.x + lean * 0.9 - 0.5), y = Math.round(p.y - 1), j = y * fb.cols + x; if (!fb.inside(x, y)) return;
      const low = k * (1 - 0.45 * blow); fb.halves(j, 1, 0.62, 0.2, Math.min(1, low * 0.55 * w), 1, 0.86, 0.46, Math.min(1, low)); K.glow(fb, p.x + lean, p.y - 0.6, (13 + 7 * w) * k0 * 2.2, [1, 0.62, 0.26], 0.15 * low * w);
    });
  }
  function paper(fb, S, q) { for (const b of q.bits) { const x = Math.round(b.x), y = Math.floor(b.y); if (!fb.inside(x, y)) continue; const turn = b.lie ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(S.t * b.f + b.s)), a = Math.min(1, b.k), i = y * fb.cols + x, low = b.y - y > 0.5, c = b.c; fb.halves(i, c[0] * turn, c[1] * turn, c[2] * turn, low ? 0 : a, c[0] * turn, c[1] * turn, c[2] * turn, low ? a : 0); } }
  // Two eyelids. shut: 0 open, 1 closed
  P.lids = function (fb, S) {
    const s = P.shut || 0; if (s < 0.004) return; const e = s * s * (3 - 2 * s), w = fb.cols, h = fb.rows, lash = 0.12;
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const u = (c + 0.5) / w * 2 - 1, v = Math.abs((r + 0.5) / h * 2 - 1.06), rim = (1 - e) * (1.5 - 0.42 * u * u) - 0.02, k = clamp(1 - (v - rim) / lash, 0, 1) * (1 - e * 0.35) * (e > 0.995 ? 0 : 1); if (k >= 1) continue; const i = r * w + c, d = 1 - k;
      fb.br[i] = fb.br[i] * k + 0.022 * d; fb.bg[i] = fb.bg[i] * k + 0.012 * d; fb.bb[i] = fb.bb[i] * k + 0.03 * d; fb.lr[i] = fb.lr[i] * k + 0.022 * d; fb.lg[i] = fb.lg[i] * k + 0.012 * d; fb.lb[i] = fb.lb[i] * k + 0.03 * d; fb.cov[i] = Math.max(fb.cov[i], d); fb.lov[i] = Math.max(fb.lov[i], d); fb.ia[i] *= k; fb.glow[i] *= k; if (k < 0.05) fb.gl[i] = 0;
    }
  };

  /* ---------- A birthday ---------- */

  const other = w => w === 'he' ? 'she' : 'he', starOf = day => day.kind === 'him' ? 'he' : 'she';
  /* One of them plays on the stool, the one whose day it is stands at the cake */
  M.define('party', {
    cast: true, calm: true, firm: true,
    begin(K, S, u, m) {
      const T = m.T = S.byKey.get('party-table'), st = S.byKey.get('party-stool'), q = P.run; m.star = starOf(q ? q.day : P.day(K.room) || { kind: 'her' }); m.tune = Tunes.get('mananitas'); if (!T) return;
      const a = m[m.star], b = m[other(m.star)], x = st ? st.x : T.x - 112, z = st ? st.z : T.z; m.a = a; m.b = b; m.home = [T.x + 96, T.z + 8];
      K.go(m, b, x, z + 26, () => K.sit(m, b, { x, z: z + 3, seat: 45, facing: 'front', look: 'out' })); K.go(m, a, m.home[0], m.home[1], () => K.face(m, a, 'front'));
    },
    tick(K, S, u, m, dt) {
      const q = P.run, a = m.a, b = m.b; if (!q || !a || m.over) return; const x = K.across(S, b.X, b.Z);
      if (q.cheer && !m.cheered) { m.cheered = true; K.pose(m, a, 'cheering', { then: [2.4, 'standing'] }); b.A.laugh(2.6); }
      if (q.play && !m.plays) { m.plays = true; K.pose(m, b, 'strumming', { sit: true, look: 'down' }); b.A.busyness = 0.9; }
      if (m.plays && !m.rest) { const far = M.perform(K, S, m, dt, 'string', x); if (m.note) { m.note = 0; if (S.rand() < 0.5) { const h = b.A.anchor('heads'); K.notes(S, h.x + (S.rand() - 0.5) * 8, h.y - 1, 1); } } if (far > 1.02) { m.rest = true; b.A.busyness = undefined; K.pose(m, b, 'sitting', { sit: true, look: 'out' }); q.played = true; } }
      // To the cake, and leaning over it while there is breath
      if (q.ready && !m.near) { m.near = true; K.go(m, a, m.T.x + 60, m.T.z - 8, () => { K.face(m, a, 'left'); K.pose(m, a, 'standing', { look: 'each' }); m.there = true; }); }
      if (m.there) a.lieAt = -0.1 * (q.wind || 0); if (q.out && !m.glad) { m.glad = true; a.lieAt = 0; K.go(m, a, m.home[0], m.home[1], () => { K.face(m, a, 'front'); K.pose(m, a, 'cheering', { then: [2.6, 'standing'] }); }, 1.2); b.A.laugh(3); }
    },
    front(K, fb, S, u, m, p) { if (p !== m.b || p.A.name !== 'strumming') return; const h = p.A.anchor(p.who === 'she' ? 'her-hand' : 'his-hand'), s = S.P.s(p.Z), c = K.light(S, p.X, 60, p.Z + 6, 0.6); K.put(fb, S, 'guitar-lap', M.D.guitar, 92, 44, h.x + 15 * s, h.y - s, s, c, 1); },
    end(K, S, u, m) { if (m.b) m.b.A.busyness = undefined; if (m.a) m.a.lieAt = 0; }
  });

  // Where the animals sit: around the table, nobody in front of the cake
  const RING = { dog: [-176, 40, 'right'], saga: [168, 50, 'left'], pup: [84, 74, 'left'], cat: [-96, 78, 'right'], luna: [-34, 88, 'away'] };
  const sit = (S, K, T, pose) => { for (const o of S.pets) { const r = RING[o.kind]; if (r && T) K.seat(S, o, { key: 'watch', x: clamp(T.x + r[0], -K.HALF + 34, K.HALF - 34), z: Math.min(K.DEEP - 8, T.z + r[1]), h: 0, pose: pose || 'sitting', base: T.z + r[1], order: null, look: r[2], long: 90 }); } };
  const say = (a, b, soft) => { if (P.say) P.say(a, b, soft); }, W = () => SPECIAL_WORDS;
  const some = kind => WOL.Pack.list().some(k => CHARACTERS[k].kind === kind), anyCat = () => some('cat');
  // In the dark: steps, whispers, somebody giggles
  function dark(q, once) { const { S } = q; once('d1', 0.3, () => S.sound('cloth', { x: 0.3 })); once('d2', 0.7, () => { say(W().hush[0], '', true); S.sound('giggle', { x: 0.7, she: true }); }); once('d3', 1.3, () => S.sound('piece', { x: 0.55 })); once('d4', 1.8, () => { say(W().hush[1], '', true); S.sound('hop', { x: 0.4, power: 0.6 }); }); once('d5', 2.5, () => { say(W().hush[2], '', true); S.sound(anyCat() ? 'meow' : 'piece', { x: 0.6, power: 0.4 }); }); once('d6', 3.3, () => say(W().open, '')); if (q.t > 3.7) P.shut = Math.max(0, P.shut - q.dt / 0.55); }

  O.of.party = {
    long: 1e9,
    start(q) { const { S, K } = q; P.run = q; q.day = P.day(K.room); q.T = S.byKey.get('party-table'); q.C = S.byKey.get('party-cake'); q.fire = [0, 0, 0, 0, 0]; q.wind = 0; q.puff = 0; if (q.C) S.off[q.C.key] = 1; WOL.Stage['party-banner'] = 0; S.two.left = 1e6; sit(S, K, q.T); },
    tick(q, once) {
      const { S, K, t, dt } = q, w = W()[q.day.kind], bang = 3.95; dark(q, once); drift(S, q, dt); const x = q.C ? K.across(S, q.C.x, q.C.z) : 0.5;
      once('bang', bang, () => {
        say('', ''); q.cheer = true; S.sound('win', { x: 0.5 }); S.sound('horn', { x: 0.25 }); S.sound('clap', { x: 0.6 }); confetti(S, q, 90, S.cols * 0.2, S.rows * 0.7); confetti(S, q, 90, S.cols * 0.8, S.rows * 0.7); K.say(S, 'he', W().shout, 2); K.say(S, 'she', W().shout, 2);
        for (const o of S.pets) o.A.pose(CHARACTERS[o.kind].kind === 'cat' ? 'sitting' : 'happy', { then: [3, 'sitting'] });
      }); once('horn2', bang + 0.7, () => S.sound('horn', { x: 0.8 })); once('bark', bang + 0.5, () => { if (some('dog')) S.sound('bark', { x: 0.2 }); if (anyCat()) S.sound('meow', { x: 0.6 }); }); once('bark2', bang + 1.1, () => { if (some('dog')) S.sound('bark', { x: 0.75 }); });
      WOL.Stage['party-banner'] = clamp((t - bang) / 2.2, 0, 1); for (let i = 0; i < 11; i++) once('flag' + i, bang + 0.2 + i * 0.16, () => S.sound('piano', { x: 0.2 + i * 0.06, n: 72 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][i], power: 0.3 }));
      once('hello', bang + 1.9, () => say(w.hello.replace('{name}', q.day.name || ''), ''));
      once('match', bang + 4.6, () => S.sound('match', { x })); for (let i = 0; i < 5; i++) once('wick' + i, bang + 5 + i * 0.42, () => { q.burn = i + 1; if (!i && q.C) { delete S.off[q.C.key]; K.refresh(S); } S.sound('piano', { x, n: 79 + i * 2, power: 0.22 }); });
      once('play', bang + 7.6, () => { q.play = true; say('', ''); });
      once('ask', bang + 20, () => { q.ready = true; });
      once('how', bang + 22.4, () => { q.may = true; say(W().ask, W().how); });
      for (let i = 0; i < 5; i++) if (!q.gone || !q.gone[i]) q.fire[i] += ((q.burn > i ? 1 : 0) - q.fire[i]) * damp(5, dt);
      // Nobody blows? Then a certain nose does it, some time later
      if (q.may && !q.out && t > bang + 110 && !q.sneeze) { q.sneeze = 1.6; const nose = WOL.Pack.has('dog'); K.say(S, nose ? 'dog' : 'he', '¡A… chú!', 2); S.sound(nose ? 'bark' : 'puff', { x: nose ? 0.2 : 0.5, power: 0.5 }); } if (q.sneeze > 0) q.sneeze -= dt;
      const blows = q.may && !q.out && (q.hold || q.sneeze > 0); q.wind += ((blows ? 1 : 0) - q.wind) * damp(blows ? 7 : 4, dt);
      if (blows) { q.puff += dt; K.every(q, 'air', dt, 0.3, 0.34, () => S.sound('puff', { x })); if (S.rand() < dt * 26 && q.C) { const p = K.at(S, q.C.x + 34, q.C.h + CAKE.h - 12, q.C.z); K.mote(S, { x: p.x, y: p.y, vx: -16 - S.rand() * 10, vy: -0.6 + S.rand(), life: 0.5, g: GL[S.rand() < 0.5 ? '~' : '·'], c: [0.9, 0.95, 1], glow: 0.1, sway: 2 }); } }
      for (let i = 0; i < 5; i++) if (q.puff > 0.55 + (4 - i) * 0.42) { q.gone = q.gone || []; if (!q.gone[i]) { q.gone[i] = 1; q.fire[i] = 0; const p = q.C && K.at(S, q.C.x + CANDLES[i], q.C.h + CAKE.h - 6, q.C.z); if (p) for (let k = 0; k < 5; k++) K.mote(S, { x: p.x, y: p.y, vy: -1.6 - S.rand() * 1.4, life: 1.6 + S.rand(), wait: k * 0.12, g: GL[k % 2 ? '~' : '°'], c: [0.72, 0.72, 0.8], glow: 0.05, sway: 4 }); S.sound('piece', { x }); } }
      if (q.gone && q.gone.filter(Boolean).length === 5 && !q.out) { q.out = t; if (q.C) { S.off[q.C.key] = 1; K.refresh(S); } say(w.wish, ''); S.sound('secret', { x }); }
      if (q.out) {
        const s = t - q.out, at = (n, a, fn) => once('z' + n, q.out + a, fn); at(1, 0.7, () => { S.sound('clap', { x: 0.5 }); S.sound('win', { x: 0.5 }); S.sound('horn', { x: 0.3 }); confetti(S, q, 110, S.cols * 0.5, S.rows * 0.6); for (const o of S.pets) { const h = o.A.anchor('head'); K.love(S, h.x, h.y - 1, 3); if (CHARACTERS[o.kind].kind !== 'cat') o.A.pose('happy', { then: [3, 'sitting'] }); } });
        at(2, 1.6, () => { const T = q.T && K.at(S, q.T.x, 150, q.T.z); if (T) K.love(S, T.x, T.y, 14); if (some('dog')) S.sound('bark', { x: 0.7 }); }); at(3, 6.4, () => say('', '')); if (s > 7.2 && (q.played || s > 24)) q.fin = true;
      }
    },
    end(q) { const S = q.S; P.shut = 0; say('', ''); if (q.C) delete S.off[q.C.key]; S.two.left = Math.min(S.two.left, 5); for (const o of S.pets) o.left = 2 + S.rand() * 12; P.run = q.bits && q.bits.length ? { bits: q.bits, day: q.day, over: true } : null; }
  };

  /* ---------- The day of the two ---------- */

  O.of['party-us'] = {
    long: 47,
    start(q) {
      const { S, K } = q; P.run = q; q.day = P.day(K.room); q.T = S.byKey.get('party-table'); q.L = S.things.filter(T => /^party-(light|fairy)/.test(T.key)); q.old = S.things.filter(T => T.it.light && !/^party/.test(T.key) && T.key !== 'house-lamp'); for (const T of q.L.concat(q.old)) if (!S.off[T.key]) { S.off[T.key] = 1; (q.unlit || (q.unlit = [])).push(T.key); }
      WOL.Stage['party-petals'] = 0; const h = S.hour(); if (h > 5.5 && h < 20.5) { S.dusk = { h: 20.6, to: 20.6, v: 1 }; S.hourAt = 0; } S.two.left = 1e6; const R = { dog: [-190, 86, 'right'], saga: [190, 86, 'left'], pup: [70, 96, 'left'], cat: [-70, 98, 'right'], luna: [150, 30, 'left'] };
      for (const o of S.pets) { const r = R[o.kind]; if (r && q.T) K.seat(S, o, { key: 'watch', x: clamp(q.T.x + r[0], -K.HALF + 34, K.HALF - 34), z: Math.min(K.DEEP - 8, q.T.z + r[1]), h: 0, pose: o.kind === 'cat' || o.kind === 'luna' ? 'loaf' : 'lying', base: q.T.z + r[1], order: null, look: r[2], long: 90 }); }
      q.tune = Tunes.get('romance'); q.beat = undefined;
    },
    tick(q, once) {
      const { S, K, t, dt } = q, w = W().us, R = S.rand, years = SpecialDays.years(q.day); once('hush', 0.5, () => S.sound('cloth', { x: 0.4 })); once('match', 1.1, () => S.sound('match', { x: 0.5 })); once('open', 2.1, () => say(W().open, '')); if (t > 2.5) P.shut = Math.max(0, P.shut - dt / 0.9);
      once('clear', 3.6, () => say('', '')); q.L.forEach((T, i) => once('light' + i, 3.3 + i * 0.55, () => { delete S.off[T.key]; K.refresh(S); S.sound('piano', { x: K.across(S, T.x, T.z), n: [64, 68, 71, 76, 80, 83][i % 6], power: 0.32 }); }));
      WOL.Stage['party-petals'] = clamp((t - 3) / 8, 0, 1);
      if (t > 2.8 && t < 40) K.every(q, 'petal', dt, 0.1, 0.3, () => K.mote(S, { x: R() * S.cols, y: -1, vx: 1.5 - R() * 3, vy: 4 + R() * 3, life: 6 + R() * 4, g: K.GL[['•', '∙', '♥'][R() * 2.2 | 0]], c: [[0.95, 0.36, 0.5], [1, 0.62, 0.7], [1, 0.8, 0.84]][R() * 3 | 0], glow: 0.2, sway: 7 }));
      once('hello', 5.6, () => say(w.hello, years ? years === 1 ? W().years[0] : W().years[1].replace('{n}', years) : '')); once('quiet', 12.5, () => say('', ''));
      if (t > 6.6) { M.perform(K, S, q, dt, 'string', 0.12); if (q.note) q.note = 0; }
      once('wish', 38.5, () => { say(w.wish, ''); const p = q.T && K.at(S, q.T.x, 150, q.T.z); if (p) K.love(S, p.x, p.y, 14); }); once('bye', 45, () => say('', ''));
    },
    end(q) { const S = q.S; P.shut = 0; say('', ''); if (S.dusk) S.dusk.end = true; S.two.left = Math.min(S.two.left, 9); for (const o of S.pets) o.left = 4 + S.rand() * 14; P.run = null; }
  };
  // The last pieces of paper come down after the scene
  P.rest = function (S) { const q = P.run; if (q && q.over) { drift(S, q, S.dt); if (!q.bits.length) P.run = null; } };
  P.breath = on => { if (P.run) P.run.hold = on; };
})(window);
