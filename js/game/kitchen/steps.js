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
    sheet: { art: 'board', w: 800, y: 336, iy: 332, rx: 236, ry: 104 }, boat: { w: 830, y: 316, iy: 330, rx: 306, ry: 74 }, cake: { w: 640, y: 336, iy: 290, rx: 256, ry: 80, box: 1 }, bread: { art: 'board', w: 780, y: 336, iy: 312, rx: 172, ry: 62 }, glass: { w: 226, y: 322, iy: 196, rx: 64, ry: 18, wet: true }, topped: { art: 'glass', same: 'glass', w: 226, y: 322, iy: 118, rx: 58, ry: 24, wet: true }, nest: { art: 'board', w: 780, y: 336, iy: 300, rx: 150, ry: 58 }, blender: { w: 292, y: 306, iy: 150, rx: 70, ry: 30, wet: true }, dish: { w: 620, y: 330, iy: 250, rx: 140, ry: 40 }, patties: { art: 'board', w: 780, y: 336, iy: 326, rx: 270, ry: 60, box: 1 }, tortillas: { art: 'board', w: 800, y: 336, iy: 326, rx: 330, ry: 40, box: 1 }
  };
  const bx = b => b.x === undefined ? 500 : b.x, OPEN = [230, 500, 770];
  // Everything on it: what is in it, what was painted on it, laid on it and strewn over it
  function base(E, at, o) {
    const b = B[at], Z = E.Z, z = E.state(at); if (b.fire) E.pic('stove', 500, at === 'pan' || at === 'comal' ? 424 : 470, 640, { fire: 1, beat: E.beat % 4 });
    const look = b.wet ? z.level ? { level: tenth(z.level), mix: z.mix, rough: Math.round((z.rough || 0) * 5) / 5, turn: z.rough > 0.7 ? 0 : z.turn || 0, bits: z.bits, open: at === 'blender' ? 1 : undefined, foam: z.foam, beat: z.foam ? E.beat % 5 : undefined } : null : at === 'pan' && z.oil ? { oil: 1, beat: E.beat % 4 } : at === 'pyrex' ? { layers: Z.layers || [] } : at === 'cake' ? { done: 1, soak: tenth(z.soak || 0) } : at === 'dish' ? { syrup: tenth(z.syrup || 0) } : at === 'plate' && Z.tone ? { tone: Z.tone } : null;
    E.pic(at === 'dish' ? E.recipe.art : b.art || at, bx(b), b.y, b.w, look); if (at === 'nori') E.pic('nori', 500, 336, 480); if (at === 'sheet') E.pic('sheet', 500, 334, 600, { flat: 1, color: z.color || '#f3dcae' });
    if (at === 'bread' && Z.bread) { const [a, l] = Z.bread; E.pic(a, 500, a === 'bun' ? 262 : 318, 470, l); }
    if (at === 'patties') for (const x of [330, 670]) E.pic('patty', x, 330, 250); if (at === 'tortillas') for (const x of OPEN) E.pic('taco', x, 326, 262, { shut: 0, empty: 1 });
    if (z.paint) { const k = z.grow === undefined ? 1 : z.grow; E.pic('smear', 500, b.iy, (b.rx * 2 + 16) * tenth(k), z.paint, { h: (b.ry * 2 + 12) * tenth(k) }); } if (z.yolks) for (const [x, y, w] of z.yolks) E.pic('yolk', x, y, w);
    for (const q of Z.items && Z.itemsAt === at ? Z.items : []) E.pic(q.art, q.x, q.y, q.w, q.o); for (const q of z.put || []) E.pic(q.art, q.x, q.y, q.w, q.o, { turn: q.turn }); strewn(E, z); if (o) o();
  }
  function strewn(E, z) { if (z.sauce) E.c.drawImage(z.sauce, 0, 0, 1000, 600); if (!z.dots) return; for (const d of z.dots) E.letters(d.g, d.x, d.y, d.s, d.c, 1); }
  const within = (b, x, y, k) => { let u = (x - 500) / b.rx, v = (y - b.iy) / b.ry; k = k || 1; if (b.box) { v = clamp(v, -k, k); u = clamp(u, -k, k); } else { const d = Math.hypot(u, v); if (d > k) { u *= k / d; v *= k / d; } } return [500 + u * b.rx, b.iy + v * b.ry]; };
  const inside = (b, x, y, k) => { const u = (x - 500) / b.rx, v = (y - b.iy) / b.ry; return b.box ? Math.max(Math.abs(u), Math.abs(v)) < (k || 1) : Math.hypot(u, v) < (k || 1); };
  // Places for n things in there, evenly and not too straight
  function places(b, n) { const cols = n < 4 ? n : n === 4 ? 2 : Math.ceil(n / 2), rows = Math.ceil(n / cols); return Array.from({ length: n }, (_, i) => { const r = i / cols | 0, c = i % cols, m = Math.min(cols, n - r * cols); return [500 + (c - (m - 1) / 2) * Math.min(230, b.box ? b.rx * 1.8 / cols : b.rx * 1.25 / Math.max(1, cols - 1)), b.iy + (r - (rows - 1) / 2) * b.ry * (b.box ? 1.05 : 0.95)]; }); }
  // Left and right of it. The lower left corner belongs to the buttons of the music
  const SIDES = n => ({ 1: [[140, 330]], 2: [[140, 330], [860, 330]], 3: [[140, 170], [860, 320], [150, 372]], 4: [[140, 170], [860, 190], [150, 372], [860, 420]], 5: [[140, 110], [860, 190], [140, 244], [860, 420], [150, 380]] })[n] || [[140, 110], [860, 110], [140, 244], [860, 260], [150, 380], [860, 410]];
  const fit = (name, w, h) => { const [a, b] = A.size(name); return Math.min(w, h * a / b); };
  const tall = (name, w) => { const [a, b] = A.size(name); return w * b / a; }, over = (q, p, m) => Math.abs(p.x - q.x) < q.w / 2 + (m || 12) && Math.abs(p.y - q.y) < tall(q.art, q.w) / 2 + (m || 12);
  /* ---------- A tool ----------
     It lies on the table until she takes it, and does nothing before that. She holds it where she took
     it: x, y is its working end, and gx, gy how far that is from her finger. Let go, it stays in the bowl
     (deep) or goes back to its place. Pressing on the food brings it there as well */
  const UP = { shaker: 1, cocoa: 1, bottle: 1, cilantro: 1, jug: 1, papitas: 1, parmesano: 1 };
  function tool(E, g, name, b, deep) {
    const up = UP[name], w = up ? fit(name, 100, 130) : 100, h = tall(name, w), rest = up ? [918, 404, 0] : [902, 384, 0.3], T = { held: false, used: false, far: 0, k: 0, x: 500, y: b.iy, gx: 0, gy: 0, auto: 0, idle: 9, dx: 500, dy: b.iy, tilt: 0, px: 0, py: 0 };
    const tight = up && b.rx < 100, over = T.over = () => tight ? Math.abs(T.x - 500) < 150 && T.y < b.iy + 210 : up ? inside(b, T.x, T.y < b.iy ? b.iy : T.y, 1.3) : deep ? Math.hypot((T.x - 500) / b.rx, (T.y - b.iy) / b.ry) < 1.9 : inside(b, T.x, T.y, 1.3);
    function pose() { const e = soft(T.k), a = up ? 2.75 * T.tilt : (T.dx - 500) / 1100, x = up ? T.dx + 14 : T.dx + Math.sin(a) * h * 0.44, y = up ? Math.max(h * 0.46, T.dy - 128) : T.dy - Math.cos(a) * h * 0.44; return [lerp(rest[0], x, e), lerp(rest[1], y, e), lerp(rest[2], a, e)]; }
    const along = q => { const [x, y, a] = pose(), u = q.x - x, v = q.y - y, t = up ? 0 : a; return [u * Math.cos(t) + v * Math.sin(t), u * Math.sin(t) - v * Math.cos(t)]; };
    T.hit = q => { const [u, v] = along(q); return Math.abs(u) < w * 0.42 + 8 && Math.abs(v) < h / 2 + 8; }; T.hot = q => T.held || T.hit(q) || onto(b, q);
    T.take = q => {
      const own = T.hit(q); if (!own && !onto(b, q)) return false; T.gx = T.gy = 0; if (own && up) { const [x, y] = pose(); T.gx = x - 14 - q.x; T.gy = y + 128 - q.y; } else if (own) T.gy = clamp(along(q)[1] + h * 0.44, 12, h * 0.9) - (deep ? 16 : 12);
      T.own = own; T.held = T.used = true; T.far = T.auto = 0; T.px = q.x; T.py = q.y; T.x = q.x + T.gx; T.y = q.y + T.gy; E.sound('tock'); return true;
    };
    T.move = q => { const d = Math.hypot(q.x - T.px, q.y - T.py); T.far += d; T.px = q.x; T.py = q.y; T.x = q.x + T.gx; T.y = q.y + T.gy; return d; }; T.drop = () => { T.held = false; };
    // Going by itself, for one click or when he helps
    T.go = (x, y) => { T.used = true; T.x = x; T.y = y; };
    T.tick = dt => {
      if (g.over) T.held = false; T.auto = Math.max(0, T.auto - dt); const busy = T.held || T.auto > 0; T.idle = busy ? 0 : T.idle + dt; T.k = clamp(T.k + (busy || T.used && (deep && over() || T.idle < 0.4) ? 7 : -4) * dt, 0, 1); const [x, y] = deep && over() ? within(b, T.x, T.y, 0.78) : [T.x, T.y], f = T.k < 0.05 ? 1 : Math.min(1, dt * 28); T.dx += (x - T.dx) * f; T.dy += (y + (up ? 0 : deep ? 16 : 12) - T.dy) * f; T.tilt += ((busy && over() ? 1 : 0) - T.tilt) * Math.min(1, dt * 12);
    };
    T.hint = go => { const [x, y] = pose(); return deep && T.k > 0.5 ? { x, y, turn: [500, b.iy, b.rx * 0.6, b.ry * 0.6] } : { x, y, tx: 500 + (go ? go[0] : 0), ty: (go ? go[1] : b.iy) - (up ? 128 : h * 0.44) }; };
    T.draw = shake => { const [x, y, a] = pose(); if (!T.used && !g.over) ring(E, x, y, up ? 74 : 82, h * 0.52); E.pic(name, x, y, w, null, { turn: a + (shake && T.tilt > 0.5 ? Math.sin(E.t * 26) * 0.09 : 0), crop: deep && T.k > 0.7 && over() ? 0.09 : 0 }); }; return T;
  }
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
  // On the food, or on what holds it
  const onto = (b, q, k) => inside(b, q.x, q.y, k || 1.2) || !!b.wet && Math.abs(q.x - bx(b)) < b.w * 0.46 && q.y > b.iy - b.ry && q.y < b.y + b.w * 0.34;
  // A small heap of n alike on a plate at x, y: round things as a pyramid, long ones two and two
  function heap(art, w, n, x, y, room) {
    const [a, b] = A.size(art), long = a / b > 2.1, side = Math.min(w, long ? room * 0.7 : n < 3 ? room * 0.62 : n < 6 ? room * 0.5 : room * 0.44), h = tall(art, side), rows = []; for (let m = long ? n > 2 ? 2 : 1 : n < 3 ? n : n < 6 ? Math.ceil(n / 2 + 0.1) : 3, k = n; k > 0; k -= m, m = long ? 2 : Math.max(1, m - 1)) rows.push(Math.min(m, k));
    const out = []; rows.forEach((m, r) => { const gap = m > 1 ? Math.min(side * (long ? 0.42 : 0.8), (room * 0.94 - side) / (m - 1)) : 0; for (let i = 0; i < m; i++) out.push([x + (i - (m - 1) / 2) * gap + (long ? (r & 1 ? 9 : -7) : 0), y - h * (0.14 + r * (long ? 0.5 : 0.52)) + (i & 1 ? 3 : 0), side]); }); return out;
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
    const b = B[s.at], z = E.state(s.at), was = { mix: z.mix || s.mix, rough: z.rough || 0 }, need = 2700 * (s.much || 1), g = { p: 0 }, T = tool(E, g, s.tool, b, true); let far = 0, q = null, a0 = 0, sum = 0, wait = 0, n = 0;
    const run = p => { const [x, y] = within(b, p.x, p.y, 0.78), a = Math.atan2((y - b.iy) * 2.6, x - 500), d = q ? Math.hypot(x - q.x, (y - q.y) * 2.2) : 0; if (q && d) { let e = a - a0; e = Math.atan2(Math.sin(e), Math.cos(e)); sum += e; far += d; wait = 0.35; z.turn = ((Math.round(sum / TAU * 8) % 8) + 8) % 8; g.p = Math.min(1, far / need); z.mix = low(was.mix, s.mix, g.p); z.rough = was.rough * (1 - g.p); if (g.p > 0.12) z.yolks = null; if (g.p >= 1) g.over = true; } q = { x, y }; a0 = a; };
    return Object.assign(g, { tool: T, down(p) { q = null; return T.take(p); }, move(p) { if (!T.held) return false; T.move(p); if (T.over()) run(T); else q = null; return true; }, up() { if (T.held && T.far < 10) T.auto = 0.7; T.drop(); }, hot: T.hot, nudge() { T.auto = 0.9; T.used = true; }, hint: () => T.hint(),
      tick(dt) { if (T.auto > 0 && !g.over) { const f = E.t * 9; T.go(500 + Math.cos(f) * b.rx * 0.6, b.iy + Math.sin(f) * b.ry * 0.6); if (T.k > 0.8) run(T); } T.tick(dt); if (wait > 0) { wait -= dt; if ((n -= dt) <= 0) { n = 0.5; E.sound('stir'); } } },
      draw() { base(E, s.at); T.draw(); } });
  };

  /* ---------- Press and hold ---------- */

  V.pour = function (s, E) {
    const b = B[s.at], z = E.state(s.at), bottle = s.from === 'bottle', was = { level: z.level || 0, mix: z.mix || s.mix }, w = bottle ? 96 : 200, h = tall(s.from, w), g = { p: 0 }, flat = !b.wet, glass = s.at === 'glass', lx = bottle ? 0 : -w * 0.48, ly = bottle ? -h * 0.47 : -h * 0.4, lean = k => bottle ? -0.3 - 2 * k : -0.05 - 0.95 * k;
    // Where its mouth is, seen from its middle. It pours over the bowl: led there by hand, or by itself while she holds
    const target = () => glass ? 134 + (214 - 172 * (z.level || 0)) * 1.507 : flat ? b.iy + (s.at === 'cake' ? 0 : 4) : b.iy + 6 + (1 - (z.level || 0)) * b.ry * 0.7, mouth = k => { const a = lean(k); return [lx * Math.cos(a) - ly * Math.sin(a), lx * Math.sin(a) + ly * Math.cos(a)]; }, room = flat ? b.rx * 0.8 : b.rx * 0.62, X1 = 500 - mouth(1)[0], home = { x: 740, y: flat ? 104 : 110 }; let hold = false, own = false, auto = 0, tilt = 0, n = 0, far = 0, o = { x: home.x, y: home.y }, f = null;
    const hit = q => Math.abs(q.x - o.x) < w * 0.55 && Math.abs(q.y - o.y) < h * 0.55, led = () => own && far > 14, over = () => !led() || Math.abs(o.x - X1) < room;
    return Object.assign(g, { down(q) { own = hit(q); if (!own && !inside(b, q.x, q.y, 1.4)) return false; hold = true; far = 0; f = { x: q.x, y: q.y, dx: o.x - q.x, dy: o.y - q.y }; return true; }, move(q) { if (!hold) return false; far += Math.hypot(q.x - f.x, q.y - f.y); f.x = q.x; f.y = q.y; return true; }, up() { if (far < 10 && own) auto = 0.5; hold = false; }, hot: q => hit(q) || inside(b, q.x, q.y, 1.2), nudge() { auto = 0.7; }, hint: () => ({ x: o.x, y: o.y, hold: 1 }),
      tick(dt) {
        auto -= dt; if (g.over) hold = false; const on = hold || auto > 0, sway = flat && s.at !== 'pan' ? Math.sin(g.p * 14) * 90 : 0, [x, y] = hold && led() ? [f.x + f.dx, clamp(f.y + f.dy, 40, flat ? 120 : 128)] : on ? [X1 + sway, home.y - 8] : [home.x, home.y], e = Math.min(1, dt * (hold && led() ? 26 : 10)); o.x += (x - o.x) * e; o.y += (y - o.y) * e; tilt += ((on && over() ? 1 : 0) - tilt) * Math.min(1, dt * 8); g.on = on && over() && tilt > 0.7 && !g.over; if (!g.on) return;
        g.p = Math.min(1, g.p + dt / (s.oil ? 1.2 : 2)); if ((n -= dt) <= 0) { n = 1.3; E.sound('pour'); } if (b.wet) { z.level = lerp(was.level, s.level || 0.6, g.p); z.mix = low(was.mix, s.mix || s.color, g.p); z.rough = (z.rough || 0) > 0.2 ? Math.max(0.6, z.rough - dt * 0.2) : 0; } if (s.oil && g.p > 0.35) z.oil = 1; if (s.soak) z.soak = g.p; if (s.at === 'dish') z.syrup = g.p; if (R() < dt * 14) E.puff(o.x + mouth(tilt)[0] + (R() - 0.5) * 30, target(), { g: '°·', c: s.color, n: 1, up: 30, wide: glass ? 30 : 60 }); if (s.paint) z.paint = { color: s.paint, kind: b.box ? 'box' : 'oval' }, z.grow = Math.sqrt(g.p); if (g.p >= 1) g.over = true;
      },
      draw() { base(E, s.at); const [sx, sy] = mouth(tilt); if (g.on) stream(E, o.x + sx, o.y + sy, target(), s.color, bottle ? 6 : 11); E.pic(s.from, o.x, o.y, w, s.look || (s.from === 'jug' ? { color: s.color } : null), { turn: lean(tilt) }); } });
  };
  V.blend = function (s, E) {
    let hold = false, auto = 0, n = 0; const g = { p: 0 };
    return Object.assign(g, { down() { hold = true; return true; }, move: () => hold, up() { hold = false; }, hot: () => true, nudge() { auto = 0.8; }, hint: () => ({ x: 500, y: 492, hold: 1 }),
      tick(dt) { auto -= dt; if (!hold && auto <= 0) return; g.p = Math.min(1, g.p + dt / 2.6); if ((n -= dt) <= 0) { n = 1.6; E.sound('whir'); } if (g.p >= 1) { g.over = true; E.state('jug').color = s.mix; } },
      draw() { const on = hold || auto > 0, k = on ? 3 : 0; E.pic('blender', 500 + Math.sin(E.t * 70) * k, 306, 292, { level: 0.7, mix: s.mix, whole: g.p < 0.45 ? s.whole : undefined, on: on ? 1 : 0, beat: on ? (E.t * 12 | 0) % 6 : 0 }); } });
  };

  /* ---------- The knife ---------- */

  // The blade lies the way she looks: its tip away from her and a little to the left (KitchenArt.SLANT). What it
  // cuts comes apart along that same line. An avocado has given up its seed before (steps-more.js)
  V.chop = function (s, E) {
    const g = { p: 0 }, total = s.what.reduce((a, q) => a + q[2], 0), piles = E.Z.piles = [], SL = A.SLANT, LEN = Math.hypot(1, SL), MID = 330, HOME = [936, 296], K = { x: HOME[0], y: HOME[1], up: 0, idle: 9, used: false }; let i = 0, cuts = [], near = 0, blow = -1, away = -1, made = 0, press = null, pull = 0, wish = false, fall = 0;
    const now = () => s.what[i], half = q => q[4] === undefined ? q[3] : q[4], size = () => fit(now()[0], now()[0] === 'roll' ? 640 : 400, 230), whole = () => now()[0] === 'avocado' ? Object.assign({ pit: 0 }, now()[3]) : now()[3];
    // Places along the middle of the food, k = 0 .. n + 1; the outer two are its ends, seen along the slant
    const wide = () => Math.hypot(size(), SL * tall(now()[0], size()) * 0.86), at = k => 500 - wide() / 2 + wide() * k / (now()[2] + 1), line = (x, y) => x + SL * (y - MID);
    const free = () => Array.from({ length: now()[2] }, (_, k) => k + 1).filter(k => !cuts.includes(k)), mid = q => press && press.off !== null ? q.x + press.off : q.x - SL * (q.y - MID), aim = x => { const f = free(); near = f.length ? f.reduce((a, k) => Math.abs(at(k) - x) < Math.abs(at(a) - x) ? k : a) : 0; }, onto = q => Math.abs(mid(q) - at(near)) < 90;
    const cut = () => { wish = false; if (away >= 0 || !near) return; const x = at(near); cuts.push(near); fall = 1; made++; g.p = made / total * 0.98; E.sound('tock'); E.puff(line(x, 390), 392, { g: ',·', c: '#fff0d8', n: 5 }); if (!free().length) away = 0; }; aim(320);
    // The pieces, in a small heap at the back of the board, one heap for each thing
    const heap = (j, k) => [254 + j * (s.what.length > 4 ? 96 : 118) + (k % 4) * 27 + (k / 4 | 0) * 13, 226 - (k / 4 | 0) * 15 + (k % 2) * 4], hit = q => { const u = q.y - K.y; return u > -150 && u < 280 && Math.abs(q.x - K.x - u * lerp(0.12, SL, K.up)) < 58; };
    // Her hand is where she took it; what counts is the blade
    const hand = q => press && press.own ? { x: q.x + press.gx, y: q.y + press.gy } : q;
    Object.defineProperty(g, 'i', { get: () => i }); g.heaps = () => piles.forEach(([art, n, look], j) => { for (let k = 0; k < n; k++) E.pic(art, ...heap(j, k), fit(art, 58, 44), look); });
    // c: 0 above the food, 1 through it and on the board. It goes forward while it goes down
    g.blade = (c, quiet) => {
      const up = Math.round(K.up * 4) / 4, z = K.up * (66 - 92 * c), go = K.up * (c * 46 - 26), x = K.x - SL / LEN * go, y = K.y - go / LEN - z, p = E.c, over = K.up > 0.9 && near && !g.over;
      if (over && c < 0.8) { p.strokeStyle = 'rgba(24,8,8,' + (0.34 * (1 - c)).toFixed(2) + ')'; p.lineCap = 'round'; p.lineWidth = 15; p.beginPath(); p.moveTo(line(K.x, 220) + 10 * (1 - c), 220 + K.y - MID); p.lineTo(line(K.x, 436) + 10 * (1 - c), 436 + K.y - MID); p.stroke(); } if (K.up < 0.2) { p.fillStyle = 'rgba(20,6,8,.3)'; p.beginPath(); p.ellipse(x + 34, y + 64, 26, 206, -0.11, 0, TAU); p.fill(); }
      // What has gone into the food is behind it
      p.save(); if (over && z < 0) { p.beginPath(); p.moveTo(line(K.x, -400), -400 + K.y - MID); p.lineTo(line(K.x, 900), 900 + K.y - MID); p.lineTo(2400, 900); p.lineTo(2400, -400); p.closePath(); p.clip(); } E.pic('chef', x, y, 480, { up }, { turn: K.up * (1 - c) * 0.05 }); p.restore(); if (!K.used && !quiet) ring(E, K.x + 14, K.y + 54, 62, 212);
    };
    return Object.assign(g, { knife: K, down(q) { if (away >= 0 || !hit(q) && !inside(B.board, q.x, q.y, 1.05)) return false; K.used = true; const own = hit(q) && K.up < 0.5; if (!own) aim(mid(q)); press = { x: q.x, y: q.y, y0: q.y, far: 0, up: true, own, gx: own ? K.x - q.x : 0, gy: own ? K.y - q.y : 0, off: null }; if (!own) press.off = -SL * (q.y - MID); return true; },
      move(q) {
        if (!press) { if (away < 0 && blow < 0 && inside(B.board, q.x, q.y, 1)) aim(mid(q)); return false; } press.far += Math.abs(q.y - press.y) + Math.abs(q.x - press.x); press.x = q.x; press.y = q.y; if (away >= 0 || blow >= 0) { press.y0 = q.y; return true; } const p = hand(q); if (!onto(p)) { press.off = null; aim(mid(p)); if (!onto(p)) { press.y0 = q.y; pull = 0; return true; } } if (press.off === null) { press.off = -SL * (p.y - MID); press.y0 = q.y; }
        press.y0 = Math.min(press.y0, q.y); pull = clamp((q.y - press.y0) / 100, 0, 1); if (press.up) { if (pull < 0.15) aim(mid(p)); if (pull >= 1) { press.up = false; cut(); } } else { press.y0 = Math.max(press.y0, q.y - 100); if (pull < 0.45) { press.up = true; press.y0 = q.y; pull = 0; aim(mid(p)); } } return true;
      },
      up() { if (press && press.far < 10 && blow < 0) { if (press.own) aim(at(free()[0])); wish = true; } press = null; }, hot: q => away < 0 && (hit(q) || inside(B.board, q.x, q.y, 1.05)), nudge() { if (away >= 0 || wish || blow >= 0) return; K.used = true; aim(at(free()[0] || 1)); wish = true; }, hint: () => away < 0 && (K.idle > 0.6 ? { x: K.x + 16, y: K.y + 60, tx: at(near) + 16, ty: MID + 60 } : { x: line(at(near), 270), y: 270, tx: line(at(near), 270), ty: 410 }),
      tick(dt) {
        fall = Math.max(0, fall - dt * 3); if (blow >= 0) { const was = blow; blow += dt / 0.3; if (was < 0.5 && blow >= 0.5) cut(); if (blow >= 1) { blow = -1; if (free().length) aim(at(near)); } } if (!press || away >= 0) pull = Math.max(0, pull - dt * 6); if (g.over) press = null; const busy = (press || wish || blow >= 0) && away < 0.12; K.idle = busy ? 0 : K.idle + dt;
        const p = press && hand(press), loose = p && !onto(p), rests = K.idle > 0.5 || !K.used || !near, tx = rests ? HOME[0] : loose ? p.x : at(near), ty = rests ? HOME[1] : loose ? clamp(p.y, 120, 420) : MID, e = Math.min(1, dt * (rests ? 9 : 24)); if (blow < 0 || rests) { K.x += (tx - K.x) * e; K.y += (ty - K.y) * e; } K.up += ((rests ? 0 : 1) - K.up) * Math.min(1, dt * (rests ? 9 : 14)); if (K.up > 0.97) K.up = 1;
        if (wish && blow < 0 && Math.abs(K.x - tx) < 12 && Math.abs(K.y - ty) < 16 && K.up > 0.85) { wish = false; blow = 0; }
        if (away < 0 || g.over) return; const had = away; away += dt / 0.9; if (had < 0.35 && away >= 0.35) E.sound('pop'); if (away >= 1) { piles.push([now()[1], now()[2] + 1, half(now())]); cuts = []; if (i + 1 >= s.what.length) { g.p = 1; g.over = true; return; } i++; away = -1; aim(320); }
      },
      draw() {
        base(E, 'board'); g.heaps(); const c = K.idle > 0.5 ? 0 : Math.max(blow < 0 ? 0 : Math.sin(blow * Math.PI), pull);
        if (!g.over) {
          const [art, piece, n] = now(), w = size(), h = tall(art, w), marks = [-3, ...cuts.slice().sort((a, b) => a - b), n + 4], y0 = MID - h / 2 - 16, y1 = MID + h / 2 + 24, q = E.c;
          if (away < 0.35) for (let k = 1; k < marks.length; k++) {
            // Each piece is cut out of the whole one, in the steps of the letters
            const a = marks[k - 1], b = marks[k], gap = (k - (marks.length) / 2) * 13 + (k > 1 && a === cuts[cuts.length - 1] ? fall * -6 : 0), side = (m, dir) => { const L = []; for (let y = y0; y < y1; y += 5) { const x = Math.round((line(at(m), y + 2.5) + gap) / 2.5) * 2.5; L.push([x, y], [x, y + 5]); } return dir ? L : L.reverse(); };
            q.save(); q.beginPath(); [...side(a, 1), ...side(b, 0)].forEach(([x, y], j) => j ? q.lineTo(x, y) : q.moveTo(x, y)); q.closePath(); q.clip(); E.pic(art, 500 + gap, MID, w, whole()); q.restore();
          } else { const k = soft(clamp((away - 0.35) / 0.65, 0, 1)); for (let j = 0; j <= n; j++) { const x = 500 - w / 2 + w * (j + 0.5) / (n + 1), [hx, hy] = heap(i, j); E.pic(piece, lerp(x, hx, k), lerp(MID, hy, k) - Math.sin(k * Math.PI) * 70, lerp(fit(piece, 110, 84), fit(piece, 58, 44), k), half(now()), { turn: k * 2 * (j & 1 ? 1 : -1) * (1 - k) }); } }
          if (away < 0) for (const m of free()) { const gap = (cuts.filter(v => v < m).length - cuts.length / 2) * 13; for (let y = y0 + 6; y < y1; y += 14) E.letters('•', line(at(m), y) + gap, y, m === near ? 17 : 13, '#fff6e0', m === near ? 1 : 0.42); }
        }
        g.blade(c);
      } });
  };

  /* ---------- Dough ---------- */

  V.knead = function (s, E) {
    const g = { p: 0 }, n = s.n || 8; let k = 0, press = 0, dent = 0.5, last = -1, far = 0, was = null, lean = 0, to = 0; const hit = x => { if (press > 0.55) return; const d = clamp((x - 300) / 400, 0, 1); dent = Math.round(d * 5) / 5; const fresh = Math.abs(d - last) > 0.08; last = d; press = 1; k += fresh ? 1 : 0.6; E.sound('step'); E.puff(lerp(330, 670, d), 340, { g: '·∙', c: '#fff6e4', n: 7, up: 40 }); g.p = Math.min(1, k / n); if (g.p >= 1) g.over = true; };
    return Object.assign(g, { down(q) { hit(q.x); was = q; far = 0; to = 0; return true; }, move(q, held) { if (!held || !was) return false; far += Math.hypot(q.x - was.x, q.y - was.y); was = q; to = clamp((q.x - 500) / 260, -1, 1); if (far > 150) { far = 0; press = Math.min(press, 0.5); hit(q.x); } return true; }, up() { was = null; to = 0; }, hot: q => Math.hypot((q.x - 500) / 1.5, q.y - 330) < 190, nudge() { hit(300 + R() * 400); }, hint: () => ({ x: 390, y: 320, tx: 620, ty: 320 }), tick(dt) { lean += (to - lean) * Math.min(1, dt * 14); press = Math.max(0, press - dt * 3.4); },
      draw() { base(E, 'board'); const u = press > 0 ? Math.sin(press * Math.PI) : 0; E.pic('dough', 500 + lean * 46, 330 + u * 10, 520 * (1 + u * 0.05 + Math.abs(lean) * 0.09), { color: s.color, flat: Math.round((0.2 + u * 0.5) * 5) / 5, dent: u > 0.2 ? dent : undefined }); } });
  };
  V.roll = function (s, E) {
    const g = { p: 0 }; let y = 250, to = 250, dy = 0, y1 = 0, far = 0, on = false, auto = 0, n = 0; E.state('sheet').color = s.color; const run = v => { const q = clamp(v, 190, 470), d = Math.abs(q - y); y = q; far += d; n -= d; if (n < 0) { n = 260; E.sound('cloth'); } g.p = Math.min(1, far / 1900); if (g.p >= 1) g.over = true; };
    return Object.assign(g, { down(q) { if (!inside(B.board, q.x, q.y, 1.25)) return false; on = true; y1 = q.y; dy = Math.abs(q.y - y) < 60 ? y - q.y : 0; to = q.y + dy; auto = 0; return true; }, move(q) { if (on) to = q.y + dy; return on; }, up(q) { if (on && Math.abs(q.y - y1) < 10) auto = 0.45; on = false; }, hot: q => inside(B.board, q.x, q.y, 1.25), nudge() { auto = 0.9; }, hint: () => ({ x: 500, y, tx: 500, ty: y > 330 ? 210 : 440 }),
      tick(dt) { if (g.over) return; if (auto > 0) { auto -= dt; run(y + (330 + Math.sin(E.t * 8) * 130 - y) * Math.min(1, dt * 16)); } else if (on && Math.abs(to - y) > 0.5) run(y + (to - y) * Math.min(1, dt * 24)); },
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
    const b = B[s.at], z = E.state(s.at), g = { p: 0 }, sp = places(b, s.n), pot = b.wet, raw = heap(s.art, s.w, s.n, 126, 352, 200), out = heap(s.art, s.w, s.n, 866, 406, 200); let laid = 0; if (pot) { z.level = 0.85; z.mix = '#eebf52'; z.foam = 1; z.rough = 0; z.bits = undefined; z.yolks = null; } else { if (s.oil) z.oil = 1; z.yolks = null; } const T1 = s.flip ? 2.1 : 2.6, T2 = 1.7; let told = 0, hiss = 0;
    const cols = s.n < 4 ? s.n : Math.ceil(s.n / 2), fw = pot ? Math.min(s.w, b.rx * 1.72 / cols, b.ry * (s.n > 3 ? 1.25 : 1.6) * s.w / tall(s.art, s.w)) : s.w, fh = tall(s.art, fw), rows = Math.ceil(s.n / cols), all = sp.map(([x, y], i) => { const r = i / cols | 0, m = Math.min(cols, s.n - r * cols); return { art: s.art, w: fw, x: raw[i][0], y: raw[i][1], kw: raw[i][2] / fw, sx: pot ? 500 + (i % cols - (m - 1) / 2) * Math.min(fw * 1.02, b.rx * 1.76 / cols) : x, sy: pot ? b.iy + b.ry * (rows > 1 ? r ? 0.42 : -0.34 : 0.1) - fh * 0.28 : y, k: 0, t: 0, fx: 0, fy: 0 }; }), score = () => { g.p = all.reduce((a, o) => a + Math.min(1, [0, 0.1, 0.2, 0.5, 0.55, 0.65, 0.9, 1, 1][o.k]), 0) / s.n; };
    const act = o => { if (o.done) { o.done = false; return; } if (o.k === 0) { o.k = 1; o.t = 0; o.fx = o.x; o.fy = o.y; } else if (o.k === 3) { o.k = 4; o.t = 0; E.sound('flip'); } else if (o.k === 6) { o.k = 7; o.t = 0; o.fx = o.x; o.fy = o.y; E.sound('pop'); } else return; score(); };
    const G = grab(all, o => o.k === 0 || o.k === 3 && !s.self || o.k === 6, act, o => o.k !== 0 || o.x > 260), top = () => all.slice().reverse().find(o => o.k === 0), next = () => all.find(o => o.k === 6) || !s.self && all.find(o => o.k === 3) || top();
    const look = o => { const l = Object.assign({}, s.look), c = o.k < 2 ? 0 : o.k === 2 ? s.flip ? 0 : o.t : o.k === 3 || o.k === 4 && o.t < 0.5 ? 0 : 1; l.done = Math.round(c * 5) / 5; return l; };
    return Object.assign(g, { down(q) { if (G.down(q)) return true; const o = onto(b, q) && top(); if (o) act(o); return !!o; }, move: q => { const o = G.held; if (!o || o.k === 0) return G.move(q); if (o.k === 6) { G.move(q); return true; } if (o.k === 3) { if (o.from === undefined) o.from = q.y; o.from = Math.max(o.from, q.y); o.lift = clamp(o.from - q.y, 0, 70); if (o.lift > 46) { act(o); o.done = true; } } return true; }, up(q) { const o = G.held; G.up(q); if (o) { o.from = undefined; o.done = false; if (o.k === 3) o.lift = 0; } }, hot: G.hot, nudge() { const o = next(); if (o) act(o); }, hint() { const o = next(); return o && !o.held && (o.k === 0 ? { x: o.x, y: o.y, tx: o.sx, ty: o.sy } : o.k === 3 ? { x: o.x, y: o.y, tx: o.x, ty: o.y - 120 } : { x: o.x, y: o.y, tx: 866, ty: 360 }); },
      tick(dt) {
        if (all.some(o => o.k === 2 || o.k === 5) && (hiss -= dt) <= 0) { hiss = 1.9; E.sound('sizzle'); } for (const o of all) {
          if (o.k === 0) { if (!o.held) ease(o, o.hx || (o.hx = o.x), o.hy || (o.hy = o.y), dt); continue; } if (o.k === 3 && s.self) act(o); if (o.k === 3 || o.k === 6) { o.t += dt; continue; } if (o.k > 7) continue; o.t += dt / { 1: 0.42, 2: T1, 4: 0.55, 5: T2, 7: 0.5 }[o.k]; const k = Math.min(1, o.t);
          if (o.k === 1) { o.x = lerp(o.fx, o.sx, soft(k)); o.y = lerp(o.fy, o.sy, soft(k)) - Math.sin(k * Math.PI) * 60; o.kw = lerp(raw[all.indexOf(o)][2] / o.w, 1, soft(k)); } if (o.k === 4) o.y = o.sy - Math.max(Math.sin(k * Math.PI) * (s.self ? 12 : 130), (o.lift || 0) * (1 - k)); if (o.k === 7) { if (o.nth === undefined) o.nth = laid++; const [hx, hy, hw] = out[o.nth]; o.x = lerp(o.fx, hx, soft(k)); o.y = lerp(o.fy, hy, soft(k)) - Math.sin(k * Math.PI) * 90; o.kw = lerp(1, hw / o.w, soft(k)); }
          if (k < 1) { if ((o.k === 2 || o.k === 5) && R() < dt * 5) E.puff(o.x + (R() - 0.5) * o.w * 0.7, o.y - 10, { g: "~°'", c: '#fff4e4', n: 1, up: 70, soft: 1 }); continue; } o.t = 0; o.k = o.k === 2 && !s.flip ? 6 : o.k + 1; if (o.k === 2 || o.k === 5) { E.sound('sizzle'); E.puff(o.x, o.y, { g: '°·', c: '#fff0c4', n: 9, up: 60 }); }
          if (o.k === 3 && told < 1 && !s.self) { told = 1; E.say('¡Ya! Un tirón hacia arriba y se voltea.'); } if (o.k === 6 && told < 2) { told = 2; E.say(s.flip ? 'Ya está. Al plato.' : 'Ya está. Al plato.'); } score(); if (all.every(o => o.k === 8)) { g.p = 1; g.over = true; if (pot) z.foam = 0; }
        }
      },
      draw() { base(E, s.at); E.pic('plate', 866, 412, 230, { tone: 'clay' }); E.pic('plate', 126, 358, 230, { tone: 'blue' }); for (const o of all.slice().sort((a, b) => (a.k === 8) - (b.k === 8) || (a.k > 0 && a.k < 8) - (b.k > 0 && b.k < 8) || (a.k === 8 ? a.nth - b.nth : a.k ? a.y - b.y : 0))) { const up = o.k === 4 && !s.self ? Math.abs(Math.cos(o.t * Math.PI)) : 1, small = o.kw || 1, bob = o.k === 3 && o.lift ? o.lift : o.k === 3 || o.k === 6 ? Math.abs(Math.sin(o.t * 5)) * 5 : pot && (o.k === 2) ? Math.sin(E.t * 4 + o.sx) * 3 : 0; if (o.k === 3 && !s.self || o.k === 6) ring(E, o.x, o.y, o.w * 0.56, tall(o.art, o.w) * 0.52); const wet = pot && (o.k === 2 || o.k === 3 || o.k === 5 || o.k === 6) && !o.held; E.pic(o.art, o.x, o.y - bob, o.w * small, look(o), { squash: Math.max(0.12, up), crop: wet ? 0.2 : 0, turn: o.k === 4 && s.self ? o.t * Math.PI : 0 }); } } });
  };
  // A small round clock whose hands hurry: that much time passes here
  function clock(E, x, y, k, text) { E.pic('clock', x, y, 118, { m: Math.round(k * 5 * 12) % 12, h: Math.round(k * 12) }); if (text) E.letters(text, x, y + 80, 17, '#fff3e4', 1, true); }
  V.boil = function (s, E) {
    const b = B[s.at], z = Object.assign(E.state(s.at), s.start || {}), g = { p: 0 }, was = z.mix || s.mix, T = s.tool ? tool(E, g, s.tool, b, true) : null; let q = null, hiss = 0; if (b.wet) z.foam = 1; const run = p => { const [x, y] = within(b, p.x, p.y, 0.76), d = q ? Math.hypot(x - q.x, (y - q.y) * 2.2) : 0; q = { x, y }; g.p = Math.min(1, g.p + d / 5200); if (d > 1) z.turn = ((Math.atan2((y - b.iy) * 2.6, x - 500) / TAU * 8 | 0) + 8) % 8; };
    return Object.assign(g, { tool: T, down(p) { q = null; return !!T && T.take(p); }, move(p) { if (!T || !T.held) return false; T.move(p); if (T.over()) run(T); else q = null; return true; }, up() { if (T) { if (T.held && T.far < 10) T.auto = 0.8; T.drop(); } }, hot: p => !!T && T.hot(p), nudge() { if (T) { T.auto = 1; T.used = true; } else g.p += 0.2; }, hint: () => T && T.hint(),
      tick(dt) { if (g.over) { if (T) T.tick(dt); return; } if (T) { if (T.auto > 0) { const f = E.t * 8; T.go(500 + Math.cos(f) * b.rx * 0.6, b.iy + Math.sin(f) * b.ry * 0.6); if (T.k > 0.8) run(T); } T.tick(dt); } g.p = Math.min(1, g.p + dt / (T ? 9 : 4)); if (b.wet && s.mix) z.mix = low(was, s.mix, g.p); if ((hiss -= dt) <= 0) { hiss = 1.5; E.sound(b.wet ? 'bubble' : 'sizzle'); } if (R() < dt * 7) E.puff(500 + (R() - 0.5) * b.rx * 1.5, b.iy - 16, { g: "~°'", c: '#fff4e4', n: 1, up: 90, soft: 1 }); if (g.p >= 1) { g.over = true; z.foam = 0; } },
      draw() { base(E, s.at); clock(E, 700, 118, g.p, s.time); if (T) T.draw(); } });
  };
  V.bake = function (s, E) {
    const g = { p: 0 }, own = s.art === 'pizza' ? E.own(() => base(E, 'sheet')) : null; E.Z.items = null; let k = 0, t = 0, tick = 0, mx = 170, my = 400, held = false, far = 0, ox = 0, oy = 0; const F = { x: 500, y: 320 }, food = done => s.n ? ['batch', { art: s.art, n: s.n, look: done ? s.done : s.look }] : s.art === 'cake' ? ['cake', done ? s.done : { done: 0 }] : [s.art, done ? s.done : s.look];
    const show = (x, y, w, done, alpha) => { if (own) { const c = E.c; c.save(); c.globalAlpha = alpha === undefined ? 1 : alpha; c.drawImage(own, x - w / 2 * 1.25, y - w * 0.375, w * 1.25, w * 0.75); c.restore(); return; } const [n, o] = food(done); E.pic(n, x, y, w, o, { alpha }); }, go = () => { if (k === 0) { k = 1; t = 0; E.sound('fridge'); } else if (k === 3) { k = 4; t = 0; E.sound('fridge'); } };
    return Object.assign(g, { down(q) { if (k === 0) { if (Math.abs(q.x - mx) < 160 && Math.abs(q.y - my) < 90) { held = true; far = 0; ox = mx - q.x; oy = my - q.y; return true; } if (Math.abs(q.x - 500) < 290 && q.y > 90) { go(); return true; } } if (k === 3) { go(); return true; } return false; }, move(q) { if (held) { far += Math.hypot(q.x + ox - mx, q.y + oy - my); mx = q.x + ox; my = q.y + oy; } return held; }, up() { if (!held) return; held = false; if (far < 10 || mx > 280) go(); }, hot: q => k === 3 || k === 0 && (Math.abs(q.x - mx) < 160 && Math.abs(q.y - my) < 90 || Math.abs(q.x - 500) < 290 && q.y > 90), nudge: go, hint: () => k === 0 ? { x: mx, y: my, tx: 500, ty: 330 } : k === 3 && { x: 500, y: 330 },
      tick(dt) { t += dt; if (k === 0 && !held) { mx += (170 - mx) * Math.min(1, dt * 9); my += (400 - my) * Math.min(1, dt * 9); } if (k === 1 && t > 0.6) { k = 2; t = 0; } if (k === 2) { g.p = Math.min(0.94, t / 5.2); if ((tick -= dt) <= 0) { tick = 0.5; E.sound('tap'); } if (R() < dt * 3) E.puff(400 + R() * 200, 90, { g: "~'°", c: '#ffe9cc', n: 1, up: 80, soft: 1 }); if (t > 5.2) { k = 3; t = 0; E.sound('bell'); E.say('¡Listo! Sácalo, con guantes.'); } } if (k === 4 && t > 1.1) { g.p = 1; g.over = true; } },
      draw() { const d = k === 1 ? soft(Math.min(1, t / 0.6)) : 0, glow = k === 2 ? 0.55 + 0.35 * Math.min(1, t) + 0.05 * (E.beat & 1) : k === 3 ? 0.7 : k === 4 ? 0.4 : 0.3, u = k === 2 ? Math.min(1, t / 5.2) : k > 2 ? 1 : 0; E.pic('oven', F.x, F.y, 590, { glow: tenth(glow) }); const X = 500, Y = 384, W = 300; if (k === 0) { show(mx, my, 290, false); } else if (k === 1) show(lerp(mx, X, d), lerp(my, Y, d), lerp(290, W, d), false); else if (k < 4) { show(X, Y, W, false, 1); if (u > 0) { show(X, Y - 3 * u, W * (1 + 0.03 * u), true, own ? 0 : u); } if (own && u > 0) { const c = E.c; c.save(); c.globalAlpha = 0.24 * u; c.globalCompositeOperation = 'multiply'; c.fillStyle = '#d9801e'; c.beginPath(); c.ellipse(X, Y, 118, 48, 0, 0, TAU); c.fill(); c.restore(); } if (k === 3) ring(E, X, Y, 190, 90); } else { const q = soft(Math.min(1, t / 0.6)); show(X, lerp(Y, 350, q), lerp(W, 620, q), true); if (R() < 0.12) E.puff(400 + R() * 200, 300, { g: "~'", c: '#fff4e4', n: 1, up: 90, soft: 1 }); } if (k === 2) clock(E, 880, 176, u, s.time); } });
  };

  /* ---------- Painting, laying, strewing ---------- */

  V.spread = function (s, E) {
    const b = B[s.at], z = E.state(s.at), g = { p: 0 }, look = { color: s.color, kind: b.box ? 'box' : 'oval', rice: s.rice }, C = 20, L = 9, hit = new Uint8Array(C * L), cells = []; for (let r = 0; r < L; r++) for (let c = 0; c < C; c++) { const u = (c + 0.5) / C * 2 - 1, v = (r + 0.5) / L * 2 - 1; if (b.box || Math.hypot(u, v) < 0.96) cells.push([r * C + c, u, v]); }
    const mask = document.createElement('canvas'), W = mask.width = Math.round(b.rx + 8), H = mask.height = Math.round(b.ry + 6), m = mask.getContext('2d'), T = tool(E, g, s.tool || 'spoon', b), src = { of: s.rice ? 'rice' : s.of, color: s.color }, bowl = { art: 'dip', x: 108, y: 306, w: 176 }; let way = 0, n = 0, last = null; const X0 = 500 - b.rx - 8, Y0 = b.iy - b.ry - 6;
    const run = p => { if (g.over) return; if (!T.over()) { last = null; return; } const a = last || p, steps = Math.max(1, Math.hypot(p.x - a.x, p.y - a.y) / 18 | 0); m.fillStyle = '#000'; for (let i = 1; i <= steps; i++) { const x = lerp(a.x, p.x, i / steps), y = lerp(a.y, p.y, i / steps); for (const [dx, dy, r] of [[0, 0, 46], [-22, 8, 29], [23, -7, 27]]) { m.beginPath(); m.ellipse((x + dx - X0) / 2, (y + dy - Y0) / 2, r / 2, r * 0.36, 0, 0, TAU); m.fill(); } for (const [k, u, v] of cells) if (!hit[k] && Math.hypot((500 + u * b.rx - x) / 46, (b.iy + v * b.ry - y) / 31) < 1) hit[k] = 1; } if (last && (n -= Math.hypot(p.x - last.x, p.y - last.y)) < 0) { n = 240; E.sound('brush'); } last = p; let sum = 0; for (const [k] of cells) sum += hit[k]; g.p = Math.min(1, sum / cells.length / 0.985); if (g.p >= 1) { if (s.at === 'pyrex') (E.Z.layers = E.Z.layers || []).push(s.color); else z.paint = look; g.over = true; } };
    return Object.assign(g, { tool: T, down(p) { last = null; if (!T.take(p)) return false; if (!T.own) run({ x: T.x, y: T.y }); return true; }, move(p) { if (!T.held) return false; T.move(p); run({ x: T.x, y: T.y }); return true; }, up() { if (T.held && T.far < 10 && T.own) T.auto = 0.6; T.drop(); last = null; }, hot: T.hot, nudge() { T.auto = 1.1; T.used = true; last = null; }, hint: () => { const c = cells.find(([k]) => !hit[k]); return c && Object.assign(T.hint([c[1] * b.rx * 0.9, b.iy + c[2] * b.ry * 0.8])); },
      tick(dt) { if (T.auto > 0 && !g.over) { way += dt * 1.25; const c = cells.find(([k]) => !hit[k]); if (c) { T.go(500 + Math.sin(way * 7) * b.rx * 0.9, b.iy + c[2] * b.ry); if (T.k > 0.8) run({ x: T.x, y: T.y }); } } T.tick(dt); },
      draw() { base(E, s.at); if (!g.over) E.pic('smear', 500, b.iy, b.rx * 2 + 16, look, { h: b.ry * 2 + 12, mask }); E.pic('dip', bowl.x, bowl.y, bowl.w, Object.assign({ level: tenth(1 - g.p * 0.8) }, src)); label(E, bowl, s.name || (s.rice ? 'Arroz' : s.t)); T.draw(); if (!g.over && (T.held || T.auto > 0) && T.k > 0.6) E.pic('load', T.dx, T.dy - 18, 66, src, { turn: 0.1 * Math.sin(E.t * 9) }); } });
  };
  // Everything on a plate stands on it: how far its middle may go, so that it does not hang over the rim
  function footing(b, art, w) { const h = tall(art, w), low = b.iy + b.ry * 1.04 - h / 2, high = Math.min(low - 6, b.iy - b.ry * (b.box ? 0.96 : 1.15) + h * 0.36), rx = Math.max(b.rx * 0.25, b.rx - w * (b.box ? 0.5 : 0.42)); return { b: { box: b.box, rx, ry: (low - high) / 2, iy: (low + high) / 2 }, h }; }
  V.place = function (s, E) {
    const b = B[s.at], z = E.state(s.at), g = { p: 0 }, put = z.put = s.keep && z.put || [], home = { x: 112, y: 92 }, what = i => s.what[i % s.what.length], drop = []; if (!s.keep) z.dots = null; if (s.at === 'plate') E.Z.tone = s.tone; let n = 0, hold = null, bx0 = home.x, by0 = home.y, twice = false;
    // By itself it lays them in even rows, side by side, the back one first
    const W = i => what(i)[1], sum = Array.from({ length: s.n }, (_, i) => W(i)).reduce((a, w) => a + w + 10, 0), rows = clamp(Math.ceil(sum / (b.rx * (b.box ? 1.8 : 1.5))), s.n > 4 ? 2 : 1, 4), per = Math.ceil(s.n / rows), spot = i => {
      if (s.line) return [500 + (i % 2 ? 72 : -72), b.iy + 52 - (i / 2 | 0) * 17]; if (s.at === 'tortillas') return [OPEN[i % 3] + [0, -40, 40, 6][(i / 3 | 0) % 4], [326, 318, 322, 312][(i / 3 | 0) % 4]]; const [art, w] = what(i), f = footing(b, art, w).b, r = i / per | 0, m = Math.min(per, s.n - r * per), v = rows === 1 ? 0.15 : r / (rows - 1) * 2 - 1, y = f.iy + v * Math.min(f.ry * 0.86, (rows - 1) * tall(art, w) * 0.46);
      const room = b.rx * 1.9 * (b.box ? 1 : Math.sqrt(Math.max(0.3, 1 - Math.pow(v * 0.72, 2)))); let all = 0, x = 0; for (let k = 0; k < m; k++) { all += W(r * per + k); if (k < i - r * per) x += W(r * per + k); } const gap = m > 1 ? Math.min(18, (room - all) / (m - 1)) : 0; return [500 - (all + gap * (m - 1)) / 2 + x + gap * (i - r * per) + w / 2, y];
    };
    // Where she lets it go, but on the plate, and beside what is there already
    const settle = (art, w, x, y) => { const { b: f, h } = footing(b, art, w), all = put.concat(drop); for (let k = 0; k < 24; k++) { [x, y] = within(f, x, y, 1); let hit = false; for (const o of all) { const X = (o.w + w) * 0.43, Y = (tall(o.art, o.w) + h) * 0.3, dx = (x - o.x) / X, dy = (y - o.y) / Y, d = Math.hypot(dx, dy); if (d < 0.98) { hit = true; const a = d > 0.03 ? Math.atan2(dy, dx) : all.length * 2.4 + k; x = o.x + Math.cos(a) * X; y = o.y + Math.sin(a) * Y; } } if (!hit) break; } return within(f, x, y, 1); };
    const lay = (p, from) => { if (n >= s.n) return; const [art, w, o] = what(n); let [x, y] = p && !s.line ? s.at === 'tortillas' ? [p.x, p.y] : settle(art, w, p.x, p.y) : spot(n); if (s.at === 'tortillas') { const near = l => l.reduce((a, v) => Math.abs(v - x) < Math.abs(a - x) ? v : a), k0 = near(OPEN), left = OPEN.filter(v => !put.concat(drop).some(q => q.art === art && Math.abs(q.x - v) < 100)), k = near(left.length ? left : OPEN); if (k !== k0 && p) { x = k + (R() - 0.5) * 60; if (!twice) { twice = true; E.say('Ese ya tiene de eso. Va para el que le falta.'); } } x = clamp(x, k - 62, k + 62); y = clamp(y, 308, 340); } drop.push({ art, w, o, x, y, fx: from.x, fy: from.y, turn: s.line ? 0 : (R() - 0.5) * 0.12, t: 0, far: Math.hypot(from.x - x, from.y - y) }); n++; bx0 = home.x; by0 = home.y - 40; };
    const mine = q => { const [art, w] = what(n); return n < s.n && Math.abs(q.x - bx0) < Math.max(48, w * 0.55) && Math.abs(q.y - by0) < Math.max(44, tall(art, w) * 0.55); };
    return Object.assign(g, { down(q) { if (mine(q)) { hold = { dx: bx0 - q.x, dy: by0 - q.y, far: 0, x: q.x, y: q.y }; return true; } if (n < s.n && onto(b, q, 1.1)) { lay(q, { x: bx0, y: by0 }); return true; } return false; }, move(q) { if (!hold) return false; hold.far += Math.hypot(q.x - hold.x, q.y - hold.y); hold.x = q.x; hold.y = q.y; bx0 = q.x + hold.dx; by0 = q.y + hold.dy; return true; },
      up() { if (!hold) return; const far = hold.far; hold = null; if (far < 10) lay(null, { x: bx0, y: by0 }); else if (onto(b, { x: bx0, y: by0 }, 1.35)) lay({ x: bx0, y: by0 }, { x: bx0, y: by0 }); }, hot: q => mine(q) || n < s.n && onto(b, q, 1.1), nudge: () => lay(null, { x: bx0, y: by0 }), hint() { const [x, y] = spot(n); return n < s.n && { x: bx0, y: by0, tx: x, ty: y }; },
      tick(dt) { if (!hold) { const e = Math.min(1, dt * 10); bx0 += (home.x - bx0) * e; by0 += (home.y - by0) * e; } for (const o of drop.slice()) { o.t += dt / (o.far > 90 ? 0.36 : 0.16); if (o.t >= 1) { drop.splice(drop.indexOf(o), 1); put.push(o); put.sort((a, c) => a.y + tall(a.art, a.w) * 0.4 - c.y - tall(c.art, c.w) * 0.4); E.sound('tap'); E.puff(o.x, o.y + 8, { g: '·', c: '#fff6e4', n: 3 }); g.p = Math.min(0.99, n / s.n); if (n >= s.n && !drop.length) { g.p = 1; g.over = true; } } } },
      draw() { base(E, s.at); if (n < s.n) { const [art, w, o] = what(n); E.pic('plate', home.x, home.y + tall(art, w) * 0.2 + 8, clamp(w * 1.35, 130, 214), { tone: 'blue' }); if (!hold) E.letters('Faltan ' + (s.n - n), home.x, home.y + Math.max(tall(art, w) / 2, tall('plate', clamp(w * 1.35, 130, 214)) / 2 + tall(art, w) * 0.2) + 20, 17, '#fff3e4', 1, true); E.pic(art, bx0, by0, w * (hold ? 1.05 : 1), o); } for (const o of drop) { const k = soft(Math.min(1, o.t)); E.pic(o.art, lerp(o.fx, o.x, k), lerp(o.fy, o.y, k) - Math.sin(k * Math.PI) * Math.min(80, o.far * 0.3), o.w, o.o, { turn: o.turn * k }); } } });
  };
  V.stack = function (s, E) {
    const g = { p: 0 }, most = Math.min(6, s.what.length - (s.laid || 0)), sp = SIDES(most), pile = E.Z.stack = []; let n = 0, top = B[s.at].iy + 62; // `laid`: so many lie there already. More than six do not fit beside the plate: the next one comes when a place is free
    const all = s.what.map(([art, name, w, h, o], i) => { const j = Math.max(0, i - (s.laid || 0)) % most, [x, y] = sp[[0, 2, 1, 3, 4, 5][j]] || sp[j]; return { art, name, o, big: w, h, x, y, hx: x, hy: y, w: fit(art, 150, 92), t: -1 }; });
    const go = o => { if (o !== all[n]) { E.say('Primero ' + ({ Pan: 'el pan', Lechuga: 'la lechuga', Carne: 'la carne', Queso: 'el queso', Tomate: 'el tomate', Cebolla: 'la cebolla' }[all[n].name] || all[n].name.toLowerCase()) + '.'); return; } o.t = 0; o.fx = o.x; o.fy = o.y; const H = tall(o.art, o.big); o.ty = top - H * (o.art === 'bun' && o.o.part === 'low' ? 0.34 : o.art === 'bun' ? 0.4 : 0.32); top -= o.h; n++; }, here = o => { const i = all.indexOf(o) - most; return o.t < 0 && (i < (s.laid || 0) || all[i].t >= 0); }, G = grab(all, here, go, o => Math.hypot(o.x - 500, o.y - 300) < 230); for (let i = 0; i < (s.laid || 0); i++) { go(all[i]); all[i].t = 1; pile.push(all[i]); }
    return Object.assign(g, { down: G.down, move: G.move, up: G.up, hot: G.hot, nudge() { if (all[n]) go(all[n]); }, hint: () => all[n] && !all[n].held && { x: all[n].x, y: all[n].y, tx: 500, ty: top - 20 },
      tick(dt) { for (const o of all) if (o.t >= 0 && o.t < 1) { o.t = Math.min(1, o.t + dt / 0.5); if (o.t >= 1) { pile.push(o); E.sound('plop'); g.p = pile.length / all.length; if (g.p >= 1) g.over = true; } } else if (o.t < 0 && !o.held) ease(o, o.hx, o.hy, dt); },
      draw() { base(E, s.at); for (const o of pile) E.pic(o.art, 500, o.ty, o.big, o.o); for (const o of all) if (o.t < 0) { if (!here(o)) continue; if (o === all[n]) ring(E, o.hx, o.hy, 88, 56); E.pic(o.art, o.x, o.y, o.w, o.o); if (!o.held) label(E, o, o.name); } else if (o.t < 1) { const k = soft(o.t); E.pic(o.art, lerp(o.fx, 500, k), lerp(o.fy, o.ty, k) - Math.sin(k * Math.PI) * 130, lerp(o.w, o.big, k), o.o); } } });
  };
  V.sprinkle = function (s, E) {
    const b = B[s.at], z = E.state(s.at), g = { p: 0 }, dots = z.dots = s.keep && z.dots || [], need = Math.round(110 * (s.much || 1)), fall = [], cols = [s.color, s.color2, s.color3].filter(Boolean), size = s.glyph === '~' ? 30 : s.glyph === '·' ? 25 : 21, sauce = z.paint && z.paint.color, T = tool(E, g, s.tool || 'shaker', b); let n = 0, made = 0, snd = 0, far = 0;
    const shed = k => { for (; k >= 1; k--) { const f = R() * TAU, r = Math.sqrt(R()) * 66, [x, y] = within(b, T.x + Math.cos(f) * r, (b.rx < 100 ? b.iy : T.y) + Math.sin(f) * r * 0.5, 0.97); fall.push({ x, y, h: 90 + R() * 30, c: cols[R() * cols.length | 0], g: s.glyph, s: size * (0.8 + R() * 0.35) }); made++; } };
    return Object.assign(g, { tool: T, down(p) { if (!T.take(p)) return false; far = 0; return true; }, move(p) { if (!T.held) return false; far = Math.min(120, far + T.move(p)); return true; }, up() { if (T.held && T.far < 10) { if (T.own && !T.over()) T.go(500, b.iy); T.auto = 0.45; } T.drop(); }, hot: T.hot, nudge() { T.auto = 1; T.used = T.wide = true; }, hint: () => { const h = T.hint(); return T.k > 0.5 ? { x: h.x, y: h.y, tx: h.x + (h.x > 500 ? -1 : 1) * Math.min(200, b.rx * 1.1), ty: h.y } : h; },
      tick(dt) { if (T.auto > 0 && T.wide) { T.go(500 + Math.sin(E.t * 5) * b.rx * 0.8, b.iy + Math.sin(E.t * 3.1) * b.ry * 0.7); } if (T.auto <= 0) T.wide = false; if (T.auto > 0) far = 60; T.tick(dt); if (T.tilt > 0.75 && (T.held || T.auto > 0) && !g.over) { const v = 8 + Math.min(76, far * 1.3); far *= Math.max(0, 1 - dt * 7); n += v * dt; if (made < need * 1.25) shed(n); n %= 1; if ((snd -= dt) <= 0) { snd = 0.34; E.sound(s.glyph === '~' ? 'pat' : 'pen'); } } for (const o of fall.slice()) { o.h -= dt * 420; if (o.h <= 0) { fall.splice(fall.indexOf(o), 1); dots.push(o); } } g.p = Math.min(1, made / need); if (s.melt && z.paint) z.paint = Object.assign({}, z.paint, { color: low(sauce, s.melt, g.p) }); if (made >= need && !fall.length) g.over = true; else if (made >= need) g.p = 0.99; },
      draw() { base(E, s.at); for (const o of fall) E.letters(o.g, o.x, o.y - o.h, o.s, o.c, 1); T.draw(T.held || T.auto > 0); } });
  };
  V.dip = function (s, E) {
    const g = { p: 0 }, art = s.art || 'ladyfinger', raw = s.look || null, wets = s.wets || [s.wet || { wet: 1 }], wet = o => wets[all.indexOf(o) % wets.length], [inArt, inW, inLook, inName] = s.into || ['mug', 176, null, 'Café'], on = s.on || 'pyrex', P = { x: 640, y: 372, w: 560 }, cup = { x: 356, y: 200 }, mug = inArt === 'mug', face = mug ? cup.y - 50 : cup.y - inW * 0.105, L = mug ? 138 : 150;
    // Raw ones on a small plate, places on the other side, and in between once under the surface
    const pile = heap(art, 150, s.n, 126, 356, 200), cols = Math.min(3, Math.ceil(s.n / (s.n > 3 ? 2 : 1))), rows = Math.ceil(s.n / cols), side = Math.min(132, 440 / cols), all = Array.from({ length: s.n }, (_, i) => { const r = i / cols | 0, m = Math.min(cols, s.n - r * cols), h = tall(art, side); return { art, w: L, x: pile[i][0], y: pile[i][1], hx: pile[i][0], hy: pile[i][1], kw: pile[i][2] / L, sx: P.x + (i % cols - (m - 1) / 2) * Math.min(side + 6, 150), sy: (on === 'pyrex' ? P.y - 12 : P.y - 14) + (rows > 1 ? (r - (rows - 1) / 2) * Math.max(44, Math.min(h * 0.8, 70)) : 0), k: 0, t: 0, wet: 0, turn: 0 }; }); let done = 0;
    const go = o => { o.k = 1; o.t = 0; o.fx = o.x; o.fy = o.y; o.fw = o.kw; }, G = grab(all, o => o.k === 0, go, o => o.x > 230), next = () => all.slice().reverse().find(o => o.k === 0), up = face - L * 0.56;
    return Object.assign(g, { kit: { cup, inW, face, L, all, drop: s.drop || '#8a5232' }, down(q) { if (G.down(q)) return true; const o = Math.hypot(q.x - cup.x, q.y - cup.y) < inW * 0.5 && next(); if (o) go(o); return !!o; }, move: G.move, up: G.up, hot: q => G.hot(q) || Math.hypot(q.x - cup.x, q.y - cup.y) < inW * 0.5 && !!next(), nudge() { const o = next(); if (o) go(o); }, hint() { const o = next(); return o && { x: o.x, y: o.y, tx: cup.x, ty: cup.y }; },
      tick(dt) {
        for (const o of all) {
          if (o.k === 0) { if (!o.held) ease(o, o.hx, o.hy, dt); continue; } if (o.k > 3) continue; o.t += dt / [0, 0.36, 0.62, 0.46][o.k]; const k = Math.min(1, o.t), e = soft(k); if (o.k === 1) { o.x = lerp(o.fx, cup.x, e); o.y = lerp(o.fy, up, e) - Math.sin(k * Math.PI) * 20; o.turn = 1.5 * e; o.kw = lerp(o.fw, 1, e); } else if (o.k === 2) { const d = Math.sin(k * Math.PI); o.y = up + d * L * 0.62; o.x = cup.x + Math.sin(k * TAU) * 8; if (k > 0.5) o.wet = 1; if (!o.in && k > 0.2) { o.in = 1; E.sound('plop'); E.puff(cup.x, face, { g: '°·', c: s.drop || '#8a5232', n: 7, up: 50, wide: 50 }); } } else { o.x = lerp(o.x0 === undefined ? cup.x : o.x0, o.sx, e); o.y = lerp(o.y0 === undefined ? up : o.y0, o.sy, e) - Math.sin(k * Math.PI) * 50; o.turn = 1.5 * (1 - e); o.kw = lerp(1, side / L, e); }
          if (k >= 1) { o.t = 0; o.k++; if (o.k === 4) { E.sound('tap'); g.p = ++done / s.n; if (done === s.n) { if (on === 'pyrex') (E.Z.layers = E.Z.layers || []).push('#8a5232'); else { E.Z.items = all.map(o => ({ art, x: o.sx - P.x + 500, y: o.sy - P.y + B[on].y, w: side, o: wet(o) })); E.Z.itemsAt = on; } g.over = true; } } }
        }
      },
      draw() {
        E.pic(on, P.x, P.y, P.w, on === 'pyrex' ? { layers: (E.Z.layers || []).slice(0, g.over ? -1 : undefined) } : null); E.pic('plate', 126, 362, 230, { tone: 'blue' }); for (const o of all) if (o.k === 4) E.pic(art, o.sx, o.sy, side, wet(o)); const on1 = all.find(o => o.held) || all.find(o => o.k > 0 && o.k < 4) || all.filter(o => o.k === 0).pop(); E.pic(inArt, cup.x + (mug ? 14 : 0), cup.y, inW, s.wets && on1 ? Object.assign({}, inLook, { mix: wet(on1).color }) : inLook); label(E, { art: inArt, x: cup.x, y: cup.y, w: inW }, inName); for (const o of all) if (o.k === 0 && !o.held) E.pic(art, o.x, o.y, o.w * o.kw, raw);
        for (const o of all) if (o.k > 0 && o.k < 4 || o.held) { const c = E.c; c.save(); if (o.k === 2 || o.under) { c.beginPath(); c.rect(0, -100, 1000, face + 100); c.ellipse(cup.x, face, L * 0.2, 6, 0, 0, Math.PI); c.clip(); } E.pic(art, o.x, o.y, o.w * o.kw, o.wet ? wet(o) : raw, { turn: o.turn }); c.restore(); }
      } });
  };
  V.fold = function (s, E) {
    const g = { p: 0 }, roll = s.way === 'roll', n = s.n || 1, z = E.state('nori'); let done = 0, k = 0, y0 = 0, k0 = 0, held = false, go = 0, end = -1; const len = roll ? 250 : 230;
    return Object.assign(g, { down(q) { if (end >= 0) return; held = true; y0 = q.y; k0 = k; return true; }, move(q) { if (held) k = clamp(k0 + (roll ? y0 - q.y : q.y - y0) / len, 0, 1); return held; }, up(q) { if (!held) return; held = false; go = k > 0.4 || Math.abs(q.y - y0) < 8 ? 1 : -1; }, hot: () => end < 0, nudge() { held = false; go = 1; }, hint: () => end < 0 && (roll ? { x: 500, y: 460, tx: 500, ty: 230 } : { x: 500, y: 210, tx: 500, ty: 420 }),
      tick(dt) { if (g.over) return; if (go) { k = clamp(k + go * dt * 2.4, 0, 1); if (k <= 0) go = 0; } if (k >= 1 && end < 0) { held = false; go = 0; end = 0; E.sound('cloth'); E.puff(500, roll ? 230 : 380, { g: '·∙', c: '#fff6e4', n: 10 }); } if (end >= 0) { end += dt / 0.7; if (end >= 1) { done++; if (done >= n) { g.p = 1; g.over = true; end = 1; if (roll) z.put = z.paint = z.dots = null; return; } end = -1; k = 0; } } g.p = Math.min(0.99, (done + (end >= 0 ? 1 : k)) / n); },
      draw() {
        if (roll) { const y = lerp(452, 214, soft(k)), c = E.c; E.pic('mat', 500, 340, 740); if (k < 1) { c.save(); c.beginPath(); c.rect(0, 0, 1000, y); c.clip(); E.pic('nori', 500, 336, 480); if (z.paint) E.pic('smear', 500, B.nori.iy, B.nori.rx * 2 + 16, z.paint, { h: B.nori.ry * 2 + 12 }); for (const q of z.put || []) E.pic(q.art, q.x, q.y, q.w, q.o); c.restore(); } if (k > 0.03) E.pic('roll', 500, lerp(y, 330, clamp(end, 0, 1)), 440 + 80 * clamp(end, 0, 1), s.look, { squash: 0.55 + 0.45 * k }); else for (let x = 330; x < 680; x += 24) E.letters('^', x, 470 + Math.sin(E.t * 5 + x) * 4, 21, '#ffe29a', 0.9); return; }
        base(E, 'board'); for (let i = 0; i < done; i++) E.pic('half', 800 - (i & 1) * 14, 240 + i * 74, 150, { color: s.look.color }); if (done >= n) return; if (end < 0) E.pic('round', 480, 330, 500, Object.assign({}, s.look, { open: Math.round((1 - 2 * k) * 10) / 10 })); else { const e = soft(Math.min(1, end)); E.pic('half', lerp(480, 800 - (done & 1) * 14, e), lerp(372, 240 + done * 74, e), lerp(450, 150, e), { color: s.look.color }); }
      } });
  };
  V.serve = function (s, E) { const g = { p: 0 }; let t = 0; return Object.assign(g, { down() {}, move() {}, up() {}, nudge() {}, hint: () => null, hot: () => false, tick(dt) { const had = t; t += dt; if (had < 0.45 && t >= 0.45) { E.sound('win'); E.puff(500, 300, { g: '♥*·+', c: '#ffd9a0', n: 46, up: 190, wide: 300 }); } if (R() < dt * 5) E.puff(380 + R() * 240, 210, { g: "~'", c: '#fff4e4', n: 1, up: 90, soft: 1 }); g.p = Math.min(1, t / 1.5); if (t > 1.5) g.over = true; }, draw() { const k = Math.min(1, t / 0.45), y = lerp(-160, 316, k * k) + (t > 0.45 && t < 0.8 ? -Math.sin((t - 0.45) / 0.35 * Math.PI) * 16 : 0); E.pic(E.recipe.art, 500, y, 680, E.recipe.look); } }); };

  // A clean board: what was finished before does not lie there any longer
  const wipe = N.wipe = (E, at) => { E.Z.items = null; const z = E.state(at); z.put = z.paint = z.dots = z.sauce = null; };
  const CLEAN = { chop: 'board', knead: 'board', roll: 'board', fry: 'board', juice: 'board' };
  N.make = (s, E) => { const b = B[s.at]; if (b && b.same) E.Z[s.at] = E.state(b.same); if (CLEAN[s.v]) wipe(E, CLEAN[s.v]); if (s.on) E.Z.bread = s.on; const g = V[s.v](s, E); g.up = g.up || (() => {}); g.move = g.move || (() => {}); return g; }; N.verbs = V; N.base = base; N.parts = { ring, grab, ease, stream, fit, tall, over, soft, label, places, heap, within, inside, onto, SIDES, low, tenth, clock, bx, SOUND, tool };
  return N;
})();
