/* ========================================
   FISHING / ICE
   The lake in winter, on the living scene 'snow-lake' (js/themes/love-snow.js): the hole before her, the
   things around it, and below it the water, where the picture follows the line down.

     const P = WOL.IceLake(S, { say(what, more), sound(name, x, power), bite(), caught(fish, how), lost(why) })
     P.cast()       the line goes down       P.stop()  here it stays      P.to(y)  up or down to there
     P.press(on)    the hand on the line     P.cue()   for the bar        P.reel()  P.release(fish)
     P.line         { st: fly wait come look nibble bite pull net up, x, y, ... } or null
     P.dig(on)      whether there is a hole  P.wet(x, y)  P.where(x, y) -> { name }  P.target(fb, x, y)
     P.update(dt)   P.under(fb)  the hole and the camp    P.below(fb)  the water      P.over(fb)  the rod
     P.down, P.sunk how far the picture has gone down, 0..1, and whether nothing above is to be seen

   The same words, fish and bar as at the pond (pond.js), but one sees who comes. A net is not needed: it goes
   round below the hole, and right under it is the moment. Nothing is ever lost, and everyone goes home.
   ======================================== */

(function (root) {
  const WOL = root.WOL, { Noise, clamp, lerp, smooth, glyph, Color, FrameBuffer } = WOL, F = WOL.Fishing, TAU = Math.PI * 2, R = Math.random, { noise2, hash2, fbm2 } = Noise;
  const [DOT, RING, BLOCK, STAR, SMALL, HEART] = Array.from('●°█✦•♥').map(glyph), INKS = Array.from('~=≈-:').map(glyph), DUST = Array.from("·.'").map(glyph), ROCK = Array.from('%#&@Oo').map(glyph), LEAFY = Array.from(')(}{|').map(glyph), AMBER = [1, 0.8, 0.3], HOT = [1, 0.3, 0.26], LOOK = { ramp: 'standard', fill: 0.97, ink: 1.06, grain: 0.03 }, soft = k => k * k * (3 - 2 * k);
  // The water from the ice down to the bottom, and what grows and lies there in each of the four places
  const TOP = [0.13, 0.36, 0.5], MID = [0.055, 0.19, 0.34], LOW = [0.02, 0.06, 0.15], DEEP = [0.24, 0.52, 0.8], FAR = 14;
  const WEEDS = { cabana: 13, cascada: 7, pinos: 17, medio: 5 }, PROP = { cabana: [0.8, 62], cascada: [0.84, 66], pinos: [0.78, 84], medio: [0.81, 66] };

  WOL.IceLake = function (S, o) {
    const view = WOL.lake.view, a = S.aspect, W = S.W, H = S.H, u = Math.min(W / 280, H / 158), N = { line: null, held: false, fish: [], hour: S.heaven.now, down: 0, open: false, lake: true, aiming: null, unaim() {}, point() {}, aim: () => false, fling() {} }, K = WOL.FishKit(S, u), { hand, top, lit, over } = K, hole = { x: W * 0.565, y: H * 0.79, rx: 31 * u, ry: 11.4 * u }, exit = { x: hole.x, y: hole.y };
    const hx = W * 0.61, roof = H * 0.2, bed = H * 0.9, x0 = W * 0.29, HW = 15 * u, C = S.cols, ROWS = S.rows, ice = c => roof + (noise2(c * 0.05, 3) * 2.2 + noise2(c * 0.17, 9) * 0.9) * u, floor = c => bed + (fbm2(c * 0.021, 5, 3) * 9 - smooth(0.62, 1, c / C) * 3) * u;
    let t = 0, want = 0, down = false, tap = 0, next = 1, shy = false, easy = 0, sparks = [], bubbles = [], lean = 0, aim = 0, bent = 0, hook = 0, chill = 0;

    /* ---------- Who swims there ---------- */

    const zone = y => { const k = (y - roof) / (bed - roof); return k < 0.38 ? 0 : k < 0.66 ? 1 : 2; }, deepY = d => lerp(roof, bed, DEEP[d]), metres = y => Math.max(1, Math.round(clamp((y - roof) / (bed - roof), 0, 1) * FAR)), here = () => ({ place: view, bait: F.bait.id, deep: N.line ? zone(N.line.y) : 1 });
    function pick(q) { if (F.tutor) return F.kind(F.tutor); const l = F.awake(N.hour), w = l.map(p => F.luck(p, N.hour, q || { place: view })); let r = R() * w.reduce((s, v) => s + v, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return l[i]; return l[0]; }
    function born(p, x, y) { const [g, mm] = F.measure(p), d = R() < 0.5 ? -1 : 1, home = clamp(deepY(p.deep) + (R() - 0.5) * 16 * u, roof + 12 * u, bed - 9 * u); const q = { p, g, mm, x: x === undefined ? (d > 0 ? x0 - 20 * u : W + 24 * u) : x, y: y === undefined ? home : y, home, d, f: d, vx: 0, vy: 0, an: 0, phase: R() * 9, seed: R() * 90, len: clamp(20 + Math.pow(mm / 10, 0.7) * 1.45, 29, 70) * u, z: R() * 0.5, fade: x === undefined ? 1 : 0, left: 50 + R() * 50, wild: 0 }; N.fish.push(q); return q; }
    // Where its mouth is: whoever is on the line hangs by it
    const mouth = q => { const k = q.len * (((FishArt.LOOK[q.p.id] || {}).long || 110) - 4) / 300; return [q.x + q.f * Math.cos(q.an) * k, q.y + Math.sin(q.an) * k]; };
    function swim(q, dt) {
      q.phase += dt * (3 + Math.hypot(q.vx, q.vy) * 0.16 / u + q.wild * 9); q.fade += ((q.gone && q.quick ? 0 : 1) - q.fade) * Math.min(1, dt * 1.6); q.left -= dt; q.wild = Math.max(0, q.wild - dt); if (q.left < 0 && !q.led) q.gone = 1;
      let tx, ty, k = 1.2; if (q.led) { const l = q.led, [mx, my] = mouth(q); if (l.hang) { const e = 1 - Math.exp(-l.hang * dt); q.x += (l.x - mx) * e; q.y += (l.y - my) * e; q.an += (l.an - q.an) * Math.min(1, dt * 6); if (l.f) q.d = l.f; turn(q, dt); return; } tx = clamp((l.x - mx) * 1.4, -l.speed * u, l.speed * u); ty = clamp((l.y - my) * 1.4, -l.speed * u * 0.7, l.speed * u * 0.7); if (Math.abs(l.x - q.x) > q.len * 0.3) q.d = l.x > q.x ? 1 : -1; k = 2.6; }
      else { const fast = q.scare > 0 ? 46 : q.gone ? 24 : 9 + 5 * noise2(q.seed, t * 0.2); q.scare = Math.max(0, (q.scare || 0) - dt); if (!q.gone) { if (q.x > W - q.len * 0.6) q.d = -1; else if (q.x < x0 + q.len * 0.4) q.d = 1; else if (R() < dt * 0.05) q.d = -q.d; } tx = q.d * fast * u; ty = clamp(q.home + noise2(q.seed + 9, t * 0.13) * 11 * u - q.y, -8 * u, 8 * u) * 0.6; }
      q.vx += (tx - q.vx) * Math.min(1, dt * k * 1.4); q.vy += (ty - q.vy) * Math.min(1, dt * k); q.x += q.vx * dt; q.y = clamp(q.y + q.vy * dt, roof + 7 * u, bed - 4 * u); q.an += (clamp(q.vy / (Math.abs(q.vx) + 9 * u), -0.5, 0.5) - q.an) * Math.min(1, dt * 4); turn(q, dt);
    }
    const turn = (q, dt) => { q.f += clamp(q.d - q.f, -dt * 5, dt * 5); };

    /* ---------- The line ---------- */

    N.take = on => { N.held = on; if (!on && !(N.line && N.line.st === 'up')) { drop(); N.line = null; want = 0; } }; N.spot = () => ({ x: hole.x, y: hole.y }); const free = q => { if (q) { q.led = null; } }, drop = () => { const l = N.line; if (l && l.fish) { free(l.fish); l.fish.scare = 1; l.fish = null; } };
    N.dig = on => { N.open = on; }; N.shy = v => { shy = v; }; N.reel = () => { drop(); N.line = null; want = 0; }; N.leave = () => { drop(); N.fish = []; };
    N.cast = function () { if (!N.held || !N.open || N.line || chill >= 4) return false; down = false; tap = 0; N.line = { st: 'fly', t: 0, x: hx, y: roof - 14 * u, far: 1, tense: 0, dip: 0, wait: 0, nib: 0, mood: 0, right: 0, hop: 0, q: 1, at: view, sway: 0 }; want = 1; o.sound('plop', hole.x, 0.6); return true; };
    const LEAST = roof + 15 * u, MOST = () => floor(hx) - 11 * u, settle = l => { l.st = 'wait'; l.t = 0; l.wait = 0.9; l.goal = l.y; o.say('stop'); }; N.stop = () => { const l = N.line; if (l && l.st === 'fly' && l.y > LEAST) { settle(l); o.sound('tock', l.x, 0.4); return true; } return false; };
    N.to = y => { const l = N.line; if (!l || !['wait', 'come'].includes(l.st)) return false; l.goal = clamp(y, LEAST, MOST()); return true; }; N.step = d => N.line && N.to((N.line.goal === undefined ? N.line.y : N.line.goal) + d * 9 * u);
    function near() { const l = N.line; let best = null, m = 74 * u; for (const q of N.fish) { if (q.gone || q.tired > t || F.tutor && q.p.id !== F.tutor) continue; const e = Math.hypot(q.x - l.x, (q.y - l.y) * 1.5) * (q.p.eats.split(' ').includes(F.bait.id) ? 0.6 : 1); if (e < m) { m = e; best = q; } } return best; }
    function come(q) { const l = N.line; q.led = { x: l.x, y: l.y, speed: 26 }; q.left = 60; l.fish = q; l.st = 'come'; l.t = 0; l.nib = 1 + (R() * 1.5 | 0); l.mood = 0; l.right = 0; l.told = 0; l.round = R() * TAU; o.say('near'); }
    function wait(dt) {
      const l = N.line; l.t += dt; if (shy) return; if (l.st === 'wait') { if (l.t > l.wait) { l.wait = l.t + 0.8; if (Math.abs(l.goal - l.y) > 5 * u) return; const q = near(); if (q) come(q); else if (l.t > 4) { if (!F.tutor && F.all > 2 && zone(l.y) === 2 && R() < 0.16) { const fresh = FISH.hielos.filter(p => !F.count(p.id)), list = fresh.length && R() < 0.7 ? fresh : FISH.hielos, p = list[R() * list.length | 0]; l.fish = { p, x: l.x, y: l.y, len: 24 * u, g: 0, mm: 0, d: 1, f: 1, an: 0, z: 0, phase: 0, fade: 1, vx: 0, vy: 0, wild: 0 }; bite(); } else { const d = R() < 0.5 ? -1 : 1, p = pick(here()), q = born(p, d < 0 ? x0 - 18 * u : W + 20 * u, clamp(l.y + (R() - 0.5) * 26 * u, roof + 12 * u, bed - 9 * u)); q.fade = 1; q.d = q.f = -d; come(q); } } } return; }
      const q = l.fish, [mx, my] = mouth(q), d = Math.hypot(mx - l.x, my - l.y); if (l.st === 'come') { q.led.x = l.x; q.led.y = l.y; if (d < 13 * u || l.t > 9) { l.st = 'look'; l.t = 0; l.still = 0; o.say('look', q.p); } } else if (l.st === 'look') court(l, dt);
      else if (l.st === 'nibble') { q.led.x = l.x; q.led.y = l.y; if (l.t > l.gap) { l.t = 0; l.gap = 0.75 + R() * 0.8; if (l.nib-- > 0) { l.hop = 0.6; q.wild = 0.3; pop(l.x, l.y, 2); o.sound('plop', l.x, 0.25); } else bite(); } }
      else if (l.st === 'bite') { if (q.led) { q.led.x = l.x; q.led.y = l.y; } if (l.t > (F.all < 4 ? 4.5 : 2.8)) { if (l.again) { drop(); q.gone = 1; q.tired = t + 20; l.st = 'wait'; l.t = 0; l.wait = 0; o.lost('late'); } else { l.again = 1; l.st = 'nibble'; l.t = 0; l.gap = 1.3; l.nib = 1; l.dip = 0; o.lost('again'); } } }
    }
    // It swims round the bait and looks. Each kind likes it to move in its own way, as at the pond
    const like = q => q.p.play || 'quieto', warm = (l, k) => { l.mood += k; l.right += k; l.glad = 0.5; };
    function court(l, dt) {
      const q = l.fish, w = like(q), g = here(), fit = (q.p.place === g.place ? 1 : 0) + (q.p.deep === g.deep ? 1 : 0) + (q.p.eats.split(' ').includes(g.bait) ? 1 : 0); l.still += dt; l.glad = Math.max(0, (l.glad || 0) - dt); l.mood += dt * (F.tutor ? 0.035 : F.all < 3 ? 0.3 : 0.055 + fit * 0.02); if (l.drag) { l.still = 0; if (w === 'lento') warm(l, dt * 0.42); } else if (w === 'quieto' && l.still > 0.9) warm(l, dt * 0.3);
      l.round += dt * (0.55 + l.mood * 0.4); const e = lerp(30, 7, clamp(l.mood, 0, 1)) * u, c = Math.cos(l.round); q.led.x = l.x + c * e; q.led.y = l.y + Math.sin(l.round * 2) * e * 0.24; q.led.speed = 22; q.d = Math.abs(c) > 0.5 ? (c > 0 ? -1 : 1) : q.d; if (l.t > 5 && !l.told) { l.told = 1; o.say('likes', q.p); }
      if (l.mood >= 1) { l.st = 'nibble'; l.t = 0; l.drag = false; l.gap = 0.5 + R() * 0.4; l.play = l.right > 0.4 ? w : ''; o.say('nibble'); }
    }
    function hop() { const l = N.line; l.hop = 1; l.still = 0; pop(l.x, l.y, 2); o.sound('plop', l.x, 0.2); if (l.st === 'look' && (l.last === undefined || l.t - l.last > 0.3)) { l.last = l.t; if (like(l.fish) === 'toques') warm(l, 0.23); } }
    function bite() { const l = N.line; l.st = 'bite'; l.t = 0; l.dip = 1; l.fish.wild = 1; pop(l.x, l.y, 8); o.sound('koi', l.x, 0.8); o.bite(); }

    /* ---------- The pull ----------
       As at the pond, with one of its own: roza. It runs away under the ice, the line rubs on the rim of the
       hole and the golden zone falls: let go for a moment */

    N.press = function (on) {
      const l = N.line; if (on && !down) hook = t; const short = !on && down && t - hook < 0.26; down = on; if (!l) return; if (['wait', 'come', 'look'].includes(l.st)) { if (short) hop(); if (!on) l.drag = false; return l.st; } if (!on) return; tap = 0.07;
      if (l.st === 'bite') { l.neat = l.t < 0.75; l.st = 'pull'; l.t = 0; l.fx = l.x; l.fy = l.y; l.side = 0; const p = l.fish.p, s = p.pull || 0.05, q = p.g ? F.share(p, l.fish.g) : 0; l.might = clamp(s * 0.75 + q * 0.3, 0.05, 1.05); easy = F.all < 3 || F.tutor; l.fill = l.neat ? 0.34 : 0.24; l.pos = 0.32; l.vel = 0; l.zone = [0.4, clamp((easy ? 0.42 : lerp(0.38, 0.23, l.might)) / Math.sqrt(F.rod.ease), 0.2, 0.52)]; l.need = easy ? 5.4 : 5.6 + 8 * l.might; l.plan = p.thing ? [] : (p.fight || '').split(' ').filter(Boolean); l.turn = 0; l.next = easy ? 1.6 : 1; l.act = null; l.clean = true; l.inn = true; l.lost = 0; o.say(l.neat && !easy ? 'neat' : 'hold'); return 'pull'; }
      if (l.st === 'net' && !l.shot) { l.shot = 0.001; if (l.near || l.miss > 2) { l.got = 1; o.sound('koi', l.x, 0.9); } else { l.miss++; o.sound('thud', l.x, 0.5); chips(l.fish.x + l.fish.f * l.fish.len * 0.4, ice(l.x) + 2 * u, 12); o.say('miss'); } } return l.st;
    };
    const LAST = { corre: 1.7, roza: 1.9, hunde: 1.9, cabecea: 2.2, enreda: 3.2 };
    function begin(l) { const k = l.plan[l.turn++ % l.plan.length], d = l.x > W * 0.72 ? -1 : l.x < W * 0.46 ? 1 : R() < 0.5 ? -1 : 1; l.act = { k, t: 0, d }; l.fish.wild = 1; pop(l.x, l.y, 7); o.sound('koi', l.x, 0.5); o.say(k, d); }
    function fight(l, dt) {
      const m = l.act; m.t += dt; let z = 0.45; if (m.k === 'corre') { z = 0.5 + m.d * 0.27; l.side += (m.d * 40 * u - l.side) * Math.min(1, dt * 1.8); } else if (m.k === 'roza') { z = 0.18; l.side += (m.d * 46 * u - l.side) * Math.min(1, dt * 1.7); l.up = Math.min(1, (l.up || 0) + dt * 1.6); if (R() < dt * 16) chips(hx + m.d * HW * 0.9, ice(hx + m.d * HW), 1); if (R() < dt * 5) o.sound('pen', hx, 0.3); }
      else if (m.k === 'hunde') { z = 0.8; l.sink = Math.min(1, (l.sink || 0) + dt * 2); } else if (m.k === 'cabecea') { z = 0.48 + Math.sin(m.t * 6.2) * 0.12; l.shake = 1; l.fish.wild = 0.4; } else { z = 0.5 + Math.sin(m.t * 2.1) * 0.3; l.side = Math.sin(m.t * 4) * 22 * u; } if (m.t > LAST[m.k]) { l.act = null; l.next = 0.9 + R() * 1.1 + (easy ? 1 : 0); } return z;
    }
    function pull(dt) {
      const l = N.line, q = l.fish, on = down || (tap -= dt) > 0; l.t += dt; l.shake = 0; l.on = on; l.sink = Math.max(0, (l.sink || 0) - dt); l.up = Math.max(0, (l.up || 0) - dt * 0.8); if (!l.act && l.plan.length && (l.next -= dt) <= 0) begin(l); let to = 0.46 + noise2(l.t * 0.35, q.seed || 3) * 0.2; if (l.act) to = fight(l, dt); else l.side += -l.side * Math.min(1, dt * 2);
      const half = l.zone[1] / 2, go = (easy ? 0.34 : 0.4 + l.might * 0.22) * dt; to = clamp(to, half + 0.01, 0.99 - half); l.zone[0] += clamp((to - l.zone[0]) * Math.min(1, dt * 5), -go, go); l.vel += ((on ? 0.58 : -0.5) - l.vel) * Math.min(1, dt * 18); l.pos = clamp(l.pos + l.vel * dt, 0, 1); if (l.pos <= 0 || l.pos >= 1) l.vel *= 0.3; l.inn = Math.abs(l.pos - l.zone[0]) < half + 0.012;
      if (l.inn) { l.fill += dt / l.need; l.lost = Math.max(0, l.lost - dt * 2); } else { l.lost += dt; if (l.lost > 0.35 && l.t > 1.2) l.clean = false; if (l.t > 1.2 && l.lost > 0.3) l.fill -= dt * (easy ? 0.012 : 0.055); } l.fill = clamp(l.fill, easy ? 0.05 : 0, 1); l.tense = clamp(l.pos * 0.9 + (l.inn ? 0 : 0.05), 0, 1); l.far += (1 - l.fill - l.far) * Math.min(1, dt * 4);
      if (l.fill <= 0) { free(q); q.scare = 1.6; q.gone = 1; q.tired = t + 12; N.line = null; pop(l.x, l.y, 9); o.sound('koi', l.x, 0.7); o.lost('slip'); want = 1; later = 1.6; return; }
      const k = soft(clamp(l.far / 0.76, 0, 1)), y = lerp(lerp(roof + 21 * u, l.fy, k) + l.sink * 20 * u, roof + 11 * u, l.up * 0.92), wide = Math.sin(l.t * 2.1) * 6 * u * (0.3 + 0.7 * k) + (l.shake ? Math.sin(l.t * 21) * 3 * u : 0); l.x += (clamp(hx + wide + l.side, x0 + 14 * u, W - 14 * u) - l.x) * Math.min(1, dt * 5); l.y += (y - l.y) * Math.min(1, dt * 5);
      if (!q.p.thing) { const s = l.act && ['corre', 'roza', 'enreda'].includes(l.act.k) ? (l.side > hx - l.x ? 1 : -1) : l.x > hx ? -1 : 1; q.led = q.led || {}; Object.assign(q.led, { hang: 40, x: l.x, y: l.y, an: l.act && l.act.k === 'hunde' ? 0.7 : l.act && l.act.k === 'corre' ? 0.1 : l.up > 0.3 ? -0.12 : -0.72 + Math.sin(l.t * 8) * 0.1, f: s }); q.wild = Math.max(q.wild, 0.2); } else { q.x = l.x; q.y = l.y; }
      if (R() < dt * (l.act ? 12 : 4)) pop(l.x, l.y, 1); if (l.fill >= 1) { l.st = 'net'; l.t = 0; l.miss = 0; l.an = -1.2; l.shot = 0; o.say('net'); }
    }
    /* Right below the ice it goes to and fro. When its head is under the hole, up with it. A miss knocks on the
       ice and makes it slower, and after the third one it finds the way by itself */
    function net(dt) {
      const l = N.line, q = l.fish, thing = q.p.thing; l.t += dt; if (l.got) { l.shot += dt / 0.5; const e = Math.min(1, l.shot); l.x += (hx - l.x) * Math.min(1, dt * 14); l.y = lerp(l.y, roof - 34 * u, e * 0.2); if (q.led) Object.assign(q.led, { hang: 20, x: l.x, y: l.y, an: -1.3 }); else { q.x = l.x; q.y = l.y; } if (R() < 0.6) pop(l.x, roof + 3 * u, 1); if (e >= 1) { N.fish = N.fish.filter(f => f !== q); l.st = 'up'; l.t = 0; want = 0; chill++; F.ate(); o.caught(q, { place: view, play: l.play || '', hour: N.hour, clean: !!l.clean && !thing && !easy }); } return; }
      if (l.shot && (l.shot += dt / 0.7) > 1) l.shot = 0; l.an += dt * (thing ? 0.5 : [1.5, 1.05, 0.7, 0.42][Math.min(3, l.miss + (F.all < 2 || F.tutor ? 2 : 0))]) * (l.shot ? 0.2 : 1); const m = (thing ? 10 : 38) * u, w = Math.sin(l.an), v = Math.cos(l.an); l.x += (hx + w * m - l.x) * Math.min(1, dt * 7); l.y += (roof + (15 + 3 * Math.cos(l.an * 2)) * u - l.y) * Math.min(1, dt * 6); l.tense = 0.12; if (!thing) { q.led = q.led || {}; Object.assign(q.led, { hang: 40, x: l.x, y: l.y, an: -0.1, f: v > 0 ? 1 : -1 }); } else { q.x = l.x; q.y = l.y; } l.near = Math.abs(l.x - hx) < (9.5 + l.miss * 3) * u;
    }
    let later = 0;
    N.cue = function () { const l = N.line; if (!l) return null; if (l.st === 'net') return { k: 'red', ok: l.near }; if (l.st !== 'pull') return null; const half = l.zone[1] / 2; return { k: l.inn ? 'bien' : l.pos < l.zone[0] - half ? 'jala' : 'suelta', act: l.act ? l.act.k : '', d: l.act ? l.act.d : 0 }; };
    N.release = function (q) { N.line = null; want = 0; splash(hole.x, hole.y, 14); o.sound('koi', hole.x, 0.9); if (q.p.thing) return; Object.assign(q, { led: null, x: hx, y: roof + 16 * u, home: deepY(q.p.deep), an: 0.5, vx: 0, vy: 20 * u, fade: 1, gone: 0, scare: 0.8, tired: t + 40, left: 14, wild: 1 }); N.fish.push(q); };
    // How often it has been used since it was open: after some catches a thin skin grows on it
    Object.defineProperty(N, 'skin', { get: () => chill >= 4, set: () => { chill = 0; } }); N.end = exit; N.born = born; N.hole = hole; N.points = { hx, roof, bed, x0, u }; Object.defineProperty(N, 'sunk', { get: () => N.down >= 1 });
    // Bubbles in the water, chips of ice, drops above
    function pop(x, y, n) { for (let i = 0; i < n; i++) bubbles.push({ x: x + (R() - 0.5) * 8 * u, y: y + (R() - 0.5) * 6 * u, v: (12 + R() * 16) * u, s: R() * 9, g: R() < 0.4 ? DOT : RING }); if (bubbles.length > 110) bubbles.splice(0, bubbles.length - 110); } function chips(x, y, n) { for (let i = 0; i < n; i++) sparks.push({ x: x + (R() - 0.5) * 6 * u, y, vx: (R() - 0.5) * 34 * u, vy: R() * 22 * u, t: 0, life: 0.5 + R() * 0.4, g: STAR, wet: 1 }); }
    function splash(x, y, n) { for (let i = 0; i < n; i++) sparks.push({ x: x + (R() - 0.5) * 16 * u, y, vx: (R() - 0.5) * 30 * u, vy: -(14 + R() * 28) * u, t: 0, life: 0.5 + R() * 0.4, g: RING }); }
    N.wet = (x, y) => N.down > 0.5 ? x > x0 + 2 * u && y > roof + 6 * u && y < bed : N.open && Math.hypot((x - hole.x) / (hole.rx * 1.25), (y - hole.y) / (hole.ry * 1.5)) < 1; N.where = (x, y) => N.down > 0.5 ? { name: FISH.deeps[zone(y)] + ', ' + metres(y) + ' m' } : { name: 'Bajar la línea' }; N.depth = () => N.line ? metres(N.line.y) : 0; N.zone = () => N.line ? zone(N.line.y) : 1;

    N.update = function (dt) {
      t += dt; if (S.heaven.now !== N.hour) { N.hour = S.heaven.now; const l = F.awake(N.hour); for (const q of N.fish) if (!l.includes(q.p) && !(N.line && N.line.fish === q)) q.gone = 1; next = Math.min(next, 1); o.say('hour'); }
      if (later && (later -= dt) <= 0) { later = 0; if (!N.line) want = 0; } if (N.line && N.line.st !== 'up') want = 1; N.down = clamp(N.down + clamp(want - N.down, -dt / 0.95, dt / 1.15), 0, 1);
      const busy = N.line && N.line.fish; for (const q of N.fish) swim(q, dt); N.fish = N.fish.filter(q => q === busy || !(q.gone && (q.x < x0 - 50 * u || q.x > W + 50 * u))); if ((next -= dt) <= 0) { next = 3.5 + R() * 4; if (N.fish.filter(q => !q.gone).length < 6) { const q = born(pick()); if (N.down < 0.1) { q.x = lerp(x0 + 20 * u, W - 20 * u, R()); } } }
      const l = N.line; if (l) {
        l.sway = Math.sin(t * 1.3) * 1.2 * u; if (l.st === 'fly') { l.t += dt; if (l.t > 0.35) l.y += lerp(20, 34, smooth(0.3, 2, l.t)) * u * dt; if (l.y >= MOST()) { l.y = MOST(); settle(l); } } else if (l.st === 'pull') pull(dt); else if (l.st === 'net') net(dt);
        else if (l.st !== 'up') { l.hop = Math.max(0, l.hop - dt * 3.4); if (down && t - hook > 0.26 && ['wait', 'come', 'look'].includes(l.st)) { l.drag = true; l.still = 0; if (l.y > LEAST) { l.y -= 7 * u * dt; l.goal = l.y; } } else if (l.goal !== undefined && Math.abs(l.goal - l.y) > 0.2 * u && ['wait', 'come'].includes(l.st)) l.y += clamp(l.goal - l.y, -30 * u * dt, 30 * u * dt); wait(dt); if (N.line) N.line.dip += ((l.st === 'bite' ? 1 : 0) - l.dip) * Math.min(1, dt * 5); }
      }
      for (const b of bubbles) { b.y -= b.v * dt; b.x += Math.sin(t * 3 + b.s) * 3 * u * dt; } bubbles = bubbles.filter(b => b.y > ice(b.x) + u); if (N.down > 0.2 && R() < dt * (view === 'cascada' ? 7 : 1.3)) pop(view === 'cascada' ? W * (0.74 + R() * 0.2) : lerp(x0, W, R()), bed - R() * 10 * u, 1 + (R() * 2 | 0));
      for (const q of sparks) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.wet ? 10 : 62) * u * dt; } sparks = sparks.filter(q => q.t < q.life);
      // The rod is short, its tip right above the hole
      const tug = l && ['pull', 'net'].includes(l.st), load = tug ? 0.4 + l.tense * 0.6 : l && l.drag ? 0.2 : l && l.st === 'bite' ? 0.3 : 0, dig = N.held ? 0 : 60 * u, x = W * 0.775 + Math.sin(t * 0.9) * 0.5 * u, y = H * 0.875 + (Math.sin(t * 1.35) * 0.6 - load * 3) * u + dig, e = Math.min(1, dt * 9); if (!hand.x) { hand.x = x; hand.y = y; top.x = hole.x + 5 * u; top.y = hole.y - 34 * u; } hand.x += (x - hand.x) * e; hand.y += (y - hand.y) * e; top.x += (hole.x + 4 * u + Math.sin(t * 1.1) * 0.6 * u - top.x) * e; top.y += (hole.y - 35 * u + load * 9 * u + dig - top.y) * e; bent += (load - bent) * e; if (l && (l.st === 'fly' || tug || l.drag)) K.crank += dt * (l.st === 'fly' ? -9 : 7);
    };

    /* ---------- On the ice ---------- */

    const arts = {}, art = (id, w, name, look) => arts[id] || (arts[id] = S.paint(Math.ceil(w * u) + 1, Math.ceil(w * u * KitchenArt.size(name)[1] / KitchenArt.size(name)[0] / a) + 1, c => { const k = w * u / KitchenArt.size(name)[0]; c.scale(k, k); KitchenArt.draw(c, name, look); }, LOOK)), glow = (fb, x, y, r, c, k) => { for (let j = Math.max(0, Math.floor((y - r) / a)); j <= Math.min(fb.rows - 1, (y + r) / a); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(C - 1, x + r); i++) { const d = Math.hypot(i + 0.5 - x, (j + 0.5) * a - y) / r; if (d < 1) fb.light(j * C + i, c[0], c[1], c[2], (1 - d) * (1 - d) * k); } }, WARM = [1, 0.66, 0.3];
    const stand = (fb, id, x, y, w) => over(fb, art(id, w, 'i-camp', { id }), x - w * u / 2, (y - w * u * 186 / 240) / a);
    N.under = function (fb) {
      // Somebody passes by under the clear ice
      if (N.held) for (let i = 0; i < 2; i++) { const e = (t * 0.035 + i * 0.5) % 1, x = lerp(W * 0.3, W * 1.02, i ? 1 - e : e), y = H * (i ? 0.66 : 0.72) + Math.sin(t * 0.3 + i * 4) * 5 * u, d = i ? -1 : 1, L = (i ? 17 : 24) * u; for (let r = Math.floor((y - 4 * u) / a); r <= (y + 4 * u) / a; r++) for (let c = Math.floor(x - L); c <= x + L; c++) { if (!fb.inside(c, r)) continue; const s = 0.5 - (c - x) * d / (2 * L), v = ((r + 0.5) * a - y - Math.sin(t * 4 - s * 5) * s * 2 * u) / u, w = (s < 0.3 ? Math.sqrt(s / 0.3) : s < 0.82 ? 1 - (s - 0.3) * 1.5 : 0.22 + (s - 0.82) * 4) * (i ? 2.6 : 3.4); if (Math.abs(v) < w) fb.back(r * C + c, 0.02, 0.06, 0.16, 0.42 * Math.sin(e * Math.PI)); } }
      const far = [], near_ = []; for (const q of FISH.camp) if (F.toy(q.id)) (q.y < 0.7 ? far : near_).push(q); for (const q of far) camp(fb, q); if (N.open) well(fb); const fl = 0.85 + 0.15 * noise2(t * 2.3, 8), X = W * 0.438, Y = H * 0.84; stand(fb, 'farol', X, Y, 34); glow(fb, X, Y - 9 * u, 44 * u, WARM, 0.5 * fl); for (const q of near_) camp(fb, q);
    };
    const LAMPS = { faroles: 0.42, carpa: 0.34, arbolito: 0.26, termo: 0.1 }; function camp(fb, q) { const x = W * q.x, y = H * q.y; stand(fb, q.id, x, y, q.w); if (LAMPS[q.id]) glow(fb, x, y - q.w * 0.3 * u, q.w * 0.75 * u, WARM, LAMPS[q.id] * (0.92 + 0.08 * Math.sin(t * 5 + q.x * 40))); }
    // The hole: a rim of swept snow, the thickness of the ice shining, and dark water that moves
    function well(fb) {
      const { x, y, rx, ry } = hole, k = 1; for (let r = Math.floor((y - ry * 1.7) / a * 2); r <= (y + ry * 1.7) / a * 2; r++) for (let c = Math.floor(x - rx * 1.4); c <= x + rx * 1.4; c++) {
        const row = r >> 1; if (!fb.inside(c, row)) continue; const dx = (c + 0.5 - x) / rx, Y = (r + 0.5) / 2 * a, dy = (Y - y) / ry, an = Math.atan2(dy, dx), d = Math.hypot(dx, dy) + noise2(an * 2.4 + 8, 2) * 0.05, rim = 1.24 + noise2(an * 3.2, 7) * 0.13 + Math.max(0, dy) * 0.14, i = row * C + c, low = r & 1; let q = null, water = false;
        if (d > 1) { if (d > rim) continue; const l = clamp(0.7 - dy * 0.12 - dx * 0.14 + (hash2(c, r) - 0.5) * 0.24 - Math.abs(d - 1.12) * 0.7, 0, 1); q = [lerp(0.4, 0.86, l), lerp(0.52, 0.93, l), lerp(0.84, 1, l)]; }
        else { const wall = Math.hypot(dx, dy + 0.42) > 1.02 && dy < 0; if (wall) { const l = 0.5 + 0.5 * noise2(c * 0.3, r * 0.2); q = [0.2 + 0.2 * l, 0.56 + 0.2 * l, 0.82 + 0.16 * l]; } else { water = true; const w = noise2(c * 0.09, r * 0.4 + t * 0.7), s = Math.sin(d * 13 - t * 2.2) * 0.5 + 0.5; q = [0.03 + 0.05 * s * (1 - d) + Math.max(0, w) * 0.05, 0.1 + 0.1 * Math.max(0, w), 0.24 + 0.14 * Math.max(0, w) + 0.05 * s]; if (chill >= 4) { const f = 0.55 + 0.3 * noise2(c * 0.22, r * 0.4) + (Math.abs(noise2(c * 0.13 + 5, r * 0.3)) < 0.06 ? 0.3 : 0); water = false; q = [0.22 + 0.42 * f, 0.46 + 0.36 * f, 0.76 + 0.22 * f]; } else if (S.veil > 0.8) { q[1] += 0.12 * (S.veil - 0.6) * Math.max(0, w + 0.3); } } }
        fb.halves(i, q[0] * k, q[1] * k, q[2] * k, low ? 0 : 1, q[0] * k, q[1] * k, q[2] * k, low ? 1 : 0); if (low) { if (water ? hash2(c + Math.floor(t * 1.4), row) > 0.93 : (c * 5 + row * 3) % 4 === 0) fb.ink(i, water ? INKS[(c + row) % 3] : DUST[(c + row) % 3], q[0] * (water ? 4 : 0.7), q[1] * (water ? 3 : 0.75), q[2] * (water ? 2 : 0.9), 0.7); else fb.ia[i] = 0; }
      }
      // The cold rises from the water
      for (let i = 0; i < 9; i++) { const e = (t * 0.16 + i / 9) % 1, X = Math.floor(x + (hash2(i, 3) - 0.5) * rx * 1.5 + Math.sin(t * 0.9 + i * 2) * 4 * u), Y = Math.floor((y - e * 34 * u) / a); if (fb.inside(X, Y)) fb.ink(Y * C + X, INKS[i % 3], 0.86, 0.94, 1, Math.sin(e * Math.PI) * 0.4); }
    }

    /* ---------- Under the ice ---------- */

    const B = new FrameBuffer(C, ROWS, S.atlas), base = new Float32Array(C * ROWS * 3), kind = new Uint8Array(C * ROWS), beds = Float32Array.from({ length: C }, (_, c) => floor(c)), lids = Float32Array.from({ length: C }, (_, c) => Math.abs(c + 0.5 - hx) < HW ? -9 : ice(c)), shafts = new Float32Array(C); let fresh = -1;
    for (let r = 0, i = 0; r < ROWS; r++) for (let c = 0; c < C; c++, i++) {
      const y = (r + 0.5) * a, k = clamp((y - roof) / (bed - roof), 0, 1); let q;
      if (y < lids[c]) { const l = clamp(0.5 + 0.42 * noise2(c * 0.06, r * 0.5) + 0.24 * smooth(roof - 6 * u, roof, y) - 0.2 * smooth(6 * u, 0, y), 0, 1), cr = Math.abs(noise2(c * 0.05 + 4, r * 0.24 + noise2(c * 0.2, r) * 0.3)) < 0.035 ? 0.22 : 0; q = [lerp(0.16, 0.62, l) + cr, lerp(0.42, 0.86, l) + cr, lerp(0.72, 0.99, l)]; kind[i] = 1; }
      else if (y > beds[c]) { const d = (y - beds[c]) / (12 * u), n = noise2(c * 0.13, r * 0.4), l = clamp(0.62 - d * 0.42 + n * 0.3, 0, 1), snowy = d < 0.16 ? 0.14 : 0; q = [0.05 + 0.14 * l + snowy * 0.4, 0.09 + 0.18 * l + snowy, 0.17 + 0.23 * l + snowy]; kind[i] = 2; }
      else { const m = k < 0.5 ? k * 2 : k * 2 - 1, p = k < 0.5 ? TOP : MID, z = k < 0.5 ? MID : LOW, n = 1 + 0.12 * fbm2(c * 0.02, r * 0.06, 3), far = noise2(c * 0.017 + 30, 4) * 13 * u + bed - 26 * u; q = [0, 1, 2].map(j => lerp(p[j], z[j], m) * n * (y > far ? 0.72 : 1)); }
      base[i * 3] = q[0]; base[i * 3 + 1] = q[1]; base[i * 3 + 2] = q[2];
    }
    const weeds = Array.from({ length: WEEDS[view] || 9 }, (_, i) => ({ x: x0 + (i + 0.2 + 0.7 * hash2(i, 4)) / WEEDS[view] * (W - x0), h: (16 + 26 * hash2(i, 9)) * u, s: i * 1.7, red: hash2(i, 21) > 0.7 }));
    function water() {
      const glowing = S.veil, warmAt = view === 'cabana' ? W * 0.86 : -1e9; for (let c = 0; c < C; c++) { const w = Math.max(0, noise2(c * 0.035 + t * 0.03, t * 0.07) + 0.35 * noise2(c * 0.12 - t * 0.05, 7)); shafts[c] = w; }
      for (let r = 0, i = 0; r < ROWS; r++) { const y = (r + 0.5) * a, k = clamp((y - roof) / (bed - roof), 0, 1), fade = (1 - k) * (1 - k) * 0.24, open = HW + (y - roof) * 0.34; for (let c = 0; c < C; c++, i++) {
        let R0 = base[i * 3], G0 = base[i * 3 + 1], B0 = base[i * 3 + 2], g = 0, ia = 0, ir = 0, ig = 0, ib = 0; const h = hash2(c, r), what = kind[i];
        if (what === 1) { const e = 0.85 + 0.12 * noise2(c * 0.04, t * 0.3); R0 *= e; G0 = G0 * e + 0.05 * glowing; B0 *= e; if (h > 0.45) { g = h > 0.8 ? STAR : DUST[h * 97 % 3 | 0]; ia = 0.5; ir = R0 * 1.25; ig = G0 * 1.15; ib = 1; } }
        else if (what === 2) { g = ROCK[h * 6 | 0]; ia = 0.55; ir = R0 * 1.7; ig = G0 * 1.6; ib = B0 * 1.5; }
        else { const sx = clamp(c - (y - roof) * 0.22 | 0, 0, C - 1), s = shafts[sx] * fade, d = (c + 0.5 - hx) / open, cone = d > -1.6 && d < 1.6 ? Math.exp(-d * d * 2.1) * (0.5 * Math.pow(1 - k, 1.3) + 0.035) : 0, warm = warmAt > 0 ? Math.exp(-Math.pow((c - warmAt) / (26 * u + (y - roof) * 0.2), 2)) * fade * 0.8 : 0; R0 += s * 0.26 + cone * 0.55 + warm; G0 += s * (0.6 + 0.5 * glowing) + cone * 0.86 + warm * 0.56; B0 += s * 0.7 + cone * 0.95 + warm * 0.1; if (h > 0.72) { g = INKS[h * 53 % 5 | 0]; ia = 0.34; ir = R0 * 1.5 + 0.02; ig = G0 * 1.4 + 0.03; ib = B0 * 1.3 + 0.04; } }
        B.gl[i] = g; B.ia[i] = ia; B.ir[i] = ir; B.ig[i] = ig; B.ib[i] = ib; B.br[i] = B.lr[i] = R0; B.bg[i] = B.lg[i] = G0; B.bb[i] = B.lb[i] = B0; B.cov[i] = B.lov[i] = 1; B.glow[i] = 0; B.flags[i] = 0;
      } }
    }
    const PLANES = ['gl', 'flags', 'ir', 'ig', 'ib', 'ia', 'br', 'bg', 'bb', 'cov', 'lr', 'lg', 'lb', 'lov', 'glow'];
    // Someone's picture, alive: the wave runs to the tail, columns move by half cells. shade: only the shape, for whom she has not met
    const pics = new Map(); function pic(q) { const an = Math.round(clamp(q.an, -1.4, 1.4) / 0.24), L = Math.round(q.len), key = q.p.id + '|' + an + '|' + L; let s = pics.get(key); if (s) return s; const tilt = Math.abs(an) * 0.24, w = Math.ceil(L * 1.12) + 2, h = L * (0.66 + 0.5 * Math.sin(Math.min(1.57, tilt))); s = S.paint(w, Math.ceil(h / a) + 1, c => { c.translate(w / 2, h / 2); c.rotate(an * 0.24); const k = L / 300; c.scale(k, k); c.translate(-160, -100); KitchenArt.draw(c, 'f-fish', { id: q.p.id }); }, LOOK); if (pics.size > 90) pics.clear(); pics.set(key, s); return s; }
    function show(fb, q, oy) {
      const s = pic(q), known = F.count(q.p.id) > 0 || N.line && N.line.fish === q && ['pull', 'net'].includes(N.line.st), k = clamp((q.y - roof) / (bed - roof), 0, 1), near = q.led ? 0 : 0.16 + q.z * 0.5, fog = clamp(near + k * 0.14, 0, 0.72), sq = Math.max(0.14, Math.abs(q.f)), flip = q.f < 0, w = s.cols * sq, X = Math.round(q.x - w / 2), Y = Math.round((q.y / a - s.rows / 2) * 2), wave = q.p.thing ? 0 : (0.8 + 1.3 * Math.min(1, q.wild + Math.hypot(q.vx, q.vy) / (40 * u))) * s.rows * 0.07, al = q.fade, D = [0.03, 0.09, 0.2], lum = q.p.id === 'pezaurora' && known ? 1 : 0;
      for (let c = 0; c < w; c++) { const cx = X + c; if (cx < 0 || cx >= C) continue; let sc = Math.min(s.cols - 1, (c + 0.5) / sq | 0); if (flip) sc = s.cols - 1 - sc; const tail = 1 - sc / s.cols, off = Math.round(Math.sin(q.phase - tail * 4.4) * wave * tail * tail * 2.4); for (let r = 0; r < s.rows; r++) { const j = r * s.cols + sc; for (let e = 0; e < 2; e++) { const v = e ? s.lov[j] : s.cov[j]; if (v < 0.35) continue; const hy = Y + r * 2 + e + off, row = (hy >> 1) + oy; if (row < 0 || row >= ROWS) continue; const i = row * C + cx, z = (hy >> 1) * C + cx; if (z < 0 || z >= B.n) continue; let r0 = e ? s.lr[j] : s.br[j], g0 = e ? s.lg[j] : s.bg[j], b0 = e ? s.lb[j] : s.bb[j]; if (known) { r0 = lerp(r0 * (0.95 - 0.3 * k), B.br[z] + 0.02, fog); g0 = lerp(g0 * (1 - 0.2 * k), B.bg[z] + 0.03, fog); b0 = lerp(b0 * (1.04 - 0.1 * k), B.bb[z] + 0.05, fog); } else { r0 = lerp(D[0], B.br[z], 0.18 + q.z * 0.6); g0 = lerp(D[1], B.bg[z], 0.18 + q.z * 0.6); b0 = lerp(D[2], B.bb[z], 0.18 + q.z * 0.6); } const low = hy & 1, V = v * al; fb.halves(i, r0, g0, b0, low ? 0 : V, r0, g0, b0, low ? V : 0); if (e && s.gl[j] && known) fb.ink(i, s.gl[j], lerp(s.ir[j], B.br[z], fog), lerp(s.ig[j], B.bg[z], fog), lerp(s.ib[j], B.bb[z], fog), s.ia[j] * al * 0.9, lum * 0.5); else if (e) fb.ia[i] = 0; } } }
      if (lum) glow(fb, q.x, q.y + oy * a, q.len * 0.8, [0.3, 1, 0.7], 0.3 * al); if (q.p.rare > 2 && Math.sin(t * 1.7 + (q.seed || 0)) > 0.6) { const c = Math.round(q.x + Math.sin(t * 5) * q.len * 0.3), r = Math.floor(q.y / a - s.rows * 0.2) + oy; if (fb.inside(c, r)) fb.ink(r * C + c, STAR, 1, 0.96, 0.8, 0.95 * al, 0.8); }
    }
    function plants(fb, oy) { for (const w of weeds) { const y0 = floor(w.x) + 1.5 * u, n = Math.ceil(w.h / a * 2); for (let i = 0; i < n; i++) { const s = i / n, x = w.x + (Math.sin(t * 0.8 + w.s + s * 3) * 5 * s + Math.sin(t * 0.37 + w.s) * 6 * s * s) * u, hy = Math.floor((y0 - s * w.h) / a * 2), row = (hy >> 1) + oy; for (let e = -1; e <= 1; e++) { const c = Math.floor(x + e * (1 - s) * 1.6 * u + (i & 2 ? e : 0)); if (!fb.inside(c, row)) continue; const l = 0.3 + 0.5 * s + (e < 0 ? 0.14 : 0), q = w.red ? [0.42 * l + 0.05, 0.16 * l + 0.05, 0.36 * l + 0.1] : [0.08 * l + 0.03, 0.48 * l + 0.05, 0.4 * l + 0.09], low = hy & 1; fb.halves(row * C + c, q[0], q[1], q[2], low ? 0 : 0.92, q[0], q[1], q[2], low ? 0.92 : 0); if (!low) fb.ink(row * C + c, LEAFY[(i + e + 9) % 5], q[0] * 1.6, q[1] * 1.5, q[2] * 1.4, 0.7); } } } }
    N.below = function (fb) {
      const shift = Math.round(soft(N.down) * ROWS), oy = ROWS - shift; if (!shift) { mine(fb); return; } if (!N.sunk) mine(fb); if (t - fresh > 0.055 || fresh < 0) { fresh = t; water(); } if (shift < ROWS) for (const k of PLANES) fb[k].copyWithin(0, shift * C, ROWS * C); const cells = shift * C; for (const k of PLANES) fb[k].set(cells === B.n ? B[k] : B[k].subarray(0, cells), oy * C);
      // The two of them bend over the hole; what lies on the bottom; whoever is far away; the plants
      const he = art('heads', 25, 'i-heads', {}); over(fb, he, hx - 12.5 * u + Math.sin(t * 0.6) * 0.8 * u, oy + (H * 0.1 + Math.sin(t * 1.1) * 0.5 * u) / a); const [px, pw] = PROP[view], pr = art('prop', pw, 'i-prop', { id: view }); dim(fb, pr, px * W - pw * u / 2, (floor(px * W) + 3 * u - pw * u * 150 / 240) / a + oy); if (view === 'medio') glow(fb, px * W, floor(px * W) - 14 * u + oy * a, 40 * u, [0.5, 0.8, 1], 0.24 + 0.05 * Math.sin(t)); plants(fb, oy);
      const l = N.line, on = l && l.fish; for (const q of N.fish.slice().sort((p, q) => q.z - p.z)) if (q !== on && q.fade > 0.03) show(fb, q, oy); for (let i = 0; i < 70; i++) { const x = (hash2(i, 1) * C + t * (1.4 + hash2(i, 5) * 2) * (i & 1 ? 1 : -1) + C * 50) % C, y = roof + 4 * u + (hash2(i, 2) + t * 0.006 * (1 + hash2(i, 7))) % 1 * (bed - roof - 5 * u), r = Math.floor(y / a) + oy, c = Math.floor(x); if (fb.inside(c, r)) fb.ink(r * C + c, DUST[i % 3], 0.7, 0.94, 1, 0.3 + 0.3 * Math.sin(t + i), 0.1); }
      if (l && l.st !== 'up') string(fb, l, oy); if (on && !(l.fish.p.thing && ['bite', 'nibble'].includes(l.st))) show(fb, l.fish, oy); if (l) signs(fb, l, oy); for (const b of bubbles) { const c = Math.floor(b.x), r = Math.floor(b.y / a) + oy; if (fb.inside(c, r)) fb.ink(r * C + c, b.g, 0.8, 0.96, 1, 0.85, 0.2); } for (const q of sparks) if (q.wet) { const c = Math.floor(q.x), r = Math.floor(q.y / a) + oy; if (fb.inside(c, r)) fb.ink(r * C + c, q.g, 0.86, 0.97, 1, 1 - q.t / q.life * 0.6, 0.5); }
    };
    const dim = (fb, s, ox, oy) => { ox = Math.round(ox); oy = Math.round(oy); for (let r = 0, j = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++, j++) { if (s.cov[j] < 0.05 && s.lov[j] < 0.05 || !fb.inside(c + ox, r + oy)) continue; const i = (r + oy) * C + c + ox, k = 0.74; fb.halves(i, s.br[j] * k, s.bg[j] * k + 0.02, s.bb[j] * k + 0.05, s.cov[j], s.lr[j] * k, s.lg[j] * k + 0.02, s.lb[j] * k + 0.05, s.lov[j]); if (s.gl[j]) fb.ink(i, s.gl[j], s.ir[j] * k, s.ig[j] * k + 0.02, s.ib[j] * k + 0.05, s.ia[j], 0); } };
    // The line and what hangs on it. While she pulls it tells how it goes by its colour, and it bends round the rim when somebody runs
    function string(fb, l, oy) {
      K.silk = F.with('lines').c.map(Color.hex); K.t = t; K.calm = !(l.st === 'pull' && !l.inn); const far = l.st === 'pull' && !l.inn ? clamp(0.4 + l.lost * 0.5, 0, 1) : 0, heat = far < 0.5 ? far * 2 : 1, warm = far > 0.5 ? (far - 0.5) * 2 : 0, c = [0, 1, 2].map(i => far ? lerp(lerp(K.silk[0][i], AMBER[i], heat), HOT[i], warm) : K.silk[0][i] * 0.94), O = oy * a, x = l.x + (l.st === 'pull' || l.st === 'net' ? 0 : l.sway), y = l.y - Math.sin(l.hop * Math.PI) * 5 * u - (l.dip || 0) * Math.sin(t * 16) * 1.4 * u, rx = hx + clamp(x - hx, -HW * 0.86, HW * 0.86), bow = Math.abs(x - hx) > HW; K.cord(fb, hx, O, bow ? rx : lerp(hx, x, roof / Math.max(roof, y)), Math.min(roof, y) + O, 0, c, 1); if (y > roof) K.cord(fb, bow ? rx : lerp(hx, x, roof / y), roof + O, x, y + O, 0, c, 1);
      if (l.st === 'pull' || l.st === 'net') return; const b = F.bait, w = b.lure ? 27 : 19, s = b.lure ? art('lure' + b.id + b.lure, w, 'f-lure', { id: b.id, c: b.lure }) : art('bait' + b.id, w, 'f-bait', { id: b.id }); glow(fb, x, y + 4 * u + O, 19 * u, [1, 0.9, 0.66], 0.34); if (l.st !== 'bite' || l.fish.p.thing) over(fb, s, x - w * u * (b.lure ? 0.34 : 0.5), (y + O - (b.lure ? 3 * u : 1 * u)) / a);
    }
    function signs(fb, l, oy) {
      const O = oy * a; if (l.st === 'look' || l.st === 'nibble') { const n = l.st === 'nibble' ? 5 : clamp(l.mood, 0, 1) * 5, Y = Math.floor((l.y - 13 * u + O) / a), X = Math.round(l.x) - 4; for (let i = 0; i < 5; i++) { const c = X + i * 2, j = Y * C + c; if (!fb.inside(c, Y)) continue; const on = i < Math.floor(n + 0.001), nxt = i === Math.floor(n); if (on || nxt && l.glad > 0) fb.ink(j, HEART, 1, 0.5 + (l.glad || 0) * 0.4, 0.66, on ? 1 : 0.7, 0.5); else fb.ink(j, SMALL, 1, 0.97, 0.92, 0.75, 0); } }
      if (l.st === 'bite') { const c = Math.round(l.x), r = Math.round((l.y - 13 * u + O) / a), b = 0.5 + 0.5 * Math.sin(t * 13); for (const [dx, dy] of [[-1, -4], [0, -4], [-1, -3], [0, -3], [-1, -2], [0, -2], [-1, 0], [0, 0]]) if (fb.inside(c + dx, r + dy)) { const i = (r + dy) * C + c + dx; fb.back(i, 1, 0.82 + 0.12 * b, 0.36 + 0.3 * b, 1); fb.ink(i, BLOCK, 1, 0.86 + 0.1 * b, 0.4 + 0.3 * b, 0.9, 0.4); } }
      if (l.st === 'net' && !l.got) { const g = l.near, y = roof + 8 * u; for (let i = 0; i < 18; i++) { const an = i / 18 * TAU + t * 0.6, X = Math.floor(hx + Math.cos(an) * 13 * u), Y = Math.floor((y + Math.sin(an) * 7 * u + O) / a); if (fb.inside(X, Y)) { fb.ink(Y * C + X, g ? DOT : SMALL, g ? 0.7 : 1, 1, g ? 0.5 : 0.86, 1, g ? 0.8 : 0.3); if (g) fb.light(Y * C + X, 0.7, 1, 0.4, 0.2); } } }
    }

    /* ---------- What she holds ---------- */

    // While the picture goes down they go up with the ice they are on: then N.below paints them, before it moves everything
    N.over = fb => { if (!N.down) mine(fb); }; function mine(fb) {
      if (!N.held && hand.y > H + 40 * u) return; K.silk = F.with('lines').c.map(Color.hex); K.t = t; K.bent = bent; K.calm = true; const c = K.silk[0].map(v => v * lit()); if (N.open) K.cord(fb, top.x, top.y, hole.x, hole.y + 1.5 * u - (N.line ? 0 : 11 * u), 0, c, 0.95); if (!N.line && N.open) { const b = F.bait, w = b.lure ? 17 : 12, s = b.lure ? art('hand' + b.id + b.lure, w, 'f-lure', { id: b.id, c: b.lure }) : art('hand' + b.id, w, 'f-bait', { id: b.id }); if (F.left) over(fb, s, hole.x - w * u * (b.lure ? 0.34 : 0.5), (hole.y - 11 * u) / a); } K.rod(fb); K.winder(fb);
      for (const q of sparks) if (!q.wet) { const X = Math.floor(q.x), Y = Math.floor(q.y / a); if (fb.inside(X, Y)) fb.ink(Y * C + X, q.t < q.life * 0.5 ? q.g : SMALL, 0.86, 0.96, 1, 1 - q.t / q.life * 0.6, 0.35); }
    };
    // Where she points: a ring round the hole; down there, a mark beside the line
    N.target = function (fb, x, y) { if (N.down > 0.5) { const l = N.line; if (!l) return; for (let i = 0; i < 9; i++) { const X = Math.floor(l.x - 8 * u + i * 2 * u), Y = Math.floor(y / a); if (fb.inside(X, Y)) fb.ink(Y * C + X, SMALL, 1, 0.95, 0.8, 0.9, 0.3); } return; } for (let i = 0; i < 40; i++) { const an = i / 40 * TAU + t * 0.4, X = Math.floor(hole.x + Math.cos(an) * hole.rx * 1.3), Y = Math.floor((hole.y + Math.sin(an) * hole.ry * 1.36) / a); if (fb.inside(X, Y)) { fb.ink(Y * C + X, DOT, 1, 0.9, 0.5, 1, 0.6); fb.light(Y * C + X, 1, 0.85, 0.4, 0.12); } } };
    return N;
  };
})(window);
