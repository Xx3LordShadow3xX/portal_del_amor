/* ========================================
   FISHING / POND
   The pond of Cerezos en Flor as she sees it from the bridge: the shadows that pass, her hands and the rod,
   the line, the float, and whoever is on the other end. It lies on the living scene 'cherry-bridge'
   (js/themes/cherry-blossoms.js).

     const P = WOL.FishPond(S, { say(what), sound(name, x, power), bite(), caught(fish), lost(why) })
     P.update(dt)   P.under(fb, S) the shadows   P.over(fb) rod, line, float   P.leave()
     P.take(on)     she holds the rod, or puts it down
     P.cast(x, y)   places are units: x in cells, y in cells times S.aspect         P.wet(x, y) -> is that water?
     P.press(on)    her hand on the line. A short touch counts as a short pull
     P.line         null, or { st: fly wait come nibble bite pull up, x, y, fish, far, tense }
     P.release(fish)  back into the water       P.hour  'dia' 'tarde' 'noche' 'alba'      P.shy(true): nobody comes
     P.spot()       a good place to cast, for the button and the keyboard

   A fish is { p: kind, x, y, dir, len, g, mm } or, with .koi, one of the scene's own koi.
   ======================================== */

(function (root) {
  const WOL = root.WOL, { Noise, clamp, lerp, smooth, glyph, Color } = WOL, F = WOL.Fishing, TAU = Math.PI * 2, wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const [DOT, RING, BLOCK, STAR, SMALL, UP, FLAT, HIGH, FALL, RISE] = Array.from('●°█✦•│──╲╱').map(glyph), INKS = Array.from('~=≈-:').map(glyph), CALM = [1, 0.98, 0.9], AMBER = [1, 0.8, 0.3], HOT = [1, 0.3, 0.26], rows = s => s.split('|');
  // The floats, in half cells: a letter is a colour, two rows of letters are one row of the screen
  const DYE = { r: '#e23a54', R: '#a82440', w: '#fff6ea', W: '#d8c4b0', y: '#ffd24c', Y: '#e0a02c', o: '#f08038', k: '#2a2430', K: '#5a5662', g: '#d8e070', p: '#ffc4d8', P: '#f28cb0' }; for (const k in DYE) DYE[k] = Color.hex(DYE[k]);
  const FLOATS = { corcho: rows('  w  |  w  | rrr |rrrrR|rrrRR|wwwwW| wWW '), pato: rows('  yy  | yykyo| yyyoo|yyyy  |YyyyyY| YYYY '), flor: rows(' pp pp |ppPpPpp| pPyPp | PpyPp |ppPpPpp|  p p  '), corazon: rows(' rr rr |rwrrrrR|rrrrrRR| rrrRR |  rRR  |   R   '), misi: rows('k    k|kk  kk|kkkkkk|kgkkgk|kkwwkk| KwwK ') };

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

  WOL.FishPond = function (S, o) {
    const N = { line: null, held: false, fish: [], hour: '' }, G = S.G, u = G.u, a = S.aspect, fore = S.pond.fore, C = S.couple, R = Math.random, end = { x: S.W * 0.445, y: G.rail - 7 * u }, top = { x: 0, y: 0 }, hand = { x: 0, y: 0 }, HERS = WOL.Looks.wear('her', WOL.Looks.context('cherry-blossoms', S.hour())), arms = [0, 1].map(k => S.paint(Math.ceil(ARM[k].w * u), Math.ceil(ARM[k].h * u / a), c => paintHand(c, u, k, HERS), { ramp: 'standard', fill: 0.97, ink: 1.06, grain: 0.03 }));
    let aim = 0, bent = 0, crank = 0, t = 0, next = 1.2, visit = 34, down = false, tap = 0, shy = false, sparks = [], easy = 0;
    const hourOf = () => { const p = S.cycle.p; return p < 0.2 || p >= 0.97 ? 'dia' : p < 0.5 ? 'tarde' : p < 0.8 ? 'noche' : 'alba'; }; N.hour = hourOf();
    const size = S.pond.size, water = N.wet = (x, y, m) => { m = m || 0; return y > G.wl + (6 + m) * u && y < G.rail - (4 + m) * u && x > (y > S.H * 0.42 ? S.W * 0.235 : 4 * u) + m * u && x < S.W - (4 + m) * u; };
    const rings = (x, y, k) => S.pond.ring(x, y, k);

    /* ---------- The shadows ---------- */

    function pick() { const l = F.awake(N.hour), w = l.map(p => F.luck(p, N.hour)); let r = R() * w.reduce((s, v) => s + v, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return l[i]; return l[0]; }
    function born(p, x, y) { const [g, mm] = F.measure(p), side = R() < 0.5; if (x === undefined) { y = lerp(G.wl + 13 * u, G.rail - 14 * u, R()); x = side ? -8 * u : lerp(S.W * 0.28, S.W * 0.95, R()); } const q = { p, g, mm, x, y, dir: side ? 0 : R() * TAU, speed: 7, turn: 0, phase: R() * 9, seed: R() * 90, len: clamp(8 + Math.pow(mm / 10, 0.72) * 0.86, 9, 38), fade: 0, left: 60 + R() * 60 }; N.fish.push(q); return q; }
    function swim(q, dt) {
      const k = size(q.y), hx = Math.cos(q.dir), hy = Math.sin(q.dir); let goal = null, cruise = 6 + 4 * Noise.noise2(q.seed, t * 0.16), agile = 0.8; q.fade += ((q.gone ? 0 : 1) - q.fade) * Math.min(1, dt * (q.gone ? 1.1 : 1.4)); q.left -= dt; if (q.led) return led(q, dt);
      if (q.gone) { cruise = 26; } else if (!water(q.x + hx * 13 * k, q.y + hy * 13 * k * fore)) { goal = Math.atan2(((G.wl + G.end) / 2 + 5 * u - q.y) / fore, S.W * 0.58 - q.x); agile = 1.7; } if (q.scare > 0) { q.scare -= dt; cruise = 34; }
      const turn = goal === null ? Noise.noise2(q.seed + 20, t * 0.24) * 0.8 : clamp(wrap(goal - q.dir) * 1.8, -1, 1) * agile; q.turn += (turn - q.turn) * Math.min(1, dt * 3.4); q.dir = wrap(q.dir + q.turn * dt); q.speed += (cruise - q.speed) * Math.min(1, dt * 1.6); q.x += Math.cos(q.dir) * q.speed * k * dt; q.y += Math.sin(q.dir) * q.speed * k * fore * dt; q.y = clamp(q.y, G.wl + 5 * u, G.end + 4 * u); q.phase += (1.4 + q.speed * 0.34) * dt;
    }
    function led(q, dt) { const l = q.led, dx = l.x - q.x, dy = (l.y - q.y) / fore, d = Math.hypot(dx, dy); if (d > 0.5) q.dir = wrap(q.dir + clamp(wrap(Math.atan2(dy, dx) - q.dir), -1, 1) * Math.min(1, dt * (l.drag ? 7 : 3.4))); if (l.drag) { const e = 1 - Math.exp(-l.drag * dt); q.x += dx * e; q.y += dy * fore * e; q.speed = 16; } else { q.speed += (Math.min(l.speed, d * 1.6) - q.speed) * Math.min(1, dt * 4); q.x += Math.cos(q.dir) * q.speed * u * dt; q.y += Math.sin(q.dir) * q.speed * u * fore * dt; } q.phase += (2 + q.speed * 0.5) * dt; }
    const girth = s => s < 0.3 ? 0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - Math.pow((0.3 - s) / 0.3, 2))) : s < 0.86 ? lerp(1, 0.2, (s - 0.3) / 0.56) : lerp(0.2, 0.85, (s - 0.86) / 0.14);
    N.under = function (fb) {
      const [dr, dg, db] = S.light.deep;
      for (const q of N.fish) {
        if (q.fade < 0.03 || q.p.sec === 'tesoros') continue; const eel = q.p.id === 'anguila', L = q.len * size(q.y), n = 12, half = L * (eel ? 0.055 : q.p.id === 'globito' ? 0.24 : 0.15), px = [], py = [], cx = Math.cos(q.dir), cy = Math.sin(q.dir); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (let j = 0; j <= n; j++) { const s = j / n, w = Math.sin(q.phase - s * (eel ? 8 : 4.6)) * L * (eel ? 0.09 : 0.012 + 0.1 * s * s), x = q.x - cx * L * s - cy * w - cy * q.turn * L * s * s * 0.3, y = q.y - (cy * L * s - cx * w - cx * q.turn * L * s * s * 0.3) * fore; px.push(x); py.push(y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        const deep = (0.66 + 0.1 * Math.sin(q.phase * 0.3)) * q.fade; for (let r = Math.max(G.row + 2, Math.floor((y0 - half) / a)); r <= Math.min(fb.rows - 1, (y1 + half) / a); r++) for (let c = Math.max(0, Math.floor(x0 - half)); c <= Math.min(fb.cols - 1, x1 + half); c++) {
          let v0 = 0, v1 = 0; for (let j = 0; j <= n; j++) { const w = half * girth(j / n) + 0.35, dx = c + 0.5 - px[j], d0 = ((r + 0.25) * a - py[j]) / 0.72, d1 = ((r + 0.75) * a - py[j]) / 0.72; v0 = Math.max(v0, 1.25 - (dx * dx + d0 * d0) / (w * w) * 0.8); v1 = Math.max(v1, 1.25 - (dx * dx + d1 * d1) / (w * w) * 0.8); } if (v0 <= 0 && v1 <= 0) continue;
          const i = r * fb.cols + c, k0 = clamp(v0, 0, 1) * deep, k1 = clamp(v1, 0, 1) * deep; fb.halves(i, dr * 0.3, dg * 0.36, db * 0.42, k0, dr * 0.3, dg * 0.36, db * 0.42, k1); if (k0 + k1 > 0.5) { const h = Noise.hash2(c, r); fb.ink(i, INKS[h * 5 | 0], dr * 0.7 + 0.03, dg * 0.8 + 0.06, db * 0.8 + 0.08, 0.6); }
        }
        // The rare ones give themselves away, a little
        if (q.p.rare > 2 && Math.sin(t * 1.7 + q.seed) > 0.72) { const j = (t * 2 + q.seed | 0) % 8, c = Math.round(px[j]), r = Math.floor(py[j] / a); if (fb.inside(c, r)) fb.ink(r * fb.cols + c, STAR, 1, 0.92, 0.66, 0.95 * q.fade, 0.8); }
      }
    };

    /* ---------- Cast, wait ---------- */

    N.take = function (on) { N.held = on; if (!on) { drop(); N.line = null; } };
    const free = q => { if (!q) return; if (q.koi) { q.koi.led = null; } else q.led = null; }, drop = () => { const l = N.line; if (l && l.fish) { free(l.fish); if (!l.fish.koi) l.fish.scare = 1.2; } if (l) l.fish = null; };
    N.cast = function (x, y) { if (!N.held || N.line && ['pull', 'up', 'fly'].includes(N.line.st)) return false; drop(); down = false; tap = 0; N.line = { st: 'fly', t: 0, x, y, bx: top.x, by: top.y, far: 1, tense: 0, dip: 0, wait: 0, nib: 0 }; o.sound('plop', x, 0.3); return true; };
    N.reel = () => { drop(); N.line = null; };
    // Whoever is near and has not just been here
    function near() { const l = N.line, d = (x, y) => Math.hypot(x - l.x, (y - l.y) / fore); let best = null, m = 34 * u; for (const q of N.fish) { if (q.gone || q.tired > t) continue; const e = d(q.x, q.y); if (e < m) { m = e; best = q; } } for (const k of S.koi) { if (k.led || k.tired > t || k.x < 0) continue; const e = d(k.x, k.y) * 1.35; if (e < m && e < 26 * u) { const p = FISH.koi.find(q => q.coat === k.coat); if (p) { m = e; best = { koi: k, p }; } } } return best; }
    function come(q) { const l = N.line; if (q.koi) { const [g, mm] = F.measure(q.p); q.g = g; q.mm = mm; q.koi.led = q.led = { x: l.x, y: l.y, speed: 13, depth: 0.12 }; } else q.led = { x: l.x, y: l.y, speed: 13 }; l.fish = q; l.st = 'come'; l.t = 0; l.nib = 1 + (R() * 2.6 | 0); o.say('near'); }
    const place = q => q.koi || q;
    function wait(dt) {
      const l = N.line; l.t += dt; if (shy) return; if (l.st === 'wait') { if (l.t > l.wait) { l.wait = l.t + 0.9; if (l.t < 1.5) return; const q = near(); if (q) come(q); else if (l.t > 4.5) { if (F.all > 2 && R() < 0.13) { const fresh = FISH.tesoros.filter(p => !F.count(p.id)), list = fresh.length && R() < 0.7 ? fresh : FISH.tesoros, p = list[R() * list.length | 0]; l.fish = { p, x: l.x, y: l.y, len: 12, g: 0, mm: 0, dir: 0, phase: 0 }; bite(); } else { const an = R() * TAU, x = l.x + Math.cos(an) * 30 * u, y = clamp(l.y + Math.sin(an) * 18 * u, G.wl + 8 * u, G.rail - 5 * u); come(born(pick(), clamp(x, 6 * u, S.W - 6 * u), y)); } } } return; }
      const q = place(l.fish), d = Math.hypot(q.x - l.x, (q.y - l.y) / fore); if (l.st === 'come') { if (d < 3.6 * u || l.t > 9) { l.st = 'nibble'; l.t = 0; l.gap = 0.5 + R() * 0.5; o.say('nibble'); } }
      else if (l.st === 'nibble') { if (l.t > l.gap) { l.t = 0; l.gap = 0.75 + R() * 0.8; if (l.nib-- > 0) { l.dip = 0.55; rings(l.x, l.y, 0.6); o.sound('plop', l.x, 0.25); } else bite(); } }
      else if (l.st === 'bite') { if (l.t > (F.all < 4 ? 4.5 : 2.8)) { if (l.again) { const f = l.fish; drop(); if (!f.koi) { f.gone = 1; } place(f).tired = t + 20; l.st = 'wait'; l.t = 0; l.wait = 0; o.lost('late'); } else { l.again = 1; l.st = 'nibble'; l.t = 0; l.gap = 1.3; l.nib = 1; l.dip = 0; o.lost('again'); } } }
    }
    function bite() { const l = N.line; l.st = 'bite'; l.t = 0; l.dip = 1; rings(l.x, l.y, 1.1); o.sound('koi', l.x, 0.9); burst(l.x, l.y, 7); o.bite(); }

    /* ---------- The pull ----------
       far goes from 1 to 0 while she holds. Now and then the fish pulls too: then the line gets hot, and
       it is better to let go. Without a hurry nothing is ever lost but this one fish */

    N.press = function (on) { const l = N.line; down = on; if (!on || !l) return; tap = 0.24; if (l.st === 'bite') { l.st = 'pull'; l.t = 0; l.fx = l.x; l.fy = l.y; l.rush = 0; l.turn = 1.1 + R(); l.hot = 0; const s = l.fish.p.pull || 0.05, q = l.fish.p.g ? F.share(l.fish.p, l.fish.g) : 0; l.might = clamp(s * 0.75 + q * 0.3, 0.05, 1.05) * F.rod.ease; l.need = 1.7 + 4.6 * l.might; easy = F.all < 3; o.say('hold'); return 'pull'; } return l.st; };
    function pull(dt) {
      const l = N.line, q = l.fish, body = place(q), on = down || (tap -= dt) > 0; l.t += dt; if ((l.turn -= dt) <= 0) { l.rush = l.rush ? 0 : 1; l.turn = l.rush ? 0.7 + R() * 0.55 + l.might * 0.35 : 1.3 + R() * 1.1; if (q.p.sec === 'tesoros' || l.might < 0.12) l.rush = 0; if (l.rush) { o.say('strong'); burst(l.x, l.y, 5); rings(l.x, l.y, 1); o.sound('koi', l.x, 0.6); l.side = R() < 0.5 ? -1 : 1; } else if (l.t > 1) o.say('go'); }
      if (on) { l.far -= dt / l.need * (l.rush ? 0.35 : 1); l.tense += dt * (l.rush ? 0.55 + l.might * 0.75 : 0.1 + l.might * 0.16); } else { l.tense -= dt * 0.95; l.far = Math.min(1, l.far + dt * (l.rush ? 0.05 + l.might * 0.05 : 0.012)); } l.tense = clamp(l.tense, 0, easy ? 0.94 : 1); l.on = on;
      if (l.tense >= 1) { if ((l.hot += dt) > 0.75) { const f = l.fish; free(f); if (!f.koi) f.scare = 1.6; place(f).tired = t + 12; N.line = null; burst(l.x, l.y, 9); rings(l.x, l.y, 1.1); o.sound('koi', l.x, 0.8); o.lost('slip'); return; } } else l.hot = Math.max(0, l.hot - dt * 2);
      const wide = Math.sin(l.t * (l.rush ? 7 : 2.4)) * (l.rush ? 7 : 2.6) * u * (0.3 + 0.7 * l.far), k = soft(l.far); l.x += (lerp(end.x, l.fx, k) + wide - l.x) * Math.min(1, dt * 6); l.y += (lerp(end.y, l.fy, k) - l.y) * Math.min(1, dt * 6); const led = q.led || (q.led = { drag: 7 }); led.drag = 8; led.x = l.x; led.y = l.y + 1.5 * u; led.depth = 0.05; if (q.koi) q.koi.led = led; if (R() < dt * (l.rush ? 12 : 4)) burst(l.x, l.y, 1); if (R() < dt * 1.6) rings(l.x, l.y, 0.55);
      if (l.far <= 0) { l.st = 'up'; l.t = 0; rings(l.x, l.y, 1.2); burst(l.x, l.y, 12); o.sound('koi', l.x, 1); if (!q.koi) q.fade = 0; else S.koi.splice(S.koi.indexOf(q.koi), 1); N.fish = N.fish.filter(f => f !== q); o.caught(q); } void body;
    }
    const soft = k => k * k * (3 - 2 * k);
    function burst(x, y, n) { for (let i = 0; i < n; i++) sparks.push({ x: x + (R() - 0.5) * 5 * u, y: y - R() * 2, vx: (R() - 0.5) * 22 * u, vy: -(10 + R() * 22) * u, t: 0, life: 0.45 + R() * 0.4 }); if (sparks.length > 90) sparks.splice(0, sparks.length - 90); }
    // Back it goes, and it looks around once before it leaves
    N.release = function (q) { const x = end.x, y = end.y; N.line = null; rings(x, y, 1.3); burst(x, y, 12); o.sound('koi', x, 1); if (q.p.sec === 'tesoros') return; if (q.koi) { const k = q.koi; k.led = null; k.x = x; k.y = y; k.sx = null; k.dir = Math.PI * 0.35; k.speed = 22; k.tired = t + 45; k.depth = 0.2; if (!S.koi.includes(k)) S.koi.push(k); } else Object.assign(q, { led: null, x, y, dir: Math.PI * 0.3 + (R() - 0.5), speed: 24, fade: 0.9, gone: 0, scare: 0.9, tired: t + 40, left: 9 }), N.fish.push(q); };
    N.spot = function () { const l = N.fish.filter(q => !q.gone && !(q.tired > t) && water(q.x, q.y, 2)).sort((p, q) => q.fade - p.fade), q = l[R() * Math.min(2, l.length) | 0]; if (q) return { x: clamp(q.x + Math.cos(q.dir) * 9 * u, S.W * 0.26, S.W - 8 * u), y: clamp(q.y, G.wl + 9 * u, G.rail - 7 * u) }; return { x: S.W * lerp(0.34, 0.8, R()), y: lerp(G.wl + 14 * u, G.rail - 14 * u, R()) }; };
    N.shy = v => { shy = v; }; N.leave = function () { drop(); for (const k of S.koi) k.led = null; const own = S.koi.filter(k => !k.guest); if (own.length !== S.koi.length) S.koi.splice(0, S.koi.length, ...own); N.fish = []; };
    N.guest = function (p) { const k = S.pond.koi(p.coat, 40); k.guest = 90; k.x = 3; k.y = lerp(G.wl, G.end, 0.55); k.dir = 0; k.speed = 10; if (p.coat === 'asagi') k.fin = [1, 0.62, 0.4]; if (p.coat === 'corazon') k.fin = [1, 0.8, 0.86]; S.koi.push(k); o.say('visit'); return k; }; N.born = born; N.end = end;

    N.update = function (dt) {
      t += dt; const h = hourOf(); if (h !== N.hour) { N.hour = h; const l = F.awake(h); for (const q of N.fish) if (!l.includes(q.p) && !(N.line && N.line.fish === q)) q.gone = 1; next = Math.min(next, 1.5); o.say('hour'); }
      const busy = N.line && N.line.fish; for (const q of N.fish) { swim(q, dt); if (q.left < 0 && q !== busy) q.gone = 1; } N.fish = N.fish.filter(q => q === busy || !(q.gone && q.fade < 0.03)); if ((next -= dt) <= 0) { next = 5 + R() * 6; if (N.fish.filter(q => !q.gone).length < 4) born(pick()); }
      if ((visit -= dt) <= 0) { visit = 55 + R() * 50; const l = F.visitors(); if (l.length && !S.koi.some(k => k.guest)) { const w = l.map(p => 1 / p.rare * (F.count(p.id) ? 1 : 2) * F.rod.luck); let r = R() * w.reduce((s, v) => s + v, 0), i = 0; while (i < l.length - 1 && (r -= w[i]) > 0) i++; N.guest(l[i]); } } for (const k of S.koi.slice()) if (k.guest && (k.guest -= dt) <= 0 && !k.led) { S.koi.splice(S.koi.indexOf(k), 1); }
      /* Her hands and the tip of the rod. It leans a little to where the float is, goes back over her shoulder
         and out again for a cast, and bends down when somebody pulls */
      const l = N.line, wet = l && l.st !== 'fly' && l.st !== 'up', tug = l && l.st === 'pull', load = tug ? 0.4 + l.tense * 0.6 : l && l.st === 'bite' ? 0.3 : l && l.dip > 0.3 ? 0.12 : 0, k0 = l && l.st === 'fly' ? l.t : 9, back = smooth(0, 0.24, k0) * (1 - smooth(0.26, 0.42, k0)), out = smooth(0.28, 0.44, k0) * (1 - smooth(0.6, 1.2, k0)), shake = tug ? Math.sin(t * 23) * (0.25 + l.tense * 0.9) : 0, want = (wet ? clamp((l.x - S.W * 0.55) / S.W, -0.36, 0.36) : 0) * 0.55;
      aim += (want - aim) * Math.min(1, dt * 4); const ease = Math.min(1, dt * (k0 < 1 ? 17 : 9)), hx = S.W * 0.735 + (aim * 24 + back * 11 - out * 9 + Math.sin(t * 0.9) * 0.5 + shake * 0.5) * u, hy = S.H * 0.815 + (back * 5 - out * 5 - load * 3 + Math.sin(t * 1.35) * 0.6) * u; if (!hand.x) { hand.x = hx; hand.y = hy; } hand.x += (hx - hand.x) * ease; hand.y += (hy - hand.y) * ease;
      const tx = hand.x + (-33 + aim * 120 + back * 62 - out * 10 - load * 5) * u, ty = hand.y + (-80 - back * 14 + out * 34 + load * 40 + Math.sin(t * 1.1) * 0.5) * u + shake * u; if (!top.x) { top.x = tx; top.y = ty; } top.x += (tx - top.x) * ease; top.y += (ty - top.y) * ease; bent += (load - bent) * Math.min(1, dt * 9); if (tug && l.on || l && l.st === 'fly') crank += dt * 9;
      if (l) { if (l.st === 'fly') { l.t += dt; const k = clamp((l.t - 0.32) / 0.62, 0, 1); if (k <= 0) { l.bx = top.x; l.by = top.y + 9 * u; l.ox = l.bx; l.oy = l.by; } else { l.bx = lerp(l.ox, l.x, k); l.by = lerp(l.oy, l.y, k) - Math.sin(k * Math.PI) * 24 * u; } if (k >= 1) { l.st = 'wait'; l.t = 0; l.wait = 1.4; rings(l.x, l.y, 0.95); burst(l.x, l.y, 5); o.sound('plop', l.x, 0.7); o.say('wait'); } } else if (l.st === 'pull') pull(dt); else if (l.st !== 'up') { wait(dt); if (N.line) N.line.dip += ((l.st === 'bite' ? 1 : 0) - l.dip) * Math.min(1, dt * 5); } }
      for (const q of sparks) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 62 * u * dt; } sparks = sparks.filter(q => q.t < q.life);
    };

    /* ---------- What lies on top ---------- */

    const lit = () => 1 - 0.42 * S.light.v[2];
    // In strokes that lean the way the line runs
    function cord(fb, x0, y0, x1, y1, sag, c, al) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0) / a) * 1.2) || 1, at = i => [lerp(x0, x1, i / n), (lerp(y0, y1, i / n) + Math.sin(i / n * Math.PI) * sag) / a]; for (let i = 0; i <= n; i++) { const [x, y] = at(i), [p, q] = at(Math.max(0, i - 2)), [v, w] = at(Math.min(n, i + 2)), dx = v - p, dy = (w - q) * a, X = Math.floor(x), Y = Math.floor(y); if (!fb.inside(X, Y)) continue; const k = Math.abs(dx) / (Math.abs(dy) + 0.01), j = Y * fb.cols + X; fb.back(j, c[0], c[1], c[2], 0.14); fb.ink(j, k < 0.35 ? UP : k > 1.8 ? (y - Y < 0.4 ? HIGH : FLAT) : dx * dy > 0 ? FALL : RISE, c[0], c[1], c[2], al, 0.25); } }
    const over = (fb, src, ox, oy) => { const [R0, G0, B0] = S.light.bridge.map(v => 0.2 + 0.8 * v); ox = Math.round(ox); oy = Math.round(oy); for (let r = 0, s = 0; r < src.rows; r++) for (let c = 0; c < src.cols; c++, s++) { const p = src.cov[s], q = src.lov[s]; if (p < 0.02 && q < 0.02 || !fb.inside(c + ox, r + oy)) continue; const i = (r + oy) * fb.cols + c + ox; if (p > 0.5 || q > 0.5) { fb.gl[i] = 0; fb.ia[i] = 0; } fb.halves(i, src.br[s] * R0, src.bg[s] * G0, src.bb[s] * B0, p, src.lr[s] * R0, src.lg[s] * G0, src.lb[s] * B0, q); if (src.gl[s]) fb.ink(i, src.gl[s], src.ir[s] * R0, src.ig[s] * G0, src.ib[s] * B0, src.ia[s], 0); } };
    // A round stroke in half cells, lit from the upper left: g(s) -> [x, y, half its width], tone(s, side) -> colour
    function stroke(fb, n, g, tone) { const k = lit(); for (let i = 0; i <= n; i++) { const s = i / n, [x, y, w] = g(s), [x2, y2] = g(Math.min(1, s + 0.02)), [x1, y1] = g(Math.max(0, s - 0.02)), l = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / l, ny = (x2 - x1) / l, m = Math.max(1, Math.ceil(w * 2.4)); for (let e = -m; e <= m; e++) { const v = e / m, X = Math.floor(x + nx * w * v), H = Math.floor((y + ny * w * v) / a * 2), r = H >> 1; if (!fb.inside(X, r)) continue; const c = tone(s, nx * v < 0 ? Math.abs(v) : -Math.abs(v)), j = r * fb.cols + X, low = H & 1; fb.halves(j, c[0] * k, c[1] * k, c[2] * k, low ? 0 : 1, c[0] * k, c[1] * k, c[2] * k, low ? 1 : 0); fb.ia[j] = 0; if (w > 0.9 && (X * 7 + r * 3) % 4 === 0) fb.ink(j, INKS[(X + r) % 5], c[0] * k * 0.72, c[1] * k * 0.72, c[2] * k * 0.72, 0.6); } } }
    function rod(fb) {
      const id = F.rod.id, w = FishArt.wood[id].map(Color.hex), x0 = hand.x, y0 = hand.y, x1 = top.x, y1 = top.y, dx = x1 - x0, dy = y1 - y0, mx = x0 + dx * (0.5 - bent * 0.16), my = y0 + dy * (0.55 + bent * 0.5), at = s => { const q = 1 - s; return [q * q * x0 + 2 * q * s * mx + s * s * x1, q * q * y0 + 2 * q * s * my + s * s * y1]; }, n = Math.ceil(Math.hypot(dx, dy) * 1.5), mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k), grip = Color.hex('#3a2430'), cork = Color.hex('#c89a68'), gold = Color.hex('#f0d488');
      stroke(fb, n, s => { const [x, y] = at(s); return [x, y, lerp(1.7, 0.42, Math.pow(s, 0.7)) * u]; }, (s, v) => { const ringed = [0.24, 0.46, 0.66, 0.84].some(k => Math.abs(s - k) < 0.007), knot = id === 'bambu' && Math.abs((s * 9) % 1 - 0.5) < 0.05; return ringed ? gold : knot ? w[0] : v > 0.25 ? mix(w[1], w[2], 0.7) : v < -0.3 ? w[0] : w[1]; });
      const ux = (mx - x0) / Math.hypot(mx - x0, my - y0), uy = (my - y0) / Math.hypot(mx - x0, my - y0); stroke(fb, Math.ceil(70 * u), s => [x0 - ux * (24 - 54 * s) * u, y0 - uy * (24 - 54 * s) * u, 2.9 * u], (s, v) => { const c = s > 0.93 ? gold : s < 0.5 ? grip : cork; return v > 0.2 ? mix(c, [1, 0.94, 0.86], 0.22) : v < -0.35 ? mix(c, [0.1, 0.04, 0.08], 0.4) : c; });
      if (id === 'cerezo') for (const s of [0.3, 0.52, 0.72]) { const [x, y] = at(s); for (let i = 0; i < 5; i++) dot(fb, x + Math.cos(i / 5 * TAU) * 1.7 * u, y + Math.sin(i / 5 * TAU) * 1.7 * u, 1 * u, [1, 0.77, 0.85]); dot(fb, x, y, 0.7 * u, [0.86, 0.3, 0.45]); }
      if (id === 'farol' || id === 'luna') { const warm = id === 'farol', c = warm ? [1, 0.72, 0.32] : [0.84, 0.9, 1], sx = x1 + 1.5 * u + Math.sin(t * 1.3) * u, sy = y1 + 7 * u, R0 = 17 * u; for (let r = Math.floor((sy - R0) / a); r <= (sy + R0) / a; r++) for (let x = Math.floor(sx - R0); x <= sx + R0; x++) { if (!fb.inside(x, r)) continue; const d = Math.hypot(x + 0.5 - sx, (r + 0.5) * a - sy) / R0; if (d < 1) fb.light(r * fb.cols + x, c[0], c[1], c[2], (1 - d) * (1 - d) * 0.5); } dot(fb, sx, sy, 3.4 * u, c, 1); dot(fb, sx - 0.8 * u, sy - 0.8 * u, 1.7 * u, [1, 0.97, 0.88], 1); if (!warm) dot(fb, sx + 1.7 * u, sy - 0.9 * u, 2.7 * u, S.light.v[2] > 0.5 ? [0.2, 0.2, 0.42] : [0.55, 0.64, 0.86], 1); }
      // The reel, and its crank
      const rx = x0 + ux * 21 * u - 5.5 * u, ry = y0 + uy * 21 * u + 2 * u; reel.x = rx; reel.y = ry; dot(fb, rx, ry, 5 * u, [0.42, 0.26, 0.16]); dot(fb, rx - 0.5 * u, ry - 0.5 * u, 4.2 * u, [0.86, 0.64, 0.3]); dot(fb, rx, ry, 2.3 * u, [1, 0.88, 0.56]); dot(fb, rx, ry, 1 * u, [0.4, 0.24, 0.14]);
    }
    const reel = { x: 0, y: 0 }; function dot(fb, x, y, r, c, raw) { const k = raw ? 1 : lit(); for (let H = Math.floor((y - r) / a * 2); H <= (y + r) / a * 2; H++) for (let X = Math.floor(x - r); X <= x + r; X++) { if (Math.hypot(X + 0.5 - x, (H + 0.5) / 2 * a - y) > r || !fb.inside(X, H >> 1)) continue; const j = (H >> 1) * fb.cols + X; fb.halves(j, c[0] * k, c[1] * k, c[2] * k, H & 1 ? 0 : 1, c[0] * k, c[1] * k, c[2] * k, H & 1 ? 1 : 0); fb.ia[j] = 0; } }
    // The left hand turns the crank, the right one holds
    function hands(fb) { const cx = reel.x + (-9 + Math.cos(crank) * 3.4) * u, cy = reel.y + (2 + Math.sin(crank) * 2.6) * u; stroke(fb, Math.ceil(24 * u), s => [reel.x + (cx - reel.x) * s, reel.y + (cy - reel.y) * s, 0.9 * u], () => [0.94, 0.78, 0.46]); over(fb, arms[1], cx - ARM[1].x * u, (cy - ARM[1].y * u) / a); over(fb, arms[0], hand.x - ARM[0].x * u, (hand.y - ARM[0].y * u) / a); }
    function bobber(fb, x, y, dip, name) { const src = FLOATS[name], z = 1.7 * Math.max(0.62, size(y) / u) * u, w = Math.round(src[0].length * z), h = Math.round(src.length * z), art = { at: (i, j) => (src[Math.floor((j + 0.5) / z)] || '')[Math.floor((i + 0.5) / z)] }, X = Math.round(x - w / 2), H = Math.round(y / a * 2) - h + 2, sink = Math.round(dip * (h - 1)), k = lit() * 1.02, get = (i, j) => { const q = j < 0 || j >= h - sink ? 0 : DYE[art.at(i, j)]; return q || null; }, y0 = H + sink; for (let r = Math.floor(y0 / 2); r <= (y0 + h) / 2; r++) for (let i = 0; i < w; i++) { const c = X + i; if (!fb.inside(c, r)) continue; const p = get(i, r * 2 - y0), q = get(i, r * 2 + 1 - y0); if (!p && !q) continue; const j = r * fb.cols + c, P = p || q, Q = q || p; fb.halves(j, P[0] * k, P[1] * k, P[2] * k, p ? 1 : 0, Q[0] * k, Q[1] * k, Q[2] * k, q ? 1 : 0); if (p && q) fb.ink(j, INKS[(i + r) % 5], P[0] * k * 0.8, P[1] * k * 0.8, P[2] * k * 0.8, 0.5); else fb.ia[j] = 0; } }
    function mark(fb, x, y) { const c = Math.round(x), r = Math.round(y / a), b = 0.5 + 0.5 * Math.sin(t * 13); for (const [dx, dy] of [[-1, -4], [0, -4], [-1, -3], [0, -3], [-1, -2], [0, -2], [-1, 0], [0, 0]]) if (fb.inside(c + dx, r + dy)) { const i = (r + dy) * fb.cols + c + dx; fb.back(i, 1, 0.82 + 0.12 * b, 0.36 + 0.3 * b, 1); fb.ink(i, BLOCK, 1, 0.86 + 0.1 * b, 0.4 + 0.3 * b, 0.9, 0.4); } }
    N.over = function (fb) {
      const l = N.line, k = lit(); if (!N.held) return;
      const far = l && l.st === 'pull' ? l.tense : 0, heat = far < 0.5 ? far * 2 : 1, warm = far > 0.5 ? (far - 0.5) * 2 : 0, c = [0, 1, 2].map(i => far ? lerp(lerp(CALM[i], AMBER[i], heat), HOT[i], warm) : [1, 0.97, 0.9][i] * k);
      if (l && l.st !== 'up') { const fly = l.st === 'fly', x = fly ? l.bx : l.x, y = (fly ? l.by : l.y) - (fly ? 0 : (1 - l.dip) * 5.4 * size(l.y)); if (!(l.st === 'pull')) { cord(fb, top.x, top.y, x, y, fly ? 2 * u : 8 * u, c, 0.95); } else cord(fb, top.x, top.y, x, y, (1 - l.tense) * 5 * u, c, 1); const bob = fly || l.st === 'pull' ? 0 : Math.sin(t * 1.9) * 0.3 * u; bobber(fb, x, fly ? y : l.y + bob, fly ? 0 : l.st === 'pull' ? 0.45 : l.dip, F.float.id); if (l.st === 'bite') mark(fb, l.x, l.y - 7 * size(l.y));
        if (l.st === 'pull') { const n = 34; for (let i = 0; i < n; i++) { const an = -Math.PI / 2 + i / n * TAU, on = i / n <= l.tense, q = on ? c : [1, 1, 1], X = Math.floor(l.x + Math.cos(an) * 10 * u), Y = Math.floor((l.y + Math.sin(an) * 6 * u) / a); if (fb.inside(X, Y)) fb.ink(Y * fb.cols + X, on ? DOT : SMALL, q[0], q[1], q[2], on ? 1 : 0.8, on ? 0.6 : 0); } } }
      else if (!l) cord(fb, top.x, top.y, top.x + Math.sin(t * 1.3) * 0.8, top.y + 15 * u, 0, c, 0.95), bobber(fb, top.x + Math.sin(t * 1.3) * 0.8, top.y + 22 * u, 0, F.float.id);
      for (const q of sparks) { const X = Math.floor(q.x), Y = Math.floor(q.y / a); if (fb.inside(X, Y)) fb.ink(Y * fb.cols + X, q.t < q.life * 0.5 ? RING : SMALL, 0.86, 0.96, 1, 1 - q.t / q.life * 0.6, 0.35); } rod(fb); hands(fb);
    };
    // A place on the water she points at, before she casts
    N.target = function (fb, x, y) { for (let i = 0; i < 14; i++) { const an = i / 14 * TAU + t * 0.7, X = Math.floor(x + Math.cos(an) * 5.5 * u), Y = Math.floor((y + Math.sin(an) * 3.2 * u) / a); if (fb.inside(X, Y)) fb.ink(Y * fb.cols + X, SMALL, 1, 0.95, 0.8, 0.95, 0.3); } };
    for (let i = 0; i < 3; i++) { const q = born(pick(), S.W * lerp(0.3, 0.9, (i + 0.2 + R() * 0.6) / 3), lerp(G.wl + 14 * u, G.rail - 16 * u, R())); q.fade = 0; } return N;
  };
})(window);
