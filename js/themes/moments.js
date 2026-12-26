/* ========================================
   MOMENTS: how the activities of the house look while they last.
   js/data/activities.js says what there is to do and how often, this says what
   one sees and hears. The room (js/themes/cabin.js) starts and ends them.

     WOL.Moments.define('cook', {
       calm:  true       no kiss, no small gestures of the usual kind meanwhile
       firm:  true       never interrupted: whoever is called finishes first
       cast:  true       each of them moves on their own (see PUPPETS)
       begin(K, S, u, m)                 u: whoever does it (S.two, or one of S.solo). m: a bag for this moment
       tick(K, S, u, m, dt)              m.t = seconds since it began
       back(K, fb, S, u, m, p)           painted behind the person p, front(...) before them
       end(K, S, u, m)                   it is over, or somebody was called away
     })
     K is the kit of the room: its brushes (WOL.RoomKit) and the ones below.

   PUPPETS. In a moment with `cast` the pair is not one figure any more: m.cast
   holds { who, A, X, Z, h } for each of them, m.he and m.she the same by name. For
   somebody alone there is one. Nothing jumps: everything goes there first.
     K.go(m, p, x, z, then)              walks there
     K.sit(m, p, { x, z, seat, facing, pose })    sits down (seat: cm above the floor)
     K.lie(m, p, { x, z, h, side })      lies down on the back. side -1: head to the left
     K.pose(m, p, name, options), K.face(m, p, side)
   In small pictures and at the first look into a room all of it is over at once,
   so she finds them in the middle of it.

   Nobody is ever seen without clothes: whoever changes is behind something
   (steam, a screen, a blanket) from the first moment to the last.
   ======================================== */

