/* ========================================
   PARQUÉS / SHOW
   What moves on the board: the cup with the dice, the dice when they roll, the pieces when they hop, what
   happens when somebody is caught or arrives, and the marks that say what is possible. It decides nothing.

     const W = new ParquesShow(B, { sound(name, x, o), cup: 'totumo' })
     Everything that takes time is a generator that is handed the seconds with next(dt):
       *gather(j)          the dice go back into the cup, and the cup stands beside place j (a colour)
       *shake(j)           the cup shakes by itself over there       *roll([a, b], aim)     out of the cup, over the board
       *hop(j, k, from, to)  *out(j, k)  *jail(j, k, from)  *sky(j, k, big)  *crown(j, k)  *blow(j, k)
       *all([gen, ...])    all of them at once       *wait(seconds)
     W.cup.free = true     she may take it: then W.grab(x, y), W.drag(x, y, t), W.drop() -> null, 'tap' or { x, z } (thrown that way)
     W.onCup(x, y)         W.pieceAt(x, y) -> { j, k }       W.landAt(x, y) -> one of W.lands      x, y: pixels of the page
     W.choices = [{ j, k }]    W.picked = { j, k } | null    W.lands = [{ j, k, steps, to, label, hits }]
     W.tick(dt)            every frame     W.burst(x, y, kind)

   The cup is where the mouse is, always: nothing is smoothed but how far it leans.
   ======================================== */

