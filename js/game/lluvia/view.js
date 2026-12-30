/* ========================================
   THE RAIN SONG / VIEW (js/game/lluvia/view.js)
   The same storm as Lluvia de Corazones (js/themes/heart-rain.js draws all of it), seen from the wet planks and
   a little from below: five bowls before us, him with the guitar, her beside the bowls, whoever has
   arrived around them. Theme 'rain-bowls', in fine letters; not one of the weathers she can pick.

     const V = Weather.scene.S.show
     V.track            the falling notes (js/game/lluvia/track.js)
     V.dress(o)         what is hers: { bowls, drops, lights, cushions, guitars }, ids of js/data/lluvia.js
     V.mood(tint, meter)     the colour of the evening for this song ([r, g, b] or null), and how many beats a bar has
     V.hit(k, power, note)   the bowl rings (note: the one that came down into it): rings in its water, a crown of drops, steam
     V.miss(k, side)    a drop bursts beside it
     V.pour(k)          a long one runs into it
     V.pluck(note)      his fingers; note of the score (js/data/lluvia.js)      V.grip(note)   a moment before: his left hand is on its way
     V.fill(level)      how full the bowls are, 0 .. 1          V.wake(n)       how awake the evening is, 0 .. 3
     V.beat(power)      the big heart
     V.time(beat)       where the song is, for everybody who moves with it; null = nobody plays
     V.bowlAt(x, y)     which bowl is there (cells), or -1        V.bowls[k]   { x, y, rx, ry, ... } units
   Units: x in cells, y in cells times S.aspect.
   ======================================== */

