/* ========================================
   KITCHEN / MORE STEPS
   What her hands do with a tool and something that lies beside: nothing appears out of nowhere.
   The rules are those of steps.js: by hand, with clicks alone, or with Enter; nothing can go wrong.

     add      what is poured is poured, what is cracked is cracked, and what is cut falls in cut (heap: n)
     chop     the knife points away from her and slices. An avocado gives up its seed first
     knead    fold it over, push it away: rounds of the two
     dress    n things, one after the other, with a tool: { at, n, art, w, from, to, tool, how, src, load, colors, empty }
                how   'rub' to and fro   'hold' keep it there   'press' down on it   'set' one touch
                src   [picture, width, look, 'its name']: where the tool fetches it
     lay      n things that lie beside, each onto its place: { at, n, art, w, from, to, piece: [picture, width, look, 'its name'], grip }
     squirt   sauce in a string along a dotted line: { at, sauces: [[colour, 'its name']], shape: 'zig' 'round', keep }
     grate    cheese up and down the grater: { at, cheese, color, color2, melt }
     juice    lemons, the squeezer and a small glass: { n }
     bake     the door, the tray, the door; and all of it back again
     fold     a roll that grows while it turns, and an empanada whose edge is pressed shut
     dip      down into it by her own hand, and out again
   ======================================== */

