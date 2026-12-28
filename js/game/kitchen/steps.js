/* ========================================
   KITCHEN / STEPS
   What her hands do: every verb of a recipe (js/data/recipes.js) as a small game of its own.
   Nothing can go wrong and nothing burns. Everything can be done with a click, most of it by
   dragging too, and with Enter held down.

     KitchenSteps.make(step, E)  -> { p: 0..1, over, draw(), down(q), move(q), up(q), tick(dt), nudge(), hint() }
        nudge()   does the next bit for her        hint()  { x, y, tx, ty } where to touch, and where to go
     E, from js/game/kitchen/kitchen.js:
        c the brush, Z what stays on the table between steps, t the clock, beat a slow counter
        pic(name, x, y, w, look, { turn, alpha, crop, tint })   a picture, its middle at x, y
        letters(text, x, y, size, colour, alpha)   sound(name)   puff(x, y, { g, c, n, up })   say(text)
        own(draw) -> a canvas with what draw() paints on the empty table

   Everything is measured on a table of 1000 x 600; the far edge of it is at y = 0.
   ======================================== */

const KitchenSteps = (function () {
  const N = { W: 1000, H: 600 }, V = {}, A = KitchenArt, mix = A.mix, { clamp, lerp } = WOL, TAU = Math.PI * 2, R = Math.random, tenth = v => Math.round(v * 10) / 10, soft = k => k * k * (3 - 2 * k), low = (a, b, t) => mix(a, b, tenth(clamp(t, 0, 1)));

  /* ---------- What stands in the middle ----------
     w: its width, y: its middle; the place inside: x, iy, rx, ry, round or a box */

  const B = N.BASE = {
    bowl: { w: 430, y: 336, iy: 284, rx: 183, ry: 57, wet: true }, pot: { w: 430, y: 316, iy: 243, rx: 164, ry: 51, wet: true, fire: 1 }, pot2: { art: 'pot', w: 430, y: 316, iy: 243, rx: 164, ry: 51, wet: true, fire: 1 },
    pan: { w: 600, x: 575, y: 326, iy: 330, rx: 180, ry: 68, fire: 1 }, comal: { w: 620, y: 326, iy: 320, rx: 252, ry: 88, fire: 1 }, board: { w: 780, y: 336, iy: 322, rx: 300, ry: 124, box: 1 }, tray: { w: 780, y: 336, iy: 330, rx: 300, ry: 100, box: 1 },
    plate: { w: 640, y: 340, iy: 336, rx: 226, ry: 86 }, platter: { w: 780, y: 336, iy: 330, rx: 318, ry: 118 }, pyrex: { w: 700, y: 340, iy: 322, rx: 286, ry: 84, box: 1 }, nori: { art: 'mat', w: 740, y: 340, iy: 332, rx: 196, ry: 112, box: 1 },
    sheet: { art: 'board', w: 800, y: 336, iy: 332, rx: 236, ry: 104 }, cake: { w: 640, y: 336, iy: 290, rx: 256, ry: 80, box: 1 }, dish: { w: 620, y: 330, iy: 250, rx: 140, ry: 40 }, patties: { art: 'board', w: 780, y: 336, iy: 326, rx: 270, ry: 60, box: 1 }, tortillas: { art: 'board', w: 800, y: 336, iy: 326, rx: 330, ry: 40, box: 1 }
  };
  const bx = b => b.x === undefined ? 500 : b.x, OPEN = [230, 500, 770];
  // Everything on it: what is in it, what was painted on it, laid on it and strewn over it
  function base(E, at, o) {
    const b = B[at], Z = E.Z, z = E.state(at); if (b.fire) E.pic('stove', 500, at === 'pan' || at === 'comal' ? 424 : 470, 640, { fire: 1, beat: E.beat % 4 });
    const look = b.wet ? z.level ? { level: tenth(z.level), mix: z.mix, rough: Math.round((z.rough || 0) * 5) / 5, turn: z.rough > 0.7 ? 0 : z.turn || 0, bits: z.bits, foam: z.foam, beat: z.foam ? E.beat % 5 : undefined } : null : at === 'pan' && z.oil ? { oil: 1, beat: E.beat % 4 } : at === 'pyrex' ? { layers: Z.layers || [] } : at === 'cake' ? { done: 1, soak: tenth(z.soak || 0) } : at === 'dish' ? { syrup: tenth(z.syrup || 0) } : at === 'plate' && Z.tone ? { tone: Z.tone } : null;
    E.pic(at === 'dish' ? E.recipe.art : b.art || at, bx(b), b.y, b.w, look); if (at === 'nori') E.pic('nori', 500, 336, 480); if (at === 'sheet') E.pic('sheet', 500, 334, 600, { flat: 1, color: z.color || '#f3dcae' });
    if (at === 'patties') for (const x of [330, 670]) E.pic('patty', x, 330, 250); if (at === 'tortillas') for (const x of OPEN) E.pic('taco', x, 326, 262, { shut: 0, empty: 1 });
    if (z.paint) E.pic('smear', 500, b.iy, b.rx * 2 + 16, z.paint, { h: b.ry * 2 + 12 }); if (z.yolks) for (const [x, y, w] of z.yolks) E.pic('yolk', x, y, w);
    for (const q of Z.items && Z.itemsAt === at ? Z.items : []) E.pic(q.art, q.x, q.y, q.w, q.o); for (const q of z.put || []) E.pic(q.art, q.x, q.y, q.w, q.o, { turn: q.turn }); strewn(E, z); if (o) o();
  }
  function strewn(E, z) { if (!z.dots) return; for (const d of z.dots) E.letters(d.g, d.x, d.y, d.s, d.c, 1); }
  const within = (b, x, y, k) => { let u = (x - 500) / b.rx, v = (y - b.iy) / b.ry; k = k || 1; if (b.box) { v = clamp(v, -k, k); u = clamp(u, -k, k); } else { const d = Math.hypot(u, v); if (d > k) { u *= k / d; v *= k / d; } } return [500 + u * b.rx, b.iy + v * b.ry]; };
  const inside = (b, x, y, k) => { const u = (x - 500) / b.rx, v = (y - b.iy) / b.ry; return b.box ? Math.max(Math.abs(u), Math.abs(v)) < (k || 1) : Math.hypot(u, v) < (k || 1); };
  // Places for n things in there, evenly and not too straight
  function places(b, n) { const cols = n < 4 ? n : n === 4 ? 2 : Math.ceil(n / 2), rows = Math.ceil(n / cols); return Array.from({ length: n }, (_, i) => { const r = i / cols | 0, c = i % cols, m = Math.min(cols, n - r * cols); return [500 + (c - (m - 1) / 2) * Math.min(230, b.box ? b.rx * 1.8 / cols : b.rx * 1.25 / Math.max(1, cols - 1)), b.iy + (r - (rows - 1) / 2) * b.ry * (b.box ? 1.05 : 0.95)]; }); }
  // Left and right of it. The lower left corner belongs to the buttons of the music
  const SIDES = n => ({ 1: [[140, 330]], 2: [[140, 330], [860, 330]], 3: [[140, 170], [860, 320], [150, 372]], 4: [[140, 170], [860, 190], [150, 372], [860, 420]], 5: [[140, 110], [860, 190], [140, 244], [860, 420], [150, 380]] })[n] || [[140, 110], [860, 110], [140, 244], [860, 260], [150, 380], [860, 410]];
  const fit = (name, w, h) => { const [a, b] = A.size(name); return Math.min(w, h * a / b); };
  const tall = (name, w) => { const [a, b] = A.size(name); return w * b / a; }, over = (q, p, m) => Math.abs(p.x - q.x) < q.w / 2 + (m || 12) && Math.abs(p.y - q.y) < tall(q.art, q.w) / 2 + (m || 12);
  // A tool in the hand: its working end is at x, y
  function tool(E, name, x, y, o) { const up = { shaker: 1, cocoa: 1, bottle: 1, cilantro: 1, jug: 1 }[name]; if (up) { E.pic(name, x + 14, y - 128, fit(name, 100, 130), null, { turn: name === 'cilantro' ? Math.sin(E.t * 14) * 0.1 : 2.75 + (o && o.shake ? Math.sin(E.t * 26) * 0.09 : 0) }); return; } const w = 100, h = tall(name, w), a = (x - 500) / 1100; E.pic(name, x + Math.sin(a) * h * 0.44, y - Math.cos(a) * h * 0.44, w, null, { turn: a, crop: o && o.crop || 0 }); }
  // What falls: letters on top of one another
  function stream(E, x, y0, y1, color, w) { const c = E.c; c.fillStyle = color; c.globalAlpha = 0.72; c.fillRect(x - w / 2, y0, w, y1 - y0); c.globalAlpha = 1; for (let y = y0 + 6; y < y1; y += 13) E.letters('|:;!'[(y * 7 + E.t * 31 | 0) & 3], x + Math.sin(y * 0.1 + E.t * 9) * 2, y, 17, mix(color, '#ffffff', 0.55), 0.9); }
  // A ring of small lights: this one is ready
  function ring(E, x, y, rx, ry) { for (let i = 0; i < 14; i++) { const f = i / 14 * TAU + E.t * 1.4; E.letters(i & 1 ? '·' : '*', x + Math.cos(f) * rx, y + Math.sin(f) * ry, 20, '#ffe29a', 0.65 + 0.35 * Math.sin(E.t * 6 + i)); } }
  const label = (E, q, text) => E.letters(text, q.x, q.y + tall(q.art, q.w) / 2 + 17, 17, '#fff3e4', 1, true);
  const ease = (q, x, y, dt) => { q.x += (x - q.x) * Math.min(1, dt * 11); q.y += (y - q.y) * Math.min(1, dt * 11); };
  // Something that can be taken: click it or pull it over
  function grab(list, can, go, home) {
    let held = null, dx = 0, dy = 0, far = 0; return {
      down(q) { held = [...list].reverse().find(o => can(o) && over(o, q)) || null; if (held) { dx = held.x - q.x; dy = held.y - q.y; far = 0; held.held = true; } return !!held; },
      move(q) { if (held) { far += Math.hypot(q.x + dx - held.x, q.y + dy - held.y); held.x = q.x + dx; held.y = q.y + dy; } return !!held; },
      up(q) { const o = held; held = null; if (!o) return; o.held = false; if (far < 10 || home(o, q)) go(o); }, get held() { return held; }, hot: q => list.some(o => can(o) && over(o, q))
    };
  }
  const SOUND = { egg: 'tap', bag: 'puff', sugar: 'pen', salt: 'pen', jug: 'pour', milk: 'pour', vanilla: 'plop', butter: 'plop', chips: 'tap', cocoa: 'puff' };

  /* ---------- One by one into the bowl ---------- */

  V.add = function (s, E) {
    const b = B[s.at], z = E.state(s.at), n = s.what.length, sp = SIDES(n), was = { level: z.level || 0, mix: z.mix || s.mix }; let got = 0; const all = s.what.map(([art, name, o], i) => ({ art, name, o, x: sp[i][0], y: sp[i][1], hx: sp[i][0], hy: sp[i][1], w: fit(art, 150, n > 4 ? 92 : 128), t: -1 }));
    const g = { p: 0 }, go = o => { o.t = 0; o.fx = o.x; o.fy = o.y; }, G = grab(all, o => o.t < 0, go, o => Math.hypot((o.x - 500) / 1.25, o.y - b.iy) < 190);
    const land = o => { const k = ++got / n; z.level = lerp(was.level, s.level || 0.5, k); z.mix = low(was.mix, s.mix, k); z.rough = s.rough === undefined ? 1 : s.rough; if (k === 1 && s.bits) z.bits = s.bits; E.sound(SOUND[o.art] || 'plop'); E.puff(500, b.iy - 10, { g: '·∙°', c: s.mix, n: 14, up: 60 }); g.p = k; if (k === 1) g.over = true; };
    return Object.assign(g, { down: G.down, move: G.move, up: G.up, hot: G.hot, nudge() { const o = all.find(o => o.t < 0); if (o) go(o); }, hint() { const o = all.find(o => o.t < 0 && !o.held); return o && { x: o.x, y: o.y, tx: 500, ty: b.iy }; },
      tick(dt) { for (const o of all) if (o.t >= 0 && o.t < 1) { o.t = Math.min(1, o.t + dt / 0.5); if (o.t >= 1) land(o); } else if (o.t < 0 && !o.held) ease(o, o.hx, o.hy, dt); },
      draw() { base(E, s.at); for (const o of all) if (o.t < 0) { E.pic(o.art, o.x, o.y, o.w * (o.held ? 1.06 : 1), o.o); if (!o.held) label(E, o, o.name); } else if (o.t < 1) { const k = soft(o.t), x = lerp(o.fx, 500, k), y = lerp(o.fy, b.iy - 8, k) - Math.sin(k * Math.PI) * 120; E.pic(o.art, x, y, o.w * (1 - k * 0.35), o.o, { turn: k * (o.fx < 500 ? 1.9 : -1.9), alpha: k > 0.86 ? (1 - k) / 0.14 : 1 }); } } });
  };

  /* ---------- Eggs ---------- */

  V.crack = function (s, E) {
    const b = B[s.at], z = E.state(s.at), n = s.n || 1, big = !b.wet; let k = 0, done = 0, t = -1, shake = 0; const g = { p: 0 }, X = 500, Y = b.iy - b.ry - 112, edge = Y + 56, o = { x: X, y: Y, held: false, up: true, far: 0, x0: X, dx: 0, dy: 0 };
    const hit = () => { if (t >= 0) return; k++; shake = 1; if (k < 3) { E.sound('tock'); E.puff(o.x, o.y + 46, { g: '·,', c: '#ffe9d0', n: 5 }); if (k === 2 && !done) E.say('Ahora ábrelo: jálalo hacia un lado.'); o.x0 = o.x; } else { t = 0; o.held = false; E.sound('step'); } };
    const spot = i => big ? [500 + (i - (n - 1) / 2) * 150, b.iy + (i & 1 ? 8 : -4), 160] : [500 + [-62, 58, 4, -20][i % 4], b.iy + [2, -8, 18, -16][i % 4] + 6, 112];
    return Object.assign(g, { down(q) { if (t < 0 && Math.hypot(q.x - o.x, q.y - o.y) < 130) { Object.assign(o, { held: true, far: 0, dx: o.x - q.x, dy: o.y - q.y, x0: o.x, px: q.x, py: q.y }); return true; } },
      // Down onto the edge, up, down again; and then to one side
      move(q) { if (!o.held) return false; o.far += Math.hypot(q.x - o.px, q.y - o.py); o.px = q.x; o.py = q.y; const y = q.y + o.dy; o.x = clamp(q.x + o.dx, 260, 740); o.y = clamp(y, Y - 70, edge); if (k < 2) { if (y >= edge && o.up) { o.up = false; hit(); } else if (y < edge - 24) o.up = true; } else if (Math.abs(o.x - o.x0) > 70) hit(); return true; },
      up() { if (o.held && o.far < 10) hit(); o.held = false; o.up = true; }, hot: q => Math.hypot(q.x - o.x, q.y - o.y) < 100, nudge: hit, hint: () => t < 0 && !o.held && (k < 2 ? { x: o.x, y: o.y, tx: o.x, ty: o.y + 96 } : { x: o.x, y: o.y, tx: o.x + 130, ty: o.y }),
      tick(dt) { shake = Math.max(0, shake - dt * 5); if (t < 0) { if (!o.held) ease(o, X, Y, dt); return; } const had = t; t += dt / 0.75; if (had < 0.55 && t >= 0.55) { const q = spot((z.yolks || []).length); (z.yolks = z.yolks || []).push(q); if (b.wet && !(z.level > 0.25)) { z.level = 0.3; z.mix = z.mix || '#fff3cf'; z.rough = 0; } E.sound(big ? 'sizzle' : 'plop'); E.puff(q[0], q[1], { g: '°·', c: '#fff6dc', n: 8 }); } if (t >= 1) { t = -1; k = 0; o.x = X; o.y = Y - 40; g.p = ++done / n; if (done === n) g.over = true; } },
      draw() { base(E, s.at); for (let i = done + 1; i < n; i++) E.pic('egg', 140 + (i - done - 1) * 60, 380 - (i & 1) * 22, 76); if (t < 0) { if (done < n) E.pic('egg', o.x + Math.sin(E.t * 60) * shake * 6, o.y + (shake > 0 && !o.held ? 18 * shake : 0), 112, k ? { crack: k / 2 } : null, { turn: o.held ? (o.x - o.x0) * 0.005 : 0.12 * Math.sin(E.t * 2) }); return; } const e = Math.min(1, t * 1.5); for (const d of [-1, 1]) E.pic('shell', o.x + d * (18 + 120 * e), o.y - 40 * Math.sin(e * 3) + 80 * e * e, 84, null, { turn: d * (0.7 + 1.3 * e) + (d < 0 ? 0 : 0), alpha: 1 - Math.max(0, e - 0.6) / 0.4 }); if (t < 0.55) { const q = spot((z.yolks || []).length), f = t / 0.55; E.pic('yolk', lerp(o.x, q[0], f), lerp(o.y, q[1], f * f), q[2] * (0.6 + 0.4 * f)); } } });
  };

  /* ---------- Round and round ---------- */

  V.stir = function (s, E) {
    const b = B[s.at], z = E.state(s.at), was = { mix: z.mix || s.mix, rough: z.rough || 0 }, need = 2700 * (s.much || 1); let far = 0, q = { x: 500, y: b.iy }, on = false, a0 = 0, sum = 0, auto = 0, wait = 0; const g = { p: 0 };
    const run = p => { const [x, y] = within(b, p.x, p.y, 0.78), d = Math.hypot(x - q.x, (y - q.y) * 2.2); q = { x, y }; if (!on || !d) return; far += d; const a = Math.atan2((y - b.iy) * 2.6, x - 500); let e = a - a0; e = Math.atan2(Math.sin(e), Math.cos(e)); a0 = a; sum += e; z.turn = ((Math.round(sum / TAU * 8) % 8) + 8) % 8; wait = 0.35; g.p = Math.min(1, far / need); z.mix = low(was.mix, s.mix, g.p); z.rough = was.rough * (1 - g.p); if (g.p > 0.12) z.yolks = null; if (g.p >= 1) g.over = true; };
    return Object.assign(g, { down(p) { on = true; run(p); return true; }, move(p) { run(p); if (!on && inside(b, p.x, p.y, 1)) on = true; return on; }, up() {}, hot: p => inside(b, p.x, p.y, 1.3), nudge() { on = true; auto = 0.9; }, hint: () => ({ x: 500 + b.rx * 0.6, y: b.iy, turn: [500, b.iy, b.rx * 0.6, b.ry * 0.6] }),
      tick(dt) { if (auto > 0) { auto -= dt; const f = E.t * 9; run({ x: 500 + Math.cos(f) * b.rx * 0.6, y: b.iy + Math.sin(f) * b.ry * 0.6 }); } if (wait > 0) { wait -= dt; g.n = (g.n || 0) - dt; if (g.n <= 0) { g.n = 0.5; E.sound('stir'); } } },
      draw() { base(E, s.at); tool(E, s.tool, q.x, q.y + 16, { crop: 0.09 }); } });
  };

  /* ---------- Press and hold ---------- */

  V.pour = function (s, E) {
    const b = B[s.at], z = E.state(s.at), bottle = s.from === 'bottle', was = { level: z.level || 0, mix: z.mix || s.mix }, w = bottle ? 96 : 200, h = tall(s.from, w); let hold = false, auto = 0, tilt = 0, n = 0; const g = { p: 0 };
    const flat = !b.wet, target = s.at === 'cake' ? b.iy : b.iy + 4;
    return Object.assign(g, { down() { hold = true; return true; }, move: () => hold, up() { hold = false; }, hot: () => true, nudge() { auto = 0.7; }, hint: () => ({ x: 660, y: 120, hold: 1 }),
      tick(dt) { auto -= dt; const on = hold || auto > 0; tilt += ((on ? 1 : 0) - tilt) * Math.min(1, dt * 8); if (tilt < 0.7 || !on) return; g.p = Math.min(1, g.p + dt / (s.oil ? 1.2 : 2)); if ((n -= dt) <= 0) { n = 1.3; E.sound('pour'); } if (b.wet) { z.level = lerp(was.level, s.level || 0.6, g.p); z.mix = low(was.mix, s.mix || s.color, g.p); z.rough = (z.rough || 0) > 0.2 ? Math.max(0.6, z.rough - dt * 0.2) : 0; } if (s.oil && g.p > 0.35) z.oil = 1; if (s.soak) z.soak = g.p; if (s.at === 'dish') z.syrup = g.p; if (R() < dt * 14) E.puff(500 + (R() - 0.5) * 30, target, { g: '°·', c: s.color, n: 1, up: 30 }); if (g.p >= 1) g.over = true; },
      draw() { base(E, s.at); const a = bottle ? -0.3 - 2 * tilt : -0.05 - 0.95 * tilt, lx = bottle ? 0 : -w * 0.48, ly = bottle ? -h * 0.47 : -h * 0.4, sx = lx * Math.cos(a) - ly * Math.sin(a), sy = lx * Math.sin(a) + ly * Math.cos(a), y = flat ? 92 : 96, sway = flat && s.at !== 'pan' ? Math.sin(g.p * 14) * 90 : 0, x = 500 + sway - sx * tilt + (1 - tilt) * 190; if (tilt > 0.7 && (hold || auto > 0)) stream(E, x + sx, y + sy, target, s.color, bottle ? 6 : 11); E.pic(s.from, x, y, w, s.look || (s.from === 'jug' ? { color: s.color } : null), { turn: a }); } });
  };
  V.blend = function (s, E) {
    let hold = false, auto = 0, n = 0; const g = { p: 0 };
    return Object.assign(g, { down() { hold = true; return true; }, move: () => hold, up() { hold = false; }, hot: () => true, nudge() { auto = 0.8; }, hint: () => ({ x: 500, y: 492, hold: 1 }),
      tick(dt) { auto -= dt; if (!hold && auto <= 0) return; g.p = Math.min(1, g.p + dt / 2.6); if ((n -= dt) <= 0) { n = 1.6; E.sound('whir'); } if (g.p >= 1) { g.over = true; E.state('jug').color = s.mix; } },
      draw() { const on = hold || auto > 0, k = on ? 3 : 0; E.pic('blender', 500 + Math.sin(E.t * 70) * k, 306, 292, { level: 0.7, mix: s.mix, whole: g.p < 0.45 ? s.whole : undefined, on: on ? 1 : 0, beat: on ? (E.t * 12 | 0) % 6 : 0 }); } });
  };

  /* ---------- The knife ---------- */

  V.chop = function (s, E) {
    const g = { p: 0 }, total = s.what.reduce((a, q) => a + q[2], 0), piles = E.Z.piles = []; let i = 0, cuts = [], near = 0, down = 0, away = -1, made = 0, mx = 500, press = null, pull = 0;
    const now = () => s.what[i], size = () => fit(now()[0], now()[0] === 'roll' ? 640 : 400, 230), at = k => 500 - size() / 2 + size() * k / (now()[2] + 1), free = () => Array.from({ length: now()[2] }, (_, k) => k + 1).filter(k => !cuts.includes(k)), aim = x => { mx = x; const f = free(); near = f.length ? f.reduce((a, k) => Math.abs(at(k) - x) < Math.abs(at(a) - x) ? k : a) : 0; };
    const cut = () => { if (away >= 0 || down > 0 || !near) return; cuts.push(near); down = 1; made++; g.p = made / total * 0.98; E.sound('tock'); E.puff(at(near), 380, { g: ',·', c: '#fff0d8', n: 4 }); if (!free().length) away = 0; else aim(mx); }; aim(320);
    return Object.assign(g, { down(q) { if (away >= 0) return; aim(q.x); press = { y: q.y, low: q.y, far: 0, up: true, x: q.x }; return true; },
      move(q, held) { if (away >= 0) return !!press; if (!held || !press) { aim(q.x); return false; } press.far += Math.abs(q.y - press.low) + Math.abs(q.x - press.x); press.x = q.x; press.low = q.y; pull = clamp((q.y - press.y) / 100, 0, 1); if (q.y < press.y) press.y = q.y; if (press.up) { if (pull < 0.15) aim(q.x); if (pull >= 1) { press.up = false; down = 0; cut(); down = 0; } } else { if (q.y - press.y > 100) press.y = q.y - 100; if (pull < 0.45) { press.up = true; press.y = q.y; pull = 0; aim(q.x); } } return true; },
      up() { if (press && press.far < 10) cut(); press = null; }, hot: () => away < 0, nudge() { aim(at(free()[0] || 1)); cut(); }, hint: () => away < 0 && { x: at(near), y: 250, tx: at(near), ty: 400 },
      tick(dt) { down = Math.max(0, down - dt * 6); if (!press || away >= 0) pull = Math.max(0, pull - dt * 6); if (away < 0) return; const had = away; away += dt / 0.9; if (had < 0.35 && away >= 0.35) E.sound('pop'); if (away >= 1) { piles.push([now()[1], now()[2] + 1]); away = -1; cuts = []; if (++i >= s.what.length) { i--; g.p = 1; g.over = true; away = 2; return; } aim(mx); } },
      draw() {
        base(E, 'board'); piles.forEach(([art, n], j) => { for (let k = 0; k < n; k++) E.pic(art, 218 + j * 66 + (k % 3) * 24 - (k / 3 | 0) * 6, 208 + (k / 3 | 0) * 18 + (k % 3) * 3, fit(art, 58, 44)); }); if (away >= 1) return; const [art, piece, n] = now(), w = size(), h = tall(art, w), marks = [0, ...cuts.slice().sort((a, b) => a - b), n + 1];
        if (away < 0.35) for (let k = 1; k < marks.length; k++) { const a = marks[k - 1] / (n + 1), b = marks[k] / (n + 1), gap = ((a + b) / 2 - 0.5) * cuts.length * 9; E.pic(art, 500 + gap, 330, w, null, { from: a, to: b }); } else { const k = soft(clamp((away - 0.35) / 0.65, 0, 1)); for (let j = 0; j <= n; j++) { const x = 500 - w / 2 + w * (j + 0.5) / (n + 1); E.pic(piece, lerp(x, 218 + i * 66 + (j % 3) * 24, k), lerp(330, 208 + (j / 3 | 0) * 18, k) - Math.sin(k * Math.PI) * 70, lerp(fit(piece, 110, 84), fit(piece, 58, 44), k), null, { turn: k * 2 * (j & 1 ? 1 : -1) * (1 - k) }); } }
        if (away < 0 && near) { for (let y = 330 - h / 2 - 8; y < 330 + h / 2 + 12; y += 15) E.letters(':', at(near), y, 17, '#fff6e0', 0.85); }
        if (away < 0.3) { const x = near ? at(near) : mx, y = 330 - h / 2 - 90 + (down > 0 || pull > 0 ? Math.max(Math.sin(down * Math.PI), pull) * (h * 0.5 + 40) : Math.sin(E.t * 3) * 5); E.pic('knife', x, y, 84); }
      } });
  };

  /* ---------- Dough ---------- */

  V.knead = function (s, E) {
    const g = { p: 0 }, n = s.n || 8; let k = 0, press = 0, dent = 0.5, last = -1, far = 0, was = null, lean = 0, to = 0; const hit = x => { if (press > 0.55) return; const d = clamp((x - 300) / 400, 0, 1); dent = Math.round(d * 5) / 5; const fresh = Math.abs(d - last) > 0.08; last = d; press = 1; k += fresh ? 1 : 0.6; E.sound('step'); E.puff(lerp(330, 670, d), 340, { g: '·∙', c: '#fff6e4', n: 7, up: 40 }); g.p = Math.min(1, k / n); if (g.p >= 1) g.over = true; };
    return Object.assign(g, { down(q) { hit(q.x); was = q; far = 0; to = 0; return true; }, move(q, held) { if (!held || !was) return false; far += Math.hypot(q.x - was.x, q.y - was.y); was = q; to = clamp((q.x - 500) / 260, -1, 1); if (far > 150) { far = 0; press = Math.min(press, 0.5); hit(q.x); } return true; }, up() { was = null; to = 0; }, hot: q => Math.hypot((q.x - 500) / 1.5, q.y - 330) < 190, nudge() { hit(300 + R() * 400); }, hint: () => ({ x: 390, y: 320, tx: 620, ty: 320 }), tick(dt) { lean += (to - lean) * Math.min(1, dt * 14); press = Math.max(0, press - dt * 3.4); },
      draw() { base(E, 'board'); const u = press > 0 ? Math.sin(press * Math.PI) : 0; E.pic('dough', 500 + lean * 46, 330 + u * 10, 520 * (1 + u * 0.05 + Math.abs(lean) * 0.09), { color: s.color, flat: Math.round((0.2 + u * 0.5) * 5) / 5, dent: u > 0.2 ? dent : undefined }); } });
  };
  V.roll = function (s, E) {
    const g = { p: 0 }; let y = 250, y1 = 0, far = 0, on = false, auto = 0, n = 0; E.state('sheet').color = s.color; const run = to => { const q = clamp(to, 190, 470), d = Math.abs(q - y); y = q; if (!on) return; far += d; n -= d; if (n < 0) { n = 260; E.sound('cloth'); } g.p = Math.min(1, far / 1900); if (g.p >= 1) g.over = true; };
    return Object.assign(g, { down(q) { on = true; y1 = q.y; run(q.y); return true; }, move(q) { if (on) run(q.y); return on; }, up(q) { if (Math.abs(q.y - y1) < 10) auto = 0.45; }, hot: () => true, nudge() { on = true; auto = 0.9; }, hint: () => ({ x: 500, y: 230, tx: 500, ty: 430 }), tick(dt) { if (auto > 0) { auto -= dt; run(330 + Math.sin(E.t * 8) * 130); } },
      draw() { base(E, 'board'); E.pic('sheet', 500, 334, 600, { flat: tenth(g.p), color: s.color }); E.pic('pin', 500, y, 640); } });
  };

  /* ---------- Several alike, one touch each ---------- */

  V.each = function (s, E) {
    const b = B[s.at], g = { p: 0 }, sp = places(b, s.n), num = k => { const o = {}; for (const n of new Set([...Object.keys(s.from), ...Object.keys(s.to)])) { const x = s.from[n], y = s.to[n]; o[n] = typeof y === 'number' ? n === 'butter' || n === 'shut' ? k > 0.5 ? y : x || 0 : tenth(lerp(x || 0, y, k)) : y; } return o; };
    const all = sp.map(([x, y], i) => ({ art: s.art, x, y, w: s.w, t: -1, c: s.colors && s.colors[i] })), look = o => { const l = num(o.t < 0 ? 0 : soft(Math.min(1, o.t))); if (o.c) l.color = o.c; return l; }, go = o => { o.t = 0; E.sound(s.sound === 'pat' ? 'cloth' : s.sound || 'pop'); }; const free = () => all.filter(o => o.t < 0);
    return Object.assign(g, { down(q) { const o = free().find(o => over(o, q, 20)); if (o) go(o); return !!o; }, move(q, held) { if (!held) return; const o = free().find(o => over(o, q, -6)); if (o) go(o); }, up() {}, hot: q => free().some(o => over(o, q)), nudge() { const o = free()[0]; if (o) go(o); }, hint() { const o = free()[0]; return o && { x: o.x, y: o.y }; },
      tick(dt) { for (const o of all) if (o.t >= 0 && o.t < 1) { o.t += dt / (s.tool ? 0.8 : 0.42); if (o.t >= 1) { o.t = 1; g.p = all.filter(o => o.t >= 1).length / s.n; E.puff(o.x, o.y, { g: '·∙', c: '#fff6e4', n: 6 }); if (g.p >= 1) { E.Z.items = all.map(o => ({ art: o.art, x: o.x, y: o.y, w: o.w, o: look(o) })); E.Z.itemsAt = s.at; g.over = true; } } } },
      draw() { const had = E.Z.items; E.Z.items = null; base(E, s.at); E.Z.items = had; for (const o of all) { const u = o.t > 0 && o.t < 1 ? Math.sin(o.t * Math.PI) : 0; E.pic(o.art, o.x, o.y + (s.tool ? 0 : u * 6), o.w * (1 + (s.tool ? 0 : u * 0.07)), look(o)); } if (s.tool) for (const o of all) if (o.t > 0 && o.t < 1) { stream(E, o.x, o.y - 62, o.y - 16, '#f7dc9c', 8); E.pic(s.tool, o.x + 58, o.y - 120, 130, { color: '#f7dc9c' }, { turn: -0.9 }); } } });
  };

  /* ---------- Fire ---------- */

  V.fry = function (s, E) {
    const b = B[s.at], z = E.state(s.at), g = { p: 0 }, sp = places(b, s.n), pot = b.wet; if (pot) { z.level = 0.85; z.mix = '#eebf52'; z.foam = 1; z.rough = 0; z.bits = undefined; z.yolks = null; } else { if (s.oil) z.oil = 1; z.yolks = null; } const T1 = s.flip ? 2.1 : 2.6, T2 = 1.7; let told = 0, hiss = 0;
    const all = sp.map(([x, y], i) => ({ art: s.art, w: s.w, x: 128 + (i % 2) * 34, y: 386 - i * 36, sx: x, sy: y, k: 0, t: 0, fx: 0, fy: 0 })), score = () => { g.p = all.reduce((a, o) => a + Math.min(1, [0, 0.1, 0.2, 0.5, 0.55, 0.65, 0.9, 1, 1][o.k]), 0) / s.n; };
    const act = o => { if (o.done) { o.done = false; return; } if (o.k === 0) { o.k = 1; o.t = 0; o.fx = o.x; o.fy = o.y; } else if (o.k === 3) { o.k = 4; o.t = 0; E.sound('flip'); } else if (o.k === 6) { o.k = 7; o.t = 0; o.fx = o.x; o.fy = o.y; E.sound('pop'); } else return; score(); };
    const G = grab(all, o => o.k === 0 || o.k === 3 || o.k === 6, act, o => o.k !== 0 || o.x > 260), next = () => all.find(o => o.k === 6) || all.find(o => o.k === 3) || all.find(o => o.k === 0);
    const look = o => { const l = Object.assign({}, s.look), c = o.k < 2 ? 0 : o.k === 2 ? s.flip ? 0 : o.t : o.k === 3 || o.k === 4 && o.t < 0.5 ? 0 : 1; l.done = Math.round(c * 5) / 5; return l; };
    return Object.assign(g, { down(q) { if (G.down(q)) return true; const o = inside(b, q.x, q.y, 1.2) && all.find(o => o.k === 0); if (o) act(o); return !!o; }, move: q => { const o = G.held; if (!o || o.k === 0) return G.move(q); if (o.k === 6) { G.move(q); return true; } if (o.k === 3) { if (o.from === undefined) o.from = q.y; o.from = Math.max(o.from, q.y); o.lift = clamp(o.from - q.y, 0, 70); if (o.lift > 46) { act(o); o.done = true; } } return true; }, up(q) { const o = G.held; G.up(q); if (o) { o.from = undefined; o.done = false; if (o.k === 3) o.lift = 0; } }, hot: G.hot, nudge() { const o = next(); if (o) act(o); }, hint() { const o = next(); return o && !o.held && (o.k === 0 ? { x: o.x, y: o.y, tx: o.sx, ty: o.sy } : o.k === 3 ? { x: o.x, y: o.y, tx: o.x, ty: o.y - 120 } : { x: o.x, y: o.y, tx: 866, ty: 360 }); },
      tick(dt) {
        if (all.some(o => o.k === 2 || o.k === 5) && (hiss -= dt) <= 0) { hiss = 1.9; E.sound('sizzle'); } for (const o of all) {
          if (o.k === 0) { if (!o.held) ease(o, o.hx || (o.hx = o.x), o.hy || (o.hy = o.y), dt); continue; } if (o.k === 3 || o.k === 6) { o.t += dt; continue; } if (o.k > 7) continue; o.t += dt / { 1: 0.42, 2: T1, 4: 0.55, 5: T2, 7: 0.5 }[o.k]; const k = Math.min(1, o.t);
          if (o.k === 1) { o.x = lerp(o.fx, o.sx, soft(k)); o.y = lerp(o.fy, o.sy, soft(k)) - Math.sin(k * Math.PI) * 60; } if (o.k === 4) o.y = o.sy - Math.max(Math.sin(k * Math.PI) * 130, (o.lift || 0) * (1 - k)); if (o.k === 7) { o.x = lerp(o.fx, 866, soft(k)); o.y = lerp(o.fy, 380 - all.filter(q => q.k === 8).length * 16, soft(k)) - Math.sin(k * Math.PI) * 90; }
          if (k < 1) { if ((o.k === 2 || o.k === 5) && R() < dt * 5) E.puff(o.x + (R() - 0.5) * o.w * 0.7, o.y - 10, { g: "~°'", c: '#fff4e4', n: 1, up: 70, soft: 1 }); continue; } o.t = 0; o.k = o.k === 2 && !s.flip ? 6 : o.k + 1; if (o.k === 2 || o.k === 5) { E.sound('sizzle'); E.puff(o.x, o.y, { g: '°·', c: '#fff0c4', n: 9, up: 60 }); }
          if (o.k === 3 && told < 1) { told = 1; E.say('¡Ya! Un tirón hacia arriba y se voltea.'); } if (o.k === 6 && told < 2) { told = 2; E.say(s.flip ? 'Ya está. Al plato.' : 'Ya está. Al plato.'); } score(); if (all.every(o => o.k === 8)) { g.p = 1; g.over = true; if (pot) z.foam = 0; }
        }
      },
      draw() { base(E, s.at); E.pic('plate', 866, 412, 230, { tone: 'clay' }); for (const o of all.slice().sort((a, b) => (a.k === 8) - (b.k === 8) || (a.k > 0 && a.k < 8) - (b.k > 0 && b.k < 8) || (a.k ? a.y - b.y : 0))) { const up = o.k === 4 ? Math.abs(Math.cos(o.t * Math.PI)) : 1, small = o.k === 8 ? 0.82 : 1, bob = o.k === 3 && o.lift ? o.lift : o.k === 3 || o.k === 6 ? Math.abs(Math.sin(o.t * 5)) * 5 : pot && (o.k === 2) ? Math.sin(E.t * 4 + o.sx) * 3 : 0; if (o.k === 3 || o.k === 6) ring(E, o.x, o.y, o.w * 0.56, tall(o.art, o.w) * 0.52); E.pic(o.art, o.x, o.y - bob, o.w * small, look(o), { squash: Math.max(0.12, up) }); } } });
  };
  // A small round clock whose hands hurry: that much time passes here
  function clock(E, x, y, k, text) { E.pic('clock', x, y, 118, { m: Math.round(k * 5 * 12) % 12, h: Math.round(k * 12) }); if (text) E.letters(text, x, y + 80, 17, '#fff3e4', 1, true); }
  V.boil = function (s, E) {
    const b = B[s.at], z = Object.assign(E.state(s.at), s.start || {}), g = { p: 0 }, was = z.mix || s.mix; let q = { x: 540, y: b.iy }, on = false, hiss = 0, auto = 0; if (b.wet) { z.foam = 1; } const run = p => { const [x, y] = within(b, p.x, p.y, 0.76), d = Math.hypot(x - q.x, (y - q.y) * 2.2); q = { x, y }; if (on && s.tool) { g.p = Math.min(1, g.p + d / 5200); if (d > 1) z.turn = ((Math.atan2((y - b.iy) * 2.6, x - 500) / TAU * 8 | 0) + 8) % 8; } };
    return Object.assign(g, { down(p) { on = true; run(p); return true; }, move(p) { run(p); return on; }, up() {}, hot: p => !!s.tool && inside(b, p.x, p.y, 1.3), nudge() { on = true; auto = 1; if (!s.tool) g.p += 0.2; }, hint: () => s.tool && { x: 500 + b.rx * 0.6, y: b.iy, turn: [500, b.iy, b.rx * 0.6, b.ry * 0.6] },
      tick(dt) { if (auto > 0) { auto -= dt; const f = E.t * 8; run({ x: 500 + Math.cos(f) * b.rx * 0.6, y: b.iy + Math.sin(f) * b.ry * 0.6 }); } g.p = Math.min(1, g.p + dt / (s.tool ? 9 : 4)); if (b.wet && s.mix) z.mix = low(was, s.mix, g.p); if ((hiss -= dt) <= 0) { hiss = 1.5; E.sound(b.wet ? 'bubble' : 'sizzle'); } if (R() < dt * 7) E.puff(500 + (R() - 0.5) * b.rx * 1.5, b.iy - 16, { g: "~°'", c: '#fff4e4', n: 1, up: 90, soft: 1 }); if (g.p >= 1) { g.over = true; z.foam = 0; } },
      draw() { base(E, s.at); if (s.tool) tool(E, s.tool, q.x, q.y + 16, { crop: 0.09 }); clock(E, 868, 176, g.p, s.time); } });
  };
  V.bake = function (s, E) {
    const g = { p: 0 }, own = s.art === 'pizza' ? E.own(() => base(E, 'sheet')) : null; E.Z.items = null; let k = 0, t = 0, tick = 0, mx = 170, my = 400, held = false, far = 0; const F = { x: 500, y: 320 }, food = done => s.n ? ['batch', { art: s.art, n: s.n, look: done ? s.done : s.look }] : s.art === 'cake' ? ['cake', done ? s.done : { done: 0 }] : null;
    const show = (x, y, w, done, alpha) => { if (own) { const c = E.c; c.save(); c.globalAlpha = alpha === undefined ? 1 : alpha; c.drawImage(own, x - w / 2 * 1.25, y - w * 0.375, w * 1.25, w * 0.75); c.restore(); return; } const [n, o] = food(done); E.pic(n, x, y, w, o, { alpha }); }, go = () => { if (k === 0) { k = 1; t = 0; E.sound('fridge'); } else if (k === 3) { k = 4; t = 0; E.sound('fridge'); } };
    return Object.assign(g, { down(q) { if (k === 0) { held = true; far = 0; return true; } if (k === 3) { go(); return true; } }, move(q) { if (held) { far++; mx = q.x; my = q.y; } return held; }, up() { if (!held) return; held = false; if (far < 4 || mx > 260) go(); }, hot: () => k === 0 || k === 3, nudge: go, hint: () => k === 0 ? { x: mx, y: my, tx: 500, ty: 330 } : k === 3 && { x: 500, y: 330 },
      tick(dt) { t += dt; if (k === 0 && !held) { mx += (170 - mx) * Math.min(1, dt * 9); my += (400 - my) * Math.min(1, dt * 9); } if (k === 1 && t > 0.6) { k = 2; t = 0; } if (k === 2) { g.p = Math.min(0.94, t / 5.2); if ((tick -= dt) <= 0) { tick = 0.5; E.sound('tap'); } if (R() < dt * 3) E.puff(400 + R() * 200, 90, { g: "~'°", c: '#ffe9cc', n: 1, up: 80, soft: 1 }); if (t > 5.2) { k = 3; t = 0; E.sound('bell'); E.say('¡Listo! Sácalo, con guantes.'); } } if (k === 4 && t > 1.1) { g.p = 1; g.over = true; } },
      draw() { const d = k === 1 ? soft(Math.min(1, t / 0.6)) : 0, glow = k === 2 ? 0.55 + 0.35 * Math.min(1, t) + 0.05 * (E.beat & 1) : k === 3 ? 0.7 : k === 4 ? 0.4 : 0.3, u = k === 2 ? Math.min(1, t / 5.2) : k > 2 ? 1 : 0; E.pic('oven', F.x, F.y, 590, { glow: tenth(glow) }); const X = 500, Y = 384, W = 300; if (k === 0) { show(mx, my, 290, false); } else if (k === 1) show(lerp(mx, X, d), lerp(my, Y, d), lerp(290, W, d), false); else if (k < 4) { show(X, Y, W, false, 1); if (u > 0) { show(X, Y - 3 * u, W * (1 + 0.03 * u), true, own ? 0 : u); } if (own && u > 0) { const c = E.c; c.save(); c.globalAlpha = 0.24 * u; c.globalCompositeOperation = 'multiply'; c.fillStyle = '#d9801e'; c.beginPath(); c.ellipse(X, Y, 118, 48, 0, 0, TAU); c.fill(); c.restore(); } if (k === 3) ring(E, X, Y, 190, 90); } else { const q = soft(Math.min(1, t / 0.6)); show(X, lerp(Y, 350, q), lerp(W, 620, q), true); if (R() < 0.12) E.puff(400 + R() * 200, 300, { g: "~'", c: '#fff4e4', n: 1, up: 90, soft: 1 }); } if (k === 2) clock(E, 880, 176, u, s.time); } });
  };

  /* ---------- Painting, laying, strewing ---------- */

  V.spread = function (s, E) {
    const b = B[s.at], z = E.state(s.at), g = { p: 0 }, look = { color: s.color, kind: b.box ? 'box' : 'oval', rice: s.rice }, C = 20, L = 9, hit = new Uint8Array(C * L), cells = []; for (let r = 0; r < L; r++) for (let c = 0; c < C; c++) { const u = (c + 0.5) / C * 2 - 1, v = (r + 0.5) / L * 2 - 1; if (b.box || Math.hypot(u, v) < 0.96) cells.push([r * C + c, u, v]); }
    const mask = document.createElement('canvas'), W = mask.width = Math.round(b.rx + 8), H = mask.height = Math.round(b.ry + 6), m = mask.getContext('2d'); let q = { x: 500, y: b.iy }, on = false, auto = 0, way = 0, n = 0, last = null; const X0 = 500 - b.rx - 8, Y0 = b.iy - b.ry - 6;
    const run = p => { q = p; if (!on || p.x < X0 - 60 || p.x > 1000 - X0 + 60) { last = null; return; } const a = last || p, steps = Math.max(1, Math.hypot(p.x - a.x, p.y - a.y) / 18 | 0); m.fillStyle = '#000'; for (let i = 1; i <= steps; i++) { const x = lerp(a.x, p.x, i / steps), y = lerp(a.y, p.y, i / steps); for (const [dx, dy, r] of [[0, 0, 54], [-24, 9, 34], [26, -8, 32]]) { m.beginPath(); m.ellipse((x + dx - X0) / 2, (y + dy - Y0) / 2, r / 2, r * 0.36, 0, 0, TAU); m.fill(); } for (const [k, u, v] of cells) if (!hit[k] && Math.hypot((500 + u * b.rx - x) / 58, (b.iy + v * b.ry - y) / 40) < 1) hit[k] = 1; } if (last && (n -= Math.hypot(p.x - last.x, p.y - last.y)) < 0) { n = 240; E.sound('brush'); } last = p; let sum = 0; for (const [k] of cells) sum += hit[k]; g.p = Math.min(1, sum / cells.length / 0.92); if (g.p >= 1) { if (s.at === 'pyrex') (E.Z.layers = E.Z.layers || []).push(s.color); else z.paint = look; g.over = true; } };
    return Object.assign(g, { down(p) { on = true; last = null; run(p); return true; }, move(p, held) { if (held || on && inside(b, p.x, p.y, 1.1)) run(p); else { q = p; last = null; } return on; }, up() { last = null; }, hot: p => inside(b, p.x, p.y, 1.2), nudge() { on = true; auto = 1.1; last = null; }, hint: () => { const c = cells.find(([k]) => !hit[k]); return c && { x: 500 + c[1] * b.rx * 0.9, y: b.iy + c[2] * b.ry * 0.8, tx: 500 - c[1] * b.rx * 0.6, ty: b.iy + c[2] * b.ry * 0.6 }; },
      tick(dt) { if (auto <= 0) return; auto -= dt; way += dt * 1.6; const c = cells.find(([k]) => !hit[k]); if (c) run({ x: 500 + Math.sin(way * 7) * b.rx * 0.9, y: b.iy + c[2] * b.ry }); },
      draw() { base(E, s.at); if (!g.over) E.pic('smear', 500, b.iy, b.rx * 2 + 16, look, { h: b.ry * 2 + 12, mask }); tool(E, s.tool || 'spoon', q.x, q.y + 12); } });
  };
  V.place = function (s, E) {
    const b = B[s.at], z = E.state(s.at), g = { p: 0 }, put = z.put = s.keep && z.put || []; if (!s.keep) { z.dots = null; } let n = 0, q = null; const drop = []; const what = i => s.what[s.each ? i : i % s.what.length], spot = i => { if (s.line) return [500 + (i % 2 ? 72 : -72), b.iy + 52 - (i / 2 | 0) * 17]; if (s.at === 'tortillas') return [OPEN[i / 3 | 0] + (i % 3 - 1) * 34, 322 + (i % 3 === 1 ? 8 : 0)]; const f = i * 2.4, r = 0.78 * Math.sqrt((i + 0.6) / s.n); return [500 + Math.cos(f) * r * b.rx, b.iy + Math.sin(f) * r * b.ry]; };
    const lay = p => { if (n >= s.n) return; const [art, w, o] = what(n); let [x, y] = p ? within(b, p.x, p.y, 0.94) : spot(n); if (s.line) [x, y] = spot(n); if (s.at === 'tortillas') { const k = OPEN.reduce((a, v) => Math.abs(v - x) < Math.abs(a - x) ? v : a); x = clamp(x, k - 62, k + 62); y = clamp(y, 308, 340); } drop.push({ art, w, o, x, y, turn: s.line ? 0 : (R() - 0.5) * 0.5, t: 0 }); n++; };
    return Object.assign(g, { down(p) { q = p; lay(p); return true; }, move(p) { q = p; }, up() {}, hot: p => inside(b, p.x, p.y, 1.1), nudge: () => lay(null), hint() { const [x, y] = spot(n); return n < s.n && { x, y }; },
      tick(dt) { for (const o of drop.slice()) { o.t += dt / 0.24; if (o.t >= 1) { drop.splice(drop.indexOf(o), 1); put.push(o); put.sort((a, c) => a.y - c.y); E.sound('tap'); E.puff(o.x, o.y + 8, { g: '·', c: '#fff6e4', n: 3 }); g.p = put.length >= s.n && !drop.length && n >= s.n ? 1 : Math.min(0.99, n / s.n); if (n >= s.n && !drop.length) { g.p = 1; g.over = true; } } } },
      draw() { base(E, s.at); for (const o of drop) E.pic(o.art, o.x, o.y - 70 * (1 - o.t * o.t), o.w, o.o, { turn: o.turn }); if (n < s.n) { const [art, w, o] = what(n), p = q || { x: 112, y: 96 }; E.pic(art, p.x, p.y - (q ? 26 : 0), w * 1.05, o, { turn: Math.sin(E.t * 2.6) * 0.06 }); if (!q) E.letters('Faltan ' + (s.n - n), 112, 172, 17, '#fff3e4', 1, true); } } });
  };
  V.stack = function (s, E) {
    const g = { p: 0 }, sp = SIDES(s.what.length), pile = E.Z.stack = []; let n = 0, top = B[s.at].iy + 62; const all = s.what.map(([art, name, w, h, o], i) => { const [x, y] = sp[[0, 2, 1, 3, 4, 5][i]] || sp[i]; return { art, name, o, big: w, h, x, y, hx: x, hy: y, w: fit(art, 150, 92), t: -1 }; });
    const go = o => { if (o !== all[n]) { E.say('Primero ' + ({ Pan: 'el pan', Lechuga: 'la lechuga', Carne: 'la carne', Queso: 'el queso', Tomate: 'el tomate' }[all[n].name] || all[n].name.toLowerCase()) + '.'); return; } o.t = 0; o.fx = o.x; o.fy = o.y; const H = tall(o.art, o.big); o.ty = top - H * (o.art === 'bun' && o.o.part === 'low' ? 0.34 : o.art === 'bun' ? 0.4 : 0.32); top -= o.h; n++; }, G = grab(all, o => o.t < 0, go, o => Math.hypot(o.x - 500, o.y - 300) < 230);
    return Object.assign(g, { down: G.down, move: G.move, up: G.up, hot: G.hot, nudge() { if (all[n]) go(all[n]); }, hint: () => all[n] && !all[n].held && { x: all[n].x, y: all[n].y, tx: 500, ty: top - 20 },
      tick(dt) { for (const o of all) if (o.t >= 0 && o.t < 1) { o.t = Math.min(1, o.t + dt / 0.5); if (o.t >= 1) { pile.push(o); E.sound('plop'); g.p = pile.length / all.length; if (g.p >= 1) g.over = true; } } else if (o.t < 0 && !o.held) ease(o, o.hx, o.hy, dt); },
      draw() { base(E, s.at); for (const o of pile) E.pic(o.art, 500, o.ty, o.big, o.o); for (const o of all) if (o.t < 0) { if (o === all[n]) ring(E, o.hx, o.hy, 88, 56); E.pic(o.art, o.x, o.y, o.w, o.o); if (!o.held) label(E, o, o.name); } else if (o.t < 1) { const k = soft(o.t); E.pic(o.art, lerp(o.fx, 500, k), lerp(o.fy, o.ty, k) - Math.sin(k * Math.PI) * 130, lerp(o.w, o.big, k), o.o); } } });
  };
  V.sprinkle = function (s, E) {
    const b = B[s.at], z = E.state(s.at), g = { p: 0 }, dots = z.dots = s.keep && z.dots || [], need = Math.round(110 * (s.much || 1)), fall = [], cols = [s.color, s.color2, s.color3].filter(Boolean), size = s.glyph === '~' ? 30 : s.glyph === '·' ? 25 : 21; const sauce = z.paint && z.paint.color; let q = { x: 500, y: b.iy - 20 }, on = false, auto = 0, n = 0, made = 0, snd = 0, far = 0;
    const shed = k => { for (; k >= 1; k--) { const f = R() * TAU, r = Math.sqrt(R()) * 66, [x, y] = within(b, q.x + Math.cos(f) * r, q.y + Math.sin(f) * r * 0.5, 0.97); fall.push({ x, y, h: 90 + R() * 30, c: cols[R() * cols.length | 0], g: s.glyph, s: size * (0.8 + R() * 0.35) }); made++; } };
    return Object.assign(g, { down(p) { on = true; q = p; if (made < need) shed(need / 9); return true; }, move(p, held) { far = Math.min(120, far + Math.hypot(p.x - q.x, p.y - q.y)); q = p; on = held; return on; }, up() { on = false; }, hot: p => inside(b, p.x, p.y, 1.3), nudge() { auto = 1; }, hint: () => ({ x: 500 - b.rx * 0.6, y: b.iy, tx: 500 + b.rx * 0.6, ty: b.iy }),
      tick(dt) { if (auto > 0) { auto -= dt; q = { x: 500 + Math.sin(E.t * 5) * b.rx * 0.8, y: b.iy + Math.sin(E.t * 3.1) * b.ry * 0.7 }; far = 60; } if (on || auto > 0) { const v = 14 + Math.min(70, far * 1.2); far *= Math.max(0, 1 - dt * 7); n += v * dt; if (made < need * 1.25) shed(n); n %= 1; if ((snd -= dt) <= 0) { snd = 0.34; E.sound(s.glyph === '~' ? 'pat' : 'pen'); } } for (const o of fall.slice()) { o.h -= dt * 420; if (o.h <= 0) { fall.splice(fall.indexOf(o), 1); dots.push(o); } } g.p = Math.min(1, made / need); if (s.melt && z.paint) z.paint = Object.assign({}, z.paint, { color: low(sauce, s.melt, g.p) }); if (made >= need && !fall.length) g.over = true; else if (made >= need) g.p = 0.99; },
      draw() { base(E, s.at); for (const o of fall) E.letters(o.g, o.x, o.y - o.h, o.s, o.c, 1); tool(E, s.tool || 'shaker', q.x, q.y, { shake: on || auto > 0 }); } });
  };
  V.dip = function (s, E) {
    const g = { p: 0 }, P = { x: 640, y: 372, w: 560 }, sp = Array.from({ length: s.n }, (_, i) => [P.x + (i % 3 - 1) * 128, P.y - 34 + (i / 3 | 0) * 44]), all = sp.map(([x, y], i) => ({ art: 'ladyfinger', w: 150, x: 132 + (i % 2) * 16, y: 390 - i * 26, sx: x, sy: y, k: 0, t: 0, wet: 0 })), cup = { x: 356, y: 200 }; for (const o of all) { o.hx = o.x; o.hy = o.y; } let done = 0;
    const go = o => { o.k = 1; o.t = 0; o.fx = o.x; o.fy = o.y; }, G = grab(all, o => o.k === 0, go, o => o.x > 230), next = () => all.slice().reverse().find(o => o.k === 0);
    return Object.assign(g, { down(q) { if (G.down(q)) return true; const o = Math.hypot(q.x - cup.x, q.y - cup.y) < 100 && next(); if (o) go(o); return !!o; }, move: G.move, up: G.up, hot: G.hot, nudge() { const o = next(); if (o) go(o); }, hint() { const o = next(); return o && { x: o.x, y: o.y, tx: cup.x, ty: cup.y }; },
      tick(dt) { for (const o of all) { if (o.k === 0) { if (!o.held) ease(o, o.hx, o.hy, dt); continue; } if (o.k > 3) continue; o.t += dt / [0, 0.36, 0.42, 0.42][o.k]; const k = Math.min(1, o.t), e = soft(k); if (o.k === 1) { o.x = lerp(o.fx, cup.x - 8, e); o.y = lerp(o.fy, cup.y - 92, e); o.turn = 1.45 * e; } else if (o.k === 2) { o.y = cup.y - 92 + Math.sin(k * Math.PI) * 46; o.turn = 1.45; o.wet = k > 0.4 ? 1 : 0; } else { o.x = lerp(cup.x - 8, o.sx, e); o.y = lerp(cup.y - 92, o.sy, e) - Math.sin(k * Math.PI) * 60; o.turn = 1.45 * (1 - e); } if (k >= 1) { o.t = 0; o.k++; if (o.k === 2) { E.sound('plop'); E.puff(cup.x, cup.y - 30, { g: '°·', c: '#8a5232', n: 6, up: 40 }); } if (o.k === 4) { E.sound('tap'); g.p = ++done / s.n; if (done === s.n) { (E.Z.layers = E.Z.layers || []).push('#8a5232'); g.over = true; } } } } },
      draw() { E.pic('pyrex', P.x, P.y, P.w, { layers: (E.Z.layers || []).slice(0, g.over ? -1 : undefined) }); for (const o of all) if (o.k === 4) E.pic(o.art, o.sx, o.sy, 128, { wet: 1 }); for (const o of all) if (o.k === 0) E.pic(o.art, o.x, o.y, o.w, null); for (const o of all) if (o.k > 0 && o.k < 3) E.pic(o.art, o.x, o.y, o.w * 0.92, { wet: o.wet }, { turn: o.turn }); E.pic('mug', cup.x + 14, cup.y, 176); for (const o of all) if (o.k === 3) E.pic(o.art, o.x, o.y, o.w * 0.88, { wet: 1 }, { turn: o.turn }); label(E, { art: 'mug', x: cup.x, y: cup.y, w: 176 }, 'Café'); } });
  };
  V.fold = function (s, E) {
    const g = { p: 0 }, roll = s.way === 'roll', n = s.n || 1, z = E.state('nori'); let done = 0, k = 0, y0 = 0, k0 = 0, held = false, go = 0, end = -1; const len = roll ? 250 : 230;
    return Object.assign(g, { down(q) { if (end >= 0) return; held = true; y0 = q.y; k0 = k; return true; }, move(q) { if (held) k = clamp(k0 + (roll ? y0 - q.y : q.y - y0) / len, 0, 1); return held; }, up(q) { if (!held) return; held = false; go = k > 0.4 || Math.abs(q.y - y0) < 8 ? 1 : -1; }, hot: () => end < 0, nudge() { held = false; go = 1; }, hint: () => end < 0 && (roll ? { x: 500, y: 460, tx: 500, ty: 230 } : { x: 500, y: 210, tx: 500, ty: 420 }),
      tick(dt) { if (go) { k = clamp(k + go * dt * 2.4, 0, 1); if (k <= 0) go = 0; } if (k >= 1 && end < 0) { held = false; go = 0; end = 0; E.sound('cloth'); E.puff(500, roll ? 230 : 380, { g: '·∙', c: '#fff6e4', n: 10 }); } if (end >= 0) { end += dt / 0.7; if (end >= 1) { done++; if (done >= n) { g.p = 1; g.over = true; end = 1; if (roll) z.put = z.paint = z.dots = null; return; } end = -1; k = 0; } } g.p = Math.min(0.99, (done + (end >= 0 ? 1 : k)) / n); },
      draw() {
        if (roll) { const y = lerp(452, 214, soft(k)), c = E.c; E.pic('mat', 500, 340, 740); if (k < 1) { c.save(); c.beginPath(); c.rect(0, 0, 1000, y); c.clip(); E.pic('nori', 500, 336, 480); if (z.paint) E.pic('smear', 500, B.nori.iy, B.nori.rx * 2 + 16, z.paint, { h: B.nori.ry * 2 + 12 }); for (const q of z.put || []) E.pic(q.art, q.x, q.y, q.w, q.o); c.restore(); } if (k > 0.03) E.pic('roll', 500, lerp(y, 330, clamp(end, 0, 1)), 440 + 80 * clamp(end, 0, 1), null, { squash: 0.55 + 0.45 * k }); else for (let x = 330; x < 680; x += 24) E.letters('^', x, 470 + Math.sin(E.t * 5 + x) * 4, 21, '#ffe29a', 0.9); return; }
        base(E, 'board'); for (let i = 0; i < done; i++) E.pic('half', 800 - (i & 1) * 14, 240 + i * 74, 150, { color: s.look.color }); if (done >= n) return; if (end < 0) E.pic('round', 480, 330, 500, Object.assign({}, s.look, { open: Math.round((1 - 2 * k) * 10) / 10 })); else { const e = soft(Math.min(1, end)); E.pic('half', lerp(480, 800 - (done & 1) * 14, e), lerp(372, 240 + done * 74, e), lerp(450, 150, e), { color: s.look.color }); }
      } });
  };
  V.serve = function (s, E) { const g = { p: 0 }; let t = 0; return Object.assign(g, { down() {}, move() {}, up() {}, nudge() {}, hint: () => null, hot: () => false, tick(dt) { const had = t; t += dt; if (had < 0.45 && t >= 0.45) { E.sound('win'); E.puff(500, 300, { g: '♥*·+', c: '#ffd9a0', n: 46, up: 190, wide: 300 }); } if (R() < dt * 5) E.puff(380 + R() * 240, 210, { g: "~'", c: '#fff4e4', n: 1, up: 90, soft: 1 }); g.p = Math.min(1, t / 1.5); if (t > 1.5) g.over = true; }, draw() { const k = Math.min(1, t / 0.45), y = lerp(-160, 316, k * k) + (t > 0.45 && t < 0.8 ? -Math.sin((t - 0.45) / 0.35 * Math.PI) * 16 : 0); E.pic(E.recipe.art, 500, y, 680); } }); };

  N.make = (s, E) => { const g = V[s.v](s, E); g.up = g.up || (() => {}); g.move = g.move || (() => {}); return g; }; N.verbs = V; N.base = base;
  return N;
})();