const ParquesShow = (function () {
  const Z = ChessSets, D = ParquesDice, { clamp, mix } = Z, PI = Math.PI, TAU = PI * 2, sin = Math.sin, R = Math.random, about = (v, k) => v * (1 - k + 2 * k * R()), calm = matchMedia('(prefers-reduced-motion: reduce)'), out = u => 1 - (1 - u) * (1 - u), io = u => u * u * (3 - 2 * u), FONT = '700 '; let family = '';
  const CREAM = '#fff0d4', DARK = '#3a1420', PUFF = { star: ['✦★·✧', ['#fff2c4', '#ffd76a', '#ffffff', '#ffb0c8']], heart: ['♥♡·♥', ['#ff8fae', '#ffd0dc', '#ff5c84']], dust: ['·∙•°', ['#f0d4a8', '#caa27a', '#fff0d4']], wind: ['~≈~·', ['#e8f0ff', '#ffffff', '#b8c8f0']], bubble: ['°○·', ['#c8f0ff', '#ffffff', '#ffd0f0']] };
  class Show {
    constructor(B, o) { Object.assign(this, { B, look: 'totumo', choices: [], picked: null, hover: null, lands: [], puffs: [], t: 0, airs: [] }, o); this.cup = { x: 0, y: 0, tilt: 0, lift: 0, home: 0, free: false, held: false, full: false, seen: true, glow: 0, dice: [0, 1].map(i => ({ ox: i ? 0.8 : -0.8, oy: 0, vx: 0, vy: 0, v: 1 + (R() * 6 | 0), turn: D.lying(3 + i, i * 0.9 + 0.3) })) }; B.over = g => this.over(g); B.under = g => this.under(g); family = family || getComputedStyle(document.body).fontFamily; }
    get px() { return this.B.unit * this.B.v.dpr; }
    *wait(s) { let t = 0; while (t < s) t += yield; }
    *all(l) { l = l.slice(); for (const g of l) g.next(); while (l.length) { const dt = yield; l = l.filter(g => !g.next(dt).done); } }
    *over_(s, fn) { let t = 0; fn(0); while (t < s) { t += yield; fn(Math.min(1, t / s)); this.B.touch(); } }
    *late(s, g) { yield* this.wait(s); yield* g; }
    hear(n, x, o) { const B = this.B; this.sound(n, clamp((B.v.x0 + x / B.v.dpr) / innerWidth, 0, 1), o); }

    /* ---------- The cup ---------- */

    // Where it stands when it is this one's turn: beside the board, on the side where they sit
    stand(j) { const B = this.B, V = B.v, n = B.n, [nx, nz] = ParquesView.places(n)[j], far = nz < -1, her = j === ParquesView.hers(n), p = her ? V.at(n === 6 ? 1.17 : 1.16, n === 6 ? 0.16 : 0.5) : far ? V.at(0, -1.1) : V.at(Math.sign(nx) * 1.13, clamp(nz + 0.12, -0.6, 0.7)); return { x: (p.x - V.x0) * V.dpr, y: p.y * V.dpr }; }
    get wide() { return this.px * 4.3; }
    put(j) { Object.assign(this.cup, this.stand(j), { home: j, tilt: 0, held: false }); this.B.touch(); }
    home() { if (!this.cup.held && !this.shaking) this.put(this.cup.home); }
    clear() { Object.assign(this, { choices: [], lands: [], picked: null, hover: null, aim: null, held: null, airs: [], halo: null }); this.cup.free = this.cup.held = false; this.B.touch(); }
    onCup(x, y) { const c = this.cup, V = this.B.v, X = (x - V.x0) * V.dpr - c.x, Y = y * V.dpr - c.y, w = this.wide; return c.seen && Math.abs(X) < w * 0.5 && Y > -w * 0.62 && Y < w * 0.52; }
    grab(x, y) { const c = this.cup, V = this.B.v; if (!c.free) return false; Object.assign(c, { held: true, free: false, dx: c.x - (x - V.x0) * V.dpr, dy: c.y - y * V.dpr, vx: 0, vy: 0, lx: 0, ly: 0, way: 0, turns: 0, at: performance.now(), hit: 0 }); this.B.touch(); return true; }
    // Exactly there. What is measured on the way: how fast it goes, and how often it turns back
    drag(x, y) {
      const c = this.cup, V = this.B.v; if (!c.held) return; const X = (x - V.x0) * V.dpr + c.dx, Y = y * V.dpr + c.dy, now = performance.now(), dt = Math.max(4, now - c.at) / 1000, mx = X - c.x, my = Y - c.y, vx = mx / dt, vy = my / dt; c.way += Math.hypot(mx, my); const ax = vx - c.vx, ay = vy - c.vy; c.x = X; c.y = Y; c.at = now;
      for (const d of c.dice) { d.vx -= ax * 0.0011 * about(1, 0.4) / this.px * 22; d.vy -= ay * 0.0011 * about(1, 0.4) / this.px * 22; } const speed = Math.hypot(vx, vy); if (vx * c.lx + vy * c.ly < 0 && speed > 220 * V.dpr && now - c.hit > 55) { c.hit = now; c.turns++; this.hear('pq-shake', c.x, { power: clamp(speed / 1800 / V.dpr, 0.15, 1) }); } if (speed > 60) { c.lx = vx; c.ly = vy; } const k = clamp(dt * 22, 0, 1); c.vx = mix(c.vx, vx, k); c.vy = mix(c.vy, vy, k); this.B.touch();
    }
    drop() { const c = this.cup, B = this.B, V = B.v; if (!c.held) return null; c.held = false; const old = performance.now() - c.at; if (c.way < 14 * V.dpr) return 'tap'; const k = old > 120 ? 0 : 1, p = V.from(c.x / V.dpr + V.x0, c.y / V.dpr), s = 0.0016 / V.dpr * k, vx = clamp(c.vx * s, -3.5, 3.5), vz = clamp(c.vy * s * 1.3, -3.5, 3.5); return { x: clamp(vx, -4, 4), z: clamp(vz, -4, 4), from: p }; }
    // The mouth of the cup, and what lies in it
    mouth(tilt) { const c = this.cup, w = this.wide, a = tilt === undefined ? c.tilt : tilt; return { x: c.x + sin(a) * w * 0.3, y: c.y - c.lift - Math.cos(a) * w * 0.3 }; }
    paintCup(g) {
      const c = this.cup, w = this.wide; if (!c.seen) return; const back = KitchenArt.get('pq-cup', w, { id: this.look, part: 0 }), front = KitchenArt.get('pq-cup', w, { id: this.look, part: 1 }), s = Math.max(0.001, w), low = clamp(1 - c.lift / (w * 1.4), 0.25, 1);
      if (c.glow > 0.02) { const r = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, w * 0.86); r.addColorStop(0, 'rgba(255,214,130,' + 0.5 * c.glow + ')'); r.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = r; g.fillRect(c.x - w, c.y - w, w * 2, w * 2); }
      if (!c.held) { g.save(); g.translate(c.x + w * 0.08 + c.lift * 0.3, c.y + w * 0.4); g.scale(1, 0.3); const r = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.52); r.addColorStop(0, 'rgba(24,5,16,' + 0.62 * low + ')'); r.addColorStop(1, 'rgba(24,5,16,0)'); g.fillStyle = r; g.fillRect(-w, -w, w * 2, w * 2); g.restore(); }
      g.save(); g.translate(c.x, c.y - c.lift); if (c.tilt) g.rotate(c.tilt); g.drawImage(back, -w / 2, -back.height / 2);
      if (c.full) for (const d of c.dice) { const S = Math.round(this.px * 1.62), pic = D.picture(this.B.bones, d.turn, S); g.save(); g.translate(d.ox * this.px, -w * 0.1 + d.oy * this.px); g.drawImage(pic, -pic.width / 2, -pic.height / 2); g.restore(); }
      g.drawImage(front, -w / 2, -front.height / 2); g.restore(); if (s && c.full && !this.B.waiting) return;
    }
    // Two small weights on springs: they lag behind the cup and knock against its wall
    rattle(dt) { const c = this.cup; if (!c.full) return; let busy = false; c.dice.forEach((d, i) => { const hx = i ? 0.72 : -0.72, k = 240, f = 13; d.vx += ((hx - d.ox) * k - d.vx * f) * dt; d.vy += (-d.oy * k - d.vy * f) * dt; d.ox += d.vx * dt; d.oy += d.vy * dt; if (Math.abs(d.ox) > 1.15) { d.ox = Math.sign(d.ox) * 1.15; d.vx *= -0.5; } if (d.oy < -1.15) { d.oy = -1.15; d.vy *= -0.4; } if (d.oy > 0.7) { d.oy = 0.7; d.vy *= -0.5; } const v = Math.hypot(d.vx, d.vy); if (v > 0.35) { busy = true; const a = clamp(v * dt * 1.5, 0, 0.7); d.turn = D.spin(d.turn, [d.vy / v || 0, 0.3, -d.vx / v || 0].map(q => q / 1.05), a); } }); if (busy) this.B.touch(); }
    *gather(j, quick) {
      const c = this.cup, B = this.B, p = this.stand(j), k = quick ? 0.7 : 1, x = c.x, y = c.y, far = Math.hypot(p.x - x, p.y - y), dice = B.dice.slice(), S = this, jobs = []; c.free = false; c.home = j;
      if (far > 4) jobs.push(this.over_(0.44 * k, u => { const e = io(u); c.x = mix(x, p.x, e); c.y = mix(y, p.y, e); c.lift = sin(u * PI) * Math.min(this.px * 2.6, far * 0.3); c.tilt = sin(u * TAU) * 0.09 * Math.sign(p.x - x || 1); }));
      dice.forEach((d, i) => { const x0 = d.x, z0 = d.z, t0 = d.turn || D.lying(d.v, d.yaw), ax = R() < 0.5 ? [1, 0, 0] : [0, 0, 1]; jobs.push(this.late(0.06 * i, (function* () { yield* S.over_(0.38 * k, u => { const m = S.mouth(0), q = B.v.from(m.x / B.v.dpr + B.v.x0, (m.y + 2.4 * S.px) / B.v.dpr), f = B.P.reach + ParquesBoard.RIM, e = io(u); d.x = mix(x0, q.x * f, e); d.z = mix(z0, q.z * f, e); d.up = 2.4 * u + sin(u * PI) * 1.6; d.turn = D.spin(t0, ax, -u * 4.2); }); d.gone = true; c.dice[i].vy = 9; c.dice[i].turn = d.turn; }()))); });
      yield* this.all(jobs); if (dice.length) this.hear('pq-gather', c.x); B.dice = []; c.full = true; c.x = p.x; c.y = p.y; c.lift = c.tilt = 0; B.touch();
    }
    // By itself: up, a few hard shakes that are never the same, and it tips over
    *shake(j, short) {
      const c = this.cup, p = { x: c.x, y: c.y }, w = this.px, n = short ? 2 : 3 + (R() * 2 | 0), T = short ? 0.36 : 0.58, lean = about(1, 0.3); let last = 0, k0 = 0; yield* this.over_(0.13, u => { c.lift = -w * 0.16 * sin(u * PI); }); this.shaking = true;
      yield* this.over_(T, u => { const up = Math.min(1, u * 3.2), a = u * n * TAU, e = Math.min(1, (1 - u) * 5); c.lift = up * w * 1.7 + sin(a * 1.02 + 0.5) * w * 0.62 * e * up; c.x = p.x + sin(a) * w * 0.8 * lean * e; c.tilt = Math.cos(a) * 0.2 * e; const h = Math.floor(u * n * 2); if (h !== last) { last = h; this.hear('pq-shake', c.x, { power: about(0.75, 0.25) }); for (const d of c.dice) { d.vx += (h & 1 ? -1 : 1) * about(13, 0.4); d.vy -= about(15, 0.4); } } k0 = u; }); this.shaking = false; return k0;
    }
    // Where they may come to rest: near where they were thrown to, and not on anybody
    ends(aim) {
      const B = this.B, P = B.P, r = P.reach * 0.66, men = B.men, a = aim || {}, cx = clamp((a.x || 0) * 1.5, -r * 0.7, r * 0.7), cz = clamp((a.z || 0) * 1.5 + 0.6, -r * 0.7, r * 0.7), cost = q => { let v = Math.hypot(q.x - cx, q.z - cz) * 0.16; const d0 = Math.hypot(q.x, q.z); if (d0 > r) v += 9; if (d0 < P.inner + 1) v += (P.inner + 1 - d0) * 2.4; for (const m of men) { const d = Math.hypot(m.x - q.x, m.z + 0.5 - q.z); if (d < 2.5) v += (2.5 - d) * 2.2; } return v; }, any = () => { const f = R() * TAU, d = Math.sqrt(R()) * r; return { x: Math.cos(f) * d, z: sin(f) * d }; };
      let best = null, low = 1e9; for (let i = 0; i < 90; i++) { const p = any(), f = R() * TAU, d = 2.3 + R() * 1.7, q = { x: p.x + Math.cos(f) * d, z: p.z + sin(f) * d }, v = cost(p) + cost(q) + R() * 0.5; if (v < low) { low = v; best = [p, q]; } } return best;
    }
    *roll(values, aim) {
      const c = this.cup, B = this.B, V = B.v, f = B.P.reach + ParquesBoard.RIM, ends = this.ends(aim), mid = B.at((ends[0].x + ends[1].x) / 2, (ends[0].z + ends[1].z) / 2), side = mid.x > c.x ? 1 : -1, t0 = c.tilt, x0 = c.x, y0 = c.y, l0 = c.lift, S = this; c.free = false; this.hear('pq-throw', c.x);
      // The cup tips towards the board, and they are out before it has finished
      const tip = this.over_(0.3, u => { const e = u < 0.42 ? io(u / 0.42) : 1; c.tilt = mix(t0, side * 1.95, e); c.x = x0 + side * this.px * 0.9 * e; c.lift = l0 + this.px * 0.7 * e; });
      const dice = values.map((v, i) => { const E = ends[i], d = { v, x: 0, z: 0, up: 0, yaw: 0, turn: null, gone: true }; B.dice.push(d); return this.late(0.07 + i * 0.045, (function* () {
        const m = S.mouth(side * 1.3), q = V.from(m.x / V.dpr + V.x0, (m.y + 1.5 * S.px) / V.dpr), sx = q.x * f, sz = q.z * f, dx = E.x - sx, dz = E.z - sz, L = Math.hypot(dx, dz) || 1, nx = dx / L, nz = dz / L, n = clamp(Math.round(L / 1.75), 5, 11), T = calm.matches ? 0.5 : about(1.16, 0.09) + i * 0.08, twist = (R() - 0.5) * 0.9, yaw = Math.atan2(-nz, nx) + (R() * 4 | 0) * PI / 2, last = D.lying(v, yaw), axis = [nz, 0, -nx], U = 0.83, hits = [0.23, 0.43, 0.57, 0.66], tops = [0, about(1.15, 0.2), about(0.5, 0.2), 0.16], bend = (R() - 0.5) * 2.4; d.gone = false; if (!i) c.full = false; let k = 0;
        yield* S.over_(T, u => { let r; if (u < U) r = 0.5 + (n - 0.5) * Math.pow(1 - u / U, 1.85); else { const w = (u - U) / (1 - U); r = 0.5 * (1 - w * w); } const a = r * PI / 2, g = r / n, side2 = sin(PI * (1 - g)) * bend * g; d.x = E.x - dx * g - nz * side2; d.z = E.z - dz * g + nx * side2;
          let h = 0; if (u < hits[0]) { const s = u / hits[0]; h = 1.5 * (1 - s * s) + 0.9 * s * (1 - s) * 4 * 0.6; } else for (let q2 = 1; q2 < 4; q2++) if (u < hits[q2] && u >= hits[q2 - 1]) { const s = (u - hits[q2 - 1]) / (hits[q2] - hits[q2 - 1]); h = tops[q2] * 4 * s * (1 - s); } const e = Math.abs(sin(a)) + Math.abs(Math.cos(a)) - 1; d.up = h + 0.875 * e; d.turn = D.spin(D.spin(last, axis, -a), [0, 1, 0], twist * (1 - g)); while (k < 4 && u >= hits[k]) { S.hear('pq-die', B.at(d.x, d.z).x, { power: [1, 0.72, 0.5, 0.34][k] }); k++; } });
        S.hear('pq-die', B.at(d.x, d.z).x, { power: 0.62 }); d.yaw = yaw + twist; d.turn = null; yield* S.over_(0.1, u => { d.up = 0.07 * sin(u * PI); }); d.up = 0;
      }())); });
      const back = this.late(0.62, this.over_(0.46, (() => { let a = null; return u => { a = a || { x: c.x, y: c.y, l: c.lift, t: c.tilt }; const p = this.stand(c.home), e = io(u); c.x = mix(a.x, p.x, e); c.y = mix(a.y, p.y, e); c.lift = a.l * (1 - e) + sin(e * PI) * this.px * 0.9; c.tilt = a.t * (1 - out(u)); }; })()));
      yield* this.all([tip, back, ...dice]); c.lift = c.tilt = 0; B.touch();
    }

    /* ---------- The pieces ---------- */

    // From one place to the next: it gathers itself, leaps, and gives a little when it lands. last: it stays there
    *leap(m, x, z, o) {
      const x0 = m.x, z0 = m.z, { T = 0.15, H = 0.72, first, last, step = 0, name, land } = o, side = clamp((x - x0) * 0.3, -1, 1), S = this; if (first) yield* this.over_(0.13, u => { const e = out(u); m.sy = 1 - 0.17 * e; m.sx = 1 + 0.12 * e; m.lean = -side * 0.09 * e; }); const l0 = m.lean, y0 = m.sy;
      yield* this.over_(T, u => { const s = Math.min(1, u * 5); m.x = mix(x0, x, u); m.z = mix(z0, z, u); m.up = H * 4 * u * (1 - u); m.sy = mix(y0, 1.06, s) - 0.06 * Math.max(0, u - 0.6) * 2.5; m.sx = 2 - m.sy; m.lean = mix(l0, side * 0.2 * Math.cos(u * PI), s); }); m.up = 0; const q = this.B.at(x, z); this.hear(name || (last ? 'pq-land' : 'pq-hop'), q.x, { step });
      if (last) { this.burst(q.x, q.y, 'dust', 5, 0.5); const rest = land ? land() : []; yield* this.all([...rest, this.over_(0.3, u => { const w = Math.exp(-u * 4.2) * Math.cos(u * 11); m.sy = 1 - 0.2 * w; m.sx = 1 + 0.15 * w; m.lean = -side * 0.07 * Math.exp(-u * 4) * sin(u * 12); })]); Object.assign(m, { sx: 1, sy: 1, lean: 0 }); } else yield* this.over_(0.045, u => { m.sy = 1 - 0.11 * sin(u * PI); m.sx = 2 - m.sy; m.lean *= 0.6; }); return S;
    }
    // land: what else begins in the moment it comes down, a list of generators
    *hop(j, k, from, to, land) {
      const B = this.B, P = B.P, m = B.man(j, k), n = to - from; m.busy = true; for (let s = from + 1; s <= to; s++) { const last = s === to, up = s >= P.steps, p = last ? { x: m.tx, z: m.tz } : P.at(j, s); if (up) { yield* this.wait(0.05); break; } yield* this.leap(m, p.x, p.z, { first: s === from + 1, last, land, step: s - from, T: (n > 7 ? 0.13 : 0.15) * about(1, 0.04), H: last ? 1.02 : about(0.7, 0.07) }); } if (to < P.steps) { m.busy = false; B.touch(); }
    }
    // She has taken it in her own way: it only comes down where she let go
    *set(j, k) { const B = this.B, m = B.man(j, k), x0 = m.x, z0 = m.z, h = m.up || 0; m.busy = true; yield* this.over_(0.1, u => { const e = out(u); m.x = mix(x0, m.tx, e); m.z = mix(z0, m.tz, e); m.up = h * (1 - u * u); }); const p = B.at(m.tx, m.tz); this.hear('pq-land', p.x); this.burst(p.x, p.y, 'dust', 5, 0.5); yield* this.over_(0.26, u => { const w = Math.exp(-u * 4.2) * Math.cos(u * 11); m.sy = 1 - 0.16 * w; m.sx = 1 + 0.12 * w; }); Object.assign(m, { up: 0, sx: 1, sy: 1 }); if (m.s < B.P.steps) m.busy = false; }
    // A piece in her fingers: its foot stays where it was under the mouse
    take(j, k, x, y) { const B = this.B, V = B.v, m = B.man(j, k), p = B.at(m.x, m.z); this.held = { m, j, k, dx: p.x - (x - V.x0) * V.dpr, dy: p.y - y * V.dpr }; m.busy = true; }
    carry(x, y) { const h = this.held, B = this.B, V = B.v, f = B.P.reach + ParquesBoard.RIM; if (!h) return; const X = (x - V.x0) * V.dpr + h.dx, Y = y * V.dpr + h.dy, q = V.from(X / V.dpr + V.x0, Y / V.dpr); h.m.x = clamp(q.x, -1.3, 1.3) * f; h.m.z = clamp(q.z, -1.3, 1.1) * f; h.m.up = 0.45; this.aim = this.landAt(X / V.dpr + V.x0, Y / V.dpr) || this.landAt(x, y); B.touch(); }
    let() { const h = this.held, l = this.aim; this.held = null; if (!h) return null; if (!l) h.m.busy = false; return l; }
    *out(j, k) { const m = this.B.man(j, k), a = this.B.at(m.x, m.z); m.busy = true; this.hear('pq-out', a.x); yield* this.leap(m, m.tx, m.tz, { first: true, last: true, T: 0.4, H: 3.1 }); m.busy = false; }
    // Caught: never the same twice in a row, and nobody is hurt
    *jail(j, k) {
      const B = this.B, m = B.man(j, k), x0 = m.x, z0 = m.z, a = B.at(x0, z0); m.busy = true; let w = R() * 3 | 0; if (w === this.lastWay) w = (w + 1) % 3; this.lastWay = w; this.burst(a.x, a.y - this.px, 'star', 7, 1); yield* this.over_(0.16, u => { m.sy = 1 - 0.34 * sin(u * PI * 0.5); m.sx = 1 + 0.2 * sin(u * PI * 0.5); });
      const X = m.tx, Z2 = m.tz, L = Math.hypot(X - x0, Z2 - z0), dir = Math.sign(X - x0) || 1;
      if (w === 0) { this.hear('pq-fly', a.x); yield* this.over_(clamp(0.5 + L * 0.022, 0.55, 0.95), u => { m.x = mix(x0, X, u); m.z = mix(z0, Z2, u); m.up = (3.4 + L * 0.12) * 4 * u * (1 - u); m.lean = dir * TAU * (L > 9 ? 2 : 1) * io(u); m.sx = m.sy = 1; }); }
      else if (w === 1) { const air = { m, k: 0 }; this.airs.push(air); this.hear('pq-fly', a.x); yield* this.over_(1.25, u => { const e = io(u); air.k = Math.min(1, u * 6); m.x = mix(x0, X, e) + sin(u * 9) * 0.5 * sin(u * PI); m.z = mix(z0, Z2, e); m.up = 3.2 * Math.pow(sin(u * PI), 0.6) + (u > 0.92 ? 0 : 0.25 * sin(u * 14)); m.lean = sin(u * 8) * 0.24; m.sx = m.sy = 1; if (u > 0.93) m.up = Math.max(m.up, 1.1 * (1 - u) / 0.07); }); const p = B.at(m.x, m.z); this.airs = this.airs.filter(q => q !== air); this.hear('pq-pop', p.x); this.burst(p.x, p.y - this.px * 1.2, 'bubble', 8, 0.9); }
      else { const n = clamp(Math.round(L / 2.1), 3, 9); for (let i = 1; i <= n; i++) { const e = i / n; yield* this.leap(m, mix(x0, X, e), mix(z0, Z2, e), { T: 0.1, H: 0.55, step: n - i }); if (i % 2) { const p = B.at(m.x, m.z); this.burst(p.x, p.y, 'dust', 2, 0.4); } } }
      m.up = 0; const p = B.at(X, Z2); this.hear('pq-jail', p.x); m.x = X; m.z = Z2; yield* this.over_(0.36, u => { const e = Math.exp(-u * 4); m.lean = sin(u * 15) * 0.17 * e; m.sy = 1 - 0.2 * e * Math.cos(u * 11); m.sx = 2 - m.sy; }); Object.assign(m, { lean: 0, sx: 1, sy: 1, busy: false });
    }
    // Up there: high and slow, once around itself, and the sky answers
    *sky(j, k, big) { const B = this.B, m = B.man(j, k), x0 = m.x, z0 = m.z, X = m.tx, Z2 = m.tz; m.busy = true; yield* this.over_(0.18, u => { m.sy = 1 - 0.24 * out(u); m.sx = 1 + 0.16 * out(u); }); const a = B.at(X, Z2); this.hear('pq-sky', a.x); yield* this.over_(0.72, u => { const e = io(u); m.x = mix(x0, X, e); m.z = mix(z0, Z2, e); m.up = 3.6 * 4 * e * (1 - e) * (1 - 0.15 * e) + 0; m.sx = Math.cos(u * TAU) * 0.35 + 0.65; m.sy = 1.04; if (R() < 0.35) { const q = B.at(m.x, m.z); this.burst(q.x, q.y - m.up * q.s - this.px, 'star', 1, 0.35); } }); m.up = 0; this.hear('pq-land', a.x); this.burst(a.x, a.y - this.px * 0.8, 'star', big ? 44 : 20, big ? 2 : 1.3); if (big) this.burst(a.x, a.y - this.px, 'heart', 22, 1.7); yield* this.over_(0.34, u => { const w = Math.exp(-u * 4.2) * Math.cos(u * 11); m.sy = 1 - 0.2 * w; m.sx = 1 + 0.15 * w; }); Object.assign(m, { sx: 1, sy: 1, busy: false }); }
    // Three pairs: a wind of light carries it from wherever it is
    *crown(j, k) { const B = this.B, m = B.man(j, k), x0 = m.x, z0 = m.z; m.busy = true; this.halo = { m, k: 0 }; this.hear('pq-crown', B.at(x0, z0).x); yield* this.over_(0.5, u => { this.halo.k = u; m.up = 1.6 * io(u) + sin(u * 12) * 0.06; }); yield* this.over_(1.15, u => { const e = io(u), a = e * TAU, r = 2.4 * sin(u * PI); m.x = mix(x0, m.tx, e) + Math.cos(a) * r - r * 0.4; m.z = mix(z0, m.tz, e) + sin(a) * r * 0.6; m.up = 1.6 + 2.2 * sin(u * PI) - 0.3 * u; m.sx = Math.cos(u * TAU * 2) * 0.3 + 0.7; if (R() < 0.6) { const q = B.at(m.x, m.z); this.burst(q.x, q.y - m.up * q.s, 'star', 1, 0.5); } }); this.halo = null; m.sx = 1; const h = m.up; yield* this.over_(0.2, u => { m.up = h * (1 - u * u); }); const q = B.at(m.tx, m.tz); this.burst(q.x, q.y - this.px, 'star', 26, 1.5); this.hear('pq-land', q.x); Object.assign(m, { x: m.tx, z: m.tz, up: 0, busy: false }); }
    // Somebody blew on it. It rolls away, more surprised than sorry
    *blow(j, k) { const m = this.B.man(j, k), q = this.B.at(m.x, m.z); m.busy = true; for (let i = 0; i < 3; i++) this.burst(q.x - this.px * 1.5, q.y - this.px * (0.4 + i * 0.5), 'wind', 5, 1.4, 1); yield* this.over_(0.4, u => { m.lean = 0.3 * sin(u * 9) * u; }); this.lastWay = 2; yield* this.jail(j, k); }

    /* ---------- What flies about ---------- */

    burst(x, y, kind, n, power, side) { if (calm.matches) n = Math.min(n, 3); const [G, C] = PUFF[kind], u = this.px; for (let i = 0; i < n; i++) { const a = side ? (R() - 0.5) * 0.5 : kind === 'dust' ? PI + R() * PI : R() * TAU, v = u * power * (1.8 + R() * 3.6); this.puffs.push({ x, y, vx: Math.cos(a) * v, vy: sin(a) * v * (kind === 'dust' ? 0.4 : 0.8), t: 0, life: (kind === 'dust' ? 0.35 : 0.7) * (0.7 + R() * 0.8), c: C[R() * C.length | 0], g: G[R() * G.length | 0], s: u * (kind === 'dust' ? 0.42 : 0.5 + R() * 0.5), fall: kind === 'bubble' || kind === 'wind' ? -0.6 : kind === 'dust' ? 0 : 2.6 }); } this.B.touch(); }
    tick(dt) {
      this.t += dt; this.rattle(Math.min(dt, 0.03)); const c = this.cup, want = c.free ? 0.55 + 0.45 * sin(this.t * 3) : 0; if (Math.abs(want - c.glow) > 0.01) { c.glow += (want - c.glow) * Math.min(1, dt * 6); this.B.touch(); } if (c.held) { const lean = clamp(c.vx / 2600 / this.B.v.dpr, -0.42, 0.42); c.tilt += (lean - c.tilt) * Math.min(1, dt * 16); if (performance.now() - c.at > 60) { c.vx *= 0.8; c.vy *= 0.8; } this.B.touch(); } else if (c.free) { const wob = calm.matches ? 0 : Math.max(0, sin(this.t * 1.1)) ** 24; c.tilt = sin(this.t * 34) * 0.045 * wob; c.lift = wob * this.px * 0.14; if (wob > 0.02) this.B.touch(); }
      if (this.puffs.length) { for (const p of this.puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2.4; p.vy = p.vy * (1 - dt * 2.4) + p.fall * this.px * dt; } this.puffs = this.puffs.filter(p => p.t < p.life); this.B.touch(); } if (this.choices.length || this.lands.length || this.airs.length || this.halo) this.B.touch();
      for (const m of this.B.men) if (!m.busy) { const up = this.picked && m.j === this.picked.j && m.k === this.picked.k ? 0.42 + 0.06 * sin(this.t * 4) : this.hover && m.j === this.hover.j && m.k === this.hover.k ? 0.2 : 0; if (Math.abs(up - (m.up || 0)) > 0.004) { m.up = (m.up || 0) + (up - (m.up || 0)) * Math.min(1, dt * 15); this.B.touch(); } }
    }

    /* ---------- What is possible ---------- */

    pieceAt(x, y) { const B = this.B, V = B.v, X = (x - V.x0) * V.dpr, Y = y * V.dpr; let best = null, z = -99; for (const q of this.choices) { const m = B.man(q.j, q.k), p = B.at(m.x, m.z), w = p.s * 0.72, h = p.s * 2.15; if (Math.abs(X - p.x) < w && Y < p.y + p.s * 0.55 && Y > p.y - h && m.z > z) { z = m.z; best = q; } } return best; }
    landAt(x, y) { const B = this.B, V = B.v, X = (x - V.x0) * V.dpr, Y = y * V.dpr; let best = null, far = 1; for (const l of this.lands) { const p = B.at(l.x, l.z), d = Math.hypot((X - p.x) / p.s, (Y - p.y + p.s * 0.62) / p.s / 1.4); if (d < far) { far = d; best = l; } } return best; }
    // Where a piece and a heart overlap: which of the two did she mean?
    nearer(x, y, l, q) { const B = this.B, V = B.v, X = (x - V.x0) * V.dpr, Y = y * V.dpr, m = B.man(q.j, q.k), off = o => { const p = B.at(o.x, o.z); return Math.hypot(X - p.x, (Y - p.y + (0.62 + (o.up || 0)) * p.s) / 1.4); }; return off(l) <= off(m); }
    // A bead is a letter too: cream, with a dark edge
    bead(g, x, y, s, ch, col, a) { g.globalAlpha = a === undefined ? 1 : a; g.font = FONT + s + 'px ' + family; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = Math.max(2, s * 0.24); g.strokeStyle = DARK; g.strokeText(ch, x, y); g.fillStyle = col || CREAM; g.fillText(ch, x, y); g.globalAlpha = 1; }
    under(g) {
      const B = this.B, u = this.px, still = calm.matches; for (const q of this.choices) { const m = B.man(q.j, q.k); if (m.busy) continue; const p = B.at(m.x, m.z), on = this.picked && this.picked.j === q.j && this.picked.k === q.k || this.hover && this.hover.j === q.j && this.hover.k === q.k, k = (on ? 0.95 : 0.6) + (still ? 0 : 0.16 * sin(this.t * 3.4 + q.k)), r = p.s * 1.5; g.save(); g.translate(p.x, p.y); g.scale(1, 0.62); const l = g.createRadialGradient(0, 0, 0, 0, 0, r); l.addColorStop(0, 'rgba(255,236,170,' + 0.9 * k + ')'); l.addColorStop(0.5, 'rgba(255,206,120,' + 0.5 * k + ')'); l.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = l; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); const n = 9; for (let i = 0; i < n; i++) { const a = i / n * TAU + (still ? 0 : this.t * 0.5); this.bead(g, p.x + Math.cos(a) * p.s * 0.78, p.y + sin(a) * p.s * 0.46, u * 0.3, '●', on ? '#ffe08a' : CREAM, on ? 1 : 0.8); } }
      const show = this.lands.slice().sort((a, b) => b.to - a.to), seen = new Set(); for (const l of show) for (let s = l.from + 1; s < l.to; s++) { if (seen.has(s)) continue; seen.add(s); const q = B.P.at(l.j, s), p = B.at(q.x, q.z); this.bead(g, p.x, p.y, u * 0.34, '●', CREAM, 0.85); }
    }
    over(g) {
      const B = this.B, u = this.px, on = this.aim; for (const l of this.lands.slice().sort((a, b) => a.z - b.z)) { const p = B.at(l.x, l.z), hot = on === l, r = p.s * 1.3, a = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); a.addColorStop(0, 'rgba(255,232,160,' + (hot ? 0.95 : 0.6) + ')'); a.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = a; g.fillRect(p.x - r, p.y - r, r * 2, r * 2); if (l.hits.length) this.bead(g, p.x + u * 0.7, p.y - u * 1.5, u * 0.7, '✦', '#ffd76a'); B.piece(g, B.set, B.seats[l.j], p.x, p.y, p.s, { up: hot ? 0.16 : 0 }, hot ? 0.86 : 0.5); this.bead(g, p.x, p.y + u * 0.12, u * 0.62, '♥', hot ? '#ff8fae' : CREAM); if (l.label) this.label(g, p.x, p.y - p.s * 2.35, l.label, hot); }
      for (const air of this.airs) { const m = air.m, p = B.at(m.x, m.z), r = p.s * 1.7 * air.k, y = p.y - m.up * p.s - p.s * 0.85, n = 22; const c = g.createRadialGradient(p.x - r * 0.3, y - r * 0.35, r * 0.1, p.x, y, r); c.addColorStop(0, 'rgba(255,255,255,.34)'); c.addColorStop(0.7, 'rgba(180,220,255,.12)'); c.addColorStop(1, 'rgba(255,200,240,.3)'); g.fillStyle = c; g.beginPath(); g.arc(p.x, y, r, 0, TAU); g.fill(); g.font = FONT + u * 0.4 + 'px ' + family; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < n; i++) { const a = i / n * TAU + this.t * 0.8; g.fillStyle = ['#ffffff', '#c8f0ff', '#ffd0f0', '#fff2c4'][i & 3]; g.fillText('oO°o'[i & 3], p.x + Math.cos(a) * r, y + sin(a) * r); } this.bead(g, p.x - r * 0.42, y - r * 0.45, u * 0.5, '✦', '#ffffff', 0.9); }
      if (this.halo) { const m = this.halo.m, p = B.at(m.x, m.z), y = p.y - m.up * p.s - p.s * 0.7, r = p.s * 2.6; const c = g.createRadialGradient(p.x, y, 0, p.x, y, r); c.addColorStop(0, 'rgba(255,240,180,' + 0.62 * this.halo.k + ')'); c.addColorStop(1, 'rgba(255,220,140,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = c; g.fillRect(p.x - r, y - r, r * 2, r * 2); g.restore(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + this.t * 3; this.bead(g, p.x + Math.cos(a) * p.s * 1.3, y + sin(a) * p.s * 0.6, u * 0.42, '✦', '#ffe9a0', this.halo.k); } }
      this.paintCup(g); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const p of this.puffs) { g.globalAlpha = clamp((1 - p.t / p.life) * 1.6, 0, 1); g.font = FONT + p.s + 'px ' + family; g.fillStyle = p.c; g.fillText(p.g, p.x, p.y); } g.globalAlpha = 1;
    }
    // The number of squares, in the round hand of the site
    label(g, x, y, text, hot) { const s = Math.max(17 * this.B.v.dpr, this.px * 0.66); g.font = '400 ' + s + 'px Delius, ' + family; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = Math.max(s * 1.5, g.measureText(text).width + s * 0.8), h = s * 1.42; g.fillStyle = hot ? '#fff6f1' : 'rgba(46,14,30,.86)'; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.fillStyle = hot ? '#7c1f38' : '#fff6f1'; g.fillText(text, x, y + s * 0.06); }
  }
  return Show;
})();
