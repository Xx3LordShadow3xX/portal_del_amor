/* ========================================
   ARRIVALS: how each animal comes home

   Before that there is only somebody prowling: a mat with a bowl by the front door of
   both living rooms, paw prints, a voice outside, a shadow in the window. When the bowl
   is full (js/engine/pack.js) the door has a story to tell, another one for each of them.
   The room (js/themes/cabin.js) lets it run like the opening of a room; the lines on the
   screen and seeing it once more: js/ui/arrivals.js. The words: js/data/pack.js.

     WOL.Arrivals.extra(S)       the mat and the bowl, as long as somebody is still missing
     WOL.Arrivals.tick(S)        the traces, between two arrivals
     WOL.Arrivals.folk(S)        what stands in the depth of the room, for drawFolk
     WOL.Arrivals.over(fb, S)    light, camera, whatever flies, the name: over the whole picture
     WOL.Arrivals.view(x, y)     where a point of the room is on the screen while the camera moves
     WOL.Arrivals.closing()      the name stands there: from now on a touch may end it
     WOL.Arrivals.pour(S, n)     hearts fall into the bowl
     WOL.Arrivals.beckon(S, key) warm light and a few hearts lead to that door for a while

   One film: film(kind, seconds, { start, tick }). q.A is the one who arrives, q.S.couple the
   two, everything in cm of the room. go() and jumpTo() move an animal, look() the camera.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp, lerp, damp, smooth, glyph, FrameBuffer, Noise } = WOL, { noise2 } = Noise, A = WOL.ItemArt, O = WOL.Openings, M = WOL.Moments, TAU = Math.PI * 2;
  const V = WOL.Arrivals = { run: null }, { tone, grad, box, flat, ball, oval, shape, line, heart, star } = A.brush, Pack = WOL.Pack;
  const G = {}; for (const c of '♥♡✦✧*·∙•°\'~+❤❀') G[c] = glyph(c);
  const calm = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const PINK = [[1, 0.42, 0.56], [1, 0.62, 0.72], [1, 0.82, 0.86], [1, 0.74, 0.46]], BRIGHT = ['#f2607e', '#ffc94d', '#58bfe0', '#8fd07a', '#b98ae6', '#ff9a5a'].map(WOL.Color.hex), GOLD = [[1, 0.86, 0.5], [1, 0.95, 0.78], [1, 0.7, 0.4]];
  const living = room => /\/sala$/.test(room), over = (t, a, b) => clamp((t - a) / (b - a), 0, 1), ease = u => u * u * (3 - 2 * u), dogs = k => CHARACTERS[k].kind === 'dog', voice = k => dogs(k) ? 'bark' : 'meow';

  /* ---------- The mat and the bowl ---------- */

  const part = (id, o, draw) => A.part(id, Object.assign({ id, tags: [], category: 'pets', name: '', on: ['floor'], use: 'bowl' }, o), draw);
  part('pack-mat', { w: 104, h: 30, on: ['rug'], tags: ['rug'] }, (c, w, h) => {
    oval(c, w / 2, h / 2 + 1, w / 2 - 1, h / 2 - 2, '#7d3f3c'); oval(c, w / 2, h / 2, w / 2 - 2, h / 2 - 3, '#d98a6a'); oval(c, w / 2, h / 2, w / 2 - 9, h / 2 - 6, '#f2c9a0'); oval(c, w / 2, h / 2, w / 2 - 14, h / 2 - 8, '#e39a7c');
  });
  part('pack-bowl', { w: 50, h: 34, fps: 5, light: { x: 25, y: 10, color: '#ff8fa8', reach: 95, power: 0.42, flicker: 0.06 } }, (c, w, h, o) => {
    const k = Pack.next(), u = k ? clamp(Pack.bowl / Math.max(1, Pack.need(k)), 0, 1) : 0, t = o.t || 0;
    oval(c, 25, 15, 21, 5.6, '#7a2238');
    // The heap grows with every heart
    const n = Math.round(u * 16) + (u > 0 ? 2 : 0); for (let i = 0; i < n; i++) { const r = Math.sqrt(Noise.hash2(i, 4)), a = Noise.hash2(i, 9) * TAU, lay = 1 - i / 18; heart(c, 25 + Math.cos(a) * r * 15 * (0.55 + 0.45 * lay), 13.5 - (1 - lay) * 9 * u + Math.sin(a) * 2.4, 4.6, ['#ff5f86', '#ff93ab', '#ffc2cf', '#ff7a6a'][i % 4]); }
    shape(c, grad(c, 0, 14, 0, 33, '#fff0e2', '#f0a08c', '#b9515f'), [3, 15], [47, 15], [42, 32], [8, 32]); oval(c, 25, 32, 17, 2.2, '#9c4050'); c.strokeStyle = '#fff8ee'; c.lineWidth = 2; c.beginPath(); c.ellipse(25, 15, 22, 5.8, 0, 0, Math.PI); c.stroke();
    heart(c, 25, 24, 5.6, Math.sin(t * 2.4) > 0.4 ? '#ff3f6c' : '#e0355c');
  });
  // What the next one left behind
  const trace = (kind, w, h, draw) => part('pack-trace-' + kind, { w, h }, draw);
  trace('cat', 26, 14, c => { oval(c, 13, 9, 11, 4, '#8f9fc4'); for (let i = 0; i < 5; i++) { c.strokeStyle = i % 2 ? '#c6d2ec' : '#7788b4'; c.lineWidth = 1.7; c.beginPath(); c.ellipse(13, 7, 9 - i, 6 - i, i * 0.7, 0, TAU); c.stroke(); } line(c, 1.6, '#c6d2ec', [20, 10], [26, 13]); });
  trace('luna', 26, 16, c => { for (let i = 0; i < 12; i++) oval(c, 13 + Math.cos(i * 2.1) * 6, 9 + Math.sin(i * 1.7) * 3, 6, 4, i % 3 ? '#4b464f' : '#94663f'); for (let i = 0; i < 9; i++) line(c, 1, '#6d6672', [13 + Math.cos(i) * 8, 9 + Math.sin(i) * 4], [13 + Math.cos(i) * 13, 9 + Math.sin(i) * 7]); });
  trace('dog', 46, 18, c => { shape(c, grad(c, 0, 0, 0, 18, '#7fa8d8', '#4f74a8', '#2f4a74'), [2, 12], [8, 5], [22, 3], [30, 8], [44, 9], [45, 15], [3, 16]); oval(c, 14, 6, 8, 3, '#dfeaf8'); for (const [x, y] of [[40, 8], [44, 10], [37, 7]]) ball(c, x, y, 2.4, 2.4, '#2a2230'); line(c, 1.4, '#dfeaf8', [38, 9], [46, 4]); });
  trace('saga', 32, 24, c => { line(c, 2.2, '#5f9a52', [30, 20], [14, 12]); oval(c, 23, 14, 4, 1.8, '#7ab464'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; oval(c, 10 + Math.cos(a) * 5, 11 + Math.sin(a) * 4, 3.6, 3, '#ffd0dc'); } ball(c, 10, 11, 3, 2.8, '#ffc84a'); });
  trace('pup', 34, 20, c => { ball(c, 12, 11, 8, 8, '#ff7f96'); oval(c, 9, 8, 2.4, 1.8, '#ffd6de'); line(c, 2.6, '#ffe9b0', [5, 13], [19, 9]); shape(c, '#d8b078', [24, 15], [33, 13], [33, 17], [24, 18]); for (const x of [24, 33]) for (const y of [13, 18]) ball(c, x, y, 2, 2, '#f0d2a0'); });

  V.extra = function () {
    const K = M.kit(), k = Pack.next(); if (!k || !living(K.room)) return []; const D = WOL.CabinRoom.DOOR; if (!D || D.none) return [];
    const film = V.run && !V.run.calm, x = D.x, out = [{ id: 'pack-mat', key: 'pack-mat', surface: 'floor', layer: 'rug', x: x + 8, y: 42 }];
    if (!film) out.push({ id: 'pack-bowl', key: 'pack-bowl', surface: 'floor', layer: 'floor', x: x + 62, y: 34 }, { id: 'pack-trace-' + k, key: 'pack-trace', surface: 'floor', layer: 'floor', x: x - 4, y: 44 });
    return out;
  };

  /* ---------- Somebody is out there ---------- */

  const PAW = (c, w, h) => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(w * 0.5, h * 0.66, w * 0.27, h * 0.24, 0, 0, 7); c.fill(); for (const [x, y] of [[0.16, 0.42], [0.38, 0.2], [0.62, 0.2], [0.84, 0.42]]) { c.beginPath(); c.ellipse(w * x, h * y, w * 0.11, h * 0.14, 0, 0, 7); c.fill(); } };
  let sniff = 9, pass = 26, shade = null, drops = [];
  V.tick = function (S) {
    const K = M.kit(), k = Pack.next(), dt = S.dt, R = S.rand; if (S.tiny) return; if (V.guide) lead(S, K, dt);
    if (!k || !living(K.room) || S.show || S.hush || S.still || typeof LoveNotes !== 'undefined' && LoveNotes.open) { shade = null; return; }
    drops = drops.filter(d => (d.t += dt) < d.long || (d.on && d.on(), false));
    if ((sniff -= dt) <= 0) {
      sniff = 30 + R() * 45; const D = WOL.CabinRoom.DOOR, w = PACK_WORDS.voices[k], p = K.at(S, D.x, 132, 0); S.sound(k === 'saga' ? 'cloth' : voice(k), { x: 0.08, power: 0.34 });
      (S.says = S.says || []).push({ unit: 'bell', text: w[R() * w.length | 0], left: 2.4, at: { x: p.x, y: p.y } });
      if (R() < 0.6) S.after.push([0.5, () => S.sound('piece', { x: 0.08, power: 0.4 })]);
    }
    if (!shade && (pass -= dt) <= 0) { pass = 45 + R() * 55; const s = R() < 0.5 ? 1 : -1, W = K.WINDOW; if (W && W.half) { shade = { k, s, t: 0, long: k === 'luna' ? 7 : dogs(k) && k !== 'saga' ? 3.4 : 5.5, A: WOL.placePet(S, { kind: k, shy: true, x: 0, y: 0, scale: 175 * S.P.s(0) * 0.92, pose: k === 'luna' ? 'sitting' : k === 'pup' || k === 'dog' ? 'running' : 'walking', facing: k === 'luna' ? 'front' : s > 0 ? 'right' : 'left', context: 'default', lighting: { body: '#0d0a16', shade: '#0d0a16', rim: '#1d1830', rimPower: 0.1, show: 0.02 } }) }; } }
    if (shade) { const q = shade; q.t += dt; if (q.t > q.long) shade = null; else { const W = K.WINDOW, u = q.t / q.long, x = q.k === 'luna' ? W.x + q.s * W.half * 0.35 : W.x + q.s * lerp(-W.half * 1.35, W.half * 1.35, u); K.stand(S, q.A, x, 0, W.y0 - (q.k === 'luna' ? 34 * (1 - ease(over(q.t, 0, 1.1)) * (1 - over(q.t, 5.8, 7))) : 6)); q.A.at.scale *= 0.92; q.A.update(dt); } }
  };
  // Only where one sees out: a shape against the sky, and for Luna two eyes
  function shadow(fb, S, K) {
    const q = shade; if (!q) return; const T = S.dusky && S.dusky.n === fb.n ? S.dusky : S.dusky = new FrameBuffer(fb.cols, fb.rows, S.atlas), p = q.A, x0 = Math.max(0, Math.floor(p.at.x - 34)), x1 = Math.min(fb.cols, Math.ceil(p.at.x + 34)), y1 = Math.min(fb.rows, Math.ceil(p.at.y + 2)), y0 = Math.max(0, y1 - 26);
    for (let r = y0; r < y1; r++) for (let c = x0; c < x1; c++) { const i = r * fb.cols + c; T.cov[i] = T.lov[i] = T.gl[i] = 0; } p.draw(T);
    for (let r = y0; r < y1; r++) for (let c = x0; c < x1; c++) { const i = r * fb.cols + c, a = T.cov[i], b = T.lov[i]; if (a + b < 0.1 || !K.outside(S, c, r)) continue; fb.halves(i, 0.035, 0.03, 0.07, a * 0.86, 0.035, 0.03, 0.07, b * 0.86); if (a + b > 1.2) fb.gl[i] = 0; }
    if (q.k === 'luna' && q.t > 1 && q.t < 6.2 && (q.t % 2.3) > 0.16) { const h = p.anchor('head'); eyes(fb, h.x, h.y, 1, (c, r) => K.outside(S, c, r)); }
  }
  function eyes(fb, x, y, k, see, wide) { const w = (wide || 2) * zoom * (Weather.renderer.fine || 1); for (const s of [-1, 1]) { const c = Math.round(x + s * w), r = Math.floor(y); if (!fb.inside(c, r) || see && !see(c, r)) continue; const i = r * fb.cols + c; fb.halves(i, 1, 0.82, 0.3, k, 0.96, 0.7, 0.2, k); fb.gl[i] = 0; fb.glow[i] = Math.max(fb.glow[i], 1.1 * k); if (wide > 2) { const j = i + s; fb.halves(j, 0.9, 0.62, 0.16, 0.7 * k, 0.9, 0.62, 0.16, 0.5 * k); fb.gl[j] = 0; } } }

  // Hearts out of her hand into the bowl
  V.pour = function (S, n) {
    const D = WOL.CabinRoom.DOOR, many = Math.min(14, Math.ceil(n / 4)); if (S.tiny || calm.matches) return;
    for (let i = 0; i < many && drops.length < 60; i++) drops.push({ t: -i * 0.05, long: 0.55 + S.rand() * 0.25, x: (S.rand() - 0.5) * 60, h: 120 + S.rand() * 50, c: PINK[S.rand() * 4 | 0], on: i % 2 ? null : () => { S.sound('piano', { x: 0.12, n: 74 + [0, 2, 4, 7, 9][S.rand() * 5 | 0], power: 0.2 }); } }); void D;
  };
  V.warm = 0;                                        // the bowl under her hand, from js/ui/arrivals.js

  // The way to a door: light under it and through it, and hearts that go there
  V.beckon = function (S, key) { V.guide = { key, t: 0, next: 0 }; };
  function lead(S, K, dt) {
    const g = V.guide, d = K.DOORS.find(d => d.key === g.key); g.t += dt; if (!d || g.t > 26 || S.show) { V.guide = null; return; }
    if (calm.matches || (g.next -= dt) > 0) return; g.next = 0.16; const side = d.wall !== 'back', X = side ? (d.wall === 'left' ? -1 : 1) * (K.HALF - 24) : d.at, Z = side ? d.at : 40, from = [0, K.DEEP * 0.8], u = (g.t * 0.32) % 1, x = lerp(from[0], X, ease(u)) + (S.rand() - 0.5) * 16, z = lerp(from[1], Z, ease(u)) + (S.rand() - 0.5) * 10, p = K.at(S, x, 8 + 16 * Math.abs(Math.sin(u * 9)), z);
    K.mote(S, { x: p.x, y: p.y, vy: -1, life: 1.5, g: G[S.rand() < 0.7 ? '♥' : '✧'], c: GOLD[S.rand() * 3 | 0], glow: 0.7, sway: 0.6 });
  }
  function doorlight(fb, S, K) {
    const g = V.guide, d = g && K.DOORS.find(d => d.key === g.key); if (!d) return; const a = smooth(0, 1.2, g.t) * smooth(26, 22, g.t) * (0.8 + 0.2 * Math.sin(g.t * 2.6)), side = d.wall !== 'back', s = d.wall === 'left' ? -1 : 1, X = side ? s * (K.HALF - 10) : d.at, Z = side ? d.at : 6, p = K.at(S, X, 70, Z), f = K.at(S, side ? X - s * 50 : X, 0, side ? Z : Z + 40);
    K.glow(fb, p.x, p.y, 105 * p.s, [1, 0.66, 0.3], 0.5 * a); K.glow(fb, f.x, f.y, 90 * f.s, [1, 0.7, 0.34], 0.42 * a);
  }

  V.folk = function (S) {
    const K = M.kit(), out = [], k = Pack.next(), q = V.run; if (S.tiny || S.still) return out; if (V.guide) out.push({ z: -40, draw: fb => doorlight(fb, S, K) });
    if (q && q.props) for (const p of q.props) if (!p.gone) out.push({ z: p.z, draw: fb => p.draw(fb, p) });
    if (!k || !living(K.room) || q) return out; const D = WOL.CabinRoom.DOOR, big = dogs(k) && k !== 'pup';
    if (shade) out.push({ z: -60, draw: fb => shadow(fb, S, K) });
    // In from the door, once to the bowl, and away again
    out.push({ z: -30, draw: fb => { const c = S.id && K.SUN ? [0.5, 0.3, 0.22] : [0.92, 0.95, 1], w = big ? 13 : 9; [[-30, 30, -4], [-14, 44, 4], [4, 56, -4], [24, 64, 4], [46, 70, -4], [70, 78, 4], [92, 92, -3], [108, 108, 3]].forEach(([x, z, y], i) => { const p = K.at(S, D.x + x, 0, z + y), l = K.light(S, D.x + x, 4, z, 0.5); K.put(fb, S, 'trace-paw' + (big ? 2 : 1), PAW, w * 1.5, w, p.x, p.y, p.s, c.map((v, n) => v * l[n]), 0.62 - i * 0.05); }); } });
    // A small heart above the bowl, so that one sees it from everywhere
    out.push({ z: 64, draw: fb => {
      const p = K.at(S, D.x + 62, 66 + 4 * Math.sin(S.t * 2.1), 34), e = 0.65 + 0.35 * Math.sin(S.t * 3.2), u = Pack.need(k) ? Pack.bowl / Pack.need(k) : 1; K.glow(fb, p.x, p.y, 10 + 3 * V.warm, [1, 0.4, 0.55], (0.28 + 0.25 * V.warm + 0.2 * u) * e);
      K.put(fb, S, 'bowl-heart' + (V.warm > 0.5 ? 2 : 1), (c, w, h) => heart(c, w / 2, h / 2, w * 0.4, V.warm > 0.5 ? '#ff6f92' : '#ff4f7a'), 22, 20, p.x, p.y, p.s * (1 + 0.12 * e), [1.1, 1.1, 1.1], 1);
      for (const d of drops) if (d.t > 0) { const v = d.t / d.long, r = K.at(S, D.x + 62 + d.x * (1 - v), lerp(d.h, 22, v * v), 36), c = Math.round(r.x), l = Math.round(r.y); if (fb.inside(c, l)) fb.ink(l * fb.cols + c, G['♥'], d.c[0], d.c[1], d.c[2], 1, 0.6); }
    } });
    return out;
  };

  /* ---------- Tools of the films ---------- */

  // x: 0..1 for the ear
  const ear = (q, x, z) => q.K.across(q.S, x, z || 120), sound = (q, n, x, o) => q.S.sound(n, Object.assign({ x: ear(q, x) }, o));
  const say = (q, who, text, s) => q.K.say(q.S, who, text, s || 2), couple = q => q.S.couple;
  // Something small that flies. In cells, on top of everything; sky: only behind the glass
  function bit(q, o) { if (q.bits.length < 760) q.bits.push(Object.assign({ vx: 0, vy: 0, down: 0, drag: 0, life: 1.4, t: 0, wait: 0, sway: 0, s: q.S.rand() * 99, g: 0, c: [1, 1, 1], glow: 0.4 }, o)); }
  function burst(q, x, y, n, o) { const R = q.S.rand; o = Object.assign({ v: 26, set: PINK, g: '♥♥✦', life: 1.5, down: 9, drag: 1.4 }, o); for (let i = 0; i < n; i++) { const a = (o.from === undefined ? 0 : o.from) + R() * (o.wide || TAU), v = o.v * (0.3 + 0.7 * R()); bit(q, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.52, down: o.down, drag: o.drag, life: o.life * (0.6 + 0.6 * R()), wait: (o.wait || 0) * R(), g: o.block ? 0 : G[o.g[R() * o.g.length | 0]], c: o.set[R() * o.set.length | 0], glow: o.glow === undefined ? 0.6 : o.glow, sky: o.sky, turn: o.block ? 5 + R() * 9 : 0, sway: o.sway || 0 }); } }
  const at = (q, x, h, z) => q.K.at(q.S, x, h, z), headOf = o => o.A.anchor('head');
  const love = (q, o, n) => { const h = headOf(o); burst(q, h.x, h.y - 1, n, { v: 9, from: -2.6, wide: 2.1, down: -2, drag: 1.2, life: 1.8, g: '♥♥♡' }); };
  // The camera. x, h, z in the room, zoom 1 = all of it. slow: how lazily it follows
  function look(q, x, h, z, zoom, slow, low) { q.eye = { x, h, z, zoom, slow: slow || 1.6, low: low || 0 }; }
  // Both turn their heads there, but one still sees their faces
  const gaze = (q, p) => couple(q).look({ x: p.x, y: p.y, part: 0.56 });
  const wide = (q, slow) => look(q, 0, 90, 120, 1, slow);

  function put(q, o, x, z, h) { q.K.stand(q.S, o.A, x, z, h || 0); o.h = h || 0; }
  /* Along these points, round the corners. v: cm in a second. gait: what the legs do */
  function go(q, o, list, w) {
    const K = q.K, S = q.S; w = w || {}; let pts = [[o.A.X, o.A.Z]];
    for (const [x, z] of list) { const [a, b] = pts[pts.length - 1], way = !w.straight && K.wayTo(S, a, b, x, z, 6, o) || [[a, b], [x, z]]; pts = pts.concat(way.slice(1)); }
    const line = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 12)); for (let k = 0; k < n; k++) { const t = k / n, f = d => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t * t * t); line.push([f(0), f(1)]); } } line.push(pts[pts.length - 1]);
    const len = [0]; for (let i = 1; i < line.length; i++) len[i] = len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    o.mv = Object.assign({ line, len, long: len[len.length - 1], at: 0, v: w.dash ? w.v : 10, want: w.v || 90, soft: true }, w, { v: w.dash ? w.v : 10 }); o.fl = null; o.air = null; o.A.pose(w.gait || (w.v > 170 ? 'running' : w.v > 95 ? 'trotting' : 'walking'), { seconds: 0.2 });
  }
  const pointAt = (m, d) => { let i = 1; while (i < m.line.length - 1 && m.len[i] < d) i++; const a = m.line[i - 1], b = m.line[i], t = clamp((d - m.len[i - 1]) / Math.max(0.01, m.len[i] - m.len[i - 1]), 0, 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };
  // Through the air to x, z, h. high: how far above the straight line
  function jumpTo(q, o, x, z, h, w) { w = w || {}; const a = o.A; o.mv = null; o.fl = Object.assign({ x0: a.X, z0: a.Z, h0: o.h || 0, x, z, h: h || 0, t: 0, long: 0.7, high: 40 }, w); a.pose('jumping', { seconds: 0.12 }); a.face(Math.atan2(x - a.X, z - a.Z), 0.15); o.air = w.air || Math.max(a.Z, z) + 6; }
  function drive(q, o, dt) {
    const a = o.A, m = o.mv, f = o.fl;
    if (m) {
      const left = m.long - m.at, brake = m.dash ? 1 : clamp(left / (m.want * 0.4), 0.16, 1); m.v += (m.want * brake - m.v) * damp(m.v < m.want ? 4 : 8, dt); const step = Math.min(left, m.v * dt); m.at += step; const p = pointAt(m, m.at), e = pointAt(m, m.at + 14 + m.v * 0.06), dx = e[0] - p[0], dz = e[1] - p[1];
      put(q, o, p[0], p[1], 0); if (Math.hypot(dx, dz) > 1) a.steer(Math.atan2(dx, dz), step * a.at.scale / 175, dt);
      if (m.each) m.each(p, step); if (m.at >= m.long - 0.3) { o.mv = null; if (m.then) m.then(); else a.pose('standing', { seconds: 0.25 }); }
    } else if (f) {
      f.t += dt; const u = clamp(f.t / f.long, 0, 1); put(q, o, lerp(f.x0, f.x, u), lerp(f.z0, f.z, u), lerp(f.h0, f.h, u) + 4 * f.high * u * (1 - u)); a.fly = Math.cos(u * Math.PI); if (f.each) f.each(u);
      if (u >= 1) { o.fl = null; a.fly = null; a.land(1); if (!f.air) o.air = null; if (f.then) f.then(); else a.pose('sitting', { seconds: 0.4 }); }
    } else put(q, o, a.X, a.Z, o.h);
  }

  // Down onto the floor, both of them, with a lap for whoever is coming
  function kneel(q, s) { if (q.low) return; q.low = true; const C = couple(q); C.face('front', 0.3); C.seat = 0; C.pose('sitting', { sit: true, seconds: s === undefined ? 0.9 : s, look: 'down' }); q.S.sound('cloth', { x: ear(q, q.home[0]), power: 0.5 }); }
  const lap = q => [q.home[0] + 4, q.home[1] + 9, 15];
  // In it: the first cuddle
  function cuddle(q, pose) { const o = q.A, [x, z, h] = lap(q); o.mv = o.fl = null; put(q, o, x, z, h); o.air = q.home[1] + 12; o.A.face(0.5, 0.3); o.A.pose(pose || 'cuddling', { seconds: 0.4 }); couple(q).look('down'); }
  function lick(q, n) { const S = q.S; love(q, q.A, n || 6); S.sound('purr', { x: ear(q, q.home[0]), power: 0.8 }); }
  // Those who live here already: they watch, and in the end they are as glad as everybody
  function others(q, list) { q.rest = q.S.pets.filter(o => o !== q.A); q.rest.forEach((o, i) => { const [x, z, f] = list[i % list.length]; o.mode = 'film'; o.spot = null; o.air = null; put(q, o, clamp(x, -q.K.HALF + 44, q.K.HALF - 44), Math.min(q.K.DEEP - 10, z), 0); o.A.pose('sitting', { seconds: 0 }); o.A.face(f, 0); }); }
  const around = q => { const [x, z] = q.home; return [[x - 128, z + 6, 'right'], [x + 128, z + 8, 'left'], [x - 84, z + 36, 'right'], [x + 92, z + 38, 'left']]; };
  const glad = q => { for (const o of q.rest) { o.A.pose('happy', { then: [2.4, 'sitting'] }); if (dogs(o.kind)) o.A.hop(0.7); love(q, o, 3); } };
  const wobble = (q, x, r) => { for (const T of q.S.moving) if (!T.door && !T.jump && Math.abs(T.x - x) < r) T.jump = { kind: 'shake', t: 0, dir: 1 }; };

  function name(q) { if (q.sign) return; const h = headOf(q.A); q.sign = { t: 0, x: h.x, y: h.y, px: letters(CHARACTERS[q.kind].name) }; q.S.sound('win', { x: 0.5 }); q.S.sound('secret', { x: 0.5 }); look(q, q.home[0], 44, q.home[1], 1.8, 0.9, 0.19); q.spot = [q.home[0], 40, q.home[1], 120]; q.key = 0.01; couple(q).pose('arm-around', { sit: true, look: 'down', seconds: 0.7 }); portrait(q); }
  // Sitting up before them, for everybody to see: so this is who it is. After that, back into their arms
  function portrait(q) { const o = q.A, big = dogs(q.kind) && q.kind !== 'pup', [x, z] = q.home; jumpTo(q, o, x + (big ? 52 : 46), z + 15, 0, { long: 0.42, high: 12, air: z + 14, then: () => { o.A.pose('sitting', { seconds: 0.45 }); o.A.face(-0.3, 0.35); o.A.look(null); q.shown = 0.01; } }); }
  const FONT = { A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111', D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000', G: '01111 10000 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '01110 00100 00100 00100 00100 00100 01110', J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 01010 00100 00100 00100 01010 10001', Y: '10001 01010 00100 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111' };
  function letters(text) { const px = []; let x = 0; for (const ch of text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()) { const f = FONT[ch]; if (f) f.split(' ').forEach((row, y) => { for (let i = 0; i < 5; i++) if (row[i] === '1') px.push([x + i, y]); }); x += f ? 6 : 3; } px.wide = Math.max(1, x - 1); return px; }

  /* ---------- One film ---------- */

  const FILMS = {};
  const film = (kind, d) => { FILMS[kind] = d; };
  V.begin = function (S, kind, again) {
    const K = M.kit(), q = { S, K, kind, again: !!again, t: 0, dt: 0, said: {}, bits: [], props: [], calm: calm.matches, dark: 0, blue: 0, glow: 0, cam: { x: 0, y: 0, z: 1 }, iris: 0, ready: false };
    // Watched once more: somebody who is here already takes the part again
    V.run = q; q.d = { long: 1e9, tick: (_, once) => tick(q, once), draw() {}, end: () => finish(q) }; if (q.calm) stage(q); K.refresh(S); return q;
  };
  // Everybody on their places. Nobody sees this: the picture is closed at that moment
  function stage(q) {
    const S = q.S, K = q.K, D = WOL.CabinRoom.DOOR; q.ready = true; q.door = [D.x, 60]; const F = FILMS[q.kind], goal = F.home ? F.home(K) : [30, K.DEEP * 0.74], spots = [[0, 0], [30, 6], [-40, 0], [60, 14], [-80, 10], [90, 20], [-20, 26], [40, 30]].map(([x, z]) => [goal[0] + x, Math.min(K.DEEP - 26, goal[1] + z)]);
    q.home = spots.find(([x, z]) => K.free(S, x, z, 38, 'two')) || goal; K.onStage(S, { name: 'stand', kind: 'floor', x: q.home[0], z: q.home[1], facing: 'front' });
    const was = S.pets.findIndex(o => o.kind === q.kind); if (was >= 0) S.pets.splice(was, 1); q.A = K.newPet(S, q.kind); q.A.mode = 'film'; q.A.spot = null; put(q, q.A, D.x, -26, 0); q.A.A.veil = 0; others(q, around(q));
    if (q.calm) { const C = couple(q); q.low = true; C.seat = 0; C.pose('sitting', { sit: true, seconds: 0, look: 'down' }); q.A.A.veil = 1; cuddle(q); return; }
    q.fine = K.finer(S, FINE); q.t0 = q.t; q.f = FILMS[q.kind]; look(q, D.x + 20, 60, 40, 1.32, 99); q.cut = true; q.f.start(q);
  }
  const IRIS = 0.85, FINE = 1.75;                                         // FINE: how much finer the room is painted for the camera
  function tick(q, once) {
    const S = q.S, dt = q.dt; q.t += 0;
    if (q.calm) { q.dark = 0.34 * over(q.t, 0, 1); once('purr', 1, () => { S.sound(dogs(q.kind) ? 'twinkle' : 'purr', { x: 0.5 }); love(q, q.A, 4); }); once('name', 1.6, () => name(q)); once('love', 3.4, () => love(q, q.A, 4)); once('card', 2.6, () => card(q)); }
    else if (!q.ready) { q.iris = over(q.t, 0, IRIS); if (q.t >= IRIS + 0.1) stage(q); }
    else { const t = q.t - q.t0; q.iris = 1 - over(t, 0.1, 1); q.f.tick(q, t, (n, a, fn) => { if (t >= a && !q.said['f' + n]) { q.said['f' + n] = 1; fn(); } }); }
    if (q.A) { drive(q, q.A, dt); for (const o of q.rest) drive(q, o, dt); }
    if (q.closed && (q.closed += dt) > 13) q.fin = true; if (q.shown && (q.shown += dt) > 6) { q.shown = 0; const o = q.A, [x, z, h] = lap(q); jumpTo(q, o, x, z, h, { long: 0.45, high: 16, air: z + 4, then: () => { cuddle(q); lick(q, 9); } }); }
    if (q.sign) q.sign.t += dt;
    move(q, dt);
  }
  // The name stands there, and what there is to say about whoever it is
  function card(q) { if (!q.closed) { q.closed = 0.01; if (V.say) V.say(q.kind); } }
  V.closing = () => !!V.run && !!V.run.closed;
  function finish(q) {
    const S = q.S, K = q.K; V.run = null; S.shine = q.fine = null; for (const k of q.unlit || []) delete S.off[k]; if (S.dusk) S.dusk.end = true; if (V.say) V.say(null);
    if (!q.ready) stage(q); const [x, z] = q.home, o = q.A, C = couple(q); o.A.fly = null; o.A.veil = 1; o.mv = o.fl = null; o.air = null; o.shine = 0; o.A.pose('sitting', { seconds: 0.5 });
    if (!q.again && Pack.next() === q.kind) Pack.welcome(K.room);
    const seat = (p, X, Z, f) => { p.mode = 'stay'; p.clock = 0; p.spot = { key: 'watch', x: clamp(X, -K.HALF + 44, K.HALF - 44), z: Math.min(K.DEEP - 8, Z), h: 0, pose: 'sitting', base: Z, order: null, look: null, long: 14 }; p.left = 7 + S.rand() * 14; p.h = 0; if (f !== undefined) p.A.face(f, 0.4); };
    seat(o, x + 58, z + 10, -0.9); for (const p of q.rest) seat(p, p.A.X, p.A.Z);
    C.pose('standing', { seconds: 0.5 }); S.two.place = { name: 'beside', kind: 'pet', key: 'pet-' + q.kind, pet: q.kind, x, z, facing: 'right', act: 'pet' }; K.settleDown(S); K.refresh(S);
  }

  /* ---------- Over the picture ---------- */

  function move(q, dt) {
    const S = q.S, e = q.eye, c = q.cam; if (e && S.P.slim) follow(q, e, q.cut ? 1 : damp(e.slow, dt)); if (e) { const p = at(q, e.x, e.h, e.z), k = q.cut ? 1 : damp(e.slow, dt); q.cut = false; c.x += (p.x - c.x) * k; c.y += (p.y * S.aspect - e.low * S.H / e.zoom - c.y) * k; c.z += (e.zoom - c.z) * k; }
    if (q.dim !== undefined) q.dark += (q.dim - q.dark) * damp(1.6, dt); if (q.flash) { q.flash.k -= dt * 1.5; if (q.flash.k <= 0) q.flash = null; } if (q.shock > 0) q.shock -= dt; if (q.key) q.key += (1 - q.key) * damp(1.4, dt);
    q.bits = q.bits.filter(b => { if ((b.wait -= dt) > 0) return true; b.t += dt; const d = Math.exp(-dt * b.drag); b.vx *= d; b.vy = b.vy * d + b.down * dt; b.x += (b.vx + (b.sway ? b.sway * noise2(S.t * 0.8, b.s) : 0)) * S.fine * dt; b.y += b.vy * S.fine * dt; return b.t < b.life && b.y < S.rows + 3; });
  }
  // On a narrow screen the room is wider than the picture: the picture goes along, and what flies about goes with it
  function follow(q, e, k) { const S = q.S, was = S.cam; S.pan.hold = 1; S.pan.v = 0; q.K.panTo(S, S.pan.x + (S.P.X(e.x, e.z) - S.cols / 2 - S.pan.x) * k); const d = S.cam - was; for (const A of [couple(q), q.A && q.A.A, ...(q.rest || []).map(o => o.A)]) if (A && A.at && A.Z !== undefined) A.at.x = S.P.X(A.X, A.Z) - S.cam; if (!d) return; q.cam.x -= d; for (const b of q.bits) b.x -= d; if (q.sign) q.sign.x -= d; }
  // From here on the room is painted finer, and whoever is in it is drawn as large as they are seen (js/themes/cabin.js, "Nearer")
  V.near = S => { const q = V.run; return !!q && q.S === S && !q.calm && q.ready && q.cam.z > 1.004; };
  const seen = q => { const S = q.S, c = q.cam, z = c.z; return { z, x: clamp(c.x, S.W / 2 / z, S.W - S.W / 2 / z), y: clamp(c.y, S.H / 2 / z, S.H - S.H / 2 / z) }; };
  V.view = function (x, y) { const q = V.run; if (!q || q.calm || q.cam.z < 1.004) return null; const S = q.S, v = seen(q); return { x: (x - v.x) * v.z + S.W / 2, y: ((y * S.aspect - v.y) * v.z + S.H / 2) / S.aspect }; };
  V.seen = seen; let copy = null, zoom = 1;
  V.over = function (fb, S) {
    const q = V.run; if (!q) return;
    if (V.near(S)) { const v = seen(q), j = q.shock > 0 ? Math.sin(S.t * 60) * q.shock * 1.6 : 0; v.x += j / v.z; q.K.enlarge(fb, S, v, q.fine); zoom = v.z; try { q.K.nearer(fb, S, v, q.fine, lens => { q.K.folk(fb, S); shades(fb, S, q, lens); }); } finally { zoom = 1; } }
    else shades(fb, S, q, null);
    if (q.iris > 0.002) iris(fb, S, q);
    if (q.white > 0.01) for (let i = 0; i < fb.n; i++) { fb.back(i, 1, 0.96, 0.88, q.white); fb.ia[i] *= 1 - q.white; }
    if (q.sign) sign(fb, S, q);
  };
  // The light, and whatever flies. lens: where a cell of the room is in the picture now
  function shades(fb, S, q, lens) {
    const K = q.K, { cols, rows } = fb, a = S.aspect, X = lens ? lens.X : x => x, Y = lens ? lens.Y : y => y;
    // The light of the room, and a circle that stays bright round whoever it is about
    const dark = clamp(q.dark, 0, 0.94), warm = q.glow, sp = q.spot && at(q, q.spot[0], q.spot[1], q.spot[2]), rad = q.spot ? q.spot[3] * zoom : 0, fx = q.flash ? X(q.flash.x) : 0;
    if (dark > 0.01 || warm > 0.01 || q.flash) for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
      let d = dark; if (sp) { const n = Math.hypot(c - sp.x, (r - sp.y) * a) / rad; d *= smooth(0.35, 1.15, n); } const k = 1 - d, b = q.blue * d, f = q.flash ? q.flash.k * 0.34 * Math.exp(-Math.pow((c - fx) / (cols * 0.32 * zoom), 2)) : 0, l = warm * (0.55 + 0.45 * smooth(rows * 0.2, rows, r)), F = q.flash ? q.flash.c : [0, 0, 0];
      const mr = k * (1 + 0.24 * l) + f * F[0], mg = k * (1 + 0.08 * l) + f * F[1], mb = k * (1 - 0.1 * l) + f * F[2], pr = b * 0.035 + l * 0.05, pg = b * 0.055 + l * 0.016, pb = b * 0.14 + l * 0.018;
      fb.br[i] = fb.br[i] * mr + pr; fb.bg[i] = fb.bg[i] * mg + pg; fb.bb[i] = fb.bb[i] * mb + pb; fb.lr[i] = fb.lr[i] * mr + pr; fb.lg[i] = fb.lg[i] * mg + pg; fb.lb[i] = fb.lb[i] * mb + pb; fb.ir[i] = fb.ir[i] * mr + pr; fb.ig[i] = fb.ig[i] * mg + pg; fb.ib[i] = fb.ib[i] * mb + pb; fb.glow[i] *= k;
    }
    // The light that falls on them while the name stands there
    if (q.key) { const p = at(q, q.home[0] + 4, 34, q.home[1]), R = 105 * p.s, y0 = Math.max(0, Math.floor(p.y - R / a)), y1 = Math.min(rows, p.y + R / a); for (let r = y0; r < y1; r++) for (let c = Math.max(0, Math.floor(p.x - R)); c < Math.min(cols, p.x + R); c++) { const n = 1 + 0.5 * q.key * smooth(1, 0.25, Math.hypot(c - p.x, (r - p.y) * a) / R), i = r * cols + c; if (n < 1.004) continue; for (const [k, w] of [['br', 1], ['bg', 0.97], ['bb', 0.88], ['lr', 1], ['lg', 0.97], ['lb', 0.88], ['ir', 1], ['ig', 0.97], ['ib', 0.88]]) fb[k][i] *= 1 + (n - 1) * w; } }
    if (q.beam > 0.01) moonbeam(fb, q); if (q.lights) for (const l of q.lights) { const p = at(q, l.x, l.h, l.z); K.glow(fb, p.x, p.y, l.r * p.s, l.c, l.k * (l.beat ? 0.85 + 0.15 * Math.sin(S.t * 3 + l.x) : 1)); }
    if (q.eyes) { const e = q.eyes, p = at(q, e.x, e.h, e.z); if (e.k > 0.02 && !e.shut) eyes(fb, p.x, p.y, e.k, null, 3); }
    if (q.lid) { const h = q.A.A.anchor('top'), s = S.P.s(q.A.A.Z); K.put(fb, S, 'box-lid', LID, 82, 15, h.x, h.y - 1, s * 0.8, K.light(S, q.A.A.X, 40, q.A.A.Z, 0.7)); }
    if (q.flower && q.A.A.veil > 0.6) { const p = q.flower === 'mouth' ? q.A.A.anchor('mouth') : at(q, q.flower[0], 4, q.flower[1]), s = S.P.s(q.flower === 'mouth' ? q.A.A.Z : q.flower[1]); K.put(fb, S, 'arrival-flower', FLOWER, 26, 20, p.x + (q.flower === 'mouth' ? q.A.A.dir * 4 * s : 0), p.y, s, [1.05, 1, 1]); }
    for (const b of q.bits) if (b.wait <= 0) { const by = Y(b.y), x = Math.round(X(b.x)), y = Math.floor(by); if (!fb.inside(x, y) || b.sky && !K.outside(S, x, y)) continue; const k = Math.min(1, (b.life - b.t) * 2.4), i = y * cols + x, c = b.c; if (b.g) fb.ink(i, b.g, c[0], c[1], c[2], k, b.glow * k); else { const n = 0.4 + 0.6 * Math.abs(Math.sin(S.t * b.turn + b.s)), low = by - y > 0.5; fb.halves(i, c[0] * n, c[1] * n, c[2] * n, low ? 0 : k, c[0] * n, c[1] * n, c[2] * n, low ? k : 0); if (n > 0.6 && x + 1 < cols) fb.halves(i + 1, c[0] * n, c[1] * n, c[2] * n, low ? 0 : k, c[0] * n, c[1] * n, c[2] * n, low ? k : 0); } }
  }
  // The finished picture, larger, with its characters: for js/themes/fitting.js
  function closer(fb, S, q) {
    const { cols, rows } = fb, a = S.aspect, { x: cx, y: cy, z } = seen(q); if (!copy || copy.n !== fb.n) copy = new FrameBuffer(cols, rows, fb.atlas); const A = copy; A.copyFrom(fb); const j = q.shock > 0 ? Math.sin(S.t * 60) * q.shock * 1.6 : 0; let was = -1, k2 = 1;
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
      const x = (c + 0.5 + j - S.W / 2) / z + cx, x0 = clamp(Math.floor(x - 0.5), 0, cols - 1), x1 = Math.min(cols - 1, x0 + 1), fx = clamp(x - 0.5 - x0, 0, 1);
      for (let e = 0; e < 2; e++) {
        const y = (((r + 0.25 + e * 0.5) * a - S.H / 2) / z + cy) / a * 2 - 0.5, y0 = clamp(Math.floor(y), 0, rows * 2 - 1), y1 = Math.min(rows * 2 - 1, y0 + 1), fy = clamp(y - y0, 0, 1), i0 = (y0 >> 1) * cols, i1 = (y1 >> 1) * cols, u = y0 & 1, v = y1 & 1;
        const k00 = (1 - fx) * (1 - fy), k10 = fx * (1 - fy), k01 = (1 - fx) * fy, k11 = fx * fy, mix = (p, n) => p[i0 + x0] * k00 + p[i0 + x1] * k10 + n[i1 + x0] * k01 + n[i1 + x1] * k11, R = mix(u ? A.lr : A.br, v ? A.lr : A.br), Gn = mix(u ? A.lg : A.bg, v ? A.lg : A.bg), B = mix(u ? A.lb : A.bb, v ? A.lb : A.bb);
        if (e) { fb.lr[i] = R; fb.lg[i] = Gn; fb.lb[i] = B; } else { fb.br[i] = R; fb.bg[i] = Gn; fb.bb[i] = B; }
      }
      const n = clamp(Math.floor((((r + 0.5) * a - S.H / 2) / z + cy) / a), 0, rows - 1) * cols + clamp(Math.floor(x), 0, cols - 1); fb.gl[i] = A.gl[n]; if (n === was) k2 = 0.25; else k2 = 1; was = n; fb.ir[i] = A.ir[n]; fb.ig[i] = A.ig[n]; fb.ib[i] = A.ib[n]; fb.ia[i] = A.ia[n] * k2; fb.glow[i] = A.glow[n]; fb.cov[i] = fb.lov[i] = 1;
    }
  }
  V.closer = closer;
  // The picture closes to a heart, and opens again out of it
  function iris(fb, S, q) {
    const a = S.aspect, D = WOL.CabinRoom.DOOR, p = q.ready ? { x: fb.cols / 2, y: fb.rows * 0.52 } : at(q, D.x + 40, 40, 34), e = 1 - ease(q.iris), big = Math.hypot(fb.cols, fb.rows * a) * 0.95 * Math.pow(e, 1.5) + 0.01;
    for (let r = 0, i = 0; r < fb.rows; r++) for (let c = 0; c < fb.cols; c++, i++) for (let h = 0; h < 2; h++) {
      const x = (c + 0.5 - p.x) / big, y = -((r + 0.25 + h * 0.5 - p.y) * a) / big + 0.12, v = Math.pow(x * x * 1.5 + y * y * 1.5 - 0.42, 3) - x * x * 1.84 * y * y * y * 1.84, k = clamp(v * big * 0.5 + 0.5, 0, 1); if (k <= 0) continue; const rim = k < 1 ? 0.5 : 0;
      if (h) { fb.lr[i] = lerp(fb.lr[i], 0.05 + rim, k); fb.lg[i] = lerp(fb.lg[i], 0.015 + rim * 0.3, k); fb.lb[i] = lerp(fb.lb[i], 0.045 + rim * 0.45, k); fb.ia[i] *= 1 - k; fb.glow[i] *= 1 - k; if (k > 0.9) fb.gl[i] = 0; } else { fb.br[i] = lerp(fb.br[i], 0.05 + rim, k); fb.bg[i] = lerp(fb.bg[i], 0.015 + rim * 0.3, k); fb.bb[i] = lerp(fb.bb[i], 0.045 + rim * 0.45, k); }
    }
  }
  // Every dot of a letter is a handful of hearts that flies to its place
  const INK = { cat: [[1, 0.62, 0.3], [1, 0.93, 0.82]], luna: [[0.62, 0.66, 1], [0.95, 0.94, 1]], dog: [[0.5, 0.78, 1], [0.95, 0.98, 1]], saga: [[1, 0.42, 0.52], [1, 0.88, 0.84]], pup: [[1, 0.72, 0.4], [1, 0.96, 0.84]] };
  function sign(fb, S, q) {
    const n = q.sign, k = Math.max(1, Math.min(4, Math.round(fb.cols * 0.44 / n.px.wide))), x0 = Math.round((fb.cols - n.px.wide * k) / 2), y0 = Math.round(fb.rows * 2 * 0.095), t = n.t, [low, top] = INK[q.kind] || INK.pup, hit = (x, y, c, a) => { const r = y >> 1; if (!fb.inside(x, r) || y < 0) return; const i = r * fb.cols + x, up = !(y & 1); fb.halves(i, c[0], c[1], c[2], up ? a : 0, c[0], c[1], c[2], up ? 0 : a); if (a > 0.6) fb.gl[i] = 0; };
    // It gets a little darker behind them
    const D = 0.5 * over(t, 0, 0.8), H = Math.round(fb.rows * (q.closed ? 0.36 + 0.14 * Math.min(1, q.closed) : 0.36)); for (let r = 0; r < H; r++) { const d = D * smooth(H, H * 0.62, r); for (let c = 0; c < fb.cols; c++) { const i = r * fb.cols + c, m = 1 - d * smooth(0.62, 0.3, Math.abs(c / fb.cols - 0.5)); fb.br[i] *= m; fb.bg[i] *= m; fb.bb[i] *= m; fb.lr[i] *= m; fb.lg[i] *= m; fb.lb[i] *= m; fb.ia[i] *= m; fb.glow[i] *= m; } }
    for (let pass = 0; pass < 2; pass++) n.px.forEach(([px, py], i) => {
      const wait = 0.02 * px + 0.25 * Noise.hash2(i, 3), u = q.calm ? 1 : clamp((t - wait) / 0.8, 0, 1), e = 1 - Math.pow(1 - u, 3); if (u <= 0) return; const fx = x0 + px * k, fy = y0 + py * k, a = q.calm ? over(t, 0, 1.2) : Math.min(1, u * 5), arc = Math.sin(u * Math.PI) * 14 * (Noise.hash2(i, 8) - 0.5);
      const X = Math.round(lerp(n.x, fx, e) + arc), Y = Math.round(lerp(n.y * 2, fy, e) + (u < 1 || q.calm ? 0 : 0.8 * Math.sin(t * 2.2 + px * 0.5))), shine = smooth(3.2, 0, Math.abs(((t * 15) % 70) - px - py)), v = py / 6, c = [0, 1, 2].map(m => lerp(top[m], low[m], v) + 0.35 * shine);
      for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) if (!pass) hit(X + x + 1, Y + y + 1, [0.09, 0.02, 0.07], 0.7 * a); else hit(X + x, Y + y, c, a);
      if (pass && k > 1 && u >= 1) { const r = (Y + (Y & 1)) >> 1, i2 = r * fb.cols + X + (k > 2 ? 1 : 0); if (fb.inside(X + (k > 2 ? 1 : 0), r)) fb.ink(i2, G[(px + py) % 3 ? '♥' : '✦'], Math.min(1, c[0] * 1.1), c[1] * 0.78, c[2] * 0.8, 0.85 * a, 0.35 + 0.8 * shine); }
    });
  }

  /* ---------- Misi: a box that cannot keep still ---------- */

  const BOX = open => (c, w, h) => {
    shape(c, grad(c, 0, 14, 0, h, '#d9a566', '#c28a4c', '#8f5c30'), [5, 14], [w - 5, 14], [w - 8, h - 1], [8, h - 1]); flat(c, w / 2 - 5, 14, 10, h - 15, 'rgba(255,240,200,.32)');
    if (open) { oval(c, w / 2, 14, w / 2 - 6, 5, '#4a2a1a'); shape(c, '#e2b478', [5, 14], [-1, 6], [14, 4], [18, 12]); shape(c, '#e2b478', [w - 5, 14], [w + 1, 5], [w - 15, 4], [w - 19, 12]); }
    c.fillStyle = '#3a1e14'; heart(c, w / 2, 37, 10.5, '#371b13');
  };
  const LID = (c, w, h) => { shape(c, grad(c, 0, 0, 0, h, '#eec68a', '#d6a260', '#a87038'), [2, 3], [w - 2, 3], [w - 1, h - 1], [1, h - 1]); flat(c, w / 2 - 5, 3, 10, h - 4, 'rgba(255,250,230,.45)'); };
  const LEG = (c, w, h) => { box(c, w * 0.22, 0, w * 0.56, h * 0.8, 4, '#d98644', 1); ball(c, w / 2, h * 0.8, w * 0.38, h * 0.19, '#fff6ee'); for (const x of [0.32, 0.5, 0.68]) line(c, 1, '#e3b9a8', [w * x, h * 0.8], [w * x, h * 0.95]); };
  const FLOWER = (c, w, h) => { line(c, 2.4, '#5f9a52', [w - 1, h * 0.62], [w * 0.34, h * 0.5]); oval(c, w * 0.7, h * 0.44, 5, 2.4, '#7ab464'); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; oval(c, w * 0.3 + Math.cos(a) * 6, h * 0.46 + Math.sin(a) * 6, 4.6, 4.2, i % 2 ? '#ff9ab4' : '#ffc4d2'); } ball(c, w * 0.3, h * 0.46, 4, 4, '#ffd04a'); };

  film('cat', {
    start(q) {
      const K = q.K, S = q.S, X = q.door[0] + 8, b = q.box = { x: X, z: 58, h: 0, out: -40, tilt: 0, hop: 0, open: 0, paw: 0, ears: 0, z0: 58 };
      q.dim = 0.34; q.spot = [X, 40, 58, 46]; look(q, X + 40, 62, 60, 1.42, 2);
      q.props.push({ z: 58, draw(fb) {
        if (b.out < -30) return; const wob = Math.sin(S.t * 31) * b.tilt, z = b.z, p = at(q, b.x + wob * 3, 29 + b.h, z), l = K.light(S, b.x, 40, z, 0.86); K.put(fb, S, 'cat-box-' + (b.open ? 2 : 1), BOX(b.open), 76, 58, p.x, p.y, p.s, l);
        if (!b.open) { const v = at(q, b.x + wob * 5, 50 + b.h + Math.abs(wob) * 5 + b.ears * 9, z); K.put(fb, S, 'box-lid', LID, 82, 15, v.x, v.y, v.s, l); if (b.ears > 0.05) for (const s of [-1, 1]) { const e = at(q, b.x + s * 9, 48 + b.ears * 11, z); K.put(fb, S, 'box-ear' + s, (c, w, h) => { shape(c, s < 0 ? '#d9823e' : '#4a3a32', [0, h], [w / 2, 0], [w, h]); shape(c, '#f6b7ae', [w * 0.28, h], [w / 2, h * 0.36], [w * 0.72, h]); }, 13, 14, e.x, e.y, e.s, l); } }
        const h = at(q, b.x + wob * 3, 20 + b.h, z); if (b.look && (S.t % 1.9) > 0.14 && b.paw < 0.05 && !b.open) eyes(fb, h.x, h.y, 0.9, null, 2);
        if (b.paw > 0.02) { const v = at(q, b.x + 9 + 12 * Math.sin(S.t * 5) * b.paw + 10 * b.paw, 24 - 9 * b.paw, z + 1); K.put(fb, S, 'box-paw', LEG, 17, 34, v.x, v.y, v.s * (0.4 + 0.6 * b.paw), l); }
      } });
    },
    tick(q, t, once) {
      const S = q.S, K = q.K, b = q.box, C = couple(q), dt = q.dt, o = q.A, a = o.A, X = b.x;
      for (let i = 0; i < 3; i++) once('knock' + i, 0.7 + i * 0.24, () => { sound(q, 'place', X, { power: 0.9 }); q.shock = 0.12; });
      once('turn', 1.1, () => { gaze(q, at(q, X, 40, 58)); }); once('door', 1.6, () => { q.hold = true; });
      if (q.hold) { const v = WOL.Doors.swing('front'), w = t < 3 ? 1 : 0; const d = K.FRONT; if (d) d.hold = w ? 0.5 : 0; void v; }
      once('push', 2, () => { b.out = 0; b.z = -10; sound(q, 'cloth', X); }); if (b.out === 0) b.z = lerp(-10, 58, ease(over(t, 2, 2.7))); once('thud', 2.7, () => { sound(q, 'hop', X); q.shock = 0.2; }); once('what', 3, () => say(q, 'he', '¿Pediste algo?', 1.7)); once('what2', 4.1, () => say(q, 'she', '¿Yo? No…', 1.6));
      // It rattles, it hops, and it says something
      once('close', 3.3, () => look(q, X + 46, 46, 60, 1.95, 1.7)); b.look = t > 3.2; const jig = [[3.5, 0.5], [4.6, 0.6], [5.35, 0.9], [7.4, 0.8]]; b.tilt = 0; b.h = 0; for (const [s, k] of jig) if (t > s && t < s + 0.55) { b.tilt = k; b.h = Math.abs(Math.sin((t - s) / 0.55 * TAU)) * 13 * k; } jig.forEach(([s], i) => { once('jig' + i, s, () => sound(q, 'hop', X, { power: 0.7 })); once('jog' + i, s + 0.28, () => sound(q, 'piece', X)); });
      once('miau', 4.9, () => { S.sound('meow', { x: ear(q, X), power: 0.9 }); const p = at(q, X, 74, 58); (S.says = S.says || []).push({ unit: 'bell', text: '¿Miau?', left: 1.5, at: p }); });
      b.paw = ease(over(t, 6, 6.35)) * (1 - ease(over(t, 7.1, 7.35))); b.ears = ease(over(t, 7.5, 7.8)); once('paw', 6, () => sound(q, 'cloth', X, { power: 0.5 })); once('aw', 6.5, () => say(q, 'she', '¡Una patita!', 1.6));
      once('ready', 7.9, () => { sound(q, 'twinkle', X); q.heart = { t: 0, x: X, h: 80, z: 70 }; });
      // Out of the box, the lid still on her head, and after that heart
      once('pop', 8.35, () => { b.open = 1; a.veil = 1; put(q, o, X, 62, 34); q.lid = true; q.dim = 0.1; q.shock = 0.3; const p = at(q, X, 60, 60); burst(q, p.x, p.y, 46, { v: 30, set: GOLD.concat(PINK), g: '✦♥*·', from: -2.8, wide: 2.5 }); S.sound('meow', { x: ear(q, X) }); S.sound('win', { x: ear(q, X), power: 0.6 }); jumpTo(q, o, X + 104, 128, 0, { long: 0.62, high: 74, then: () => { sound(q, 'hop', X + 100); const h = q.home, far = K.HALF - 80; go(q, o, [[-40, K.DEEP * 0.62], [Math.min(far, h[0] + 170), K.DEEP * 0.8], [h[0] + 90, K.DEEP * 0.93], [h[0] - 86, K.DEEP * 0.88]], { v: 330, dash: true, each: (p, s) => { q.dust = (q.dust || 0) + s; if (q.dust > 26) { q.dust = 0; const f = at(q, p[0], 2, p[1]); bit(q, { x: f.x, y: f.y, vy: -1.5, life: 0.5, g: G['·'], c: [1, 0.9, 0.76] }); } }, then: () => { q.lid = null; const f = at(q, a.X, 60, a.Z); bit(q, { x: f.x, y: f.y, vx: -16, vy: -14, down: 34, life: 1.2, g: G['*'], c: GOLD[0] }); sound(q, 'place', a.X); const [x, z, y] = lap(q); jumpTo(q, o, x, z, y, { long: 0.62, high: 56, air: z + 6, then: () => { cuddle(q, 'cuddling'); lick(q, 16); S.sound('giggle', { x: 0.5, she: true }); q.caught = true; } }); } }); } }); look(q, 0, 70, 180, 1.12, 2.2); q.spot = null; });
      once('run', 8.7, () => { say(q, 'she', '¡Miren, miren!', 1.5); }); if (t > 8.4) wobbleNear(q, o);
      once('kneel', 9.6, () => kneel(q, 0.8));
      if (q.heart && !q.caught) { const h = q.heart; h.t += dt; const m = o.mv, l = lap(q), p = m ? pointAt(m, m.at + 62) : o.fl ? [o.fl.x, o.fl.z] : [X + 8, 64]; h.x += (p[0] - h.x) * damp(9, dt); h.z += (p[1] - h.z) * damp(9, dt); h.h += ((o.fl && o.fl.air ? 40 : 66 + 14 * Math.sin(h.t * 8)) - h.h) * damp(6, dt); void l; q.lights = [{ x: h.x, h: h.h, z: h.z, r: 46, c: [1, 0.36, 0.5], k: 0.5 }]; } else q.lights = null;
      if (q.heart && !q.said.fhp) { q.said.fhp = 1; q.props.push({ z: 999, draw(fb) { const h = q.heart; if (q.caught) return; const p = at(q, h.x, h.h, h.z); K.put(fb, S, 'lure', (c, w, y) => heart(c, w / 2, y / 2, w * 0.42, '#ff4f7a'), 26, 24, p.x, p.y, p.s, [1.15, 1.1, 1.1]); } }); }
      if (q.caught && !q.end) q.end = t; if (q.end) { once('name', q.end + 0.7, () => { name(q); glad(q); C.laugh(2); }); once('purr', q.end + 2.4, () => lick(q, 8)); once('card', q.end + 2.2, () => card(q)); once('purr2', q.end + 4.6, () => lick(q, 6)); }
    }
  });
  const wobbleNear = (q, o) => { q.wob = (q.wob || 0) - q.dt; if (q.wob <= 0 && o.mv) { q.wob = 0.3; wobble(q, o.A.X, 70); } };

  /* ---------- Luna: down a beam of moonlight ---------- */

  function evening(q, h) { const S = q.S, now = S.hour(); if (now > 20.5 || now < 5) return; S.dusk = { h: now, to: h, v: Math.abs(h - now) / 3 }; }
  function moonbeam(fb, q) {
    const S = q.S, W = q.K.WINDOW, p0 = at(q, W.x, W.y1 - 20, 4), p1 = at(q, q.foot[0], 0, q.foot[1]), a = S.aspect, dx = p1.x - p0.x, dy = (p1.y - p0.y) * a, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, w0 = W.half * 0.62 * S.P.s(4), w1 = 78 * S.P.s(q.foot[1]), o = q.A, b = at(q, o.A.X, (o.h || 0) + 22, o.A.Z), me = { x: b.x, y: b.y, k: o.A.veil }, near = 44 * b.s;
    for (let r = Math.max(0, Math.floor(p0.y - 4)); r < Math.min(fb.rows, p1.y + 8); r++) for (let c = 0; c < fb.cols; c++) {
      const x = c + 0.5 - p0.x, y = (r + 0.5 - p0.y) * a, u = (x * ux + y * uy) / L; if (u < -0.03 || u > 1.12) continue; const w = lerp(w0, w1, clamp(u, 0, 1)), d = Math.abs(x * uy - y * ux) / w; if (d > 1) continue; const e = Math.hypot(c - me.x, (r - me.y) * a) / near;
      const k = q.beam * (1 - d * d) * (0.34 + 0.14 * noise2(u * 5 - S.t * 0.15, d * 2 + x * 0.05)) * smooth(-0.03, 0.05, u) * smooth(1.12, 0.96, u) * (1 - 0.72 * me.k * smooth(1, 0.55, e)), i = r * fb.cols + c; fb.br[i] += k * 0.52; fb.bg[i] += k * 0.64; fb.bb[i] += k; fb.lr[i] += k * 0.52; fb.lg[i] += k * 0.64; fb.lb[i] += k; if (fb.gl[i]) { fb.ir[i] += k * 0.4; fb.ig[i] += k * 0.5; fb.ib[i] += k * 0.8; }
    }
    // The steps she has put a paw on
    q.steps.forEach((s, n) => { if (!s.on) return; const age = S.t - s.on, k = q.beam * (0.45 + 0.55 * Math.exp(-age * 1.6)), p = at(q, s.x, s.h - 2, s.z), w = Math.round(28 * p.s), y = Math.round(p.y); for (let c = -w; c <= w; c++) { const i = y * fb.cols + Math.round(p.x) + c, e = 1 - Math.abs(c) / (w + 1); if (!fb.inside(Math.round(p.x) + c, y)) continue; fb.halves(i, 0.8, 0.88, 1, 0.7 * k * e, 0.6, 0.7, 1, 0.24 * k * e); fb.glow[i] = Math.max(fb.glow[i], 0.5 * k * e); } if ((n * 7 + Math.floor(S.t * 2)) % 3) { const c = Math.round(p.x + Math.sin(n * 9) * w), r = y - 1 - n % 2; if (fb.inside(c, r)) fb.ink(r * fb.cols + c, G['✦'], 1, 0.97, 0.8, k, 0.9 * k); } });
  }
  film('luna', {
    // Beside the window: the light falls past them
    home: K => [Math.min(K.HALF - 120, K.WINDOW.x + 92), K.DEEP * 0.8],
    start(q) { const S = q.S, K = q.K, W = K.WINDOW; evening(q, 22.4); q.foot = [clamp(q.home[0] - 190, -K.HALF + 90, K.HALF - 80), K.DEEP * 0.74]; const [hx, hz] = q.home; others(q, [[hx + 112, hz + 8, 'left'], [q.foot[0] - 92, q.foot[1] + 14, 'right'], [hx + 84, hz + 38, 'left'], [q.foot[0] - 60, q.foot[1] + 48, 'right']]); q.lamps = S.things.filter(T => T.it.light && !S.off[T.key] && !/^pack-/.test(T.it.id)).sort((a, b) => a.x - b.x); q.unlit = []; q.beam = 0; q.blue = 1; q.dim = 0; q.cut = true; wide(q, 99); const n = 9, x0 = W.x + 4, h0 = W.y0 + 26; q.steps = Array.from({ length: n }, (_, i) => { const u = (i + 1) / n; return { x: lerp(x0, q.foot[0], u), h: Math.max(0, h0 * (1 - u)), z: lerp(10, q.foot[1], u) }; }); q.sill = [x0, h0, 10]; couple(q).pose('arm-around', { seconds: 0 }); },
    tick(q, t, once) {
      const S = q.S, K = q.K, o = q.A, a = o.A, C = couple(q), W = K.WINDOW, L = q.lamps, gap = Math.min(0.5, 2.4 / Math.max(1, L.length));
      L.forEach((T, i) => once('off' + i, 1 + i * gap, () => { S.off[T.key] = 1; q.unlit.push(T.key); K.refresh(S); K.retouch(S, q.fine); sound(q, 'switch', T.x); })); const dark = 1 + L.length * gap; q.dim = t < dark + 0.4 ? 0.62 * over(t, 0.8, dark + 0.4) : q.end ? 0.3 : 0.66;
      once('huh', 2, () => say(q, 'she', '¿Se fue la luz?', 1.8)); once('close', 3.4, () => { say(q, 'he', 'Shhh… mira.', 1.8); gaze(q, at(q, W.x, 110, 4)); look(q, W.x, 110, 40, 1.4, 1); });
      // Two eyes. They blink
      const e = q.eyes = q.eyes || { x: W.x + 4, h: W.y0 + 42, z: 6, k: 0 }; if (!q.walks) { e.k = over(t, 3.9, 4.5); e.shut = t > 5.1 && t < 5.24 || t > 5.9 && t < 6.02; } once('eyes', 3.9, () => S.sound('secret', { x: ear(q, W.x), power: 0.6 })); once('mrr', 5.4, () => { S.sound('purr', { x: ear(q, W.x) }); });
      q.beam = q.end ? Math.max(0, 1 - (t - q.end) / 2.6) : ease(over(t, 5.1, 6.2)); once('beam', 5.2, () => { S.sound('shake', { x: 0.5 }); look(q, (W.x + q.foot[0]) / 2 + 30, 70, 110, 1.4, 0.9); });
      once('out', 5.8, () => { a.veil = 0; q.walks = 0.001; a.face(Math.atan2(q.foot[0] - W.x, q.foot[1]), 0); a.pose('walking', { seconds: 0 }); });
      if (q.walks && !q.end) q.spot = [a.X, o.h + 22, a.Z, 46]; else if (!q.sign) q.spot = null;
      if (q.beam > 0.4 && S.rand() < q.dt * 16) { const u = S.rand(), p = at(q, lerp(W.x, q.foot[0], u) + (S.rand() - 0.5) * 90, lerp(W.y1 - 40, 10, u), lerp(10, q.foot[1], u)); bit(q, { x: p.x, y: p.y, vy: 0.5, life: 2.4, sway: 3, g: G['·∙✦'[S.rand() * 3 | 0]], c: [0.8, 0.88, 1], glow: 0.6 }); }
      if (q.walks && !q.down) {
        a.veil = Math.min(1, a.veil + q.dt * 2.2); e.k = 1 - a.veil; const n = q.steps.length, u = q.walks = q.walks + q.dt / 0.42, i = Math.floor(u), f = u - i, p = i ? q.steps[Math.min(n, i) - 1] : { x: q.sill[0], h: q.sill[1], z: q.sill[2] }, s = q.steps[Math.min(n - 1, i)], v = ease(clamp(f * 1.25, 0, 1)); put(q, o, lerp(p.x, s.x, v), lerp(p.z, s.z, v), lerp(p.h, s.h, v) + 7 * Math.sin(v * Math.PI)); o.air = 400; a.steer(Math.atan2(s.x - p.x, s.z - p.z), 46 * a.at.scale / 175 * q.dt, q.dt);
        for (let k = 0; k < Math.min(n, i); k++) once('step' + k, 0, () => { const g = q.steps[k], r = at(q, g.x, g.h, g.z); g.on = S.t; S.sound('piano', { x: ear(q, g.x), n: 84 - [0, 3, 5, 7, 10, 12, 15, 17, 19][k], power: 0.5 }); burst(q, r.x, r.y, 9, { v: 11, set: [[0.85, 0.9, 1], [1, 0.96, 0.78]], g: '✦✧·*', down: 5, life: 1.6, glow: 0.9 }); });
        if (u >= n) { q.down = t; o.air = null; o.h = 0; q.eyes = null; a.pose('sitting', { seconds: 0.6 }); a.face(0.7, 0.5); }
      }
      if (q.down) { const d = q.down; once('kneel', d + 0.1, () => kneel(q)); once('look', d + 0.5, () => { a.habit('slow'); look(q, q.home[0] - 30, 50, q.home[1], 1.3, 1.6); say(q, 'luna', 'mrrr…', 1.8); S.sound('purr', { x: 0.5 }); });
        once('no', d + 1.5, () => say(q, 'he', 'Hola, preciosa.', 1.7)); once('go', d + 2, () => go(q, o, [[q.home[0] - 34, q.home[1] + 12]], { v: 52, gait: 'walking', straight: true, then: () => { q.end = t; cuddle(q, 'loaf'); lick(q, 10); } })); }
      if (q.end) { L.slice().reverse().forEach((T, i) => once('on' + i, q.end + 0.5 + i * 0.22, () => { delete S.off[T.key]; q.unlit = q.unlit.filter(k => k !== T.key); K.refresh(S); K.retouch(S, q.fine); S.sound('piano', { x: ear(q, T.x), n: 72 + [0, 4, 7, 12, 16, 19][i % 6], power: 0.3 }); }));
        once('name', q.end + 1, () => { name(q); glad(q); for (let i = 0; i < 40; i++) bit(q, { x: S.rand() * S.cols, y: S.rand() * S.rows * 0.7, life: 3 + S.rand() * 3, wait: S.rand() * 2, vy: 0.3, g: G['✦✧·'[S.rand() * 3 | 0]], c: [0.86, 0.9, 1], glow: 0.9 }); }); once('card', q.end + 2.6, () => card(q)); once('purr', q.end + 3, () => lick(q, 6)); }
    }
  });

  /* ---------- Haru: a storm on four paws ---------- */

  film('dog', {
    start(q) { q.wind = { k: 0, add: 0 }; look(q, q.door[0] + 60, 80, 80, 1.3, 2); couple(q).pose('holding-hands', { seconds: 0 }); },
    tick(q, t, once) {
      const S = q.S, K = q.K, o = q.A, a = o.A, C = couple(q), D = q.door[0], R = S.rand, [hx, hz] = q.home, sun = K.SUN, w = q.wind || { k: 0, add: 0 };
      once('far', 0.6, () => { S.sound('bark', { x: 0.05, power: 0.35 }); say(q, 'she', '¿Oíste?', 1.4); gaze(q, at(q, D, 80, 0)); }); once('near', 1.5, () => { S.sound('bark', { x: 0.05, power: 0.7 }); q.shock = 0.15; }); once('hit', 2.1, () => { sound(q, 'place', D); q.shock = 0.25; });
      if (K.FRONT) K.FRONT.hold = t > 2.5 && t < 6.4 ? 0.5 : K.FRONT.hold;
      once('open', 2.6, () => { q.shock = 0.4; S.sound('door', { x: 0.06 }); S.sound('pane', { x: 0.2 }); S.wind.gust(1.4, 5); w.on = true; look(q, 0, 80, 150, 1.05, 2.4); for (const T of S.things) if (T.it.light && T.it.light.flicker) T.it = T.it; });
      if (w.on) { w.k = ease(over(t, 2.6, 3.1)) * (1 - over(t, 5.8, 8.4)); w.add += q.dt * 430 * w.k; while (w.add > 1) { w.add--; const p = at(q, D + (R() - 0.5) * 80, 20 + R() * 180, 4 + R() * 60), v = 34 + R() * 46; bit(q, { x: p.x, y: p.y, vx: v, vy: (R() - 0.42) * 13, down: 3, drag: 0.35, life: 2.2 + R() * 1.6, sway: 22, g: R() < 0.45 ? 0 : G[sun ? '•❀~°'[R() * 4 | 0] : '*~•∙'[R() * 4 | 0]] || G['•'], turn: sun ? 6 : 1.5, c: sun ? [[1, 0.6, 0.72], [1, 0.84, 0.9], [1, 0.9, 0.6], [0.72, 0.9, 0.5]][R() * 4 | 0] : [0.9, 0.96, 1], glow: 0.25 }); } }
      once('in', 2.8, () => {
        a.veil = 1; put(q, o, D, -10, 0); const rx = Math.min(K.HALF - 90, 230), cz = K.DEEP * 0.66, rz = K.DEEP * 0.22, ring = []; for (let i = 0; i <= 15; i++) { const v = Math.PI + 0.5 - i / 8 * TAU; ring.push([Math.cos(v) * rx, cz - Math.sin(v) * rz]); }
        S.sound('bark', { x: 0.1 }); say(q, 'dog', '¡GUAU!', 1.4);
        go(q, o, [[D + 30, 80]].concat(ring, [[-rx * 0.7, hz + 12]]), { v: 520, dash: true, straight: true, each: (p, s) => { q.dust = (q.dust || 0) + s; if (q.dust > 20) { q.dust = 0; const f = at(q, p[0], 3, p[1]); for (let i = 0; i < 2; i++) bit(q, { x: f.x + R() * 3, y: f.y, vx: (R() - 0.5) * 8, vy: -3 - R() * 3, down: 9, life: 0.6, g: G['*∙'[i]], c: sun ? [1, 0.86, 0.7] : [0.95, 0.98, 1], glow: 0.2 }); } }, then: () => {
          // The brakes do not work on the rug
          a.pose('ducking', { seconds: 0.15 }); sound(q, 'cloth', a.X); q.skid = { t: 0, x0: a.X, x1: hx - 96 }; } });
      });
      if (o.mv) { q.wob = (q.wob || 0) - q.dt; if (q.wob <= 0) { q.wob = 0.22; wobble(q, a.X, 90); if (R() < 0.35) sound(q, 'hop', a.X); } q.follow = (q.follow || 0) + 1; gaze(q, a.anchor('head')); look(q, a.X * 0.55, 66, 150, 1.24, 3.2); }
      once('laugh', 3.7, () => { C.pose('laughing', { seconds: 0.4 }); C.laugh(4); S.sound('giggle', { x: 0.5, she: true }); }); once('shout', 4.6, () => say(q, 'he', '¡Espérate, espérate!', 1.6)); once('bark2', 5.3, () => { S.sound('bark', { x: ear(q, a.X) }); });
      if (q.skid && !q.up) { const s = q.skid; s.t += q.dt; const u = clamp(s.t / 0.8, 0, 1), x = lerp(s.x0, s.x1, 1 - (1 - u) * (1 - u)); put(q, o, x, hz + 12, 0); a.face(1.57, 0.1); if (R() < 0.7) { const f = at(q, x + 20, 2, hz + 12); bit(q, { x: f.x, y: f.y, vx: 12 + R() * 14, vy: -4 * R(), life: 0.5, g: G['~'], c: [1, 0.86, 0.7], glow: 0.1 }); } if (u >= 1) { q.up = t; } }
      if (q.up) { const d = q.up; once('leap', d + 0.15, () => { q.shock = 0.35; S.sound('bark', { x: 0.5 }); jumpTo(q, o, hx - 30, hz + 10, 26, { long: 0.45, high: 48, air: hz + 14, then: () => { sound(q, 'place', hx); q.shock = 0.4; kneel(q, 0.3); C.laugh(5); S.sound('giggle', { x: 0.5, she: true }); a.pose('begging', { seconds: 0.2 }); a.face(1.2, 0.2); o.air = hz + 14; const p = at(q, hx, 60, hz); burst(q, p.x, p.y, 40, { v: 28 }); } }); look(q, hx, 60, hz, 1.24, 3); });
        for (let i = 0; i < 4; i++) once('lick' + i, d + 0.9 + i * 0.38, () => { a.hop(0.5); love(q, o, 4); sound(q, 'kiss', hx); }); once('stop', d + 1.4, () => say(q, 'she', '¡Ya, ya, ya!', 1.4)); once('cud', d + 2.5, () => { cuddle(q, 'cuddling'); a.habit('thump'); lickDog(q, 10); }); once('name', d + 3, () => { name(q); glad(q); }); once('card', d + 4.6, () => card(q)); once('tail', d + 5, () => { a.habit('thump'); lickDog(q, 6); }); }
    }
  });
  function lickDog(q, n) { love(q, q.A, n); q.S.sound('hop', { x: ear(q, q.home[0]), power: 0.4 }); q.S.sound('twinkle', { x: 0.5, power: 0.5 }); }

  /* ---------- Saga: one step at a time ---------- */

  film('saga', {
    start(q) { const [X, Z] = q.home; others(q, [[X + 128, Z + 8, 'left'], [X + 92, Z + 38, 'left'], [X + 176, Z - 12, 'left'], [X - 150, Z + 44, 'right']]); q.dim = 0.36; q.lights = []; q.flower = 'mouth'; look(q, q.door[0] + 50, 70, 60, 1.36, 2); couple(q).pose('leaning-together', { seconds: 0 }); },
    tick(q, t, once) {
      const S = q.S, K = q.K, o = q.A, a = o.A, C = couple(q), D = q.door[0], [hx, hz] = q.home, R = S.rand;
      if (K.FRONT) K.FRONT.hold = t > 0.9 && t < 5.4 ? 0.5 : K.FRONT.hold; once('creak', 0.9, () => S.sound('creak', { x: 0.06, power: 0.7 }));
      const day = q.lights[0] || (q.lights[0] = { x: D + 6, h: 70, z: 6, r: 150, c: K.SUN ? [1, 0.8, 0.5] : [0.6, 0.74, 1], k: 0 }); day.k = 0.42 * ease(over(t, 1, 2.2)) * (1 - ease(over(t, 4.6, 5.8)));
      once('there', 1.5, () => { put(q, o, D, -8, 0); go(q, o, [[D + 14, 54]], { v: 40, straight: true, then: () => { a.pose('sitting', { seconds: 0.9 }); a.face(0.5, 0.6); } }); }); if (t > 1.5) a.veil = Math.min(1, a.veil + q.dt * 1.4);
      once('see', 2.4, () => { gaze(q, at(q, D + 14, 40, 54)); say(q, 'she', 'Ay… mira.', 1.8); }); once('tilt', 3.8, () => { a.habit('tilt'); S.sound('twinkle', { x: 0.1, power: 0.5 }); }); once('wide', 4.3, () => { kneel(q, 1.3); look(q, (D + hx) / 2, 60, 120, 1.14, 1); }); once('come', 5, () => say(q, 'she', 'Ven, no pasa nada.', 2.2));
      // A step, a look. Another one. Behind her it gets warm
      const N = 4, from = [D + 14, 60], to = [hx - 78, hz + 10]; for (let i = 1; i <= N; i++) once('step' + i, 4.9 + (i - 1) * 0.86, () => { const u = i / N, p = [lerp(from[0], to[0], u), lerp(from[1], to[1], u)]; go(q, o, [p], { v: 128, gait: 'walking', then: () => { a.pose(i % 2 ? 'alert' : 'standing', { seconds: 0.3 }); if (i < N) a.look(C.anchor('heads')); } }); q.lights.push({ x: p[0], h: 6, z: p[1], r: 84, c: [1, 0.55, 0.36], k: 0, up: 0.22, beat: 1 }); S.sound('piano', { x: ear(q, p[0]), n: 60 + [0, 4, 7, 12][i - 1], power: 0.6 }); look(q, lerp(p[0], hx, 0.5), 50, hz, 1.16 + 0.05 * i, 1.2); });
      if (q.warm) for (const l of q.lights) if (l.up > 0.2) l.up = 0.08;
      for (const l of q.lights) if (l.up) l.k += (l.up - l.k) * damp(2, q.dt);
      once('gift', 8.4, () => { a.look(null); a.pose('sniffing', { seconds: 0.4 }); }); once('lay', 8.8, () => { q.flower = [hx - 52, hz + 20]; sound(q, 'cloth', hx, { power: 0.4 }); S.sound('twinkle', { x: 0.5 }); say(q, 'he', '¿Es para nosotros?', 1.8); });
      once('arm', 9.6, () => go(q, o, [[hx - 36, hz + 10]], { v: 60, gait: 'walking', straight: true, then: () => { a.face(1.5, 0.2); a.pose('nudging', { seconds: 0.5 }); o.air = hz + 13; } }));
      // Every hand on her back makes the room a little warmer
      for (let i = 0; i < 4; i++) once('pat' + i, 10.5 + i * 0.66, () => { q.warm = (i + 1) / 4; q.dim = 0.3 * (1 - q.warm) + 0.02; love(q, o, 4 + i * 2); S.sound('piano', { x: 0.5, n: 72 + [0, 4, 7, 12][i], power: 0.5 }); if (i === 1) cuddle(q); q.lights.push({ x: hx, h: 40, z: hz, r: 120 + i * 60, c: [1, 0.5, 0.34], k: 0, up: 0.045, beat: 1 }); for (let n = 0; n < 10 + i * 14; n++) { const p = at(q, (R() - 0.5) * K.HALF * 1.8, 0, 60 + R() * (K.DEEP - 70)); bit(q, { x: p.x, y: p.y, vy: -3 - R() * 4, life: 2.6 + R() * 2, wait: R() * 1.2, sway: 5, g: G['♥♥♡·'[R() * 4 | 0]], c: PINK[R() * 4 | 0], glow: 0.7 }); } });
      q.glow += ((q.warm || 0) - q.glow) * damp(1.8, q.dt); once('soft', 11.8, () => { C.pose('arm-around', { sit: true, look: 'down' }); }); once('name', 13.2, () => { name(q); glad(q); }); once('card', 14.6, () => card(q)); once('more', 15, () => love(q, o, 6));
      if (q.closed) { q.more = (q.more || 0) - q.dt; if (q.more <= 0) { q.more = 0.25; const p = at(q, (R() - 0.5) * K.HALF * 1.8, 0, 60 + R() * (K.DEEP - 70)); bit(q, { x: p.x, y: p.y, vy: -3 - R() * 3, life: 3, sway: 5, g: G['♥♡'[R() * 2 | 0]], c: PINK[R() * 4 | 0], glow: 0.6 }); } }
    }
  });

  /* ---------- Bambi: the greatest present there is ---------- */

  const BW = 172, BH = 132, GIFT = (c, w, h) => { box(c, 5, 18, w - 10, h - 19, 4, '#e64a72', 1.1); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) heart(c, 24 + i * 31, 40 + j * 31 + (i % 2) * 12, 5.4, '#ff8fab'); flat(c, w / 2 - 12, 18, 24, h - 19, '#ffd970'); flat(c, w / 2 - 12, 18, 5, h - 19, '#fff0b4'); shape(c, 'rgba(60,4,40,.22)', [w * 0.72, 18], [w - 5, 18], [w - 5, h - 1], [w * 0.8, h - 1]); };
  const TOP = (c, w, h) => { box(c, 0, h - 24, w, 23, 4, '#f4668a', 1.1); flat(c, w / 2 - 12, h - 24, 24, 23, '#ffe08a'); for (const s of [-1, 1]) { oval(c, w / 2 + s * 25, h - 36, 25, 13, s < 0 ? '#ffe69c' : '#f2c04e'); oval(c, w / 2 + s * 25, h - 36, 13, 6, '#c98a2a'); shape(c, '#ffd970', [w / 2, h - 30], [w / 2 + s * 40, h - 12], [w / 2 + s * 28, h - 7]); } ball(c, w / 2, h - 34, 11, 11, '#fff0b8'); };
  function rocket(q, u) {
    const S = q.S, K = q.K, W = K.WINDOW, R = S.rand, c = BRIGHT[R() * 6 | 0], x = W.x + (u - 0.5) * W.half * 1.7, p = at(q, x, lerp(W.y0 + 70, W.y1 - 20, R()), 2), f = at(q, x, W.y0, 2);
    // Every other one goes up over the roof
    if (q.high = !q.high) for (let i = 0; i < 12; i++) { const X = (u < 0.5 ? 0.02 + R() * 0.34 : 0.64 + R() * 0.34) * S.cols, Y = (0.03 + R() * 0.24) * S.rows; if (!K.outside(S, Math.round(X), Math.round(Y))) continue; p.x = f.x = X; p.y = Y; f.y = Y + S.rows * 0.2; break; } for (let i = 0; i < 7; i++) bit(q, { x: f.x, y: lerp(f.y, p.y, i / 7), life: 0.35, wait: i * 0.05, g: G['·'], c: [1, 0.9, 0.7], glow: 0.7, sky: true });
    S.after.push([0.38, () => { if (V.run !== q) return; burst(q, p.x, p.y, q.high ? 90 : 64, { v: q.high ? 34 : 19, set: [c, c, [1, 0.95, 0.8]], g: '✦*·•', down: 5, drag: 1.7, life: 1.7, glow: 1.1, sky: true }); q.flash = { x: p.x, c, k: 1 }; S.sound('boom', { x: ear(q, x) }); }]);
  }
  film('pup', {
    start(q) {
      const S = q.S, K = q.K; evening(q, 21.6); q.cut = true; wide(q, 99); const P = q.gift = { x: clamp(q.home[0] - 96, -K.HALF + 130, K.HALF - 130), z: K.DEEP * 0.6, h: 640, sh: 0, seam: 0, lid: null, squash: 0 }; couple(q).at.x = 0; q.home = [Math.min(K.HALF - 90, P.x + 178), K.DEEP * 0.78]; S.two.place = Object.assign({}, S.two.place, { x: q.home[0], z: q.home[1] }); K.stand(S, S.couple, q.home[0], q.home[1]); S.couple.pose('arm-around', { seconds: 0 });
      others(q, [[P.x - 136, P.z + 14, 'right'], [P.x - 104, P.z + 56, 'right'], [q.home[0] + 92, q.home[1] + 10, 'left'], [P.x - 34, K.DEEP - 22, 'away']]);
      q.props.push({ z: P.z, draw(fb) {
        if (P.gone) return; const wob = Math.sin(S.t * 36) * P.sh * 3, p = at(q, P.x + wob, P.h + BH / 2, P.z), l = K.light(S, P.x, 60, P.z + 20, 0.72); if (!P.lid) { const top = at(q, P.x, P.h + BH, P.z), up = at(q, P.x, 520, P.z); if (P.ropes > 0.02) for (const s of [-1, 1]) for (let r = 0; r <= 60; r++) { const u = r / 60, x = Math.round(lerp(top.x + s * 6, top.x + s * 46, u)), y = Math.round(lerp(top.y, Math.min(up.y, -2), u)); if (fb.inside(x, y)) fb.ink(y * fb.cols + x, G['·'] && G['•'], 1, 0.85, 0.46, P.ropes, 0.3); } }
        K.put(fb, S, 'huge-gift', GIFT, BW, BH, p.x, p.y, p.s, l); if (!P.lid) { const v = at(q, P.x + wob * 1.6, P.h + BH + 12 + Math.abs(wob) * 2 + P.seam * 5, P.z); K.put(fb, S, 'huge-lid', TOP, BW + 12, 56, v.x, v.y, v.s, l); if (P.seam > 0.02) { const y = Math.round(at(q, 0, P.h + BH - 10, P.z).y), w = BW * 0.48 * p.s; for (let c = -w; c <= w; c++) { const x = Math.round(p.x + c), i = y * fb.cols + x; if (fb.inside(x, y)) { fb.back(i, 1, 0.93, 0.62, P.seam); fb.gl[i] = 0; fb.glow[i] = P.seam; } } K.glow(fb, p.x, y, 74 * p.s, [1, 0.8, 0.4], 0.75 * P.seam); } }
      } }, { z: 990, draw(fb) { const d = P.lid; if (!d) return; const p = at(q, d.x, d.h, P.z); K.put(fb, S, 'huge-lid', TOP, BW + 12, 56, p.x, p.y, p.s, [1.1, 1.05, 1]); } });
    },
    tick(q, t, once) {
      const S = q.S, K = q.K, P = q.gift, o = q.A, a = o.A, C = couple(q), R = S.rand, dt = q.dt, [hx, hz] = q.home; q.dim = q.end ? 0.2 : t < 6.6 ? 0.34 * over(t, 0.6, 2) : 0.16; q.blue = 0.6;
      [1.1, 1.7, 2.5, 2.9, 3.6, 5, 6.2, 9.4, 10.3, 11.4, 12.4, 13.2, 14.2, 15, 16.2, 17.4].forEach((s, i) => once('sky' + i, s, () => rocket(q, (0.2 + i * 0.37) % 1))); once('wow', 1.6, () => { gaze(q, at(q, K.WINDOW.x, 170, 4)); say(q, 'she', '¡Mira el cielo!', 1.8); });
      // Down from the ceiling it comes, on two ribbons, and it is not light
      once('what', 3.2, () => { S.sound('shake', { x: 0.5 }); gaze(q, at(q, P.x, 260, P.z)); for (const p of q.rest) p.A.look(at(q, P.x, 200, P.z)); say(q, 'he', '¿Y eso?', 1.5); }); P.ropes = over(t, 3, 3.4) * (1 - over(t, 6, 6.6)); if (t < 5.6) P.h = lerp(640, 74, ease(over(t, 3.1, 5.4))) + 5 * Math.sin(t * 3); else if (!P.down) { P.v = (P.v || 0) + 900 * dt; P.h -= P.v * dt; if (P.h <= 0) { P.h = 0; P.down = t; sound(q, 'place', P.x); S.sound('boom', { x: 0.45, power: 0.7 }); q.shock = 0.6; wobble(q, P.x, 999); for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, p = at(q, P.x + s * BW / 2, 4, P.z + 6); bit(q, { x: p.x, y: p.y, vx: s * (6 + R() * 26), vy: -R() * 5, drag: 2, life: 1.1, g: G['·∙°'[R() * 3 | 0]], c: [1, 0.9, 0.78], glow: 0.1 }); } for (const p of q.rest) { p.A.hop(1); } C.pose('hugging', { seconds: 0.3 }); } }
      if (P.down && !P.lid) { const d = P.down; look(q, P.x + 40, 80, P.z, 1.2, 0.9); [[0.9, 0.5], [1.7, 0.8], [2.4, 1.2]].forEach(([s, k], i) => { if (t > d + s && t < d + s + 0.5) P.sh = k; else if (t > d + s + 0.5 && t < d + s + 0.6) P.sh = 0; once('shake' + i, d + s, () => { sound(q, 'hop', P.x); q.shock = 0.14 * (i + 1); }); }); P.seam = 0.35 * over(t, d + 0.9, d + 1.4) + 0.65 * over(t, d + 1.7, d + 2.9); once('yip', d + 1.4, () => { S.sound('bark', { x: ear(q, P.x), power: 0.5 }); (S.says = S.says || []).push({ unit: 'bell', text: '¡yip!', left: 1.1, at: at(q, P.x, 176, P.z) }); C.pose('leaning-together', { seconds: 0.5 }); gaze(q, at(q, P.x, 120, P.z)); });
        if (t > d + 2.95) { P.lid = { x: P.x, h: BH + 20, vx: -120, vh: 520 }; P.sh = P.seam = 0; q.white = 0.75; S.sound('boom', { x: 0.5 }); S.sound('win', { x: 0.5 }); S.sound('horn', { x: 0.3 }); const p = at(q, P.x, BH, P.z); burst(q, p.x, p.y, 330, { v: 118, from: -2.9, wide: 2.7, set: BRIGHT, block: true, down: 13, drag: 1.25, life: 6.4, sway: 9 }); burst(q, p.x, p.y, 60, { v: 52, from: -2.9, wide: 2.7, down: 10 }); C.pose('laughing', { seconds: 0.4 }); C.laugh(3);
          // And out she comes, as slowly as one wishes such a moment to pass
          a.veil = 1; put(q, o, P.x, P.z + 2, 70); jumpTo(q, o, P.x + 10, Math.min(K.DEEP - 16, P.z + 112), 0, { long: 2.5, high: 132, air: 995, then: () => { q.landed = q.t - q.t0; o.air = null; sound(q, 'hop', a.X); const f = at(q, a.X, 2, a.Z); burst(q, f.x, f.y, 14, { v: 14, g: '✦·', set: GOLD, from: -3, wide: 2.8 }); } }); a.face(0.35, 0.2); look(q, P.x + 10, 120, P.z + 60, 1.4, 2.4); }
      }
      if (q.white > 0) q.white = Math.max(0, q.white - dt * 1.8); if (P.lid) { const d = P.lid; d.x += d.vx * dt; d.vh -= 760 * dt; d.h += d.vh * dt; if (d.h < -200) d.h = -999; }
      if (o.fl) { q.trail = (q.trail || 0) - dt; if (q.trail <= 0) { q.trail = 0.05; const p = a.anchor('back'); bit(q, { x: p.x + (R() - 0.5) * 8, y: p.y, vy: 1, life: 1.1, g: G['✦✧♥'[R() * 3 | 0]], c: GOLD[R() * 3 | 0], glow: 1 }); } if (!q.end && !q.round) q.lights = [{ x: a.X, h: o.h + 20, z: a.Z, r: 90, c: [1, 0.78, 0.5], k: 0.32 }]; }
      // To everybody, one after the other
      if (q.landed && !q.round) { q.round = true; q.lights = null; wide(q, 2.2); say(q, 'pup', '¡Yip, yip!', 1.4); S.sound('bark', { x: 0.5, power: 0.8 }); const l = q.rest.slice().sort((x, y) => x.A.X - y.A.X); const visit = i => { if (i >= l.length) { kneel(q, 0.6); go(q, o, [[hx - 70, hz + 14]], { v: 300, dash: true, straight: true, then: () => { const [x, z, h] = lap(q); jumpTo(q, o, x, z, h, { long: 0.5, high: 44, air: z + 8, then: () => { q.end = q.t - q.t0; q.lights = null; cuddle(q, 'happy'); lickDog(q, 18); S.sound('giggle', { x: 0.5, she: true }); } }); } }); return; } const p = l[i].A, s = p.X < a.X ? 1 : -1; go(q, o, [[p.X + s * 40, p.Z + 4]], { v: 330, dash: true, straight: true, then: () => { a.pose('playing', { seconds: 0.12 }); a.hop(1); l[i].A.pose('happy', { then: [2, 'sitting'] }); love(q, l[i], 4); S.sound(voice(l[i].kind), { x: ear(q, p.X), power: 0.6 }); S.after.push([0.34, () => { if (V.run === q && !q.closed) visit(i + 1); }]); } }); }; if (l.length) visit(0); else { go(q, o, [[P.x - 90, P.z + 60], [P.x - 60, K.DEEP - 20], [hx + 80, hz + 14], [hx - 70, hz + 14]], { v: 330, dash: true, straight: true, then: () => visit(0) }); } }
      if (q.end) { once('name', q.end + 0.5, () => { name(q); glad(q); C.laugh(2); burst(q, S.cols * 0.2, S.rows * 0.8, 60, { v: 60, from: -2, wide: 0.9, set: BRIGHT, block: true, down: 15, drag: 1.1, life: 5, sway: 7 }); burst(q, S.cols * 0.8, S.rows * 0.8, 60, { v: 60, from: -2, wide: 0.9, set: BRIGHT, block: true, down: 15, drag: 1.1, life: 5, sway: 7 }); S.sound('clap', { x: 0.5 }); }); once('cud', q.end + 1.8, () => lickDog(q, 8)); once('card', q.end + 2.2, () => card(q)); for (let i = 0; i < 5; i++) once('last' + i, q.end + 1 + i * 0.8, () => rocket(q, (0.15 + i * 0.29) % 1)); }
    }
  });

  /* ---------- How it sounds ---------- */

  if (typeof AmbientSound !== 'undefined' && AmbientSound.EVENTS) {
    // Far away and soft: a low push of air, and a crackle after it
    AmbientSound.EVENTS.boom = (bed, at, x) => { const P = bed.voice({ x, g: 0.09, wet: 0.7, cut: 900 }), g = P.gain(0, P.out), o = P.osc('sine', 78, g, at); o.frequency.setValueAtTime(78, at); o.frequency.exponentialRampToValueAtTime(34, at + 0.5); P.noise(P.filter('lowpass', 260, 0.6, P.gain(0.7, g)), at); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 0.012); g.gain.exponentialRampToValueAtTime(0.02, at + 0.8); g.gain.linearRampToValueAtTime(0, at + 0.9); P.until(at + 1); for (let i = 0; i < 9; i++) bed.sample('crack', at + 0.25 + Math.random() * 0.7, { x, g: 0.006 + 0.01 * Math.random(), speed: 1.4 + Math.random(), wet: 0.7, cut: 3800 }); };
    Object.assign(AmbientSound.LOUD, { boom: 3 }); Object.assign(AmbientSound.APART, { boom: 0.12 });
  }
})(typeof window !== 'undefined' ? window : globalThis);
