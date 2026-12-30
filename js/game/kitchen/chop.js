/* ========================================
   KITCHEN / THE KNIFE
   chop: { what: [[solid, piece, n, look, look of the pieces], ...] }   what lies on the board: cut.js

   The food lies turned, so that the blade goes straight across it. She drags the knife down over the food (or
   clicks where she wants it); every cut parts it along its length, so that one sees what is inside. At the end the
   slices fall over, one after the other, and lie flat. What is wanted in cubes or sticks gets a few quick ones more
   by itself, and all of it goes to the back of the board.
     a bunch (scallion, coriander)   held together: one stroke is a run of quick small cuts, tac tac tac
     an avocado                      once around, lengthwise; it opens, gives up its seed, and each half is
                                     sliced the long way
   ======================================== */

(function () {
  const N = KitchenSteps, V = N.verbs, B = N.BASE, A = KitchenArt, X = KitchenCut, { ring, fit, soft, inside } = N.parts, base = N.base, { clamp, lerp } = WOL, TAU = Math.PI * 2, SL = A.SLANT, LEN = Math.hypot(1, SL), MID = 330, HOME = [936, 296], AT = X.at(1, 0, 0);
  // What becomes small gets the quick cuts at the end; what stays lying as it was cut
  const FINE = { cube: 1, 'cube-onion': 1, 'cube-potato': 1, stick: 1, 'strip-green': 1, bar: 1, brownie: 1 }, STAY = { brownie: 1, ringlet: 2, leaf: 2, 'avocado-slice': 1 }, line = (x, y) => x + SL * (y - MID), back = (k) => 1 - Math.pow(1 - k, 3);

  V.chop = function (s, E) {
    const g = { p: 0 }, strokes = q => q[0] === 'avocado' ? 1 + 2 * each(q) : q[2], each = q => Math.max(2, Math.round(q[2] / 2)), total = s.what.reduce((a, q) => a + strokes(q), 0), piles = E.Z.piles = [], K = { x: HOME[0], y: HOME[1], up: 0, idle: 9, used: false };
    let i = 0, parts = [], made = 0, near = null, blow = -1, run = null, press = null, pull = 0, wish = false, away = -1, open = -1, seed = null, told = false, pass = 0;
    const now = () => s.what[i], look = q => q[4] === undefined ? q[3] || (q[0] === 'tomato' && q[1] === 'cube' ? { plain: 1 } : q[3]) : q[4], small = q => q[0] === 'avocado' && q[1] === 'fillet' ? 0 : FINE[q[1]] || 0;

    /* ----- What lies there ----- */

    // A part: a solid, where its middle is (u), its cuts, and how far each of its pieces has gone (o)
    const part = (S, u, n, tilt) => { const many = S.cuts ? Math.round(S.cuts / n) * n : n, marks = Array.from({ length: many }, (_, k) => ({ u: S.L * ((k + 1) / (many + 1) - 0.5), set: Math.floor(k * n / many), done: false, o: 0 })), P = { S, u, marks, o: 0, tilt: tilt || 0, y: S.H * 0.66 }; marks.forEach(m => { m.part = P; }); P.gap = S.cuts ? 5 : Math.min(S.R * (S.seed ? 0.24 : 0.74), (580 - S.L) / n); return P; };
    const lay = () => { const q = now(), S = X.make(q[0], q[3]); run = null; open = -1; seed = null; pass = 0; if (S.seed) { parts = [part(S, S.flat, each(q), -1), part(S, -S.flat, each(q), 1)]; const m = { u: 0, set: 0, done: false, o: 0, whole: 1, part: { u: 0, y: S.R * 0.5 } }; parts.whole = m; seed = { x: 0, y: 0, in: true, held: null, out: -1 }; } else parts = [part(S, 0, q[2])]; aim(420); told = false; };
    const free = () => parts.whole && !parts.whole.done ? [parts.whole] : open >= 0 && open < 1 || seed && seed.out < 1 ? [] : parts.flatMap(P => P.marks.filter(m => !m.done)), at = m => 500 + (m.part.u + m.u + m.o) * X.STEP, high = m => MID + (m.part.u + m.u + m.o) * AT[1], aim = x => { const f = free(); near = f.length ? f.reduce((a, m) => Math.abs(at(m) - x) < Math.abs(at(a) - x) ? m : a) : null; };
    const goal = (P, u) => (P.marks.filter(m => m.done && m.u <= u).length - P.marks.filter(m => m.done).length / 2) * P.gap, pieces = P => { const l = [{ u: -P.S.L / 2, o: P.o }, ...P.marks.filter(m => m.done), { u: P.S.L / 2 }]; return l.slice(0, -1).map((m, k) => ({ a: m.u, z: l[k + 1].u, o: m.o })); };
    const step = dt => { for (const P of parts) { const f = Math.min(1, dt * 11); P.o += (goal(P, -1e9) - P.o) * f; for (const m of P.marks) m.o += (goal(P, m.u) - m.o) * f; } }; lay();

    /* ----- The hand ----- */

    // Her hand is where she took it; what counts is the blade
    const mid = q => press && press.off !== null ? q.x + press.off : q.x - SL * (q.y - MID), onto = q => near && Math.abs(mid(q) - at(near)) < 90, hit = q => { const u = q.y - K.y; return u > -150 && u < 280 && Math.abs(q.x - K.x - u * lerp(0.12, SL, K.up)) < 58; }, hand = q => press && press.own ? { x: q.x + press.gx, y: q.y + press.gy } : q;
    const cut = () => {
      wish = false; if (away >= 0 || !near) return; const m = near, x = at(m), y = high(m) + 46; m.done = true; E.sound('tock'); E.puff(line(x, y), y, { g: ',·', c: '#fff0d8', n: run ? 2 : 5 });
      if (m.whole) { made++; open = 0; near = null; } else { const more = m.part.marks.filter(q => !q.done && q.set === m.set); if (more.length) { run = m.set; near = more.reduce((a, q) => q.u > a.u ? q : a); near.run = 1; } else { run = null; made++; near = null; } } g.p = made / total * 0.98; if (!m.whole && !free().length) away = 0;
    };
    const first = m => { if (!m || !m.part.S || !m.part.S.cuts) return m; return m.part.marks.filter(q => !q.done && q.set === m.set).reduce((a, q) => q.u > a.u ? q : a); }, pick = x => { aim(x); near = first(near); };
    const needs = () => seed && open >= 1 && seed.out < 1, bed = () => { const P = parts[1], S = P.S, p = S.spot(0, S.seed[0], S.seed[1] - 6, P.tilt); return { x: 500 + p[0] + P.u * AT[0], y: MID + P.y + p[1] + P.u * AT[1] }; }, pop = () => { if (seed.out >= 0) return; seed.out = 0; seed.in = false; seed.held = null; E.sound('pop'); E.puff(seed.x, seed.y, { g: '·°', c: '#dff2b4', n: 9 }); };

    /* ----- The pieces ----- */

    const heap = (j, k) => [254 + j * (s.what.length > 4 ? 96 : 118) + (k % 4) * 27 + (k / 4 | 0) * 13, 226 - (k / 4 | 0) * 15 + (k % 2) * 4], count = q => q[0] === 'avocado' ? 2 * each(q) + 2 : STAY[q[1]] === 2 ? q[2] * 2 + 2 : q[2] + 1; Object.defineProperty(g, 'i', { get: () => i }); g.heaps = () => piles.forEach(([art, n, o], j) => { for (let k = 0; k < n; k++) E.pic(art, ...heap(j, k), fit(art, 58, 44), o); });
    const put = (P, a, z, tilt, x, y) => { const k = E.k(), q = P.S.piece(a, z, tilt, k), c = E.c; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(q.img, Math.round(E.ox + (x + q.x) * k), Math.round(E.oy + (y + q.y) * k)); c.restore(); }, shade = (P, a, z, x, y, alpha) => { const c = E.c; c.fillStyle = 'rgba(22,6,8,' + alpha + ')'; c.beginPath(); P.S.shade(a, z).forEach(([u, v]) => c.lineTo(x + u, y + v)); c.closePath(); c.fill(); };
    const where = (P, o) => [500 + (P.u + o) * AT[0], MID + P.y + (P.u + o) * AT[1]];
    // From where they were cut to where they lie side by side: k 0..1, each a little after the one before
    const lie = (j, n, W) => { const wide = Math.min(690, n * W * 0.9); return [500 + (n > 1 ? (j / (n - 1) - 0.5) * (wide - W) : 0), MID + 14 + (j & 1) * 12]; };

    // c: 0 above the food, 1 through it and on the board. It goes forward while it goes down
    g.blade = (c, quiet) => {
      const up = Math.round(K.up * 4) / 4, z = K.up * (66 - 92 * c), go = K.up * (c * 46 - 26), x = K.x - SL / LEN * go, y = K.y - go / LEN - z, p = E.c, over = K.up > 0.9 && (near || pass) && !g.over;
      if (over && c < 0.8 && !pass) { p.strokeStyle = 'rgba(24,8,8,' + (0.3 * (1 - c)).toFixed(2) + ')'; p.lineCap = 'round'; p.lineWidth = 13; p.beginPath(); p.moveTo(line(K.x, 230) + 10 * (1 - c), 230 + K.y - MID); p.lineTo(line(K.x, 430) + 10 * (1 - c), 430 + K.y - MID); p.stroke(); } if (K.up < 0.2) { p.fillStyle = 'rgba(20,6,8,.3)'; p.beginPath(); p.ellipse(x + 34, y + 64, 26, 206, -0.11, 0, TAU); p.fill(); }
      // What has gone into the food is behind it
      p.save(); if (over && z < 0) { p.beginPath(); p.moveTo(line(K.x, -400), -400 + K.y - MID); p.lineTo(line(K.x, 900), 900 + K.y - MID); p.lineTo(2400, 900); p.lineTo(2400, -400); p.closePath(); p.clip(); } E.pic('chef', x, y, 480, { up }, { turn: K.up * (1 - c) * 0.05 }); p.restore(); if (!K.used && !quiet) ring(E, K.x + 14, K.y + 54, 62, 212);
    };
    const LONG = () => small(now()) ? 2.5 : 1.75, PASS = [0.42, 0.72];
    return Object.assign(g, {
      knife: K,
      down(q) { if (needs()) { if (seed.out < 0 && Math.hypot(q.x - seed.x, q.y - seed.y) < 70) { seed.held = { dx: seed.x - q.x, dy: seed.y - q.y, x: q.x, y: q.y, far: 0 }; return true; } return false; } if (away >= 0 || !near && !free().length || !hit(q) && !inside(B.board, q.x, q.y, 1.05)) return false; K.used = true; const own = hit(q) && K.up < 0.5; if (!own && run === null) pick(mid(q)); press = { x: q.x, y: q.y, y0: q.y, far: 0, up: true, own, gx: own ? K.x - q.x : 0, gy: own ? K.y - q.y : 0, off: null }; if (!own) press.off = -SL * (q.y - MID); return true; },
      move(q) {
        if (needs()) { const h = seed.held; if (!h) return false; h.far += Math.hypot(q.x - h.x, q.y - h.y); h.x = q.x; h.y = q.y; seed.x = q.x + h.dx; seed.y = q.y + h.dy; const b = bed(); if (Math.hypot(seed.x - b.x, seed.y - b.y) > 80) pop(); return true; }
        if (!press) { if (away < 0 && blow < 0 && run === null && inside(B.board, q.x, q.y, 1)) pick(mid(q)); return false; } press.far += Math.abs(q.y - press.y) + Math.abs(q.x - press.x); press.x = q.x; press.y = q.y; if (away >= 0 || blow >= 0 || run !== null || !free().length) { press.y0 = q.y; press.up = true; pull = 0; return true; } const p = hand(q); if (!onto(p)) { press.off = null; pick(mid(p)); if (!onto(p)) { press.y0 = q.y; pull = 0; return true; } } if (press.off === null) { press.off = -SL * (p.y - MID); press.y0 = q.y; }
        press.y0 = Math.min(press.y0, q.y); pull = clamp((q.y - press.y0) / 100, 0, 1); if (press.up) { if (pull < 0.15) pick(mid(p)); if (pull >= 1) { press.up = false; cut(); if (run !== null) pull = 0; } } else { press.y0 = Math.max(press.y0, q.y - 100); if (pull < 0.45) { press.up = true; press.y0 = q.y; pull = 0; pick(mid(p)); } } return true;
      },
      up() { if (seed && seed.held) { if (seed.held.far < 10) pop(); seed.held = null; } if (press && press.far < 10 && blow < 0 && run === null) { if (press.own) pick(-1e9); wish = true; } press = null; },
      hot: q => needs() ? Math.hypot(q.x - seed.x, q.y - seed.y) < 70 : away < 0 && (hit(q) || inside(B.board, q.x, q.y, 1.05)), nudge() { if (needs()) { pop(); return; } if (away >= 0 || wish || blow >= 0 || run !== null || !free().length) return; K.used = true; pick(-1e9); wish = true; },
      hint() { if (needs()) return seed.out < 0 && !seed.held && { x: seed.x, y: seed.y, tx: 250, ty: 420 }; if (away >= 0 || !near) return null; const y = high(near); return K.idle > 0.6 ? { x: K.x + 16, y: K.y + 60, tx: at(near) + 16, ty: y + 60 } : { x: line(at(near), y - 60), y: y - 60, tx: line(at(near), y - 60), ty: y + 80 }; },
      tick(dt) {
        if (away < 0) step(dt); if (seed && !told && !parts.whole.done) { told = true; E.say('El aguacate va a lo largo: un corte hasta la pepa.'); }
        if (open >= 0 && open < 1) { const had = open; open = Math.min(1, open + dt / 1.05); const k = soft(clamp((open - 0.12) / 0.8, 0, 1)), S = parts[0].S; parts[0].tilt = -1 + Math.round(k * 10) / 10; parts[1].tilt = 1 - Math.round(k * 10) / 10; parts[0].u = lerp(S.flat, S.L / 2 + 30, k); parts[1].u = -parts[0].u; if (had < 0.2 && open >= 0.2) E.sound('cloth'); if (open >= 1) E.say('Ábrelo y sácale la pepa: jálala hacia un lado.'); }
        if (seed) { const b = bed(); if (seed.in && !seed.held) { const f = open < 1 ? 1 : Math.min(1, dt * 12); seed.x += (b.x - seed.x) * f; seed.y += (b.y - seed.y) * f; } else if (seed.out >= 0) { seed.out += dt / 0.6; seed.x += (196 - seed.x) * Math.min(1, dt * 9); seed.y += (430 - seed.y) * Math.min(1, dt * 9); if (seed.out >= 1 && !seed.said) { seed.said = 1; g.pitted = true; E.say('Ahora en tajadas, a lo largo.'); pick(-1e9); } } }
        if (!near && away < 0 && free().length) pick(press && !press.own ? mid(press) : -1e9);
        const quick = run !== null; if (quick && blow < 0) blow = 0; if (blow >= 0) { const was = blow; blow += dt / (quick ? 0.11 : 0.3); if (was < 0.5 && blow >= 0.5) cut(); if (blow >= 1) { blow = -1; if (run === null && free().length) pick(near ? at(near) : -1e9); } } if (!press || away >= 0) pull = Math.max(0, pull - dt * 6); if (g.over) press = null; const busy = (press || wish || blow >= 0) && away < 0.12 && !needs(); K.idle = busy ? 0 : K.idle + dt;
        // The quick ones at the end go by themselves
        const n = away < 0 ? 0 : small(now()) ? clamp((away - PASS[0]) / (PASS[1] - PASS[0]), 0, 1) : 0; pass = n > 0 && n < 1 ? n : 0; if (pass) { const j = Math.floor(pass * 9), y = MID + 14; if (j !== K.tac) { K.tac = j; E.sound('tock'); } K.up += (1 - K.up) * Math.min(1, dt * 22); K.x += (lerp(230, 770, pass) + SL * 6 - K.x) * Math.min(1, dt * 20); K.y += (y - K.y) * Math.min(1, dt * 20); K.idle = 0.2; }
        else { const p = press && hand(press), loose = p && !onto(p) && !quick, rests = K.idle > 0.5 || !K.used || !near, y = near ? MID + (high(near) - MID) * 0.8 : MID, tx = rests ? HOME[0] : loose ? p.x : line(at(near), y), ty = rests ? HOME[1] : loose ? clamp(p.y, 120, 420) : y, e = Math.min(1, dt * (rests ? 9 : quick ? 34 : 24)); if (blow < 0 || rests || quick) { K.x += (tx - K.x) * e; K.y += (ty - K.y) * e; } K.up += ((rests ? 0 : 1) - K.up) * Math.min(1, dt * (rests ? 9 : 14)); if (K.up > 0.97) K.up = 1; if (wish && blow < 0 && Math.abs(K.x - tx) < 12 && Math.abs(K.y - ty) < 16 && K.up > 0.85) { wish = false; blow = 0; } }
        if (away < 0 || g.over) return; const had = away; away += dt / LONG(); if (away < 0.2) step(dt); if (had < 0.36 && away >= 0.36) E.sound('pop'); if (away >= 1) { piles.push([now()[1], count(now()), look(now())]); if (i + 1 >= s.what.length) { g.p = 1; g.over = true; return; } i++; away = -1; lay(); }
      },
      draw() {
        base(E, 'board'); g.heaps(); const c = pass ? Math.abs(Math.sin(pass * 9 * Math.PI)) : K.idle > 0.5 ? 0 : Math.max(blow < 0 ? 0 : Math.sin(blow * Math.PI), pull);
        if (!g.over) {
          const [, art] = now(), l = parts.flatMap(P => pieces(P).reverse().map(q => Object.assign(q, { P }))), n = count(now()), W = STAY[art] === 2 ? fit(art, 92, 70) : fit(art, 156, 122), fine = small(now()), all = l.length; l.forEach((q, j) => { q.j = all - 1 - j; });
          const slide = q => { const j = q.j / all, k = soft(clamp((away - 0.1 - j * 0.1) / 0.2, 0, 1)); return k; }, spot = q => { const [x, y] = where(q.P, q.o), k = away < 0 || STAY[art] && !fine ? 0 : slide(q); if (!k) return { x, y, tilt: q.P.tilt }; const tilt = STAY[art] ? q.P.tilt : Math.round(k * 6) / 6, m = (q.a + q.z) / 2, p = X.at(m, 0, 0), [tx, ty] = lie(q.j, all, W); return { x: lerp(x, tx - p[0], k), y: lerp(y, ty - p[1] + 10, k) - Math.sin(k * Math.PI) * 24, tilt }; };
          // What stays where it was cut becomes the small ones there
          const left = (j, n) => { const q = l[all - 1 - Math.min(all - 1, Math.floor(j * all / n))], p = X.at((q.a + q.z) / 2, STAY[art] === 2 ? (j % 3 - 1) * 16 : 0, q.P.S.H), [x, y] = where(q.P, q.o); return [x + p[0], y + p[1]]; };
          const turned = q => away >= 0 && (fine ? away > PASS[0] && lie(q.j, all, W)[0] < lerp(230, 770, clamp((away - PASS[0]) / (PASS[1] - PASS[0]), 0, 1)) || away >= PASS[1] : away >= 0.44);
          if (away < 0.12) for (const q of l) if (!q.P.S.seed || open >= 0.6) shade(q.P, q.a, q.z, ...where(q.P, q.o), 0.3); if (l[0].P.S.seed && open < 0.6) { E.c.fillStyle = 'rgba(22,6,8,.3)'; E.c.beginPath(); E.c.ellipse(508, MID + 48, 116, 74, 0.72, 0, TAU); E.c.fill(); }
          if (!(away >= 0 && l.every(turned))) for (const q of l) if (!turned(q)) { const p = spot(q); put(q.P, q.a, q.z, p.tilt, p.x, p.y); if (seed && seed.in && q.P === parts[1] && q.z === q.P.S.L / 2 && open > 0.45) E.pic('seed', seed.x, seed.y, 82); }
          // What they have become. It goes to the back of the board
          if (away >= 0.4) { const k = soft(clamp((away - 0.76) / 0.24, 0, 1)), some = fine ? l.filter(turned).length / all : away >= 0.44 ? 1 : 0, m = Math.round(n * some); for (let j = 0; j < m; j++) { const [x, y] = STAY[art] && !fine ? left(j, n) : lie(j, n, W), [hx, hy] = heap(i, j), e = fine ? 1 : back(clamp((away - 0.44) / 0.08, 0, 1)); E.pic(art, lerp(x, hx, k), lerp(y, hy, k) - Math.sin(k * Math.PI) * 60, lerp(Math.round(W * (0.9 + 0.1 * e)), fit(art, 58, 44), k), look(now()), { turn: k * 2 * (j & 1 ? 1 : -1) * (1 - k) + (art === 'avocado-slice' ? 0.85 * (1 - k) : 0) }); } }
          // Where one can cut
          if (away < 0) { const f = free(), seen = new Set(); for (const m of f) { const P = m.part, tied = P.S && P.S.cuts, id = tied ? m.set : m; if (seen.has(id)) continue; seen.add(id); if (run !== null) break; const q = tied ? first(m) : m, on = near && (near === m || tied && near.set === m.set), r = m.whole ? 118 : P.S.seed ? 112 : P.S.R * 0.72 + 38, y0 = high(q); for (let y = -r - 14; y < r + 10; y += 14) E.letters('•', line(at(q), y0 + y), y0 + y, on ? 17 : 13, '#fff6e0', on ? 1 : 0.42); } }
        }
        g.blade(c, needs()); if (seed && !seed.in) E.pic('seed', seed.x, seed.y, 82, null, { turn: (seed.x - 400) * 0.02 });
      }
    });
  };
})();
