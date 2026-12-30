/* ========================================
   KITCHEN / THE KNIFE
   chop: { what: [[solid, piece, n, look, look of the pieces], ...] }   what lies on the board: cut.js

   The food lies turned, so that the blade goes straight across it, and a dotted line shows where. She sets the
   knife on the upper end of the line and slides it down to the lower one: the blade is where her mouse is, the
   line is used up behind it, and at the lower end it is cut. One slide is one cut, and nothing cuts by itself.
   Let go half way, and it was nothing. (A click, or Enter, does one whole slide for her.)
   At the end the slices fall over, one after the other, and lie flat; what is wanted in cubes or sticks comes apart
   into them as it lands, and all of it goes to the back of the board.
     a bunch (scallion, coriander)   held together: each slide sets a whole handful of little ones free
     an avocado                      once around, lengthwise; it opens, gives up its seed, and each half is
                                     sliced the long way
   ======================================== */

(function () {
  const N = KitchenSteps, V = N.verbs, B = N.BASE, A = KitchenArt, X = KitchenCut, { ring, fit, soft, inside } = N.parts, base = N.base, { clamp, lerp } = WOL, TAU = Math.PI * 2, SL = A.SLANT, LEN = Math.hypot(1, SL), MID = 330, HOME = [936, 296], AT = X.at(1, 0, 0);
  // What comes apart into smaller ones when it lands, into how many each; what stays lying as it was cut
  const FINE = { cube: 3, 'cube-onion': 3, 'cube-potato': 3, stick: 3, 'strip-green': 3, bar: 3, brownie: 3 }, STAY = { brownie: 1, ringlet: 2, leaf: 2, 'avocado-slice': 1 }, line = (x, y) => x + SL * (y - MID), back = (k) => 1 - Math.pow(1 - k, 3);

  V.chop = function (s, E) {
    const g = { p: 0 }, strokes = q => q[0] === 'avocado' ? 1 + 2 * each(q) : q[2], each = q => Math.max(2, Math.round(q[2] / 2)), total = s.what.reduce((a, q) => a + strokes(q), 0), piles = E.Z.piles = [], K = { x: HOME[0], y: HOME[1], up: 0, idle: 9, used: false, c: 0 };
    // on: the blade is on the line; deep: how far down it she has come, 0..1; auto: a whole slide by itself
    let i = 0, parts = [], made = 0, near = null, press = null, over = null, on = false, deep = 0, was = 0, auto = -1, away = -1, open = -1, seed = null, told = false, show = 0;
    const now = () => s.what[i], look = q => q[4] === undefined ? q[3] || (q[0] === 'tomato' && q[1] === 'cube' ? { plain: 1 } : q[3]) : q[4], small = q => q[0] === 'avocado' && q[1] === 'fillet' ? 0 : FINE[q[1]] || 0;

    /* ----- What lies there ----- */

    // A part: a solid, where its middle is (u), its cuts, and how far each of its pieces has gone (o)
    const part = (S, u, n, tilt) => { const many = S.cuts ? Math.round(S.cuts / n) * n : n, marks = Array.from({ length: many }, (_, k) => ({ u: S.L * ((k + 1) / (many + 1) - 0.5), set: Math.floor(k * n / many), done: false, o: 0 })), P = { S, u, marks, o: 0, tilt: tilt || 0, y: S.H * 0.66 }; marks.forEach(m => { m.part = P; }); P.gap = S.cuts ? 5 : Math.min(S.R * (S.seed ? 0.24 : 0.74), (580 - S.L) / n); return P; };
    const lay = () => { const q = now(), S = X.make(q[0], q[3]); on = false; deep = was = 0; auto = -1; open = -1; seed = null; if (S.seed) { parts = [part(S, S.flat, each(q), -1), part(S, -S.flat, each(q), 1)]; const m = { u: 0, set: 0, done: false, o: 0, whole: 1, part: { u: 0, y: S.R * 0.5 } }; parts.whole = m; seed = { x: 0, y: 0, in: true, held: null, out: -1 }; } else parts = [part(S, 0, q[2])]; aim(420); told = false; };
    const free = () => parts.whole && !parts.whole.done ? [parts.whole] : open >= 0 && open < 1 || seed && seed.out < 1 ? [] : parts.flatMap(P => P.marks.filter(m => !m.done)), at = m => 500 + (m.part.u + m.u + m.o) * X.STEP, high = m => MID + (m.part.u + m.u + m.o) * AT[1], aim = x => { const f = free(); near = f.length ? f.reduce((a, m) => Math.abs(at(m) - x) < Math.abs(at(a) - x) ? m : a) : null; };
    const goal = (P, u) => (P.marks.filter(m => m.done && m.u <= u).length - P.marks.filter(m => m.done).length / 2) * P.gap, pieces = P => { const l = [{ u: -P.S.L / 2, o: P.o }, ...P.marks.filter(m => m.done), { u: P.S.L / 2 }]; return l.slice(0, -1).map((m, k) => ({ a: m.u, z: l[k + 1].u, o: m.o })); };
    const step = dt => { for (const P of parts) { const f = Math.min(1, dt * 11); P.o += (goal(P, -1e9) - P.o) * f; for (const m of P.marks) m.o += (goal(P, m.u) - m.o) * f; } }; lay();

    /* ----- The hand ----- */

    // The line of a cut, from its upper end to its lower one, and how far down it a height is
    const half = m => m.whole ? 118 : m.part.S.seed ? 112 : m.part.S.R * 0.72 + 38, top = m => high(m) - half(m) - 10, foot = m => high(m) + half(m) + 8, down = (m, y) => (y - top(m)) / (foot(m) - top(m)), mid = q => q.x - SL * (q.y - MID), aside = q => near ? Math.abs(mid(q) - at(near)) : 999, hit = q => { const u = q.y - K.y; return u > -150 && u < 280 && Math.abs(q.x - K.x - u * lerp(0.12, SL, K.up)) < 58; };
    const first = m => { if (!m || !m.part.S || !m.part.S.cuts) return m; return m.part.marks.filter(q => !q.done && q.set === m.set).reduce((a, q) => q.u > a.u ? q : a); }, pick = x => { aim(x); near = first(near); };
    const cut = () => {
      const m = near, y = foot(m) - 26; on = false; deep = was = 0; auto = -1; near = null; if (press) press.done = true; K.idle = 0; E.sound('k-chop', { of: now()[0], at: at(m) }); E.puff(line(at(m), y), y, { g: ',·', c: '#fff0d8', n: 5 }); made++;
      if (m.whole) { m.done = true; open = 0; } else for (const q of m.part.marks) if (q.set === m.set) q.done = true; g.p = made / total * 0.98; if (!m.whole && !free().length) away = 0;
    };
    // She is on the line as soon as the knife is near its upper end
    const start = (q, reach) => { if (!near) return; const d = down(near, q.y); if (d > -0.35 && d < reach && aside(q) < 90) { on = true; deep = clamp(d, 0, 1); was = deep; press.done = false; } };
    const needs = () => seed && open >= 1 && seed.out < 1, bed = () => { const P = parts[1], S = P.S, p = S.spot(0, S.seed[0], S.seed[1] - 6, P.tilt); return { x: 500 + p[0] + P.u * AT[0], y: MID + P.y + p[1] + P.u * AT[1] }; }, pop = () => { if (seed.out >= 0) return; seed.out = 0; seed.in = false; seed.held = null; E.sound('k-seed', { at: seed.x }); E.puff(seed.x, seed.y, { g: '·°', c: '#dff2b4', n: 9 }); };

    /* ----- The pieces ----- */

    const heap = (j, k) => [254 + j * (s.what.length > 4 ? 96 : 118) + (k % 4) * 27 + (k / 4 | 0) * 9, 226 - (k / 4 | 0) * 14 + (k % 2) * 4], count = q => q[0] === 'avocado' ? 2 * each(q) + 2 : STAY[q[1]] === 2 ? q[2] * 2 + 2 : (q[2] + 1) * (small(q) || 1); Object.defineProperty(g, 'i', { get: () => i }); g.heaps = () => piles.forEach(([art, n, o], j) => { for (let k = 0; k < n; k++) E.pic(art, ...heap(j, k), fit(art, 58, 44), o); });
    const put = (P, a, z, tilt, x, y) => { const k = E.k(), q = P.S.piece(a, z, tilt, k), c = E.c; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(q.img, Math.round(E.ox + (x + q.x) * k), Math.round(E.oy + (y + q.y) * k)); c.restore(); }, shade = (P, a, z, x, y, alpha) => { const c = E.c; c.fillStyle = 'rgba(22,6,8,' + alpha + ')'; c.beginPath(); P.S.shade(a, z).forEach(([u, v]) => c.lineTo(x + u, y + v)); c.closePath(); c.fill(); };
    const where = (P, o) => [500 + (P.u + o) * AT[0], MID + P.y + (P.u + o) * AT[1]];
    // From where they were cut to where they lie side by side: k 0..1, each a little after the one before
    const lie = (j, n, W) => { const wide = Math.min(690, n * W * 0.9); return [500 + (n > 1 ? (j / (n - 1) - 0.5) * (wide - W) : 0), MID + 14 + (j & 1) * 12]; };

    // c: 0 above the food, 1 through it and on the board
    g.blade = (c, quiet) => {
      const up = Math.round(K.up * 4) / 4, z = K.up * (62 - 88 * c), x = K.x, y = K.y - z, p = E.c, at = K.up > 0.9 && !g.over && (on || auto >= 0 || near);
      if (at && c < 0.8) { p.strokeStyle = 'rgba(24,8,8,' + (0.3 * (1 - c)).toFixed(2) + ')'; p.lineCap = 'round'; p.lineWidth = 13; p.beginPath(); p.moveTo(line(K.x, 230) + 10 * (1 - c), 230 + K.y - MID); p.lineTo(line(K.x, 430) + 10 * (1 - c), 430 + K.y - MID); p.stroke(); } if (K.up < 0.2) { p.fillStyle = 'rgba(20,6,8,.3)'; p.beginPath(); p.ellipse(x + 34, y + 64, 26, 206, -0.11, 0, TAU); p.fill(); }
      // What has gone into the food is behind it
      p.save(); if (at && z < 0) { p.beginPath(); p.moveTo(line(K.x, -400), -400 + K.y - MID); p.lineTo(line(K.x, 900), 900 + K.y - MID); p.lineTo(2400, 900); p.lineTo(2400, -400); p.closePath(); p.clip(); } E.pic('chef', x, y, 480, { up }, { turn: K.up * (1 - c) * 0.05 }); p.restore(); if (!K.used && !quiet && !over) ring(E, K.x + 14, K.y + 54, 62, 212);
    };
    const LONG = 1.75, LANDS = j => 0.3 + 0.1 * j;
    return Object.assign(g, {
      knife: K,
      down(q) {
        if (needs()) { if (seed.out < 0 && Math.hypot(q.x - seed.x, q.y - seed.y) < 70) { seed.held = { dx: seed.x - q.x, dy: seed.y - q.y, x: q.x, y: q.y, far: 0 }; return true; } return false; }
        if (away >= 0 || auto >= 0 || !free().length || !hit(q) && !inside(B.board, q.x, q.y, 1.12)) return false; if (!K.used || K.up < 0.3) E.sound('k-knife', { at: K.x }); K.used = true; press = { x: q.x, y: q.y, far: 0 }; over = q; if (!hit(q) || K.up > 0.5) pick(mid(q)); start(q, 0.5); return true;
      },
      move(q) {
        if (needs()) { const h = seed.held; if (!h) return false; h.far += Math.hypot(q.x - h.x, q.y - h.y); h.x = q.x; h.y = q.y; seed.x = q.x + h.dx; seed.y = q.y + h.dy; const b = bed(); if (Math.hypot(seed.x - b.x, seed.y - b.y) > 80) pop(); return true; }
        over = inside(B.board, q.x, q.y, 1.12) || press ? q : null; if (away >= 0 || auto >= 0) return !!press; if (!press) { if (over) pick(mid(q)); return false; } press.far += Math.hypot(q.x - press.x, q.y - press.y); press.x = q.x; press.y = q.y;
        if (on) { if (aside(q) > 190) { on = false; } else { deep = Math.max(deep, clamp(down(near, q.y), 0, 1)); if (deep >= 0.94) cut(); } return true; } if (deep > 0.02 && aside(q) > 110) return true; pick(mid(q)); start(q, 0.26); return true;
      },
      // Almost there counts; a touch without a slide is one whole slide
      up() { if (seed && seed.held) { if (seed.held.far < 10) pop(); seed.held = null; } if (press && auto < 0 && away < 0 && !press.done) { if (press.far < 10) { if (!near) pick(-1e9); if (near) auto = 0; } else if (on && deep > 0.72) auto = deep; } on = false; press = null; },
      hot: q => needs() ? Math.hypot(q.x - seed.x, q.y - seed.y) < 70 : away < 0 && (hit(q) || inside(B.board, q.x, q.y, 1.05)), nudge() { if (needs()) { pop(); return; } if (away >= 0 || auto >= 0 || press || !free().length) return; if (!K.used) E.sound('k-knife'); K.used = true; pick(-1e9); auto = 0; },
      hint() { if (needs()) return seed.out < 0 && !seed.held && { x: seed.x, y: seed.y, tx: 250, ty: 420 }; if (away >= 0 || auto >= 0 || !near) return null; const a = top(near) + 4, z = foot(near) + 6; return { x: line(at(near), a), y: a, tx: line(at(near), z), ty: z, flat: 1 }; },
      tick(dt) {
        if (away < 0) step(dt); if (seed && !told && !parts.whole.done) { told = true; E.say('El aguacate va a lo largo: un corte hasta la pepa.'); }
        if (open >= 0 && open < 1) { const had = open; open = Math.min(1, open + dt / 1.05); const k = soft(clamp((open - 0.12) / 0.8, 0, 1)), S = parts[0].S; parts[0].tilt = -1 + Math.round(k * 10) / 10; parts[1].tilt = 1 - Math.round(k * 10) / 10; parts[0].u = lerp(S.flat, S.L / 2 + 30, k); parts[1].u = -parts[0].u; if (had < 0.2 && open >= 0.2) E.sound('k-open'); if (open >= 1) E.say('Ábrelo y sácale la pepa: jálala hacia un lado.'); }
        if (seed) { const b = bed(); if (seed.in && !seed.held) { const f = open < 1 ? 1 : Math.min(1, dt * 12); seed.x += (b.x - seed.x) * f; seed.y += (b.y - seed.y) * f; } else if (seed.out >= 0) { seed.out += dt / 0.6; seed.x += (196 - seed.x) * Math.min(1, dt * 9); seed.y += (430 - seed.y) * Math.min(1, dt * 9); if (seed.out >= 1 && !seed.said) { seed.said = 1; g.pitted = true; E.say('Ahora en tajadas, a lo largo.'); pick(-1e9); } } }
        if (g.over) { press = null; over = null; } if (!near && away < 0 && free().length) pick(over ? mid(over) : -1e9); show += dt;
        // By itself: to the upper end first, and then down
        const m = away < 0 && !needs() ? near : null; if (auto >= 0 && m) { if (auto > 0 || Math.abs(K.y - top(m)) < 8 && Math.abs(K.x - line(at(m), top(m))) < 8 && K.up > 0.9) { auto = Math.min(1, auto + dt / 0.42); deep = Math.max(deep, soft(auto)); if (auto >= 1) cut(); } } else if (auto >= 0) auto = -1; else if (!on) deep = Math.max(0, deep - dt * 4);
        E.hold(AmbientSound.underKnife ? AmbientSound.underKnife(now()[0]) : '', near && (on || auto > 0) && deep > 0.08 ? clamp((deep - was) / dt / 2.6, 0, 1) : 0); was = deep;
        // Where the knife is: with her on the line; else over its upper end; and at its place when nobody needs it
        const busy = !!m && (on || auto >= 0 || !!press || !!over); K.idle = busy ? 0 : K.idle + dt; const rests = K.idle > 0.7 || !m && away >= 0.12, d = m && (on ? clamp(down(m, press.y), 0, 1) : auto >= 0 ? soft(auto) : 0), y = m ? lerp(top(m), foot(m), d) : K.y, tx = rests ? HOME[0] : m ? line(at(m), y) : K.x, ty = rests ? HOME[1] : y, e = Math.min(1, dt * (rests ? 9 : (on || auto > 0) && Math.hypot(tx - K.x, ty - K.y) < 70 ? 60 : 17)); K.x += (tx - K.x) * e; K.y += (ty - K.y) * e;
        K.up += ((rests ? 0 : 1) - K.up) * Math.min(1, dt * (rests ? 9 : 16)); if (K.up > 0.97) K.up = 1; const c = on || auto > 0 ? 0.3 + 0.7 * clamp(deep * 1.25, 0, 1) : 0; K.c += (c - K.c) * Math.min(1, dt * (c > K.c ? 26 : 14));
        if (away < 0 || g.over) return; const had = away; away += dt / LONG; if (away < 0.2) step(dt); if (had < 0.3 && away >= 0.3) E.sound('k-fall', { n: parts.reduce((a, P) => a + P.marks.length + 1, 0) }); if (away >= 1) { piles.push([now()[1], count(now()), look(now())]); if (i + 1 >= s.what.length) { g.p = 1; g.over = true; return; } i++; away = -1; lay(); }
      },
      draw() {
        base(E, 'board'); g.heaps(); const c = K.c;
        if (!g.over) {
          const [, art] = now(), l = parts.flatMap(P => pieces(P).reverse().map(q => Object.assign(q, { P }))), n = count(now()), W = STAY[art] === 2 ? fit(art, 92, 70) : fit(art, 156, 122), fine = small(now()), all = l.length; l.forEach((q, j) => { q.j = all - 1 - j; });
          const slide = q => { const j = q.j / all, k = soft(clamp((away - 0.1 - j * 0.1) / 0.2, 0, 1)); return k; }, spot = q => { const [x, y] = where(q.P, q.o), k = away < 0 || STAY[art] && !fine ? 0 : slide(q); if (!k) return { x, y, tilt: q.P.tilt }; const tilt = STAY[art] ? q.P.tilt : Math.round(k * 6) / 6, m = (q.a + q.z) / 2, p = X.at(m, 0, 0), [tx, ty] = lie(q.j, all, W); return { x: lerp(x, tx - p[0], k), y: lerp(y, ty - p[1] + 10, k) - Math.sin(k * Math.PI) * 24, tilt }; };
          // What stays where it was cut becomes the small ones there
          const left = (j, n) => { const q = l[all - 1 - Math.min(all - 1, Math.floor(j * all / n))], p = X.at((q.a + q.z) / 2, STAY[art] === 2 ? (j % 3 - 1) * 16 : fine ? (j % fine - (fine - 1) / 2) * 62 : 0, q.P.S.H), [x, y] = where(q.P, q.o); return [x + p[0], y + p[1]]; };
          const turned = q => away >= (fine && !STAY[art] ? LANDS(q.j / all) : 0.44);
          if (away < 0.12) for (const q of l) if (!q.P.S.seed || open >= 0.6) shade(q.P, q.a, q.z, ...where(q.P, q.o), 0.3); if (l[0].P.S.seed && open < 0.6) { E.c.fillStyle = 'rgba(22,6,8,.3)'; E.c.beginPath(); E.c.ellipse(508, MID + 48, 116, 74, 0.72, 0, TAU); E.c.fill(); }
          if (!(away >= 0 && l.every(turned))) for (const q of l) if (!turned(q)) { const p = spot(q); put(q.P, q.a, q.z, p.tilt, p.x, p.y); if (seed && seed.in && q.P === parts[1] && q.z === q.P.S.L / 2 && open > 0.45) E.pic('seed', seed.x, seed.y, 82); }
          // What they have become. A slice comes apart where it lands; and all of it goes to the back of the board
          if (away >= 0.3) {
            const k = soft(clamp((away - 0.76) / 0.24, 0, 1)), w0 = fine && !STAY[art] ? fit(art, 112, 62) : W, h0 = A.size(art)[1] / A.size(art)[0] * w0;
            for (let j = 0; j < n; j++) {
              const of = fine && !STAY[art] ? j / fine | 0 : 0, from = fine && !STAY[art] ? LANDS(of / all) : 0.44; if (away < from) continue; const e = back(clamp((away - from) / 0.14, 0, 1)); let x, y;
              if (STAY[art]) [x, y] = left(j, n); else if (fine) { const u = j % fine - (fine - 1) / 2, flat = w0 > h0 * 2, [lx, ly] = lie(of, all, W); x = lx + (flat ? u * 9 : u * w0 * 0.74) * e; y = ly - 8 + (flat ? u * h0 * 1.15 : (j % fine === 1 ? 20 : -6)) * e; } else [x, y] = lie(j, n, W);
              const [hx, hy] = heap(i, j); E.pic(art, lerp(x, hx, k), lerp(y, hy, k) - Math.sin(k * Math.PI) * 60, lerp(Math.round(w0 * (0.86 + 0.14 * e)), fit(art, 58, 44), k), look(now()), { turn: k * 2 * (j & 1 ? 1 : -1) * (1 - k) + (art === 'avocado-slice' ? 0.85 * (1 - k) : 0) });
            }
          }
          // Where one can cut. The line she is on is used up from above; behind the blade the food is open
          if (away < 0) {
            const seen = new Set(); for (const m of free()) {
              const P = m.part, tied = P.S && P.S.cuts, id = tied ? m.set : m; if (seen.has(id)) continue; seen.add(id); const q = tied ? first(m) : m, mine = near && (near === m || tied && near.set === m.set), a = top(q), z = foot(q), n = Math.round((z - a) / 13), skin = m.whole ? 100 : half(q) - 40;
              for (let j = 0; j <= n; j++) { const f = j / n, y = lerp(a, z, f); if (mine && deep > 0.01 && f < deep) continue; const lit = mine && !on && auto < 0 && made < 2 && Math.abs(show * 0.75 % 1.5 - f) < 0.09; E.letters('•', line(at(q), y), y, mine ? lit ? 23 : 17 : 13, lit ? '#ffe29a' : '#fff6e0', mine ? 1 : 0.42); }
              if (mine && deep > 0.02) for (let y = Math.max(a, high(q) - skin); y < Math.min(lerp(a, z, deep), high(q) + skin); y += 4.5) E.letters('•', line(at(q), y), y, 11, '#3a1610', 0.8);
              if (mine && !on && auto < 0 && made < 2) ring(E, line(at(q), a), a, 20, 16);
            }
          }
        }
        g.blade(c, needs()); if (seed && !seed.in) E.pic('seed', seed.x, seed.y, 82, null, { turn: (seed.x - 400) * 0.02 });
      }
    });
  };
})();