(function () {
  const { Noise, clamp, lerp, smooth, damp, glyph, Color, SubBuffer } = WOL, HR = WOL.HeartRain, TAU = Math.PI * 2, { sin, cos, exp, abs, floor, ceil, round, hypot, min, max, PI } = Math;
  const QUIET = matchMedia('(prefers-reduced-motion: reduce)');
  const HEART = glyph('♥'), [DOT, RING, TICK, SMALL, FLAT] = Array.from('·°\'•_').map(glyph), PLACE = [-80, -40, 0, 40, 79], SIZE = [43, 39, 38, 36, 35], LOW = [17, 22, 24, 22, 17];
  const HIM = { body: '#6b3a5c', shade: '#2a1030', rim: '#ffa4ac', rimSide: 1, rimPower: 0.95, show: 0.74, warm: 0.5, warmReach: 0.9, warmColor: '#ffb070' }, HER = Object.assign({}, HIM, { rimSide: -1 });
  const LAYERS = ['br', 'bg', 'bb', 'lr', 'lg', 'lb', 'cov', 'lov', 'gl', 'ir', 'ig', 'ib', 'ia', 'glow', 'flags'], DRY = { update() {}, draw() {}, spawn: () => null };

  // A picture laid on the scene, with the light of the moment
  function over(fb, src, ox, oy, L, alpha) {
    const [R, G, B] = L, a = alpha === undefined ? 1 : alpha; ox = round(ox); oy = round(oy);
    for (let r = max(0, -oy); r < src.rows && r + oy < fb.rows; r++) for (let c = max(0, -ox), s = r * src.cols + c; c < src.cols && c + ox < fb.cols; c++, s++) {
      const p = src.cov[s], q = src.lov[s]; if (p < 0.02 && q < 0.02 && !src.gl[s]) continue; const d = (r + oy) * fb.cols + c + ox;
      fb.halves(d, src.br[s] * R, src.bg[s] * G, src.bb[s] * B, p * a, src.lr[s] * R, src.lg[s] * G, src.lb[s] * B, q * a);
      if (src.gl[s]) fb.ink(d, src.gl[s], src.ir[s] * R, src.ig[s] * G, src.ib[s] * B, src.ia[s] * a, 0.03);
    }
  }
  // The same upside down in the wet wood
  function under(fb, src, ox, line, from, n, tint, a) {
    ox = round(ox); for (let r = 0; r < n && line + r < fb.rows; r++) { const y = from - r; if (y < 0) break; const k = a * (1 - r / n); for (let c = max(0, -ox); c < src.cols && c + ox < fb.cols; c++) { const s = y * src.cols + c, p = src.cov[s], q = src.lov[s]; if (p < 0.05 && q < 0.05) continue; fb.halves((line + r) * fb.cols + c + ox, src.lr[s] * tint[0], src.lg[s] * tint[1], src.lb[s] * tint[2], q * k, src.br[s] * tint[0], src.bg[s] * tint[1], src.bb[s] * tint[2], p * k); } }
  }
  // The same picture half a letter lower: how much a bowl gives when a drop hits it
  function sink(src) { const o = new src.constructor(src.cols, src.rows, src.atlas), n = src.cols; for (const [A, B] of [['br', 'lr'], ['bg', 'lg'], ['bb', 'lb'], ['cov', 'lov']]) for (let i = 0; i < src.br.length; i++) { o[B][i] = src[A][i]; o[A][i] = i >= n ? src[B][i - n] : 0; } for (const k of ['gl', 'ir', 'ig', 'ib', 'ia']) o[k].set(src[k]); return o; }
  function shade(fb, S, x, y, rx, ry, k) {
    const a = S.aspect; for (let H = max(0, floor((y - ry) / a * 2)); H <= min(fb.rows * 2 - 1, (y + ry) / a * 2); H++) for (let X = max(0, floor(x - rx)); X <= min(fb.cols - 1, x + rx); X++) {
      const u = (X + 0.5 - x) / rx, v = ((H + 0.5) / 2 * a - y) / ry, d = 1 - u * u - v * v; if (d <= 0) continue; const i = (H >> 1) * fb.cols + X, m = 1 - k * min(1, d * 1.6), half = (H & 1) ? [fb.lr, fb.lg, fb.lb] : [fb.br, fb.bg, fb.bb];
      for (const p of half) p[i] *= m; if (H & 1) { fb.ir[i] *= m; fb.ig[i] *= m; fb.ib[i] *= m; }
    }
  }

  /* ---------- Where everything is ---------- */
  function layout(S) {
    const W = S.cols, H = S.rows * S.aspect, u = min(W / 384, H / 200);
    const G = S.G = { u, W, H, vx: W * 0.545, hor: H - 86 * u, back: H - 55 * u, front: H - 7.5 * u };
    G.him = { x: W * 0.153, y: H - 6 * u, scale: 122 * u }; G.her = { x: W * 0.885, y: H - 13 * u, scale: 112 * u }; return G;
  }
  const POV = {
    hearts: DRY,
    place(S) {
      const G = layout(S), a = S.aspect; S.u = G.u * 1.15; S.hor = round(G.hor / a); S.floor = S.rows; S.hr = 37 * G.u; S.tx = G.vx; S.ty = (G.hor - 74 * G.u) / a;
    },
    people(S) {
      const { u, him, her } = S.G, a = S.aspect; S.tiny = new SubBuffer(ceil(46 * u) + 6, ceil(46 * u / a) + 4, S.atlas); S.flash.next = 1e9; S.pair.ux = -999;
      S.show = view(S);
    },
    update(S, dt) { S.flash.next = 1e9; S.show.update(dt); }
  };

  function view(S) {
    const G = S.G, u = G.u, a = S.aspect, A = LluviaArt(S), LANE = LluviaTrack.COLOURS.agua.map(Color.hex), V = { S, lane: LANE, over: -1, has: {} }, R = S.rand, deck = A.deck({ vx: G.vx, hor: G.hor, back: G.back, front: G.front, board: 19 * u });
    const h2 = a / 2; let t = 0, song = null, still = 9, plucks = 0, blooms = [], drops = [], splats = [], pour = 0, wait = 1, reach = 0, reachTo = 0, tap = 0, rise = 0, level = 0;
    V.bowls = PLACE.map((p, k) => { const b = A.bowl(k, SIZE[k] * u, LluviaBag.with('bowls')), X = G.vx + p * u, Y = G.H - LOW[k] * u; return Object.assign(b, { k, left: round(X - b.cx), topRow: round((Y - b.foot) / a), rings: [], lit: 0, near: 0, hot: 0, jump: 0 }); });
    for (const b of V.bowls) { b.wx = b.left + b.x; b.wy = b.topRow * a + b.y; b.base = b.topRow * a + b.foot; b.low = sink(b.fb); }
    const track = V.track = LluviaTrack(S, V, LANE);

    /* ---------- The two of them ---------- */
    const who = (only, at, look, o) => WOL.placeCouple(S, Object.assign({ only, x: at.x, y: at.y / a, scale: at.scale, pose: 'sitting', sit: true, context: 'rain', lighting: only === 'he' ? HIM : HER }, o));
    const he = V.he = S.couple = who('he', G.him, 'down', { facing: 'front', seat: 25 * u }), she = V.she = who('she', G.her, 'at', { facing: 'left', seat: 12 * u });
    he.pose('sitting', { sit: true, seconds: 0, look: 'down', hands: ['grab', 'grab'] }); she.pose('sitting', { sit: true, seconds: 0, look: 'at', at: V.eye = { x: V.bowls[2].wx, y: V.bowls[2].wy / a }, hands: ['lap', 'grab'] });
    let gtr = A.guitar(88 * u, 0.36, LluviaBag.with('guitars')), tint = [1, 1, 1], tone = tint, meter = 4; const lamps = LluviaLights(S, u), hands = [{ x: 0, y: 0 }, { x: 0, y: 0 }], fret = { now: 2, to: 2 }, strum = { x: 0, y: 0, k: 0 }, lines = [0, 0, 0, 0, 0, 0];
    const her = { x: 0, y: 0 }; let due = 1, since = 1; let gx = 0, gy = 0;

    /* ---------- Whoever has arrived ---------- */
    const list = WOL.Pack ? WOL.Pack.list() : [], PETS_AT = {
      cat: { x: 0.703, y: 52, s: 0.6, face: 'left', pose: 'sitting' }, luna: { x: 0.228, y: 8, s: 0.66, face: 'right', pose: 'loaf' }, dog: { x: 0.071, y: 50, s: 0.58, face: 'right', pose: 'sitting' },
      saga: { x: 0.934, y: 50, s: 0.48, face: 'left', pose: 'lying' }, pup: { x: 0.955, y: 5, s: 0.7, face: 'left', pose: 'sitting' }
    };
    V.pets = list.filter(k => PETS_AT[k]).map((kind, i) => { const P = PETS_AT[kind], p = WOL.placePet(S, { kind, x: G.W * P.x, y: (G.H - P.y * u) / a, scale: 110 * u * P.s, pose: P.pose, facing: P.face, shy: true, context: 'rain', lighting: Object.assign({}, HIM, { rimSide: P.x < 0.53 ? 1 : -1, show: kind === 'luna' ? 1 : 0.8 }) }); p.rainAt = P; p.rainWho = kind; p.rainNext = 2 + i * 1.7; return p; });

    /* Drops thrown up by a hit. They have weight: up fast, a moment at the top, down faster, and where they land
       there is a small flat ring. b: the bowl they come from; what falls back into it makes no ring on the wood */
    function spray(b, x, y, vx, vy, c) {
      if (drops.length > 150) return; const q = { x, y, vx: vx * u, vy: vy * u, c: c || [1, 0.88, 0.92], heart: !!c, t: 0, end: y }, T = 2 * -q.vy / (185 * u), X = x + q.vx * T;
      q.end = b && abs(X - b.wx) < b.rim ? y + 1 : (b ? b.base : y) + (R() - 0.3) * 6 * u; q.home = b && q.end === y + 1; drops.push(q);
    }
    /* ---------- What the game tells ---------- */
    V.hit = (k, power, note) => {
      const b = V.bowls[k], c = LANE[k], x = b.wx, y = b.wy / a, p = power === undefined ? 0.8 : power; b.rings.push({ t: 0, p }); if (b.rings.length > 5) b.rings.shift(); b.lit = 1; b.jump = 1; still = 0; V.last = k; if (note) track.dive(note);
      for (let i = 0, n = QUIET.matches ? 5 : 8 + round(6 * p); i < n; i++) { const s = (i + R()) / n * 2 - 1; spray(b, x + s * b.rx * 0.45, b.wy, s * (24 + 20 * R()), -(46 + 40 * R()) * (1 - abs(s) * 0.35) * (0.6 + 0.5 * p), i % 3 ? null : c); }
      blooms.push({ t: 0, k, x, y: b.wy, c, p, seed: R() * 40, steam: p > 0.45 }); if (blooms.length > 12) blooms.shift(); S.lights.push({ x, y, c, k: 0.7 * p, w: 15 * u });
    };
    V.pour = k => { const b = V.bowls[k]; b.lit = max(b.lit, 0.55); b.rings.push({ t: 0, p: 0.42 }); if (b.rings.length > 5) b.rings.shift(); still = 0; V.last = k; reachTo = max(reachTo, 0.7); for (let i = 0; i < 2; i++) spray(b, b.wx + (R() - 0.5) * 5 * u, b.wy, (R() - 0.5) * 26, -(26 + 18 * R()), i ? LANE[k] : null); };
    // He plays one of her notes back to her: its bowl remembers it
    V.echo = k => { const b = V.bowls[k]; b.lit = max(b.lit, 0.8); b.rings.push({ t: 0, p: 0.5 }); if (b.rings.length > 5) b.rings.shift(); blooms.push({ t: 0, k, x: b.wx, y: b.wy, c: LANE[k], p: 0.5, seed: R() * 40, steam: true }); if (blooms.length > 12) blooms.shift(); };
    V.miss = (k, side) => { const b = V.bowls[k], x = b.wx + (side || (R() < 0.5 ? -1 : 1)) * (b.rim + 7 * u), y = b.base - 1 * u; for (let i = 0; i < 9; i++) spray(null, x, y, (i / 4 - 1) * 26 + (R() - 0.5) * 8, -(20 + 22 * R()), i % 3 ? null : LANE[k]); splats.push({ x, y, t: 0, c: LANE[k], r: 5 }); };
    V.dress = o => {
      const h = V.has; if (o.bowls !== h.bowls) { h.bowls = o.bowls; for (const b of V.bowls) { b.fb = A.bowl(b.k, SIZE[b.k] * u, o.bowls).fb; b.low = sink(b.fb); } } if (o.guitars !== h.guitars) { h.guitars = o.guitars; gtr = A.guitar(88 * u, 0.36, o.guitars); } if (o.cushions !== h.cushions) { h.cushions = o.cushions; V.cushion = null; }
      if (o.drops !== h.drops) { h.drops = track.style = o.drops; (LluviaTrack.COLOURS[o.drops] || LluviaTrack.COLOURS.agua).forEach((c, k) => { LANE[k] = Color.hex(c); }); } if (o.lights !== h.lights) { h.lights = o.lights; if (V.back) V.back.done = false; }
    };
    V.has = { bowls: LluviaBag.with('bowls'), guitars: LluviaBag.with('guitars') };
    V.mood = (c, m) => { tone = c || [1, 1, 1]; meter = track.meter = m || 4; };
    // Over the finished water and sky: the colour of this song, then her lights
    V.dusk = fb => {
      const [r, g, b] = tint; if (abs(r - 1) + abs(g - 1) + abs(b - 1) > 0.01) for (let i = 0, n = min(fb.n, ceil((G.back + 2 * u) / a) * fb.cols); i < n; i++) { fb.br[i] *= r; fb.bg[i] *= g; fb.bb[i] *= b; fb.lr[i] *= r; fb.lg[i] *= g; fb.lb[i] *= b; fb.ir[i] *= r; fb.ig[i] *= g; fb.ib[i] *= b; }
      if (V.has.lights) lamps.draw(fb, V.has.lights, G, S.t);
    };
    V.touch = k => { V.last = k; reachTo = 1; tap = 1; };              // it was her hand
    V.fill = v => { level = v; };                             // the rain fills the bowls little by little
    V.wake = n => { track.wakes = n; };
    V.beat = p => { HR.beat(S, p); S.nextBeat = 1.62; };
    V.time = b => { song = b; track.beat = b; };
    V.pluck = n => {
      if (n.slide) return; lines[n.line] = 1; strum.k = 0.55 + 0.6 * n.p; strum.line = n.line; strum.low = n.low;
    };
    V.grip = n => {
      // Where the left hand has to be for this bass: higher notes on a string lie nearer to the body
      if (n.low) fret.to = { 53: 3, 52: 2, 51: 1.4, 50: 2, 49: 4, 48: 3, 47: 2, 43: 3, 42: 2.4, 41: 1.2, 40: 2, 45: 0.8, 38: 3 }[n.m] || 2;
    };
    V.bowlAt = (x, y) => { let best = -1, d0 = 1; for (const b of V.bowls) { const v = (y * a - (b.wy + b.base) / 2) / ((b.base - b.wy) / 2 + 9 * u), h = (x - b.wx) / (b.rim + 3 * u), d = max(abs(h), abs(v)); if (d < d0) { d0 = d; best = b.k; } } return best; };
    /* ---------- Every frame ---------- */
    V.update = dt => {
      // Sky and water move slowly: at sixty pictures a second every other one is enough for them
      since += dt; V.turn = since < 0.03 && !!V.back && V.back.done; if (!V.turn) since = 0;
      t += dt; still += dt; tint = tint.map((v, i) => v + (tone[i] - v) * min(1, dt * 0.8)); rise += (level - rise) * min(1, dt * 0.8); track.update(dt); const next = track.notes.reduce((p, n) => !n.held && !n.free && !n.lost && n.left > -0.05 && n.left < 1.3 && (!p || n.left < p.left) ? n : p, null), aim = next && track.at(next.k, next.left), awake = track.w; const playing = song !== null, beat = playing ? song : t * 0.7, sway = QUIET.matches ? 0 : playing ? 1 : 0.3;
      for (const b of V.bowls) { b.lit = max(0, b.lit - dt * 1.5); b.jump = max(0, b.jump - dt * 7); b.near += (b.want - b.near || 0) * min(1, dt * 14); b.want = 0; for (const r of b.rings) r.t += dt; b.rings = b.rings.filter(r => r.t < 1.9); }
      for (const n of track.notes) if (n.left < 0.9 && !n.lost && !n.free) V.bowls[n.k].want = max(V.bowls[n.k].want, smooth(0.9, 0, n.left));
      for (const q of drops) { q.t += dt; q.vy += 185 * u * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.vy > 0 && q.y >= q.end) { q.gone = true; if (!q.home && q.end > G.back) splats.push({ x: q.x, y: min(q.end, G.front - u), t: 0, c: q.c, r: 2.4 }); } } drops = drops.filter(q => !q.gone);
      // The rain on the planks
      if (!QUIET.matches) for (pour += dt * 34; pour > 1; pour--) { const y = G.back + 2 * u + (G.front - G.back - 3 * u) * Math.sqrt(R()); splats.push({ x: R() * G.W, y, t: -0.02 * R(), c: [1, 0.78, 0.86], r: 1.2 + 2.2 * R() * (y - G.hor) / (G.front - G.hor), rain: true }); }
      for (const q of splats) q.t += dt / 0.42; splats = splats.filter(q => q.t < 1);
      for (const b of blooms) b.t += dt; blooms = blooms.filter(b => b.t < 1.75);
      // Now and then a drop finds a bowl by itself while nobody plays
      if (!playing && still > 2.5 && (wait -= dt) < 0) { wait = 1.4 + R() * 2.6; const k = R() * 5 | 0; V.bowls[k].rings.push({ t: 0, p: 0.4 }); if (V.ondrop) V.ondrop(k); for (let i = 0; i < 3; i++) spray(V.bowls[k], V.bowls[k].wx, V.bowls[k].wy, (R() - 0.5) * 18, -28 - 14 * R()); }

      // He: the whole body goes with the bar, the head with the beat, the fingers with every note
      const bar = beat * PI / meter, nod = exp(-3.2 * (beat - floor(beat)));
      he.tilt = sway * 0.022 * sin(bar); he.bow = sway * (0.02 + 0.026 * nod); he.turnHead = sway * 0.12 * sin(bar * 0.5 + 0.6);
      if ((V.glance = (V.glance || 5) - dt) < 0) { V.up = !V.up; V.glance = V.up ? 2.2 + R() * 2 : 5 + R() * 5; if (V.up) he.look(she.anchor('her-head')); else he.look('down'); }
      const ch = he.joint_('chest', V.ch || (V.ch = {})), hip = he.joint_('hip', V.hp || (V.hp = {}));
      const hx = lerp(ch.x, hip.x, 0.6) + 2 * u, hy = lerp(ch.y, hip.y, 0.62) * a + 1.5 * u; gx = hx - gtr.hole[0]; gy = hy - gtr.hole[1];
      fret.now += (fret.to - fret.now) * min(1, dt * 9); strum.k = max(0, strum.k - dt * 7); for (let i = 0; i < 6; i++) lines[i] = max(0, lines[i] - dt * 2.6);
      // The right hand rests over the strings and opens a little for every finger; the thumb goes the other way
      const P0 = gtr.map(27, -1), want = strum.k * (strum.low ? 1.6 : -1.5) * u; strum.y += (want - strum.y) * min(1, dt * 26); const F0 = gtr.fret(fret.now + 0.6);
      hands[0].x = gx + P0[0] + strum.y * 0.35; hands[0].y = (gy + P0[1] + strum.y) / a; hands[1].x = gx + F0[0]; hands[1].y = (gy + F0[1] + 2.4 * u) / a;
      // The two are painted anew in the frames in which the sky stays as it was (`turn`, below)
      due += dt; const paint = V.turn || due > 0.034; if (paint) { due = 0; he.grab(1, hands[0], 0.16); he.grab(0, hands[1], 0.2); } he.update(dt);

      // She: leans with him, and looks where it rings
      she.tilt = -sway * 0.026 * sin(bar + 0.5); she.bow = sway * 0.018 * nod; const e = V.eye, L = aim, b = V.bowls[V.last === undefined ? 2 : V.last];
      const ex = L ? L.x : still < 3 ? b.wx : he.at.x, ey = (L ? L.y : still < 3 ? b.wy : G.hor) / a; e.x += (ex - e.x) * min(1, dt * 3.5); e.y += (ey - e.y) * min(1, dt * 3.5);
      // Her hand goes out to the bowl she plays, and back to her lap
      tap = max(0, tap - dt * 5.5); reachTo = max(0, reachTo - dt * 1.7); reach += (min(1, reachTo * 1.6) - reach) * min(1, dt * 16); const sx = G.her.x - 21 * u, sy = G.her.y - 27 * u, tx = lerp(sx, b.wx, 0.42), ty = sy - 6 * u; her.x = lerp(sx, max(tx, sx - 26 * u), reach); her.y = (lerp(sy, ty, reach) - 5 * u * sin(reach * PI) + 6 * u * reach * sin(tap * PI)) / a; if (paint) she.grab(1, her, 0.12); she.update(dt);

      for (const p of V.pets) listen(p, dt, beat, playing, next, aim, awake); };

    /* Each of them has a way of its own to listen. What they do begins on a beat; when the evening is awake they dance */
    const LATE = { cat: 0, dog: 0.5, saga: 1, luna: 0.25, pup: 0.75 };
    function listen(p, dt, beat, playing, next, aim, awake) {
      const k = p.rainWho, dance = playing && !QUIET.matches ? smooth(1.1, 2, awake) : 0, sway = playing && !QUIET.matches ? (k === 'luna' || k === 'pup' ? 0.035 : 0.012) + 0.04 * dance : 0; p.rainNext -= dt; p.tilt = (p.tilt || 0) + (sway * sin(beat * PI / 2 + LATE[k] * 2) - (p.tilt || 0)) * min(1, dt * 7);
      const now = floor(beat + LATE[k]), on = now !== p.rainBeat; p.rainBeat = now;
      if (p.rainNext < 0 && (on || !playing)) {
        const one = l => l[R() * l.length | 0]; p.rainNext = (playing ? 2.4 - dance : 4) + R() * 3;
        if (dance > 0.5 && k !== 'saga' && R() < 0.55) p.hop(k === 'luna' ? 0.25 : 0.42);
        else if (k === 'cat') { if (next && next.k > 2) { p.pose('pawing', { seconds: 0.3, then: [0.7, 'sitting'] }); p.hop(0.3); } else p.habit(one(['ears', 'tilt', 'look', 'paw'])); }            // she wants to catch the drops
        else if (k === 'dog') p.habit(one(['tilt', 'thump', 'ears', 'tilt'])); else if (k === 'saga') p.habit(one(['ears', 'yawn', 'thump'])); else if (k === 'luna') p.habit(one(['slow', 'ears', 'slow', 'wash'])); else { if (R() < 0.5) p.hop(0.5); else p.habit(one(['wiggle', 'tilt', 'shake'])); }
      }
      if (aim) p.look({ x: aim.x, y: aim.y / a }); else if (still > 2) p.look(null); p.update(dt);
    }

    /* ---------- Drawing ---------- */
    const glow = () => 0.8 + 0.3 * min(1.3, S.glow) + 0.16 * min(1, track.w);
    V.planks = fb => {
      const { cols, rows } = fb, src = deck.fb, W = deck.wet, g = glow(), hor = S.hor, mid = G.vx, deep = G.front - G.back;
      for (let r = 0; r < src.rows; r++) {
        const y = (r + deck.r0 + 0.5) * a, k = clamp((y - G.back) / deep, 0, 1), m = max(0, min(hor - 1, round(2 * hor - (r + deck.r0) * 1.0 - 1))), low = y < G.front ? 1 : 0;
        for (let c = 0, s = r * cols; c < cols; c++, s++) {
          if (!src.gl[s] && src.cov[s] < 0.05) continue; const d = (r + deck.r0) * cols + c, dx = (c - mid) / (118 * u), pool = exp(-dx * dx) * (0.62 - 0.22 * k) * g, L = 0.56 + pool * 0.75, w = low * W[s] * (0.62 - 0.26 * k);
          // The planks are wet: what stands in the sky lies on them, torn along the grain
          const n = (sin(c * 0.33 + r * 2.1 + S.t * 1.1) + sin(c * 0.121 - r * 3.7 - S.t * 0.7)) * 0.45, x = clamp(round(c + n * 3.2), 0, cols - 1), j = m * cols + x, e = fb.gl[j] ? fb.ia[j] * 0.35 : 0, R0 = lerp(fb.lr[j], fb.ir[j], e) * w, G0 = lerp(fb.lg[j], fb.ig[j], e) * w * 0.86, B0 = lerp(fb.lb[j], fb.ib[j], e) * w;
          fb.halves(d, src.br[s] * L + R0, src.bg[s] * L * 0.96 + G0, src.bb[s] * L + B0, src.cov[s], src.lr[s] * L + R0, src.lg[s] * L * 0.96 + G0, src.lb[s] * L + B0, 1);
          fb.ink(d, src.gl[s], min(1.1, src.ir[s] * L + R0 * 1.25), min(1.05, src.ig[s] * L + G0 * 1.25), min(1.1, src.ib[s] * L + B0 * 1.25), src.ia[s], 0.02 + 0.12 * (R0 > 0.4 ? R0 : 0));
        }
      }
    };
    function seats(fb) {
      // His stool and her cushion, in blocks of letters like the rest
      const st = V.stool || (V.stool = S.paint(ceil(40 * u), ceil(30 * u / a), c => { c.scale(u, u); const g = c.createLinearGradient(0, 0, 40, 0); g.addColorStop(0, '#5a2a22'); g.addColorStop(0.4, '#b06a44'); g.addColorStop(1, '#5e2a2a'); for (const x of [7, 29]) { c.fillStyle = '#3a1820'; c.fillRect(x - 0.6, 6, 5, 23); c.fillStyle = g; c.fillRect(x, 6, 3.6, 22); } c.fillStyle = '#4a2220'; c.fillRect(8, 17, 24, 2.6); c.fillStyle = '#34141c'; c.beginPath(); c.ellipse(20, 6, 18, 4.4, 0, 0, TAU); c.fill(); c.fillStyle = g; c.beginPath(); c.ellipse(20, 4.8, 17.4, 3.9, 0, 0, TAU); c.fill(); }, { ramp: 'bark', fill: 0.95, ink: 1.1, grain: 0.04 }));
      over(fb, st, G.him.x - 20 * u, (G.him.y - 26 * u) / a, [0.8, 0.74, 0.8]);
      const cu = V.cushion || (V.cushion = A.cushion(V.has.cushions, u));
      over(fb, cu, G.her.x - 33 * u, (G.her.y - 18 * u) / a, [0.86, 0.8, 0.86]);
    }
    const WETWOOD = [0.62, 0.5, 0.6];
    V.behind = fb => {
      for (const p of V.pets) if (p.rainAt.y > 30) { p.reflect(fb, { y: round(p.at.y), alpha: 0.34, tint: WETWOOD }); shade(fb, S, p.at.x, p.at.y * a, p.width * 0.55, 3 * u, 0.4); p.draw(fb); }
    };
    V.her = fb => { shade(fb, S, G.her.x, G.her.y + 1 * u, 34 * u, 6 * u, 0.55); she.reflect(fb, { y: round(G.her.y / a) + 1, alpha: 0.3, tint: WETWOOD }); seats(fb); she.draw(fb); };
    /* The guitar lies on him, and his arms on the guitar: what was painted under it along both forearms comes back on top */
    const keep = {}, bare = {};
    V.him = fb => {
      shade(fb, S, G.him.x, G.him.y + 1 * u, 36 * u, 6 * u, 0.55); const X = round(gx), Y = round(gy / a), n = fb.n; if (!bare.br || bare.n !== n) { bare.n = n; for (const k of ['br', 'lr', 'gl']) bare[k] = new fb[k].constructor(n); } for (const k of ['br', 'lr', 'gl']) bare[k].set(fb[k]); he.draw(fb); if (!keep.a || keep.n !== n) { keep.n = n; keep.a = LAYERS.map(k => [k, keep[k] = new fb[k].constructor(n)]); }
      const r0 = max(0, Y), r1 = min(fb.rows, Y + gtr.h); for (const [k, v] of keep.a) v.set(fb[k].subarray(r0 * fb.cols, r1 * fb.cols), r0 * fb.cols);
      over(fb, gtr.fb, X, Y, [0.98, 0.9, 0.94]); strings(fb, X, Y * a);
      for (let i = 0; i < 2; i++) {
        const el = he.joint_('elbow' + i, V['el' + i] || (V['el' + i] = {})), ha = he.joint_('hand' + i, V['ha' + i] || (V['ha' + i] = {})), fore = i === 1, dx = ha.x - el.x, dy = (ha.y - el.y) * a, l2 = dx * dx + dy * dy || 1;
        // The left arm comes from below the neck: only its fingers lie on top
        for (let r = max(r0, floor(min(el.y, ha.y) - 6 * u)); r < min(r1, ceil(max(el.y, ha.y) + 6 * u)); r++) for (let c = max(0, floor(min(el.x, ha.x) - 8 * u)); c <= min(fb.cols - 1, ceil(max(el.x, ha.x) + 8 * u)); c++) {
          const px = c + 0.5 - el.x, py = (r + 0.5 - el.y) * a, s = clamp((px * dx + py * dy) / l2, 0, 1.06), d = hypot(px - dx * s, py - dy * s), w = s > 0.86 ? 5.2 * u : lerp(5.6, 4.2, s) * u; if (d > w || !fore && s < 0.84) continue; const j = r * fb.cols + c; if (keep.br[j] === bare.br[j] && keep.lr[j] === bare.lr[j]) continue; for (const [k, v] of keep.a) fb[k][j] = v[j];
        }
      }
    };
    // Six strings; the one that was plucked swings and shines for a moment
    function strings(fb, X, Y) {
      for (let i = 0; i < 6; i++) { const k = lines[i], p = gtr.string(i, 14), q = gtr.string(i, 104), n = ceil(hypot(q[0] - p[0], q[1] - p[1])); for (let s = 0; s <= n; s++) { const e = s / n, wob = k * sin(t * 70 + i) * sin(e * PI) * 0.8 * u, x = X + lerp(p[0], q[0], e), y = (Y + lerp(p[1], q[1], e) + wob) / a, c = floor(x), r = floor(y); if (!fb.inside(c, r)) continue; const d = r * fb.cols + c, half = y - r < 0.5, m = 0.2 + 0.65 * k, A0 = half ? [fb.br, fb.bg, fb.bb] : [fb.lr, fb.lg, fb.lb]; A0[0][d] += (1 - A0[0][d]) * m; A0[1][d] += (0.93 - A0[1][d]) * m; A0[2][d] += (0.8 - A0[2][d]) * m; if (k > 0.2) fb.ink(d, DOT, 1, 0.95, 0.84, k * 0.8, k * 0.4); } }
    }
    V.vessels = fb => {
      const g = glow(), L = [0.86 + 0.14 * g, 0.78 + 0.14 * g, 0.84 + 0.14 * g];
      for (const b of V.bowls) {
        const c = LANE[b.k], e = b.lit * b.lit, M = L.map((v, i) => v * (1 + 0.3 * e * c[i])), foot = round(b.base / a);
        shade(fb, S, b.wx, b.base - 0.5 * u, b.half * 1.55, 4.6 * u, 0.62); under(fb, b.fb, b.left, foot, b.h - 2, 6, [0.66, 0.5, 0.58], 0.5); over(fb, b.jump > 0.35 ? b.low : b.fb, b.left, b.topRow, M); water(fb, b, c);
      }
    };
    /* The water in a bowl: the sky in it, rings that run to the wall and back, and the light of the heart
       that is on its way down to it */
    function water(fb, b, c) {
      const { wx } = b, wy = b.wy + (0.9 - 1.9 * rise) * u + (b.jump > 0.35 ? h2 : 0), rx = b.rx * (0.985 + 0.03 * rise), ry = b.ry, near = b.near, y0 = floor((wy - ry) / a * 2), y1 = ceil((wy + ry) / a * 2);
      for (let H = y0; H <= y1; H++) for (let X = floor(wx - rx); X <= wx + rx; X++) {
        const p = (X + 0.5 - wx) / rx, v = ((H + 0.5) / 2 * a - wy) / ry, d = hypot(p, v); if (d > 1 || !fb.inside(X, H >> 1)) continue; let l = 0.24 + 0.3 * smooth(0.5, -0.9, v) + 0.1 * Noise.noise2(X * 0.22 + b.k * 9, H * 0.6 + t * 0.7), hot = 0;
        for (const r of b.rings) { const s = r.t * 1.25, q = s < 1 ? s : 2 - s, z = 1 - abs(d - q) / 0.17; if (z > 0 && q > 0) { const m = z * r.p * exp(-r.t * 1.7); l += m * 0.75; hot += m; } const s2 = s - 0.34, z2 = s2 > 0 && s2 < 1 ? 1 - abs(d - s2) / 0.13 : 0; if (z2 > 0) l += z2 * 0.4 * r.p * exp(-r.t * 1.7); }
        const n = near * smooth(1.1, 0.1, d / (1.25 - 0.4 * near)), k = min(0.92, n * 0.8 + b.lit * 0.45 * (1 - d * 0.5)), R0 = lerp(0.28 + l * 0.9, c[0], k), G0 = lerp(0.1 + l * 0.52, c[1], k), B0 = lerp(0.24 + l * 0.62, c[2], k), i = (H >> 1) * fb.cols + X;
        if (H & 1) { fb.lr[i] = R0; fb.lg[i] = G0; fb.lb[i] = B0; fb.lov[i] = 1; } else { fb.br[i] = R0; fb.bg[i] = G0; fb.bb[i] = B0; fb.cov[i] = 1; }
        fb.gl[i] = hot > 0.22 ? (abs(p) > 0.75 ? glyph(p < 0 ? '(' : ')') : glyph('~')) : l > 0.5 ? glyph('-') : glyph('·'); fb.ir[i] = min(1.1, R0 + 0.16 + hot * 0.4); fb.ig[i] = min(1.05, G0 + 0.14 + hot * 0.4); fb.ib[i] = min(1.05, B0 + 0.15 + hot * 0.4); fb.ia[i] = 0.85; fb.glow[i] = 0.05 + 0.5 * hot + 0.4 * k;
      }
    }
    V.before = fb => { for (const p of V.pets) if (p.rainAt.y <= 30) { shade(fb, S, p.at.x, p.at.y * a, p.width * 0.55, 3.4 * u, 0.5); p.draw(fb); } };

    // Rings on the wood, before anybody stands on it
    V.rings = fb => { for (const q of splats) { if (q.t < 0) continue; const e = q.t, rr = q.r * (0.4 + 0.9 * e) * u, k = (1 - e) * (q.rain ? 0.5 : 0.85), Y = floor(q.y / a), n = rr > 1.4 ? 2 : 0; for (let s = -n; s <= n; s++) { const X = floor(q.x + s / 2 * rr); if (fb.inside(X, Y)) fb.ink(Y * fb.cols + X, n ? (abs(s) === 2 ? glyph(s < 0 ? '(' : ')') : FLAT) : e < 0.4 ? SMALL : FLAT, q.c[0], q.c[1], q.c[2], k, 0.12 * k); } if (q.rain && e < 0.5) { const X = floor(q.x), Z = floor((q.y - 3.4 * u * sin(e * 2 * PI)) / a); if (fb.inside(X, Z)) fb.ink(Z * fb.cols + X, TICK, 1, 0.86, 0.92, 0.55, 0.12); } } };
    // One dot of water or light, half a letter high
    const spot = (fb, x, y, c, k, g) => { const X = floor(x), H = floor(y / a * 2), r = H >> 1; if (!fb.inside(X, r) || k <= 0) return; const i = r * fb.cols + X, A0 = H & 1 ? fb.lr : fb.br, B0 = H & 1 ? fb.lg : fb.bg, C0 = H & 1 ? fb.lb : fb.bb; A0[i] += (c[0] - A0[i]) * k; B0[i] += (c[1] - B0[i]) * k; C0[i] += (c[2] - C0[i]) * k; fb.ia[i] *= 1 - 0.75 * k; if (g) fb.glow[i] = max(fb.glow[i], g); };
    // The splash: a crown that rises from the wall of the bowl, then the middle springs up and falls back
    V.steam = fb => track.steam(fb, blooms.filter(b => b.steam));
    V.bloom = fb => {
      for (const b of blooms) {
        const B = V.bowls[b.k], p = b.p, pale = [lerp(b.c[0], 1, 0.6), lerp(b.c[1], 0.95, 0.6), lerp(b.c[2], 1, 0.6)];
        if (b.t < 0.3) { const e = b.t / 0.3, h = 9 * u * p * sin(e * PI) , r = B.rx * (0.3 + 0.4 * e), n = ceil(r * 5); for (let i = 0; i < n; i++) { const g = i / n * TAU, x = b.x + cos(g) * r, y = b.y + sin(g) * r * 0.24, tall = h * (0.62 + 0.38 * sin(g * 7 + b.k)); for (let v = 0; v <= tall; v += 0.8) spot(fb, x + cos(g) * v * 0.22, y - v, pale, (0.75 - 0.4 * v / (tall + 1)) * (1 - e * 0.5)); } }
        if (b.t > 0.1 && b.t < 0.62) { const e = (b.t - 0.1) / 0.52, h = 14 * u * p * 4 * e * (1 - e), w = (1.5 - 0.7 * e) * u; for (let v = 0; v <= h; v += 0.7) { const q = v / (h + 0.1), W0 = w * (1 - 0.75 * q) + (q > 0.8 ? 0.7 * u : 0); for (let x = -W0; x <= W0; x += 0.9) spot(fb, b.x + x, b.y - v, x < 0 ? [1, 0.97, 1] : pale, 0.85); } }
      }
      for (const q of drops) { const v = abs(q.vy), c = q.c; spot(fb, q.x, q.y, c, 0.95, q.heart ? 0.5 : 0.15); if (q.t < 0.3 || q.heart) { spot(fb, q.x + 1, q.y, c, 0.7); spot(fb, q.x, q.y - a / 2, [1, 1, 1], 0.8); spot(fb, q.x + 1, q.y - a / 2, c, 0.6); } else if (v > 55 * u) spot(fb, q.x, q.y - a / 2, c, 0.6); }
    };
    return V;
  }

  /* ---------- The theme ---------- */
  const T = HR.theme, old = Object.fromEntries(T.layers.map(l => [l.name, l.draw]));
  // What lies behind everything, drawn, or as it was a moment ago (S.show.turn)
  const far = name => ({ name, draw(fb, t, S) {
    const V = S.show; if (V.turn && V.back.n === fb.n) { if (name === 'sky') fb.copyFrom(V.back); return; } old[name](fb, t, S);
    if (name === 'ripples') { V.dusk(fb); if (!V.back || V.back.n !== fb.n) V.back = new WOL.FrameBuffer(fb.cols, fb.rows, fb.atlas); V.back.copyFrom(fb); V.back.done = true; }
  } });
  WOL.defineTheme('rain-bowls', Object.assign({}, T, {
    fine: true, trail: null, hot: () => false, click() {},
    setup(S) { S.pov = POV; S.bed = 'heart-rain'; T.setup(S); },
    layers: [
      far('sky'), far('heart'), far('veil'), far('pulse'), far('hills'), far('water'), far('shore'), far('ripples'),
      { name: 'rain', draw(fb, t, S) { old['far rain'](fb, t, S); old.rain(fb, t, S); } },
      { name: 'planks', draw(fb, t, S) { S.show.planks(fb); S.show.rings(fb); } },
      { name: 'people', draw(fb, t, S) { const V = S.show; V.behind(fb); V.her(fb); V.him(fb); } },
      { name: 'bowls', draw(fb, t, S) { S.show.vessels(fb); S.show.before(fb); } },
      { name: 'near', draw(fb, t, S) { const V = S.show; old.near(fb, t, S); V.track.wake(fb); V.track.lanes(fb); V.steam(fb); V.track.drops(fb); V.bloom(fb); } },
      { name: 'splashes', draw: old.splashes }
    ]
  }));
})();
