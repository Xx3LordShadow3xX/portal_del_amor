/* ========================================
   GARDEN / WORK
   What her hands do at a pot, seen from close by: every step a small game of its own, like those of the
   kitchen (js/game/kitchen/steps.js), and with the same rules. Nothing can go wrong. Everything can be done
   with a click, most of it by dragging too, and with Enter held down. Nothing follows her hand before she takes it.

     GardenWork.sowing(plant)        the steps to sow it: [{ v, t, say }]
     GardenWork.task(plant, s)       what it likes in that step of its life: 'weeds', 'stake' ...
     GardenWork.caring(q, s)         the steps of one visit      GardenWork.harvest(q)   those to bring it home
     GardenWork.make(step, E)        -> { p, over, draw, down, move, up, tick, nudge, hint, hot }, as in the kitchen
     GardenWork.tool(E, g, look)     something she takes and works with; the fishing has its own zones for it (bench.js)
     GardenWork.bed(E)               the pot with everything that is in it        GardenWork.trail(E, hint, a)

   E, from garden.js: c t beat pic letters sound puff say, and
        Z          what there is: { near, c, mul, level, wet, rough, dots, holes, line, plant, stake, bow, straw, hill, sign }
        plant      the one of js/data/garden.js      foods   what may go into the earth
        ask(text, [[name, fn]])                      take(piece)   it comes off the plant and into the basket

   Everything is measured on a table of 1000 x 600; the far edge of it is at y = 0.
   ======================================== */