(function (root) {
  const WOL = root.WOL, { clamp, lerp, smooth, damp, glyph, Noise, Color } = WOL, { noise2 } = Noise;
  const TAU = Math.PI * 2, defs = {}, M = {}, H = Color.hex;
  const G = {}; for (const c of "·.:'*+•●∙°✦✧|!-=~○o♥♡♪♫❄✻▀▄█zZ?") G[c] = glyph(c);
  const isCat = k => CHARACTERS[k].kind === 'cat', ease = u => u * u * (3 - 2 * u);
  M.define = (act, d) => { defs[act] = d; };
  M.has = act => !!defs[act];

  /* ---------- Beginning, middle and end ---------- */

  const kit = () => { const K = WOL.RoomKit; if (!K.full) { Object.assign(K, tools); K.full = true; } return K; };
  M.kit = kit; M.coloursOf = (A, who) => coloursOf(A, who);
  M.begin = function (S, u, first) {
    const d = defs[u.act]; u.m = null; if (!d) return;
    const m = u.m = { act: u.act, d, t: 0, fast: !!first || !!S.tiny, fly: [], cast: null, seed: S.rand() * 99, hide: 0, gone: 0 }, K = kit();
    if (d.cast) puppets(K, S, u, m);
    d.begin(K, S, u, m); m.fast = false;
  };
  M.tick = function (S, u, dt) {
    const m = u.m; if (!m) return; const K = kit(); m.t += dt; m.dt = dt;
    if (!m.over && m.d.tick) m.d.tick(K, S, u, m, dt);
    if (m.cast) for (const p of m.cast) step(K, S, u, m, p, dt);
    m.gone += ((m.hide ? 1 : 0) - m.gone) * damp(m.hide ? 5 : 3.4, dt);
    for (const f of m.fly) { f.t += dt; f.vh -= (f.g === undefined ? 520 : f.g) * dt; f.x += f.vx * dt; f.h += f.vh * dt; if (f.h < f.rest && f.vh < 0) { f.h = f.rest; if (f.land) { f.land(f); f.land = null; } f.vh = f.vh < -120 ? -f.vh * 0.25 : 0; f.vx *= 0.4; f.down = (f.down || 0) + dt; } }
    if (m.fly.length) m.fly = m.fly.filter(f => f.t < f.life && !f.gone);
  };
  // Says whether they need a moment to come back to where they stood
  M.end = function (S, u) {
    const m = u.m; if (!m || m.over) return false; const K = kit(); m.over = true; m.ends = 0; if (m.d.end) m.d.end(K, S, u, m);
    if (m.cast) { const f = u.place.front || [u.place.x, u.place.z], two = m.cast.length > 1; m.back = 0; for (const p of m.cast) { const at = [f[0] + (two ? p.who === 'he' ? -27 : 27 : 0), f[1]]; const walk = () => K.go(m, p, at[0], at[1], () => { p.home = true; }); if (p.lieTo) K.rise(m, p, walk); else if (p.A.sits) K.getUp(m, p, walk); else walk(); } return true; }
    if (m.hide || m.gone > 0.05 || m.slow) return true;
    u.m = null; return false;
  };
  // Back again? Then the room goes on with them
  M.back = function (S, u, dt) {
    const m = u.m; if (!m) return true; m.ends += dt;
    if (m.cast) { if (!m.cast.every(p => p.home) && m.ends < 9) return false; } else if (m.ends < (m.slow || 0) || m.gone > 0.06 && m.ends < 3) return false;
    if (m.cast && m.cast.length === 1) { const p = m.cast[0]; p.A.tilt = 0; }
    u.m = null; return true;
  };
  M.firm = u => !!u.m && !!u.m.d.firm && !u.m.over;
  M.calm = u => !!u.m && (!!u.m.d.calm || !!u.m.cast);
  M.hidden = u => !!u.m && (!!u.m.hide || u.m.gone > 0.6);
  M.cast = u => u.m && u.m.cast;

  /* ---------- Puppets ---------- */

  function puppets(K, S, u, m) {
    const solo = !!u.who, A0 = solo ? u.A : S.couple, seat = u.place.seat, sits = A0.sits;
    m.cast = (solo ? [u.who] : ['he', 'she']).map(who => {
      const p = { who, X: A0.X, Z: A0.Z, h: 0, seat: sits ? seat || 0 : null, lieAt: 0, lieTo: 0, shine: 0 };
      if (solo) p.A = A0; else {
        p.X += (who === 'he' ? -1 : 1) * 0.13 * 175;
        p.A = WOL.placeCouple(S, { only: who, x: S.cols / 2, y: S.rows / 2, scale: 175 * S.P.s(p.Z), pose: sits ? 'sitting' : 'standing', sit: sits, facing: A0.facing, context: 'default', lighting: { rimSide: -1, rimPower: 0.5, show: 0.86 } });
        const own = A0.house === 'robe' && A0.own && A0.own[who === 'he' ? 'him' : 'her']; if (own) { p.A.dress({ [who === 'he' ? 'him' : 'her']: own }); p.A.house = 'robe'; }     // still in bathrobes
        K.stand(S, p.A, p.X, p.Z, 0); if (sits) p.A.seat = (seat || 0) * p.A.at.scale / 175;
      }
      m[who] = p; return p;
    });
  }
  function step(K, S, u, m, p, dt) {
    const A = p.A, w = p.way, l = p.slide;
    if (w) {
      w.t = Math.min(w.long, w.t + dt); const e = ease(w.long ? w.t / w.long : 1), x = lerp(w.x0, w.x, e), z = lerp(w.z0, w.z, e);
      A.travel(Math.hypot((x - p.X) * 0.35, z - p.Z) / 175); p.X = x; p.Z = z;
      if (w.t >= w.long) { p.way = null; A.pose('standing', { seconds: 0.4 }); if (w.then) w.then(p); }
    } else if (l) {
      l.t = Math.min(l.long, l.t + dt); const e = ease(l.long ? l.t / l.long : 1);
      p.X = lerp(l.x0, l.x, e); p.Z = lerp(l.z0, l.z, e); p.h = lerp(l.h0, l.h, e); if (l.lie !== undefined) p.lieAt = lerp(l.lie0, l.lie, e);
      if (l.t >= l.long) { p.slide = null; if (l.then) l.then(p); }
    }
    K.stand(S, A, p.X, p.Z, p.h); A.tilt = p.lieAt * Math.PI / 2; if (A.sits) A.seat = (p.seat || 0) * A.at.scale / 175;
    if ((p.shine -= dt) <= 0) { p.shine = 1 / 16; K.shineOn(S, A, p.X, p.Z, 60 + p.h); }
    A.update(dt);
  }

  /* ---------- Tools for every moment ---------- */

  // For the water: the one she put on last, or the one that hangs ready in the tent
  const swimwear = k => { if (typeof Catalog === 'undefined' || typeof GameState === 'undefined') return 'home-swim-' + k; const l = Catalog.all(o => o.swim && !o.home && o.who === k && GameState.owns(o.id)), on = l.find(o => ['sunny-bliss', 'default'].some(c => (GameState.look(k, c) || {}).dress === o.id)); return (on || l[l.length - 1] || { id: 'home-swim-' + k }).id; };
  const tools = {
    GL: G, hex: H,
    go(m, p, x, z, then, fast) {
      if (m.fast) { p.X = x; p.Z = z; p.way = null; if (then) then(p); return; }
      const d = Math.hypot(x - p.X, z - p.Z); if (d < 5) { if (then) then(p); return; }
      p.way = { x0: p.X, z0: p.Z, x, z, t: 0, long: d / (62 * (fast || 1)) + 0.25, then }; p.seat = null; p.h = 0;
      p.A.pose(fast > 1.4 ? 'running' : 'walking', { seconds: 0.35 }); p.A.face(Math.abs(x - p.X) > Math.abs(z - p.Z) * 0.8 ? x > p.X ? 'right' : 'left' : z > p.Z ? 'front' : 'away', 0.4);
    },
    slide(m, p, to, long, then) { const o = Object.assign({ x: p.X, z: p.Z, h: p.h }, to); if (m.fast) { p.X = o.x; p.Z = o.z; p.h = o.h; if (o.lie !== undefined) p.lieAt = o.lie; if (then) then(p); return; } p.slide = Object.assign({ x0: p.X, z0: p.Z, h0: p.h, lie0: p.lieAt, t: 0, long, then }, o); },
    sit(m, p, o, then) {
      const A = p.A; p.seat = o.seat || 0; A.seat = p.seat * A.at.scale / 175; p.rise = [p.X, p.Z]; if (o.facing) A.face(o.facing, m.fast ? 0 : 0.5);
      if (!A.sits || o.pose) A.pose(o.pose || 'sitting', { sit: true, seconds: m.fast ? 0 : 1.1, look: o.look });
      this.slide(m, p, { x: o.x === undefined ? p.X : o.x, z: o.z === undefined ? p.Z : o.z }, 1, then);
    },
    getUp(m, p, then) { const r = p.rise || [p.X, p.Z + 22]; p.A.pose('standing', { seconds: m.fast ? 0 : 0.9 }); this.slide(m, p, { x: r[0], z: r[1], h: 0 }, 0.9, q => { q.seat = null; if (then) then(q); }); },
    lie(m, p, o, then) { p.rise = [o.outX === undefined ? p.X : o.outX, o.outZ === undefined ? p.Z : o.outZ]; p.lieTo = o.side; p.A.face(o.facing || 'front', m.fast ? 0 : 0.6); p.A.pose('standing', { seconds: m.fast ? 0 : 0.8, look: 'out' }); this.slide(m, p, { x: o.x, z: o.z, h: o.h, lie: o.side }, 1.5, then); },
    rise(m, p, then) { p.lieTo = 0; p.A.pose('standing', { seconds: 0.5 }); this.slide(m, p, { x: p.rise[0], z: p.rise[1], h: 0, lie: 0 }, 1.3, then); },
    pose(m, p, name, o) { (p.A || p).pose(name, Object.assign({}, m.fast ? { seconds: 0 } : {}, o)); },
    face(m, p, side) { (p.A || p).face(side, m.fast ? 0 : 0.5); },
    // Room coordinates in cm to cells, and how many cells one cm is there
    at(S, x, h, z) { const P = S.P; return { x: P.X(x, z) - S.cam, y: P.Y(h, z) / P.a, s: P.s(z) }; },
    light(S, x, h, z, least) { const c = this.lightAt(S, x, h, z, [0, 0, 0]); for (let i = 0; i < 3; i++) c[i] = clamp(c[i], least || 0.42, 1.4); return c; },
    // A small drawing with its middle at x, y (cells)
    put(fb, S, name, draw, w, h, x, y, s, c, alpha) { const b = this.prop(S, name, draw, w, h, s); this.blitLit(fb, b, x - b.cols / 2, y - b.rows / 2, c, alpha === undefined ? 1 : alpha); return b; },
    // Something that flies: x, z, h in cm. rest: where it comes down
    toss(m, o) { if (m.fast) return; m.fly.push(Object.assign({ t: 0, vx: 0, vh: 300, rest: 0, life: 3, w: 20, high: 12 }, o)); },
    flying(fb, S, m, front) { for (const f of m.fly) { if (!!f.behind === !!front) continue; const q = this.at(S, f.x, f.h, f.z), k = f.spin ? Math.round(f.t * f.spin) % 4 : 0, d = f.spin ? (c, w, h) => { c.translate(w / 2, h / 2); c.rotate(k * Math.PI / 2 + 0.4); c.translate(-w / 2, -h / 2); f.draw(c, w, h); } : f.draw; const big = f.spin ? Math.max(f.w, f.high) : 0; this.put(fb, S, f.name + (f.spin ? k : ''), d, big || f.w, big || f.high, q.x, q.y, q.s, this.light(S, f.x, f.h, f.z), clamp((f.life - f.t) * 2.5, 0, 1)); } },
    // Air: steam, notes, hearts, sleep
    steam(S, x, y, n, wide) { const R = S.rand; for (let i = 0; i < n; i++) this.mote(S, { x: x + (R() - 0.5) * (wide || 6), y: y - R() * 1.5, vy: -1.4 - R() * 1.8, life: 1.4 + R() * 1.4, wait: R() * 0.5, g: [G['~'], G['∙'], G['°'], G['o']][R() * 4 | 0], c: this.STEAM, glow: 0.1, sway: 3 }); },
    notes(S, x, y, n) { const R = S.rand; for (let i = 0; i < (n || 1); i++) this.mote(S, { x: x + (R() - 0.5) * 3, y, vx: (R() - 0.5) * 3, vy: -1.6 - R() * 1.5, life: 2.2 + R() * 1.4, g: R() < 0.5 ? G['♪'] : G['♫'], c: this.NOTES[R() * 4 | 0], glow: 0.45, sway: 5 }); },
    love(S, x, y, n) { const R = S.rand; for (let i = 0; i < n; i++) this.mote(S, { x: x + (R() - 0.5) * 7, y: y - R(), vx: (R() - 0.5) * 3, vy: -2 - R() * 2, life: 1.6 + R(), wait: R() * 0.3, g: R() < 0.7 ? G['♥'] : G['♡'], c: this.PINKS[R() * 6 | 0], glow: 0.55 }); },
    sleepy(S, p, m, dt) { m.zz = (m.zz === undefined ? 1 : m.zz) - dt; if (m.zz > 0) return; m.zz = 1.5 + S.rand() * 1.4; const h = p.A.anchor('heads'); this.mote(S, { x: h.x + 2, y: h.y - 2, vx: 1.2, vy: -1.3, life: 2.8, g: S.rand() < 0.5 ? G.z : G.Z, c: [0.82, 0.86, 1], glow: 0.25, sway: 1.2 }); },
    // Every so many seconds, never on the beat
    every(m, key, dt, a, b, fn) { const k = 'n_' + key; if (m[k] === undefined) m[k] = a * 0.6; if ((m[k] -= dt) <= 0) { m[k] = a + Math.random() * (b - a); fn(); } },
    say(S, unit, text, left) { if (!S.tiny) (S.says = S.says || []).push({ unit, text, left: left || 2.2 }); },
    who: u => u.who || 'two',
    body: (S, u) => u.who ? u.A : S.couple,
    thing: (S, u) => S.byKey.get(u.place.key),
    /* Animals come to watch. spots: [[x, z, look], ...] from the best place on */
    gather(S, kinds, spots, o) {
      if (S.tiny) return; let n = 0; const used = new Set(S.pets.filter(q => q.to && q.to.key === 'watch' || q.spot && q.spot.key === 'watch').map(q => q.kind));
      const list = S.pets.filter(q => (!kinds || kinds.includes(q.kind)) && !used.has(q.kind) && (q.mode === 'stay' && !q.A.busy && !WOL.Household.goal(q.kind))).sort(() => S.rand() - 0.5);
      for (const q of list) { const p = spots[n++]; if (!p) break; if (!this.free(S, p[0], p[1], 0, q)) { continue; } this.wakePet(S, q, Object.assign({ key: 'watch', x: p[0], z: p[1], h: 0, pose: 'sitting', base: p[1], order: null, look: p[2], long: 22 }, o)); }
    },
    // One animal onto something: a bed, a lap, a table
    perch(S, kind, o) { const q = S.pets.find(q => q.kind === kind); if (S.tiny || !q || q.mode !== 'stay' || q.A.busy || WOL.Household.goal(q.kind) || q.spot && q.spot.key === o.key) return false; this.wakePet(S, q, Object.assign({ pose: 'sleeping', long: 60 }, o)); return true; },
    // What each of them wears: their own things (null), 'robe' or 'pajamas'
    wear(A, who, kind) { const k = who === 'he' ? 'him' : 'her'; if (kind === 'swim') { A.dress({ [k]: { dress: swimwear(k), shoes: 'home-bare' } }); A.house = 'swim'; return; } A.dress(kind ? { [k]: kind === 'robe' ? { outer: 'home-robe-' + k, shoes: 'home-slippers' } : { dress: 'home-pajamas-' + k, shoes: 'home-slippers' } } : null); A.house = kind || ''; }
  };

  /* ---------- Small drawings, in cm ---------- */

  const D = M.D = {
    pancake(c, w, h) { c.fillStyle = '#a8642c'; c.beginPath(); c.ellipse(w / 2, h * 0.58, w * 0.48, h * 0.4, 0, 0, 7); c.fill(); c.fillStyle = '#edb45f'; c.beginPath(); c.ellipse(w / 2, h * 0.42, w * 0.46, h * 0.36, 0, 0, 7); c.fill(); c.fillStyle = '#c98238'; c.beginPath(); c.ellipse(w * 0.45, h * 0.42, w * 0.26, h * 0.18, 0, 0, 7); c.fill(); },
    pan(c, w, h) { c.fillStyle = '#3c3a46'; c.beginPath(); c.roundRect(0, h * 0.2, w * 0.66, h * 0.6, h * 0.3); c.fill(); c.fillStyle = '#6d6b7c'; c.fillRect(w * 0.05, h * 0.2, w * 0.54, h * 0.22); c.strokeStyle = '#8a5a3c'; c.lineWidth = h * 0.24; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.66, h * 0.4); c.lineTo(w * 0.96, h * 0.26); c.stroke(); },
    plate(c, w, h) { c.fillStyle = '#b9c8dc'; c.beginPath(); c.ellipse(w / 2, h * 0.82, w * 0.49, h * 0.17, 0, 0, 7); c.fill(); c.fillStyle = '#f7fbff'; c.beginPath(); c.ellipse(w / 2, h * 0.76, w * 0.48, h * 0.16, 0, 0, 7); c.fill(); for (let i = 0; i < 3; i++) { c.save(); c.translate(w * 0.2, h * (0.52 - i * 0.16)); D.pancake(c, w * 0.6, h * 0.3); c.restore(); } c.fillStyle = '#fff3c0'; c.fillRect(w * 0.42, h * 0.16, w * 0.15, h * 0.12); },
    tray(c, w, h) { c.fillStyle = '#8a5a38'; c.beginPath(); c.roundRect(0, h * 0.72, w, h * 0.22, 3); c.fill(); c.fillStyle = '#c48a55'; c.fillRect(0, h * 0.7, w, h * 0.1); c.save(); c.translate(w * 0.3, h * 0.02); D.plate(c, w * 0.4, h * 0.74); c.restore(); for (const [x, k] of [[0.08, '#e87a90'], [0.78, '#6fa3c8']]) { c.fillStyle = k; c.beginPath(); c.roundRect(w * x, h * 0.36, w * 0.14, h * 0.36, 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(w * (x + 0.02), h * 0.42, w * 0.03, h * 0.24); } },
    stick(c, w, h) { c.strokeStyle = '#8f6238'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(w, h * 0.72); c.lineTo(w * 0.12, h * 0.4); c.stroke(); c.fillStyle = '#fff8ee'; c.beginPath(); c.roundRect(0, h * 0.08, w * 0.24, h * 0.62, 3); c.fill(); c.fillStyle = 'rgba(214,150,84,.65)'; c.fillRect(0, h * 0.5, w * 0.24, h * 0.2); },
    stickR(c, w, h) { c.translate(w, 0); c.scale(-1, 1); D.stick(c, w, h); },
    // Clothes that fly: in the colours of whoever wore them
    shirt: col => (c, w, h) => { c.fillStyle = col; c.beginPath(); c.moveTo(w * 0.3, h * 0.08); c.lineTo(w * 0.7, h * 0.08); c.lineTo(w, h * 0.3); c.lineTo(w * 0.86, h * 0.5); c.lineTo(w * 0.72, h * 0.38); c.lineTo(w * 0.72, h * 0.96); c.lineTo(w * 0.28, h * 0.96); c.lineTo(w * 0.28, h * 0.38); c.lineTo(w * 0.14, h * 0.5); c.lineTo(0, h * 0.3); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(w * 0.3, h * 0.14, w * 0.12, h * 0.7); },
    pants: col => (c, w, h) => { c.fillStyle = col; c.beginPath(); c.moveTo(w * 0.18, 0); c.lineTo(w * 0.82, 0); c.lineTo(w * 0.94, h); c.lineTo(w * 0.6, h); c.lineTo(w * 0.5, h * 0.36); c.lineTo(w * 0.4, h); c.lineTo(w * 0.06, h); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(w * 0.18, 0, w * 0.64, h * 0.1); },
    sock: col => (c, w, h) => { c.fillStyle = col; c.beginPath(); c.roundRect(w * 0.1, 0, w * 0.42, h * 0.8, 2); c.roundRect(w * 0.1, h * 0.52, w * 0.84, h * 0.42, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(w * 0.1, h * 0.06, w * 0.42, h * 0.14); },
    duck(c, w, h) { c.fillStyle = '#ffd24a'; c.beginPath(); c.ellipse(w * 0.46, h * 0.68, w * 0.42, h * 0.28, 0, 0, 7); c.fill(); c.beginPath(); c.arc(w * 0.7, h * 0.32, w * 0.24, 0, 7); c.fill(); c.fillStyle = '#fff0a8'; c.beginPath(); c.ellipse(w * 0.4, h * 0.6, w * 0.2, h * 0.11, 0, 0, 7); c.fill(); c.fillStyle = '#f08a3c'; c.fillRect(w * 0.88, h * 0.28, w * 0.12, h * 0.12); c.fillStyle = '#2a1a1a'; c.fillRect(w * 0.72, h * 0.22, w * 0.08, h * 0.1); },
    foam(c, w, h) { for (const [x, y, r] of [[0.14, 0.6, 0.13], [0.32, 0.42, 0.17], [0.52, 0.52, 0.16], [0.7, 0.38, 0.17], [0.87, 0.6, 0.13]]) { const g = c.createRadialGradient(w * x - 2, h * y - 3, 0, w * x, h * y, w * r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#e3f2fb'); g.addColorStop(1, '#a9cbe0'); c.fillStyle = g; c.beginPath(); c.arc(w * x, h * y, w * r, 0, 7); c.fill(); } },
    puff(c, w, h) { c.translate(w / 2, h / 2); c.scale(1, h / w); const g = c.createRadialGradient(0, 0, 0, 0, 0, w / 2); g.addColorStop(0, 'rgba(240,248,255,.95)'); g.addColorStop(0.45, 'rgba(228,240,250,.6)'); g.addColorStop(1, 'rgba(220,234,248,0)'); c.fillStyle = g; c.fillRect(-w / 2, -w / 2, w, w); },
    bench(c, w, h) { c.fillStyle = '#3a1a14'; for (const x of [w * 0.1, w * 0.86]) c.fillRect(x, h * 0.3, w * 0.05 + 2, h * 0.7); const g = c.createLinearGradient(0, 0, 0, h * 0.36); g.addColorStop(0, '#d8708c'); g.addColorStop(1, '#7a2c48'); c.fillStyle = g; c.beginPath(); c.roundRect(0, 2, w, h * 0.32, 5); c.fill(); c.fillStyle = '#5a2c20'; c.fillRect(2, h * 0.32, w - 4, h * 0.1); },
    guitar(c, w, h) {
      c.translate(w * 0.32, h * 0.56); c.rotate(-0.2); const g = c.createLinearGradient(0, -20, 0, 20); g.addColorStop(0, '#f0b468'); g.addColorStop(0.5, '#d8924a'); g.addColorStop(1, '#8a4a24'); c.fillStyle = g; c.beginPath(); c.ellipse(-11, 0, 15, 17, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(9, 0, 12, 13, 0, 0, 7); c.fill(); c.fillStyle = '#3a1f1a'; c.beginPath(); c.arc(4, 0, 5, 0, 7); c.fill(); c.fillRect(-16, -5, 4, 10); c.fillStyle = '#7a4a30'; c.fillRect(8, -3.4, 42, 6.8); c.fillStyle = '#4a2a20'; c.fillRect(49, -5, 11, 10); c.fillStyle = '#f0dcb0'; for (let i = 0; i < 4; i++) c.fillRect(20 + i * 8, -3.4, 1.4, 6.8); c.strokeStyle = 'rgba(255,248,230,.8)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-14, 0); c.lineTo(52, 0); c.stroke();
    },
    // The quilt of the bed, drawn up over whoever lies in it. two: over both
    quilt: (two, b) => (c, w, h) => {
      const cols = ['#b83a58', '#e8b86a', '#7f9fc4', '#7f9a55', '#e7a0a4', '#f0dcc0'], top = h * (0.1 - b * 0.02);
      c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.3); c.bezierCurveTo(w * 0.02, top, w * 0.16, top - h * 0.03, w * 0.3, top + h * 0.03); c.bezierCurveTo(w * 0.5, top + h * 0.1, w * 0.62, top + h * 0.02, w * 0.8, top + h * 0.05); c.bezierCurveTo(w * 0.94, top + h * 0.02, w, h * 0.22, w, h * 0.4); c.lineTo(w, h * 0.98); c.closePath(); c.save(); c.clip();
      for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { c.fillStyle = cols[(i * 2 + j * 3 + (i * j) % 2) % 6]; c.fillRect(i * 16, j * 15, 16.4, 15.4); if ((i + j) % 3 === 0) { c.fillStyle = 'rgba(255,244,226,.8)'; c.beginPath(); c.arc(i * 16 + 8, j * 15 + 7, 3.6, 0, 7); c.fill(); } }
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,246,230,.42)'); g.addColorStop(0.32, 'rgba(255,246,230,.06)'); g.addColorStop(0.55, 'rgba(60,20,50,.12)'); g.addColorStop(1, 'rgba(50,14,44,.55)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      if (two) { c.strokeStyle = 'rgba(70,24,54,.38)'; c.lineWidth = 5; c.beginPath(); c.moveTo(w * 0.08, h * 0.42); c.bezierCurveTo(w * 0.35, h * 0.36, w * 0.65, h * 0.46, w * 0.94, h * 0.4); c.stroke(); }
      c.fillStyle = '#fbead0'; c.fillRect(0, 0, 11, h); c.fillStyle = 'rgba(120,70,60,.35)'; c.fillRect(9, 0, 3, h); c.restore();
    },
    candle(c, w, h) { c.fillStyle = '#fff1d8'; c.fillRect(w * 0.36, h * 0.42, w * 0.28, h * 0.5); c.fillStyle = '#d9a04a'; c.beginPath(); c.ellipse(w / 2, h * 0.94, w * 0.42, h * 0.07, 0, 0, 7); c.fill(); c.fillStyle = '#ff9a3c'; c.beginPath(); c.ellipse(w / 2, h * 0.26, w * 0.17, h * 0.17, 0, 0, 7); c.fill(); c.fillStyle = '#fff0b0'; c.beginPath(); c.ellipse(w / 2, h * 0.28, w * 0.09, h * 0.1, 0, 0, 7); c.fill(); },
    supper(c, w, h) { c.fillStyle = '#f7fbff'; c.beginPath(); c.ellipse(w / 2, h * 0.76, w * 0.49, h * 0.2, 0, 0, 7); c.fill(); c.strokeStyle = '#f2cf72'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(w / 2, h * (0.62 - i * 0.05), w * (0.32 - i * 0.05), h * 0.15, 0, 0, 7); c.stroke(); } c.fillStyle = '#d9484f'; c.beginPath(); c.ellipse(w / 2, h * 0.38, w * 0.14, h * 0.13, 0, 0, 7); c.fill(); },
    glass(c, w, h) { c.fillStyle = 'rgba(214,72,96,.95)'; c.beginPath(); c.moveTo(w * 0.1, h * 0.06); c.lineTo(w * 0.9, h * 0.06); c.quadraticCurveTo(w * 0.9, h * 0.5, w * 0.5, h * 0.54); c.quadraticCurveTo(w * 0.1, h * 0.5, w * 0.1, h * 0.06); c.fill(); c.fillStyle = '#e8f2fa'; c.fillRect(w * 0.42, h * 0.5, w * 0.16, h * 0.4); c.fillRect(w * 0.18, h * 0.88, w * 0.64, h * 0.1); },
    mist(c, w, h) { c.strokeStyle = 'rgba(255,120,150,.95)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(w / 2, h * 0.92); c.bezierCurveTo(-w * 0.22, h * 0.36, w * 0.24, -h * 0.16, w / 2, h * 0.32); c.bezierCurveTo(w * 0.76, -h * 0.16, w * 1.22, h * 0.36, w / 2, h * 0.92); c.stroke(); },
    gift(c, w, h) { c.fillStyle = '#e8597c'; c.fillRect(0, h * 0.25, w, h * 0.75); c.fillStyle = '#ffd98a'; c.fillRect(w * 0.42, h * 0.1, w * 0.16, h * 0.9); }
  };
  const paint = (rgb, or) => { const c = rgb || or; return 'rgb(' + c.map(v => Math.round(clamp(v, 0, 1) * 255)).join(',') + ')'; };

  /* ---------- The bed ----------
     Clothed, under the blanket, and that is all. The night things are put on
     while the blanket covers them. */

  const bedOf = (S, T) => { const f = T.flip ? -1 : 1; return { f, at: x => T.x + f * (x - T.it.w / 2), z: T.z + 3 }; };
  define_sleep('sleep');
  function define_sleep(act) {
    M.define(act, {
      cast: true, calm: true,
      begin(K, S, u, m) {
        const T = K.thing(S, u), B = bedOf(S, T), outZ = Math.min(K.DEEP - 10, T.z + 40); m.up = m.fast ? 1 : 0; m.B = B; m.T = T; m.long = 0; K.shoo(S, m, [T.key]);
        m.cast.forEach((p, i) => {
          const he = p.who === 'he', two = m.cast.length > 1;
          const bed = () => K.lie(m, p, { x: B.at(he ? 216 : 194), z: B.z + (he ? 0 : 0.2), h: two ? he ? 74 : 50 : 62, side: -B.f, outX: B.at(150 + i * 26), outZ }, () => { m.night = 1; });
          if (m.fast) { K.wear(p.A, p.who, 'pajamas'); bed(); return; }
          K.slide(m, p, {}, 0.3 + i * 0.7, bed);
        });
      },
      tick(K, S, u, m, dt) {
        const lying = m.cast.every(p => Math.abs(p.lieAt) > 0.6); m.up += ((lying ? 1 : 0) - m.up) * damp(2.6, dt);
        if (m.up > 0.92 && !m.dressed) { m.dressed = true; for (const p of m.cast) K.wear(p.A, p.who, 'pajamas'); }
        if (m.up < 0.9) return; m.long += dt;
        if (m.long < 4 && m.cast.length > 1) { if (!m.kissed && m.long > 1.6) { m.kissed = true; const h = m.he.A.anchor('heads'); K.love(S, h.x + 2, h.y - 2, 5); S.sound('kiss', { x: K.across(S, m.T.x, m.T.z) }); } return; }
        K.sleepy(S, m.cast[S.rand() * m.cast.length | 0], m, dt); K.every(m, 'breath', dt, 3.6, 4.4, () => S.sound('sleep', { x: K.across(S, m.T.x, m.T.z) }));
        // Everybody climbs in, one after the other
        const B = m.B, T = m.T, key = T.key, spots = { luna: { key: key + '-head', x: B.at(m.cast.length > 1 ? 40 : 36), h: 92, pose: 'loaf' }, pup: { key: key + '-feet', x: B.at(184), h: 80 }, cat: { key: key + '-knees', x: B.at(134), h: 84 } }, climb = k => K.perch(S, k, Object.assign({ z: B.z + 1, order: T.z + 6, base: T.z + 34 }, spots[k]));
        // "Buenas noches": these two, and then nobody moves any more
        if (S.hush) { for (const [k, at] of [['luna', 0.4], ['pup', 2.2]]) if (m.long > at && !m['in_' + k] && climb(k)) m['in_' + k] = 1; return; }
        K.every(m, 'pile', dt, 4, 9, () => {
          if (!climb(['luna', 'pup', 'cat'][m.n = ((m.n || 0) + 1) % 3])) K.gather(S, ['dog', 'saga'], [[B.at(170), T.z + 58, 'left'], [B.at(60), T.z + 62, 'right']], { pose: 'sleeping', long: 60 });
        });
      },
      front(K, fb, S, u, m, p) {
        if (p !== m.cast[m.cast.length - 1]) return;
        const B = m.B, T = m.T, w = 134, h = 92, s = S.P.s(B.z), b = Math.round((0.5 + 0.5 * Math.sin(m.t * 1.7)) * 2), two = m.cast.length > 1, q = K.prop(S, 'quilt' + (two ? 2 : 1) + b + (B.f < 0 ? 'L' : ''), (c, W, H2) => { if (B.f < 0) { c.translate(W, 0); c.scale(-1, 1); } D.quilt(two, b)(c, W, H2); }, w, h, s), a = K.at(S, B.at(141), 14, B.z), light = K.light(S, T.x, 70, T.z + 10), y = Math.round(a.y - q.rows + (1 - m.up) * q.rows * 0.55), x = Math.round(a.x - q.cols / 2), foot = Math.round(a.y);
        for (let r = 0; r < q.rows && y + r <= foot; r++) K.rowLit(fb, q, r, x, y + r, light, Math.min(1, m.up * 3));
      },
      // They get up behind the raised blanket: day clothes again
      end(K, S, u, m) { for (const p of m.cast) K.wear(p.A, p.who, null); for (const q of S.pets) if (q.spot && String(q.spot.key).startsWith(m.T.key + '-')) q.left = Math.min(q.left, 0.5 + S.rand() * 2); }
    });
  }

  // Breakfast in bed: they sit there with the tray between them
  M.define('breakfast', {
    calm: true,
    begin(K, S, u, m) { const A = K.body(S, u); K.shoo(S, m, [u.place.key]); K.pose(m, A, u.who ? 'sitting' : 'leaning-together', { sit: true, look: 'down' }); if (!u.who) u.want.cover = 1; if (!m.fast) { K.hearts(S, 6, A); S.sound('cup', { x: K.across(S, u.place.x, u.place.z) }); } },
    tick(K, S, u, m, dt) {
      const A = K.body(S, u), p = u.place; K.every(m, 'bite', dt, 3, 6, () => { S.sound(S.rand() < 0.5 ? 'cup' : 'munch', { x: K.across(S, p.x, p.z) }); if (!A.busy) S.rand() < 0.4 ? A.laugh(1.6) : A.look(S.rand() < 0.5 ? 'each' : 'down'); });
      if (m.t > 3) K.every(m, 'come', dt, 5, 9, () => K.perch(S, 'pup', { key: p.key + '-feet', x: p.x + 74, z: p.z + 1, h: 60, order: p.z + 4, base: p.z + 30, pose: 'sitting', long: 24, look: 'left' }));
    },
    front(K, fb, S, u, m) { const A = K.body(S, u), h = A.anchor('hands'), s = S.P.s(u.place.z); K.put(fb, S, 'tray', D.tray, 58, 30, h.x, h.y - 4 * s, s, K.light(S, u.place.x, 70, u.place.z + 8)); }
  });

  /* ---------- Kitchen ---------- */

  M.define('cook', {
    calm: true,
    begin(K, S, u, m) { const A = K.body(S, u); A.busyness = 1; K.pose(m, A, 'working', { look: 'down' }); m.flips = 0; m.T = K.thing(S, u); if (!m.fast) S.sound('pour', { x: K.across(S, m.T.x, 0) }); },
    tick(K, S, u, m, dt) {
      const A = K.body(S, u), T = m.T, x = K.across(S, T.x, T.z), R = S.rand, px = T.x + (T.flip ? -1 : 1) * 24;
      K.every(m, 'sizzle', dt, 1.6, 2.6, () => { S.sound('sizzle', { x }); const q = K.at(S, px, 104, T.z); K.steam(S, q.x, q.y, 3, 4); });
      if (m.t > 2) K.every(m, 'flip', dt, 3.4, 6, () => {
        const n = ++m.flips, dog = S.pets.find(q => !isCat(q.kind) && q.mode === 'stay' && q.spot && q.spot.key === 'watch');
        S.sound('flip', { x });
        // Every now and then one goes its own way: the dogs know
        if (dog && n % 3 === 0) K.toss(m, { name: 'cake', draw: D.pancake, w: 26, high: 11, x: px, z: T.z + 20, h: 104, vx: (dog.A.X - px) / 1.15, vh: 270, life: 1.5, rest: 14, land: f => { f.gone = true; dog.A.pose('jumping', { seconds: 0.2, then: [0.4, 'happy', 2, 'sitting'] }); S.sound('hop', { x: K.across(S, dog.A.X, dog.A.Z) }); const h = dog.A.anchor('head'); K.love(S, h.x, h.y - 1, 4); if (!A.busy) { A.laugh(2); } } });
        else K.toss(m, { name: 'cake', draw: D.pancake, w: 26, high: 11, x: px, z: T.z + 6, h: 104, vh: 330 + R() * 60, life: 1.32, rest: 100, land: f => { f.gone = true; S.sound('sizzle', { x }); } });
      });
      K.every(m, 'flour', dt, 5, 9, () => { const h = A.anchor('hands'); for (let i = 0; i < 9; i++) K.mote(S, { x: h.x + (R() - 0.5) * 6, y: h.y - R() * 2, vx: (R() - 0.5) * 6, vy: -1.4 + R() * 1.6, life: 0.9 + R() * 0.8, g: R() < 0.5 ? K.GL['·'] : K.GL['°'], c: [1, 0.98, 0.94], glow: 0.05 }); });
      if (m.t > 1.5 && !m.called) { m.called = true; WOL.Household.smell && WOL.Household.smell(S.cabin ? S.cabin.room : WOL.CabinRoom.where); }
      K.every(m, 'dogs', dt, 4, 8, () => K.gather(S, ['dog', 'saga', 'pup'], [[u.place.x + 74, u.place.z + 26, 'left'], [u.place.x - 74, u.place.z + 30, 'right'], [u.place.x + 118, u.place.z + 50, 'left'], [u.place.x - 30, u.place.z + 66, 'away']]));
      m.plate = Math.min(3, m.flips / 2 | 0);
    },
    back(K, fb, S, u, m) { const T = m.T, f = T.flip ? -1 : 1, q = K.at(S, T.x + f * 26, 95, T.z + 2), c = K.light(S, T.x, 90, T.z + 20); K.put(fb, S, 'pan', D.pan, 44, 14, q.x, q.y, q.s, c); K.flying(fb, S, m, false); },
    front(K, fb, S, u, m) { K.flying(fb, S, m, true); },
    end(K, S, u, m) { const A = K.body(S, u); A.busyness = undefined; if (m.t < 12) return; S.sound('cup', { x: K.across(S, m.T.x, 0) });
      // Whoever cooked alone sometimes carries it upstairs on a tray, for the other one
      const W = WOL.Household, bed = 'nieve/dormitorio', other = u.who === 'he' ? 'she' : 'he'; if (!u.who || u.order || W.tray || !W.apart || S.rand() > 0.55 || typeof GameState === 'undefined' || !GameState.lock(bed).open) return;
      W.tray = u.who; if (W.where(other) !== bed) W.send(other, bed, 0); W.send(u.who, bed, 0);
    }
  });

  M.define('wash', {
    calm: true,
    begin(K, S, u, m) { K.pose(m, K.body(S, u), 'working', { look: 'down' }); m.T = K.thing(S, u); },
    tick(K, S, u, m, dt) {
      const x = K.across(S, m.T.x, 0); K.every(m, 'water', dt, 1.5, 1.9, () => S.sound('water', { x, power: 0.5 })); K.every(m, 'clink', dt, 3, 7, () => S.sound('cup', { x }));
      K.every(m, 'foam', dt, 0.4, 0.9, () => { const h = K.body(S, u).anchor('hands'), R = S.rand; K.mote(S, { x: h.x + (R() - 0.5) * 6, y: h.y - 1, vx: (R() - 0.5) * 2, vy: -1.5 - R(), life: 1.6 + R(), g: R() < 0.5 ? K.GL.o : K.GL['°'], c: [0.86, 0.95, 1], glow: 0.2, sway: 3 }); });
      if (!u.who) K.every(m, 'splash', dt, 6, 11, () => { const A = S.couple; A.laugh(2); const h = A.anchor('heads'); for (let i = 0; i < 8; i++) K.mote(S, { x: h.x + (S.rand() - 0.5) * 6, y: h.y, vx: (S.rand() - 0.5) * 9, vy: -3 + S.rand() * 3, life: 0.8, g: K.GL['·'], c: [0.7, 0.9, 1], glow: 0.3 }); });
    }
  });
  M.define('freshen', {
    calm: true,
    begin(K, S, u, m) { K.pose(m, K.body(S, u), 'working', { look: 'down' }); m.T = K.thing(S, u); },
    tick(K, S, u, m, dt) { const x = K.across(S, m.T.x, 0); K.every(m, 'water', dt, 1.5, 2.2, () => S.sound('water', { x, power: 0.4 })); K.every(m, 'brush', dt, 0.5, 0.8, () => S.sound('brush', { x })); K.every(m, 'look', dt, 4, 7, () => { const A = K.body(S, u); if (!A.busy) A.look(S.rand() < 0.5 ? 'up' : 'down'); }); }
  });
  M.define('snack', {
    calm: true,
    begin(K, S, u, m) { K.pose(m, K.body(S, u), 'working', { look: 'out' }); m.T = K.thing(S, u); if (!m.fast) S.sound('fridge', { x: K.across(S, m.T.x, 0) }); },
    // The cold light of an open fridge on whoever stands there
    back(K, fb, S, u, m) { const q = K.at(S, m.T.x, 100, m.T.z + 4), r = 16 * q.s * 2.4, a = Math.min(1, m.t * 2) * (m.over ? 0 : 1); for (let y = -Math.round(r / 1.6); y <= r / 1.3; y++) for (let x = -Math.round(r); x <= r; x++) { const c = Math.round(q.x + x), l = Math.round(q.y + y); if (!fb.inside(c, l)) continue; const d = Math.hypot(x, y * 1.8) / (r * 1.2); if (d < 1) fb.back(l * fb.cols + c, 1, 0.96, 0.8, 0.42 * (1 - d) * a); } },
    tick(K, S, u, m, dt) { K.every(m, 'munch', dt, 2.4, 4, () => S.sound('munch', { x: K.across(S, m.T.x, 0) })); K.every(m, 'dogs', dt, 3, 6, () => K.gather(S, ['pup', 'saga', 'dog'], [[u.place.x + 60, u.place.z + 26, 'left']])); }
  });

  // Dinner for two: candles, and one very long spaghetti
  M.define('dinner', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u); m.lit = m.fast ? 1 : 0; m.at = 0; K.shoo(S, m, [T.key].concat(S.things.filter(t => t.it.sit && t.layer === 'floor' && Math.abs(t.z - T.z) < 40 && Math.abs(t.x - T.x) < 135).map(t => t.key)));
      for (const p of m.cast) { const s = p.who === 'he' ? -1 : 1, x = T.x + s * 92, C = S.things.find(t => t.it.sit && t.it.w < 100 && t.layer === 'floor' && Math.abs(t.x - x) < 40 && Math.abs(t.z - T.z) < 40); K.go(m, p, C ? C.x : x, T.z + 16, () => K.sit(m, p, { z: (C ? C.z : T.z) + 2, seat: C ? C.it.h - C.it.sit.y : 44, facing: s < 0 ? 'right' : 'left' }, () => { m.at++; if (!m.fast && m.at === 2) S.sound('match', { x: K.across(S, T.x, T.z) }); })); }
    },
    tick(K, S, u, m, dt) {
      const ready = m.fast || m.at > 1; m.lit += ((ready ? 1 : 0) - m.lit) * damp(1.5, dt); if (!ready || m.over) return; m.eat = (m.eat || 0) + dt; const x = K.across(S, m.T.x, m.T.z);
      K.every(m, 'fork', dt, 1.6, 3.4, () => S.sound(S.rand() < 0.6 ? 'fork' : 'munch', { x })); K.every(m, 'talk', dt, 5, 9, () => { const p = m.cast[S.rand() * 2 | 0]; if (!p.A.busy) p.A.laugh(1.8); });
      if (m.eat > 9 && !m.long) { m.long = 0.01; for (const p of m.cast) p.A.pose('offering', { sit: true, look: 'out' }); } if (m.long && m.long < 6) { m.long += dt; if (m.long > 4.4 && !m.kiss) { m.kiss = true; const q = K.at(S, m.T.x, 128, m.T.z); K.love(S, q.x, q.y, 9); S.sound('kiss', { x }); } if (m.long >= 6) for (const p of m.cast) p.A.pose('sitting', { sit: true }); }
      if (m.eat > 19 && !m.clink) { m.clink = true; S.sound('clink', { x }); for (const p of m.cast) p.A.pose('holding-out', { sit: true, then: [1.6, ['sitting', { sit: true }]] }); }
      K.every(m, 'pup', dt, 4, 8, () => K.gather(S, ['pup', 'dog', 'saga'], [[m.T.x + 20, m.T.z + 40, 'front'], [m.T.x - 60, m.T.z + 52, 'right']]));
    },
    front(K, fb, S, u, m, p) {
      if (p !== m.cast[1] || m.lit < 0.03) return; const T = m.T, z = T.z + 1, c = K.light(S, T.x, 90, T.z, 0.75), h = T.it.h - 2;
      for (const s of [-1, 1]) { const q = K.at(S, T.x + s * 40, h + 6, z); K.put(fb, S, 'supper', D.supper, 30, 16, q.x, q.y, q.s, c, m.lit); const g = K.at(S, T.x + s * 20, h + 9, z); K.put(fb, S, 'wine', D.glass, 11, 20, g.x, g.y, g.s, c, m.lit); }
      const q = K.at(S, T.x, h + 14, z), k = m.lit * (0.86 + 0.14 * noise2(m.t * 5, 3)); K.put(fb, S, 'candle', D.candle, 18, 30, q.x, q.y, q.s, [1.2, 1.1, 1], m.lit);
      K.glow(fb, q.x, q.y - 9 * q.s, 90 * q.s, [1, 0.66, 0.3], 0.34 * k);
      // The long one, from one mouth to the other. It gets shorter
      if (m.long && m.long < 4.6) { const a = m.he.A.anchor('heads'), b = m.she.A.anchor('heads'), e = smooth(0.4, 4.4, m.long), x0 = a.x + 2.4 + e * 2, x1 = b.x - 2.4 - e * 2, y = (a.y + b.y) / 2 + 1.2, sag = (1 - e) * 5; for (let x = Math.round(x0); x <= x1; x++) { const v = (x - x0) / Math.max(1, x1 - x0), l = Math.round(y + Math.sin(v * Math.PI) * sag); if (fb.inside(x, l)) fb.ink(l * fb.cols + x, K.GL['~'], 1, 0.84, 0.42, Math.min(1, m.long * 2), 0.2); } }
    }
  });

  /* ---------- Bathroom ----------
     The glass is steamed up before anybody is behind it, and whoever comes out
     wears a bathrobe already. */

  const coloursOf = (A, who) => { const w = A.wear[who === 'he' ? 0 : 1] || {}; return [paint(w.top, [0.8, 0.5, 0.5]), paint(w.leg || w.top, [0.3, 0.35, 0.5])]; };
  M.define('shower', {
    calm: true, firm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), A = u.A; m.col = coloursOf(A, u.who); m.hide = 1; m.x = K.across(S, T.x, T.z); m.slow = 1.2;
      if (m.fast) { m.gone = 1; m.in = 2; return; } m.in = 0; const q = K.at(S, T.x, 100, T.z + 20); K.steam(S, q.x, q.y + 6, 34, 26 * q.s * 2.4); S.sound('steam', { x: m.x });
    },
    tick(K, S, u, m, dt) {
      const T = m.T, top = K.at(S, T.x, 206, T.z), R = S.rand; K.every(m, 'mist', dt, 0.22, 0.5, () => K.steam(S, top.x, top.y, 2, 90 * top.s)); K.every(m, 'water', dt, 1.3, 1.5, () => S.sound('water', { x: m.x })); K.every(m, 'hum', dt, 3, 5.5, () => { S.sound('hum', { x: m.x, she: u.who === 'she' }); K.notes(S, top.x, top.y, 2); });
      // One thing after the other comes over the top
      const fly = [[1.6, 'shirt', D.shirt(m.col[0]), 34, 32], [2.5, 'pants', D.pants(m.col[1]), 26, 38], [3.2, 'sockA', D.sock('#f2e6d8'), 16, 20], [3.7, 'sockB', D.sock('#f2e6d8'), 16, 20]];
      for (const [t, n, draw, w, high] of fly) if (!m.fast && m.in < 2 && m.t > t && !m[n]) { m[n] = 1; S.sound('flip', { x: m.x }); K.toss(m, { name: n + u.who + m.col[0], draw, w, high, x: T.x + (R() - 0.5) * 30, z: T.z + 22, h: 205, vx: (R() < 0.5 ? -1 : 1) * (14 + R() * 34), vh: 210 + R() * 110, g: 420, spin: 5, life: 9 + R() * 3, rest: high * 0.3 }); }
    },
    back(K, fb, S, u, m) { K.flying(fb, S, m, false); },
    front(K, fb, S, u, m) {
      // The glass is white with steam, and it comes out over the top and under the door
      const T = m.T, c = K.light(S, T.x, 150, T.z + 10, 0.8), g = m.gone; for (let i = 0; i < 9; i++) { const v = (m.t * 0.13 + i * 0.37) % 1, low = i > 5, q = K.at(S, T.x + Math.sin(i * 2.4 + m.t * 0.4) * (low ? 52 : 40) * (0.6 + v), low ? 6 + v * 26 : 176 + v * 66, T.z + (low ? 26 : 12)); K.put(fb, S, 'puff' + i % 3, D.puff, 66 + i % 3 * 16, 40 + i % 3 * 8, q.x, q.y, q.s, c, g * Math.sin(v * Math.PI) * (low ? 0.4 : 0.62)); }
      for (let i = 0; i < 6; i++) { const q = K.at(S, T.x + ((i % 2) - 0.5) * 40, 40 + (i >> 1) * 56 + Math.sin(m.t * 0.7 + i) * 8, T.z + 14); K.put(fb, S, 'puff2', D.puff, 98, 56, q.x, q.y, q.s, c, g * 0.5); }
      K.flying(fb, S, m, true);
    },
    end(K, S, u, m) { K.wear(u.A, u.who, 'robe'); m.hide = 0; const q = K.at(S, m.T.x, 60, m.T.z + 24); K.steam(S, q.x, q.y, 30, 60 * q.s * 2); S.sound('steam', { x: m.x }); S.fogged = { t: 0, left: 40 }; }
  });
  M.define('bath', {
    calm: true, firm: true,
    begin(K, S, u, m) { m.T = K.thing(S, u); m.hide = 1; m.slow = 1.2; m.x = K.across(S, m.T.x, m.T.z); if (m.fast) { m.gone = 1; return; } const q = K.at(S, m.T.x, 70, m.T.z + 10); K.steam(S, q.x, q.y, 26, 150 * q.s); S.sound('steam', { x: m.x }); },
    tick(K, S, u, m, dt) {
      const T = m.T, f = T.flip ? -1 : 1, q = K.at(S, T.x + f * 38, 78, T.z), R = S.rand; K.every(m, 'pop', dt, 0.5, 1.2, () => { K.mote(S, { x: q.x + (R() - 0.5) * 80 * q.s, y: q.y - 1, vx: (R() - 0.5) * 2, vy: -1.3 - R() * 1.2, life: 2 + R() * 1.5, g: R() < 0.6 ? K.GL.o : K.GL['○'], c: [0.9, 0.96, 1], glow: 0.25, sway: 4 }); if (R() < 0.5) S.sound('bubble', { x: m.x }); });
      K.every(m, 'mist', dt, 0.5, 1, () => K.steam(S, q.x, q.y - 1, 2, 90 * q.s)); K.every(m, 'duck', dt, 7, 14, () => { m.quack = 1; S.sound('duck', { x: m.x }); }); m.quack = Math.max(0, (m.quack || 0) - dt * 1.4); K.every(m, 'hum', dt, 5, 9, () => { S.sound('hum', { x: m.x, she: u.who === 'she' }); K.notes(S, q.x - 6, q.y - 3, 2); });
      K.every(m, 'cat', dt, 5, 9, () => K.perch(S, 'cat', { key: T.key + '-edge', x: T.x + f * 84, z: T.z + 1, h: 68, order: T.z + 5, base: T.z + 26, pose: 'sitting', long: 26, look: f > 0 ? 'left' : 'right' }));
    },
    front(K, fb, S, u, m) {
      const T = m.T, f = T.flip ? -1 : 1, up = 1 - Math.exp(-m.t * 1.2), c = K.light(S, T.x, 80, T.z + 16, 0.7), q = K.at(S, T.x + f * 40, 74 + 10 * up, T.z); K.put(fb, S, 'foam', D.foam, 104, 34, q.x, q.y, q.s, c, up);
      const d = K.at(S, T.x + f * (52 + 12 * Math.sin(m.t * 0.5)), 94 + 2.5 * Math.sin(m.t * 1.9) + (m.quack || 0) * 9, T.z); K.put(fb, S, 'duck', D.duck, 26, 24, d.x, d.y, d.s, c, up);
    },
    end(K, S, u, m) { K.wear(u.A, u.who, 'robe'); m.hide = 0; const q = K.at(S, m.T.x, 60, m.T.z + 20); K.steam(S, q.x, q.y, 24, 120 * q.s); S.fogged = { t: 0, left: 40 }; }
  });

  /* ---------- Living room ---------- */

  M.define('tv', {
    calm: true,
    begin(K, S, u, m) { m.T = S.things.find(T => T.it.gives === 'tv'); const A = K.body(S, u); K.pose(m, A, 'sitting', { sit: true }); if (!u.who) u.want.cover = S.rand() < 0.6 ? 1 : 0; m.nap = 14 + S.rand() * 10; if (m.T && S.off[m.T.key] && !S.tiny) { K.useThing(S, m.T); } },
    tick(K, S, u, m, dt) {
      const A = K.body(S, u), T = m.T && S.byKey.get(m.T.key); if (!T) { u.left = 0; return; }
      if (m.looked !== T.key + T.x) { m.looked = T.key + T.x; const q = K.at(S, T.x, 70, T.z); A.look({ x: q.x, y: q.y }); }
      K.every(m, 'tv', dt, 2.4, 4.5, () => S.sound('telly', { x: K.across(S, T.x, T.z) })); K.every(m, 'fun', dt, 7, 13, () => { if (!m.sleep) A.laugh(1.8); });
      // He falls asleep, she covers him
      if (!u.who && m.t > m.nap && !m.sleep) { m.sleep = true; u.want.cover = 1; A.pose('leaning-together', { sit: true, look: 'down' }); K.say(S, 'she', '¿Ya te dormiste?', 2.6); } if (m.sleep) { m.zz = (m.zz || 0) - dt; if (m.zz <= 0) { m.zz = 1.6; const h = A.anchor('his-head'); K.mote(S, { x: h.x - 1, y: h.y - 2.4, vx: -1, vy: -1.2, life: 2.6, g: K.GL.z, c: [0.82, 0.86, 1], glow: 0.25 }); } }
    }
  });
  M.define('lava', {
    calm: true,
    begin(K, S, u, m) { m.T = K.thing(S, u); const A = K.body(S, u); K.pose(m, A, 'sitting', { sit: true }); if (S.off[m.T.key] && !S.tiny) K.useThing(S, m.T); },
    tick(K, S, u, m, dt) {
      const T = S.byKey.get(m.T.key); if (!T) { u.left = 0; return; } const q = K.at(S, T.x, T.h + 34, T.z); if (!m.looked) { m.looked = true; K.body(S, u).look({ x: q.x, y: q.y }); }
      K.every(m, 'blub', dt, 1.6, 3.4, () => S.sound('bubble', { x: K.across(S, T.x, T.z), low: true })); K.every(m, 'luna', dt, 3, 6, () => K.gather(S, ['luna'], [[T.x + (u.place.x > T.x ? -52 : 52), Math.min(K.DEEP - 20, u.place.z + 6), u.place.x > T.x ? 'right' : 'left']], { long: 40 }));
      for (const p of S.pets) if (p.kind === 'luna' && p.spot && p.spot.key === 'watch' && !p.A.busy) p.A.look(q);
    }
  });
  M.define('marsh', {
    calm: true,
    begin(K, S, u, m) { K.pose(m, K.body(S, u), 'holding-out', { sit: true }); m.brown = 0; },
    tick(K, S, u, m, dt) {
      const p = u.place, x = K.across(S, p.x, p.z), left = p.x > K.FIRE.x, A = K.body(S, u); m.brown += dt; K.every(m, 'fire', dt, 2, 4, () => S.sound('crackle', { x }));
      K.every(m, 'bite', dt, 9, 13, () => { if (A.busy) return; A.pose('sipping', { sit: true, then: [2.2, ['holding-out', { sit: true }]] }); S.sound('munch', { x }); const h = A.anchor('heads'); K.love(S, h.x, h.y - 2, 3); });
      K.every(m, 'pup', dt, 4, 8, () => K.gather(S, ['pup', 'saga', 'dog'], [[p.x + (left ? 52 : -52), p.z + 24, left ? 'left' : 'right'], [p.x + (left ? 92 : -92), p.z + 4, left ? 'left' : 'right']]));
    },
    front(K, fb, S, u, m) {
      const A = K.body(S, u); if (A.name !== 'holding-out') return; const left = u.place.x > K.FIRE.x, s = S.P.s(u.place.z), c = K.light(S, u.place.x, 50, u.place.z, 0.7), hands = u.who ? [A.anchor(u.who === 'he' ? 'his-hand' : 'her-hand')] : [A.anchor('his-hand'), A.anchor('her-hand')];
      hands.forEach((h, i) => K.put(fb, S, left ? 'stick' : 'stickR', left ? D.stick : D.stickR, 46, 16, h.x + (left ? -20 : 20) * s, h.y - 2 * s + i, s, c));
    }
  });
  /* ---------- Music ----------
     The notes come from js/data/tunes.js. While her own song is playing they only
     move their fingers: her music always comes first. */

  // One tune from beginning to end. Returns how far it is, 0..1
  function perform(K, S, m, dt, sound, x, o) {
    const t = m.tune, list = Tunes.notes(t); if (m.beat === undefined) { m.beat = m.fast ? 0 : -1.2; m.next = 0; } m.beat += dt / t.beat; const ahead = 0.16 / t.beat; let hit = 0;
    while (m.next < list.length && list[m.next].b <= m.beat + ahead) { const n = list[m.next++], late = n.b - m.beat; if (late < -0.5) continue; hit = Math.max(hit, n.h === 'right' ? 2 : 1); if (S.music.playing) continue; const wait = Math.max(0, late * t.beat); S.sound(sound, { x, n: n.n, wait, power: (n.h === 'right' ? 1 : 0.55) * (0.88 + 0.2 * Math.random()) }); if (o && o.sing && n.h === 'right' && Math.floor(n.b / 8) % 2) S.sound('sing', { x, n: n.n, wait, long: n.len * t.beat * 0.95, she: o.sing === 'both' ? Math.floor(n.b / 16) % 2 === 0 : o.sing === 'she' }); }
    if (hit === 2) m.note = 1; return m.beat / list.beats;
  }
  M.perform = perform;
  const choose = (S, list) => list[S.rand() * list.length | 0];
  const listeners = p => [[p[0] + 128, p[1] + 30, 'left'], [p[0] - 118, p[1] + 34, 'right'], [p[0] + 76, p[1] + 66, 'away'], [p[0] - 60, p[1] + 74, 'away'], [p[0] + 150, p[1] + 84, 'left']];
  M.define('piano', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), two = m.cast.length > 1; K.shoo(S, m, [T.key]); m.tune = choose(S, Tunes.on('piano').filter(t => two ? t.learn || t.id === 'canon' : true)); m.at = 0; m.duet = two && S.rand() < 0.65; m.seated = 0; u.left = Math.max(u.left, Tunes.notes(m.tune).beats * m.tune.beat + 7);
      m.cast.forEach((p, i) => {
        const plays = !two || m.duet || p.who === 'he', x = T.x + (m.duet ? p.who === 'he' ? -22 : 22 : two && !plays ? 92 : 0);
        if (plays) K.go(m, p, x, T.z + 62, () => K.sit(m, p, { z: T.z + 50, seat: 47, facing: 'away', pose: 'keys', look: 'down' }, () => { m.seated++; }));
        else K.go(m, p, x, T.z + 34, () => { K.face(m, p, 'left'); K.pose(m, p, 'standing', { look: 'out' }); });
      }); if (m.fast) { m.seated = 2; m.beat = 6; m.next = Tunes.notes(m.tune).findIndex(n => n.b > 6); }
    },
    tick(K, S, u, m, dt) {
      if (m.over) return; const T = m.T, x = K.across(S, T.x, T.z), players = m.duet ? 2 : 1; if (m.seated < players && m.t < 6) return;
      const lid = S.pets.find(q => q.kind === 'luna' && q.mode === 'stay' && q.spot && q.spot.key === T.key + '-lid'), R = S.rand, far = m.done ? 2 : perform(K, S, m, dt, 'piano', x);
      if (m.note) { m.note = 0; if (R() < 0.42) { const q = K.at(S, T.x + (R() - 0.5) * 120, 132, T.z); K.notes(S, q.x, q.y, 1); } }
      for (const p of m.cast) if (p.A.name === 'keys') p.A.busyness = m.done ? 0 : 0.8 + 0.5 * noise2(m.t * 0.6, p.who === 'he' ? 1 : 9);
      K.every(m, 'come', dt, 3, 7, () => K.gather(S, null, listeners([T.x, T.z])));
      if (m.t > 5) K.every(m, 'lid', dt, 6, 10, () => K.perch(S, 'luna', { key: T.key + '-lid', x: T.x + 46, z: T.z + 1, h: 121, order: T.z + 3, base: T.z + 30, pose: 'loaf', long: 60 }));
      // Luna wants to play too
      if (lid) K.every(m, 'paw', dt, 9, 15, () => { if (!S.music.playing) [50, 51, 55].forEach((n, i) => S.sound('piano', { x, n, wait: i * 0.05, power: 0.7 })); K.say(S, 'luna', '¡plin!', 1.6); for (const p of m.cast) if (!p.A.sits) p.A.laugh(2); });
      if (m.cast.length > 1) K.every(m, 'smile', dt, 7, 12, () => { const h = m.she.A.anchor('heads'); K.love(S, h.x, h.y - 2, 3); });
      if (far >= 1.03 && !m.done) { m.done = true; S.sound('clap', { x }); for (const p of m.cast) if (!p.A.sits) p.A.pose('cheering', { then: [1.8, 'standing'] }); for (const q of S.pets) if (q.mode === 'stay' && !q.A.busy && q.spot && q.spot.key === 'watch') q.A.pose(isCat(q.kind) ? 'sitting' : 'happy', { then: [2, 'sitting'] }); const q = K.at(S, T.x, 140, T.z); K.love(S, q.x, q.y, 10); u.left = Math.min(u.left, 4); }
    },
    back(K, fb, S, u, m, p) { if (p !== m.cast[0] || !p.A.sits) return; const T = m.T, q = K.at(S, T.x, 25, T.z + 50); K.put(fb, S, 'bench', D.bench, m.duet ? 104 : 70, 50, q.x, q.y, q.s, K.light(S, T.x, 40, T.z + 50)); },
    end(K, S, u, m) { for (const p of m.cast) p.A.busyness = undefined; S.sound('door', { x: K.across(S, m.T.x, m.T.z), power: 0.4 }); }
  });
  /* She plays herself (js/ui/piano.js). Whoever sat there gets up and listens, the
     animals come, and at the end of a tune everybody is delighted */
  M.recital = function (S, what, o) {
    const K = kit(), T = S.byKey.get(o.key || S.recital); if (what === 'shut' || !T) { S.recital = null; return; } const x = K.across(S, T.x, T.z), spot = i => [T.x + (i ? -104 : 104), T.z + 46];
    if (what === 'open') {
      S.recital = T.key; for (const u of [S.two].concat(S.solo)) if (u && !u.gone && u.place && u.place.key === T.key && (u.mode === 'stay' || u.mode === 'walk')) { const p = spot(0), who = u === S.two ? 'two' : u.who; WOL.CabinRoom.sendTo(S, who, { x: p[0] + 20, z: p[1] + 20, facing: 'left' }); }
      K.gather(S, null, listeners([T.x, T.z])); S.after.push([2.5, () => { if (S.recital === T.key) K.perch(S, 'luna', { key: T.key + '-lid', x: T.x + 46, z: T.z + 1, h: 121, order: T.z + 3, base: T.z + 30, pose: 'loaf', long: 90 }); }]);
    } else if (what === 'note') {
      S.sound('piano', { x, n: o.n, power: o.power || 1, wait: o.wait || 0 }); if (!o.wait && S.rand() < 0.5) { const q = K.at(S, T.x + (o.n - 68) * 6 + S.rand() * 10, 128, T.z); K.notes(S, q.x, q.y, 1); }
      if (!o.wait && (S.heard = (S.heard || 0) + 1) % 24 === 0) K.gather(S, null, listeners([T.x, T.z]));
    } else if (what === 'bravo') {
      S.sound('clap', { x }); const q = K.at(S, T.x, 140, T.z); K.love(S, q.x, q.y, 14);
      for (const u of [S.two].concat(S.solo)) { if (!u || u.gone || u.mode !== 'stay' || M.hidden(u)) continue; const A = K.body(S, u), h = A.anchor('heads'); if (A.busy) continue; if (A.sits) A.laugh(2); else if (!u.m) A.pose('cheering', { then: [2, 'standing'] }); K.love(S, h.x, h.y - 2, 6); }
      for (const p of S.pets) if (p.mode === 'stay' && !p.A.busy && p.A.name === 'sitting') p.A.pose(isCat(p.kind) ? 'sitting' : 'happy', { then: [2.4, 'sitting'] });
    }
  };
  // One plays, the other one sings along with closed eyes
  M.define('guitar', {
    calm: true,
    begin(K, S, u, m) { m.tune = choose(S, Tunes.on('guitar')); const A = K.body(S, u); K.pose(m, A, 'strumming', { sit: true, look: 'down' }); A.busyness = 0.9; if (S.tune && S.tune.on && S.tune.id === 'guitar') S.tune.left = 0; m.G = S.things.find(T => T.it.id === 'guitar'); u.left = Math.max(u.left, Tunes.notes(m.tune).beats * m.tune.beat + 4); if (m.fast) { m.beat = 4; m.next = Tunes.notes(m.tune).findIndex(n => n.b > 4); } },
    tick(K, S, u, m, dt) {
      if (m.over) return; const p = u.place, x = K.across(S, p.x, p.z), A = K.body(S, u), far = perform(K, S, m, dt, 'string', x, { sing: u.who || 'both' });
      if (m.note) { m.note = 0; if (S.rand() < 0.4) { const h = A.anchor('heads'); K.notes(S, h.x + (S.rand() - 0.5) * 8, h.y - 1, 1); } }
      if (!u.who) K.every(m, 'love', dt, 6, 11, () => { const h = A.anchor('heads'); K.love(S, h.x, h.y - 2, 3); if (!A.busy) A.look('each'); });
      K.every(m, 'come', dt, 3, 7, () => K.gather(S, ['pup', 'dog', 'saga'], [[p.x + 74, p.z + 46, 'left'], [p.x - 78, p.z + 48, 'right'], [p.x + 10, p.z + 84, 'away']]));
      if (far > 1.03) u.left = Math.min(u.left, 1.5);
    },
    front(K, fb, S, u, m) { const A = K.body(S, u); if (A.name !== 'strumming') return; const h = A.anchor(u.who === 'she' ? 'her-hand' : 'his-hand'), s = S.P.s(u.place.z), c = K.light(S, u.place.x, 60, u.place.z + 6, 0.6); K.put(fb, S, 'guitar-lap', D.guitar, 92, 44, h.x + 15 * s, h.y - 1 * s, s, c, Math.min(1, m.t * 2 + (S.tiny ? 1 : 0))); },
    end(K, S, u) { K.body(S, u).busyness = undefined; }
  });

  /* ---------- The closet ---------- */

  // Something of their own, put together at random
  function outfitOf(S, who) {
    const k = who === 'he' ? 'him' : 'her', mine = slot => typeof WEARABLES === 'undefined' ? [] : WEARABLES.filter(o => o.slot === slot && !o.home && (o.who === k || o.who === 'both') && GameState.owns(o.id)), o = {}, take = (slot, p) => { const l = mine(slot); if (l.length && S.rand() < p) o[slot] = choose(S, l).id; };
    if (S.rand() < 0.55) take('dress', 1); if (!o.dress) { take('top', 1); take('bottom', 1); } take('shoes', 1); take('outer', 0.45); take('hat', 0.4); take('scarf', 0.2); take('bag', 0.2); return { [k]: o };
  }
  /* The glass shows who stands before it: a second figure, turned around, only inside the frame */
  function reflect(K, fb, S, m, A, who, X, Z, T, round) {
    if (S.tiny || !T || !T.box) return; const g = T.it.glass, b = T.box, k = b.wide / T.it.w, ka = b.tall / T.it.h, x0 = Math.round(b.left - S.cam + g.x * k), y0 = Math.round(b.top + g.y * ka), w = Math.round(g.w * k), h = Math.round(g.h * ka); if (w < 3 || h < 3) return;
    let q = m.twin; if (!q || q.fb.cols !== w || q.fb.rows !== h) { q = m.twin = { fb: new WOL.FrameBuffer(w, h, S.atlas), A: WOL.placeCouple(S, { only: who, x: 0, y: 0, scale: 10, pose: A.name, sit: A.sits, facing: 'front', context: 'default', lighting: { rimSide: 1, rimPower: 0.4, show: 0.8 } }), own: null, name: A.name }; }
    const P = S.P, zz = Math.max(-150, 2 * T.z - Z), s = P.s(Math.max(0, T.z - 20)) * 0.96, B = q.A; if (q.own !== A.own) { q.own = A.own; B.dress(A.own || null); } if (q.name !== A.name || q.sits !== A.sits) { q.name = A.name; q.sits = A.sits; B.pose(A.name, { sit: A.sits, seconds: 0.5 }); }
    const f = { away: 'front', front: 'away', left: 'left', right: 'right' }[A.facing] || 'front'; if (B.facing !== f) B.face(f, 0.4); B.whirl = -A.whirl; B.busyness = A.busyness;
    const px = round ? P.X(T.x, T.z) - S.cam : lerp(P.X(X, T.z) - S.cam, x0 + w / 2, 0.8), foot = P.Y(0, Math.max(0, T.z - 24)) / P.a; B.at.scale = 175 * s; B.at.x = px - x0; B.at.y = foot - y0; if (B.sits) B.seat = (m.seat || 46) * s; B.update(S.dt); if (round) { const a = B.anchor('heads'); if (a && isFinite(a.y)) B.at.y += h * 0.36 - a.y; } q.fb.clear(); B.draw(q.fb);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (round && Math.hypot((x + 0.5) / w - 0.5, (y + 0.5) / h - 0.5) > 0.5 || q.fb.cov[i] + q.fb.lov[i] < 0.05 || !fb.inside(x0 + x, y0 + y)) continue; const j = (y0 + y) * fb.cols + x0 + x, F = q.fb, t = 0.8; fb.halves(j, F.br[i] * t + 0.05, F.bg[i] * t + 0.07, F.bb[i] * t + 0.1, F.cov[i] * 0.9, F.lr[i] * t + 0.05, F.lg[i] * t + 0.07, F.lb[i] * t + 0.1, F.lov[i] * 0.9); if (F.gl[i]) fb.ink(j, F.gl[i], F.ir[i] * t, F.ig[i] * t, F.ib[i] * t, F.ia[i] * 0.8, 0); }
  }
  const near = (S, id, T) => S.things.filter(q => q.it.id === id && q.layer === 'floor').sort((a, b) => Math.abs(a.x - T.x) - Math.abs(b.x - T.x))[0];
  // The other one, if they are here: a thumbs-up, more or less
  const cheer = (K, S, who) => { const o = S.solo.find(o => o.who !== who && o.mode === 'stay' && !WOL.Moments.hidden(o)); if (!o || o.A.busy) return; o.A.face(o.A.X < 0 ? 'right' : 'left', 0.4); if (!o.A.sits) o.A.pose('cheering', { then: [1.6, 'standing'] }); else o.A.laugh(1.8); const h = o.A.anchor('heads'); K.love(S, h.x, h.y - 2, 6); K.say(S, o.who, who === 'she' ? '¡Guapa!' : '¡Guapo!', 2); };
  M.define('tryon', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), p = m.cast[0], who = p.who, rail = near(S, who === 'he' ? 'rail-his' : 'rail-hers', T), G = m.G = near(S, 'mirror-tall', T), after = (s, fn) => K.slide(m, p, {}, s, fn), x = K.across(S, T.x, T.z);
      const show = () => { const X = G ? G.x + 34 : T.x - 70, Z = G ? G.z + 58 : T.z + 60; K.go(m, p, X, Z, () => { K.face(m, p, G ? 'away' : 'front'); m.shown = 0.01; }); };
      const change = () => { S.sound('cloth', { x }); m.fading = -1; after(0.7, () => { m.inside = 0.01; }); };
      m.out = () => { S.sound('cloth', { x }); m.fading = 1; after(0.5, show); };
      if (m.fast) { p.A.dress(outfitOf(S, who)); p.A.house = 'robe'; p.fade = 1; show(); return; }
      const booth = () => K.go(m, p, T.x, T.z + 20, () => { K.face(m, p, 'away'); after(0.35, change); });
      if (!rail) { booth(); return; } K.go(m, p, rail.x, rail.z + 44, () => { K.face(m, p, 'away'); K.pose(m, p, 'working', { look: 'up' }); S.sound('switch', { x: K.across(S, rail.x, rail.z) }); after(1.6, () => { S.sound('cloth', { x: K.across(S, rail.x, rail.z) }); K.pose(m, p, 'standing', {}); booth(); }); });
    },
    tick(K, S, u, m, dt) {
      const p = m.cast[0], T = m.T, R = S.rand; if (!m.over && !m.look && u.left < 14) u.left = 14; if (m.fading) p.fade = clamp((p.fade === undefined ? 1 : p.fade) + m.fading * dt * 1.9, 0, 1);
      // Behind the curtain, and only there
      if (m.inside) { m.inside += dt; const col = coloursOf(p.A, p.who); [[0.5, 'a', D.shirt(m.c0 || (m.c0 = col[0])), 34, 32], [1.2, 'b', D.pants(m.c1 || (m.c1 = col[1])), 26, 38]].forEach(([t, n, draw, w, high]) => { if (m.inside > t && !m['fly' + n]) { m['fly' + n] = 1; S.sound('flip', { x: K.across(S, T.x, T.z) }); K.toss(m, { name: n + p.who + (n === 'a' ? m.c0 : m.c1), draw, w, high, x: T.x + (R() - 0.5) * 20, z: T.z + 24, h: 210, vx: -(20 + R() * 46), vh: 150 + R() * 80, g: 420, spin: 5, life: 7, rest: high * 0.3 }); } });
        if (m.inside > 1.9 && !m.dressed) { m.dressed = true; p.A.dress(outfitOf(S, p.who)); p.A.house = 'robe'; } if (m.inside > 3.1) { m.inside = 0; m.out(); } }
      if (m.shown) { m.shown += dt; const t = m.shown; if (t > 2.2 && !m.turn) { m.turn = 0.01; } if (m.turn && m.turn < 1) { m.turn = Math.min(1, m.turn + dt / 1.7); p.A.whirl = ease(m.turn) * TAU; if (m.turn >= 1) p.A.whirl = 0; } if (t > 4.3 && !m.look) { m.look = 1; K.face(m, p, 'front'); K.pose(m, p, 'cheering', { then: [1.5, 'standing'] }); const h = p.A.anchor('heads'); K.love(S, h.x, h.y - 2, 7); S.sound('win', { x: K.across(S, p.X, p.Z) }); cheer(K, S, p.who); } if (t > 7.5 && m.look === 1) { m.look = 2; if (m.G) K.face(m, p, 'away'); } }
      K.every(m, 'pup', dt, 6, 10, () => K.gather(S, ['pup', 'cat'], [[(m.G || T).x - 74, (m.G || T).z + 70, 'right'], [(m.G || T).x + 74, (m.G || T).z + 74, 'left']]));
    },
    back(K, fb, S, u, m, p) { if (m.G && m.shown) reflect(K, fb, S, m, p.A, p.who, p.X, p.Z, m.G); K.flying(fb, S, m, false); },
    front(K, fb, S, u, m) { K.flying(fb, S, m, true); },
    // Called away in the middle: out of the booth first, dressed
    end(K, S, u, m) { const p = m.cast[0]; p.A.whirl = 0; if (p.fade < 1) { if (!m.dressed) { p.A.dress(outfitOf(S, p.who)); p.A.house = 'robe'; } m.fading = 1; m.inside = 0; p.fade = Math.max(p.fade, 0.02); m.d = Object.assign({}, m.d, { back(K, fb, S, u, m, p) { p.fade = Math.min(1, p.fade + S.dt * 2.4); } }); } }
  });
  M.define('mirror', {
    calm: true,
    begin(K, S, u, m) { m.T = K.thing(S, u); K.pose(m, u.A, 'standing', { look: 'out' }); },
    tick(K, S, u, m, dt) { const A = u.A; K.every(m, 'fix', dt, 3, 5, () => { if (A.busy) return; A.pose(S.rand() < 0.5 ? 'waving' : 'working', { then: [1.6, 'standing'] }); S.sound('cloth', { x: K.across(S, A.X, A.Z) }); if (S.rand() < 0.4) cheer(K, S, u.who); }); },
    back(K, fb, S, u, m) { reflect(K, fb, S, m, u.A, u.who, u.A.X, u.A.Z, m.T); }
  });
  M.define('vanity', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u); m.seat = 45; if (S.off[T.key] && !S.tiny) K.useThing(S, T); const she = m.she, he = m.he;
      K.go(m, she, T.x, T.z + 54, () => K.sit(m, she, { z: T.z + 42, seat: 45, facing: 'away', pose: 'pampering' }, () => { m.sat = 1; })); if (he) K.go(m, he, T.x + 78, T.z + 34, () => { K.face(m, he, 'left'); m.near = 1; });
    },
    tick(K, S, u, m, dt) {
      if (m.over) return; const T = m.T, x = K.across(S, T.x, T.z), A = m.she.A, he = m.he; if (m.sat) { K.every(m, 'dab', dt, 1.8, 3.4, () => S.sound(S.rand() < 0.6 ? 'brush' : 'cup', { x, power: 0.6 })); K.every(m, 'shine', dt, 1.4, 3, () => { const h = A.anchor('heads'), R = S.rand; for (let i = 0; i < 3; i++) K.mote(S, { x: h.x + (R() - 0.5) * 7, y: h.y + (R() - 0.5) * 3, vy: -0.6, life: 0.9 + R() * 0.6, wait: R() * 0.4, g: R() < 0.5 ? K.GL['✦'] : K.GL['·'], c: [1, 0.9, 0.8], glow: 0.7 }); }); A.busyness = 0.6 + 0.6 * Math.max(0, noise2(m.t * 0.8, 4)); }
      if (he && m.near) { if (m.t > 7 && !m.give) { m.give = 1; he.A.pose('offering', { then: [2.4, 'standing'] }); K.say(S, 'he', '¿Este?', 1.8); } if (m.t > 11 && !m.kiss) { m.kiss = 1; S.sound('kiss', { x }); const h = he.A.anchor('heads'); K.love(S, h.x, h.y - 1, 9); he.A.laugh(2); } }
      K.every(m, 'cat', dt, 5, 9, () => K.perch(S, 'cat', { key: T.key + '-top', x: T.x - 48, z: T.z + 1, h: 72, order: T.z + 3, base: T.z + 30, pose: 'sitting', long: 30, look: 'right' }));
      if (m.t > 17 && !m.ready) { m.ready = 1; S.sound('win', { x }); const h = A.anchor('heads'); K.love(S, h.x, h.y - 2, 6); if (he) { he.A.pose('cheering', { then: [1.8, 'standing'] }); K.say(S, 'he', '¡Guapísima!', 2.2); } else cheer(K, S, 'she'); }
    },
    back(K, fb, S, u, m, p) { if (p.who === 'she' && m.sat) reflect(K, fb, S, m, p.A, 'she', p.X, p.Z, m.T, true); },
    end(K, S, u, m) { m.she.A.busyness = undefined; }
  });

  /* ---------- The study ---------- */

  M.define('study', {
    cast: true, calm: true,
    begin(K, S, u, m) { const T = m.T = K.thing(S, u), p = m.cast[0], x = T.x + (T.flip ? -14 : 14); K.go(m, p, x, T.z + 48, () => K.sit(m, p, { z: T.z + 32, seat: 47, facing: 'away', pose: 'working', look: 'down' }, () => { m.sat = 1; S.sound('page', { x: K.across(S, T.x, T.z) }); })); },
    tick(K, S, u, m, dt) {
      if (m.over || !m.sat) return; const T = m.T, p = m.cast[0], A = p.A, x = K.across(S, T.x, T.z), R = S.rand; if (A.name === 'working') A.busyness = 0.35 + 0.35 * noise2(m.t, 5);
      K.every(m, 'pen', dt, 1.4, 2.6, () => { if (A.name === 'working') S.sound('pen', { x }); }); K.every(m, 'page', dt, 7, 12, () => { S.sound('page', { x }); if (R() < 0.5 && !A.busy) A.pose('yawning', { sit: true, then: [2.2, ['working', { sit: true, look: 'down' }]] }); });
      K.every(m, 'idea', dt, 8, 14, () => { const h = A.anchor('heads'); K.mote(S, { x: h.x, y: h.y - 3, vy: -1.2, life: 2, g: K.GL['✦'], c: [1, 0.9, 0.5], glow: 1 }); });
      // Exactly on the paper, of course
      if (m.t > 8) K.every(m, 'cat', dt, 6, 10, () => { if (K.perch(S, 'cat', { key: T.key + '-paper', x: T.x - 14, z: T.z + 2, h: 74, order: T.z + 4, base: T.z + 34, pose: 'loaf', long: 26 })) S.after.push([4, () => { if (u.m === m) { A.laugh(2); K.say(S, p.who, 'Ay, Misi…', 2.2); } }]); });
      K.every(m, 'dog', dt, 7, 12, () => K.gather(S, ['dog', 'saga'], [[T.x - 66, T.z + 62, 'right'], [T.x + 96, T.z + 62, 'left']], { pose: 'lying', long: 40 }));
    },
    end(K, S, u, m) { m.cast[0].A.busyness = undefined; }
  });
  // The picture stays where it is until the next one is begun
  WOL.Easel = { n: Math.random() * 3 | 0, v: 1 };
  M.define('paint', {
    calm: true,
    begin(K, S, u, m) { const E = WOL.Easel; m.T = K.thing(S, u); if (!S.tiny && E.v >= 1) { E.n++; E.v = m.fast ? 0.4 : 0; } K.pose(m, u.A, 'painting', { look: 'out' }); },
    tick(K, S, u, m, dt) {
      const E = WOL.Easel, A = u.A, T = m.T, x = K.across(S, T.x, T.z), R = S.rand; if (m.over) return;
      if (E.v < 1 && A.name === 'painting') { E.v = Math.min(1, E.v + dt / 30); A.busyness = 0.7 + 0.5 * noise2(m.t * 0.7, 2); K.every(m, 'dab', dt, 0.8, 1.7, () => { S.sound('brush', { x }); const q = K.at(S, T.x - 30 + R() * 60, 84 + R() * 50, T.z + 1); for (let i = 0; i < 2; i++) K.mote(S, { x: q.x + R() * 2, y: q.y, vx: (R() - 0.3) * 3, vy: 1 + R() * 2, life: 0.6 + R() * 0.4, g: K.GL['•'], c: K.PINKS[R() * 6 | 0], glow: 0.2 }); }); K.every(m, 'think', dt, 9, 14, () => { if (!A.busy) A.pose('standing', { look: 'out', then: [2, 'painting'] }); }); }
      if (E.v >= 1 && !m.done) { m.done = 1; A.busyness = undefined; A.pose('standing', { seconds: 0.5 }); S.sound('win', { x }); const q = K.at(S, T.x, 140, T.z); K.love(S, q.x, q.y, 9); S.after.push([1, () => { if (u.m === m) A.pose('cheering', { then: [1.5, 'standing'] }); }]); cheer(K, S, u.who === 'he' ? 'he' : 'she'); u.left = Math.min(u.left, 7); }
      K.every(m, 'dog', dt, 6, 11, () => K.gather(S, ['dog', 'pup'], [[T.x - 70, T.z + 30, 'right'], [T.x + 34, T.z + 56, 'away']]));
    },
    end(K, S, u) { u.A.busyness = undefined; }
  });

  // The gramophone first, then they dance, and the animals sit around them
  M.define('dance', {
    begin(K, S, u, m) { const T = S.things.find(T => T.it.id === 'gramophone'); if (T && !S.tiny && !(S.tune && S.tune.on) && !S.music.playing) { K.useThing(S, T); m.mine = true; S.tune.left = Math.min(S.tune.left, 46 + S.rand() * 20); } },
    tick(K, S, u, m, dt) {
      const p = u.place; if (m.t > 3) K.every(m, 'ring', dt, 4, 8, () => K.gather(S, null, [[p.x - 104, p.z + 6, 'right'], [p.x + 104, p.z + 4, 'left'], [p.x - 72, p.z - 44, 'right'], [p.x + 76, p.z - 42, 'left'], [p.x + 130, p.z - 30, 'left']]));
      K.every(m, 'beg', dt, 5, 9, () => { const q = S.pets.find(q => !isCat(q.kind) && q.mode === 'stay' && q.spot && q.spot.key === 'watch' && !q.A.busy); if (q) q.A.pose('begging', { then: [2.4, 'sitting'] }); });
    }
  });
  M.define('read', {
    begin(K, S, u, m) { m.nap = 16 + S.rand() * 24; if (u.who) K.pose(m, u.A, 'sitting', { sit: true, look: 'down' }); },
    tick(K, S, u, m, dt) {
      const p = u.place, x = K.across(S, p.x, p.z); K.every(m, 'page', dt, 5, 9, () => { if (!m.sleep) S.sound('page', { x }); });
      if (u.who && m.t > m.nap && !m.sleep) { m.sleep = true; u.A.pose('sitting', { sit: true, look: 'down', seconds: 1.6 }); } if (m.sleep) K.sleepy(S, { A: u.A }, m, dt);
      if (p.key && p.kind !== 'chair') K.every(m, 'lap', dt, 6, 12, () => K.perch(S, S.rand() < 0.5 ? 'luna' : 'cat', { key: p.key + '-lap', x: p.x + (u.who === 'he' ? -44 : 48), z: p.z + 1, h: (p.seat || 40) + 2, order: p.z + 4, base: p.z + 28, pose: 'loaf', long: 40 }));
    }
  });
  // Two heads that look out of a fort of blankets, and everybody wants to come in
  M.define('fort', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u); K.shoo(S, m, [T.key]); if (S.off[T.key] && !S.tiny) K.useThing(S, T);
      m.cast.forEach((p, i) => { const x = T.x + (m.cast.length > 1 ? p.who === 'he' ? -25 : 25 : 0); K.go(m, p, x, T.z + 26, () => K.sit(m, p, { z: T.z + 3, seat: 0, facing: 'front' })); }); if (!m.fast) S.sound('cloth', { x: K.across(S, T.x, T.z) });
    },
    tick(K, S, u, m, dt) {
      const T = m.T, x = K.across(S, T.x, T.z); K.every(m, 'giggle', dt, 3.5, 7, () => { const p = m.cast[S.rand() * m.cast.length | 0]; if (!p.A.busy && p.A.sits) { p.A.laugh(1.7); S.sound('giggle', { x, she: p.who === 'she' }); } }); K.every(m, 'cloth', dt, 6, 12, () => S.sound('cloth', { x }));
      K.every(m, 'all', dt, 3, 6, () => { const spots = [[T.x - 62, T.z + 12, 'front'], [T.x + 62, T.z + 12, 'front'], [T.x - 6, T.z + 34, 'front'], [T.x + 118, T.z + 26, 'left'], [T.x - 118, T.z + 26, 'right']]; K.gather(S, null, spots, { pose: S.rand() < 0.5 ? 'lying' : 'sitting', long: 40 }); });
    },
    front(K, fb, S, u, m, p) { if (p !== m.cast[m.cast.length - 1]) return; const T = m.T, on = !S.off[T.key], q = K.at(S, T.x, 60, T.z + 4); if (on) K.glow(fb, q.x, q.y, 92 * q.s, [1, 0.72, 0.36], 0.2 + 0.04 * noise2(m.t * 2, 7)); }
  });
  // A board on the floor. He lets her win, and she knows
  M.define('game', {
    cast: true, calm: true,
    begin(K, S, u, m) { const T = m.T = K.thing(S, u); for (const p of m.cast) { const s = p.who === 'he' ? -1 : 1; K.go(m, p, T.x + s * 74, T.z + 6, () => K.sit(m, p, { seat: 0, facing: s < 0 ? 'right' : 'left', look: 'down' })); } m.end = 20 + S.rand() * 9; },
    tick(K, S, u, m, dt) {
      const x = K.across(S, m.T.x, m.T.z); if (m.over) return; K.every(m, 'move', dt, 2.2, 4.2, () => { m.turn = m.turn === 'he' ? 'she' : 'he'; const p = m[m.turn]; if (p.A.sits && !p.A.busy && !m.won) { p.A.pose('offering', { sit: true, look: 'down', then: [0.7, ['sitting', { sit: true, look: 'down' }]] }); S.sound('piece', { x }); } });
      if (m.t > m.end && !m.won) { m.won = true; S.sound('win', { x }); m.she.A.pose('cheering', { sit: true, then: [2.4, ['sitting', { sit: true }]] }); m.he.A.laugh(2.4); const h = m.she.A.anchor('heads'); K.love(S, h.x, h.y - 2, 9); K.say(S, 'she', '¡Gané!', 2.4); u.left = Math.min(u.left, 7); }
      K.every(m, 'cat', dt, 8, 14, () => K.gather(S, ['cat', 'luna'], [[m.T.x + 8, m.T.z + 22, 'front']], { pose: 'loaf', long: 18 }));
    }
  });
  // Down to an animal, and a hand on its back
  M.define('pet', {
    calm: true,
    begin(K, S, u, m) { const A = K.body(S, u), p = u.place; if (p.pet) { K.face(m, A, p.facing); K.pose(m, A, 'sitting', { sit: true, look: 'down' }); A.seat = 0; } },
    tick(K, S, u, m, dt) {
      const q = S.pets.find(q => q.kind === u.place.pet), A = K.body(S, u); if (!q || Math.hypot(q.A.X - A.X, q.A.Z - A.Z) > 150) { u.left = Math.min(u.left, 1); return; } if (!A.busy && A.name !== 'offering') A.pose('offering', { sit: true, look: 'down' });
      K.every(m, 'hand', dt, 1.6, 3, () => { const h = q.A.anchor('head'), x = K.across(S, q.A.X, q.A.Z); K.love(S, h.x, h.y - 1, 2); S.sound(isCat(q.kind) ? 'purr' : 'hop', { x, power: 0.4 }); if (!q.A.busy && q.mode === 'stay' && q.A.name !== 'sleeping') q.A.pose(isCat(q.kind) ? 'loaf' : 'happy', { then: [2, 'sitting'] }); });
    }
  });
  // A hand for whoever is lying around
  M.define('stand', {
    begin(K, S, u, m) { m.kind = u.who && !m.fast ? S.rand() : 1; },
    tick(K, S, u, m, dt) {
      if (!u.who || m.done || m.t < 1 || u.A.busy) return; m.done = true; const A = u.A, x = K.across(S, A.X, A.Z), other = S.solo.find(o => o !== u && o.mode === 'stay');
      if (other && m.kind < 0.5) { A.pose('waving', { then: [2.2, 'standing'] }); K.say(S, u.who, '¡Hola!', 1.8); if (!other.A.busy) other.A.look(A.anchor('heads')); }
      else if (m.kind < 0.72) { A.pose('yawning', { then: [1.8, 'standing'] }); S.sound('yawn', { x, she: u.who === 'she' }); } else { S.sound('hum', { x, she: u.who === 'she' }); const h = A.anchor('top'); K.notes(S, h.x, h.y, 3); }
    }
  });

  WOL.Moments = M;
})(window);
