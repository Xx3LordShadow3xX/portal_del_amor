/* ========================================
   RUNNER: "Corre conmigo"
   A run through the seven weathers. Jump, duck, collect hearts. One stumble
   and the run is over; with "Más tranqui" everything is slower and there are
   three lives: whoever stumbles sits down for a second, gets up and goes on.
   As long as D or → is held she runs faster; that costs nothing.
   Everything she collected stays hers either way.

   HOW IT LIVES ON THE PAGE
     · an overlay of the stage (Weather.overlays) that is painted last. The
       weather behind it is the real one; this file adds the road
       (track.js) and what lies on it (obstacles.js)
     · the way leads through all weathers. Weather.start() dissolves the
       scene, and the road dissolves in the same patches at the same moment
     · its panes are ordinary Panels, its door is a button in the Dock
     · closed means closed: no listener, no picture, no memory stays

   FEEL   all the numbers that decide how it feels are in FEEL, right below.
   HEARTS what they are worth is in js/data/economy.js (runner).
   ======================================== */

(function () {
  const { FrameBuffer, Noise, clamp, lerp, smooth, damp, glyph } = WOL;
  const { World, halo } = WOL.RunnerTrack, { Course, draw: drawThing, hearts: makeHearts, drawHeart, bake: bakeThings } = WOL.RunnerThings;

  const FEEL = {
    metre: 1 / 1.75,                    // in heights: he is 1.75 m
    speed: [3.5, 5], calm: [2.7, 3.4],  // metres a second, at the start and at most
    warm: 100,                          // seconds until it is as fast as it gets
    dash: 1.5,                          // so many times faster while she holds the key. Jumps shorten with it, so what can be done slowly can be done fast
    see: 1.75, seeCalm: 2.3,            // seconds that everything is in sight before it arrives, at least. Slows small screens down
    jump: 3.6,                          // heights a second at take-off
    rise: 7.2, cut: 15, fall: 9.2,      // gravity: going up with the key held, let go, coming down
    float: 2.1,                         // heights a second. Where the road is slower than this, jumps last longer, or slow would be harder than fast
    early: 0.18,                        // a jump asked for this long before landing still counts
    late: 0.09,                         // and this long after touching something, too
    crouch: 0.5,                        // the shortest duck
    lives: 1, livesCalm: 3,             // stumbles until the run is over
    down: 1.05, safe: 2.6,              // seconds on the ground, seconds of peace afterwards
    last: 1.5,                          // the last stumble: this long until the pane comes
    stage: [140, 175],                  // metres in every weather
    milestone: 100
  };
  const WAY = ['clear-sky', 'sunny-bliss', 'cherry-blossoms', 'rose-petals', 'heart-rain', 'starry-romance', 'love-snow'];
  const DISSOLVE = 1.4;                 // the same as the stage

  /* Who can run. big: how much larger than life an animal is, or it would be
     lost on the road. top, duck: height that counts, upright and low. low: how
     far down hanging things may come, in hundredths. Everybody jumps equally
     high and the things on the ground are the same, so it is as easy with a small
     dog as with a tall boy. */
  const RUNNERS = {
    she: { who: 'her', body: 0.9, top: 0.84, duck: 0.56, half: 0.1, low: 75 },
    he: { who: 'him', body: 1, top: 0.86, duck: 0.58, half: 0.1, low: 75 },
    cat: { who: 'cat', pet: true, big: 2.1, body: 0.55, top: 0.48, duck: 0.26, half: 0.17, low: 40 },
    luna: { who: 'luna', pet: true, big: 2.1, body: 0.55, top: 0.48, duck: 0.28, half: 0.17, low: 40 },
    pup: { who: 'pup', pet: true, big: 1.6, body: 0.45, top: 0.44, duck: 0.25, half: 0.14, low: 35 },
    dog: { who: 'dog', pet: true, big: 1.5, body: 0.58, top: 0.56, duck: 0.36, half: 0.18, low: 46, needs: 500 },
    saga: { who: 'saga', pet: true, big: 1.5, body: 0.58, top: 0.56, duck: 0.36, half: 0.18, low: 46, needs: 1000 }
  };
  const nameOf = id => CHARACTERS[RUNNERS[id].who].name;
  const PAY = () => Object.assign({ heart: 1, bigHeart: 5, milestone: 3, record: 10, mostPerRun: 60 }, typeof ECONOMY === 'undefined' ? null : ECONOMY.runner);
  const number = n => Math.floor(n).toLocaleString('es');

  /* ---------- State ---------- */

  let phase = 'off';                    // off, choose, run, pause, end, leaving
  let G = null;                         // everything that exists only while it is open
  let run = null;                       // the run itself
  let ui = null;
  const played = () => GameState.setting('runner-learned', false) || GameState.runner.metres > 0;
  const calm = () => !!GameState.setting('runner-calm', false);
  const open = id => { const R = RUNNERS[id]; return !!R && !!CHARACTERS[R.who] && (!R.pet || !!WOL.placePet && WOL.Pack.has(R.who)) && !(R.needs > GameState.runner.metres); };
  const chosen = () => { const id = GameState.setting('runner-who', 'she'); return open(id) ? id : 'she'; };
  const say = (name, o) => { if (Weather.scene) Weather.scene.S.sound(name, Object.assign({ x: G && G.view ? G.view.x / G.view.cols : 0.3 }, o)); };

  function measure(S) {
    const H = S.rows * S.aspect, wide = S.W > 130, scale = clamp(Math.min(H * 0.2, S.W * 0.27), 13, 34);
    const v = { cols: S.cols, rows: S.rows, aspect: S.aspect, W: S.W, H, wide, scale, ground: Math.round(S.rows * (wide ? 0.8 : 0.75)), x: Math.round(S.cols * (wide ? 0.25 : 0.2)), low: RUNNERS[chosen()].low };
    v.ahead = (v.cols - v.x) / scale; v.rush = wide ? 1 : 0.5;
    return v;
  }

  /* ---------- The two of the scene step aside ----------
     Nobody should meet themselves on the road. While the game is open the
     scene's own couple (and the animal that runs) are simply not painted. */

  const mine = new WeakSet(), away = [];
  let NOBODY = null;
  function hide(sample, test) {
    const proto = Object.getPrototypeOf(sample);
    if (away.some(a => a.proto === proto)) return;
    const a = { proto, draw: proto.draw, reflect: proto.reflect, since: G.t };
    // They fade within a second, so nobody vanishes with a pop
    const wrap = paint => function (fb, o) {
      if (mine.has(this) || !G || !Weather.scene || this.S !== Weather.scene.S || !test(this)) return paint.call(this, fb, o);
      const k = 1 - smooth(0, 0.9, G.t - a.since);
      // Some scenes take the picture to paint it themselves (between bridge and railing): they get an empty one
      if (!(fb instanceof FrameBuffer)) { if (k > 0.5) paint.call(this, fb, o); else fb.blit(NOBODY = NOBODY || new FrameBuffer(1, 1, G.atlas), 0, 0); return; }
      if (k > 0.02) paint.call(this, fb, Object.assign({}, o, { alpha: k * (o && o.alpha !== undefined ? o.alpha : 1) }));
    };
    proto.draw = wrap(a.draw);
    if (a.reflect) proto.reflect = wrap(a.reflect);
    away.push(a);
  }
  function unhide() { for (const a of away) { a.proto.draw = a.draw; if (a.reflect) a.proto.reflect = a.reflect; } away.length = 0; }

  /* ---------- Who runs ---------- */

  function figure(S, id, o) {
    const R = RUNNERS[id];
    let b = R.pet ? WOL.placePet(S, Object.assign(o, { kind: R.who, shy: true })) : WOL.placeCouple(S, Object.assign(o, { only: id }));
    // An animal the engine does not know yet runs as a dog of its size
    if (R.pet && b.kind !== R.who) b = WOL.placePet(S, Object.assign(o, { kind: 'dog', scale: o.scale * (CHARACTERS[R.who].size || 1) }));
    mine.add(b);
    return b;
  }
  function embody(S, world, id) {
    const R = RUNNERS[id], v = G.view, L = world.def.body, o = { x: v.x, y: v.ground, scale: v.scale * (R.big || 1), facing: 'right', pose: 'running', lighting: Object.assign({}, L) };
    const b = figure(S, id, o);
    // A road runs through their hill, so the couple steps aside for everybody
    if (R.pet && !away.length) hide(WOL.placeCouple(S, { only: 'she' }), () => true);
    hide(b, R.pet ? q => q.kind === (G && RUNNERS[G.who].who) : () => true);
    b.scaleOf = R.big || 1; b.lamp = -1;
    return b;
  }
  const act = (name, o) => { for (const b of [G.body, G.oldBody]) if (b && b.name !== name) { try { b.pose(name === 'cheering' && b.scaleOf > 1 ? 'happy' : name, o); } catch (e) { /* an animal may not know every pose */ } } };
  function moveBody(b, world, dt, moved) {
    const v = G.view;
    b.at.x = v.x; b.at.y = v.ground - run.y * v.scale / v.aspect;
    b.lastX = b.at.x - moved * v.scale;          // the road moves, not the runner: tell the feet
    if (b.scaleOf > 1) b.fly = run.air && run.down <= 0 ? clamp(run.vy / (FEEL.jump * 0.9), -1, 1) : null;       // an animal leaps in a bow
    b.hurry = clamp((run.boost - 1) / (FEEL.dash - 1), 0, 1);
    b.update(dt);
    // Night falls on the runner as on everything else
    const n = Math.round(world.night * 8);
    if (n !== b.lamp && world.def.night) { b.lamp = n; const L = world.def.body, T = world.tint, dim = c => WOL.Color.hex(c).map((q, i) => q * (0.35 + 0.65 * T[i])); b.light({ body: dim(L.body), shade: dim(L.shade), rimPower: L.rimPower * (1 - 0.3 * world.night) }); }
  }

  /* ---------- Small things that fly ---------- */

  const HEART = glyph('♥'), PUFF = Array.from('°∘·•').map(glyph), SPARK = Array.from('✦+·*').map(glyph), OFF = Array.from('·+*✦✧♥#%@').map(glyph);
  function bit(x, y, vx, vy, life, g, c, o) {
    const p = G.bits[G.nextBit = (G.nextBit + 1) % G.bits.length];
    p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = life; p.age = 0; p.g = g; p.c = c; p.fall = o && o.fall || 0; p.glow = o && o.glow || 0; p.road = o && o.road ? 1 : 0;
  }
  function dust(n, wide) {
    const v = G.view, D = G.world.colors, R = Math.random;
    for (let i = 0; i < n; i++) bit(v.x + (R() - 0.6) * wide, v.ground - 0.4 - R() * 0.8, -2 - R() * 7, -1.5 - R() * 3, 0.35 + R() * 0.4, PUFF[R() * 4 | 0], D[R() * D.length | 0], { fall: 7, road: true });
  }
  function shine(x, y, n, c) { const R = Math.random; for (let i = 0; i < n; i++) { const a = R() * 6.28, s = 6 + R() * 12; bit(x, y, Math.cos(a) * s, Math.sin(a) * s * 0.55, 0.3 + R() * 0.35, SPARK[R() * 4 | 0], c, { glow: 0.9 }); } }
  function floatHearts(n) { const v = G.view, R = Math.random, r = G.view.scale / v.aspect; for (let i = 0; i < n; i++) bit(v.x + (R() - 0.5) * v.scale * 0.7, v.ground - r * (0.5 + R() * 0.7) - run.y * r, (R() - 0.5) * 5, -5 - R() * 6, 1 + R() * 0.9, HEART, [[1, 0.36, 0.56], [1, 0.62, 0.74], [1, 0.84, 0.88]][R() * 3 | 0], { glow: 0.7, fall: -1 }); }

  /* ---------- A run ---------- */

  function fresh() {
    const from = run ? run.dist : 0, R = RUNNERS[G.who];
    run = {
      dist: from, from, clock: 0, y: 0, vy: 0, air: false, pace: 0, flow: 1, v: 0,
      asked: 0, held: false, low: false, lowUntil: 0, ducking: false,
      down: 0, safe: 0, lives: calm() ? FEEL.livesCalm : FEEL.lives, over: 0, calm: calm(), hearts: 0, big: 0, streak: 0, best: 0, chain: 0, chainAge: 9, marks: 0, paid: 0, banked: false,
      stage: 0, stageLength: lerp(...FEEL.stage, Math.random()), metresIn: {}, steps: 0, tour: false, going: true,
      fast: false, boost: 1, dashed: 0
    };
    G.course = new Course(Math.random, R.body);
    G.course.at = from + 2.2;
  }

  const metres = () => Math.max(0, (run.dist - run.from) / FEEL.metre);
  const found = () => { const P = PAY(); return run.hearts * P.heart + run.big * P.bigHeart + run.marks * P.milestone; };       // what she collected
  const worth = () => Math.min(PAY().mostPerRun, found());                                                                    // what fits in her pockets
  // In small lumps, so that nothing is lost if the page is closed in the middle
  function pay(extra) { if (run.tour) return; const P = PAY(), due = Math.min(P.mostPerRun, worth() + (extra || 0)) - run.paid; if (due > 0) { run.paid += due; GameState.earn(due, { why: 'runner', quiet: true }); } }

  function bank() {
    if (!run || run.banked || metres() < 5) return null;
    run.banked = true;
    const score = Math.floor(metres()), before = GameState.runner, places = {};
    for (const id in run.metresIn) places[id] = Math.floor(run.metresIn[id]);
    const main = Object.keys(places).sort((a, b) => places[b] - places[a])[0];
    const r = GameState.recordRun({ score, metres: score, themes: places });
    // The best of each weather is what she ran inside that weather. (Quiet when recordRun already looked at `themes`)
    for (const id in places) if (places[id] > (GameState.runner.byTheme[id] || 0)) GameState.recordRun({ score: places[id], theme: id, metres: 0 });
    pay(r.record ? PAY().record : 0);
    return { score, record: r.record, first: !before.best, hearts: run.paid, found: found(), full: found() > PAY().mostPerRun, places, before: before.byTheme, main, best: run.best };
  }

  function speed() {
    const c = run.calm, S = c ? FEEL.calm : FEEL.speed, v = lerp(S[0], S[1], smooth(0, FEEL.warm, run.clock)) * FEEL.metre;
    return Math.min(v, G.view.ahead / (c ? FEEL.seeCalm : FEEL.see));
  }

  function hop() {
    run.vy = FEEL.jump; run.air = true; run.asked = 0; run.ducking = false; run.low = false; run.lowUntil = 0;
    for (const t of G.course.list) if (t.touch > 0 && !t.hit) t.excused = true;
    act('jumping'); say('jump'); dust(4, 4);
    if (run.tour) K.jumps++;
  }

  // Where a thing is now, in heights from the runner
  const placeOf = t => (t.x - run.dist) * (1 + (t.art && t.art.def.rush || 0) * G.view.rush);

  function live(dt) {
    const R = RUNNERS[G.who], course = G.course, v = G.view;
    run.clock += dt; run.chainAge += dt; run.safe = Math.max(0, run.safe - dt);
    if (run.over > 0) { run.over -= dt; if (run.over <= 0) { run.dist += run.v * run.pace * dt; finish(); return 0; } }
    else if (run.down > 0) { run.down -= dt; if (run.down <= 0) { run.safe = FEEL.safe; act('running', { seconds: 0.35 }); } }
    run.pace += ((run.down > 0 ? 0 : 1) - run.pace) * damp(run.down > 0 ? 7 : 3.2, dt);
    run.v = speed();
    const want = run.fast && run.down <= 0 && run.over <= 0 ? FEEL.dash : 1;
    run.boost += (want - run.boost) * damp(want > run.boost ? 5 : 3.6, dt);
    if (want > 1) { run.dashed += dt; if (run.dashed > 0.8 && !run.tour && !GameState.setting('runner-dash', false)) { GameState.set('runner-dash', true); ui.hint(null); } }
    const moved = run.v * run.boost * run.pace * dt;
    run.dist += moved;
    const id = G.world.id; run.metresIn[id] = (run.metresIn[id] || 0) + moved / FEEL.metre; run.stage += moved / FEEL.metre;

    // Up and down
    let under = false;
    for (const t of course.list) if (!t.heart && !t.jump && !t.hit && !run.air) { const q = placeOf(t); if (q > t.box[0] - R.half - 0.12 && q < t.box[1] + R.half + 0.12) under = true; }
    run.asked = Math.max(0, run.asked - dt);
    if (run.asked > 0 && !run.air && run.down <= 0 && !(run.ducking && under)) hop();
    if (run.air) {
      const g = run.low ? FEEL.fall * 2.6 : run.vy > 0 ? run.held ? FEEL.rise : FEEL.cut : FEEL.fall, d = dt * clamp(run.v / FEEL.float, 0.6, 1) * run.boost;
      run.y += run.vy * d - g * d * d / 2; run.vy -= g * d;
      if (run.y <= 0) { run.y = 0; run.vy = 0; run.air = false; dust(5, 6); if (run.down <= 0) act(run.low ? 'ducking' : 'running', { seconds: 0.16 }); }
    }
    const low = !run.air && run.down <= 0 && (run.low || run.clock < run.lowUntil || run.ducking && under);
    if (low !== run.ducking) { run.ducking = low; if (!run.air && run.down <= 0) act(low ? 'ducking' : 'running', { seconds: low ? 0.13 : 0.22 }); }
    // A little dust under the feet now and then
    run.steps -= moved; if (run.steps < 0 && !run.air && run.pace > 0.6) { run.steps = 0.35 + Math.random() * 0.8; dust(run.boost > 1.2 ? 3 : 1, 5); }

    // What she meets
    const y0 = run.y + 0.05, y1 = run.y + (run.ducking ? R.duck : R.top);
    for (const t of course.list) {
      const q = placeOf(t);
      if (t.heart) {
        if (t.taken) { t.taken += dt; continue; }
        if (Math.abs(q) < 0.3 + (t.big ? 0.12 : 0) && t.y > run.y - 0.16 && t.y < run.y + (run.ducking ? R.duck + 0.12 : R.body) + 0.2 && run.down <= 0) take(t);
        continue;
      }
      if (t.hit) { t.gone = (t.gone || 0) + dt; continue; }
      const top = t.box[3], foot = t.jump ? 0 : v.low / 100 + 0.06;
      // Over the middle is over
      if (t.jump && run.air && y0 > top && q < (t.box[0] + t.box[1]) / 2 + 0.04 && q > t.box[0] - R.half) t.excused = true;
      const meets = q > t.box[0] - R.half && q < t.box[1] + R.half && y1 > foot && y0 < top;
      if (meets && !t.excused && run.safe <= 0 && run.down <= 0) { t.touch = (t.touch || 0) + dt; if (t.touch > FEEL.late) stumble(t); }
      if (!t.passed && q < t.box[0] - R.half - 0.1) { t.passed = true; if (run.down <= 0) { run.streak++; run.best = Math.max(run.best, run.streak); } }
    }
    if (!run.tour && metres() >= (run.marks + 1) * FEEL.milestone) { run.marks++; floatHearts(9); say('mark'); ui.cheer((run.marks * FEEL.milestone) + ' m'); pay(); }
    course.fill(run.dist, v.ahead + 0.8, run.v, G.world.things, (run.calm ? 1.25 : 1) * (1 + 0.4 * (run.boost - 1))); course.tidy(run.dist, v.x / v.scale + 2);

    // Time for another weather: first the road empties, then everything changes
    if (!run.tour && run.stage > run.stageLength && G.next && G.next.ready) {
      course.hold = true;
      if (course.clear && run.down <= 0 && G.mix >= 1) { pay(); travel(G.next.id); }
    }
    return moved;
  }

  function take(t) {
    const v = G.view, x = v.x + placeOf(t) * v.scale, y = v.ground - t.y * v.scale / v.aspect;
    t.taken = 0.001;
    if (t.big) run.big++; else run.hearts++;
    run.chain = run.chainAge < 2.2 ? run.chain + 1 : 0; run.chainAge = 0;
    shine(x, y, t.big ? 14 : 6, [1, 0.72, 0.82]);
    if (t.big) floatHearts(6);
    // Every heart in a row sounds one step higher; a long streak begins higher up
    say('heart', { n: 5 + Math.min(3, run.streak / 5 | 0) + [0, 1, 2, 3, 4, 5, 4, 3, 4, 5, 6, 7][Math.min(11, run.chain)], big: t.big });
  }

  function stumble(t) {
    t.hit = true; run.down = FEEL.down; run.streak = 0; run.chain = 0; run.ducking = false;
    if (run.vy > 0) run.vy = 0;
    act('tumbled', { seconds: 0.26 }); say('oops'); dust(12, 12);
    const v = G.view; shine(v.x + 4, v.ground - v.scale / v.aspect * 0.8, 5, [1, 0.9, 0.6]);
    if (run.tour) return;                                // while she learns, nothing counts
    run.lives--;
    if (run.lives <= 0) { run.over = FEEL.last; run.held = run.low = false; run.asked = 0; ui.hint(null); }
    else ui.cheer(run.lives === 1 ? '¡Arriba! Queda una vida' : '¡Arriba! Quedan ' + run.lives + ' vidas');
  }

  /* ---------- The first time ----------
     js/ui/tour.js leads through it, js/data/tours.js has the words. She runs in an empty
     world, and what she needs is laid in her way one thing at a time. The road waits for
     her: it slows down until she has found the key. Nothing counts here, except the hearts. */

  let tour = null, about = {};
  const saved = { tour: null }, keepTour = () => GameState.keep('runner-tour', saved.tour), loadTour = () => { const s = GameState.setting('runner-tour', null); saved.tour = s && typeof s === 'object' ? s : null; };
  const K = {
    jumps: 0, high: false, thing: null, tries: 0,
    get touch() { return ui.box.classList.contains('touch'); }, get low() { return !!run && run.ducking; }, get fast() { return !!run && run.fast; }, get boost() { return run ? run.boost : 1; }, get dashed() { return run ? run.dashed : 0; }, get air() { return !!run && run.air; }, get hearts() { return run ? run.hearts + run.big : 0; },
    keys: () => K.touch ? null : ui.pads, purse: () => ui.hearts.parentNode, stop: () => ui.stop,
    begin() { K.jumps = 0; K.high = false; K.tries = 0; K.thing = null; if (run) run.dashed = 0; about = {}; },
    put(kind) { K.begin(); K.kind = kind; K.thing = G.course.put(kind, run.dist, G.view.ahead, run.v * run.boost, G.world.things); },
    // Past it without touching it. After a stumble the same comes again
    get over() { const t = K.thing; return !!t && t.passed && !t.hit; },
    again() { const t = K.thing; if (t && t.hit && run.down <= 0 && placeOf(t) < -0.5) { K.tries++; K.thing = G.course.put(K.kind, run.dist, G.view.ahead, run.v * run.boost, G.world.things); } },
    oops: text => { const t = K.thing; if (t && t.hit && !t.told) { t.told = true; tour.aside(text); } }
  };
  function waits() {
    const t = run.tour && K.thing; if (!t || t.hit || t.passed) return 1;
    const q = placeOf(t), near = q / Math.max(0.5, run.v * run.boost), done = t.jump ? run.air : run.ducking;
    return !done && q > 0.2 ? near < 0.42 ? 0.05 : near < 1 ? 0.45 : 1 : 1;
  }
  // The key that is not its turn: he says so once, kindly
  function wrong(kind) {
    const s = tour.on && tour.step.step; if (!s || !s.wants || s.wants === kind || about[kind] || K.touch) return;
    about[kind] = 1; tour.aside(TOURS.runner.not[kind] + ' ' + TOURS.runner.is[s.wants]);
  }
  function learn(at, again) {
    if (phase !== 'choose' && phase !== 'end') return;
    begin(); run.tour = true; run.banked = true; run.stageLength = 1e9; G.course.quiet = true; K.begin(); ui.lesson(true); tour.start(at, again);
  }
  // The last page. What she picked up on the way is hers
  function learned() {
    const got = worth(); run.tour = false; pay(); const n = run.paid || got; GameState.set('runner-learned', true); GameState.set('runner-dash', true);
    halt(); say('record'); Panels.open('runner-tour', { last: true, hearts: n });
  }
  // The run stops, and she stands there
  function halt() {
    quietly(() => Panels.close()); ui.lesson(false); phase = 'choose'; run.banked = true; run.held = run.low = run.fast = false; run.boost = 1; run.y = 0; run.air = false; run.safe = run.down = 0; run.ducking = false; keysDown.clear(); G.course.list = [];
    if (G.body.face) G.body.face('front', 0.5); act('standing', { seconds: 0.6 });
  }
  function quit() { if (!tour.on) return; tour.stop(); halt(); Panels.open(tour.due() ? 'runner-tour' : 'runner'); }

  /* ---------- From weather to weather ---------- */

  function after(id) { const here = WAY.filter(w => WOL.themes[w]), i = here.indexOf(id); return here[(i + 1) % here.length]; }

  function travel(id) {
    const old = G.world, oldBody = G.body;
    G.expect = id; G.moved = true;
    Weather.start(id);                                     // calls start() below
    const S = Weather.scene.S;
    G.old = old; G.oldBody = oldBody; G.mix = 0;
    G.world = G.next; G.next = null; G.world.S = S; G.world.colors = G.world.def.dust.map(WOL.Color.hex);
    G.body = embody(S, G.world, G.who); copyPose(oldBody, G.body);
    G.course.hold = false; G.course.left = 0; G.course.bag = [];
    run.stage = 0; run.stageLength = lerp(...FEEL.stage, Math.random());
    ui.place(id);
  }
  // The same person in the same step, only dressed for the new weather
  function copyPose(a, b) { if (a.name !== b.name) try { b.pose(a.name, { seconds: 0 }); } catch (e) { /* stays running */ } if (a.phase !== undefined) b.phase = a.phase; }

  function prepare(id) { G.next = new World(Weather.scene.S, id, G.view); }

  // The window changed its size: everything is painted anew, the run goes on
  function resized(S) {
    const v = G.view = measure(S), list = G.course ? G.course.list : [];
    G.next = null; G.old = null; G.oldBody = null; G.mix = 1; G.tmp = null; G.moved = true;
    const w = G.world = new World(S, WAY.includes(S.id) ? S.id : 'love-snow', v); w.work(1e9); w.colors = w.def.dust.map(WOL.Color.hex);
    for (const t of list) if (t.art) t.art = w.things.find(a => a.def === t.art.def) || w.things.find(a => a.def.kind === t.art.def.kind);
    G.hearts = makeHearts(S, v);
    const name = G.body ? G.body.name : 'standing';
    G.body = embody(S, w, G.who); try { G.body.pose(name, { seconds: 0 }); } catch (e) { /* running */ }
    G.incoming = null; run.shown = true;
  }

  /* ---------- Painting ---------- */

  function shade(fb, x, y, w, a) {
    for (let r = Math.round(y) - 1; r <= y + 1; r++) for (let c = Math.floor(x - w); c <= x + w; c++) {
      if (!fb.inside(c, r)) continue;
      const dx = (c + 0.5 - x) / w, dy = (r + 0.5 - y) * fb.aspect / 3.4, d = 1 - dx * dx - dy * dy;
      if (d > 0) { const i = r * fb.cols + c, k = 1 - Math.min(1, d * 1.6) * a; fb.br[i] *= k; fb.bg[i] *= k; fb.bb[i] *= k; fb.lr[i] *= k; fb.lg[i] *= k; fb.lb[i] *= k; fb.ir[i] *= k; fb.ig[i] *= k; fb.ib[i] *= k; }
    }
  }

  function paint(fb, world, body, dt, flow) {
    const v = G.view, row = v.scale / v.aspect, t = G.t;
    world.behind(fb, run.dist, dt);
    if (run.going || G.course) for (const q of G.course.list) if (q.art && q.art.pics.length && world.things.includes(q.art)) {
      const x = v.x + placeOf(q) * v.scale, w = q.art.def.w * v.scale / 100, a = q.gone ? 1 - smooth(0.1, 0.7, q.gone) : 1;
      if (x < -w || x > v.cols + w || a <= 0) continue;
      if (q.art.def.id !== 'puddle') shade(fb, x, v.ground + 0.7, w * (q.jump ? 0.34 : 0.26), (q.jump ? 0.34 : 0.2) * a);
      drawThing(fb, world, q, x, v.ground, t, a);
    }
    const beat = 1 + Weather.music.bass * 0.05;
    for (const q of G.course.list) if (q.heart) {
      const x = v.x + placeOf(q) * v.scale;
      if (x < -8 || x > v.cols + 8 || q.taken > 0.02) continue;
      drawHeart(fb, G.hearts, q, x, v.ground - (q.y * beat + 0.03 * Math.sin(t * 2.4 + q.seed * 6)) * row, t);
    }
    const high = clamp(run.y / 1.1, 0, 1);
    shade(fb, v.x, v.ground + 0.6, v.scale * (0.26 - 0.1 * high) * (body.scaleOf > 1 ? 1.3 : 1), 0.42 - 0.2 * high);
    const blink = run.safe > 0 && run.down <= 0 ? 0.68 + 0.26 * Math.sin(run.safe * 8.5) * Math.min(1, run.safe) + 0.3 * smooth(0.5, 0, run.safe) : 1;
    body.draw(fb, blink < 0.99 ? { alpha: Math.min(1, blink) } : undefined);
    world.before(fb, run.dist, dt, flow);
    if (world === G.world) gusts(fb, dt);
    for (const p of G.bits) if (p.age < p.life) {
      const c = Math.floor(p.x), r = Math.floor(p.y), k = 1 - p.age / p.life;
      if (fb.inside(c, r)) fb.ink(r * fb.cols + c, p.g, p.c[0], p.c[1], p.c[2], Math.min(1, k * 1.8), p.glow * k);
    }
  }

  /* The air that rushes past while she holds the key: thin lines, most of them behind her and over
     her head, so the road ahead stays clear */
  const LINE = ['~', '-', '-', '·'].map(glyph), quietEyes = window.matchMedia('(prefers-reduced-motion: reduce)');
  function gusts(fb, dt) {
    const k = clamp((run.boost - 1) / (FEEL.dash - 1), 0, 1), v = G.view, L = G.lines, row = v.scale / v.aspect; if (phase !== 'run' && phase !== 'pause' || quietEyes.matches || k < 0.05 && !L.some(q => q.k > 0)) return;
    for (const q of L) {
      if (q.k <= 0) { if (k < 0.4 || Math.random() > dt * 5) continue; q.k = 1; q.x = v.x + (Math.random() * 1.5 - 0.3) * v.scale; q.y = Math.round(v.ground - (0.12 + Math.random() * 1.45) * row); q.n = 5 + Math.random() * 10 | 0; q.v = (3 + Math.random() * 1.6) * v.scale; }
      q.x -= q.v * dt; q.k -= dt * 1.9; const a = Math.min(1, q.k * 2.4) * k * 0.62;
      for (let i = 0; i < q.n; i++) { const c = Math.round(q.x) + i, e = 1 - i / q.n; if (a > 0.02 && fb.inside(c, q.y)) fb.ink(q.y * fb.cols + c, LINE[i / q.n * 4 | 0], 1, 0.95, 0.92, a * e, 0.25 * a * e); }
    }
  }

  // Exactly the patches of the stage's own dissolve (js/weather.js), so scene and road burn away as one picture
  function dissolve(fb, old, k, accent) {
    const { cols, rows } = fb, e = k * 1.45 - 0.2, road = Math.floor(G.view.ground - 3 * G.view.scale / G.view.aspect);
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
      const th = 0.5 + 0.38 * Noise.noise2(c * 0.022, r * 0.045) + 0.12 * Noise.noise2(c * 0.11, r * 0.2), d = e - th;
      if (d >= 0.2) continue;
      if (d < 0) fb.copyCell(i, old, i);
      else if (r > road) { const h = Noise.hash2(c + ((k * 24) | 0) * 31, r), q = 1 - d / 0.2; if (h < q * 0.85) fb.ink(i, OFF[(h * 997 | 0) % OFF.length], accent[0], accent[1], accent[2], q, q * 1.2, 0); }
    }
  }

  /* ---------- The overlay ---------- */

  const overlay = {
    top: () => phase !== 'off',
    hot: () => false,
    click: () => phase !== 'off' && phase !== 'leaving',
    start(S) {
      if (phase === 'off' || !G || !G.view) return;
      if (S.cols !== G.view.cols || S.rows !== G.view.rows || G.atlas !== S.atlas) { G.atlas = S.atlas; if (phase === 'leaving') { close(); return; } resized(S); }
    },
    update(S) {
      if (phase === 'off') return;
      const dt = G.dt = S.dt; G.t += dt; G.began += dt;
      if (phase === 'leaving') { leaving(); if (phase === 'off') return; }
      else if (!G.world) {
        // The road is painted while the pane opens, then it appears
        if (G.incoming.work(7)) { const w = G.world = G.incoming; G.incoming = null; w.colors = w.def.dust.map(WOL.Color.hex); G.body = embody(S, w, G.who); act('standing', { seconds: 0 }); G.mix = 0; G.hearts = makeHearts(S, G.view); }
        return;
      }
      if (G.mix < 1) {
        G.mix = Math.min(1, G.mix + dt / DISSOLVE);
        if (G.mix >= 1) { G.old = null; G.oldBody = null; if (phase === 'leaving') { close(); return; } }
      }
      let moved = 0;
      if (phase === 'run') {
        if (tour.on) { K.again(); tour.tick(dt); } if (phase !== 'run') { ui.tick(); return; }
        run.flow += (waits() - run.flow) * damp(9, dt);
        run.warm = Math.min(1, run.warm + dt / 0.7);         // after a pause everything starts gently
        let left = dt * run.flow * run.warm;
        while (left > 1e-5) { const d = Math.min(1 / 60, left); left -= d; moved += live(d); if (phase !== 'run') break; }
        // The next weather is painted long before it is needed, a little at a time
        if (!run.tour && !G.next && run.stage > 25 && G.mix >= 1) prepare(after(G.world.id));
        if (G.next && !G.next.ready) G.next.work(run.stage > run.stageLength ? 5 : 1);
      }
      if (phase === 'run' || phase === 'end' || phase === 'choose' || phase === 'leaving') for (const [b, w] of [[G.body, G.world], [G.oldBody, G.old]]) if (b && w) moveBody(b, w, dt * (phase === 'run' ? Math.max(0.25, run.flow) : 1), moved);
      const shift = moved * G.view.scale;
      G.flow = dt > 0 ? moved / dt : 0;
      if (phase !== 'pause') for (const p of G.bits) if (p.age < p.life) { p.age += dt; p.vy += p.fall * dt; p.x += p.vx * dt - shift * p.road; p.y += p.vy * dt; }
      if (phase === 'end' && run.party > 0) { run.party -= dt; run.nextParty -= dt; if (run.nextParty < 0) { run.nextParty = 0.15 + Math.random() * 0.3; floatHearts(3); } }
      ui.tick();
    },
    draw(fb, t, S) {
      if (phase === 'off' || !G.world && !G.old) return;
      const dt = phase === 'pause' ? 0 : G.dt, busy = G.mix < 1;
      if (busy) {
        if (!G.tmp || G.tmp.n !== fb.n) G.tmp = new FrameBuffer(fb.cols, fb.rows, fb.atlas);
        G.tmp.copyFrom(fb);
        if (G.old) paint(G.tmp, G.old, G.oldBody, dt, G.flow);
      }
      if (G.world) paint(fb, G.world, G.body, dt, G.flow);
      if (busy) {
        dissolve(fb, G.tmp, G.mix, Shell.accent);
      }
    }
  };

  /* ---------- Coming and going ---------- */

  function enter() {
    if (phase !== 'off' || !Weather.scene) return;
    const home = Weather.current, first = WAY.includes(home) ? home : WOL.themes['love-snow'] ? 'love-snow' : 'clear-sky';
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    phase = 'choose';
    G = { home, view: null, atlas: Weather.scene.S.atlas, world: null, next: null, old: null, body: null, oldBody: null, mix: 1, tmp: null, t: 0, dt: 0, began: 0, flow: 0, moved: false, who: chosen(), bits: Array.from({ length: 110 }, () => ({ age: 1, life: 0 })), nextBit: 0, lines: Array.from({ length: 13 }, () => ({ k: 0, x: 0, y: 0, n: 0, v: 0 })), course: null, hearts: null, incoming: null };
    Shell.takeOver('runner', { sound: true, music: true });
    if (first !== home) { G.moved = true; Weather.start(first); }
    const S = Weather.scene.S;
    G.view = measure(S); run = null; fresh();
    G.incoming = new World(S, first, G.view);
    loadTour(); ui.show(); listen(true);
    Panels.open(tour.due() ? 'runner-tour' : 'runner');
  }

  function go() {
    if (phase !== 'choose' && phase !== 'end') return;
    begin(); if (!GameState.setting('runner-dash', false)) ui.hint('fast');
  }
  function begin() {
    quietly(() => Panels.close());
    if (!G.world) { G.incoming.work(1e9); overlay.update(Object.assign(Object.create(Weather.scene.S), { dt: 0 })); }
    recast();
    fresh(); run.warm = 0; phase = 'run';
    if (G.body.face) G.body.face('right', 0.3);
    act('running', { seconds: 0.5 });
    ui.reset(); ui.place(G.world.id);
  }
  // Somebody else runs: a new figure, and the hanging things at the right height
  function recast() {
    const who = chosen(), low = RUNNERS[who].low, S = Weather.scene.S;
    if (low !== G.view.low) { G.view.low = low; G.next = null; for (const step of bakeThings(G.world)) void step; }
    if (who !== G.who || !G.body) { G.who = who; if (G.world) { G.body = embody(S, G.world, who); act('standing', { seconds: 0 }); } }
  }

  function pause() { if (phase !== 'run') return; phase = 'pause'; run.held = run.low = run.fast = false; keysDown.clear(); run.asked = 0; ui.hint(null); Panels.open('runner-pause'); }
  function resume() { if (phase !== 'pause') return; quietly(() => Panels.close()); run.warm = 0; phase = 'run'; }
  function finish() {
    if (phase !== 'pause' && phase !== 'run') return;
    if (tour.on) { quit(); return; }
    quietly(() => Panels.close());
    phase = 'end'; run.held = run.low = run.fast = false; keysDown.clear(); run.boost = 1; run.y = 0; run.air = false; run.safe = 0; run.down = 0; run.ducking = false;
    for (const t of G.course.list) if (!t.heart) { t.hit = true; } else t.taken = 1;
    G.course.list = [];
    const r = bank() || { score: Math.floor(metres()), record: false, hearts: run.paid, places: {}, before: GameState.runner.byTheme, best: run.best };
    if (G.body.face) G.body.face('front', 0.5);
    act(r.record ? 'cheering' : 'standing', { seconds: 0.6 });
    if (r.record) { run.party = 5; run.nextParty = 0; say('record'); }
    Panels.open('runner-end', r);
  }

  function leave() {
    if (phase === 'off' || phase === 'leaving') return;
    tour.stop(); ui.lesson(false); bank(); if (run) pay();
    quietly(() => { if (Panels.current && Panels.current.startsWith('runner')) Panels.close(); });
    listen(false); ui.hide();
    phase = 'leaving'; G.wait = 0; G.sent = false;
    Shell.giveBack('runner');
  }
  /* The scene at home needs to know where the letter is before it can arrange
     itself, so the letter begins to show first. */
  function leaving() {
    G.wait += G.dt;
    if (G.sent || (G.moved && G.wait < 1.2 && Shell.holder() === null && Shell.cardOpacity() < 0.02 && WAY.includes(G.home))) return;
    G.sent = true;
    unhide();
    if (G.moved && WOL.themes[G.home]) Weather.start(G.home);
    if (phase !== 'leaving') return;
    if (!G.world) { close(); return; }
    G.old = G.world; G.oldBody = G.body; G.world = null; G.body = null; G.next = null; G.mix = 0;
  }
  function close() { unhide(); listen(false); ui.hide(); phase = 'off'; G = null; run = null; }

  let quiet = false;
  function quietly(fn) { quiet = true; try { fn(); } finally { quiet = false; } }

  /* ---------- Keys and fingers. They only listen while it is open ---------- */

  const UP = ['Space', 'ArrowUp', 'KeyW'], LOW = ['ArrowDown', 'KeyS'], FAST = ['ArrowRight', 'KeyD'], BACK = ['ArrowLeft', 'KeyA'], keysDown = new Set();
  let finger = null, thumb = null;
  const ask = () => { if (phase !== 'run') return; run.asked = FEEL.early; run.held = true; };
  const release = () => { if (run) run.held = false; };
  const crouch = on => { if (!run) return; if (on && phase === 'run') { run.low = true; run.lowUntil = run.clock + FEEL.crouch; run.asked = 0; } else run.low = false; };

  const dash = on => { if (!run || phase !== 'run' && on || run.fast === on) return; run.fast = on; if (on && run.down <= 0) { say('dash'); if (!run.air) dust(7, 7); } };

  const EARS = {
    keydown(e) {
      if (phase === 'leaving' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (phase === 'pause' && e.code === 'KeyP') { e.preventDefault(); resume(); return; }
      if (phase !== 'run') return;
      const up = UP.includes(e.code), low = LOW.includes(e.code), fast = FAST.includes(e.code), back = BACK.includes(e.code);
      if (up || low || fast || back) {
        e.preventDefault(); e.stopPropagation(); ui.key(e.code, true);
        if (fast) { keysDown.add(e.code); dash(true); }           // also when it was already held before the pause
        if (e.repeat) return; if (up) ask(); else if (low) crouch(true); if (tour.on) wrong(up ? 'up' : low ? 'low' : fast ? 'fast' : 'back');
      }
      else if (e.key === 'Enter' && tour.on) { const b = ui.asks.querySelector('.main'); if (b && !e.repeat) { e.preventDefault(); e.stopPropagation(); b.click(); } }
      else if (e.key === 'Escape' || e.code === 'KeyP') { e.preventDefault(); e.stopPropagation(); pause(); }
    },
    keyup(e) {
      ui.key(e.code, false);
      if (FAST.includes(e.code)) { keysDown.delete(e.code); if (!keysDown.size) dash(false); }
      if (UP.includes(e.code)) { if (phase === 'run') { e.preventDefault(); e.stopPropagation(); } release(); }
      if (LOW.includes(e.code)) crouch(false);
    },
    pointerdown(e) {
      if (e.pointerType === 'touch') ui.touch(true);
      if (phase !== 'run' || e.button > 0) return;
      const on = e.target.closest && e.target.closest('button, input, [data-ui]');
      if (on && on.classList.contains('runner-low')) { crouch(true); finger = { id: e.pointerId, low: true }; return; }
      if (on && on.classList.contains('runner-fast')) { thumb = e.pointerId; dash(true); return; }
      if (on) return;
      finger = { id: e.pointerId, y: e.clientY, x: e.clientX, low: false }; ask();
    },
    pointermove(e) {
      if (!finger || finger.id !== e.pointerId || finger.low || phase !== 'run' || e.pointerType === 'mouse') return;
      // A swipe down: the hop that began under the finger turns into a duck
      if (e.clientY - finger.y > 26 && e.clientY - finger.y > Math.abs(e.clientX - finger.x)) { finger.low = true; release(); crouch(true); }
    },
    pointerup(e) { if (thumb !== null && thumb === e.pointerId) { thumb = null; dash(false); return; } if (!finger || finger.id !== e.pointerId) return; if (finger.low) crouch(false); release(); finger = null; },
    pointercancel(e) { EARS.pointerup(e); },
    blur() { pause(); },
    pagehide() { if (phase === 'run' || phase === 'pause') { bank(); pay(); } }
  };
  const hidden = () => { if (document.hidden) pause(); };
  let listening = false;
  function listen(on) {
    if (on === listening) return;
    listening = on; finger = thumb = null; keysDown.clear();
    for (const k in EARS) window[on ? 'addEventListener' : 'removeEventListener'](k, EARS[k], k === 'blur' || k === 'pagehide' ? false : { capture: true });
    document[on ? 'addEventListener' : 'removeEventListener']('visibilitychange', hidden);
  }

  /* ---------- What is written over the picture ---------- */

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const button = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const placeName = id => { const b = document.querySelector('.weather-option[data-weather="' + id + '"]'); return b ? b.textContent.trim() : ''; };
  const again = (n, cls) => { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); };

  ui = {
    box: null, shown: {}, hinted: null,
    build() {
      const b = this.box = el('div', 'run-hud');
      b.innerHTML = '<p class="runner-count"><b class="runner-metres">0</b><i>m</i></p><p class="runner-hearts"><i aria-hidden="true">♥\uFE0E</i><b>0</b></p><p class="runner-lives" role="img"></p><p class="runner-streak"></p>' +
        '<p class="runner-place" role="status"></p><p class="runner-cheer" aria-hidden="true"></p><div class="runner-hint" hidden><p></p></div>';
      this.school(b);
      const q = s => b.querySelector(s);
      this.metres = q('.runner-metres'); this.hearts = q('.runner-hearts b'); this.lives = q('.runner-lives'); this.streak = q('.runner-streak'); this.where = q('.runner-place'); this.up = q('.runner-cheer'); this.tip = q('.runner-hint');
      this.stop = button('round run-stop', undefined, pause); this.stop.setAttribute('aria-label', 'Pausa'); this.stop.title = 'Pausa';
      this.stop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13M15.5 5.5v13"/></svg>';
      this.low = button('runner-low', undefined, () => {}); this.low.setAttribute('aria-label', 'Agacharse');
      this.low.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 8.5 6.5 7 6.5-7"/></svg>';
      this.fast = button('runner-low runner-fast', undefined, () => {}); this.fast.setAttribute('aria-label', 'Acelerar'); this.fast.classList.remove('runner-low');
      this.fast.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 6 6-6 6M12.5 6l6 6-6 6"/></svg>';
      b.append(this.stop, this.low, this.fast);
      document.body.append(b);
    },
    // The tutorial: a card with the keys on it, and what he says on paper, over the runner's head
    school(b) {
      const r = this.root = el('div', 'run-tour'), c = this.card = el('aside', 'chess-card run-card'), top = el('div', 'chess-top'), shut = button('round', undefined, quit);
      c.dataset.ui = ''; c.setAttribute('aria-label', 'Tutorial'); shut.setAttribute('aria-label', 'Cerrar el tutorial'); shut.title = 'Cerrar el tutorial'; shut.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/></svg>';
      top.append(el('h2', '', TOURS.runner.name), shut); this.pads = el('div', 'run-pads'); this.caps = {};
      const pad = l => { const p = el('div', 'run-pad'); for (const [code, face, kind] of l) { const k = el('kbd', kind, face); this.caps[code] = k; p.append(k); } return p; };
      this.pads.append(pad([['KeyW', 'W', 'up'], ['KeyA', 'A', 'back'], ['KeyS', 'S', 'low'], ['KeyD', 'D', 'fast']]), el('span', '', 'o'), pad([['ArrowUp', '↑', 'up'], ['ArrowLeft', '←', 'back'], ['ArrowDown', '↓', 'low'], ['ArrowRight', '→', 'fast']]));
      this.plan = el('div', 'run-plan'); c.append(top, this.pads, this.plan);
      this.say = el('div', 'chess-say'); this.say.setAttribute('role', 'status'); this.words = el('p'); this.asks = el('div', 'chess-asks'); this.asks.hidden = true; this.say.append(this.words, this.asks);
      r.append(c, this.say); b.append(r); this.shade = 0;
      Shell.pane({ el: c, name: 'corre', radius: 26, alpha: () => this.shade }, [-0.07, -0.09, -0.04], 0.2);
      tour = WOL.makeTour({ name: 'runner', root: r, card: c, K, keys: true, say: (t, a) => this.speak(t, a), surface: n => !n.closest('button, a, input, [data-ui]'), bag: () => saved, keep: keepTour, done: learned });
    },
    // [W] in a sentence is a key
    speak(text, asks) {
      this.words.textContent = ''; for (const [i, s] of text.split(/\[(.+?)\]/).entries()) if (s) this.words.append(i % 2 ? el('kbd', '', s) : s);
      this.asks.replaceChildren(); this.asks.hidden = !asks; if (asks) for (const [name, fn, main] of asks) this.asks.append(button('chess-ask' + (main ? ' main' : ''), name, fn));
      this.say.classList.toggle('on', !!text); this.say.classList.remove('fresh'); void this.say.offsetWidth; this.say.classList.add('fresh'); this.beside();
    },
    // Over her head and out of the way of a jump, between the numbers and the card
    beside() {
      const R = Weather.renderer, v = G && G.view; if (!v) return; const kx = R.cw / R.dpr, ky = R.ch / R.dpr, narrow = innerWidth <= 760, left = narrow ? 14 : Math.max(this.stop.offsetHeight ? 150 : 14, v.x * kx - 40), right = narrow ? innerWidth - 14 : this.card.offsetLeft - 24;
      this.say.style.maxWidth = Math.max(220, Math.min(520, right - left)) + 'px'; this.say.style.left = Math.round(left) + 'px';
      this.say.style.top = Math.round(Math.max(narrow ? this.card.offsetTop + this.card.offsetHeight + 12 : 20, (v.ground - v.scale / v.aspect * 2.02) * ky - this.say.offsetHeight)) + 'px';
    },
    lesson(on) { if (!this.box) return; this.box.classList.toggle('lesson', on); if (!on) { this.say.classList.remove('on'); this.asks.hidden = true; for (const c in this.caps) this.caps[c].classList.remove('down', 'turn'); this.turn = null; } this.stage_ = -1; },
    key(code, down) { const k = this.caps && this.caps[code]; if (k) k.classList.toggle('down', down); },
    teach(dt) {
      const on = tour.on && phase === 'run'; this.shade = clamp(this.shade + (on ? dt : -dt) * 3.4, 0, 1); if (this.card.style.opacity !== String(this.shade)) this.card.style.opacity = this.shade; if (!on) return;
      const q = tour.step, turn = q.step && (q.step.lit || q.step.wants) || ''; if (turn !== this.turn) { this.turn = turn; for (const c in this.caps) { const k = this.caps[c]; k.classList.toggle('turn', turn === 'all' ? !k.classList.contains('back') : turn === 'both' ? k.classList.contains('up') || k.classList.contains('fast') : !!turn && k.classList.contains(turn)); } }
      if (q.ch !== this.stage_) { this.stage_ = q.ch; tour.plan(this.plan); } this.beside();
    },
    show() { if (!this.box) this.build(); this.box.classList.add('on'); document.body.classList.add('is-running'); this.reset(); this.touch(window.matchMedia('(pointer: coarse)').matches); },
    hide() { if (!this.box) return; this.box.classList.remove('on', 'live'); document.body.classList.remove('is-running'); this.hint(null); },
    touch(on) { if (this.box && on) this.box.classList.add('touch'); },
    reset() { this.shown = {}; this.metres.textContent = '0'; this.hearts.textContent = '0'; this.streak.textContent = ''; this.lives.textContent = ''; this.hint(null); this.where.classList.remove('go'); this.up.classList.remove('go'); },
    // Only what changed is written
    set(name, node, text) { if (this.shown[name] === text) return false; this.shown[name] = text; node.textContent = text; return true; },
    tick() {
      const live = phase === 'run'; this.teach(G.dt); if (this.hinted) this.hint(this.hinted);
      if (this.shown.live !== live) { this.shown.live = live; this.box.classList.toggle('live', live); }
      if (!live) return;
      this.set('m', this.metres, number(metres()));
      const h = found();
      if (this.set('h', this.hearts, String(h)) && h) again(this.hearts.parentNode, 'beat');
      // Flowers for lives, only when there are several
      if (this.set('l', this.lives, run.calm ? '✿'.repeat(run.lives) + '❀'.repeat(FEEL.livesCalm - run.lives) : '')) { this.lives.hidden = !run.calm; this.lives.setAttribute('aria-label', 'Vidas: ' + run.lives); again(this.lives, 'beat'); }
      this.set('s', this.streak, run.streak > 2 ? 'racha de ' + run.streak : '');
    },
    place(id) { this.where.textContent = placeName(id); again(this.where, 'go'); },
    cheer(text) { this.up.textContent = text; again(this.up, 'go'); },
    // One line over her head, for a while
    hint(kind) {
      if (!this.box) return; if (kind && run.clock > 9) kind = null;
      if (kind !== this.hinted) {
        this.hinted = kind; this.tip.hidden = !kind;
        if (kind) {
          const touch = this.box.classList.contains('touch'), p = this.tip.firstChild; p.textContent = '';
          const parts = touch ? ['Deja apretado ', ['»'], ' y corres más rápido'] : ['Deja apretada ', ['D'], ' o ', ['→'], ' y corres más rápido'];
          for (const s of parts) p.append(Array.isArray(s) ? el('kbd', '', s[0]) : s);
        }
      }
      if (kind) {
        const R = Weather.renderer, v = G.view, w = this.tip.offsetWidth, x = clamp(v.x * R.cw / R.dpr - w / 3, 14, innerWidth - w - 14), y = (v.ground - v.scale / v.aspect * 2.3) * R.ch / R.dpr;
        this.tip.style.transform = 'translate(' + x.toFixed(1) + 'px,' + Math.max(90, y - this.tip.offsetHeight / 2).toFixed(1) + 'px)';
      }
    }
  };

  /* ---------- Panes ---------- */

  function calmSwitch() {
    const b = button('chip runner-calm', 'Más tranqui', () => { GameState.set('runner-calm', !calm()); box.refresh(); }), what = el('span', '');
    const box = el('div', 'runner-setting'); box.append(b, what);
    box.refresh = () => { b.setAttribute('aria-pressed', calm()); what.textContent = calm() ? 'Más despacio, y con tres vidas' : 'Una sola vida: a ver hasta dónde llegas'; };
    box.refresh();
    return box;
  }

  // Small moving portraits. The one who was chosen is already running
  const cast = { list: [], age: 0 };
  function portraits(box, note) {
    cast.list = [];
    box.textContent = '';
    const S = Weather.scene.S, context = WOL.Looks.context(WAY.includes(Weather.current) ? Weather.current : 'love-snow', S.hour());
    const small = innerWidth <= 760, wideOf = R => small ? R.pet ? 66 : 62 : R.pet ? 88 : 80, tallOf = R => small ? R.pet ? 50 : 122 : R.pet ? 62 : 146, fine = 0.8, R0 = Weather.renderer, cw = R0.cw / R0.dpr * fine, ch = R0.ch / R0.dpr * fine;
    for (const id of ['she', 'he', 'cat', 'luna', 'pup', 'dog', 'saga']) {
      const R = RUNNERS[id];
      if (!CHARACTERS[R.who] || R.pet && !WOL.placePet) continue;
      const ok = open(id), here = !R.pet || WOL.Pack.has(R.who), wide = wideOf(R), tall = tallOf(R), b = el('button', 'runner-who' + (R.pet ? '' : ' person')); b.type = 'button'; b.setAttribute('role', 'radio');
      const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true');
      b.append(c, el('span', '', here ? nameOf(id) : PACK_WORDS.hidden));
      const m = new WOL.Mini(c, { cols: Math.round(wide / cw), rows: Math.round(tall / ch), size: fine, seed: 3 + cast.list.length });
      const u = m.S, o = { x: u.W * (R.pet ? 0.54 : 0.5), y: u.rows - 1, scale: R.pet ? Math.min(u.W * ({ cat: 1.5, luna: 1.5, pup: 1.35 }[id] || 1.14), u.H * ({ cat: 2.6, luna: 2.6, pup: 3 }[id] || 2)) : u.H * 0.88, facing: 'right', pose: 'standing', context, lighting: { body: '#8a6a90', shade: '#5a4470', rim: '#fff0e4', rimPower: 0.7, show: ok ? 0.86 : here ? 0.1 : 0.03 } };
      const who = figure(u, id, o);
      const p = { id, b, m, who, ok };
      b.addEventListener('click', () => {
        const left = Math.ceil(R.needs - GameState.runner.metres);
        if (!here) { note.textContent = PACK_WORDS.absent; return; }
        if (!ok) { note.textContent = nameOf(id) + ' se anima cuando juntes ' + number(R.needs) + ' metros. ' + (left > 1 ? 'Faltan ' + number(left) + '.' : 'Falta uno.'); return; }
        GameState.set('runner-who', id); note.textContent = ''; mark(); recast();
      });
      if (!ok) b.setAttribute('aria-label', here ? nameOf(id) + ', todavía no' : PACK_WORDS.absent);
      box.append(b); cast.list.push(p);
    }
    mark(); cast.age = 9;
  }
  function mark() {
    const now = chosen();
    for (const p of cast.list) { const on = p.id === now; p.b.setAttribute('aria-checked', on); p.b.classList.toggle('waiting', !p.ok); if (on !== p.on) { p.on = on; try { p.who.pose(on ? 'running' : 'standing', { seconds: 0.4 }); } catch (e) { /* fine */ } } }
  }
  function animate(dt) {
    cast.age += dt;
    if (cast.age < 1 / 15) return;
    const d = Math.min(0.1, cast.age); cast.age = 0;
    for (const p of cast.list) { p.m.step(d).clear(); p.who.update(d); p.who.draw(p.m.fb); p.m.show(); }
  }

  Panels.define('runner', {
    title: 'Corre conmigo', size: 'small',
    build(body, panel) {
      body.append(el('p', 'hint', '¿Quién sale a correr hoy?'));
      panel.who = el('div', 'runner-cast'); panel.who.setAttribute('role', 'radiogroup'); panel.who.setAttribute('aria-label', 'Quién corre');
      panel.note = el('p', 'hint runner-note'); panel.note.setAttribute('role', 'status');
      panel.calm = calmSwitch(); panel.best = el('p', 'runner-best');
      const foot = el('div', 'runner-foot'); foot.append(button('pill main', '¡A correr!', go), panel.best);
      body.append(panel.who, panel.note, panel.calm, foot); tour.link(body, () => learn(0, true));
      this.panel = panel;
    },
    open() {
      const P = this.panel, best = GameState.runner.best;
      P.note.textContent = ''; P.calm.refresh(); P.best.textContent = best ? 'Tu récord: ' + number(best) + ' m' : 'Tu primera carrera';
      portraits(P.who, P.note);
    },
    update(dt) { animate(dt); },
    close() { cast.list = []; this.panel.who.textContent = ''; if (!quiet) leave(); }
  });

  // The first page of the tutorial, and the last one
  function poster(box) {
    const c = document.createElement('canvas'), S = Weather.scene.S, R = RUNNERS[G.who], fine = 0.8, R0 = Weather.renderer; c.setAttribute('aria-hidden', 'true'); box.append(c);
    const m = new WOL.Mini(c, { cols: Math.round(210 / (R0.cw / R0.dpr * fine)), rows: Math.round(150 / (R0.ch / R0.dpr * fine)), size: fine, seed: 5 }), u = m.S;
    const who = figure(u, G.who, { x: u.W * 0.5, y: u.rows - 1, scale: R.pet ? Math.min(u.W * 0.62, u.H * 1.5) : u.H * 0.88, facing: 'right', pose: 'running', context: WOL.Looks.context(WAY.includes(Weather.current) ? Weather.current : 'love-snow', S.hour()), lighting: { body: '#8a6a90', shade: '#5a4470', rim: '#fff0e4', rimPower: 0.7, show: 0.86 } });
    cast.list = [{ m, who }]; cast.age = 9;
  }
  Panels.define('runner-tour', {
    title: TOURS.runner.name, size: 'small',
    build() {},
    open(body, o) {
      body.replaceChildren(); const page = el('div', ''), D = TOURS.runner, cast_ = () => quietly(() => Panels.open('runner')); body.append(page);
      if (o && o.last) { Panels.name(D.end.title); tour.last(page, poster, cast_); if (o.hearts > 0) { const p = el('p', 'runner-got'); p.append(el('i', '', '♥\uFE0E'), ' ' + D.got(o.hearts)); page.querySelector('p').after(p); } }
      else tour.front(page, poster, at => learn(at), played() && cast_);
      const main = page.querySelector('.main'); setTimeout(() => { if (Panels.current === 'runner-tour' && main.isConnected) main.focus({ preventScroll: true }); }, 60);
    },
    update(dt) { animate(dt); },
    close() { cast.list = []; if (!quiet) leave(); }
  });

  Panels.define('runner-pause', {
    title: 'Una pausita', size: 'small',
    build(body, panel) {
      panel.now = el('p', 'hint');
      const keys = panel.keys = el('ul', 'runner-keys');
      const foot = el('div', 'runner-foot'); foot.append(button('pill main', 'Seguir corriendo', resume), panel.end = button('pill', 'Terminar', finish));
      body.append(panel.now, keys, foot);
      this.panel = panel;
    },
    open() {
      const touch = ui.box.classList.contains('touch'), K = this.panel.keys;
      K.textContent = '';
      for (const [what, how] of touch ? [['Saltar', 'Toca la pantalla. Más largo, más alto'], ['Agacharse', 'Mantén la flecha o desliza hacia abajo'], ['Acelerar', 'Deja apretada la doble flecha']] : [['Saltar', 'W, ↑, espacio o un clic. Más largo, más alto'], ['Agacharse', 'S o ↓'], ['Acelerar', 'Deja apretada D o →'], ['Pausa', 'P o Esc']]) { const li = el('li'); li.append(el('b', '', what), el('span', '', how)); K.append(li); }
      this.panel.end.textContent = run.tour ? 'Salir del tutorial' : 'Terminar';
      this.panel.now.textContent = run.tour ? 'Aquí te espero. Tómate tu tiempo.' : 'Vas ' + number(metres()) + ' metros' + (run.calm ? run.lives > 1 ? ' y te quedan ' + run.lives + ' vidas' : ' y te queda una vida' : '') + '. Tómate tu tiempo.';
    },
    close() { if (!quiet) resume(); }
  });

  Panels.define('runner-end', {
    title: 'Qué linda carrera', size: 'small',
    build(body, panel) {
      panel.top = el('div', 'runner-result'); panel.list = el('ul', 'runner-places');
      const foot = el('div', 'runner-foot'); foot.append(button('pill main', 'Otra vez', go), button('pill', 'Cambiar de corredor', () => { quietly(() => Panels.close()); phase = 'choose'; if (G.body.face) G.body.face('right', 0.4); act('standing'); Panels.open('runner'); }), button('pill', 'Volver', leave));
      body.append(panel.top, panel.list, foot);
      this.panel = panel;
    },
    open(body, r) {
      const P = this.panel, best = GameState.runner;
      P.top.textContent = '';
      const far = el('p', 'runner-far'); far.append(el('b', '', number(r.score)), ' metros');
      if (r.record) P.top.append(el('p', 'runner-record', r.first ? 'Tu primer récord' : '¡Nuevo récord!'));
      P.top.append(far);
      const got = el('p', 'runner-got'); got.append(el('i', '', '♥\uFE0E'), ' ' + (r.hearts ? '+' + number(r.hearts) : 'La próxima juntas muchos')); P.top.append(got);
      const line = r.full ? 'Recogiste ' + number(r.found) + '. En los bolsillos te caben ' + number(PAY().mostPerRun) + ' por carrera.' : !r.record && best.best ? 'Tu récord sigue en ' + number(best.best) + ' m.' : '';
      if (line) P.top.append(el('p', 'hint', line));
      P.list.textContent = '';
      const known = WAY.filter(id => best.byTheme[id]);
      if (known.length) for (const id of known) { const li = el('li', r.places[id] && best.byTheme[id] > (r.before[id] || 0) ? 'new' : ''); li.append(el('span', '', placeName(id)), el('b', '', number(best.byTheme[id]) + ' m')); P.list.append(li); }
    },
    close() { if (!quiet) leave(); }
  });

  /* ---------- Sounds ----------
     Notes come from the scale of the page (AmbientSound.tone), so they fit
     whatever is playing. */

  if (typeof AmbientSound !== 'undefined') {
    const E = AmbientSound.EVENTS, tone = AmbientSound.tone;
    const note = (bed, at, f, x, g, long, type, soft) => {
      const P = bed.voice({ x, g, wet: 0.7, cut: 5200 }), v = P.gain(0, P.out);
      v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(1, at + (soft || 0.006)); v.gain.setTargetAtTime(0, at + (soft || 0.006), long / 4.5);
      P.osc(type || 'sine', f, v, at); P.osc('sine', f * 2.003, P.gain(0.22, v), at);
      return P.until(at + long * 1.3);
    };
    const slide = (bed, at, x, g, from, to, time) => {
      const P = bed.voice({ x, g, wet: 0.35, cut: 2600 }), v = P.gain(0, P.out), o = P.osc('sine', from, v, at);
      o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + time);
      v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(1, at + 0.02); v.gain.setTargetAtTime(0, at + time * 0.5, time * 0.3);
      return P.until(at + time * 2.2);
    };
    E.jump = (bed, at, x) => { slide(bed, at, x, 0.035, 210, 390, 0.15); };
    E.heart = (bed, at, x, o) => { const n = o.n || 8; note(bed, at, tone(n), x, 0.04, 0.9); if (o.big) { note(bed, at + 0.09, tone(n + 2), x, 0.035, 1.1); note(bed, at + 0.18, tone(n + 5), x, 0.03, 1.4); } };
    // Off she goes: a breath of air that rises
    E.dash = (bed, at, x) => {
      const P = bed.voice({ x, g: 0.09, wet: 0.35 }), v = P.gain(0, P.out), f = P.filter('bandpass', 420, 0.8, v);
      f.frequency.setValueAtTime(420, at); f.frequency.exponentialRampToValueAtTime(1900, at + 0.34); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(1, at + 0.12); v.gain.setTargetAtTime(0, at + 0.2, 0.13);
      P.noise(f, at); return P.until(at + 0.95);
    };
    E.oops = (bed, at, x) => { slide(bed, at, x, 0.06, 330, 165, 0.26); slide(bed, at + 0.2, x, 0.035, 200, 130, 0.2); };
    E.mark = (bed, at, x) => { [5, 7, 10].forEach((n, i) => note(bed, at + i * 0.1, tone(n), x, 0.026, 1.3)); };
    E.record = (bed, at, x) => { [5, 7, 8, 10, 12, 15].forEach((n, i) => note(bed, at + i * 0.13, tone(n), clamp(x + (i % 2 ? 0.1 : -0.1), 0, 1), 0.034, 1.8)); [10, 12, 15].forEach(n => note(bed, at + 0.95, tone(n), x, 0.024, 3)); };
    Object.assign(AmbientSound.LOUD, { jump: 1.5, dash: 1.4, heart: 2, oops: 1.6, mark: 2, record: 2 });
    Object.assign(AmbientSound.APART, { jump: 0.1, dash: 0.35, heart: 0.05, oops: 0.5, mark: 1, record: 3 });
  }

  /* ---------- The door ---------- */

  Weather.overlays.push(overlay);
  Dock.add({ id: 'runner', order: 1, label: 'Corre conmigo', click: enter, icon: '<circle cx="14.6" cy="4.6" r="2"/><path d="m8.2 9.4 3.2-2 3 1.6 1.3 2.8 3 .9M12.4 8.6l-1.7 4.6 3.3 2.6-.6 4.7M10.6 13.4l-1.5 3.3-4 .5"/>' });

  // For tests: look inside, and play by script
  WOL.Runner = { FEEL, RUNNERS, WAY, enter, go, pause, resume, finish, leave, ask, release, crouch, dash, learn, quit, placeOf, get tour() { return tour; }, K, get phase() { return phase; }, get run() { return run; }, get game() { return G; }, get listening() { return listening; } };
})();
