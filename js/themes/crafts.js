/* ========================================
   CRAFTS: in front of the mirror, at the dressing table, at the desk and at
   the easel. Written like js/themes/manners.js: everybody has a list of small
   acts and takes one after the other, so no two evenings look the same.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { lerp, Noise } = WOL, { noise2 } = Noise, M = WOL.Moments, K = M.tools, D = M.D, PI = Math.PI, R = Math.random, busy = M.busy, reflect = M.reflect, cheer = M.cheer;
  const stand = (m, p, o) => p.A.pose('standing', Object.assign({ seconds: m.fast ? 0 : K.tempo(p, 0.6), look: 'out' }, o)), sit = (m, p, o) => p.A.pose('sitting', Object.assign({ sit: true, seconds: m.fast ? 0 : K.tempo(p, 0.6), look: 'out' }, o));
  const quiet = p => { p.A.busyness = undefined; p.A.scrub = 0; p.A.whirl = 0; }, head = p => p.A.anchor('heads'), pick = l => l[R() * l.length | 0];
  // On a chair of their own: pulled out, sat on, pushed back (js/themes/rest.js)
  const SEATED = { always(K, S, u, m, dt) { K.seatMoves(S, m, dt); }, layers: (K, S, u, m) => K.seatLayers(S, m), leave: (K, S, u, m, p, walk) => m.chair && p.side_ ? K.leaveSeat(S, m, p, walk) : walk() };
  const glints = (S, p, n, c, o) => { const h = head(p); for (let i = 0; i < n; i++) M.kit().mote(S, Object.assign({ x: h.x + (R() - 0.5) * 8, y: h.y + (R() - 0.5) * 4, vx: (R() - 0.5) * 2, vy: -0.8, life: 0.8 + R() * 0.7, wait: R() * 0.4, g: R() < 0.5 ? K.GL['✦'] : K.GL['·'], c: c || [1, 0.92, 0.75], glow: 0.7 }, o)); };

  /* ---------- The tall mirror ---------- */

  M.define('mirror', {
    cast: true, calm: true,
    begin(K, S, u, m) { m.T = K.thing(S, u); const p = m.cast[0]; K.turn(m, p, PI, 0.6); stand(m, p); K.wait(m, p, 0.7, () => { p.free = true; }); },
    tick(K, S, u, m) {
      if (m.over) return; const p = m.cast[0], A = p.A, he = p.who === 'he', x = K.across(S, p.X, p.Z), side = R() < 0.5 ? 1 : -1, cloth = () => S.sound('cloth', { x });
      busy(K, S, u, m, p, {
        // From one side, from the other, and over the shoulder
        sides: [3, next => { K.turn(m, p, PI + side * 0.95, 0.7); stand(m, p, { hands: he ? ['side', 'side'] : ['hips', 'side'], look: 'out', head: -side * 0.5 }); cloth(); K.wait(m, p, 1.5, () => { K.turn(m, p, PI - side * 0.95, 0.9); K.wait(m, p, 1.6, () => { K.turn(m, p, PI, 0.6); stand(m, p); K.wait(m, p, 0.6, next); }); }); }],
        hair: [2.4, next => { stand(m, p, { hands: he ? ['nape', 'side'] : ['tuck', 'tuck'], fwd: 0.05 }); K.wait(m, p, he ? 1 : 1.8, () => { stand(m, p, { hands: he ? ['side', 'nape'] : ['side', 'tuck'] }); K.wait(m, p, 1, next); }); }],
        tidy: [2, next => { stand(m, p, { hands: ['belly', 'belly'], look: 'down' }); cloth(); A.busyness = 0.8; K.wait(m, p, 1.2, () => { A.busyness = 0; stand(m, p, { hands: ['hips', 'hips'], look: 'up', fwd: -0.04 }); K.wait(m, p, 1.3, next); }); }],
        close: [1.3, next => { K.slide(m, p, { z: p.Z - 9 }, 0.6, () => { stand(m, p, { hands: ['side', he ? 'cheek' : 'mouth'], fwd: 0.2, seconds: 0.4 }); K.wait(m, p, 1.5, () => { stand(m, p); K.slide(m, p, { z: p.Z + 9 }, 0.6, next); }); }); }],
        whirl: [he ? 0.5 : 1.6, next => { stand(m, p, { hands: ['wing', 'wing'], look: 'up' }); cloth(); K.wait(m, p, 0.4, () => { m.spin = 0.001; K.wait(m, p, 1.7, () => { m.spin = 0; A.whirl = 0; glints(S, p, 6); stand(m, p, { hands: ['hips', 'hips'] }); K.wait(m, p, 1, next); }); }); }],
        strong: [he ? 1 : 0, next => { stand(m, p, { hands: ['stretch', 'stretch'], look: 'out' }); K.wait(m, p, 1.2, () => { if (S.solo.some(q => q !== u && q.mode === 'stay')) cheer(K, S, p.who); A.laugh(1.6); stand(m, p); K.wait(m, p, 1, next); }); }]
      });
      if (m.spin) { m.spin = Math.min(1, m.spin + S.dt / 1.6); A.whirl = m.spin * m.spin * (3 - 2 * m.spin) * PI * 2; }
    },
    back(K, fb, S, u, m, p) { reflect(K, fb, S, m, p.A, p.who, p.X, p.Z, m.T); },
    end(K, S, u, m) { quiet(m.cast[0]); }
  });

  /* ---------- The dressing table ---------- */

  const COMPACT = (c, w, h) => { c.fillStyle = '#ffd9e4'; c.beginPath(); c.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7); c.fill(); c.fillStyle = '#e88ba6'; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.3, h * 0.3, 0, 0, 7); c.fill(); };
  const BOW = (c, w, h) => { c.fillStyle = '#e8486a'; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(0, 0); c.lineTo(0, h); c.moveTo(w / 2, h / 2); c.lineTo(w, 0); c.lineTo(w, h); c.fill(); c.fillStyle = '#ffa3b6'; c.fillRect(w * 0.4, h * 0.3, w * 0.2, h * 0.4); };
  M.define('vanity', Object.assign({}, SEATED, {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), he = m.he; m.seat = 45; if (S.off[T.key] && !S.tiny) K.useThing(S, T);
      K.seatOf(S, m, T, 'stool', T.x, T.z + 5, T.z + 34); K.takeSeat(S, m, m.she, R() < 0.5 ? 1 : -1, { pose: 'pampering' }, p => { m.sat = 1; (p || m.she).free = true; });
      if (he) K.go(m, he, T.x + 78, T.z + 34, () => { he.home_ = [he.X, he.Z]; K.turn(m, he, -PI * 0.6, 0.5); stand(m, he); K.wait(m, he, 0.8, () => { he.free = true; }); });
    },
    tick(K, S, u, m, dt) {
      if (m.over) return; const T = m.T, x = K.across(S, T.x, T.z), she = m.she, he = m.he, A = she.A, back = () => { if (he) K.turn(m, he, -PI * 0.6, 0.5); };
      busy(K, S, u, m, she, {
        brush: [3, next => { const n = R() < 0.5; sit(m, she, { hands: n ? ['tuck', 'lap'] : ['lap', 'tuck'], head: n ? -0.25 : 0.25 }); K.wait(m, she, 0.5, () => { A.busyness = 1.3; S.sound('brush', { x }); K.wait(m, she, 1.1, () => { S.sound('brush', { x }); K.wait(m, she, 1.1, () => { A.busyness = 0; glints(S, she, 3); next(); }); }); }); }],
        lips: [2.2, next => { sit(m, she, { hands: ['lap', 'mouth'], fwd: 0.17 }); K.wait(m, she, 0.6, () => { A.scrub = 0.6; K.wait(m, she, 1.5, () => { A.scrub = 0; sit(m, she, { hands: ['lap', 'lap'], fwd: 0.05, seconds: 0.4 }); S.sound('kiss', { x, power: 0.6 }); const h = head(she); K.love(S, h.x, h.y - 1, 2); K.wait(m, she, 0.8, next); }); }); }],
        powder: [2, next => { sit(m, she, { hands: ['work', 'cheek'], look: 'out' }); K.wait(m, she, 0.5, () => { A.busyness = 1; const puff = () => { glints(S, she, 7, [1, 0.86, 0.88], { g: K.GL['·'], vy: -0.5, life: 1.4, glow: 0.3 }); S.sound('brush', { x, power: 0.5 }); }; puff(); K.wait(m, she, 0.9, () => { puff(); A.busyness = 0; if (R() < 0.4) { sit(m, she, { hands: ['eyes', 'lap'], fwd: 0.22, seconds: 0.25 }); K.say(S, 'she', '¡Achú!', 1.4); if (he && he.free) he.A.laugh(1.6); } K.wait(m, she, 1, next); }); }); }],
        scent: [1.3, next => { sit(m, she, { hands: ['nape', 'work'], look: 'up' }); K.wait(m, she, 0.5, () => { glints(S, she, 10, [0.86, 0.8, 1], { vx: (R() - 0.5) * 5, life: 1.7 }); S.sound('puff', { x, power: 0.4 }); K.wait(m, she, 1, next); }); }],
        admire: [2, next => { const n = R() < 0.5 ? 1 : -1; sit(m, she, { hands: ['tuck', 'tuck'], head: n * 0.6 }); K.wait(m, she, 1.2, () => { sit(m, she, { hands: ['lap', 'cheek'], head: -n * 0.6 }); K.wait(m, she, 1.3, next); }); }],
        ask: [he && he.free && m.t > 5 ? 2.4 : 0, next => {
          he.free = false; const q = pick([['¿Rosa o rojo?', 'El que tú quieras… rojo.'], ['¿Así o suelto?', 'Suelto. Siempre suelto.'], ['¿Se nota mucho?', 'Se nota que eres tú.'], ['¿Ya casi?', 'Yo ya estaba listo hace rato.']]);
          K.turn(m, she, PI * 0.62, 0.7); sit(m, she, { hands: ['lap', 'hold'], look: 'up' }); K.say(S, 'she', q[0], 1.9); K.wait(m, she, 1.9, () => { stand(m, he, { hands: ['side', 'mouth'], look: 'up' }); K.wait(m, he, 0.7, () => { stand(m, he, { hands: ['side', 'open'], look: 'down' }); K.say(S, 'he', q[1], 2.2); K.wait(m, he, 1.4, () => { he.free = true; }); }); K.wait(m, she, 2.2, () => { A.laugh(1.7); K.wait(m, she, 1, () => { K.turn(m, she, PI, 0.6); sit(m, she); K.wait(m, she, 0.4, next); }); }); });
        }]
      });
      if (he && he.home_) busy(K, S, u, m, he, {
        lean: [2.4, next => { stand(m, he, { hands: pick([['hips', 'side'], ['crossed', 'crossed'], ['side', 'side']]), look: 'down' }); K.wait(m, he, 2, next); }],
        yawn: [m.t > 9 ? 1 : 0, next => { stand(m, he, { hands: ['mouth', 'stretch'], look: 'up', fwd: -0.06 }); K.wait(m, he, 1.4, next); }],
        // Her bow, handed over with great care
        bow: [she.free !== undefined && m.t > 6 ? 1.6 : 0, next => { he.hold = { name: 'bow', draw: BOW, w: 17, h: 11, up: 4 }; stand(m, he, { hands: ['work', 'work'], look: 'down' }); K.say(S, 'he', '¿Este?', 1.6); K.wait(m, he, 1.6, () => { stand(m, he, { hands: ['work', 'work'], fwd: 0.24 }); K.wait(m, he, 0.8, () => { he.hold = null; A.laugh(1.4); glints(S, she, 4); stand(m, he, { hands: ['side', 'side'] }); K.wait(m, he, 0.8, next); }); }); }],
        // Every man, next to every mirror
        own: [1.4, next => { K.turn(m, he, PI, 0.6); stand(m, he, { hands: ['side', 'nape'], fwd: 0.06 }); K.wait(m, he, 1.5, () => { stand(m, he, { hands: ['nape', 'side'], look: 'up' }); K.wait(m, he, 1, () => { back(); K.wait(m, he, 0.4, next); }); }); }],
        kiss: [m.t > 8 && m.sat && !m.kissed ? 2.6 : 0, next => { m.kissed = 1; K.go(m, he, T.x + 42, T.z + 38, () => { K.turn(m, he, -PI * 0.62, 0.35); stand(m, he, { hands: ['side', 'side'], fwd: 0.52, look: 'down' }); K.wait(m, he, 0.8, () => { S.sound('kiss', { x }); const h = head(she); K.love(S, h.x, h.y - 1, 9); K.say(S, 'he', '¡Guapísima!', 2); K.wait(m, he, 0.7, () => { stand(m, he); K.go(m, he, he.home_[0], he.home_[1], () => { back(); K.wait(m, he, 0.5, next); }); }); }); }); }]
      });
      K.every(m, 'cat', dt, 5, 9, () => K.perch(S, 'cat', { key: T.key + '-top', x: T.x - 48, z: T.z + 1, h: 72, order: T.z + 3, base: T.z + 30, pose: 'sitting', long: 30, look: 'right' }));
      if (m.t > 17 && !m.ready) { m.ready = 1; S.sound('win', { x }); const h = head(she); K.love(S, h.x, h.y - 2, 6); glints(S, she, 10); if (!he) cheer(K, S, 'she'); }
    },
    back(K, fb, S, u, m, p) { if (p.who === 'she' && m.sat) reflect(K, fb, S, m, p.A, 'she', p.X, p.Z, m.T, true); },
    end(K, S, u, m) { for (const p of m.cast) { quiet(p); p.hold = null; } }
  }));

  /* ---------- The desk ---------- */

  const BALL = (c, w, h) => { c.fillStyle = '#e9e2d4'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill(); c.strokeStyle = '#b9ae9c'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(w * 0.2, h * 0.4); c.lineTo(w * 0.6, h * 0.6); c.lineTo(w * 0.8, h * 0.3); c.stroke(); };
  M.define('study', Object.assign({}, SEATED, {
    cast: true, calm: true,
    begin(K, S, u, m) { const T = m.T = K.thing(S, u), p = m.cast[0], x = T.x + (T.flip ? -14 : 14); K.seatOf(S, m, T, 'chair', x, T.z + 4, T.z + 30); K.takeSeat(S, m, p, R() < 0.5 ? 1 : -1, { pose: 'working', look: 'down' }, () => { m.sat = 1; p.free = true; S.sound('page', { x: K.across(S, T.x, T.z) }); }); },
    tick(K, S, u, m, dt) {
      if (m.over || !m.sat) return; const T = m.T, p = m.cast[0], A = p.A, he = p.who === 'he', x = K.across(S, T.x, T.z); if (u.place.play && !S.tiny) { m.wait = (m.wait || 0) + dt; u.left = Math.max(u.left, 24); if (m.wait > 0.5 && typeof Books !== 'undefined' && Books.seated() || m.wait > 12) u.place.play = false; return; }
      const write = () => sit(m, p, { hands: ['work', 'work'], look: 'down', fwd: 0.13 });
      if (m.writes) K.every(m, 'pen', dt, 1.1, 2.2, () => S.sound('pen', { x }));
      busy(K, S, u, m, p, {
        write: [5, next => { write(); K.wait(m, p, 0.4, () => { m.writes = 1; A.busyness = 0.5 + R() * 0.3; K.wait(m, p, 2.6 + R() * 2.6, () => { m.writes = 0; A.busyness = 0; next(); }); }); }],
        think: [2.4, next => { sit(m, p, { hands: ['work', 'cheek'], look: 'up', head: (R() - 0.5) * 0.7 }); K.wait(m, p, 1.9, () => { if (R() < 0.6) { const h = head(p); K.mote(S, { x: h.x, y: h.y - 3, vy: -1.2, life: 2, g: K.GL['✦'], c: [1, 0.9, 0.5], glow: 1 }); sit(m, p, { hands: ['work', 'high'], look: 'out', seconds: 0.3 }); } K.wait(m, p, 0.7, next); }); }],
        gaze: [1.4, next => { sit(m, p, { hands: ['cheek', 'work'], look: 'out', head: 0.5, fwd: 0.08 }); K.wait(m, p, 2.6, next); }],
        page: [1.6, next => { sit(m, p, { hands: ['out', 'work'], look: 'down', fwd: 0.15 }); K.wait(m, p, 0.6, () => { S.sound('page', { x }); write(); K.wait(m, p, 0.7, next); }); }],
        stretch: [m.t > 9 ? 1.5 : 0, next => { sit(m, p, { hands: ['stretch', 'stretch'], look: 'up', fwd: -0.12, seconds: 0.9 }); S.sound('creak', { x, power: 0.3 }); K.wait(m, p, 1.7, () => { sit(m, p, { hands: he ? ['nape', 'lap'] : ['lap', 'tuck'] }); K.wait(m, p, 0.8, next); }); }],
        // Not like that. Over the shoulder with it
        crumple: [m.t > 6 ? 1.3 : 0, next => { write(); A.busyness = 1.8; S.sound('page', { x }); K.wait(m, p, 0.8, () => { A.busyness = 0; const n = R() < 0.5 ? 1 : -1; sit(m, p, { hands: n > 0 ? ['work', 'high'] : ['high', 'work'], look: 'down', seconds: 0.25 }); K.toss(m, { name: 'ball', draw: BALL, w: 10, high: 10, x: p.X + n * 16, z: p.Z + 8, h: 128, vx: n * (26 + R() * 34), vh: 120 + R() * 60, g: 420, spin: 6, life: 7 + R() * 4, rest: 4 }); const c = S.pets.find(q => q.mode === 'stay' && (q.kind === 'cat' || q.kind === 'pup')); if (c) S.after.push([1.1, () => { if (u.m === m) K.gather(S, [c.kind], [[p.X + n * 74, p.Z + 34, n > 0 ? 'left' : 'right']], { pose: 'playing', long: 9 }); }]); K.wait(m, p, 1, next); }); }]
      });
      // Exactly on the paper, of course
      if (m.t > 8) K.every(m, 'cat', dt, 6, 10, () => { if (K.perch(S, 'cat', { key: T.key + '-paper', x: T.x - 14, z: T.z + 2, h: 74, order: T.z + 4, base: T.z + 34, pose: 'loaf', long: 26 })) S.after.push([4, () => { if (u.m === m) { A.laugh(2); K.say(S, p.who, 'Ay, Misi…', 2.2); } }]); });
      K.every(m, 'dog', dt, 7, 12, () => K.gather(S, ['dog', 'saga'], [[T.x - 66, T.z + 62, 'right'], [T.x + 96, T.z + 62, 'left']], { pose: 'lying', long: 40 }));
    },
    front(K, fb, S, u, m) { K.flying(fb, S, m, true); },
    end(K, S, u, m) { quiet(m.cast[0]); }
  }));

  /* ---------- The easel ---------- */

  // The picture stays where it is until the next one is begun
  // mine: one of hers stands on it (js/game/paint/). ask('he' | 'she', act): go and paint something, or write: 'study'
  WOL.Easel = { n: Math.random() * 3 | 0, v: 1, mine: '', ask: (who, act) => { want = { who, act: act || 'paint', t: 0, next: 0 }; } }; let want = null;
  const onEasel = () => { WOL.Easel.mine = WOL.Paintings ? WOL.Paintings.bag().easel || '' : ''; }; onEasel(); GameState.on('games', q => { if (q.all) onEasel(); });
  const anew = fast => { const E = WOL.Easel, his = WOL.Story && WOL.Story.has('dibujo') && !WOL.Story.has('sol') && WOL.Paintings.get(E.mine); if (his && his.b === 'casa-sol') return; if (E.mine) { E.mine = ''; WOL.Paintings.bag().easel = ''; GameState.keepBag('art', { easel: true }); } E.n++; E.v = fast ? 0.4 : 0; };
  function asked(S) {
    const q = want; if (!q || typeof Stage !== 'undefined' && Stage.on || (q.next -= S.dt || 0) > 0) return; q.next = 1; if ((q.t += 1) > 90 || !S.cabin) { want = null; return; }
    const u = [S.two].concat(S.solo).find(u => u && !u.gone && u.mode === 'stay' && u.act === q.act && u.m && !u.m.over && u.who === q.who); if (u) { want = null; if (u.place) u.place.play = false; u.left = Math.max(u.left, 40); if (q.act !== 'paint') return; for (const p of u.m.cast) p.way = p.slide = null; u.m.done = 0; u.m.on = 0; anew(); u.m.cast[0].free = true; return; }
    const here = S.cabin.people(); if (!here.includes(q.who) && !here.includes('two')) { if (!q.called) { q.called = true; S.cabin.summon(q.who); } return; }
    const m = S.cabin.targets(q.who).find(m => m.acts.includes(q.act)); if (m && S.cabin.send(q.who, { place: m.place, act: q.act, own: true }) === 'ok') want = null;
    if (m) return; const other = [S.two].concat(S.solo).find(u => u && !u.gone && u.mode === 'stay' && u.act === q.act && u.who !== q.who);
    // The other one is at it: lets them have it
    if (other && !q.asked) { q.asked = true; S.cabin.halt(other.who || 'two'); }
  }
  Weather.overlays.push({ update(S) { if (S.cabin && !S.tiny) asked(S); } });
  M.define('paint', {
    cast: true, calm: true,
    begin(K, S, u, m) { const E = WOL.Easel, p = m.cast[0]; m.T = K.thing(S, u); if (!S.tiny && E.v >= 1 && !u.place.play && !(E.mine && m.fast)) anew(m.fast); p.home_ = [p.X, p.Z]; m.look = p.A.base === undefined ? PI : p.A.base; m.side = p.X >= m.T.x ? 1 : -1; m.look = -m.side * PI * 0.66; K.turn(m, p, m.look, 0.5); stand(m, p); K.wait(m, p, 0.6, () => { p.free = true; }); },
    tick(K, S, u, m, dt) {
      // She sent them here: as soon as they stand at it, she paints (js/game/paint/paint.js)
      if (u.place.play && !S.tiny) { if (m.over || !m.cast[0].free) return; m.wait = (m.wait || 0) + dt; u.left = Math.max(u.left, 24); if (m.wait > 0.5 && typeof Paint !== 'undefined' && Paint.seated() || m.wait > 12) u.place.play = false; return; }
      if (m.over) return; const E = WOL.Easel, p = m.cast[0], A = p.A, T = m.T, d = m.side, x = K.across(S, T.x, T.z), far = d < 0 ? ['work', 'out'] : ['out', 'work'];
      const dabs = () => { S.sound('brush', { x }); const q = K.at(S, T.x - 30 + R() * 60, 84 + R() * 50, T.z + 1); for (let i = 0; i < 2; i++) K.mote(S, { x: q.x + R() * 2, y: q.y, vx: (R() - 0.3) * 3, vy: 1 + R() * 2, life: 0.6 + R() * 0.4, g: K.GL['•'], c: K.PINKS[R() * 6 | 0], glow: 0.2 }); };
      if (m.on && E.v < 1) { E.v = Math.min(1, E.v + dt / 21); A.busyness = 0.7 + 0.5 * noise2(m.t * 0.7, 2); K.every(m, 'dab', dt, 0.7, 1.5, dabs); }
      const paint = next => { A.pose('painting', { look: 'out', seconds: 0.5, fwd: R() * 0.12 }); K.wait(m, p, 0.4, () => { m.on = 1; K.wait(m, p, 2.4 + R() * 2.4, () => { m.on = 0; A.busyness = 0; next(); }); }); };
      busy(K, S, u, m, p, E.v >= 1 ? {
        // Done. From far away it is even better
        proud: [m.done ? 0 : 1, next => { m.done = 1; K.slide(m, p, { x: p.home_[0] + d * 16, z: p.home_[1] + 26 }, 1.1, () => { stand(m, p, { hands: ['hips', 'hips'], fwd: -0.04 }); K.wait(m, p, 0.9, () => { S.sound('win', { x }); const q = K.at(S, T.x, 140, T.z); K.love(S, q.x, q.y, 9); A.pose('cheering', { seconds: 0.4 }); cheer(K, S, p.who); u.left = Math.min(u.left, 6); K.wait(m, p, 1.3, () => { K.turn(m, p, 0, 0.7); stand(m, p, { hands: d < 0 ? ['hips', 'open'] : ['open', 'hips'] }); K.wait(m, p, 1.6, next); }); }); }); }],
        admire: [m.done ? 1 : 0, next => { K.turn(m, p, m.look, 0.6); stand(m, p, { hands: ['crossed', 'crossed'], head: 0.2 }); K.wait(m, p, 2, next); }]
      } : {
        paint: [6, paint],
        mix: [2, next => { stand(m, p, { hands: ['work', 'work'], look: 'down', fwd: 0.06 }); A.busyness = 1; S.sound('brush', { x, power: 0.6 }); K.wait(m, p, 1.4, () => { A.busyness = 0; next(); }); }],
        // Two steps back, the head to one side
        back: [m.t > 5 ? 1.6 : 0, next => { stand(m, p); K.slide(m, p, { x: p.home_[0] + d * 14, z: p.home_[1] + 20 }, 0.9, () => { stand(m, p, { hands: d < 0 ? ['side', 'mouth'] : ['mouth', 'side'], head: d * 0.4 }); K.wait(m, p, 1.6, () => { stand(m, p); K.slide(m, p, { x: p.home_[0], z: p.home_[1] }, 0.8, next); }); }); }],
        // The thumb: nobody knows what it is for
        thumb: [1, next => { stand(m, p, { hands: far, look: 'out', fwd: -0.05 }); K.wait(m, p, 1.4, next); }],
        cheek: [m.t > 7 && !m.spot ? 1.2 : 0, next => { m.spot = 1; stand(m, p, { hands: d < 0 ? ['side', 'cheek'] : ['cheek', 'side'] }); K.wait(m, p, 0.8, () => { m.paint = K.PINKS[R() * 6 | 0]; glints(S, p, 4, m.paint); K.turn(m, p, 0.3 * d, 0.6); K.say(S, p.who, '¿Qué? ¿Tengo algo?', 2.2); K.wait(m, p, 1.5, () => { A.laugh(1.6); K.wait(m, p, 1, () => { K.turn(m, p, m.look, 0.6); K.wait(m, p, 0.4, next); }); }); }); }]
      });
      K.every(m, 'dog', dt, 6, 11, () => K.gather(S, ['dog', 'pup'], [[T.x - 70, T.z + 30, 'right'], [T.x + 34, T.z + 56, 'away']]));
    },
    end(K, S, u, m) { quiet(m.cast[0]); }
  });
})(window);
