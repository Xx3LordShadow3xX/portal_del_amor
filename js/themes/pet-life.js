/* ========================================
   THEMES / PET LIFE
   What the five animals do with each other, with the two of them, and with
   themselves. How each of them is, stands in js/data/characters.js (`ways`),
   how they move in js/engine/companions.js, how they get from one place to
   another in js/themes/cabin.js (WOL.PetRoom). Here is only the why.

     WOL.PetLife.tick(S, dt)        every frame, from the room
     WOL.PetLife.hungry(S, o)       somebody is making food, and this one cares a lot
     WOL.PetLife.heed(S, what, x)   something happened there: 'toy', 'food', 'call'. Who looks up?
     WOL.PetLife.start(S, name, a, b)   begins one of the GAMES (also for tests)
     WOL.PetLife.pat(K, S, u, m, q, A, dt)      a hand on a back, see 'pet' in js/themes/moments.js

   One game at a time (S.play), and only with whoever is in the room anyway:
   nobody is called in for it. Each game is a small list of steps; if one of the
   players leaves, is sent away or is needed elsewhere, it is simply over.
   ======================================== */

(function (root) {
  const WOL = root.WOL, L = WOL.PetLife = {}, PI = Math.PI;
  const calm = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const FOOD = { cook: 1, dinner: 1, snack: 1, grill: 1, breakfast: 1, marsh: 0.8 }, HUSHED = { sleep: 1, read: 1, study: 1, cinema: 1, stars: 1, spa: 1, piano: 1, dinner: 1 };
  const K = () => WOL.PetRoom, ways = o => o.A.ways, up = o => !o.A.P.rest;
  const between = (S, a, b) => a + (b - a) * S.rand();
  const doing = S => (S.two.gone ? [] : [S.two]).concat(S.solo).filter(u => u.mode === 'stay').map(u => u.act);
  const faces = (o, to, s) => o.A.face(Math.atan2(to.A.X - o.A.X, (to.A.Z - o.A.Z) * 0.6 + 6), s);
  const sound = (S, name, o, power) => S.sound(name, { x: K().across(S, o.A.X, o.A.Z), power: power || 0.6 });
  // Free to do something: it stays somewhere, on the floor or low down, and nobody waits for it
  const idle = (o, deep) => o.mode === 'stay' && !o.A.busy && o.h < 6 && !WOL.Household.goal(o.kind) && !(o.spot && (o.spot.swim || o.spot.key === 'watch' || o.spot.pet)) && (deep || o.A.awake);
  const there = (S, o) => S.pets.includes(o) && o.mode !== 'through' && o.mode !== 'enter' && o.mode !== 'wait' && !(o.to && o.to.door && o.mode !== 'stay');
  const room = (S, x, z, o, w) => Math.abs(x) < K().HALF - 44 && z > 64 && z < K().DEEP - 10 && K().free(S, x, z, w || 0, o);

  const inRoom = x => Math.max(12 - K().HALF, Math.min(K().HALF - 12, x));
  // Off to x, z, and then `on`
  function run(S, o, x, z, to, on) {
    x = inRoom(x);
    const t = Object.assign({ key: 'romp', x, z, h: 0, pose: 'sitting', base: z, order: null, brief: true, on: on || null }, to);
    if (o.mode === 'stay' && !t.gait) K().wakePet(S, o, t); else { o.to = t; o.round = false; K().walk(S, o); }
    return true;
  }
  // From where it stands, in one leap
  function pounce(S, o, x, z, on) { x = inRoom(x); o.to = { key: 'romp', x, z, h: 0, pose: 'sitting', base: z, order: null, brief: true, leap: true, on }; o.spot = null; K().leap(o, 'up', x, z, 0, S.rand); }
  // The floor beside somebody: on the side from which it comes
  function near(S, o, to, gap) {
    const r = K().girth(o) + K().girth(to) + gap, s = o.A.X > to.A.X ? 1 : -1;
    for (const k of [s, -s]) for (const dz of [4, 16, -10, 28]) { const x = to.A.X + k * r, z = to.A.Z + dz; if (room(S, x, z, o)) return [x, z, k]; }
    return null;
  }
  // Some places all over the floor, one after the other: a round trip
  function round(S, o, n) {
    const out = [], H = K().HALF; let last = o.A.X;
    for (let i = 0; i < 40 && out.length < n; i++) { const x = (last > 0 ? -1 : 1) * between(S, 0.15, 0.78) * H, z = between(S, K().DEEP * 0.44, K().DEEP * 0.94); if (room(S, x, z, o, 8)) { out.push([x, z]); last = x; } }
    return out;
  }
  const after = (o, left, look) => { o.left = left; o.next = 2 + Math.random() * 4; if (look) { o.eye = look; o.eyeFor = 3; } };
  const eyes = o => () => o.A.anchor('head');

  /* ---------- The games ----------
     begin(S, g): true if it can begin. g.a starts it, g.b is the other one.
     step(S, g, dt): true as long as it goes on. g.t runs since the last g.to(n) */

  const GAMES = {
    // Bambi has to run. Nobody knows why, least of all Bambi
    zoomies: {
      begin(S, g) {
        const o = g.a, way = round(S, o, 3 + (S.rand() * 3 | 0)); if (way.length < 3) return false; const [x, z] = way.pop();
        return run(S, o, x, z, { through: way, tier: 2, hurry: true }, () => {
          const A = o.A, r = S.rand(); g.end = true; L.din(S, 1);
          if (o.kind === 'pup' && r < 0.45) { A.pose('stumbling', { then: [0.1, 'standing', 0.1, () => A.habit('shake'), 0.8, 'happy', 1.2, 'sitting'] }); after(o, 5); }
          else if (r < 0.8 && o.kind === 'pup') { g.end = false; g.to(1); A.pose('playing', { then: [0.8, () => A.hop(0.8), 0.6, 'happy', 1, 'sitting'] }); } else { A.pose('playing', { then: [1.4, 'happy', 1.4, 'sitting'] }); after(o, 6); }
        });
      },
      // And from one moment to the next she is asleep
      step(S, g) { if (g.n === 1 && !g.a.A.busy && g.t > 2.5) { L.flop(S, g.a); return false; } return true; }
    },
    // One runs and the other one after it, and then the other way round
    chase: {
      begin(S, g) {
        const { a, b } = g, way = round(S, a, 2 + (S.rand() * 2 | 0)); if (way.length < 2) return false; g.turns = g.turns === undefined ? S.rand() * 2.2 | 0 : g.turns; const [x, z] = way.pop();
        g.way = way; g.goal = [x, z]; g.home = false; L.din(S, 0.8);
        return run(S, a, x, z, { through: way, tier: 2, hurry: true }, () => { g.home = true; faces(a, b, 0.4); a.A.pose('playing', { then: [6, 'sitting'] }); });
      },
      step(S, g) {
        const { a, b } = g;
        if (g.n === 0 && g.t > 0.25 && a.mode === 'walk') {
          const r = K().girth(a) + K().girth(b) + 10, s = (g.way[g.way.length - 1] || [b.A.X])[0] > g.goal[0] ? 1 : -1; let x = g.goal[0] + s * r; if (!room(S, x, g.goal[1] + 5, null)) x = g.goal[0] - s * r;
          g.to(1); run(S, b, x, g.goal[1] + 5, { through: g.way.map(p => [p[0] + between(S, -16, 16), p[1] + between(S, -9, 9)]).filter(p => room(S, p[0], p[1], b)), tier: 2, hurry: true }, () => { faces(b, a, 0.3); b.A.pose('playing', { then: [6, 'sitting'] }); g.to(2); });
        }
        if (g.n === 2 && g.home && g.t > 0.7) {
          // Nose to nose. Again?
          if (g.turns-- > 0) { const p = g.a; g.a = g.b; g.b = p; g.to(0); if (S.rand() < 0.5) sound(S, g.a.A.dog ? 'bark' : 'hop', g.a, 0.5); return GAMES.chase.begin(S, g); }
          for (const o of [a, b]) { const A = o.A, end = S.rand() < 0.5 ? 'lying' : 'sitting'; A.pose(A.dog && S.rand() < 0.7 ? 'happy' : 'sitting', { then: [1 + S.rand() * 1.5, end === 'lying' && o.kind === 'luna' ? 'loaf' : end] }); after(o, 7 + S.rand() * 9, eyes(o === a ? b : a)); }
          return false;
        }
        return true;
      }
    },
    // Dogs ask first: down in front, bottom up, a hop
    bow: {
      begin(S, g) { const p = near(S, g.a, g.b, 22); if (!p) return false; return run(S, g.a, p[0], p[1], { tier: 1, hurry: ways(g.a).energy > 0.6 }, () => { faces(g.a, g.b, 0.3); g.a.A.pose('playing', { then: [0.7, () => { g.a.A.hop(0.7); if (S.rand() < 0.4) sound(S, 'bark', g.a, 0.4); }, 0.7, 'playing', 9, 'sitting'] }); g.to(1); }); },
      step(S, g) {
        const { a, b } = g, w = ways(b);
        if (g.n === 1 && g.t > 0.5) { g.to(2); g.yes = S.rand() < 0.25 + 0.65 * w.play && b.A.awake; faces(b, a, 0.5); b.A.perk = 1; if (!g.yes) L.no(S, b, a); else if (b.A.P.rest === 'down') b.A.rise('playing', S.rand() < 0.5); else { b.A.pose('playing', { then: [5, 'sitting'] }); if (S.rand() < 0.5) b.A.hop(0.6); } }
        if (g.n === 2 && g.t > (g.yes ? 1.9 : 1.6)) { if (!g.yes) { L.sulk(S, a, b); return false; } g.to(0); g.kind = 'chase'; const flip = S.rand() < 0.5; if (flip) { g.a = b; g.b = a; } if (!GAMES.chase.begin(S, g)) { a.A.pose('sitting'); b.A.pose('sitting'); after(a, 6); after(b, 6); return false; } }
        return true;
      }
    },
    // Misi has seen something move. Flat on the floor, closer, closer, the bottom wiggles
    stalk: {
      begin(S, g) {
        const { a, b } = g, r = K().girth(a) + K().girth(b), s = a.A.X > b.A.X ? 1 : -1, z = Math.min(K().DEEP - 12, b.A.Z + 8); g.s = Math.abs(a.A.X - b.A.X) > r * 0.5 && room(S, b.A.X + s * (r + 96), z, a) && room(S, b.A.X + s * (r + 44), z, a) ? s : 0; if (!g.s) return false; g.z = z; g.r = r;
        return run(S, a, b.A.X + g.s * (r + 96), z, { tier: 0 }, () => { faces(a, b, 0.4); a.A.pose('crouching'); g.to(1); });
      },
      step(S, g) {
        const { a, b } = g, A = a.A, still = Math.hypot(b.A.X + g.s * (g.r + 70) - A.X, b.A.Z - A.Z) < 90;
        if (g.n > 0 && !still) { A.pose('sitting'); after(a, 6, eyes(b)); return false; }
        if (g.n === 1 && g.t > 0.7 + g.x) { g.to(2); run(S, a, b.A.X + g.s * (g.r + 44), g.z, { tier: 0, gait: 'stalking', speed: 25 }, () => { faces(a, b, 0.2); A.pose('crouching', { then: [0.35, () => A.habit('wiggle')] }); g.to(3); }); }
        if (g.n === 3 && g.t > 1 + g.x) { g.to(4); pounce(S, a, b.A.X + g.s * (g.r + 2), g.z, () => { A.pose('playing', { then: [1.6 + S.rand(), 'sitting'] }); g.to(5); }); }
        if (g.n === 5 && g.t > 0.05) { g.to(6); L.caught(S, b, a, g); }
        if (g.n === 6 && g.t > 1.7) {
          if (g.next === 'chase') { g.to(0); g.kind = 'chase'; if (S.rand() < 0.6) { g.a = b; g.b = a; } g.turns = S.rand() * 2 | 0; return GAMES.chase.begin(S, g); }
          after(a, 6 + S.rand() * 8, eyes(b)); return false;
        }
        return true;
      }
    },
    // Bambi asks everybody, all the time
    pester: {
      begin(S, g) { const p = near(S, g.a, g.b, 6); if (!p) return false; return run(S, g.a, p[0], p[1], { tier: 1, hurry: true }, () => { const A = g.a.A; faces(g.a, g.b, 0.25); A.pose('playing', { then: [0.6, () => A.hop(0.7), 0.6, 'pawing', 1.3, 'playing', 6, 'sitting'] }); if (S.rand() < 0.35) sound(S, 'bark', g.a, 0.35); g.to(1); }); },
      step(S, g) {
        const { a, b } = g;
        if (g.n === 1 && g.t > 1.3 + g.x) { g.to(2); L.caught(S, b, a, g); }
        if (g.n === 2 && g.t > 1.8) {
          if (g.next === 'chase') { g.to(0); g.kind = 'chase'; if (S.rand() < 0.5) { g.a = b; g.b = a; } return GAMES.chase.begin(S, g); }
          if (g.next === 'cuddle') { a.A.pose('nudging', { then: [1, () => a.A.circle(1, 1.2), 1.2, 'cuddling', 3, 'flopped'] }); a.left = 26 + S.rand() * 20; a.next = 9; b.left = Math.max(b.left, 20); return false; }
          L.sulk(S, a, b); return false;
        }
        return true;
      }
    },
    // The sisters lie down against each other, and for a while the noses touch
    sisters: {
      begin(S, g) { const p = near(S, g.a, g.b, -10); if (!p) return false; return run(S, g.a, p[0], p[1], { tier: 0 }, () => { faces(g.a, g.b, 0.5); g.a.A.pose('nudging', { then: [1.8 + S.rand(), () => g.a.A.habit('thump'), 'cuddling', 6 + S.rand() * 6, 'lying'] }); g.to(1); }); },
      step(S, g) { const { a, b } = g; if (g.n === 1 && g.t > 0.6) { g.to(2); b.eye = eyes(a); b.eyeFor = 4; b.A.habit('thump'); if (b.A.P.rest === 'down' && b.A.awake) b.A.pose('cuddling', { then: [5 + S.rand() * 5, b.A.name] }); else if (b.A.awake) b.A.pose('nudging', { then: [1.6, 'lying'] }); } if (g.n === 2 && g.t > 3) { a.left = 24 + S.rand() * 24; b.left = Math.max(b.left, 18 + S.rand() * 10); return false; } return true; }
    },
    // Two cats: a look, a sniff. Then Luna allows it, or not
    cats: {
      begin(S, g) { const p = near(S, g.a, g.b, 0); if (!p) return false; return run(S, g.a, p[0], p[1], { tier: 0 }, () => { faces(g.a, g.b, 0.4); g.a.A.pose('sniffing', { then: [0.9, 'nudging', 1.8, 'sitting'] }); g.to(1); }); },
      step(S, g) { const { a, b } = g; if (g.n === 1 && g.t > 1.1) { g.to(2); b.A.habit('slow'); g.yes = S.rand() < 0.62; if (!g.yes) L.no(S, b, a); else if (S.rand() < 0.5) a.A.pose('grooming', { then: [3 + S.rand() * 2, 'loaf'] }); } if (g.n === 2 && g.t > 2.2) { if (g.yes) { after(a, 20 + S.rand() * 20); b.left = Math.max(b.left, 16); } else L.sulk(S, a, b); return false; } return true; }
    },
    // Round and round after its own tail
    tail: {
      begin(S, g) { const o = g.a, A = o.A, go = () => { const d = S.rand() < 0.5 ? 1 : -1, n = 2 + (S.rand() * 2 | 0); A.pose('standing', { seconds: 0.3, then: [0.1, () => A.circle(n * d, n * 0.72), n * 0.72, A.dog ? 'stumbling' : 'crouching', 0.4, 'sitting', 0.2, () => A.habit('look')] }); after(o, 5 + S.rand() * 5); o.next = 5; }; if (up(o)) go(); else A.rise(go, true); o.left = 12; return true; },
      step: (S, g) => g.t < 3
    },
    // Something for a cat to bat at: whatever toy lies about
    toy: {
      begin(S, g) {
        const o = g.a, T = S.things.filter(T => T.it.use === 'toy' && T.layer === 'floor' && T.it.tags.includes(o.A.dog ? 'dog' : 'cat'))[0]; if (!T) return false; const s = o.A.X > T.x ? 1 : -1, r = T.it.w / 2 + 14; g.T = T; g.s = [s, -s].find(k => room(S, T.x + k * (r + 40), Math.max(66, T.z + 4), o)); if (!g.s) return false; g.r = r; g.z = Math.max(66, T.z + 4); g.left = 1 + (S.rand() * 3 | 0);
        return run(S, o, T.x + g.s * (r + 40), g.z, { tier: o.A.dog ? 1 : 0, key: 'toy' }, () => { o.A.face(-g.s * PI / 2, 0.3); o.A.pose('crouching', { then: [0.4, () => o.A.habit('wiggle')] }); g.to(1); });
      },
      step(S, g) {
        const o = g.a, A = o.A, hit = () => { if (S.byKey.get(g.T.key)) { g.T.jump = { t: 0, kind: 'toy', dir: -g.s }; sound(S, 'hop', o, 0.5); } };
        if (g.n === 1 && g.t > 1.1 + g.x) { g.to(2); const x = g.T.x + g.s * g.r; if (!room(S, x, g.z, null, -8)) { A.pose('playing', { then: [2, 'sitting'] }); hit(); after(o, 6); return false; } pounce(S, o, x, g.z, () => { hit(); A.pose('playing', { then: [2.2, 'sitting'] }); g.to(3); }); }
        if (g.n === 3 && g.t > 0.9 + g.x) { g.to(3); if (g.left-- > 0) hit(); else { after(o, 6 + S.rand() * 6); return false; } }
        return true;
      }
    },
    // Haru sits down in front of somebody and looks. Something could happen, after all
    stare: {
      begin(S, g) { const q = person(S), p = q && front(S, g.a, q, 84); if (!p) return false; g.q = q; return run(S, g.a, p[0], p[1], { tier: 1 }, () => { const A = g.a.A; A.face(Math.atan2(q.A.X - A.X, (q.A.Z - A.Z) * 0.6 + 12), 0.4); g.a.eye = q.eyes; g.a.eyeFor = 9; A.pose('sitting', { then: [0.7, () => A.habit('tilt'), 2 + S.rand() * 2, S.rand() < 0.5 ? 'pawing' : 'alert', 1.4, 'sitting', 0.4, () => A.habit('tilt')] }); after(g.a, 10 + S.rand() * 8); g.a.eye = q.eyes; g.a.eyeFor = 9; g.to(1); }); },
      step: (S, g) => g.n < 1
    },
    // Saga looks for a hand
    ask: {
      begin(S, g) { const q = person(S), p = q && front(S, g.a, q, 46); if (!p) return false; return run(S, g.a, p[0], p[1], { tier: 0 }, () => { const o = g.a, A = o.A; A.face(q.A.X > A.X ? PI / 2 : -PI / 2, 0.4); A.pose('nudging', { then: [2 + S.rand() * 1.5, () => { A.hearts(2); A.habit('thump'); }, 'sitting', 1.5 + S.rand() * 2, 'cuddling'] }); o.left = 22 + S.rand() * 14; o.next = 12; g.to(1); }); },
      step: (S, g) => g.n < 1
    }
  };

  // Somebody of the two who has a hand free, on the floor or on a seat
  function person(S) {
    const all = (S.two.gone ? [] : [{ u: S.two, A: S.couple, eyes: () => S.couple.anchor('heads') }]).concat(S.solo.map(o => ({ u: o, A: o.A, eyes: () => o.A.anchor('heads') }))).filter(q => q.u.mode === 'stay' && !(q.u.act in HUSHED) && !WOL.Moments.cast(q.u) && q.A.Z > 40);
    return all[S.rand() * all.length | 0] || null;
  }
  function front(S, o, q, r) {
    const s = o.A.X > q.A.X ? 1 : -1; r += K().girth(o) * 0.55;
    for (const [dx, dz] of [[s * r, 26], [-s * r, 26], [s * r * 0.8, 46], [-s * r * 0.8, 46]]) { const x = q.A.X + dx, z = Math.min(K().DEEP - 12, q.A.Z + dz); if (room(S, x, z, o)) return [x, z]; }
    return null;
  }

  /* ---------- How each of them takes it ---------- */

  // b was jumped at, or asked by Bambi. g.next: what may come of it
  L.caught = function (S, b, a, g) {
    const A = b.A, r = S.rand(), k = b.kind, small = a.kind === 'pup'; g.next = ''; A.perk = 1; b.eye = eyes(a); b.eyeFor = 3;
    if (!A.awake) { A.pose(A.dog ? 'lying' : 'loaf', { seconds: 0.4, then: [1.6, () => A.habit('yawn'), 1.6, 'sleeping'] }); if (k === 'saga' || k === 'dog') A.habit('thump'); if (small && k === 'saga') g.next = 'cuddle'; return; }
    if (k === 'luna') { L.no(S, b, a); return; }
    if (k === 'saga') {
      // The little one may do anything with her
      if (small && r < 0.55) { faces(b, a, 0.4); A.pose(A.P.rest === 'down' ? 'cuddling' : 'nudging', { then: [2.6, 'lying'] }); g.next = 'cuddle'; return; }
      faces(b, a, 0.4); A.habit('thump'); if (r < 0.75) { A.pose('playing', { then: [1.6, 'sitting'] }); g.next = 'chase'; } else A.pose('nudging', { then: [1.6, 'sitting'] }); return;
    }
    if (k === 'dog') { if (up(b) || A.name === 'sitting') A.hop(0.6); faces(b, a, 0.3); if (r < 0.6) { A.pose('playing', { then: [2.2, 'sitting'] }); g.next = 'chase'; } else { A.pose('sitting', { then: [0.3, () => A.habit('tilt')] }); } return; }
    if (k === 'pup') { A.startle(a.A.X); A.pose(r < 0.3 ? 'stumbling' : 'happy', { then: [0.4, 'happy', 1, 'playing', 2, 'sitting'] }); faces(b, a, 0.25); g.next = r < 0.75 ? 'chase' : ''; return; }
    // Misi: a paw back, and off
    faces(b, a, 0.25); A.pose('playing', { then: [2, 'sitting'] }); g.next = r < 0.7 ? 'chase' : '';
  };
  // Not now. Luna says it with a paw, the others look somewhere else
  L.no = function (S, b, a) {
    const A = b.A, side = a.A.X > A.X ? 1 : -1; b.eye = null; A.look(null);
    if (b.kind === 'luna') { faces(b, a, 0.35); A.pose('refusing', { then: [2, () => { A.glanceTo = -60 * side; A.nextGlance = 3; }, S.rand() < 0.5 ? 'sitting' : 'loaf'] }); if (S.rand() < 0.4) sound(S, 'meow', b, 0.6); b.miffed = (b.miffed || 0) + 1; if (b.miffed > 1 || S.rand() < 0.4) { b.miffed = 0; L.leave(S, b, 2.8); } return; }
    if (!A.P.rest) A.pose('sitting'); A.glanceTo = -50 * side; A.nextGlance = 2.5; if (S.rand() < 0.5) A.habit(S.rand() < 0.5 ? 'yawn' : 'lick');
  };
  // Oh. Sits down, looks, and the next moment something else is important
  L.sulk = function (S, a) { const A = a.A; if (a.kind === 'pup' && S.rand() < 0.4) { L.flop(S, a); return; } A.pose('sitting', { then: [0.4, () => A.habit('tilt'), 1.8, S.rand() < 0.4 ? 'lying' : 'sitting'] }); after(a, 5 + S.rand() * 6); };
  // Asleep before the head is down
  L.flop = function (S, o) { const A = o.A; A.pose('sitting', { seconds: 0.4, then: [0.5, () => A.habit('yawn'), 1.3, () => { A.slow = 1.2; }, 0.5, 'flopped'] }); o.left = 26 + S.rand() * 30; o.next = 14; };
  // Somewhere quiet: up high if there is a place, else as far as possible, else another room
  L.leave = function (S, o, seconds) {
    if (o.leaving) return; o.leaving = true;
    S.after.push([seconds || 0, () => {
      o.leaving = false; if (!S.pets.includes(o) || o.mode !== 'stay') return; const list = K().placesOfPets(S, o).filter(p => p.h > 34 || p.key !== 'fire' && p.key !== 'beside');
      if (list.length && S.rand() < 0.7) K().wakePet(S, o, K().choose(S, list.map(p => [p, p.like * (p.h > 34 ? 3 : 1)]))); else { const d = K().DOORS.filter(d => !d.out && !WOL.Household.alone(d.to)); if (d.length && !WOL.Household.sent(o.kind)) WOL.Household.call(o.kind, d[S.rand() * d.length | 0].to, 0); K().wakePet(S, o); }
    }]);
  };
  // How wild it is in here. Whoever likes it calm goes away
  L.din = function (S, k) { S.din = Math.min(2.5, (S.din || 0) + k); };

  /* ---------- Something happens ---------- */

  L.hunger = (S, o) => doing(S).some(a => FOOD[a]) ? ways(o).food || 0 : 0;
  L.hungry = (S, o) => (ways(o).food || 0) > 0.75 && doing(S).some(a => FOOD[a]);
  // Those who care look up, and the one who cares most is already there
  L.heed = function (S, what, x, z, spare) {
    const key = what === 'food' ? 'food' : 'heed', list = S.pets.filter(o => o !== spare && o.mode === 'stay' && !(what === 'food' ? 0 : !o.A.awake)).sort((a, b) => (ways(b)[key] || 0) - (ways(a)[key] || 0)), h = { x: S.P.X(x, z) - S.cam, y: S.P.Y(40, z) / S.P.a };
    list.forEach((o, i) => {
      const w = ways(o)[key] || 0, A = o.A; if (S.rand() > w + 0.1) return;
      S.after.push([(1 - w) * 1.6 + S.rand() * 0.3, () => {
        if (!S.pets.includes(o) || o.mode !== 'stay') return; A.perk = 1; o.eye = () => h; o.eyeFor = 2.5 + 3 * w; if (!A.busy && A.awake) A.habit(A.dog ? 'tilt' : 'ears'); if (!A.awake && !A.busy) A.pose(A.dog ? 'lying' : 'loaf', { seconds: 0.5 });
        if (what === 'food' && !WOL.Household.goal(o.kind) && S.rand() < w) S.after.push([0.3 + (1 - w) * 9 * S.rand() + i * 0.6, () => { if (!S.pets.includes(o) || o.mode !== 'stay' || o.spot && o.spot.key === 'watch' && Math.hypot(o.A.X - x, o.A.Z - z) < 170 || !doing(S).some(a => FOOD[a])) return; const r = K().girth(o) + 34 + i * 26; for (const far of [0, 34, 70]) for (const s of A.X > x ? [1, -1] : [-1, 1]) for (const dz of [22, 42, 66, 92]) { const X = x + s * (r + far), Z = Math.min(K().DEEP - 12, z + dz); if (!room(S, X, Z, o)) continue; o.eager = w > 0.7; K().wakePet(S, o, { key: 'watch', x: X, z: Z, h: 0, pose: 'sitting', base: Z, order: null, look: Math.atan2(x - X, (z - Z) * 0.5), long: 26, hurry: w > 0.7, on: () => { A.face(Math.atan2(x - X, (z - Z) * 0.5), 0.35); A.pose('sitting', { then: [0.4, () => A.habit('tilt')] }); o.eye = () => h; o.eyeFor = 14 * w; } }); return; } }]);
      }]);
    });
  };

  /* ---------- Who plays what, with whom ---------- */

  // [who, with whom, what, how often]. Only with those who are here
  const PAIRS = [
    ['pup', '', 'zoomies', 3], ['pup', 'dog', 'pester', 1.6], ['pup', 'saga', 'pester', 2], ['pup', 'cat', 'pester', 1.8], ['pup', 'luna', 'pester', 1.4], ['pup', 'dog', 'bow', 1.2], ['pup', 'cat', 'chase', 1.2], ['pup', '', 'tail', 0.8],
    ['cat', 'pup', 'stalk', 3], ['cat', 'dog', 'stalk', 1.2], ['cat', 'saga', 'stalk', 1], ['cat', 'luna', 'stalk', 0.8], ['cat', 'luna', 'cats', 1.4], ['cat', '', 'toy', 2.2], ['cat', '', 'tail', 0.5],
    ['dog', 'saga', 'bow', 2.4], ['dog', 'pup', 'bow', 1], ['dog', '', 'stare', 2.6], ['dog', '', 'toy', 0.8],
    ['saga', 'dog', 'sisters', 2.4], ['saga', 'dog', 'bow', 0.8], ['saga', 'pup', 'sisters', 0.8], ['saga', '', 'ask', 3],
    ['luna', 'cat', 'cats', 0.5]
  ];
  const WILD = { zoomies: 1, chase: 1, bow: 1, tail: 1, stalk: 1, pester: 1, toy: 1 };

  L.start = function (S, name, a, b) {
    const g = { kind: name, a, b: b || null, t: 0, n: 0, x: S.rand() * 0.8, age: 0, to(n) { this.n = n; this.t = 0; this.x = S.rand() * 0.8; } };
    if (!GAMES[name].begin(S, g)) return false; S.play = g; return true;
  };
  function choose(S) {
    const by = k => S.pets.find(o => o.kind === k), quiet = doing(S).some(a => HUSHED[a]), list = [];
    for (const [who, whom, what, often] of PAIRS) {
      const a = by(who), b = whom && by(whom); if (!a || whom && !b || !idle(a) || b && !idle(b, what === 'pester' || what === 'stalk' || what === 'sisters')) continue;
      const w = ways(a); if (quiet && WILD[what] || calm.matches && (what === 'zoomies' || what === 'chase' || what === 'tail' || what === 'bow')) continue;
      if (what === S.played) continue; list.push([[what, a, b || null], often * (WILD[what] ? 0.3 + w.play : 1) * (b && !b.A.awake ? 0.3 : 1)]);
    }
    for (let i = 0; i < 7 && list.length; i++) { const p = K().choose(S, list); if (L.start(S, ...p)) { S.played = p[0]; return true; } list.splice(list.findIndex(l => l[0] === p), 1); }
    return false;
  }

  L.tick = function (S, dt) {
    if (S.still || S.tiny) return; const g = S.play;
    S.din = Math.max(0, (S.din || 0) - dt * 0.07); for (const o of S.pets) o.tired = Math.max(0, (o.tired || 0) + dt * (o.A.awake ? 0.0012 : -0.035));
    // It smells of something
    const cook = doing(S).find(a => FOOD[a]) || ''; if (cook !== S.smelt) { S.smelt = cook; if (cook) { const u = (S.two.gone ? [] : [S.two]).concat(S.solo).find(u => u.mode === 'stay' && u.act === cook), A = u && (u.who ? u.A : S.couple); if (A && cook !== 'dinner' && cook !== 'breakfast') L.heed(S, 'food', A.X, A.Z);
      if (g && [g.a, g.b].some(o => o && ways(o).food > 0.9)) g.end = true; } }   // no game is worth that
    if (g) {
      g.t += dt; g.age += dt; const kind = g.kind, on = there(S, g.a) && (!g.b || there(S, g.b)) && g.age < 60 && !S.hush && (g.t < 14) && !g.end;
      if (!on || !(GAMES[kind].step(S, g, dt))) { if (S.play === g) S.play = null; for (const o of [g.a, g.b]) if (!on && o && o.mode === 'stay') o.left = Math.min(o.left, 4 + S.rand() * 5); S.romp = between(S, 7, 30) / (0.7 + S.pets.reduce((n, o) => n + (o.A.awake ? ways(o).energy || 0 : 0), 0) * 0.7); if (WILD[g.kind]) for (const o of [g.a, g.b]) if (o) o.tired = Math.min(1, (o.tired || 0) + 0.3); }
      return;
    }
    if (S.din > 1.2) for (const o of S.pets) if (ways(o).calm > 0.8 && idle(o, true) && o.clock > 6 && S.rand() < dt * 0.5) { o.A.habit('ears'); L.leave(S, o, 0.6); }
    // Whoever is about to fall asleep, and Bambi above all, does it wherever she is
    if (S.hush) return;
    for (const o of S.pets) if (o.kind === 'pup' && idle(o) && o.clock > 5 && S.rand() < dt * 0.05 * Math.max(0, o.tired - 0.4)) L.flop(S, o);
    if ((S.romp -= dt) <= 0) S.romp = K().astir(S) < 3 && choose(S) ? 1 : 3 + S.rand() * 4;
  };

  /* ---------- A hand on a back ----------
     It strokes for a while, and stops. What then? Saga puts her nose under the
     arm: keep going. And of course one does. */
  L.pat = function (M, S, u, m, q, A, dt) {
    const P = q.A, w = ways(q), R = S.rand, X = M.across(S, P.X, P.Z), base = (n, o) => { if (P.name !== n && !P.busy) P.pose(n, o); };
    const phase = n => { m.phase = n; m.since = 0; }, hand = on => { if (on) A.pose('offering', { sit: true, look: 'down' }); else A.pose('sitting', { sit: true, look: R() < 0.5 ? 'front' : 'out' }); }, love = n => { const h = P.anchor('head'); M.love(S, h.x, h.y - 1, n); };
    if (m.phase === undefined) { phase('stroke'); m.rounds = 0; m.long = 4 + R() * 3; m.most = q.kind === 'saga' ? 3 + (R() * 3 | 0) : 1 + (R() * 2 | 0); hand(true); P.face(Math.atan2(A.X - P.X, 26), 0.6); }
    m.since += dt; q.left = Math.max(q.left, 5); q.next = Math.max(q.next, 2); if (q.mode !== 'stay') return;
    if (m.phase === 'stroke' || m.phase === 'settled') {
      if (!A.busy && A.name !== 'offering') hand(true);
      M.every(m, 'hand', dt, 1.7, 3.2, () => {
        love(q.kind === 'saga' ? 3 : 2); S.sound(P.dog ? 'hop' : 'purr', { x: X, power: 0.4 }); P.slow = P.dog ? 0.9 : 2; if (P.dog) P.habit('thump'); if (!P.awake || P.busy) return;
        if (q.kind === 'saga') base(m.phase === 'settled' ? 'cuddling' : 'sitting'); else if (q.kind === 'dog') base('sitting'); else if (q.kind === 'pup') { if (R() < 0.6) P.pose('happy', { then: [1.1, () => P.hop(0.6), 0.6, 'sitting'] }); else P.habit('scratch'); } else if (q.kind === 'cat') P.pose(R() < 0.5 ? 'nudging' : 'cuddling', { then: [2.4, 'sitting'] }); else base('loaf');
      });
      if (m.phase === 'stroke' && m.since > m.long) { phase('stop'); hand(false); P.slow = 0; }
    } else if (m.phase === 'stop' && m.since > 0.7 + (m.wait || 0)) {
      phase('ask'); m.wait = R() * 0.6; q.eye = () => (u.who ? A.anchor('heads') : A.anchor('heads')); q.eyeFor = 1.4;
      // Each in its own words
      if (q.kind === 'saga') { P.pose('nudging', { then: [2.1 + R() * 0.8, 'sitting'] }); q.eye = null; P.look(null); }
      else if (q.kind === 'dog') P.pose('sitting', { then: [0.2, () => P.habit('tilt'), 1, 'pawing', 1.4, 'sitting'] });
      else if (q.kind === 'pup') { P.pose('standing', { seconds: 0.3, then: [() => P.circle(R() < 0.5 ? 1 : -1, 0.8), 0.8, 'pawing', 1.2, 'happy', 1, 'sitting'] }); }
      else if (q.kind === 'cat') P.pose('playing', { then: [1.9, 'sitting'] });
      else { P.habit('slow'); if (m.rounds > 0) P.pose('refusing', { then: [1.6, 'loaf'] }); }
    } else if (m.phase === 'ask' && m.since > (q.kind === 'saga' ? 1.7 : 2.4)) {
      // And one gives in
      m.rounds++; if (q.kind === 'luna' && m.rounds > 1) { phase('enough'); u.left = Math.min(u.left, 1.5); L.leave(S, q, 1.8); return; }
      if (u.left < 9 && m.rounds < m.most) u.left = 9; if (R() < 0.6 && A.laugh) A.laugh(1.1); hand(true); love(q.kind === 'saga' ? 4 : 2); m.long = 3 + R() * 3;
      if (m.rounds >= m.most) { phase('settled'); if (q.kind === 'saga') P.pose('cuddling'); else if (q.kind === 'pup') L.flop(S, q); else if (q.kind !== 'luna') P.pose(P.dog ? 'cuddling' : 'loaf'); q.left = Math.max(q.left, 16); } else phase('stroke');
    }
  };
})(window);
