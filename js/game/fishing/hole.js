/* ========================================
   FISHING / HOLE
   Opening the ice, by hand: more steps for the tray (js/game/fishing/bench.js), with the same rules. Nothing
   can go wrong, and all of it can be done by dragging, with clicks, or with Enter.

     FishBench.hole()     sweep the snow, turn the auger, take out the pieces         FishBench.skin()   a thin new skin
   Pictures: js/game/fishing/winter.js. Words: FISH.steps in js/data/ice.js.
   ======================================== */

(function () {
  const N = FishBench, V = N.verbs, { game, set, reveal, turning, touching, ring, far, spark, st, TAU } = N.kit, { clamp, lerp } = WOL, { sin, cos, min, max, hypot } = Math, R = Math.random;

  // The broom takes the snow away, and through the clear ice somebody is to be seen
  N.TOOL.barre = ['i-broom', 118, 0, 88, 62, 'cloth'];
  V.barre = (s, E) => { const g = N.rubbing(s, E, { art: 'i-patch', x: 480, y: 316, w: 560, from: { snow: 1 }, to: {}, rest: [872, 230, 0.2] }), tick = g.tick; let lx = null, n = 0; g.tick = dt => { tick(dt); const T = g.tool; if (T.on() && lx !== null && !g.over && (n += Math.abs(T.dx - lx)) > 46) { n = 0; E.puff(T.dx, T.dy, { g: '❄·*', c: '#ffffff', n: 4, up: 70, wide: 110 }); } lx = T.dx; }; return g; };

  // Round and round goes the crank, and down goes the auger
  V.taladra = function (s, E) {
    const X = 500, Y = 110, g = game(); let a = -0.5, n = 0, told = 0; const T = turning(g, X, Y, 104, d => { if (g.over) return; a += d; if ((n += d) > 1.1) { n = 0; E.sound('pen'); E.puff(X + (R() - 0.5) * 120, 356, { g: '·*❄', c: '#ffffff', n: 5, up: 90, wide: 90 }); } set(g, g.p + d / (TAU * 5.4)); const cm = Math.round(g.p * 40); if (cm >= 20 && !told) { told = 1; E.sound('tock'); } if (g.over) { E.sound('koi'); E.puff(X, 380, { g: '°o·✦', c: '#c8f0ff', n: 22, up: 170, wide: 120 }); } });
    return Object.assign(g, { down: T.down, move: T.move, up: T.up, nudge: T.nudge, hot: T.hot, hint: T.hint, tick: T.run, draw() {
      const k = Math.round(g.p * 12) / 12, dy = 18 + g.p * 128, w = cos(a); E.pic('i-slab', X, 430, 620, { k }); const c = E.c; c.save(); c.beginPath(); c.rect(X - 90, 0, 180, 372 + g.p * 152); c.clip(); E.pic('i-auger', X, 230 + dy, 118, null, { flip: sin(a * 1.5) < 0 }); c.restore(); E.pic('i-crank', X, Y + dy * 0.42 - 6, 60 + Math.abs(w) * 150, null, { flip: w < 0 }); const hx = X + w * 92, hy = Y + dy * 0.42 + sin(a) * 26; E.letters('●', hx, hy, 34, '#e0405c', 1); E.letters(Math.round(g.p * 40) + ' cm', X + 186, 392 + g.p * 120, 30, '#ffffff', 1, true); if (!g.p) ring(E, X, Y + 6, 128, 58);
    } });
  };

  // The skimmer: each piece it touches comes out
  const BITS = [[360, 330], [455, 392], [560, 350], [640, 402], [500, 316], [590, 300], [420, 300]];
  V.cuela = function (s, E) {
    const out = []; const o = { tool: ['i-skim', 210, [-34, 34], 'plop'], marks: s.few ? BITS.slice(0, 4) : BITS, hits: 1, ink: '#ffe08a', rest: [860, 210], hit(m) { out.push({ m, t: 0 }); E.puff(m.x, m.y, { g: '°o·', c: '#d8f6ff', n: 6, up: 80 }); }, draw(p, all) { E.pic('i-hole', 500, 330, 640); all.forEach((m, i) => { if (!m.k) E.pic('i-chunk', m.x + sin(E.t * 0.9 + i * 2) * 5, m.y + cos(E.t * 1.2 + i) * 3, 74 + i % 3 * 12, { s: i }, { turn: sin(E.t * 0.5 + i) * 0.16 }); }); for (const q of out) { q.t = min(1, q.t + 0.03); const e = q.t; E.pic('i-chunk', lerp(q.m.x, 150 + q.m.i * 22, e), lerp(q.m.y, 470 - q.m.i % 2 * 16, e) - sin(e * Math.PI) * 120, 74, { s: q.m.i }, { turn: e * 2 }); } } }; return touching(s, E, o);
  };
  // Three places where it gives way, two taps each
  V.capita = function (s, E) { const o = { tool: ['i-pick', 170, [-62, -78], 'tock'], marks: [[400, 340], [520, 380], [590, 320]], hits: 2, swing: 1, ink: '#d8486f', hit(m) { E.puff(m.x, m.y, { g: '✦*·', c: '#ffffff', n: 9, up: 90 }); E.sound(m.k > 1 ? 'snip' : 'tock'); }, draw(p, all) { E.pic('i-hole', 500, 330, 640, { skin: 1 }); if (p > 0) E.pic('i-hole', 500, 330, 640, null, { alpha: p >= 1 ? 1 : p * 0.5 }); const c = E.c; for (const m of all) if (m.k) { c.strokeStyle = '#1c4c84'; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + m.i, r = m.k * 34; c.lineWidth = 4; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x + cos(an + 0.2) * r * 0.5, m.y + sin(an + 0.2) * r * 0.3); c.lineTo(m.x + cos(an) * r, m.y + sin(an) * r * 0.6); c.stroke(); } } } }; return touching(s, E, o); };

  N.hole = () => [st('barre', ''), st('taladra', ''), st('cuela', '')]; N.skin = () => [st('capita', ''), st('cuela', '', { few: 1 })]; void clamp; void max; void hypot; void far; void spark; void reveal;
})();