(function () {
  const N = KitchenSteps, V = N.verbs, B = N.BASE, A = KitchenArt, { ring, grab, ease, stream, fit, tall, over, soft, label, places, heap, within, inside, onto, SIDES, low, tenth, clock, bx, SOUND } = N.parts, base = N.base, { clamp, lerp } = WOL, TAU = Math.PI * 2, R = Math.random, near = (q, x, y, r) => Math.hypot(q.x - x, q.y - y) < r;
  // One thing on its way to look like another
  const between = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) { const x = (a || {})[n], y = (b || {})[n]; o[n] = typeof y === 'number' ? tenth(lerp(x || 0, y, k)) : y === undefined ? x : k > 0.5 ? y : x; if (o[n] === undefined) delete o[n]; } return o; };
  // Where n things lie: as the recipe says (cols, gx, gy or spots), or evenly
  const spots = (s, b) => { if (s.spots) return s.spots; if (!s.cols) return places(b, s.n); const rows = Math.ceil(s.n / s.cols); return Array.from({ length: s.n }, (_, i) => { const r = i / s.cols | 0, m = Math.min(s.cols, s.n - r * s.cols); return [500 + (i % s.cols - (m - 1) / 2) * (s.gx || 200), b.iy + (r - (rows - 1) / 2) * (s.gy || 130)]; }); };
  const lying = (E, at) => E.Z.items && E.Z.itemsAt === at ? E.Z.items : [];
  // What must be done now, written on the table, with an arrow that moves
  const arrow = (E, x0, y0, x1, y1, text) => { const f = E.t * 0.8 % 1; for (let i = 0; i < 9; i++) { const g = clamp(f * 1.6 - i * 0.07, 0, 1); E.letters(i ? '·' : '*', lerp(x0, x1, g), lerp(y0, y1, g), i ? 30 : 38, '#ffe29a', (1 - i / 9) * (f > 0.85 ? 0 : 1)); } if (text) E.letters(text, 500, 556, 21, '#fff3e4', 1, true); };

  /* ---------- Into the bowl ---------- */

  const POURS = { jug: [-0.48, -0.4], milk: [0, -0.48], bottle: [0, -0.48], vanilla: [0, -0.48], soy: [-0.46, -0.3], can: [-0.4, -0.46], cupful: [-0.36, -0.4], bag: [-0.3, -0.46], sugar: [-0.42, -0.4], salt: [-0.4, -0.2], cocoa: [0, -0.46], 'dip': [-0.42, -0.3], chips: [-0.42, -0.36] }, DRY = { bag: '#fffaf0', sugar: '#ffffff', salt: '#ffffff', cocoa: '#5a2c18', chips: '#5a2c18' };
  V.add = function (s, E) {
    const b = B[s.at], z = E.state(s.at), n = s.what.length, sp = SIDES(n), was = { level: z.level || 0, mix: z.mix || s.mix }, g = { p: 0 }; let got = 0, snd = 0;
    const all = s.what.map(([art, name, o, more], i) => ({ art, name, o: o || undefined, heap: more && more.heap, c: more && more.color, x: sp[i][0], y: sp[i][1], hx: sp[i][0], hy: sp[i][1], w: fit(art, 150, n > 4 ? 92 : 128), t: -1, kind: art === 'egg' ? 'egg' : more && more.heap ? 'heap' : POURS[art] ? 'pour' : 'drop' }));
    const busy = () => all.some(o => o.t >= 0 && !o.gone), LONG = { pour: 1.55, egg: 1.75, heap: 0.95, drop: 0.55 }, go = o => { if (o.t >= 0) return; o.t = 0; o.fx = o.x; o.fy = o.y; }, G = grab(all, o => o.t < 0, go, o => Math.hypot((o.x - 500) / 1.25, o.y - b.iy) < 210);
    const put = (o, k) => { o.in = Math.max(o.in || 0, k); const sum = all.reduce((a, q) => a + (q.in || 0), 0) / n; z.level = lerp(was.level, s.level || 0.5, sum); z.mix = low(was.mix, s.mix, sum); z.rough = s.rough === undefined ? 1 : s.rough; if (sum > 0.3 && s.bits) z.bits = s.bits; g.p = Math.min(0.99, sum); };
    const splash = (x, c, k) => E.puff(x, b.iy - 6, { g: '·∙°', c, n: k || 10, up: 60 }), color = o => o.c || DRY[o.art] || (o.o && o.o.color) || (o.art === 'soy' ? '#4a2010' : o.art === 'vanilla' ? '#6a3418' : '#fffdf8');
    // Where it stands while it pours: its mouth over the bowl
    const pose = o => { const m = POURS[o.art], side = o.hx < 500 ? 1 : -1, w = o.w * 1.12, h = tall(o.art, w), a = (o.kind === 'pour' ? (m[0] ? 1.15 : 2.1) : 0) * -1, mx = m[0] * w, my = m[1] * h, k = soft(clamp((o.t - 0.2) / 0.16, 0, 1)) * (1 - soft(clamp((o.t - 0.78) / 0.14, 0, 1))), q = a * k * -side * (m[0] ? -1 : -1), flip = side > 0 && m[0] ? 1 : 0, ux = (flip ? -mx : mx), r = flip ? -a * k : a * k; void q; const dx = ux * Math.cos(r) - my * Math.sin(r), dy = ux * Math.sin(r) + my * Math.cos(r), X = 500 - side * 26, Y = Math.max(s.at === 'blender' ? 74 : 104, b.iy - b.ry - 78), e = soft(clamp(o.t / 0.24, 0, 1)) * (1 - soft(clamp((o.t - 0.84) / 0.16, 0, 1))); const tx = X - dx * k - side * 60 * (1 - k), ty = Y - dy * k * 0.5; const hx = o.t > 0.5 ? o.hx : o.fx, hy = o.t > 0.5 ? o.hy : o.fy; return { x: lerp(hx, tx, e), y: lerp(hy, ty, e) - Math.sin(e * Math.PI) * 14, w: lerp(o.w, w, e), turn: r, k, mx: lerp(hx, tx, e) + dx, my: lerp(hy, ty, e) - Math.sin(e * Math.PI) * 14 + dy }; };
    return Object.assign(g, {
      down: G.down, move: G.move, up: G.up, hot: G.hot, nudge() { const o = all.find(o => o.t < 0); if (o && !busy()) go(o); }, hint() { const o = all.find(o => o.t < 0 && !o.held); return o && { x: o.x, y: o.y, tx: 500, ty: b.iy }; },
      tick(dt) {
        for (const o of all) {
          if (o.t < 0) { if (!o.held) ease(o, o.hx, o.hy, dt); continue; } if (o.gone) continue; const had = o.t; o.t = Math.min(1, o.t + dt / LONG[o.kind]);
          if (o.kind === 'pour') { if (o.t > 0.36 && o.t < 0.78) { put(o, (o.t - 0.36) / 0.42); if ((snd -= dt) <= 0) { snd = 0.7; E.sound(DRY[o.art] ? 'pen' : 'pour'); } if (R() < dt * 16) splash(500 + (R() - 0.5) * 40, color(o), 1); } }
          else if (o.kind === 'egg') { for (const k of [0.3, 0.44]) if (had < k && o.t >= k) { E.sound('tock'); E.puff(o.ex || 500, b.iy - b.ry - 8, { g: '·,', c: '#ffe9d0', n: 5 }); } if (had < 0.6 && o.t >= 0.6) E.sound('step'); if (had < 0.8 && o.t >= 0.8) { const q = [500 + [-54, 50, 0][(z.yolks || []).length % 3], b.iy + 6, 104]; (z.yolks = z.yolks || []).push(q); put(o, 1); E.sound('plop'); splash(q[0], '#fff6dc', 8); } }
          else if (o.kind === 'heap') { const m = o.heap; for (let i = 0; i < m; i++) { const k = 0.4 + 0.55 * i / m; if (had < k && o.t >= k) { put(o, (i + 1) / m); E.sound('plop'); splash(500 + (i - m / 2) * 18, s.mix, 4); } } }
          else if (o.t >= 1) { put(o, 1); E.sound(SOUND[o.art] || 'plop'); splash(500, s.mix, 14); }
          if (o.t >= 1) { put(o, 1); o.gone = true; if (++got === n) { g.p = 1; g.over = true; } }
        }
      },
      draw() {
        base(E, s.at); const top = [];
        for (const o of all) {
          if (o.t < 0) { if (o.heap) for (let i = 0; i < Math.min(5, o.heap); i++) E.pic(o.art, o.x + [-30, 26, -4, 34, -36][i], o.y + [12, 14, -14, -8, -12][i], fit(o.art, 74, 58), o.o); else E.pic(o.art, o.x, o.y, o.w * (o.held ? 1.06 : 1), o.o); if (!o.held) label(E, o, o.name); continue; }
          if (o.kind === 'pour') { if (o.gone) E.pic(o.art, o.hx, o.hy, o.w, o.o, { alpha: 0.5 }); else top.push(o); continue; } if (o.gone) continue;
          if (o.kind === 'egg') { const ex = o.ex = 500 + (o.hx < 500 ? -1 : 1) * b.rx * 0.1, ey = b.iy - b.ry - 62, k = soft(clamp(o.t / 0.24, 0, 1)); if (o.t < 0.6) { const knock = [0.3, 0.44].reduce((a, q) => Math.max(a, 1 - Math.abs(o.t - q) / 0.05), 0); E.pic('egg', lerp(o.fx, ex, k), lerp(o.fy, ey, k) + 24 * Math.max(0, knock), 98, o.t > 0.3 ? { crack: o.t > 0.44 ? 1 : 0.5 } : null, { turn: 0.1 }); } else { const e = (o.t - 0.6) / 0.4; for (const d of [-1, 1]) E.pic('shell', ex + d * (16 + 130 * e), ey - 34 * Math.sin(e * 3) + 90 * e * e, 76, null, { turn: d * (0.7 + 1.2 * e), alpha: 1 - Math.max(0, e - 0.6) / 0.4 }); if (e < 0.5) E.pic('yolk', ex, lerp(ey, b.iy + 6, (e / 0.5) * (e / 0.5)), 84); } continue; }
          if (o.kind === 'heap') { const m = o.heap; for (let i = 0; i < m; i++) { const k0 = 0.55 * i / m, k = clamp((o.t - k0) / 0.4, 0, 1); if (k >= 1) continue; const q = soft(k), x = lerp(o.fx + [-30, 26, -4, 34, -36][i % 5], 500 + (i - m / 2) * 18, q); E.pic(o.art, x, lerp(o.fy + [12, 14, -14, -8, -12][i % 5], b.iy - 4, q) - Math.sin(k * Math.PI) * 120, fit(o.art, 74, 58), o.o, { turn: k * 2 * (i & 1 ? 1 : -1), alpha: k > 0.88 ? (1 - k) / 0.12 : 1 }); } continue; }
          const k = soft(o.t); E.pic(o.art, lerp(o.fx, 500, k), lerp(o.fy, b.iy - 8, k) - Math.sin(k * Math.PI) * 120, o.w * (1 - k * 0.35), o.o, { turn: k * (o.fx < 500 ? 1.4 : -1.4), alpha: k > 0.86 ? (1 - k) / 0.14 : 1 });
        }
        for (const o of top) { const q = pose(o); if (o.t > 0.36 && o.t < 0.78) { const x = q.mx, y1 = b.iy + (1 - (z.level || 0)) * b.ry * 0.7; if (DRY[o.art]) for (let i = 0; i < 16; i++) { const f = (i / 16 + E.t * 1.6) % 1; E.letters('·∙:'[i % 3], x + Math.sin(i * 7) * (5 + f * 13), lerp(q.my, y1, f), 20, color(o), 0.95); } else stream(E, x, q.my, y1, color(o), o.w > 80 ? 11 : 6); } E.pic(o.art, q.x, q.y, q.w, o.o, { turn: q.turn, flip: o.hx < 500 && POURS[o.art][0] ? 1 : 0 }); }
      }
    });
  };

  /* ---------- The knife ---------- */

  const chop = V.chop; V.chop = function (s, E) {
    const g = chop(s, E), item = () => s.what[g.i], needs = () => item() && item()[0] === 'avocado' && !g.pitted; let out = -1, held = null, P = { x: 0, y: 0 };
    const w0 = fit('avocado', 400, 230), home = { x: 500, y: 330 + 230 * (74 - 60) / 120 }, was = { down: g.down, move: g.move, up: g.up, hot: g.hot, nudge: g.nudge, hint: g.hint, tick: g.tick, draw: g.draw }, pop = () => { if (out >= 0) return; out = 0; held = null; E.sound('pop'); E.puff(home.x, home.y, { g: '·°', c: '#dff2b4', n: 9 }); }; P.x = home.x; P.y = home.y; let told = false;
    return Object.assign(g, {
      down(q) { if (!needs()) return was.down(q); if (out < 0 && near(q, P.x, P.y, 80)) { held = { dx: P.x - q.x, dy: P.y - q.y, x: q.x, y: q.y, far: 0 }; return true; } return false; },
      move(q, h) { if (!needs()) return was.move(q, h); if (!held) return false; held.far += Math.hypot(q.x - held.x, q.y - held.y); held.x = q.x; held.y = q.y; P.x = q.x + held.dx; P.y = q.y + held.dy; if (Math.hypot(P.x - home.x, P.y - home.y) > 90) pop(); return true; }, up(q) { if (!needs()) { was.up(q); return; } if (held && held.far < 10) pop(); held = null; }, hot: q => needs() ? near(q, P.x, P.y, 80) : was.hot(q), nudge() { if (needs()) pop(); else was.nudge(); }, hint: () => needs() ? out < 0 && !held && { x: home.x, y: home.y, tx: 250, ty: 420 } : was.hint(),
      tick(dt) { if (!needs()) { was.tick(dt); return; } if (!told) { told = true; E.say('Primero sácale la pepa: jálala hacia un lado.'); } if (out >= 0) { out += dt / 0.6; P.x += (196 - P.x) * Math.min(1, dt * 9); P.y += (424 - P.y) * Math.min(1, dt * 9); if (out >= 1) { g.pitted = true; E.say(s.say); } } else if (!held) { P.x += (home.x - P.x) * Math.min(1, dt * 10); P.y += (home.y - P.y) * Math.min(1, dt * 10); } },
      draw() { if (needs()) { base(E, 'board'); g.heaps(); E.pic('avocado', 500, 330, w0, { pit: 0 }); g.blade(0, true); if (out < 0 && !held) ring(E, home.x, home.y, 62, 56); } else was.draw(); if (needs() || g.pitted && item() && item()[0] === 'avocado') E.pic('seed', P.x, P.y, 78, null, { turn: (P.x - home.x) * 0.02 }); }
    });
  };

  /* ---------- Dough ---------- */

  V.knead = function (s, E) {
    const g = { p: 0 }, rounds = Math.max(2, Math.round((s.n || 8) / 2.8)), all = rounds * 2; let done = 0, k = 0, held = null, auto = 0, puff = 0, squash = 0; const fold = () => done % 2 === 0, next = () => { done++; k = 0; auto = 0; if (held) held.y = held.now; squash = 1; E.sound(fold() ? 'step' : 'cloth'); E.puff(500, 350, { g: '·∙', c: '#fff6e4', n: 9, up: 46, wide: 220 }); g.p = Math.min(1, done / all); if (done >= all) g.over = true; };
    return Object.assign(g, {
      down(q) { if (g.over || Math.abs(q.x - 500) > 300 || q.y < 110) return false; held = { y: q.y, now: q.y, far: 0, k0: k }; auto = 0; return true; }, move(q) { if (!held) return false; held.far += Math.abs(q.y - held.now); held.now = q.y; k = clamp((fold() ? q.y - held.y : held.y - q.y) / 170, 0, 1); if (k >= 1) next(); return true; }, up() { if (held && held.far < 10) auto = 1; held = null; }, hot: q => Math.abs(q.x - 500) < 300 && q.y > 110, nudge() { auto = 1; }, hint: () => fold() ? { x: 500, y: 210, tx: 500, ty: 410 } : { x: 500, y: 410, tx: 500, ty: 210 },
      tick(dt) { squash = Math.max(0, squash - dt * 4); if (g.over) return; if (auto) { k = Math.min(1, k + dt * 2.6); if (k >= 1) next(); } else if (!held) k = Math.max(0, k - dt * 4); void puff; },
      draw() { base(E, 'board'); const f = fold(); E.pic('kneaded', 500, 322 + squash * 6, 560, { color: s.color, fold: f ? Math.round(k * 8) / 8 : 1 - Math.round(k * 4) / 4, push: f ? 0 : Math.round(k * 8) / 8, fine: Math.round(g.p * 4) / 4 }, { squash: 1 - 0.07 * Math.sin(squash * Math.PI) }); if (!g.over) { if (f) arrow(E, 500, 200, 500, 420, 'Dóblala hacia ti  ' + (done / 2 + 1) + ' de ' + rounds); else arrow(E, 500, 420, 500, 200, 'Ahora empújala  ' + ((done + 1) / 2) + ' de ' + rounds); } }
    });
  };

  /* ---------- A tool and several things ---------- */

  // w: how wide. end: its working end, from its middle, in parts of its height. up: held above, its mouth down
  const TOOLS = { spoon: { w: 84, end: 0.44, lean: 0.5 }, spatula: { w: 84, end: 0.44, lean: 0.5 }, 'butter-knife': { w: 84, end: 0.42, lean: 0.6 }, scoop: { w: 100, end: 0.42, lean: 0.4 }, tongs: { w: 96, end: 0.42, lean: 0.3 }, piping: { w: 118, end: 0.5, lean: 0.12 }, press: { w: 210, end: 0.42, lean: 0, high: 74 }, jug: { w: 150, jug: 1, lean: 0 } };
  V.dress = function (s, E) {
    const b = B[s.at], g = { p: 0 }, sp = spots(s, b), t = s.tool && TOOLS[s.tool], how = s.how || 'set', src = s.src && { art: s.src[0], w: s.src[1] || 170, o: s.src[2], name: s.src[3], x: 112, y: 306 }, REST = t ? [t.jug ? 896 : s.tool === 'press' ? 884 : 906, t.jug || s.tool === 'press' ? 400 : 380, t.jug || s.tool === 'press' || s.tool === 'piping' ? 0 : 0.3] : null;
    const all = sp.map(([x, y], i) => ({ x, y, art: s.art, w: s.w, k: 0, fly: !t && src ? -0.5 - i * 0.55 : 1, c: s.colors && s.colors[i % s.colors.length] })), h = t ? tall(s.tool, t.w) : 0, T = { x: 500, y: 200, dx: REST ? REST[0] : 0, dy: REST ? REST[1] : 0, a: REST ? REST[2] : 0, held: false, used: false, load: !src, push: 0, on: 0 }; let queue = null, last = null, snd = 0, told = false, clock1 = 0;
    const look = o => { const l = between(s.from, s.to, o.k); if (o.c) l.color = o.c; return l; }, free = () => all.filter(o => o.k < 1), hit = o => q => over(o, q, 16), under = q => free().find(o => over(o, q, s.n === 1 ? 34 : how === 'press' ? 6 : 10)), secs = s.secs || { hold: 0.95, press: 0.5, set: 0.32, rub: 1 }[how];
    const more = (o, d) => { if (o.k >= 1 || o.fly < 1) return; const had = o.k; o.k = Math.min(1, o.k + d); if (s.loads && o.k < 1 && Math.floor(o.k * s.loads) > Math.floor(had * s.loads)) { T.load = false; queue = null; g.p = Math.max(g.p, o.k / s.n); E.sound(s.sound || 'plop'); E.puff(o.x, o.y - 20, { g: '·°', c: (s.load || {}).color || '#fff6e4', n: 8 }); } if (o.k >= 1) { if (src) T.load = false; E.sound(s.sound === 'pat' ? 'cloth' : s.sound || 'pop'); E.puff(o.x, o.y, { g: '·∙', c: s.puff || '#fff6e4', n: 7 }); const left = free().length; g.p = 1 - left / s.n; if (!left) { E.Z.items = all.map(o => ({ art: o.art, x: o.x, y: o.y, w: o.w, o: look(o) })); E.Z.itemsAt = s.at; g.over = true; T.held = false; } } };
    // Where its middle is when its end is at x, y
    const middle = (x, y, a) => t.jug ? [x + t.w * 0.48 * Math.cos(a) + h * 0.4 * Math.sin(-a), y + t.w * 0.48 * Math.sin(a) + h * 0.4 * Math.cos(a)] : [x + Math.sin(a) * h * t.end, y - Math.cos(a) * h * t.end];
    const mine = q => t && Math.abs(q.x - T.dx) < Math.max(52, t.w * 0.5) && Math.abs(q.y - T.dy) < h * 0.52, bowl = q => src && Math.abs(q.x - src.x) < src.w * 0.55 && Math.abs(q.y - src.y) < tall(src.art, src.w) * 0.6;
    const fetch = () => { if (src && !T.load) { T.load = true; E.sound('plop'); E.puff(src.x, src.y - 30, { g: '·°', c: (s.load || {}).color || '#ffffff', n: 5 }); } }, send = o => { if (o && (!queue || queue.o !== o)) queue = { o, at: src && !T.load ? 0 : 1, t: 0 }; T.used = true; };
    return Object.assign(g, {
      down(q) {
        if (g.over) return false; if (!t) { const o = under(q); if (!o) return false; last = { x: q.x, y: q.y, o, far: 0 }; return true; }
        const o = under(q); if (mine(q)) { T.held = T.used = true; T.far = 0; queue = null; const e = t.jug ? middle(0, 0, 0) : middle(0, 0, T.a); T.gx = T.dx - e[0] - q.x; T.gy = T.dy - e[1] - q.y; T.x = q.x + T.gx; T.y = q.y + T.gy; T.px = q.x; T.py = q.y; E.sound('tock'); return true; }
        if (o) { send(o); return true; } if (bowl(q)) { queue = { o: null, at: 0, t: 0 }; T.used = true; return true; } return false;
      },
      move(q, h1) {
        if (!t) { if (!h1 || !last) return false; const o = under(q), d = Math.hypot(q.x - last.x, q.y - last.y); last.far += d; last.x = q.x; last.y = q.y; if (o) { more(o, d / 320); if ((snd -= d) < 0) { snd = 130; E.sound('brush'); } } return true; }
        if (!T.held) return false; const d = Math.hypot(q.x - T.px, q.y - T.py); T.far += d; T.px = q.x; T.py = q.y; T.x = q.x + T.gx; T.y = q.y + T.gy; const e = { x: T.x, y: T.y }; if (bowl(e)) fetch(); const o = under(e); if (o && how === 'rub' && T.load) { more(o, d / 260); if ((snd -= d) < 0) { snd = 120; E.sound('brush'); } } return true;
      },
      up() { if (!t) { if (last && last.far < 10) { const o = last.o; queue = { o, at: 1, t: 0 }; } last = null; return; } if (T.held && T.far < 10) send(free()[0]); T.held = false; }, hot: q => mine(q) || !!under(q) || !!bowl(q), nudge() { if (!queue && !T.held) { if (t) send(free()[0]); else queue = { o: free()[0], at: 1, t: 0 }; } },
      hint() { const o = free()[0]; if (!o) return null; if (!t) return { x: o.x - 40, y: o.y, tx: o.x + 40, ty: o.y }; const e = t.jug ? middle(0, 0, 0) : middle(0, 0, T.a), a = src && !T.load ? src : o; return { x: T.dx, y: T.dy, tx: a.x + e[0], ty: a.y + e[1] }; },
      tick(dt) {
        clock1 += dt; for (const o of all) if (o.fly < 1) { const had = o.fly; o.fly = Math.min(1, o.fly + dt / 0.3); if (had < 0 && o.fly >= 0) E.sound('pop'); if (o.fly >= 1) E.sound('tap'); } if (g.over) queue = null; let go = null; T.on = 0;
        if (queue) { const o = queue.o; if (!t) { more(o, dt / 0.7); if ((snd -= dt * 400) < 0) { snd = 130; E.sound('brush'); } if (o.k >= 1) queue = null; } else if (queue.at === 0) { go = [src.x, src.y - 24]; if (Math.hypot(T.x - go[0], T.y - go[1]) < 26) { queue.t += dt; if (queue.t > 0.14) { fetch(); queue.at = 1; if (!o) queue = null; } } } else { const w = how === 'rub' ? Math.sin(clock1 * 15) * o.w * 0.24 : 0; go = [o.x + w, o.y - (how === 'hold' ? tall(o.art, o.w) * 0.3 : 0)]; if (Math.hypot(T.x - o.x, T.y - go[1]) < o.w * 0.34 + 14) { more(o, dt / secs); T.on = 1; if (o.k >= 1) queue = null; } } }
        if (T.held) { const o = under({ x: T.x, y: T.y }); if (o && how !== 'rub') { if (T.load) { more(o, dt / secs); T.on = 1; } else if (!told) { told = true; E.say('Primero toma un poco de ' + (s.of || 'aquí') + ', a la izquierda.'); } } }
        if (!t) return; if (T.on && how === 'hold' && (snd -= dt) <= 0) { snd = 0.8; E.sound(t.jug ? 'pour' : 'pat'); }
        if (go) { const e = Math.min(1, dt * 13); T.x += (go[0] - T.x) * e; T.y += (go[1] - T.y) * e; } else if (!T.held) { T.x = lerp(T.x, 860, Math.min(1, dt * 5)); T.y = lerp(T.y, 300, Math.min(1, dt * 5)); } const act = go || T.held, a = act ? t.jug ? -1 * (T.on ? 1 : 0.15) : t.lean : REST[2], m = act ? middle(T.x, T.y - (t.high ? t.high * (1 - T.push) : 0), a) : REST, f = Math.min(1, dt * (T.held ? 28 : 15)); T.push += ((T.on ? 1 : 0) - T.push) * Math.min(1, dt * 16); T.dx += (m[0] - T.dx) * f; T.dy += (m[1] - T.dy) * f; T.a += (a - T.a) * Math.min(1, dt * 11);
      },
      draw() {
        const had = E.Z.items; E.Z.items = null; base(E, s.at); E.Z.items = had; for (const o of all) { if (o.fly < 1) { if (o.fly > 0) { const k = soft(o.fly); E.pic(o.art, lerp(src.x, o.x, k), lerp(src.y, o.y, k) - Math.sin(k * Math.PI) * 90, o.w * lerp(0.5, 1, k), look(o)); } continue; } if (s.empty && !o.k) { ring(E, o.x, o.y, o.w * 0.34, o.w * 0.2); continue; } const u = how === 'press' && o.k > 0 && o.k < 1 ? 0.06 : 0; E.pic(o.art, o.x, o.y, o.w * (1 + u), look(o)); }
        if (src) { E.pic(src.art, src.x, src.y, src.w, src.o && src.o.of ? Object.assign({ level: tenth(1 - 0.7 * g.p) }, src.o) : src.o); label(E, src, src.name || ''); } if (!t) { const o = free()[0]; if (o && !last && !queue && o.fly >= 1) ring(E, o.x, o.y, o.w * 0.5, tall(o.art, o.w) * 0.55); return; }
        if (!T.used) ring(E, T.dx, T.dy, t.w * 0.62, h * 0.54); const o = free()[0]; if (t.jug && T.on) stream(E, T.x, T.y - 6, T.y + 34, s.pour || '#f7dc9c', 9);
        E.pic(s.tool, T.dx, T.dy, t.w, s.tool === 'scoop' ? { ball: T.load ? 1 : 0, color: (s.load || {}).color } : s.tool === 'jug' ? { color: s.pour || '#f7dc9c' } : s.tool === 'piping' ? { color: (queue && queue.o || under({ x: T.x, y: T.y }) || o || all[0]).c || '#ff9fb8' } : null, { turn: T.a }); if (s.load && T.load && s.tool !== 'scoop' && T.used && !g.over) E.pic('load', T.dx - Math.sin(T.a) * h * 0.4, T.dy + Math.cos(T.a) * h * 0.4 - 6, 62, s.load);
      }
    });
  };

  // Things that lie on a plate beside, each one to its place
  V.lay = function (s, E) {
    const b = B[s.at], g = { p: 0 }, [part, pw, plook, pname] = s.piece, sp = spots(s, b), all = sp.map(([x, y], i) => ({ x, y, art: s.art, w: s.w, on: 0, to: s.tos ? s.tos[i % s.tos.length] : s.to })), pile = heap(part, pw, s.n, 124, 290, 206), bits = pile.map(([x, y, w], i) => ({ art: part, look: s.looks ? s.looks[i % s.looks.length] : plook, x, y, hx: x, hy: y, w: pw, k: w / pw, t: -1 })); let got = 0;
    const free = o => all.filter(q => !q.on && (!s.tos || !o.look || q.to.top === o.look.of)).sort((a, c) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(c.x - o.x, c.y - o.y))[0], go = (o, to) => { if (o.t >= 0) return; to = to && (!s.tos || to.to.top === o.look.of) ? to : free({ x: 0, y: 200, look: o.look }); if (!to) return; to.on = 1; o.to = to; o.t = 0; o.fx = o.x; o.fy = o.y; o.fk = o.held ? 1 : o.k; };
    const spot = o => all.find(q => !q.on && over(q, o, 26)), G = grab(bits, o => o.t < 0, o => go(o, spot(o) || (o.x > 290 ? free(o) : null)), o => o.x > 270 || !!spot(o)), top = () => bits.slice().reverse().find(o => o.t < 0), look = q => q.on > 1 ? q.to : s.from;
    return Object.assign(g, {
      down(q) { if (G.down(q)) return true; const a = all.find(o => !o.on && over(o, q, 14)), o = a && top(); if (o) go(o, a); return !!o; }, move: G.move, up: G.up, hot: q => G.hot(q) || all.some(o => !o.on && over(o, q)), nudge() { const o = top(); if (o) go(o); }, hint() { const o = top(), a = o && free({ x: 0, y: 200 }); return o && !o.held && a && { x: o.x, y: o.y, tx: a.x, ty: a.y }; },
      tick(dt) { for (const o of bits) { if (o.t < 0) { if (!o.held) ease(o, o.hx, o.hy, dt); continue; } if (o.t >= 1) continue; o.t = Math.min(1, o.t + dt / 0.46); const k = soft(o.t); o.x = lerp(o.fx, o.to.x, k); o.y = lerp(o.fy, o.to.y - (s.up || 10), k) - Math.sin(o.t * Math.PI) * 66; if (o.t >= 1) { o.to.on = 2; o.to.pop = 1; E.sound(s.sound === 'pat' ? 'cloth' : s.sound || 'tap'); E.puff(o.to.x, o.to.y, { g: '·∙', c: '#fff6e4', n: 6 }); g.p = ++got / s.n; if (got === s.n) { if (s.layer) { (E.Z.layers = E.Z.layers || []).push(s.layer); E.Z.items = null; } else { E.Z.items = all.map(q => ({ art: q.art, x: q.x, y: q.y, w: q.w, o: q.to })); E.Z.itemsAt = s.at; } if (s.cover) { const z = E.state(s.at); z.dots = z.sauce = null; } g.over = true; } } } for (const q of all) q.pop = Math.max(0, (q.pop || 0) - dt * 4); },
      draw() {
        const had = E.Z.items; if (!s.cover) E.Z.items = null; if (!(s.layer && g.over)) base(E, s.at); E.Z.items = had; if (s.layer && g.over) { base(E, s.at); return; } for (const q of all) { if (q.on < 2 && s.empty) { ring(E, q.x, q.y, q.w * 0.42, tall(q.art, q.w) * 0.42); continue; } if (q.on > 1 || !s.cover) E.pic(q.art, q.x, q.y + Math.sin((q.pop || 0) * Math.PI) * 7, q.w, look(q)); } E.pic('plate', 124, 296, 232, { tone: 'blue' }); if (got < s.n) label(E, { art: 'plate', x: 124, y: 296, w: 232 }, pname || '');
        for (const o of bits) if (o.t < 0 && !o.held) E.pic(part, o.x, o.y, o.w * o.k, o.look); for (const o of bits) if (o.held || o.t >= 0 && o.t < 1) { E.pic(part, o.x, o.y, o.w * (o.held ? 1.05 : lerp(o.fk, 1, soft(o.t))), o.look); if (s.grip) { const H = tall(s.grip, 92); E.pic(s.grip, o.x + 0.3 * H * 0.42, o.y - H * 0.4, 92, { shut: 1 }, { turn: 0.3 }); } } if (s.grip && !bits.some(o => o.held || o.t >= 0 && o.t < 1) && got < s.n) E.pic(s.grip, 906, 384, 92, null, { turn: 0.3 });
      }
    });
  };

  /* ---------- Sauce in a string ---------- */

  V.squirt = function (s, E) {
    const b = B[s.at], z = E.state(s.at), g = { p: 0 }, kinds = s.sauces, k = s.wide || 0.82, zig = i => { const L = [], m = s.turns || 6, W = b.rx * k, H = b.ry * (s.tall || 0.62), y0 = b.iy + (s.lift || 0); if (s.shape === 'round') { for (let j = 0; j <= 90; j++) { const f = j / 90, a = f * TAU * 2.4 + i * 1.6; L.push([500 + Math.cos(a) * W * (0.12 + 0.8 * f), y0 + Math.sin(a) * H * 1.2 * (0.12 + 0.8 * f)]); } return L; } const on = s.shape === 'items' && lying(E, s.at); if (on && on.length) { const rows = []; for (const q of on.slice().sort((a, c) => a.y - c.y)) { const r = rows.find(r => Math.abs(r.y - q.y) < 34); if (r) r.l.push(q); else rows.push({ y: q.y, l: [q] }); } rows.forEach(r => { const w = r.l[0].w, x0 = Math.min(...r.l.map(q => q.x)) - w * 0.4, x1 = Math.max(...r.l.map(q => q.x)) + w * 0.4, H = tall(r.l[0].art, w) * (s.tall || 0.2), turns = Math.max(4, Math.round((x1 - x0) / 46)), y = r.y - tall(r.l[0].art, w) * (s.up || 0.08) + (i - (kinds.length - 1) / 2) * 9; for (let j = 0; j <= turns * 9; j++) { const f = j / (turns * 9), v = (f * turns + i * 0.6) % 2; L.push([lerp(x0, x1, f), y + (v < 1 ? v * 2 - 1 : 3 - v * 2) * H, !j]); } }); return L; } for (let j = 0; j <= m * 14; j++) { const f = j / (m * 14), v = (f * m + i * 0.5) % 2; L.push([500 - W + f * W * 2, y0 + (v < 1 ? v * 2 - 1 : 3 - v * 2) * H]); } return L; };
    const mask = z.sauce && s.keep ? z.sauce : document.createElement('canvas'), q = E.k(), cx = (z.sauce && s.keep ? mask : Object.assign(mask, { width: Math.round(1000 * q), height: Math.round(600 * q) })).getContext('2d', { willReadFrequently: true }), T = { x: 500, y: 120, dx: 918, dy: 404, held: false, used: false, tilt: 0 }, w = fit('bottle', 100, 130), h = tall('bottle', w); z.sauce = mask; if (!s.keep) z.dots = null;
    let i = 0, path = zig(0), hit = new Uint8Array(path.length), raw = [], from = 0, auto = 0, at = 0, snd = 0, rest = 0; const color = () => kinds[i][0], count = () => hit.reduce((a, v) => a + v, 0) / hit.length, tip = () => [T.dx, T.dy - 128 + 0], ox = q => q;
    void tip; void ox; const string = (c, L, scale) => { if (L.length < 2) return; const K = color(); c.save(); c.scale(scale, scale); c.lineCap = c.lineJoin = 'round'; for (const [lw, col, dy] of [[17, A.mix(K, '#2a0a08', 0.45), 4], [13, K, 0], [4, A.mix(K, '#ffffff', 0.55), -3]]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); L.forEach(([x, y, up], j) => { if (!j || up) c.moveTo(x, y + dy); else c.lineTo(x, y + dy); }); c.stroke(); } c.restore(); };
    // What has been laid becomes characters like all the rest, now and then
    const set = () => { const L = raw.slice(from); if (L.length < 2) return; const one = document.createElement('canvas'); one.width = mask.width; one.height = mask.height; const c = one.getContext('2d', { willReadFrequently: true }); L[0] = [L[0][0], L[0][1]]; string(c, L, q); const X = L.map(p => p[0]), Y = L.map(p => p[1]), x0 = (Math.min(...X) - 14) * q, y0 = (Math.min(...Y) - 14) * q; A.type(c, x0, y0, (Math.max(...X) + 14) * q - x0, (Math.max(...Y) + 14) * q - y0); cx.drawImage(one, 0, 0); from = raw.length - 1; };
    const drop = (x, y, lift) => { const L = raw[raw.length - 1]; if (L && !lift && Math.hypot(L[0] - x, L[1] - y) < 7) return; const n = raw.length; raw.push([x + Math.sin(n * 1.9) * 2.2, y + Math.cos(n * 1.3) * 1.6, lift || !L]); path.forEach(([u, v], j) => { if (!hit[j] && Math.hypot(u - x, (v - y) * 1.15) < 25) hit[j] = 1; }); g.p = Math.min(0.99, (i + Math.min(1, count() / 0.95)) / kinds.length); if (raw.length - from > 40) set(); if (count() >= 0.95) { set(); raw = []; from = 0; if (++i >= kinds.length) { i = kinds.length - 1; g.p = 1; g.over = true; T.held = false; return; } path = zig(i); hit = new Uint8Array(path.length); at = 0; rest = 0.5; lifted = true; T.runs = T.ran = false; E.sound('twinkle'); E.say(kinds[i][1] ? 'Y ahora: ' + kinds[i][1].toLowerCase() + '.' : ''); } }; let lifted = true;
    const grip = p => Math.abs(p.x - T.dx) < 56 && Math.abs(p.y - T.dy) < 84, live = p => Math.abs(p.x - 500) < b.rx * 1.25 && Math.abs(p.y - b.iy) < b.ry * 1.6;
    return Object.assign(g, {
      down(p) { if (g.over) return false; if (grip(p)) { T.gx = T.dx - p.x; T.gy = T.dy + 84 - p.y; if (!T.used) T.gy = 0, T.gx = 0; } else if (live(p)) T.gx = T.gy = 0; else return false; if (!(T.runs = T.used && !grip(p))) T.ran = false; T.held = T.used = true; T.far = 0; T.x = p.x + T.gx; T.y = p.y + T.gy; T.px = p.x; T.py = p.y; lifted = true; auto = 0; return true; },
      move(p) { if (!T.held) return false; T.far += Math.hypot(p.x - T.px, p.y - T.py); T.px = p.x; T.py = p.y; const x0 = T.x, y0 = T.y; T.x = p.x + T.gx; T.y = p.y + T.gy; const d = Math.hypot(T.x - x0, T.y - y0), off = path.reduce((a, q, j) => Math.min(a, hit[j] && j ? 999 : Math.hypot(q[0] - T.x, q[1] - T.y)), 999), j0 = Math.max(0, hit.indexOf(0)); if (!T.runs && (Math.hypot(path[j0][0] - T.x, path[j0][1] - T.y) < 34 || off < 26 && (d < 5 || T.ran))) { T.runs = T.ran = lifted = true; } else if (T.runs && path.every(q => Math.hypot(q[0] - T.x, q[1] - T.y) > 38)) { T.runs = false; }
        if (T.tilt > 0.5 && T.runs && live(T) && rest <= 0) { const n = Math.max(1, d / 9 | 0); for (let j = 1; j <= n && !g.over; j++) { drop(lerp(x0, T.x, j / n), lerp(y0, T.y, j / n), lifted); lifted = false; } } else lifted = true; return true; },
      up() { if (T.held && T.far < 10) { auto = 1.1; lifted = true; } T.held = false; }, hot: p => grip(p) || live(p), nudge() { if (auto <= 0) lifted = true; auto = 1.1; T.used = true; }, hint: () => { const j = hit.indexOf(0); return j < 0 ? null : T.used ? { x: path[j][0], y: path[j][1], tx: path[Math.min(path.length - 1, j + 14)][0], ty: path[Math.min(path.length - 1, j + 14)][1] } : { x: T.dx, y: T.dy, tx: path[0][0], ty: path[0][1] - 60 }; },
      tick(dt) {
        rest = Math.max(0, rest - dt); auto = Math.max(0, auto - dt); const go = auto > 0 && !g.over && !T.held; if (go) { const j = hit.indexOf(0); if (j >= 0 && T.tilt > 0.6 && rest <= 0) { if (lifted) at = j; at = Math.max(at, j) + dt * 62; const n = Math.min(path.length - 1, at | 0); for (let m = Math.max(j, (at - dt * 62) | 0); m <= n && !g.over && hit.length === path.length && m < path.length; m++) { const was = i; drop(path[m][0], path[m][1], lifted || path[m][2]); lifted = false; if (i !== was) break; } } const p = path[Math.min(path.length - 1, at | 0)]; T.x = p[0]; T.y = p[1]; }
        const act = (T.held || go) && !g.over, tx = act ? T.x : 918, ty = act ? T.y - 88 : 404, f = Math.min(1, dt * (T.held ? 30 : go ? 22 : 8)); T.dx += (tx - T.dx) * f; T.dy += (Math.max(56, ty) - T.dy) * f; T.tilt += ((act ? 1 : 0) - T.tilt) * Math.min(1, dt * 12); if (act && !lifted && (snd -= dt) <= 0) { snd = 0.6; E.sound('pat'); }
      },
      draw() {
        base(E, s.at); if (!g.over) path.forEach(([x, y], j) => { if (!hit[j] && j % 3 === 0) E.letters('•', x, y, 22, '#fff3c0', 0.62 + 0.3 * Math.sin(E.t * 5 + j * 0.3)); }); const c = E.c; string(c, raw.slice(from), 1); const falls = (T.held && T.runs || auto > 0) && T.tilt > 0.5 && !lifted; if (falls && raw.length) { const L = raw[raw.length - 1]; stream(E, T.x, T.dy + 58, L[1], color(), 8); }
        if (!T.used) ring(E, T.dx, T.dy, 66, 84); E.pic('bottle', T.dx, T.dy, w, { color: color() }, { turn: Math.PI * T.tilt }); if (!T.held && !(auto > 0) && kinds[i][1]) E.letters(kinds[i][1], T.dx, T.dy + h / 2 + 18, 17, '#fff3e4', 1, true);
      }
    });
  };

  /* ---------- The grater ---------- */

  V.grate = function (s, E) {
    const b = B[s.at], z = E.state(s.at), g = { p: 0 }, dots = z.dots = s.keep && z.dots || [], need = Math.round(120 * (s.much || 1)), fall = [], sauce = z.paint && z.paint.color, P = { x: 500, y: 118, cy: 0, to: 0, tx: 500 }, cheese = s.cheese || 'cheese'; let made = 0, held = null, auto = 0, n = 0, snd = 0;
    const shed = d => { n += d / 11; for (; n >= 1; n--) { if (made >= need) return; const f = R() * TAU, r = Math.sqrt(R()), on = lying(E, s.at), q = on.length && on.reduce((a, o) => Math.abs(o.x - P.x) + R() * 60 < Math.abs(a.x - P.x) + R() * 60 ? o : a), [x, y] = q ? [q.x + Math.cos(f) * r * q.w * 0.37, q.y - tall(q.art, q.w) * 0.04 + Math.sin(f) * r * tall(q.art, q.w) * 0.27] : within(b, P.x + Math.cos(f) * r * 96, b.iy + Math.sin(f) * r * b.ry * 0.95, 0.94); fall.push({ x, y, h: Math.max(30, y - P.y - 60), c: R() < 0.5 ? s.color : s.color2 || s.color, g: '/\\|~'[R() * 4 | 0], s: 22 + R() * 8 }); made++; } if ((snd -= d) < 0) { snd = 120; E.sound('brush'); } };
    return Object.assign(g, {
      down(q) { if (g.over || q.y < 10 || Math.abs(q.x - 500) > b.rx * 1.25 && !near(q, P.x + 60, P.y, 120)) return false; P.cy = near(q, P.x + 60, P.y, 120) ? clamp(q.y - P.y, -58, 58) : 0; held = { x: q.x, px: P.tx, far: 0, ly: q.y, lx: q.x }; auto = 0; return true; },
      move(q) { if (!held) return false; const was = P.cy; held.far += Math.hypot(q.y - held.ly, q.x - held.lx); P.cy = clamp(was + (q.y - held.ly) * 0.9, -58, 58); held.ly = q.y; held.lx = q.x; P.tx = clamp(held.px + (q.x - held.x), 500 - b.rx * 0.8, 500 + b.rx * 0.8); shed(Math.abs(P.cy - was)); return true; }, up() { if (held && held.far < 10) auto = 1; held = null; }, hot: q => near(q, P.x + 40, P.y, 130) || onto(b, q), nudge() { auto = 1; }, hint: () => ({ x: P.x + 62, y: 70, tx: P.x + 62, ty: 190 }),
      tick(dt) { auto = Math.max(0, auto - dt); if (auto > 0 && !g.over) { const was = P.cy; P.cy = Math.sin(E.t * 13) * 54; P.tx = 500 + Math.sin(E.t * 1.9) * b.rx * 0.7; shed(Math.abs(P.cy - was)); } P.x += (P.tx - P.x) * Math.min(1, dt * 10); for (const o of fall.slice()) { o.h -= dt * 420; if (o.h <= 0) { fall.splice(fall.indexOf(o), 1); dots.push(o); } } g.p = Math.min(0.99, made / need); if (s.melt && z.paint) z.paint = Object.assign({}, z.paint, { color: low(sauce, s.melt, g.p) }); if (made >= need && !fall.length) { g.p = 1; g.over = true; } },
      draw() { base(E, s.at); for (const o of fall) E.letters(o.g, o.x, o.y - o.h, o.s, o.c, 1); E.pic('grater', P.x, P.y, 132, null, { alpha: g.over ? 0 : 1 }); if (!g.over) { const w = lerp(104, 60, g.p); E.pic(cheese, P.x + 46, P.y + P.cy, w, null, { turn: -1.25 }); if (!held && auto <= 0) ring(E, P.x + 46, P.y + P.cy, 60, 52); } }
    });
  };

  /* ---------- Lemons ---------- */

  V.juice = function (s, E) {
    const g = { p: 0 }, n = s.n || 4, S = { x: 520, y: 236, w: 400 }, C = { x: 467, y: 474, w: 132 }, bowl = { x: S.x - S.w / 2 + 110 * S.w / 300, y: S.y - 24 }, raw = heap('lemon-half', 118, n, 138, 372, 220), all = raw.map(([x, y, w]) => ({ art: 'lemon-half', x, y, hx: x, hy: y, w: 112, k: w / 112, t: 0, s: 0 })); let level = 0, k = 0, done = 0, held = null, auto = false, snd = 0; const cur = () => all.find(o => o.s === 2);
    const go = (o, own) => { if (o.s || all.some(q => q.s > 0 && q.s < 4)) return; o.s = 1; o.t = 0; o.fx = o.x; o.fy = o.y; auto = !own; }, G = grab(all, o => !o.s, o => go(o, o.x > 280), o => o.x > 270), handle = q => Math.abs(q.x - (S.x + 130)) < 110 && Math.abs(q.y - (S.y - 40 + k * 60)) < 90;
    return Object.assign(g, {
      down(q) { if (cur() && (handle(q) || near(q, bowl.x, bowl.y, 120))) { held = { y: q.y, k0: k, far: 0, ly: q.y }; return true; } return G.down(q); }, move(q) { if (held) { held.far += Math.abs(q.y - held.ly); held.ly = q.y; held.to = clamp(held.k0 + (q.y - held.y) / 105, 0, 1); return true; } return G.move(q); }, up(q) { if (held) { if (held.far < 10) auto = true; held = null; return; } G.up(q); }, hot: q => !!cur() && handle(q) || G.hot(q), nudge() { if (cur()) auto = true; else { const o = all.find(o => !o.s); if (o) go(o); } }, hint() { if (cur()) return { x: S.x + 130, y: S.y - 60, tx: S.x + 130, ty: S.y + 40 }; const o = all.find(o => !o.s); return o && !o.held && { x: o.x, y: o.y, tx: bowl.x, ty: bowl.y }; },
      tick(dt) {
        const c = cur(), had = k; if (c) { const to = held ? held.to === undefined ? k : Math.max(k, held.to) : auto ? 1 : k; k += clamp(to - k, 0, dt * 1.5); const d = k - had; if (d > 0) { level = Math.min(n, level + d); if ((snd -= dt) <= 0) { snd = 0.6; E.sound('pour'); } if (R() < dt * 18) E.puff(C.x, C.y - 40, { g: '°·', c: '#eef6b0', n: 1, up: 30 }); g.p = Math.min(0.99, level / n); } c.flow = d > 0 ? 0.12 : Math.max(0, (c.flow || 0) - dt); if (k >= 1) { c.s = 3; c.t = 0; c.fx = bowl.x; c.fy = bowl.y; held = null; auto = false; E.sound('pop'); } } else k = Math.max(0, k - dt * 3);
        for (const o of all) { if (!o.s) { if (!o.held) ease(o, o.hx, o.hy, dt); continue; } if (o.s === 1) { o.t += dt / 0.36; const q = soft(Math.min(1, o.t)); o.x = lerp(o.fx, bowl.x, q); o.y = lerp(o.fy, bowl.y, q) - Math.sin(q * Math.PI) * 60; if (o.t >= 1) { o.s = 2; E.sound('plop'); } } if (o.s === 3) { o.t += dt / 0.5; const q = soft(Math.min(1, o.t)), i = all.indexOf(o); o.x = lerp(o.fx, 838 + (i & 1) * 74, q); o.y = lerp(o.fy, 420 + (i >> 1) * 40, q) - Math.sin(q * Math.PI) * 80; if (o.t >= 1) { o.s = 4; E.sound('tap'); if (++done === n) { g.p = 1; g.over = true; E.Z.juice = 1; } } } }
      },
      draw() {
        base(E, 'board'); for (const o of all) if (!o.s || o.s === 4) E.pic('lemon-half', o.x, o.y, o.w * (o.s ? 0.8 : o.k), { dry: o.s ? 1 : 0 }); E.pic('cupful', C.x, C.y, C.w, { level: tenth(level / n * 0.95) }); const c = cur(); if (c && c.flow > 0) stream(E, bowl.x, S.y + 56, C.y + 40 - level / n * 60, '#e4ee9c', 8);
        E.pic('squeezer', S.x, S.y, S.w, { k: Math.round(k * 8) / 8, in: c ? 1 : 0 }); if (c && !held && !auto) { ring(E, S.x + 130, S.y - 30, 70, 44); arrow(E, S.x + 130, S.y - 70, S.x + 130, S.y + 60, 'Aprieta el mango hacia abajo'); } for (const o of all) if (o.s === 1 || o.s === 3 || !o.s && o.held) E.pic('lemon-half', o.x, o.y, o.w, { dry: o.s === 3 ? 1 : 0 }, { turn: o.s ? o.t * 0.8 : 0 });
      }
    });
  };

  /* ---------- The oven ---------- */

  V.bake = function (s, E) {
    const g = { p: 0 }, own = s.own || s.art === 'pizza' ? E.own(() => base(E, 'sheet')) : null; E.Z.items = null; const F = { x: 500, y: 226, w: 500 }, HINGE = 399, IN = [500, 292, 250], ON = [500, 452, 300], OUT = [500, 372, 560], T0 = [168, 440, 290]; let k = 0, t = 0, u = 0, tick = 0, held = null, P = { x: T0[0], y: T0[1], w: T0[2] }, from = null, told = -1;
    const food = done => s.n ? ['batch', { art: s.art, n: s.n, look: done ? s.done : s.look }] : s.art === 'cake' ? ['cake', done ? s.done : { done: 0 }] : [s.art, done ? s.done : s.look], show = (x, y, w, done, alpha) => { if (own) { const c = E.c; c.save(); c.globalAlpha = alpha === undefined ? 1 : alpha; c.drawImage(own, x - w * 0.625, y - w * 0.375, w * 1.25, w * 0.75); if (done) { c.globalAlpha *= 0.22; c.globalCompositeOperation = 'multiply'; c.fillStyle = '#d9801e'; c.beginPath(); c.ellipse(x, y + w * 0.04, w * 0.37, w * 0.16, 0, 0, TAU); c.fill(); } c.restore(); return; } const [n, o] = food(done); E.pic(n, x, y, w, o, { alpha }); };
    // 0 shut, 1 open and empty, 2 the tray goes in, 3 open and full, 4 it bakes, 5 ready, 6 open and ready, 7 it comes out
    const SAY = { 0: 'Abre el horno: jala la puerta hacia abajo.', 1: 'Ahora mete la bandeja.', 3: 'Y ciérralo, que se va el calor.', 5: '¡Listo! Ábrelo otra vez, con guantes.', 6: 'Sácala despacito.' }, act = () => { if (k === 0 || k === 5) { k++; E.sound('fridge'); } else if (k === 1) { k = 2; t = 0; from = { ...P }; } else if (k === 3) { k = 4; t = 0; E.sound('fridge'); } else if (k === 6) { k = 7; t = 0; E.sound('cloth'); } else return; if (k !== 2) t = 0; g.p = Math.max(g.p, [0, 0.08, 0.16, 0.2, 0.3, 0.86, 0.92, 0.96][k]); };
    const door = q => Math.abs(q.x - 500) < 260 && q.y > 30 && q.y < 560, tray = q => Math.abs(q.x - P.x) < P.w * 0.55 && Math.abs(q.y - P.y) < P.w * 0.34;
    return Object.assign(g, {
      down(q) { if (k === 1 && tray(q)) { held = { tray: 1, dx: P.x - q.x, dy: P.y - q.y, x: q.x, y: q.y, far: 0 }; return true; } if ((k === 0 || k === 3 || k === 5 || k === 6 || k === 1) && door(q)) { held = { x: q.x, y: q.y, y0: q.y, far: 0 }; return true; } return false; },
      move(q) { if (!held) return false; held.far += Math.hypot(q.x - held.x, q.y - held.y); held.x = q.x; held.y = q.y; if (held.tray) { P.x = q.x + held.dx; P.y = q.y + held.dy; return true; } const d = q.y - held.y0; if ((k === 0 || k === 5) && d > 60 || k === 3 && d < -60 || k === 6 && d > 60) { act(); held.y0 = q.y; held.done = true; } return true; },
      up() { if (!held) return; const h = held; held = null; if (h.tray) { if (h.far < 10 || P.x > 300) act(); return; } if (h.far < 10 && !h.done) act(); }, hot: q => k === 1 && tray(q) || k !== 4 && k !== 2 && k !== 7 && door(q), nudge: act,
      hint: () => k === 0 || k === 5 ? { x: 500, y: 140, tx: 500, ty: 400 } : k === 1 ? { x: P.x, y: P.y, tx: 500, ty: 330 } : k === 3 ? { x: 500, y: 480, tx: 500, ty: 180 } : k === 6 && { x: 500, y: 300, tx: 500, ty: 480 },
      tick(dt) {
        t += dt; if (SAY[k] && told !== k && t > 0.1) { told = k; if (k) E.say(SAY[k]); else E.say((s.say ? s.say + ' ' : '') + SAY[0]); } const open = k === 1 || k === 2 || k === 3 || k === 6 || k === 7 && t < 0.7; u = clamp(u + (open ? dt : -dt) / 0.32, 0, 1); if (k === 1 && !(held && held.tray)) { P.x += (T0[0] - P.x) * Math.min(1, dt * 9); P.y += (T0[1] - P.y) * Math.min(1, dt * 9); }
        if (k === 2 && u >= 1) { const a = soft(clamp(t / 0.45, 0, 1)), c = soft(clamp((t - 0.45) / 0.45, 0, 1)); P.x = lerp(lerp(from.x, ON[0], a), IN[0], c); P.y = lerp(lerp(from.y, ON[1], a), IN[1], c); P.w = lerp(lerp(from.w, ON[2], a), IN[2], c); if (t >= 0.9) { k = 3; t = 0; g.p = 0.2; E.sound('tap'); } } else if (k === 2) t = 0;
        if (k === 4) { g.p = 0.3 + 0.55 * Math.min(1, t / 5); if ((tick -= dt) <= 0) { tick = 0.5; E.sound('tap'); } if (R() < dt * 4) E.puff(400 + R() * 200, 50, { g: "~'°", c: '#ffe9cc', n: 1, up: 80, soft: 1 }); if (t > 5) { k = 5; t = 0; E.sound('bell'); } } if (k === 7) { const a = soft(clamp(t / 0.5, 0, 1)), c = soft(clamp((t - 0.5) / 0.55, 0, 1)); P.x = 500; P.y = lerp(lerp(IN[1], ON[1], a), OUT[1], c); P.w = lerp(lerp(IN[2], ON[2], a), OUT[2], c); if (t > 1.35) { g.p = 1; g.over = true; } }
      },
      draw() {
        const glow = k === 4 ? 0.55 + 0.35 * Math.min(1, t) + 0.05 * (E.beat & 1) : k > 4 ? 0.6 : 0.3, v = k === 4 ? Math.min(1, t / 5) : k > 4 ? 1 : 0; E.pic('oven', F.x, F.y, F.w, { glow: tenth(glow), open: u > 0.05 ? 1 : 0 });
        if (u > 0.05) { const w = 470, h = tall('oven-door', w); E.pic('oven-door', 500, HINGE + h * u / 2 - 4, w, null, { squash: u }); } const inside = k === 3 || k === 4 || k === 5 || k === 6; if (inside) { const rise = 1 + 0.04 * v; show(IN[0], IN[1] - 3 * v, IN[2] * rise, false, 1); if (v > 0) show(IN[0], IN[1] - 3 * v, IN[2] * rise, true, own ? 1 : v); }
        if (k < 2) show(P.x, P.y, P.w, false); else if (k === 2) show(P.x, P.y, P.w, false); else if (k === 7) { show(P.x, P.y, P.w, true); if (R() < 0.16) E.puff(400 + R() * 200, P.y - 60, { g: "~'", c: '#fff4e4', n: 1, up: 90, soft: 1 }); }
        if (k === 0 || k === 5) ring(E, 500, 143, 190, 26); if (k === 1 && !held) ring(E, P.x, P.y, 160, 90); if (k === 3) ring(E, 500, 506, 200, 30); if (k === 6) ring(E, IN[0], IN[1], 160, 72); if (k === 4) clock(E, 880, 150, v, s.time);
      }
    });
  };

  /* ---------- Rolled, and folded over ---------- */

  // From the lower right corner to the upper left one
  function cone(s, E) {
    const g = { p: 0 }, n = s.n || 1, X = 480, Y = 326, W = 380, H = tall('cone', W), A0 = [X + W * 0.4, Y + H * 0.38], A1 = [X - W * 0.27, Y - H * 0.14]; let done = 0, k = 0, held = null, go = 0, end = -1, last = 0; const dx = A1[0] - A0[0], dy = A1[1] - A0[1], len = Math.hypot(dx, dy), out = i => [842 - (i & 1) * 20, 190 + i * 118];
    return Object.assign(g, {
      down(q) { if (end >= 0 || Math.abs(q.x - X) > W * 0.62 || Math.abs(q.y - Y) > H * 0.6) return false; held = { x: q.x, y: q.y, k0: k, far: 0, lx: q.x, ly: q.y }; go = 0; return true; }, move(q) { if (!held) return false; held.far += Math.hypot(q.x - held.lx, q.y - held.ly); held.lx = q.x; held.ly = q.y; k = clamp(held.k0 + ((q.x - held.x) * dx + (q.y - held.y) * dy) / len / len, 0, 1); return true; }, up() { if (held) go = held.far < 10 || k > 0.45 ? 1 : -1; held = null; }, hot: q => end < 0 && Math.abs(q.x - X) < W * 0.55 && Math.abs(q.y - Y) < H * 0.55, nudge() { held = null; go = 1; }, hint: () => end < 0 && { x: A0[0], y: A0[1], tx: A1[0], ty: A1[1] },
      tick(dt) { if (g.over) return; if (go) { k = clamp(k + go * dt * 1.7, 0, 1); if (k <= 0) go = 0; } if (Math.abs(k - last) > 0.2) { last = k; E.sound('cloth'); } if (k >= 1 && end < 0) { end = 0; go = 0; held = null; E.sound('pop'); E.puff(X, Y, { g: '·∙', c: '#fff6e4', n: 10 }); } if (end >= 0) { end += dt / 0.7; if (end >= 1) { if (++done >= n) { g.p = 1; g.over = true; end = 1; return; } end = -1; k = last = 0; } } g.p = Math.min(0.99, (done + (end >= 0 ? 1 : k)) / n); },
      draw() { base(E, 'board'); for (let i = 0; i < done; i++) E.pic('temaki', ...out(i), 116, { shut: 1 }); if (done >= n) return; if (end < 0) { E.pic('cone', X, Y, W, { k: Math.round(k * 10) / 10 }); if (!held && !go) { ring(E, A0[0], A0[1], 34, 28); arrow(E, A0[0], A0[1], A1[0], A1[1], 'De esta punta a la otra  ' + (done + 1) + ' de ' + n); } } else { const e = soft(Math.min(1, end)), [x, y] = out(done); E.pic('temaki', lerp(X, x, e), lerp(Y, y, e), lerp(300, 116, e), { shut: 1 }); } }
    });
  }

  V.fold = function (s, E) {
    if (s.way === 'cone') return cone(s, E);
    const g = { p: 0 }, roll = s.way === 'roll', n = s.n || 1, z = E.state('nori'), look = s.look || {}, CR = 5, big = 450; let done = 0, k = 0, y0 = 0, k0 = 0, held = false, go = 0, end = -1, crimp = -1, pat = 0, moved = 0, last = 0; const len = roll ? 270 : 230, edge = i => { const f = 0.24 + (9 - (i * 2 + 0.5)) * 0.295; return [480 + (Math.cos(f) * 94) * big / 220, 372 + (36 + Math.sin(f) * 82 - 70) * big / 220]; };
    const seal = i => { if (crimp !== i) return; crimp++; pat = 1; E.sound('cloth'); const [x, y] = edge(i); E.puff(x, y, { g: '·∙', c: '#fff6e4', n: 6 }); if (crimp >= CR) { end = 0; E.sound('tap'); } };
    return Object.assign(g, {
      down(q) { if (end >= 0) return false; if (crimp >= 0) { const [x, y] = edge(crimp); if (near(q, x, y, 64)) seal(crimp); held = true; return true; } held = true; y0 = q.y; k0 = k; moved = 0; return true; }, move(q) { if (!held) return false; if (crimp >= 0) { const [x, y] = edge(Math.min(CR - 1, crimp)); if (near(q, x, y, 44)) seal(crimp); return true; } moved += Math.abs(q.y - y0); k = clamp(k0 + (roll ? y0 - q.y : q.y - y0) / len, 0, 1); return true; }, up(q) { if (!held) return; held = false; if (crimp >= 0) return; go = roll ? Math.abs(q.y - y0) < 8 && moved < 12 ? 1 : 0 : k > 0.4 || Math.abs(q.y - y0) < 8 ? 1 : -1; }, hot: q => end < 0 && (crimp < 0 || near(q, ...edge(Math.min(CR - 1, crimp)), 64)), nudge() { if (end >= 0) return; held = false; if (crimp >= 0) seal(crimp); else go = 1; },
      hint: () => end >= 0 ? null : crimp >= 0 ? { x: edge(Math.min(CR - 1, crimp))[0], y: edge(Math.min(CR - 1, crimp))[1] } : roll ? { x: 500, y: 460, tx: 500, ty: 220 } : { x: 500, y: 210, tx: 500, ty: 420 },
      tick(dt) {
        pat = Math.max(0, pat - dt * 5); if (g.over) return; if (go) { k = clamp(k + go * dt * (roll ? 0.85 : 2.4), 0, 1); if (k <= 0) go = 0; } if (roll && Math.abs(k - last) > 0.12) { last = k; E.sound('cloth'); }
        if (k >= 1 && end < 0 && crimp < 0) { go = 0; E.sound('cloth'); E.puff(500, roll ? 230 : 380, { g: '·∙', c: '#fff6e4', n: 10 }); if (roll) { held = false; end = 0; } else { held = false; crimp = 0; if (!done) E.say('Ahora ciérrala: aprieta todo el borde, puntico por puntico.'); } }
        if (end >= 0) { end += dt / 0.7; if (end >= 1) { done++; if (done >= n) { g.p = 1; g.over = true; end = 1; if (roll) z.put = z.paint = z.dots = null; return; } end = -1; k = 0; crimp = -1; } } g.p = Math.min(0.99, (done + (end >= 0 ? 1 : roll ? k : crimp >= 0 ? 0.5 + crimp / CR / 2 : k / 2)) / n);
      },
      draw() {
        if (roll) {
          const y = lerp(452, 196, k), c = E.c, e = soft(clamp(end, 0, 1)), kk = Math.max(0.06, Math.round(k * 12) / 12), w = 560, h = tall('rolling', w), r = (24 + 46 * Math.sqrt(kk)) * w / 440; E.pic('mat', 500, 340, 740); if (k < 1) { c.save(); c.beginPath(); c.rect(0, 0, 1000, y); c.clip(); E.pic('nori', 500, 336, 480); if (z.paint) E.pic('smear', 500, B.nori.iy, B.nori.rx * 2 + 16, z.paint, { h: B.nori.ry * 2 + 12 }); for (const q of z.put || []) E.pic(q.art, q.x, q.y, q.w, q.o); c.restore(); }
          // Its lower edge follows her hand; the mat is lifted behind it
          if (k > 0.02) { if (k < 1) for (let x = 262; x <= 738; x += 34) E.pic('bar', x, y + r * 0.55 + 6, 44, { color: '#9cb35c' }, { turn: 1.57, alpha: 0.9 }); E.pic('rolling', 516, lerp(y + r * 0.35, 330, e) - (190 - r / w * 440 - 105) * w / 440, w, { k: kk, out: look.out, skin: look.skin, fill: look.fill }); } else for (let x = 330; x < 680; x += 24) E.letters('^', x, 470 + Math.sin(E.t * 5 + x) * 4, 21, '#ffe29a', 0.9); void h; return;
        }
        base(E, 'board'); for (let i = 0; i < done; i++) E.pic('half', 806 - (i & 1) * 14, 236 + i * 74, 150, { color: look.color }); if (done >= n) return; if (crimp < 0) { E.pic('round', 480, 330, 500, Object.assign({}, look, { open: Math.round((1 - 2 * k) * 10) / 10 })); return; }
        if (end < 0) { E.pic('half', 480, 372 + Math.sin(pat * Math.PI) * 4, big, { color: look.color, crimp }); for (let i = crimp; i < CR; i++) { const [x, y] = edge(i); if (i === crimp) ring(E, x, y, 30, 24); else E.letters('•', x, y, 26, '#ffe29a', 0.8); } E.letters(crimp + ' de ' + CR, 480, 556, 21, '#fff3e4', 1, true); } else { const e = soft(Math.min(1, end)); E.pic('half', lerp(480, 806 - (done & 1) * 14, e), lerp(372, 236 + done * 74, e), lerp(big, 150, e), { color: look.color }); }
      }
    });
  };

  /* ---------- The blender: first it is filled ---------- */

  const blend = V.blend; V.blend = function (s, E) {
    if (!s.what) return blend(s, E); const a = V.add({ at: 'blender', what: s.what, mix: s.raw || s.mix, level: 0.7, rough: 0.6 }, E), g = { p: 0 }; let b = null, rest = 0; const now = () => b || a;
    return Object.assign(g, { down: q => now().down(q), move: (q, h) => now().move(q, h), up: q => now().up(q), hot: q => now().hot(q), nudge: () => now().nudge(), hint: () => now().hint(), tick(dt) { now().tick(dt); if (!b && a.over && (rest += dt) > 0.5) { b = blend(s, E); E.sound('tap'); E.say('La tapa bien puesta, y mantén presionado.'); } g.p = b ? 0.5 + b.p / 2 : a.p / 2; g.over = !!(b && b.over); }, draw: () => now().draw() });
  };

  /* ---------- Into the batter, by hand ---------- */

  const dip = V.dip; V.dip = function (s, E) {
    const g = dip(s, E), G = g.kit, { cup, inW, face, L, drop, all } = G, was = { move: g.move, up: g.up }; return Object.assign(g, {
      move(q, h) {
        const r = was.move(q, h), o = all.find(o => o.held); if (!o) return r; const close = clamp(1 - (Math.abs(o.x - cup.x) - inW * 0.3) / 110, 0, 1); o.turn = 1.5 * close; o.kw = lerp(o.kw, 1, 0.3); o.under = close > 0.6 && o.y + L * 0.5 > face; if (o.under) { o.x = clamp(o.x, cup.x - inW * 0.3, cup.x + inW * 0.3); o.y = Math.min(o.y, face + L * 0.12); if (!o.wet && o.y + L * 0.5 > face + L * 0.3) { o.wet = 1; E.sound('plop'); E.puff(cup.x, face, { g: '°·', c: drop, n: 9, up: 60, wide: 60 }); } } return r;
      },
      up(q) { const o = all.find(o => o.held); if (!o) { was.up(q); return; } if (o.wet) { o.under = false; was.up(q); o.k = 3; o.t = 0; o.x0 = o.x; o.y0 = o.y; return; } o.turn = 0; was.up(q); }
    });
  };
})();