const GardenWork = (function () {
  const N = {}, V = {}, D = GARDEN, X = GardenPlants, A = KitchenArt, { ring, grab, ease, fit, tall, soft } = KitchenSteps.parts, { clamp, lerp } = WOL, { sin, cos, PI, hypot, min, max, abs } = Math, TAU = PI * 2, R = Math.random, tenth = v => Math.round(v * 10) / 10, one = l => l[R() * l.length | 0];

  /* ---------- The pot ----------
     near: without a plant, large. Else a little lower, with room for what grows in it */

  const NEAR = { w: 600, y: 286, rx: 236, ry: 74 }, FAR = { w: 400, y: 420, rx: 157, ry: 49 }, PW = 326, U = PW / 200, B = E => E.Z.near ? NEAR : FAR;
  const spot = (x, y) => [500 + (x - 100) * U, FAR.y + (y - 250) * U], inside = (b, x, y, k) => hypot((x - 500) / b.rx, (y - b.y) / b.ry) < (k || 1), within = (b, x, y, k) => { let u = (x - 500) / b.rx, v = (y - b.y) / b.ry; const d = hypot(u, v), m = k || 0.8; if (d > m) { u *= m / d; v *= m / d; } return [500 + u * b.rx, b.y + v * b.ry]; };
  // On the pot, or in the air over it
  const onto = (b, q) => abs(q.x - 500) < b.rx * 1.2 && q.y > b.y - 150 && q.y < b.y + b.w * 0.45;
  function bed(E, mid) {
    const Z = E.Z, b = B(E), k = b.w / 600; E.pic('g-bed', 500, b.y + 88 * k, b.w, { c: Z.c, level: tenth(Z.level), wet: tenth(Z.wet || 0), rough: Math.round((Z.rough || 0) * 5) / 5, mul: Z.mul ? 1 : 0, turn: Z.turn || 0 }); const yy = b.y + (1 - Z.level) * 76 * k;
    for (const d of Z.damp || []) if (d.k > 0.05) E.pic('g-damp', d.x, d.y, 150 * (Z.near ? 1.1 : 0.74), null, { alpha: min(1, d.k) });
    for (const q of Z.line || []) if (q.k > 0) { const s = min(1, q.k); if (q.shut < 1) E.pic('g-hole', q.x, q.y, 58 * s, null, { alpha: 1 - (q.shut || 0) }); if (q.shut > 0) E.pic('g-mound', q.x, q.y, 64, { wet: Z.wet > 0.5 ? 1 : 0 }, { alpha: min(1, q.shut) * (1 - (Z.flat || 0)) }); }
    for (const h of Z.holes || []) { const w = (h.w || 96) * (0.3 + 0.7 * min(1, h.k)); if (h.k > 0 && h.shut < 1) E.pic('g-hole', h.x, h.y, w); if (h.seed && h.shut < 1) E.pic(h.art || 'g-seed', h.x, h.y - (h.art === 'g-bulb' ? 14 : 2), h.art === 'g-bulb' ? 66 : 42, { id: E.plant.id }); if (h.shut > 0) E.pic('g-mound', h.x, h.y - 2, w * 1.16, { wet: Z.wet > 0.5 ? 1 : 0 }, { alpha: min(1, h.shut) * (1 - (Z.flat || 0) * 0.8) }); }
    for (const d of Z.dots || []) if (d.a > 0.03) E.letters(d.g, d.x, d.y + (yy - b.y), d.s, d.c, d.a); if (Z.stake) { const s = Z.stake; E.pic('g-stake', s.x, s.y, 34, null, { crop: s.crop, turn: s.turn }); } if (Z.young) { const h = PW * 0.9 * 1.3; E.pic('g-plant', 500, b.y - 0.4615 * h * 0.8, PW * 0.72, { id: E.plant.id, s: 1 }); }
    if (Z.plant) { const q = Z.plant, h = PW * 1.3, w = E.still ? 0 : Math.round(sin(E.t * 0.9) * 1.2); E.pic('g-plant', 500 + (Z.push || 0), FAR.y - 0.4615 * h, PW, { id: E.plant.id, s: q.s, r: q.r, m: q.m, w }, { turn: (Z.lean || 0) + (Z.shake ? sin(E.t * 30) * 0.02 * Z.shake : 0), foot: 0.4615 }); }
    if (Z.hill > 0.05) E.pic('g-mound', 500, FAR.y + 2, 110 + 90 * Z.hill, { wet: 0 }, { alpha: min(1, Z.hill * 1.6) }); for (const s of Z.straw || []) E.pic('g-straw', s[0], s[1], 128, { k: s[2] }); if (Z.bow) E.pic('g-bow', Z.bow[0], Z.bow[1], 62); if (Z.sign) E.pic('g-sign', Z.sign[0], Z.sign[1], Z.sign[2], { id: E.plant.id }, { crop: 0.2 }); if (mid) mid();
  }
  N.bed = bed;
  A.define('g-damp', 150, 70, (c, o, b) => { b.oval(75, 35, 66, 28, '#3a2016'); b.oval(72, 33, 52, 21, '#2c1810'); b.dots(18, 6, (i, p, q, z) => { const a = p * TAU, d = Math.sqrt(q); b.oval(75 + cos(a) * d * 62, 35 + sin(a) * d * 26, 4, 2.2, z > 0.5 ? '#54301f' : '#1e100c'); }); });

  /* ---------- What the verbs share ---------- */

  const game = o => Object.assign({ p: 0, over: false, down: () => false, move: () => false, up() {}, tick() {}, nudge() {}, hint: () => null, hot: () => false }, o), far = (q, x, y) => hypot(q.x - x, q.y - y);
  const set = (g, k) => { g.p = clamp(max(g.p, k), 0, 1); if (k >= 0.999) { g.p = 1; g.over = true; } };
  // Places all over the earth, or on the leaves: each has k, how much was done there
  const field = (b, n, k) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + 0.4, d = Math.sqrt((i + 0.5) / n) * (k || 0.86); return { x: 500 + cos(a) * d * b.rx, y: b.y + sin(a) * d * b.ry, k: 0 }; }), sum = l => l.reduce((a, q) => a + min(1, q.k), 0) / l.length;
  const reach = (l, x, y, r, add) => { let hit = 0; for (const q of l) { const d = hypot(q.x - x, (q.y - y) * 1.5); if (d < r && q.k < 1) { q.k += add * (1.3 - d / r); hit = 1; } } return hit; }, left = l => l.reduce((a, q) => !a || q.k < a.k ? q : a, null);
  // On the plant in table units, by its step: where leaves are
  const LEAFS = [[70, 172], [128, 160], [98, 138], [58, 214], [146, 206], [112, 190]], GROW = [0.2, 0.34, 0.52, 0.86, 1]; const leaves = (E, n) => LEAFS.slice(0, n).map(([x, y]) => { const g = GROW[E.Z.plant ? E.Z.plant.s : 1], [a, b] = spot(100 + (x - 100) * (0.4 + 0.6 * g), 250 - (250 - y) * g); return { x: a, y: b, k: 0 }; });

  /* A tool. It lies at `rest` until she takes it, and is held by its working end `tip` (from the middle of the picture).
     Pressing on what is worked on brings it there too; one short click lets it work for a moment by itself */
  function tool(E, g, o) {
    const w = o.w, h = tall(o.art, w), [rx, ry, ra] = o.rest, T = { held: false, used: false, auto: 0, k: 0, x: 0, y: 0, dx: 500, dy: 200, far: 0, gx: 0, gy: 0, idle: 9 }, tip = (a, v) => { const [x, y] = v || o.tip; return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)]; }, zone = o.zone || (q => onto(B(E), q));
    const pose = () => { const e = soft(T.k), a = lerp(ra || 0, (o.turn || 0) + (o.lean ? (T.dx - 500) / 1100 : 0), e), [u, v] = tip(a); return [lerp(rx, T.dx - u, e), lerp(ry, T.dy - v, e), a]; };
    T.hit = q => { const [x, y] = pose(); return abs(q.x - x) < max(34, w * 0.5) + 8 && abs(q.y - y) < h * 0.5 + 8; }; T.hot = q => T.held || T.hit(q) || zone(q); T.on = () => T.k > 0.75 && (T.held || T.auto > 0);
    T.down = q => { const own = T.hit(q); if (!own && !zone(q)) return false; T.gx = T.gy = 0; if (own) { const [x, y, a] = pose(), [u, v] = tip(a); T.gx = x + u - q.x; T.gy = y + v - q.y; if (T.k < 0.1) { T.dx = x + u; T.dy = y + v; } } else if (T.k < 0.1) { const [u, v] = tip(ra || 0); T.dx = rx + u; T.dy = ry + v; } T.held = T.used = true; T.far = T.auto = 0; T.px = q.x; T.py = q.y; T.x = q.x + T.gx; T.y = q.y + T.gy; E.sound('tock'); return true; };
    T.move = q => { if (!T.held) return 0; const d = hypot(q.x - T.px, q.y - T.py); T.far += d; T.px = q.x; T.py = q.y; T.x = q.x + T.gx; T.y = q.y + T.gy; return d; }; T.up = () => { if (T.held && T.far < 10) T.auto = 0.8; T.held = false; }; T.go = (x, y, s) => { T.auto = max(T.auto, s || 0.8); T.used = true; T.tx = x; T.ty = y; };
    T.tick = dt => { if (g.over) T.held = false; T.auto = max(0, T.auto - dt); const busy = T.held || T.auto > 0; T.idle = busy ? 0 : T.idle + dt; T.k = clamp(T.k + (busy || T.used && T.idle < 0.35 ? 6 : -3.6) * dt, 0, 1); const [x, y] = o.bound ? o.bound(T.x, T.y) : [T.x, T.y], f = min(1, dt * 22), wx = T.dx, wy = T.dy; if (!T.held && T.auto > 0 && T.tx !== undefined) { T.x += (T.tx - T.x) * min(1, dt * 9); T.y += (T.ty - T.y) * min(1, dt * 9); } T.dx += (x - T.dx) * f; T.dy += (y - T.dy) * f; T.step = T.on() ? hypot(T.dx - wx, T.dy - wy) : 0; };
    // From where it is to where it has to be, so that its working end comes to `to`
    T.at = pose; T.hint = to => { const [x, y, a] = pose(), [u, v] = tip(a), [tx, ty] = to || [500, B(E).y]; return { x, y, tx: tx - u, ty: ty - v }; };
    T.draw = (look, shake) => { const [x, y, a] = pose(); if (!T.used && !g.over) ring(E, x, y, max(56, w * 0.62), h * 0.56); E.pic(o.art, x, y, w, look, { turn: a + (shake && T.on() ? sin(E.t * 26) * 0.07 : 0) }); }; return T;
  }
  // By itself it wanders over all of it
  const wander = (E, T, b) => T.go(500 + cos(E.t * 5.1) * b.rx * 0.66, b.y + sin(E.t * 7.7) * b.ry * 0.6, 0.12);
  const earth = (E, x, y, n, up) => E.puff(x, y, { g: '·•.', c: '#a8764c', n: n || 5, up: up || 50 });

  /* ---------- Earth ---------- */

  // A scoop, from the sack into the pot and back
  V.fill = function (s, E) {
    const Z = E.Z, b = NEAR, n = s.n || 3, from = Z.level || 0, to = s.to || 1, H = [170, 236], o = { x: H[0], y: H[1], full: 1, t: -1, used: 0 }; let held = null, k = 0, auto = 0; const over = () => abs(o.x - 500) < 210 && o.y < b.y + 60;
    const g = game({ down(q) { if (g.over || abs(q.x - o.x) > 120 && !onto(b, q) || abs(q.y - o.y) > 110 && !onto(b, q)) { if (q.x > 290 || q.y < 160) return false; } held = { x: abs(q.x - o.x) < 120 ? o.x - q.x : 0, y: abs(q.y - o.y) < 110 ? o.y - q.y : 0, far: 0, px: q.x, py: q.y }; o.used = 1; E.sound('tock'); return true; },
      move(q) { if (!held) return false; held.far += hypot(q.x - held.px, q.y - held.py); held.px = q.x; held.py = q.y; held.q = q; return true; }, up() { if (held && held.far < 10) auto = 1; held = null; }, nudge() { auto = 1; o.used = 1; }, hot: q => abs(q.x - o.x) < 100 && abs(q.y - o.y) < 70 || q.x < 280 && q.y > 160,
      hint: () => ({ x: o.x, y: o.y, tx: o.full ? 480 : H[0], ty: o.full ? b.y - 110 : H[1] }),
      tick(dt) {
        const e = min(1, dt * 14); if (held && held.q) { o.x += (held.q.x + held.x - o.x) * e; o.y += (min(held.q.y + held.y, b.y + 90) - o.y) * e; } else if (o.t < 0) { const [x, y] = auto && o.full ? [470, b.y - 120] : H; o.x += (x - o.x) * min(1, dt * 7); o.y += (y - o.y) * min(1, dt * 7); }
        if (!o.full && o.t < 0 && hypot(o.x - H[0], o.y - H[1]) < 74 && k < n) { o.full = 1; E.sound('puff'); earth(E, H[0], H[1], 6); } if (o.full && o.t < 0 && over() && abs(o.x - 470) < 170 && o.y > 40) { o.t = 0; E.sound('leaves'); }
        if (o.t >= 0) { o.t += dt / 0.55; if (R() < dt * 60) E.puff(o.x - 60 + R() * 50, o.y + 26, { g: '•·', c: R() < 0.5 ? '#a8764c' : '#7a4c30', n: 1, up: -90, wide: 40 }); Z.level = lerp(from, to, min(1, (k + min(1, o.t)) / n)); Z.rough = 1; if (o.t >= 1) { o.t = -1; o.full = 0; auto = 0; k++; earth(E, 500, b.y, 9); E.sound('step'); set(g, k / n); } }
      },
      draw() { E.pic(Z.mul ? 'g-bark' : 'g-sack', 150, 336, 214); bed(E); if (!o.used) ring(E, o.x, o.y, 100, 60); E.pic('g-scoop', o.x, o.y, 178, { full: o.full && o.t < 0.5 ? 1 : 0, mul: Z.mul ? 1 : 0 }, { turn: o.t >= 0 ? -0.9 * sin(min(1, o.t) * PI) : 0.05 }); }
    }); return g;
  };
  // To and fro with something, over the earth. fx: what that does to it
  V.rub = function (s, E) {
    const Z = E.Z, b = B(E), o = { fork: ['g-fork', 62, 0.42], rake: ['g-rake', 108, 0.44], hand: ['g-tamp', 104, 0.4] }[s.tool || 'fork'], h = tall(o[0], o[1]), need = s.need || 1500, was = Z.rough || 0, food = Z.dots, all = [...Z.line || [], ...Z.holes || []], g = game(), T = tool(E, g, { art: o[0], w: o[1], rest: [868, 300, 0.28], tip: [0, h * 0.46], lean: 1, bound: (x, y) => within(b, x, y, 0.86) }); let go = 0, n = 0;
    return Object.assign(g, { tool: T, down: T.down, move: T.move, up: T.up, hot: T.hot, nudge() { T.auto = 0.9; T.used = true; }, hint: () => T.k > 0.5 ? { turn: [500, b.y, b.rx * 0.6, b.ry * 0.5], x: 500, y: b.y } : T.hint(),
      tick(dt) {
        if (T.auto > 0 && !T.held) { const a = T.auto; wander(E, T, b); T.auto = a; } T.tick(dt); if (T.step && !g.over) { const d = min(T.step, 60); go += d; if ((n += d) > 130) { n = 0; E.sound(s.sound || 'leaves'); earth(E, T.dx, T.dy, 3, 40); }
          if (s.fx === 'close') { for (const q of all) if (q.k > 0 && hypot(q.x - T.dx, (q.y - T.dy) * 1.6) < 84) q.shut = min(1, (q.shut || 0) + d / 170); set(g, all.reduce((a, q) => a + (q.shut || 0), 0) / all.length); } else { const k = min(1, go / need); if (s.fx === 'level') Z.rough = was * (1 - k); else if (s.fx === 'loosen') Z.rough = max(was, k * 0.8); else if (s.fx === 'mix') { for (const q of food || []) q.a = 1 - k; Z.rough = 0.6 * (1 - k); } set(g, k); if (g.over && s.fx === 'mix') Z.dots = null; } }
      }, draw() { bed(E); T.draw(); } });
  };
  // Something good for it: she picks a jar, or a spoon of it when it has grown
  V.feed = function (s, E) {
    const b = B(E), list = E.foods, n = list.length, all = list.map((f, i) => { const [x, y] = (n > 4 ? [[850, 300], [150, 286], [850, 116], [150, 100], [850, 484], [500, 50]] : [[850, 330], [150, 330], [850, 140], [150, 140]])[i]; return { art: 'g-jar', f, x, y, hx: x, hy: y, w: n > 4 ? 98 : 112, t: -1 }; }); let used = null;
    const g = game(), go = o => { if (used) return; used = o; o.t = 0; o.fx = o.x; o.fy = o.y; }, G = grab(all, o => !used && o.t < 0, go, o => onto(b, o)), t = GardenTools.FOOD;
    return Object.assign(g, { down: G.down, move: G.move, up: G.up, hot: G.hot, nudge() { go(all[0]); }, hint: () => used ? null : { x: all[0].x, y: all[0].y, tx: 500, ty: b.y - 60 }, tick(dt) { for (const o of all) { if (o.t < 0) { if (!o.held) ease(o, o.hx, o.hy, dt); continue; } o.t += dt / 1.5; const e = soft(min(1, o.t * 4)), back = soft(clamp((o.t - 0.8) * 5, 0, 1)), sway = sin(o.t * 14) * b.rx * 0.5; o.x = lerp(lerp(o.fx, 500 + sway, e), o.hx, back); o.y = lerp(lerp(o.fy, b.y - 150, e), o.hy, back); o.a = 2.5 * e * (1 - back); if (o.t > 0.22 && o.t < 0.8 && R() < dt * 40) { const a = R() * TAU, d = Math.sqrt(R()) * 0.8, c = t[o.f]; (E.Z.dots = E.Z.dots || []).push({ x: 500 + cos(a) * d * b.rx, y: b.y + sin(a) * d * b.ry, g: o.f === 'estrellas' ? '✦' : one(['•', '●', '•']), s: 14 + R() * 8, c: c[R() < 0.5 ? 1 : 2], a: 1 }); if (R() < 0.3) E.sound('pen'); } set(g, min(0.99, o.t)); if (o.t >= 1) { E.Z.food = o.f; set(g, 1); } } },
      draw() { bed(E); for (const o of all) { if (o.t < 0 && !used) { if (all.length > 1 || E.t % 2 < 9) E.letters(D.foods[o.f].name, o.x, o.y + 86, 17, '#fff3e4', 1, true); } E.pic('g-jar', o.x, o.y, o.w * (o.held ? 1.06 : 1), { f: o.f }, { turn: o.a || 0 }); } } });
  };

  /* ---------- Seeds ---------- */

  const SPREAD = 20;
  V.scatter = function (s, E) {
    const Z = E.Z, b = NEAR, all = field(b, SPREAD), g = game(), h = tall('g-seeds', 96), T = tool(E, g, { art: 'g-seeds', w: 96, rest: [862, 300, 0.1], tip: [0, -h * 0.5 - 60], turn: PI * 0.86, bound: (x, y) => within(b, x, y, 0.9) }); let n = 0; const falls = []; Z.dots = Z.dots || [];
    return Object.assign(g, { tool: T, down: T.down, move: T.move, up: T.up, hot: T.hot, nudge() { T.used = true; T.auto = 0.9; }, hint: () => { const q = left(all); return T.hint([q.x, q.y]); },
      tick(dt) { if (T.auto > 0 && !T.held) { const q = left(all), a = T.auto; T.go(q.x, q.y, 0.1); T.auto = a; } T.tick(dt); if (T.on() && !g.over && (n -= dt) <= 0) { n = 0.05; const q = left(all.filter(q => hypot(q.x - T.dx, (q.y - T.dy) * 1.5) < 120)); if (q && q.k < 1) { q.k += 0.5; falls.push({ x: T.dx + (R() - 0.5) * 30, y: T.dy - 60, tx: q.x + (R() - 0.5) * 34, ty: q.y + (R() - 0.5) * 16, t: 0 }); if (R() < 0.4) E.sound('pen'); } } for (const f of falls.slice()) if ((f.t += dt / 0.28) >= 1) { falls.splice(falls.indexOf(f), 1); Z.dots.push({ x: f.tx, y: f.ty, g: '•', s: 13 + R() * 5, c: R() < 0.5 ? '#ecd0a0' : '#c89860', a: 1 }); if (!falls.length || all.every(q => q.k < 1) === false) set(g, sum(all)); } if (!falls.length) set(g, sum(all)); },
      draw() { bed(E); for (const f of falls) E.letters('•', lerp(f.x, f.tx, f.t), lerp(f.y, f.ty, f.t * f.t), 15, '#f4dcae', 1); T.draw({ id: E.plant.id, up: 1 }, true); } });
  };
  // A fine blanket of earth through the sieve
  V.sieve = function (s, E) {
    const Z = E.Z, b = NEAR, all = field(b, 12), g = game(), T = tool(E, g, { art: 'g-sieve', w: 214, rest: [856, 300, 0], tip: [14, 96], bound: (x, y) => within(b, x, y, 0.8) }); let n = 0;
    return Object.assign(g, { tool: T, down: T.down, move: T.move, up: T.up, hot: T.hot, nudge() { T.used = true; T.auto = 0.9; }, hint: () => { const q = left(all); return T.hint([q.x, q.y]); },
      tick(dt) { if (T.auto > 0 && !T.held) { const a = T.auto; wander(E, T, b); T.auto = a; } T.tick(dt); if (T.step && !g.over) { const d = min(T.step, 50); reach(all, T.dx, T.dy, 150, d / 260); n += d; if (n > 26) { n = 0; for (let i = 0; i < 3; i++) E.puff(T.dx + (R() - 0.5) * 130, T.dy - 74, { g: '·.', c: '#b8845a', n: 1, up: -70, wide: 10 }); if (R() < 0.2) E.sound('puff'); } for (const q of Z.dots || []) { const c = all.reduce((a, c) => hypot(c.x - q.x, c.y - q.y) < hypot(a.x - q.x, a.y - q.y) ? c : a); q.a = min(q.a, 1 - 0.92 * min(1, c.k)); } set(g, sum(all)); if (g.over) Z.dots = null; } },
      draw() { bed(E); T.draw(null, true); } });
  };
  // A line drawn in the earth with a stick
  V.furrow = function (s, E) {
    const Z = E.Z, b = NEAR, M = 15, pts = Array.from({ length: M }, (_, i) => { const u = i / (M - 1) * 2 - 1; return { x: 500 + u * 178, y: b.y + 24 - 20 * u * u, k: 0, shut: 0 }; }); Z.line = pts; let k = 0, n = 0; const g = game(), h = tall('g-dibber', 54), T = tool(E, g, { art: 'g-dibber', w: 54, rest: [868, 280, 0.24], tip: [0, h * 0.48], turn: 0.16, bound: (x, y) => within(b, x, y, 0.92) });
    return Object.assign(g, { tool: T, down: T.down, move: T.move, up: T.up, hot: T.hot, nudge() { T.used = true; T.auto = 0.7; }, hint: () => { const a = pts[k] || pts[M - 1], z = pts[M - 1]; return { x: a.x, y: a.y, tx: z.x, ty: z.y }; },
      tick(dt) { if (T.auto > 0 && !T.held && k < M) { const a = T.auto; T.go(pts[k].x, pts[k].y, 0.1); T.auto = a; } T.tick(dt); let to = -1; if (T.k > 0.3 && (T.held || T.auto > 0)) for (let j = k; j < min(M, k + 7); j++) if (hypot(T.x - pts[j].x, (T.y - pts[j].y) * 1.1) < 52) to = j; while (k <= to) { pts[k].k = 1; k++; if ((n = (n + 1) % 3) === 0) { E.sound('pen'); earth(E, T.dx, T.dy, 2, 30); } set(g, k / M); } if (g.over && !Z.holes) Z.holes = [2, 5, 9, 12].map(i => ({ x: pts[i].x, y: pts[i].y, k: 0.01, w: 1, shut: 0 })); },
      draw() { bed(E); for (let i = k; i < M; i++) E.letters('·', pts[i].x, pts[i].y, 30, '#ffe29a', 0.55 + 0.45 * sin(E.t * 6 - i * 0.7)); T.draw(); } });
  };
  const PLACES = { 1: [[0, 0.06]], 2: [[-0.42, 0.04], [0.42, 0.04]], 3: [[-0.55, -0.1], [0.55, -0.1], [0, 0.4]], 4: [[-0.55, -0.26], [0.55, -0.26], [-0.5, 0.42], [0.5, 0.42]] };
  // Holes: press and hold until it is deep enough
  V.poke = function (s, E) {
    const Z = E.Z, b = NEAR, big = s.big, all = Z.holes = PLACES[s.n || 3].map(([u, v]) => ({ x: 500 + u * b.rx, y: b.y + v * b.ry, k: 0, shut: 0, w: big ? 210 : 100 })), h = tall('g-dibber', 58); let on = null, held = false, auto = 0, used = 0, dx = 868, dy = 280, n = 0; const next = () => all.find(q => q.k < 1), g = game();
    return Object.assign(g, { down(q) { const l = all.filter(o => o.k < 1).sort((a, c) => far(q, a.x, a.y) - far(q, c.x, c.y)), o = l[0]; if (!o || !(onto(b, q) || far(q, dx, dy - h * 0.4) < 90)) return false; on = o; held = true; used = 1; auto = 0; return true; }, up() { if (held && on && on.k < 0.55) auto = 1; held = false; }, nudge() { used = 1; on = next(); auto = 1; }, hot: q => onto(b, q), hint() { const q = next(); return q && { x: q.x, y: q.y, hold: 1 }; },
      tick(dt) { const o = on; if (o && (held || auto)) { dx += (o.x - dx) * min(1, dt * 16); dy += (o.y - dy) * min(1, dt * 16); if (hypot(dx - o.x, dy - o.y) < 16) { o.k += dt / (big ? 1.1 : 0.6); if ((n -= dt) <= 0) { n = 0.2; E.sound('pen'); earth(E, o.x, o.y, 3, 60); } } if (o.k >= 1) { o.k = 1; E.sound('plop'); earth(E, o.x, o.y, 8, 80); on = null; auto = 0; held = false; set(g, all.filter(q => q.k >= 1).length / all.length); } } else if (!on) { dx += (868 - dx) * min(1, dt * 5); dy += (330 - dy) * min(1, dt * 5); } g.p = max(g.p, min(0.99, all.reduce((a, q) => a + q.k, 0) / all.length)); },
      draw() { bed(E); for (const q of all) if (q.k < 1 && q !== on) for (let i = 0; i < 10; i++) E.letters('·', q.x + cos(i / 10 * TAU + E.t) * (big ? 80 : 38), q.y + sin(i / 10 * TAU + E.t) * (big ? 32 : 17), 24, '#ffe29a', 0.8); if (!used) ring(E, dx, dy - h * 0.46, 44, h * 0.52); E.pic('g-dibber', dx, dy - h * 0.46 + (on ? on.k * 26 : 0), 58, null, { crop: on ? on.k * 0.16 : 0, turn: on ? sin(E.t * 14) * 0.04 : 0.1 }); } });
  };
  // One seed for each hole
  V.drop = function (s, E) {
    const Z = E.Z, b = NEAR, H = Z.holes, all = H.map((_, i) => { const x = 126 + (i & 1) * 58, y = 300 + (i >> 1) * 46; return { art: 'g-seed', x, y, hx: x, hy: y, w: 52, t: -1 }; }), g = game(), free = () => H.filter(h => !h.seed && !h.wait); let n = 0;
    const go = o => { const l = free().sort((a, c) => far(o, a.x, a.y) - far(o, c.x, c.y)); if (!l.length) return; o.to = l[0]; o.to.wait = 1; o.t = 0; o.fx = o.x; o.fy = o.y; }, G = grab(all, o => o.t < 0, go, o => onto(b, o));
    return Object.assign(g, { down: G.down, move: G.move, up: G.up, hot: G.hot, nudge() { const o = all.find(o => o.t < 0 && !o.held); if (o) go(o); }, hint() { const o = all.find(o => o.t < 0 && !o.held), h = free()[0]; return o && h && { x: o.x, y: o.y, tx: h.x, ty: h.y }; },
      tick(dt) { for (const o of all) if (o.t < 0) { if (!o.held) ease(o, o.hx, o.hy, dt); } else if (o.t < 1 && (o.t += dt / 0.45) >= 1) { o.to.seed = 1; E.sound('plop'); earth(E, o.to.x, o.to.y, 4, 40); set(g, ++n / all.length); } },
      draw() { E.pic('dish2', 156, 330, 190); bed(E); for (const o of all) { if (o.t >= 1) continue; const k = o.t < 0 ? 0 : o.t; E.pic('g-seed', o.t < 0 ? o.x : lerp(o.fx, o.to.x, k), o.t < 0 ? o.y : lerp(o.fy, o.to.y, k) - sin(k * PI) * 80, o.w * (o.held ? 1.2 : 1), { id: E.plant.id }, { turn: k * 3 }); } } });
  };
  A.define('dish2', 200, 110, (c, o, b) => { b.shade(106, 92, 84, 12, 0.5); b.oval(100, 62, 92, 34, '#b09878'); b.oval(100, 57, 90, 31, '#fff4e4'); b.oval(100, 58, 70, 21, '#e4d0b4'); });
  // A bulb has to look up: turn it, then lower it
  V.bulb = function (s, E) {
    const Z = E.Z, b = NEAR, H = Z.holes, Y = 116; let i = 0, held = null, t = -1, a = 0, spin = 0, y = Y, ready = false; const g = game(), fresh = () => { a = (i & 1 ? 1 : -1) * (1.9 + R() * 0.7); ready = false; y = Y; }; fresh();
    const check = () => { if (!ready && abs(a) < 0.24) { ready = true; a = 0; spin = 0; E.sound('twinkle'); E.puff(H[i].x, Y - 40, { g: '✦*·', c: '#ffe08a', n: 9, up: 80 }); if (i === 0) E.say('Así, con la puntica para arriba. Ahora bájalo.'); } }, lower = () => { if (t < 0) { t = 0; y = held ? y : Y; } };
    return Object.assign(g, { down(q) { if (t >= 0 || !H[i] || far(q, H[i].x, y) > 120) return false; held = { x: q.x, y: q.y, far: 0 }; return true; }, move(q) { if (!held) return false; const dx = q.x - held.x, dy = q.y - held.y; held.far += hypot(dx, dy); held.x = q.x; held.y = q.y; if (!ready) { a -= dx * 0.012 * (a > 0 ? 1 : 1) - dy * 0; if (a > PI) a -= TAU; if (a < -PI) a += TAU; check(); } else { y = clamp(y + dy, Y - 20, H[i].y); if (y > H[i].y - 60) { held = null; lower(); } } return true; }, up() { if (held && held.far < 10) { if (ready) lower(); else spin = 1; } held = null; }, nudge() { if (ready) lower(); else spin = 1; }, hot: q => H[i] && far(q, H[i].x, y) < 90, hint: () => !H[i] || t >= 0 ? null : ready ? { x: H[i].x, y, tx: H[i].x, ty: H[i].y } : { x: H[i].x - (a > 0 ? -80 : 80), y: y - 30, tx: H[i].x + (a > 0 ? 80 : -80) * (a > 0 ? 1 : 1), ty: y - 30 },
      tick(dt) { if (spin > 0 && !ready) { a -= Math.sign(a) * dt * 4; spin -= dt * 1.4; check(); } if (t < 0 && !held) y += (Y - y) * min(1, dt * 8); if (t >= 0 && H[i]) { t += dt / 0.4; if (t >= 1) { H[i].seed = 1; H[i].art = 'g-bulb'; E.sound('plop'); earth(E, H[i].x, H[i].y, 8, 60); i++; t = -1; set(g, i / H.length); if (H[i]) fresh(); } } },
      draw() { bed(E); for (let j = i + 1; j < H.length; j++) E.pic('g-bulb', 870 + (j - i - 1) * 40, 350 - (j - i) * 12, 86, { id: E.plant.id }, { turn: 0.7 }); if (H[i]) { const k = t < 0 ? 0 : t; if (!ready) E.letters('↻', H[i].x + 86, y - 20, 34, '#ffe29a', 0.6 + 0.4 * sin(E.t * 5)); E.pic('g-bulb', H[i].x, lerp(y, H[i].y - 14, k * k), lerp(118, 66, k), { id: E.plant.id }, { turn: a }); } } });
  };
  // Out of its little pot, and into the big one
  V.young = function (s, E) {
    const Z = E.Z, b = NEAR, o = { art: 'g-young', x: 850, y: 316, w: 150 }; let k = 0, wob = 0, out = false, t = -1; const g = game(), go = () => { if (t < 0) { t = 0; o.fx = o.x; o.fy = o.y; } }, tap = () => { if (out) return; k++; wob = 1; E.sound('tock'); earth(E, o.x, o.y + 20, 4); set(g, k / 5); if (k >= 3) { out = true; E.sound('plop'); earth(E, o.x, o.y + 60, 14, 80); E.say('Ya soltó las raíces. Llévala con cuidado al hueco.'); } }, G = grab([o], () => out && t < 0, go, o => onto(b, o));
    return Object.assign(g, { down(q) { if (!out) { if (abs(q.x - o.x) > 100 || abs(q.y - o.y) > 130) return false; tap(); return true; } return G.down(q); }, move: G.move, up: G.up, hot: q => abs(q.x - o.x) < 80 && abs(q.y - o.y) < 110, nudge() { if (out) go(); else tap(); }, hint: () => t >= 0 ? null : out ? { x: o.x, y: o.y, tx: 500, ty: b.y - 60 } : { x: o.x, y: o.y + 40 },
      tick(dt) { wob = max(0, wob - dt * 3.4); if (out && t < 0 && !o.held) ease(o, 850, 296, dt); if (t >= 0 && t < 1 && (t += dt / 0.6) >= 1) { Z.young = 1; for (const h of Z.holes) { h.seed = 0; } E.sound('plop'); earth(E, 500, b.y, 14, 70); set(g, 1); } }, draw() { bed(E); if (t < 1) { const e = t < 0 ? 0 : soft(t); E.pic('g-young', t < 0 ? o.x : lerp(o.fx, 500, e), t < 0 ? o.y : lerp(o.fy, b.y - 70, e) - sin(e * PI) * 60, o.w * (1 + 0.1 * e), { id: E.plant.id, out: out ? 1 : 0 }, { turn: sin(E.t * 40) * 0.09 * wob }); if (!k) ring(E, o.x, o.y + 40, 86, 80); } } });
  };
  // Little pats, one on each light
  V.pat = function (s, E) {
    const Z = E.Z, b = NEAR, all = PLACES[4].map(([u, v]) => ({ x: 500 + u * b.rx, y: b.y + v * b.ry * 0.8, k: 0 })), h = tall('g-tamp', 112), was = Z.rough || 0; let on = null, t = 0, dx = 862, dy = 330, used = 0; const g = game(), go = q => { if (!on) { on = q; t = 0; used = 1; } }, next = () => all.find(q => !q.k);
    return Object.assign(g, { down(q) { if (on) return false; const l = all.filter(o => !o.k).sort((a, c) => far(q, a.x, a.y) - far(q, c.x, c.y)); if (!l.length || !onto(b, q) && far(q, dx, dy - h * 0.4) > 110) return false; go(l[0]); return true; }, hot: q => onto(b, q), nudge() { const q = next(); if (q) go(q); }, hint() { const q = next(); return q && { x: q.x, y: q.y }; },
      tick(dt) { if (!on) { dx += (862 - dx) * min(1, dt * 3); dy += (330 - dy) * min(1, dt * 3); return; } dx += (on.x - dx) * min(1, dt * 20); const e = hypot(dx - on.x, 0) < 20; if (e) { const had = t; t += dt / 0.34; if (had < 0.5 && t >= 0.5) { on.k = 1; E.sound('thud'); earth(E, on.x, on.y, 7, 60); const n = all.filter(q => q.k).length / all.length; Z.rough = was * (1 - n); Z.flat = max(Z.flat || 0, n * 0.75); set(g, n); } } dy = on.y - 70 + (t < 0.5 ? 74 * soft(min(1, t * 2)) : 74 - 60 * (t - 0.5) * 2); if (t >= 1) on = null; },
      draw() { bed(E); for (const q of all) if (!q.k && q !== on) for (let i = 0; i < 10; i++) E.letters('·', q.x + cos(i / 10 * TAU + E.t) * 44, q.y + sin(i / 10 * TAU + E.t) * 17, 24, '#ffe29a', 0.8); if (!used) ring(E, dx, dy - h * 0.4, 70, h * 0.56); E.pic('g-tamp', dx, dy - h * 0.4, 112); } });
  };
  V.sign = function (s, E) {
    const Z = E.Z, b = B(E), W = 116, X = 660, Y = b.y - 62, o = { art: 'g-sign', x: 850, y: 250, w: W }; let t = -1; const g = game(), go = () => { if (t < 0) { t = 0; o.fx = o.x; o.fy = o.y; } }, G = grab([o], () => t < 0, go, o => onto(b, o));
    return Object.assign(g, { down: G.down, move: G.move, up: G.up, hot: G.hot, nudge: go, hint: () => t < 0 && { x: o.x, y: o.y, tx: X, ty: Y }, tick(dt) { if (t < 0) { if (!o.held) ease(o, 850, 250, dt); return; } if (t < 1 && (t += dt / 0.5) >= 1) { Z.sign = [X, Y, W]; E.sound('thud'); earth(E, X, b.y - 6, 10, 60); E.puff(X, Y - 20, { g: '♥·', c: '#ffc4d4', n: 7, up: 80 }); set(g, 1); } }, draw() { bed(E); if (t < 1) { const e = t < 0 ? 0 : soft(t); if (t < 0 && !o.held) ring(E, o.x, o.y, 80, 110); E.pic('g-sign', t < 0 ? o.x : lerp(o.fx, X, e), t < 0 ? o.y : lerp(o.fy, Y, e) - sin(e * PI) * 50, W, { id: E.plant.id }, { turn: t < 0 ? 0.08 : 0.08 * (1 - e) }); } } });
  };

  /* ---------- Water ---------- */

  // With the can, until no place is dry
  V.water = function (s, E) {
    const Z = E.Z, b = B(E), all = Z.damp = field(b, 8, 0.7), g = game(), w = 176, h = tall('g-can', w), T = tool(E, g, { art: 'g-can', w, rest: [856, 330, 0], tip: [-w * 0.46, h * -0.26 + 74], turn: -0.42, bound: (x, y) => within(b, x, y, 0.86) }); let n = 0;
    return Object.assign(g, { tool: T, down: T.down, move: T.move, up: T.up, hot: T.hot, nudge() { T.used = true; T.auto = 0.9; }, hint: () => { const q = left(all); return T.k > 0.6 ? { x: T.dx, y: T.dy, tx: q.x, ty: q.y } : T.hint([q.x, q.y]); },
      tick(dt) { if (T.auto > 0 && !T.held) { const q = left(all), a = T.auto; T.go(q.x, q.y, 0.1); T.auto = a; } T.tick(dt); if (T.on() && !g.over) { reach(all, T.dx, T.dy, Z.near ? 130 : 92, dt * 1.9); for (let i = 0; i < 2; i++) if (R() < dt * 44) E.puff(T.dx + (R() - 0.5) * 44, T.dy - 66, { g: "'!'", c: '#b4e4ff', n: 1, up: -120, wide: 14 }); if (R() < dt * 16) E.puff(T.dx, T.dy, { g: '°·', c: '#d8f4ff', n: 1, up: 40, wide: 70 }); if ((n -= dt) <= 0) { n = 0.8; E.sound('water'); } set(g, sum(all)); } if (g.over) { Z.wet = 1; Z.damp = null; } },
      draw() { bed(E); T.draw({ up: 1 }); } });
  };
  // A cloud of tiny drops, wherever she aims: on the earth, or on the leaves
  V.mist = function (s, E) {
    const Z = E.Z, b = B(E), air = !!Z.plant && Z.plant.s > 0, all = air ? leaves(E, 5) : field(b, 6, 0.7), g = game(), w = 126, T = tool(E, g, { art: 'g-spray', w, rest: [858, 330, 0], tip: [-w * 0.5 - 70, -w * 0.4], zone: q => onto(b, q) || air && abs(q.x - 500) < 220 && q.y > -40 && q.y < b.y }), drops = []; let n = 0;
    return Object.assign(g, { tool: T, down: T.down, move: T.move, up: T.up, hot: T.hot, nudge() { T.used = true; T.auto = 0.7; }, hint: () => { const q = left(all); return T.hint([q.x, q.y]); },
      tick(dt) { if (T.auto > 0 && !T.held) { const q = left(all), a = T.auto; T.go(q.x, q.y, 0.1); T.auto = a; } T.tick(dt); if (T.on() && !g.over && (n -= dt) <= 0) { n = 0.26; E.sound('puff'); for (let i = 0; i < 12; i++) E.puff(T.dx + (R() - 0.5) * 80, T.dy + (R() - 0.5) * 60, { g: '·°.', c: '#d8f4ff', n: 1, up: 12, wide: 20, soft: 1 }); reach(all, T.dx, T.dy, 105, 0.42); for (let i = 0; i < 3; i++) drops.push([T.dx + (R() - 0.5) * 90, T.dy + (R() - 0.5) * 60, R()]); set(g, sum(all)); } if (g.over && !air) Z.wet = max(Z.wet || 0, 0.7); },
      draw() { bed(E); for (const q of all) if (q.k < 1) E.letters('°', q.x, q.y, 24, '#ffe29a', 0.5 + 0.4 * sin(E.t * 5 + q.x)); for (const [x, y, z] of drops) E.letters(z > 0.6 ? '°' : '·', x, y, 17, '#e8faff', 0.6 + 0.4 * sin(E.t * 4 + z * 9)); T.draw(null, false); } });
  };
  // Dust off the leaves, with a soft cloth
  V.wipe = function (s, E) {
    const all = leaves(E, 5), g = game(), T = tool(E, g, { art: 'g-cloth', w: 118, rest: [858, 360, 0.1], tip: [0, 0], zone: q => abs(q.x - 500) < 230 && q.y > -40 && q.y < 460 }); let n = 0;
    return Object.assign(g, { tool: T, down: T.down, move: T.move, up: T.up, hot: T.hot, nudge() { T.used = true; T.auto = 0.8; }, hint: () => { const q = left(all); return T.k > 0.6 ? { x: q.x - 40, y: q.y, tx: q.x + 50, ty: q.y } : T.hint([q.x, q.y]); },
      tick(dt) { if (T.auto > 0 && !T.held) { const q = left(all), a = T.auto; T.go(q.x + sin(E.t * 16) * 34, q.y + cos(E.t * 13) * 16, 0.1); T.auto = a; } T.tick(dt); if (T.step && !g.over) { const d = min(40, T.step), was = all.filter(q => q.k >= 1).length; reach(all, T.dx, T.dy, 76, d / 150); if ((n += d) > 160) { n = 0; E.sound('cloth'); } if (all.filter(q => q.k >= 1).length > was) { E.sound('tap'); E.puff(T.dx, T.dy, { g: '✦*·', c: '#fffbe0', n: 7, up: 60 }); } set(g, sum(all)); } },
      draw() { bed(E); for (const q of all) if (q.k < 1) for (let i = 0; i < 6; i++) E.letters('∴', q.x + cos(i * 2.2) * 26, q.y + sin(i * 2.7) * 17, 16, '#e0ccb0', 0.85 * (1 - q.k)); else E.letters('✦', q.x, q.y, 17, '#fff8d0', 0.5 + 0.5 * sin(E.t * 4 + q.x)); T.draw(); } });
  };

  /* ---------- A visit while it grows ---------- */

  V.weeds = function (s, E) {
    const b = FAR, all = [[-0.72, 0.1], [0.7, 0.2], [-0.3, 0.66], [0.34, 0.7]].map(([u, v], i) => ({ x: 500 + u * b.rx, y: b.y + v * b.ry, k: 0, t: -1, i: i % 3 })), g = game(); let on = null, held = null; const free = () => all.filter(o => o.t < 0);
    const pop = o => { o.t = 0; o.k = 1; E.sound('pop'); earth(E, o.x, o.y, 10, 80); on = held = null; set(g, all.filter(q => q.t >= 0).length / all.length); }, tug = o => { o.k += 0.55; E.sound('leaves'); earth(E, o.x, o.y, 4); if (o.k >= 1) pop(o); };
    return Object.assign(g, { down(q) { const l = free().map(o => [far(q, o.x, o.y - 30), o]).sort((a, c) => a[0] - c[0])[0]; if (!l || l[0] > 80) return false; on = l[1]; held = { y: q.y, far: 0, k: on.k }; return true; }, move(q) { if (!held) return false; const up = max(0, held.y - q.y); held.far = max(held.far, abs(held.y - q.y)); on.k = max(on.k, held.k + up / 110); if (on.k >= 1) pop(on); return true; }, up() { if (held && held.far < 10) tug(on); held = on = null; }, nudge() { const o = free()[0]; if (o) tug(o); }, hot: q => free().some(o => far(q, o.x, o.y - 30) < 60), hint() { const o = free()[0]; return o && { x: o.x, y: o.y - 20, tx: o.x, ty: o.y - 130 }; },
      tick(dt) { for (const o of all) if (o.t >= 0) o.t = min(1, o.t + dt / 0.7); else if (o !== on) o.k = max(0, o.k - dt * 0.15); }, draw() { bed(E); for (const o of all) { const h = o.t < 0 ? min(1, o.k) * 34 : 34 + 160 * soft(o.t); if (o.t < 1) E.pic('g-weed', o.x + (o.t > 0 ? (o.x < 500 ? -1 : 1) * 190 * o.t : 0), o.y - 32 - h, 92, { k: o.i, out: o.k > 0.6 ? 1 : 0 }, { turn: (o === on ? sin(E.t * 24) * 0.12 : 0) + max(0, o.t) * 2, alpha: o.t > 0.7 ? (1 - o.t) / 0.3 : 1 }); } } });
  };
  // A stick beside it, and a ribbon round both of them
  V.stake = function (s, E) {
    const Z = E.Z, b = FAR, h = tall('g-stake', 34), X = 536, o = { art: 'g-stake', x: 840, y: 250, w: 60 }, top = max(60, b.y - 60 - 250 * GROW[Z.plant.s]), tie = [518, max(120, b.y - 150 * GROW[Z.plant.s] - 26)]; let t = -1, held = null, turn = 0, a0 = null, auto = 0, n = 0; const g = game(), go = () => { if (t < 0) { t = 0; o.fx = o.x; o.fy = o.y; } }, up = () => t >= 1; void top;
    const loop = d => { if (g.over) return; turn += d; if ((n += d) > 1.2) { n = 0; E.sound('cloth'); } set(g, 0.4 + 0.6 * min(1, turn / (TAU * 1.6))); if (g.over) { Z.bow = tie; E.sound('twinkle'); E.puff(tie[0], tie[1], { g: '♥✦·', c: '#ffb4c8', n: 12, up: 80 }); } };
    return Object.assign(g, { down(q) { if (!up()) { if (abs(q.x - o.x) > 60 || abs(q.y - o.y) > h * 0.52) return false; held = { x: o.x - q.x, y: o.y - q.y, far: 0, px: q.x, py: q.y }; return true; } if (far(q, tie[0], tie[1]) > 210) return false; held = { far: 0, px: q.x, py: q.y }; a0 = null; return true; },
      move(q) { if (!held) return false; held.far += hypot(q.x - held.px, q.y - held.py); held.px = q.x; held.py = q.y; if (t < 0) { o.x = q.x + held.x; o.y = q.y + held.y; } else if (up() && far(q, tie[0], tie[1]) > 18) { const a = Math.atan2(q.y - tie[1], q.x - tie[0]); if (a0 !== null) { let d = a - a0; d = Math.atan2(sin(d), cos(d)); loop(min(0.6, abs(d))); } a0 = a; } return true; },
      up() { if (held) { if (t < 0) { if (held.far < 10 || abs(o.x - 520) < 150) go(); } else if (held.far < 10) auto = 0.9; } held = null; }, nudge() { if (up()) auto = 0.9; else go(); }, hot: q => up() ? far(q, tie[0], tie[1]) < 160 : abs(q.x - o.x) < 50 && abs(q.y - o.y) < h * 0.5, hint: () => up() ? { x: tie[0], y: tie[1], turn: [tie[0], tie[1], 76, 40] } : t < 0 ? { x: o.x, y: o.y, tx: X, ty: b.y - h * 0.4 } : null,
      tick(dt) { if (t < 0 && !held) ease(o, 840, 250, dt); if (t >= 0 && t < 1 && (t += dt / 0.55) >= 1) { Z.stake = { x: X, y: b.y - h * 0.44, crop: 0.06, turn: 0.02 }; E.sound('thud'); earth(E, X, b.y, 10, 60); E.say('Ahora la cinta: dale la vuelta a los dos.'); set(g, 0.4); } if (auto > 0 && up()) { auto -= dt; loop(dt * 7); } },
      draw() { bed(E); if (t < 1) { const e = t < 0 ? 0 : soft(t); if (t < 0 && !held) ring(E, o.x, o.y, 52, h * 0.52); E.pic('g-stake', t < 0 ? o.x : lerp(o.fx, X, e), t < 0 ? o.y : lerp(o.fy, b.y - h * 0.44, e), 34); } else if (!g.over) { const m = Math.floor(turn / TAU * 16); for (let i = 0; i <= m; i++) { const a = i / 16 * TAU; E.letters('●', tie[0] + cos(a) * 34, tie[1] + sin(a) * 11 + i * 0.3, 11, sin(a) > 0 ? '#ff9ab4' : '#a8385c', 1); } } } });
  };
  V.prune = function (s, E) {
    const Z = E.Z, G0 = GROW[Z.plant.s], all = [[62, 196, -1.1], [140, 188, 1.1], [112, 226, 0.7]].map(([x, y, a]) => { const p = spot(100 + (x - 100) * (0.5 + 0.5 * G0), 250 - (250 - y) * max(0.4, G0)); return { x: p[0], y: p[1], a, t: -1 }; }), g = game(), h = tall('g-shears', 108), T = tool(E, g, { art: 'g-shears', w: 108, rest: [860, 320, 0.2], tip: [0, -h * 0.42], zone: q => abs(q.x - 500) < 230 && q.y > -20 && q.y < 500 }); let shut = 0; const next = () => all.find(o => o.t < 0);
    return Object.assign(g, { tool: T, down(q) { const ok = T.down(q); if (ok && !T.hit(q)) { const o = all.filter(o => o.t < 0).sort((a, c) => far(q, a.x, a.y) - far(q, c.x, c.y))[0]; if (o && far(q, o.x, o.y) < 90) { T.tx = o.x; T.ty = o.y; } } return ok; }, move: T.move, up: T.up, hot: T.hot, nudge() { const o = next(); if (o) T.go(o.x, o.y, 0.7); }, hint: () => { const o = next(); return o && T.hint([o.x, o.y]); },
      tick(dt) { if (T.auto > 0 && !T.held) { const o = next(), a = T.auto; if (o) { T.go(o.x, o.y, 0.1); T.auto = a; } } T.tick(dt); shut = max(0, shut - dt * 4); if (T.on()) for (const o of all) if (o.t < 0 && hypot(T.dx - o.x, T.dy - o.y) < 38) { o.t = 0; shut = 1; E.sound('snip'); set(g, all.filter(o => o.t >= 0).length / all.length); break; } for (const o of all) if (o.t >= 0 && o.t < 1) o.t = min(1, o.t + dt / 0.9); },
      draw() { bed(E); for (const o of all) if (o.t < 1) { const k = max(0, o.t); E.pic('g-dry', o.x + (o.a < 0 ? -26 : 26) + sin(k * 9) * 26, o.y - 14 + k * k * 260, 82, null, { turn: o.a + sin(k * 7) * 0.6, alpha: k > 0.75 ? (1 - k) * 4 : 1 }); if (o.t < 0) E.letters('·', o.x, o.y, 34, '#ffe29a', 0.6 + 0.4 * sin(E.t * 6)); } T.draw({ shut: shut > 0.4 ? 1 : 0 }); } });
  };
  // Somebody lives here. She carries them to a leaf of their own
  V.guest = function (s, E) {
    const b = FAR, k = s.who || one(['caracol', 'mariquita', 'oruga']), H = [156, 330], n = k === 'mariquita' ? 2 : 1, all = Array.from({ length: n }, (_, i) => ({ art: 'g-guest', x: 500, y: b.y - 8, w: k === 'caracol' ? 112 : k === 'oruga' ? 104 : 74, t: -1, a: i * 2.6 + 0.6 })), g = game(); let said = 0;
    const go = o => { if (o.t < 0) { o.t = 0; o.fx = o.x; o.fy = o.y; } }, G = grab(all, o => o.t < 0, go, o => far(o, H[0], H[1]) < 170);
    return Object.assign(g, { down(q) { const ok = G.down(q); if (ok && !said) { said = 1; E.sound('squeak'); } return ok; }, move: G.move, up: G.up, hot: G.hot, nudge() { const o = all.find(o => o.t < 0); if (o) go(o); }, hint() { const o = all.find(o => o.t < 0 && !o.held); return o && { x: o.x, y: o.y, tx: H[0], ty: H[1] - 20 }; },
      tick(dt) { for (const o of all) if (o.t < 0) { if (!o.held) { o.a += dt * (k === 'caracol' ? 0.16 : 0.34); ease(o, 500 + cos(o.a) * b.rx * 0.98, b.y + sin(o.a) * b.ry * 0.94 - 20, dt * 0.4); o.f = sin(o.a) > 0 ? 1 : 0; } } else if (o.t < 1 && (o.t += dt / 0.7) >= 1) { E.sound('tap'); E.puff(H[0], H[1] - 40, { g: '♥·', c: '#ffc4d4', n: 8, up: 70 }); set(g, all.filter(o => o.t >= 1).length / n); } },
      draw() { E.pic('g-home', H[0], H[1], 214); bed(E); all.forEach((o, i) => { const e = o.t < 0 ? 0 : soft(min(1, o.t)), x = o.t < 0 ? o.x : lerp(o.fx, H[0] + (i ? 44 : -14), e), y = o.t < 0 ? o.y : lerp(o.fy, H[1] - 34 - i * 8, e) - sin(e * PI) * 70; E.pic('g-guest', x, y + sin(E.t * 5 + i) * 1.6, o.w * (o.held ? 1.12 : 1), { k, s: k === 'oruga' ? Math.floor(E.t * 3) % 4 : 0 }, { flip: o.f && !o.held && o.t < 0 ? 1 : 0, turn: o.held ? sin(E.t * 12) * 0.08 : 0 }); }); } });
  };
  // The light comes from one side, so the pot has to be turned now and then
  V.sun = function (s, E) {
    const Z = E.Z, b = FAR, need = 520, g = game(); let held = null, go = 0, n = 0, auto = 0; Z.lean = 0.2; const run = d => { if (g.over) return; go += d; if ((n += d) > 70) { n = 0; E.sound('tock'); } const k = min(1, go / need); Z.turn = Math.floor(k * 7.9) % 8; Z.lean = 0.2 * (1 - soft(k)); set(g, k); if (g.over) { Z.turn = 0; Z.lean = 0; E.puff(500, 180, { g: '✦*·', c: '#ffe9a0', n: 18, up: 90, wide: 200 }); } };
    return Object.assign(g, { down(q) { if (abs(q.x - 500) > 240 || q.y < 60) return false; held = { x: q.x, far: 0 }; return true; }, move(q) { if (!held) return false; const d = abs(q.x - held.x); held.x = q.x; held.far += d; run(d); return true; }, up() { if (held && held.far < 10) auto = 0.7; held = null; }, nudge() { auto = 0.7; }, hot: q => abs(q.x - 500) < 210 && q.y > 100, hint: () => ({ x: 380, y: b.y + 60, tx: 620, ty: b.y + 60 }), tick(dt) { if (auto > 0) { auto -= dt; run(dt * 300); } },
      draw() { const c = E.c; for (let i = 0; i < 5; i++) for (let j = 0; j < 17; j++) { const u = j / 16, x = lerp(70 + i * 46, 360 + i * 74, u), y = lerp(-30, b.y - 10, u); E.letters(j + Math.floor(E.t * 5) & 1 ? '·' : '\\', x, y, 21, '#ffe9a0', 0.34 + 0.34 * g.p + 0.12 * sin(E.t * 2 + i + j)); } void c; bed(E); if (!g.over) { E.letters('‹', 300, b.y + 86, 44, '#ffe29a', 0.6 + 0.4 * sin(E.t * 5)); E.letters('›', 700, b.y + 86, 44, '#ffe29a', 0.6 + 0.4 * sin(E.t * 5)); } } });
  };
  // From flower to flower with a fine brush, as the bees do it
  V.pollen = function (s, E) {
    const Z = E.Z, id = E.plant.id, own = X.spots(id), real = Z.plant.s === 3 && (id === 'fresas' || id === 'calabaza'), g1 = GROW[Z.plant.s], l = own.map(([x, y]) => { const p = spot(100 + (x - 100) * (0.4 + 0.6 * g1), 250 - (250 - y) * g1); return { x: p[0], y: p[1], k: 0 }; }).slice(0, 4), extra = l.length < 3; if (extra) l.unshift({ x: 176, y: 300, k: 0, alone: 1 }); const g = game(), h = tall('g-brush', 48), T = tool(E, g, { art: 'g-brush', w: 48, rest: [860, 320, 0.3], tip: [0, h * 0.46], turn: 0.4, zone: q => l.some(o => far(q, o.x, o.y) < 90) || abs(q.x - 500) < 200 && q.y > 0 && q.y < 460 }), bee = { t: 0 }; let full = 0; const next = () => l.find(o => !o.k);
    return Object.assign(g, { tool: T, down: T.down, move: T.move, up: T.up, hot: T.hot, nudge() { const o = next(); if (o) T.go(o.x, o.y, 0.6); }, hint: () => { const o = next(); return o && T.hint([o.x, o.y]); },
      tick(dt) { bee.t += dt; if (T.auto > 0 && !T.held) { const o = next(), a = T.auto; if (o) { T.go(o.x, o.y, 0.1); T.auto = a; } } T.tick(dt); if (T.on()) for (const o of l) if (!o.k && hypot(T.dx - o.x, T.dy - o.y) < 40) { if (!full) { full = 1; E.sound('tap'); E.say('Ya tiene polvito amarillo. Ahora llévalo a las otras.'); } else E.sound('twinkle'); o.k = 1; E.puff(o.x, o.y, { g: '·•*', c: '#ffe27a', n: 12, up: 60 }); set(g, l.filter(o => o.k).length / l.length); } },
      draw() { if (extra) E.pic('dish2', 176, 326, 160); bed(E); for (const o of l) { if (o.alone || !real) E.pic('g-bloom', o.x, o.y, o.alone ? 86 : 50, { c: id === 'aji' ? '#fff4ea' : '#ffd84a', full: o.k ? 1 : 0 }); if (!o.k) for (let i = 0; i < 8; i++) E.letters('·', o.x + cos(i / 8 * TAU + E.t) * 34, o.y + sin(i / 8 * TAU + E.t) * 30, 24, '#ffe29a', 0.8); } const a = bee.t * 0.8, o = l[Math.floor(bee.t / 3) % l.length]; E.pic('g-guest', o.x + cos(a * 3) * 70, o.y - 60 + sin(a * 5) * 20, 52, { k: 'abeja' }, { flip: sin(a * 3) > 0 ? 1 : 0 }); T.draw({ full }); } });
  };
  // Earth up to its foot, from both sides
  V.hill = function (s, E) {
    const Z = E.Z, b = FAR, all = [[330, 470], [670, 470], [250, 420], [750, 420]].map(([x, y], i) => ({ art: 'g-mud', x, y, hx: x, hy: y, w: 104, t: -1, i })), g = game(), from = Z.hill || 0; let n = 0; const go = o => { o.t = 0; o.fx = o.x; o.fy = o.y; }, G = grab(all, o => o.t < 0, go, o => abs(o.x - 500) < 120);
    return Object.assign(g, { down: G.down, move: G.move, up: G.up, hot: G.hot, nudge() { const o = all.find(o => o.t < 0); if (o) go(o); }, hint() { const o = all.find(o => o.t < 0 && !o.held); return o && { x: o.x, y: o.y, tx: 500, ty: b.y }; }, tick(dt) { for (const o of all) if (o.t < 0) { if (!o.held) ease(o, o.hx, o.hy, dt); } else if (o.t < 1 && (o.t += dt / 0.4) >= 1) { n++; Z.hill = max(from, n / all.length); E.sound('step'); earth(E, 500, b.y, 9, 60); set(g, n / all.length); } }, draw() { bed(E); for (const o of all) if (o.t < 1) { const e = o.t < 0 ? 0 : soft(o.t); E.pic('g-mud', o.t < 0 ? o.x : lerp(o.fx, 500, e), o.t < 0 ? o.y : lerp(o.fy, b.y, e) - sin(e * PI) * 30, o.w * (1 - 0.3 * e), { k: o.i }); } } });
  };
  // A bed of straw, so that nothing lies on wet earth
  const STRAW = [[-0.62, 0.1], [0.62, 0.1], [0, 0.72]];
  V.straw = function (s, E) {
    const Z = E.Z, b = FAR, all = STRAW.map(([u, v], i) => ({ art: 'g-straw', x: 150 + i * 8, y: 270 + i * 54, hx: 150 + i * 8, hy: 270 + i * 54, w: 170, t: -1, i, tx: 500 + u * b.rx, ty: b.y + v * b.ry })), g = game(); Z.straw = []; const go = o => { o.t = 0; o.fx = o.x; o.fy = o.y; }, G = grab(all, o => o.t < 0, go, o => onto(b, o));
    return Object.assign(g, { down: G.down, move: G.move, up: G.up, hot: G.hot, nudge() { const o = all.find(o => o.t < 0); if (o) go(o); }, hint() { const o = all.find(o => o.t < 0 && !o.held); return o && { x: o.x, y: o.y, tx: o.tx, ty: o.ty }; }, tick(dt) { for (const o of all) if (o.t < 0) { if (!o.held) ease(o, o.hx, o.hy, dt); } else if (o.t < 1 && (o.t += dt / 0.45) >= 1) { Z.straw.push([o.tx, o.ty, o.i]); E.sound('leaves'); E.puff(o.tx, o.ty, { g: "'·", c: '#f0d078', n: 8, up: 50 }); set(g, Z.straw.length / all.length); } }, draw() { bed(E); for (const o of all) if (o.t < 1) { const e = o.t < 0 ? 0 : soft(o.t); E.pic('g-straw', o.t < 0 ? o.x : lerp(o.fx, o.tx, e), o.t < 0 ? o.y : lerp(o.fy, o.ty, e) - sin(e * PI) * 60, lerp(o.w, 128, e), { k: o.i }); } } });
  };
  // They say it helps
  V.talk = function (s, E) {
    const Z = E.Z, g = game(); let asked = false, t = -1; const tell = i => { if (t >= 0) return; t = 0; const w = D.words.tell[i]; E.ask(one(D.words.told), null, 'laugh'); E.sound('twinkle'); void w; Z.shake = 1; E.puff(500, FAR.y - 80 - 200 * GROW[Z.plant.s], { g: '♥·♥', c: '#ffb4c8', n: 16, up: 110, wide: 140 }); };
    return Object.assign(g, { nudge: () => tell(0), tick(dt) { if (!asked) { asked = true; const l = D.words.tell.map((x, i) => [x, i]).sort(() => R() - 0.5).slice(0, 3); E.ask(D.words.talk, l.map(([x, i]) => [x, () => tell(i)])); } if (t >= 0) { t += dt / 1.8; Z.shake = max(0, 1 - t * 1.4); set(g, t); if (g.over) Z.shake = 0; } }, draw() { bed(E); } });
  };

  /* ---------- What is ready ---------- */

  const holdsAt = (E, i) => { const [x, y, r] = X.spots(E.plant.id)[i], p = spot(x, y); return { x: p[0], y: p[1], r: r * U, i }; }, open = E => X.spots(E.plant.id).map((_, i) => holdsAt(E, i)).filter(o => !(E.Z.plant.m >> o.i & 1));
  // Off it goes: into the basket
  const flying = (E, o, w) => { (E.Z.fly = E.Z.fly || []).push({ x: o.x, y: o.y, w: w || 92, t: 0 }); };
  N.fly = (E, dt) => { for (const f of E.Z.fly || []) f.t = min(1, f.t + dt / 0.75); if (E.Z.fly) E.Z.fly = E.Z.fly.filter(f => f.t < 1); }; N.flown = E => { E.pic('g-basket', 150, 330, 190, { l: E.basket() }); }; N.air = E => { for (const f of E.Z.fly || []) { const e = soft(f.t); E.pic('g-crop', lerp(f.x, 150, e), lerp(f.y, 300, e) - sin(e * PI) * 110, lerp(f.w, 70, e), { id: E.plant.id, r: E.Z.plant.r }, { turn: -e * 1.2 }); } };
  V.cut = function (s, E) {
    const g = game(), h = tall('g-shears', 112), low = X.pull(E.plant.id), all = open(E).map(o => ({ o, x: low ? 500 : lerp(o.x, 500, 0.12), y: low ? FAR.y - 26 : min(FAR.y - 20, o.y + o.r * 1.05 + 14), done: 0 })), n = all.length || 1, T = tool(E, g, { art: 'g-shears', w: 112, rest: [862, 320, 0.2], tip: [0, -h * 0.42], turn: -0.5, zone: q => abs(q.x - 500) < 230 && q.y > -40 && q.y < 480 }); let shut = 0, aim = null; const next = () => all.find(o => !o.done);
    const snip = o => { o.done = 1; shut = 1; E.sound('snip'); if (!s.keep) { const f = E.take(o.o.i); flying(E, o.o, 108); void f; } E.puff(o.x, o.y, { g: "'·", c: '#9ccb72', n: 6 }); set(g, all.filter(o => o.done).length / n); };
    return Object.assign(g, { tool: T, down(q) { const own = T.hit(q), ok = T.down(q); aim = null; if (ok && !own) { const o = all.filter(o => !o.done).map(o => [min(far(q, o.x, o.y), far(q, o.o.x, o.o.y)), o]).sort((a, c) => a[0] - c[0])[0]; if (o && o[0] < 80) { aim = o[1]; T.gx = aim.x - q.x; T.gy = aim.y - q.y; T.x = aim.x; T.y = aim.y; } } return ok; }, move: T.move, up() { T.up(); if (aim && !aim.done) T.go(aim.x, aim.y, 0.5); }, hot: T.hot, nudge() { const o = next(); if (o) { aim = o; T.go(o.x, o.y, 0.6); } }, hint: () => { const o = next(); return o && T.hint([o.x, o.y]); },
      tick(dt) { if (T.auto > 0 && !T.held) { const o = aim && !aim.done ? aim : next(), a = T.auto; if (o) { T.go(o.x, o.y, 0.1); T.auto = a; } } T.tick(dt); shut = max(0, shut - dt * 4); if (T.on() && shut < 0.1) { const o = all.find(o => !o.done && hypot(T.dx - o.x, T.dy - o.y) < 30); if (o) snip(o); } },
      draw() { bed(E); for (const o of all) if (!o.done) { for (let i = -1; i < 2; i++) E.letters('-', o.x + i * 15, o.y, 26, '#ffe29a', 0.6 + 0.4 * sin(E.t * 6)); } T.draw({ shut: shut > 0.4 ? 1 : 0 }); } });
  };
  // A fruit gives when it is pulled a little further than it likes
  V.twist = function (s, E) {
    const g = game(), all = open(E), n = all.length || 1, id = E.plant.id, L = 92; let on = null, held = null, dx = 0, dy = 0, tug = 0, got = 0; const free = () => all.filter(o => !o.done);
    const off = o => { o.done = 1; got++; const w = { x: o.x + dx, y: o.y + dy }; E.take(o.i); flying(E, w, 84); E.sound('pop'); E.puff(o.x, o.y, { g: "'·", c: '#9ccb72', n: 7 }); on = held = null; dx = dy = 0; E.Z.push = 0; set(g, got / n); }, click = o => { o.c = (o.c || 0) + 1; tug = 1; on = o; E.sound('leaves'); if (o.c >= 2) off(o); };
    return Object.assign(g, { down(q) { const o = free().map(o => [far(q, o.x, o.y), o]).sort((a, c) => a[0] - c[0])[0]; if (!o || o[0] > o[1].r + 30) return false; on = o[1]; held = { x: q.x, y: q.y, far: 0 }; dx = dy = 0; return true; }, move(q) { if (!held) return false; dx = q.x - held.x; dy = q.y - held.y; const d = hypot(dx, dy); held.far = max(held.far, d); if (d > L) off(on); return true; }, up() { if (held && held.far < 10) click(on); else if (held) E.sound('leaves'); held = null; }, nudge() { const o = free()[0]; if (o) click(o); }, hot: q => free().some(o => far(q, o.x, o.y) < o.r + 16), hint() { const o = free()[0]; return o && { x: o.x, y: o.y, tx: o.x + (o.x < 500 ? -90 : 90), ty: o.y + 50 }; },
      tick(dt) { tug = max(0, tug - dt * 3); if (!held) { dx *= max(0, 1 - dt * 12); dy *= max(0, 1 - dt * 12); } E.Z.push = dx * 0.14; E.Z.shake = tug; },
      draw() { const m = E.Z.plant.m; if (on && !on.done) E.Z.plant.m |= 1 << on.i; bed(E); E.Z.plant.m = m; for (const o of free()) { if (o === on) { const c = E.c, k = 0.55; c.strokeStyle = '#4f8f48'; c.lineWidth = 5; c.beginPath(); c.moveTo(o.x, o.y - o.r); c.quadraticCurveTo(o.x + dx * 0.3, o.y - o.r + dy * 0.2, o.x + dx * k, o.y - o.r * 0.7 + dy * k); c.stroke(); E.pic('g-crop', o.x + dx * k, o.y + dy * k, o.r * (id === 'maiz' ? 2.6 : 2.2), { id, r: E.Z.plant.r }, { turn: sin(E.t * 20) * 0.14 * tug + dx * 0.004 }); } else E.letters('✦', o.x + o.r * 0.6, o.y - o.r * 0.7, 18 + 5 * sin(E.t * 4 + o.i), '#fff2b8', 0.8); } } });
  };
  // Up with it, out of the earth
  V.haul = function (s, E) {
    const g = game(), all = open(E), n = all.length || 1; let on = null, held = null, k = 0, got = 0, wob = 0; const free = () => all.filter(o => !o.done), out = o => { o.done = 1; got++; const w = { x: o.x, y: o.y - 90 }; E.take(o.i); flying(E, w, 112); E.sound('plop'); earth(E, o.x, o.y, 18, 130); on = held = null; k = 0; E.Z.push = 0; set(g, got / n); if (!g.over) E.say(one(D.words.tug)); };
    const click = o => { if (on !== o) k = 0; on = o; k += 0.36; wob = 1; E.sound('leaves'); earth(E, o.x, o.y, 5); if (k >= 1) out(o); };
    return Object.assign(g, { down(q) { const o = free().map(o => [hypot(q.x - o.x, max(0, q.y - o.y - 40, o.y - 150 - q.y)), o]).sort((a, c) => a[0] - c[0])[0]; if (!o || o[0] > 70) return false; if (on !== o[1]) k = 0; on = o[1]; held = { y: q.y, k, far: 0, s: 0 }; return true; }, move(q) { if (!held) return false; const up = max(0, held.y - q.y), was = k; held.far = max(held.far, abs(q.y - held.y)); k = held.k + up / 170; if (Math.floor(k * 5) > Math.floor(was * 5)) { E.sound('leaves'); earth(E, on.x, on.y, 5, 70); wob = 1; } if (k >= 1) out(on); return true; }, up() { if (held && held.far < 10) click(on); held = null; }, nudge() { const o = on && !on.done ? on : free()[0]; if (o) click(o); }, hot: q => free().some(o => abs(q.x - o.x) < 50 && q.y > o.y - 150 && q.y < o.y + 40), hint() { const o = free()[0]; return o && { x: o.x, y: o.y - 40, tx: o.x, ty: o.y - 200 }; },
      tick(dt) { wob = max(0, wob - dt * 3); if (!held && k > 0) k = max(0, k - dt * 0.12); E.Z.shake = wob; }, draw() { const m = E.Z.plant.m; bed(E); E.Z.plant.m = m; if (on && k > 0) { E.pic('g-crop', on.x + sin(E.t * 30) * 3 * wob, on.y + 24 - k * 60, 104, { id: E.plant.id, r: E.Z.plant.r }, { crop: 0.5 * (1 - k) }); E.pic('g-mound', on.x, on.y + 20, 120); for (let i = 0; i < 8; i++) E.letters('▪', on.x - 42 + i * 12, on.y + 54, 13, i / 8 < k ? '#ffe29a' : '#6a4028', 1); } else for (const o of free()) E.letters('✦', o.x + 26, o.y - 40, 18 + 5 * sin(E.t * 4 + o.i), '#fff2b8', 0.8); } });
  };
  // Into the bucket and out again, clean
  V.wash = function (s, E) {
    const n = min(4, X.pieces(E.plant.id)), root = X.pull(E.plant.id), BX = 560, BY = 330, all = Array.from({ length: n }, (_, i) => { const x = 330 + (i & 1) * 16, y = 150 + i * 96 - (n - 1) * 4; return { art: 'g-crop', x, y, hx: x, hy: y, w: 110, t: -1 }; }), g = game(); let k = 0; const go = o => { o.t = 0; o.fx = o.x; o.fy = o.y; }, G = grab(all, o => o.t < 0, go, o => abs(o.x - BX) < 170 && o.y > 120);
    return Object.assign(g, { down: G.down, move: G.move, up: G.up, hot: G.hot, nudge() { const o = all.find(o => o.t < 0); if (o) go(o); }, hint() { const o = all.find(o => o.t < 0 && !o.held); return o && { x: o.x, y: o.y, tx: BX, ty: BY - 70 }; },
      tick(dt) { for (const o of all) if (o.t < 0) { if (!o.held) ease(o, o.hx, o.hy, dt); } else if (o.t < 1) { const was = o.t; o.t = min(1, o.t + dt / 1.3); if (was < 0.28 && o.t >= 0.28) { E.sound('splash'); E.puff(BX, BY - 80, { g: "°'·o", c: '#c8f0ff', n: 18, up: 150, wide: 160 }); } if (o.t >= 1) { k++; E.puff(840, 300, { g: '✦*·', c: '#fffbe0', n: 8, up: 60 }); E.sound('tap'); set(g, k / n); } } },
      draw() { E.pic('g-cloth', 840, 330, 210); all.forEach((o, i) => { if (o.t >= 1) E.pic('g-crop', 800 + (i & 1) * 74, 290 + (i >> 1) * 56, 92, { id: E.plant.id, r: E.Z.plant.r }); }); const look = { id: E.plant.id, r: E.Z.plant.r }, mud = o => { if (root) E.pic('g-mud', o.x, o.y + 16, 74, { k: 1 }, { alpha: 0.75 }); }; for (const o of all) if (o.t < 0) { E.pic('g-crop', o.x, o.y, o.w * (o.held ? 1.06 : 1), look); mud(o); } E.pic('g-bucket', BX, BY + 20, 330, { mud: root && k > 0 ? 1 : 0 }); for (const o of all) if (o.t >= 0 && o.t < 1) { const a = min(1, o.t / 0.28), z = clamp((o.t - 0.72) / 0.28, 0, 1); if (o.t < 0.28) { E.pic('g-crop', lerp(o.fx, BX, soft(a)), lerp(o.fy, BY - 66, a * a) - sin(a * PI) * 70, o.w, look); } else if (o.t < 0.72) E.pic('g-crop', BX + sin(E.t * 16) * 46, BY - 74, o.w, look, { crop: 0.42, turn: sin(E.t * 16) * 0.2 }); else E.pic('g-crop', lerp(BX, 820, soft(z)), lerp(BY - 66, 300, z) - sin(z * PI) * 110, lerp(o.w, 92, z), look); } } });
  };
  V.knock = function (s, E) {
    const o = holdsAt(E, 0), g = game(), L = []; let k = 0, w = 0; const hit = () => { if (g.over) return; k++; w = 1; E.sound(k < 3 ? 'tock' : 'thud'); L.push({ x: o.x + (R() - 0.5) * 120, y: o.y - 90, t: 0, w: k < 3 ? 'toc' : '¡TUM!' }); set(g, k / 3); };
    return Object.assign(g, { down(q) { if (far(q, o.x, o.y) > o.r + 40) return false; hit(); return true; }, nudge: hit, hot: q => far(q, o.x, o.y) < o.r + 20, hint: () => ({ x: o.x, y: o.y }), tick(dt) { w = max(0, w - dt * 4); E.Z.shake = w; for (const l of L) l.t += dt; }, draw() { bed(E); for (const l of L) if (l.t < 1) E.letters(l.w, l.x, l.y - l.t * 60, 34, '#fff2b8', 1 - l.t); } });
  };
  // With both arms: hold on until it is up
  V.lift = function (s, E) {
    const Z = E.Z, o = holdsAt(E, 0), g = game(); let k = 0, held = false, auto = 0, done = 0, n = 0, since = 0; if (Z.plant.m & 1) set(g, 1);
    return Object.assign(g, { down(q) { if (done || far(q, o.x, o.y - k * 150) > o.r + 70) return false; held = true; since = 0; return true; }, up() { if (held && since < 0.3) auto = 0.5; held = false; }, nudge() { auto = 0.5; }, hot: q => far(q, o.x, o.y - k * 150) < o.r + 40, hint: () => ({ x: o.x, y: o.y - k * 150, hold: 1 }), tick(dt) { since += dt; if (done || g.over) return; const on = held || auto > 0; auto = max(0, auto - dt); k = clamp(k + (on ? dt / 1.3 : -dt * 0.25), 0, 1); if (on && (n -= dt) <= 0) { n = 0.35; E.sound('step'); earth(E, o.x, o.y + 40, 4); } set(g, min(0.99, k)); if (k >= 1) { done = 1; E.take(0); flying(E, { x: o.x, y: o.y - 150 }, 170); E.sound('thud'); earth(E, o.x, o.y + 40, 20, 130); set(g, 1); } },
      draw() { const m = Z.plant.m; if (!done) Z.plant.m |= 1; bed(E); Z.plant.m = m; if (!done) { const a = k > 0 && k < 1 ? sin(E.t * 34) * 0.02 : 0; E.pic('g-crop', o.x, o.y - k * 150, o.r * 2.5, { id: E.plant.id, r: Z.plant.r }, { turn: a }); for (let i = 0; i < 10; i++) E.letters('▪', o.x - 54 + i * 12, o.y + 98, 14, i / 10 < k ? '#ffe29a' : '#6a4028', 1); } } });
  };
  // Corn has to be undressed: a leaf at a time, downwards
  V.husk = function (s, E) {
    const g = game(), all = [-1, 1, 0].map((d, i) => ({ d, i, k: 0, t: -1 })), Y = 300; let on = null, held = null; const free = () => all.filter(o => o.t < 0), pull = (o, d) => { o.k = min(1, o.k + d); if (o.k >= 1) { o.t = 0; E.sound('leaves'); E.puff(500 + o.d * 60, 420, { g: "'·", c: '#c8e084', n: 9 }); on = held = null; set(g, all.filter(q => q.t >= 0).length / 3); } };
    return Object.assign(g, { down(q) { if (abs(q.x - 500) > 190 || q.y < 60 || q.y > 540) return false; const l = free(); on = l.sort((a, c) => abs(q.x - 500 - a.d * 80) - abs(q.x - 500 - c.d * 80))[0]; if (!on) return false; held = { y: q.y, far: 0, k: on.k }; return true; }, move(q) { if (!held) return false; const d = max(0, q.y - held.y); held.far = max(held.far, abs(q.y - held.y)); if (on && held.k + d / 190 > on.k) pull(on, held.k + d / 190 - on.k); return true; }, up() { if (held && held.far < 10 && on) pull(on, 0.55); held = null; }, nudge() { const o = free()[0]; if (o) pull(o, 0.55); }, hot: q => abs(q.x - 500) < 150 && q.y > 90 && q.y < 520, hint() { const o = free()[0]; return o && { x: 500 + o.d * 70, y: 190, tx: 500 + o.d * 110, ty: 420 }; }, tick(dt) { for (const o of all) if (o.t >= 0) o.t = min(1, o.t + dt * 2); },
      draw() { E.pic('dish2', 500, 440, 420); E.pic('g-corn', 500, Y, 230, { r: E.Z.plant.r }); for (const o of all.slice().sort((a, c) => c.i - a.i)) if (o.t < 1) E.pic('g-husk', 500 + o.d * (52 + o.k * 80), Y + 12 + o.k * 90 + max(0, o.t) * 120, 176, { d: o.d }, { turn: o.d * (0.08 + o.k * 1.3) + (o.d ? 0 : o.k * 0.4), alpha: 1 - max(0, o.t) }); } });
  };
  A.define('g-corn', 150, 280, (c, o, b) => { const cs = o.r ? ['#d84a5c', '#f7c84a', '#7a5cc0', '#4aa0b8', '#f7f0d8'] : ['#f7c83a', '#ffdf70', '#eab02a']; b.path([[34, 250], [10, 90, 75, 8], [140, 90, 116, 250], [75, 272, 34, 250]], '#d89a20'); for (let y = 0; y < 17; y++) { const v = y / 16, w = 47 * Math.sqrt(max(0.05, 1 - Math.pow(1 - v, 2.4))) * (1 - max(0, v - 0.7) * 0.4); for (let x = 0; x < 6; x++) b.ball(75 + (x - 2.5) / 2.5 * w, 22 + v * 222, 9 * (0.5 + 0.5 * w / 47), 7.4, [mix(cs[(x * 3 + y * 5 + x * y) % cs.length], '#5a3010', 0.4), cs[(x * 3 + y * 5 + x * y) % cs.length], '#fff8d0']); } }); const mix = A.mix;
  A.define('g-husk', 110, 280, (c, o, b) => { b.path([[55, 276], [4, 160, 55, 6], [106, 160, 55, 276]], b.linear(10, 0, 100, 0, '#d8ec9c', '#8cb850', '#4a7a34')); for (const x of [-24, -8, 8, 24]) b.line([[55, 270], [55 + x * 1.6, 150, 55, 14]], 2, '#4a7a34'); });
  // The bunch, tied
  V.tie = function (s, E) {
    const g = game(), n = max(1, X.pieces(E.plant.id)), T = [500, 436]; let held = null, a0 = null, turn = 0, auto = 0, q0 = 0, done = 0; const loop = d => { if (g.over) return; turn += d; if ((q0 += d) > 1.2) { q0 = 0; E.sound('cloth'); } set(g, min(1, turn / (TAU * 1.7))); if (g.over && !done) { done = 1; E.sound('twinkle'); E.puff(T[0], T[1], { g: '♥✦·', c: '#ffb4c8', n: 16, up: 100 }); } };
    return Object.assign(g, { down(q) { if (far(q, T[0], T[1]) > 240) return false; held = { far: 0, px: q.x, py: q.y }; a0 = null; return true; }, move(q) { if (!held) return false; held.far += hypot(q.x - held.px, q.y - held.py); held.px = q.x; held.py = q.y; if (far(q, T[0], T[1]) > 18) { const a = Math.atan2(q.y - T[1], q.x - T[0]); if (a0 !== null) { let d = a - a0; d = Math.atan2(sin(d), cos(d)); loop(min(0.6, abs(d))); } a0 = a; } return true; }, up() { if (held && held.far < 10) auto = 0.9; held = null; }, nudge() { auto = 0.9; }, hot: q => far(q, T[0], T[1]) < 190, hint: () => ({ x: T[0], y: T[1], turn: [T[0], T[1], 90, 46] }), tick(dt) { if (auto > 0) { auto -= dt; loop(dt * 7); } },
      draw() { for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, a = k * min(0.62, 1.7 / n), l = n > 2 && !(i & 1) ? 96 : 124; E.pic('g-crop', T[0] + sin(a) * l, T[1] + 14 - cos(a) * l, 252, { id: E.plant.id, r: E.Z.plant.r }, { turn: a }); } const m = Math.floor(min(1, turn / (TAU * 1.7)) * 27); for (let i = 0; i <= m && turn > 0; i++) { const a = i / 16 * TAU; E.letters('●', T[0] + cos(a) * 32, T[1] + sin(a) * 10 + i * 0.5, 13, sin(a) > 0 ? '#ff9ab4' : '#a8385c', 1); } if (g.over) E.pic('g-bow', T[0], T[1] + 8, 120); } });
  };

  /* ---------- Which steps, for whom ---------- */

  const W = D.steps, st = (v, k, o) => Object.assign({ v }, W[k] || {}, o), HOW = { scatter: 'margarita amapola lavanda hierbabuena lechuga nomeolvides', row: 'rabano zanahoria', bulb: 'tulipan lirio papa peonia', young: 'rosa hortensia fresas orquidea' }, SEEDS = { girasol: 1, calabaza: 2, sandia: 2, maiz: 4, tulipan: 3, papa: 2, peonia: 1, lirio: 2 };
  const how = N.how = p => Object.keys(HOW).find(k => HOW[k].split(' ').includes(p.id)) || 'holes', n = p => SEEDS[p.id] || 3;
  N.sowing = function (p) {
    const h = how(p), bark = p.id === 'orquidea', end = [st('water', bark ? 'soak' : 'water1'), st('sign', 'sign')], fill = st('fill', bark ? 'bark' : 'fill', { n: h === 'bulb' ? 2 : 3, to: 1 }), food = [st('feed', 'feed'), st('rub', 'mix', { fx: 'mix', tool: 'fork', need: 1500 })];
    if (h === 'scatter') return [fill, ...food, st('rub', 'level', { fx: 'level', tool: 'rake', need: 1100 }), st('scatter', 'scatter'), st('sieve', 'sieve'), st('mist', 'mist1'), end[1]];
    if (h === 'row') return [fill, ...food, st('furrow', 'furrow'), st('drop', 'drop'), st('rub', 'close', { fx: 'close', tool: 'rake' }), st('pat', 'pat'), ...end];
    if (h === 'bulb') return [fill, ...food, st('poke', 'poke2', { n: n(p) }), st('bulb', p.id === 'papa' ? 'papa' : 'bulb'), st('rub', 'close', { fx: 'close', tool: 'rake' }), st('pat', 'pat'), ...end];
    if (h === 'young') return [fill, ...(bark ? [] : food), st('poke', 'big', { n: 1, big: 1 }), st('young', 'young'), st('rub', 'around', { fx: 'close', tool: 'rake' }), ...end];
    return [fill, ...food, st('poke', 'poke', { n: n(p) }), st('drop', 'drop'), st('rub', 'close', { fx: 'close', tool: 'rake' }), st('pat', 'pat'), ...end];
  };
  N.task = (p, s) => D.care[p.id].split(' ')[s];
  N.caring = function (p, s, step, dry) { let v = N.task(p, s); if (step === 4 && v === 'pollen') v = 'wipe'; if (step === 0 && ['wipe', 'prune', 'stake', 'sun', 'pollen'].includes(v)) v = 'talk'; const one = v === 'loosen' ? st('rub', 'loosen', { fx: 'loosen', tool: 'fork', need: 1300 }) : st(v, v); return (dry ? [st('water', 'water')] : []).concat(one); };
  N.harvest = function (p) { const id = p.id; if (id === 'calabaza' || id === 'sandia') return [st('knock', 'knock'), st('cut', 'stem', { keep: 1 }), st('lift', 'lift')]; if (id === 'lechuga') return [st('cut', 'base'), st('wash', 'wash')]; if (id === 'maiz') return [st('twist', 'corn'), st('husk', 'husk')]; if (X.pull(id)) return [st('rub', 'dig', { fx: 'loosen', tool: 'fork', need: 1200 }), st('haul', 'haul'), st('wash', 'wash')]; if (p.sec === 'flores' || id === 'hierbabuena') return [st('cut', 'cut'), st('tie', 'tie')]; return [st('twist', 'twist'), st('wash', 'wash')]; };
  N.make = (s, E) => V[s.v](s, E); N.verbs = V; N.tool = tool; N.far = FAR; N.STRAW = STRAW;
  // Where to touch, when she waits for a while: a trail of small lights
  N.trail = function (E, h, a) {
    const f = E.t * 0.7 % 1; if (h.turn) { const [x, y, rx, ry] = h.turn; for (let i = 0; i < 12; i++) { const g = E.t * 3 - i * 0.19; E.letters(i ? '·' : '*', x + cos(g) * rx, y + sin(g) * ry, i ? 28 : 34, '#ffe29a', a * (1 - i / 12)); } }
    else if (h.tx !== undefined) for (let i = 0; i < 12; i++) { const g = min(1, max(0, f * 1.5 - i * 0.045)); E.letters(i ? '·' : '*', lerp(h.x, h.tx, g), lerp(h.y, h.ty, g) - sin(g * PI) * 46, i ? 28 : 34, '#ffe29a', a * (1 - i / 12) * (f * 1.5 > 1.4 ? 0 : 1)); }
    else for (let i = 0; i < 12; i++) { const g = i / 12 * TAU, r = 30 + 26 * (h.hold ? 1 - f : f); E.letters('·', h.x + cos(g) * r, h.y + sin(g) * r * 0.8, 28, '#ffe29a', a * (h.hold ? 0.9 : 1 - f)); }
  };
  return N;
})();
