/* ========================================
   FISHING / POND
   The pond of Cerezos en Flor as she sees it from the bridge: the shadows that pass, her hands and the rod,
   the line, the float, and whoever is on the other end. It lies on the living scene 'cherry-bridge'
   (js/themes/cherry-blossoms.js).

     const P = WOL.FishPond(S, { say(what, more), sound(name, x, power), bite(), caught(fish), lost(why) })
     P.update(dt)   P.under(fb, S) the shadows   P.over(fb) rod, line, float   P.leave()
     P.take(on)     she holds the rod, or puts it down
     P.cast(x, y, q)   places are units: x in cells, y in cells times S.aspect; q: 0..1, how well aimed      P.wet(x, y) -> is that water?
     P.aim(x, y)    she takes the rod back and aims there: a circle grows and shrinks     P.fling() -> lets go, and how well it was
     P.press(on)    her hand on the line. A short touch is a small tug, holding it brings the line in; with the net it dips it
     P.point(x, y)  where she holds the net
     P.line         null, or { st: fly wait come look nibble bite pull net up, x, y, fish, far, tense, mood, act }, and in 'pull' also
                    pos: the mark on the bar, 0..1: holding lifts it, letting go lowers it     zone: [middle, width], where it should be
                    fill: 0..1, how nearly she has it     inn: is the mark in the zone     clean: it never left it
     P.cue()        what would be right just now: { k: jala suelta bien red, act }, or null
     P.places  P.where(x, y)   the places of the pond, and the nearest one
     P.release(fish)  back into the water       P.hour  'dia' 'tarde' 'noche' 'alba'      P.shy(true): nobody comes
     P.spot()       a good place to cast, for the button and the keyboard

   A fish is { p: kind, x, y, dir, len, g, mm } or, with .koi, one of the scene's own koi.
   ======================================== */

(function (root) {
  const WOL = root.WOL, { Noise, clamp, lerp, smooth, glyph, Color } = WOL, F = WOL.Fishing, TAU = Math.PI * 2, wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const [DOT, RING, BLOCK, STAR, SMALL, UP, FLAT, HIGH, FALL, RISE, HEART] = Array.from('●°█✦•│──╲╱♥').map(glyph), INKS = Array.from('~=≈-:').map(glyph), AMBER = [1, 0.8, 0.3], HOT = [1, 0.3, 0.26], rows = s => s.split('|');
  // The floats, in half cells: a letter is a colour, two rows of letters are one row of the screen
  const DYE = { r: '#e23a54', R: '#a82440', w: '#fff6ea', W: '#d8c4b0', y: '#ffd24c', Y: '#e0a02c', o: '#f08038', k: '#2a2430', K: '#5a5662', g: '#d8e070', p: '#ffc4d8', P: '#f28cb0', G: '#3f8a4c', b: '#5a94cc', B: '#3c6a9c', u: '#c8ecff' }; for (const k in DYE) DYE[k] = Color.hex(DYE[k]);
  const FLOATS = { corcho: rows('  w  |  w  | rrr |rrrrR|rrrRR|wwwwW| wWW '), pato: rows('  yy  | yykyo| yyyoo|yyyy  |YyyyyY| YYYY '), flor: rows(' pp pp |ppPpPpp| pPyPp | PpyPp |ppPpPpp|  p p  '), corazon: rows(' rr rr |rwrrrrR|rrrrrRR| rrrRR |  rRR  |   R   '), hongo: rows('  rrr  | rwrrr |rrrrrwR|rrwrrRR| wwwW  |  wwW  '), sandia: rows('GGGGGGG|grrrrrg|grkrkrg| grrrg |  ggg  '), estrellita: rows('   y   |   y   |yyyyyyY| ykykY |  yyyY | yy YY '), ballena: rows('  u   b|bbbb bb|bkbbbbb|bbbbbB |wwwwwB | wwww  '), misi: rows('k    k|kk  kk|kkkkkk|kgkkgk|kkwwkk| KwwK ') };

  /* Her hands, in units of the scene; the point they hold lies at ARM[which].
     0: the right one closed round the handle, its arm coming from the lower right.
     1: the left one with the knob of the crank between thumb and finger, coming from the lower left */
  const ARM = [{ w: 86, h: 84, x: 26, y: 24, turn: -0.33 }, { w: 74, h: 66, x: 56, y: 17, turn: 0.1 }];
  function paintHand(c, u, which, W) {
    const M = ARM[which], css = v => 'rgb(' + v.map(q => Math.round(clamp(q, 0, 1) * 255)).join() + ')', mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k), skin = W.gloves || W.body.skin, long = W.sleeves > 1, cloth = W.sleeve || W.top || [0.8, 0.3, 0.4], tones = v => ({ line: css(mix(v.map(q => q * 0.62), [0.4, 0.1, 0.16], 0.45)), low: css(mix(v.map(q => q * 0.84), [0.78, 0.36, 0.36], 0.26)), mid: css(v.map(q => q * 0.95)), top: css(mix(v, [1, 0.97, 0.9], 0.34)) }), SKIN = tones(skin), CLOTH = tones(cloth);
    c.scale(u, u); c.lineCap = c.lineJoin = 'round'; c.translate(M.x, M.y);
    // A soft round limb along a curve: dark edge, shade, skin, light from the upper left
    const limb = (p, w0, w1, T, edge) => { const n = 40; for (const [grow, dx, dy, col] of [[1.1, 0, 0, T.line], [0, 0, 0, T.low], [-0.18, -0.8, -0.7, T.mid], [-0.66, -1.9, -1.5, T.top]]) { if (edge === false && col === T.line) continue; c.fillStyle = col; for (let i = 0; i <= n; i++) { const s = i / n, q = 1 - s, w = lerp(w0, w1, s), g = grow < 0 ? w * (1 + grow) : w + grow; c.beginPath(); c.arc(q * q * p[0] + 2 * q * s * p[2] + s * s * p[4] + dx * w / 6, q * q * p[1] + 2 * q * s * p[3] + s * s * p[5] + dy * w / 6, g, 0, TAU); c.fill(); } } };
    const nail = (x, y, an) => { c.fillStyle = '#ee7f9f'; c.beginPath(); c.ellipse(x, y, 1.9, 1.35, an, 0, TAU); c.fill(); c.fillStyle = '#ffd3de'; c.fillRect(x - 0.9, y - 0.9, 1, 0.8); };
    const cuff = (x, y, an, w) => { c.save(); c.translate(x, y); c.rotate(an); c.fillStyle = CLOTH.line; c.fillRect(-2.6, -w - 1, 5.2, w * 2 + 2); c.fillStyle = W.trim ? css(W.trim) : CLOTH.mid; c.fillRect(-1.6, -w, 3.2, w * 2); c.restore(); };
    if (!which) {
      limb([54, 66, 40, 40, 19, 15], 11, 6.4, SKIN); if (long) { limb([58, 70, 45, 46, 31, 30], 14, 9.6, CLOTH); cuff(27.5, 26, 0.9, 9.6); } else if (W.wrist) { c.strokeStyle = css(W.wrist); c.lineWidth = 2.6; c.beginPath(); c.moveTo(16.5, 24); c.lineTo(27, 14.5); c.stroke(); }
      c.rotate(M.turn); limb([13, 8, 10, 3, 8, -3], 9.4, 8, SKIN);                                   // the back of the hand
      for (const i of [3, 2, 1, 0]) limb([10 - i * 0.5, -5.5 + i * 5.5, 2, -8 + i * 5.5, -4.6 + (i === 3 ? 1.4 : i ? 0 : 0.5), -4 + i * 5.5], 2.9, 2.45, SKIN);
      limb([11, -8, 7.5, -13, 2.2, -16.5], 3.5, 2.7, SKIN); nail(1.6, -17.3, -0.9);
    } else {
      limb([-46, 52, -32, 26, -13, 8], 10.4, 5.8, SKIN); if (long) { limb([-50, 56, -36, 32, -22, 18], 13, 8.8, CLOTH); cuff(-19.4, 15, -0.85, 8.8); }
      c.rotate(M.turn); limb([-13, 7, -11, 4, -9, 2], 7.6, 7, SKIN);
      for (const i of [2, 1, 0]) limb([-8 + i * 0.4, 1 + i * 4.6, -1, -1 + i * 4.6, 1.2 - i * 1.7, 3.6 + i * 4], 2.7, 2.3, SKIN);
      limb([-11, -4, -6, -8, 0.4, -3.6], 3.1, 2.4, SKIN); nail(0.9, -3.8, 0.6);
    }
  }

  /* What she holds, wherever she fishes: both hands, the rod, its line. K.hand, K.top: where the rod begins and ends;
     bent, crank: how far it bends and how far the reel has turned; silk: the colours of her thread */
  WOL.FishKit = function (S, u, wear) {
    const a = S.aspect, K = { t: 0, hand: { x: 0, y: 0 }, top: { x: 0, y: 0 }, reel: { x: 0, y: 0 }, bent: 0, crank: 0, silk: [[1, 0.97, 0.9]], calm: true }, arms = [0, 1].map(k => S.paint(Math.ceil(ARM[k].w * u), Math.ceil(ARM[k].h * u / a), c => paintHand(c, u, k, wear), { ramp: 'standard', fill: 0.97, ink: 1.06, grain: 0.03 }));
    const lit = () => 1 - 0.42 * S.light.v[2];
    // In strokes that lean the way the line runs. silk: her thread; one of many colours shows them all
    function cord(fb, x0, y0, x1, y1, sag, c, al) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0) / a) * 1.2) || 1, at = i => [lerp(x0, x1, i / n), (lerp(y0, y1, i / n) + Math.sin(i / n * Math.PI) * sag) / a]; for (let i = 0; i <= n; i++) { const [x, y] = at(i), [p, q] = at(Math.max(0, i - 2)), [v, w] = at(Math.min(n, i + 2)), dx = v - p, dy = (w - q) * a, X = Math.floor(x), Y = Math.floor(y); if (!fb.inside(X, Y)) continue; const k = Math.abs(dx) / (Math.abs(dy) + 0.01), j = Y * fb.cols + X; if (K.silk.length > 1 && K.calm) c = K.silk[Math.floor(i / 5 + K.t * 3) % K.silk.length].map(v => v * lit()); fb.back(j, c[0], c[1], c[2], 0.14); fb.ink(j, k < 0.35 ? UP : k > 1.8 ? (y - Y < 0.4 ? HIGH : FLAT) : dx * dy > 0 ? FALL : RISE, c[0], c[1], c[2], al, 0.25); } }
    const over = (fb, src, ox, oy) => { const [R0, G0, B0] = S.light.bridge.map(v => 0.2 + 0.8 * v); ox = Math.round(ox); oy = Math.round(oy); for (let r = 0, s = 0; r < src.rows; r++) for (let c = 0; c < src.cols; c++, s++) { const p = src.cov[s], q = src.lov[s]; if (p < 0.02 && q < 0.02 || !fb.inside(c + ox, r + oy)) continue; const i = (r + oy) * fb.cols + c + ox; if (p > 0.5 || q > 0.5) { fb.gl[i] = 0; fb.ia[i] = 0; } fb.halves(i, src.br[s] * R0, src.bg[s] * G0, src.bb[s] * B0, p, src.lr[s] * R0, src.lg[s] * G0, src.lb[s] * B0, q); if (src.gl[s]) fb.ink(i, src.gl[s], src.ir[s] * R0, src.ig[s] * G0, src.ib[s] * B0, src.ia[s], 0); } };
    // A round stroke in half cells, lit from the upper left: g(s) -> [x, y, half its width], tone(s, side) -> colour
    function stroke(fb, n, g, tone) { const k = lit(); for (let i = 0; i <= n; i++) { const s = i / n, [x, y, w] = g(s), [x2, y2] = g(Math.min(1, s + 0.02)), [x1, y1] = g(Math.max(0, s - 0.02)), l = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / l, ny = (x2 - x1) / l, m = Math.max(1, Math.ceil(w * 2.4)); for (let e = -m; e <= m; e++) { const v = e / m, X = Math.floor(x + nx * w * v), H = Math.floor((y + ny * w * v) / a * 2), r = H >> 1; if (!fb.inside(X, r)) continue; const c = tone(s, nx * v < 0 ? Math.abs(v) : -Math.abs(v)), j = r * fb.cols + X, low = H & 1; fb.halves(j, c[0] * k, c[1] * k, c[2] * k, low ? 0 : 1, c[0] * k, c[1] * k, c[2] * k, low ? 1 : 0); fb.ia[j] = 0; if (w > 0.9 && (X * 7 + r * 3) % 4 === 0) fb.ink(j, INKS[(X + r) % 5], c[0] * k * 0.72, c[1] * k * 0.72, c[2] * k * 0.72, 0.6); } } }
    function rod(fb) {
      const t = K.t, { hand, top, bent, reel } = K, id = F.rod.id, w = FishArt.wood[id].map(Color.hex), x0 = hand.x, y0 = hand.y, x1 = top.x, y1 = top.y, dx = x1 - x0, dy = y1 - y0, mx = x0 + dx * (0.5 - bent * 0.16), my = y0 + dy * (0.55 + bent * 0.5), at = s => { const q = 1 - s; return [q * q * x0 + 2 * q * s * mx + s * s * x1, q * q * y0 + 2 * q * s * my + s * s * y1]; }, n = Math.ceil(Math.hypot(dx, dy) * 1.5), mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k), grip = Color.hex('#3a2430'), cork = Color.hex('#c89a68'), gold = Color.hex('#f0d488');
      stroke(fb, n, s => { const [x, y] = at(s); return [x, y, lerp(1.7, 0.42, Math.pow(s, 0.7)) * u]; }, (s, v) => { const ringed = [0.24, 0.46, 0.66, 0.84].some(k => Math.abs(s - k) < 0.007), knot = id === 'bambu' && Math.abs((s * 9) % 1 - 0.5) < 0.05; return ringed ? gold : knot ? w[0] : v > 0.25 ? mix(w[1], w[2], 0.7) : v < -0.3 ? w[0] : w[1]; });
      const ux = (mx - x0) / Math.hypot(mx - x0, my - y0), uy = (my - y0) / Math.hypot(mx - x0, my - y0); stroke(fb, Math.ceil(70 * u), s => [x0 - ux * (24 - 54 * s) * u, y0 - uy * (24 - 54 * s) * u, 2.9 * u], (s, v) => { const c = s > 0.93 ? gold : s < 0.5 ? grip : cork; return v > 0.2 ? mix(c, [1, 0.94, 0.86], 0.22) : v < -0.35 ? mix(c, [0.1, 0.04, 0.08], 0.4) : c; });
      if (id === 'cerezo') for (const s of [0.3, 0.52, 0.72]) { const [x, y] = at(s); for (let i = 0; i < 5; i++) dot(fb, x + Math.cos(i / 5 * TAU) * 1.7 * u, y + Math.sin(i / 5 * TAU) * 1.7 * u, 1 * u, [1, 0.77, 0.85]); dot(fb, x, y, 0.7 * u, [0.86, 0.3, 0.45]); }
      if (id === 'farol' || id === 'luna') { const warm = id === 'farol', c = warm ? [1, 0.72, 0.32] : [0.84, 0.9, 1], sx = x1 + 1.5 * u + Math.sin(t * 1.3) * u, sy = y1 + 7 * u, R0 = 17 * u; for (let r = Math.floor((sy - R0) / a); r <= (sy + R0) / a; r++) for (let x = Math.floor(sx - R0); x <= sx + R0; x++) { if (!fb.inside(x, r)) continue; const d = Math.hypot(x + 0.5 - sx, (r + 0.5) * a - sy) / R0; if (d < 1) fb.light(r * fb.cols + x, c[0], c[1], c[2], (1 - d) * (1 - d) * 0.5); } dot(fb, sx, sy, 3.4 * u, c, 1); dot(fb, sx - 0.8 * u, sy - 0.8 * u, 1.7 * u, [1, 0.97, 0.88], 1); if (!warm) dot(fb, sx + 1.7 * u, sy - 0.9 * u, 2.7 * u, S.light.v[2] > 0.5 ? [0.2, 0.2, 0.42] : [0.55, 0.64, 0.86], 1); }
      // The reel, and its crank
      const rx = x0 + ux * 21 * u - 5.5 * u, ry = y0 + uy * 21 * u + 2 * u; reel.x = rx; reel.y = ry; dot(fb, rx, ry, 5 * u, [0.42, 0.26, 0.16]); dot(fb, rx - 0.5 * u, ry - 0.5 * u, 4.2 * u, [0.86, 0.64, 0.3]); dot(fb, rx, ry, 2.3 * u, [1, 0.88, 0.56]); dot(fb, rx, ry, 1 * u, [0.4, 0.24, 0.14]);
    }
    function dot(fb, x, y, r, c, raw) { const k = raw ? 1 : lit(); for (let H = Math.floor((y - r) / a * 2); H <= (y + r) / a * 2; H++) for (let X = Math.floor(x - r); X <= x + r; X++) { if (Math.hypot(X + 0.5 - x, (H + 0.5) / 2 * a - y) > r || !fb.inside(X, H >> 1)) continue; const j = (H >> 1) * fb.cols + X; fb.halves(j, c[0] * k, c[1] * k, c[2] * k, H & 1 ? 0 : 1, c[0] * k, c[1] * k, c[2] * k, H & 1 ? 1 : 0); fb.ia[j] = 0; } }
    // The left hand turns the crank, the right one holds. one: only that, the left one is busy
    function hands(fb, one) { const { hand, reel, crank } = K; if (!one) { const cx = reel.x + (-9 + Math.cos(crank) * 3.4) * u, cy = reel.y + (2 + Math.sin(crank) * 2.6) * u; stroke(fb, Math.ceil(24 * u), s => [reel.x + (cx - reel.x) * s, reel.y + (cy - reel.y) * s, 0.9 * u], () => [0.94, 0.78, 0.46]); over(fb, arms[1], cx - ARM[1].x * u, (cy - ARM[1].y * u) / a); } over(fb, arms[0], hand.x - ARM[0].x * u, (hand.y - ARM[0].y * u) / a); }
    return Object.assign(K, { lit, cord, over, stroke, rod, dot, hands, arms, ARM });
  };

  WOL.FishPond = function (S, o) {
    const N = { line: null, held: false, fish: [], hour: '' }, G = S.G, u = G.u, a = S.aspect, fore = S.pond.fore, C = S.couple, R = Math.random, end = { x: S.W * 0.445, y: G.rail - 7 * u }, exit = { x: end.x, y: end.y }, HERS = WOL.Looks.wear('her', WOL.Looks.context('cherry-blossoms', S.hour())), K = WOL.FishKit(S, u, HERS), { hand, top, lit, cord, over, stroke, dot, rod, hands, arms } = K;
    let aim = 0, bent = 0, crank = 0, t = 0, next = 1.2, visit = 34, down = false, tap = 0, shy = false, sparks = [], easy = 0;
    const hourOf = () => { const p = S.cycle.p; return p < 0.2 || p >= 0.97 ? 'dia' : p < 0.5 ? 'tarde' : p < 0.8 ? 'noche' : 'alba'; }; N.hour = hourOf();
    const size = S.pond.size, water = N.wet = (x, y, m) => { m = m || 0; return y > G.wl + (6 + m) * u && y < G.rail - (4 + m) * u && x > (y > S.H * 0.42 ? S.W * 0.235 : 4 * u) + m * u && x < S.W - (4 + m) * u; };
    const rings = (x, y, k) => S.pond.ring(x, y, k);

    /* ---------- The shadows ---------- */

    const places = N.places = FISH.places.map(q => ({ id: q.id, name: q.name, x: S.W * q.x, y: lerp(G.wl, G.rail, q.y), rx: S.W * q.rx, ry: (G.rail - G.wl) * q.ry })), home = p => places.find(q => q.id === p.place) || places[0], off = (q, x, y) => Math.hypot((x - q.x) / q.rx, (y - q.y) / q.ry);
    N.where = (x, y) => places.reduce((a, q) => off(q, x, y) < off(a, x, y) ? q : a);
    // Where the line is and what is on it: that is what they come for, or not
    const here = () => { const l = N.line; return { place: l && l.x ? N.where(l.x, l.y).id : '', bait: F.bait.id, deep: F.deep }; };
    function pick(q) { if (F.tutor) return F.kind(F.tutor); const l = F.awake(N.hour), w = l.map(p => F.luck(p, N.hour, q)); let r = R() * w.reduce((s, v) => s + v, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return l[i]; return l[0]; }
    function born(p, x, y) { const [g, mm] = F.measure(p); const h = home(p); if (x === undefined) { const an = R() * TAU, d = Math.sqrt(R()) * 0.9; x = clamp(h.x + Math.cos(an) * d * h.rx, 6 * u, S.W - 6 * u); y = clamp(h.y + Math.sin(an) * d * h.ry, G.wl + 9 * u, G.rail - 9 * u); } const q = { p, g, mm, x, y, dir: R() * TAU, home: h, speed: 7, turn: 0, phase: R() * 9, seed: R() * 90, len: clamp(8 + Math.pow(mm / 10, 0.72) * 0.86, 9, 38), fade: 0, left: 60 + R() * 60 }; N.fish.push(q); return q; }
    function swim(q, dt) {
      const k = size(q.y), hx = Math.cos(q.dir), hy = Math.sin(q.dir); let goal = null, cruise = 6 + 4 * Noise.noise2(q.seed, t * 0.16), agile = 0.8; q.fade += ((q.gone ? 0 : 1) - q.fade) * Math.min(1, dt * (q.gone ? 1.1 : 1.4)); q.left -= dt; if (q.led) return led(q, dt);
      if (q.gone) { cruise = 26; } else if (!water(q.x + hx * 13 * k, q.y + hy * 13 * k * fore)) { goal = Math.atan2(((G.wl + G.end) / 2 + 5 * u - q.y) / fore, S.W * 0.58 - q.x); agile = 1.7; } else if (q.home && off(q.home, q.x, q.y) > 1.25 && Noise.noise2(q.seed + 40, t * 0.07) > -0.4) { goal = Math.atan2((q.home.y - q.y) / fore, q.home.x - q.x); } if (q.scare > 0) { q.scare -= dt; cruise = 34; }
      const turn = goal === null ? Noise.noise2(q.seed + 20, t * 0.24) * 0.8 : clamp(wrap(goal - q.dir) * 1.8, -1, 1) * agile; q.turn += (turn - q.turn) * Math.min(1, dt * 3.4); q.dir = wrap(q.dir + q.turn * dt); q.speed += (cruise - q.speed) * Math.min(1, dt * 1.6); q.x += Math.cos(q.dir) * q.speed * k * dt; q.y += Math.sin(q.dir) * q.speed * k * fore * dt; q.y = clamp(q.y, G.wl + 5 * u, G.end + 4 * u); q.phase += (1.4 + q.speed * 0.34) * dt;
    }
    function led(q, dt) { const l = q.led, dx = l.x - q.x, dy = (l.y - q.y) / fore, d = Math.hypot(dx, dy); if (d > 0.5) q.dir = wrap(q.dir + clamp(wrap(Math.atan2(dy, dx) - q.dir), -1, 1) * Math.min(1, dt * (l.drag ? 7 : 3.4))); if (l.drag) { const e = 1 - Math.exp(-l.drag * dt); q.x += dx * e; q.y += dy * fore * e; q.speed = 16; } else { q.speed += (Math.min(l.speed, d * 1.6) - q.speed) * Math.min(1, dt * 4); q.x += Math.cos(q.dir) * q.speed * u * dt; q.y += Math.sin(q.dir) * q.speed * u * fore * dt; } q.phase += (2 + q.speed * 0.5) * dt; }
    const girth = s => s < 0.3 ? 0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - Math.pow((0.3 - s) / 0.3, 2))) : s < 0.86 ? lerp(1, 0.2, (s - 0.3) / 0.56) : lerp(0.2, 0.85, (s - 0.86) / 0.14);
    const PADS = [[-0.62, -0.5, 7], [-0.1, -0.78, 6], [0.5, -0.42, 7.4], [-0.86, 0.22, 8], [0.78, 0.36, 7], [-0.2, 0.84, 9], [0.44, 0.92, 6.4]].map(([x, y, w], i) => ({ x, y, w, turn: i * 1.9, bloom: i === 1 ? 1 : i === 5 ? 2 : 0 })), LEAF = [Color.hex('#2f6e4c'), Color.hex('#4f9a5c'), Color.hex('#8cc474')], BLOOM = [Color.hex('#fff0f4'), Color.hex('#ff9cc0'), Color.hex('#ffd86c')];
    // Half cells of an oval that lies on the water: at(u, v) -> a colour, or nothing
    function flat(fb, x, y, rx, ry, at) { const k = lit(); for (let H = Math.floor((y - ry) / a * 2); H <= (y + ry) / a * 2; H++) for (let X = Math.floor(x - rx); X <= x + rx; X++) { if (!fb.inside(X, H >> 1)) continue; const c = at((X + 0.5 - x) / rx, ((H + 0.5) / 2 * a - y) / ry, X, H); if (!c) continue; const j = (H >> 1) * fb.cols + X; fb.halves(j, c[0] * k, c[1] * k, c[2] * k, H & 1 ? 0 : 1, c[0] * k, c[1] * k, c[2] * k, H & 1 ? 1 : 0); if ((X * 5 + H * 3) % 7 === 0) fb.ink(j, INKS[(X + H) % 5], c[0] * k * 0.7, c[1] * k * 0.7, c[2] * k * 0.7, 0.6); else fb.ia[j] = 0; } }
    function pads(fb) {
      const P = places[0]; for (const q of PADS) { const X = P.x + q.x * P.rx + Math.sin(t * 0.5 + q.turn) * 0.7 * u, Y = P.y + q.y * P.ry, k = size(Y) / 1.1, rx = q.w * k, ry = q.w * k * 0.5, notch = q.turn + Math.sin(t * 0.3 + q.x) * 0.06; flat(fb, X, Y + 0.9 * k, rx, ry, (v, w) => v * v + w * w < 1 ? LEAF[0].map(c => c * 0.55) : null); flat(fb, X, Y, rx, ry, (v, w) => { const d = v * v + w * w; if (d >= 1) return null; const an = wrap(Math.atan2(w, v) - notch); if (Math.abs(an) < 0.3 && d > 0.02) return null; const vein = Math.abs(Math.sin(an * 3.5)) < 0.13 && d < 0.8; return LEAF[vein || d > 0.84 ? 2 : v + w > 0.62 ? 0 : 1]; });
        if (q.bloom) { const s = (q.bloom === 2 ? 4.2 : 3.4) * k, x = X - rx * 0.12, y = Y - s * 0.7; for (const [m, c, n] of [[1, BLOOM[1], 7], [0.62, BLOOM[0], 5]]) for (let i = 0; i < n; i++) { const an = i / n * TAU + 0.3; dot(fb, x + Math.cos(an) * s * m, y + Math.sin(an) * s * m * 0.6 - (1 - m) * s * 0.5, s * 0.48, c); } dot(fb, x, y - s * 0.24, s * 0.34, BLOOM[2]); } }
    }
    // What she bought for it. x, y in parts of the water; they drift a little
    const TOYS = { barquito: [0.33, 0.3, 27, 5], patitos: [0.8, 0.26, 30, 9], velitas: [0.52, 0.24, 30, 2], loto: [0.93, 0.68, 32, 0], tortuga: [0.3, 0.62, 28, 0], cisnes: [0.6, 0.08, 27, 6] }, drawn = {};
    function toys(fb) { for (const id in TOYS) { if (!F.toy(id)) continue; const [x, y, w, d] = TOYS[id], Y = lerp(G.wl + 4 * u, G.rail - 6 * u, y), z = w * lerp(0.8, 1.25, y) * u, X = S.W * x + Math.sin(t * 0.11 + x * 9) * d * u, h = z * 160 / 240, src = drawn[id] || (drawn[id] = S.paint(Math.ceil(z) + 1, Math.ceil(h / a) + 1, c => { c.scale(z / 240, z / 240); KitchenArt.draw(c, 'f-toy', { id }); }, { ramp: 'standard', fill: 0.97, ink: 1.06, grain: 0.03 })); over(fb, src, X - z / 2, (Y - h * 0.84 + Math.sin(t * 1.1 + x * 20) * 0.5 * u) / a); if (id === 'velitas') { const n = S.light.v[2]; if (n > 0.2) for (let r = Math.floor((Y - z * 0.6) / a); r < (Y + z * 0.4) / a; r++) for (let c = Math.floor(X - z * 0.8); c < X + z * 0.8; c++) if (fb.inside(c, r)) { const e = Math.hypot((c - X) / (z * 0.8), (r * a - Y + z * 0.12) / (z * 0.5)); if (e < 1) fb.light(r * fb.cols + c, 1, 0.7, 0.32, (1 - e) * (1 - e) * 0.5 * n * (0.9 + 0.1 * Math.sin(t * 7 + c))); } } if (R() < 0.008) rings(X, Y + z * 0.06, 0.4); } }
    // Lo hondo: a place where the water is darker, without an edge
    function hollow(fb) { const P = places[3], [dr, dg, db] = S.light.deep, rx = P.rx * 1.25, ry = P.ry * 1.3; for (let r = Math.max(G.row + 1, Math.floor((P.y - ry) / a)); r <= (P.y + ry) / a && r < fb.rows; r++) for (let c = Math.floor(P.x - rx); c <= P.x + rx; c++) { if (!fb.inside(c, r)) continue; const d = Math.hypot((c - P.x) / rx, (r * a - P.y) / ry) + Noise.noise2(c * 0.05, r * 0.12 + t * 0.05) * 0.16; if (d < 1) { const m = (1 - d) * (1 - d) * 0.8 + (1 - d) * 0.22; fb.back(r * fb.cols + c, dr * 0.42, dg * 0.46, db * 0.56, Math.min(0.62, m)); } } }
    N.under = function (fb) {
      const [dr, dg, db] = S.light.deep; hollow(fb); if (F.deep !== undefined) shades(fb, dr, dg, db); pads(fb); toys(fb);
    };
    function shades(fb, dr, dg, db) {
      for (const q of N.fish) {
        if (q.fade < 0.03 || q.air || q.p.thing) continue; const eel = q.p.id === 'anguila', L = q.len * size(q.y), n = 12, half = L * (eel ? 0.055 : q.p.id === 'globito' ? 0.24 : 0.15), px = [], py = [], cx = Math.cos(q.dir), cy = Math.sin(q.dir); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (let j = 0; j <= n; j++) { const s = j / n, w = Math.sin(q.phase - s * (eel ? 8 : 4.6)) * L * (eel ? 0.09 : 0.012 + 0.1 * s * s), x = q.x - cx * L * s - cy * w - cy * q.turn * L * s * s * 0.3, y = q.y - (cy * L * s - cx * w - cx * q.turn * L * s * s * 0.3) * fore; px.push(x); py.push(y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        const deep = (0.66 + 0.1 * Math.sin(q.phase * 0.3)) * q.fade; for (let r = Math.max(G.row + 2, Math.floor((y0 - half) / a)); r <= Math.min(fb.rows - 1, (y1 + half) / a); r++) for (let c = Math.max(0, Math.floor(x0 - half)); c <= Math.min(fb.cols - 1, x1 + half); c++) {
          let v0 = 0, v1 = 0; for (let j = 0; j <= n; j++) { const w = half * girth(j / n) + 0.35, dx = c + 0.5 - px[j], d0 = ((r + 0.25) * a - py[j]) / 0.72, d1 = ((r + 0.75) * a - py[j]) / 0.72; v0 = Math.max(v0, 1.25 - (dx * dx + d0 * d0) / (w * w) * 0.8); v1 = Math.max(v1, 1.25 - (dx * dx + d1 * d1) / (w * w) * 0.8); } if (v0 <= 0 && v1 <= 0) continue;
          const i = r * fb.cols + c, k0 = clamp(v0, 0, 1) * deep, k1 = clamp(v1, 0, 1) * deep; fb.halves(i, dr * 0.3, dg * 0.36, db * 0.42, k0, dr * 0.3, dg * 0.36, db * 0.42, k1); if (k0 + k1 > 0.5) { const h = Noise.hash2(c, r); fb.ink(i, INKS[h * 5 | 0], dr * 0.7 + 0.03, dg * 0.8 + 0.06, db * 0.8 + 0.08, 0.6); }
        }
        // The rare ones give themselves away, a little
        if (q.p.rare > 2 && Math.sin(t * 1.7 + q.seed) > 0.72) { const j = (t * 2 + q.seed | 0) % 8, c = Math.round(px[j]), r = Math.floor(py[j] / a); if (fb.inside(c, r)) fb.ink(r * fb.cols + c, STAR, 1, 0.92, 0.66, 0.95 * q.fade, 0.8); }
      }
    }

    /* ---------- Cast, wait ---------- */

    N.take = function (on) { N.held = on; if (!on) { drop(); N.line = null; } };
    const free = q => { if (!q) return; if (q.koi) { q.koi.led = null; } else q.led = null; }, drop = () => { const l = N.line; if (l && l.fish) { free(l.fish); if (!l.fish.koi) l.fish.scare = 1.2; } if (l) l.fish = null; };
    // Aiming: the circle breathes, and the smaller it is when she lets go, the softer it falls
    let aimed = null; const wide = () => Math.abs(Math.cos(aimed.t * Math.PI / 1.5)), can = () => N.held && !(N.line && !['wait'].includes(N.line.st));
    // Her hands move out of the way when what she is looking at would end up behind them
    let gone = 0; const aside = dt => { const l = N.line, p = aimed || (l && !['up', 'net'].includes(l.st) ? l : null); let to = 0; if (p) { const x = p.x / S.W, low = smooth(0.5, 0.62, p.y / S.H); to = (x < 0.8 ? clamp(x + 0.175 - 0.735, 0, 0.2) : -clamp(0.735 - x + 0.11, 0, 0.1)) * low * S.W; } gone += (to - gone) * Math.min(1, dt * 5); return gone; };
    N.aim = function (x, y) { if (!can()) return false; if (!aimed) { drop(); N.line = null; aimed = { x, y, t: 0 }; } aimed.x = x; aimed.y = y; return true; }; Object.defineProperty(N, 'aiming', { get: () => aimed && { x: aimed.x, y: aimed.y, t: aimed.t, k: 1 - wide() } });
    N.unaim = () => { aimed = null; }; N.fling = function () { if (!aimed) return 0; const q = aimed.t < 0.24 ? 0.6 : 1 - wide(), { x, y } = aimed; aimed = null; const e = q < 0.5 ? (0.5 - q) * 20 * u : 0, an = R() * TAU, X = x + Math.cos(an) * e, Y = y + Math.sin(an) * e * 0.5; return N.cast(water(X, Y) ? X : x, water(X, Y) ? Y : y, q) ? q : 0; };
    N.cast = function (x, y, q) { if (!N.held || N.line && ['pull', 'net', 'up', 'fly'].includes(N.line.st)) return false; drop(); aimed = null; down = false; tap = 0; N.line = { st: 'fly', t: 0, x, y, bx: top.x, by: top.y, far: 1, tense: 0, dip: 0, wait: 0, nib: 0, mood: 0, right: 0, hop: 0, q: q === undefined ? 0.6 : q }; o.sound('plop', x, 0.3); return true; };
    N.reel = () => { drop(); N.line = null; aimed = null; };
    // Whoever is near and has not just been here
    function near() { const l = N.line, d = (x, y) => Math.hypot(x - l.x, (y - l.y) / fore); let best = null, m = (l.q > 0.82 ? 44 : 34) * u; for (const q of N.fish) { if (q.gone || q.tired > t || F.tutor && q.p.id !== F.tutor) continue; const w = q.p.eats.split(' ').includes(F.bait.id) ? 0.62 : 1, e = d(q.x, q.y) * w * (q.p.deep === F.deep ? 0.8 : 1); if (e < m) { m = e; best = q; } } for (const k of S.koi) { if (F.tutor || k.led || k.tired > t || k.x < 0) continue; const e = d(k.x, k.y) * 1.35; if (e < m && e < 26 * u) { const p = FISH.koi.find(q => q.coat === k.coat); if (p) { m = e; best = { koi: k, p }; } } } return best; }
    function come(q) { const l = N.line; if (q.koi) { const [g, mm] = F.measure(q.p); q.g = g; q.mm = mm; q.koi.led = q.led = { x: l.x, y: l.y, speed: 13, depth: 0.12 }; } else q.led = { x: l.x, y: l.y, speed: 13 }; l.fish = q; l.st = 'come'; l.t = 0; l.nib = 1 + (R() * 1.5 | 0); l.mood = l.q > 0.82 ? 0.25 : 0; l.right = 0; l.round = Math.atan2((place(q).y - l.y) / fore, place(q).x - l.x); o.say('near'); }
    const place = q => q.koi || q;
    function wait(dt) {
      const l = N.line; l.t += dt; if (shy) return; if (l.st === 'wait') { if (l.t > l.wait) { l.wait = l.t + 0.9; if (l.t < 1.5) return; const q = near(); if (q) come(q); else if (l.t > (F.tutor ? 2.4 : 4.5)) { if (!F.tutor && F.all > 2 && R() < 0.13) { const fresh = FISH.tesoros.filter(p => !F.count(p.id)), list = fresh.length && R() < 0.7 ? fresh : FISH.tesoros, p = list[R() * list.length | 0]; l.fish = { p, x: l.x, y: l.y, len: 12, g: 0, mm: 0, dir: 0, phase: 0 }; bite(); } else { const an = R() * TAU, x = l.x + Math.cos(an) * 30 * u, y = clamp(l.y + Math.sin(an) * 18 * u, G.wl + 8 * u, G.rail - 5 * u); come(born(pick(here()), clamp(x, 6 * u, S.W - 6 * u), y)); } } } return; }
      const q = place(l.fish), d = Math.hypot(q.x - l.x, (q.y - l.y) / fore); if (l.st === 'come') { if (d < 15 * u || l.t > 9) { l.st = 'look'; l.t = 0; l.still = 0; o.say('look', l.fish.p); } } else if (l.st === 'look') court(l, dt);
      else if (l.st === 'nibble') { if (l.t > l.gap) { l.t = 0; l.gap = 0.75 + R() * 0.8; if (l.nib-- > 0) { l.dip = 0.55; rings(l.x, l.y, 0.6); o.sound('plop', l.x, 0.25); } else bite(); } }
      else if (l.st === 'bite') { if (l.t > (F.all < 4 ? 4.5 : 2.8)) { if (l.again) { const f = l.fish; drop(); if (!f.koi) { f.gone = 1; } place(f).tired = t + 20; l.st = 'wait'; l.t = 0; l.wait = 0; o.lost('late'); } else { l.again = 1; l.st = 'nibble'; l.t = 0; l.gap = 1.3; l.nib = 1; l.dip = 0; o.lost('again'); } } }
    }
    /* It has come to look, and goes round the float. Each kind likes it to move in its own way: not at all, in
       small tugs, or slowly towards her. With the right one it makes up its mind at once; with none, in the end too */
    const like = q => q.p.play || 'quieto', warm = (l, k) => { l.mood += k; l.right += k; l.glad = 0.5; };
    function court(l, dt) {
      const q = l.fish, w = like(q), g = here(), fit = (q.p.place === g.place ? 1 : 0) + (q.p.deep === g.deep ? 1 : 0) + (q.p.eats.includes(g.bait) ? 1 : 0); l.still += dt; l.glad = Math.max(0, (l.glad || 0) - dt); l.mood += dt * (F.tutor ? 0.035 : F.all < 3 ? 0.3 : 0.055 + fit * 0.02); if (l.drag) { l.still = 0; if (w === 'lento') warm(l, dt * 0.42); } else if (w === 'quieto' && l.still > 0.9) warm(l, dt * 0.3);
      const led = q.koi ? q.koi.led : q.led; if (led) { l.round += dt * (0.7 + l.mood * 0.5); const e = lerp(13, 4, clamp(l.mood, 0, 1)) * u; led.x = l.x + Math.cos(l.round) * e; led.y = l.y + Math.sin(l.round) * e * fore; led.speed = 12 + l.mood * 6; } if (l.t > 5 && !l.told) { l.told = 1; o.say('likes', q.p); }
      if (l.mood >= 1) { l.st = 'nibble'; l.t = 0; l.drag = false; l.gap = 0.35 + R() * 0.4; l.play = l.right > 0.4 ? w : ''; if (led) { led.x = l.x; led.y = l.y; } o.say('nibble'); }
    }
    // A small tug: the float hops
    function hop() { const l = N.line; l.hop = 1; l.still = 0; rings(l.x, l.y, 0.5); burst(l.x, l.y, 2); o.sound('plop', l.x, 0.22); if (l.st === 'look' && (l.last === undefined || l.t - l.last > 0.3)) { l.last = l.t; if (like(l.fish) === 'toques') warm(l, 0.23); } }
    function bite() { const l = N.line; l.st = 'bite'; l.t = 0; l.dip = 1; rings(l.x, l.y, 1.1); o.sound('koi', l.x, 0.9); burst(l.x, l.y, 7); o.bite(); }

    /* ---------- The pull ----------
       far goes from 1 to 0 while she holds. Now and then the fish pulls too: then the line gets hot, and
       it is better to let go. Without a hurry nothing is ever lost but this one fish */

    let hook = 0, over_ = null, hoop = { x: 0, y: 0, dip: 0 }, lean = 0;
    N.press = function (on) {
      const l = N.line; if (on && !down) hook = t; const short = !on && down && t - hook < 0.26; down = on; if (!l) return;
      if (['wait', 'come', 'look'].includes(l.st)) { if (short) hop(); if (!on) l.drag = false; return l.st; } if (!on) return; tap = 0.2;
      if (l.st === 'bite') {
        l.neat = l.t < 0.75; l.st = 'pull'; l.t = 0; l.fx = l.x; l.fy = l.y; l.side = 0; const p = l.fish.p, s = p.pull || 0.05, q = p.g ? F.share(p, l.fish.g) : 0; l.might = clamp(s * 0.75 + q * 0.3, 0.05, 1.05); easy = F.all < 3 || F.tutor; const f = (p.fight || '').split(' ').filter(Boolean);
        l.fill = l.neat ? 0.34 : 0.24; l.pos = 0.32; l.vel = 0; l.zone = [0.4, clamp((easy ? 0.42 : lerp(0.38, 0.23, l.might)) / Math.sqrt(F.rod.ease), 0.2, 0.52)]; l.need = (easy ? 5.4 : 5.6 + 8 * l.might); l.plan = p.thing ? [] : f; l.turn = 0; l.next = easy ? 1.6 : 1; l.act = null; l.clean = true; l.inn = true; l.lost = 0; o.say(l.neat && !easy ? 'neat' : 'hold'); return 'pull';
      }
      if (l.st === 'net' && !hoop.dip) { hoop.dip = 0.001; o.sound('plop', l.x, 0.5); } return l.st;
    };
    /* What somebody does on the line moves the zone of the bar, each in its own way, and one sees it on the water:
       corre: runs to a side, and the zone with it     salta: leaps, the zone falls: let go     hunde: dives, it climbs: hold
       cabecea: shakes its head, it trembles           enreda: goes round the line, it sways from end to end */
    const LAST = { corre: 1.7, salta: 1.75, hunde: 1.9, cabecea: 2.2, enreda: 3.2 };
    function begin(l) { const k = l.plan[l.turn++ % l.plan.length], d = l.x > S.W * 0.72 ? -1 : l.x < S.W * 0.42 ? 1 : R() < 0.5 ? -1 : 1; l.act = { k, t: 0, d }; burst(l.x, l.y, 6); rings(l.x, l.y, 1); o.sound('koi', l.x, 0.6); o.say(k, d); }
    function fight(l, dt) {
      const m = l.act, q = l.fish; m.t += dt; let z = 0.45; if (m.k === 'corre') { z = 0.5 + m.d * 0.27; l.side += (m.d * 24 * u - l.side) * Math.min(1, dt * 1.8); }
      else if (m.k === 'salta') { z = 0.17; const T = m.t - 0.55, up = T > 0 && T < 1.05; if (up && !q.air) { q.air = { t: 0, d: m.d }; burst(l.x, l.y, 14); rings(l.x, l.y, 1.2); o.sound('koi', l.x, 0.9); } if (q.air) { q.air.t = T; if (!up) { q.air = null; burst(l.x, l.y, 16); rings(l.x, l.y, 1.4); o.sound('koi', l.x, 1); } } }
      else if (m.k === 'hunde') { z = 0.8; l.deep = Math.min(1, (l.deep || 0) + dt * 3); } else if (m.k === 'cabecea') { z = 0.48 + Math.sin(m.t * 6.2) * 0.12; l.shake = 1; } else { z = 0.5 + Math.sin(m.t * 2.1) * 0.3; l.side = Math.sin(m.t * 4) * 8 * u; }
      if (m.t > LAST[m.k] && !q.air) { l.act = null; l.next = 0.9 + R() * 1.1 + (easy ? 1 : 0); } return z;
    }
    function pull(dt) {
      const l = N.line, q = l.fish, on = down || (tap -= dt) > 0; l.t += dt; l.shake = 0; l.on = on; l.deep = Math.max(0, (l.deep || 0) - dt * 1.5); if (!l.act && l.plan.length && (l.next -= dt) <= 0) begin(l); let to = 0.46 + Noise.noise2(l.t * 0.35, q.seed || 3) * 0.2; if (l.act) to = fight(l, dt); else l.side += -l.side * Math.min(1, dt * 2);
      const half = l.zone[1] / 2, go = (easy ? 0.34 : 0.4 + l.might * 0.22) * dt; to = clamp(to, half + 0.01, 0.99 - half); l.zone[0] += clamp((to - l.zone[0]) * Math.min(1, dt * 5), -go, go);
      l.vel += ((on ? 0.62 : -0.56) - l.vel) * Math.min(1, dt * 5.5); l.pos = clamp(l.pos + l.vel * dt, 0, 1); if (l.pos <= 0 || l.pos >= 1) l.vel *= 0.3; l.inn = Math.abs(l.pos - l.zone[0]) < half + 0.012; if (l.inn) { l.fill += dt / l.need; l.lost = Math.max(0, l.lost - dt * 2); if (l.fill > 0.94 || R() < dt * 2) l.glad = 0.4; } else { l.lost += dt; if (l.lost > 0.35 && l.t > 1.2) l.clean = false; if (l.t > 1.2 && l.lost > 0.3) l.fill -= dt * (easy ? 0.012 : 0.055); }
      l.fill = clamp(l.fill, easy ? 0.05 : 0, 1); l.tense = clamp(l.pos * 0.9 + (l.inn ? 0 : 0.05), 0, 1); l.far += (1 - l.fill - l.far) * Math.min(1, dt * 4);
      if (l.fill <= 0) { const f = l.fish; free(f); f.air = null; if (!f.koi) f.scare = 1.6; place(f).tired = t + 12; N.line = null; burst(l.x, l.y, 9); rings(l.x, l.y, 1.1); o.sound('koi', l.x, 0.8); o.lost('slip'); return; }
      const wide = Math.sin(l.t * 2.4) * 2.6 * u * (0.3 + 0.7 * l.far) + (l.shake ? Math.sin(l.t * 21) * 2.4 * u : 0), k = soft(clamp(l.far, 0, 1)); l.x += (clamp(lerp(end.x, l.fx, k) + wide + (l.side || 0), 8 * u, S.W - 8 * u) - l.x) * Math.min(1, dt * 6); l.y += (lerp(end.y, l.fy, k) - l.y) * Math.min(1, dt * 6); tow(q, l.x, l.y + 1.5 * u); if (R() < dt * (l.act ? 12 : 4)) burst(l.x, l.y, 1); if (R() < dt * 1.6) rings(l.x, l.y, 0.55);
      if (l.fill >= 1 && !q.air) { l.st = 'net'; l.t = 0; l.miss = 0; l.an = -1.4; hoop.dip = 0; hoop.x = POOL.x - 10 * u; hoop.y = POOL.y + 6 * u; over_ = null; o.say('net'); }
    }
    const tow = (q, x, y) => { const led = q.led || (q.led = { drag: 8 }); led.drag = 8; led.x = x; led.y = y; led.depth = 0.05; if (q.koi) q.koi.led = led; };

    /* ---------- The net ----------
       Tired, it goes round right below her. The net follows her hand, or waits for it by itself; a touch dips it.
       A miss only makes it slower, and the third one always finds it */

    const POOL = { x: S.W * 0.5, y: G.rail - 17 * u, rx: 21 * u, ry: 7 * u }; N.point = (x, y) => { over_ = x === null ? null : { x: clamp(x, POOL.x - 40 * u, POOL.x + 42 * u), y: clamp(y, POOL.y - 17 * u, POOL.y + 13 * u) }; }; N.hoop = hoop; N.pool = POOL;
    function net(dt) {
      const l = N.line, q = l.fish, thing = q.p.thing; l.t += dt; l.an += dt * (thing ? 0.25 : [1.35, 0.95, 0.6, 0.35][Math.min(3, l.miss + (F.all < 2 || F.tutor ? 2 : 0))]); const m = POOL.rx * (thing ? 0.3 : 1); l.x += (POOL.x + Math.cos(l.an) * m - l.x) * Math.min(1, dt * 5); l.y += (POOL.y + Math.sin(l.an) * m * 0.33 - l.y) * Math.min(1, dt * 5); l.tense = 0.12; tow(q, l.x, l.y);
      const b = thing ? l : place(q), to = over_ || { x: POOL.x + Math.cos(l.an + 0.5) * m, y: POOL.y + 2 * u + Math.sin(l.an + 0.5) * m * 0.33 }; if (!hoop.dip) { const e = Math.min(1, dt * (over_ ? 16 : 3)); hoop.x += (to.x - hoop.x) * e; hoop.y += (to.y - hoop.y) * e; } const mid = thing ? 0 : q.len ? q.len * size(b.y) * 0.4 : 9 * u, bx = b.x - Math.cos(b.dir || 0) * mid, by = b.y - Math.sin(b.dir || 0) * mid * fore; l.near = Math.min(Math.hypot(bx - hoop.x, (by - hoop.y) * 1.5), Math.hypot(b.x - hoop.x, (b.y - hoop.y) * 1.5)) < (13 + l.miss * 4) * u; if (R() < dt * 2) rings(l.x, l.y, 0.5);
      if (hoop.dip) { const was = hoop.dip; hoop.dip += dt / 0.55; if (was < 0.4 && hoop.dip >= 0.4) { rings(hoop.x, hoop.y, 1.2); burst(hoop.x, hoop.y, 12); o.sound('koi', hoop.x, 0.9); if (l.near || l.miss > 2) { l.got = 1; if (!q.koi) q.fade = 0; else { const i = S.koi.indexOf(q.koi); if (i >= 0) S.koi.splice(i, 1); } N.fish = N.fish.filter(f => f !== q); l.x = hoop.x; l.y = hoop.y; } else { l.miss++; l.an += 1.2; o.say('miss'); } } if (hoop.dip >= 1) { if (l.got) { l.st = 'up'; l.t = 0; exit.x = hoop.x; exit.y = hoop.y; F.ate(); o.caught(q, { place: l.at, play: l.play || '', hour: N.hour, clean: !!l.clean && !q.p.thing && !easy }); } hoop.dip = 0; } }
    }
    N.cue = function () { const l = N.line; if (!l) return null; if (l.st === 'net') return { k: 'red', ok: l.near }; if (l.st !== 'pull') return null; const half = l.zone[1] / 2; return { k: l.inn ? 'bien' : l.pos < l.zone[0] - half ? 'jala' : 'suelta', act: l.act ? l.act.k : '', d: l.act ? l.act.d : 0 }; };
    const soft = k => k * k * (3 - 2 * k);
    function burst(x, y, n) { for (let i = 0; i < n; i++) sparks.push({ x: x + (R() - 0.5) * 5 * u, y: y - R() * 2, vx: (R() - 0.5) * 22 * u, vy: -(10 + R() * 22) * u, t: 0, life: 0.45 + R() * 0.4 }); if (sparks.length > 90) sparks.splice(0, sparks.length - 90); }
    // Back it goes, and it looks around once before it leaves
    N.release = function (q) { const x = exit.x, y = exit.y; q.air = null; N.line = null; rings(x, y, 1.3); burst(x, y, 12); o.sound('koi', x, 1); if (q.p.thing) return; if (q.koi) { const k = q.koi; k.led = null; k.x = x; k.y = y; k.sx = null; k.dir = Math.PI * 0.35; k.speed = 22; k.tired = t + 45; k.depth = 0.2; if (!S.koi.includes(k)) S.koi.push(k); } else Object.assign(q, { led: null, air: null, x, y, dir: Math.PI * 0.3 + (R() - 0.5), speed: 24, fade: 0.9, gone: 0, scare: 0.9, tired: t + 40, left: 9 }), N.fish.push(q); };
    N.spot = function () { const l = N.fish.filter(q => !q.gone && !(q.tired > t) && water(q.x, q.y, 2)).sort((p, q) => q.fade - p.fade), q = l[R() * Math.min(2, l.length) | 0]; if (q) { const x = clamp(q.x + Math.cos(q.dir) * 9 * u, S.W * 0.26, S.W - 8 * u); return { x, y: clamp(q.y, G.wl + 9 * u, x > S.W * 0.56 ? S.H * 0.58 : G.rail - 7 * u) }; } return { x: S.W * lerp(0.32, 0.56, R()), y: lerp(G.wl + 14 * u, G.rail - 14 * u, R()) }; };
    N.shy = v => { shy = v; }; N.leave = function () { drop(); for (const k of S.koi) k.led = null; const own = S.koi.filter(k => !k.guest); if (own.length !== S.koi.length) S.koi.splice(0, S.koi.length, ...own); N.fish = []; };
    N.guest = function (p) { const k = S.pond.koi(p.coat, 40); k.guest = 90; k.x = 3; k.y = lerp(G.wl, G.end, 0.55); k.dir = 0; k.speed = 10; if (p.coat === 'asagi') k.fin = [1, 0.62, 0.4]; if (p.coat === 'corazon') k.fin = [1, 0.8, 0.86]; S.koi.push(k); o.say('visit'); return k; }; N.born = born; N.end = exit;

    N.update = function (dt) {
      t += dt; const h = hourOf(); if (h !== N.hour) { N.hour = h; const l = F.awake(h); for (const q of N.fish) if (!l.includes(q.p) && !(N.line && N.line.fish === q)) q.gone = 1; next = Math.min(next, 1.5); o.say('hour'); }
      const busy = N.line && N.line.fish; for (const q of N.fish) { swim(q, dt); if (q.left < 0 && q !== busy) q.gone = 1; } N.fish = N.fish.filter(q => q === busy || !(q.gone && q.fade < 0.03)); if ((next -= dt) <= 0) { next = 5 + R() * 6; if (N.fish.filter(q => !q.gone).length < 6) born(pick()); }
      if ((visit -= dt) <= 0) { visit = 55 + R() * 50; const l = F.visitors(); if (l.length && !S.koi.some(k => k.guest)) { const w = l.map(p => 1 / p.rare * (F.count(p.id) ? 1 : 2) * F.rod.luck); let r = R() * w.reduce((s, v) => s + v, 0), i = 0; while (i < l.length - 1 && (r -= w[i]) > 0) i++; N.guest(l[i]); } } for (const k of S.koi.slice()) if (k.guest && (k.guest -= dt) <= 0 && !k.led) { S.koi.splice(S.koi.indexOf(k), 1); }
      /* Her hands and the tip of the rod. It leans a little to where the float is, goes back over her shoulder
         and out again for a cast, and bends down when somebody pulls */
      const l = N.line, wet = l && l.st !== 'fly' && l.st !== 'up' && l.st !== 'net', tug = l && l.st === 'pull', load = tug ? 0.4 + l.tense * 0.6 : l && l.drag ? 0.2 : l && l.hop > 0 ? 0.25 * l.hop : l && l.st === 'bite' ? 0.3 : l && l.dip > 0.3 ? 0.12 : 0, k0 = aimed ? Math.min(0.25, aimed.t) : l && l.st === 'fly' ? l.t + (l.q === 0.6 ? 0 : 0.2) : 9, back = smooth(0, 0.24, k0) * (1 - smooth(0.26, 0.42, k0)), out = smooth(0.28, 0.44, k0) * (1 - smooth(0.6, 1.2, k0)), shake = tug ? Math.sin(t * 23) * (0.25 + l.tense * 0.9) : 0, want = (wet ? clamp((l.x - S.W * 0.55) / S.W, -0.36, 0.36) : 0) * 0.55; lean += ((tug ? clamp(-(l.side || 0) / (30 * u), -1, 1) : 0) - lean) * Math.min(1, dt * 4); if (aimed) aimed.t += dt;
      aim += (want + lean * 0.22 - aim) * Math.min(1, dt * 4); const ease = Math.min(1, dt * (k0 < 1 ? 17 : 9)), hx = S.W * 0.735 + aside(dt) + (aim * 24 + back * 11 - out * 9 + Math.sin(t * 0.9) * 0.5 + shake * 0.5) * u, hy = S.H * 0.815 + (back * 5 - out * 5 - load * 3 + Math.sin(t * 1.35) * 0.6) * u; if (!hand.x) { hand.x = hx; hand.y = hy; } hand.x += (hx - hand.x) * ease; hand.y += (hy - hand.y) * ease;
      const tx = hand.x + (-33 + aim * 120 + back * 62 - out * 10 - load * 5) * u, ty = hand.y + (-80 - back * 14 + out * 34 + load * 40 + Math.sin(t * 1.1) * 0.5) * u + shake * u; if (!top.x) { top.x = tx; top.y = ty; } top.x += (tx - top.x) * ease; top.y += (ty - top.y) * ease; bent += (load - bent) * Math.min(1, dt * 9); if (tug && l.on || l && (l.st === 'fly' || l.drag)) crank += dt * (l.drag ? 4 : 9);
      if (l) { if (l.st === 'fly') { l.t += dt; const k = clamp((l.t - 0.32) / 0.62, 0, 1); if (k <= 0) { l.bx = top.x; l.by = top.y + 9 * u; l.ox = l.bx; l.oy = l.by; } else { l.bx = lerp(l.ox, l.x, k); l.by = lerp(l.oy, l.y, k) - Math.sin(k * Math.PI) * 24 * u; } if (k >= 1) { l.st = 'wait'; l.t = 0; l.wait = 1.4; rings(l.x, l.y, l.q > 0.82 ? 0.4 : 0.95); burst(l.x, l.y, l.q > 0.82 ? 1 : l.q < 0.4 ? 12 : 5); o.sound('plop', l.x, l.q > 0.82 ? 0.35 : 0.7); l.at = N.where(l.x, l.y).id; if (l.q > 0.82) { l.wait = 0.7; o.say('perfect'); } else o.say('wait'); } } else if (l.st === 'pull') pull(dt); else if (l.st === 'net') net(dt); else if (l.st !== 'up') { l.hop = Math.max(0, l.hop - dt * 3.4); if (down && t - hook > 0.26 && ['wait', 'come', 'look'].includes(l.st)) { l.drag = true; l.still = 0; const dx = end.x - l.x, dy = end.y - 6 * u - l.y, d = Math.hypot(dx, dy); if (d > 9 * u) { l.x += dx / d * 7 * u * dt; l.y += dy / d * 7 * u * dt; l.at = N.where(l.x, l.y).id; } if (R() < dt * 3) rings(l.x, l.y, 0.35); } wait(dt); if (N.line) N.line.dip += ((l.st === 'bite' ? 1 : 0) - l.dip) * Math.min(1, dt * 5); } }
      for (const q of sparks) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 62 * u * dt; } sparks = sparks.filter(q => q.t < q.life);
    };

    /* ---------- What lies on top ---------- */

    function bobber(fb, x, y, dip, name) { const src = FLOATS[name], z = 1.7 * Math.max(0.62, size(y) / u) * u, w = Math.round(src[0].length * z), h = Math.round(src.length * z), art = { at: (i, j) => (src[Math.floor((j + 0.5) / z)] || '')[Math.floor((i + 0.5) / z)] }, X = Math.round(x - w / 2), H = Math.round(y / a * 2) - h + 2, sink = Math.round(dip * (h - 1)), k = lit() * 1.02, get = (i, j) => { const q = j < 0 || j >= h - sink ? 0 : DYE[art.at(i, j)]; return q || null; }, y0 = H + sink; for (let r = Math.floor(y0 / 2); r <= (y0 + h) / 2; r++) for (let i = 0; i < w; i++) { const c = X + i; if (!fb.inside(c, r)) continue; const p = get(i, r * 2 - y0), q = get(i, r * 2 + 1 - y0); if (!p && !q) continue; const j = r * fb.cols + c, P = p || q, Q = q || p; fb.halves(j, P[0] * k, P[1] * k, P[2] * k, p ? 1 : 0, Q[0] * k, Q[1] * k, Q[2] * k, q ? 1 : 0); if (p && q) fb.ink(j, INKS[(i + r) % 5], P[0] * k * 0.8, P[1] * k * 0.8, P[2] * k * 0.8, 0.5); else fb.ia[j] = 0; } }
    // The net: a hoop of cane, its handle in her left hand
    const NET = { w: 78, h: 62, x: 52, y: 16 }, meshes = {}, meshOf = () => { const w = F.with('nets'); return meshes[w.id] || (meshes[w.id] = weave(w.c)); }, weave = tone => S.paint(Math.ceil(NET.w * u), Math.ceil(NET.h * u / a), c => { c.scale(u, u); c.lineCap = 'round'; const oval = (rx, ry, y) => { c.beginPath(); c.ellipse(NET.x, y || NET.y, rx, ry, 0, 0, TAU); }; c.strokeStyle = 'rgba(255,248,232,.8)'; c.lineWidth = 0.8; c.beginPath(); for (let i = -4; i <= 4; i++) { c.moveTo(NET.x + i * 4.2, NET.y - Math.sqrt(Math.max(0, 1 - i * i / 21)) * 10); c.quadraticCurveTo(NET.x + i * 3.4, NET.y + 12, NET.x + i * 1.7, NET.y + 22); } c.stroke(); for (const [rx, ry, y] of [[17, 7, 8], [13, 5, 14], [8, 3, 19]]) { c.beginPath(); c.ellipse(NET.x, NET.y + y - 5, rx, ry, 0, 0, Math.PI); c.stroke(); } for (const [w, col] of [[4.6, tone[0]], [3, tone[1]], [1.1, tone[2]]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(NET.x - 17, NET.y + 6); c.lineTo(12, 48); c.stroke(); oval(20, 11); c.stroke(); } }, { ramp: 'standard', fill: 0.97, ink: 1.06, grain: 0.03 });
    function scoop(fb, l) { const d = hoop.dip, k = d < 0.4 ? soft(d / 0.4) : 1 - soft((d - 0.4) / 0.6) * (l.got ? 1.5 : 1), x = hoop.x, y = hoop.y + (d ? k * 5 : Math.sin(t * 2) * 0.6 - 4) * u; over(fb, meshOf(), x - NET.x * u, (y - NET.y * u) / a); over(fb, arms[1], x - (NET.x - 13) * u - ARM[1].x * u, (y + 31 * u - ARM[1].y * u) / a); if (!d) for (let i = 0; i < 16; i++) { const an = i / 16 * TAU + t, X = Math.floor(x + Math.cos(an) * 23 * u), Y = Math.floor((y + Math.sin(an) * 13 * u) / a); if (fb.inside(X, Y)) fb.ink(Y * fb.cols + X, l.near ? DOT : SMALL, l.near ? 0.66 : 1, 1, l.near ? 0.5 : 0.86, l.near ? 1 : 0.6, l.near ? 0.5 : 0); } }
    // In the air: the fish itself, for a moment, in five positions of its leap
    const leaps = new Map(); function leap(fb, l) {
      const q = l.fish, e = q.air.t / 1.05, an = Math.round(lerp(-2, 2, e)), L = clamp((q.len || 26) * 1.5, 22, 62) * u, key = q.p.id + an + q.air.d + (L | 0); let s = leaps.get(key); if (!s) { const w = Math.ceil(L * 1.1), h = Math.ceil(L * 1.1 / a); s = S.paint(w, h, c => { c.translate(w / 2, w / 2); c.scale(q.air.d, 1); c.rotate(an * 0.42); const k = L / 320; c.scale(k, k); c.translate(-160, -100); KitchenArt.draw(c, 'f-fish', { id: q.p.id }); }, { ramp: 'standard', fill: 0.97, ink: 1.06, grain: 0.03 }); if (leaps.size > 24) leaps.clear(); leaps.set(key, s); }
      const x = l.x + (e - 0.5) * 26 * u * q.air.d, y = l.y - Math.sin(e * Math.PI) * 34 * u - 3 * u; over(fb, s, x - s.cols / 2, y / a - s.rows / 2); const n = S.light.v[2]; if (n > 0.1) for (let j = 0; j < s.rows; j++) for (let i = 0; i < s.cols; i++) { const X = Math.floor(x - s.cols / 2) + i, Y = Math.floor(y / a - s.rows / 2) + j, d = Math.hypot(i / s.cols - 0.5, j / s.rows - 0.5) * 2; if (d < 1 && fb.inside(X, Y)) fb.light(Y * fb.cols + X, 1, 0.94, 0.86, (1 - d) * 0.5 * n); } if (R() < 0.5) sparks.push({ x, y, vx: (R() - 0.5) * 10 * u, vy: 0, t: 0, life: 0.6 }); return [x, y];
    }
    function mark(fb, x, y) { const c = Math.round(x), r = Math.round(y / a), b = 0.5 + 0.5 * Math.sin(t * 13); for (const [dx, dy] of [[-1, -4], [0, -4], [-1, -3], [0, -3], [-1, -2], [0, -2], [-1, 0], [0, 0]]) if (fb.inside(c + dx, r + dy)) { const i = (r + dy) * fb.cols + c + dx; fb.back(i, 1, 0.82 + 0.12 * b, 0.36 + 0.3 * b, 1); fb.ink(i, BLOCK, 1, 0.86 + 0.1 * b, 0.4 + 0.3 * b, 0.9, 0.4); } }
    N.over = function (fb) {
      const l = N.line, k = lit(); K.silk = F.with('lines').c.map(Color.hex); K.t = t; K.bent = bent; K.crank = crank; K.calm = !(l && l.st === 'pull' && !l.inn); if (!N.held) return; if (aimed) ringed(fb);
      const far = l && l.st === 'pull' && !l.inn ? clamp(0.4 + l.lost * 0.5, 0, 1) : 0, heat = far < 0.5 ? far * 2 : 1, warm = far > 0.5 ? (far - 0.5) * 2 : 0, c = [0, 1, 2].map(i => far ? lerp(lerp(K.silk[0][i], AMBER[i], heat), HOT[i], warm) : K.silk[0][i] * k);
      if (l && l.st === 'pull' && l.fish.air) { const [x, y] = leap(fb, l); cord(fb, top.x, top.y, x + 6 * u * l.fish.air.d, y, 10 * u, c, 1); }
      else if (l && l.st === 'net') { cord(fb, top.x, top.y, l.x, l.y, 5 * u, c, 1); if (l.fish.p.thing) bobber(fb, l.x, l.y, 0.3, F.float.id); }
      else if (l && l.st !== 'up') { const fly = l.st === 'fly', x = fly ? l.bx : l.x, y = (fly ? l.by : l.y) - (fly ? 0 : (1 - l.dip) * 5.4 * size(l.y)); if (!(l.st === 'pull')) { cord(fb, top.x, top.y, x, y, fly ? 2 * u : 8 * u, c, 0.95); } else cord(fb, top.x, top.y, x, y, (1 - l.tense) * 5 * u, c, 1); const bob = fly || l.st === 'pull' ? 0 : (Math.sin(t * 1.9) * 0.3 - Math.sin(l.hop * Math.PI) * 3) * u; bobber(fb, x, fly ? y : l.y + bob, fly ? 0 : l.st === 'pull' ? 0.45 + 0.5 * (l.deep || 0) : l.dip, F.float.id); if (l.st === 'look' || l.st === 'nibble') moods(fb, l); if (l.st === 'bite') mark(fb, l.x, l.y - 7 * size(l.y));
      }
      else if (!l) cord(fb, top.x, top.y, top.x + Math.sin(t * 1.3) * 0.8, top.y + 15 * u, 0, c, 0.95), bobber(fb, top.x + Math.sin(t * 1.3) * 0.8, top.y + 22 * u, 0, F.float.id);
      if (l && (l.st === 'net' || l.st === 'up' && l.t < 0.5)) scoop(fb, l); for (const q of sparks) { const X = Math.floor(q.x), Y = Math.floor(q.y / a); if (fb.inside(X, Y)) q.heart ? fb.ink(Y * fb.cols + X, HEART, 1, 0.5, 0.64, 1 - q.t / q.life * 0.6, 0.6) : fb.ink(Y * fb.cols + X, q.t < q.life * 0.5 ? RING : SMALL, 0.86, 0.96, 1, 1 - q.t / q.life * 0.6, 0.35); } rod(fb); hands(fb, l && (l.st === 'net' || l.st === 'up' && l.t < 0.5));
    };
    // How curious it is: five hearts over the float, one after the other
    function moods(fb, l) { const n = l.st === 'nibble' ? 5 : clamp(l.mood, 0, 1) * 5, Y = Math.floor((l.y - 11 * size(l.y)) / a), X = Math.round(l.x) - 4; for (let i = 0; i < 5; i++) { const c = X + i * 2; if (!fb.inside(c, Y)) continue; const j = Y * fb.cols + c, on = i < Math.floor(n + 0.001), next = i === Math.floor(n); if (on || next && l.glad > 0) fb.ink(j, HEART, 1, 0.5 + (l.glad || 0) * 0.4, 0.66, on ? 1 : 0.7, 0.5); else fb.ink(j, SMALL, 1, 0.97, 0.92, 0.75, 0); } }
    // Where it will fall. The circle breathes; small and golden is the moment
    // The circle on the water while she aims: the big one breathes, the golden one inside is where it should be
    function ringed(fb) { const w = wide(), k = size(aimed.y) / 1.2, good = w < 0.18, loop = (r, col, glow, thick) => { for (let j = 0; j < thick; j++) { const R0 = (r + j * 0.8 / k) * k, n = Math.ceil(R0 * 7); for (let i = 0; i < n; i++) { const an = i / n * TAU, X = Math.floor(aimed.x + Math.cos(an) * R0), Y = Math.floor((aimed.y + Math.sin(an) * R0 * 0.55) / a); if (!fb.inside(X, Y)) continue; fb.ink(Y * fb.cols + X, DOT, col[0], col[1], col[2], 1, glow); fb.light(Y * fb.cols + X, col[0], col[1], col[2], 0.16); } } }; loop(4.6 * u, good ? [1, 0.84, 0.32] : [1, 0.78, 0.46], good ? 0.9 : 0.35, good ? 3 : 2); if (!good) loop((4.6 + 13 * w) * u, [1, 1, 1], 0.5, 2); const X = Math.floor(aimed.x), Y = Math.floor(aimed.y / a); if (fb.inside(X, Y)) fb.ink(Y * fb.cols + X, HEART, 1, 0.42, 0.56, 1, 0.8); }
    // A place on the water she points at, before she casts
    N.target = function (fb, x, y) { for (let i = 0; i < 14; i++) { const an = i / 14 * TAU + t * 0.7, X = Math.floor(x + Math.cos(an) * 5.5 * u), Y = Math.floor((y + Math.sin(an) * 3.2 * u) / a); if (fb.inside(X, Y)) fb.ink(Y * fb.cols + X, SMALL, 1, 0.95, 0.8, 0.95, 0.3); } };
    for (let i = 0; i < 4; i++) born(pick()); return N;
  };
})(window);
